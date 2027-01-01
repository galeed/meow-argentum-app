import type { Cue } from "@/lib/audio/types";
import { assertDuration, dbToGain, resampleLinear } from "@/lib/audio/unit";

export function conform(
  clip: Float32Array[],
  clipRate: number,
  destRate: number,
  destChannels: number,
) {
  let channels = clip;
  if (clipRate !== destRate && clip[0]) {
    const len = Math.max(1, Math.round((clip[0].length * destRate) / clipRate));
    channels = channels.map((channel) => resampleLinear(channel, len));
  }
  if (!channels.length) return [new Float32Array(1)];
  if (channels.length === destChannels) return channels;
  if (destChannels <= 1) {
    const out = new Float32Array(channels[0].length);
    for (let i = 0; i < out.length; i++) {
      let sum = 0;
      for (const channel of channels) sum += channel[i] ?? 0;
      out[i] = sum / channels.length;
    }
    return [out];
  }
  if (channels.length === 1) return [channels[0], new Float32Array(channels[0])];
  return channels.slice(0, destChannels);
}

export function deleteRange(channels: Float32Array[], start: number, end: number) {
  const cut = Math.max(0, end - start);
  return channels.map((channel) => {
    const len = Math.max(1, channel.length - cut);
    const out = new Float32Array(len);
    const head = Math.min(start, channel.length);
    out.set(channel.subarray(0, head));
    if (end < channel.length) out.set(channel.subarray(end), head);
    return out;
  });
}

export function insertAt(channels: Float32Array[], at: number, clip: Float32Array[]) {
  const base = channels[0]?.length ?? 0;
  const add = clip[0]?.length ?? 0;
  assertDuration(base + add, 44100);
  return channels.map((channel, index) => {
    const src = clip[Math.min(index, clip.length - 1)] ?? new Float32Array(add);
    const out = new Float32Array(channel.length + src.length);
    const head = Math.min(at, channel.length);
    out.set(channel.subarray(0, head));
    out.set(src, head);
    out.set(channel.subarray(head), head + src.length);
    return out;
  });
}

export function mixAt(channels: Float32Array[], at: number, clip: Float32Array[], gain: number) {
  const add = clip[0]?.length ?? 0;
  const len = Math.max(channels[0]?.length ?? 1, at + add);
  assertDuration(len, 44100);
  return channels.map((channel, index) => {
    const out = new Float32Array(len);
    out.set(channel);
    const src = clip[Math.min(index, clip.length - 1)];
    if (!src) return out;
    for (let i = 0; i < src.length; i++) out[at + i] += src[i] * gain;
    return out;
  });
}

export function replaceRange(channels: Float32Array[], start: number, end: number, clip: Float32Array[]) {
  return insertAt(deleteRange(channels, start, end), start, clip);
}

export function crossfadeRange(channels: Float32Array[], start: number, end: number, clip: Float32Array[]) {
  const n = Math.max(1, end - start);
  const fitted = (clip.length ? clip : [new Float32Array(n)]).map((channel) => resampleLinear(channel, n));
  return channels.map((channel, index) => {
    const src = fitted[Math.min(index, fitted.length - 1)];
    const out = new Float32Array(channel);
    for (let i = 0; i < n && start + i < out.length; i++) {
      const t = n <= 1 ? 1 : i / (n - 1);
      const fadeOut = Math.cos((t * Math.PI) / 2);
      const fadeIn = Math.sin((t * Math.PI) / 2);
      out[start + i] = channel[start + i] * fadeOut + src[i] * fadeIn;
    }
    return out;
  });
}

export function remapCues(cues: Cue[], start: number, oldEnd: number, newEnd: number): Cue[] {
  const oldLen = oldEnd - start;
  const newLen = newEnd - start;
  const delta = newLen - oldLen;
  return cues.flatMap((cue) => {
    if (cue.sample < start) return [cue];
    if (cue.sample >= oldEnd) return [{ ...cue, sample: Math.max(0, cue.sample + delta) }];
    if (oldLen <= 0 || newLen <= 0) return [];
    return [{ ...cue, sample: Math.round(start + ((cue.sample - start) / oldLen) * newLen) }];
  });
}

export function nearestZero(channel: Float32Array, index: number, radius: number) {
  const a = Math.max(1, index - radius);
  const b = Math.min(channel.length - 1, index + radius);
  let best = index;
  let bestDist = radius + 1;
  for (let i = a; i <= b; i++) {
    const prev = channel[i - 1];
    const next = channel[i];
    if ((prev <= 0 && next >= 0) || (prev >= 0 && next <= 0)) {
      const dist = Math.abs(i - index);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
  }
  return best;
}

export function mergeParts(
  parts: { channels: Float32Array[]; sampleRate: number }[],
  fadeSec: number,
) {
  const rate = parts[0]?.sampleRate ?? 44100;
  const count = Math.max(1, ...parts.map((part) => part.channels.length));
  const conformed = parts.map((part) => conform(part.channels, part.sampleRate, rate, count));
  const fade = Math.max(0, Math.round(fadeSec * rate));
  let total = 0;
  conformed.forEach((channels, index) => {
    const n = channels[0]?.length ?? 0;
    total += index === 0 ? n : Math.max(0, n - Math.min(fade, n, total));
  });
  assertDuration(Math.max(1, total), rate);
  const out = Array.from({ length: count }, () => new Float32Array(Math.max(1, total)));
  let cursor = 0;
  conformed.forEach((channels, index) => {
    const n = channels[0]?.length ?? 0;
    if (index === 0) {
      for (let c = 0; c < count; c++) out[c].set(channels[c] ?? new Float32Array());
      cursor = n;
      return;
    }
    const overlap = Math.min(fade, n, cursor);
    for (let c = 0; c < count; c++) {
      const src = channels[c];
      if (!src) continue;
      for (let i = 0; i < overlap; i++) {
        const t = overlap <= 1 ? 1 : i / (overlap - 1);
        out[c][cursor - overlap + i] = out[c][cursor - overlap + i] * (1 - t) + src[i] * t;
      }
      for (let i = overlap; i < n; i++) out[c][cursor - overlap + i] = src[i];
    }
    cursor = cursor - overlap + n;
  });
  return { channels: out, sampleRate: rate };
}

export function splitEvery(channels: Float32Array[], sampleRate: number, seconds: number) {
  const size = Math.max(1, Math.round(seconds * sampleRate));
  const parts: Float32Array[][] = [];
  const length = channels[0]?.length ?? 0;
  for (let at = 0; at < length; at += size) {
    parts.push(channels.map((channel) => channel.slice(at, Math.min(length, at + size))));
  }
  return parts;
}

export function splitAt(channels: Float32Array[], points: number[]) {
  const length = channels[0]?.length ?? 0;
  const marks = [0, ...points.filter((point) => point > 0 && point < length), length]
    .filter((point, index, all) => all.indexOf(point) === index)
    .sort((a, b) => a - b);
  const parts: Float32Array[][] = [];
  for (let i = 0; i < marks.length - 1; i++) {
    const a = marks[i];
    const b = marks[i + 1];
    if (b - a < 64) continue;
    parts.push(channels.map((channel) => channel.slice(a, b)));
  }
  return parts;
}

export function splitLoud(channels: Float32Array[], sampleRate: number, threshDb: number, minSec: number) {
  const thresh = dbToGain(threshDb);
  const min = Math.max(1, Math.round(minSec * sampleRate));
  const length = channels[0]?.length ?? 0;
  const parts: Float32Array[][] = [];
  let i = 0;
  const loud = (index: number) => {
    let peak = 0;
    for (const channel of channels) peak = Math.max(peak, Math.abs(channel[index] ?? 0));
    return peak >= thresh;
  };
  while (i < length) {
    while (i < length && !loud(i)) i++;
    const start = i;
    while (i < length && loud(i)) i++;
    if (i - start >= min) parts.push(channels.map((channel) => channel.slice(start, i)));
  }
  return parts;
}
