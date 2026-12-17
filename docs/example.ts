// The loudness of 1 s of a 1 kHz tone at -18 dBFS on the left and right channels: -18 LUFS.
// The functions take the engine as a plain object, so they run with no page and no audio card.
import { computeKWeightingCoefficients, kShelfStep, kHighPassStep } from '../web/dsp/k-weighting';
import { toLufs } from '../web/dsp/loudness';

const fs = 48000, engine: any = {};
computeKWeightingCoefficients(engine, fs);
const shelf = { x1: 0, x2: 0, y1: 0, y2: 0 }, pass = { x1: 0, x2: 0, y1: 0, y2: 0 };
let z = 0;
for (let i = 0; i < fs; i++) {
  const x = 10 ** (-18 / 20) * Math.sin(2 * Math.PI * 1000 * i / fs);
  z += kHighPassStep(engine, pass, kShelfStep(engine, shelf, x)) ** 2 / fs;
}
console.log(toLufs(2 * z).toFixed(1)); // two channels: -18.0
