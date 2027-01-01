import { parseEnv } from "@/lib/audio/effects";

export function Mark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M3 26 L9.5 6 L16 18.5 L22.5 6 L29 26" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function Knob(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  const digits = props.step < 0.1 ? 2 : props.step < 1 ? 1 : 0;
  return (
    <label className="block border-b border-rule py-3">
      <span className="flex items-baseline justify-between gap-4">
        <span className="ag-kicker text-ash">{props.label}</span>
        <span className="text-sm tabular-nums text-ivory">
          {props.value.toFixed(digits)}
          {props.unit ? ` ${props.unit}` : ""}
        </span>
      </span>
      <input
        className="ag-range mt-1"
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(event) => props.onChange(Number(event.target.value))}
      />
    </label>
  );
}

export function EnvelopeField({
  value,
  min,
  max,
  onChange,
}: {
  value: string;
  min: number;
  max: number;
  onChange: (value: string) => void;
}) {
  const points = parseEnv(value);
  const write = (next: { t: number; v: number }[]) => {
    const ordered = [...next].sort((a, b) => a.t - b.t);
    ordered[0] = { ...ordered[0], t: 0 };
    ordered[ordered.length - 1] = { ...ordered[ordered.length - 1], t: 1 };
    onChange(ordered.map((point) => `${point.t.toFixed(3)},${clampNum(point.v, min, max).toFixed(3)}`).join(";"));
  };
  return (
    <div className="border-b border-rule py-3">
      <div className="ag-kicker text-ash">Envolvente</div>
      <svg
        viewBox="0 0 100 56"
        className="mt-3 h-28 w-full touch-none border border-rule"
        onDoubleClick={(event) => {
          if (points.length <= 2) return;
          const rect = event.currentTarget.getBoundingClientRect();
          const t = (event.clientX - rect.left) / rect.width;
          let nearest = 0;
          points.forEach((point, index) => {
            if (Math.abs(point.t - t) < Math.abs(points[nearest].t - t)) nearest = index;
          });
          if (nearest > 0 && nearest < points.length - 1) write(points.filter((_, index) => index !== nearest));
        }}
        onPointerDown={(event) => {
          const svg = event.currentTarget;
          const rect = svg.getBoundingClientRect();
          const t = clampNum((event.clientX - rect.left) / rect.width, 0, 1);
          const v = clampNum(max - ((event.clientY - rect.top) / rect.height) * (max - min), min, max);
          let index = points.findIndex((point) => Math.abs(point.t - t) < 0.04);
          let next = points;
          if (index < 0 && points.length < 8) {
            next = [...points, { t, v }];
            index = next.length - 1;
            write(next);
          }
          if (index < 0) return;
          const move = (ev: PointerEvent) => {
            const box = svg.getBoundingClientRect();
            const nt = clampNum((ev.clientX - box.left) / box.width, 0, 1);
            const nv = clampNum(max - ((ev.clientY - box.top) / box.height) * (max - min), min, max);
            const draft = parseEnv(value).map((point, i) => (i === index ? { t: i === 0 ? 0 : i === points.length - 1 ? 1 : nt, v: nv } : point));
            write(draft);
          };
          const up = () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
          };
          window.addEventListener("pointermove", move);
          window.addEventListener("pointerup", up);
        }}
      >
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="0.6"
          points={points.map((point) => `${point.t * 100},${((max - point.v) / (max - min)) * 56}`).join(" ")}
        />
        {points.map((point, index) => (
          <rect
            key={`${point.t}-${index}`}
            x={point.t * 100 - 1.1}
            y={((max - point.v) / (max - min)) * 56 - 1.1}
            width="2.2"
            height="2.2"
            fill="currentColor"
          />
        ))}
      </svg>
    </div>
  );
}

function clampNum(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
