/**
 * A calculation on the open board: the student writes any working that gets to
 * the answer, line by line, and the board works each line out for them:
 * (10 − 2) × 180 = 1440, then 1440 ÷ 10 = 144.
 *
 * Every line is read by what it comes to. A value on one of the good ways is
 * named beside its line ("all the angles"), the last one is the answer, and a
 * value that a usual mistake makes gets that mistake's words. So any way that
 * works is right, in any order, however it is written.
 */

import { type N, letters, near, parse, tex, value } from "./openmath"
import { speak } from "./openboard"
import { asHint } from "./openfunc"
import { type Judged, type Kind, type Slip, padFor } from "./openkind"
import { fnLine } from "./fracline"
import type { Part } from "./openwords"
import { geoTex } from "./geo"
import { type Scene, GREEN } from "./scene"

/** One value on the way, and the last of a way is the answer. */
export interface Step {
  v: number
  /** what it is, beside its line: "all the angles" */
  name?: string
  /** its own unit, where it is not the answer's (an area on the way to a length) */
  unit?: string
  /** how it is written, for the tests: (10−2)×180 */
  as: string
  /** a smaller question for a student who is stuck here, or a few of them, one after another */
  ask?: Part | Part[]
  /** the line as the board starts it, after a second hint ("√(|)": the student writes at the |) */
  start?: string
  /** what comes up on the picture beside the lines once it is found */
  show?: (S: Scene) => void
}
export interface Work {
  /** good ways to the answer, the one this lesson teaches first */
  ways: Step[][]
  /** what the answer is called: x (stands before a value written on its own) */
  tag?: string
  /** written after every value: "^\\circ" */
  unit?: string
  /** (the answer is only a number: 18 sides) */
  bare?: boolean
  /** good values on no way of ours: one of the two squares, worked out by itself */
  also?: { v: number; name?: string; unit?: string }[]
  slips?: { v: number; say: string; what?: string }[]
  /** said at the end */
  end: string
  /** how the values are written where they do not end: decimal places (default 2) */
  dp?: number
  ops?: string[]
  /** the answer keeps its π: 12π or 27 + 4.5π, never 37.7 */
  pi?: boolean
  /** a division of two numbers that comes to less than 1 is shown as a fraction in its lowest terms: 40 ÷ 360 is 1/9 */
  parts?: boolean
  /** the least room either side of the =, in em */
  half?: [number, number]
  /** a "show that": the question gives the answer already, so it is written to this many decimal places, one more than the question has */
  proof?: number
  /** a bearing: always three figures before the point (025°) */
  bearing?: boolean
}

/** The calculator's sin, cos and tan, with their inverses, squares and roots. */
export const TRIG = ["sin", "cos", "tan", "sin⁻¹", "cos⁻¹", "tan⁻¹", "x²", "sqrt"]
/** The pad for them: four rows of seven, so that it fits a phone. */
const TRIG_PAD = [["sin", "cos", "tan", "7", "8", "9", "÷"], ["sin⁻¹", "cos⁻¹", "tan⁻¹", "4", "5", "6", "×"], ["(", ")", "x²", "1", "2", "3", "−"], ["sqrt", ".", "0", "+", "back", "go"]]
/** Numbers that come from no question: a half, a full turn, metres in a kilometre. */
const USUAL = ["1", "2", "3", "4", "0.5", "10", "60", "90", "100", "180", "270", "360", "1000"]
const some = (n: N, is: (n: N) => boolean): boolean => is(n) || (n.k === "sum" ? n.ts.some(t => some(t.n, is)) : n.k === "mul" ? n.fs.some(f => some(f, is)) : n.k === "div" ? some(n.n, is) || some(n.d, is) : n.k === "pow" ? some(n.n, is) || some(n.e, is) : n.k === "num" || n.k === "var" ? false : some(n.n, is))
const isPi = (n: N) => n.k === "num" && n.v === Math.PI
/** The same line with p in place of every π. */
const atPi = (n: N, p: number): N => JSON.parse(JSON.stringify(n), (_k, x) => (x && x.k === "num" && x.v === Math.PI ? { ...x, v: p } : x))
/** A line with π in it as a + bπ (null: it is not one): π ÷ π goes, and so does nothing else. */
function inPi(n: N): [number, number] | null {
  const f = [1, 2, 3].map(p => value(atPi(n, p), {}))
  return f.every(Number.isFinite) && near(f[2] - f[1], f[1] - f[0]) ? [f[0] * 2 - f[1], f[1] - f[0]] : null
}
/** A number as a student would leave it on a paper with no calculator: 4.5, or 5/8, 2/9. */
const exactly = (v: number): string => {
  if (near(v, Number(v.toFixed(2)))) return String(Number(v.toFixed(2)))
  for (let q = 3; q <= 90; q++) if (near(v * q, Math.round(v * q))) return `\\frac{${Math.round(v * q)}}{${q}}`
  return String(Number(v.toFixed(4)))
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
/** Two whole numbers divided, the top one smaller. */
const portion = (n: N): [number, number] | null => (n.k === "div" && n.n.k === "num" && n.d.k === "num" && Number.isInteger(n.n.v) && Number.isInteger(n.d.v) && n.n.v < n.d.v ? [n.n.v, n.d.v] : null)
const DEG = "^\\circ"

export function workKind(W0: Work): Kind & { work: Work } {
  const W: Work = { ...W0, ways: W0.ways.map(w => w.map(s => ({ ...s, as: fnLine(s.as), ...(s.start ? { start: fnLine(s.start) } : {}) }))) }
  const goal = W.ways[0][W.ways[0].length - 1].v, dp = W.dp ?? 2, all: { v: number; name?: string; unit?: string; show?: Step["show"] }[] = [...W.ways.flat(), ...W.also ?? []]
  const num = (l: string): { n: N; v: number } | null => { const n = parse(l); return n && !letters(n).size ? { n, v: value(n, {}) } : null }
  const some1 = (n: N) => n.k === "num" || (n.k === "mul" && n.fs.length === 2 && n.fs[0].k === "num" && isPi(n.fs[1]))
  const plain = (n: N): boolean => n.k === "num" || (!!W.pi && (some1(n) || (n.k === "sum" && n.ts.length === 2 && n.ts.every(t => some1(t.n)) && n.ts.filter(t => some(t.n, isPi)).length === 1)))
  // (a fraction in its lowest terms is written as it is, too)
  const simple = (n: N) => { const q = W.parts ? portion(n) : null; return plain(n) || (!!q && gcd(...q) === 1) }
  // (a number below 1 needs more places, or it is no use on the next line: 40 ÷ 360 is 0.1111)
  const places = (v: number) => String(Number(v.toFixed(Math.abs(v) < 1 ? Math.max(4, dp) : dp)))
  // (the answer as the question wants it: 3 significant figures, or 1 decimal place for an angle)
  const threeFig = (s: string) => (W.bearing ? s.replace(/^\d+/, d => d.padStart(3, "0")) : s)
  const rounded = (v: number) => (W.proof ? v.toFixed(W.proof) : near(goal, Number(goal.toFixed(W.dp ?? (goal >= 1000 ? 0 : 1)))) ? places(v) : unit(v) === DEG ? v.toFixed(1) : Math.abs(v) >= 1000 ? String(Number(v.toPrecision(3))) : v.toPrecision(3))
  const shown = (v: number, n?: N, l?: string): string => {
    // (360 − 34.05 is 325.95, and the exact answer 325.96: both are written 326.0)
    if ((is(v, goal) || (l && same(l, goal))) && !W.pi) { const g = rounded(goal), last = 10 ** -(g.split(".")[1] ?? "").length; return threeFig(Math.abs(v - goal) < 0.2 * last ? g : rounded(v)) }
    const ab = W.pi && n && some(n, isPi) ? inPi(n) : null
    if (ab) { const [a, b] = ab, k = near(Math.abs(b), 1) ? "" : exactly(Math.abs(b)), less = b < 0; return near(b, 0) ? exactly(a) : near(a, 0) ? `${less ? "-" : ""}${k}\\pi` : `${exactly(a)} ${less ? "-" : "+"} ${k}\\pi` }
    const q = W.parts && n ? portion(n) : null
    return q ? (near(v, Number(v.toFixed(2))) ? places(v) : `\\frac{${q[0] / gcd(...q)}}{${q[1] / gcd(...q)}}`) : places(v)
  }
  /** the same value, or that value rounded as a student would write it */
  const is = (x: number, v: number) => near(x, v) || (!near(v, Number(v.toFixed(1))) && Math.abs(x - v) <= Math.abs(v) * 0.0025)
  /** a line comes to that value. Worked out from a rounded one (5.83 for √34) it is a little off, even where the true value is exactly 110 */
  const same = (l: string, v: number) => {
    const x = num(l)
    return !!x && (is(x.v, v) || (!plain(x.n) && Math.abs(x.v - v) <= Math.abs(v) * 0.0025 && (l.match(/\d+\.\d+/g) ?? []).some(t => all.some(s => !near(s.v, Number(t)) && is(Number(t), s.v)))))
  }
  const figures = (l: string) => l.replace(/\D/g, "").replace(/^0+/, "").length
  /** a number typed by itself has to be good to three figures; a line worked out from rounded ones may be a little off */
  const least = (v: number) => (unit(v) === DEG ? 0.051 : 0.51 * 10 ** (Math.floor(Math.log10(Math.abs(v))) - 2))
  const fits = (l: string, x: { n: N; v: number }, v: number) => near(x.v, v) || (same(l, v) && !(W.pi && near(v, goal)) && (!plain(x.n) || (figures(l) >= 3 && Math.abs(x.v - v) <= least(v))))
  const stepOf = (l: string) => { const x = num(l); return x && all.find(s => fits(l, x, s.v)) }
  /** The way the student is on, and how far along it. */
  const place = (lines: string[]) => {
    const far = (w: Step[]) => w.reduce((k, s, i) => (lines.some(l => same(l, s.v)) ? i + 1 : k), 0)
    let way = W.ways[0], k = far(way)
    // (the way this lesson teaches, unless more of another one is there)
    for (const w of W.ways.slice(1)) if (far(w) > k) { way = w; k = far(w) }
    return { way, k, next: way[k] as Step | undefined }
  }
  /** Every number a good line could have in it: those of the question, and those found so far. */
  const known = (lines: string[]) => [...W.ways.flat().flatMap(q => q.as.match(/\d+(\.\d+)?/g) ?? []).map(Number), ...all.map(q => q.v), ...lines.map(l => num(l)?.v ?? NaN)]
  const unitOf = (l: string, v: number) => { const s = stepOf(l); return s && !near(s.v, goal) ? s.unit ?? W.unit ?? "" : unit(v) }
  const unit = (v: number) => (near(v, goal) ? (W.bare ? "" : W.unit ?? "") : all.find(s => is(v, s.v))?.unit ?? W.unit ?? "")
  return {
    work: W, first: [], rels: "", vars: [], ops: ["×", "÷", ...(W.ops ?? [])], keys: W.ops?.includes("cos") ? TRIG_PAD : padFor([], ["×", "÷", ...(W.ops ?? [])], "", true), model: W.ways[0].map(s => s.as), half: W.half ?? [5.4, 6.4],
    calc: l => { const x = num(l)!; return { l: simple(x.n) ? (is(x.v, goal) ? W.tag ?? "" : "") : undefined, r: `${simple(x.n) ? (is(x.v, goal) ? threeFig(tex(x.n)) : tex(x.n)) : shown(x.v, x.n, l)}${unitOf(l, x.v)}` } },
    nameOf: (lines, k) => stepOf(lines[k])?.name ?? null,
    longest: [W.end, ...(W.slips ?? []).map(s => s.say)],
    judge: (typed, lines): Judged => {
      const x = num(typed)
      if (x && Number.isNaN(x.v) && some(x.n, n => n.k === "fn")) return { k: "wrong", slip: { kind: "working", say: "That can't be more than $1$. Which side goes on top?", what: "which side goes on top", fresh: "line" } as Slip }
      if (x && Number.isNaN(x.v)) return { k: "wrong", slip: { kind: "working", say: "A square can't be below $0$. What did you take away?", what: "which one to take away", fresh: "line" } as Slip }
      if (!x || !Number.isFinite(x.v)) return { k: "calm", say: "That line isn't finished yet." }
      if (plain(x.n) && is(x.v, goal)) {
        // the answer a "show that" gives is not enough by itself, and a bearing has three figures
        if (W.proof && (typed.split(".")[1] ?? "").length < W.proof) return { k: "calm", say: `The question gives you that. Write $${W.proof}$ decimal places, so it shows.` }
        if (W.bearing && fits(typed, x, goal) && typed.split(".")[0].length < 3) return { k: "calm", say: "A bearing has three figures. Put a $0$ in front." }
      }
      if (fits(typed, x, goal)) return { k: "right", v: typed, say: "Yes.", done: true }
      if (W.pi && is(x.v, goal)) return { k: "calm", say: "Leave $\\pi$ in your answer. Don't multiply it out." }
      const s = stepOf(typed)
      if (s) return lines.some(l => same(l, s.v)) ? { k: "calm", say: "You have that already. What comes next?" } : { k: "right", v: typed, say: s.name ? `Yes. That's ${s.name}.` : "Yes.", done: false }
      const wrong = (say: string, what?: string): Judged => ({ k: "wrong", slip: { kind: "working", say, what, fresh: "line" } as Slip })
      const hit = W.slips?.find(q => is(x.v, q.v))
      if (hit) return wrong(hit.say, hit.what)
      // right, but not to enough figures
      const rough = plain(x.n) && [{ v: goal }, ...all].find(q => !near(q.v, Number(q.v.toFixed(1))) && [1, 2, 3].some(n => near(x.v, Number(q.v.toPrecision(n))) || near(x.v, Number(q.v.toFixed(n - 1)))))
      if (rough) return { k: "calm", say: rough.v === goal ? (unit(goal) === DEG ? "That's close. Write it to $1$ decimal place." : "That's close. Write it to $3$ significant figures.") : "Don't round yet. Keep all the figures until the last line." }
      // the right idea, and a slip in the arithmetic
      const next = place(lines).next
      if (next && plain(x.n) && Math.abs(x.v - next.v) % 10 < 1e-9 && Math.abs(x.v - next.v) <= 100 && Math.abs(x.v - next.v) < Math.abs(next.v)) return wrong("Nearly. Write the calculation, and I'll work it out.", "the arithmetic")
      // one number that is not in the question, nor on the page (12 written as 21)
      const odd = [...new Set(typed.match(/\d+(\.\d+)?/g) ?? [])].filter(t => !USUAL.includes(t) && !known(lines).some(v => is(Number(t), v)))
      if (odd.length === 1 && !plain(x.n)) return wrong(`Check the $${odd[0]}$. Where does it come from?`, "copying the numbers")
      return wrong(next?.name ? `Find ${next.name} first.` : "That doesn't lead to the answer.", next?.name ? `finding ${next.name}` : undefined)
    },
    kept: (S, lines) => {
      for (const l of lines) stepOf(l)?.show?.(S)
      // the length that was asked for takes its value on the figure
      const last = num(lines[lines.length - 1] ?? "")
      if (last && fits(lines[lines.length - 1], last, goal)) for (const q of [...S.geo?.segs ?? [], ...S.geo?.angs ?? [], ...S.geo?.arcs ?? []]) if (q.tex === "?" || (W.tag && (q.tex === W.tag || q.tex === W.tag + DEG))) geoTex(S, q.id, `${shown(goal, W.pi ? last.n : undefined)}${unit(goal) === DEG || q.tex.endsWith(DEG) ? DEG : ""}`, GREEN)
    },
    hintOf: lines => { const q = place(lines).next; return q?.ask ? asHint([q.ask].flat(), "Now write that line.") : null },
    begin: lines => { const q = place(lines).next?.start; return !q ? null : q.includes("|") ? { v: q.replace("|", ""), at: q.indexOf("|") } : { v: q } },
    answers: lines => [lines.length - 1],
    noWork: mine => W.ways[0].length > 1 && mine.length === 1 && !!num(mine[0]) && plain(num(mine[0])!.n),
    prove: (S, done) => { speak(S, W.end); S.timers.push({ at: S.time + 2.4, fn: done }) },
  }
}
