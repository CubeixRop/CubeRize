//! A job runs in a private staging directory. All filenames and filter
//! expressions are engine-owned; user narration never becomes an argument.
use crate::Result;
use serde::Deserialize;
use serde_json::{json, Value};
use std::fs::{self, File};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread;
use std::time::{Duration, Instant};

#[derive(Deserialize, Copy, Clone)]
#[serde(rename_all = "snake_case")]
pub enum Format {
    Short,
    Long,
}

impl Format {
    fn size(self) -> (u32, u32) {
        match self {
            Self::Short => (720, 1280),
            Self::Long => (1280, 720),
        }
    }
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Render {
    ffmpeg: PathBuf,
    ffprobe: PathBuf,
    format: Format,
    seconds: Vec<f64>,
    speech_seconds: Vec<Option<f64>>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Export {
    ffmpeg: Option<PathBuf>,
    source: PathBuf,
    format: Format,
    upscale: bool,
    vertical: bool,
    audio: bool,
    shots: Vec<f64>,
}

fn check_cancelled(abort: &AtomicBool) -> Result<()> {
    if abort.load(Ordering::Relaxed) || Path::new(".cancel").exists() {
        return Err("Media job stopped".into());
    }
    Ok(())
}

fn tool(path: &Path) -> Result<Command> {
    if !path.is_absolute() || !path.is_file() {
        return Err("Required local media tool is unavailable".into());
    }
    let mut process = Command::new(path);
    process
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        process.creation_flags(0x08000000); // CREATE_NO_WINDOW
    }
    Ok(process)
}

fn ffmpeg(path: &Path) -> Result<Command> {
    let mut cmd = tool(path)?;
    cmd.args(["-v", "error", "-nostdin", "-y"]);
    Ok(cmd)
}

/// Always reap the child before releasing the workspace, including when a
/// sibling encoder fails. No shell, inherited stdin or undrained pipes.
fn run(cmd: &mut Command, abort: &AtomicBool, timeout: u64, phase: &str) -> Result<()> {
    check_cancelled(abort)?;
    let mut child = cmd
        .spawn()
        .map_err(|_| format!("Could not start {phase}"))?;
    let deadline = Instant::now() + Duration::from_secs(timeout);
    let error = loop {
        match child.try_wait() {
            Ok(Some(status)) if status.success() => return check_cancelled(abort),
            Ok(Some(status)) => return Err(format!("{phase} failed ({status})")),
            Ok(None) => {}
            Err(_) => break format!("Could not monitor {phase}"),
        }
        if let Err(error) = check_cancelled(abort) {
            break error;
        }
        if Instant::now() >= deadline {
            break format!("{phase} timed out");
        }
        thread::sleep(Duration::from_millis(40));
    };
    let _ = child.kill();
    let _ = child.wait();
    Err(error)
}

/// Round cumulative boundaries, not individual durations. Fractional shot
/// lengths then stay on the same 24 fps timeline as the captions.
fn timeline(seconds: &[f64]) -> Result<Vec<f64>> {
    if !(1..=300).contains(&seconds.len()) {
        return Err("A video must contain between 1 and 300 scenes".into());
    }
    let mut total = 0.0;
    let mut previous = 0.0;
    let mut plan = Vec::with_capacity(seconds.len());
    for &length in seconds {
        if !(0.25..=1800.0).contains(&length) {
            return Err("Scene duration must be between 0.25 and 1800 seconds".into());
        }
        total += length;
        if total > 3600.0 + 1e-8 {
            return Err("A local render may not exceed one hour".into());
        }
        let end = (total * 24.0).round() / 24.0;
        plan.push(end - previous);
        previous = end;
    }
    Ok(plan)
}

fn fit_audio(mut ratio: f64) -> String {
    let mut filters = Vec::new();
    while ratio > 2.0 {
        filters.push("atempo=2".to_owned());
        ratio /= 2.0;
    }
    if ratio > 1.001 {
        filters.push(format!("atempo={ratio:.6}"));
    }
    filters.push("apad".to_owned());
    filters.join(",")
}

fn encode(job: &Render, index: usize, length: f64, abort: &AtomicBool) -> Result<()> {
    let (width, height) = job.format.size();
    let mut cmd = ffmpeg(&job.ffmpeg)?;
    cmd.args(["-loop", "1", "-framerate", "24", "-i"])
        .arg(format!("scene-{index:04}.png"));
    let audio = if let Some(spoken) = job.speech_seconds[index] {
        cmd.arg("-i").arg(format!("speech-{index:04}.wav"));
        fit_audio(spoken / length)
    } else {
        cmd.args([
            "-f",
            "lavfi",
            "-i",
            "anullsrc=channel_layout=stereo:sample_rate=44100",
        ]);
        "apad".into()
    };
    let zoom = format!("zoompan=z='min(pzoom+0.00012,1.04)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s={width}x{height}:fps=24,format=yuv420p");
    // Use PCM intermediates: AAC priming happens once for the entire video.
    cmd.args([
        "-map", "0:v:0", "-map", "1:a:0", "-vf", &zoom, "-af", &audio,
    ])
    .arg("-t")
    .arg(format!("{length:.9}"))
    .args([
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "23",
        "-threads",
        "2",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "pcm_s16le",
        "-ar",
        "44100",
        "-ac",
        "2",
    ])
    .arg(format!("segment-{index:04}.mkv"));
    run(
        &mut cmd,
        abort,
        120.max((length * 4.0).ceil() as u64),
        &format!("FFmpeg scene {}", index + 1),
    )
}

fn validate_output(job: &Render, duration: f64, abort: &AtomicBool) -> Result<()> {
    let mut probe = tool(&job.ffprobe)?;
    let output = File::create("probe.json").map_err(|_| "Cannot stage video inspection")?;
    probe
        .args([
            "-v",
            "error",
            "-show_entries",
            "stream=codec_name,width,height:format=duration",
            "-of",
            "json",
            "video.mp4",
        ])
        .stdout(output);
    run(&mut probe, abort, 30, "FFprobe verification")?;
    drop(probe);
    let bytes = fs::read("probe.json").map_err(|_| "Missing video inspection")?;
    let result: Value = serde_json::from_slice(&bytes).map_err(|_| "Invalid media inspection")?;
    let streams = result["streams"]
        .as_array()
        .ok_or("Missing video streams")?;
    let (w, h) = job.format.size();
    let video = streams
        .iter()
        .any(|s| s["codec_name"] == "h264" && s["width"] == w && s["height"] == h);
    let audio = streams.iter().any(|s| s["codec_name"] == "aac");
    let actual: f64 = result["format"]["duration"]
        .as_str()
        .and_then(|s| s.parse().ok())
        .ok_or("Missing video duration")?;
    if !video || !audio || !actual.is_finite() || (actual - duration).abs() > 0.1 {
        return Err("Rendered streams, dimensions or duration did not match the scene plan".into());
    }
    Ok(())
}

pub fn render(job: Render) -> Result<Value> {
    let plan = timeline(&job.seconds)?;
    if job.speech_seconds.len() != plan.len()
        || job
            .speech_seconds
            .iter()
            .flatten()
            .any(|n| !n.is_finite() || *n <= 0.0)
    {
        return Err("Invalid narration timings".into());
    }
    let workers = thread::available_parallelism()
        .map_or(1, |n| (n.get() / 2).clamp(1, 2))
        .min(plan.len());
    let abort = AtomicBool::new(false);
    let first_error = std::sync::OnceLock::new();
    thread::scope(|scope| {
        for lane in 0..workers {
            let (abort, first_error, plan, job) = (&abort, &first_error, &plan, &job);
            scope.spawn(move || {
                for i in (lane..plan.len()).step_by(workers) {
                    if let Err(error) = encode(job, i, plan[i], abort) {
                        let _ = first_error.set(error);
                        abort.store(true, Ordering::Relaxed);
                        return;
                    }
                }
            });
        }
    });
    if let Some(error) = first_error.into_inner() {
        return Err(error);
    }
    let mut list = String::new();
    for (i, seconds) in plan.iter().enumerate() {
        list.push_str(&format!(
            "file 'segment-{i:04}.mkv'\nduration {seconds:.9}\n"
        ));
    }
    fs::write("concat.txt", list).map_err(|_| "Cannot write the scene manifest")?;
    let mut mux = ffmpeg(&job.ffmpeg)?;
    mux.args([
        "-f",
        "concat",
        "-safe",
        "1",
        "-i",
        "concat.txt",
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-movflags",
        "+faststart",
        "video.mp4",
    ]);
    run(&mut mux, &abort, 600, "FFmpeg assembly")?;
    let duration = job.seconds.iter().sum::<f64>();
    validate_output(&job, duration, &abort)?;
    let (width, height) = job.format.size();
    let voiced = job.speech_seconds.iter().flatten().count();
    Ok(json!({
        "width": width, "height": height, "duration_seconds": duration,
        "audio_mode": if voiced == plan.len() { "narration" } else { "silent" },
        "voiced_scenes": voiced, "scene_count": plan.len(), "workers": workers,
        "engine": "rust", "engine_version": env!("CARGO_PKG_VERSION"),
        "video_codec": "h264", "audio_codec": "aac", "verified": true,
    }))
}

pub fn qa() -> Result<Value> {
    let file = fs::metadata("video.mp4")
        .ok()
        .filter(|f| f.is_file() && f.len() >= 1024)
        .ok_or("The rendered MP4 is missing or incomplete")?;
    Ok(json!({"passed":true, "file_bytes":file.len(), "checks":["file_exists","non_empty"]}))
}

pub fn export(job: Export) -> Result<Value> {
    if !job.source.is_absolute() || !job.source.is_file() {
        return Err("Rendered file not found".into());
    }
    let abort = AtomicBool::new(false);
    let transcode = || {
        ffmpeg(
            job.ffmpeg
                .as_deref()
                .ok_or("FFmpeg is required for this export")?,
        )
    };
    let portrait = job.vertical || matches!(job.format, Format::Short);
    if job.upscale || (job.vertical && matches!(job.format, Format::Long)) {
        let (w, h) = if portrait {
            Format::Short
        } else {
            Format::Long
        }
        .size();
        let scale = if job.upscale { 3 } else { 1 };
        let (w, h) = (w * scale, h * scale);
        let filter = format!("scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=0x18231c,setsar=1");
        let mut cmd = transcode()?;
        cmd.arg("-i").arg(&job.source).args([
            "-vf",
            &filter,
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "20",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-movflags",
            "+faststart",
            "output.mp4",
        ]);
        run(&mut cmd, &abort, 1800, "FFmpeg export")?;
    } else {
        fs::copy(&job.source, "output.mp4").map_err(|_| "Could not copy the video")?;
    }
    if job.audio {
        let mut cmd = transcode()?;
        cmd.arg("-i")
            .arg(&job.source)
            .args(["-vn", "-c:a", "pcm_s16le", "audio.wav"]);
        run(&mut cmd, &abort, 1800, "FFmpeg audio export")?;
    }
    if !job.shots.is_empty() {
        let mut offset = 0.0;
        for (index, length) in timeline(&job.shots)?.into_iter().enumerate() {
            let mut cmd = transcode()?;
            cmd.args([
                "-ss",
                &format!("{offset:.9}"),
                "-i",
                "output.mp4",
                "-t",
                &format!("{length:.9}"),
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "20",
                "-c:a",
                "aac",
            ])
            .arg(format!("shot-{:03}.mp4", index + 1));
            run(&mut cmd, &abort, 1800, "FFmpeg shot export")?;
            offset += length;
        }
    }
    Ok(json!({"shot_count":job.shots.len()}))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fractional_shots_do_not_accumulate_frame_drift() {
        let frames = timeline(&[0.31; 300]).unwrap();
        assert!((frames.iter().sum::<f64>() - 93.0).abs() < 1e-9);
        assert!(timeline(&[1800.0, 1800.0, 0.25]).is_err());
        assert!(timeline(&[f64::NAN]).is_err());
        assert_eq!(fit_audio(5.0), "atempo=2,atempo=2,atempo=1.250000,apad");
    }
}
