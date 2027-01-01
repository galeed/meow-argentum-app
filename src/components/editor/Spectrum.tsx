import { useEffect, useRef } from "react";
import { fft } from "@/lib/audio/fft";
import { player } from "@/lib/audio/player";
import { useArgentum } from "@/lib/audio/store";

export function Spectrum() {
  const ref = useRef<SVGPolylineElement>(null);
  const on = useArgentum((state) => state.spectrum);

  useEffect(() => {
    if (!on) return;
    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const line = ref.current;
      if (!line) return;
      const state = useArgentum.getState();
      const doc = state.docs.find((item) => item.id === state.activeId);
      if (!doc) return;
      const live = player.frequency();
      const bins = live ? Array.from(live) : frozenBins(doc.channels[0], doc.playhead);
      const width = line.ownerSVGElement?.clientWidth || 180;
      const height = line.ownerSVGElement?.clientHeight || 56;
      let points = "";
      for (let index = 0; index < 180; index++) {
        const value = bins[index] ?? 0;
        const x = (index / 180) * width;
        const y = height - (value / 255) * (height - 4) - 2;
        points += `${x.toFixed(1)},${y.toFixed(1)} `;
      }
      line.setAttribute("points", points);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [on]);

  if (!on) return null;
  return (
    <svg className="h-14 w-full border-t border-rule" aria-label="Espectro">
      <polyline ref={ref} fill="none" stroke="#f2efe8" strokeWidth="1" />
    </svg>
  );
}

function frozenBins(channel: Float32Array, playhead: number) {
  const size = 256;
  const re = new Float32Array(size);
  const im = new Float32Array(size);
  const start = Math.max(0, Math.min(channel.length - size, playhead - size / 2));
  for (let i = 0; i < size; i++) {
    const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (size - 1)));
    re[i] = (channel[start + i] ?? 0) * w;
  }
  fft(re, im, false);
  const out: number[] = [];
  for (let i = 0; i < size / 2; i++) out.push(Math.min(255, Math.hypot(re[i], im[i]) * 180));
  return out;
}
