/**
 * Comparing two sets of numbers (Unit 9). Two players stand one over the other
 * on one scale, a dot for each match, so the student sees who usually scores
 * more, and whose scores are closer together, before there is a number for it.
 * One dot can be pulled away from the others, or all of them moved at once.
 * And the pictures of what can't be said: two groups of different sizes, a
 * dot that can stand anywhere in its group, and a scale that doesn't start at 0.
 */

import type { Vec } from "../geometry"
import { type Beat, look } from "./kit"
import { type Scene, BLUE, CHALK, ORANGE, PINK, YELLOW, isCompact } from "./scene"
import { type PBox, type PDot, type PGrip, type PLab, type PLine, type PeopleSpec, people, stackUp } from "./people"
import { dtable, pic, slipper, speak, still } from "./stat-kit"

const QUIETER = "#b9b6ad"

// ── two rows of dots on one scale ────────────────────────────────────────

export interface Player { id: string; name: string; vals: number[]; col?: string }
export interface RowO {
  /** ringed: which of the dots, in order */
  lit?: number[]
  /** the middle dot is orange, with this under it */
  mid?: string | true
  /** an arrow from the lowest to the highest, with this over it */
  span?: string | true
  /** the middle half, with this under it */
  half?: string
  dim?: boolean
}
const LO = 0, HI = 90, UNIT = 5, R = 0.44, SLOT = 5.5
const X = (v: number) => (v - LO) / UNIT
export const middle = (P: Player) => (P.vals.length - 1) / 2
export const rangeOf = (P: Player) => Math.max(...P.vals) - Math.min(...P.vals)
/** The quartiles of seven numbers in order: the second and the sixth. */
const quart = (P: Player): Vec => [P.vals[1], P.vals[5]]

/** The players' matches, the first player at the top. */
export const matches = (Ps: Player[], os: RowO[] = [], more: Partial<PeopleSpec> & { grip?: PGrip; gripOn?: [player: number, dot: number, lo: number, hi: number] } = {}) => (S: Scene) => {
  const dots: (PDot & { dur?: number })[] = [], boxes: PBox[] = [], lines: PLine[] = [], labs: PLab[] = [], n = Ps.length
  // (a phone has the names over the start of each line, so the dots get the whole width)
  const small = isCompact(S)
  const base = (k: number) => 1.7 + (n - 1 - k) * SLOT
  let grip: PGrip | undefined
  Ps.forEach((P, k) => {
    const o = os[k] ?? {}, y = base(k), seen: Record<string, number> = {}, op = o.dim ? 0.3 : 1
    P.vals.forEach((v, i) => {
      const h = seen[v] = (seen[v] ?? -1) + 1, at: Vec = [X(v), y + R + 0.1 + h * R * 2.12]
      dots.push({ id: `${P.id}${i}`, at, col: o.mid && i === middle(P) ? ORANGE : P.col ?? BLUE, ring: o.lit?.includes(i) ? YELLOW : undefined, op, dur: more.gripOn ? 0.18 : undefined })
      if (more.gripOn?.[0] === k && more.gripOn[1] === i) grip = { at, axis: "x", lo: X(more.gripOn[2]), hi: X(more.gripOn[3]), snap: 1 }
    })
    const top = Math.max(...Object.values(seen)) + 1, a = Math.min(...P.vals), b = Math.max(...P.vals)
    lines.push({ id: `${P.id}base`, a: [-0.6, y], b: [X(HI) + 0.5, y], col: "#3a3f45", w: 1.4 })
    labs.push({ id: `${P.id}name`, tex: P.name, phrase: true, col: o.dim ? "#77746d" : CHALK, ...(small ? { at: [1.2, y + 2.46], size: 1.05 } : { at: [-1.1, y + 0.55], from: "right" as const, size: 1.15 }) })
    boxes.push({ id: P.id, x0: -0.6, x1: X(HI) + 0.5, y0: y - 0.2, y1: y + 3, fill: 0, edge: false })
    if (o.half) { const [p, q] = quart(P); boxes.push({ id: `_${P.id}half`, x0: X(p) - 0.12, x1: X(q) + 0.12, y0: y, y1: y + top * R * 2.12 + 0.35, col: YELLOW, fill: 0.16 }) }
    if (o.half) labs.push({ id: `${P.id}half`, at: [(X(quart(P)[0]) + X(quart(P)[1])) / 2, y - 0.72], tex: o.half, phrase: true, col: YELLOW, size: 0.92 })
    if (o.mid && o.mid !== true) labs.push({ id: `${P.id}mid`, at: [X(P.vals[middle(P)]), y - 0.72], tex: o.mid, phrase: true, col: ORANGE, size: 0.95 })
    if (o.span) {
      const h = y + top * R * 2.12 + 0.75
      lines.push({ id: `${P.id}span`, a: [X(a), h], b: [X(b), h], col: YELLOW, heads: "both", w: 2.2 })
      if (o.span !== true) labs.push({ id: `${P.id}span`, at: [(X(a) + X(b)) / 2, h + 0.78], tex: o.span, phrase: true, col: YELLOW, size: 0.95 })
    }
  })
  const ticks = Array.from({ length: (HI - LO) / 10 + 1 }, (_, i) => LO + i * 10)
  lines.push({ id: "ax", a: [-0.6, 0], b: [X(HI) + 0.5, 0] }, ...ticks.map((v): PLine => ({ id: `t${v}`, a: [X(v), 0], b: [X(v), -0.16], w: 1.6 })))
  labs.push(...ticks.map((v): PLab => ({ id: `t${v}`, at: [X(v), -0.72], tex: String(v), size: 0.82, col: QUIETER })), { id: "axn", at: [X(HI) / 2, -1.75], tex: "Runs in a match", phrase: true, size: 0.9, col: QUIETER })
  const { gripOn, ...rest } = more
  people(S, { view: [small ? -0.9 : -4.2, X(HI) + 0.8, -2.3, base(0) + 4.1], r: R, dots, boxes, lines, labs, ...(gripOn && grip ? { grip } : {}), ...rest })
}

/** The student pulls a dot along the scale until it is where it should be: `draw` puts the picture up for each place it is pulled to. */
export function pullDot(id: string, text: string, o: {
  from: number; to: number
  /** near enough */
  tol?: number
  draw: (v: number, live: boolean) => (S: Scene) => void
  slip: (v: number) => string
  then: (S: Scene) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      pic(S)
      const slip = slipper()
      const put = (S2: Scene, v: number, live: boolean) => {
        o.draw(v, live)(S2)
        const P = S2.people!
        P.want = live ? `grip:${X(o.to)}` : undefined
        P.onGrip = (S3, g, done) => {
          if (S3.got.has("dragged")) return
          const at = LO + g * UNIT
          if (!done || at === o.from) { put(S3, at, true); return }
          if (Math.abs(at - o.to) > (o.tol ?? 0)) { put(S3, at, true); slip(S3, o.slip(at)); return }
          S3.got.add("dragged")
          S3.flashGood = 1; S3.note = null
          put(S3, at, false)
          still(S3)
          o.then(S3)
        }
      }
      put(S, o.from, true)
      look(S)
    },
    done: S => S.got.has("dragged"),
    advanceAfter: o.wait ?? 5200,
  }
}

// ── two groups of different sizes ────────────────────────────────────────

export interface Group { name: string; n: number; total: string; col?: string }
/** A dot for each of them in a box, with what they have all together over it (and the mean under its name). */
export const twoGroups = (A: Group, B: Group, o: { lit?: 0 | 1; means?: (string | null)[] } = {}) => (S: Scene) => {
  const per = 5, gap = 2.4, W = per + 0.8, H = Math.ceil(Math.max(A.n, B.n) / per) + 0.8
  const boxes: PBox[] = [], dots: PDot[] = [], labs: PLab[] = []
  ;[A, B].forEach((G, k) => {
    const x = k * (W + gap), on = o.lit === undefined || o.lit === k
    boxes.push({ id: `gb${k}`, x0: x, x1: x + W, y0: 0, y1: H, fill: 0.05, col: G.col ?? (k ? PINK : BLUE), lit: o.lit === k })
    stackUp(G.n, per, x + 0.9, 0.9).forEach((at, i) => dots.push({ id: `g${k}-${i}`, at, col: G.col ?? (k ? PINK : BLUE), op: on ? 1 : 0.35 }))
    labs.push({ id: `gt${k}`, at: [x + W / 2, H + 0.75], tex: G.total, phrase: true, size: 1 }, { id: `gn${k}`, at: [x + W / 2, -0.75], tex: G.name, phrase: true, size: 1.05, col: G.col ?? (k ? PINK : BLUE) })
    const m = o.means?.[k]
    if (m) labs.push({ id: `gm${k}`, at: [x + W / 2, -1.85], tex: m, phrase: true, size: 1, col: YELLOW })
  })
  people(S, { view: [-1.1, 2 * W + gap + 1.1, o.means ? -2.4 : -2.4, H + 1.3], r: 0.4, boxes, dots, labs })
}

// ── a dot that can stand anywhere in its group ───────────────────────────

const TIMES = [[4, 7, 9], [12, 13, 15, 17, 19], [22, 26]], TU = 2
/** The last one stands at `last` minutes; the counts over the groups stay as they are. */
export const inGroups = (last: number, live = false, ask = true) => (S: Scene) => {
  const boxes: PBox[] = [], dots: (PDot & { dur?: number })[] = [], many: PLab[] = []
  TIMES.forEach((vs, k) => {
    boxes.push({ id: `tg${k}`, x0: (k * 10) / TU, x1: (k * 10 + 10) / TU, y0: 0, y1: 1.7, fill: k === 2 ? 0.14 : 0.06, col: k === 2 ? YELLOW : BLUE, })
    many.push({ id: `tn${k}`, at: [(k * 10 + 5) / TU, 2.45], tex: `$${vs.length}$ people`, phrase: true, col: k === 2 ? YELLOW : CHALK })
    vs.forEach((v, i) => dots.push({ id: `tp${k}-${i}`, at: [(k === 2 && i === 1 ? last : v) / TU, 0.85], col: BLUE, dur: 0.18 }))
  })
  people(S, {
    view: [-0.8, 15.8, -2.4, 4.8], r: 0.42, boxes, dots,
    lines: [{ id: "ax", a: [-0.3, 0], b: [15.4, 0] }, ...[0, 10, 20, 30].map((v): PLine => ({ id: `t${v}`, a: [v / TU, 0], b: [v / TU, -0.16], w: 1.6 }))],
    labs: [
      ...many, ...[0, 10, 20, 30].map((v): PLab => ({ id: `t${v}`, at: [v / TU, -0.72], tex: String(v), size: 0.86, col: QUIETER })), { id: "axn", at: [7.5, -1.75], tex: "Time (minutes)", phrase: true, size: 0.9, col: QUIETER },
      ...(ask ? [{ id: "long", at: [7.5, 4.1] as Vec, tex: `longest time $${last}$ minutes`, phrase: true, size: 1.05, col: CHALK }] : []),
    ],
    ...(live ? { grip: { at: [last / TU, 0.85] as Vec, axis: "x" as const, lo: 21 / TU, hi: 15, snap: 0.5 } } : {}),
  })
}
/** The student moves the last dot about in its group, and the table stays the same. */
export function slideIn(id: string, text: string, then: string, wait = 6400): Beat {
  return {
    id, say: text,
    enter: S => {
      pic(S)
      const put = (S2: Scene, v: number, live: boolean) => {
        inGroups(v, live)(S2)
        const P = S2.people!
        P.want = live ? "grip:14.5" : undefined
        P.onGrip = (S3, g, done) => {
          const at = Math.round(g * TU)
          if (S3.got.has("dragged")) return
          if (done && Math.abs(at - 26) >= 1) { S3.got.add("dragged"); S3.flashGood = 1; put(S3, at, false); still(S3); speak(S3, then); return }
          put(S3, at, true)
        }
      }
      put(S, 26, true)
      look(S)
    },
    done: S => S.got.has("dragged"),
    advanceAfter: wait,
  }
}

// ── a scale that doesn't start at 0 ──────────────────────────────────────

/** Two bars, on a scale up the side that starts at `from`: the same chart with another start grows into place. */
export const cups = (from: 90 | 0) => (S: Scene) => {
  const H = 6, to = 100, Y = (v: number) => ((v - from) / (to - from)) * H, step = from ? 2 : 20, sold = [92, 96]
  const ticks = Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step)
  people(S, {
    view: [-2, 7.4, -1.7, H + 0.6], r: 0.4,
    boxes: sold.map((v, k) => ({ id: `cup${k}`, x0: 1 + k * 3, x1: 3 + k * 3, y0: 0, y1: Y(v), col: k ? PINK : BLUE, fill: 0.32, name: k ? "Shop B" : "Shop A", dur: 1.8 })),
    lines: [{ id: "cy", a: [0, 0], b: [0, H + 0.3] }, { id: "cx", a: [0, 0], b: [7, 0] }, ...ticks.map((v): PLine => ({ id: `c${from}-${v}`, a: [-0.14, Y(v)], b: [0, Y(v)], w: 1.6 }))],
    labs: [...ticks.map((v): PLab => ({ id: `c${from}-${v}`, at: [-0.6, Y(v)], tex: String(v), size: 0.86, col: QUIETER })), { id: "cn", at: [3.4, H + 0.35], tex: "Cups of tea sold", phrase: true, size: 0.95, col: QUIETER }],
  })
}

// ── the numbers to compare, in a table ───────────────────────────────────

/** The two of them down the side, and what is known about each across the top; `lit`: the column looked at. */
export const facts = (id: string, heads: string[], rows: [string, ...(string | number)[]][], lit?: number) => (S: Scene) =>
  dtable(S, {
    heads: [{ id: `k-${id}`, head: "" }, ...heads.map((h, i) => ({ id: `f${i}`, head: h }))],
    rows: rows.map((r, i) => ({ id: `r${i}`, cells: [{ tex: r[0], phrase: true }, ...r.slice(1).map(v => ({ tex: String(v), phrase: /[a-z$]/.test(String(v)) }))] })),
    lit: lit === undefined ? [] : [`f${lit}`],
  })
