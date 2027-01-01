import { useEffect, useRef } from "react";
import { player } from "@/lib/audio/player";
import { useArgentum } from "@/lib/audio/store";
import type { Doc } from "@/lib/audio/types";
import { formatTime } from "@/lib/audio/unit";

const IVORY = "#f2efe8";
const SILVER = "#d9dde6";
const ASH = "#8c8880";
const RULE = "#2a2724";
const WASH = "rgba(217, 221, 230, 0.16)";

export function Waveform({ doc }: { doc: Doc | null }) {
  const ref = useRef<SVGSVGElement>(null);
  const overviewRef = useRef<SVGSVGElement>(null);
  const setSelection = useArgentum((state) => state.setSelection);
  const setPlayhead = useArgentum((state) => state.setPlayhead);
  const setView = useArgentum((state) => state.setView);
  const snapEdges = useArgentum((state) => state.snapEdges);
  const zoom = useArgentum((state) => state.zoom);
  const follow = useArgentum((state) => state.follow);
  const drag = useRef<{ mode: "new" | "start" | "end" | "seek"; anchor: number; moved: boolean } | null>(null);

  useEffect(() => {
    const svg = ref.current;
    const overview = overviewRef.current;
    if (!svg || !overview) return;
    let frame = 0;
    const cache: { key: string; peaks: Float32Array[]; drawn: string } = { key: "", peaks: [], drawn: "" };
    const overviewCache: { key: string; peaks: Float32Array[]; drawn: string } = { key: "", peaks: [], drawn: "" };

    const draw = () => {
      frame = requestAnimationFrame(draw);
      const current = useArgentum.getState();
      const active = current.docs.find((item) => item.id === current.activeId) ?? null;
      const live = player.playing ? player.currentSample() : null;
      paint(svg, active, live, cache, true);
      paint(overview, active, live, overviewCache, false);
      if (active && follow && live != null) {
        const [a, b] = active.view;
        if (live < a || live > b) {
          const span = Math.max(32, b - a);
          const start = Math.max(0, Math.min(active.channels[0].length - span, live - span * 0.25));
          current.setView([start, start + span]);
        }
      }
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [follow]);

  const sampleAt = (clientX: number, bounds: DOMRect, docNow: Doc) => {
    const x = Math.min(bounds.width, Math.max(0, clientX - bounds.left));
    const [a, b] = docNow.view;
    return Math.round(a + (x / Math.max(1, bounds.width)) * (b - a));
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between px-4 pt-3">
        <div className="ag-kicker text-ash">{doc ? (doc.channels.length > 1 ? "Estéreo" : "Mono") : "Vacío"}</div>
        {doc && doc.channels.length > 1 ? (
          <div className="flex gap-2">
            {["I", "II"].map((label, index) => (
              <button
                key={label}
                className={`ag-kicker ${doc.mask[index] === false ? "text-ash" : "text-ivory"}`}
                onClick={() => useArgentum.getState().toggleMask(index)}
              >
                {label === "I" ? "Izq" : "Der"}
              </button>
            ))}
          </div>
        ) : (
          <div className="ag-kicker text-ash">{doc ? formatTime(doc.channels[0].length, doc.sampleRate) : ""}</div>
        )}
      </div>
      <div className="relative min-h-0 flex-1">
        <svg
          ref={ref}
          className="absolute inset-0 h-full w-full touch-none"
          aria-label="Forma de onda"
          onPointerDown={(event) => {
            if (!doc) return;
            const bounds = event.currentTarget.getBoundingClientRect();
            const sample = sampleAt(event.clientX, bounds, doc);
            const [start, end] = doc.selection;
            const px = (value: number) => ((value - doc.view[0]) / Math.max(1, doc.view[1] - doc.view[0])) * bounds.width;
            const x = event.clientX - bounds.left;
            let mode: "new" | "start" | "end" | "seek" = event.shiftKey ? "end" : "new";
            if (end - start > 1 && Math.abs(x - px(start)) < 10) mode = "start";
            else if (end - start > 1 && Math.abs(x - px(end)) < 10) mode = "end";
            else if (!event.shiftKey && Math.abs(event.clientX - bounds.left) >= 0) mode = event.altKey ? "seek" : "new";
            drag.current = { mode, anchor: mode === "end" ? start : mode === "start" ? end : sample, moved: false };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!drag.current || !doc) return;
            const sample = sampleAt(event.clientX, event.currentTarget.getBoundingClientRect(), useArgentum.getState().active() ?? doc);
            drag.current.moved = true;
            if (drag.current.mode === "seek") setPlayhead(sample);
            else setSelection([drag.current.anchor, sample]);
          }}
          onPointerUp={(event) => {
            if (!drag.current || !doc) return;
            const sample = sampleAt(event.clientX, event.currentTarget.getBoundingClientRect(), useArgentum.getState().active() ?? doc);
            if (!drag.current.moved) setPlayhead(sample);
            else if (drag.current.mode !== "seek") {
              setSelection([drag.current.anchor, sample]);
              snapEdges();
            }
            drag.current = null;
          }}
          onDoubleClick={(event) => {
            if (!doc) return;
            const sample = sampleAt(event.clientX, event.currentTarget.getBoundingClientRect(), doc);
            setPlayhead(sample);
            zoom(2);
          }}
          onWheel={(event) => {
            event.preventDefault();
            zoom(event.deltaY < 0 ? 1.15 : 1 / 1.15);
          }}
        />
      </div>
      <svg
        ref={overviewRef}
        className="h-12 w-full touch-none border-t border-rule"
        aria-label="Mapa de la cinta"
        onPointerDown={(event) => {
          if (!doc) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          const ratio = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
          const length = doc.channels[0].length;
          const span = Math.max(32, doc.view[1] - doc.view[0]);
          const center = ratio * length;
          const start = Math.max(0, Math.min(length - span, center - span / 2));
          setView([start, start + span]);
          setPlayhead(Math.round(center));
        }}
      />
    </div>
  );
}

function paint(
  svg: SVGSVGElement,
  doc: Doc | null,
  live: number | null,
  cache: { key: string; peaks: Float32Array[]; drawn: string },
  detailed: boolean,
) {
  const width = svg.clientWidth;
  const height = svg.clientHeight;
  if (width < 2 || height < 2) return;
  if (!doc) {
    if (cache.drawn !== "empty") {
      cache.drawn = "empty";
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      svg.innerHTML = `<rect width="${width}" height="${height}" fill="#070707"/>`;
    }
    return;
  }
  const length = doc.channels[0].length;
  const view: [number, number] = detailed ? doc.view : [0, length];
  const playhead = live ?? doc.playhead;
  const key = `${doc.rev}:${view[0]}:${view[1]}:${width}:${doc.channels.length}`;
  if (cache.key !== key) {
    cache.key = key;
    cache.peaks = doc.channels.map((channel) => peaks(channel, view[0], view[1], Math.floor(width)));
  }
  const px = Math.round(xOf(playhead, view, width));
  const stamp = `${key}:${px}:${doc.selection[0]}:${doc.selection[1]}:${doc.mask.join("")}:${detailed ? doc.cues.length : doc.view[0]}`;
  if (cache.drawn === stamp) return;
  cache.drawn = stamp;

  const rows = cache.peaks.length;
  const rowH = height / rows;
  const parts = [`<rect width="${width}" height="${height}" fill="#070707"/>`];
  cache.peaks.forEach((series, index) => {
    const top = index * rowH;
    const mid = top + rowH / 2;
    const amp = rowH * 0.42;
    parts.push(`<line x1="0" y1="${mid}" x2="${width}" y2="${mid}" stroke="${RULE}" stroke-width="1"/>`);
    if (detailed && doc.selection[1] > doc.selection[0]) {
      const x0 = xOf(doc.selection[0], view, width);
      const x1 = xOf(doc.selection[1], view, width);
      parts.push(`<rect x="${Math.min(x0, x1)}" y="${top}" width="${Math.abs(x1 - x0)}" height="${rowH}" fill="${WASH}"/>`);
    } else if (!detailed) {
      const x0 = xOf(doc.view[0], view, width);
      const x1 = xOf(doc.view[1], view, width);
      parts.push(`<rect x="${x0}" y="${top}" width="${Math.max(1, x1 - x0)}" height="${rowH}" fill="${WASH}"/>`);
    }
    let d = "";
    for (let i = 0; i < series.length / 2; i++) {
      const min = series[i * 2] ?? 0;
      const max = series[i * 2 + 1] ?? 0;
      const x = i + 0.5;
      d += `M${x} ${(mid - max * amp).toFixed(2)}L${x} ${(mid - min * amp).toFixed(2)}`;
    }
    parts.push(`<path d="${d}" fill="none" stroke="${index === 0 ? IVORY : SILVER}" stroke-width="1"/>`);
    if (doc.mask[index] === false) parts.push(`<rect x="0" y="${top}" width="${width}" height="${rowH}" fill="rgba(7,7,7,0.55)"/>`);
  });
  if (detailed) {
    const span = view[1] - view[0];
    const step = niceStep(span / doc.sampleRate) * doc.sampleRate;
    for (let t = Math.ceil(view[0] / step) * step; t < view[1]; t += step) {
      const x = xOf(t, view, width);
      parts.push(`<rect x="${x}" y="0" width="1" height="8" fill="${RULE}"/>`);
      parts.push(`<text x="${x + 4}" y="16" fill="${ASH}" font-size="11" font-family="Instrument Sans, sans-serif">${formatTime(t, doc.sampleRate)}</text>`);
    }
    for (const cue of doc.cues) {
      if (cue.sample < view[0] || cue.sample > view[1]) continue;
      parts.push(`<rect x="${xOf(cue.sample, view, width)}" y="0" width="1" height="${height}" fill="${SILVER}"/>`);
    }
  }
  parts.push(`<rect x="${px}" y="0" width="1" height="${height}" fill="${IVORY}"/>`);
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.innerHTML = parts.join("");
}

function xOf(sample: number, view: [number, number], width: number) {
  return ((sample - view[0]) / Math.max(1, view[1] - view[0])) * width;
}

function peaks(channel: Float32Array, start: number, end: number, buckets: number) {
  const out = new Float32Array(Math.max(1, buckets) * 2);
  const span = Math.max(1, end - start);
  for (let i = 0; i < buckets; i++) {
    const a = Math.min(channel.length, start + Math.floor((i * span) / buckets));
    const b = Math.min(channel.length, start + Math.floor(((i + 1) * span) / buckets));
    let min = 0;
    let max = 0;
    const stride = Math.max(1, Math.floor((b - a) / 80));
    for (let s = a; s < b; s += stride) {
      const v = channel[s] ?? 0;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    out[i * 2] = min;
    out[i * 2 + 1] = max;
  }
  return out;
}

function niceStep(seconds: number) {
  const steps = [0.01, 0.02, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60];
  return steps.find((step) => seconds / 6 < step) ?? 60;
}
