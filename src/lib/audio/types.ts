export type Params = Record<string, number | string>;

export type Param =
  | {
      type: "knob";
      key: string;
      label: string;
      min: number;
      max: number;
      step: number;
      unit: string;
      default: number;
    }
  | {
      type: "select";
      key: string;
      label: string;
      options: { value: string; label: string }[];
      default: string;
    }
  | {
      type: "envelope";
      key: string;
      label: string;
      min: number;
      max: number;
      default: string;
    }
  | { type: "text"; key: string; label: string; default: string };

export type EffectDef = {
  id: string;
  group: string;
  name: string;
  blurb: string;
  scope: "selection" | "file";
  layout?: "eq";
  params: Param[];
  presets: { name: string; values: Params }[];
};

export type Cue = { id: string; sample: number; label: string };

export type Doc = {
  id: string;
  name: string;
  sampleRate: number;
  channels: Float32Array[];
  cues: Cue[];
  selection: [number, number];
  view: [number, number];
  playhead: number;
  mask: boolean[];
  modified: boolean;
  rev: number;
};

export type Clip = { channels: Float32Array[]; sampleRate: number } | null;

export type Hist = {
  channels: Float32Array[];
  cues: Cue[];
  selection: [number, number];
  playhead: number;
  sampleRate: number;
  mask: boolean[];
};
