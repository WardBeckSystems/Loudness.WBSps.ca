# Loudness.WBSps.ca

The **loudness** meter of the Ward-Beck XTM: ITU-R BS.1770 K-weighting (the shelf and high-pass in `assembly/kweighting/`) and the momentary (400 ms) and short-term (3 s) LUFS integrators.

## Layout

| | |
|---|---|
| `assembly/` | AssemblyScript, compiled with the rest of the meter DSP into one WebAssembly module (`public/meter-dsp.wasm`) by [XTM.WBSps.ca](https://github.com/WardBeckSystems/XTM.WBSps.ca) (`npm run build:wasm`), where this repo is mounted as `Loudness.WBSps.ca/`. One function per file. |

The engine's shared parts (buffers, sample rate, calibration, `processBlock`) stay in the XTM's `assembly/core/`.

Copyright (c) 2026 Ward-Beck Systems (Ward-Beck.com - Ward-Beck.ca). All rights reserved.
Copyright (c) 2016 Tony Kuzub. All rights reserved.
