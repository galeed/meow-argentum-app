import { r as __toESM } from "../_runtime.mjs";
import { Wt as require_react, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as create } from "../_libs/zustand.mjs";
import { t as Sr } from "../_libs/breezystack__lamejs.mjs";
import { a as Pause, i as Play, n as Square, r as Repeat } from "../_libs/lucide-react.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-qbYhBw5B.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function dbToGain(db) {
	return Math.pow(10, db / 20);
}
function gainToDb(gain) {
	return 20 * Math.log10(Math.max(1e-12, Math.abs(gain)));
}
function clamp(n, min, max) {
	return Math.max(min, Math.min(max, n));
}
function uid() {
	return crypto.randomUUID();
}
function formatTime(samples, sampleRate) {
	const total = (Number.isFinite(samples) ? Math.max(0, samples) : 0) / (sampleRate > 0 ? sampleRate : 44100);
	const mins = Math.floor(total / 60);
	return `${mins}:${(total - mins * 60).toFixed(3).padStart(6, "0")}`;
}
function stem(name) {
	return name.replace(/\.[^.]+$/, "").trim() || "cinta";
}
function resampleLinear(src, newLen) {
	const out = new Float32Array(Math.max(1, newLen | 0));
	if (src.length === 0) return out;
	if (src.length === 1 || out.length === 1) {
		out.fill(src[0] ?? 0);
		return out;
	}
	const scale = (src.length - 1) / (out.length - 1);
	for (let i = 0; i < out.length; i++) {
		const x = i * scale;
		const i0 = Math.floor(x);
		const i1 = Math.min(src.length - 1, i0 + 1);
		const f = x - i0;
		out[i] = src[i0] * (1 - f) + src[i1] * f;
	}
	return out;
}
function f32ToI16(src) {
	const out = new Int16Array(src.length);
	for (let i = 0; i < src.length; i++) {
		const s = Math.max(-1, Math.min(1, src[i]));
		out[i] = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767);
	}
	return out;
}
function downloadBlob(blob, filename) {
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 2500);
}
function assertDuration(samples, sampleRate) {
	if (samples / sampleRate > 720.01) throw new Error("El resultado supera 12 minutos, el máximo de este editor.");
}
function design(type, freq, q, gainDb, sr) {
	const f = clamp(freq, 15, sr * .49);
	const w0 = 2 * Math.PI * f / sr;
	const cos = Math.cos(w0);
	const sin = Math.sin(w0);
	const A = Math.pow(10, gainDb / 40);
	const alpha = sin / (2 * Math.max(.05, q));
	let b0 = 1;
	let b1 = 0;
	let b2 = 0;
	let a0 = 1;
	let a1 = 0;
	let a2 = 0;
	if (type === "lp") {
		b0 = (1 - cos) / 2;
		b1 = 1 - cos;
		b2 = b0;
		a0 = 1 + alpha;
		a1 = -2 * cos;
		a2 = 1 - alpha;
	} else if (type === "hp") {
		b0 = (1 + cos) / 2;
		b1 = -(1 + cos);
		b2 = b0;
		a0 = 1 + alpha;
		a1 = -2 * cos;
		a2 = 1 - alpha;
	} else if (type === "bp") {
		b0 = alpha;
		b1 = 0;
		b2 = -alpha;
		a0 = 1 + alpha;
		a1 = -2 * cos;
		a2 = 1 - alpha;
	} else if (type === "notch") {
		b0 = 1;
		b1 = -2 * cos;
		b2 = 1;
		a0 = 1 + alpha;
		a1 = -2 * cos;
		a2 = 1 - alpha;
	} else if (type === "peak") {
		b0 = 1 + alpha * A;
		b1 = -2 * cos;
		b2 = 1 - alpha * A;
		a0 = 1 + alpha / Math.max(1e-6, A);
		a1 = -2 * cos;
		a2 = 1 - alpha / Math.max(1e-6, A);
	} else {
		const al = sin / 2 * Math.sqrt(2);
		const sA = 2 * Math.sqrt(A) * al;
		if (type === "ls") {
			b0 = A * (A + 1 - (A - 1) * cos + sA);
			b1 = 2 * A * (A - 1 - (A + 1) * cos);
			b2 = A * (A + 1 - (A - 1) * cos - sA);
			a0 = A + 1 + (A - 1) * cos + sA;
			a1 = -2 * (A - 1 + (A + 1) * cos);
			a2 = A + 1 + (A - 1) * cos - sA;
		} else {
			b0 = A * (A + 1 + (A - 1) * cos + sA);
			b1 = -2 * A * (A - 1 + (A + 1) * cos);
			b2 = A * (A + 1 + (A - 1) * cos - sA);
			a0 = A + 1 - (A - 1) * cos + sA;
			a1 = 2 * (A - 1 - (A + 1) * cos);
			a2 = A + 1 - (A - 1) * cos - sA;
		}
	}
	return {
		b0: b0 / a0,
		b1: b1 / a0,
		b2: b2 / a0,
		a1: a1 / a0,
		a2: a2 / a0
	};
}
function runBiq(data, c, start = 0, end = data.length) {
	let x1 = 0;
	let x2 = 0;
	let y1 = 0;
	let y2 = 0;
	const to = Math.min(end, data.length);
	for (let i = Math.max(0, start); i < to; i++) {
		const x0 = data[i];
		const y0 = c.b0 * x0 + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
		x2 = x1;
		x1 = x0;
		y2 = y1;
		y1 = y0;
		data[i] = Number.isFinite(y0) ? y0 : 0;
	}
}
function analyse(channels, sampleRate) {
	const n = channels[0]?.length ?? 0;
	let peak = 0;
	let sumSq = 0;
	let dc = 0;
	let clips = 0;
	const count = Math.max(1, n * channels.length);
	for (const channel of channels) {
		let mean = 0;
		for (let i = 0; i < channel.length; i++) mean += channel[i];
		dc += mean / Math.max(1, channel.length);
		for (let i = 0; i < channel.length; i++) {
			const v = channel[i];
			const a = Math.abs(v);
			if (a > peak) peak = a;
			sumSq += v * v;
			if (a >= .999) clips++;
		}
	}
	let weighted = 0;
	let weightedCount = 0;
	for (const channel of channels) {
		const copy = new Float32Array(channel);
		runBiq(copy, design("hp", 70, .5, 0, sampleRate));
		runBiq(copy, design("hs", 1500, .7, 4, sampleRate));
		for (let i = 0; i < copy.length; i++) weighted += copy[i] * copy[i];
		weightedCount += copy.length;
	}
	const lufs = -.691 + 10 * Math.log10(Math.max(1e-12, weighted / Math.max(1, weightedCount)));
	return {
		seconds: n / Math.max(1, sampleRate),
		samples: n,
		channels: channels.length,
		sampleRate,
		peakDb: gainToDb(peak),
		rmsDb: gainToDb(Math.sqrt(sumSq / count)),
		dc: dc / Math.max(1, channels.length),
		clips,
		lufs
	};
}
function analysisText(name, channels, sampleRate, cues) {
	const info = analyse(channels, sampleRate);
	const lines = [
		`Meow Argentum — ${name}`,
		`Frecuencia\t${info.sampleRate} Hz`,
		`Canales\t${info.channels === 1 ? "mono" : "estéreo"}`,
		`Duración\t${formatTime(info.samples, info.sampleRate)}`,
		`Muestras\t${info.samples}`,
		`Pico\t${info.peakDb.toFixed(2)} dBFS`,
		`RMS\t${info.rmsDb.toFixed(2)} dB`,
		`LUFS aprox.\t${info.lufs.toFixed(1)}`,
		`DC\t${info.dc.toFixed(5)}`,
		`Recortes\t${info.clips}`,
		"",
		"Marcas"
	];
	if (!cues.length) lines.push("(ninguna)");
	for (const cue of [...cues].sort((a, b) => a.sample - b.sample)) lines.push(`${formatTime(cue.sample, sampleRate)}\t${cue.label}`);
	return lines.join("\n");
}
var NOTES = [
	{
		f: 220,
		label: "La"
	},
	{
		f: 261.63,
		label: "Do"
	},
	{
		f: 329.63,
		label: "Mi"
	},
	{
		f: 392,
		label: "Sol"
	},
	{
		f: 329.63,
		label: "Mi"
	},
	{
		f: 246.94,
		label: "Si"
	},
	{
		f: 196,
		label: "Sol"
	},
	{
		f: 220,
		label: "La"
	}
];
function makeEtude(sampleRate = 44100) {
	const step = 1.45;
	const dur = NOTES.length * step + 1.6;
	const n = Math.floor(sampleRate * dur);
	const left = new Float32Array(n);
	const right = new Float32Array(n);
	const cues = [];
	NOTES.forEach((note, index) => {
		const t0 = index * step;
		const start = Math.floor(t0 * sampleRate);
		const end = Math.min(n, Math.floor((t0 + 2.4) * sampleRate));
		cues.push({
			id: `plata-${index}`,
			sample: start,
			label: note.label
		});
		for (let i = start; i < end; i++) {
			const t = i / sampleRate - t0;
			const env = Math.exp(-t * 1.35) * Math.min(1, t * 50);
			const v = (Math.sin(2 * Math.PI * note.f * (i / sampleRate)) * .46 + Math.sin(2 * Math.PI * note.f * 2 * (i / sampleRate)) * .07) * env;
			const pan = .28 * Math.sin(index * .9);
			left[i] += v * (.72 - pan);
			right[i] += v * (.72 + pan);
		}
	});
	let b0 = 0;
	let b1 = 0;
	let b2 = 0;
	for (let i = 0; i < n; i++) {
		const white = Math.random() * 2 - 1;
		b0 = .997 * b0 + white * .05;
		b1 = .985 * b1 + white * .04;
		b2 = .95 * b2 + white * .02;
		const bed = (b0 + b1 + b2) * .015 * Math.sin(Math.PI * i / n);
		left[i] += bed;
		right[i] += bed * .85;
	}
	const delay = Math.round(.27 * sampleRate);
	for (let i = delay; i < n; i++) {
		left[i] += right[i - delay] * .26;
		right[i] += left[i - delay] * .2;
	}
	let peak = 0;
	for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
	const gain = .86 / Math.max(peak, 1e-6);
	for (let i = 0; i < n; i++) {
		left[i] *= gain;
		right[i] *= gain;
	}
	return {
		channels: [left, right],
		sampleRate,
		cues
	};
}
function conform(clip, clipRate, destRate, destChannels) {
	let channels = clip;
	if (clipRate !== destRate && clip[0]) {
		const len = Math.max(1, Math.round(clip[0].length * destRate / clipRate));
		channels = channels.map((channel) => resampleLinear(channel, len));
	}
	if (!channels.length) return [/* @__PURE__ */ new Float32Array(1)];
	if (channels.length === destChannels) return channels;
	if (destChannels <= 1) {
		const out = new Float32Array(channels[0].length);
		for (let i = 0; i < out.length; i++) {
			let sum = 0;
			for (const channel of channels) sum += channel[i] ?? 0;
			out[i] = sum / channels.length;
		}
		return [out];
	}
	if (channels.length === 1) return [channels[0], new Float32Array(channels[0])];
	return channels.slice(0, destChannels);
}
function deleteRange(channels, start, end) {
	const cut = Math.max(0, end - start);
	return channels.map((channel) => {
		const len = Math.max(1, channel.length - cut);
		const out = new Float32Array(len);
		const head = Math.min(start, channel.length);
		out.set(channel.subarray(0, head));
		if (end < channel.length) out.set(channel.subarray(end), head);
		return out;
	});
}
function insertAt(channels, at, clip) {
	const base = channels[0]?.length ?? 0;
	const add = clip[0]?.length ?? 0;
	assertDuration(base + add, 44100);
	return channels.map((channel, index) => {
		const src = clip[Math.min(index, clip.length - 1)] ?? new Float32Array(add);
		const out = new Float32Array(channel.length + src.length);
		const head = Math.min(at, channel.length);
		out.set(channel.subarray(0, head));
		out.set(src, head);
		out.set(channel.subarray(head), head + src.length);
		return out;
	});
}
function mixAt(channels, at, clip, gain) {
	const add = clip[0]?.length ?? 0;
	const len = Math.max(channels[0]?.length ?? 1, at + add);
	assertDuration(len, 44100);
	return channels.map((channel, index) => {
		const out = new Float32Array(len);
		out.set(channel);
		const src = clip[Math.min(index, clip.length - 1)];
		if (!src) return out;
		for (let i = 0; i < src.length; i++) out[at + i] += src[i] * gain;
		return out;
	});
}
function replaceRange(channels, start, end, clip) {
	return insertAt(deleteRange(channels, start, end), start, clip);
}
function crossfadeRange(channels, start, end, clip) {
	const n = Math.max(1, end - start);
	const fitted = (clip.length ? clip : [new Float32Array(n)]).map((channel) => resampleLinear(channel, n));
	return channels.map((channel, index) => {
		const src = fitted[Math.min(index, fitted.length - 1)];
		const out = new Float32Array(channel);
		for (let i = 0; i < n && start + i < out.length; i++) {
			const t = n <= 1 ? 1 : i / (n - 1);
			const fadeOut = Math.cos(t * Math.PI / 2);
			const fadeIn = Math.sin(t * Math.PI / 2);
			out[start + i] = channel[start + i] * fadeOut + src[i] * fadeIn;
		}
		return out;
	});
}
function remapCues(cues, start, oldEnd, newEnd) {
	const oldLen = oldEnd - start;
	const newLen = newEnd - start;
	const delta = newLen - oldLen;
	return cues.flatMap((cue) => {
		if (cue.sample < start) return [cue];
		if (cue.sample >= oldEnd) return [{
			...cue,
			sample: Math.max(0, cue.sample + delta)
		}];
		if (oldLen <= 0 || newLen <= 0) return [];
		return [{
			...cue,
			sample: Math.round(start + (cue.sample - start) / oldLen * newLen)
		}];
	});
}
function nearestZero(channel, index, radius) {
	const a = Math.max(1, index - radius);
	const b = Math.min(channel.length - 1, index + radius);
	let best = index;
	let bestDist = radius + 1;
	for (let i = a; i <= b; i++) {
		const prev = channel[i - 1];
		const next = channel[i];
		if (prev <= 0 && next >= 0 || prev >= 0 && next <= 0) {
			const dist = Math.abs(i - index);
			if (dist < bestDist) {
				bestDist = dist;
				best = i;
			}
		}
	}
	return best;
}
function mergeParts(parts, fadeSec) {
	const rate = parts[0]?.sampleRate ?? 44100;
	const count = Math.max(1, ...parts.map((part) => part.channels.length));
	const conformed = parts.map((part) => conform(part.channels, part.sampleRate, rate, count));
	const fade = Math.max(0, Math.round(fadeSec * rate));
	let total = 0;
	conformed.forEach((channels, index) => {
		const n = channels[0]?.length ?? 0;
		total += index === 0 ? n : Math.max(0, n - Math.min(fade, n, total));
	});
	assertDuration(Math.max(1, total), rate);
	const out = Array.from({ length: count }, () => new Float32Array(Math.max(1, total)));
	let cursor = 0;
	conformed.forEach((channels, index) => {
		const n = channels[0]?.length ?? 0;
		if (index === 0) {
			for (let c = 0; c < count; c++) out[c].set(channels[c] ?? /* @__PURE__ */ new Float32Array());
			cursor = n;
			return;
		}
		const overlap = Math.min(fade, n, cursor);
		for (let c = 0; c < count; c++) {
			const src = channels[c];
			if (!src) continue;
			for (let i = 0; i < overlap; i++) {
				const t = overlap <= 1 ? 1 : i / (overlap - 1);
				out[c][cursor - overlap + i] = out[c][cursor - overlap + i] * (1 - t) + src[i] * t;
			}
			for (let i = overlap; i < n; i++) out[c][cursor - overlap + i] = src[i];
		}
		cursor = cursor - overlap + n;
	});
	return {
		channels: out,
		sampleRate: rate
	};
}
function splitEvery(channels, sampleRate, seconds) {
	const size = Math.max(1, Math.round(seconds * sampleRate));
	const parts = [];
	const length = channels[0]?.length ?? 0;
	for (let at = 0; at < length; at += size) parts.push(channels.map((channel) => channel.slice(at, Math.min(length, at + size))));
	return parts;
}
function splitAt(channels, points) {
	const length = channels[0]?.length ?? 0;
	const marks = [
		0,
		...points.filter((point) => point > 0 && point < length),
		length
	].filter((point, index, all) => all.indexOf(point) === index).sort((a, b) => a - b);
	const parts = [];
	for (let i = 0; i < marks.length - 1; i++) {
		const a = marks[i];
		const b = marks[i + 1];
		if (b - a < 64) continue;
		parts.push(channels.map((channel) => channel.slice(a, b)));
	}
	return parts;
}
function splitLoud(channels, sampleRate, threshDb, minSec) {
	const thresh = dbToGain(threshDb);
	const min = Math.max(1, Math.round(minSec * sampleRate));
	const length = channels[0]?.length ?? 0;
	const parts = [];
	let i = 0;
	const loud = (index) => {
		let peak = 0;
		for (const channel of channels) peak = Math.max(peak, Math.abs(channel[index] ?? 0));
		return peak >= thresh;
	};
	while (i < length) {
		while (i < length && !loud(i)) i++;
		const start = i;
		while (i < length && loud(i)) i++;
		if (i - start >= min) parts.push(channels.map((channel) => channel.slice(start, i)));
	}
	return parts;
}
var FNS = {
	sin: (a) => Math.sin(a[0] ?? 0),
	cos: (a) => Math.cos(a[0] ?? 0),
	tan: (a) => Math.tan(a[0] ?? 0),
	abs: (a) => Math.abs(a[0] ?? 0),
	sqrt: (a) => Math.sqrt(Math.max(0, a[0] ?? 0)),
	floor: (a) => Math.floor(a[0] ?? 0),
	ceil: (a) => Math.ceil(a[0] ?? 0),
	exp: (a) => Math.exp(Math.max(-20, Math.min(20, a[0] ?? 0))),
	log: (a) => Math.log(Math.max(1e-8, a[0] ?? 1)),
	min: (a) => a.length ? Math.min(...a) : 0,
	max: (a) => a.length ? Math.max(...a) : 0,
	pow: (a) => Math.pow(a[0] ?? 0, a[1] ?? 1),
	sign: (a) => Math.sign(a[0] ?? 0),
	noise: () => Math.random() * 2 - 1,
	clamp: (a) => Math.max(a[1] ?? -1, Math.min(a[2] ?? 1, a[0] ?? 0))
};
function tokenize(src) {
	const out = [];
	let i = 0;
	while (i < src.length) {
		const c = src[i];
		if (c === " " || c === "\n" || c === "	" || c === "\r") {
			i++;
			continue;
		}
		if ("+-*/%^(),".includes(c)) {
			const t = c === "(" ? "lp" : c === ")" ? "rp" : c === "," ? "comma" : "op";
			out.push({
				t,
				v: c
			});
			i++;
			continue;
		}
		if (c >= "0" && c <= "9" || c === "." && src[i + 1] >= "0" && src[i + 1] <= "9") {
			let j = i + 1;
			while (j < src.length && (src[j] >= "0" && src[j] <= "9" || src[j] === ".")) j++;
			out.push({
				t: "num",
				v: src.slice(i, j)
			});
			i = j;
			continue;
		}
		if (/[a-zA-Z_]/.test(c)) {
			let j = i + 1;
			while (j < src.length && /[a-zA-Z0-9_]/.test(src[j])) j++;
			out.push({
				t: "id",
				v: src.slice(i, j)
			});
			i = j;
			continue;
		}
		throw new Error(`Carácter no válido «${c}»`);
	}
	return out;
}
function parse(tokens) {
	let i = 0;
	const peek = () => tokens[i];
	function parseAdd() {
		let left = parseMul();
		while (peek()?.t === "op" && (peek().v === "+" || peek().v === "-")) left = {
			k: "bin",
			op: tokens[i++].v,
			a: left,
			b: parseMul()
		};
		return left;
	}
	function parseMul() {
		let left = parsePow();
		while (peek()?.t === "op" && (peek().v === "*" || peek().v === "/" || peek().v === "%")) left = {
			k: "bin",
			op: tokens[i++].v,
			a: left,
			b: parsePow()
		};
		return left;
	}
	function parsePow() {
		const left = parseUnary();
		if (peek()?.t === "op" && peek().v === "^") {
			i++;
			return {
				k: "bin",
				op: "^",
				a: left,
				b: parsePow()
			};
		}
		return left;
	}
	function parseUnary() {
		if (peek()?.t === "op" && (peek().v === "-" || peek().v === "+")) return {
			k: "un",
			op: tokens[i++].v,
			a: parseUnary()
		};
		return parsePrimary();
	}
	function parsePrimary() {
		const tok = peek();
		if (!tok) throw new Error("Expresión incompleta");
		if (tok.t === "num") {
			i++;
			return {
				k: "num",
				v: Number(tok.v)
			};
		}
		if (tok.t === "id") {
			i++;
			if (peek()?.t === "lp") {
				i++;
				const args = [];
				if (peek()?.t !== "rp") {
					args.push(parseAdd());
					while (peek()?.t === "comma") {
						i++;
						args.push(parseAdd());
					}
				}
				if (peek()?.t !== "rp") throw new Error("Falta cerrar un paréntesis");
				i++;
				return {
					k: "call",
					name: tok.v,
					args
				};
			}
			return {
				k: "var",
				v: tok.v
			};
		}
		if (tok.t === "lp") {
			i++;
			const inner = parseAdd();
			if (peek()?.t !== "rp") throw new Error("Falta cerrar un paréntesis");
			i++;
			return inner;
		}
		throw new Error("Expresión inválida");
	}
	if (!tokens.length) throw new Error("Escribe una expresión");
	const ast = parseAdd();
	if (i !== tokens.length) throw new Error("Sobra texto al final de la expresión");
	return ast;
}
function evalAst(node, env) {
	switch (node.k) {
		case "num": return node.v;
		case "var":
			if (node.v === "pi") return Math.PI;
			if (node.v === "t" || node.v === "n" || node.v === "sr" || node.v === "x" || node.v === "l" || node.v === "r") return env[node.v];
			throw new Error(`Nombre desconocido «${node.v}»`);
		case "un": {
			const v = evalAst(node.a, env);
			return node.op === "-" ? -v : v;
		}
		case "bin": {
			const a = evalAst(node.a, env);
			const b = evalAst(node.b, env);
			if (node.op === "+") return a + b;
			if (node.op === "-") return a - b;
			if (node.op === "*") return a * b;
			if (node.op === "/") return b === 0 ? 0 : a / b;
			if (node.op === "%") return b === 0 ? 0 : a % b;
			return Math.pow(a, b);
		}
		case "call": {
			const fn = FNS[node.name.toLowerCase()];
			if (!fn) throw new Error(`Función desconocida «${node.name}»`);
			return fn(node.args.map((arg) => evalAst(arg, env)));
		}
	}
}
function compileExpr(src) {
	const trimmed = src.trim();
	if (trimmed.length > 500) throw new Error("La expresión es demasiado larga");
	const ast = parse(tokenize(trimmed));
	const fn = (env) => evalAst(ast, env);
	fn({
		t: 0,
		n: 0,
		sr: 44100,
		x: 0,
		l: 0,
		r: 0
	});
	return fn;
}
var EXPR_PRESETS = [
	{
		name: "La 440",
		expr: "sin(2*pi*440*t)*0.55"
	},
	{
		name: "Acorde menor",
		expr: "(sin(2*pi*220*t)+sin(2*pi*261.63*t)+sin(2*pi*329.63*t))*0.22"
	},
	{
		name: "Barrido",
		expr: "sin(2*pi*(80*t+140*t*t))*exp(-t*0.35)*0.5"
	},
	{
		name: "Tono de línea",
		expr: "(sin(2*pi*350*t)+sin(2*pi*440*t))*0.28"
	},
	{
		name: "Sirena",
		expr: "sin(2*pi*740*t)*(0.35+0.25*sign(sin(2*pi*3*t)))"
	},
	{
		name: "Ruido",
		expr: "noise()*0.35"
	},
	{
		name: "Modulación en anillo",
		expr: "x*sin(2*pi*30*t)"
	}
];
function fft(re, im, inverse = false) {
	const n = re.length;
	for (let i = 1, j = 0; i < n; i++) {
		let bit = n >> 1;
		for (; j & bit; bit >>= 1) j ^= bit;
		j ^= bit;
		if (i < j) {
			const tr = re[i];
			re[i] = re[j];
			re[j] = tr;
			const ti = im[i];
			im[i] = im[j];
			im[j] = ti;
		}
	}
	const sign = inverse ? 1 : -1;
	for (let len = 2; len <= n; len <<= 1) {
		const ang = sign * 2 * Math.PI / len;
		const wlenRe = Math.cos(ang);
		const wlenIm = Math.sin(ang);
		const half = len >> 1;
		for (let i = 0; i < n; i += len) {
			let wRe = 1;
			let wIm = 0;
			for (let k = 0; k < half; k++) {
				const a = i + k;
				const b = a + half;
				const vRe = re[b] * wRe - im[b] * wIm;
				const vIm = re[b] * wIm + im[b] * wRe;
				re[b] = re[a] - vRe;
				im[b] = im[a] - vIm;
				re[a] += vRe;
				im[a] += vIm;
				const nextRe = wRe * wlenRe - wIm * wlenIm;
				wIm = wRe * wlenIm + wIm * wlenRe;
				wRe = nextRe;
			}
		}
	}
	if (inverse) for (let i = 0; i < n; i++) {
		re[i] /= n;
		im[i] /= n;
	}
}
var GROUP_ORDER = [
	"Volumen",
	"Filtro",
	"Dinámica",
	"Espacio",
	"Tiempo",
	"Estéreo",
	"Reparación",
	"Generar"
];
var EQ = [
	[
		"b31",
		"31",
		31
	],
	[
		"b63",
		"63",
		63
	],
	[
		"b125",
		"125",
		125
	],
	[
		"b250",
		"250",
		250
	],
	[
		"b500",
		"500",
		500
	],
	[
		"b1k",
		"1k",
		1e3
	],
	[
		"b2k",
		"2k",
		2e3
	],
	[
		"b4k",
		"4k",
		4e3
	],
	[
		"b8k",
		"8k",
		8e3
	],
	[
		"b16k",
		"16k",
		16e3
	]
];
function knob(key, label, min, max, step, unit, fallback) {
	return {
		type: "knob",
		key,
		label,
		min,
		max,
		step,
		unit,
		default: fallback
	};
}
function choice(key, label, options, fallback) {
	return {
		type: "select",
		key,
		label,
		options,
		default: fallback
	};
}
var curve = choice("curve", "Curva", [
	{
		value: "lineal",
		label: "Lineal"
	},
	{
		value: "suave",
		label: "Suave"
	},
	{
		value: "lento",
		label: "Lento"
	}
], "suave");
var keep = choice("keep", "Duración", [{
	value: "si",
	label: "Conservar"
}, {
	value: "no",
	label: "Dejar que cambie"
}], "si");
var EFFECTS = [
	{
		id: "volume",
		group: "Volumen",
		name: "Cambiar volumen",
		blurb: "Sube o baja el tramo, en decibelios.",
		scope: "selection",
		params: [knob("db", "Ganancia", -36, 24, .1, "dB", 0)],
		presets: [
			{
				name: "+6 dB",
				values: { db: 6 }
			},
			{
				name: "−6 dB",
				values: { db: -6 }
			},
			{
				name: "Susurro",
				values: { db: -18 }
			}
		]
	},
	{
		id: "fadeIn",
		group: "Volumen",
		name: "Fundido de entrada",
		blurb: "Entra desde el silencio.",
		scope: "selection",
		params: [curve],
		presets: [{
			name: "Suave",
			values: { curve: "suave" }
		}]
	},
	{
		id: "fadeOut",
		group: "Volumen",
		name: "Fundido de salida",
		blurb: "Se apaga hasta el silencio.",
		scope: "selection",
		params: [curve],
		presets: [{
			name: "Lento",
			values: { curve: "lento" }
		}]
	},
	{
		id: "maximize",
		group: "Volumen",
		name: "Maximizar",
		blurb: "Lleva el pico del tramo al nivel pedido.",
		scope: "selection",
		params: [knob("db", "Pico", -12, 0, .1, "dB", 0)],
		presets: [
			{
				name: "0 dB",
				values: { db: 0 }
			},
			{
				name: "−1 dB",
				values: { db: -1 }
			},
			{
				name: "−3 dB",
				values: { db: -3 }
			}
		]
	},
	{
		id: "shape",
		group: "Volumen",
		name: "Forma de volumen",
		blurb: "Dibuja la envolvente. 1 es el volumen original.",
		scope: "selection",
		params: [{
			type: "envelope",
			key: "env",
			label: "Envolvente",
			min: 0,
			max: 2,
			default: "0,1;1,1"
		}],
		presets: [
			{
				name: "Fundido",
				values: { env: "0,0;1,1" }
			},
			{
				name: "Apagado",
				values: { env: "0,1;1,0" }
			},
			{
				name: "Hinchado",
				values: { env: "0,0.2;0.5,1.4;1,0.2" }
			}
		]
	},
	{
		id: "mute",
		group: "Volumen",
		name: "Silenciar",
		blurb: "Deja el tramo en cero.",
		scope: "selection",
		params: [],
		presets: []
	},
	{
		id: "autoGain",
		group: "Volumen",
		name: "Auto ganancia",
		blurb: "Empareja el volumen a lo largo del tramo.",
		scope: "selection",
		params: [
			knob("target", "Objetivo", -36, -6, .5, "dB", -18),
			knob("window", "Ventana", .05, 1, .01, "s", .25),
			knob("max", "Tope", 0, 24, .5, "dB", 12)
		],
		presets: [{
			name: "Voz",
			values: {
				target: -16,
				window: .2,
				max: 12
			}
		}, {
			name: "Podcast",
			values: {
				target: -19,
				window: .4,
				max: 10
			}
		}]
	},
	{
		id: "match",
		group: "Volumen",
		name: "Igualar volumen",
		blurb: "Una sola ganancia para que el RMS llegue al objetivo.",
		scope: "selection",
		params: [knob("target", "RMS", -36, -6, .5, "dB", -18)],
		presets: [{
			name: "Streaming",
			values: { target: -14 }
		}, {
			name: "Voz",
			values: { target: -18 }
		}]
	},
	{
		id: "lowpass",
		group: "Filtro",
		name: "Pasa bajos",
		blurb: "Quita el brillo por encima de la frecuencia.",
		scope: "selection",
		params: [knob("freq", "Frecuencia", 40, 18e3, 1, "Hz", 4e3), knob("q", "Q", .2, 8, .1, "", .7)],
		presets: [
			{
				name: "Calor",
				values: {
					freq: 8e3,
					q: .7
				}
			},
			{
				name: "Radio",
				values: {
					freq: 3500,
					q: .7
				}
			},
			{
				name: "Muffled",
				values: {
					freq: 800,
					q: .8
				}
			}
		]
	},
	{
		id: "highpass",
		group: "Filtro",
		name: "Pasa altos",
		blurb: "Quita graves y rumble.",
		scope: "selection",
		params: [knob("freq", "Frecuencia", 20, 8e3, 1, "Hz", 80), knob("q", "Q", .2, 8, .1, "", .7)],
		presets: [
			{
				name: "Rumble",
				values: {
					freq: 40,
					q: .7
				}
			},
			{
				name: "Voz",
				values: {
					freq: 100,
					q: .7
				}
			},
			{
				name: "Teléfono",
				values: {
					freq: 300,
					q: .7
				}
			}
		]
	},
	{
		id: "bandpass",
		group: "Filtro",
		name: "Pasa banda",
		blurb: "Deja una franja y apaga el resto.",
		scope: "selection",
		params: [knob("freq", "Centro", 40, 12e3, 1, "Hz", 1e3), knob("q", "Q", .3, 12, .1, "", 1.2)],
		presets: [{
			name: "Megáfono",
			values: {
				freq: 1400,
				q: .8
			}
		}, {
			name: "Presencia",
			values: {
				freq: 3e3,
				q: 1.4
			}
		}]
	},
	{
		id: "notch",
		group: "Filtro",
		name: "Rechazo de banda",
		blurb: "Un tajo estrecho para un zumbido.",
		scope: "selection",
		params: [knob("freq", "Centro", 30, 12e3, 1, "Hz", 60), knob("q", "Q", .5, 20, .1, "", 8)],
		presets: [
			{
				name: "60 Hz",
				values: {
					freq: 60,
					q: 12
				}
			},
			{
				name: "50 Hz",
				values: {
					freq: 50,
					q: 12
				}
			},
			{
				name: "1 kHz",
				values: {
					freq: 1e3,
					q: 6
				}
			}
		]
	},
	{
		id: "equalizer",
		group: "Filtro",
		name: "Ecualizador",
		blurb: "Diez bandas, de los graves al aire.",
		scope: "selection",
		layout: "eq",
		params: EQ.map(([key, label]) => knob(key, label, -12, 12, .5, "dB", 0)),
		presets: [
			{
				name: "Voz",
				values: {
					b63: -3,
					b125: -2,
					b250: 1,
					b2k: 2,
					b4k: 2,
					b16k: -2
				}
			},
			{
				name: "Vinilo",
				values: {
					b31: 2,
					b63: 1,
					b8k: -2,
					b16k: -4
				}
			},
			{
				name: "Teléfono",
				values: {
					b31: -12,
					b63: -12,
					b125: -8,
					b250: -2,
					b4k: -4,
					b8k: -12,
					b16k: -12
				}
			},
			{
				name: "Noche",
				values: {
					b2k: -2,
					b4k: -3,
					b8k: -4,
					b16k: -6
				}
			}
		]
	},
	{
		id: "parametric",
		group: "Filtro",
		name: "EQ paramétrico",
		blurb: "Tres campanas: frecuencia, anchura y ganancia.",
		scope: "selection",
		params: [
			knob("f1", "F1", 40, 16e3, 1, "Hz", 120),
			knob("q1", "Q1", .3, 8, .1, "", .8),
			knob("g1", "G1", -12, 12, .5, "dB", 0),
			knob("f2", "F2", 40, 16e3, 1, "Hz", 1200),
			knob("q2", "Q2", .3, 8, .1, "", 1),
			knob("g2", "G2", -12, 12, .5, "dB", 0),
			knob("f3", "F3", 40, 16e3, 1, "Hz", 6e3),
			knob("q3", "Q3", .3, 8, .1, "", .8),
			knob("g3", "G3", -12, 12, .5, "dB", 0)
		],
		presets: [{
			name: "Aire",
			values: {
				g3: 3,
				f3: 8e3,
				q3: .7
			}
		}, {
			name: "Cuerpo",
			values: {
				g1: 3,
				f1: 180,
				q1: .8
			}
		}]
	},
	{
		id: "noise",
		group: "Filtro",
		name: "Reducción de ruido",
		blurb: "Resta el perfil de los pasajes más quietos.",
		scope: "selection",
		params: [knob("amount", "Fuerza", 0, 1.5, .01, "", .8)],
		presets: [{
			name: "Suave",
			values: { amount: .45 }
		}, {
			name: "Fuerte",
			values: { amount: 1.15 }
		}]
	},
	{
		id: "pop",
		group: "Filtro",
		name: "Pop y click",
		blurb: "Interpola los picos que no pertenecen al sonido.",
		scope: "selection",
		params: [knob("sens", "Sensibilidad", .02, .8, .01, "", .18)],
		presets: [{
			name: "Vinilo",
			values: { sens: .12 }
		}, {
			name: "Fuerte",
			values: { sens: .28 }
		}]
	},
	{
		id: "smooth",
		group: "Filtro",
		name: "Suavizar",
		blurb: "Promedia muestras vecinas.",
		scope: "selection",
		params: [knob("size", "Radio", 1, 40, 1, "smp", 4)],
		presets: [{
			name: "Leve",
			values: { size: 2 }
		}, {
			name: "Denso",
			values: { size: 12 }
		}]
	},
	{
		id: "compressor",
		group: "Dinámica",
		name: "Compresor",
		blurb: "Baja lo que pasa del umbral.",
		scope: "selection",
		params: [
			knob("threshold", "Umbral", -48, 0, .5, "dB", -18),
			knob("ratio", "Razón", 1, 20, .1, ":1", 3),
			knob("attack", "Ataque", .001, .2, .001, "s", .01),
			knob("release", "Retorno", .02, 1, .01, "s", .15),
			knob("makeup", "Compensar", 0, 18, .5, "dB", 2)
		],
		presets: [
			{
				name: "Voz",
				values: {
					threshold: -20,
					ratio: 3,
					attack: .012,
					release: .18,
					makeup: 3
				}
			},
			{
				name: "Pegamento",
				values: {
					threshold: -16,
					ratio: 1.8,
					attack: .03,
					release: .25,
					makeup: 1
				}
			},
			{
				name: "Aplastar",
				values: {
					threshold: -28,
					ratio: 8,
					attack: .004,
					release: .12,
					makeup: 6
				}
			}
		]
	},
	{
		id: "expander",
		group: "Dinámica",
		name: "Expansor",
		blurb: "Aleja todavía más lo que ya está bajo.",
		scope: "selection",
		params: [
			knob("threshold", "Umbral", -60, -10, .5, "dB", -40),
			knob("ratio", "Razón", 1, 8, .1, ":1", 2),
			knob("attack", "Ataque", .001, .1, .001, "s", .005),
			knob("release", "Retorno", .02, .8, .01, "s", .12)
		],
		presets: [{
			name: "Ruido de fondo",
			values: {
				threshold: -46,
				ratio: 2.4
			}
		}]
	},
	{
		id: "limiter",
		group: "Dinámica",
		name: "Limitador",
		blurb: "Un techo duro para el pico.",
		scope: "selection",
		params: [knob("threshold", "Techo", -18, 0, .1, "dB", -1), knob("release", "Retorno", .01, .4, .01, "s", .08)],
		presets: [{
			name: "−1 dB",
			values: {
				threshold: -1,
				release: .05
			}
		}, {
			name: "Seguro",
			values: {
				threshold: -3,
				release: .1
			}
		}]
	},
	{
		id: "gate",
		group: "Dinámica",
		name: "Puerta",
		blurb: "Cierra cuando el sonido cae bajo el umbral.",
		scope: "selection",
		params: [
			knob("threshold", "Umbral", -80, -10, .5, "dB", -42),
			knob("range", "Cierre", 0, 80, 1, "dB", 36),
			knob("attack", "Ataque", .001, .08, .001, "s", .004),
			knob("release", "Retorno", .02, .6, .01, "s", .1)
		],
		presets: [{
			name: "Podcast",
			values: {
				threshold: -45,
				range: 30
			}
		}]
	},
	{
		id: "echo",
		group: "Espacio",
		name: "Eco",
		blurb: "Repeticiones con caída. El derecho puede ir más tarde.",
		scope: "selection",
		params: [
			knob("delay", "Retardo", 20, 1800, 1, "ms", 280),
			knob("feedback", "Realimentación", 0, .9, .01, "", .35),
			knob("mix", "Mezcla", 0, 1, .01, "", .35),
			knob("spread", "Apertura", 1, 1.8, .01, "×", 1.25)
		],
		presets: [
			{
				name: "Slap",
				values: {
					delay: 90,
					feedback: .1,
					mix: .35,
					spread: 1
				}
			},
			{
				name: "Ping",
				values: {
					delay: 220,
					feedback: .32,
					mix: .4,
					spread: 1.5
				}
			},
			{
				name: "Cañón",
				values: {
					delay: 480,
					feedback: .48,
					mix: .4,
					spread: 1
				}
			}
		]
	},
	{
		id: "reverb",
		group: "Espacio",
		name: "Reverberación",
		blurb: "Una sala hecha de peines y pasos totales.",
		scope: "selection",
		params: [
			knob("room", "Sala", 0, 1, .01, "", .45),
			knob("damp", "Absorción", 0, .95, .01, "", .4),
			knob("mix", "Mezcla", 0, 1, .01, "", .28)
		],
		presets: [
			{
				name: "Cuarto",
				values: {
					room: .22,
					damp: .45,
					mix: .22
				}
			},
			{
				name: "Sala",
				values: {
					room: .5,
					damp: .35,
					mix: .3
				}
			},
			{
				name: "Placa",
				values: {
					room: .35,
					damp: .15,
					mix: .28
				}
			},
			{
				name: "Nave",
				values: {
					room: .85,
					damp: .25,
					mix: .4
				}
			}
		]
	},
	{
		id: "flanger",
		group: "Espacio",
		name: "Flanger",
		blurb: "Un peine que se mueve.",
		scope: "selection",
		params: [
			knob("rate", "Velocidad", .05, 8, .01, "Hz", .25),
			knob("depth", "Profundidad", .2, 8, .1, "ms", 2),
			knob("delay", "Base", .2, 10, .1, "ms", 2),
			knob("feedback", "Realimentación", 0, .9, .01, "", .45),
			knob("mix", "Mezcla", 0, 1, .01, "", .5)
		],
		presets: [{
			name: "Avión",
			values: {
				rate: .18,
				depth: 3,
				delay: 2,
				feedback: .7,
				mix: .55
			}
		}, {
			name: "Suave",
			values: {
				rate: .3,
				depth: 1.2,
				feedback: .3,
				mix: .35
			}
		}]
	},
	{
		id: "chorus",
		group: "Espacio",
		name: "Chorus",
		blurb: "Dos copias desafinadas, apenas tarde.",
		scope: "selection",
		params: [
			knob("rate", "Velocidad", .1, 4, .01, "Hz", .4),
			knob("depth", "Profundidad", .5, 8, .1, "ms", 3),
			knob("mix", "Mezcla", 0, 1, .01, "", .4)
		],
		presets: [{
			name: "Voz",
			values: {
				rate: .35,
				depth: 2.5,
				mix: .35
			}
		}, {
			name: "Ancho",
			values: {
				rate: .5,
				depth: 4.5,
				mix: .5
			}
		}]
	},
	{
		id: "doppler",
		group: "Espacio",
		name: "Doppler",
		blurb: "Pasa de largo: primero agudo y cerca, luego grave.",
		scope: "selection",
		params: [knob("depth", "Intensidad", 0, .45, .01, "", .16)],
		presets: [{
			name: "Calle",
			values: { depth: .12 }
		}, {
			name: "Pase",
			values: { depth: .28 }
		}]
	},
	{
		id: "vibrato",
		group: "Espacio",
		name: "Vibrato",
		blurb: "El tono oscila, sin eco.",
		scope: "selection",
		params: [knob("rate", "Velocidad", 1, 10, .1, "Hz", 5), knob("depth", "Profundidad", .2, 8, .1, "ms", 1.5)],
		presets: [{
			name: "Cuerda",
			values: {
				rate: 5.5,
				depth: 1.2
			}
		}, {
			name: "Ancho",
			values: {
				rate: 4,
				depth: 3
			}
		}]
	},
	{
		id: "pitch",
		group: "Tiempo",
		name: "Tono",
		blurb: "Sube o baja en semitonos. Puedes conservar la duración.",
		scope: "selection",
		params: [knob("semi", "Semitonos", -12, 12, .1, "st", 0), keep],
		presets: [
			{
				name: "Octava arriba",
				values: {
					semi: 12,
					keep: "no"
				}
			},
			{
				name: "Octava abajo",
				values: {
					semi: -12,
					keep: "no"
				}
			},
			{
				name: "−2, duración",
				values: {
					semi: -2,
					keep: "si"
				}
			}
		]
	},
	{
		id: "time",
		group: "Tiempo",
		name: "Deformar tiempo",
		blurb: "100% es el original. 200% dura el doble.",
		scope: "selection",
		params: [knob("percent", "Duración", 25, 400, 1, "%", 100), keep],
		presets: [
			{
				name: "Mitad",
				values: {
					percent: 50,
					keep: "si"
				}
			},
			{
				name: "Doble",
				values: {
					percent: 200,
					keep: "si"
				}
			},
			{
				name: "Cinta lenta",
				values: {
					percent: 140,
					keep: "no"
				}
			}
		]
	},
	{
		id: "reverse",
		group: "Tiempo",
		name: "Invertir",
		blurb: "El tramo se escucha al revés.",
		scope: "selection",
		params: [],
		presets: []
	},
	{
		id: "mechanize",
		group: "Tiempo",
		name: "Mecanizar",
		blurb: "Mantiene muestras y recorta la palabra digital.",
		scope: "selection",
		params: [knob("bits", "Bits", 4, 16, 1, "bit", 8), knob("rate", "Toma", 400, 18e3, 10, "Hz", 5e3)],
		presets: [
			{
				name: "Radio",
				values: {
					bits: 8,
					rate: 8e3
				}
			},
			{
				name: "Robot",
				values: {
					bits: 5,
					rate: 2500
				}
			},
			{
				name: "Polvo",
				values: {
					bits: 12,
					rate: 12e3
				}
			}
		]
	},
	{
		id: "resample",
		group: "Tiempo",
		name: "Remuestrear",
		blurb: "Cambia la frecuencia y conserva la duración.",
		scope: "file",
		params: [choice("rate", "Frecuencia", [
			"8000",
			"11025",
			"16000",
			"22050",
			"44100",
			"48000",
			"96000"
		].map((value) => ({
			value,
			label: `${value} Hz`
		})), "44100")],
		presets: [
			{
				name: "44.1",
				values: { rate: "44100" }
			},
			{
				name: "48",
				values: { rate: "48000" }
			},
			{
				name: "22",
				values: { rate: "22050" }
			}
		]
	},
	{
		id: "rate",
		group: "Tiempo",
		name: "Velocidad de reproducción",
		blurb: "Cambia el encabezado: tono y tiempo van juntos, sin reescribir muestras.",
		scope: "file",
		params: [knob("factor", "Factor", .25, 2, .01, "×", 1)],
		presets: [
			{
				name: "Octava",
				values: { factor: 2 }
			},
			{
				name: "Mitad",
				values: { factor: .5 }
			},
			{
				name: "PAL a cine",
				values: { factor: .96 }
			}
		]
	},
	{
		id: "mixer",
		group: "Estéreo",
		name: "Mezclador de canales",
		blurb: "Cada salida es una mezcla de izquierda y derecha.",
		scope: "selection",
		params: [
			knob("ll", "I ← I", -2, 2, .01, "", 1),
			knob("rl", "I ← D", -2, 2, .01, "", 0),
			knob("lr", "D ← I", -2, 2, .01, "", 0),
			knob("rr", "D ← D", -2, 2, .01, "", 1)
		],
		presets: [
			{
				name: "Intercambio",
				values: {
					ll: 0,
					rl: 1,
					lr: 1,
					rr: 0
				}
			},
			{
				name: "Mono",
				values: {
					ll: .5,
					rl: .5,
					lr: .5,
					rr: .5
				}
			},
			{
				name: "Solo izquierda",
				values: {
					ll: 1,
					rl: 0,
					lr: 1,
					rr: 0
				}
			},
			{
				name: "Karaoke",
				values: {
					ll: 1,
					rl: -1,
					lr: -1,
					rr: 1
				}
			}
		]
	},
	{
		id: "pan",
		group: "Estéreo",
		name: "Panorámica",
		blurb: "−1 es izquierda, +1 es derecha.",
		scope: "selection",
		params: [knob("pan", "Pan", -1, 1, .01, "", 0)],
		presets: [
			{
				name: "Centro",
				values: { pan: 0 }
			},
			{
				name: "Izquierda",
				values: { pan: -.7 }
			},
			{
				name: "Derecha",
				values: { pan: .7 }
			}
		]
	},
	{
		id: "vocals",
		group: "Estéreo",
		name: "Reducir voces",
		blurb: "Resta el centro. Los graves pueden quedarse.",
		scope: "selection",
		params: [knob("amount", "Fuerza", 0, 1, .01, "", .85), knob("bass", "Graves", 0, 1, .01, "", .55)],
		presets: [{
			name: "Karaoke",
			values: {
				amount: 1,
				bass: .7
			}
		}, {
			name: "Suave",
			values: {
				amount: .55,
				bass: .4
			}
		}]
	},
	{
		id: "swap",
		group: "Estéreo",
		name: "Intercambiar canales",
		blurb: "Izquierda y derecha cambian de sitio.",
		scope: "selection",
		params: [],
		presets: []
	},
	{
		id: "invert",
		group: "Estéreo",
		name: "Invertir fase",
		blurb: "Multiplica por −1 el canal activo.",
		scope: "selection",
		params: [],
		presets: []
	},
	{
		id: "widen",
		group: "Estéreo",
		name: "Ampliar estéreo",
		blurb: "0 es mono, 1 es el original, 2 es más ancho.",
		scope: "selection",
		params: [knob("width", "Ancho", 0, 2, .01, "", 1.35)],
		presets: [{
			name: "Mono",
			values: { width: 0 }
		}, {
			name: "Ancho",
			values: { width: 1.6 }
		}]
	},
	{
		id: "maxmatch",
		group: "Estéreo",
		name: "MaxMatch",
		blurb: "Empareja los picos de los dos canales y los maximiza.",
		scope: "selection",
		params: [knob("db", "Pico", -12, 0, .1, "dB", 0)],
		presets: [{
			name: "0 dB",
			values: { db: 0 }
		}]
	},
	{
		id: "mono",
		group: "Estéreo",
		name: "A mono",
		blurb: "Suma los canales en uno solo. Afecta a toda la cinta.",
		scope: "file",
		params: [],
		presets: []
	},
	{
		id: "interpolate",
		group: "Reparación",
		name: "Interpolar",
		blurb: "Sustituye el tramo por una línea entre sus bordes.",
		scope: "selection",
		params: [],
		presets: []
	},
	{
		id: "offset",
		group: "Reparación",
		name: "Desplazamiento",
		blurb: "Quita la corriente continua o añade un offset.",
		scope: "selection",
		params: [choice("mode", "Modo", [{
			value: "quitar",
			label: "Quitar DC"
		}, {
			value: "sumar",
			label: "Sumar"
		}], "quitar"), knob("amount", "Cantidad", -.25, .25, .001, "", 0)],
		presets: [{
			name: "Quitar DC",
			values: { mode: "quitar" }
		}]
	},
	{
		id: "censor",
		group: "Reparación",
		name: "Censurar",
		blurb: "Tono, ruido, silencio o un galimatías.",
		scope: "selection",
		params: [
			choice("kind", "Tipo", [
				{
					value: "tono",
					label: "Tono"
				},
				{
					value: "ruido",
					label: "Ruido"
				},
				{
					value: "silencio",
					label: "Silencio"
				},
				{
					value: "galimatias",
					label: "Galimatías"
				}
			], "tono"),
			knob("freq", "Frecuencia", 80, 4e3, 1, "Hz", 1e3),
			knob("level", "Nivel", -18, 0, .5, "dB", -3),
			knob("fade", "Fundido", 0, 40, 1, "ms", 8)
		],
		presets: [
			{
				name: "Pitido",
				values: {
					kind: "tono",
					freq: 1e3,
					level: -3
				}
			},
			{
				name: "Estática",
				values: {
					kind: "ruido",
					level: -6
				}
			},
			{
				name: "Galimatías",
				values: { kind: "galimatias" }
			}
		]
	},
	{
		id: "silence",
		group: "Reparación",
		name: "Reducir silencios",
		blurb: "Quita los pasajes que quedan bajo el umbral.",
		scope: "selection",
		params: [knob("thresh", "Umbral", -80, -20, 1, "dB", -45), knob("min", "Mínimo", 20, 2e3, 10, "ms", 250)],
		presets: [{
			name: "Pausas",
			values: {
				thresh: -42,
				min: 300
			}
		}, {
			name: "Aire",
			values: {
				thresh: -55,
				min: 120
			}
		}]
	},
	{
		id: "voice",
		group: "Reparación",
		name: "Voz en off",
		blurb: "Baja la música. Si hay algo en el portapapeles, lo usa como voz.",
		scope: "selection",
		params: [knob("duck", "Atenuación", -36, 0, .5, "dB", -12)],
		presets: [{
			name: "Locución",
			values: { duck: -14 }
		}, {
			name: "Fondo",
			values: { duck: -8 }
		}]
	},
	{
		id: "expression",
		group: "Generar",
		name: "Expresión",
		blurb: "t segundos, x muestra, l y r canales. sin, cos, noise, abs, exp, pi.",
		scope: "selection",
		params: [
			{
				type: "text",
				key: "expr",
				label: "Expresión",
				default: "sin(2*pi*440*t)*0.5"
			},
			choice("mode", "Modo", [
				{
					value: "reemplazar",
					label: "Reemplazar"
				},
				{
					value: "mezclar",
					label: "Mezclar"
				},
				{
					value: "modular",
					label: "Modular"
				}
			], "reemplazar"),
			knob("level", "Nivel", 0, 1, .01, "", 1)
		],
		presets: [
			{
				name: "La 440",
				values: {
					expr: "sin(2*pi*440*t)*0.5",
					mode: "reemplazar"
				}
			},
			{
				name: "Anillo",
				values: {
					expr: "sin(2*pi*30*t)",
					mode: "modular"
				}
			},
			{
				name: "Aire",
				values: {
					expr: "noise()*0.15",
					mode: "mezclar",
					level: 1
				}
			}
		]
	}
];
var BY_ID = new Map(EFFECTS.map((effect) => [effect.id, effect]));
function getEffect(id) {
	return BY_ID.get(id) ?? null;
}
function defaultParams(def) {
	const params = {};
	for (const param of def.params) params[param.key] = param.default;
	return params;
}
function parseEnv(raw) {
	const points = raw.split(";").map((pair) => {
		const [t, v] = pair.split(",");
		return {
			t: Number(t),
			v: Number(v)
		};
	}).filter((point) => Number.isFinite(point.t) && Number.isFinite(point.v)).sort((a, b) => a.t - b.t);
	if (points.length < 2) return [{
		t: 0,
		v: 1
	}, {
		t: 1,
		v: 1
	}];
	return points;
}
function envAt(points, t) {
	const x = clamp(t, 0, 1);
	if (x <= points[0].t) return points[0].v;
	for (let i = 1; i < points.length; i++) if (x <= points[i].t) {
		const a = points[i - 1];
		const b = points[i];
		const u = (x - a.t) / Math.max(1e-6, b.t - a.t);
		return a.v + (b.v - a.v) * u;
	}
	return points[points.length - 1].v;
}
function num(params, key, fallback = 0) {
	const value = params[key];
	const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : fallback;
	return Number.isFinite(n) ? n : fallback;
}
function str(params, key, fallback = "") {
	const value = params[key];
	return typeof value === "string" ? value : fallback;
}
function activeIds(mask, count) {
	const ids = [];
	for (let i = 0; i < count; i++) if (mask[i] !== false) ids.push(i);
	return ids.length ? ids : Array.from({ length: count }, (_, i) => i);
}
function fadeCurve(t, curveName) {
	if (curveName === "lento") return t * t;
	if (curveName === "suave") return Math.sin(t * Math.PI / 2);
	return t;
}
function ensureStereo(channels) {
	if (channels.length >= 2) return channels;
	return [channels[0], new Float32Array(channels[0])];
}
function reverseRange(data, start, end) {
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
function stretch(src, outLen) {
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
			const w = .5 * (1 - Math.cos(2 * Math.PI * i / (grain - 1)));
			out[pos + i] += src[at + i] * w;
			norm[pos + i] += w;
		}
		read += hopIn;
	}
	for (let i = 0; i < outLen; i++) if (norm[i] > 1e-4) out[i] /= norm[i];
	else if (i > 0) out[i] = out[i - 1] * .999;
	return out;
}
function pitchRegion(src, semitones, keepLength) {
	const ratio = Math.pow(2, semitones / 12);
	const pitched = resampleLinear(src, Math.max(1, Math.round(src.length / ratio)));
	return keepLength ? stretch(pitched, src.length) : pitched;
}
function modulate(data, sampleRate, start, end, rate, depthMs, baseMs, feedback, mix, phase) {
	const len = Math.max(8, Math.round(sampleRate * .04));
	const buf = new Float32Array(len);
	let write = 0;
	for (let i = start; i < end; i++) {
		const delay = (baseMs + depthMs * (.5 + .5 * Math.sin(2 * Math.PI * rate * i / sampleRate + phase))) / 1e3 * sampleRate;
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
function echo(data, sampleRate, start, end, delaySec, feedback, mix) {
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
function reverb(src, sampleRate, room, damp, mix, seed) {
	const scale = (.4 + room * 1.3) * (sampleRate / 44100);
	const combs = [
		1116,
		1188,
		1277,
		1356,
		1422,
		1557
	].map((n, i) => Math.max(16, Math.round((n + seed * (40 + i)) * scale))).map((len) => {
		const buf = new Float32Array(len);
		let index = 0;
		let filter = 0;
		const feedback = .7 + room * .14;
		return (x) => {
			const y = buf[index];
			filter = y * (1 - damp) + filter * damp;
			buf[index] = x + filter * feedback;
			index = (index + 1) % len;
			return y;
		};
	});
	const allpass = (len) => {
		const buf = new Float32Array(Math.max(8, len));
		let index = 0;
		return (x) => {
			const delayed = buf[index];
			buf[index] = x + delayed * .5;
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
function dynamics(channels, ids, start, end, sampleRate, mode, threshold, ratio, attack, release, makeup) {
	const attackC = Math.exp(-1 / (sampleRate * Math.max(4e-4, attack)));
	const releaseC = Math.exp(-1 / (sampleRate * Math.max(.005, release)));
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
function spectralReduce(data, amount) {
	const size = 1024;
	const hop = 256;
	if (data.length < size * 2) return;
	const window = new Float32Array(size);
	for (let i = 0; i < size; i++) window[i] = .5 * (1 - Math.cos(2 * Math.PI * i / 1023));
	const frames = [];
	for (let pos = 0; pos + size <= data.length; pos += hop) {
		const re = new Float32Array(size);
		const im = new Float32Array(size);
		for (let i = 0; i < size; i++) re[i] = data[pos + i] * window[i];
		fft(re, im, false);
		let energy = 0;
		for (let k = 0; k < size; k += 8) energy += re[k] * re[k] + im[k] * im[k];
		frames.push({
			re,
			im,
			energy
		});
	}
	if (!frames.length) return;
	const quiet = [...frames].sort((a, b) => a.energy - b.energy);
	const take = Math.max(1, Math.floor(quiet.length * .18));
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
function gibberish(src, sampleRate) {
	const block = Math.max(32, Math.round(sampleRate * .07));
	const blocks = [];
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
function applyEffect(args) {
	const def = getEffect(args.id);
	if (!def) throw new Error("Ese efecto no existe.");
	const originalLength = args.channels[0]?.length ?? 0;
	if (!originalLength) throw new Error("La cinta está vacía.");
	let channels = args.channels.map((channel) => new Float32Array(channel));
	let sampleRate = args.sampleRate;
	let start = def.scope === "file" ? 0 : clamp(Math.min(args.start, args.end), 0, originalLength);
	let end = def.scope === "file" ? originalLength : clamp(Math.max(args.start, args.end), 0, originalLength);
	if (def.scope === "selection" && end - start < 1) throw new Error("Selecciona un tramo de la cinta.");
	const oldEnd = end;
	const params = {
		...defaultParams(def),
		...args.params
	};
	if ((/* @__PURE__ */ new Set([
		"mixer",
		"pan",
		"vocals",
		"swap",
		"widen",
		"maxmatch"
	])).has(def.id)) channels = ensureStereo(channels);
	const ids = () => activeIds(args.mask, channels.length);
	const finish = () => {
		const untouched = originalLength - (oldEnd - start);
		const newRegion = (channels[0]?.length ?? 0) - untouched;
		return {
			channels,
			sampleRate,
			start,
			oldEnd,
			newEnd: start + Math.max(0, newRegion)
		};
	};
	if (def.id === "volume") {
		const gain = dbToGain(num(params, "db"));
		for (const id of ids()) for (let i = start; i < end; i++) channels[id][i] *= gain;
		return finish();
	}
	if (def.id === "fadeIn" || def.id === "fadeOut") {
		const name = str(params, "curve", "suave");
		const span = Math.max(1, end - start - 1);
		for (const id of ids()) for (let i = start; i < end; i++) {
			const t = (i - start) / span;
			const g = fadeCurve(def.id === "fadeIn" ? t : 1 - t, name);
			channels[id][i] *= g;
		}
		return finish();
	}
	if (def.id === "maximize" || def.id === "maxmatch") {
		const target = dbToGain(num(params, "db"));
		if (def.id === "maxmatch" && channels.length > 1) for (const id of [0, 1]) {
			let peak = 1e-8;
			for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(channels[id][i]));
			const gain = target / peak;
			for (let i = start; i < end; i++) channels[id][i] *= gain;
		}
		else {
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
			const win = Math.max(8, Math.round(sampleRate * num(params, "window", .25)));
			let sum = 0;
			let gain = 1;
			const coef = Math.exp(-1 / (sampleRate * .05));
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
		const coeff = design(def.id === "lowpass" ? "lp" : def.id === "highpass" ? "hp" : def.id === "bandpass" ? "bp" : "notch", num(params, "freq", 1e3), num(params, "q", .7), 0, sampleRate);
		for (const id of ids()) runBiq(channels[id], coeff, start, end);
		return finish();
	}
	if (def.id === "equalizer") {
		for (const [key, , freq] of EQ) {
			const gain = num(params, key, 0);
			if (Math.abs(gain) < .05) continue;
			const coeff = design("peak", freq, 1.15, gain, sampleRate);
			for (const id of ids()) runBiq(channels[id], coeff, start, end);
		}
		return finish();
	}
	if (def.id === "parametric") {
		for (const band of [
			1,
			2,
			3
		]) {
			const gain = num(params, `g${band}`, 0);
			if (Math.abs(gain) < .05) continue;
			const coeff = design("peak", num(params, `f${band}`, 1e3), num(params, `q${band}`, 1), gain, sampleRate);
			for (const id of ids()) runBiq(channels[id], coeff, start, end);
		}
		return finish();
	}
	if (def.id === "noise") {
		const amount = num(params, "amount", .8);
		for (const id of ids()) {
			const slice = channels[id].subarray(start, end);
			if (slice.length > sampleRate * 18) {
				let env = 0;
				const floor = .012 * (1.2 - Math.min(1, amount));
				for (let i = 0; i < slice.length; i++) {
					env = env * .985 + Math.abs(slice[i]) * .015;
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
		const sens = num(params, "sens", .18);
		for (const id of ids()) {
			const data = channels[id];
			for (let pass = 0; pass < 2; pass++) for (let i = Math.max(start, 1); i < end - 1; i++) {
				const jumpIn = Math.abs(data[i] - data[i - 1]);
				const jumpOut = Math.abs(data[i] - data[i + 1]);
				const neighbors = Math.abs(data[i + 1] - data[i - 1]);
				if (jumpIn > sens && jumpOut > sens && neighbors < sens) data[i] = (data[i - 1] + data[i + 1]) / 2;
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
		dynamics(channels, ids(), start, end, sampleRate, mode, num(params, "threshold", mode === "gate" ? -42 : -18), num(params, mode === "gate" ? "range" : "ratio", mode === "limit" ? 20 : 3), num(params, "attack", .01), num(params, "release", .12), def.id === "compressor" ? num(params, "makeup", 0) : 0);
		return finish();
	}
	if (def.id === "echo") {
		const delay = num(params, "delay", 280) / 1e3;
		const feedback = num(params, "feedback", .35);
		const mix = num(params, "mix", .35);
		const spread = num(params, "spread", 1);
		ids().forEach((id, index) => echo(channels[id], sampleRate, start, end, delay * (index === 0 ? 1 : spread), feedback, mix));
		return finish();
	}
	if (def.id === "reverb") {
		for (const id of ids()) {
			const slice = channels[id].subarray(start, end);
			const wet = reverb(slice, sampleRate, num(params, "room", .45), num(params, "damp", .4), num(params, "mix", .28), id + 1);
			slice.set(wet);
		}
		return finish();
	}
	if (def.id === "flanger") {
		for (const id of ids()) modulate(channels[id], sampleRate, start, end, num(params, "rate", .25), num(params, "depth", 2), num(params, "delay", 2), num(params, "feedback", .45), num(params, "mix", .5), id);
		return finish();
	}
	if (def.id === "chorus") {
		for (const id of ids()) {
			const copy = new Float32Array(channels[id]);
			modulate(channels[id], sampleRate, start, end, num(params, "rate", .4), num(params, "depth", 3), 12, .15, num(params, "mix", .4), 0);
			modulate(copy, sampleRate, start, end, num(params, "rate", .4) * 1.17, num(params, "depth", 3), 16, .1, 1, 1.7);
			for (let i = start; i < end; i++) channels[id][i] = channels[id][i] * .7 + copy[i] * .3;
		}
		return finish();
	}
	if (def.id === "doppler") {
		const depth = num(params, "depth", .16);
		channels.map((channel) => {
			const src = channel.subarray(start, end);
			const out = new Float32Array(src.length);
			let pos = 0;
			for (let i = 0; i < src.length; i++) {
				const p = src.length <= 1 ? 0 : i / (src.length - 1);
				const speed = 1 + depth * Math.cos(p * Math.PI);
				const amp = .58 + .42 * Math.sin(p * Math.PI);
				const i0 = Math.max(0, Math.min(src.length - 1, Math.floor(pos)));
				const i1 = Math.min(src.length - 1, i0 + 1);
				const frac = clamp(pos - i0, 0, 1);
				out[i] = (src[i0] * (1 - frac) + src[i1] * frac) * amp;
				pos = Math.min(src.length - 1, pos + speed);
			}
			return out;
		}).forEach((region, id) => channelWrite(channels, id, start, region));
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
		if (!regions.every((region) => region.length === regions[0].length)) throw new Error("Los canales quedaron de distinto largo.");
		channels = splice(channels, start, end, regions);
		return finish();
	}
	if (def.id === "reverse") {
		for (const id of ids()) reverseRange(channels[id], start, end);
		return finish();
	}
	if (def.id === "mechanize") {
		const bits = Math.round(clamp(num(params, "bits", 8), 2, 16));
		const step = Math.max(1, Math.round(sampleRate / Math.max(40, num(params, "rate", 5e3))));
		const levels = 2 ** bits;
		for (const id of ids()) {
			const data = channels[id];
			let held = data[start] ?? 0;
			for (let i = start; i < end; i++) {
				if ((i - start) % step === 0) held = data[i];
				const q = Math.round((clamp(held, -1, 1) * .5 + .5) * (levels - 1));
				data[i] = q / (levels - 1) * 2 - 1;
			}
		}
		return finish();
	}
	if (def.id === "resample") {
		const target = Number(str(params, "rate", "44100"));
		if (!Number.isFinite(target) || target < 1e3) throw new Error("Frecuencia no válida.");
		if (target === sampleRate) throw new Error("La cinta ya está en esa frecuencia.");
		const len = Math.max(1, Math.round(originalLength * target / sampleRate));
		assertDuration(len, target);
		channels = channels.map((channel) => resampleLinear(channel, len));
		sampleRate = target;
		return finish();
	}
	if (def.id === "rate") {
		const next = clamp(sampleRate * num(params, "factor", 1), 4e3, 192e3);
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
		const angle = (clamp(num(params, "pan", 0), -1, 1) + 1) * Math.PI / 4;
		const gainL = Math.cos(angle);
		const gainR = Math.sin(angle);
		for (let i = start; i < end; i++) {
			channels[0][i] *= gainL;
			channels[1][i] *= gainR;
		}
		return finish();
	}
	if (def.id === "vocals") {
		const amount = clamp(num(params, "amount", .85), 0, 1);
		const bassKeep = clamp(num(params, "bass", .5), 0, 1);
		const bass = new Float32Array(end - start);
		for (let i = start; i < end; i++) bass[i - start] = (channels[0][i] + channels[1][i]) * .5;
		runBiq(bass, design("lp", 180, .7, 0, sampleRate));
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
			const mid = (channels[0][i] + channels[1][i]) * .5;
			const side = (channels[0][i] - channels[1][i]) * .5 * width;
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
			for (let i = start; i < end; i++) data[i] = left + (right - left) * (i - start) / span;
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
		const freq = num(params, "freq", 1e3);
		const level = dbToGain(num(params, "level", -3));
		const fadeN = Math.round(num(params, "fade", 8) / 1e3 * sampleRate);
		for (const id of ids()) {
			const data = channels[id];
			const body = new Float32Array(end - start);
			if (kind === "silencio") body.fill(0);
			else if (kind === "ruido") for (let i = 0; i < body.length; i++) body[i] = (Math.random() * 2 - 1) * level;
			else if (kind === "galimatias") {
				const scrambled = gibberish(data.subarray(start, end), sampleRate);
				for (let i = 0; i < body.length; i++) body[i] = scrambled[i] * level;
			} else for (let i = 0; i < body.length; i++) body[i] = Math.sin(2 * Math.PI * freq * i / sampleRate) * level;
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
		const min = Math.max(1, Math.round(num(params, "min", 250) / 1e3 * sampleRate));
		const len = end - start;
		const drop = new Uint8Array(len);
		let run = 0;
		const peakAt = (index) => {
			let peak = 0;
			for (const channel of channels) peak = Math.max(peak, Math.abs(channel[start + index] ?? 0));
			return peak;
		};
		for (let i = 0; i < len; i++) if (peakAt(i) < thresh) run++;
		else {
			if (run >= min) drop.fill(1, i - run, i);
			run = 0;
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
		let env = null;
		if (clip && clip.channels[0]?.length) {
			const ratio = sampleRate / clip.sampleRate;
			const len = Math.max(1, Math.round(clip.channels[0].length * ratio));
			const voice = resampleLinear(clip.channels[0], len);
			env = new Float32Array(end - start);
			let follower = 0;
			for (let i = 0; i < env.length; i++) {
				const sample = voice[i] ?? 0;
				follower = Math.max(Math.abs(sample), follower * .995);
				env[i] = follower;
			}
		}
		for (const id of ids()) {
			let gain = 1;
			const coef = Math.exp(-1 / (sampleRate * .02));
			for (let i = start; i < end; i++) {
				const want = env ? env[i - start] > .02 ? duck : 1 : duck;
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
		for (const id of ids()) for (let i = start; i < end; i++) {
			const x = channels[id][i];
			const l = channels[0][i];
			const r = (channels[1] ?? channels[0])[i];
			const safe = clamp(fn({
				t: i / sampleRate,
				n: i,
				sr: sampleRate,
				x,
				l,
				r
			}) * level, -2, 2);
			channels[id][i] = mode === "mezclar" ? clamp(x + safe, -2, 2) : mode === "modular" ? clamp(x * safe, -2, 2) : clamp(safe, -1, 1);
		}
		return finish();
	}
	throw new Error("Ese efecto no está cableado.");
}
function channelWrite(channels, id, start, region) {
	channels[id].set(region, start);
}
function splice(channels, start, end, regions) {
	return channels.map((channel, index) => {
		const mid = regions[index] ?? regions[0];
		const out = new Float32Array(start + mid.length + Math.max(0, channel.length - end));
		out.set(channel.subarray(0, start));
		out.set(mid, start);
		if (end < channel.length) out.set(channel.subarray(end), start + mid.length);
		return out;
	});
}
var listeners = /* @__PURE__ */ new Set();
var stopListeners = /* @__PURE__ */ new Set();
var audio = null;
var source = null;
var gain = null;
var panner = null;
var analyserL = null;
var analyserR = null;
var mute = null;
var splitter = null;
var playing = false;
var recording = false;
var speed = 1;
var sampleRate = 44100;
var anchorSample = 0;
var anchorTime = 0;
var loopOn = false;
var loopStart = 0;
var loopEnd = 0;
var lastSample = null;
var recStop = null;
var workletReady = false;
var timeL = /* @__PURE__ */ new Uint8Array(1024);
var timeR = /* @__PURE__ */ new Uint8Array(1024);
var freq = /* @__PURE__ */ new Uint8Array(256);
function emit() {
	for (const listener of listeners) listener();
}
async function context() {
	if (!audio) audio = new AudioContext();
	if (audio.state === "suspended") await audio.resume();
	if (!gain || !panner || !analyserL || !analyserR || !mute || !splitter) {
		gain = audio.createGain();
		panner = audio.createStereoPanner();
		analyserL = audio.createAnalyser();
		analyserR = audio.createAnalyser();
		analyserL.fftSize = 512;
		analyserR.fftSize = 512;
		mute = audio.createGain();
		mute.gain.value = 0;
		splitter = audio.createChannelSplitter(2);
		gain.connect(panner);
		panner.connect(audio.destination);
		panner.connect(splitter);
		splitter.connect(analyserL, 0);
		splitter.connect(analyserR, 1);
		analyserL.connect(mute);
		analyserR.connect(mute);
		mute.connect(audio.destination);
	}
	return audio;
}
function currentSample() {
	if (!playing || !audio) return lastSample;
	const elapsed = (audio.currentTime - anchorTime) * speed;
	let sample = anchorSample + elapsed * sampleRate;
	if (loopOn && loopEnd > loopStart) {
		const span = loopEnd - loopStart;
		sample = loopStart + ((sample - loopStart) % span + span) % span;
	}
	return Math.max(0, Math.floor(sample));
}
var player = {
	get playing() {
		return playing;
	},
	get recording() {
		return recording;
	},
	get lastSample() {
		return lastSample;
	},
	subscribe(listener) {
		listeners.add(listener);
		return () => {
			listeners.delete(listener);
		};
	},
	onStop(listener) {
		stopListeners.add(listener);
		return () => {
			stopListeners.delete(listener);
		};
	},
	currentSample,
	stop() {
		const sample = currentSample();
		if (source) {
			source.onended = null;
			try {
				source.stop();
			} catch {}
			source.disconnect();
			source = null;
		}
		const was = playing;
		playing = false;
		lastSample = sample;
		if (was) {
			emit();
			for (const listener of stopListeners) listener(sample);
		}
	},
	async play(channels, rate, from, to, monitor, loop) {
		if (!channels[0]?.length) return;
		const ctx = await context();
		this.stop();
		const buffer = ctx.createBuffer(channels.length, channels[0].length, rate);
		channels.forEach((channel, index) => buffer.copyToChannel(channel, index));
		const node = ctx.createBufferSource();
		node.buffer = buffer;
		speed = clampSpeed(monitor.speed);
		node.playbackRate.value = speed;
		gain.gain.value = monitor.volume;
		panner.pan.value = clampPan(monitor.balance);
		const fromSample = Math.max(0, Math.min(channels[0].length - 1, from));
		const toSample = Math.max(fromSample + 1, Math.min(channels[0].length, to));
		loopOn = loop && toSample - fromSample > rate * .05;
		loopStart = fromSample;
		loopEnd = toSample;
		if (loopOn) {
			node.loop = true;
			node.loopStart = fromSample / rate;
			node.loopEnd = toSample / rate;
		}
		node.connect(gain);
		sampleRate = rate;
		anchorSample = fromSample;
		anchorTime = ctx.currentTime;
		lastSample = fromSample;
		node.onended = () => {
			if (source !== node) return;
			const sample = currentSample();
			playing = false;
			source = null;
			lastSample = loopOn ? fromSample : toSample;
			emit();
			for (const listener of stopListeners) listener(sample ?? lastSample);
		};
		source = node;
		playing = true;
		node.start(0, fromSample / rate);
		emit();
	},
	setMonitor(monitor) {
		const next = clampSpeed(monitor.speed);
		if (gain) gain.gain.value = monitor.volume;
		if (panner) panner.pan.value = clampPan(monitor.balance);
		if (playing && audio && source && next !== speed) {
			const sample = currentSample() ?? anchorSample;
			speed = next;
			source.playbackRate.value = speed;
			anchorSample = sample;
			anchorTime = audio.currentTime;
		} else {
			speed = next;
			if (source) source.playbackRate.value = speed;
		}
	},
	levels() {
		if (!analyserL || !analyserR) return {
			l: 0,
			r: 0
		};
		analyserL.getByteTimeDomainData(timeL);
		analyserR.getByteTimeDomainData(timeR);
		return {
			l: peakByte(timeL),
			r: peakByte(timeR)
		};
	},
	frequency() {
		if (!playing || !analyserL) return null;
		analyserL.getByteFrequencyData(freq);
		return freq;
	},
	async startRec() {
		const ctx = await context();
		this.stop();
		const stream = await navigator.mediaDevices.getUserMedia({ audio: {
			echoCancellation: false,
			noiseSuppression: false
		} });
		const input = ctx.createMediaStreamSource(stream);
		const chunks = [];
		let node = null;
		if (!workletReady) try {
			const url = URL.createObjectURL(new Blob([`class ArgentumRec extends AudioWorkletProcessor{process(inputs){const input=inputs[0];if(input&&input[0]){const copy=[];for(let i=0;i<input.length;i++)copy.push(input[i].slice());this.port.postMessage(copy);}return true}}registerProcessor("argentum-rec",ArgentumRec);`], { type: "text/javascript" }));
			await ctx.audioWorklet.addModule(url);
			URL.revokeObjectURL(url);
			workletReady = true;
		} catch {
			workletReady = false;
		}
		if (workletReady) {
			const worklet = new AudioWorkletNode(ctx, "argentum-rec");
			worklet.port.onmessage = (event) => {
				if (Array.isArray(event.data)) chunks.push(event.data);
			};
			input.connect(worklet);
			worklet.connect(mute);
			node = worklet;
		} else {
			const processor = ctx.createScriptProcessor(4096, 2, 2);
			processor.onaudioprocess = (event) => {
				const frame = [];
				for (let i = 0; i < event.inputBuffer.numberOfChannels; i++) frame.push(new Float32Array(event.inputBuffer.getChannelData(i)));
				chunks.push(frame);
			};
			input.connect(processor);
			processor.connect(mute);
			node = processor;
		}
		input.connect(splitter);
		recording = true;
		emit();
		recStop = async () => {
			recording = false;
			stream.getTracks().forEach((track) => track.stop());
			input.disconnect();
			node?.disconnect();
			recStop = null;
			emit();
			if (!chunks.length) return null;
			return {
				channels: concatChunks(chunks),
				sampleRate: ctx.sampleRate
			};
		};
	},
	async decode(buffer) {
		const audioBuf = await (await context()).decodeAudioData(buffer.slice(0));
		const count = Math.min(2, audioBuf.numberOfChannels);
		const channels = [];
		for (let i = 0; i < count; i++) channels.push(audioBuf.getChannelData(i).slice());
		if ((channels[0]?.length ?? 0) / audioBuf.sampleRate > 720) throw new Error("Esa cinta pasa de 12 minutos.");
		return {
			channels,
			sampleRate: audioBuf.sampleRate
		};
	},
	async stopRec() {
		if (!recStop) {
			recording = false;
			return null;
		}
		return recStop();
	}
};
function clampSpeed(value) {
	return Math.max(.25, Math.min(2, value || 1));
}
function clampPan(value) {
	return Math.max(-1, Math.min(1, value || 0));
}
function peakByte(data) {
	let peak = 0;
	for (let i = 0; i < data.length; i++) {
		const v = Math.abs(data[i] - 128) / 128;
		if (v > peak) peak = v;
	}
	return peak;
}
function concatChunks(chunks) {
	const count = Math.max(1, ...chunks.map((frame) => frame.length));
	const length = chunks.reduce((sum, frame) => sum + (frame[0]?.length ?? 0), 0);
	const out = Array.from({ length: Math.min(2, count) }, () => new Float32Array(length));
	let offset = 0;
	for (const frame of chunks) {
		const n = frame[0]?.length ?? 0;
		for (let c = 0; c < out.length; c++) {
			const src = frame[Math.min(c, frame.length - 1)];
			if (src) out[c].set(src, offset);
		}
		offset += n;
	}
	return out;
}
function encodeWav(channels, sampleRate) {
	const count = Math.max(1, Math.min(2, channels.length));
	const frames = channels[0]?.length ?? 0;
	const block = count * 2;
	const buffer = new ArrayBuffer(44 + frames * block);
	const view = new DataView(buffer);
	const write = (offset, text) => {
		for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
	};
	write(0, "RIFF");
	view.setUint32(4, 36 + frames * block, true);
	write(8, "WAVE");
	write(12, "fmt ");
	view.setUint32(16, 16, true);
	view.setUint16(20, 1, true);
	view.setUint16(22, count, true);
	view.setUint32(24, sampleRate, true);
	view.setUint32(28, sampleRate * block, true);
	view.setUint16(32, block, true);
	view.setUint16(34, 16, true);
	write(36, "data");
	view.setUint32(40, frames * block, true);
	const data = channels.slice(0, count).map(f32ToI16);
	let offset = 44;
	for (let i = 0; i < frames; i++) for (let c = 0; c < count; c++) {
		view.setInt16(offset, data[c][i] ?? 0, true);
		offset += 2;
	}
	return new Blob([buffer], { type: "audio/wav" });
}
function encodeRaw(channels, sampleRate) {
	const count = Math.max(1, Math.min(2, channels.length));
	const frames = channels[0]?.length ?? 0;
	const data = channels.slice(0, count).map(f32ToI16);
	const out = new Int16Array(frames * count);
	for (let i = 0; i < frames; i++) for (let c = 0; c < count; c++) out[i * count + c] = data[c][i] ?? 0;
	return {
		blob: new Blob([out], { type: "application/octet-stream" }),
		note: `PCM 16-bit little-endian · ${sampleRate} Hz · ${count === 1 ? "mono" : "estéreo intercalado"}`
	};
}
var MP3_RATES = [
	8e3,
	11025,
	12e3,
	16e3,
	22050,
	24e3,
	32e3,
	44100,
	48e3
];
function encodeMp3(channels, sampleRate) {
	let working = channels.slice(0, 2);
	let rate = sampleRate;
	if (!MP3_RATES.includes(rate)) {
		const target = 44100;
		const len = Math.max(1, Math.round((working[0]?.length ?? 1) * target / rate));
		working = working.map((channel) => resampleLinear(channel, len));
		rate = target;
	}
	if (working.length < 2 && working[0]) working = [working[0], working[0]];
	const left = f32ToI16(working[0] ?? /* @__PURE__ */ new Float32Array());
	const right = f32ToI16(working[1] ?? working[0] ?? /* @__PURE__ */ new Float32Array());
	const encoder = new Sr(2, rate, 192);
	const block = 1152;
	const parts = [];
	for (let i = 0; i < left.length; i += block) {
		const chunk = encoder.encodeBuffer(left.subarray(i, i + block), right.subarray(i, i + block));
		if (chunk.length) parts.push(new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength));
	}
	const end = encoder.flush();
	if (end.length) parts.push(new Uint8Array(end.buffer, end.byteOffset, end.byteLength));
	return new Blob(parts, { type: "audio/mpeg" });
}
function decodeRaw(buffer, sampleRate, channelCount, bits) {
	const view = new DataView(buffer);
	const width = bits / 8;
	const channels = Math.max(1, Math.min(2, channelCount));
	const frames = Math.floor(buffer.byteLength / (width * channels));
	const out = Array.from({ length: channels }, () => new Float32Array(Math.max(1, frames)));
	for (let i = 0; i < frames; i++) for (let c = 0; c < channels; c++) {
		const offset = (i * channels + c) * width;
		let value = 0;
		if (bits === 16) value = view.getInt16(offset, true) / 32768;
		else if (bits === 8) value = (view.getUint8(offset) - 128) / 128;
		else value = view.getFloat32(offset, true);
		out[c][i] = value;
	}
	return out;
}
var PRESETS_KEY = "meow-argentum-presets";
var CHAIN_KEY = "meow-argentum-chain";
var booted = false;
function openingTape() {
	const etude = makeEtude();
	const length = etude.channels[0].length;
	return makeDoc({
		name: "Estudio en plata",
		sampleRate: etude.sampleRate,
		channels: etude.channels,
		cues: etude.cues,
		selection: [Math.floor(length * .18), Math.floor(length * .62)],
		modified: false
	});
}
var OPENING = openingTape();
function wait() {
	return new Promise((resolve) => setTimeout(resolve, 24));
}
function makeDoc(input) {
	const length = Math.max(1, input.channels[0]?.length ?? 1);
	const selection = input.selection ?? [0, length];
	return {
		id: uid(),
		name: input.name,
		sampleRate: input.sampleRate,
		channels: input.channels,
		cues: input.cues ?? [],
		selection: [clamp(selection[0], 0, length), clamp(Math.max(selection[0], selection[1]), 0, length)],
		view: [0, length],
		playhead: 0,
		mask: input.channels.map(() => true),
		modified: input.modified ?? true,
		rev: 1
	};
}
function fit(doc, channels, sampleRate, cues, selection) {
	const length = Math.max(1, channels[0]?.length ?? 1);
	const sel = selection ?? doc.selection;
	const start = clamp(Math.min(sel[0], sel[1]), 0, length);
	const end = clamp(Math.max(sel[0], sel[1]), 0, length);
	const span = Math.max(32, doc.view[1] - doc.view[0]);
	return {
		...doc,
		channels,
		sampleRate,
		cues,
		selection: [start, end],
		playhead: clamp(doc.playhead, 0, length),
		view: [0, length].map((_, index) => index === 0 ? clamp(doc.view[0], 0, Math.max(0, length - 32)) : clamp(Math.max(doc.view[0] + 32, doc.view[1]), Math.min(length, span), length)),
		mask: channels.map((_, index) => doc.mask[index] !== false),
		modified: true,
		rev: doc.rev + 1
	};
}
function historyOf(doc) {
	return {
		channels: doc.channels,
		cues: doc.cues.map((cue) => ({ ...cue })),
		selection: [...doc.selection],
		playhead: doc.playhead,
		sampleRate: doc.sampleRate,
		mask: [...doc.mask]
	};
}
function pushUndo(undo, doc) {
	const stack = [...undo[doc.id] ?? [], historyOf(doc)];
	let bytes = stack.reduce((sum, entry) => sum + entry.channels.reduce((inner, channel) => inner + channel.byteLength, 0), 0);
	while (stack.length > 1 && (bytes > 48e6 || stack.length > 10)) {
		const removed = stack.shift();
		if (!removed) break;
		bytes -= removed.channels.reduce((inner, channel) => inner + channel.byteLength, 0);
	}
	return {
		...undo,
		[doc.id]: stack
	};
}
function renderExpr(expr, seconds, rate, stereo) {
	const fn = compileExpr(expr);
	const n = Math.max(1, Math.round(clamp(seconds, .05, 180) * rate));
	assertDuration(n, rate);
	const left = new Float32Array(n);
	const right = stereo ? new Float32Array(n) : null;
	for (let i = 0; i < n; i++) {
		const t = i / rate;
		const l = clamp(fn({
			t,
			n: i,
			sr: rate,
			x: 0,
			l: 0,
			r: 0
		}), -1, 1);
		left[i] = l;
		if (right) right[i] = clamp(fn({
			t,
			n: i,
			sr: rate,
			x: 0,
			l,
			r: 0
		}), -1, 1);
	}
	return right ? [left, right] : [left];
}
function tone(seconds, rate, stereo, freq) {
	const n = Math.max(1, Math.round(clamp(seconds, .05, 180) * rate));
	assertDuration(n, rate);
	const left = new Float32Array(n);
	const right = stereo ? new Float32Array(n) : null;
	for (let i = 0; i < n; i++) {
		const env = Math.min(1, i / (rate * .01)) * Math.min(1, (n - i) / (rate * .02));
		const v = Math.sin(2 * Math.PI * freq * i / rate) * .45 * env;
		left[i] = v;
		if (right) right[i] = v;
	}
	return right ? [left, right] : [left];
}
function noise(seconds, rate, stereo, color) {
	const n = Math.max(1, Math.round(clamp(seconds, .05, 180) * rate));
	assertDuration(n, rate);
	const make = () => {
		const out = new Float32Array(n);
		let b0 = 0;
		let b1 = 0;
		let b2 = 0;
		for (let i = 0; i < n; i++) {
			const white = Math.random() * 2 - 1;
			if (color === "white") out[i] = white * .25;
			else {
				b0 = .997 * b0 + white * .05;
				b1 = .985 * b1 + white * .04;
				b2 = .95 * b2 + white * .02;
				out[i] = (b0 + b1 + b2) * .11;
			}
		}
		return out;
	};
	return stereo ? [make(), make()] : [make()];
}
function silence(seconds, rate, stereo) {
	const n = Math.max(1, Math.round(clamp(seconds, .05, 180) * rate));
	assertDuration(n, rate);
	return stereo ? [new Float32Array(n), new Float32Array(n)] : [new Float32Array(n)];
}
function readJson(key, fallback) {
	try {
		const raw = localStorage.getItem(key);
		return raw ? JSON.parse(raw) : fallback;
	} catch {
		return fallback;
	}
}
var useArgentum = create((set, get) => ({
	docs: [OPENING],
	activeId: OPENING.id,
	clip: null,
	undo: {},
	redo: {},
	status: "Estudio en plata. Espacio reproduce. El audio no sale de aquí.",
	busy: false,
	loop: false,
	follow: true,
	spectrum: true,
	snap: false,
	monitor: {
		volume: .9,
		balance: 0,
		speed: 1
	},
	chain: [],
	userPresets: {},
	overlay: null,
	pendingRaw: null,
	takes: 1,
	boot: () => {
		if (booted) return;
		booted = true;
		set({
			userPresets: readJson(PRESETS_KEY, {}),
			chain: readJson(CHAIN_KEY, [])
		});
	},
	setOverlay: (overlay) => set({ overlay }),
	setStatus: (status) => set({ status }),
	active: () => get().docs.find((doc) => doc.id === get().activeId) ?? null,
	setActive: (id) => {
		player.stop();
		set({ activeId: id });
	},
	requestClose: (id) => {
		const doc = get().docs.find((item) => item.id === (id ?? get().activeId));
		if (!doc) return;
		if (doc.modified) set({
			overlay: { kind: "close" },
			activeId: doc.id
		});
		else get().closeDoc(doc.id);
	},
	closeDoc: (id) => {
		player.stop();
		const docs = get().docs.filter((doc) => doc.id !== id);
		const undo = { ...get().undo };
		const redo = { ...get().redo };
		delete undo[id];
		delete redo[id];
		set({
			docs,
			undo,
			redo,
			activeId: get().activeId === id ? docs[0]?.id ?? null : get().activeId,
			overlay: get().overlay?.kind === "close" ? null : get().overlay,
			status: docs.length ? "Cinta cerrada." : "No hay cintas abiertas."
		});
	},
	undoEdit: () => restore(get, set, "undo"),
	redoEdit: () => restore(get, set, "redo"),
	cut: () => {
		const doc = get().active();
		if (!doc || !selectionOf(doc)) return set({ status: "Nada que cortar." });
		const [start, end] = doc.selection;
		set({ clip: {
			channels: doc.channels.map((channel) => channel.slice(start, end)),
			sampleRate: doc.sampleRate
		} });
		commit(get, set, doc, deleteRange(doc.channels, start, end), doc.sampleRate, remapCues(doc.cues, start, end, start), [start, start], "Cortado al portapapeles.");
	},
	copy: () => {
		const doc = get().active();
		if (!doc || !selectionOf(doc)) return set({ status: "Nada que copiar." });
		const [start, end] = doc.selection;
		set({
			clip: {
				channels: doc.channels.map((channel) => channel.slice(start, end)),
				sampleRate: doc.sampleRate
			},
			status: "Copiado."
		});
	},
	paste: () => pasteLike(get, set, "insert"),
	pasteNew: () => {
		const clip = get().clip;
		if (!clip) return set({ status: "El portapapeles está vacío." });
		const doc = makeDoc({
			name: "Pegado",
			sampleRate: clip.sampleRate,
			channels: clip.channels.map((channel) => new Float32Array(channel))
		});
		set({
			docs: [...get().docs, doc],
			activeId: doc.id,
			status: "El portapapeles es una cinta nueva."
		});
	},
	mix: () => pasteLike(get, set, "mix"),
	replace: () => pasteLike(get, set, "replace"),
	crossfade: () => pasteLike(get, set, "cross"),
	deleteSel: () => {
		const doc = get().active();
		if (!doc || !selectionOf(doc)) return set({ status: "Nada que borrar." });
		const [start, end] = doc.selection;
		commit(get, set, doc, deleteRange(doc.channels, start, end), doc.sampleRate, remapCues(doc.cues, start, end, start), [start, start], "Tramo borrado.");
	},
	trim: () => {
		const doc = get().active();
		if (!doc || !selectionOf(doc)) return set({ status: "Selecciona lo que quieres conservar." });
		const [start, end] = doc.selection;
		const channels = doc.channels.map((channel) => channel.slice(start, end));
		const cues = doc.cues.filter((cue) => cue.sample >= start && cue.sample < end).map((cue) => ({
			...cue,
			sample: cue.sample - start
		}));
		commit(get, set, doc, channels, doc.sampleRate, cues, [0, channels[0].length], "Recortado a la selección.");
	},
	insertSilence: (seconds) => {
		const doc = get().active();
		if (!doc) return;
		const at = selectionOf(doc) ? doc.selection[0] : doc.playhead;
		const gap = silence(seconds, doc.sampleRate, doc.channels.length > 1);
		try {
			commit(get, set, doc, insertAt(doc.channels, at, gap), doc.sampleRate, remapCues(doc.cues, at, at, at + gap[0].length), [at, at + gap[0].length], "Silencio insertado.");
		} catch (error) {
			set({ status: error instanceof Error ? error.message : "No se pudo insertar." });
		}
	},
	selectAll: () => {
		const doc = get().active();
		if (!doc) return;
		patch(set, doc.id, { selection: [0, doc.channels[0].length] });
	},
	setSelection: (selection) => {
		const doc = get().active();
		if (!doc) return;
		const length = doc.channels[0].length;
		const start = clamp(Math.min(selection[0], selection[1]), 0, length);
		const end = clamp(Math.max(selection[0], selection[1]), 0, length);
		patch(set, doc.id, { selection: [start, end] });
	},
	setPlayhead: (sample) => {
		const doc = get().active();
		if (!doc) return;
		patch(set, doc.id, { playhead: clamp(sample, 0, doc.channels[0].length) });
	},
	setView: (view) => {
		const doc = get().active();
		if (!doc) return;
		const length = doc.channels[0].length;
		const span = Math.max(32, view[1] - view[0]);
		const start = clamp(view[0], 0, Math.max(0, length - span));
		patch(set, doc.id, { view: [start, Math.min(length, start + span)] });
	},
	zoom: (factor) => {
		const doc = get().active();
		if (!doc) return;
		const length = doc.channels[0].length;
		const span = Math.max(32, (doc.view[1] - doc.view[0]) / factor);
		const start = clamp(clamp(doc.playhead, doc.view[0], doc.view[1]) - span * .35, 0, Math.max(0, length - span));
		patch(set, doc.id, { view: [start, Math.min(length, start + span)] });
	},
	zoomAll: () => {
		const doc = get().active();
		if (!doc) return;
		patch(set, doc.id, { view: [0, doc.channels[0].length] });
	},
	zoomSelection: () => {
		const doc = get().active();
		if (!doc || !selectionOf(doc)) return set({ status: "No hay selección." });
		patch(set, doc.id, { view: [...doc.selection] });
	},
	snapEdges: () => {
		const doc = get().active();
		if (!doc || !get().snap || !selectionOf(doc)) return;
		const radius = Math.round(doc.sampleRate * .015);
		const channel = doc.channels[0];
		let start = nearestZero(channel, doc.selection[0], radius);
		let end = nearestZero(channel, doc.selection[1], radius);
		if (end <= start) end = Math.min(channel.length, start + 1);
		patch(set, doc.id, { selection: [start, end] });
	},
	toggleMask: (index) => {
		const doc = get().active();
		if (!doc || doc.channels.length < 2) return;
		const mask = doc.mask.map((on, i) => i === index ? !on : on);
		if (mask.every((on) => !on)) mask[index] = true;
		patch(set, doc.id, { mask });
	},
	setMask: (mode) => {
		const doc = get().active();
		if (!doc) return;
		const mask = doc.channels.map((_, index) => mode === "both" || (mode === "left" ? index === 0 : index === 1));
		patch(set, doc.id, { mask });
	},
	toggleFlag: (flag) => set({ [flag]: !get()[flag] }),
	setMonitor: (patchMonitor) => {
		const monitor = {
			...get().monitor,
			...patchMonitor
		};
		set({ monitor });
		player.setMonitor(monitor);
	},
	addCue: () => {
		const doc = get().active();
		if (!doc) return;
		const cue = {
			id: uid(),
			sample: doc.playhead,
			label: `Marca ${doc.cues.length + 1}`
		};
		patch(set, doc.id, {
			cues: [...doc.cues, cue],
			modified: true
		});
		set({ status: "Marca puesta." });
	},
	renameCue: (id, label) => {
		const doc = get().active();
		if (!doc) return;
		patch(set, doc.id, {
			cues: doc.cues.map((cue) => cue.id === id ? {
				...cue,
				label
			} : cue),
			modified: true
		});
	},
	removeCue: (id) => {
		const doc = get().active();
		if (!doc) return;
		patch(set, doc.id, {
			cues: doc.cues.filter((cue) => cue.id !== id),
			modified: true
		});
	},
	find: (kind) => {
		const doc = get().active();
		if (!doc) return;
		const channel = doc.channels[0];
		const from = Math.min(channel.length - 1, doc.playhead + 1);
		const scan = (index) => {
			if (kind === "peak") return Math.abs(channel[index]);
			if (kind === "clip") return Math.abs(channel[index]) >= .999 ? 1 : 0;
			let quiet = true;
			for (const ch of doc.channels) if (Math.abs(ch[index]) > .01) quiet = false;
			return quiet ? 1 : 0;
		};
		let found = -1;
		if (kind === "peak") {
			let best = 0;
			for (let i = from; i < channel.length; i++) {
				const v = scan(i);
				if (v > best) {
					best = v;
					found = i;
				}
			}
		} else {
			let run = 0;
			for (let i = from; i < channel.length; i++) if (scan(i)) {
				run++;
				if (kind === "clip" || run > doc.sampleRate * .08) {
					found = kind === "silence" ? i - run : i;
					break;
				}
			} else run = 0;
		}
		if (found < 0) return set({ status: "No encontré nada más adelante." });
		const pad = Math.round(doc.sampleRate * .02);
		patch(set, doc.id, {
			playhead: found,
			selection: [Math.max(0, found - pad), Math.min(channel.length, found + pad)]
		});
		set({ status: kind === "peak" ? "Pico." : kind === "clip" ? "Recorte." : "Silencio." });
	},
	apply: async (id, params) => runEffect(get, set, id, params, false),
	preview: async (id, params) => runEffect(get, set, id, params, true),
	addChain: (effect) => {
		const def = getEffect(effect);
		if (!def) return;
		const chain = [...get().chain, {
			id: uid(),
			effect,
			params: defaultParams(def)
		}];
		localStorage.setItem(CHAIN_KEY, JSON.stringify(chain));
		set({ chain });
	},
	updateChain: (id, params) => {
		const chain = get().chain.map((step) => step.id === id ? {
			...step,
			params
		} : step);
		localStorage.setItem(CHAIN_KEY, JSON.stringify(chain));
		set({ chain });
	},
	removeChain: (id) => {
		const chain = get().chain.filter((step) => step.id !== id);
		localStorage.setItem(CHAIN_KEY, JSON.stringify(chain));
		set({ chain });
	},
	applyChain: async (all) => {
		const steps = get().chain;
		if (!steps.length) return set({ status: "La cadena está vacía." });
		const targets = all ? get().docs : get().active() ? [get().active()] : [];
		if (!targets.length) return;
		player.stop();
		set({
			busy: true,
			status: "Cadena en curso…"
		});
		await wait();
		try {
			let docs = get().docs;
			let undo = get().undo;
			let redo = get().redo;
			for (const doc of targets) {
				let channels = doc.channels;
				let sampleRate = doc.sampleRate;
				let start = all || !selectionOf(doc) ? 0 : doc.selection[0];
				let end = all || !selectionOf(doc) ? channels[0].length : doc.selection[1];
				let cues = doc.cues;
				undo = pushUndo(undo, doc);
				redo = {
					...redo,
					[doc.id]: []
				};
				for (const step of steps) {
					const result = applyEffect({
						id: step.effect,
						channels,
						sampleRate,
						start,
						end,
						mask: doc.mask,
						params: step.params,
						clip: get().clip
					});
					cues = remapCues(cues, result.start, result.oldEnd, result.newEnd);
					channels = result.channels;
					sampleRate = result.sampleRate;
					if (result.newEnd !== result.oldEnd) {
						start = 0;
						end = channels[0].length;
					} else end = Math.min(end, channels[0].length);
				}
				docs = docs.map((item) => item.id === doc.id ? fit({
					...doc,
					cues
				}, channels, sampleRate, cues, [start, end]) : item);
			}
			set({
				docs,
				undo,
				redo,
				busy: false,
				status: all ? "Cadena aplicada a todas las cintas." : "Cadena aplicada."
			});
		} catch (error) {
			set({
				busy: false,
				status: error instanceof Error ? error.message : "La cadena se detuvo."
			});
		}
	},
	savePreset: (effect, name, values) => {
		const trimmed = name.trim();
		if (!trimmed) return;
		const list = [...(get().userPresets[effect] ?? []).filter((preset) => preset.name !== trimmed), {
			name: trimmed,
			values
		}];
		const userPresets = {
			...get().userPresets,
			[effect]: list
		};
		localStorage.setItem(PRESETS_KEY, JSON.stringify(userPresets));
		set({
			userPresets,
			status: "Ajuste guardado en este navegador."
		});
	},
	removePreset: (effect, name) => {
		const userPresets = {
			...get().userPresets,
			[effect]: (get().userPresets[effect] ?? []).filter((preset) => preset.name !== name)
		};
		localStorage.setItem(PRESETS_KEY, JSON.stringify(userPresets));
		set({ userPresets });
	},
	merge: (ids, fadeMs) => {
		const parts = ids.map((id) => get().docs.find((doc) => doc.id === id)).filter((doc) => !!doc).map((doc) => ({
			channels: doc.channels,
			sampleRate: doc.sampleRate
		}));
		if (parts.length < 2) return set({ status: "Elige al menos dos cintas." });
		try {
			const merged = mergeParts(parts, Math.max(0, fadeMs) / 1e3);
			const doc = makeDoc({
				name: "Fusión",
				sampleRate: merged.sampleRate,
				channels: merged.channels
			});
			set({
				docs: [...get().docs, doc],
				activeId: doc.id,
				overlay: null,
				status: "Cintas unidas."
			});
		} catch (error) {
			set({ status: error instanceof Error ? error.message : "No se pudo unir." });
		}
	},
	split: (mode, seconds = 10) => {
		const doc = get().active();
		if (!doc) return;
		const parts = mode === "cues" ? splitAt(doc.channels, doc.cues.map((cue) => cue.sample)) : mode === "silence" ? splitLoud(doc.channels, doc.sampleRate, -40, .3) : splitEvery(doc.channels, doc.sampleRate, seconds);
		if (parts.length < 2) return set({ status: "No hubo cortes que separar." });
		const docs = parts.map((channels, index) => makeDoc({
			name: `${stem(doc.name)} ${index + 1}`,
			sampleRate: doc.sampleRate,
			channels
		}));
		set({
			docs: [...get().docs, ...docs],
			activeId: docs[0].id,
			status: `${docs.length} partes.`
		});
	},
	create: (spec) => {
		try {
			const channels = spec.kind === "tone" ? tone(spec.seconds, spec.rate, spec.stereo, spec.freq) : spec.kind === "noise" ? noise(spec.seconds, spec.rate, spec.stereo, spec.color) : spec.kind === "expr" ? renderExpr(spec.expr, spec.seconds, spec.rate, spec.stereo) : silence(spec.seconds, spec.rate, spec.stereo);
			const doc = makeDoc({
				name: spec.kind === "tone" ? "Tono" : spec.kind === "noise" ? "Ruido" : spec.kind === "expr" ? "Expresión" : "Silencio",
				sampleRate: spec.rate,
				channels
			});
			set({
				docs: [...get().docs, doc],
				activeId: doc.id,
				overlay: null,
				status: "Cinta nueva."
			});
		} catch (error) {
			set({ status: error instanceof Error ? error.message : "No se pudo crear." });
		}
	},
	openFile: async (file) => {
		const rawName = file.name.toLowerCase();
		const buffer = await file.arrayBuffer();
		if (rawName.endsWith(".raw") || rawName.endsWith(".pcm")) {
			set({
				pendingRaw: {
					buffer,
					name: file.name
				},
				overlay: { kind: "raw" }
			});
			return;
		}
		try {
			const decoded = await player.decode(buffer);
			const doc = makeDoc({
				name: stem(file.name),
				sampleRate: decoded.sampleRate,
				channels: decoded.channels,
				modified: false
			});
			set({
				docs: [...get().docs, doc],
				activeId: doc.id,
				status: `Abierta ${doc.name}.`
			});
		} catch (error) {
			const message = error instanceof Error ? error.message : "";
			if (message.includes("12 minutos")) {
				set({ status: message });
				return;
			}
			set({
				pendingRaw: {
					buffer,
					name: file.name
				},
				overlay: { kind: "raw" },
				status: "No se reconoció el formato. Puedes leerlo como PCM."
			});
		}
	},
	commitRaw: (rate, channelCount, bits) => {
		const pending = get().pendingRaw;
		if (!pending) return;
		try {
			const channels = decodeRaw(pending.buffer, rate, channelCount, bits);
			assertDuration(channels[0].length, rate);
			const doc = makeDoc({
				name: stem(pending.name),
				sampleRate: rate,
				channels,
				modified: false
			});
			set({
				docs: [...get().docs, doc],
				activeId: doc.id,
				pendingRaw: null,
				overlay: null,
				status: "PCM leído."
			});
		} catch (error) {
			set({ status: error instanceof Error ? error.message : "No se pudo leer el PCM." });
		}
	},
	exportDoc: async (kind) => {
		const doc = get().active();
		if (!doc) return;
		const base = stem(doc.name);
		if (kind === "txt") {
			downloadBlob(new Blob([analysisText(doc.name, doc.channels, doc.sampleRate, doc.cues)], { type: "text/plain" }), `${base}.txt`);
			set({ status: "Análisis exportado." });
			return;
		}
		if (kind === "raw") {
			const raw = encodeRaw(doc.channels, doc.sampleRate);
			downloadBlob(raw.blob, `${base}.raw`);
			set({ status: raw.note });
			return;
		}
		set({
			busy: true,
			status: kind === "mp3" ? "Codificando MP3…" : "Escribiendo WAV…"
		});
		await wait();
		try {
			downloadBlob(kind === "mp3" ? encodeMp3(doc.channels, doc.sampleRate) : encodeWav(doc.channels, doc.sampleRate), `${base}.${kind}`);
			patch(set, doc.id, { modified: false });
			set({
				busy: false,
				status: kind === "mp3" ? "MP3 listo. 192 kbps." : "WAV 16-bit listo."
			});
		} catch (error) {
			set({
				busy: false,
				status: error instanceof Error ? error.message : "No se pudo exportar."
			});
		}
	},
	exportAll: () => {
		const docs = get().docs;
		docs.forEach((doc, index) => {
			setTimeout(() => downloadBlob(encodeWav(doc.channels, doc.sampleRate), `${stem(doc.name)}.wav`), index * 250);
		});
		set({ status: docs.length ? `Exportando ${docs.length} WAV.` : "No hay cintas." });
	},
	play: async (mode) => {
		const doc = get().active();
		if (!doc) return;
		const selected = selectionOf(doc);
		const from = mode === "selection" && selected ? doc.selection[0] : doc.playhead >= doc.channels[0].length - 1 ? 0 : doc.playhead;
		const to = mode === "selection" && selected ? doc.selection[1] : doc.channels[0].length;
		if (to - from < 2 && mode === "selection") return set({ status: "La selección está vacía." });
		try {
			await player.play(doc.channels, doc.sampleRate, from, to, get().monitor, get().loop && (mode === "selection" ? selected : true));
			set({ status: mode === "selection" ? "Reproduciendo la selección." : "Reproduciendo." });
		} catch {
			set({ status: "El navegador bloqueó el audio. Vuelve a pulsar." });
		}
	},
	stop: () => {
		player.stop();
		const sample = player.lastSample;
		const doc = get().active();
		if (doc && sample != null) patch(set, doc.id, { playhead: clamp(sample, 0, doc.channels[0].length) });
	},
	toggleRecord: async () => {
		if (player.recording) {
			const took = await player.stopRec();
			if (!took || took.channels[0].length < 8) return set({ status: "La toma quedó vacía." });
			const n = get().takes;
			const doc = makeDoc({
				name: `Toma ${n}`,
				sampleRate: took.sampleRate,
				channels: took.channels.slice(0, 2)
			});
			set({
				docs: [...get().docs, doc],
				activeId: doc.id,
				takes: n + 1,
				status: "Toma guardada en una cinta nueva."
			});
			return;
		}
		try {
			await player.startRec();
			set({ status: "Grabando. El micrófono no se sube a ningún sitio." });
		} catch {
			set({ status: "No hay permiso de micrófono." });
		}
	},
	nudge: (samples) => {
		const doc = get().active();
		if (!doc) return;
		const playhead = clamp(doc.playhead + samples, 0, doc.channels[0].length);
		patch(set, doc.id, { playhead });
	},
	notePlayhead: (sample) => {
		const doc = get().active();
		if (!doc) return;
		patch(set, doc.id, { playhead: clamp(sample, 0, doc.channels[0].length) });
	}
}));
function patch(set, id, partial) {
	set({ docs: useArgentum.getState().docs.map((doc) => doc.id === id ? {
		...doc,
		...partial
	} : doc) });
}
function selectionOf(doc) {
	return doc.selection[1] - doc.selection[0] > 1;
}
function commit(get, set, doc, channels, sampleRate, cues, selection, status) {
	player.stop();
	const undo = pushUndo(get().undo, doc);
	const redo = {
		...get().redo,
		[doc.id]: []
	};
	const next = fit(doc, channels, sampleRate, cues, selection);
	next.view = [0, next.channels[0].length];
	set({
		docs: get().docs.map((item) => item.id === doc.id ? next : item),
		undo,
		redo,
		status
	});
}
function restore(get, set, dir) {
	const doc = get().active();
	if (!doc) return;
	const from = dir === "undo" ? get().undo : get().redo;
	const to = dir === "undo" ? get().redo : get().undo;
	const stack = [...from[doc.id] ?? []];
	const entry = stack.pop();
	if (!entry) return set({ status: dir === "undo" ? "Nada que deshacer." : "Nada que rehacer." });
	const dest = [...to[doc.id] ?? [], historyOf(doc)];
	const next = {
		...doc,
		channels: entry.channels,
		cues: entry.cues,
		selection: entry.selection,
		playhead: entry.playhead,
		sampleRate: entry.sampleRate,
		mask: entry.mask,
		view: [0, entry.channels[0].length],
		modified: true,
		rev: doc.rev + 1
	};
	player.stop();
	set({
		docs: get().docs.map((item) => item.id === doc.id ? next : item),
		undo: dir === "undo" ? {
			...get().undo,
			[doc.id]: stack
		} : {
			...get().undo,
			[doc.id]: dest
		},
		redo: dir === "redo" ? {
			...get().redo,
			[doc.id]: stack
		} : {
			...get().redo,
			[doc.id]: dest
		},
		status: dir === "undo" ? "Deshecho." : "Rehecho."
	});
}
function pasteLike(get, set, mode) {
	const doc = get().active();
	const clip = get().clip;
	if (!doc) return;
	if (!clip) return set({ status: "El portapapeles está vacío." });
	const at = selectionOf(doc) ? doc.selection[0] : doc.playhead;
	const fitted = conform(clip.channels, clip.sampleRate, doc.sampleRate, doc.channels.length);
	try {
		if (mode === "mix") {
			commit(get, set, doc, mixAt(doc.channels, at, fitted, 1), doc.sampleRate, doc.cues, doc.selection, "Mezclado.");
			return;
		}
		if (mode === "cross") {
			if (!selectionOf(doc)) return set({ status: "El fundido cruzado necesita una selección." });
			commit(get, set, doc, crossfadeRange(doc.channels, doc.selection[0], doc.selection[1], fitted), doc.sampleRate, doc.cues, doc.selection, "Fundido cruzado.");
			return;
		}
		if (mode === "replace" && selectionOf(doc)) {
			const [start, end] = doc.selection;
			commit(get, set, doc, replaceRange(doc.channels, start, end, fitted), doc.sampleRate, remapCues(doc.cues, start, end, start + fitted[0].length), [start, start + fitted[0].length], "Reemplazado.");
			return;
		}
		commit(get, set, doc, insertAt(doc.channels, at, fitted), doc.sampleRate, remapCues(doc.cues, at, at, at + fitted[0].length), [at, at + fitted[0].length], "Pegado.");
	} catch (error) {
		set({ status: error instanceof Error ? error.message : "No se pudo pegar." });
	}
}
async function runEffect(get, set, id, params, preview) {
	const doc = get().active();
	if (!doc || get().busy) return;
	player.stop();
	set({
		busy: true,
		status: preview ? "Preescucha…" : "Procesando…"
	});
	await wait();
	try {
		const result = applyEffect({
			id,
			channels: doc.channels,
			sampleRate: doc.sampleRate,
			start: doc.selection[0],
			end: doc.selection[1],
			mask: doc.mask,
			params,
			clip: get().clip
		});
		if (preview) {
			set({
				busy: false,
				status: "Preescucha. Aplicar la conserva."
			});
			await player.play(result.channels, result.sampleRate, result.start, Math.max(result.start + 1, result.newEnd), get().monitor, false);
			return;
		}
		const cues = remapCues(doc.cues, result.start, result.oldEnd, result.newEnd);
		const selection = result.newEnd !== result.oldEnd ? [result.start, result.newEnd] : doc.selection;
		const undo = pushUndo(get().undo, doc);
		const next = fit(doc, result.channels, result.sampleRate, cues, selection);
		set({
			docs: get().docs.map((item) => item.id === doc.id ? next : item),
			undo,
			redo: {
				...get().redo,
				[doc.id]: []
			},
			busy: false,
			status: "Efecto aplicado."
		});
	} catch (error) {
		set({
			busy: false,
			status: error instanceof Error ? error.message : "No se pudo aplicar."
		});
	}
}
function useCommands() {
	const clip = useArgentum((state) => state.clip);
	const doc = useArgentum((state) => state.docs.find((item) => item.id === state.activeId) ?? null);
	const undo = useArgentum((state) => doc ? state.undo[doc.id]?.length ?? 0 : 0);
	const redo = useArgentum((state) => doc ? state.redo[doc.id]?.length ?? 0 : 0);
	const store = useArgentum;
	const run = (fn) => () => {
		store.getState().setOverlay(null);
		fn();
	};
	const file = [
		{
			label: "Nueva cinta",
			action: () => store.getState().setOverlay({ kind: "new" })
		},
		{
			label: "Abrir",
			shortcut: "Ctrl+O",
			action: run(() => document.getElementById("argentum-open")?.click())
		},
		{
			label: "Guardar WAV",
			shortcut: "Ctrl+S",
			disabled: !doc,
			action: run(() => void store.getState().exportDoc("wav"))
		},
		{
			label: "Exportar MP3",
			disabled: !doc,
			action: run(() => void store.getState().exportDoc("mp3"))
		},
		{
			label: "Exportar RAW",
			disabled: !doc,
			action: run(() => void store.getState().exportDoc("raw"))
		},
		{
			label: "Exportar texto",
			disabled: !doc,
			action: run(() => void store.getState().exportDoc("txt"))
		},
		{
			label: "Exportar todas",
			disabled: !doc,
			action: run(() => store.getState().exportAll())
		},
		{
			label: "Análisis",
			disabled: !doc,
			action: () => store.getState().setOverlay({
				kind: "tool",
				id: "analysis"
			})
		},
		{
			label: "Cerrar",
			disabled: !doc,
			action: run(() => store.getState().requestClose())
		}
	];
	const edit = [
		{
			label: "Deshacer",
			shortcut: "Ctrl+Z",
			disabled: undo < 1,
			action: run(() => store.getState().undoEdit())
		},
		{
			label: "Rehacer",
			shortcut: "Ctrl+Y",
			disabled: redo < 1,
			action: run(() => store.getState().redoEdit())
		},
		{
			label: "Cortar",
			shortcut: "Ctrl+X",
			disabled: !doc,
			action: run(() => store.getState().cut())
		},
		{
			label: "Copiar",
			shortcut: "Ctrl+C",
			disabled: !doc,
			action: run(() => store.getState().copy())
		},
		{
			label: "Pegar",
			shortcut: "Ctrl+V",
			disabled: !clip,
			action: run(() => store.getState().paste())
		},
		{
			label: "Pegar en cinta nueva",
			disabled: !clip,
			action: run(() => store.getState().pasteNew())
		},
		{
			label: "Mezclar",
			disabled: !clip,
			action: run(() => store.getState().mix())
		},
		{
			label: "Reemplazar",
			disabled: !clip,
			action: run(() => store.getState().replace())
		},
		{
			label: "Fundido cruzado",
			disabled: !clip,
			action: run(() => store.getState().crossfade())
		},
		{
			label: "Borrar",
			shortcut: "Supr",
			disabled: !doc,
			action: run(() => store.getState().deleteSel())
		},
		{
			label: "Recortar",
			disabled: !doc,
			action: run(() => store.getState().trim())
		},
		{
			label: "Insertar silencio",
			disabled: !doc,
			action: () => store.getState().setOverlay({
				kind: "tool",
				id: "silence"
			})
		},
		{
			label: "Seleccionar todo",
			shortcut: "Ctrl+A",
			disabled: !doc,
			action: run(() => store.getState().selectAll())
		},
		{
			label: "Buscar pico",
			disabled: !doc,
			action: run(() => store.getState().find("peak"))
		},
		{
			label: "Buscar silencio",
			disabled: !doc,
			action: run(() => store.getState().find("silence"))
		},
		{
			label: "Buscar recorte",
			disabled: !doc,
			action: run(() => store.getState().find("clip"))
		},
		{
			label: "Solo izquierda",
			disabled: !doc || doc.channels.length < 2,
			action: run(() => store.getState().setMask("left"))
		},
		{
			label: "Solo derecha",
			disabled: !doc || doc.channels.length < 2,
			action: run(() => store.getState().setMask("right"))
		},
		{
			label: "Ambos canales",
			disabled: !doc || doc.channels.length < 2,
			action: run(() => store.getState().setMask("both"))
		}
	];
	const view = [
		{
			label: "Acercar",
			action: run(() => store.getState().zoom(1.3))
		},
		{
			label: "Alejar",
			action: run(() => store.getState().zoom(.75))
		},
		{
			label: "Ver selección",
			disabled: !doc,
			action: run(() => store.getState().zoomSelection())
		},
		{
			label: "Ver todo",
			disabled: !doc,
			action: run(() => store.getState().zoomAll())
		},
		{
			label: "Espectro",
			action: run(() => store.getState().toggleFlag("spectrum"))
		},
		{
			label: "Seguir cursor",
			action: run(() => store.getState().toggleFlag("follow"))
		},
		{
			label: "Repetir",
			shortcut: "L",
			action: run(() => store.getState().toggleFlag("loop"))
		},
		{
			label: "Imán a cero",
			action: run(() => store.getState().toggleFlag("snap"))
		}
	];
	return [
		{
			label: "Archivo",
			items: file
		},
		{
			label: "Edición",
			items: edit
		},
		{
			label: "Vista",
			items: view
		}
	];
}
function Mark({ className = "h-8 w-8" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		viewBox: "0 0 32 32",
		className,
		"aria-hidden": "true",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M3 26 L9.5 6 L16 18.5 L22.5 6 L29 26",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.4"
		})
	});
}
function Knob(props) {
	const digits = props.step < .1 ? 2 : props.step < 1 ? 1 : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "block border-b border-rule py-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "flex items-baseline justify-between gap-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "ag-kicker text-ash",
				children: props.label
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-sm tabular-nums text-ivory",
				children: [props.value.toFixed(digits), props.unit ? ` ${props.unit}` : ""]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			className: "ag-range mt-1",
			type: "range",
			min: props.min,
			max: props.max,
			step: props.step,
			value: props.value,
			onChange: (event) => props.onChange(Number(event.target.value))
		})]
	});
}
function EnvelopeField({ value, min, max, onChange }) {
	const points = parseEnv(value);
	const write = (next) => {
		const ordered = [...next].sort((a, b) => a.t - b.t);
		ordered[0] = {
			...ordered[0],
			t: 0
		};
		ordered[ordered.length - 1] = {
			...ordered[ordered.length - 1],
			t: 1
		};
		onChange(ordered.map((point) => `${point.t.toFixed(3)},${clampNum(point.v, min, max).toFixed(3)}`).join(";"));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "border-b border-rule py-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "ag-kicker text-ash",
			children: "Envolvente"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 100 56",
			className: "mt-3 h-28 w-full touch-none border border-rule",
			onDoubleClick: (event) => {
				if (points.length <= 2) return;
				const rect = event.currentTarget.getBoundingClientRect();
				const t = (event.clientX - rect.left) / rect.width;
				let nearest = 0;
				points.forEach((point, index) => {
					if (Math.abs(point.t - t) < Math.abs(points[nearest].t - t)) nearest = index;
				});
				if (nearest > 0 && nearest < points.length - 1) write(points.filter((_, index) => index !== nearest));
			},
			onPointerDown: (event) => {
				const svg = event.currentTarget;
				const rect = svg.getBoundingClientRect();
				const t = clampNum((event.clientX - rect.left) / rect.width, 0, 1);
				const v = clampNum(max - (event.clientY - rect.top) / rect.height * (max - min), min, max);
				let index = points.findIndex((point) => Math.abs(point.t - t) < .04);
				let next = points;
				if (index < 0 && points.length < 8) {
					next = [...points, {
						t,
						v
					}];
					index = next.length - 1;
					write(next);
				}
				if (index < 0) return;
				const move = (ev) => {
					const box = svg.getBoundingClientRect();
					const nt = clampNum((ev.clientX - box.left) / box.width, 0, 1);
					const nv = clampNum(max - (ev.clientY - box.top) / box.height * (max - min), min, max);
					const draft = parseEnv(value).map((point, i) => i === index ? {
						t: i === 0 ? 0 : i === points.length - 1 ? 1 : nt,
						v: nv
					} : point);
					write(draft);
				};
				const up = () => {
					window.removeEventListener("pointermove", move);
					window.removeEventListener("pointerup", up);
				};
				window.addEventListener("pointermove", move);
				window.addEventListener("pointerup", up);
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polyline", {
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "0.6",
				points: points.map((point) => `${point.t * 100},${(max - point.v) / (max - min) * 56}`).join(" ")
			}), points.map((point, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: point.t * 100 - 1.1,
				y: (max - point.v) / (max - min) * 56 - 1.1,
				width: "2.2",
				height: "2.2",
				fill: "currentColor"
			}, `${point.t}-${index}`))]
		})]
	});
}
function clampNum(n, min, max) {
	return Math.max(min, Math.min(max, n));
}
function MenuBar() {
	const groups = useCommands();
	const docs = useArgentum((state) => state.docs);
	const activeId = useArgentum((state) => state.activeId);
	const setActive = useArgentum((state) => state.setActive);
	const requestClose = useArgentum((state) => state.requestClose);
	const setOverlay = useArgentum((state) => state.setOverlay);
	const [open, setOpen] = (0, import_react.useState)(null);
	const bar = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const onPointer = (event) => {
			if (!bar.current?.contains(event.target)) setOpen(null);
		};
		window.addEventListener("pointerdown", onPointer);
		return () => window.removeEventListener("pointerdown", onPointer);
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
		className: "shrink-0 border-b border-rule",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-3 px-3 py-2 sm:px-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, { className: "h-7 w-7 shrink-0 text-ivory" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "truncate font-serif text-xl italic leading-none",
						children: "Meow Argentum"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "ag-kicker mt-1 text-ash",
						children: "App"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
					ref: bar,
					className: "ml-2 hidden min-w-0 flex-1 items-center gap-1 md:flex",
					"aria-label": "Principal",
					children: [
						groups.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: `ag-kicker px-2 py-3 ${open === group.label ? "text-ivory" : "text-ash"}`,
								"aria-expanded": open === group.label,
								onClick: () => setOpen((value) => value === group.label ? null : group.label),
								children: group.label
							}), open === group.label ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute left-0 top-full z-30 max-h-[70vh] min-w-64 overflow-y-auto border border-rule bg-ink py-1",
								children: group.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									className: "ag-menu-item",
									disabled: item.disabled,
									onClick: () => {
										setOpen(null);
										item.action();
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label }), item.shortcut ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "ag-kicker text-ash",
										children: item.shortcut
									}) : null]
								}, item.label))
							}) : null]
						}, group.label)),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "ag-kicker px-2 py-3 text-ash",
							onClick: () => setOverlay({ kind: "effects" }),
							children: "Efectos"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "ag-kicker px-2 py-3 text-ash",
							onClick: () => setOverlay({ kind: "tools" }),
							children: "Herramientas"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "ag-kicker px-2 py-3 text-ash",
							onClick: () => setOverlay({ kind: "help" }),
							children: "Ayuda"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "ag-kicker ml-auto px-2 py-3 text-ivory md:hidden",
					onClick: () => setOverlay({ kind: "menu" }),
					children: "Menú"
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex gap-1 overflow-x-auto border-t border-rule px-2",
			children: [docs.map((doc) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `flex shrink-0 items-center border-b ${doc.id === activeId ? "border-ivory" : "border-transparent"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: `px-3 py-3 font-serif italic ${doc.id === activeId ? "text-ivory" : "text-ash"}`,
					onClick: () => setActive(doc.id),
					children: [doc.name, doc.modified ? " ·" : ""]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "ag-kicker px-2 py-3 text-ash",
					"aria-label": `Cerrar ${doc.name}`,
					onClick: () => requestClose(doc.id),
					children: "Cerrar"
				})]
			}, doc.id)), !docs.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-3 py-3 font-serif italic text-ash",
				children: "Sin cintas"
			}) : null]
		})]
	});
}
function Panels() {
	const overlay = useArgentum((state) => state.overlay);
	if (!overlay) return null;
	if (overlay.kind === "effects") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Index, {
		title: "Efectos",
		mode: "effects"
	});
	if (overlay.kind === "tools") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Index, {
		title: "Herramientas",
		mode: "tools"
	});
	if (overlay.kind === "menu") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileMenu, {});
	if (overlay.kind === "help") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Help, {});
	if (overlay.kind === "new") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NewTape, {});
	if (overlay.kind === "raw") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RawRead, {});
	if (overlay.kind === "close") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmClose, {});
	if (overlay.kind === "effect") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EffectSheet, { id: overlay.id });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToolSheet, { id: overlay.id });
}
function CloseRow({ kicker }) {
	const setOverlay = useArgentum((state) => state.setOverlay);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mb-8 flex items-center justify-between gap-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "ag-kicker text-ash",
			children: kicker
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			className: "ag-ghost",
			onClick: () => setOverlay(null),
			children: "Cerrar"
		})]
	});
}
function Index({ title, mode }) {
	const setOverlay = useArgentum((state) => state.setOverlay);
	const [query, setQuery] = (0, import_react.useState)("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "ag-overlay fixed inset-0 z-40 overflow-y-auto bg-void px-5 py-6 pb-28 sm:px-10",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: "Índice" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-5xl italic",
				children: title
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				className: "ag-field mt-6 max-w-md",
				placeholder: "Buscar",
				value: query,
				onChange: (event) => setQuery(event.target.value)
			}),
			mode === "effects" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-10 grid gap-10 md:grid-cols-2",
				children: GROUP_ORDER.map((group) => {
					const items = EFFECTS.filter((effect) => effect.group === group && `${effect.name} ${effect.blurb}`.toLowerCase().includes(query.toLowerCase()));
					if (!items.length) return null;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "ag-kicker text-ash",
						children: group
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 flex flex-col",
						children: items.map((effect) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "border-b border-rule py-3 text-left",
							onClick: () => setOverlay({
								kind: "effect",
								id: effect.id
							}),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-serif text-2xl italic",
								children: effect.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-1 block text-sm text-ash",
								children: effect.blurb
							})]
						}, effect.id))
					})] }, group);
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-10 grid gap-4 md:grid-cols-2",
				children: [
					[
						"merger",
						"Fusión",
						"Une las cintas abiertas, con un fundido si quieres."
					],
					[
						"splitter",
						"Divisor",
						"Parte por marcas, por silencio o cada tantos segundos."
					],
					[
						"chain",
						"Cadena",
						"Varios efectos, en orden, sobre la selección o todas las cintas."
					],
					[
						"expression",
						"Evaluador",
						"Genera una cinta desde una fórmula."
					],
					[
						"cues",
						"Marcas",
						"Puntos de cue para saltar y para dividir."
					],
					[
						"analysis",
						"Análisis",
						"Pico, RMS, LUFS aproximado y recortes."
					],
					[
						"speech",
						"Voz",
						"Lee un texto o dicta una marca. No transcribe la cinta."
					],
					[
						"cd",
						"Lector de CD",
						"Lo que el navegador puede —y no puede— hacer con un disco."
					],
					[
						"silence",
						"Silencio",
						"Inserta un tramo mudo en el cursor."
					]
				].filter((tool) => tool.join(" ").toLowerCase().includes(query.toLowerCase())).map(([id, name, blurb]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "border border-rule p-4 text-left",
					onClick: () => setOverlay({
						kind: "tool",
						id
					}),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-serif text-3xl italic",
						children: name
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mt-2 block text-sm text-ash",
						children: blurb
					})]
				}, id))
			})
		]
	});
}
function MobileMenu() {
	const groups = useCommands();
	const setOverlay = useArgentum((state) => state.setOverlay);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "ag-overlay fixed inset-0 z-40 overflow-y-auto bg-void px-5 py-6 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: "Menú" }),
			groups.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mb-8",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "ag-kicker text-ash",
					children: group.label
				}), group.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "flex w-full items-baseline justify-between border-b border-rule py-3 text-left disabled:text-ash",
					disabled: item.disabled,
					onClick: item.action,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-serif text-2xl italic",
						children: item.label
					}), item.shortcut ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "ag-kicker text-ash",
						children: item.shortcut
					}) : null]
				}, item.label))]
			}, group.label)),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "mt-2 font-serif text-3xl italic",
				onClick: () => setOverlay({ kind: "effects" }),
				children: "Efectos"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "mt-4 block font-serif text-3xl italic",
				onClick: () => setOverlay({ kind: "tools" }),
				children: "Herramientas"
			})
		]
	});
}
function Help() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "ag-overlay fixed inset-0 z-40 overflow-y-auto bg-void px-5 py-6 pb-28 sm:px-10",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: "Ayuda" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "max-w-xl font-serif text-5xl italic",
				children: "Un estudio en el navegador, no una copia de escritorio."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 max-w-xl text-ash",
				children: "Grabas, cortas, restauras y conviertes aquí. El archivo no se envía a un servidor. El lector de CD de un programa de escritorio no tiene equivalente: el navegador no ve la unidad óptica."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dl", {
				className: "mt-10 max-w-lg",
				children: [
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
					["Doble clic", "Acercar"]
				].map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline justify-between gap-6 border-b border-rule py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
						className: "ag-kicker text-ash",
						children: key
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: label })]
				}, key))
			})
		]
	});
}
var EMPTY_PRESETS = [];
function EffectSheet({ id }) {
	const def = getEffect(id);
	const apply = useArgentum((state) => state.apply);
	const preview = useArgentum((state) => state.preview);
	const busy = useArgentum((state) => state.busy);
	const saved = useArgentum((state) => state.userPresets[id] ?? EMPTY_PRESETS);
	const savePreset = useArgentum((state) => state.savePreset);
	const [params, setParams] = (0, import_react.useState)(() => def ? defaultParams(def) : {});
	const [name, setName] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (def) setParams(defaultParams(def));
	}, [def]);
	if (!def) return null;
	const setKey = (key, value) => setParams((current) => ({
		...current,
		[key]: value
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: def.group }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-4xl italic",
				children: def.name
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-ash",
				children: def.blurb
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "ag-kicker mt-3 text-ash",
				children: def.scope === "file" ? "Toda la cinta" : "Solo la selección"
			}),
			def.presets.length || saved.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "mt-6 block",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ag-kicker text-ash",
					children: "Ajuste"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
					className: "ag-field",
					value: "",
					onChange: (event) => {
						const preset = [...def.presets, ...saved].find((item) => item.name === event.target.value);
						if (preset && def) setParams({
							...defaultParams(def),
							...preset.values
						});
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "Elegir"
						}),
						def.presets.map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: preset.name,
							children: preset.name
						}, preset.name)),
						saved.map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: preset.name,
							children: preset.name
						}, preset.name))
					]
				})]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4",
				children: def.params.map((param) => {
					if (param.type === "knob") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Knob, {
						label: param.label,
						min: param.min,
						max: param.max,
						step: param.step,
						unit: param.unit,
						value: Number(params[param.key] ?? param.default),
						onChange: (value) => setKey(param.key, value)
					}, param.key);
					if (param.type === "select") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block border-b border-rule py-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ag-kicker text-ash",
							children: param.label
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							className: "ag-field",
							value: String(params[param.key] ?? param.default),
							onChange: (event) => setKey(param.key, event.target.value),
							children: param.options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: option.value,
								children: option.label
							}, option.value))
						})]
					}, param.key);
					if (param.type === "envelope") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EnvelopeField, {
						min: param.min,
						max: param.max,
						value: String(params[param.key] ?? param.default),
						onChange: (value) => setKey(param.key, value)
					}, param.key);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block border-b border-rule py-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ag-kicker text-ash",
							children: param.label
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							className: "ag-field min-h-24",
							value: String(params[param.key] ?? param.default),
							onChange: (event) => setKey(param.key, event.target.value)
						})]
					}, param.key);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					className: "ag-field",
					placeholder: "Nombre del ajuste",
					value: name,
					onChange: (event) => setName(event.target.value)
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "ag-ghost shrink-0",
					onClick: () => name.trim() && savePreset(def.id, name.trim(), params),
					children: "Guardar"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 flex gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "ag-ghost",
					disabled: busy,
					onClick: () => void preview(def.id, params),
					children: "Preescucha"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "ag-solid",
					disabled: busy,
					onClick: () => void apply(def.id, params),
					children: "Aplicar"
				})]
			})
		]
	});
}
function ToolSheet({ id }) {
	if (id === "analysis") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Analysis, {});
	if (id === "cues") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cues, {});
	if (id === "merger") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Merger, {});
	if (id === "splitter") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Splitter, {});
	if (id === "chain") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chain, {});
	if (id === "expression") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExpressionTool, {});
	if (id === "silence") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SilenceTool, {});
	if (id === "speech") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SpeechTool, {});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CdTool, {});
}
function Analysis() {
	const doc = useArgentum((state) => state.docs.find((item) => item.id === state.activeId) ?? null);
	const info = (0, import_react.useMemo)(() => doc ? analyse(doc.channels, doc.sampleRate) : null, [doc]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: "Análisis" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-4xl italic",
				children: doc?.name ?? "Sin cinta"
			}),
			info ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dl", {
				className: "mt-8",
				children: [
					["Duración", formatTime(info.samples, info.sampleRate)],
					["Frecuencia", `${info.sampleRate} Hz`],
					["Canales", info.channels === 1 ? "Mono" : "Estéreo"],
					["Pico", `${info.peakDb.toFixed(2)} dBFS`],
					["RMS", `${info.rmsDb.toFixed(2)} dB`],
					["LUFS aprox.", info.lufs.toFixed(1)],
					["DC", info.dc.toFixed(5)],
					["Recortes", String(info.clips)]
				].map(([label, value]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline justify-between border-b border-rule py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
						className: "ag-kicker text-ash",
						children: label
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
						className: "font-serif text-2xl italic tabular-nums",
						children: value
					})]
				}, label))
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-6 text-ash",
				children: "Abre o crea una cinta."
			})
		]
	});
}
function Cues() {
	const doc = useArgentum((state) => state.docs.find((item) => item.id === state.activeId) ?? null);
	const addCue = useArgentum((state) => state.addCue);
	const renameCue = useArgentum((state) => state.renameCue);
	const removeCue = useArgentum((state) => state.removeCue);
	const setPlayhead = useArgentum((state) => state.setPlayhead);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: "Marcas" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-4xl italic",
				children: "Puntos de cue"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "ag-solid mt-6",
				onClick: addCue,
				disabled: !doc,
				children: "Marca en el cursor"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6",
				children: [doc?.cues.slice().sort((a, b) => a.sample - b.sample).map((cue) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border-b border-rule py-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "ag-kicker text-ash",
							onClick: () => setPlayhead(cue.sample),
							children: doc ? formatTime(cue.sample, doc.sampleRate) : ""
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: "ag-field",
							value: cue.label,
							onChange: (event) => renameCue(cue.id, event.target.value)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "ag-kicker mt-2 text-ash",
							onClick: () => removeCue(cue.id),
							children: "Quitar"
						})
					]
				}, cue.id)), !doc?.cues.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-ash",
					children: "Todavía no hay marcas."
				}) : null]
			})
		]
	});
}
function Merger() {
	const docs = useArgentum((state) => state.docs);
	const merge = useArgentum((state) => state.merge);
	const [order, setOrder] = (0, import_react.useState)(docs.map((doc) => doc.id));
	const [fade, setFade] = (0, import_react.useState)(40);
	(0, import_react.useEffect)(() => setOrder(docs.map((doc) => doc.id)), [docs]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: "Fusión" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-4xl italic",
				children: "Unir cintas"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Knob, {
				label: "Fundido",
				min: 0,
				max: 2e3,
				step: 10,
				unit: "ms",
				value: fade,
				onChange: setFade
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4",
				children: order.map((id, index) => {
					const doc = docs.find((item) => item.id === id);
					if (!doc) return null;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between border-b border-rule py-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-serif italic",
							children: doc.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "ag-kicker text-ash",
								disabled: index === 0,
								onClick: () => setOrder(swap(order, index, index - 1)),
								children: "Subir"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "ag-kicker text-ash",
								disabled: index === order.length - 1,
								onClick: () => setOrder(swap(order, index, index + 1)),
								children: "Bajar"
							})]
						})]
					}, id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "ag-solid mt-6",
				onClick: () => merge(order, fade),
				children: "Unir"
			})
		]
	});
}
function Splitter() {
	const split = useArgentum((state) => state.split);
	const [seconds, setSeconds] = (0, import_react.useState)(30);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: "Divisor" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-4xl italic",
				children: "Partir la cinta"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 flex flex-col gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "ag-ghost text-left",
					onClick: () => split("cues"),
					children: "Por marcas"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "ag-ghost text-left",
					onClick: () => split("silence"),
					children: "Por silencios"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Knob, {
				label: "Cada",
				min: 1,
				max: 120,
				step: 1,
				unit: "s",
				value: seconds,
				onChange: setSeconds
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "ag-solid mt-4",
				onClick: () => split("every", seconds),
				children: "Partir por tiempo"
			})
		]
	});
}
function Chain() {
	const chain = useArgentum((state) => state.chain);
	const addChain = useArgentum((state) => state.addChain);
	const removeChain = useArgentum((state) => state.removeChain);
	const updateChain = useArgentum((state) => state.updateChain);
	const applyChain = useArgentum((state) => state.applyChain);
	const busy = useArgentum((state) => state.busy);
	const [pick, setPick] = (0, import_react.useState)(EFFECTS[0].id);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: "Cadena" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-4xl italic",
				children: "Efectos en serie"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
					className: "ag-field",
					value: pick,
					onChange: (event) => setPick(event.target.value),
					children: EFFECTS.map((effect) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: effect.id,
						children: effect.name
					}, effect.id))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "ag-ghost shrink-0",
					onClick: () => addChain(pick),
					children: "Añadir"
				})]
			}),
			chain.map((step, index) => {
				const def = getEffect(step.effect);
				if (!def) return null;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 border-t border-rule pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
							className: "font-serif text-2xl italic",
							children: [
								index + 1,
								". ",
								def.name
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "ag-kicker text-ash",
							onClick: () => removeChain(step.id),
							children: "Quitar"
						})]
					}), def.params.filter((param) => param.type === "knob").slice(0, 4).map((param) => param.type === "knob" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Knob, {
						label: param.label,
						min: param.min,
						max: param.max,
						step: param.step,
						unit: param.unit,
						value: Number(step.params[param.key] ?? param.default),
						onChange: (value) => updateChain(step.id, {
							...step.params,
							[param.key]: value
						})
					}, param.key) : null)]
				}, step.id);
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 flex gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "ag-solid",
					disabled: busy || !chain.length,
					onClick: () => void applyChain(false),
					children: "Aplicar"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "ag-ghost",
					disabled: busy || !chain.length,
					onClick: () => void applyChain(true),
					children: "A todas"
				})]
			})
		]
	});
}
function ExpressionTool() {
	const create = useArgentum((state) => state.create);
	const [expr, setExpr] = (0, import_react.useState)(EXPR_PRESETS[0].expr);
	const [seconds, setSeconds] = (0, import_react.useState)(4);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: "Evaluador" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-4xl italic",
				children: "Una fórmula, una cinta"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-ash",
				children: "t en segundos. sin, cos, noise, exp, abs, pi. Para modular audio ya abierto usa el efecto Expresión."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
				className: "ag-field mt-4",
				value: expr,
				onChange: (event) => setExpr(event.target.value),
				children: EXPR_PRESETS.map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
					value: preset.expr,
					children: preset.name
				}, preset.name))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
				className: "ag-field mt-3 min-h-28",
				value: expr,
				onChange: (event) => setExpr(event.target.value)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Knob, {
				label: "Duración",
				min: .2,
				max: 30,
				step: .1,
				unit: "s",
				value: seconds,
				onChange: setSeconds
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "ag-solid mt-4",
				onClick: () => create({
					kind: "expr",
					seconds,
					rate: 44100,
					stereo: true,
					freq: 440,
					color: "white",
					expr
				}),
				children: "Crear cinta"
			})
		]
	});
}
function SilenceTool() {
	const insertSilence = useArgentum((state) => state.insertSilence);
	const setOverlay = useArgentum((state) => state.setOverlay);
	const [seconds, setSeconds] = (0, import_react.useState)(1);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: "Silencio" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-4xl italic",
				children: "Insertar silencio"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Knob, {
				label: "Duración",
				min: .05,
				max: 30,
				step: .05,
				unit: "s",
				value: seconds,
				onChange: setSeconds
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "ag-solid mt-4",
				onClick: () => {
					insertSilence(seconds);
					setOverlay(null);
				},
				children: "Insertar"
			})
		]
	});
}
function SpeechTool() {
	const doc = useArgentum((state) => state.docs.find((item) => item.id === state.activeId) ?? null);
	const addCue = useArgentum((state) => state.addCue);
	const renameCue = useArgentum((state) => state.renameCue);
	const [text, setText] = (0, import_react.useState)("Meow Argentum.");
	const [note, setNote] = (0, import_react.useState)("La voz del sistema no se puede volcar a muestras. Si la quieres en la cinta, grábala con el micrófono.");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: "Voz" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-4xl italic",
				children: "Leer y dictar"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
				className: "ag-field mt-4 min-h-28",
				value: text,
				onChange: (event) => setText(event.target.value)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "ag-solid",
					onClick: () => {
						const utterance = new SpeechSynthesisUtterance(text);
						utterance.lang = "es-MX";
						window.speechSynthesis.cancel();
						window.speechSynthesis.speak(utterance);
					},
					children: "Leer"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "ag-ghost",
					onClick: () => {
						const host = window;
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
					},
					children: "Dictar"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "ag-ghost mt-4",
				disabled: !doc,
				onClick: () => {
					addCue();
					const cue = useArgentum.getState().active()?.cues.at(-1);
					if (cue) renameCue(cue.id, text.slice(0, 80) || "Nota");
				},
				children: "Dejar el texto como marca"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm text-ash",
				children: note
			})
		]
	});
}
function CdTool() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: "Disco" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-4xl italic",
				children: "Sin lector de CD"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-ash",
				children: "El navegador no puede hablar con una unidad óptica. Extrae las pistas a WAV en el sistema, ábrelas aquí y únelas con Fusión. La conversión a WAV, MP3, RAW y texto sí ocurre en este aparato."
			})
		]
	});
}
function NewTape() {
	const create = useArgentum((state) => state.create);
	const [kind, setKind] = (0, import_react.useState)("tone");
	const [seconds, setSeconds] = (0, import_react.useState)(4);
	const [rate, setRate] = (0, import_react.useState)(44100);
	const [stereo, setStereo] = (0, import_react.useState)(true);
	const [freq, setFreq] = (0, import_react.useState)(440);
	const [color, setColor] = (0, import_react.useState)("white");
	const [expr, setExpr] = (0, import_react.useState)("sin(2*pi*440*t)*0.5");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: "Archivo" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-4xl italic",
				children: "Nueva cinta"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-6 grid grid-cols-2 gap-2",
				children: [
					["silence", "Silencio"],
					["tone", "Tono"],
					["noise", "Ruido"],
					["expr", "Expresión"]
				].map(([value, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: kind === value ? "ag-solid" : "ag-ghost",
					onClick: () => setKind(value),
					children: label
				}, value))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Knob, {
				label: "Duración",
				min: .2,
				max: 60,
				step: .1,
				unit: "s",
				value: seconds,
				onChange: setSeconds
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block border-b border-rule py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ag-kicker text-ash",
					children: "Frecuencia de muestreo"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
					className: "ag-field",
					value: rate,
					onChange: (event) => setRate(Number(event.target.value)),
					children: [
						22050,
						44100,
						48e3
					].map((value) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
						value,
						children: [value, " Hz"]
					}, value))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "ag-ghost mt-3",
				onClick: () => setStereo((value) => !value),
				children: stereo ? "Estéreo" : "Mono"
			}),
			kind === "tone" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Knob, {
				label: "Nota",
				min: 40,
				max: 4e3,
				step: 1,
				unit: "Hz",
				value: freq,
				onChange: setFreq
			}) : null,
			kind === "noise" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "ag-ghost mt-3",
				onClick: () => setColor((value) => value === "white" ? "pink" : "white"),
				children: color === "white" ? "Blanco" : "Rosa"
			}) : null,
			kind === "expr" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
				className: "ag-field mt-3 min-h-24",
				value: expr,
				onChange: (event) => setExpr(event.target.value)
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "ag-solid mt-6",
				onClick: () => create({
					kind,
					seconds,
					rate,
					stereo,
					freq,
					color,
					expr
				}),
				children: "Crear"
			})
		]
	});
}
function RawRead() {
	const commitRaw = useArgentum((state) => state.commitRaw);
	const pending = useArgentum((state) => state.pendingRaw);
	const [rate, setRate] = (0, import_react.useState)(44100);
	const [channels, setChannels] = (0, import_react.useState)(2);
	const [bits, setBits] = (0, import_react.useState)(16);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "ag-overlay fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-rule bg-void px-5 py-6 pb-28",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloseRow, { kicker: "PCM" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-4xl italic",
				children: "Leer RAW"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-3 text-sm text-ash",
				children: [pending?.name, ". Little-endian, canales intercalados."]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Knob, {
				label: "Frecuencia",
				min: 8e3,
				max: 96e3,
				step: 100,
				unit: "Hz",
				value: rate,
				onChange: setRate
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: channels === 1 ? "ag-solid" : "ag-ghost",
					onClick: () => setChannels(1),
					children: "Mono"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: channels === 2 ? "ag-solid" : "ag-ghost",
					onClick: () => setChannels(2),
					children: "Estéreo"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 flex gap-3",
				children: [
					8,
					16,
					32
				].map((value) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: bits === value ? "ag-solid" : "ag-ghost",
					onClick: () => setBits(value),
					children: value === 32 ? "32 float" : `${value}-bit`
				}, value))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "ag-solid mt-6",
				onClick: () => commitRaw(rate, channels, bits),
				children: "Leer"
			})
		]
	});
}
function ConfirmClose() {
	const doc = useArgentum((state) => state.docs.find((item) => item.id === state.activeId) ?? null);
	const closeDoc = useArgentum((state) => state.closeDoc);
	const setOverlay = useArgentum((state) => state.setOverlay);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "ag-overlay fixed inset-0 z-50 grid place-items-center bg-ink px-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-md border border-rule bg-void p-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-serif text-4xl italic",
					children: "¿Cerrar sin guardar?"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 text-ash",
					children: [doc?.name, " tiene cambios que solo viven en esta sesión."]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						className: "ag-solid",
						onClick: () => doc && closeDoc(doc.id),
						children: "Cerrar"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						className: "ag-ghost",
						onClick: () => setOverlay(null),
						children: "Seguir"
					})]
				})
			]
		})
	});
}
function swap(list, a, b) {
	const next = [...list];
	const item = next[a];
	next[a] = next[b];
	next[b] = item;
	return next;
}
function Spectrum() {
	const ref = (0, import_react.useRef)(null);
	const on = useArgentum((state) => state.spectrum);
	(0, import_react.useEffect)(() => {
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
				const x = index / 180 * width;
				const y = height - value / 255 * (height - 4) - 2;
				points += `${x.toFixed(1)},${y.toFixed(1)} `;
			}
			line.setAttribute("points", points);
		};
		frame = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(frame);
	}, [on]);
	if (!on) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		className: "h-14 w-full border-t border-rule",
		"aria-label": "Espectro",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("polyline", {
			ref,
			fill: "none",
			stroke: "#f2efe8",
			strokeWidth: "1"
		})
	});
}
function frozenBins(channel, playhead) {
	const size = 256;
	const re = new Float32Array(size);
	const im = new Float32Array(size);
	const start = Math.max(0, Math.min(channel.length - size, playhead - size / 2));
	for (let i = 0; i < size; i++) {
		const w = .5 * (1 - Math.cos(2 * Math.PI * i / 255));
		re[i] = (channel[start + i] ?? 0) * w;
	}
	fft(re, im, false);
	const out = [];
	for (let i = 0; i < size / 2; i++) out.push(Math.min(255, Math.hypot(re[i], im[i]) * 180));
	return out;
}
function Transport() {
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
	const [live, setLive] = (0, import_react.useState)(false);
	const [levels, setLevels] = (0, import_react.useState)({
		l: 0,
		r: 0
	});
	const [recording, setRecording] = (0, import_react.useState)(false);
	const moving = (0, import_react.useRef)(false);
	(0, import_react.useEffect)(() => {
		let frame = 0;
		const tick = () => {
			frame = requestAnimationFrame(tick);
			if (player.playing || player.recording) {
				moving.current = true;
				setLive(player.playing);
				setRecording(player.recording);
				setLevels(player.levels());
			} else if (moving.current) {
				moving.current = false;
				setLive(false);
				setRecording(false);
				setLevels({
					l: 0,
					r: 0
				});
			}
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, []);
	const rate = doc?.sampleRate ?? 44100;
	const playhead = doc ? live ? player.currentSample() ?? doc.playhead : doc.playhead : 0;
	const total = doc?.channels[0].length ?? 0;
	const selected = doc ? doc.selection[1] - doc.selection[0] : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
		className: "shrink-0 border-t border-rule",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center gap-3 px-3 py-3 sm:px-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-36",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "font-serif text-3xl tabular-nums leading-none",
						children: doc ? formatTime(playhead, rate) : "0:00.000"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "ag-kicker mt-1 text-ash",
						children: doc ? formatTime(total, rate) : "sin cinta"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconButton, {
							label: live ? "Pausa" : "Reproducir",
							onClick: () => live ? stop() : void play("head"),
							children: live ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { size: 18 }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { size: 18 })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "ag-ghost",
							onClick: () => void play("selection"),
							disabled: !doc || selected < 2,
							children: "Selección"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconButton, {
							label: "Detener",
							onClick: stop,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { size: 16 })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconButton, {
							label: recording ? "Parar toma" : "Grabar",
							pressed: recording,
							onClick: () => void toggleRecord(),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `block h-3 w-3 ${recording ? "bg-ivory" : "border border-ivory"}` })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconButton, {
							label: "Repetir",
							pressed: loop,
							onClick: () => toggleFlag("loop"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Repeat, { size: 16 })
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex h-10 items-end gap-1",
					"aria-hidden": "true",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Meter, { value: levels.l }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Meter, { value: levels.r || levels.l })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ml-auto flex min-w-48 flex-1 items-center gap-4 sm:max-w-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "ag-kicker text-ash",
								children: ["Nivel ", Math.round(monitor.volume * 100)]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: "ag-range",
								type: "range",
								min: 0,
								max: 1.2,
								step: .01,
								value: monitor.volume,
								suppressHydrationWarning: true,
								onChange: (event) => setMonitor({ volume: Number(event.target.value) })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "hidden min-w-0 flex-1 sm:block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "ag-kicker text-ash",
								children: ["Balance ", monitor.balance.toFixed(2)]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: "ag-range",
								type: "range",
								min: -1,
								max: 1,
								step: .01,
								value: monitor.balance,
								suppressHydrationWarning: true,
								onChange: (event) => setMonitor({ balance: Number(event.target.value) })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "hidden min-w-0 flex-1 md:block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "ag-kicker text-ash",
								children: ["Velocidad ", monitor.speed.toFixed(2)]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: "ag-range",
								type: "range",
								min: .5,
								max: 1.5,
								step: .01,
								value: monitor.speed,
								suppressHydrationWarning: true,
								onChange: (event) => setMonitor({ speed: Number(event.target.value) })
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "ag-kicker text-ash",
							onClick: () => zoom(1.25),
							children: "Cerca"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "ag-kicker text-ash",
							onClick: () => zoom(.8),
							children: "Lejos"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "ag-kicker text-ash",
							onClick: zoomAll,
							children: "Todo"
						})
					]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between gap-3 border-t border-rule px-4 py-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "truncate text-sm text-ash",
				children: busy ? "Procesando…" : status
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "ag-kicker shrink-0 text-ash",
				children: [
					doc ? `${(doc.sampleRate / 1e3).toFixed(1)} kHz` : "",
					doc && selected > 1 ? ` · sel ${formatTime(selected, rate)}` : "",
					doc?.modified ? " · modificado" : ""
				]
			})]
		})]
	});
}
function IconButton({ children, label, onClick, pressed = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		"aria-label": label,
		"aria-pressed": pressed,
		onClick,
		className: `grid h-11 w-11 place-items-center border ${pressed ? "border-ivory bg-ivory text-void" : "border-rule text-ivory"}`,
		children
	});
}
function Meter({ value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "flex h-10 w-1.5 items-end bg-rule",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "block w-full bg-ivory",
			style: { height: `${Math.min(100, Math.round(value * 100))}%` }
		})
	});
}
var IVORY = "#f2efe8";
var SILVER = "#d9dde6";
var ASH = "#8c8880";
var RULE = "#2a2724";
var WASH = "rgba(217, 221, 230, 0.16)";
function Waveform({ doc }) {
	const ref = (0, import_react.useRef)(null);
	const overviewRef = (0, import_react.useRef)(null);
	const setSelection = useArgentum((state) => state.setSelection);
	const setPlayhead = useArgentum((state) => state.setPlayhead);
	const setView = useArgentum((state) => state.setView);
	const snapEdges = useArgentum((state) => state.snapEdges);
	const zoom = useArgentum((state) => state.zoom);
	const follow = useArgentum((state) => state.follow);
	const drag = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const svg = ref.current;
		const overview = overviewRef.current;
		if (!svg || !overview) return;
		let frame = 0;
		const cache = {
			key: "",
			peaks: [],
			drawn: ""
		};
		const overviewCache = {
			key: "",
			peaks: [],
			drawn: ""
		};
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
					const start = Math.max(0, Math.min(active.channels[0].length - span, live - span * .25));
					current.setView([start, start + span]);
				}
			}
		};
		frame = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(frame);
	}, [follow]);
	const sampleAt = (clientX, bounds, docNow) => {
		const x = Math.min(bounds.width, Math.max(0, clientX - bounds.left));
		const [a, b] = docNow.view;
		return Math.round(a + x / Math.max(1, bounds.width) * (b - a));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-0 flex-1 flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between px-4 pt-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "ag-kicker text-ash",
					children: doc ? doc.channels.length > 1 ? "Estéreo" : "Mono" : "Vacío"
				}), doc && doc.channels.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-2",
					children: ["I", "II"].map((label, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						className: `ag-kicker ${doc.mask[index] === false ? "text-ash" : "text-ivory"}`,
						onClick: () => useArgentum.getState().toggleMask(index),
						children: label === "I" ? "Izq" : "Der"
					}, label))
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "ag-kicker text-ash",
					children: doc ? formatTime(doc.channels[0].length, doc.sampleRate) : ""
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "relative min-h-0 flex-1",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
					ref,
					className: "absolute inset-0 h-full w-full touch-none",
					"aria-label": "Forma de onda",
					onPointerDown: (event) => {
						if (!doc) return;
						const bounds = event.currentTarget.getBoundingClientRect();
						const sample = sampleAt(event.clientX, bounds, doc);
						const [start, end] = doc.selection;
						const px = (value) => (value - doc.view[0]) / Math.max(1, doc.view[1] - doc.view[0]) * bounds.width;
						const x = event.clientX - bounds.left;
						let mode = event.shiftKey ? "end" : "new";
						if (end - start > 1 && Math.abs(x - px(start)) < 10) mode = "start";
						else if (end - start > 1 && Math.abs(x - px(end)) < 10) mode = "end";
						else if (!event.shiftKey && Math.abs(event.clientX - bounds.left) >= 0) mode = event.altKey ? "seek" : "new";
						drag.current = {
							mode,
							anchor: mode === "end" ? start : mode === "start" ? end : sample,
							moved: false
						};
						event.currentTarget.setPointerCapture(event.pointerId);
					},
					onPointerMove: (event) => {
						if (!drag.current || !doc) return;
						const sample = sampleAt(event.clientX, event.currentTarget.getBoundingClientRect(), useArgentum.getState().active() ?? doc);
						drag.current.moved = true;
						if (drag.current.mode === "seek") setPlayhead(sample);
						else setSelection([drag.current.anchor, sample]);
					},
					onPointerUp: (event) => {
						if (!drag.current || !doc) return;
						const sample = sampleAt(event.clientX, event.currentTarget.getBoundingClientRect(), useArgentum.getState().active() ?? doc);
						if (!drag.current.moved) setPlayhead(sample);
						else if (drag.current.mode !== "seek") {
							setSelection([drag.current.anchor, sample]);
							snapEdges();
						}
						drag.current = null;
					},
					onDoubleClick: (event) => {
						if (!doc) return;
						const sample = sampleAt(event.clientX, event.currentTarget.getBoundingClientRect(), doc);
						setPlayhead(sample);
						zoom(2);
					},
					onWheel: (event) => {
						event.preventDefault();
						zoom(event.deltaY < 0 ? 1.15 : 1 / 1.15);
					}
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
				ref: overviewRef,
				className: "h-12 w-full touch-none border-t border-rule",
				"aria-label": "Mapa de la cinta",
				onPointerDown: (event) => {
					if (!doc) return;
					const bounds = event.currentTarget.getBoundingClientRect();
					const ratio = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
					const length = doc.channels[0].length;
					const span = Math.max(32, doc.view[1] - doc.view[0]);
					const center = ratio * length;
					const start = Math.max(0, Math.min(length - span, center - span / 2));
					setView([start, start + span]);
					setPlayhead(Math.round(center));
				}
			})
		]
	});
}
function paint(svg, doc, live, cache, detailed) {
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
	const view = detailed ? doc.view : [0, length];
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
	const rowH = height / cache.peaks.length;
	const parts = [`<rect width="${width}" height="${height}" fill="#070707"/>`];
	cache.peaks.forEach((series, index) => {
		const top = index * rowH;
		const mid = top + rowH / 2;
		const amp = rowH * .42;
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
			const x = i + .5;
			d += `M${x} ${(mid - max * amp).toFixed(2)}L${x} ${(mid - min * amp).toFixed(2)}`;
		}
		parts.push(`<path d="${d}" fill="none" stroke="${index === 0 ? IVORY : SILVER}" stroke-width="1"/>`);
		if (doc.mask[index] === false) parts.push(`<rect x="0" y="${top}" width="${width}" height="${rowH}" fill="rgba(7,7,7,0.55)"/>`);
	});
	if (detailed) {
		const step = niceStep((view[1] - view[0]) / doc.sampleRate) * doc.sampleRate;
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
function xOf(sample, view, width) {
	return (sample - view[0]) / Math.max(1, view[1] - view[0]) * width;
}
function peaks(channel, start, end, buckets) {
	const out = new Float32Array(Math.max(1, buckets) * 2);
	const span = Math.max(1, end - start);
	for (let i = 0; i < buckets; i++) {
		const a = Math.min(channel.length, start + Math.floor(i * span / buckets));
		const b = Math.min(channel.length, start + Math.floor((i + 1) * span / buckets));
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
function niceStep(seconds) {
	return [
		.01,
		.02,
		.05,
		.1,
		.25,
		.5,
		1,
		2,
		5,
		10,
		15,
		30,
		60
	].find((step) => seconds / 6 < step) ?? 60;
}
function Editor() {
	const boot = useArgentum((state) => state.boot);
	const doc = useArgentum((state) => state.docs.find((item) => item.id === state.activeId) ?? null);
	const openFile = useArgentum((state) => state.openFile);
	(0, import_react.useEffect)(() => {
		boot();
	}, [boot]);
	(0, import_react.useEffect)(() => {
		return player.onStop((sample) => {
			if (sample != null) useArgentum.getState().notePlayhead(sample);
		});
	}, []);
	(0, import_react.useEffect)(() => {
		const onKey = (event) => {
			const target = event.target;
			const typing = !!target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
			const key = event.key.toLowerCase();
			const mod = event.metaKey || event.ctrlKey;
			if (mod && key === "s") {
				event.preventDefault();
				if (!typing) useArgentum.getState().exportDoc("wav");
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
				store.play("selection");
			} else if (event.key === " ") {
				event.preventDefault();
				if (player.playing) store.stop();
				else store.play("head");
			} else if (event.key === "Delete") store.deleteSel();
			else if (mod && key === "z" && event.shiftKey) store.redoEdit();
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
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex h-dvh flex-col bg-void text-ivory",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuBar, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "flex min-h-0 flex-1 flex-col",
				children: [doc ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Waveform, { doc }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-1 flex-col items-start justify-center px-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "ag-kicker text-ash",
							children: "Editor local"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "mt-3 font-serif text-5xl italic",
							children: "Meow Argentum"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 max-w-sm text-ash",
							children: "La cinta no sale de este navegador."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-6 flex gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "ag-solid",
								onClick: () => useArgentum.getState().setOverlay({ kind: "new" }),
								children: "Nueva cinta"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "ag-ghost",
								onClick: () => document.getElementById("argentum-open")?.click(),
								children: "Abrir"
							})]
						})
					]
				}), doc ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Spectrum, {}) : null]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Transport, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Panels, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				id: "argentum-open",
				className: "hidden",
				type: "file",
				accept: "audio/*,.wav,.mp3,.flac,.ogg,.opus,.m4a,.aac,.aiff,.raw,.pcm",
				suppressHydrationWarning: true,
				onChange: (event) => {
					const file = event.target.files?.[0];
					event.target.value = "";
					if (file) openFile(file);
				}
			})
		]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Editor, {});
}
export { Home as component };
