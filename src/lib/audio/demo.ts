import type { Cue } from "@/lib/audio/types";

const NOTES = [
  { f: 220, label: "La" },
  { f: 261.63, label: "Do" },
  { f: 329.63, label: "Mi" },
  { f: 392, label: "Sol" },
  { f: 329.63, label: "Mi" },
  { f: 246.94, label: "Si" },
  { f: 196, label: "Sol" },
  { f: 220, label: "La" },
];

export function makeEtude(sampleRate = 44100) {
  const step = 1.45;
  const dur = NOTES.length * step + 1.6;
  const n = Math.floor(sampleRate * dur);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const cues: Cue[] = [];
  NOTES.forEach((note, index) => {
    const t0 = index * step;
    const start = Math.floor(t0 * sampleRate);
    const end = Math.min(n, Math.floor((t0 + 2.4) * sampleRate));
    cues.push({ id: `plata-${index}`, sample: start, label: note.label });
    for (let i = start; i < end; i++) {
      const t = i / sampleRate - t0;
      const env = Math.exp(-t * 1.35) * Math.min(1, t * 50);
      const tone =
        Math.sin(2 * Math.PI * note.f * (i / sampleRate)) * 0.46 +
        Math.sin(2 * Math.PI * note.f * 2 * (i / sampleRate)) * 0.07;
      const v = tone * env;
      const pan = 0.28 * Math.sin(index * 0.9);
      left[i] += v * (0.72 - pan);
      right[i] += v * (0.72 + pan);
    }
  });
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < n; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.05;
    b1 = 0.985 * b1 + white * 0.04;
    b2 = 0.95 * b2 + white * 0.02;
    const bed = (b0 + b1 + b2) * 0.015 * Math.sin((Math.PI * i) / n);
    left[i] += bed;
    right[i] += bed * 0.85;
  }
  const delay = Math.round(0.27 * sampleRate);
  for (let i = delay; i < n; i++) {
    left[i] += right[i - delay] * 0.26;
    right[i] += left[i - delay] * 0.2;
  }
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  const gain = 0.86 / Math.max(peak, 1e-6);
  for (let i = 0; i < n; i++) {
    left[i] *= gain;
    right[i] *= gain;
  }
  return { channels: [left, right], sampleRate, cues };
}
