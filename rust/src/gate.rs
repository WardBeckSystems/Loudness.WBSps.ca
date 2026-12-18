// Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
//! The PROGRAMME loudness of ATSC A/85:2026-07: the mean of the 400 ms BS.1770 blocks in which someone speaks.
//!
//! - BS.1770 without the relative gate ("BS.1770-1"), with the absolute gate of −70 LKFS, plus a dialogue gate, over
//!   the whole programme (A/85 5.1.1, 5.2.2, 5.2.4). The relative gate is no substitute for the dialogue gate.
//! - Under 8 % speech, the full mix stands in (A/85 5.2.5, "a minimum example value of 8 % speech detection").
//! - dialnorm agrees when it is within ±2 dB of the reading (A/85 section 6 and 7.1).
//!
//! The speech comes late: Whisper hears a phrase after it ends. A block waits SETTLE_S before it is counted, so that
//! the phrase it is in has been heard. Pure: the plugin's thread feeds it, the tests too.

use std::collections::VecDeque;

/// The absolute gate: the mean square of −70 LKFS.
pub const ABS_GATE_Z: f64 = 1.258_925_4e-7;
/// The share of speech under which the full mix stands in (A/85 5.2.5).
pub const SPEECH_MIN: f64 = 0.08;
/// The tolerance between dialnorm and the reading, dB (A/85 section 6, 7.1).
pub const AGREE_DB: f64 = 2.0;
/// How long a block waits for Whisper, seconds: the longest phrase (5 s), Whisper's time, and some to spare.
pub const SETTLE_S: f64 = 12.0;
/// How far back the marks and the history go, seconds (the chart's 5 minutes; the analysers hold no more).
pub const KEEP_S: f64 = 300.0;

/// LKFS of a mean square.
pub fn lkfs(z: f64) -> f64 {
    -0.691 + 10.0 * z.log10()
}

/// The dialnorm of a loudness: its whole number below full scale, 1 … 31 (ATSC A/52 5.4.2.8).
pub fn dialnorm_for(lkfs: f64) -> Option<u8> {
    lkfs.is_finite().then(|| (-lkfs).round().clamp(1.0, 31.0) as u8)
}

/// Tells if `dialnorm` agrees with `lkfs` within ±2 dB. None before a reading.
pub fn agrees(dialnorm: u8, lkfs: f64) -> Option<bool> {
    lkfs.is_finite().then(|| (-(dialnorm as f64) - lkfs).abs() <= AGREE_DB)
}

/// The reading.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Reading {
    /// PROGRAMME, LKFS: dialogue-gated, or the full mix under 8 % speech; −inf before the first block counts.
    pub programme: f64,
    /// The full mix with the absolute gate only, LKFS.
    pub full: f64,
    /// The share of the counted blocks with speech, 0 … 1.
    pub speech: f64,
    /// True when PROGRAMME is dialogue-gated.
    pub gated: bool,
    /// The blocks counted.
    pub blocks: u64,
    /// PROGRAMME of the Lo/Ro downmix (5.1 flows; A/85 5.2.7), gated alike; None for other flows.
    pub downmix: Option<f64>,
}

/// The sums of one programme.
#[derive(Default)]
pub struct Programme {
    /// Blocks not counted yet: (the time of their end, unix s; their weighted mean square).
    pending: VecDeque<(f64, f64, Option<f64>)>,
    /// The phrases with words: (start, end), unix s, oldest first.
    pub speech: VecDeque<(f64, f64)>,
    all: (f64, u64),
    said: (f64, u64),
    /// The downmix's sums, over the same blocks (all, said).
    dall: (f64, u64),
    dsaid: (f64, u64),
    /// PROGRAMME each second: (unix s, LKFS).
    pub history: VecDeque<(f64, f64)>,
}

impl Programme {
    /// Takes a 400 ms block that ends at `t`.
    pub fn block(&mut self, t: f64, z: f64) {
        self.block_with(t, z, None);
    }
    /// Takes a 400 ms block that ends at `t`, with its Lo/Ro downmix's mean square `d` (5.1 flows).
    pub fn block_with(&mut self, t: f64, z: f64, d: Option<f64>) {
        self.pending.push_back((t, z, d));
    }
    /// Takes a phrase that Whisper heard as words.
    pub fn words(&mut self, at: f64, end: f64) {
        self.speech.push_back((at, end));
    }
    /// Tells if a block that ends at `t` lies mostly in a phrase with words (its middle). Why: the cutter already pads a phrase by 300 ms.
    fn spoken(&self, t: f64) -> bool {
        let mid = t - 0.2;
        self.speech.iter().any(|(a, e)| mid >= *a && mid <= *e)
    }
    /// Counts the blocks older than SETTLE_S at `now`, and lets the old marks go.
    pub fn settle(&mut self, now: f64) {
        while let Some(&(t, z, d)) = self.pending.front() {
            if t > now - SETTLE_S {
                break;
            }
            self.pending.pop_front();
            if z > ABS_GATE_Z {
                // the downmix is gated by the same blocks (the surround mix's gate), so the two compare like for like
                let spoken = self.spoken(t);
                self.all = (self.all.0 + z, self.all.1 + 1);
                if spoken {
                    self.said = (self.said.0 + z, self.said.1 + 1);
                }
                if let Some(d) = d {
                    self.dall = (self.dall.0 + d, self.dall.1 + 1);
                    if spoken {
                        self.dsaid = (self.dsaid.0 + d, self.dsaid.1 + 1);
                    }
                }
            }
        }
        while self.speech.front().is_some_and(|(_, e)| *e < now - KEEP_S) {
            self.speech.pop_front();
        }
        let r = self.reading();
        if r.blocks > 0 && self.history.back().is_none_or(|(t, _)| now - t >= 1.0) {
            self.history.push_back((now, r.programme));
        }
        while self.history.front().is_some_and(|(t, _)| *t < now - KEEP_S) {
            self.history.pop_front();
        }
    }
    /// Gives the reading now.
    pub fn reading(&self) -> Reading {
        let m = |(z, n): (f64, u64)| if n > 0 { lkfs(z / n as f64) } else { f64::NEG_INFINITY };
        let speech = if self.all.1 > 0 { self.said.1 as f64 / self.all.1 as f64 } else { 0.0 };
        let gated = speech >= SPEECH_MIN;
        let downmix = (self.dall.1 > 0).then(|| if gated { m(self.dsaid) } else { m(self.dall) });
        Reading { programme: if gated { m(self.said) } else { m(self.all) }, full: m(self.all), speech, gated, blocks: self.all.1, downmix }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn z(l: f64) -> f64 {
        10f64.powf((l + 0.691) / 10.0)
    }

    /// Speech at −24 LKFS and loud music at −14 between it: PROGRAMME is the speech alone, −24, with no relative gate.
    #[test]
    fn programme_is_the_speech_blocks_alone() {
        let mut p = Programme::default();
        for k in 0..200 {
            let t = k as f64 * 0.1 + 0.4;
            let talk = (k / 20) % 2 == 0;
            p.block(t, if talk { z(-24.0) } else { z(-14.0) });
            if talk && k % 20 == 0 {
                p.words(t - 0.2, t + 1.6);
            }
        }
        p.settle(100.0);
        let r = p.reading();
        assert!(r.gated && (r.programme + 24.0).abs() < 0.05, "{r:?}");
        assert!((r.speech - 0.5).abs() < 0.06 && r.full > -17.0, "{r:?}");
    }

    /// Under 8 % speech the full mix stands in; nothing is counted before SETTLE_S; silence under −70 is not counted.
    #[test]
    fn little_speech_falls_back_and_blocks_wait_for_whisper() {
        let mut p = Programme::default();
        for k in 0..100 {
            p.block(k as f64 * 0.1, if k < 90 { z(-20.0) } else { 0.0 });
        }
        p.words(0.0, 0.3);
        p.settle(5.0);
        assert_eq!(p.reading().blocks, 0, "Whisper has not caught up yet");
        p.settle(60.0);
        let r = p.reading();
        assert!(!r.gated && (r.programme + 20.0).abs() < 0.01 && r.blocks == 90, "{r:?}");
    }

    #[test]
    fn dialnorm_and_agree() {
        assert_eq!((dialnorm_for(-24.4), dialnorm_for(-40.0), dialnorm_for(0.5), dialnorm_for(f64::NEG_INFINITY)), (Some(24), Some(31), Some(1), None));
        assert_eq!((agrees(24, -25.9), agrees(24, -26.5), agrees(24, f64::NEG_INFINITY)), (Some(true), Some(false), None));
    }
}
