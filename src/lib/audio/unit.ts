export const MAX_SECONDS = 12 * 60;

export function dbToGain(db: number) {
  return Math.pow(10, db / 20);
}

export function gainToDb(gain: number) {
  return 20 * Math.log10(Math.max(1e-12, Math.abs(gain)));
}

export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function uid() {
  return crypto.randomUUID();
}

export function formatTime(samples: number, sampleRate: number) {
  const safe = Number.isFinite(samples) ? Math.max(0, samples) : 0;
  const rate = sampleRate > 0 ? sampleRate : 44100;
  const total = safe / rate;
  const mins = Math.floor(total / 60);
  const secs = total - mins * 60;
  return `${mins}:${secs.toFixed(3).padStart(6, "0")}`;
}

export function stem(name: string) {
  const base = name.replace(/\.[^.]+$/, "").trim();
  return base || "cinta";
}

export function resampleLinear(src: Float32Array, newLen: number) {
  const out = new Float32Array(Math.max(1, newLen | 0));
  if (src.length === 0) return out;
  if (src.length === 1 || out.length === 1) {
    out.fill(src[0] ?? 0);
    return out;
  }
  const scale = (src.length - 1) / (out.length - 1);
  for (let i = 0; i < out.length; i++) {
    const x = i * scale;
    const i0 = Math.floor(x);
    const i1 = Math.min(src.length - 1, i0 + 1);
    const f = x - i0;
    out[i] = src[i0] * (1 - f) + src[i1] * f;
  }
  return out;
}

export function f32ToI16(src: Float32Array) {
  const out = new Int16Array(src.length);
  for (let i = 0; i < src.length; i++) {
    const s = Math.max(-1, Math.min(1, src[i]));
    out[i] = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767);
  }
  return out;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

export function assertDuration(samples: number, sampleRate: number) {
  if (samples / sampleRate > MAX_SECONDS + 0.01) {
    throw new Error("El resultado supera 12 minutos, el máximo de este editor.");
  }
}
