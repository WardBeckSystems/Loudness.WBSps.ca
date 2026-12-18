// Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
//! The reader and the ear of the PROGRAMME loudness: two threads.
//! - `run`: reads the flow, K-weights it into 400 ms blocks, cuts its 16 kHz mono into phrases.
//! - `hear`: Whisper (tiny.en, two threads) tells which phrases have words; its sound labels ("(music)") are no words.

use crate::{kweight, state};
use std::collections::HashMap;
use std::sync::mpsc::{sync_channel, Receiver, RecvTimeoutError};
use std::time::{Duration, Instant};
use wbs_rackio::{lock, Reader, MAX_BLOCK, MAX_CHANNELS};
use wbs_speech::cut::{Cutter, Phrase, To16k};
use wbs_speech::model::Model;
use wbs_speech::whisper::{pool, Ear};

/// A page must have asked within this time, or it rests (lazy off screen).
const AWAKE: Duration = Duration::from_secs(60);
/// The model goes after this much rest. Why: it takes 300 MB or more.
const KEEP: Duration = Duration::from_secs(120);
const READ: Duration = Duration::from_millis(30);
const REST: Duration = Duration::from_millis(500);
/// Whisper's size. Why: tiny tells speech from music well enough (tools/Business Case/2026-12-17, the test) at the least CPU.
const SIZE: &str = "tiny";
const THREADS: usize = 2;

/// The measure of samples: K-weighted 400 ms blocks (75 % overlap) and 16 kHz mono phrases.
/// Why: apart from the flow, so that a test feeds it a recording.
/// The Lo/Ro downmix levels: A/52 cmixlev and surmixlev '00', −3 dB each (the M429's AC-3 carries these).
pub const DOWNMIX_C: f64 = std::f64::consts::FRAC_1_SQRT_2;
pub const DOWNMIX_S: f64 = std::f64::consts::FRAC_1_SQRT_2;

/// One 400 ms block: its end (unix s), its weighted mean square, and the Lo/Ro downmix's (5.1 only).
pub type Block = (f64, f64, Option<f64>);

pub struct Measure {
    rate: f64,
    k: Vec<[kweight::Biquad; 2]>,
    /// The squares of the current 100 ms part, per channel, and its samples.
    part: Vec<f64>,
    n: usize,
    /// The last four 100 ms parts (weighted mean squares).
    parts: Vec<f64>,
    /// The same for the Lo/Ro downmix of a 5.1 flow (L R C LFE Ls Rs), A/85 5.2.7.
    dpart: f64,
    dparts: Vec<f64>,
    to16: To16k,
    cutter: Cutter,
}

impl Measure {
    pub fn new(rate: u32, channels: usize) -> Measure {
        let rate = rate.max(1);
        Measure { rate: rate as f64, k: vec![kweight::k_filter(rate as f64); channels], part: vec![0.0; channels], n: 0, parts: Vec::new(), dpart: 0.0, dparts: Vec::new(), to16: To16k::new(rate), cutter: Cutter::default() }
    }
    /// Takes `block` (one Vec per channel) whose last sample is at `at` (unix s). Gives the 400 ms blocks
    /// (end time, weighted mean square) and the phrases that ended.
    pub fn push(&mut self, block: &[Vec<f32>], at: f64) -> (Vec<Block>, Vec<Phrase>) {
        let mut blocks = Vec::new();
        let per = (self.rate / 10.0) as usize; // 100 ms
        let chs = block.len().min(self.k.len());
        let frames = block.first().map_or(0, Vec::len);
        let five1 = chs == 6;
        let mut y6 = [0.0f64; 6];
        for i in 0..frames {
            for (c, x) in block.iter().take(chs).enumerate() {
                let [a, b] = &mut self.k[c];
                let y = b.step(a.step(x[i] as f64));
                self.part[c] += y * y;
                if five1 {
                    y6[c] = y;
                }
            }
            if five1 {
                // K-weighting is linear: the downmix of the weighted channels is the weighted downmix
                let lo = y6[0] + DOWNMIX_C * y6[2] + DOWNMIX_S * y6[4];
                let ro = y6[1] + DOWNMIX_C * y6[2] + DOWNMIX_S * y6[5];
                self.dpart += lo * lo + ro * ro;
            }
            self.n += 1;
            if self.n == per {
                let z: f64 = self.part.iter().enumerate().map(|(c, s)| kweight::weight(c, chs) * s / per as f64).sum();
                self.part.iter_mut().for_each(|s| *s = 0.0);
                self.n = 0;
                self.parts.push(z);
                if self.parts.len() > 4 {
                    self.parts.remove(0);
                }
                if five1 {
                    self.dparts.push(self.dpart / per as f64);
                    self.dpart = 0.0;
                    if self.dparts.len() > 4 {
                        self.dparts.remove(0);
                    }
                }
                if self.parts.len() == 4 {
                    let d = (five1 && self.dparts.len() == 4).then(|| self.dparts.iter().sum::<f64>() / 4.0);
                    blocks.push((at - (frames - 1 - i) as f64 / self.rate, self.parts.iter().sum::<f64>() / 4.0, d));
                }
            }
        }
        let k = 1.0 / block.len().max(1) as f32;
        let mono: Vec<f32> = (0..frames).map(|i| block.iter().map(|c| c[i]).sum::<f32>() * k).collect();
        (blocks, self.cutter.push(&self.to16.push(&mono), at))
    }
}

/// One open flow.
struct Open {
    r: Reader,
    cursor: usize,
    m: Measure,
}

impl Open {
    fn new(flow: &str) -> Option<Open> {
        let r = Reader::open(flow).filter(|r| (1..=MAX_CHANNELS).contains(&r.channels()))?;
        let cursor = r.head().unwrap_or(0);
        let m = Measure::new(r.rate(), r.channels());
        Some(Open { r, cursor, m })
    }
    /// Reads what is new: gives the 400 ms blocks and the phrases that ended.
    fn read(&mut self) -> (Vec<Block>, Vec<Phrase>) {
        let (mut blocks, mut phrases) = (Vec::new(), Vec::new());
        let len = self.r.len().max(1);
        let Some(head) = self.r.head() else { return (blocks, phrases) };
        let rate = self.r.rate().max(1) as f64;
        let mut left = (head + len - self.cursor) % len;
        if left > len / 5 * 4 {
            (self.cursor, left) = ((head + len - MAX_BLOCK) % len, MAX_BLOCK);
        }
        while left > 0 {
            let n = left.min(MAX_BLOCK);
            let block = self.r.read(self.cursor, n);
            self.cursor = (self.cursor + n) % len;
            left -= n;
            let (b, p) = self.m.push(&block, wbs_common::now_f64() - left as f64 / rate);
            blocks.extend(b);
            phrases.extend(p);
        }
        (blocks, phrases)
    }
}

/// Runs the reader until the Tap stops, and starts the ear. Each flow asked in the last minute is read.
pub(crate) fn run() {
    let (tx, rx) = sync_channel::<(String, u64, Phrase)>(16);
    wbs_plugin::spawn_named("programme-whisper", move || hear(&rx));
    let mut open: HashMap<String, (u64, Option<Open>)> = HashMap::new();
    let mut tried = Instant::now();
    while !wbs_common::is_shutting_down() {
        // The flows to read: (flow, epoch).
        let want: Vec<(String, u64)> = {
            let mut s = lock(state());
            let mut w = Vec::new();
            for (f, m) in s.meters.iter_mut() {
                if m.asked.is_some_and(|t| t.elapsed() <= AWAKE) {
                    w.push((f.clone(), m.epoch));
                } else {
                    m.state = "RESTING";
                }
            }
            w
        };
        open.retain(|f, (e, _)| want.iter().any(|(g, h)| g == f && h == e));
        let retry = tried.elapsed() >= Duration::from_secs(1);
        if retry {
            tried = Instant::now();
        }
        for (f, e) in &want {
            let slot = open.entry(f.clone()).or_insert((*e, None));
            if slot.1.is_none() && retry {
                slot.1 = Open::new(f);
                if slot.1.is_none() {
                    lock(state()).meter(f).state = "NO FLOW";
                }
            }
            let Some(o) = slot.1.as_mut() else { continue };
            let (blocks, phrases) = o.read();
            {
                let mut s = lock(state());
                let m = s.meter(f);
                if m.epoch == *e {
                    blocks.into_iter().for_each(|(t, z, d)| m.prog.block_with(t, z, d));
                    m.prog.settle(wbs_common::now_f64());
                    if m.state == "NO FLOW" || m.state == "RESTING" {
                        m.state = "LISTENING";
                    }
                }
            }
            for p in phrases {
                let _ = tx.try_send((f.clone(), *e, p)); // a full queue: that phrase is not heard, its blocks count as no speech
            }
        }
        std::thread::sleep(if want.is_empty() { REST } else { READ });
    }
}

/// Tells if Whisper's text has words: its sound labels in brackets or parentheses are none.
pub fn has_words(text: &str) -> bool {
    let mut depth = 0i32;
    text.chars().any(|c| match c {
        '(' | '[' | '*' | '♪' => { depth += 1; false }
        ')' | ']' => { depth -= 1; false }
        _ => depth <= 0 && c.is_alphabetic(),
    })
}

/// The ear: loads Whisper at the first phrase, marks the phrases with words, lets the model go after KEEP.
fn hear(rx: &Receiver<(String, u64, Phrase)>) {
    let pool = pool(THREADS);
    let mut ear: Option<Ear> = None;
    let mut last = Instant::now();
    let mut retry: Option<Instant> = None;
    let all = |st: &'static str| lock(state()).meters.values_mut().for_each(|m| if m.state != "RESTING" && m.state != "NO FLOW" { m.state = st });
    while !wbs_common::is_shutting_down() {
        let (flow, epoch, p) = match rx.recv_timeout(Duration::from_millis(500)) {
            Ok(x) => x,
            Err(RecvTimeoutError::Timeout) => {
                if ear.is_some() && last.elapsed() > KEEP {
                    ear = None;
                }
                continue;
            }
            Err(_) => return,
        };
        last = Instant::now();
        if ear.is_none() {
            if retry.is_some_and(|t| t.elapsed() < Duration::from_secs(20)) {
                continue;
            }
            let m = Model::of(SIZE, "en");
            let got = (|| {
                if !m.here() {
                    all("DOWNLOAD");
                    m.fetch(&|| !wbs_common::is_shutting_down(), &|_| {})?;
                }
                all("LOADING");
                Ear::load(&m.dir(), "en")
            })();
            match got {
                Ok(e) => {
                    ear = Some(e);
                    retry = None;
                    lock(state()).error.clear();
                    all("LISTENING");
                }
                Err(e) => {
                    wbs_log::warn("programme", &e);
                    all("ERROR");
                    lock(state()).error = e;
                    retry = Some(Instant::now());
                    continue;
                }
            }
        }
        let Some(e) = ear.as_mut() else { continue };
        let heard = match &pool { Some(pl) => pl.install(|| e.hear(&p.pcm)), None => e.hear(&p.pcm) };
        let mut s = lock(state());
        if let Some(m) = s.meters.get_mut(&flow).filter(|m| m.epoch == epoch) {
            if heard.as_deref().is_ok_and(has_words) {
                m.prog.words(p.at, p.end);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn sound_labels_are_no_words() {
        use super::has_words;
        assert!(has_words("Good evening") && has_words("(laughs) Okay, we're moving."));
        assert!(!has_words("(upbeat music)") && !has_words("[MUSIC]") && !has_words("♪") && !has_words(""));
    }

    /// A/85 5.2.7: the same tone in phase in L, C and R reads 2.9 dB louder in the Lo/Ro downmix (the "Loudness
    /// build-up"); in the surrounds alone 4.5 dB softer; a stereo flow has no downmix.
    #[test]
    fn the_downmix_of_5_1() {
        use super::Measure;
        let rate = 48_000;
        let tone: Vec<f32> = (0..rate * 2).map(|i| (0.1 * (2.0 * std::f64::consts::PI * 997.0 * i as f64 / rate as f64).sin()) as f32).collect();
        let quiet = vec![0.0f32; tone.len()];
        let lkfs = |z: f64| -0.691 + 10.0 * z.log10();
        let last = |chans: Vec<&Vec<f32>>| {
            let block: Vec<Vec<f32>> = chans.into_iter().cloned().collect();
            let (b, _) = Measure::new(rate as u32, block.len()).push(&block, 2.0);
            *b.last().unwrap()
        };
        let (_, z, d) = last(vec![&tone, &tone, &tone, &quiet, &quiet, &quiet]);
        let up = lkfs(d.unwrap()) - lkfs(z);
        assert!((up - 2.87).abs() < 0.05, "L C R in phase: {up:.2} dB");
        let (_, z, d) = last(vec![&quiet, &quiet, &quiet, &quiet, &tone, &tone]);
        let up = lkfs(d.unwrap()) - lkfs(z);
        assert!((up + 4.5).abs() < 0.05, "the surrounds: {up:.2} dB");
        assert!(last(vec![&tone, &tone]).2.is_none(), "stereo: no downmix");
    }
}
