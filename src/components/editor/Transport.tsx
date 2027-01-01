import type { ReactNode } from "react";
import { Pause, Play, Repeat, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { player } from "@/lib/audio/player";
import { useArgentum } from "@/lib/audio/store";
import { formatTime } from "@/lib/audio/unit";

export function Transport() {
  const doc = useArgentum((state) => state.docs.find((item) => item.id === state.activeId) ?? null);
  const monitor = useArgentum((state) => state.monitor);
  const loop = useArgentum((state) => state.loop);
  const status = useArgentum((state) => state.status);
  const busy = useArgentum((state) => state.busy);
  const play = useArgentum((state) => state.play);
  const stop = useArgentum((state) => state.stop);
  const toggleRecord = useArgentum((state) => state.toggleRecord);
  const toggleFlag = useArgentum((state) => state.toggleFlag);
  const setMonitor = useArgentum((state) => state.setMonitor);
  const zoom = useArgentum((state) => state.zoom);
  const zoomAll = useArgentum((state) => state.zoomAll);
  const [live, setLive] = useState(false);
  const [levels, setLevels] = useState({ l: 0, r: 0 });
  const [recording, setRecording] = useState(false);
  const moving = useRef(false);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const on = player.playing || player.recording;
      if (on) {
        moving.current = true;
        setLive(player.playing);
        setRecording(player.recording);
        setLevels(player.levels());
      } else if (moving.current) {
        moving.current = false;
        setLive(false);
        setRecording(false);
        setLevels({ l: 0, r: 0 });
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const rate = doc?.sampleRate ?? 44100;
  const playhead = doc ? (live ? (player.currentSample() ?? doc.playhead) : doc.playhead) : 0;
  const total = doc?.channels[0].length ?? 0;
  const selected = doc ? doc.selection[1] - doc.selection[0] : 0;

  return (
    <footer className="shrink-0 border-t border-rule">
      <div className="flex flex-wrap items-center gap-3 px-3 py-3 sm:px-4">
        <div className="min-w-36">
          <div className="font-serif text-3xl tabular-nums leading-none">{doc ? formatTime(playhead, rate) : "0:00.000"}</div>
          <div className="ag-kicker mt-1 text-ash">{doc ? formatTime(total, rate) : "sin cinta"}</div>
        </div>
        <div className="flex items-center gap-1">
          <IconButton label={live ? "Pausa" : "Reproducir"} onClick={() => (live ? stop() : void play("head"))}>
            {live ? <Pause size={18} /> : <Play size={18} />}
          </IconButton>
          <button className="ag-ghost" onClick={() => void play("selection")} disabled={!doc || selected < 2}>
            Selección
          </button>
          <IconButton label="Detener" onClick={stop}>
            <Square size={16} />
          </IconButton>
          <IconButton label={recording ? "Parar toma" : "Grabar"} pressed={recording} onClick={() => void toggleRecord()}>
            <span className={`block h-3 w-3 ${recording ? "bg-ivory" : "border border-ivory"}`} />
          </IconButton>
          <IconButton label="Repetir" pressed={loop} onClick={() => toggleFlag("loop")}>
            <Repeat size={16} />
          </IconButton>
        </div>
        <div className="flex h-10 items-end gap-1" aria-hidden="true">
          <Meter value={levels.l} />
          <Meter value={levels.r || levels.l} />
        </div>
        <div className="ml-auto flex min-w-48 flex-1 items-center gap-4 sm:max-w-md">
          <label className="block min-w-0 flex-1">
            <span className="ag-kicker text-ash">Nivel {Math.round(monitor.volume * 100)}</span>
            <input className="ag-range" type="range" min={0} max={1.2} step={0.01} value={monitor.volume} suppressHydrationWarning onChange={(event) => setMonitor({ volume: Number(event.target.value) })} />
          </label>
          <label className="hidden min-w-0 flex-1 sm:block">
            <span className="ag-kicker text-ash">Balance {monitor.balance.toFixed(2)}</span>
            <input className="ag-range" type="range" min={-1} max={1} step={0.01} value={monitor.balance} suppressHydrationWarning onChange={(event) => setMonitor({ balance: Number(event.target.value) })} />
          </label>
          <label className="hidden min-w-0 flex-1 md:block">
            <span className="ag-kicker text-ash">Velocidad {monitor.speed.toFixed(2)}</span>
            <input className="ag-range" type="range" min={0.5} max={1.5} step={0.01} value={monitor.speed} suppressHydrationWarning onChange={(event) => setMonitor({ speed: Number(event.target.value) })} />
          </label>
        </div>
        <div className="flex gap-3">
          <button className="ag-kicker text-ash" onClick={() => zoom(1.25)}>
            Cerca
          </button>
          <button className="ag-kicker text-ash" onClick={() => zoom(0.8)}>
            Lejos
          </button>
          <button className="ag-kicker text-ash" onClick={zoomAll}>
            Todo
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-rule px-4 py-2">
        <p className="truncate text-sm text-ash">{busy ? "Procesando…" : status}</p>
        <p className="ag-kicker shrink-0 text-ash">
          {doc ? `${(doc.sampleRate / 1000).toFixed(1)} kHz` : ""}
          {doc && selected > 1 ? ` · sel ${formatTime(selected, rate)}` : ""}
          {doc?.modified ? " · modificado" : ""}
        </p>
      </div>
    </footer>
  );
}

function IconButton({
  children,
  label,
  onClick,
  pressed = false,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={`grid h-11 w-11 place-items-center border ${pressed ? "border-ivory bg-ivory text-void" : "border-rule text-ivory"}`}
    >
      {children}
    </button>
  );
}

function Meter({ value }: { value: number }) {
  return (
    <span className="flex h-10 w-1.5 items-end bg-rule">
      <span className="block w-full bg-ivory" style={{ height: `${Math.min(100, Math.round(value * 100))}%` }} />
    </span>
  );
}
