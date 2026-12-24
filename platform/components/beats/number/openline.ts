/**
 * The open board's judge.
 *
 * On the open board a student solves a linear equation in lines of their own,
 * as on paper. This file reads one line and says whether it follows from the
 * line above, what was done to get it, and, when it does not follow, which
 * slip made it: a term that crossed the = and kept its sign, a term lost, a
 * bracket half multiplied out, unlike terms put together, a division the wrong
 * way up. It names the slip in the student's own numbers and says where in the
 * line to mend it. Nothing here draws anything.
 *
 * A line is right when its solution is the question's: terms in any order, on
 * either side, one step or several at once. So every way of solving it counts.
 */

import { type Mistake, type Poly, add, scale, sub, polyEq, parsePoly, polyTex, expandMistakes, P } from "./poly"

export type SideId = "L" | "R"
/** One term of a line: where it is, what it is worth, and its place in the typed line. */
export interface Term {
  side: SideId
  /** its place on its side, from the left */
  i: number
  /** where its sign is written (null: none is), and where the rest of it starts and ends */
  sign: number | null
  from: number
  to: number
  p: Poly
  /** a bracket with a number in front: −5(x + 4) is "−5" and ["x", "4"] */
  bracket: { out: string; inside: string[] } | null
}
export interface Line { v: string; eq: number; L: Term[]; R: Term[]; l: Poly; r: Poly }

export const other = (s: SideId): SideId => (s === "L" ? "R" : "L")
const num = (p: Poly) => p[""] ?? 0
const xs = (p: Poly) => p.x ?? 0
const near = (a: number, b: number) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a), Math.abs(b))
/** The line as one polynomial that is 0: the left take away the right. */
const all = (q: { l: Poly; r: Poly }) => sub(q.l, q.r)
const same = (a: Poly, b: Poly) => near(xs(a), xs(b)) && near(num(a), num(b))
/** The same line, or the same line with its sides swapped. */
const sameOrFlipped = (a: Poly, b: Poly) => same(a, b) || same(a, scale(b, -1))

/** A line's x, when it has one. */
export function solutionOf(q: { l: Poly; r: Poly }): number | null {
  const d = all(q)
  return Math.abs(xs(d)) < 1e-9 ? null : -num(d) / xs(d)
}

// ── reading a line ───────────────────────────────────────────────────────

/** A side's terms, each with its sign. A minus that follows a ÷ or another sign belongs to its number. */
export function split(u: string): string[] {
  const out: string[] = []
  let depth = 0, cur = ""
  for (const ch of u) {
    if (ch === "(") depth++
    if (ch === ")") depth--
    if ((ch === "+" || ch === "−") && depth === 0 && /[^+−÷]$/.test(cur)) { out.push(cur); cur = ch; continue }
    cur += ch
  }
  if (cur) out.push(cur)
  return out
}
function termsOf(u: string, side: SideId, at0: number): Term[] | null {
  let at = at0
  const out: Term[] = []
  for (const [i, t] of split(u).entries()) {
    const signed = /^[+−]/.test(t)
    const p = parsePoly(t.replace(/^\+/, ""))
    if (!p) return null
    const m = /^([+−]?\d*\.?\d*)\(([^()]*)\)$/.exec(t)
    const out0 = m ? m[1].replace("+", "") : ""
    out.push({
      side, i, sign: signed ? at : null, from: signed ? at + 1 : at, to: at + t.length, p,
      bracket: m ? { out: out0 === "" ? "1" : out0 === "−" ? "−1" : out0, inside: split(m[2]).map(s => s.replace(/^\+/, "")) } : null,
    })
    at += t.length
  }
  return out
}

/** A typed line as its two sides, or why it cannot be read yet (a calm word, never a mistake). */
export function readLine(v: string): Line | { bad: string } {
  const eq = v.indexOf("=")
  if (eq < 0) return { bad: "A line has two sides, with an $=$ between them." }
  const a = v.slice(0, eq), b = v.slice(eq + 1)
  if (!a || !b) return { bad: "Write something on both sides of the $=$." }
  const open = (u: string) => /[+−(÷.]$/.test(u) || (u.match(/\(/g) ?? []).length !== (u.match(/\)/g) ?? []).length
  if (open(a) || open(b)) return { bad: "That line isn't finished yet." }
  const L = termsOf(a, "L", 0), R = termsOf(b, "R", eq + 1)
  if (!L || !R) return { bad: "Keep $x$ out of the bottom of a fraction here." }
  const l = add(...L.map(t => t.p)), r = add(...R.map(t => t.p))
  if ([...Object.keys(l), ...Object.keys(r)].some(k => k !== "" && k !== "x")) return { bad: "That line has $x$ times $x$ in it. Check it again." }
  return { v, eq, L, R, l, r }
}
/** A line the lesson wrote itself. */
export function lineOf(v: string): Line {
  const q = readLine(v)
  if ("bad" in q) throw new Error(`not a line: ${v}`)
  return q
}

// ── words ────────────────────────────────────────────────────────────────

/** A number as it is best written: −16, 7.125, or a fraction where the decimal never ends. */
export function numTex(n: number): string {
  if (near(n, Math.round(n))) return String(Math.round(n))
  if (near(n, Number(n.toFixed(4)))) return String(Number(n.toFixed(4)))
  for (let q = 2; q <= 400; q++) { const p = Math.round(n * q); if (near(p / q, n)) return `${p < 0 ? "-" : ""}\\tfrac{${Math.abs(p)}}{${q}}` }
  return String(Number(n.toPrecision(4)))
}
const minus = (s: string) => s.replace(/−/g, "-")
const par = (tex: string) => (tex.startsWith("-") ? `(${tex})` : tex)
/** A term as it is written: -12, 2x. */
export const termTex = (p: Poly) => polyTex(p)
/** What a term becomes on the other side, written so that its sign shows. */
export const crossedTex = (p: Poly) => { const t = polyTex(scale(p, -1)); return t.startsWith("-") ? t : `+${t}` }
/** A side's terms of one kind, as a sum: 9 + 12, 2x - 5x. */
export const sumTex = (ts: Term[]) => ts.map((t, i) => { const s = termTex(t.p); return i === 0 ? s : s.startsWith("-") ? ` - ${s.slice(1)}` : ` + ${s}` }).join("")
export const isX = (t: Term) => !t.bracket && Math.abs(xs(t.p)) > 1e-9 && Math.abs(num(t.p)) < 1e-9
/** A number term (a 0 on its own is a number too). */
export const isNum = (t: Term) => !t.bracket && Math.abs(xs(t.p)) < 1e-9
const isSome = (t: Term) => isNum(t) && Math.abs(num(t.p)) > 1e-9
export const terms = (q: Line) => [...q.L, ...q.R]

// ── a right line ─────────────────────────────────────────────────────────

/** What a student has left to do. */
export type Stage = "bracket" | "both" | "apart" | "collect" | "divide"
export function stageOf(q: Line): Stage {
  if (terms(q).some(t => t.bracket)) return "bracket"
  const xl = q.L.some(isX), xr = q.R.some(isX)
  if (xl && xr) return "both"
  const at = xl ? q.L : q.R, over = xl ? q.R : q.L
  const nx = at.filter(isX).length, nn = at.filter(isSome).length, on = over.filter(isSome).length
  // a side with nothing but 0: its like terms go together first, then the number crosses
  if (nn > 0) return on === 0 && (nx > 1 || nn > 1) ? "collect" : "apart"
  return nx > 1 || on > 1 ? "collect" : "divide"
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
/** x on its own with a number: is it an answer, and is there still something to work out? */
function alone(q: Line, sol: number): { u: string; value: number; left: string | null } | null {
  const [a, b] = q.v.split("=")
  const u = a === "x" ? b : b === "x" ? a : null
  if (u === null || u.includes("x")) return null
  const value = a === "x" ? num(q.r) : num(q.l)
  if (/^−?\d+(\.\d+)?$/.test(u)) return { u, value, left: null }
  const f = /^(−?)(\d+)÷\(?(−?)(\d+)\)?$/.exec(u)
  if (f) {
    const n = Number(f[2]), d = Number(f[4])
    if (n % d === 0) return { u, value, left: `Yes. Now work out $${f[1] ? "-" : ""}${n} \\div ${f[3] ? `(-${d})` : d}$.` }
    const g = gcd(n, d)
    if (g > 1) return { u, value, left: `Yes. $${g}$ goes into both, so cancel it down.` }
    return { u, value, left: f[3] ? "Yes. Now tidy up the signs." : null }
  }
  return { u, value, left: near(value, sol) ? `Yes. Now work out the ${a === "x" ? "right" : "left"} side.` : null }
}
/** A decimal answer: exact, or given to 3 significant figures (−2.38 for −2.375). A whole number has to be exact. */
function closeTo(v: number, sol: number): "exact" | "rounded" | "short" | null {
  if (near(v, sol)) return "exact"
  if (near(sol, Math.round(sol)) || near(v, Math.round(v))) return null
  const e = Math.floor(Math.log10(Math.abs(sol)))
  if (Math.abs(v - sol) <= 0.5 * 10 ** (e - 2) + 1e-9) return "rounded"
  return near(v, Number(sol.toPrecision(2))) ? "short" : null
}

/** What a right line did, in a few words of praise that name it. */
export function didWhat(prev: Line, cur: Line): string {
  if (same(cur.l, prev.r) && same(cur.r, prev.l) && cur.L.length === prev.R.length && cur.R.length === prev.L.length) return "Yes. The same line, the other way round."
  const has = (ts: Term[], p: Poly) => ts.some(t => same(t.p, p))
  // the terms that crossed the =, when every other term stayed as it was (the two sides may have been swapped as well)
  const over = (swap: boolean) => {
    const at = (s: SideId) => cur[swap ? other(s) : s]
    const crossed = terms(prev).filter(t => !has(at(t.side), t.p) && has(at(other(t.side)), scale(t.p, -1)))
    return terms(prev).filter(t => !crossed.includes(t)).every(t => has(at(t.side), t.p)) ? crossed : []
  }
  const crossed = [over(false), over(true)].find(c => c.length > 0 && c.every(t => !t.bracket)) ?? []
  if (crossed.length === 1) return `Yes. The $${crossed[0].sign !== null && !termTex(crossed[0].p).startsWith("-") ? "+" : ""}${termTex(crossed[0].p)}$ became $${crossedTex(crossed[0].p)}$.`
  if (crossed.length === 2) return "Yes. Both of them changed sign when they crossed."
  if (crossed.length > 2) return "Yes. All of them changed sign when they crossed."
  const st = stageOf(cur)
  const flat = same(cur.l, prev.l) && same(cur.r, prev.r)
  const wasOpen = terms(prev).find(t => t.bracket)
  if (wasOpen && st !== "bracket") {
    if (flat) return `Yes. The $${minus(wasOpen.bracket!.out)}$ multiplies both terms.`
    if (st !== "divide") return "Yes. That's two steps in one line."
  }
  // the same thing added to both sides, or taken away from both
  const more = sub(cur.l, prev.l)
  if (Object.keys(more).length && same(more, sub(cur.r, prev.r)) && cur.L.length >= prev.L.length && cur.R.length >= prev.R.length) return "Yes. You did the same to both sides."
  if (st === "divide" && terms(cur).length === 2) return "Yes. Now there's one $x$ term and one number."
  if (flat) return "Yes. That's worked out right."
  return "Yes. That line is right."
}

// ── a wrong line ─────────────────────────────────────────────────────────

export type SlipKind = "sign" | "stay" | "lost" | "twice" | "bracket" | "unlike" | "copy" | "number" | "xterms" | "divide" | "oneside" | "other"
export interface Slip {
  kind: SlipKind
  say: string
  /** where the cursor goes, so one or two keys mend it */
  caret?: number
  /** the next key starts again: the whole line, or only the number after "x =" */
  fresh?: "line" | "value"
  /** pieces to light: a term of the line above, and the same term in the typed line */
  links?: { from: Term; to?: Term }[]
  /** said without naming the place: openone.ts may be able to say which number it is */
  general?: boolean
}
export type Judged =
  /** cannot be read yet, or nothing new: a calm word */
  | { k: "calm"; say: string }
  /** follows from the line above; `done`: x is found */
  | { k: "right"; line: Line; say: string; done: boolean }
  /** `put`: x on its own with a wrong number, which can be put back into the question */
  | { k: "wrong"; line: Line; slip: Slip; put?: number }

/** Every way to pick up to `most` of a list, smallest first. */
function picks<T>(list: T[], most: number): T[][] {
  let out: T[][] = [[]]
  for (const t of list) out = [...out, ...out.filter(s => s.length < most).map(s => [...s, t])]
  return out.filter(s => s.length).sort((a, b) => a.length - b.length)
}
const times = (k: Poly, p: Poly) => scale(p, num(k))
/** The line above with its brackets multiplied out (each new term keeps the bracket's place). */
function opened(q: Line): Term[] {
  return terms(q).flatMap(t => (t.bracket ? t.bracket.inside.map(s => ({ ...t, p: times(P(t.bracket!.out), P(s)), bracket: null })) : [t]))
}

/** The usual slips when x is found from one x term and one number (7x = 21). */
function divideSlip(ax: Term, b: number, v: number, u: string): Slip {
  const a = xs(ax.p), A = numTex(a), B = numTex(b)
  const slip = (say: string, more: Partial<Slip> = {}): Slip => ({ kind: "divide", say, links: [{ from: ax }], fresh: "value", ...more })
  if (near(v, -b / a)) return slip(a < 0 ? "Dividing by a negative number changes the sign." : b < 0 ? "A negative divided by a positive is negative." : "The number is right. Check its sign.", { fresh: undefined })
  if (b !== 0 && near(v, a / b)) return slip(`It's $${B} \\div ${par(A)}$, not $${A} \\div ${par(B)}$.`)
  if (near(v, b)) return slip(`The $${A}$ still multiplies $x$. Divide by it.`)
  if (!near(Math.abs(a), 1) && [b * a, b - a, b + a, b - Math.abs(a), a - b].some(n => near(v, n))) return slip(`The $${A}$ multiplies $x$, so divide by it.`)
  const f = /^(−?\d+(?:\.\d+)?)÷\(?(−?\d+(?:\.\d+)?)\)?$/.exec(u)?.slice(1).map(s => Math.abs(Number(s.replace("−", "-"))))
  if (f && near(f[0], Math.abs(b)) && !near(f[1], Math.abs(a))) return slip(`The $${A}$ multiplies $x$, so divide by $${A}$.`)
  if (f && near(f[1], Math.abs(a)) && !near(f[0], Math.abs(b))) return slip(`The line above has $${B}$. Check that number.`)
  // a wrong number: what the left of 7x = 21 comes to with it
  return /^−?\d+(\.\d+)?$/.test(u) || /^−?\d+÷\d+$/.test(u) ? slip(`$${A} \\times ${par(numTex(v))}$ is $${numTex(a * v)}$, not $${B}$.`) : slip(`Work out $${B} \\div ${par(A)}$ again.`)
}

/** Which slip turned the line above into this one, if it can be told. */
export function findSlip(prev: Line, cur: Line): Slip | null {
  const N = all(cur), D = all(prev)
  const lone = alone(cur, NaN)
  const pt = terms(prev)
  // x on its own: where its number starts, and where the cursor mends its sign (after a minus, so that delete takes it away)
  const num0 = cur.v.startsWith("x=") ? 2 : 0, sign0 = num0 + (cur.v[num0] === "−" ? 1 : 0)
  if (lone) {
    const ax = pt.find(isX), b = pt.find(isNum)
    if (pt.length === 2 && ax && b && ax.side !== b.side) { const d = divideSlip(ax, num(b.p), lone.value, lone.u); return { ...d, caret: d.fresh ? num0 : sign0 } }
  }
  // does the typed line come out as this one would (its sides either way round)? x on its own: is it the same x?
  const hit = (M: Poly) => (lone ? Math.abs(xs(M)) > 1e-9 && near(-num(M) / xs(M), lone.value) : sameOrFlipped(N, M))
  const inCur = (side: SideId, p: Poly) => cur[side].find(t => same(t.p, p))
  /** The cursor on a term's sign (or in front of the term, where no sign is written). */
  const mend = (t: Term | undefined) => (t ? (t.sign !== null ? t.sign + 1 : t.from) : undefined)
  const ts = opened(prev)
  const holds = (side: SideId, x: boolean) => cur[side].some(x ? isX : isSome)
  /** Can this x term (or number) be in the line? It has to be seen there, unless some like terms have been put together. */
  const shows = (side: SideId, c: number, x: boolean, of = ts) => {
    const p: Poly = x ? { x: c } : { "": c }, kind = x ? isX : isSome
    return Math.abs(c) < 1e-9 || terms(cur).filter(kind).length < of.filter(kind).length || !!inCur(side, p) || !!inCur(other(side), scale(p, -1))
  }
  /** The term's kind has left its side, and is all on the other side now. */
  const gathered = (t: Term) => holds(other(t.side), isX(t)) && !holds(t.side, isX(t))

  // terms that crossed the = and kept their sign, or changed sign without crossing (one, or two or three at once)
  let best: { s: Term[]; score: number; stayed: boolean } | null = null
  const still = (t: Term) => !lone && terms(cur).length <= ts.length && !!inCur(t.side, t.p) && ts.filter(o => o.side === t.side && same(o.p, t.p)).length === 1
  for (const s of picks(ts, 3)) {
    if (s.some(still) || !hit(s.reduce((m, t) => add(m, scale(t.p, t.side === "L" ? -2 : 2)), D))) continue
    const seen = s.every(t => inCur(other(t.side), t.p))
    const stayed = !seen && s.every(t => pt.includes(t) && inCur(t.side, scale(t.p, -1)) && !inCur(t.side, t.p))
    // (x on its own shows no other term, so the fewest signs is the likeliest)
    const score = lone ? -s.length : (seen ? 10 : stayed ? 8 : 0) + (s.every(gathered) ? 5 : 0) - s.length
    if (!best || score > best.score) best = { s, score, stayed }
  }
  const kept = (s: Term[], stayed: boolean): Slip => {
    const [t] = s
    if (lone) {
      const sumX = (of: Term[]) => of.reduce((n, o) => n + xs(o.p), 0)
      // the side the x terms end up on: a number on that side crosses, and one on the other stays (null: it could be either,
      // as in 9 − 5x = 2x − 12, where some gather on the left with the bigger number and some on the right with the plus)
      const [l, r] = (["L", "R"] as const).map(side => pt.filter(o => isX(o) && o.side === side)), a = sumX(l), b = sumX(r), home = !r.length ? "L" : !l.length ? "R" : a > b && a >= -b ? "L" : b > a && b >= -a ? "R" : null
      const say = s.length > 1 ? "Check the signs of the terms that crossed over."
        : isX(t) || t.side === home ? `Did the $${termTex(t.p)}$ change its sign when it crossed?`
          : home ? `The $${termTex(t.p)}$ hasn't crossed over, so it keeps its sign.` : `Check the sign of the $${termTex(t.p)}$.`
      return { kind: "sign", say, links: s.map(from => ({ from })), fresh: "line" }
    }
    const links = s.map(from => ({ from, to: stayed ? inCur(from.side, scale(from.p, -1)) : inCur(other(from.side), from.p) }))
    const first = links.filter(l => l.to).sort((a, b) => a.to!.from - b.to!.from)[0]
    const caret = mend(first?.to)
    if (stayed) return { kind: "stay", say: s.length === 1 ? `The $${termTex(t.p)}$ hasn't crossed over, so it keeps its sign.` : "A sign changes only when its term crosses the $=$.", links, caret }
    const say = s.length === 1
      ? `The $${termTex(t.p)}$ crossed over, so it becomes $${crossedTex(t.p)}$.`
      : s.length === 2
        ? `The $${termTex(s[0].p)}$ and $${termTex(s[1].p)}$ crossed over, so both change sign.`
        : "Every term that crosses over changes its sign."
    return { kind: "sign", say, links, caret }
  }
  if (lone) {
    const right = solutionOf(prev)
    if (right !== null && near(lone.value, -right)) return { kind: "sign", say: "The number is right. Check its sign.", caret: sign0 }
    return best && best.s.length < 3 ? kept(best.s, false) : null
  }
  if (best && best.score > 0) return kept(best.s, best.stayed)

  // a bracket multiplied out wrongly
  for (const b of pt.filter(t => t.bracket)) {
    const { out, inside } = b.bracket!
    const k = P(out), o = minus(out)
    const put = (p: Poly) => (b.side === "L" ? add(sub(D, b.p), p) : sub(add(D, b.p), p))
    const products = inside.map(s => times(k, P(s)))
    // the number in front of the bracket put together with the number before it: 1 − 5(x + 4) as −4(x + 4)
    const before = prev[b.side][b.i - 1]
    if (before && isNum(before)) {
      const swallowed = times(add(before.p, k), add(...inside.map(P)))
      if (hit(b.side === "L" ? add(sub(sub(D, b.p), before.p), swallowed) : sub(add(add(D, b.p), before.p), swallowed))) return { kind: "bracket", say: `The $${o}$ belongs to the bracket. Multiply it out first.`, links: [{ from: b }] }
    }
    // (short, and in the student's own numbers: the board keeps room for two lines on a phone)
    const inTex = (i: number) => termTex(P(inside[i]))
    const words = (m: Mistake): string => {
      if (m.kind === "first") return `The $${o}$ multiplies the $${inTex(1)}$ as well.`
      if (m.kind === "add") return `Multiply by the $${o}$, don't add it.`
      if (m.kind !== "sign") return m.say
      const c = num(products[m.at!]) || xs(products[m.at!])
      return `$${o} \\times ${par(inTex(m.at!))}$ is ${c < 0 ? "negative" : "positive"}, so check its sign.`
    }
    const turned = products.findIndex(p => hit(put(sub(b.p, scale(p, 2)))))
    for (const m of expandMistakes(out, inside)) {
      if (polyEq(m.p, b.p) || !hit(put(m.p)) || !shows(b.side, xs(m.p), true) || !shows(b.side, num(m.p), false)) continue
      const to = turned >= 0 ? inCur(b.side, scale(products[turned], -1)) ?? inCur(other(b.side), products[turned]) : inside.slice(1).map(s => inCur(b.side, P(s))).find(Boolean)
      return { kind: "bracket", say: words(m), links: [{ from: b, to }], caret: to ? (turned >= 0 ? mend(to) : to.to) : undefined }
    }
    // its other terms are all there and one product is wrong: − 5x − 4, − 5x − 25
    const left = [...terms(cur)], lost: Term[] = []
    for (const t of ts) { const at = left.findIndex(c => c.side === t.side && same(c.p, t.p)); if (at >= 0) left.splice(at, 1); else lost.push(t) }
    const part = lost.length === 1 ? inside.find(s => same(times(k, P(s)), lost[0].p)) : undefined
    if (part === undefined || left.length !== 1 || left[0].side !== b.side || isX(left[0]) !== isX(lost[0])) continue
    const w = termTex(P(part))
    return { kind: "bracket", say: near(Math.abs(num(left[0].p)), Math.abs(num(P(part)))) && !isX(left[0]) ? `The $${o}$ multiplies the $${w}$ as well.` : `Work out $${o} \\times ${par(w)}$ again.`, links: [{ from: b, to: left[0] }], caret: left[0].to }
  }

  // a term crossed over but is still there too; a term gone altogether
  for (const t of ts) {
    const extra = add(D, scale(t.p, t.side === "L" ? 1 : -1)), gone = add(D, scale(t.p, t.side === "L" ? -1 : 1))
    const stays = inCur(t.side, t.p), came = inCur(other(t.side), scale(t.p, -1))
    if (hit(extra) && stays && came) return { kind: "twice", say: `The $${termTex(t.p)}$ has crossed over, so take it off the ${t.side === "L" ? "left" : "right"} side.`, links: [{ from: t, to: stays }], caret: stays.to }
    const rest = ts.filter(o => o !== t && isX(o) === isX(t))
    if (hit(gone) && !stays && (rest.length !== 1 || shows(rest[0].side, isX(t) ? xs(rest[0].p) : num(rest[0].p), isX(t), rest))) return { kind: "lost", say: `The $${termTex(t.p)}$ is missing from your line.`, links: [{ from: t }] }
  }

  // every term is there, but one number was copied wrongly
  if (pt.length === terms(cur).length && pt.length > 2 && pt.every(t => !t.bracket)) {
    const left = [...terms(cur)], lost: Term[] = []
    for (const t of pt) {
      const at = left.findIndex(c => (c.side === t.side && same(c.p, t.p)) || (c.side !== t.side && same(c.p, scale(t.p, -1))))
      if (at >= 0) left.splice(at, 1); else lost.push(t)
    }
    if (lost.length === 1 && left.length === 1 && isX(lost[0]) === isX(left[0])) {
      // (two terms the same, 3x + 3x for 2x + 3x: the one that stands where the lost one did)
      const to = terms(cur).find(c => c.side === left[0].side && same(c.p, left[0].p) && c.side === lost[0].side && c.i === lost[0].i) ?? left[0]
      return { kind: "copy", say: `The line above has $${termTex(lost[0].p)}$. Check that number.`, links: [{ from: lost[0], to }], caret: isX(to) ? to.to - 1 : to.to }
    }
  }

  // unlike terms put together: 9 − 5x as 4x (or 4)
  const mixed = (side: SideId): { p: Poly; n: Term; x: Term }[] => {
    const n = prev[side].filter(isSome), x = prev[side].filter(isX)
    if (n.length !== 1 || x.length !== 1) return []
    const c = num(n[0].p) + xs(x[0].p)
    return [{ p: { x: c }, n: n[0], x: x[0] }, { p: { "": c }, n: n[0], x: x[0] }]
  }
  for (const s of ["L", "R"] as const) for (const m of mixed(s)) {
    const rest = [prev[other(s)].reduce((p, t) => add(p, t.p), {} as Poly), ...mixed(other(s)).map(o => o.p)]
    if (rest.some(o => hit(s === "L" ? sub(m.p, o) : sub(o, m.p)))) return { kind: "unlike", say: `$${termTex(m.n.p)}$ and $${termTex(m.x.p)}$ aren't like terms, so they stay apart.`, links: [{ from: m.n }, { from: m.x }] }
  }

  // only one of the two sides was divided
  if (pt.length === 2 && terms(cur).length === 2) {
    const ax = pt.find(isX), b = pt.find(isSome)
    if (ax && b && near(Math.abs(xs(N)), Math.abs(xs(ax.p))) && near(Math.abs(num(N)), Math.abs(num(b.p) / xs(ax.p)))) return { kind: "oneside", say: `You divided the $${termTex(b.p)}$. Divide the $${termTex(ax.p)}$ as well.`, links: [{ from: ax }] }
  }

  // one kind of term is right and the other is worked out wrongly
  const nums = pt.filter(isSome), exes = pt.filter(isX)
  const okX = near(Math.abs(xs(N)), Math.abs(xs(D))), okN = near(Math.abs(num(N)), Math.abs(num(D)))
  if (okX && okN) return { kind: "sign", say: "The numbers are right, but a sign is wrong.", general: true }
  const together = (l: Term[]) => l.length > 1 && l.every(t => t.side === l[0].side)
  const only = (l: Term[]) => (l.length === 1 ? l[0] : undefined)
  const light = (l: Term[], to: Term | undefined) => (l.length > 1 ? l.map(from => ({ from, to })) : undefined)
  if (okX && num(N) !== 0) { const to = only(terms(cur).filter(isSome)); return { kind: "number", say: together(nums) ? `Work out $${sumTex(nums)}$ again.` : "The $x$ terms are right. Work out the numbers again.", links: light(nums, to), caret: to?.to, general: !together(nums) } }
  if (okN && xs(N) !== 0) { const to = only(terms(cur).filter(isX)); return { kind: "xterms", say: together(exes) ? `Work out $${sumTex(exes)}$ again.` : "The numbers are right. Work out the $x$ terms again.", links: light(exes, to), caret: to ? to.to - 1 : undefined, general: !together(exes) } }
  return best && best.s.length === 1 ? kept(best.s, false) : null
}

/** A line without the plus signs nobody needs: x = +3 is x = 3. */
const bare = (v: string) => v.replace(/=\+/, "=").replace(/^\+/, "")

/**
 * Judges a typed line against the lines before it (the question first, all of
 * them right).
 */
export function judge(typed: string, lines: Line[]): Judged {
  const cur = readLine(bare(typed))
  if ("bad" in cur) return { k: "calm", say: cur.bad }
  // places in the typed line count the plus signs left out
  const shift = (at: number | undefined) => (at === undefined ? undefined : at + (typed.startsWith("+") ? 1 : 0) + (/=\+/.test(typed) && at > cur.eq ? 1 : 0))
  const prev = lines[lines.length - 1]
  const sol = solutionOf(lines[0])!
  if (cur.v === bare(prev.v)) return { k: "calm", say: "That's the line above. Change one thing in it." }
  if (lines.some(l => bare(l.v) === cur.v)) return { k: "calm", say: "That line is already there. Go on from the last one." }
  const N = all(cur)
  const wrong = (slip: Slip | null, instead: Slip): Slip => { const s = slip ?? instead; return { ...s, caret: shift(s.caret) } }
  const lone = alone(cur, sol)
  if (lone) {
    const c = closeTo(lone.value, sol)
    if (c === "short") return { k: "calm", say: "That's rounded too much. Give $3$ figures, or a fraction." }
    if (c) return lone.left ? { k: "right", line: cur, say: lone.left, done: false } : { k: "right", line: cur, say: "", done: true }
    return { k: "wrong", line: cur, put: lone.value, slip: wrong(findSlip(prev, cur), { kind: "other", say: "Write the line before it, and we'll find the slip.", fresh: "line" }) }
  }
  if (Math.abs(xs(N)) < 1e-9) {
    // no x left: a slip that can be named (2x − 2x where it is 2x + 2x), or x left out
    const slip = findSlip(prev, cur)
    if (!slip && Math.abs(num(N)) < 1e-9) return { k: "calm", say: "Both sides are the same there, so it can't tell us $x$." }
    return { k: "wrong", line: cur, slip: wrong(slip, { kind: "lost", say: "The $x$ has gone from that line. Keep the $x$ terms in it." }) }
  }
  if (near(-num(N) / xs(N), sol)) return { k: "right", line: cur, say: didWhat(prev, cur), done: false }
  return { k: "wrong", line: cur, slip: wrong(findSlip(prev, cur), { kind: "other", say: "That doesn't match. Try one step at a time.", general: true }) }
}

/** Both sides of the question with a number put in for x. */
export function sidesAt(q: Line, v: number): { l: number; r: number } {
  const at = (p: Poly) => xs(p) * v + num(p)
  return { l: at(q.l), r: at(q.r) }
}
