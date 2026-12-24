/**
 * Equations to solve on the open board, other than the simplest: fractions,
 * quadratics, powers with the letter in them, and a letter to make the
 * subject. Reading a line is in openeq.ts. A line that has become a simple
 * one is hinted at and started by openlinear.ts, in the words made for it.
 */

import { type Env, letters, near, parse, tex, small, value } from "./openmath"
import { type Ask, type Line, type Truth, alone, asLinear, eqOf, hintEq, judgeEq, readLine, sols, truthOf } from "./openeq"
import { type Begun, type Hint, type Kind, modelLine, padFor } from "./openkind"
import { linearBegin, linearHint, proveBy, showWrong } from "./openlinear"
import { after, inPhrase, idsAt, putIn, speak } from "./openboard"
import { numTex } from "./openline"

export interface Solve extends Omit<Ask, "next"> {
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
}

export function solveKind(E: Solve): Kind {
  const Q = eqOf(E.eq), u = E.u, G = E.given, T0: Truth = G ? { u, envs: [G], sols: [sols(Q, u, G)], formula: false } : truthOf(E.eq, E.u), model = E.model.map(modelLine)
  const lettersOf = (v: string) => [...v].filter(c => /[a-zA-Z]/.test(c) && c !== u)
  const vars = E.vars ?? [...new Set([u, ...letters(Q.l), ...letters(Q.r)])].sort((a, b) => Number(b === u) - Number(a === u) || a.localeCompare(b))
  const ops = [...new Set(["÷", ...(E.ops ?? [])])]
  const plain = (v: string) => v.replace(/=\+/g, "=").replace(/^\+/, "").replace(/\^\{2\}/g, "²").replace(/\^\{3\}/g, "³")
  /** The place of the last line in the model (−1: the question itself; null: the student has a way of their own). */
  const placeOf = (lines: string[]) => { if (lines.length === 1) return -1; const v = plain(lines[lines.length - 1]), i = model.findIndex(m => plain(m.full) === v || swapped(m.full) === v); return i < 0 ? null : i }
  const rest = (lines: string[]): Line[] => model.slice((placeOf(lines) ?? -1) + 1).map(m => readLine(m.full) as Line)
  const sidesAt = (x: number) => { const env: Env = { [u]: x }; return { l: value(Q.l, env), r: value(Q.r, env) } }
  const answer = model[model.length - 1].full

  const kind: Kind = {
    first: [E.eq], tex: E.tex ? [E.tex] : undefined, vars, ops, keys: padFor(vars, ops), cols: { ...(u === "x" ? {} : { [u]: "#00abfa" }), ...(vars.includes("x") && u !== "x" ? { x: "#e8e6df" } : {}), ...E.cols }, model: model.map(m => m.full),
    longest: ["Try numbers. With $n = 2$, $m$ is $5$. Yours gives $n = 4.25$ back.", `Yes, ${answer.split("∨").map(p => `$${small(texOf(p))}$`).join(" or ")}.`],
    judge: (typed, lines) => {
      const J = judgeEq(typed, lines, { ...E, next: rest(lines) }, T0)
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
      const last = lines[lines.length - 1], own = E.hints?.[last] ?? (lines.length === 1 ? E.hints?.[""] : undefined)
      return own ?? hintEq(last, { ...E, next: rest(lines) }, T0)
    },
    // a simple line with one letter has its own questions
    hint: S => {
      const ls = S.page!.lines, last = ls[ls.length - 1]
      return !E.hints?.[last] && !(ls.length === 1 && E.hints?.[""]) && simple(last, u) ? linearHint(S, u) : false
    },
    begin: (lines, chose) => beginOf(lines, chose, model, placeOf(lines), u),
    prove: (S, end) => {
      const v = S.page!.lines[S.page!.lines.length - 1], own = v.split("∨").map(p => alone(eqOf(p), u)), xs = own.map(a => (a ? value(a.side, {}) : NaN))
      const first = v.split("∨")[0], s = sidesAt(xs[0])
      // a formula, a root or a rounded answer: there is nothing exact to put back
      if (E.noProof || G || T0.formula || /√|∛|±/.test(v) || ![s.l, s.r].every(Number.isFinite) || !near(s.l, s.r)) { after(S, 1.2, end); return }
      if (xs.length === 1 && T0.sols[0].length === 1) { proveBy(S, E.eq, u, v, s, end); return }
      const [a, b] = numberIn(first), n = { tex: inPhrase(first.slice(a, b)), src: idsAt(S, S.page!.lines.length - 1, [a, b]) }
      after(S, 0.3, S2 => speak(S2, `Check the $${n.tex}$ by putting it back into the question.`))
      after(S, 1.3, S2 => putIn(S2, E.eq, { [u]: n }, s, (S3, C) => { speak(S3, `Both sides are $${numTex(C.l)}$, so $${u} = ${n.tex}$ is right.`); after(S3, 1.2, end) }))
    },
  }
  return kind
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
