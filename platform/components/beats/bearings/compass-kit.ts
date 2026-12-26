/**
 * Constructions with compasses (4.2, lesson 2), on the map board: where two
 * circles cross, compasses opened against the ruler, carried onto a place
 * and turned to draw an arc, the student's own arcs carried from beat to
 * beat, a crossing tapped (the right one of two), and a point dragged until
 * it is a set distance from a place.
 */

import type { Vec } from "../geometry"
import { atom } from "../equation"
import { type Scene, type PenArc, PINK, QUIET, norm, diff, brgOf, along, addSeg, say, arcsCover, dist, ptS, compGeom } from "./scene"
import { type Beat, type MapSpec, look, mapBoard, nameBetween, rulerRoom } from "./scale-kit"

/** Where the circle round `a` (radius r1) crosses the circle round `b` (radius r2): none, or two points (the one on the left of a→b first). */
export function circlesCross(a: Vec, r1: number, b: Vec, r2: number): Vec[] {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (d < 1e-9 || d > r1 + r2 + 1e-9 || d < Math.abs(r1 - r2) - 1e-9) return []
  const x = (d * d + r1 * r1 - r2 * r2) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - x * x))
  const e: Vec = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], n: Vec = [-e[1], e[0]]
  const m: Vec = [a[0] + e[0] * x, a[1] + e[1] * x]
  return [[m[0] + n[0] * h, m[1] + n[1] * h], [m[0] - n[0] * h, m[1] - n[1] * h]]
}

/** An arc to keep on the page: round a place, a radius, through these bearings (the student's own, once drawn). */
export interface ArcSpec { at: string; r: number; through: number[] }
const same = (a: PenArc, c: Vec, r: number) => Math.abs(a.r - r) < 1e-6 && Math.hypot(a.at[0] - c[0], a.at[1] - c[1]) < 1e-6

/**
 * The arcs drawn in earlier beats: the student's own (kept in `S.arcMem`),
 * or, opened cold, one through the bearings it had to pass through.
 */
export function keepArcs(S: Scene, specs: ArcSpec[]) {
  for (const sp of specs) {
    const c = S.P[sp.at]
    if (!c) continue
    // a short arc over each crossing, as a construction is drawn in the exam: the student's own arcs are cut
    // down to those parts (turned all the way round, a 10 cm circle ran off the board and over the phrase)
    const wins = sp.through.map(b => [b - KEEP, b + KEEP] as const)
    const mine = S.arcMem.filter(a => same(a, c, sp.r))
    if (mine.length) {
      const parts = mine.flatMap(a => wins.map(([w0, w1], i) => trimArc({ ...a, id: `${sp.at}${sp.r}-${a.id}-${i}`, pulse: false }, w0, w1)).filter((x): x is PenArc => !!x))
      S.penArcs.push(...(parts.length ? parts : mine.map(a => ({ ...a, id: `${sp.at}${sp.r}-${a.id}`, pulse: false }))))
      continue
    }
    wins.forEach(([w0, w1], i) => S.penArcs.push({ id: `k${sp.at}${sp.r}${S.penArcs.length}-${i}`, at: [...c] as Vec, r: sp.r, from: norm(w0), sweep: w1 - w0 }))
  }
}
/** How far either side of a crossing a kept arc runs (degrees). */
const KEEP = 26
/** The part of an arc inside the window w0 to w1 (bearings, w0 < w1), or null if it misses it. */
function trimArc(a: PenArc, w0: number, w1: number): PenArc | null {
  const len = Math.abs(a.sweep)
  if (len >= 359) return { ...a, from: norm(w0), sweep: w1 - w0 }
  // the arc as a start and a length, turned round to start at or before the window
  const s0 = w0 - norm(w0 - (a.sweep >= 0 ? a.from : a.from + a.sweep))
  for (const k of [0, 360]) {
    const lo = Math.max(s0 + k, w0), hi = Math.min(s0 + k + len, w1)
    if (hi - lo > 0.5) return { ...a, from: norm(lo), sweep: hi - lo }
  }
  return null
}

/** The bearing nearest the pencil's own (15° at a time either way) at which the pencil is on the screen. */
function seenDir(S: Scene): number {
  const C = S.comp!
  const m = 30, d0 = C.dir
  const seen = (d: number) => { C.dir = d; const G = compGeom(S); return G.Q[0] > m && G.Q[0] < S.w - m && G.Q[1] > m + 100 && G.Q[1] < S.h - m }
  let out: number | null = null
  for (let k = 0; k <= 12 && out === null; k++) for (const sgn of [1, -1]) { const d = norm(d0 + sgn * k * 15); if (seen(d)) { out = d; break } }
  C.dir = d0
  return out ?? d0
}

/**
 * The compasses stay the way the student put them down. Only if the pencil
 * is off the screen (a phone, opened wide) do they turn slowly round the
 * point until it is on; a finger on them stops the turn.
 */
function onScreen(S: Scene) {
  const C = S.comp
  if (!C) return
  const d0 = C.dir, turn = diff(d0, seenDir(S))
  if (Math.abs(turn) < 0.5) return
  S.acts.push({ dur: 0.35 + Math.abs(turn) / 200, run: (S2, e) => { const K = S2.comp; if (K && !K.drawing && !S2.drag) K.dir = norm(d0 + turn * e) } })
}

/** Which way the student left the compasses turned, at this place and opening (a draw beat carries on from it). */
const dirKey = (at: string, r: number) => `compDir-${at}-${r}`

/** The compasses lying on the ruler where it rests, the point on its 0, opened a little. */
function compOnRuler(S: Scene, M: MapSpec, open = 1.2) {
  S.ruler = { zero: [...M.ruler.zero] as Vec, dir: 90, len: M.ruler.len, on: null, along: null, pen: null, turn: false, move: false }
  S.comp = { point: [...M.ruler.zero] as Vec, on: null, open, dir: 90, canOpen: false, move: false, draw: false, drawing: null }
  rulerRoom(S)
}

/**
 * Draw an arc with the compasses, one job at a time or all three in turn.
 * "open": they lie on the ruler; slide the pencil leg out to `r` (it clicks
 * there). "place": carry them by the point onto `at`. "draw":
 * turn the pencil round the point. "all": the three in turn, a calm note
 * naming each next job. The arc must pass through every bearing in `through`
 * (or go `round` degrees at least). Opened to a length in `wrongOpen`, a note.
 */
export function compBeat(id: string, say0: string, M: MapSpec, at: string, r: number, o: {
  job: "open" | "place" | "draw" | "all"
  through?: number[]
  round?: number
  wrongOpen?: { v: number; say: string }[]
  more?: (S: Scene) => void
  /** where the pencil starts, for a draw (a bearing from the point) */
  startDir?: number
  /** what the student is to do once the point is on the place */
  drawSay?: string
  shortSay?: string
  /** the lengths the question gives, kept on the board under the drawing (the student picks which one this arc needs) */
  given?: string
}): Beat {
  return {
    id, say: say0,
    enter: S => {
      mapBoard(S, M)
      o.more?.(S)
      // drawn again from here: the student's earlier try at this arc is gone
      const c0 = S.P[at]
      if (c0) S.arcMem = S.arcMem.filter(a => !same(a, c0, r))
      compOnRuler(S, M, o.job === "open" || o.job === "all" ? 1.2 : r)
      const C = S.comp!
      if (o.job === "open" || o.job === "all") { C.canOpen = true; C.openAt = r }
      if (o.job === "place") { C.move = true; C.goal = at }
      // it carries on the way the student put the point down; opened cold, it starts just before where the arc must go
      if (o.job === "draw") { S.ruler = null; C.point = [...S.P[at]] as Vec; C.on = at; C.draw = true; C.dir = S.keep[dirKey(at, r)] ?? norm(o.startDir ?? (o.through?.length ? o.through[0] - 35 : 45)); S.timers.push({ at: S.time + 0.05, fn: onScreen }) }
      const before = S.penArcs.length
      let stage = o.job === "all" ? "open" : o.job
      S.tick = S2 => {
        const K = S2.comp
        if (!K || S2.drag || S2.got.has("done")) return
        if (stage === "open") {
          const wrong = o.wrongOpen?.find(w => Math.abs(w.v - K.open) < 1e-6)
          if (wrong && !S2.got.has(`w${wrong.v}`)) { S2.got.add(`w${wrong.v}`); say(S2, wrong.say, "wrong", 4.5) }
          if (K.open !== r) return
          if (o.job === "open") { S2.got.add("done"); return }
          stage = "place"
          K.canOpen = false; K.move = true; K.goal = at
          say(S2, `Now put the point on $${at}$.`, "calm", 4)
          return
        }
        if (stage === "place") {
          if (K.on !== at) return
          S2.keep[dirKey(at, r)] = K.dir
          if (o.job === "place") { S2.got.add("done"); return }
          stage = "draw"
          K.move = false; K.draw = true; K.goal = undefined
          // the compasses stay the way the student put them down (turning slowly onto the screen only if the pencil is off it)
          onScreen(S2)
          S2.ruler = null
          say(S2, o.drawSay ?? "Now turn the pencil round to draw the arc.", "calm", 4)
          return
        }
        // drawing: done once the arcs drawn here pass through every bearing asked for
        const P = S2.P[at]
        const mine = S2.penArcs.slice(before)
        if (!mine.length) return
        // `round`: how far round all the strokes go between them (a student may lift the pencil part way)
        const ok = o.round !== undefined
          ? Array.from({ length: 72 }, (_, k) => k * 5).filter(b => arcsCover(mine, P, r, b, 2)).length * 5 >= o.round
          : (o.through ?? []).every(b => arcsCover(mine, P, r, b))
        if (ok) {
          S2.got.add("done")
          S2.arcMem = [...S2.arcMem.filter(a => !same(a, P, r)), ...mine.map(a => ({ ...a }))]
          S2.note = null
          return
        }
        if (!S2.got.has(`short${mine.length}`)) { S2.got.add(`short${mine.length}`); say(S2, o.shortSay ?? "Draw it further round.", "wrong", 3.4) }
      }
      if (o.given) S.eqFn = () => atom("given", o.given!)
      look(S, o.given ? ["eq"] : [])
    },
    done: S => S.got.has("done"),
    advanceAfter: 1400,
  }
}

/**
 * Tap where two arcs (or lines) cross: `pts` are the crossings; the ones in
 * `ok` are right (either, by default), the others get their own note. The
 * new place takes `name` where it was tapped. When either crossing would do,
 * the other one is shown too: its triangle drawn dashed, and a word that both work.
 */
export function tapCrossBeat(id: string, say0: string, board: (S: Scene) => void, pts: Vec[], name: string, o: { ok?: number[]; wrongSay?: string; brgs?: (S: Scene, p: Vec) => number[]; arcs?: [string, number][] } = {}): Beat {
  const either = pts.length === 2 && !o.ok && !!o.arcs
  return {
    id, say: say0,
    enter: S => {
      board(S)
      S.mode = "tapAny"
      S.onTap = (S2, p) => {
        if (S2.got.has("tap")) return
        // a crossing counts only where the arcs drawn really cross (`arcs`: their centres and radii)
        const drawn = (q: Vec) => !o.arcs || o.arcs.every(([at, r]) => !S2.P[at] || arcsCover(S2.penArcs, S2.P[at], r, brgOf(S2.P[at], q)))
        let best = -1, bd = Infinity
        pts.forEach((q, k) => { if (!drawn(q)) return; S2.P[`_x${k}`] = q; const d = dist(p, ptS(S2, `_x${k}`)); delete S2.P[`_x${k}`]; if (d < bd) { bd = d; best = k } })
        if (best < 0 || bd > (S2.touch ? 40 : 28)) { say(S2, `$${name}$ is where they cross.`, "wrong", 3.4); return }
        if (o.ok && !o.ok.includes(best)) { say(S2, o.wrongSay ?? "Not that one.", "wrong", 4); return }
        S2.got.add("tap")
        S2.mode = "none"
        S2.keep[`cross-${id}`] = best
        S2.P[name] = [...pts[best]] as Vec
        S2.names = { ...S2.names, [name]: name }
        if (o.brgs) nameBetween(S2, name, o.brgs(S2, pts[best]))
        S2.note = null
        // (only when the other crossing is drawn, and on the screen where it can be seen)
        S2.P._x = pts[1 - best]
        const os = ptS(S2, "_x")
        delete S2.P._x
        const seen = os[0] > 40 && os[0] < S2.w - 40 && os[1] > 90 && os[1] < S2.h - 90
        if (either && seen && drawn(pts[1 - best])) {
          // the other crossing makes the same triangle, flipped over: it is drawn dashed, and we say so
          S2.got.add("both")
          S2.keep[`both-${id}`] = S2.time
          S2.P._other = [...pts[1 - best]] as Vec
          for (const [at] of o.arcs!) addSeg(S2, at, "_other", { dash: true, grown: false, col: QUIET })
          say(S2, "Both crossings work. The other one gives the same triangle, flipped over.", "calm", 5)
        }
      }
      look(S)
    },
    // with both crossings shown, a moment longer to read it
    done: S => S.got.has("tap") && (!S.got.has("both") || S.time - (S.keep[`both-${id}`] ?? 0) > 3),
    advanceAfter: 1600,
  }
}

/** The lines from a new corner to the two it is joined to (they grow), with their lengths if given. */
export function joinTo(S: Scene, c: string, ends: [string, string?][], grow = false) {
  for (const [e, tex] of ends) addSeg(S, e, c, { grown: !grow, lab: tex ? { tex } : undefined })
}

/** The bearing of a crossing from a place (for arcs that must pass through it). */
export const brgTo = (from: Vec, to: Vec) => brgOf(from, to)
export { along, PINK }

/** An arc of a construction done alone: from which end, how wide, the side it stands for, and the bearing of each crossing that would do (in the same order for both arcs). */
export interface ArcAsk { at: string; r: number; side: string; through: number[] }

/**
 * Both arcs of a construction, done alone: the compasses lie on the ruler, and
 * the student opens them to one of the lengths, carries them to the end it
 * belongs to and draws, then does the other. Either can come first. A length
 * taken to the wrong end gets a word about which side goes from there.
 */
export function arcsAlone(id: string, say0: string, M: MapSpec, ends: ArcAsk[], o: { given: string; more?: (S: Scene) => void }): Beat {
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6
  const left = (S: Scene) => ends.filter(e => !S.got.has(`arc-${e.at}`))
  const start = (S: Scene) => { compOnRuler(S, M, 1.2); S.comp!.canOpen = true }
  return {
    id, say: say0,
    enter: S => {
      mapBoard(S, M)
      o.more?.(S)
      for (const e of ends) { const c = S.P[e.at]; if (c) S.arcMem = S.arcMem.filter(a => !same(a, c, e.r)) }
      start(S)
      let stage: "open" | "place" | "draw" | "wait" = "open", cur: ArcAsk | null = null, before = 0, saidAt = "", saidOpen = 1.2
      S.tick = S2 => {
        const K = S2.comp
        if (!K || stage === "wait" || S2.got.has("done")) return
        const rest = left(S2)
        if (stage === "open") {
          // the pencil clicks onto whichever length is nearer
          K.openAt = [...rest].sort((a, b) => Math.abs(a.r - K.open) - Math.abs(b.r - K.open))[0]?.r
          if (S2.drag) return
          if (!rest.some(e => near(e.r, K.open))) {
            if (near(K.open, saidOpen)) return
            saidOpen = K.open
            const drawn = ends.find(e => near(e.r, K.open))
            say(S2, drawn ? `The arc for $${drawn.side}$ is drawn already. Which side is left?` : `That's $${K.open.toFixed(1)}$ cm. Which side of the triangle do you want?`, "calm", 4)
            return
          }
          stage = "place"
          K.canOpen = false
          K.move = true
          return
        }
        if (stage === "place") {
          if (S2.drag || !K.on) return
          const e = rest.find(x => x.at === K.on && near(x.r, K.open))
          if (!e) {
            if (saidAt === K.on) return
            saidAt = K.on
            const w = ends.find(x => x.at === K.on)
            say(S2, w ? `From $${w.at}$ we need $${w.side}$, which is $${w.r}$ cm.` : "Put the point on an end of the line that has been drawn.", "wrong", 4.5)
            return
          }
          S2.keep[dirKey(e.at, e.r)] = K.dir
          cur = e
          stage = "draw"
          K.move = false
          K.draw = true
          onScreen(S2)
          S2.ruler = null
          before = S2.penArcs.length
          return
        }
        if (S2.drag || !cur) return
        const P = S2.P[cur.at], r = cur.r, mine = S2.penArcs.slice(before)
        if (!mine.length) return
        // it has to pass over a crossing that the other arc (if it is drawn) passes over too: above the line or below it, as the student likes
        const over = (e: ArcAsk, arcs: PenArc[]) => e.through.map(b => arcsCover(arcs, S2.P[e.at], e.r, b))
        const others = ends.filter(e => e !== cur && S2.got.has(`arc-${e.at}`)).map(e => over(e, S2.penArcs))
        if (!over(cur, mine).some((ok, k) => ok && others.every(x => x[k]))) {
          if (!S2.got.has(`short-${cur.at}${mine.length}`)) { S2.got.add(`short-${cur.at}${mine.length}`); say(S2, "Draw it further round, over where the corner could be.", "wrong", 3.4) }
          return
        }
        S2.got.add(`arc-${cur.at}`)
        S2.arcMem = [...S2.arcMem.filter(a => !same(a, P, r)), ...mine.map(a => ({ ...a }))]
        S2.note = null
        if (!left(S2).length) { S2.got.add("done"); return }
        // the first is done: a moment to see it, and the compasses go back to the ruler
        stage = "wait"
        saidAt = ""
        saidOpen = 1.2
        S2.timers.push({ at: S2.time + 1.1, fn: S3 => { start(S3); stage = "open" } })
      }
      S.eqFn = () => atom("given", o.given)
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 1400,
    walk: [
      { say: `Open the compasses to $${ends[0].r}$ cm on the ruler. That's $${ends[0].side}$.` },
      { say: `Put the point on $${ends[0].at}$, and turn the pencil round to draw an arc.` },
      { say: `Then do the same from $${ends[1].at}$, with $${ends[1].side} = ${ends[1].r}$ cm.` },
    ],
  }
}
