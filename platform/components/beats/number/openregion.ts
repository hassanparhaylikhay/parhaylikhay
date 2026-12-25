/**
 * "Write down the inequalities that define the region" on the open board,
 * beside the grid.
 *
 * The student writes one inequality for each edge, in any order and in any
 * form that says the same (x + y ≥ 2 for y ≥ 2 − x). Each is read as a side
 * of a line: which edge it is, which side of it, and whether the edge itself
 * is in. An edge that is done turns green on the grid. A wrong side is
 * shaded, so the student sees the region outside it; a line that is no edge
 * is drawn, so they see where it goes. An edge's equation on its own is right
 * so far: it needs its sign.
 */

import { type Env, letters, parse, small, tex, value } from "./openmath"
import { readLine } from "./openeq"
import type { Hint, Judged, Kind, Span } from "./openkind"
import type { Part } from "./openwords"
import { asHint } from "./openfunc"
import { later, type Scene, BLUE, GREEN, PINK } from "./scene"
import type { GArea } from "./graph"
import type { Vec } from "../geometry"
import { dropLines, nm } from "./coord-kit"

/** The side of a line where a·x + b·y + c is more than 0. */
type Cut = [number, number, number]
export interface Edge {
  /** its inequality, as it would be typed: "y≥2x+1" */
  v: string
  /** its line on the grid */
  line: string
  /** what a student who is stuck is asked about its equation (left out when the question gives it) */
  parts?: Part[]
}
export interface RegionQ {
  edges: Edge[]
  /** the inequality the question gives */
  given?: string
  /** a point in the region, and what the region is called: "$R$", "the triangle" */
  at: Vec
  region: string
  /** how the student knows which lines are in, where they aren't drawn that way */
  strict?: string
  end: string
  /** the finished picture */
  drawn?: (S: Scene) => void
}

type Rel = "<" | ">" | "≤" | "≥" | "="
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))
const on = (c: Cut, p: Vec) => c[0] * p[0] + c[1] * p[1] + c[2]
interface Half { rel: Rel; cut: Cut; at: number }

/** One side of a sign and the other, as a line of the plane (null: it isn't one, or it can't be read). */
function cutOf(l: string, r: string): Cut | null {
  const q = readLine(`${l}=${r}`)
  if ("bad" in q || q.parts.length !== 1) return null
  const { l: L, r: R } = q.parts[0]
  if ([...letters(L), ...letters(R)].some(u => u !== "x" && u !== "y")) return null
  const f = (x: number, y: number) => { const e: Env = { x, y }; return value(L, e) - value(R, e) }
  const c = f(0, 0), a = f(1, 0) - c, b = f(0, 1) - c
  if (![a, b, c].every(Number.isFinite) || !near(f(2, 3), 2 * a + 3 * b + c) || (near(a, 0) && near(b, 0))) return null
  return [a, b, c]
}
/** A line of the student's, a sign at a time (two in 0 ≤ x ≤ 4). */
function halvesOf(v: string): Half[] | null {
  const at = [...v].flatMap((c, i) => (/[<>≤≥=]/.test(c) ? [i] : [])), ends = [-1, ...at, v.length], out: Half[] = []
  for (const [n, i] of at.entries()) {
    const c = cutOf(v.slice(ends[n] + 1, i), v.slice(i + 1, ends[n + 2])), rel = v[i] as Rel
    if (!c) return null
    out.push({ rel, at: i, cut: rel === "<" || rel === "≤" ? [-c[0], -c[1], -c[2]] : c })
  }
  return out
}
/** Is it the same line? 1: the same side of it too, −1: the other side, 0: another line. */
function sideOf(a: Cut, b: Cut): 1 | -1 | 0 {
  const i = Math.abs(b[0]) > 1e-9 ? 0 : 1, k = a[i] / b[i]
  return Math.abs(k) > 1e-9 && [0, 1, 2].every(j => near(a[j], k * b[j])) ? (k > 0 ? 1 : -1) : 0
}
const drawnAs = (v: string) => v.split(/([<>≤≥=])/).map(p => (p === "≤" ? " \\le " : p === "≥" ? " \\ge " : /^[<>=]$/.test(p) ? ` ${p} ` : small(tex(parse(p)!)))).join("")

/** Only this line of the grid glows (null: none of them). */
const glow = (S: Scene, id: string | null) => { for (const l of S.graph?.lines ?? []) l.glow = l.id === id }
const dropArea = (S: Scene, id: string) => {
  const G = S.graph, a = G?.areas.find(q => q.id === id)
  if (!G || !a) return
  G.going.push({ t: S.time, pts: [], lines: [], tris: [], areas: [a], reads: [], spans: [] })
  G.areas = G.areas.filter(q => q !== a)
}
const clear = (S: Scene) => { dropLines(S, "mine"); dropArea(S, "mine") }
/** The side the student wrote, in blue for a while. */
function shadeMine(S: Scene, cut: Cut) {
  const G = S.graph
  if (!G) return
  clear(S)
  const a: GArea = { id: "mine", pts: [], cut: [cut], col: BLUE, op: 0.22, edge: false, t0: S.time }
  G.areas.push(a)
  later(S, 9, S2 => { if (S2.graph?.areas.includes(a)) dropArea(S2, "mine") })
}
/** A line that is no edge, dashed for a while. */
function drawMine(S: Scene, [a, b, c]: Cut) {
  const G = S.graph
  if (!G) return
  clear(S)
  const pts: Vec[] = near(b, 0) ? [[-c / a, 0], [-c / a, 1]] : [[0, -c / b], [1, -(a + c) / b]]
  const l = { id: "mine", pts, ext: true, col: "#888780", dash: true, t0: S.time, dur: 0.9 }
  G.lines.push(l)
  later(S, 9, S2 => { if (S2.graph?.lines.includes(l)) dropLines(S2, "mine") })
}

export function regionKind(Q: RegionQ): Kind {
  const E = Q.edges.map(e => { const h = halvesOf(e.v)![0]; return { ...e, cut: h.cut, solid: h.rel === "≤" || h.rel === "≥", rel: h.rel, tex: drawnAs(e.v), eq: drawnAs(e.v.replace(/[<>≤≥]/, "=")) } })
  type E1 = (typeof E)[number]
  const G0 = Q.given ? halvesOf(Q.given)![0].cut : null, at = `$(${nm(Q.at[0])}, ${nm(Q.at[1])})$`, n = E.length
  /** The edges already written, with the right sign. */
  const foundIn = (lines: string[]) => new Set(lines.flatMap(v => (halvesOf(v) ?? []).flatMap(h => (h.rel === "=" ? [] : E.filter(e => sideOf(h.cut, e.cut) === 1 && e.solid === (h.rel === "≤" || h.rel === "≥"))))))
  /** The edge whose equation is on the last line, still without its sign. */
  const waiting = (lines: string[], got = foundIn(lines)) => { const h = halvesOf(lines[lines.length - 1] ?? "")?.[0]; return h?.rel === "=" ? E.find(e => sideOf(h.cut, e.cut) !== 0 && !got.has(e)) : undefined }
  const slope = ([a, b, c]: Cut) => (near(b, 0) ? null : { m: -a / b, c: -c / b })
  const kindOf = ([a, b]: Cut) => (near(b, 0) ? "up" : near(a, 0) ? "flat" : "slope")
  const wrong = (say: string, kind: string, what: string, show?: (S: Scene) => void, caret?: number, fresh?: Span): Judged =>
    ({ k: "wrong", slip: { kind, what, say, caret, fresh }, show: show && ((S, then) => { show(S); then(S) }) })

  /** What is different about a line that is no edge. */
  const lost = (cut: Cut, left: E1[]): string => {
    const me = slope(cut), k = kindOf(cut), same = left.filter(e => kindOf(e.cut) === k)
    if (k !== "slope") {
      const t = left.find(e => near(k === "up" ? (slope(e.cut)?.c ?? NaN) : -e.cut[2] / (e.cut[0] || NaN), k === "up" ? -cut[2] / cut[0] : me!.c) && kindOf(e.cut) === (k === "up" ? "flat" : "up"))
      if (t) return k === "up" ? "That line is upright. This edge is flat, so it uses $y$." : "That line is flat. This edge is upright, so it uses $x$."
      const e = same[0], mine = k === "up" ? `x = ${nm(-cut[2] / cut[0])}` : `y = ${nm(me!.c)}`
      return e ? `There's no edge at $${mine}$. Read the ${k === "up" ? "upright" : "flat"} line again.` : `There's no edge at $${mine}$. It's drawn on the grid.`
    }
    for (const e of same) {
      const w = slope(e.cut)!
      if (near(me!.m, w.m)) return "Right gradient. Check where it crosses the $y$-axis."
      if (near(me!.c, w.c) && near(me!.m, -w.m)) return `Check the sign. That edge goes ${w.m < 0 ? "down" : "up"}.`
      if (near(me!.c, w.c) && near(me!.m, 1 / w.m)) return "That gradient is the run over the rise. The rise goes on top."
      if (near(me!.c, w.c)) return "Only the gradient is wrong. Check it again."
    }
    return "That line isn't an edge. It's drawn on the grid."
  }

  const judge = (raw: string, lines: string[]): Judged => {
    const v = raw.replace(/([<>≤≥=])\+/g, "$1").replace(/^\+/, ""), hs = halvesOf(v)
    if (!/[<>≤≥=]/.test(v)) return { k: "calm", say: "Write one side, a sign, then the other side." }
    if (!hs || !hs.length) return { k: "calm", say: "Use only $x$, $y$ and numbers, with one sign." }
    const got = foundIn(lines), left = E.filter(e => !got.has(e)), fresh: E1[] = []
    let extra = 0
    for (const h of hs) {
      const e = E.find(q => sideOf(h.cut, q.cut) !== 0), s = e ? sideOf(h.cut, e.cut) : 0, sign: Span = [h.at, h.at + 1]
      if (G0 && sideOf(h.cut, G0) !== 0) return { k: "calm", say: `The question gives that one. Write the other ${n === 2 ? "two" : "ones"}.` }
      if (!e) {
        // true all over the region and touching it, like x ≥ 0 beside a corner on the axis: allowed, and not needed
        if (h.rel !== "=" && on(h.cut, Q.at) > 0 && hs.length > 1) { extra++; continue }
        return wrong(lost(h.cut, left), "edge", "the equation of an edge", S => drawMine(S, h.cut))
      }
      if (h.rel === "=") {
        if (got.has(e)) return { k: "calm", say: "You have that edge already. Look for another one." }
        return { k: "right", v, done: false, say: "Yes, that's an edge. Now write it with its sign." }
      }
      if (s < 0) return wrong(`${at} is in ${Q.region}, and it doesn't fit that.`, "side", "which side of a line", S => shadeMine(S, h.cut), h.at + 1, sign)
      if (e.solid !== (h.rel === "≤" || h.rel === "≥")) return wrong(Q.strict ?? (e.solid ? "That line is solid, so points on it count." : "That line is broken, so points on it don't count."), "strict", "solid and broken lines", S => { clear(S); glow(S, e.line) }, h.at + 1, sign)
      if (!got.has(e)) fresh.push(e)
    }
    if (!fresh.length) return { k: "calm", say: extra ? "That's true, but it isn't an edge of the region." : "You have that one already. Look for another edge." }
    const more = left.length - fresh.length
    return more ? { k: "right", v, done: false, say: more === 1 ? "Yes. There's one more edge." : `Yes. There are ${more === 2 ? "two" : more} more edges.` } : { k: "right", v, done: true, say: Q.end }
  }

  const hintOf = (lines: string[]): Hint | null => {
    const got = foundIn(lines), wait = waiting(lines, got), e = wait ?? E.find(q => !got.has(q))
    if (!e) return null
    const up = kindOf(e.cut) === "up", more = up ? e.cut[0] > 0 : e.cut[1] > 0, u = up ? "x" : "y", lit = (S: Scene) => { clear(S); glow(S, e.line) }
    const ways = up ? ["Right of it", "Left of it"] : ["Above it", "Below it"], right = more ? ways[0] : ways[1], other = more ? ways[1] : ways[0]
    const parts: Part[] = [
      ...(wait ? [] : e.parts ?? []).map(p => ({ ...p, show: p.show ?? lit })),
      { say: `Look at the line $${e.eq}$. Where is ${Q.region}?`, right, wrong: [{ t: other, say: `${at} is in ${Q.region}. Look at where that is.` }], yes: `Yes, so $${u}$ is ${more ? "more" : "less"}.`, show: lit },
      ...(Q.strict ? [] : [{ say: "Is that line solid or broken?", right: e.solid ? "Solid" : "Broken", wrong: [{ t: e.solid ? "Broken" : "Solid", say: "Look at it again on the grid." }], yes: e.solid ? "Yes, so points on it are included." : "Yes, so points on it are left out.", show: lit }]),
    ]
    return asHint(parts, "Now write it as an inequality.")
  }

  return {
    first: [], rels: "<>≤≥=", two: true, vars: ["x", "y"], cols: { x: BLUE, y: PINK }, model: E.map(e => e.v),
    keys: [["7", "8", "9", "x", "y", "<", ">", "="], ["4", "5", "6", "+", "−", "≤", "≥", "÷"], ["1", "2", "3", "0", ".", "back", "go"]],
    longest: ["That line isn't an edge. It's drawn on the grid."],
    judge, hintOf, begin: () => null, noWork: () => false,
    answers: lines => lines.flatMap((v, i) => (v.includes("=") ? [] : [i])),
    kept: (S, lines) => {
      clear(S)
      glow(S, null)
      const got = foundIn(lines)
      for (const l of S.graph?.lines ?? []) if ([...got].some(e => e.line === l.id)) l.col = GREEN
    },
    prove: (S, end) => { clear(S); glow(S, null); Q.drawn?.(S); later(S, Q.drawn ? 2.2 : 0.2, end) },
  }
}
