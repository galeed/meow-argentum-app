import { useEffect } from "react";
import { MenuBar } from "@/components/editor/MenuBar";
import { Panels } from "@/components/editor/Panels";
import { Spectrum } from "@/components/editor/Spectrum";
import { Transport } from "@/components/editor/Transport";
import { Waveform } from "@/components/editor/Waveform";
import { player } from "@/lib/audio/player";
import { useArgentum } from "@/lib/audio/store";

export function Editor() {
  const boot = useArgentum((state) => state.boot);
  const doc = useArgentum((state) => state.docs.find((item) => item.id === state.activeId) ?? null);
  const openFile = useArgentum((state) => state.openFile);

  useEffect(() => {
    boot();
  }, [boot]);

  useEffect(() => {
    return player.onStop((sample) => {
      if (sample != null) useArgentum.getState().notePlayhead(sample);
    });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = !!target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      const key = event.key.toLowerCase();
      const mod = event.metaKey || event.ctrlKey;
      if (mod && key === "s") {
        event.preventDefault();
        if (!typing) void useArgentum.getState().exportDoc("wav");
        return;
      }
      if (mod && key === "o") {
        event.preventDefault();
        document.getElementById("argentum-open")?.click();
        return;
      }
      if (typing) return;
      const store = useArgentum.getState();
      if (event.key === "Escape") {
        if (store.overlay) store.setOverlay(null);
        else store.stop();
      } else if (event.key === " " && event.shiftKey) {
        event.preventDefault();
        void store.play("selection");
      } else if (event.key === " ") {
        event.preventDefault();
        if (player.playing) store.stop();
        else void store.play("head");
      } else if (event.key === "Delete") {
        store.deleteSel();
      } else if (mod && key === "z" && event.shiftKey) store.redoEdit();
      else if (mod && key === "z") store.undoEdit();
      else if (mod && key === "y") store.redoEdit();
      else if (mod && key === "x") store.cut();
      else if (mod && key === "c") store.copy();
      else if (mod && key === "v") store.paste();
      else if (mod && key === "a") {
        event.preventDefault();
        store.selectAll();
      } else if (key === "m") store.addCue();
      else if (key === "l") store.toggleFlag("loop");
      else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const rate = store.active()?.sampleRate ?? 44100;
        const step = event.shiftKey ? rate : Math.round(rate / 20);
        store.nudge(event.key === "ArrowLeft" ? -step : step);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex h-dvh flex-col bg-void text-ivory">
      <MenuBar />
      <main className="flex min-h-0 flex-1 flex-col">
        {doc ? (
          <Waveform doc={doc} />
        ) : (
          <div className="flex flex-1 flex-col items-start justify-center px-6">
            <p className="ag-kicker text-ash">Editor local</p>
            <h1 className="mt-3 font-serif text-5xl italic">Meow Argentum</h1>
            <p className="mt-3 max-w-sm text-ash">La cinta no sale de este navegador.</p>
            <div className="mt-6 flex gap-3">
              <button className="ag-solid" onClick={() => useArgentum.getState().setOverlay({ kind: "new" })}>
                Nueva cinta
              </button>
              <button className="ag-ghost" onClick={() => document.getElementById("argentum-open")?.click()}>
                Abrir
              </button>
            </div>
          </div>
        )}
        {doc ? <Spectrum /> : null}
      </main>
      <Transport />
      <Panels />
      <input
        id="argentum-open"
        className="hidden"
        type="file"
        accept="audio/*,.wav,.mp3,.flac,.ogg,.opus,.m4a,.aac,.aiff,.raw,.pcm"
        suppressHydrationWarning
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void openFile(file);
        }}
      />
    </div>
  );
}
