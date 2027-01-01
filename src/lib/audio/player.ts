import { MAX_SECONDS } from "@/lib/audio/unit";

export type Monitor = { volume: number; balance: number; speed: number };

type StopListener = (sample: number | null) => void;

const listeners = new Set<() => void>();
const stopListeners = new Set<StopListener>();

let audio: AudioContext | null = null;
let source: AudioBufferSourceNode | null = null;
let gain: GainNode | null = null;
let panner: StereoPannerNode | null = null;
let analyserL: AnalyserNode | null = null;
let analyserR: AnalyserNode | null = null;
let mute: GainNode | null = null;
let splitter: ChannelSplitterNode | null = null;
let playing = false;
let recording = false;
let speed = 1;
let sampleRate = 44100;
let anchorSample = 0;
let anchorTime = 0;
let loopOn = false;
let loopStart = 0;
let loopEnd = 0;
let lastSample: number | null = null;
let recStop: (() => Promise<{ channels: Float32Array[]; sampleRate: number } | null>) | null = null;
let workletReady = false;
const timeL = new Uint8Array(1024);
const timeR = new Uint8Array(1024);
const freq = new Uint8Array(256);

function emit() {
  for (const listener of listeners) listener();
}

async function context() {
  if (!audio) audio = new AudioContext();
  if (audio.state === "suspended") await audio.resume();
  if (!gain || !panner || !analyserL || !analyserR || !mute || !splitter) {
    gain = audio.createGain();
    panner = audio.createStereoPanner();
    analyserL = audio.createAnalyser();
    analyserR = audio.createAnalyser();
    analyserL.fftSize = 512;
    analyserR.fftSize = 512;
    mute = audio.createGain();
    mute.gain.value = 0;
    splitter = audio.createChannelSplitter(2);
    gain.connect(panner);
    panner.connect(audio.destination);
    panner.connect(splitter);
    splitter.connect(analyserL, 0);
    splitter.connect(analyserR, 1);
    analyserL.connect(mute);
    analyserR.connect(mute);
    mute.connect(audio.destination);
  }
  return audio;
}

function currentSample() {
  if (!playing || !audio) return lastSample;
  const elapsed = (audio.currentTime - anchorTime) * speed;
  let sample = anchorSample + elapsed * sampleRate;
  if (loopOn && loopEnd > loopStart) {
    const span = loopEnd - loopStart;
    sample = loopStart + ((((sample - loopStart) % span) + span) % span);
  }
  return Math.max(0, Math.floor(sample));
}

export const player = {
  get playing() {
    return playing;
  },
  get recording() {
    return recording;
  },
  get lastSample() {
    return lastSample;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  onStop(listener: StopListener) {
    stopListeners.add(listener);
    return () => {
      stopListeners.delete(listener);
    };
  },
  currentSample,
  stop() {
    const sample = currentSample();
    if (source) {
      source.onended = null;
      try {
        source.stop();
      } catch {
        /* already stopped */
      }
      source.disconnect();
      source = null;
    }
    const was = playing;
    playing = false;
    lastSample = sample;
    if (was) {
      emit();
      for (const listener of stopListeners) listener(sample);
    }
  },
  async play(
    channels: Float32Array[],
    rate: number,
    from: number,
    to: number,
    monitor: Monitor,
    loop: boolean,
  ) {
    if (!channels[0]?.length) return;
    const ctx = await context();
    this.stop();
    const buffer = ctx.createBuffer(channels.length, channels[0].length, rate);
    channels.forEach((channel, index) => buffer.copyToChannel(channel as Float32Array<ArrayBuffer>, index));
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    speed = clampSpeed(monitor.speed);
    node.playbackRate.value = speed;
    gain!.gain.value = monitor.volume;
    panner!.pan.value = clampPan(monitor.balance);
    const fromSample = Math.max(0, Math.min(channels[0].length - 1, from));
    const toSample = Math.max(fromSample + 1, Math.min(channels[0].length, to));
    loopOn = loop && toSample - fromSample > rate * 0.05;
    loopStart = fromSample;
    loopEnd = toSample;
    if (loopOn) {
      node.loop = true;
      node.loopStart = fromSample / rate;
      node.loopEnd = toSample / rate;
    }
    node.connect(gain!);
    sampleRate = rate;
    anchorSample = fromSample;
    anchorTime = ctx.currentTime;
    lastSample = fromSample;
    node.onended = () => {
      if (source !== node) return;
      const sample = currentSample();
      playing = false;
      source = null;
      lastSample = loopOn ? fromSample : toSample;
      emit();
      for (const listener of stopListeners) listener(sample ?? lastSample);
    };
    source = node;
    playing = true;
    node.start(0, fromSample / rate);
    emit();
  },
  setMonitor(monitor: Monitor) {
    const next = clampSpeed(monitor.speed);
    if (gain) gain.gain.value = monitor.volume;
    if (panner) panner.pan.value = clampPan(monitor.balance);
    if (playing && audio && source && next !== speed) {
      const sample = currentSample() ?? anchorSample;
      speed = next;
      source.playbackRate.value = speed;
      anchorSample = sample;
      anchorTime = audio.currentTime;
    } else {
      speed = next;
      if (source) source.playbackRate.value = speed;
    }
  },
  levels() {
    if (!analyserL || !analyserR) return { l: 0, r: 0 };
    analyserL.getByteTimeDomainData(timeL);
    analyserR.getByteTimeDomainData(timeR);
    return { l: peakByte(timeL), r: peakByte(timeR) };
  },
  frequency() {
    if (!playing || !analyserL) return null;
    analyserL.getByteFrequencyData(freq);
    return freq;
  },
  async startRec() {
    const ctx = await context();
    this.stop();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false },
    });
    const input = ctx.createMediaStreamSource(stream);
    const chunks: Float32Array[][] = [];
    let node: AudioNode | null = null;
    if (!workletReady) {
      try {
        const url = URL.createObjectURL(
          new Blob(
            [
              `class ArgentumRec extends AudioWorkletProcessor{process(inputs){const input=inputs[0];if(input&&input[0]){const copy=[];for(let i=0;i<input.length;i++)copy.push(input[i].slice());this.port.postMessage(copy);}return true}}registerProcessor("argentum-rec",ArgentumRec);`,
            ],
            { type: "text/javascript" },
          ),
        );
        await ctx.audioWorklet.addModule(url);
        URL.revokeObjectURL(url);
        workletReady = true;
      } catch {
        workletReady = false;
      }
    }
    if (workletReady) {
      const worklet = new AudioWorkletNode(ctx, "argentum-rec");
      worklet.port.onmessage = (event: MessageEvent<Float32Array[]>) => {
        if (Array.isArray(event.data)) chunks.push(event.data);
      };
      input.connect(worklet);
      worklet.connect(mute!);
      node = worklet;
    } else {
      const processor = ctx.createScriptProcessor(4096, 2, 2);
      processor.onaudioprocess = (event) => {
        const frame: Float32Array[] = [];
        for (let i = 0; i < event.inputBuffer.numberOfChannels; i++) {
          frame.push(new Float32Array(event.inputBuffer.getChannelData(i)));
        }
        chunks.push(frame);
      };
      input.connect(processor);
      processor.connect(mute!);
      node = processor;
    }
    input.connect(splitter!);
    recording = true;
    emit();
    recStop = async () => {
      recording = false;
      stream.getTracks().forEach((track) => track.stop());
      input.disconnect();
      node?.disconnect();
      recStop = null;
      emit();
      if (!chunks.length) return null;
      return { channels: concatChunks(chunks), sampleRate: ctx.sampleRate };
    };
  },
  async decode(buffer: ArrayBuffer) {
    const ctx = await context();
    const audioBuf = await ctx.decodeAudioData(buffer.slice(0));
    const count = Math.min(2, audioBuf.numberOfChannels);
    const channels: Float32Array[] = [];
    for (let i = 0; i < count; i++) channels.push(audioBuf.getChannelData(i).slice());
    if ((channels[0]?.length ?? 0) / audioBuf.sampleRate > MAX_SECONDS) {
      throw new Error("Esa cinta pasa de 12 minutos.");
    }
    return { channels, sampleRate: audioBuf.sampleRate };
  },
  async stopRec() {
    if (!recStop) {
      recording = false;
      return null;
    }
    return recStop();
  },
};

function clampSpeed(value: number) {
  return Math.max(0.25, Math.min(2, value || 1));
}
function clampPan(value: number) {
  return Math.max(-1, Math.min(1, value || 0));
}
function peakByte(data: Uint8Array) {
  let peak = 0;
  for (let i = 0; i < data.length; i++) {
    const v = Math.abs(data[i] - 128) / 128;
    if (v > peak) peak = v;
  }
  return peak;
}
function concatChunks(chunks: Float32Array[][]) {
  const count = Math.max(1, ...chunks.map((frame) => frame.length));
  const length = chunks.reduce((sum, frame) => sum + (frame[0]?.length ?? 0), 0);
  const out = Array.from({ length: Math.min(2, count) }, () => new Float32Array(length));
  let offset = 0;
  for (const frame of chunks) {
    const n = frame[0]?.length ?? 0;
    for (let c = 0; c < out.length; c++) {
      const src = frame[Math.min(c, frame.length - 1)];
      if (src) out[c].set(src, offset);
    }
    offset += n;
  }
  return out;
}
