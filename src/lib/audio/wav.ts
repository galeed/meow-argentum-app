import { Mp3Encoder } from "@breezystack/lamejs";
import { f32ToI16, resampleLinear } from "@/lib/audio/unit";

export function encodeWav(channels: Float32Array[], sampleRate: number) {
  const count = Math.max(1, Math.min(2, channels.length));
  const frames = channels[0]?.length ?? 0;
  const block = count * 2;
  const buffer = new ArrayBuffer(44 + frames * block);
  const view = new DataView(buffer);
  const write = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + frames * block, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, count, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * block, true);
  view.setUint16(32, block, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, frames * block, true);
  const data = channels.slice(0, count).map(f32ToI16);
  let offset = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < count; c++) {
      view.setInt16(offset, data[c][i] ?? 0, true);
      offset += 2;
    }
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export function encodeRaw(channels: Float32Array[], sampleRate: number) {
  const count = Math.max(1, Math.min(2, channels.length));
  const frames = channels[0]?.length ?? 0;
  const data = channels.slice(0, count).map(f32ToI16);
  const out = new Int16Array(frames * count);
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < count; c++) out[i * count + c] = data[c][i] ?? 0;
  }
  return {
    blob: new Blob([out], { type: "application/octet-stream" }),
    note: `PCM 16-bit little-endian · ${sampleRate} Hz · ${count === 1 ? "mono" : "estéreo intercalado"}`,
  };
}

const MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];

export function encodeMp3(channels: Float32Array[], sampleRate: number) {
  let working = channels.slice(0, 2);
  let rate = sampleRate;
  if (!MP3_RATES.includes(rate)) {
    const target = 44100;
    const len = Math.max(1, Math.round(((working[0]?.length ?? 1) * target) / rate));
    working = working.map((channel) => resampleLinear(channel, len));
    rate = target;
  }
  if (working.length < 2 && working[0]) working = [working[0], working[0]];
  const left = f32ToI16(working[0] ?? new Float32Array());
  const right = f32ToI16(working[1] ?? working[0] ?? new Float32Array());
  const encoder = new Mp3Encoder(2, rate, 192);
  const block = 1152;
  const parts: Uint8Array[] = [];
  for (let i = 0; i < left.length; i += block) {
    const chunk = encoder.encodeBuffer(left.subarray(i, i + block), right.subarray(i, i + block));
    if (chunk.length) parts.push(new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength));
  }
  const end = encoder.flush();
  if (end.length) parts.push(new Uint8Array(end.buffer, end.byteOffset, end.byteLength));
  return new Blob(parts as BlobPart[], { type: "audio/mpeg" });
}

export function decodeRaw(
  buffer: ArrayBuffer,
  sampleRate: number,
  channelCount: number,
  bits: 8 | 16 | 32,
) {
  const view = new DataView(buffer);
  const width = bits / 8;
  const channels = Math.max(1, Math.min(2, channelCount));
  const frames = Math.floor(buffer.byteLength / (width * channels));
  const out = Array.from({ length: channels }, () => new Float32Array(Math.max(1, frames)));
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const offset = (i * channels + c) * width;
      let value = 0;
      if (bits === 16) value = view.getInt16(offset, true) / 32768;
      else if (bits === 8) value = (view.getUint8(offset) - 128) / 128;
      else value = view.getFloat32(offset, true);
      out[c][i] = value;
    }
  }
  return out;
}
