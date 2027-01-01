export type ExprEnv = {
  t: number;
  n: number;
  sr: number;
  x: number;
  l: number;
  r: number;
};

type Tok = { t: "num" | "id" | "op" | "lp" | "rp" | "comma"; v: string };
type Ast =
  | { k: "num"; v: number }
  | { k: "var"; v: string }
  | { k: "un"; op: string; a: Ast }
  | { k: "bin"; op: string; a: Ast; b: Ast }
  | { k: "call"; name: string; args: Ast[] };

const FNS: Record<string, (args: number[]) => number> = {
  sin: (a) => Math.sin(a[0] ?? 0),
  cos: (a) => Math.cos(a[0] ?? 0),
  tan: (a) => Math.tan(a[0] ?? 0),
  abs: (a) => Math.abs(a[0] ?? 0),
  sqrt: (a) => Math.sqrt(Math.max(0, a[0] ?? 0)),
  floor: (a) => Math.floor(a[0] ?? 0),
  ceil: (a) => Math.ceil(a[0] ?? 0),
  exp: (a) => Math.exp(Math.max(-20, Math.min(20, a[0] ?? 0))),
  log: (a) => Math.log(Math.max(1e-8, a[0] ?? 1)),
  min: (a) => (a.length ? Math.min(...a) : 0),
  max: (a) => (a.length ? Math.max(...a) : 0),
  pow: (a) => Math.pow(a[0] ?? 0, a[1] ?? 1),
  sign: (a) => Math.sign(a[0] ?? 0),
  noise: () => Math.random() * 2 - 1,
  clamp: (a) => Math.max(a[1] ?? -1, Math.min(a[2] ?? 1, a[0] ?? 0)),
};

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === " " || c === "\n" || c === "\t" || c === "\r") {
      i++;
      continue;
    }
    if ("+-*/%^(),".includes(c)) {
      const t = c === "(" ? "lp" : c === ")" ? "rp" : c === "," ? "comma" : "op";
      out.push({ t, v: c });
      i++;
      continue;
    }
    if ((c >= "0" && c <= "9") || (c === "." && src[i + 1] >= "0" && src[i + 1] <= "9")) {
      let j = i + 1;
      while (j < src.length && ((src[j] >= "0" && src[j] <= "9") || src[j] === ".")) j++;
      out.push({ t: "num", v: src.slice(i, j) });
      i = j;
      continue;
    }
    if (/[a-zA-Z_]/.test(c)) {
      let j = i + 1;
      while (j < src.length && /[a-zA-Z0-9_]/.test(src[j])) j++;
      out.push({ t: "id", v: src.slice(i, j) });
      i = j;
      continue;
    }
    throw new Error(`Carácter no válido «${c}»`);
  }
  return out;
}

function parse(tokens: Tok[]): Ast {
  let i = 0;
  const peek = () => tokens[i];
  function parseAdd(): Ast {
    let left = parseMul();
    while (peek()?.t === "op" && (peek().v === "+" || peek().v === "-")) {
      const op = tokens[i++].v;
      left = { k: "bin", op, a: left, b: parseMul() };
    }
    return left;
  }
  function parseMul(): Ast {
    let left = parsePow();
    while (peek()?.t === "op" && (peek().v === "*" || peek().v === "/" || peek().v === "%")) {
      const op = tokens[i++].v;
      left = { k: "bin", op, a: left, b: parsePow() };
    }
    return left;
  }
  function parsePow(): Ast {
    const left = parseUnary();
    if (peek()?.t === "op" && peek().v === "^") {
      i++;
      return { k: "bin", op: "^", a: left, b: parsePow() };
    }
    return left;
  }
  function parseUnary(): Ast {
    if (peek()?.t === "op" && (peek().v === "-" || peek().v === "+")) {
      const op = tokens[i++].v;
      return { k: "un", op, a: parseUnary() };
    }
    return parsePrimary();
  }
  function parsePrimary(): Ast {
    const tok = peek();
    if (!tok) throw new Error("Expresión incompleta");
    if (tok.t === "num") {
      i++;
      return { k: "num", v: Number(tok.v) };
    }
    if (tok.t === "id") {
      i++;
      if (peek()?.t === "lp") {
        i++;
        const args: Ast[] = [];
        if (peek()?.t !== "rp") {
          args.push(parseAdd());
          while (peek()?.t === "comma") {
            i++;
            args.push(parseAdd());
          }
        }
        if (peek()?.t !== "rp") throw new Error("Falta cerrar un paréntesis");
        i++;
        return { k: "call", name: tok.v, args };
      }
      return { k: "var", v: tok.v };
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

function evalAst(node: Ast, env: ExprEnv): number {
  switch (node.k) {
    case "num":
      return node.v;
    case "var":
      if (node.v === "pi") return Math.PI;
      if (node.v === "t" || node.v === "n" || node.v === "sr" || node.v === "x" || node.v === "l" || node.v === "r") {
        return env[node.v];
      }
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

export function compileExpr(src: string) {
  const trimmed = src.trim();
  if (trimmed.length > 500) throw new Error("La expresión es demasiado larga");
  const ast = parse(tokenize(trimmed));
  const fn = (env: ExprEnv) => evalAst(ast, env);
  fn({ t: 0, n: 0, sr: 44100, x: 0, l: 0, r: 0 });
  return fn;
}

export const EXPR_PRESETS: { name: string; expr: string }[] = [
  { name: "La 440", expr: "sin(2*pi*440*t)*0.55" },
  { name: "Acorde menor", expr: "(sin(2*pi*220*t)+sin(2*pi*261.63*t)+sin(2*pi*329.63*t))*0.22" },
  { name: "Barrido", expr: "sin(2*pi*(80*t+140*t*t))*exp(-t*0.35)*0.5" },
  { name: "Tono de línea", expr: "(sin(2*pi*350*t)+sin(2*pi*440*t))*0.28" },
  { name: "Sirena", expr: "sin(2*pi*740*t)*(0.35+0.25*sign(sin(2*pi*3*t)))" },
  { name: "Ruido", expr: "noise()*0.35" },
  { name: "Modulación en anillo", expr: "x*sin(2*pi*30*t)" },
];
