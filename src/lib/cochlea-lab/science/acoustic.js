import { CochleaPlace as P } from './place.js';

/* 128-channel analytical signal approximation. See the sound reference chapter.
  Four identical complex poles at each characteristic frequency. */
const R = 32000,
  H = 160,
  K = 128;
const minP = P.place(8000),
  maxP = P.place(65);
const cf = Float64Array.from({ length: K }, (_, j) => P.freq(P.mix(minP, maxP, j / (K - 1))));
function filter(x, width = 1, frequencies = cf) {
  const frames = Math.ceil(x.length / H),
    z = new Float32Array(frames * frequencies.length);
  let max = 0;
  for (let k = 0; k < frequencies.length; k++) {
    const f = frequencies[k],
      a = Math.exp((-2 * Math.PI * 1.019 * P.erb(f) * width) / R),
      b = 1 - a;
    const c = a * Math.cos((2 * Math.PI * f) / R),
      s = a * Math.sin((2 * Math.PI * f) / R);
    let x1 = 0,
      x2 = 0,
      x3 = 0,
      x4 = 0,
      y1 = 0,
      y2 = 0,
      y3 = 0,
      y4 = 0,
      energy = 0,
      at = 0;
    for (let i = 0; i < x.length; i++) {
      let v = x1;
      x1 = c * x1 - s * y1 + b * x[i];
      y1 = c * y1 + s * v;
      v = x2;
      x2 = c * x2 - s * y2 + b * x1;
      y2 = c * y2 + s * v + b * y1;
      v = x3;
      x3 = c * x3 - s * y3 + b * x2;
      y3 = c * y3 + s * v + b * y2;
      v = x4;
      x4 = c * x4 - s * y4 + b * x3;
      y4 = c * y4 + s * v + b * y3;
      energy += x4 * x4 + y4 * y4;
      if ((i + 1) % H === 0 || i === x.length - 1) {
        const q = 2 * Math.sqrt(energy / (i + 1 - at * H));
        max = Math.max(max, q);
        z[k * frames + at++] = q;
        energy = 0;
      }
    }
  }
  return { z, frames, max };
}
function demo(id) {
  const N = R * 5,
    x = new Float32Array(N),
    w = 2 * Math.PI;
  let p = 0;
  for (let i = 0; i < N; i++) {
    let t = i / R,
      fade = Math.min(t * 16, (5 - t) * 16, 1),
      v = 0;
    if (id === 'glide') {
      p += (4000 * Math.pow(125 / 4000, t / 5)) / R;
      v = Math.sin(w * p);
    }
    if (id === 'chord') {
      const notes = [220, 329.62756, 440, 554.36526, 659.2551];
      for (let j = 0; j < notes.length; j++) {
        const dt = t - 0.36 * j;
        if (dt <= 0) continue;
        const q = w * notes[j] * dt;
        v +=
          ((Math.sin(q) + 0.31 * Math.sin(q * 2) + 0.15 * Math.sin(q * 3)) *
            (1 - Math.exp(-40 * dt)) *
            Math.exp(-0.45 * dt)) /
          3.5;
      }
    }
    if (id === 'sequence') {
      const j = Math.floor(t / 0.5),
        dt = t - j * 0.5,
        hz = [262, 330, 392, 494, 523, 659, 784, 988, 1047, 523][j];
      const q = w * dt * hz;
      v =
        (Math.sin(q) + 0.2 * Math.sin(q * 2) + 0.13 * Math.sin(q * 4.01)) *
        Math.min(1, dt * 95, (0.5 - dt) * 80) *
        Math.exp(-4 * dt) *
        (0.93 + 0.07 * Math.sin(w * 5 * t));
    }
    if (id === 'pair') {
      const dt = t % 1.25,
        df = [40, 100, 200, 400][Math.floor(t / 1.25)];
      v =
        0.47 *
        (Math.sin(w * t * 1000) + Math.sin(w * t * (1000 + df))) *
        Math.min(1, dt * 45, (1.25 - dt) * 45);
    }
    x[i] = v * fade;
  }
  return x;
}
export const CochleaAudio = { R, H, K, cf, demo, filter, minP, maxP };
