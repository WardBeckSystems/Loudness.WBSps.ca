// Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
//! The M437 PROGRAMME loudness (ATSC A/85) in the Tap: one flow, measured as A/85:2026-07 asks for long-form content,
//! and the dialnorm that agrees with it.
//!
//! ```text
//!   the flow the XTM meters (POST /api/programme {flow})
//!     ├► K-weighting, 100 ms parts, 400 ms blocks (75 % overlap), absolute gate −70 LKFS, no relative gate ──┐
//!     └► 16 kHz mono ► phrases ► Whisper (its own thread, two cores at most) ► the phrases with words ────────┤
//!                                                    gate.rs: the blocks in a phrase with words = PROGRAMME ◄┘
//! ```
//!
//! Lazy: it reads and hears only while a page asked for the reading in the last minute ("lazy off screen"); the model
//! goes after two minutes of rest. Settings (flow, dialnorm) in programme.json beside the Tap log.
//!
//! ```text
//! GET  /api/programme   {flow, state, error, programme, full, speech, gated, blocks, dialnorm, dialnorm_for, agree,
//!                        marks: [[start, end] …], history: [[t, lkfs] …], now}
//! POST /api/programme   {flow?, dialnorm? (1 … 31), clear?: true}
//! ```
//!
//! Papers: ATSC A/85 (https://www.atsc.org/atsc-documents/a85-techniques-for-establishing-and-maintaining-audio-loudness-for-digital-television/),
//! ATSC A/52:2018 section 5.4.2.8 (dialnorm).

pub mod gate;
pub mod kweight;
mod plugin;
mod run;

pub use run::{has_words, Measure};

pub use plugin::plug;

use serde_json::{json, Map, Value};
use std::sync::{Mutex, OnceLock};
use std::time::Instant;

/// The dialnorm of a new Tap: 24, A/85's Target Loudness of −24 LKFS (A/85 section 6).
pub const DIALNORM_DEFAULT: u8 = 24;

/// What the API and the threads share.
pub(crate) struct State {
    pub flow: String,
    pub dialnorm: u8,
    pub prog: gate::Programme,
    /// What it does now: OFF (no flow), RESTING (no page asked), DOWNLOAD, LOADING, LISTENING, NO FLOW, ERROR.
    pub state: &'static str,
    pub error: String,
    pub asked: Option<Instant>,
    /// Bumped by a new flow and by CLEAR: the reader starts again.
    pub epoch: u64,
}

pub(crate) fn state() -> &'static Mutex<State> {
    static S: OnceLock<Mutex<State>> = OnceLock::new();
    S.get_or_init(|| {
        let v: Value = std::fs::read_to_string(file()).ok().and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_default();
        Mutex::new(State {
            flow: v["flow"].as_str().unwrap_or_default().to_string(),
            dialnorm: v["dialnorm"].as_u64().filter(|d| (1..=31).contains(d)).map_or(DIALNORM_DEFAULT, |d| d as u8),
            prog: gate::Programme::default(),
            state: "OFF",
            error: String::new(),
            asked: None,
            epoch: 0,
        })
    })
}

fn file() -> std::path::PathBuf {
    wbs_log::log_path().with_file_name("programme.json")
}

fn save(s: &State) {
    let _ = std::fs::write(file(), json!({"flow": s.flow, "dialnorm": s.dialnorm}).to_string());
}

fn num(v: f64) -> Value {
    if v.is_finite() { json!((v * 10.0).round() / 10.0) } else { Value::Null }
}

/// GET /api/programme. Why: the XTM's chart draws it; asking also wakes the reader.
pub fn status() -> Value {
    let mut s = wbs_rackio::lock(state());
    s.asked = Some(Instant::now());
    let r = s.prog.reading();
    json!({
        "model": "M437",
        "flow": s.flow, "state": s.state, "error": s.error,
        "programme": num(r.programme), "full": num(r.full), "speech": (r.speech * 1000.0).round() / 1000.0,
        "gated": r.gated, "blocks": r.blocks,
        "dialnorm": s.dialnorm, "dialnorm_for": gate::dialnorm_for(r.programme), "agree": gate::agrees(s.dialnorm, r.programme),
        "marks": s.prog.speech.iter().map(|(a, e)| json!([(a * 10.0).round() / 10.0, (e * 10.0).round() / 10.0])).collect::<Vec<_>>(),
        "history": s.prog.history.iter().map(|(t, v)| json!([t.round(), num(*v)])).collect::<Vec<_>>(),
        "now": wbs_common::now_f64(),
    })
}

/// POST /api/programme. Why: the XTM names the flow it meters, the face sets dialnorm, CLEAR starts a programme.
pub fn post(d: &Map<String, Value>) -> Result<Value, String> {
    {
        let mut s = wbs_rackio::lock(state());
        if let Some(f) = d.get("flow") {
            let f = f.as_str().ok_or("flow: a flow ID")?;
            if f.len() > 128 || f.chars().any(char::is_whitespace) {
                return Err("flow: a flow ID".into());
            }
            if f != s.flow {
                s.flow = f.to_string();
                s.prog = gate::Programme::default();
                s.epoch += 1;
            }
        }
        if let Some(v) = d.get("dialnorm") {
            // A/52 5.4.2.8: 1 … 31; 0 is reserved
            s.dialnorm = v.as_u64().filter(|d| (1..=31).contains(d)).ok_or("dialnorm: 1 … 31")? as u8;
        }
        if d.get("clear") == Some(&Value::Bool(true)) {
            s.prog = gate::Programme::default();
            s.epoch += 1;
        }
        save(&s);
    }
    Ok(status())
}
