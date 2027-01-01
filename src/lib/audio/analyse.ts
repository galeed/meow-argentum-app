import { design, runBiq } from "@/lib/audio/biquad";
import type { Cue } from "@/lib/audio/types";
import { formatTime, gainToDb } from "@/lib/audio/unit";

export function analyse(channels: Float32Array[], sampleRate: number) {
  const n = channels[0]?.length ?? 0;
  let peak = 0;
  let sumSq = 0;
  let dc = 0;
  let clips = 0;
  const count = Math.max(1, n * channels.length);
  for (const channel of channels) {
    let mean = 0;
    for (let i = 0; i < channel.length; i++) mean += channel[i];
    dc += mean / Math.max(1, channel.length);
    for (let i = 0; i < channel.length; i++) {
      const v = channel[i];
      const a = Math.abs(v);
      if (a > peak) peak = a;
      sumSq += v * v;
      if (a >= 0.999) clips++;
    }
  }
  let weighted = 0;
  let weightedCount = 0;
  for (const channel of channels) {
    const copy = new Float32Array(channel);
    runBiq(copy, design("hp", 70, 0.5, 0, sampleRate));
    runBiq(copy, design("hs", 1500, 0.7, 4, sampleRate));
    for (let i = 0; i < copy.length; i++) weighted += copy[i] * copy[i];
    weightedCount += copy.length;
  }
  const lufs = -0.691 + 10 * Math.log10(Math.max(1e-12, weighted / Math.max(1, weightedCount)));
  return {
    seconds: n / Math.max(1, sampleRate),
    samples: n,
    channels: channels.length,
    sampleRate,
    peakDb: gainToDb(peak),
    rmsDb: gainToDb(Math.sqrt(sumSq / count)),
    dc: dc / Math.max(1, channels.length),
    clips,
    lufs,
  };
}

export function analysisText(name: string, channels: Float32Array[], sampleRate: number, cues: Cue[]) {
  const info = analyse(channels, sampleRate);
  const lines = [
    `Meow Argentum — ${name}`,
    `Frecuencia\t${info.sampleRate} Hz`,
    `Canales\t${info.channels === 1 ? "mono" : "estéreo"}`,
    `Duración\t${formatTime(info.samples, info.sampleRate)}`,
    `Muestras\t${info.samples}`,
    `Pico\t${info.peakDb.toFixed(2)} dBFS`,
    `RMS\t${info.rmsDb.toFixed(2)} dB`,
    `LUFS aprox.\t${info.lufs.toFixed(1)}`,
    `DC\t${info.dc.toFixed(5)}`,
    `Recortes\t${info.clips}`,
    "",
    "Marcas",
  ];
  if (!cues.length) lines.push("(ninguna)");
  for (const cue of [...cues].sort((a, b) => a.sample - b.sample)) {
    lines.push(`${formatTime(cue.sample, sampleRate)}\t${cue.label}`);
  }
  return lines.join("\n");
}
