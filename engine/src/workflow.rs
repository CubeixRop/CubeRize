//! Planning is pure: an approved checkpoint resumes from the saved prefix.
//! The host persists each effect before dispatching the following step.
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

use crate::Result;

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum Stage {
    Script,
    Storyboard,
    Visuals,
    Audio,
    Assembly,
    Qa,
}

pub const STAGES: [Stage; 6] = [
    Stage::Script,
    Stage::Storyboard,
    Stage::Visuals,
    Stage::Audio,
    Stage::Assembly,
    Stage::Qa,
];

#[derive(Deserialize, Clone, Copy)]
#[serde(rename_all = "snake_case")]
pub enum Review {
    HandsOff,
    KeyStages,
    EachStage,
}

#[derive(Deserialize)]
pub struct Record {
    id: Stage,
    state: String,
}

pub fn plan(stages: &[Record], review: Review) -> Result<Value> {
    if !stages.iter().map(|s| s.id).eq(STAGES) {
        return Err("Invalid production stage order".into());
    }
    let completed = stages.iter().take_while(|s| s.state == "complete").count();
    for (offset, record) in stages[completed..].iter().enumerate() {
        let can_resume = offset == 0
            && (record.state == "running"
                || (record.state == "waiting_agent"
                    && matches!(
                        record.id,
                        Stage::Script | Stage::Storyboard | Stage::Visuals
                    )));
        if record.state != "queued" && !can_resume {
            return Err("A stopped, failed or inconsistent workflow cannot resume".into());
        }
    }
    let mut steps = Vec::new();
    for (index, &stage) in STAGES.iter().enumerate().skip(completed) {
        steps.push(json!({"index": index, "stage": stage}));
        let pause = match review {
            Review::HandsOff => false,
            Review::EachStage => true,
            Review::KeyStages => matches!(stage, Stage::Script | Stage::Qa),
        };
        if pause {
            return Ok(json!({"steps": steps, "on_success": "waiting_review"}));
        }
    }
    Ok(json!({"steps": steps, "on_success": "complete"}))
}

fn check_count(count: usize, total: f64) -> Result<()> {
    if !(8.0..=1800.0).contains(&total) || !(1..=32).contains(&count) {
        return Err("Expected 1 to 32 scenes and a duration of 8 to 1800 seconds".into());
    }
    if total > count as f64 * 180.0 || total < count as f64 * 0.25 {
        return Err(
            "The Storyboard agent returned a scene count that cannot fit the requested duration"
                .into(),
        );
    }
    Ok(())
}

/// Water-fill positive weights subject to the per-scene limits. When both
/// limits bind, fix the side indicated by the sum *after* clamping, then
/// redistribute the remainder. Scaling by the largest weight avoids overflow.
fn durations(weights: &[f64], mut remaining: f64) -> Vec<f64> {
    let mut open: Vec<_> = (0..weights.len()).collect();
    let mut times = vec![0.0; weights.len()];
    while !open.is_empty() {
        let max = open.iter().map(|&i| weights[i]).fold(0.0, f64::max);
        let sum = open.iter().map(|&i| weights[i] / max).sum::<f64>();
        let mut assigned = 0.0;
        for &i in &open {
            let t = (remaining * (weights[i] / max) / sum).clamp(0.25, 180.0);
            times[i] = t;
            assigned += t;
        }
        if (assigned - remaining).abs() < 1e-9 {
            break;
        }
        let bound = if assigned > remaining { 0.25 } else { 180.0 };
        let before = open.len();
        open.retain(|&i| times[i] != bound);
        if before == open.len() {
            break;
        }
        remaining -= (before - open.len()) as f64 * bound;
    }
    times
}

pub fn storyboard(raw: &[Value], total: f64) -> Result<Value> {
    check_count(raw.len(), total)?;
    let mut weights = Vec::new();
    let mut scenes = Vec::new();
    for (index, item) in raw.iter().enumerate() {
        let text = item["narration"].as_str().unwrap_or("");
        let visual = match item.get("visual") {
            None => "",
            Some(v) => v.as_str().ok_or("Expected a visual description")?,
        };
        if text.trim().is_empty() || text.chars().count() > 8000 || visual.chars().count() > 8000 {
            return Err(
                "The Storyboard agent returned empty narration or oversized content".into(),
            );
        }
        let weight = &item["duration_seconds"];
        weights.push(
            weight
                .as_f64()
                .or_else(|| weight.as_str()?.parse().ok())
                .filter(|n| n.is_finite() && *n > 0.0)
                .unwrap_or(1.0),
        );
        scenes.push(json!({
            "id": format!("scene-{:03}", index + 1),
            "narration": text.trim(), "visual": visual.trim(),
        }));
    }
    for (scene, duration) in scenes.iter_mut().zip(durations(&weights, total)) {
        scene["duration_seconds"] = json!(duration);
    }
    Ok(json!({"scenes": scenes}))
}

pub fn offline(script: &str, total: f64) -> Result<Value> {
    let mut parts = Vec::new();
    let mut start = 0;
    let mut punctuation = false;
    for (i, ch) in script.char_indices() {
        if ch == '\n' || (punctuation && ch.is_whitespace()) {
            let text = script[start..i].trim();
            if !text.is_empty() {
                parts.push(text);
            }
            start = i + ch.len_utf8();
        }
        punctuation = matches!(ch, '.' | '!' | '?');
    }
    let tail = script[start..].trim();
    if !tail.is_empty() {
        parts.push(tail);
    }
    if parts.is_empty() || total > parts.len().min(32) as f64 * 180.0 {
        return Err("Offline mode needs more narration scenes. Split the brief into sentences or use a shorter duration.".into());
    }
    let count = parts.len().min(32);
    let raw: Vec<_> = (0..count)
        .map(|i| {
            let text = parts[i * parts.len() / count..(i + 1) * parts.len() / count].join(" ");
            let excerpt: String = text.chars().take(180).collect();
            json!({
                "narration": text,
                "visual": format!("A printed field note on a warm desk, with a paper prop illustrating: {excerpt}"),
            })
        })
        .collect();
    storyboard(&raw, total)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn records(done: usize) -> Vec<Record> {
        STAGES
            .iter()
            .enumerate()
            .map(|(i, &id)| Record {
                id,
                state: if i < done { "complete" } else { "queued" }.into(),
            })
            .collect()
    }

    #[test]
    fn checkpoints_and_final_approval_do_not_repeat_work() {
        let first = plan(&records(0), Review::KeyStages).unwrap();
        assert_eq!(first["steps"], json!([{"index":0, "stage":"script"}]));
        assert_eq!(first["on_success"], "waiting_review");
        let rest = plan(&records(1), Review::KeyStages).unwrap();
        assert_eq!(rest["steps"][4]["stage"], "qa");
        assert_eq!(rest["on_success"], "waiting_review");
        let last = plan(&records(6), Review::EachStage).unwrap();
        assert_eq!(last, json!({"steps":[], "on_success":"complete"}));
        let mut interrupted = records(2);
        interrupted[2].state = "waiting_agent".into();
        assert_eq!(
            plan(&interrupted, Review::EachStage).unwrap()["steps"][0]["stage"],
            "visuals"
        );
        interrupted[2].state = "stopped".into();
        assert!(plan(&interrupted, Review::HandsOff).is_err());
    }

    #[test]
    fn model_weights_fit_even_when_min_and_max_compete() {
        assert_eq!(durations(&[1.0, 1e300, 1.0], 300.0), [60.0, 180.0, 60.0]);
        assert_eq!(durations(&[1e-300, 2.0, 2.0], 10.0), [0.25, 4.875, 4.875]);
        assert!(storyboard(&[json!({"narration":"Hi"})], 181.0).is_err());
        assert!(storyboard(&[json!({"narration":" "})], 10.0).is_err());
    }

    #[test]
    fn offline_preserves_unicode_and_all_sentences() {
        let text = "A folded map. 桌子!\nخريطة؟".to_string();
        let result = offline(&text, 9.0).unwrap();
        assert_eq!(result["scenes"][2]["narration"], "خريطة؟");
        let many = "Map. ".repeat(65);
        let result = offline(&many, 8.0).unwrap();
        let scenes = result["scenes"].as_array().unwrap();
        assert_eq!(scenes.len(), 32);
        assert_eq!(
            scenes
                .iter()
                .map(|s| s["narration"].as_str().unwrap().split_whitespace().count())
                .sum::<usize>(),
            65
        );
    }
}
