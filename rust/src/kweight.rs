// Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
//! The K-weighting of ITU-R BS.1770 at any sample rate: a high shelf, then a high-pass (the formulas of the
//! recommendation's 48 kHz filters, moved to the rate by the bilinear transform with prewarping).

/// One biquad: its coefficients and its state.
#[derive(Clone, Copy, Debug, Default)]
pub struct Biquad {
    b: [f64; 3],
    a: [f64; 2],
    x: [f64; 2],
    y: [f64; 2],
}

impl Biquad {
    /// Filters one sample.
    pub fn step(&mut self, x0: f64) -> f64 {
        let y0 = self.b[0] * x0 + self.b[1] * self.x[0] + self.b[2] * self.x[1] - self.a[0] * self.y[0] - self.a[1] * self.y[1];
        self.x = [x0, self.x[0]];
        self.y = [y0, self.y[0]];
        y0
    }
}

/// The two stages of the K-weighting at `rate` Hz.
pub fn k_filter(rate: f64) -> [Biquad; 2] {
    let (f0, g, q) = (1681.974450955533, 3.999843853973347, 0.7071752369554196);
    let k = (std::f64::consts::PI * f0 / rate).tan();
    let vh = 10f64.powf(g / 20.0);
    let vb = vh.powf(0.4996667741545416);
    let a0 = 1.0 + k / q + k * k;
    let shelf = Biquad {
        b: [(vh + vb * k / q + k * k) / a0, 2.0 * (k * k - vh) / a0, (vh - vb * k / q + k * k) / a0],
        a: [2.0 * (k * k - 1.0) / a0, (1.0 - k / q + k * k) / a0],
        ..Biquad::default()
    };
    let (f0, q) = (38.13547087602444, 0.5003270373238773);
    let k = (std::f64::consts::PI * f0 / rate).tan();
    let d = 1.0 + k / q + k * k;
    let hp = Biquad { b: [1.0, -2.0, 1.0], a: [2.0 * (k * k - 1.0) / d, (1.0 - k / q + k * k) / d], ..Biquad::default() };
    [shelf, hp]
}

/// The weight of channel `ch` of `n` (BS.1770 table 3): 5.1 = L R C LFE Ls Rs, the LFE left out, the surrounds +1.5 dB.
pub fn weight(ch: usize, n: usize) -> f64 {
    match (n, ch) {
        (6, 3) => 0.0,
        (6, 4 | 5) => 1.41,
        _ => 1.0,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// BS.1770-4 table 1 and 2 at 48 kHz.
    #[test]
    fn the_48_khz_coefficients_are_those_of_the_recommendation() {
        let [s, h] = k_filter(48_000.0);
        let near = |a: f64, b: f64| (a - b).abs() < 1e-9;
        assert!(near(s.b[0], 1.53512485958697) && near(s.b[1], -2.69169618940638) && near(s.b[2], 1.19839281085285), "{s:?}");
        assert!(near(s.a[0], -1.69065929318241) && near(s.a[1], 0.73248077421585), "{s:?}");
        assert!(near(h.a[0], -1.99004745483398) && near(h.a[1], 0.99007225036621), "{h:?}");
    }

    /// BS.1770-4: a 997 Hz sine at 0 dBFS in one channel reads −3.01 LKFS, at 48 kHz and at 44.1 kHz.
    #[test]
    fn a_full_scale_997_hz_sine_reads_minus_3_01() {
        for rate in [48_000.0, 44_100.0] {
            let [mut a, mut b] = k_filter(rate);
            let n = rate as usize * 4;
            let z: f64 = (0..n).map(|i| {
                let x = (2.0 * std::f64::consts::PI * 997.0 * i as f64 / rate).sin();
                let y = b.step(a.step(x));
                if i >= n / 2 { y * y } else { 0.0 }
            }).sum::<f64>() / (n / 2) as f64;
            let l = crate::gate::lkfs(z);
            assert!((l + 3.01).abs() < 0.02, "{rate}: {l}");
        }
    }
}
