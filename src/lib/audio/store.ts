import { create } from "zustand";
import { analysisText, analyse } from "@/lib/audio/analyse";
import { makeEtude } from "@/lib/audio/demo";
import {
  conform,
  crossfadeRange,
  deleteRange,
  insertAt,
  mergeParts,
  mixAt,
  nearestZero,
  remapCues,
  replaceRange,
  splitAt,
  splitEvery,
  splitLoud,
} from "@/lib/audio/edits";
import { applyEffect, defaultParams, getEffect } from "@/lib/audio/effects";
import { compileExpr } from "@/lib/audio/expr";
import { player } from "@/lib/audio/player";
import type { Clip, Cue, Doc, Hist, Params } from "@/lib/audio/types";
import { assertDuration, clamp, downloadBlob, stem, uid } from "@/lib/audio/unit";
import { decodeRaw, encodeMp3, encodeRaw, encodeWav } from "@/lib/audio/wav";

export type Overlay =
  | null
  | { kind: "effects" }
  | { kind: "tools" }
  | { kind: "help" }
  | { kind: "new" }
  | { kind: "raw" }
  | { kind: "close" }
  | { kind: "effect"; id: string }
  | { kind: "tool"; id: string }
  | { kind: "menu" };

export type ChainStep = { id: string; effect: string; params: Params };

type Monitor = { volume: number; balance: number; speed: number };

type State = {
  docs: Doc[];
  activeId: string | null;
  clip: Clip;
  undo: Record<string, Hist[]>;
  redo: Record<string, Hist[]>;
  status: string;
  busy: boolean;
  loop: boolean;
  follow: boolean;
  spectrum: boolean;
  snap: boolean;
  monitor: Monitor;
  chain: ChainStep[];
  userPresets: Record<string, { name: string; values: Params }[]>;
  overlay: Overlay;
  pendingRaw: { buffer: ArrayBuffer; name: string } | null;
  takes: number;
  boot: () => void;
  setOverlay: (overlay: Overlay) => void;
  setStatus: (status: string) => void;
  active: () => Doc | null;
  setActive: (id: string) => void;
  requestClose: (id?: string) => void;
  closeDoc: (id: string) => void;
  undoEdit: () => void;
  redoEdit: () => void;
  cut: () => void;
  copy: () => void;
  paste: () => void;
  pasteNew: () => void;
  mix: () => void;
  replace: () => void;
  crossfade: () => void;
  deleteSel: () => void;
  trim: () => void;
  insertSilence: (seconds: number) => void;
  selectAll: () => void;
  setSelection: (selection: [number, number]) => void;
  setPlayhead: (sample: number) => void;
  setView: (view: [number, number]) => void;
  zoom: (factor: number) => void;
  zoomAll: () => void;
  zoomSelection: () => void;
  snapEdges: () => void;
  toggleMask: (index: number) => void;
  setMask: (mode: "left" | "right" | "both") => void;
  toggleFlag: (flag: "loop" | "follow" | "spectrum" | "snap") => void;
  setMonitor: (patch: Partial<Monitor>) => void;
  addCue: () => void;
  renameCue: (id: string, label: string) => void;
  removeCue: (id: string) => void;
  find: (kind: "peak" | "silence" | "clip") => void;
  apply: (id: string, params: Params) => Promise<void>;
  preview: (id: string, params: Params) => Promise<void>;
  addChain: (effect: string) => void;
  updateChain: (id: string, params: Params) => void;
  removeChain: (id: string) => void;
  applyChain: (all: boolean) => Promise<void>;
  savePreset: (effect: string, name: string, values: Params) => void;
  removePreset: (effect: string, name: string) => void;
  merge: (ids: string[], fadeMs: number) => void;
  split: (mode: "cues" | "silence" | "every", seconds?: number) => void;
  create: (spec: {
    kind: "silence" | "tone" | "noise" | "expr";
    seconds: number;
    rate: number;
    stereo: boolean;
    freq: number;
    color: "white" | "pink";
    expr: string;
  }) => void;
  openFile: (file: File) => Promise<void>;
  commitRaw: (rate: number, channels: number, bits: 8 | 16 | 32) => void;
  exportDoc: (kind: "wav" | "mp3" | "raw" | "txt") => Promise<void>;
  exportAll: () => void;
  play: (mode: "head" | "selection") => Promise<void>;
  stop: () => void;
  toggleRecord: () => Promise<void>;
  nudge: (samples: number) => void;
  notePlayhead: (sample: number) => void;
};

const PRESETS_KEY = "meow-argentum-presets";
const CHAIN_KEY = "meow-argentum-chain";
let booted = false;

function openingTape() {
  const etude = makeEtude();
  const length = etude.channels[0].length;
  return makeDoc({
    name: "Estudio en plata",
    sampleRate: etude.sampleRate,
    channels: etude.channels,
    cues: etude.cues,
    selection: [Math.floor(length * 0.18), Math.floor(length * 0.62)],
    modified: false,
  });
}

const OPENING = openingTape();

function wait() {
  return new Promise((resolve) => setTimeout(resolve, 24));
}

function makeDoc(input: {
  name: string;
  sampleRate: number;
  channels: Float32Array[];
  cues?: Cue[];
  selection?: [number, number];
  modified?: boolean;
}): Doc {
  const length = Math.max(1, input.channels[0]?.length ?? 1);
  const selection = input.selection ?? [0, length];
  return {
    id: uid(),
    name: input.name,
    sampleRate: input.sampleRate,
    channels: input.channels,
    cues: input.cues ?? [],
    selection: [clamp(selection[0], 0, length), clamp(Math.max(selection[0], selection[1]), 0, length)],
    view: [0, length],
    playhead: 0,
    mask: input.channels.map(() => true),
    modified: input.modified ?? true,
    rev: 1,
  };
}

function fit(doc: Doc, channels: Float32Array[], sampleRate: number, cues: Cue[], selection?: [number, number]): Doc {
  const length = Math.max(1, channels[0]?.length ?? 1);
  const sel = selection ?? doc.selection;
  const start = clamp(Math.min(sel[0], sel[1]), 0, length);
  const end = clamp(Math.max(sel[0], sel[1]), 0, length);
  const span = Math.max(32, doc.view[1] - doc.view[0]);
  return {
    ...doc,
    channels,
    sampleRate,
    cues,
    selection: [start, end],
    playhead: clamp(doc.playhead, 0, length),
    view: [0, length].map((_, index) => (index === 0 ? clamp(doc.view[0], 0, Math.max(0, length - 32)) : clamp(Math.max(doc.view[0] + 32, doc.view[1]), Math.min(length, span), length))) as [number, number],
    mask: channels.map((_, index) => doc.mask[index] !== false),
    modified: true,
    rev: doc.rev + 1,
  };
}

function historyOf(doc: Doc): Hist {
  return {
    channels: doc.channels,
    cues: doc.cues.map((cue) => ({ ...cue })),
    selection: [...doc.selection],
    playhead: doc.playhead,
    sampleRate: doc.sampleRate,
    mask: [...doc.mask],
  };
}

function pushUndo(undo: Record<string, Hist[]>, doc: Doc) {
  const stack = [...(undo[doc.id] ?? []), historyOf(doc)];
  let bytes = stack.reduce((sum, entry) => sum + entry.channels.reduce((inner, channel) => inner + channel.byteLength, 0), 0);
  while (stack.length > 1 && (bytes > 48_000_000 || stack.length > 10)) {
    const removed = stack.shift();
    if (!removed) break;
    bytes -= removed.channels.reduce((inner, channel) => inner + channel.byteLength, 0);
  }
  return { ...undo, [doc.id]: stack };
}

function renderExpr(expr: string, seconds: number, rate: number, stereo: boolean) {
  const fn = compileExpr(expr);
  const n = Math.max(1, Math.round(clamp(seconds, 0.05, 180) * rate));
  assertDuration(n, rate);
  const left = new Float32Array(n);
  const right = stereo ? new Float32Array(n) : null;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const l = clamp(fn({ t, n: i, sr: rate, x: 0, l: 0, r: 0 }), -1, 1);
    left[i] = l;
    if (right) right[i] = clamp(fn({ t, n: i, sr: rate, x: 0, l, r: 0 }), -1, 1);
  }
  return right ? [left, right] : [left];
}

function tone(seconds: number, rate: number, stereo: boolean, freq: number) {
  const n = Math.max(1, Math.round(clamp(seconds, 0.05, 180) * rate));
  assertDuration(n, rate);
  const left = new Float32Array(n);
  const right = stereo ? new Float32Array(n) : null;
  for (let i = 0; i < n; i++) {
    const env = Math.min(1, i / (rate * 0.01)) * Math.min(1, (n - i) / (rate * 0.02));
    const v = Math.sin((2 * Math.PI * freq * i) / rate) * 0.45 * env;
    left[i] = v;
    if (right) right[i] = v;
  }
  return right ? [left, right] : [left];
}

function noise(seconds: number, rate: number, stereo: boolean, color: "white" | "pink") {
  const n = Math.max(1, Math.round(clamp(seconds, 0.05, 180) * rate));
  assertDuration(n, rate);
  const make = () => {
    const out = new Float32Array(n);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < n; i++) {
      const white = Math.random() * 2 - 1;
      if (color === "white") out[i] = white * 0.25;
      else {
        b0 = 0.997 * b0 + white * 0.05;
        b1 = 0.985 * b1 + white * 0.04;
        b2 = 0.95 * b2 + white * 0.02;
        out[i] = (b0 + b1 + b2) * 0.11;
      }
    }
    return out;
  };
  return stereo ? [make(), make()] : [make()];
}

function silence(seconds: number, rate: number, stereo: boolean) {
  const n = Math.max(1, Math.round(clamp(seconds, 0.05, 180) * rate));
  assertDuration(n, rate);
  return stereo ? [new Float32Array(n), new Float32Array(n)] : [new Float32Array(n)];
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const useArgentum = create<State>((set, get) => ({
  docs: [OPENING],
  activeId: OPENING.id,
  clip: null,
  undo: {},
  redo: {},
  status: "Estudio en plata. Espacio reproduce. El audio no sale de aquí.",
  busy: false,
  loop: false,
  follow: true,
  spectrum: true,
  snap: false,
  monitor: { volume: 0.9, balance: 0, speed: 1 },
  chain: [],
  userPresets: {},
  overlay: null,
  pendingRaw: null,
  takes: 1,
  boot: () => {
    if (booted) return;
    booted = true;
    set({
      userPresets: readJson(PRESETS_KEY, {}),
      chain: readJson<ChainStep[]>(CHAIN_KEY, []),
    });
  },
  setOverlay: (overlay) => set({ overlay }),
  setStatus: (status) => set({ status }),
  active: () => get().docs.find((doc) => doc.id === get().activeId) ?? null,
  setActive: (id) => {
    player.stop();
    set({ activeId: id });
  },
  requestClose: (id) => {
    const doc = get().docs.find((item) => item.id === (id ?? get().activeId));
    if (!doc) return;
    if (doc.modified) set({ overlay: { kind: "close" }, activeId: doc.id });
    else get().closeDoc(doc.id);
  },
  closeDoc: (id) => {
    player.stop();
    const docs = get().docs.filter((doc) => doc.id !== id);
    const undo = { ...get().undo };
    const redo = { ...get().redo };
    delete undo[id];
    delete redo[id];
    set({
      docs,
      undo,
      redo,
      activeId: get().activeId === id ? (docs[0]?.id ?? null) : get().activeId,
      overlay: get().overlay?.kind === "close" ? null : get().overlay,
      status: docs.length ? "Cinta cerrada." : "No hay cintas abiertas.",
    });
  },
  undoEdit: () => restore(get, set, "undo"),
  redoEdit: () => restore(get, set, "redo"),
  cut: () => {
    const doc = get().active();
    if (!doc || !selectionOf(doc)) return set({ status: "Nada que cortar." });
    const [start, end] = doc.selection;
    set({ clip: { channels: doc.channels.map((channel) => channel.slice(start, end)), sampleRate: doc.sampleRate } });
    commit(get, set, doc, deleteRange(doc.channels, start, end), doc.sampleRate, remapCues(doc.cues, start, end, start), [start, start], "Cortado al portapapeles.");
  },
  copy: () => {
    const doc = get().active();
    if (!doc || !selectionOf(doc)) return set({ status: "Nada que copiar." });
    const [start, end] = doc.selection;
    set({
      clip: { channels: doc.channels.map((channel) => channel.slice(start, end)), sampleRate: doc.sampleRate },
      status: "Copiado.",
    });
  },
  paste: () => pasteLike(get, set, "insert"),
  pasteNew: () => {
    const clip = get().clip;
    if (!clip) return set({ status: "El portapapeles está vacío." });
    const doc = makeDoc({ name: "Pegado", sampleRate: clip.sampleRate, channels: clip.channels.map((channel) => new Float32Array(channel)) });
    set({ docs: [...get().docs, doc], activeId: doc.id, status: "El portapapeles es una cinta nueva." });
  },
  mix: () => pasteLike(get, set, "mix"),
  replace: () => pasteLike(get, set, "replace"),
  crossfade: () => pasteLike(get, set, "cross"),
  deleteSel: () => {
    const doc = get().active();
    if (!doc || !selectionOf(doc)) return set({ status: "Nada que borrar." });
    const [start, end] = doc.selection;
    commit(get, set, doc, deleteRange(doc.channels, start, end), doc.sampleRate, remapCues(doc.cues, start, end, start), [start, start], "Tramo borrado.");
  },
  trim: () => {
    const doc = get().active();
    if (!doc || !selectionOf(doc)) return set({ status: "Selecciona lo que quieres conservar." });
    const [start, end] = doc.selection;
    const channels = doc.channels.map((channel) => channel.slice(start, end));
    const cues = doc.cues
      .filter((cue) => cue.sample >= start && cue.sample < end)
      .map((cue) => ({ ...cue, sample: cue.sample - start }));
    commit(get, set, doc, channels, doc.sampleRate, cues, [0, channels[0].length], "Recortado a la selección.");
  },
  insertSilence: (seconds) => {
    const doc = get().active();
    if (!doc) return;
    const at = selectionOf(doc) ? doc.selection[0] : doc.playhead;
    const gap = silence(seconds, doc.sampleRate, doc.channels.length > 1);
    try {
      commit(get, set, doc, insertAt(doc.channels, at, gap), doc.sampleRate, remapCues(doc.cues, at, at, at + gap[0].length), [at, at + gap[0].length], "Silencio insertado.");
    } catch (error) {
      set({ status: error instanceof Error ? error.message : "No se pudo insertar." });
    }
  },
  selectAll: () => {
    const doc = get().active();
    if (!doc) return;
    patch(set, doc.id, { selection: [0, doc.channels[0].length] });
  },
  setSelection: (selection) => {
    const doc = get().active();
    if (!doc) return;
    const length = doc.channels[0].length;
    const start = clamp(Math.min(selection[0], selection[1]), 0, length);
    const end = clamp(Math.max(selection[0], selection[1]), 0, length);
    patch(set, doc.id, { selection: [start, end] });
  },
  setPlayhead: (sample) => {
    const doc = get().active();
    if (!doc) return;
    patch(set, doc.id, { playhead: clamp(sample, 0, doc.channels[0].length) });
  },
  setView: (view) => {
    const doc = get().active();
    if (!doc) return;
    const length = doc.channels[0].length;
    const span = Math.max(32, view[1] - view[0]);
    const start = clamp(view[0], 0, Math.max(0, length - span));
    patch(set, doc.id, { view: [start, Math.min(length, start + span)] });
  },
  zoom: (factor) => {
    const doc = get().active();
    if (!doc) return;
    const length = doc.channels[0].length;
    const span = Math.max(32, (doc.view[1] - doc.view[0]) / factor);
    const focus = clamp(doc.playhead, doc.view[0], doc.view[1]);
    const start = clamp(focus - span * 0.35, 0, Math.max(0, length - span));
    patch(set, doc.id, { view: [start, Math.min(length, start + span)] });
  },
  zoomAll: () => {
    const doc = get().active();
    if (!doc) return;
    patch(set, doc.id, { view: [0, doc.channels[0].length] });
  },
  zoomSelection: () => {
    const doc = get().active();
    if (!doc || !selectionOf(doc)) return set({ status: "No hay selección." });
    patch(set, doc.id, { view: [...doc.selection] });
  },
  snapEdges: () => {
    const doc = get().active();
    if (!doc || !get().snap || !selectionOf(doc)) return;
    const radius = Math.round(doc.sampleRate * 0.015);
    const channel = doc.channels[0];
    let start = nearestZero(channel, doc.selection[0], radius);
    let end = nearestZero(channel, doc.selection[1], radius);
    if (end <= start) end = Math.min(channel.length, start + 1);
    patch(set, doc.id, { selection: [start, end] });
  },
  toggleMask: (index) => {
    const doc = get().active();
    if (!doc || doc.channels.length < 2) return;
    const mask = doc.mask.map((on, i) => (i === index ? !on : on));
    if (mask.every((on) => !on)) mask[index] = true;
    patch(set, doc.id, { mask });
  },
  setMask: (mode) => {
    const doc = get().active();
    if (!doc) return;
    const mask = doc.channels.map((_, index) => mode === "both" || (mode === "left" ? index === 0 : index === 1));
    patch(set, doc.id, { mask });
  },
  toggleFlag: (flag) => set({ [flag]: !get()[flag] }),
  setMonitor: (patchMonitor) => {
    const monitor = { ...get().monitor, ...patchMonitor };
    set({ monitor });
    player.setMonitor(monitor);
  },
  addCue: () => {
    const doc = get().active();
    if (!doc) return;
    const cue: Cue = { id: uid(), sample: doc.playhead, label: `Marca ${doc.cues.length + 1}` };
    patch(set, doc.id, { cues: [...doc.cues, cue], modified: true });
    set({ status: "Marca puesta." });
  },
  renameCue: (id, label) => {
    const doc = get().active();
    if (!doc) return;
    patch(set, doc.id, { cues: doc.cues.map((cue) => (cue.id === id ? { ...cue, label } : cue)), modified: true });
  },
  removeCue: (id) => {
    const doc = get().active();
    if (!doc) return;
    patch(set, doc.id, { cues: doc.cues.filter((cue) => cue.id !== id), modified: true });
  },
  find: (kind) => {
    const doc = get().active();
    if (!doc) return;
    const channel = doc.channels[0];
    const from = Math.min(channel.length - 1, doc.playhead + 1);
    const scan = (index: number) => {
      if (kind === "peak") return Math.abs(channel[index]);
      if (kind === "clip") return Math.abs(channel[index]) >= 0.999 ? 1 : 0;
      let quiet = true;
      for (const ch of doc.channels) if (Math.abs(ch[index]) > 0.01) quiet = false;
      return quiet ? 1 : 0;
    };
    let found = -1;
    if (kind === "peak") {
      let best = 0;
      for (let i = from; i < channel.length; i++) {
        const v = scan(i);
        if (v > best) {
          best = v;
          found = i;
        }
      }
    } else {
      let run = 0;
      for (let i = from; i < channel.length; i++) {
        if (scan(i)) {
          run++;
          if (kind === "clip" || run > doc.sampleRate * 0.08) {
            found = kind === "silence" ? i - run : i;
            break;
          }
        } else run = 0;
      }
    }
    if (found < 0) return set({ status: "No encontré nada más adelante." });
    const pad = Math.round(doc.sampleRate * 0.02);
    patch(set, doc.id, {
      playhead: found,
      selection: [Math.max(0, found - pad), Math.min(channel.length, found + pad)],
    });
    set({ status: kind === "peak" ? "Pico." : kind === "clip" ? "Recorte." : "Silencio." });
  },
  apply: async (id, params) => runEffect(get, set, id, params, false),
  preview: async (id, params) => runEffect(get, set, id, params, true),
  addChain: (effect) => {
    const def = getEffect(effect);
    if (!def) return;
    const chain = [...get().chain, { id: uid(), effect, params: defaultParams(def) }];
    localStorage.setItem(CHAIN_KEY, JSON.stringify(chain));
    set({ chain });
  },
  updateChain: (id, params) => {
    const chain = get().chain.map((step) => (step.id === id ? { ...step, params } : step));
    localStorage.setItem(CHAIN_KEY, JSON.stringify(chain));
    set({ chain });
  },
  removeChain: (id) => {
    const chain = get().chain.filter((step) => step.id !== id);
    localStorage.setItem(CHAIN_KEY, JSON.stringify(chain));
    set({ chain });
  },
  applyChain: async (all) => {
    const steps = get().chain;
    if (!steps.length) return set({ status: "La cadena está vacía." });
    const targets = all ? get().docs : get().active() ? [get().active()!] : [];
    if (!targets.length) return;
    player.stop();
    set({ busy: true, status: "Cadena en curso…" });
    await wait();
    try {
      let docs = get().docs;
      let undo = get().undo;
      let redo = get().redo;
      for (const doc of targets) {
        let channels = doc.channels;
        let sampleRate = doc.sampleRate;
        let start = all || !selectionOf(doc) ? 0 : doc.selection[0];
        let end = all || !selectionOf(doc) ? channels[0].length : doc.selection[1];
        let cues = doc.cues;
        undo = pushUndo(undo, doc);
        redo = { ...redo, [doc.id]: [] };
        for (const step of steps) {
          const result = applyEffect({
            id: step.effect,
            channels,
            sampleRate,
            start,
            end,
            mask: doc.mask,
            params: step.params,
            clip: get().clip,
          });
          cues = remapCues(cues, result.start, result.oldEnd, result.newEnd);
          channels = result.channels;
          sampleRate = result.sampleRate;
          if (result.newEnd !== result.oldEnd) {
            start = 0;
            end = channels[0].length;
          } else end = Math.min(end, channels[0].length);
        }
        docs = docs.map((item) => (item.id === doc.id ? fit({ ...doc, cues }, channels, sampleRate, cues, [start, end]) : item));
      }
      set({ docs, undo, redo, busy: false, status: all ? "Cadena aplicada a todas las cintas." : "Cadena aplicada." });
    } catch (error) {
      set({ busy: false, status: error instanceof Error ? error.message : "La cadena se detuvo." });
    }
  },
  savePreset: (effect, name, values) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const list = [...(get().userPresets[effect] ?? []).filter((preset) => preset.name !== trimmed), { name: trimmed, values }];
    const userPresets = { ...get().userPresets, [effect]: list };
    localStorage.setItem(PRESETS_KEY, JSON.stringify(userPresets));
    set({ userPresets, status: "Ajuste guardado en este navegador." });
  },
  removePreset: (effect, name) => {
    const userPresets = { ...get().userPresets, [effect]: (get().userPresets[effect] ?? []).filter((preset) => preset.name !== name) };
    localStorage.setItem(PRESETS_KEY, JSON.stringify(userPresets));
    set({ userPresets });
  },
  merge: (ids, fadeMs) => {
    const parts = ids
      .map((id) => get().docs.find((doc) => doc.id === id))
      .filter((doc): doc is Doc => !!doc)
      .map((doc) => ({ channels: doc.channels, sampleRate: doc.sampleRate }));
    if (parts.length < 2) return set({ status: "Elige al menos dos cintas." });
    try {
      const merged = mergeParts(parts, Math.max(0, fadeMs) / 1000);
      const doc = makeDoc({ name: "Fusión", sampleRate: merged.sampleRate, channels: merged.channels });
      set({ docs: [...get().docs, doc], activeId: doc.id, overlay: null, status: "Cintas unidas." });
    } catch (error) {
      set({ status: error instanceof Error ? error.message : "No se pudo unir." });
    }
  },
  split: (mode, seconds = 10) => {
    const doc = get().active();
    if (!doc) return;
    const parts =
      mode === "cues"
        ? splitAt(doc.channels, doc.cues.map((cue) => cue.sample))
        : mode === "silence"
          ? splitLoud(doc.channels, doc.sampleRate, -40, 0.3)
          : splitEvery(doc.channels, doc.sampleRate, seconds);
    if (parts.length < 2) return set({ status: "No hubo cortes que separar." });
    const docs = parts.map((channels, index) =>
      makeDoc({ name: `${stem(doc.name)} ${index + 1}`, sampleRate: doc.sampleRate, channels }),
    );
    set({ docs: [...get().docs, ...docs], activeId: docs[0].id, status: `${docs.length} partes.` });
  },
  create: (spec) => {
    try {
      const channels =
        spec.kind === "tone"
          ? tone(spec.seconds, spec.rate, spec.stereo, spec.freq)
          : spec.kind === "noise"
            ? noise(spec.seconds, spec.rate, spec.stereo, spec.color)
            : spec.kind === "expr"
              ? renderExpr(spec.expr, spec.seconds, spec.rate, spec.stereo)
              : silence(spec.seconds, spec.rate, spec.stereo);
      const name = spec.kind === "tone" ? "Tono" : spec.kind === "noise" ? "Ruido" : spec.kind === "expr" ? "Expresión" : "Silencio";
      const doc = makeDoc({ name, sampleRate: spec.rate, channels });
      set({ docs: [...get().docs, doc], activeId: doc.id, overlay: null, status: "Cinta nueva." });
    } catch (error) {
      set({ status: error instanceof Error ? error.message : "No se pudo crear." });
    }
  },
  openFile: async (file) => {
    const rawName = file.name.toLowerCase();
    const buffer = await file.arrayBuffer();
    if (rawName.endsWith(".raw") || rawName.endsWith(".pcm")) {
      set({ pendingRaw: { buffer, name: file.name }, overlay: { kind: "raw" } });
      return;
    }
    try {
      const decoded = await player.decode(buffer);
      const doc = makeDoc({ name: stem(file.name), sampleRate: decoded.sampleRate, channels: decoded.channels, modified: false });
      set({ docs: [...get().docs, doc], activeId: doc.id, status: `Abierta ${doc.name}.` });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("12 minutos")) {
        set({ status: message });
        return;
      }
      set({ pendingRaw: { buffer, name: file.name }, overlay: { kind: "raw" }, status: "No se reconoció el formato. Puedes leerlo como PCM." });
    }
  },
  commitRaw: (rate, channelCount, bits) => {
    const pending = get().pendingRaw;
    if (!pending) return;
    try {
      const channels = decodeRaw(pending.buffer, rate, channelCount, bits);
      assertDuration(channels[0].length, rate);
      const doc = makeDoc({ name: stem(pending.name), sampleRate: rate, channels, modified: false });
      set({ docs: [...get().docs, doc], activeId: doc.id, pendingRaw: null, overlay: null, status: "PCM leído." });
    } catch (error) {
      set({ status: error instanceof Error ? error.message : "No se pudo leer el PCM." });
    }
  },
  exportDoc: async (kind) => {
    const doc = get().active();
    if (!doc) return;
    const base = stem(doc.name);
    if (kind === "txt") {
      downloadBlob(new Blob([analysisText(doc.name, doc.channels, doc.sampleRate, doc.cues)], { type: "text/plain" }), `${base}.txt`);
      set({ status: "Análisis exportado." });
      return;
    }
    if (kind === "raw") {
      const raw = encodeRaw(doc.channels, doc.sampleRate);
      downloadBlob(raw.blob, `${base}.raw`);
      set({ status: raw.note });
      return;
    }
    set({ busy: true, status: kind === "mp3" ? "Codificando MP3…" : "Escribiendo WAV…" });
    await wait();
    try {
      const blob = kind === "mp3" ? encodeMp3(doc.channels, doc.sampleRate) : encodeWav(doc.channels, doc.sampleRate);
      downloadBlob(blob, `${base}.${kind}`);
      patch(set, doc.id, { modified: false });
      set({ busy: false, status: kind === "mp3" ? "MP3 listo. 192 kbps." : "WAV 16-bit listo." });
    } catch (error) {
      set({ busy: false, status: error instanceof Error ? error.message : "No se pudo exportar." });
    }
  },
  exportAll: () => {
    const docs = get().docs;
    docs.forEach((doc, index) => {
      setTimeout(() => downloadBlob(encodeWav(doc.channels, doc.sampleRate), `${stem(doc.name)}.wav`), index * 250);
    });
    set({ status: docs.length ? `Exportando ${docs.length} WAV.` : "No hay cintas." });
  },
  play: async (mode) => {
    const doc = get().active();
    if (!doc) return;
    const selected = selectionOf(doc);
    const from = mode === "selection" && selected ? doc.selection[0] : doc.playhead >= doc.channels[0].length - 1 ? 0 : doc.playhead;
    const to = mode === "selection" && selected ? doc.selection[1] : doc.channels[0].length;
    if (to - from < 2 && mode === "selection") return set({ status: "La selección está vacía." });
    try {
      await player.play(doc.channels, doc.sampleRate, from, to, get().monitor, get().loop && (mode === "selection" ? selected : true));
      set({ status: mode === "selection" ? "Reproduciendo la selección." : "Reproduciendo." });
    } catch {
      set({ status: "El navegador bloqueó el audio. Vuelve a pulsar." });
    }
  },
  stop: () => {
    player.stop();
    const sample = player.lastSample;
    const doc = get().active();
    if (doc && sample != null) patch(set, doc.id, { playhead: clamp(sample, 0, doc.channels[0].length) });
  },
  toggleRecord: async () => {
    if (player.recording) {
      const took = await player.stopRec();
      if (!took || took.channels[0].length < 8) return set({ status: "La toma quedó vacía." });
      const n = get().takes;
      const doc = makeDoc({ name: `Toma ${n}`, sampleRate: took.sampleRate, channels: took.channels.slice(0, 2) });
      set({ docs: [...get().docs, doc], activeId: doc.id, takes: n + 1, status: "Toma guardada en una cinta nueva." });
      return;
    }
    try {
      await player.startRec();
      set({ status: "Grabando. El micrófono no se sube a ningún sitio." });
    } catch {
      set({ status: "No hay permiso de micrófono." });
    }
  },
  nudge: (samples) => {
    const doc = get().active();
    if (!doc) return;
    const playhead = clamp(doc.playhead + samples, 0, doc.channels[0].length);
    patch(set, doc.id, { playhead });
  },
  notePlayhead: (sample) => {
    const doc = get().active();
    if (!doc) return;
    patch(set, doc.id, { playhead: clamp(sample, 0, doc.channels[0].length) });
  },
}));

function patch(set: (partial: Partial<State>) => void, id: string, partial: Partial<Doc>) {
  const docs = useArgentum.getState().docs.map((doc) => (doc.id === id ? { ...doc, ...partial } : doc));
  set({ docs });
}

function selectionOf(doc: Doc) {
  return doc.selection[1] - doc.selection[0] > 1;
}

function commit(
  get: () => State,
  set: (partial: Partial<State>) => void,
  doc: Doc,
  channels: Float32Array[],
  sampleRate: number,
  cues: Cue[],
  selection: [number, number],
  status: string,
) {
  player.stop();
  const undo = pushUndo(get().undo, doc);
  const redo = { ...get().redo, [doc.id]: [] };
  const next = fit(doc, channels, sampleRate, cues, selection);
  next.view = [0, next.channels[0].length];
  set({
    docs: get().docs.map((item) => (item.id === doc.id ? next : item)),
    undo,
    redo,
    status,
  });
}

function restore(get: () => State, set: (partial: Partial<State>) => void, dir: "undo" | "redo") {
  const doc = get().active();
  if (!doc) return;
  const from = dir === "undo" ? get().undo : get().redo;
  const to = dir === "undo" ? get().redo : get().undo;
  const stack = [...(from[doc.id] ?? [])];
  const entry = stack.pop();
  if (!entry) return set({ status: dir === "undo" ? "Nada que deshacer." : "Nada que rehacer." });
  const dest = [...(to[doc.id] ?? []), historyOf(doc)];
  const next: Doc = {
    ...doc,
    channels: entry.channels,
    cues: entry.cues,
    selection: entry.selection,
    playhead: entry.playhead,
    sampleRate: entry.sampleRate,
    mask: entry.mask,
    view: [0, entry.channels[0].length],
    modified: true,
    rev: doc.rev + 1,
  };
  player.stop();
  set({
    docs: get().docs.map((item) => (item.id === doc.id ? next : item)),
    undo: dir === "undo" ? { ...get().undo, [doc.id]: stack } : { ...get().undo, [doc.id]: dest },
    redo: dir === "redo" ? { ...get().redo, [doc.id]: stack } : { ...get().redo, [doc.id]: dest },
    status: dir === "undo" ? "Deshecho." : "Rehecho.",
  });
}

function pasteLike(get: () => State, set: (partial: Partial<State>) => void, mode: "insert" | "mix" | "replace" | "cross") {
  const doc = get().active();
  const clip = get().clip;
  if (!doc) return;
  if (!clip) return set({ status: "El portapapeles está vacío." });
  const at = selectionOf(doc) ? doc.selection[0] : doc.playhead;
  const fitted = conform(clip.channels, clip.sampleRate, doc.sampleRate, doc.channels.length);
  try {
    if (mode === "mix") {
      commit(get, set, doc, mixAt(doc.channels, at, fitted, 1), doc.sampleRate, doc.cues, doc.selection, "Mezclado.");
      return;
    }
    if (mode === "cross") {
      if (!selectionOf(doc)) return set({ status: "El fundido cruzado necesita una selección." });
      commit(get, set, doc, crossfadeRange(doc.channels, doc.selection[0], doc.selection[1], fitted), doc.sampleRate, doc.cues, doc.selection, "Fundido cruzado.");
      return;
    }
    if (mode === "replace" && selectionOf(doc)) {
      const [start, end] = doc.selection;
      const channels = replaceRange(doc.channels, start, end, fitted);
      commit(get, set, doc, channels, doc.sampleRate, remapCues(doc.cues, start, end, start + fitted[0].length), [start, start + fitted[0].length], "Reemplazado.");
      return;
    }
    const channels = insertAt(doc.channels, at, fitted);
    commit(get, set, doc, channels, doc.sampleRate, remapCues(doc.cues, at, at, at + fitted[0].length), [at, at + fitted[0].length], "Pegado.");
  } catch (error) {
    set({ status: error instanceof Error ? error.message : "No se pudo pegar." });
  }
}

async function runEffect(get: () => State, set: (partial: Partial<State>) => void, id: string, params: Params, preview: boolean) {
  const doc = get().active();
  if (!doc || get().busy) return;
  player.stop();
  set({ busy: true, status: preview ? "Preescucha…" : "Procesando…" });
  await wait();
  try {
    const result = applyEffect({
      id,
      channels: doc.channels,
      sampleRate: doc.sampleRate,
      start: doc.selection[0],
      end: doc.selection[1],
      mask: doc.mask,
      params,
      clip: get().clip,
    });
    if (preview) {
      set({ busy: false, status: "Preescucha. Aplicar la conserva." });
      await player.play(result.channels, result.sampleRate, result.start, Math.max(result.start + 1, result.newEnd), get().monitor, false);
      return;
    }
    const cues = remapCues(doc.cues, result.start, result.oldEnd, result.newEnd);
    const selection: [number, number] = result.newEnd !== result.oldEnd ? [result.start, result.newEnd] : doc.selection;
    const undo = pushUndo(get().undo, doc);
    const next = fit(doc, result.channels, result.sampleRate, cues, selection);
    set({
      docs: get().docs.map((item) => (item.id === doc.id ? next : item)),
      undo,
      redo: { ...get().redo, [doc.id]: [] },
      busy: false,
      status: "Efecto aplicado.",
    });
  } catch (error) {
    set({ busy: false, status: error instanceof Error ? error.message : "No se pudo aplicar." });
  }
}

export function activeDoc(state: State) {
  return state.docs.find((doc) => doc.id === state.activeId) ?? null;
}

export { analyse };
