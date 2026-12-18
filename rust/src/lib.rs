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
//! Several flows at once: the flow the XTM meters (POST {flow}), and each flow that asks GET ?flow= (an M429 in AGILE
//! dialnorm asks for its input). Lazy: a flow is read and heard only while it was asked in the last minute ("lazy off
//! screen"); the model goes after two minutes of rest. Settings (flow, dialnorm) in programme.json beside the Tap log.
//!
//! dialnorm: the one that an M429 Codec Link sends in AC-3 from this flow, when one does (the link that is checked);
//! else the one set here.
//!
//! ```text
//! GET  /api/programme[?flow=]  {flow, state, error, programme, full, speech, gated, blocks, downmix, buildup,
//!                               dialnorm, dialnorm_from, dialnorm_for, agree, marks: [[start, end] …], history: [[t, lkfs] …], now}
//! POST /api/programme          {flow?, dialnorm? (1 … 31), clear?: true}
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
use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};
use std::time::Instant;

/// The dialnorm of a new Tap: 24, A/85's Target Loudness of −24 LKFS (A/85 section 6).
pub const DIALNORM_DEFAULT: u8 = 24;
/// A flow not asked for this long is forgotten, seconds.
const FORGET_S: u64 = 600;

/// The measure of one flow.
#[derive(Default)]
pub(crate) struct Meter {
    pub prog: gate::Programme,
    /// What it does now: RESTING (not asked), DOWNLOAD, LOADING, LISTENING, NO FLOW, ERROR.
    pub state: &'static str,
    pub asked: Option<Instant>,
    /// Bumped by CLEAR: the reader starts again.
    pub epoch: u64,
}

/// What the API and the threads share.
pub(crate) struct State {
    /// The flow the XTM meters.
    pub flow: String,
    pub dialnorm: u8,
    pub meters: HashMap<String, Meter>,
    /// The model's error (one Whisper for all flows).
    pub error: String,
}

impl State {
    /// The meter of `flow`, made on the first ask.
    pub fn meter(&mut self, flow: &str) -> &mut Meter {
        self.meters.entry(flow.to_string()).or_insert_with(|| Meter { state: "RESTING", ..Meter::default() })
    }
}

pub(crate) fn state() -> &'static Mutex<State> {
    static S: OnceLock<Mutex<State>> = OnceLock::new();
    S.get_or_init(|| {
        let v: Value = std::fs::read_to_string(file()).ok().and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_default();
        Mutex::new(State {
            flow: v["flow"].as_str().unwrap_or_default().to_string(),
            dialnorm: v["dialnorm"].as_u64().filter(|d| (1..=31).contains(d)).map_or(DIALNORM_DEFAULT, |d| d as u8),
            meters: HashMap::new(),
            error: String::new(),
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

/// The dialnorm that an M429 Codec Link sends in AC-3 from `flow`: (dialnorm, "M429 LINK n"). Why: AGREE checks the
/// stream that goes out, not a number typed twice. Asked through the router, so it works split or not.
fn sent_dialnorm(flow: &str) -> Option<(u8, String)> {
    let v = wbs_plugin::route_get("/api/codec", "").and_then(|r| wbs_plugin::params::reply_value(&r))?;
    v["links"].as_array()?.iter().find_map(|l| {
        let t = &l["tx"];
        (t["on"] == true && t["codec"] == "ac3" && t["src"] == flow).then(|| {
            let d = t["stats"]["dialnorm_now"].as_u64().or(t["dialnorm"].as_u64()).unwrap_or(DIALNORM_DEFAULT as u64);
            (d.clamp(1, 31) as u8, format!("M429 LINK {}", l["n"]))
        })
    })
}

/// GET /api/programme[?flow=]. Why: the XTM's chart draws it; an M429 in AGILE reads it; asking wakes the reader.
pub fn status(flow: Option<&str>) -> Value {
    let (f, set) = { let s = wbs_rackio::lock(state()); (flow.filter(|f| !f.is_empty()).unwrap_or(&s.flow).to_string(), s.dialnorm) };
    // Outside the lock: the codec plugin may be another process.
    let sent = if f.is_empty() { None } else { sent_dialnorm(&f) };
    let mut s = wbs_rackio::lock(state());
    let now = Instant::now();
    s.meters.retain(|_, m| m.asked.is_some_and(|t| now.duration_since(t).as_secs() < FORGET_S));
    let error = s.error.clone();
    if f.is_empty() {
        return json!({"model": "M437", "flow": "", "state": "OFF", "error": error, "dialnorm": set, "now": wbs_common::now_f64()});
    }
    let m = s.meter(&f);
    m.asked = Some(now);
    let r = m.prog.reading();
    let (dialnorm, from) = sent.unwrap_or((set, "SET".into()));
    json!({
        "model": "M437",
        "flow": f, "state": m.state, "error": error,
        "programme": num(r.programme), "full": num(r.full), "speech": (r.speech * 1000.0).round() / 1000.0,
        "gated": r.gated, "blocks": r.blocks,
        // A/85 5.2.7: the Lo/Ro downmix of a 5.1 flow, and how much louder it is than the surround mix
        "downmix": r.downmix.map(num), "buildup": r.downmix.filter(|d| d.is_finite() && r.programme.is_finite()).map(|d| ((d - r.programme) * 10.0).round() / 10.0),
        "dialnorm": dialnorm, "dialnorm_from": from,
        "dialnorm_for": gate::dialnorm_for(r.programme), "agree": gate::agrees(dialnorm, r.programme),
        "marks": m.prog.speech.iter().map(|(a, e)| json!([(a * 10.0).round() / 10.0, (e * 10.0).round() / 10.0])).collect::<Vec<_>>(),
        "history": m.prog.history.iter().map(|(t, v)| json!([t.round(), num(*v)])).collect::<Vec<_>>(),
        "now": wbs_common::now_f64(),
    })
}

/// Checks a flow ID. Why: it names a ring on the disk.
fn flow_id(v: &Value) -> Result<String, String> {
    let f = v.as_str().ok_or("flow: a flow ID")?;
    if f.len() > 128 || f.chars().any(|c| c.is_whitespace() || c == '/') {
        return Err("flow: a flow ID".into());
    }
    Ok(f.to_string())
}

/// POST /api/programme. Why: the XTM names the flow it meters, the face sets dialnorm, CLEAR starts a programme.
pub fn post(d: &Map<String, Value>) -> Result<Value, String> {
    {
        let mut s = wbs_rackio::lock(state());
        if let Some(f) = d.get("flow") {
            s.flow = flow_id(f)?;
        }
        if let Some(v) = d.get("dialnorm") {
            // A/52 5.4.2.8: 1 … 31; 0 is reserved
            s.dialnorm = v.as_u64().filter(|d| (1..=31).contains(d)).ok_or("dialnorm: 1 … 31")? as u8;
        }
        if d.get("clear") == Some(&Value::Bool(true)) {
            let f = s.flow.clone();
            if let Some(m) = s.meters.get_mut(&f) {
                m.prog = gate::Programme::default();
                m.epoch += 1;
            }
        }
        save(&s);
    }
    Ok(status(None))
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Two flows at once: the XTM's (POST) and one asked by name (GET ?flow=); dialnorm 1 … 31; no M429: SET.
    #[test]
    fn two_flows_and_the_dialnorm() {
        let obj = |v: Value| v.as_object().cloned().unwrap();
        let v = post(&obj(json!({"flow": "wbs-test-a", "dialnorm": 27}))).unwrap();
        assert_eq!((v["flow"].as_str(), v["dialnorm"].as_u64(), v["dialnorm_from"].as_str()), (Some("wbs-test-a"), Some(27), Some("SET")));
        assert_eq!(status(Some("wbs-test-b"))["flow"], "wbs-test-b");
        assert!(wbs_rackio::lock(state()).meters.contains_key("wbs-test-a") && wbs_rackio::lock(state()).meters.contains_key("wbs-test-b"));
        assert_eq!(status(None)["flow"], "wbs-test-a");
        assert!(post(&obj(json!({"dialnorm": 0}))).is_err() && post(&obj(json!({"flow": "a/b"}))).is_err());
    }
}
