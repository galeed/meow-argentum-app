import { useEffect, useRef, useState } from "react";
import { useCommands } from "@/components/editor/commands";
import { Mark } from "@/components/editor/ui";
import { useArgentum } from "@/lib/audio/store";

export function MenuBar() {
  const groups = useCommands();
  const docs = useArgentum((state) => state.docs);
  const activeId = useArgentum((state) => state.activeId);
  const setActive = useArgentum((state) => state.setActive);
  const requestClose = useArgentum((state) => state.requestClose);
  const setOverlay = useArgentum((state) => state.setOverlay);
  const [open, setOpen] = useState<string | null>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (!bar.current?.contains(event.target as Node)) setOpen(null);
    };
    window.addEventListener("pointerdown", onPointer);
    return () => window.removeEventListener("pointerdown", onPointer);
  }, []);

  return (
    <header className="shrink-0 border-b border-rule">
      <div className="flex items-center gap-3 px-3 py-2 sm:px-4">
        <Mark className="h-7 w-7 shrink-0 text-ivory" />
        <div className="min-w-0">
          <div className="truncate font-serif text-xl italic leading-none">Meow Argentum</div>
          <div className="ag-kicker mt-1 text-ash">App</div>
        </div>
        <nav ref={bar} className="ml-2 hidden min-w-0 flex-1 items-center gap-1 md:flex" aria-label="Principal">
          {groups.map((group) => (
            <div key={group.label} className="relative">
              <button
                className={`ag-kicker px-2 py-3 ${open === group.label ? "text-ivory" : "text-ash"}`}
                aria-expanded={open === group.label}
                onClick={() => setOpen((value) => (value === group.label ? null : group.label))}
              >
                {group.label}
              </button>
              {open === group.label ? (
                <div className="absolute left-0 top-full z-30 max-h-[70vh] min-w-64 overflow-y-auto border border-rule bg-ink py-1">
                  {group.items.map((item) => (
                    <button
                      key={item.label}
                      className="ag-menu-item"
                      disabled={item.disabled}
                      onClick={() => {
                        setOpen(null);
                        item.action();
                      }}
                    >
                      <span>{item.label}</span>
                      {item.shortcut ? <span className="ag-kicker text-ash">{item.shortcut}</span> : null}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
          <button className="ag-kicker px-2 py-3 text-ash" onClick={() => setOverlay({ kind: "effects" })}>
            Efectos
          </button>
          <button className="ag-kicker px-2 py-3 text-ash" onClick={() => setOverlay({ kind: "tools" })}>
            Herramientas
          </button>
          <button className="ag-kicker px-2 py-3 text-ash" onClick={() => setOverlay({ kind: "help" })}>
            Ayuda
          </button>
        </nav>
        <button className="ag-kicker ml-auto px-2 py-3 text-ivory md:hidden" onClick={() => setOverlay({ kind: "menu" })}>
          Menú
        </button>
      </div>
      <div className="flex gap-1 overflow-x-auto border-t border-rule px-2">
        {docs.map((doc) => (
          <div key={doc.id} className={`flex shrink-0 items-center border-b ${doc.id === activeId ? "border-ivory" : "border-transparent"}`}>
            <button className={`px-3 py-3 font-serif italic ${doc.id === activeId ? "text-ivory" : "text-ash"}`} onClick={() => setActive(doc.id)}>
              {doc.name}
              {doc.modified ? " ·" : ""}
            </button>
            <button className="ag-kicker px-2 py-3 text-ash" aria-label={`Cerrar ${doc.name}`} onClick={() => requestClose(doc.id)}>
              Cerrar
            </button>
          </div>
        ))}
        {!docs.length ? <div className="px-3 py-3 font-serif italic text-ash">Sin cintas</div> : null}
      </div>
    </header>
  );
}
