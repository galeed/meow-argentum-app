import assert from "node:assert/strict";
import { analyse } from "@/lib/audio/analyse";
import { deleteRange } from "@/lib/audio/edits";
import { applyEffect } from "@/lib/audio/effects";
import { compileExpr } from "@/lib/audio/expr";
import { fft } from "@/lib/audio/fft";
import { encodeWav } from "@/lib/audio/wav";

const sr = 44100;
const sine = new Float32Array(sr);
for (let i = 0; i < sine.length; i++) sine[i] = Math.sin((2 * Math.PI * 440 * i) / sr) * 0.25;

const maximized = applyEffect({
  id: "maximize",
  channels: [sine],
  sampleRate: sr,
  start: 0,
  end: sine.length,
  mask: [true],
  params: { db: 0 },
});
let peak = 0;
for (const sample of maximized.channels[0]) peak = Math.max(peak, Math.abs(sample));
assert.ok(peak > 0.98 && peak < 1.02, `peak ${peak}`);

const reversed = applyEffect({
  id: "reverse",
  channels: [sine],
  sampleRate: sr,
  start: 0,
  end: sine.length,
  mask: [true],
  params: {},
});
assert.ok(Math.abs(reversed.channels[0][0] - sine[sine.length - 1]) < 1e-5);

const faded = applyEffect({
  id: "fadeIn",
  channels: [sine],
  sampleRate: sr,
  start: 0,
  end: sine.length,
  mask: [true],
  params: { curve: "lineal" },
});
assert.ok(Math.abs(faded.channels[0][0]) < 0.002);

const cut = deleteRange([sine], 0, 100);
assert.equal(cut[0].length, sine.length - 100);

assert.equal(compileExpr("1+2*3")({ t: 0, n: 0, sr, x: 0, l: 0, r: 0 }), 7);
assert.equal(compileExpr("sin(0)")({ t: 0, n: 0, sr, x: 0, l: 0, r: 0 }), 0);

const re = new Float32Array(8);
const im = new Float32Array(8);
re[0] = 1;
fft(re, im, false);
fft(re, im, true);
assert.ok(Math.abs(re[0] - 1) < 1e-6);

const wav = await encodeWav([sine], sr).arrayBuffer();
const header = new TextDecoder().decode(new Uint8Array(wav).slice(0, 4));
assert.equal(header, "RIFF");

const info = analyse([sine], sr);
assert.ok(info.peakDb < -10);

console.log("dsp ok");
