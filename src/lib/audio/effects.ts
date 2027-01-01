import { design, runBiq } from "@/lib/audio/biquad";
import { compileExpr } from "@/lib/audio/expr";
import { fft } from "@/lib/audio/fft";
import type { EffectDef, Param, Params } from "@/lib/audio/types";
import { assertDuration, clamp, dbToGain, gainToDb, resampleLinear } from "@/lib/audio/unit";

export const GROUP_ORDER = [
  "Volumen",
  "Filtro",
  "Dinámica",
  "Espacio",
  "Tiempo",
  "Estéreo",
  "Reparación",
  "Generar",
];

const EQ: [string, string, number][] = [
  ["b31", "31", 31],
  ["b63", "63", 63],
  ["b125", "125", 125],
  ["b250", "250", 250],
  ["b500", "500", 500],
  ["b1k", "1k", 1000],
  ["b2k", "2k", 2000],
  ["b4k", "4k", 4000],
  ["b8k", "8k", 8000],
  ["b16k", "16k", 16000],
];

function knob(key: string, label: string, min: number, max: number, step: number, unit: string, fallback: number): Param {
  return { type: "knob", key, label, min, max, step, unit, default: fallback };
}
function choice(key: string, label: string, options: { value: string; label: string }[], fallback: string): Param {
  return { type: "select", key, label, options, default: fallback };
}

const curve = choice("curve", "Curva", [
  { value: "lineal", label: "Lineal" },
  { value: "suave", label: "Suave" },
  { value: "lento", label: "Lento" },
], "suave");

const keep = choice("keep", "Duración", [
  { value: "si", label: "Conservar" },
  { value: "no", label: "Dejar que cambie" },
], "si");

export const EFFECTS: EffectDef[] = [
  { id: "volume", group: "Volumen", name: "Cambiar volumen", blurb: "Sube o baja el tramo, en decibelios.", scope: "selection", params: [knob("db", "Ganancia", -36, 24, 0.1, "dB", 0)], presets: [{ name: "+6 dB", values: { db: 6 } }, { name: "−6 dB", values: { db: -6 } }, { name: "Susurro", values: { db: -18 } }] },
  { id: "fadeIn", group: "Volumen", name: "Fundido de entrada", blurb: "Entra desde el silencio.", scope: "selection", params: [curve], presets: [{ name: "Suave", values: { curve: "suave" } }] },
  { id: "fadeOut", group: "Volumen", name: "Fundido de salida", blurb: "Se apaga hasta el silencio.", scope: "selection", params: [curve], presets: [{ name: "Lento", values: { curve: "lento" } }] },
  { id: "maximize", group: "Volumen", name: "Maximizar", blurb: "Lleva el pico del tramo al nivel pedido.", scope: "selection", params: [knob("db", "Pico", -12, 0, 0.1, "dB", 0)], presets: [{ name: "0 dB", values: { db: 0 } }, { name: "−1 dB", values: { db: -1 } }, { name: "−3 dB", values: { db: -3 } }] },
  { id: "shape", group: "Volumen", name: "Forma de volumen", blurb: "Dibuja la envolvente. 1 es el volumen original.", scope: "selection", params: [{ type: "envelope", key: "env", label: "Envolvente", min: 0, max: 2, default: "0,1;1,1" }], presets: [{ name: "Fundido", values: { env: "0,0;1,1" } }, { name: "Apagado", values: { env: "0,1;1,0" } }, { name: "Hinchado", values: { env: "0,0.2;0.5,1.4;1,0.2" } }] },
  { id: "mute", group: "Volumen", name: "Silenciar", blurb: "Deja el tramo en cero.", scope: "selection", params: [], presets: [] },
  { id: "autoGain", group: "Volumen", name: "Auto ganancia", blurb: "Empareja el volumen a lo largo del tramo.", scope: "selection", params: [knob("target", "Objetivo", -36, -6, 0.5, "dB", -18), knob("window", "Ventana", 0.05, 1, 0.01, "s", 0.25), knob("max", "Tope", 0, 24, 0.5, "dB", 12)], presets: [{ name: "Voz", values: { target: -16, window: 0.2, max: 12 } }, { name: "Podcast", values: { target: -19, window: 0.4, max: 10 } }] },
  { id: "match", group: "Volumen", name: "Igualar volumen", blurb: "Una sola ganancia para que el RMS llegue al objetivo.", scope: "selection", params: [knob("target", "RMS", -36, -6, 0.5, "dB", -18)], presets: [{ name: "Streaming", values: { target: -14 } }, { name: "Voz", values: { target: -18 } }] },
  { id: "lowpass", group: "Filtro", name: "Pasa bajos", blurb: "Quita el brillo por encima de la frecuencia.", scope: "selection", params: [knob("freq", "Frecuencia", 40, 18000, 1, "Hz", 4000), knob("q", "Q", 0.2, 8, 0.1, "", 0.7)], presets: [{ name: "Calor", values: { freq: 8000, q: 0.7 } }, { name: "Radio", values: { freq: 3500, q: 0.7 } }, { name: "Muffled", values: { freq: 800, q: 0.8 } }] },
  { id: "highpass", group: "Filtro", name: "Pasa altos", blurb: "Quita graves y rumble.", scope: "selection", params: [knob("freq", "Frecuencia", 20, 8000, 1, "Hz", 80), knob("q", "Q", 0.2, 8, 0.1, "", 0.7)], presets: [{ name: "Rumble", values: { freq: 40, q: 0.7 } }, { name: "Voz", values: { freq: 100, q: 0.7 } }, { name: "Teléfono", values: { freq: 300, q: 0.7 } }] },
  { id: "bandpass", group: "Filtro", name: "Pasa banda", blurb: "Deja una franja y apaga el resto.", scope: "selection", params: [knob("freq", "Centro", 40, 12000, 1, "Hz", 1000), knob("q", "Q", 0.3, 12, 0.1, "", 1.2)], presets: [{ name: "Megáfono", values: { freq: 1400, q: 0.8 } }, { name: "Presencia", values: { freq: 3000, q: 1.4 } }] },
  { id: "notch", group: "Filtro", name: "Rechazo de banda", blurb: "Un tajo estrecho para un zumbido.", scope: "selection", params: [knob("freq", "Centro", 30, 12000, 1, "Hz", 60), knob("q", "Q", 0.5, 20, 0.1, "", 8)], presets: [{ name: "60 Hz", values: { freq: 60, q: 12 } }, { name: "50 Hz", values: { freq: 50, q: 12 } }, { name: "1 kHz", values: { freq: 1000, q: 6 } }] },
  { id: "equalizer", group: "Filtro", name: "Ecualizador", blurb: "Diez bandas, de los graves al aire.", scope: "selection", layout: "eq", params: EQ.map(([key, label]) => knob(key, label, -12, 12, 0.5, "dB", 0)), presets: [{ name: "Voz", values: { b63: -3, b125: -2, b250: 1, b2k: 2, b4k: 2, b16k: -2 } }, { name: "Vinilo", values: { b31: 2, b63: 1, b8k: -2, b16k: -4 } }, { name: "Teléfono", values: { b31: -12, b63: -12, b125: -8, b250: -2, b4k: -4, b8k: -12, b16k: -12 } }, { name: "Noche", values: { b2k: -2, b4k: -3, b8k: -4, b16k: -6 } }] },
  { id: "parametric", group: "Filtro", name: "EQ paramétrico", blurb: "Tres campanas: frecuencia, anchura y ganancia.", scope: "selection", params: [knob("f1", "F1", 40, 16000, 1, "Hz", 120), knob("q1", "Q1", 0.3, 8, 0.1, "", 0.8), knob("g1", "G1", -12, 12, 0.5, "dB", 0), knob("f2", "F2", 40, 16000, 1, "Hz", 1200), knob("q2", "Q2", 0.3, 8, 0.1, "", 1), knob("g2", "G2", -12, 12, 0.5, "dB", 0), knob("f3", "F3", 40, 16000, 1, "Hz", 6000), knob("q3", "Q3", 0.3, 8, 0.1, "", 0.8), knob("g3", "G3", -12, 12, 0.5, "dB", 0)], presets: [{ name: "Aire", values: { g3: 3, f3: 8000, q3: 0.7 } }, { name: "Cuerpo", values: { g1: 3, f1: 180, q1: 0.8 } }] },
  { id: "noise", group: "Filtro", name: "Reducción de ruido", blurb: "Resta el perfil de los pasajes más quietos.", scope: "selection", params: [knob("amount", "Fuerza", 0, 1.5, 0.01, "", 0.8)], presets: [{ name: "Suave", values: { amount: 0.45 } }, { name: "Fuerte", values: { amount: 1.15 } }] },
  { id: "pop", group: "Filtro", name: "Pop y click", blurb: "Interpola los picos que no pertenecen al sonido.", scope: "selection", params: [knob("sens", "Sensibilidad", 0.02, 0.8, 0.01, "", 0.18)], presets: [{ name: "Vinilo", values: { sens: 0.12 } }, { name: "Fuerte", values: { sens: 0.28 } }] },
  { id: "smooth", group: "Filtro", name: "Suavizar", blurb: "Promedia muestras vecinas.", scope: "selection", params: [knob("size", "Radio", 1, 40, 1, "smp", 4)], presets: [{ name: "Leve", values: { size: 2 } }, { name: "Denso", values: { size: 12 } }] },
  { id: "compressor", group: "Dinámica", name: "Compresor", blurb: "Baja lo que pasa del umbral.", scope: "selection", params: [knob("threshold", "Umbral", -48, 0, 0.5, "dB", -18), knob("ratio", "Razón", 1, 20, 0.1, ":1", 3), knob("attack", "Ataque", 0.001, 0.2, 0.001, "s", 0.01), knob("release", "Retorno", 0.02, 1, 0.01, "s", 0.15), knob("makeup", "Compensar", 0, 18, 0.5, "dB", 2)], presets: [{ name: "Voz", values: { threshold: -20, ratio: 3, attack: 0.012, release: 0.18, makeup: 3 } }, { name: "Pegamento", values: { threshold: -16, ratio: 1.8, attack: 0.03, release: 0.25, makeup: 1 } }, { name: "Aplastar", values: { threshold: -28, ratio: 8, attack: 0.004, release: 0.12, makeup: 6 } }] },
  { id: "expander", group: "Dinámica", name: "Expansor", blurb: "Aleja todavía más lo que ya está bajo.", scope: "selection", params: [knob("threshold", "Umbral", -60, -10, 0.5, "dB", -40), knob("ratio", "Razón", 1, 8, 0.1, ":1", 2), knob("attack", "Ataque", 0.001, 0.1, 0.001, "s", 0.005), knob("release", "Retorno", 0.02, 0.8, 0.01, "s", 0.12)], presets: [{ name: "Ruido de fondo", values: { threshold: -46, ratio: 2.4 } }] },
  { id: "limiter", group: "Dinámica", name: "Limitador", blurb: "Un techo duro para el pico.", scope: "selection", params: [knob("threshold", "Techo", -18, 0, 0.1, "dB", -1), knob("release", "Retorno", 0.01, 0.4, 0.01, "s", 0.08)], presets: [{ name: "−1 dB", values: { threshold: -1, release: 0.05 } }, { name: "Seguro", values: { threshold: -3, release: 0.1 } }] },
  { id: "gate", group: "Dinámica", name: "Puerta", blurb: "Cierra cuando el sonido cae bajo el umbral.", scope: "selection", params: [knob("threshold", "Umbral", -80, -10, 0.5, "dB", -42), knob("range", "Cierre", 0, 80, 1, "dB", 36), knob("attack", "Ataque", 0.001, 0.08, 0.001, "s", 0.004), knob("release", "Retorno", 0.02, 0.6, 0.01, "s", 0.1)], presets: [{ name: "Podcast", values: { threshold: -45, range: 30 } }] },
  { id: "echo", group: "Espacio", name: "Eco", blurb: "Repeticiones con caída. El derecho puede ir más tarde.", scope: "selection", params: [knob("delay", "Retardo", 20, 1800, 1, "ms", 280), knob("feedback", "Realimentación", 0, 0.9, 0.01, "", 0.35), knob("mix", "Mezcla", 0, 1, 0.01, "", 0.35), knob("spread", "Apertura", 1, 1.8, 0.01, "×", 1.25)], presets: [{ name: "Slap", values: { delay: 90, feedback: 0.1, mix: 0.35, spread: 1 } }, { name: "Ping", values: { delay: 220, feedback: 0.32, mix: 0.4, spread: 1.5 } }, { name: "Cañón", values: { delay: 480, feedback: 0.48, mix: 0.4, spread: 1 } }] },
  { id: "reverb", group: "Espacio", name: "Reverberación", blurb: "Una sala hecha de peines y pasos totales.", scope: "selection", params: [knob("room", "Sala", 0, 1, 0.01, "", 0.45), knob("damp", "Absorción", 0, 0.95, 0.01, "", 0.4), knob("mix", "Mezcla", 0, 1, 0.01, "", 0.28)], presets: [{ name: "Cuarto", values: { room: 0.22, damp: 0.45, mix: 0.22 } }, { name: "Sala", values: { room: 0.5, damp: 0.35, mix: 0.3 } }, { name: "Placa", values: { room: 0.35, damp: 0.15, mix: 0.28 } }, { name: "Nave", values: { room: 0.85, damp: 0.25, mix: 0.4 } }] },
  { id: "flanger", group: "Espacio", name: "Flanger", blurb: "Un peine que se mueve.", scope: "selection", params: [knob("rate", "Velocidad", 0.05, 8, 0.01, "Hz", 0.25), knob("depth", "Profundidad", 0.2, 8, 0.1, "ms", 2), knob("delay", "Base", 0.2, 10, 0.1, "ms", 2), knob("feedback", "Realimentación", 0, 0.9, 0.01, "", 0.45), knob("mix", "Mezcla", 0, 1, 0.01, "", 0.5)], presets: [{ name: "Avión", values: { rate: 0.18, depth: 3, delay: 2, feedback: 0.7, mix: 0.55 } }, { name: "Suave", values: { rate: 0.3, depth: 1.2, feedback: 0.3, mix: 0.35 } }] },
  { id: "chorus", group: "Espacio", name: "Chorus", blurb: "Dos copias desafinadas, apenas tarde.", scope: "selection", params: [knob("rate", "Velocidad", 0.1, 4, 0.01, "Hz", 0.4), knob("depth", "Profundidad", 0.5, 8, 0.1, "ms", 3), knob("mix", "Mezcla", 0, 1, 0.01, "", 0.4)], presets: [{ name: "Voz", values: { rate: 0.35, depth: 2.5, mix: 0.35 } }, { name: "Ancho", values: { rate: 0.5, depth: 4.5, mix: 0.5 } }] },
  { id: "doppler", group: "Espacio", name: "Doppler", blurb: "Pasa de largo: primero agudo y cerca, luego grave.", scope: "selection", params: [knob("depth", "Intensidad", 0, 0.45, 0.01, "", 0.16)], presets: [{ name: "Calle", values: { depth: 0.12 } }, { name: "Pase", values: { depth: 0.28 } }] },
  { id: "vibrato", group: "Espacio", name: "Vibrato", blurb: "El tono oscila, sin eco.", scope: "selection", params: [knob("rate", "Velocidad", 1, 10, 0.1, "Hz", 5), knob("depth", "Profundidad", 0.2, 8, 0.1, "ms", 1.5)], presets: [{ name: "Cuerda", values: { rate: 5.5, depth: 1.2 } }, { name: "Ancho", values: { rate: 4, depth: 3 } }] },
  { id: "pitch", group: "Tiempo", name: "Tono", blurb: "Sube o baja en semitonos. Puedes conservar la duración.", scope: "selection", params: [knob("semi", "Semitonos", -12, 12, 0.1, "st", 0), keep], presets: [{ name: "Octava arriba", values: { semi: 12, keep: "no" } }, { name: "Octava abajo", values: { semi: -12, keep: "no" } }, { name: "−2, duración", values: { semi: -2, keep: "si" } }] },
  { id: "time", group: "Tiempo", name: "Deformar tiempo", blurb: "100% es el original. 200% dura el doble.", scope: "selection", params: [knob("percent", "Duración", 25, 400, 1, "%", 100), keep], presets: [{ name: "Mitad", values: { percent: 50, keep: "si" } }, { name: "Doble", values: { percent: 200, keep: "si" } }, { name: "Cinta lenta", values: { percent: 140, keep: "no" } }] },
  { id: "reverse", group: "Tiempo", name: "Invertir", blurb: "El tramo se escucha al revés.", scope: "selection", params: [], presets: [] },
  { id: "mechanize", group: "Tiempo", name: "Mecanizar", blurb: "Mantiene muestras y recorta la palabra digital.", scope: "selection", params: [knob("bits", "Bits", 4, 16, 1, "bit", 8), knob("rate", "Toma", 400, 18000, 10, "Hz", 5000)], presets: [{ name: "Radio", values: { bits: 8, rate: 8000 } }, { name: "Robot", values: { bits: 5, rate: 2500 } }, { name: "Polvo", values: { bits: 12, rate: 12000 } }] },
  { id: "resample", group: "Tiempo", name: "Remuestrear", blurb: "Cambia la frecuencia y conserva la duración.", scope: "file", params: [choice("rate", "Frecuencia", ["8000", "11025", "16000", "22050", "44100", "48000", "96000"].map((value) => ({ value, label: `${value} Hz` })), "44100")], presets: [{ name: "44.1", values: { rate: "44100" } }, { name: "48", values: { rate: "48000" } }, { name: "22", values: { rate: "22050" } }] },
  { id: "rate", group: "Tiempo", name: "Velocidad de reproducción", blurb: "Cambia el encabezado: tono y tiempo van juntos, sin reescribir muestras.", scope: "file", params: [knob("factor", "Factor", 0.25, 2, 0.01, "×", 1)], presets: [{ name: "Octava", values: { factor: 2 } }, { name: "Mitad", values: { factor: 0.5 } }, { name: "PAL a cine", values: { factor: 0.96 } }] },
  { id: "mixer", group: "Estéreo", name: "Mezclador de canales", blurb: "Cada salida es una mezcla de izquierda y derecha.", scope: "selection", params: [knob("ll", "I ← I", -2, 2, 0.01, "", 1), knob("rl", "I ← D", -2, 2, 0.01, "", 0), knob("lr", "D ← I", -2, 2, 0.01, "", 0), knob("rr", "D ← D", -2, 2, 0.01, "", 1)], presets: [{ name: "Intercambio", values: { ll: 0, rl: 1, lr: 1, rr: 0 } }, { name: "Mono", values: { ll: 0.5, rl: 0.5, lr: 0.5, rr: 0.5 } }, { name: "Solo izquierda", values: { ll: 1, rl: 0, lr: 1, rr: 0 } }, { name: "Karaoke", values: { ll: 1, rl: -1, lr: -1, rr: 1 } }] },
  { id: "pan", group: "Estéreo", name: "Panorámica", blurb: "−1 es izquierda, +1 es derecha.", scope: "selection", params: [knob("pan", "Pan", -1, 1, 0.01, "", 0)], presets: [{ name: "Centro", values: { pan: 0 } }, { name: "Izquierda", values: { pan: -0.7 } }, { name: "Derecha", values: { pan: 0.7 } }] },
  { id: "vocals", group: "Estéreo", name: "Reducir voces", blurb: "Resta el centro. Los graves pueden quedarse.", scope: "selection", params: [knob("amount", "Fuerza", 0, 1, 0.01, "", 0.85), knob("bass", "Graves", 0, 1, 0.01, "", 0.55)], presets: [{ name: "Karaoke", values: { amount: 1, bass: 0.7 } }, { name: "Suave", values: { amount: 0.55, bass: 0.4 } }] },
  { id: "swap", group: "Estéreo", name: "Intercambiar canales", blurb: "Izquierda y derecha cambian de sitio.", scope: "selection", params: [], presets: [] },
  { id: "invert", group: "Estéreo", name: "Invertir fase", blurb: "Multiplica por −1 el canal activo.", scope: "selection", params: [], presets: [] },
  { id: "widen", group: "Estéreo", name: "Ampliar estéreo", blurb: "0 es mono, 1 es el original, 2 es más ancho.", scope: "selection", params: [knob("width", "Ancho", 0, 2, 0.01, "", 1.35)], presets: [{ name: "Mono", values: { width: 0 } }, { name: "Ancho", values: { width: 1.6 } }] },
  { id: "maxmatch", group: "Estéreo", name: "MaxMatch", blurb: "Empareja los picos de los dos canales y los maximiza.", scope: "selection", params: [knob("db", "Pico", -12, 0, 0.1, "dB", 0)], presets: [{ name: "0 dB", values: { db: 0 } }] },
  { id: "mono", group: "Estéreo", name: "A mono", blurb: "Suma los canales en uno solo. Afecta a toda la cinta.", scope: "file", params: [], presets: [] },
  { id: "interpolate", group: "Reparación", name: "Interpolar", blurb: "Sustituye el tramo por una línea entre sus bordes.", scope: "selection", params: [], presets: [] },
  { id: "offset", group: "Reparación", name: "Desplazamiento", blurb: "Quita la corriente continua o añade un offset.", scope: "selection", params: [choice("mode", "Modo", [{ value: "quitar", label: "Quitar DC" }, { value: "sumar", label: "Sumar" }], "quitar"), knob("amount", "Cantidad", -0.25, 0.25, 0.001, "", 0)], presets: [{ name: "Quitar DC", values: { mode: "quitar" } }] },
  { id: "censor", group: "Reparación", name: "Censurar", blurb: "Tono, ruido, silencio o un galimatías.", scope: "selection", params: [choice("kind", "Tipo", [{ value: "tono", label: "Tono" }, { value: "ruido", label: "Ruido" }, { value: "silencio", label: "Silencio" }, { value: "galimatias", label: "Galimatías" }], "tono"), knob("freq", "Frecuencia", 80, 4000, 1, "Hz", 1000), knob("level", "Nivel", -18, 0, 0.5, "dB", -3), knob("fade", "Fundido", 0, 40, 1, "ms", 8)], presets: [{ name: "Pitido", values: { kind: "tono", freq: 1000, level: -3 } }, { name: "Estática", values: { kind: "ruido", level: -6 } }, { name: "Galimatías", values: { kind: "galimatias" } }] },
  { id: "silence", group: "Reparación", name: "Reducir silencios", blurb: "Quita los pasajes que quedan bajo el umbral.", scope: "selection", params: [knob("thresh", "Umbral", -80, -20, 1, "dB", -45), knob("min", "Mínimo", 20, 2000, 10, "ms", 250)], presets: [{ name: "Pausas", values: { thresh: -42, min: 300 } }, { name: "Aire", values: { thresh: -55, min: 120 } }] },
  { id: "voice", group: "Reparación", name: "Voz en off", blurb: "Baja la música. Si hay algo en el portapapeles, lo usa como voz.", scope: "selection", params: [knob("duck", "Atenuación", -36, 0, 0.5, "dB", -12)], presets: [{ name: "Locución", values: { duck: -14 } }, { name: "Fondo", values: { duck: -8 } }] },
  { id: "expression", group: "Generar", name: "Expresión", blurb: "t segundos, x muestra, l y r canales. sin, cos, noise, abs, exp, pi.", scope: "selection", params: [{ type: "text", key: "expr", label: "Expresión", default: "sin(2*pi*440*t)*0.5" }, choice("mode", "Modo", [{ value: "reemplazar", label: "Reemplazar" }, { value: "mezclar", label: "Mezclar" }, { value: "modular", label: "Modular" }], "reemplazar"), knob("level", "Nivel", 0, 1, 0.01, "", 1)], presets: [{ name: "La 440", values: { expr: "sin(2*pi*440*t)*0.5", mode: "reemplazar" } }, { name: "Anillo", values: { expr: "sin(2*pi*30*t)", mode: "modular" } }, { name: "Aire", values: { expr: "noise()*0.15", mode: "mezclar", level: 1 } }] },
];

const BY_ID = new Map(EFFECTS.map((effect) => [effect.id, effect]));

export function getEffect(id: string) {
  return BY_ID.get(id) ?? null;
}

export function defaultParams(def: EffectDef): Params {
  const params: Params = {};
  for (const param of def.params) params[param.key] = param.default;
  return params;
}

export function parseEnv(raw: string) {
  const points = raw
    .split(";")
    .map((pair) => {
      const [t, v] = pair.split(",");
      return { t: Number(t), v: Number(v) };
    })
    .filter((point) => Number.isFinite(point.t) && Number.isFinite(point.v))
    .sort((a, b) => a.t - b.t);
  if (points.length < 2) return [{ t: 0, v: 1 }, { t: 1, v: 1 }];
  return points;
}

export function envAt(points: { t: number; v: number }[], t: number) {
  const x = clamp(t, 0, 1);
  if (x <= points[0].t) return points[0].v;
  for (let i = 1; i < points.length; i++) {
    if (x <= points[i].t) {
      const a = points[i - 1];
      const b = points[i];
      const u = (x - a.t) / Math.max(1e-6, b.t - a.t);
      return a.v + (b.v - a.v) * u;
    }
  }
  return points[points.length - 1].v;
}

function num(params: Params, key: string, fallback = 0) {
  const value = params[key];
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : fallback;
  return Number.isFinite(n) ? n : fallback;
}
function str(params: Params, key: string, fallback = "") {
  const value = params[key];
  return typeof value === "string" ? value : fallback;
}

function activeIds(mask: boolean[], count: number) {
  const ids: number[] = [];
  for (let i = 0; i < count; i++) if (mask[i] !== false) ids.push(i);
  return ids.length ? ids : Array.from({ length: count }, (_, i) => i);
}

function fadeCurve(t: number, curveName: string) {
  if (curveName === "lento") return t * t;
  if (curveName === "suave") return Math.sin((t * Math.PI) / 2);
  return t;
}

function ensureStereo(channels: Float32Array[]) {
  if (channels.length >= 2) return channels;
  return [channels[0], new Float32Array(channels[0])];
}

function reverseRange(data: Float32Array, start: number, end: number) {
  let i = start;
  let j = end - 1;
  while (i < j) {
    const tmp = data[i];
    data[i] = data[j];
    data[j] = tmp;
    i++;
    j--;
  }
}

function stretch(src: Float32Array, outLen: number) {
  if (src.length < 64 || outLen < 64) return resampleLinear(src, outLen);
  const grain = Math.min(2048, Math.floor(src.length / 2), Math.floor(outLen / 2));
  if (grain < 64) return resampleLinear(src, outLen);
  const hopOut = Math.max(16, Math.floor(grain / 4));
  const hopIn = Math.max(1, Math.round(hopOut * (src.length / outLen)));
  const out = new Float32Array(outLen);
  const norm = new Float32Array(outLen);
  const guard = src.length - grain;
  let read = 0;
  for (let pos = 0; pos + grain < outLen; pos += hopOut) {
    if (read > guard) break;
    const at = Math.floor(read);
    for (let i = 0; i < grain; i++) {
      const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (grain - 1)));
      out[pos + i] += src[at + i] * w;
      norm[pos + i] += w;
    }
    read += hopIn;
  }
  for (let i = 0; i < outLen; i++) {
    if (norm[i] > 1e-4) out[i] /= norm[i];
    else if (i > 0) out[i] = out[i - 1] * 0.999;
  }
  return out;
}

function pitchRegion(src: Float32Array, semitones: number, keepLength: boolean) {
  const ratio = Math.pow(2, semitones / 12);
  const pitched = resampleLinear(src, Math.max(1, Math.round(src.length / ratio)));
  return keepLength ? stretch(pitched, src.length) : pitched;
}

function modulate(data: Float32Array, sampleRate: number, start: number, end: number, rate: number, depthMs: number, baseMs: number, feedback: number, mix: number, phase: number) {
  const len = Math.max(8, Math.round(sampleRate * 0.04));
  const buf = new Float32Array(len);
  let write = 0;
  for (let i = start; i < end; i++) {
    const lfo = 0.5 + 0.5 * Math.sin((2 * Math.PI * rate * i) / sampleRate + phase);
    const delay = ((baseMs + depthMs * lfo) / 1000) * sampleRate;
    const samples = Math.max(1, Math.min(len - 2, Math.floor(delay)));
    const frac = clamp(delay - samples, 0, 1);
    const i1 = (write - samples + len * 4) % len;
    const i2 = (write - samples - 1 + len * 4) % len;
    const delayed = buf[i1] * (1 - frac) + buf[i2] * frac;
    const x = data[i];
    buf[write] = x + delayed * feedback;
    write = (write + 1) % len;
    data[i] = x * (1 - mix) + delayed * mix;
  }
}

function echo(data: Float32Array, sampleRate: number, start: number, end: number, delaySec: number, feedback: number, mix: number) {
  const delay = Math.max(1, Math.round(delaySec * sampleRate));
  const buf = new Float32Array(delay);
  let write = 0;
  for (let i = start; i < end; i++) {
    const delayed = buf[write];
    const x = data[i];
    buf[write] = x + delayed * feedback;
    write = (write + 1) % delay;
    data[i] = x * (1 - mix) + delayed * mix;
  }
}

function reverb(src: Float32Array, sampleRate: number, room: number, damp: number, mix: number, seed: number) {
  const scale = (0.4 + room * 1.3) * (sampleRate / 44100);
  const lengths = [1116, 1188, 1277, 1356, 1422, 1557].map((n, i) => Math.max(16, Math.round((n + seed * (40 + i)) * scale)));
  const combs = lengths.map((len) => {
    const buf = new Float32Array(len);
    let index = 0;
    let filter = 0;
    const feedback = 0.7 + room * 0.14;
    return (x: number) => {
      const y = buf[index];
      filter = y * (1 - damp) + filter * damp;
      buf[index] = x + filter * feedback;
      index = (index + 1) % len;
      return y;
    };
  });
  const allpass = (len: number) => {
    const buf = new Float32Array(Math.max(8, len));
    let index = 0;
    return (x: number) => {
      const delayed = buf[index];
      buf[index] = x + delayed * 0.5;
      index = (index + 1) % buf.length;
      return delayed - x;
    };
  };
  const ap1 = allpass(Math.round(225 * scale));
  const ap2 = allpass(Math.round(556 * scale));
  const out = new Float32Array(src.length);
  for (let i = 0; i < src.length; i++) {
    let wet = 0;
    for (const comb of combs) wet += comb(src[i]);
    wet = ap2(ap1(wet / combs.length));
    out[i] = src[i] * (1 - mix) + wet * mix;
  }
  return out;
}

function dynamics(channels: Float32Array[], ids: number[], start: number, end: number, sampleRate: number, mode: string, threshold: number, ratio: number, attack: number, release: number, makeup: number) {
  const attackC = Math.exp(-1 / (sampleRate * Math.max(0.0004, attack)));
  const releaseC = Math.exp(-1 / (sampleRate * Math.max(0.005, release)));
  const make = dbToGain(makeup);
  let env = 0;
  for (let i = start; i < end; i++) {
    let peak = 0;
    for (const id of ids) peak = Math.max(peak, Math.abs(channels[id][i]));
    const coef = peak > env ? attackC : releaseC;
    env = coef * env + (1 - coef) * peak;
    const envDb = gainToDb(env);
    let gainDb = 0;
    if (mode === "comp" && envDb > threshold) gainDb = (threshold - envDb) * (1 - 1 / Math.max(1, ratio));
    else if (mode === "limit" && envDb > threshold) gainDb = threshold - envDb;
    else if (mode === "exp" && envDb < threshold) gainDb = (threshold - envDb) * (1 / Math.max(1, ratio) - 1);
    else if (mode === "gate" && envDb < threshold) gainDb = -Math.abs(ratio);
    const gain = dbToGain(gainDb) * make;
    for (const id of ids) channels[id][i] *= gain;
  }
}

function spectralReduce(data: Float32Array, amount: number) {
  const size = 1024;
  const hop = 256;
  if (data.length < size * 2) return;
  const window = new Float32Array(size);
  for (let i = 0; i < size; i++) window[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (size - 1)));
  const frames: { re: Float32Array; im: Float32Array; energy: number }[] = [];
  for (let pos = 0; pos + size <= data.length; pos += hop) {
    const re = new Float32Array(size);
    const im = new Float32Array(size);
    for (let i = 0; i < size; i++) re[i] = data[pos + i] * window[i];
    fft(re, im, false);
    let energy = 0;
    for (let k = 0; k < size; k += 8) energy += re[k] * re[k] + im[k] * im[k];
    frames.push({ re, im, energy });
  }
  if (!frames.length) return;
  const quiet = [...frames].sort((a, b) => a.energy - b.energy);
  const take = Math.max(1, Math.floor(quiet.length * 0.18));
  const noise = new Float32Array(size / 2);
  for (let i = 0; i < take; i++) {
    const frame = quiet[i];
    for (let k = 0; k < size / 2; k++) noise[k] += Math.hypot(frame.re[k], frame.im[k]);
  }
  for (let k = 0; k < noise.length; k++) noise[k] /= take;
  for (const frame of frames) {
    for (let k = 1; k < size / 2; k++) {
      const mag = Math.hypot(frame.re[k], frame.im[k]);
      const gain = Math.max(0, mag - noise[k] * amount * 1.35) / (mag + 1e-9);
      frame.re[k] *= gain;
      frame.im[k] *= gain;
      frame.re[size - k] *= gain;
      frame.im[size - k] *= gain;
    }
    fft(frame.re, frame.im, true);
  }
  const out = new Float32Array(data.length);
  const norm = new Float32Array(data.length);
  frames.forEach((frame, index) => {
    const pos = index * hop;
    for (let i = 0; i < size && pos + i < out.length; i++) {
      out[pos + i] += frame.re[i] * window[i];
      norm[pos + i] += window[i] * window[i];
    }
  });
  for (let i = 0; i < data.length; i++) if (norm[i] > 1e-6) data[i] = out[i] / norm[i];
}

function gibberish(src: Float32Array, sampleRate: number) {
  const block = Math.max(32, Math.round(sampleRate * 0.07));
  const blocks: Float32Array[] = [];
  for (let i = 0; i < src.length; i += block) {
    const slice = src.subarray(i, Math.min(src.length, i + block));
    const flipped = new Float32Array(slice.length);
    for (let k = 0; k < slice.length; k++) flipped[k] = slice[slice.length - 1 - k];
    blocks.push(flipped);
  }
  for (let i = 0; i + 1 < blocks.length; i += 2) {
    const tmp = blocks[i];
    blocks[i] = blocks[i + 1];
    blocks[i + 1] = tmp;
  }
  const out = new Float32Array(src.length);
  let offset = 0;
  for (const blockData of blocks) {
    out.set(blockData, offset);
    offset += blockData.length;
  }
  return out;
}

export function applyEffect(args: {
  id: string;
  channels: Float32Array[];
  sampleRate: number;
  start: number;
  end: number;
  mask: boolean[];
  params: Params;
  clip?: { channels: Float32Array[]; sampleRate: number } | null;
}) {
  const def = getEffect(args.id);
  if (!def) throw new Error("Ese efecto no existe.");
  const originalLength = args.channels[0]?.length ?? 0;
  if (!originalLength) throw new Error("La cinta está vacía.");
  let channels: Float32Array[] = args.channels.map((channel) => new Float32Array(channel));
  let sampleRate = args.sampleRate;
  let start = def.scope === "file" ? 0 : clamp(Math.min(args.start, args.end), 0, originalLength);
  let end = def.scope === "file" ? originalLength : clamp(Math.max(args.start, args.end), 0, originalLength);
  if (def.scope === "selection" && end - start < 1) throw new Error("Selecciona un tramo de la cinta.");
  const oldEnd = end;
  const params = { ...defaultParams(def), ...args.params };
  const stereoOps = new Set(["mixer", "pan", "vocals", "swap", "widen", "maxmatch"]);
  if (stereoOps.has(def.id)) channels = ensureStereo(channels);

  const ids = () => activeIds(args.mask, channels.length);
  const finish = () => {
    const untouched = originalLength - (oldEnd - start);
    const newRegion = (channels[0]?.length ?? 0) - untouched;
    return { channels, sampleRate, start, oldEnd, newEnd: start + Math.max(0, newRegion) };
  };

  if (def.id === "volume") {
    const gain = dbToGain(num(params, "db"));
    for (const id of ids()) for (let i = start; i < end; i++) channels[id][i] *= gain;
    return finish();
  }
  if (def.id === "fadeIn" || def.id === "fadeOut") {
    const name = str(params, "curve", "suave");
    const span = Math.max(1, end - start - 1);
    for (const id of ids()) {
      for (let i = start; i < end; i++) {
        const t = (i - start) / span;
        const g = fadeCurve(def.id === "fadeIn" ? t : 1 - t, name);
        channels[id][i] *= g;
      }
    }
    return finish();
  }
  if (def.id === "maximize" || def.id === "maxmatch") {
    const target = dbToGain(num(params, "db"));
    if (def.id === "maxmatch" && channels.length > 1) {
      for (const id of [0, 1]) {
        let peak = 1e-8;
        for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(channels[id][i]));
        const gain = target / peak;
        for (let i = start; i < end; i++) channels[id][i] *= gain;
      }
    } else {
      let peak = 1e-8;
      for (const id of ids()) for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(channels[id][i]));
      const gain = target / peak;
      for (const id of ids()) for (let i = start; i < end; i++) channels[id][i] *= gain;
    }
    return finish();
  }
  if (def.id === "shape") {
    const points = parseEnv(str(params, "env", "0,1;1,1"));
    const span = Math.max(1, end - start - 1);
    for (const id of ids()) for (let i = start; i < end; i++) channels[id][i] *= envAt(points, (i - start) / span);
    return finish();
  }
  if (def.id === "mute") {
    for (const id of ids()) channels[id].fill(0, start, end);
    return finish();
  }
  if (def.id === "autoGain") {
    for (const id of ids()) {
      const data = channels[id];
      const target = dbToGain(num(params, "target", -18));
      const maxGain = dbToGain(num(params, "max", 12));
      const win = Math.max(8, Math.round(sampleRate * num(params, "window", 0.25)));
      let sum = 0;
      let gain = 1;
      const coef = Math.exp(-1 / (sampleRate * 0.05));
      for (let i = start; i < end; i++) {
        sum += data[i] * data[i];
        if (i - start >= win) {
          const old = data[i - win];
          sum -= old * old;
        }
        const rms = Math.sqrt(Math.max(0, sum) / Math.min(win, i - start + 1));
        const want = rms < 1e-5 ? 1 : Math.min(maxGain, target / rms);
        gain = coef * gain + (1 - coef) * want;
        data[i] *= gain;
      }
    }
    return finish();
  }
  if (def.id === "match") {
    let sum = 0;
    let count = 0;
    for (const id of ids()) for (let i = start; i < end; i++) {
      sum += channels[id][i] ** 2;
      count++;
    }
    const rms = Math.sqrt(sum / Math.max(1, count));
    const gain = Math.min(dbToGain(24), dbToGain(num(params, "target", -18)) / Math.max(1e-6, rms));
    for (const id of ids()) for (let i = start; i < end; i++) channels[id][i] *= gain;
    return finish();
  }
  if (def.id === "lowpass" || def.id === "highpass" || def.id === "bandpass" || def.id === "notch") {
    const type = def.id === "lowpass" ? "lp" : def.id === "highpass" ? "hp" : def.id === "bandpass" ? "bp" : "notch";
    const coeff = design(type, num(params, "freq", 1000), num(params, "q", 0.7), 0, sampleRate);
    for (const id of ids()) runBiq(channels[id], coeff, start, end);
    return finish();
  }
  if (def.id === "equalizer") {
    for (const [key, , freq] of EQ) {
      const gain = num(params, key, 0);
      if (Math.abs(gain) < 0.05) continue;
      const coeff = design("peak", freq, 1.15, gain, sampleRate);
      for (const id of ids()) runBiq(channels[id], coeff, start, end);
    }
    return finish();
  }
  if (def.id === "parametric") {
    for (const band of [1, 2, 3]) {
      const gain = num(params, `g${band}`, 0);
      if (Math.abs(gain) < 0.05) continue;
      const coeff = design("peak", num(params, `f${band}`, 1000), num(params, `q${band}`, 1), gain, sampleRate);
      for (const id of ids()) runBiq(channels[id], coeff, start, end);
    }
    return finish();
  }
  if (def.id === "noise") {
    const amount = num(params, "amount", 0.8);
    for (const id of ids()) {
      const slice = channels[id].subarray(start, end);
      if (slice.length > sampleRate * 18) {
        let env = 0;
        const floor = 0.012 * (1.2 - Math.min(1, amount));
        for (let i = 0; i < slice.length; i++) {
          env = env * 0.985 + Math.abs(slice[i]) * 0.015;
          if (env < floor) slice[i] *= Math.max(0, 1 - amount);
        }
      } else {
        const copy = new Float32Array(slice);
        spectralReduce(copy, amount);
        slice.set(copy);
      }
    }
    return finish();
  }
  if (def.id === "pop") {
    const sens = num(params, "sens", 0.18);
    for (const id of ids()) {
      const data = channels[id];
      for (let pass = 0; pass < 2; pass++) {
        for (let i = Math.max(start, 1); i < end - 1; i++) {
          const jumpIn = Math.abs(data[i] - data[i - 1]);
          const jumpOut = Math.abs(data[i] - data[i + 1]);
          const neighbors = Math.abs(data[i + 1] - data[i - 1]);
          if (jumpIn > sens && jumpOut > sens && neighbors < sens) data[i] = (data[i - 1] + data[i + 1]) / 2;
        }
      }
    }
    return finish();
  }
  if (def.id === "smooth") {
    const radius = Math.max(1, Math.round(num(params, "size", 4)));
    for (const id of ids()) {
      const data = channels[id];
      const copy = data.slice(start, end);
      for (let i = 0; i < copy.length; i++) {
        let sum = 0;
        let count = 0;
        for (let k = -radius; k <= radius; k++) {
          const at = i + k;
          if (at >= 0 && at < copy.length) {
            sum += copy[at];
            count++;
          }
        }
        data[start + i] = sum / count;
      }
    }
    return finish();
  }
  if (def.id === "compressor" || def.id === "expander" || def.id === "limiter" || def.id === "gate") {
    const mode = def.id === "compressor" ? "comp" : def.id === "expander" ? "exp" : def.id === "limiter" ? "limit" : "gate";
    dynamics(
      channels,
      ids(),
      start,
      end,
      sampleRate,
      mode,
      num(params, "threshold", mode === "gate" ? -42 : -18),
      num(params, mode === "gate" ? "range" : "ratio", mode === "limit" ? 20 : 3),
      num(params, "attack", 0.01),
      num(params, "release", 0.12),
      def.id === "compressor" ? num(params, "makeup", 0) : 0,
    );
    return finish();
  }
  if (def.id === "echo") {
    const delay = num(params, "delay", 280) / 1000;
    const feedback = num(params, "feedback", 0.35);
    const mix = num(params, "mix", 0.35);
    const spread = num(params, "spread", 1);
    ids().forEach((id, index) => echo(channels[id], sampleRate, start, end, delay * (index === 0 ? 1 : spread), feedback, mix));
    return finish();
  }
  if (def.id === "reverb") {
    for (const id of ids()) {
      const slice = channels[id].subarray(start, end);
      const wet = reverb(slice, sampleRate, num(params, "room", 0.45), num(params, "damp", 0.4), num(params, "mix", 0.28), id + 1);
      slice.set(wet);
    }
    return finish();
  }
  if (def.id === "flanger") {
    for (const id of ids()) {
      modulate(channels[id], sampleRate, start, end, num(params, "rate", 0.25), num(params, "depth", 2), num(params, "delay", 2), num(params, "feedback", 0.45), num(params, "mix", 0.5), id);
    }
    return finish();
  }
  if (def.id === "chorus") {
    for (const id of ids()) {
      const copy = new Float32Array(channels[id]);
      modulate(channels[id], sampleRate, start, end, num(params, "rate", 0.4), num(params, "depth", 3), 12, 0.15, num(params, "mix", 0.4), 0);
      modulate(copy, sampleRate, start, end, num(params, "rate", 0.4) * 1.17, num(params, "depth", 3), 16, 0.1, 1, 1.7);
      for (let i = start; i < end; i++) channels[id][i] = channels[id][i] * 0.7 + copy[i] * 0.3;
    }
    return finish();
  }
  if (def.id === "doppler") {
    const depth = num(params, "depth", 0.16);
    const regions = channels.map((channel) => {
      const src = channel.subarray(start, end);
      const out = new Float32Array(src.length);
      let pos = 0;
      for (let i = 0; i < src.length; i++) {
        const p = src.length <= 1 ? 0 : i / (src.length - 1);
        const speed = 1 + depth * Math.cos(p * Math.PI);
        const amp = 0.58 + 0.42 * Math.sin(p * Math.PI);
        const i0 = Math.max(0, Math.min(src.length - 1, Math.floor(pos)));
        const i1 = Math.min(src.length - 1, i0 + 1);
        const frac = clamp(pos - i0, 0, 1);
        out[i] = (src[i0] * (1 - frac) + src[i1] * frac) * amp;
        pos = Math.min(src.length - 1, pos + speed);
      }
      return out;
    });
    regions.forEach((region, id) => channelWrite(channels, id, start, region));
    return finish();
  }
  if (def.id === "vibrato") {
    for (const id of ids()) modulate(channels[id], sampleRate, start, end, num(params, "rate", 5), num(params, "depth", 1.5), num(params, "depth", 1.5), 0, 1, id);
    return finish();
  }
  if (def.id === "pitch" || def.id === "time") {
    const regions = channels.map((channel) => {
      const src = channel.subarray(start, end);
      if (def.id === "pitch") return pitchRegion(new Float32Array(src), num(params, "semi", 0), str(params, "keep", "si") !== "no");
      const outLen = Math.max(1, Math.round(src.length * (num(params, "percent", 100) / 100)));
      assertDuration(originalLength - src.length + outLen, sampleRate);
      return str(params, "keep", "si") === "no" ? resampleLinear(src, outLen) : stretch(new Float32Array(src), outLen);
    });
    const same = regions.every((region) => region.length === regions[0].length);
    if (!same) throw new Error("Los canales quedaron de distinto largo.");
    channels = splice(channels, start, end, regions);
    return finish();
  }
  if (def.id === "reverse") {
    for (const id of ids()) reverseRange(channels[id], start, end);
    return finish();
  }
  if (def.id === "mechanize") {
    const bits = Math.round(clamp(num(params, "bits", 8), 2, 16));
    const step = Math.max(1, Math.round(sampleRate / Math.max(40, num(params, "rate", 5000))));
    const levels = 2 ** bits;
    for (const id of ids()) {
      const data = channels[id];
      let held = data[start] ?? 0;
      for (let i = start; i < end; i++) {
        if ((i - start) % step === 0) held = data[i];
        const q = Math.round((clamp(held, -1, 1) * 0.5 + 0.5) * (levels - 1));
        data[i] = (q / (levels - 1)) * 2 - 1;
      }
    }
    return finish();
  }
  if (def.id === "resample") {
    const target = Number(str(params, "rate", "44100"));
    if (!Number.isFinite(target) || target < 1000) throw new Error("Frecuencia no válida.");
    if (target === sampleRate) throw new Error("La cinta ya está en esa frecuencia.");
    const len = Math.max(1, Math.round((originalLength * target) / sampleRate));
    assertDuration(len, target);
    channels = channels.map((channel) => resampleLinear(channel, len));
    sampleRate = target;
    return finish();
  }
  if (def.id === "rate") {
    const next = clamp(sampleRate * num(params, "factor", 1), 4000, 192000);
    if (Math.abs(next - sampleRate) < 1) throw new Error("Ese factor no cambia la velocidad.");
    sampleRate = next;
    return finish();
  }
  if (def.id === "mixer") {
    const ll = num(params, "ll", 1);
    const rl = num(params, "rl", 0);
    const lr = num(params, "lr", 0);
    const rr = num(params, "rr", 1);
    const left = channels[0];
    const right = channels[1];
    for (let i = start; i < end; i++) {
      const l = left[i];
      const r = right[i];
      left[i] = l * ll + r * rl;
      right[i] = l * lr + r * rr;
    }
    return finish();
  }
  if (def.id === "pan") {
    const pan = clamp(num(params, "pan", 0), -1, 1);
    const angle = ((pan + 1) * Math.PI) / 4;
    const gainL = Math.cos(angle);
    const gainR = Math.sin(angle);
    for (let i = start; i < end; i++) {
      channels[0][i] *= gainL;
      channels[1][i] *= gainR;
    }
    return finish();
  }
  if (def.id === "vocals") {
    const amount = clamp(num(params, "amount", 0.85), 0, 1);
    const bassKeep = clamp(num(params, "bass", 0.5), 0, 1);
    const bass = new Float32Array(end - start);
    for (let i = start; i < end; i++) bass[i - start] = (channels[0][i] + channels[1][i]) * 0.5;
    runBiq(bass, design("lp", 180, 0.7, 0, sampleRate));
    for (let i = start; i < end; i++) {
      const l = channels[0][i];
      const r = channels[1][i];
      const side = (l - r) * amount;
      const keepDry = 1 - amount;
      const low = bass[i - start] * bassKeep;
      channels[0][i] = l * keepDry + side + low;
      channels[1][i] = r * keepDry - side + low;
    }
    return finish();
  }
  if (def.id === "swap") {
    for (let i = start; i < end; i++) {
      const tmp = channels[0][i];
      channels[0][i] = channels[1][i];
      channels[1][i] = tmp;
    }
    return finish();
  }
  if (def.id === "invert") {
    for (const id of ids()) for (let i = start; i < end; i++) channels[id][i] *= -1;
    return finish();
  }
  if (def.id === "widen") {
    const width = num(params, "width", 1);
    for (let i = start; i < end; i++) {
      const mid = (channels[0][i] + channels[1][i]) * 0.5;
      const side = (channels[0][i] - channels[1][i]) * 0.5 * width;
      channels[0][i] = mid + side;
      channels[1][i] = mid - side;
    }
    return finish();
  }
  if (def.id === "mono") {
    const out = new Float32Array(originalLength);
    for (let i = 0; i < originalLength; i++) {
      let sum = 0;
      for (const channel of channels) sum += channel[i];
      out[i] = sum / channels.length;
    }
    channels = [out];
    return finish();
  }
  if (def.id === "interpolate") {
    for (const id of ids()) {
      const data = channels[id];
      const left = start > 0 ? data[start - 1] : data[start];
      const right = end < data.length ? data[end] : data[end - 1];
      const span = Math.max(1, end - start);
      for (let i = start; i < end; i++) data[i] = left + ((right - left) * (i - start)) / span;
    }
    return finish();
  }
  if (def.id === "offset") {
    for (const id of ids()) {
      const data = channels[id];
      if (str(params, "mode", "quitar") === "sumar") {
        const amount = num(params, "amount", 0);
        for (let i = start; i < end; i++) data[i] += amount;
      } else {
        let mean = 0;
        for (let i = start; i < end; i++) mean += data[i];
        mean /= Math.max(1, end - start);
        for (let i = start; i < end; i++) data[i] -= mean;
      }
    }
    return finish();
  }
  if (def.id === "censor") {
    const kind = str(params, "kind", "tono");
    const freq = num(params, "freq", 1000);
    const level = dbToGain(num(params, "level", -3));
    const fadeN = Math.round((num(params, "fade", 8) / 1000) * sampleRate);
    for (const id of ids()) {
      const data = channels[id];
      const body = new Float32Array(end - start);
      if (kind === "silencio") body.fill(0);
      else if (kind === "ruido") for (let i = 0; i < body.length; i++) body[i] = (Math.random() * 2 - 1) * level;
      else if (kind === "galimatias") {
        const scrambled = gibberish(data.subarray(start, end), sampleRate);
        for (let i = 0; i < body.length; i++) body[i] = scrambled[i] * level;
      } else for (let i = 0; i < body.length; i++) body[i] = Math.sin((2 * Math.PI * freq * i) / sampleRate) * level;
      for (let i = 0; i < body.length; i++) {
        let mix = 1;
        if (fadeN > 0) mix = Math.min(1, i / fadeN, (body.length - 1 - i) / fadeN);
        data[start + i] = data[start + i] * (1 - mix) + body[i] * mix;
      }
    }
    return finish();
  }
  if (def.id === "silence") {
    const thresh = dbToGain(num(params, "thresh", -45));
    const min = Math.max(1, Math.round((num(params, "min", 250) / 1000) * sampleRate));
    const len = end - start;
    const drop = new Uint8Array(len);
    let run = 0;
    const peakAt = (index: number) => {
      let peak = 0;
      for (const channel of channels) peak = Math.max(peak, Math.abs(channel[start + index] ?? 0));
      return peak;
    };
    for (let i = 0; i < len; i++) {
      if (peakAt(i) < thresh) run++;
      else {
        if (run >= min) drop.fill(1, i - run, i);
        run = 0;
      }
    }
    if (run >= min) drop.fill(1, len - run, len);
    let keep = 0;
    for (let i = 0; i < len; i++) if (!drop[i]) keep++;
    keep = Math.max(1, keep);
    const regions = channels.map((channel) => {
      const out = new Float32Array(keep);
      let w = 0;
      for (let i = 0; i < len; i++) if (!drop[i]) out[w++] = channel[start + i];
      return out;
    });
    channels = splice(channels, start, end, regions);
    return finish();
  }
  if (def.id === "voice") {
    const duck = dbToGain(num(params, "duck", -12));
    const clip = args.clip;
    let env: Float32Array | null = null;
    if (clip && clip.channels[0]?.length) {
      const ratio = sampleRate / clip.sampleRate;
      const len = Math.max(1, Math.round(clip.channels[0].length * ratio));
      const voice = resampleLinear(clip.channels[0], len);
      env = new Float32Array(end - start);
      let follower = 0;
      for (let i = 0; i < env.length; i++) {
        const sample = voice[i] ?? 0;
        follower = Math.max(Math.abs(sample), follower * 0.995);
        env[i] = follower;
      }
    }
    for (const id of ids()) {
      let gain = 1;
      const coef = Math.exp(-1 / (sampleRate * 0.02));
      for (let i = start; i < end; i++) {
        const want = env ? (env[i - start] > 0.02 ? duck : 1) : duck;
        gain = coef * gain + (1 - coef) * want;
        channels[id][i] *= gain;
      }
    }
    return finish();
  }
  if (def.id === "expression") {
    const fn = compileExpr(str(params, "expr", "sin(2*pi*440*t)*0.5"));
    const level = num(params, "level", 1);
    const mode = str(params, "mode", "reemplazar");
    for (const id of ids()) {
      for (let i = start; i < end; i++) {
        const x = channels[id][i];
        const l = channels[0][i];
        const r = (channels[1] ?? channels[0])[i];
        const y = fn({ t: i / sampleRate, n: i, sr: sampleRate, x, l, r }) * level;
        const safe = clamp(y, -2, 2);
        channels[id][i] = mode === "mezclar" ? clamp(x + safe, -2, 2) : mode === "modular" ? clamp(x * safe, -2, 2) : clamp(safe, -1, 1);
      }
    }
    return finish();
  }
  throw new Error("Ese efecto no está cableado.");
}

function channelWrite(channels: Float32Array[], id: number, start: number, region: Float32Array) {
  channels[id].set(region, start);
}

function splice(channels: Float32Array[], start: number, end: number, regions: Float32Array[]) {
  return channels.map((channel, index) => {
    const mid = regions[index] ?? regions[0];
    const out = new Float32Array(start + mid.length + Math.max(0, channel.length - end));
    out.set(channel.subarray(0, start));
    out.set(mid, start);
    if (end < channel.length) out.set(channel.subarray(end), start + mid.length);
    return out;
  });
}
