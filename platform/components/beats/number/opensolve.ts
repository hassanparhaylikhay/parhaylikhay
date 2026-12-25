/**
 * Equations to solve on the open board, other than the simplest: fractions,
 * quadratics, powers with the letter in them, and a letter to make the
 * subject. Reading a line is in openeq.ts. A line that has become a simple
 * one is hinted at and started by openlinear.ts, in the words made for it.
 */

import { type Env, itemN, itemsOf, letters, monoN, near, parse, raised, tex, small, spanOf, value } from "./openmath"
import { type Ask, type Line, type Truth, WHAT, abcOf, alone, asLinear, coefs, eqOf, foundOn, hintEq, judgeEq, readLine, sameLine, sols, truthOf } from "./openeq"
import { type Begun, type Hint, type Kind, type Slip, type Span, modelLine, padFor } from "./openkind"
import { linearBegin, linearHint, proveBy, showWrong } from "./openlinear"
import { after, inPhrase, idsAt, putIn, speak } from "./openboard"
import { numTex } from "./openline"

export interface Solve extends Omit<Ask, "next" | "found"> {
  /** one good way to do it, line by line; [ ] is what the student is left to write when a line is started for them */
  model: string[]
  /** how the question is drawn, when not as typed */
  tex?: string
  /** extra keys: "x²", "±", "sqrt", "∨" (or), "xⁿ", "×" */
  ops?: string[]
  /** the letters on the pad (left out: the question's own) */
  vars?: string[]
  /** hints of this question's own, by the line they are about ("" is the question) */
  hints?: Record<string, Hint>
  cols?: Record<string, string>
  /** no check at the end */
  noProof?: boolean
  /** a key for the quadratic formula: its a, b and c wait for the numbers */
  formula?: boolean
  /** "show that it simplifies to ...": the line to reach (the letter itself is not asked for) */
  goal?: string
  /** asked before the usual first question: why this step at all */
  opening?: Hint
  /** the question says "by factorisation": the formula earns nothing there */
  brackets?: boolean
}

export function solveKind(E: Solve): Kind {
  const Q = eqOf(E.eq), u = E.u, G = E.given, T0: Truth = G ? { u, envs: [G], sols: [sols(Q, u, G)], formula: false } : truthOf(E.eq, E.u), model = E.model.map(modelLine)
  const lettersOf = (v: string) => [...v].filter(c => /[a-zA-Z]/.test(c) && c !== u)
  const vars = E.vars ?? [...new Set([u, ...letters(Q.l), ...letters(Q.r)])].sort((a, b) => Number(b === u) - Number(a === u) || a.localeCompare(b))
  const ops = [...new Set(["÷", ...(E.formula ? ["×"] : []), ...(E.ops ?? []), ...(E.formula ? ["x²", "±", "sqrt", "∨", "formula"] : [])])], F = E.formula ? formulaOf(u) : null
  const plain = (v: string) => raised(v).replace(/=\+/g, "=").replace(/^\+/, "")
  /** The place of the last line in the model (−1: the question itself; null: the student has a way of their own). */
  const placeOf = (lines: string[]) => { if (lines.length === 1) return -1; const v = plain(lines[lines.length - 1]), i = model.findIndex(m => plain(m.full) === v || swapped(m.full) === v); return i < 0 ? null : i }
  const rest = (lines: string[]): Line[] => model.slice((placeOf(lines) ?? -1) + 1).map(m => readLine(m.full) as Line)
  const sidesAt = (x: number) => { const env: Env = { [u]: x }; return { l: value(Q.l, env), r: value(Q.r, env) } }
  const answer = model[model.length - 1].full
  /** The answers on the page so far, and the line to go on from: not a sum written beside the formula, nor one answer while there is another to find. */
  const soFar = (lines: string[]) => {
    const found = [...foundOn(lines, E, T0)].map(i => T0.sols[0][i]), short = found.length > 0 && found.length < T0.sols[0].length
    let k = lines.length - 1
    while (k > 0 && (!lines[k].includes(u) || (short && foundOn([lines[0], lines[k]], E, T0).size > 0))) k--
    return { found, short, k }
  }
  const goal = E.goal ? eqOf(E.goal) : null

  const kind: Kind = {
    first: [E.eq], tex: E.tex ? [E.tex] : undefined, vars, ops, keys: padFor(vars, ops), cols: { ...(u === "x" ? {} : { [u]: "#00abfa" }), ...(vars.includes("x") && u !== "x" ? { x: "#e8e6df" } : {}), ...(F ? ABC : {}), ...E.cols }, model: model.map(m => m.full),
    ...(F ? { snips: { formula: F }, gaps: "abc" } : {}),
    // (both answers are green when they were found on lines of their own)
    answers: lines => { const n = lines.length - 1; if (goal || T0.formula || foundOn([lines[0], lines[n]], E, T0).size === T0.sols[0].length) return [n]; const on = lines.map((_, k) => k).filter(k => k > 0 && foundOn([lines[0], lines[k]], E, T0).size); return on.length ? on : [n] },
    longest: ["Try numbers. With $n = 2$, $m$ is $5$. Yours gives $n = 4.25$ back.", `Yes, ${answer.split("∨").map(p => `$${small(texOf(p))}$`).join(" or ")}.`],
    judge: (typed, lines) => {
      const gap = F ? gapSlip(typed, F, lines, u) : null
      if (gap) return { k: "wrong", slip: gap }
      if (E.brackets && /[√±]/.test(typed)) return { k: "calm", say: "It says by factorisation, so make two brackets." }
      const J = judgeEq(typed, lines, { ...E, next: rest(lines) }, T0)
      if (goal && J.k === "right") {
        const L = readLine(typed) as Line
        if (L.parts.length === 1 && sameLine(L.parts[0], goal)) return { ...J, done: true, say: "Yes, that's the line they gave." }
        return L.parts.every(p => alone(p, u)) ? { k: "calm", say: "You don't have to solve it. Finish with the line they gave." } : { ...J, done: false }
      }
      if (G && J.k === "right") {
        // (q = A − 3p: right, and the numbers still have to go in)
        if (lettersOf(J.v).length) return { ...J, done: false, say: lettersOf(lines[lines.length - 1]).length > lettersOf(J.v).length ? "Yes. Put the other number in too." : "Yes. Now put the numbers in." }
        if (lettersOf(lines[lines.length - 1]).length && !J.done) return { ...J, say: "Yes, the numbers are in. Now solve it." }
      }
      if (J.k !== "wrong") return J
      // a number that is not the one the question gives for its letter
      if (G && lettersOf(lines[lines.length - 1]).length) {
        const L = readLine(typed)
        if (!("bad" in L)) {
          const mine = sols(L.parts[0], u, G), ns = (typed.match(/−?[\d.]+/g) ?? []).map(n => Number(n.replace("−", "-")))
          for (const [l, val] of Object.entries(G)) for (const n of ns) if (n !== val && !E.slips?.some(s => s.v === typed)) { const s = sols(Q, u, { ...G, [l]: n }); if (s.length && s.length === mine.length && s.every((x, i) => near(x, mine[i], 1e-6))) return { k: "wrong", slip: { kind: "copy", say: `The question says $${l}$ is $${numTex(val)}$.` } } }
        }
      }
      const s = J.put !== undefined ? sidesAt(J.put) : null
      return { k: "wrong", slip: J.slip, show: s && Number.isFinite(s.l) && Number.isFinite(s.r) && !near(s.l, s.r) ? showWrong(E.eq, u, typed, s) : undefined }
    },
    hintOf: lines => {
      const { found, k } = soFar(lines), last = lines[k], own = E.hints?.[last] ?? (k === 0 ? E.hints?.[""] : undefined)
      const h = own ?? goalHint(last, goal, u) ?? hintEq(last, { ...E, next: rest(lines.slice(0, k + 1)), found }, T0)
      const at = h && k < lines.length - 1 ? { ...h, on: k } : h
      if (!at || own) return at
      if (E.opening && lines.length === 1) return { ...E.opening, next: at } as Hint
      if (F && at.k === "pick" && /numbers are \$a\$/.test(at.say)) return { ...at, end: "Put them into the formula.", start: F }
      return goal && at.k === "pick" && at.right === "$0$" ? { ...at, wrong: at.wrong.map(w => ({ ...w, say: "Look at the line they gave. One side of it is $0$." })), yes: "Yes, like the line they gave." } : at
    },
    // a simple line with one letter has its own questions
    hint: S => {
      const ls = S.page!.lines, last = ls[ls.length - 1]
      return !E.hints?.[last] && !(ls.length === 1 && E.hints?.[""]) && simple(last, u) ? linearHint(S, u) : false
    },
    begin: (lines, chose) => {
      const { short, k } = soFar(lines), on = lines.slice(0, k + 1)
      if (short && k < lines.length - 1) return { v: `${u}=` }
      // (a question that wants decimals is one for the formula)
      if (F && (E.dp !== undefined || E.sf !== undefined) && abcOf([readLine(on[k]) as Line], u)?.zero) return { v: F }
      return beginOf(on, chose, model, placeOf(on), u)
    },
    prove: (S, end) => {
      const v = S.page!.lines[S.page!.lines.length - 1], own = v.split("∨").map(p => alone(eqOf(p), u)), xs = own.map(a => (a ? value(a.side, {}) : NaN))
      const first = v.split("∨")[0], s = sidesAt(xs[0])
      // a formula, a root or a rounded answer: there is nothing exact to put back
      if (E.noProof || G || T0.formula || /√|∛|±/.test(v) || ![s.l, s.r].every(Number.isFinite) || !near(s.l, s.r)) { after(S, 1.2, end); return }
      if (xs.length === 1 && T0.sols[0].length === 1) { proveBy(S, E.eq, u, v, s, end); return }
      const [a, b] = numberIn(first), n = { tex: inPhrase(first.slice(a, b)), src: idsAt(S, S.page!.lines.length - 1, [a, b]) }
      after(S, 0.3, S2 => speak(S2, `Check the $${n.tex}$ by putting it back into the question.`))
      after(S, 1.3, S2 => putIn(S2, E.eq, { [u]: n }, s, (S3, C) => { speak(S3, `Both sides are $${numTex(C.l)}$, so ${/frac/.test(numTex(C.l)) && /frac/.test(n.tex) ? "that's" : `$${u} = ${n.tex}$ is`} right.`); after(S3, 1.2, end) }))
    },
  }
  return kind
}

// ── the quadratic formula ────────────────────────────────────────────────

/** a, b and c in the formula (x keeps its blue). */
const ABC = { a: "#fff067", b: "#ff822c", c: "#ff4670" }
/** The formula as a line, each letter in brackets of its own, so a negative number has them already. */
export const formulaOf = (u: string) => `${u}=(−(b)±√((b)²−4×(a)×(c)))÷(2×(a))`
/** What stands in each gap of the formula (null: the line isn't the formula). */
function inGaps(v: string, F: string): { ch: string; text: string; at: Span }[] | null {
  const out: { ch: string; text: string; at: Span }[] = []
  let i = 0
  for (let j = 0; j < F.length; j++) {
    if (!/[abc]/.test(F[j]) || F[j - 1] !== "(" || F[j + 1] !== ")") { if (v[i++] !== F[j]) return null; continue }
    let k = i, d = 0
    while (k < v.length && (d > 0 || v[k] !== ")")) { d += v[k] === "(" ? 1 : v[k] === ")" ? -1 : 0; k++ }
    out.push({ ch: F[j], text: v.slice(i, k), at: [i, k] })
    i = k
  }
  return i === v.length ? out : null
}
/** The formula with a wrong number in one of its gaps: which letter it is, and where that number is in the line above. */
function gapSlip(v: string, F: string, lines: string[], u: string): Slip | null {
  const H = inGaps(v, F), p = abcOf(lines.map(l => readLine(l) as Line), u)
  if (!H || !p) return null
  const xs = H.map(h => { const n = parse(h.text); return n && !letters(n).size ? value(n, {}) : NaN })
  if (!xs.every(Number.isFinite)) return null
  const [a, b, c] = p.abc, want: Record<string, number> = { a, b, c }
  // (b is squared the second time, and a and c multiply each other: 5 for −5 there, or the two swapped, comes to the same)
  const bad = xs.findIndex((x, i) => !near(x, want[H[i].ch]) && !(i === 1 && near(Math.abs(x), Math.abs(b))) && !((i === 2 || i === 3) && near(xs[2] * xs[3], a * c)))
  if (bad < 0) return null
  const { ch, at } = H[bad], x = xs[bad], w = want[ch], where = ch === "a" ? `the number with $${u}^2$` : ch === "b" ? `the number with $${u}$` : "the number on its own"
  const say = !p.zero ? "First make one side $0$. Then read off $a$, $b$ and $c$."
    : near(x, -w) ? (bad === 0 && b > 0 ? "The minus in front is part of the formula. Put $b$ in as it is." : `$${ch}$ takes the sign in front of it.`)
    : `$${ch}$ is ${where}.`
  // the number itself, where it stands on its own in the line above
  const q = (readLine(lines[p.k]) as Line).parts[0], e = ch === "a" ? 2 : ch === "b" ? 1 : 0
  const from = p.zero ? [...itemsOf(q.l), ...itemsOf(q.r)].filter(t => { const m = monoN(itemN(t)); return m && (m.e[u] ?? 0) === e && near(m.c, w) }).map(spanOf)[0] : undefined
  return { kind: "formula", what: WHAT.formula, say, fresh: at, caret: at[1], links: from ? [{ from: { k: p.k, at: from as Span } }] : [] }
}
/** Before the line they gave: a number that divides every term, when that is all that is left. */
function goalHint(last: string, goal: { l: NonNullable<ReturnType<typeof parse>>; r: NonNullable<ReturnType<typeof parse>> } | null, u: string): Hint | null {
  const g = goal && (coefs(goal.l, u) ?? coefs(goal.r, u)), p = g && !last.includes("∨") ? abcOf([readLine(last) as Line], u) : null
  if (!g || !p?.zero) return null
  const k = p.abc[0] / g[0], q = eqOf(last), side = letters(q.l).has(u) ? q.l : q.r
  if (near(k, 1) || !p.abc.every((x, i) => near(x, k * g[i]))) return null
  if (near(k, -1)) return { k: "tell", say: "Every sign is the opposite of the line they gave.", ring: [[side.a, side.b]], end: "Change every sign." }
  const n = numTex(Math.abs(k))
  return { k: "pick", say: "What do you divide by to get the line they gave?", ring: [[side.a, side.b]], right: `$${n}$`, wrong: [{ t: `$${numTex(Math.abs(k) + 1)}$`, say: `Look at the $${u}^2$ terms. Theirs is $${small(tex(goal!.l)).split(/[+-]/)[0].trim()}$.` }], yes: `Yes, $${n}$ goes into every term.`, end: "Divide every term, on both sides." }
}

const texOf = (v: string) => { const e = v.indexOf("="), a = parse(v, 0, e), b = parse(v, e + 1); return a && b ? `${tex(a)} = ${tex(b)}` : v }
const swapped = (v: string) => { const [a, b] = v.split("="); return v.includes("∨") ? "" : `${b}=${a}` }
/** Where the number is in "x = 6". */
const numberIn = (v: string): [number, number] => { const e = v.indexOf("="); return /^[a-zA-Z]$/.test(v.slice(0, e)) ? [e + 1, v.length] : [0, e] }
/** A line openline.ts can ask about: one letter, no fraction with it. */
const simple = (v: string, u: string) => { const q = v.includes("∨") ? null : asLinear(v, u); return !!q && !alone(eqOf(v), u) && [...q.L, ...q.R].every(t => !t.bracket || t.bracket.inside.length === 2) }

/** The next line, started: the model's own next one, or a simple line of the student's with their part left out. */
function beginOf(lines: string[], chose: string | null, model: { full: string; begun: Begun }[], at: number | null, u: string): Begun | null {
  const last = lines[lines.length - 1], m = at !== null && !chose ? model[at + 1] : undefined
  if (m?.begun.v) return m.begun
  return simple(last, u) ? linearBegin(last, chose, u) : m ? startOf(m.full, u) : null
}
/** A line with its last part left for the student: what is right of the =, the second bracket, the second answer; or what is left of "= 0". */
function startOf(v: string, u: string): Begun {
  const or = v.indexOf("∨"), mid = v.indexOf(")(")
  if (or >= 0) return { v: `${v.slice(0, or)}∨${u}=` }
  if (mid > 0 && v.endsWith(")=0")) return { v: `${v.slice(0, mid + 1)}()=0`, at: mid + 2 }
  return v.endsWith("=0") ? { v: "=0", at: 0 } : { v: v.slice(0, v.indexOf("=") + 1) }
}
