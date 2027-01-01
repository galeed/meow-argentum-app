import { useEffect, useMemo, useState } from "react";
import { useCommands } from "@/components/editor/commands";
import { EnvelopeField, Knob } from "@/components/editor/ui";
import { analyse } from "@/lib/audio/analyse";
import { EXPR_PRESETS } from "@/lib/audio/expr";
import { EFFECTS, GROUP_ORDER, defaultParams, getEffect } from "@/lib/audio/effects";
import { useArgentum } from "@/lib/audio/store";
import type { Params } from "@/lib/audio/types";
import { formatTime } from "@/lib/audio/unit";

export function Panels() {
  const overlay = useArgentum((state) => state.overlay);
  if (!overlay) return null;
  if (overlay.kind === "effects") return <Index title="Efectos" mode="effects" />;
  if (overlay.kind === "tools") return <Index title="Herramientas" mode="tools" />;
  if (overlay.kind === "menu") return <MobileMenu />;
  if (overlay.kind === "help") return <Help />;
  if (overlay.kind === "new") return <NewTape />;
  if (overlay.kind === "raw") return <RawRead />;
  if (overlay.kind === "close") return <ConfirmClose />;
  if (overlay.kind === "effect") return <EffectSheet id={overlay.id} />;
  return <ToolSheet id={overlay.id} />;
}

function CloseRow({ kicker }: { kicker: string }) {
  const setOverlay = useArgentum((state) => state.setOverlay);
  return (
    <div className="mb-8 flex items-center justify-between gap-4">
      <div className="ag-kicker text-ash">{kicker}</div>
      <button className="ag-ghost" onClick={() => setOverlay(null)}>
        Cerrar
      </button>
    </div>
  );
}

function Index({ title, mode }: { title: string; mode: "effects" | "tools" }) {
  const setOverlay = useArgentum((state) => state.setOverlay);
  const [query, setQuery] = useState("");
  const tools = [
    ["merger", "Fusión", "Une las cintas abiertas, con un fundido si quieres."],
    ["splitter", "Divisor", "Parte por marcas, por silencio o cada tantos segundos."],
    ["chain", "Cadena", "Varios efectos, en orden, sobre la selección o todas las cintas."],
    ["expression", "Evaluador", "Genera una cinta desde una fórmula."],
    ["cues", "Marcas", "Puntos de cue para saltar y para dividir."],
    ["analysis", "Análisis", "Pico, RMS, LUFS aproximado y recortes."],
    ["speech", "Voz", "Lee un texto o dicta una marca. No transcribe la cinta."],
    ["cd", "Lector de CD", "Lo que el navegador puede —y no puede— hacer con un disco."],
    ["silence", "Silencio", "Inserta un tramo mudo en el cursor."],
  ];
  return (
    <div className="ag-overlay fixed inset-0 z-40 overflow-y-auto bg-void px-5 py-6 pb-28 sm:px-10">
      <CloseRow kicker="Índice" />
      <h2 className="font-serif text-5xl italic">{title}</h2>
      <input className="ag-field mt-6 max-w-md" placeholder="Buscar" value={query} onChange={(event) => setQuery(event.target.value)} />
      {mode === "effects" ? (
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          {GROUP_ORDER.map((group) => {
            const items = EFFECTS.filter((effect) => effect.group === group && `${effect.name} ${effect.blurb}`.toLowerCase().includes(query.toLowerCase()));
            if (!items.length) return null;
            return (
              <section key={group}>
                <h3 className="ag-kicker text-ash">{group}</h3>
                <div className="mt-3 flex flex-col">
                  {items.map((effect) => (
                    <button key={effect.id} className="border-b border-rule py-3 text-left" onClick={() => setOverlay({ kind: "effect", id: effect.id })}>
                      <span className="font-serif text-2xl italic">{effect.name}</span>
                      <span className="mt-1 block text-sm text-ash">{effect.blurb}</span>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {tools
            .filter((tool) => tool.join(" ").toLowerCase().includes(query.toLowerCase()))
            .map(([id, name, blurb]) => (
              <button key={id} className="border border-rule p-4 text-left" onClick={() => setOverlay({ kind: "tool", id })}>
                <span className="font-serif text-3xl italic">{name}</span>
                <span className="mt-2 block text-sm text-ash">{blurb}</span>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

function MobileMenu() {
  const groups = useCommands();
  const setOverlay = useArgentum((state) => state.setOverlay);
  return (
    <div className="ag-overlay fixed inset-0 z-40 overflow-y-auto bg-void px-5 py-6 pb-28">
      <CloseRow kicker="Menú" />
      {groups.map((group) => (
        <section key={group.label} className="mb-8">
          <h3 className="ag-kicker text-ash">{group.label}</h3>
          {group.items.map((item) => (
            <button key={item.label} className="flex w-full items-baseline justify-between border-b border-rule py-3 text-left disabled:text-ash" disabled={item.disabled} onClick={item.action}>
              <span className="font-serif text-2xl italic">{item.label}</span>
              {item.shortcut ? <span className="ag-kicker text-ash">{item.shortcut}</span> : null}
            </button>
          ))}
        </section>
      ))}
      <button className="mt-2 font-serif text-3xl italic" onClick={() => setOverlay({ kind: "effects" })}>
        Efectos
      </button>
      <button className="mt-4 block font-serif text-3xl italic" onClick={() => setOverlay({ kind: "tools" })}>
        Herramientas
      </button>
    </div>
  );
}

function Help() {
  const rows = [
    ["Espacio", "Reproducir o parar"],
    ["Mayús+espacio", "Reproducir la selección"],
    ["Supr", "Borrar la selección"],
    ["Ctrl+Z / Ctrl+Y", "Deshacer / rehacer"],
    ["Ctrl+X C V", "Cortar, copiar, pegar"],
    ["Ctrl+A", "Seleccionar todo"],
    ["Ctrl+S", "Guardar WAV"],
    ["Ctrl+O", "Abrir"],
    ["M", "Poner una marca"],
    ["L", "Repetir"],
    ["Flechas", "Mover el cursor"],
    ["Doble clic", "Acercar"],
  ];
  return (
    <div className="ag-overlay fixed inset-0 z-40 overflow-y-auto bg-void px-5 py-6 pb-28 sm:px-10">
      <CloseRow kicker="Ayuda" />
      <h2 className="max-w-xl font-serif text-5xl italic">Un estudio en el navegador, no una copia de escritorio.</h2>
      <p className="mt-4 max-w-xl text-ash">
        Grabas, cortas, restauras y conviertes aquí. El archivo no se envía a un servidor. El lector de CD de un programa de escritorio no tiene equivalente: el navegador no ve la unidad óptica.
      </p>
      <dl className="mt-10 max-w-lg">
        {rows.map(([key, label]) => (
          <div key={key} className="flex items-baseline justify-between gap-6 border-b border-rule py-3">
            <dt className="ag-kicker text-ash">{key}</dt>
            <dd>{label}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const EMPTY_PRESETS: { name: string; values: Params }[] = [];

function EffectSheet({ id }: { id: string }) {
  const def = getEffect(id);
  const apply = useArgentum((state) => state.apply);
  const preview = useArgentum((state) => state.preview);
  const busy = useArgentum((state) => state.busy);
  const saved = useArgentum((state) => state.userPresets[id] ?? EMPTY_PRESETS);
  const savePreset = useArgentum((state) => state.savePreset);
  const [params, setParams] = useState<Params>(() => (def ? defaultParams(def) : {}));
  const [name, setName] = useState("");
  useEffect(() => {
    if (def) setParams(defaultParams(def));
  }, [def]);
  if (!def) return null;
  const setKey = (key: string, value: number | string) => setParams((current) => ({ ...current, [key]: value }));
  return (
    <aside className="ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28">
      <CloseRow kicker={def.group} />
      <h2 className="font-serif text-4xl italic">{def.name}</h2>
      <p className="mt-3 text-sm text-ash">{def.blurb}</p>
      <p className="ag-kicker mt-3 text-ash">{def.scope === "file" ? "Toda la cinta" : "Solo la selección"}</p>
      {def.presets.length || saved.length ? (
        <label className="mt-6 block">
          <span className="ag-kicker text-ash">Ajuste</span>
          <select
            className="ag-field"
            value=""
            onChange={(event) => {
              const preset = [...def.presets, ...saved].find((item) => item.name === event.target.value);
              if (preset && def) setParams({ ...defaultParams(def), ...preset.values });
            }}
          >
            <option value="">Elegir</option>
            {def.presets.map((preset) => (
              <option key={preset.name} value={preset.name}>
                {preset.name}
              </option>
            ))}
            {saved.map((preset) => (
              <option key={preset.name} value={preset.name}>
                {preset.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div className="mt-4">
        {def.params.map((param) => {
          if (param.type === "knob") {
            return (
              <Knob
                key={param.key}
                label={param.label}
                min={param.min}
                max={param.max}
                step={param.step}
                unit={param.unit}
                value={Number(params[param.key] ?? param.default)}
                onChange={(value) => setKey(param.key, value)}
              />
            );
          }
          if (param.type === "select") {
            return (
              <label key={param.key} className="block border-b border-rule py-3">
                <span className="ag-kicker text-ash">{param.label}</span>
                <select className="ag-field" value={String(params[param.key] ?? param.default)} onChange={(event) => setKey(param.key, event.target.value)}>
                  {param.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            );
          }
          if (param.type === "envelope") {
            return (
              <EnvelopeField
                key={param.key}
                min={param.min}
                max={param.max}
                value={String(params[param.key] ?? param.default)}
                onChange={(value) => setKey(param.key, value)}
              />
            );
          }
          return (
            <label key={param.key} className="block border-b border-rule py-3">
              <span className="ag-kicker text-ash">{param.label}</span>
              <textarea className="ag-field min-h-24" value={String(params[param.key] ?? param.default)} onChange={(event) => setKey(param.key, event.target.value)} />
            </label>
          );
        })}
      </div>
      <div className="mt-4 flex gap-3">
        <input className="ag-field" placeholder="Nombre del ajuste" value={name} onChange={(event) => setName(event.target.value)} />
        <button className="ag-ghost shrink-0" onClick={() => name.trim() && savePreset(def.id, name.trim(), params)}>
          Guardar
        </button>
      </div>
      <div className="mt-6 flex gap-3">
        <button className="ag-ghost" disabled={busy} onClick={() => void preview(def.id, params)}>
          Preescucha
        </button>
        <button className="ag-solid" disabled={busy} onClick={() => void apply(def.id, params)}>
          Aplicar
        </button>
      </div>
    </aside>
  );
}

function ToolSheet({ id }: { id: string }) {
  if (id === "analysis") return <Analysis />;
  if (id === "cues") return <Cues />;
  if (id === "merger") return <Merger />;
  if (id === "splitter") return <Splitter />;
  if (id === "chain") return <Chain />;
  if (id === "expression") return <ExpressionTool />;
  if (id === "silence") return <SilenceTool />;
  if (id === "speech") return <SpeechTool />;
  return <CdTool />;
}

function Analysis() {
  const doc = useArgentum((state) => state.docs.find((item) => item.id === state.activeId) ?? null);
  const info = useMemo(() => (doc ? analyse(doc.channels, doc.sampleRate) : null), [doc]);
  return (
    <aside className="ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28">
      <CloseRow kicker="Análisis" />
      <h2 className="font-serif text-4xl italic">{doc?.name ?? "Sin cinta"}</h2>
      {info ? (
        <dl className="mt-8">
          {[
            ["Duración", formatTime(info.samples, info.sampleRate)],
            ["Frecuencia", `${info.sampleRate} Hz`],
            ["Canales", info.channels === 1 ? "Mono" : "Estéreo"],
            ["Pico", `${info.peakDb.toFixed(2)} dBFS`],
            ["RMS", `${info.rmsDb.toFixed(2)} dB`],
            ["LUFS aprox.", info.lufs.toFixed(1)],
            ["DC", info.dc.toFixed(5)],
            ["Recortes", String(info.clips)],
          ].map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between border-b border-rule py-3">
              <dt className="ag-kicker text-ash">{label}</dt>
              <dd className="font-serif text-2xl italic tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-6 text-ash">Abre o crea una cinta.</p>
      )}
    </aside>
  );
}

function Cues() {
  const doc = useArgentum((state) => state.docs.find((item) => item.id === state.activeId) ?? null);
  const addCue = useArgentum((state) => state.addCue);
  const renameCue = useArgentum((state) => state.renameCue);
  const removeCue = useArgentum((state) => state.removeCue);
  const setPlayhead = useArgentum((state) => state.setPlayhead);
  return (
    <aside className="ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28">
      <CloseRow kicker="Marcas" />
      <h2 className="font-serif text-4xl italic">Puntos de cue</h2>
      <button className="ag-solid mt-6" onClick={addCue} disabled={!doc}>
        Marca en el cursor
      </button>
      <div className="mt-6">
        {doc?.cues
          .slice()
          .sort((a, b) => a.sample - b.sample)
          .map((cue) => (
            <div key={cue.id} className="border-b border-rule py-3">
              <button className="ag-kicker text-ash" onClick={() => setPlayhead(cue.sample)}>
                {doc ? formatTime(cue.sample, doc.sampleRate) : ""}
              </button>
              <input className="ag-field" value={cue.label} onChange={(event) => renameCue(cue.id, event.target.value)} />
              <button className="ag-kicker mt-2 text-ash" onClick={() => removeCue(cue.id)}>
                Quitar
              </button>
            </div>
          ))}
        {!doc?.cues.length ? <p className="mt-4 text-ash">Todavía no hay marcas.</p> : null}
      </div>
    </aside>
  );
}

function Merger() {
  const docs = useArgentum((state) => state.docs);
  const merge = useArgentum((state) => state.merge);
  const [order, setOrder] = useState<string[]>(docs.map((doc) => doc.id));
  const [fade, setFade] = useState(40);
  useEffect(() => setOrder(docs.map((doc) => doc.id)), [docs]);
  return (
    <aside className="ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28">
      <CloseRow kicker="Fusión" />
      <h2 className="font-serif text-4xl italic">Unir cintas</h2>
      <Knob label="Fundido" min={0} max={2000} step={10} unit="ms" value={fade} onChange={setFade} />
      <div className="mt-4">
        {order.map((id, index) => {
          const doc = docs.find((item) => item.id === id);
          if (!doc) return null;
          return (
            <div key={id} className="flex items-center justify-between border-b border-rule py-3">
              <span className="font-serif italic">{doc.name}</span>
              <span className="flex gap-3">
                <button className="ag-kicker text-ash" disabled={index === 0} onClick={() => setOrder(swap(order, index, index - 1))}>
                  Subir
                </button>
                <button className="ag-kicker text-ash" disabled={index === order.length - 1} onClick={() => setOrder(swap(order, index, index + 1))}>
                  Bajar
                </button>
              </span>
            </div>
          );
        })}
      </div>
      <button className="ag-solid mt-6" onClick={() => merge(order, fade)}>
        Unir
      </button>
    </aside>
  );
}

function Splitter() {
  const split = useArgentum((state) => state.split);
  const [seconds, setSeconds] = useState(30);
  return (
    <aside className="ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28">
      <CloseRow kicker="Divisor" />
      <h2 className="font-serif text-4xl italic">Partir la cinta</h2>
      <div className="mt-6 flex flex-col gap-3">
        <button className="ag-ghost text-left" onClick={() => split("cues")}>
          Por marcas
        </button>
        <button className="ag-ghost text-left" onClick={() => split("silence")}>
          Por silencios
        </button>
      </div>
      <Knob label="Cada" min={1} max={120} step={1} unit="s" value={seconds} onChange={setSeconds} />
      <button className="ag-solid mt-4" onClick={() => split("every", seconds)}>
        Partir por tiempo
      </button>
    </aside>
  );
}

function Chain() {
  const chain = useArgentum((state) => state.chain);
  const addChain = useArgentum((state) => state.addChain);
  const removeChain = useArgentum((state) => state.removeChain);
  const updateChain = useArgentum((state) => state.updateChain);
  const applyChain = useArgentum((state) => state.applyChain);
  const busy = useArgentum((state) => state.busy);
  const [pick, setPick] = useState(EFFECTS[0].id);
  return (
    <aside className="ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28">
      <CloseRow kicker="Cadena" />
      <h2 className="font-serif text-4xl italic">Efectos en serie</h2>
      <div className="mt-4 flex gap-3">
        <select className="ag-field" value={pick} onChange={(event) => setPick(event.target.value)}>
          {EFFECTS.map((effect) => (
            <option key={effect.id} value={effect.id}>
              {effect.name}
            </option>
          ))}
        </select>
        <button className="ag-ghost shrink-0" onClick={() => addChain(pick)}>
          Añadir
        </button>
      </div>
      {chain.map((step, index) => {
        const def = getEffect(step.effect);
        if (!def) return null;
        return (
          <div key={step.id} className="mt-6 border-t border-rule pt-3">
            <div className="flex items-baseline justify-between">
              <h3 className="font-serif text-2xl italic">
                {index + 1}. {def.name}
              </h3>
              <button className="ag-kicker text-ash" onClick={() => removeChain(step.id)}>
                Quitar
              </button>
            </div>
            {def.params
              .filter((param) => param.type === "knob")
              .slice(0, 4)
              .map((param) =>
                param.type === "knob" ? (
                  <Knob
                    key={param.key}
                    label={param.label}
                    min={param.min}
                    max={param.max}
                    step={param.step}
                    unit={param.unit}
                    value={Number(step.params[param.key] ?? param.default)}
                    onChange={(value) => updateChain(step.id, { ...step.params, [param.key]: value })}
                  />
                ) : null,
              )}
          </div>
        );
      })}
      <div className="mt-6 flex gap-3">
        <button className="ag-solid" disabled={busy || !chain.length} onClick={() => void applyChain(false)}>
          Aplicar
        </button>
        <button className="ag-ghost" disabled={busy || !chain.length} onClick={() => void applyChain(true)}>
          A todas
        </button>
      </div>
    </aside>
  );
}

function ExpressionTool() {
  const create = useArgentum((state) => state.create);
  const [expr, setExpr] = useState(EXPR_PRESETS[0].expr);
  const [seconds, setSeconds] = useState(4);
  return (
    <aside className="ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28">
      <CloseRow kicker="Evaluador" />
      <h2 className="font-serif text-4xl italic">Una fórmula, una cinta</h2>
      <p className="mt-3 text-sm text-ash">t en segundos. sin, cos, noise, exp, abs, pi. Para modular audio ya abierto usa el efecto Expresión.</p>
      <select className="ag-field mt-4" value={expr} onChange={(event) => setExpr(event.target.value)}>
        {EXPR_PRESETS.map((preset) => (
          <option key={preset.name} value={preset.expr}>
            {preset.name}
          </option>
        ))}
      </select>
      <textarea className="ag-field mt-3 min-h-28" value={expr} onChange={(event) => setExpr(event.target.value)} />
      <Knob label="Duración" min={0.2} max={30} step={0.1} unit="s" value={seconds} onChange={setSeconds} />
      <button className="ag-solid mt-4" onClick={() => create({ kind: "expr", seconds, rate: 44100, stereo: true, freq: 440, color: "white", expr })}>
        Crear cinta
      </button>
    </aside>
  );
}

function SilenceTool() {
  const insertSilence = useArgentum((state) => state.insertSilence);
  const setOverlay = useArgentum((state) => state.setOverlay);
  const [seconds, setSeconds] = useState(1);
  return (
    <aside className="ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28">
      <CloseRow kicker="Silencio" />
      <h2 className="font-serif text-4xl italic">Insertar silencio</h2>
      <Knob label="Duración" min={0.05} max={30} step={0.05} unit="s" value={seconds} onChange={setSeconds} />
      <button
        className="ag-solid mt-4"
        onClick={() => {
          insertSilence(seconds);
          setOverlay(null);
        }}
      >
        Insertar
      </button>
    </aside>
  );
}

function SpeechTool() {
  const doc = useArgentum((state) => state.docs.find((item) => item.id === state.activeId) ?? null);
  const addCue = useArgentum((state) => state.addCue);
  const renameCue = useArgentum((state) => state.renameCue);
  const [text, setText] = useState("Meow Argentum.");
  const [note, setNote] = useState("La voz del sistema no se puede volcar a muestras. Si la quieres en la cinta, grábala con el micrófono.");
  return (
    <aside className="ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28">
      <CloseRow kicker="Voz" />
      <h2 className="font-serif text-4xl italic">Leer y dictar</h2>
      <textarea className="ag-field mt-4 min-h-28" value={text} onChange={(event) => setText(event.target.value)} />
      <div className="mt-4 flex gap-3">
        <button
          className="ag-solid"
          onClick={() => {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = "es-MX";
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(utterance);
          }}
        >
          Leer
        </button>
        <button
          className="ag-ghost"
          onClick={() => {
            const host = window as unknown as {
              SpeechRecognition?: new () => Rec;
              webkitSpeechRecognition?: new () => Rec;
            };
            const Ctor = host.SpeechRecognition ?? host.webkitSpeechRecognition;
            if (!Ctor) {
              setNote("Este navegador no dicta.");
              return;
            }
            const rec = new Ctor();
            rec.lang = "es-MX";
            rec.onresult = (event) => {
              const said = event.results?.[0]?.[0]?.transcript;
              if (said) setText(said);
            };
            rec.start();
            setNote("Escuchando…");
          }}
        >
          Dictar
        </button>
      </div>
      <button
        className="ag-ghost mt-4"
        disabled={!doc}
        onClick={() => {
          addCue();
          const cue = useArgentum.getState().active()?.cues.at(-1);
          if (cue) renameCue(cue.id, text.slice(0, 80) || "Nota");
        }}
      >
        Dejar el texto como marca
      </button>
      <p className="mt-4 text-sm text-ash">{note}</p>
    </aside>
  );
}

function CdTool() {
  return (
    <aside className="ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28">
      <CloseRow kicker="Disco" />
      <h2 className="font-serif text-4xl italic">Sin lector de CD</h2>
      <p className="mt-4 text-ash">
        El navegador no puede hablar con una unidad óptica. Extrae las pistas a WAV en el sistema, ábrelas aquí y únelas con Fusión. La conversión a WAV, MP3, RAW y texto sí ocurre en este aparato.
      </p>
    </aside>
  );
}

function NewTape() {
  const create = useArgentum((state) => state.create);
  const [kind, setKind] = useState<"silence" | "tone" | "noise" | "expr">("tone");
  const [seconds, setSeconds] = useState(4);
  const [rate, setRate] = useState(44100);
  const [stereo, setStereo] = useState(true);
  const [freq, setFreq] = useState(440);
  const [color, setColor] = useState<"white" | "pink">("white");
  const [expr, setExpr] = useState("sin(2*pi*440*t)*0.5");
  return (
    <aside className="ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28">
      <CloseRow kicker="Archivo" />
      <h2 className="font-serif text-4xl italic">Nueva cinta</h2>
      <div className="mt-6 grid grid-cols-2 gap-2">
        {(
          [
            ["silence", "Silencio"],
            ["tone", "Tono"],
            ["noise", "Ruido"],
            ["expr", "Expresión"],
          ] as const
        ).map(([value, label]) => (
          <button key={value} className={kind === value ? "ag-solid" : "ag-ghost"} onClick={() => setKind(value)}>
            {label}
          </button>
        ))}
      </div>
      <Knob label="Duración" min={0.2} max={60} step={0.1} unit="s" value={seconds} onChange={setSeconds} />
      <label className="block border-b border-rule py-3">
        <span className="ag-kicker text-ash">Frecuencia de muestreo</span>
        <select className="ag-field" value={rate} onChange={(event) => setRate(Number(event.target.value))}>
          {[22050, 44100, 48000].map((value) => (
            <option key={value} value={value}>
              {value} Hz
            </option>
          ))}
        </select>
      </label>
      <button className="ag-ghost mt-3" onClick={() => setStereo((value) => !value)}>
        {stereo ? "Estéreo" : "Mono"}
      </button>
      {kind === "tone" ? <Knob label="Nota" min={40} max={4000} step={1} unit="Hz" value={freq} onChange={setFreq} /> : null}
      {kind === "noise" ? (
        <button className="ag-ghost mt-3" onClick={() => setColor((value) => (value === "white" ? "pink" : "white"))}>
          {color === "white" ? "Blanco" : "Rosa"}
        </button>
      ) : null}
      {kind === "expr" ? <textarea className="ag-field mt-3 min-h-24" value={expr} onChange={(event) => setExpr(event.target.value)} /> : null}
      <button className="ag-solid mt-6" onClick={() => create({ kind, seconds, rate, stereo, freq, color, expr })}>
        Crear
      </button>
    </aside>
  );
}

function RawRead() {
  const commitRaw = useArgentum((state) => state.commitRaw);
  const pending = useArgentum((state) => state.pendingRaw);
  const [rate, setRate] = useState(44100);
  const [channels, setChannels] = useState(2);
  const [bits, setBits] = useState<8 | 16 | 32>(16);
  return (
    <aside className="ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28">
      <CloseRow kicker="PCM" />
      <h2 className="font-serif text-4xl italic">Leer RAW</h2>
      <p className="mt-3 text-sm text-ash">{pending?.name}. Little-endian, canales intercalados.</p>
      <Knob label="Frecuencia" min={8000} max={96000} step={100} unit="Hz" value={rate} onChange={setRate} />
      <div className="mt-4 flex gap-3">
        <button className={channels === 1 ? "ag-solid" : "ag-ghost"} onClick={() => setChannels(1)}>
          Mono
        </button>
        <button className={channels === 2 ? "ag-solid" : "ag-ghost"} onClick={() => setChannels(2)}>
          Estéreo
        </button>
      </div>
      <div className="mt-4 flex gap-3">
        {([8, 16, 32] as const).map((value) => (
          <button key={value} className={bits === value ? "ag-solid" : "ag-ghost"} onClick={() => setBits(value)}>
            {value === 32 ? "32 float" : `${value}-bit`}
          </button>
        ))}
      </div>
      <button className="ag-solid mt-6" onClick={() => commitRaw(rate, channels, bits)}>
        Leer
      </button>
    </aside>
  );
}

function ConfirmClose() {
  const doc = useArgentum((state) => state.docs.find((item) => item.id === state.activeId) ?? null);
  const closeDoc = useArgentum((state) => state.closeDoc);
  const setOverlay = useArgentum((state) => state.setOverlay);
  return (
    <div className="ag-overlay fixed inset-0 z-50 grid place-items-center bg-ink px-6">
      <div className="w-full max-w-md border border-rule bg-void p-6">
        <h2 className="font-serif text-4xl italic">¿Cerrar sin guardar?</h2>
        <p className="mt-3 text-ash">{doc?.name} tiene cambios que solo viven en esta sesión.</p>
        <div className="mt-6 flex gap-3">
          <button className="ag-solid" onClick={() => doc && closeDoc(doc.id)}>
            Cerrar
          </button>
          <button className="ag-ghost" onClick={() => setOverlay(null)}>
            Seguir
          </button>
        </div>
      </div>
    </div>
  );
}

function swap<T>(list: T[], a: number, b: number) {
  const next = [...list];
  const item = next[a];
  next[a] = next[b];
  next[b] = item;
  return next;
}

type Rec = {
  lang: string;
  start: () => void;
  onresult: ((event: { results?: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
};
