/**
 * What the lessons on vector geometry share (Unit 7): a diagram whose lines are
 * roads, the beat where the student goes along them with a finger while the
 * working writes itself, and an answer typed in terms of the vectors.
 *
 * Colours: each letter has one colour in the picture and in the working (the
 * first is blue, the second pink, a third orange). The way in the hand is
 * yellow, and what it comes to is chalk.
 */

import { type ENode, atom, op, row } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, CHALK, ORANGE, PINK, later, say } from "./scene"
import { type Beat, type Walk, algSame, askAlg, boxNode, look, slipper, stack, typedLine, working } from "./kit"
import { dot } from "./coord-kit"
import { type Board, type MovesSpec, also, beside, drop, field, on, putAway, typing } from "./moves-kit"
import type { ArrowSpec } from "./vec-kit"
import { bold, ends } from "./vec-kit"
import { type Mistake, parsePoly } from "./poly"
import { type Edge, type Leg, type Lin, addL, legsOf as roadsOf, roadRests, sameL, sumOf, timesL } from "./routes"

type Side = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw"
/** A line of the diagram, from a to b. `v`: its vector, when we are told it. `on`: the points on it, in order. */
export interface Line {
  a: string; b: string
  v?: Lin
  /** what is printed beside it, with an arrow head in its middle (`head`: this far along it, 1 for its end) */
  name?: string
  head?: number
  nameAt?: number
  side?: 1 | -1
  /** where its vector is written once it has been found: this far along it, on this side, and its head this far along */
  told?: [number, 1 | -1, number?]
  on?: string[]
}
export interface Fig {
  box: [number, number, number, number]
  at: Record<string, Vec>
  side: Record<string, Side>
  /** points whose names stay on their side (`GPt.keep`) */
  keep?: string[]
  lines: Line[]
  cols: Record<string, string>
  /** a net: lines without a name are quiet, in their letter's colour, and points without a side aren't named */
  net?: boolean
}
/** Lines whose vector has been found since: { PQ: { q: 1, p: −1 } }. */
export type Known = Record<string, Lin>

export const COLS = [BLUE, PINK, ORANGE]
/** The letters' colours: the first is blue, the second pink. */
export const colsOf = (s: string): Record<string, string> => Object.fromEntries([...s].map((c, i) => [c, COLS[i]]))
const GREY = "#888780"

// ── how it is written ────────────────────────────────────────────────────

/** A number as a simple fraction: [5, 6]. */
const fracOf = (c: number): [number, number] => { for (let n = 1; n <= 24; n++) if (Math.abs(c * n - Math.round(c * n)) < 1e-6) return [Math.round(c * n), n]; return [c, 1] }
const coef = (c: number) => { const [t, b] = fracOf(c); return b === 1 ? (t === 1 ? "" : String(t)) : `\\tfrac{${t}}{${b}}` }
/** The way, road by road. Two parts of one line, one after the other, are one step: OR and RQ make OQ. */
const legsOf = (R: { edges: Edge[] }, path: string[]): Leg[] => {
  const out: Leg[] = []
  for (const l of roadsOf(R, path)) {
    const p = out[out.length - 1]
    if (p && p.e.line && p.e.line === l.e.line && p.back === l.back) out[out.length - 1] = { ...p, b: l.b, f: p.f + l.f }
    else out.push(l)
  }
  return out
}
/** 4p + ½q, as the paper writes it. */
export const linTex = (v: Lin): string => Object.entries(v).map(([k, c], i) => `${c < 0 ? "-" : i ? "+" : ""}${coef(Math.abs(c))}${bold(k)}`).join("") || "0"
/** The same with its pieces apart, each in its letter's colour (`${id}0`, `${id}1`; the signs `${id}s1`). */
export const linNode = (id: string, v: Lin, cols: Record<string, string>): ENode =>
  row(Object.entries(v).flatMap(([k, c], i) => [...(i || c < 0 ? [op(`${id}s${i}`, c < 0 ? "-" : "+", i ? {} : { col: cols[k] })] : []), atom(`${id}${i}`, `${coef(Math.abs(c))}${bold(k)}`, { col: cols[k], glue: !i && c < 0 })]))
const only = (v: Lin) => { const k = Object.keys(v); return k.length === 1 ? k[0] : null }
/** The colour of a road: its letter's, or chalk when its vector has more than one. */
export const legCol = (l: Pick<Leg, "v">, cols: Record<string, string>) => { const k = only(l.v); return k ? cols[k] ?? CHALK : CHALK }
/** What a road comes to, by itself: −p, ⅔q, ½(q − p). */
export const legTex = (l: Leg): string => { const k = only(l.v); if (k) return linTex(timesL(l.f, l.v)); const a = Math.abs(l.f); return l.f === 1 ? linTex(l.v) : `${l.f < 0 ? "-" : ""}${coef(a)}(${linTex(l.v)})` }
/** The way in letters: PO + OQ. */
export const wayNode = (legs: Leg[], cols: Record<string, string>, id = "wa"): ENode => row(legs.flatMap((l, i) => [...(i ? [op(`${id}p${i}`, "+")] : []), atom(`${id}${i}`, ends(l.a + l.b), { col: legCol(l, cols) })]))
/** The way in vectors: −p + q. */
export const termNode = (legs: Leg[], cols: Record<string, string>, id = "wt"): ENode => row(legs.flatMap((l, i): ENode[] => {
  const t = legTex(l), neg = t.startsWith("-"), col = legCol(l, cols)
  return [...(i || neg ? [op(`${id}s${i}`, neg ? "-" : "+", i ? {} : { col })] : []), atom(`${id}${i}`, neg ? t.slice(1) : t, { col, glue: !i && neg })]
}))

// ── the diagram ──────────────────────────────────────────────────────────

const dist = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** A length as a simple fraction (a point one third along is exactly one third). */
const simple = (x: number) => { for (let d = 1; d <= 12; d++) if (Math.abs(x * d - Math.round(x * d)) < 0.01) return Math.round(x * d) / d; return x }
export const edgesOf = (F: Fig, know: Known = {}): Edge[] => F.lines.flatMap(l => {
  const stops = [l.a, ...(l.on ?? []), l.b], all = dist(F.at[l.a], F.at[l.b]), v = know[l.a + l.b] ?? l.v
  return stops.slice(1).map((b, i): Edge => ({ a: stops[i], b, v, line: l.a + l.b, k: simple(dist(F.at[stops[i]], F.at[b]) / all), name: stops.length === 2 ? l.name : undefined, side: l.side ?? outer(F, l.a, l.b) }))
})
/** The side of a line that is away from the middle of the diagram. */
export const outer = (F: Fig, a: string, b: string): 1 | -1 => {
  const ps = Object.values(F.at), m: Vec = [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length], [p, q] = [F.at[a], F.at[b]]
  return (q[0] - p[0]) * (m[1] - p[1]) - (q[1] - p[1]) * (m[0] - p[0]) > 0 ? -1 : 1
}
export interface MapOpts {
  know?: Known
  /** lines found since have their vector written beside them, as the student would on the paper */
  tell?: boolean
  /** the lines a finger may go along, when they are not only the known ones */
  open?: Known
  /** it is drawn line by line as it opens */
  draw?: boolean
  /** lines to look at, and lines left out */
  lit?: string[]
  hide?: string[]
  /** only these points (else all of them) */
  pts?: string[]
  road?: { from?: string; want?: string[]; path?: string[]; open?: boolean }
  arrows?: ArrowSpec[]
  more?: Omit<MovesSpec, "arrows" | "road">
}
/** One line of the diagram, as an arrow with its head in the middle, or a plain line. */
export const lineOf = (F: Fig, l: Line, o: Partial<ArrowSpec> = {}): ArrowSpec => ({
  id: l.a + l.b, a: F.at[l.a], b: F.at[l.b], side: l.side ?? outer(F, l.a, l.b),
  ...(l.name ? { mid: l.head === 1 ? false : l.head ?? true, texAt: l.nameAt, tex: l.name, col: l.v ? legCol({ v: l.v }, F.cols) : CHALK, w: 3 } : F.net && l.v ? { plain: true, col: legCol({ v: l.v }, F.cols), w: 2, op: 0.4 } : { plain: true, col: GREY, w: 2.2 }), ...o,
})
/** A line whose vector was found since: it is written beside it, with its head clear of the points on it. */
const found = (l: Line, o: MapOpts): Line => { const v = o.tell && !l.name ? o.know?.[l.a + l.b] : undefined; return v ? { ...l, v, name: linTex(v), head: l.on?.length ? 0.27 : 0.5, ...(l.told ? { nameAt: l.told[0], side: l.told[1], ...(l.told[2] ? { head: l.told[2] } : {}) } : {}) } : l }
export const chart = (F: Fig) => (o: MapOpts = {}): Board => S => {
  const [x0, x1, y0, y1] = F.box, shown = F.lines.filter(l => !o.hide?.includes(l.a + l.b))
  field(x0, x1, y0, y1)({
    ...o.more,
    arrows: [...shown.map((l, i) => lineOf(F, found(l, o), { lit: o.lit?.includes(l.a + l.b), ...(o.draw ? { at: 0.3 + i * (F.net ? 0.07 : 0.35), dur: F.net ? 0.6 : 0.9 } : { at: 0, dur: 0.01 }) })), ...(o.arrows ?? [])],
    ...(o.road ? { road: { at: F.at, edges: edgesOf(F, o.open ?? o.know), ...o.road } } : {}),
  }, { bare: "figure", pts: Object.keys(F.at).filter(n => F.side[n] && (!o.pts || o.pts.includes(n))).map(n => ({ ...dot(n, F.at[n][0], F.at[n][1], { tex: n, side: F.side[n], at: o.draw ? 0.1 : -9 }), ...(F.keep?.includes(n) ? { keep: true } : {}) })) })(S)
}
/** An arrow from one point of it to another. */
export const go = (F: Fig, a: string, b: string, o: Partial<ArrowSpec> = {}): ArrowSpec => ({ id: `go${a}${b}`, a: F.at[a], b: F.at[b], col: CHALK, w: 3.6, side: outer(F, a, b), ...o })

// ── going along it ───────────────────────────────────────────────────────

const SAVED = "way:"
/** The way the student took here, or the one we would take. */
export const wayOf = (S: Scene, key: string, or: string[]): string[] => (S.saved[SAVED + key] as string[] | undefined) ?? or
/** The way they have gone so far, in letters and then in vectors. `one`: only the letters. */
export function liveWork(S: Scene, F: Fig, name: string, o: { know?: Known; path?: string[]; one?: boolean } = {}): ENode {
  const R = S.moves?.road, path = o.path ?? R?.path ?? (S.saved[SAVED + "now"] as string[] | undefined) ?? [], legs = legsOf({ edges: edgesOf(F, o.know) }, path), lead = atom("wl", ends(name))
  if (!legs.length) return row([lead, op("wk0", "=")])
  return working([wayNode(legs, F.cols), ...(o.one ? [] : [termNode(legs, F.cols)])], lead)
}
/** Each road of the way becomes an arrow the way it was taken, and then what it comes to is drawn, straight from start to end. */
export function layWay(S: Scene, F: Fig, path: string[], o: { know?: Known; name?: string; total?: boolean; wait?: number; /** only the arrow it comes to */ one?: boolean } = {}) {
  const legs = legsOf({ edges: edgesOf(F, o.know) }, path)
  if (o.one) { later(S, 0.35, S2 => putAway(S2, "road")); also(S, { arrows: [go(F, path[0], path[path.length - 1], { at: 1, dur: 1.4 })] }); return }
  for (const [i, l] of legs.entries()) {
    const line = S.moves?.arrows.find(q => q.id === l.e.line), all = Math.abs(Math.abs(l.f) - 1) < 1e-6
    // (a line's own name makes way for what this part of it comes to)
    if (line?.tex && all && !l.back) continue
    if (line?.tex) { if (all) drop(S, line.id); else line.tex = undefined }
    const col = legCol(l, F.cols)
    also(S, { arrows: [{ id: `lay${i}`, a: F.at[l.a], b: F.at[l.b], tex: legTex(l), col, w: 3.4, side: outer(F, l.a, l.b), dur: 0.5 }] })
  }
  later(S, 0.35, S2 => putAway(S2, "road"))
  if (o.total !== false) also(S, { arrows: [go(F, path[0], path[path.length - 1], { ...(o.name ? { tex: o.name } : {}), at: o.wait ?? 1, dur: 1.4 })] })
}

/**
 * The student goes along the roads from one point to another. Any way that gets
 * there is right. The working is written as they go.
 */
export function trace(id: string, text: string, F: Fig, o: {
  /** its two ends: "PQ" */
  name: string
  want: string[]
  know?: Known
  key?: string
  /** said when they try a road that nobody has given us (by its two points, either way round) */
  shut?: Record<string, string>
  /** a way that gets there but is not the one for this beat */
  check?: (S: Scene, path: string[]) => string | null
  then?: (S: Scene, path: string[]) => void
  walk?: Walk
  wait?: number
  map?: MapOpts
  /** the working only names the roads */
  one?: boolean
  /** nothing but the picture */
  bare?: boolean
  eq?: number
}): Beat {
  const [a, b] = [o.name[0], o.name[1]]
  return {
    id, say: text,
    enter: S => {
      beside(chart(F)({ know: o.know, ...o.map, road: { from: a, want: o.want } }), o.eq ?? (o.one ? 1.8 : 3.4))(S)
      if (!o.bare) S.eqFn = S2 => liveWork(S2, F, o.name, { know: o.know, one: o.one })
      const R = S.moves!.road!, slip = slipper(o.walk)
      delete S.saved[SAVED + "now"]
      R.onShut = (S2, e) => { if (!S2.got.has("moved")) slip(S2, o.shut?.[e.a + e.b] ?? o.shut?.[e.b + e.a] ?? `Nobody has told us $${ends(e.a + e.b)}$ yet. Go along the lines whose vectors we know.`) }
      R.onMove = (S2, done) => {
        if (S2.got.has("moved")) return
        if (!done) { if (S2.note) S2.note = null; return }
        const at = R.path[R.path.length - 1]
        if (at !== b) { if (R.path.length > 1) say(S2, `Keep going until you reach $${b}$.`, "calm", 3.4); return }
        const bad = o.check?.(S2, R.path)
        if (bad) { slip(S2, bad); return }
        S2.got.add("moved")
        R.open = false
        S2.saved[SAVED + "now"] = [...R.path]
        if (o.key) S2.saved[SAVED + o.key] = [...R.path]
        const settle = (S3: Scene) => {
          const Q = S3.moves?.road
          if (Q && !roadRests(S3, Q)) { later(S3, 0.08, settle); return }
          S3.note = null; S3.flashGood = 1; S3.touched = "graph"; S3.got.add("traced")
          if (o.then) o.then(S3, R.path); else layWay(S3, F, R.path, { know: o.know, one: o.one })
        }
        settle(S2)
      }
      look(S, o.bare ? [] : ["eq"])
    },
    done: S => S.got.has("traced"),
    advanceAfter: o.wait ?? 4600,
    walk: o.walk,
  }
}

/**
 * A point the diagram doesn't show yet: the student taps the place on its line
 * where it goes. What is said about a wrong place is about where they tapped.
 */
export function mark(id: string, text: string, F: Fig, o: {
  /** the point, and the line it is on */
  n: string
  on: [string, string]
  map?: MapOpts
  /** they tapped the line too near its beginning, or too near its end */
  early: string
  late: string
  then?: (S: Scene) => void
  walk?: Walk
  wait?: number
}): Beat {
  const goal = F.at[o.n], a = F.at[o.on[0]], b = F.at[o.on[1]], d: Vec = [b[0] - a[0], b[1] - a[1]], l2 = d[0] ** 2 + d[1] ** 2
  const along = (p: Vec) => ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / l2
  return {
    id, say: text,
    enter: S => {
      on(chart(F)(o.map ?? {}))(S)
      const G = S.graph!, slip = slipper(o.walk)
      G.tap = "grid"; G.snap = [0.1, 0.1]; G.want = [`${goal[0]},${goal[1]}`]
      S.onGraph = (S2, h) => {
        if (h.x === undefined || h.y === undefined || S2.got.has("moved")) return
        const p: Vec = [h.x, h.y], t = along(p), off = dist(p, [a[0] + d[0] * t, a[1] + d[1] * t])
        if (off > 0.9 || t < -0.05 || t > 1.05) { slip(S2, `$${o.n}$ is on the line $${o.on.join("")}$. Tap a place on that line.`); return }
        // (a finger is not a ruler: near enough is right, and the point goes exactly where it belongs)
        if (Math.abs(t - along(goal)) > 0.085) { slip(S2, t < along(goal) ? o.early : o.late); return }
        S2.got.add("moved"); S2.note = null; S2.flashGood = 0.8; S2.touched = "graph"
        G.tap = null
        G.pts.push({ ...dot(o.n, goal[0], goal[1], { tex: o.n, side: F.side[o.n] }), t0: S2.time })
        later(S2, 0.3, S3 => { S3.got.add("marked"); o.then?.(S3) })
      }
      look(S, [])
    },
    done: S => S.got.has("marked"),
    advanceAfter: o.wait ?? 3400,
    walk: o.walk,
  }
}

// ── an answer in terms of the vectors ────────────────────────────────────

/** As it is typed: 1÷6q−1÷2p (what is positive first, so it need not begin with a minus). */
export const typedLin = (v: Lin): string => {
  const one = (c: number) => { const [t, b] = fracOf(Math.abs(c)); return b > 1 ? `${t}÷${b}` : t === 1 ? "" : String(t) }
  return Object.entries(v).sort((a, b) => Math.sign(b[1]) - Math.sign(a[1])).map(([k, c], i) => `${c < 0 ? "−" : i ? "+" : ""}${one(c)}${k}`).join("")
}
/** ½(p + q): one number in front of a bracket with nothing left to put together. */
const oneBracket = (t: string, n: number) => { const m = /^−?\(?[\d÷]*\)?\(([^()÷]+)\)$/.exec(t); return !!m && m[1].split(/(?=[+−])/).length <= n }

/** What a typed vector says went wrong, in the student's own letters. */
export function vecNote(t: string, v: Lin, name: string): string | undefined {
  const u = parsePoly(t) as Lin | null
  if (!u) return undefined
  const [a, b] = [name[0], name[1]], ks = Object.keys(v)
  if (u[""] !== undefined) return "Every part of the answer needs a vector's letter after it."
  if (sameL(u, timesL(-1, v))) return `That takes you from $${b}$ to $${a}$. We want to go from $${a}$ to $${b}$.`
  const off = [...new Set([...ks, ...Object.keys(u)])].filter(k => Math.abs((u[k] ?? 0) - (v[k] ?? 0)) > 1e-6)
  if (off.length !== 1) return undefined
  const k = off[0], x = u[k] ?? 0, m = `$${bold(k)}$`, rest = ks.filter(q => q !== k), ok = rest.length ? `The $${rest.map(bold).join("$ and $")}$ part is right. ` : ""
  if (!v[k]) return `There shouldn't be any ${m} left. Look at the ${m} parts again.`
  if (!x) return `${ok}You also go along some ${m}.`
  if (Math.abs(x + v[k]) < 1e-6) return `${ok}Check the sign of ${m}. Did you go along the arrow, or against it?`
  return `${ok}Check how much of ${m} there is.`
}
export interface LinOpts {
  v: Lin
  /** its two ends: "PQ" */
  name: string
  /** the letters on the keys */
  vars: string[]
  F: Fig
  map?: MapOpts
  /** the lines of working over the answer (left out: the way the student took, in letters and in vectors) */
  work?: (S: Scene) => ENode[]
  /** the way to show when they have not gone along one here */
  path?: string[]
  key?: string
  know?: Known
  /** they may go along the roads with a finger while they work it out: only the letters are written for them */
  scratch?: boolean
  slips?: { v: Lin; say: string }[]
  miss?: string
  walk: Walk
  then?: (S: Scene) => void
  wait?: number
}
/** A vector, typed in terms of the letters. Any form that is finished is right: ½p + ½q or ½(p + q). */
export function askLin(id: string, text: string, o: LinOpts): Beat {
  const F = o.F, [from, to] = o.name
  // (for rough work every line is open, except the one that would go straight there)
  const free: Known = o.scratch ? { ...Object.fromEntries(F.lines.filter(l => !l.v && !([l.a, ...(l.on ?? []), l.b].includes(from) && [l.a, ...(l.on ?? []), l.b].includes(to))).map(l => [l.a + l.b, {}])), ...o.know } : o.know ?? {}
  const target = typedLin(o.v), n = Object.keys(o.v).length, mistakes: Mistake[] = (o.slips ?? []).map(s => ({ p: s.v, say: s.say }))
  const board = typing(chart(F)({ know: o.know, ...o.map, ...(o.scratch ? { road: { from }, open: free } : {}) }))
  const b = askAlg(id, text, board, {
    target, typed: target, vars: o.vars, algOps: ["÷"], under: { number: true }, mistakes, walk: o.walk, wait: o.wait,
    notes: t => vecNote(t, o.v, o.name) ?? o.miss ?? `Go along the lines from $${o.name[0]}$ to $${o.name[1]}$, and add up what you pass.`,
    then: o.then,
  })
  return {
    ...b,
    enter: S => {
      b.enter(S)
      const inp = S.input!, was = inp.check!
      inp.bold = true
      // ½(p + q) is as simple as ½p + ½q
      inp.check = (S2, i) => (oneBracket(i.value, n) && algSame(i.value, target) ? { v: "right" } : was(S2, i))
      S.eqFn = S2 => {
        const lead = atom("wl", ends(o.name)), mine = S2.algLines.map((t, i) => typedLine(t, `al${i}`, true)), box = boxNode(S2)
        if (o.scratch) {
          const legs = legsOf({ edges: edgesOf(F, free) }, S2.moves?.road?.path ?? [])
          return working([...(legs.length ? [wayNode(legs, F.cols)] : []), ...mine, box], lead)
        }
        const path = wayOf(S2, o.key ?? "now", o.path ?? []), legs = legsOf({ edges: edgesOf(F, o.know) }, path)
        const rows = o.work ? o.work(S2) : legs.length ? [wayNode(legs, F.cols), termNode(legs, F.cols)] : []
        return working([...rows, ...mine, box], lead)
      }
    },
  }
}

export { addL, legsOf, sameL, stack, sumOf, timesL }
export type { Leg, Lin }
