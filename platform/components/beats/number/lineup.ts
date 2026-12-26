/**
 * Numbers and people put level, and put in order (Unit 9). The student moves
 * sweets from pile to pile until every pile is the same; taps the numbers of a
 * list in order, and each is crossed off the list and written in a row under
 * it, as on paper; and crosses off one from each end of that row until the
 * middle is left. In a question of their own the row is theirs to fill as
 * they like.
 */

import type { Vec } from "../geometry"
import { type Beat, type Walk, look } from "./kit"
import { type Scene, later, BLUE, CHALK, PINK, YELLOW } from "./scene"
import { type PBox, type PDot, type PLab, type PLine, type PeopleSpec, people } from "./people"
import { pic, slipper, speak, still } from "./stat-kit"

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

// ── piles ────────────────────────────────────────────────────────────────

const COL = 1.75, colAt = (i: number) => (i + 0.5) * COL
/** Which sweets are in each pile at the start: 7, 2, 4 of them ... */
export const heap = (ns: number[]): string[][] => { let k = 0; return ns.map(n => Array.from({ length: n }, () => `s${k++}`)) }
export interface PilesO { names?: (string | undefined)[]; /** how many a pile has room for */ high?: number; count?: boolean; /** a line across them all at this height */ level?: number; levelName?: string; drag?: boolean; col?: string; lit?: number; dash?: number; dur?: number; labs?: PLab[] }
/** Piles of sweets, each over a name, and how many are in it over the top one. */
export function piles(S: Scene, H: string[][], o: PilesO = {}) {
  const high = o.high ?? 8
  people(S, {
    view: [0, H.length * COL, 0, high + 0.6], r: 0.42,
    boxes: H.map((_, i): PBox => ({ id: `b${i}`, x0: i * COL + 0.2, x1: (i + 1) * COL - 0.2, y0: 0, y1: high, fill: 0.05, col: "#888780", name: o.names?.[i], lit: o.lit === i, dash: o.dash === i })),
    dots: H.flatMap((ids, i) => ids.map((id, j): PDot & { dur?: number } => ({ id, at: [colAt(i), j * 0.94 + 0.52], col: o.col ?? BLUE, dur: o.dur ?? 0.7 }))),
    labs: [...(o.count === false ? [] : H.map((ids, i): PLab => ({ id: `n${i}`, at: [colAt(i), ids.length * 0.94 + 0.5], tex: String(ids.length), col: CHALK, size: 0.95 }))), ...(o.labs ?? [])],
    lines: o.level === undefined ? [] : [{ id: "lv", a: [0, o.level * 0.94 + 0.05], b: [H.length * COL, o.level * 0.94 + 0.05], col: PINK, dash: true, w: 2.4 } as PLine],
    drag: o.drag ? H.flat() : [],
  })
}
/** The piles as the student left them, if they are up. */
export function pilesNow(S: Scene, ns: number[]): string[][] {
  const P = S.people, H = ns.map((): [string, number][] => [])
  if (P) for (const d of P.dots) if (/^s\d+$/.test(d.id)) H[Math.floor(d.at[0] / COL)]?.push([d.id, d.at[1]])
  const up = H.map(h => h.sort((a, b) => a[1] - b[1]).map(q => q[0]))
  return sum(up.map(h => h.length)) === sum(ns) ? up : heap(ns)
}

/** The student moves the sweets, one at a time, until every pile is the same. */
export function share(id: string, text: string, o: { ns: number[]; names: string[]; high?: number; then?: (S: Scene, H: string[][]) => void; wait?: number }): Beat {
  const each = sum(o.ns) / o.ns.length, high = o.high ?? 8
  return {
    id, say: text,
    enter: S => {
      pic(S)
      const H = heap(o.ns)
      const put = (S2: Scene) => {
        piles(S2, H, { names: o.names, high, drag: true, dur: 0.35 })
        const P = S2.people!, from = H.findIndex(h => h.length > each), to = H.findIndex(h => h.length < each)
        P.want = from >= 0 && to >= 0 ? `${H[from][H[from].length - 1]}>b${to}` : undefined
        P.onDrop = (S3, sweet, box) => {
          const a = H.findIndex(h => h.includes(sweet)), b = box ? Number(box.slice(1)) : -1
          if (b < 0 || a === b || S3.got.has("shared") || H[b].length >= high) return
          H[a] = H[a].filter(q => q !== sweet)
          H[b].push(sweet)
          put(S3)
          if (!H.every(h => h.length === each)) return
          S3.flashGood = 1; S3.touched = "graph"
          still(S3)
          S3.got.add("shared")
          o.then?.(S3, H)
        }
      }
      put(S)
      look(S)
    },
    done: S => S.got.has("shared"),
    advanceAfter: o.wait ?? 3400,
  }
}

// ── a list, and the same numbers in order ────────────────────────────────

/** A list of numbers, and the row under it where they go in order. */
export interface Lined {
  items: number[]
  /** how many go on a line (all of them) */
  per?: number
  /** the width of one, in the picture's units */
  w?: number
  /** they are people with a number each, who move into the row themselves (else the list stays and its numbers are crossed off as they are copied) */
  move?: boolean
  /** it is printed in order already: no row under it */
  given?: boolean
}
export interface LinedO { cross?: number[]; ring?: number[]; dur?: number; /** what can be tapped: the list, or the row */ tap?: "list" | "row" | "both"; labs?: PLab[]; /** only the list, with no room for a row under it */ alone?: boolean }
const idOf = (D: Lined, i: number) => (D.move ? `it${i}` : `c${i}`)
/** Where each number stands when they are all in order. */
export const inOrder = (items: number[]): number[] => { const s = items.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), at = items.map(() => 0); s.forEach(([, i], k) => { at[i] = k }); return at }
/** Put the list up, with those that have a place (`place[i]`) written in the row under it. */
export function lined(S: Scene, D: Lined, place: (number | null)[], o: LinedO = {}) {
  const n = D.items.length, per = D.per ?? n, w = D.w ?? (D.move ? 1.2 : 1.7), rows = Math.ceil(n / per), alone = o.alone || D.given, gap = alone ? 0 : 0.7, foot = alone ? 0 : rows
  const spot = (k: number, from: number): Vec => { const r = Math.floor(k / per), of = Math.min(per, n - r * per); return [((k % per) + 0.5 + (per - of) / 2) * w, from - 0.5 - r] }
  const top = (i: number) => spot(i, rows + foot + gap), low = (k: number) => spot(k, foot)
  const dots: (PDot & { dur?: number })[] = []
  D.items.forEach((v, i) => {
    const p = D.given ? null : place[i], tex = String(v), at = p === null ? null : low(p), cross = o.cross?.includes(i), ring = o.ring?.includes(i) ? YELLOW : undefined
    if (D.move) dots.push({ id: `it${i}`, at: at ?? top(i), tex, col: BLUE, cross, op: cross ? 0.4 : 1, ring, dur: o.dur ?? 0.8 })
    else {
      dots.push({ id: `it${i}`, at: top(i), tex, bare: true, wide: w * 0.94, cross: p !== null || (D.given && cross), ring: D.given ? ring : undefined })
      if (at) dots.push({ id: `c${i}`, at, tex, bare: true, wide: w * 0.94, start: top(i), cross, ring, dur: o.dur ?? 0.7 })
    }
  })
  const list = D.items.flatMap((_, i) => (place[i] === null ? [`it${i}`] : [])), low2 = D.items.flatMap((_, i) => (place[i] === null || o.cross?.includes(i) ? [] : [idOf(D, i)]))
  people(S, {
    view: [0, per * w, 0, rows + foot + gap], r: D.move ? 0.46 : 0.5, dots, labs: o.labs,
    lines: alone || D.move ? [] : [{ id: "under", a: [0.1, foot + gap / 2], b: [per * w - 0.1, foot + gap / 2], w: 1 }],
    tap: o.tap ? "dot" : undefined, only: o.tap === "list" ? list : o.tap === "row" ? low2 : [...list, ...low2],
  })
}
const which = (id: string) => Number(id.replace(/^\D+/, ""))

/** The student taps the numbers in order, the lowest first; after their own few the rest go in by themselves. */
export function lineUp(id: string, text: string, D: Lined, o: { own?: number; board?: (S: Scene) => void; restSays?: string; then?: (S: Scene) => void; walk?: Walk; wait?: number } = {}): Beat {
  const right = inOrder(D.items), byPlace = right.map((_, k) => right.indexOf(k)), own = o.own ?? 4
  const walk = o.walk ?? [{ say: "Look for the lowest number that is left." }]
  return {
    id, say: text,
    enter: S => {
      (o.board ?? pic)(S)
      const slip = slipper(walk), place: (number | null)[] = D.items.map(() => null)
      let n = 0
      const put = (S2: Scene) => {
        lined(S2, D, place, { tap: n < own ? "list" : undefined })
        S2.people!.want = `dot:it${byPlace.find(i => place[i] === null)}`
        S2.people!.onTap = on
      }
      const end = (S2: Scene) => { S2.got.add("ordered"); still(S2); o.then?.(S2) }
      const on = (S2: Scene, key: string) => {
        const i = which(key), v = D.items[i]
        if (n >= own || place[i] !== null) return
        const low = Math.min(...D.items.filter((_, k) => place[k] === null))
        if (v !== low) { slip(S2, low < 0 && v < 0 ? `One of the numbers left is lower than $${v}$. It is further below zero.` : `One of the numbers left is lower than $${v}$.`); return }
        S2.note = null; S2.flashGood = 1; S2.touched = "graph"
        place[i] = n++
        if (n < own && n < D.items.length) { put(S2); return }
        put(S2)
        if (n >= D.items.length) { end(S2); return }
        const from = n
        later(S2, 0.9, S3 => {
          speak(S3, o.restSays ?? "The rest go in the same way.")
          for (let k = from; k < D.items.length; k++) later(S3, (k - from) * 0.55, S4 => { place[byPlace.find(q => place[q] === null)!] = k; n = D.items.length; put(S4); still(S4); if (k === D.items.length - 1) later(S4, 0.9, end) })
        })
      }
      put(S)
      look(S)
    },
    done: S => S.got.has("ordered"),
    advanceAfter: o.wait ?? 2400,
  }
}

/** With the numbers in order, the student crosses off one from each end until one or two are left. */
export function fromEnds(id: string, text: string, D: Lined, o: { board?: (S: Scene) => void; then?: (S: Scene) => void; wait?: number } = {}): Beat {
  const right = inOrder(D.items), byPlace = right.map((_, k) => right.indexOf(k)), N = D.items.length
  return {
    id, say: text,
    enter: S => {
      (o.board ?? pic)(S)
      const slip = slipper([{ say: "Cross off the first number, then the last one. Then do the next two." }]), gone: number[] = []
      let a = 0, b = 0
      const put = (S2: Scene, ring?: number[]) => {
        lined(S2, D, right, { cross: gone, ring, tap: ring ? undefined : "row" })
        S2.people!.want = `dot:${idOf(D, a <= b ? byPlace[a] : byPlace[N - 1 - b])}`
        S2.people!.onTap = on
      }
      const on = (S2: Scene, key: string) => {
        const k = right[which(key)]
        if (S2.got.has("crossed")) return
        if (k !== a && k !== N - 1 - b) { slip(S2, "Start from the ends. Cross off the first one or the last one."); return }
        const first = k === a
        if (first ? a + 1 > b + 1 : b + 1 > a + 1) { slip(S2, "You've just crossed one off this end. Now cross one off the other end."); return }
        S2.note = null; S2.touched = "graph"
        gone.push(which(key))
        if (first) a++; else b++
        if (a === b && N - a - b <= 2) {
          S2.flashGood = 1
          put(S2, byPlace.slice(a, N - b))
          S2.got.add("crossed")
          still(S2)
          o.then?.(S2)
          return
        }
        put(S2)
      }
      put(S)
      look(S)
    },
    done: S => S.got.has("crossed"),
    advanceAfter: o.wait ?? 2600,
  }
}
/** The row in order with all but the middle crossed off, as `fromEnds` leaves it. */
export function middleOf(S: Scene, D: Lined, labs?: PLab[]) {
  const right = inOrder(D.items), N = D.items.length, m = N % 2 ? [(N - 1) / 2] : [N / 2 - 1, N / 2]
  lined(S, D, right, { cross: D.items.flatMap((_, i) => (m.includes(right[i]) ? [] : [i])), ring: D.items.flatMap((_, i) => (m.includes(right[i]) ? [i] : [])), labs })
}
/** A list of the student's own to put in order while they answer: a tap writes a number in the next place, a tap in the row takes it back. */
export function ownOrder(S: Scene, D: Lined) {
  let order: number[] = []
  const put = (S2: Scene) => {
    lined(S2, D, D.items.map((_, i) => { const k = order.indexOf(i); return k < 0 ? null : k }), { tap: "both", dur: 0.45 })
    S2.people!.onTap = (S3, key) => {
      const i = which(key)
      order = order.includes(i) ? order.filter(q => q !== i) : [...order, i]
      put(S3)
    }
  }
  put(S)
}

// ── dots on a scale ──────────────────────────────────────────────────────

export interface AxisMark { id: string; v: number; name: string; col: string; up?: boolean }
/** One dot for each value on a scale from `lo` to `hi`, `unit` of it to a step of the picture; marks (the mean, the median) stand over or under it. */
export function onScale(S: Scene, o: { vals: { id: string; v: number; col?: string; lit?: boolean }[]; lo: number; hi: number; every: number; unit: number; r?: number; marks?: AxisMark[]; ends?: [number, number, string]; more?: Partial<PeopleSpec>; name?: string }) {
  const X = (v: number) => (v - o.lo) / o.unit, seen: Record<string, number> = {}, end = X(o.hi)
  const low = o.marks ? -3.1 : -2.1, r = o.r ?? 0.42
  const ticks = Array.from({ length: Math.round((o.hi - o.lo) / o.every) + 1 }, (_, i) => o.lo + i * o.every)
  people(S, {
    view: [-0.6, end + 0.6, low, 3.3], r,
    dots: o.vals.map(q => { const k = seen[q.v] = (seen[q.v] ?? -1) + 1; return { id: q.id, at: [X(q.v), r + 0.08 + k * r * 2.15] as Vec, col: q.col ?? BLUE, ring: q.lit ? YELLOW : undefined, dur: 0.25 } }),
    lines: [{ id: "ax", a: [-0.4, 0], b: [end + 0.4, 0] }, ...ticks.map((v): PLine => ({ id: `t${v}`, a: [X(v), 0], b: [X(v), -0.16], w: 1.6 })), ...(o.ends ? [{ id: "ends", a: [X(o.ends[0]), 1.6] as Vec, b: [X(o.ends[1]), 1.6] as Vec, col: YELLOW, heads: "both" as const, w: 2.4 }] : [])],
    labs: [...ticks.map((v): PLab => ({ id: `t${v}`, at: [X(v), -0.62], tex: String(v), size: 0.82, col: "#b9b6ad" })), ...(o.ends ? [{ id: "ends", at: [(X(o.ends[0]) + X(o.ends[1])) / 2, 2.25] as Vec, tex: o.ends[2], phrase: o.ends[2].includes(" "), col: YELLOW }] : []), ...(o.name ? [{ id: "axn", at: [end / 2, low + 0.45] as Vec, tex: o.name, phrase: true, size: 0.9, col: "#b9b6ad" }] : [])],
    boxes: (o.marks ?? []).map(m => ({ id: `_m-${m.id}`, x0: X(m.v) - 0.04, x1: X(m.v) + 0.04, y0: m.up ? 1.15 : -1.75, y1: m.up ? 2.3 : -1.05, fill: 0.95, col: m.col, tag: m.col, name: m.name, nameAt: m.up ? "top" as const : "bottom" as const, dur: 0.25 })),
    ...o.more,
  })
}
