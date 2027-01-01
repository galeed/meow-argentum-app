import { clamp } from "@/lib/audio/unit";

export type Coeff = { b0: number; b1: number; b2: number; a1: number; a2: number };
export type BiqType = "lp" | "hp" | "bp" | "notch" | "peak" | "ls" | "hs";

export function design(type: BiqType, freq: number, q: number, gainDb: number, sr: number): Coeff {
  const f = clamp(freq, 15, sr * 0.49);
  const w0 = (2 * Math.PI * f) / sr;
  const cos = Math.cos(w0);
  const sin = Math.sin(w0);
  const A = Math.pow(10, gainDb / 40);
  const alpha = sin / (2 * Math.max(0.05, q));
  let b0 = 1;
  let b1 = 0;
  let b2 = 0;
  let a0 = 1;
  let a1 = 0;
  let a2 = 0;
  if (type === "lp") {
    b0 = (1 - cos) / 2;
    b1 = 1 - cos;
    b2 = b0;
    a0 = 1 + alpha;
    a1 = -2 * cos;
    a2 = 1 - alpha;
  } else if (type === "hp") {
    b0 = (1 + cos) / 2;
    b1 = -(1 + cos);
    b2 = b0;
    a0 = 1 + alpha;
    a1 = -2 * cos;
    a2 = 1 - alpha;
  } else if (type === "bp") {
    b0 = alpha;
    b1 = 0;
    b2 = -alpha;
    a0 = 1 + alpha;
    a1 = -2 * cos;
    a2 = 1 - alpha;
  } else if (type === "notch") {
    b0 = 1;
    b1 = -2 * cos;
    b2 = 1;
    a0 = 1 + alpha;
    a1 = -2 * cos;
    a2 = 1 - alpha;
  } else if (type === "peak") {
    b0 = 1 + alpha * A;
    b1 = -2 * cos;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / Math.max(1e-6, A);
    a1 = -2 * cos;
    a2 = 1 - alpha / Math.max(1e-6, A);
  } else {
    const al = (sin / 2) * Math.sqrt(2);
    const sA = 2 * Math.sqrt(A) * al;
    if (type === "ls") {
      b0 = A * (A + 1 - (A - 1) * cos + sA);
      b1 = 2 * A * (A - 1 - (A + 1) * cos);
      b2 = A * (A + 1 - (A - 1) * cos - sA);
      a0 = A + 1 + (A - 1) * cos + sA;
      a1 = -2 * (A - 1 + (A + 1) * cos);
      a2 = A + 1 + (A - 1) * cos - sA;
    } else {
      b0 = A * (A + 1 + (A - 1) * cos + sA);
      b1 = -2 * A * (A - 1 + (A + 1) * cos);
      b2 = A * (A + 1 + (A - 1) * cos - sA);
      a0 = A + 1 - (A - 1) * cos + sA;
      a1 = 2 * (A - 1 - (A + 1) * cos);
      a2 = A + 1 - (A - 1) * cos - sA;
    }
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}

export function runBiq(data: Float32Array, c: Coeff, start = 0, end = data.length) {
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  const to = Math.min(end, data.length);
  for (let i = Math.max(0, start); i < to; i++) {
    const x0 = data[i];
    const y0 = c.b0 * x0 + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
    data[i] = Number.isFinite(y0) ? y0 : 0;
  }
}
