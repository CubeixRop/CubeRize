//! Private, one-request stdin/stdout protocol. No listener or project database.
mod media;
mod workflow;

use serde::Deserialize;
use serde_json::{json, Value};
use std::io::{self, Read};

type Result<T> = std::result::Result<T, String>;
const PROTOCOL: u8 = 1;

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "snake_case", deny_unknown_fields)]
enum Request {
    Info,
    Plan {
        stages: Vec<workflow::Record>,
        review: workflow::Review,
    },
    Offline {
        script: String,
        seconds: f64,
    },
    Storyboard {
        scenes: Vec<Value>,
        seconds: f64,
    },
    Render {
        job: media::Render,
    },
    Export {
        job: media::Export,
    },
    Qa,
}

fn execute() -> Result<Value> {
    let mut input = Vec::new();
    io::stdin()
        .take(32 * 1024 * 1024 + 1)
        .read_to_end(&mut input)
        .map_err(|_| "Could not read the engine request")?;
    if input.len() > 32 * 1024 * 1024 {
        return Err("Engine request exceeds 32 MiB".into());
    }
    // Never echo untrusted model output or command input in diagnostics.
    let request: Request =
        serde_json::from_slice(&input).map_err(|_| "Invalid CubeRize engine request")?;
    match request {
        Request::Info => Ok(json!({"stages": workflow::STAGES})),
        Request::Plan { stages, review } => workflow::plan(&stages, review),
        Request::Offline { script, seconds } => workflow::offline(&script, seconds),
        Request::Storyboard { scenes, seconds } => workflow::storyboard(&scenes, seconds),
        Request::Render { job } => media::render(job),
        Request::Export { job } => media::export(job),
        Request::Qa => media::qa(),
    }
}

fn main() {
    let mut reply = json!({
        "protocol": PROTOCOL, "engine": "rust", "version": env!("CARGO_PKG_VERSION")
    });
    match execute() {
        Ok(result) => reply["result"] = result,
        Err(error) => reply["error"] = json!(error),
    }
    println!("{reply}");
}
