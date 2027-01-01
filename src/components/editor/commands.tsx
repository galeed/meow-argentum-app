import { useArgentum } from "@/lib/audio/store";

export type Command = {
  label: string;
  shortcut?: string;
  disabled?: boolean;
  action: () => void;
};

export function useCommands() {
  const clip = useArgentum((state) => state.clip);
  const doc = useArgentum((state) => state.docs.find((item) => item.id === state.activeId) ?? null);
  const undo = useArgentum((state) => (doc ? (state.undo[doc.id]?.length ?? 0) : 0));
  const redo = useArgentum((state) => (doc ? (state.redo[doc.id]?.length ?? 0) : 0));
  const store = useArgentum;

  const run = (fn: () => void) => () => {
    store.getState().setOverlay(null);
    fn();
  };

  const file: Command[] = [
    { label: "Nueva cinta", action: () => store.getState().setOverlay({ kind: "new" }) },
    { label: "Abrir", shortcut: "Ctrl+O", action: run(() => document.getElementById("argentum-open")?.click()) },
    { label: "Guardar WAV", shortcut: "Ctrl+S", disabled: !doc, action: run(() => void store.getState().exportDoc("wav")) },
    { label: "Exportar MP3", disabled: !doc, action: run(() => void store.getState().exportDoc("mp3")) },
    { label: "Exportar RAW", disabled: !doc, action: run(() => void store.getState().exportDoc("raw")) },
    { label: "Exportar texto", disabled: !doc, action: run(() => void store.getState().exportDoc("txt")) },
    { label: "Exportar todas", disabled: !doc, action: run(() => store.getState().exportAll()) },
    { label: "Análisis", disabled: !doc, action: () => store.getState().setOverlay({ kind: "tool", id: "analysis" }) },
    { label: "Cerrar", disabled: !doc, action: run(() => store.getState().requestClose()) },
  ];
  const edit: Command[] = [
    { label: "Deshacer", shortcut: "Ctrl+Z", disabled: undo < 1, action: run(() => store.getState().undoEdit()) },
    { label: "Rehacer", shortcut: "Ctrl+Y", disabled: redo < 1, action: run(() => store.getState().redoEdit()) },
    { label: "Cortar", shortcut: "Ctrl+X", disabled: !doc, action: run(() => store.getState().cut()) },
    { label: "Copiar", shortcut: "Ctrl+C", disabled: !doc, action: run(() => store.getState().copy()) },
    { label: "Pegar", shortcut: "Ctrl+V", disabled: !clip, action: run(() => store.getState().paste()) },
    { label: "Pegar en cinta nueva", disabled: !clip, action: run(() => store.getState().pasteNew()) },
    { label: "Mezclar", disabled: !clip, action: run(() => store.getState().mix()) },
    { label: "Reemplazar", disabled: !clip, action: run(() => store.getState().replace()) },
    { label: "Fundido cruzado", disabled: !clip, action: run(() => store.getState().crossfade()) },
    { label: "Borrar", shortcut: "Supr", disabled: !doc, action: run(() => store.getState().deleteSel()) },
    { label: "Recortar", disabled: !doc, action: run(() => store.getState().trim()) },
    { label: "Insertar silencio", disabled: !doc, action: () => store.getState().setOverlay({ kind: "tool", id: "silence" }) },
    { label: "Seleccionar todo", shortcut: "Ctrl+A", disabled: !doc, action: run(() => store.getState().selectAll()) },
    { label: "Buscar pico", disabled: !doc, action: run(() => store.getState().find("peak")) },
    { label: "Buscar silencio", disabled: !doc, action: run(() => store.getState().find("silence")) },
    { label: "Buscar recorte", disabled: !doc, action: run(() => store.getState().find("clip")) },
    { label: "Solo izquierda", disabled: !doc || doc.channels.length < 2, action: run(() => store.getState().setMask("left")) },
    { label: "Solo derecha", disabled: !doc || doc.channels.length < 2, action: run(() => store.getState().setMask("right")) },
    { label: "Ambos canales", disabled: !doc || doc.channels.length < 2, action: run(() => store.getState().setMask("both")) },
  ];
  const view: Command[] = [
    { label: "Acercar", action: run(() => store.getState().zoom(1.3)) },
    { label: "Alejar", action: run(() => store.getState().zoom(0.75)) },
    { label: "Ver selección", disabled: !doc, action: run(() => store.getState().zoomSelection()) },
    { label: "Ver todo", disabled: !doc, action: run(() => store.getState().zoomAll()) },
    { label: "Espectro", action: run(() => store.getState().toggleFlag("spectrum")) },
    { label: "Seguir cursor", action: run(() => store.getState().toggleFlag("follow")) },
    { label: "Repetir", shortcut: "L", action: run(() => store.getState().toggleFlag("loop")) },
    { label: "Imán a cero", action: run(() => store.getState().toggleFlag("snap")) },
  ];
  return [
    { label: "Archivo", items: file },
    { label: "Edición", items: edit },
    { label: "Vista", items: view },
  ];
}
