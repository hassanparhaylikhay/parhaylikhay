/**
 * A one-term answer (18a⁻², x⁹ ÷ 8, y⁴ ÷ (3x)) read as a number and an
 * index for each letter, by working it out at a few values of the letters
 * (no parsing: any way of writing it reads the same). Then the notes that
 * compare it with the right answer part by part: the number, and the power
 * of each letter (a letter on the wrong side of the line, one missing, one
 * that should have cancelled).
 *
 * `monoLeft` says what is left to do to a right one that is not finished
 * (a bracket still to a power, a number still to a power, a letter twice).
 * `mulSlips`, `divSlips` and `powSlips` give the usual mistakes of each
 * rule, worked out for a question, each with its note.
 */

import { algValue } from "./scene"

export interface Mono { c: number; e: Record<string, number> }

const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b))
const at = (t: string, vars: string[], over: Record<string, number>) => algValue(t, Object.fromEntries(vars.map(v => [v, over[v] ?? 1])))

/** The number and the letters' indices of a one-term answer (null if it is not one term). */
export function monoOf(t: string, vars: string[]): Mono | null {
  const c = at(t, vars, {})
  if (c === null || !Number.isFinite(c) || Math.abs(c) < 1e-12) return null
  const e: Record<string, number> = {}
  for (const v of vars) {
    const f2 = at(t, vars, { [v]: 2 }), f3 = at(t, vars, { [v]: 3 })
    if (f2 === null || f3 === null) return null
    const r2 = f2 / c, r3 = f3 / c
    if (r2 <= 0 || r3 <= 0) return null
    const k = Math.log(r2) / Math.log(2)
    // a sum (x + 1) is not one term: its growth at 2 and at 3 disagree
    if (Math.abs(Math.log(r3) / Math.log(3) - k) > 1e-6) return null
    e[v] = Math.round(k * 1e6) / 1e6
  }
  // the letters together (xy, not x + y)
  const all = at(t, vars, Object.fromEntries(vars.map(v => [v, 2])))
  const want = c * vars.reduce((a, v) => a * Math.pow(2, e[v]), 1)
  if (all === null || !near(all, want)) return null
  return { c, e }
}

/** A number as tex: 3, -2, \frac{3}{4}. */
export function numTex(x: number): string {
  if (Number.isInteger(x)) return String(x)
  for (let d = 2; d <= 64; d++) {
    const n = x * d
    if (near(n, Math.round(n), 1e-9)) return `${x < 0 ? "-" : ""}\\frac{${Math.abs(Math.round(n))}}{${d}}`
  }
  return String(Number(x.toFixed(4)))
}
/** A number as it is typed: 3, −2, 3÷4 (for slips). */
function numTyped(x: number): string {
  if (Number.isInteger(x)) return String(x).replace("-", "−")
  for (let d = 2; d <= 64; d++) {
    const n = x * d
    if (near(n, Math.round(n), 1e-9)) return `${x < 0 ? "−" : ""}${Math.abs(Math.round(n))}÷${d}`
  }
  return String(Number(x.toFixed(6))).replace("-", "−")
}

/** A one-term answer as it is typed (for a slip): 10a^{12}, x^{9}÷8. Every power is written, so ^{1} too. */
export function monoTyped(c: number, e: Record<string, number>): string {
  const L = Object.entries(e).filter(([, k]) => !near(k, 0)).map(([v, k]) => `${v}^{${numTyped(k)}}`).join("")
  if (!L) return numTyped(c)
  if (near(c, 1)) return L
  if (near(c, -1)) return `−${L}`
  const n = numTyped(c)
  // a fraction p/q in front: the letters go on the top, p x^a ÷ q
  if (n.includes("÷")) { const [p, q] = n.split("÷"); return `${p === "1" ? "" : p === "−1" ? "−" : p}${L}÷${q}` }
  return `${n}${L}`
}

/**
 * Where a one-term answer differs from the right one, part by part. Never
 * says what the right part is; says which part to look at again.
 */
export function monoNote(typed: string, target: string, vars: string[]): string | undefined {
  const t = monoOf(target, vars)
  if (!t) return undefined
  const u = monoOf(typed, vars)
  if (!u) return /[+−]/.test(typed.replace(/\^\{[^}]*\}/g, "").replace(/^−/, "")) ? "The answer is one term. Multiply and divide only, with no $+$ or $-$." : undefined
  const cOk = near(u.c, t.c)
  const bad = vars.filter(v => !near(u.e[v] ?? 0, t.e[v] ?? 0))
  if (cOk && !bad.length) return undefined
  if (!bad.length) return near(u.c, -t.c) ? "Your letters are right. Check the sign of the number." : "Your letters are right. Check the number."
  const pre = cOk ? "The number is right. " : bad.length === vars.length ? "" : "Some of it is right. "
  if (bad.length > 1) return `${pre}Check the powers of ${bad.map(v => `$${v}$`).join(" and ")}.${cOk ? "" : " Check the number too."}`
  const v = bad[0], ue = u.e[v] ?? 0, te = t.e[v] ?? 0
  const also = cOk ? "" : " Check the number too."
  if (near(te, 0)) return `${pre}The $${v}$s cancel, so there is no $${v}$ in the answer.${also}`
  if (near(ue, 0)) return `${pre}Your answer has no $${v}$, but it needs one.${also}`
  if (near(ue, -te)) return te < 0 ? `${pre}The $${v}$ should be on the bottom. A negative power means one over.${also}` : `${pre}The $${v}$ should be on the top.${also}`
  return `${pre}Check the power of $${v}$.${also}`
}

/** What is left to do to a right one-term answer, if anything (carried: the line stays and the next finishes it). */
export function monoLeft(t: string): { say: string; carry: boolean; next?: string } | null {
  if (/\)(\^\{|²)/.test(t)) return { say: "Take the power to every part inside the bracket.", carry: true, next: "That's right so far. Now take the power to every part inside the bracket." }
  if (/(^|[^a-z\d.{])\d+(\.\d+)?(\^\{|²)/.test(t)) return { say: "Work out the number with its power.", carry: true, next: "That's right so far. Now work out the number with its power." }
  const outside = t.replace(/\^\{[^}]*\}/g, "")
  const twice = [...new Set(outside.match(/[a-z]/g) ?? [])].find(ch => (outside.match(new RegExp(ch, "g")) ?? []).length > 1)
  if (twice) return { say: `Put the $${twice}$s together.`, carry: true, next: `That's right so far. Now put the $${twice}$s together.` }
  if (/[a-z]\^\{1\}/.test(t)) return { say: "A power of $1$ is not written. Write $x^1$ as $x$.", carry: false }
  if (/\^\{0\}/.test(t)) return { say: "Anything to the power $0$ is $1$.", carry: false }
  if (/(^|[^\d.])1[a-z]/.test(t)) return { say: "Write the letter on its own, without a $1$ in front.", carry: false }
  return null
}

// ── the usual mistakes of each rule ──────────────────────────────────────

export interface Slip { v: string; say: string }
const keep = (ss: (Slip | null)[], right: string): Slip[] => {
  const seen = new Set<string>([right])
  return ss.filter((s): s is Slip => !!s && !seen.has(s.v) && !!seen.add(s.v))
}
const sum = (a: Record<string, number>, b: Record<string, number>, k = 1) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(v => [v, (a[v] ?? 0) + k * (b[v] ?? 0)]))

/** c1·x^a × c2·x^b: the indices multiplied, the numbers added, a number forgotten. */
export function mulSlips(c1: number, e1: Record<string, number>, c2: number, e2: Record<string, number>): Slip[] {
  const right = monoTyped(c1 * c2, sum(e1, e2))
  const vs = [...new Set([...Object.keys(e1), ...Object.keys(e2)])]
  const timesE = Object.fromEntries(vs.map(v => [v, (e1[v] ?? 1) * (e2[v] ?? 1)]))
  return keep([
    { v: monoTyped(c1 * c2, timesE), say: `Multiplying adds the indices. Don't multiply them.` },
    c1 + c2 !== c1 * c2 ? { v: monoTyped(c1 + c2, sum(e1, e2)), say: `The numbers multiply, $${numTex(c1)} \\times ${numTex(c2)}$. Don't add them.` } : null,
    c1 !== c1 * c2 ? { v: monoTyped(c1, sum(e1, e2)), say: `Multiply the numbers in front too.` } : null,
    c2 !== c1 * c2 ? { v: monoTyped(c2, sum(e1, e2)), say: `Multiply the numbers in front too.` } : null,
  ], right)
}
/** c1·x^a ÷ c2·x^b: the indices divided, the numbers taken away, the take-away the wrong way round. */
export function divSlips(c1: number, e1: Record<string, number>, c2: number, e2: Record<string, number>): Slip[] {
  const right = monoTyped(c1 / c2, sum(e1, e2, -1))
  return keep([
    { v: monoTyped(c1 / c2, sum(e2, e1, -1)), say: `Take the bottom's index from the top's. Where there are more, that is where it stays.` },
    c1 - c2 !== c1 / c2 ? { v: monoTyped(c1 - c2, sum(e1, e2, -1)), say: `The numbers divide, $${numTex(c1)} \\div ${numTex(c2)}$.` } : null,
  ], right)
}
/** (c·x^a)^n: the number not powered, the number times n, the indices added. */
export function powSlips(c: number, e: Record<string, number>, n: number): Slip[] {
  const pe = Object.fromEntries(Object.entries(e).map(([v, k]) => [v, k * n]))
  const right = monoTyped(Math.pow(c, n), pe)
  return keep([
    c !== 1 ? { v: monoTyped(c, pe), say: `The power goes to the number too. Work out $${numTex(c)}^{${numTex(n)}}$.` } : null,
    c !== 1 && Number.isInteger(n) ? { v: monoTyped(c * n, pe), say: `$${numTex(c)}^{${numTex(n)}}$ means $${numTex(c)}$ multiplied by itself, not by $${numTex(n)}$.` } : null,
    { v: monoTyped(Math.pow(c, n), Object.fromEntries(Object.entries(e).map(([v, k]) => [v, k + n]))), say: `A power of a power multiplies the indices. Don't add them.` },
  ], right)
}
