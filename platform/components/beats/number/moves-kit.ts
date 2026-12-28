/**
 * What the transformation lessons (Unit 7) share: beats done with the hand on
 * the coordinate plane. The student slides, folds or turns the tracing paper
 * (or pulls a shape along its rays), taps where each corner goes, taps the
 * shape that fits, or writes down what happened and watches the board do
 * exactly that.
 *
 * Colours: the shape we start from is blue, where it ends up is pink, and what
 * is in the hand is yellow. A step's run is blue and its rise is pink, as in
 * the coordinate lessons.
 */

import { atom, op, paren, row, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, type Verdict, BLUE, CHALK, PINK, YELLOW, c, later, resetBeat, say } from "./scene"
import { type Beat, type Walk, askBoxes, look, multiBox, room, roomCol, slipper, stack } from "./kit"
import { type PlaneX, br, nm, plane } from "./coord-kit"
import { speak } from "./openboard"
import { type Loose, type MShape, type Motion, type Moves, type MovesSpec, type Tool, allGo, also, drop, goBack, goes, landed, motionOf, moves, perform, putAway, samePlace, toolRests, wideOf } from "./moves"

export type Board = (S: Scene) => void
/** A coordinate plane over this range, with shapes and a tool on it. */
export const field = (x0: number, x1: number, y0: number, y1: number) => (m: MovesSpec = {}, p: PlaneX = {}): Board => S => { plane(x0, x1, y0, y1)(p)(S); moves(S, m) }
/** The plane on its own, in the middle. */
export const on = (b: Board): Board => S => { resetBeat(S); room(S, false, 0); b(S) }
/** The plane with the keys (beside it on a wide screen, under it on a phone). */
export const typing = (b: Board): Board => S => { resetBeat(S); roomCol(S, 3); b(S) }
/** The plane with word chips, or a line of working, beside it (under it on a phone). */
export const beside = (b: Board, eq = 2.4): Board => S => { resetBeat(S); if (S.w < 760) room(S, false, eq); else roomCol(S, 3); b(S) }

// ── vectors as they are written ──────────────────────────────────────────

/** A column vector in a sentence: the run blue over the rise pink. */
export const colV = (x: number | string, y: number | string, plain = false) => { const t = (v: number | string, col: string) => { const s = typeof v === "number" ? nm(v) : v; return plain ? s : `\\color{${col}}{${s}}` }; return `\\begin{pmatrix}${t(x, BLUE)}\\\\${t(y, PINK)}\\end{pmatrix}` }
/** The step in the hand, as numbers that follow it (they stay when it is put down and put away). */
export const heldVec = (S: Scene, was: Vec = [0, 0]): ENode => { const T = S.moves?.tool; if (T) { S.vals.hvx = T.v[0]; S.vals.hvy = T.v[1] } return vecNode("lv", S.vals.hvx ?? was[0], S.vals.hvy ?? was[1]) }
/** The same in the working: pieces that can be lit (`${id}x`, `${id}y`). */
export const vecNode = (id: string, x: number | string, y: number | string, o: { plain?: boolean; xp?: boolean; yp?: boolean } = {}): ENode =>
  paren(`${id}p`, stack(`${id}s`, atom(`${id}x`, typeof x === "number" ? nm(x) : x, { col: o.plain ? undefined : BLUE, pulse: o.xp }), atom(`${id}y`, typeof y === "number" ? nm(y) : y, { col: o.plain ? undefined : PINK, pulse: o.yp })))
/** Two boxes in a column, to type a vector in. */
export const vecBoxes = (S: Scene, i = 0): ENode => paren("vbp", stack("vbs", multiBox(S, i), multiBox(S, i + 1)))

// ── right ────────────────────────────────────────────────────────────────

/** It fits: green opens round the shape and fades. */
export function fits(S: Scene, pts: Vec[]) { S.note = null; S.flashGood = 1; S.touched = "graph"; S.vals.mvOk = S.time; S.saved.mvOkPts = pts }
/** Nothing on the plane can be moved or tapped any more. */
export function rest(S: Scene) {
  const M = S.moves
  if (M) { if (M.tool) M.tool.open = false; if (M.road) M.road.open = false; if (M.pin) M.pin.drag = false; if (M.mirror) M.mirror.drag = null; M.tap = null; M.tapWant = undefined }
  if (S.graph) { S.graph.tap = null; S.graph.want = undefined }
}
/** The shape is left where the paper has brought it, and the paper is lifted off. */
export function leave(S: Scene, s: Omit<MShape, "pts"> & { pts?: Vec[] }, wait = 0.35) {
  const pts = s.pts ?? landed(S)
  also(S, { shapes: [{ col: PINK, print: true, ...s, pts, at: 0 }] })
  later(S, wait, S2 => putAway(S2, "tool"))
}

/** What the student has made: the paper's motion, or (no paper) a reflection in the mirror where it is now. */
const doing = (S: Scene): Motion | null => motionOf(S) ?? (S.moves?.mirror ? { k: "flip", m: S.moves.mirror.m } : S.moves?.pin ? { k: "turn", c: S.moves.pin.at, deg: 0 } : null)

// ── a job for the hand ───────────────────────────────────────────────────

/**
 * The student moves the paper (or the pin, or the mirror) until it is right.
 * `check` is asked each time they let go: true, what is wrong, or null when
 * there is nothing to say yet.
 */
export function hand(id: string, text: string, board: Board, o: {
  check: (S: Scene, m: Motion, M: Moves) => true | string | null
  then?: (S: Scene) => void
  walk?: Walk
  wait?: number
  /** while it is being moved */
  live?: (S: Scene, m: Motion) => void
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board(S)
      const slip = slipper(o.walk), M = S.moves!
      const look1 = (S2: Scene, done: boolean) => {
        const m = doing(S2)
        if (!m || S2.got.has("moved")) return
        o.live?.(S2, m)
        if (!done) return
        const r = o.check(S2, m, S2.moves!)
        if (r === null) return
        if (r !== true) { slip(S2, r); return }
        S2.got.add("moved")
        rest(S2)
        // (it clicks into place first)
        const settle = (S3: Scene) => { if (!toolRests(S3)) { later(S3, 0.08, settle); return } S3.got.add("fits"); if (S3.moves?.tool) fits(S3, landed(S3)); else { S3.note = null; S3.flashGood = 1; S3.touched = "graph" } o.then?.(S3) }
        settle(S2)
      }
      if (M.tool) M.tool.onMove = look1
      if (M.pin?.drag) M.pin.onDrop = (S2, _at, done) => look1(S2, done)
      if (M.mirror?.drag) M.mirror.onDrop = (S2, _m, done) => look1(S2, done)
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("fits"),
    advanceAfter: o.wait ?? 3400,
    walk: o.walk,
  }
}
/** The paper has to fit on this shape. */
export const fitsOn = (to: Vec[], why: (S: Scene, m: Motion) => string | null = () => null) => (S: Scene, m: Motion): true | string | null => (samePlace(landed(S), to) ? true : why(S, m))

/** To play with: the arrow comes once they have moved it a few times, and what they have seen is said. */
export function playWith(id: string, text: string, board: Board, o: { times?: number; says: string; then?: (S: Scene) => void; live?: (S: Scene, m: Motion) => void; next?: Record<number, string>; /** where a test takes the mirror or the pin */ spots?: Vec[]; still?: (T: Tool) => boolean; /** (for the tests) where the tool is pulled to, one after another */ wants?: (number | Loose | Vec)[] }): Beat {
  return {
    id, say: text, free: true, minPlay: 4,
    enter: S => {
      board(S)
      let n = 0
      // (for the tests: somewhere to take it next)
      const wants = () => { const M = S.moves, to = o.spots?.[n % o.spots.length] ?? null; if (M?.mirror?.drag) M.mirror.want = to; else if (M?.pin?.drag) M.pin.want = to; else if (T && !S.moves?.pin?.drag && !S.moves?.mirror?.drag) T.want = o.wants ? o.wants[n % o.wants.length] : T.k === "slide" || T.k === "tip" ? ([[3, 2], [-2, 1], [1, -2]] as Vec[])[n % 3] : T.k === "turn" ? [90, -90, 180][n % 3] : T.k === "fold" ? (n % 2 ? 0 : 1) : [2, 1, 2.5][n % 3] }
      const T = S.moves!.tool, on1 = (S2: Scene, done: boolean) => {
        const m = doing(S2)
        if (m) o.live?.(S2, m)
        if (!done || (T && o.still?.(T))) return
        n++
        wants()
        if (o.next?.[n]) speak(S2, o.next[n])
        if (n === (o.times ?? 2)) { S2.got.add("moved"); S2.got.add("fits"); speak(S2, o.says); o.then?.(S2) }
      }
      if (T) T.onMove = on1
      wants()
      if (S.moves?.pin?.drag) S.moves.pin.onDrop = (S2, _a, done) => on1(S2, done)
      if (S.moves?.mirror?.drag) S.moves.mirror.onDrop = (S2, _a, done) => on1(S2, done)
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("fits"),
  }
}

// ── tapping a shape ──────────────────────────────────────────────────────

/** Which shape is it? A wrong one is tried on: `show` does it, and what went wrong is said. */
export function pickShape(id: string, text: string, board: Board, o: { from: string[]; right: string; why: Record<string, string>; show?: (S: Scene, id: string) => void; then?: (S: Scene) => void; wait?: number; walk?: Walk }): Beat {
  return {
    id, say: text,
    enter: S => {
      board(S)
      const slip = slipper(o.walk), M = S.moves!
      M.tap = o.from; M.tapWant = o.right
      M.onTap = (S2, k) => {
        if (S2.got.has("moved")) return
        if (k !== o.right) { slip(S2, o.why[k] ?? "Not that one."); o.show?.(S2, k); return }
        const s = S2.moves!.shapes.find(q => q.id === k)
        S2.note = null; S2.flashGood = 1; S2.touched = "graph"
        rest(S2); S2.got.add("moved"); if (s) fits(S2, s.pts); o.then?.(S2)
      }
      look(S)
    },
    done: S => S.got.has("moved"),
    advanceAfter: o.wait ?? 3600,
    walk: o.walk,
  }
}

// ── tapping places on the grid ───────────────────────────────────────────

/** Tap these places, in any order: `each` says or shows something for every one that is found. */
export function tapSpots(id: string, text: string, board: Board, o: {
  spots: Vec[]
  why: (S: Scene, p: Vec) => string
  each?: (S: Scene, i: number, left: number) => void
  then?: (S: Scene) => void
  /** a dot is left on each one that is found, in this colour */
  dot?: string
  need?: number
  walk?: Walk
  wait?: number
  /** seconds before `then`, for what the last one shows */
  rest?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board(S)
      const G = S.graph!, got: number[] = [], slip = slipper(o.walk), need = o.need ?? o.spots.length
      const wants = () => { G.want = o.spots.filter((_, i) => !got.includes(i)).map(p => `${p[0]},${p[1]}`) }
      G.tap = "grid"; G.snap = [1, 1]
      wants()
      S.onGraph = (S2, h) => {
        if (h.x === undefined || h.y === undefined || S2.got.has("moved")) return
        const i = o.spots.findIndex(p => p[0] === h.x && p[1] === h.y)
        if (i < 0) { slip(S2, o.why(S2, [h.x, h.y])); return }
        if (got.includes(i)) return
        got.push(i); S2.note = null; S2.flashGood = 0.7; S2.touched = "graph"
        if (o.dot) also(S2, { shapes: [{ id: `spot${i}`, pts: [o.spots[i]], open: true, dots: true, col: o.dot, at: 0, dur: 0.01 }] })
        o.each?.(S2, i, need - got.length)
        wants()
        if (got.length < need) return
        S2.got.add("moved"); rest(S2)
        later(S2, o.rest ?? 0.2, S3 => { S3.got.add("found"); o.then?.(S3) })
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("found"),
    advanceAfter: o.wait ?? 3400,
    walk: o.walk,
  }
}

// ── drawing an image ─────────────────────────────────────────────────────

/** The same shape and size, only somewhere else. */
export const shifted = (a: Vec[], b: Vec[]) => { const low = (ps: Vec[]) => [...ps].sort((p, q) => p[0] - q[0] || p[1] - q[1]), [x, y] = [low(a), low(b)], d: Vec = [y[0][0] - x[0][0], y[0][1] - x[0][1]]; return samePlace(allGo({ k: "slide", v: d }, a), b) }
/**
 * The student draws the image: they tap where each corner goes, as they would
 * mark it on the paper. `guide`: one corner at a time (the corner that is asked
 * about has a ring), else in any order, a corner tapped again is rubbed out,
 * and the shape is read once it has all its corners.
 */
export function plot(id: string, text: string, board: Board, o: {
  from: Vec[]
  to: Vec[]
  /** the image's letter */
  name?: string
  guide?: boolean
  /** what students do in its place, and what to say */
  slips?: { m: Motion | Vec[]; say: string }[]
  other: string
  /** said when the whole shape is right but it is in the wrong place */
  moved?: string
  walk?: Walk
  then?: (S: Scene) => void
  wait?: number
  /** guided: said when each corner is right (after the first: the next corner) */
  each?: (S: Scene, i: number) => void
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board(S)
      const G = S.graph!, n = o.to.length, got: Vec[] = [], slip = slipper(o.walk)
      const same = (a: Vec, b: Vec) => a[0] === b[0] && a[1] === b[1]
      const wrongs = (o.slips ?? []).map(s => ({ pts: Array.isArray(s.m) ? s.m : allGo(s.m, o.from), say: s.say }))
      const dotOf = (p: Vec, col: string): MShape & { at: number; dur: number } => ({ id: `tap${p[0]},${p[1]}`, pts: [p], open: true, dots: true, col, at: 0, dur: 0.01 })
      const ringAt = (S2: Scene, i: number | null) => { const M = S2.moves!, s = M.shapes.find(q => q.pts.length === o.from.length && q.pts.every((p, k) => same(p, o.from[k]))); if (s) s.ring = i === null ? undefined : [i] }
      const wants = (S2: Scene) => { S2.graph!.want = (o.guide ? o.to.slice(got.length) : o.to.filter(p => !got.some(q => same(p, q)))).map(p => `${p[0]},${p[1]}`) }
      G.tap = "grid"; G.snap = [1, 1]
      const finish = (S2: Scene) => {
        S2.got.add("moved")
        rest(S2); ringAt(S2, null)
        drop(S2, "tap*")
        also(S2, { shapes: [{ id: "image", pts: o.to, col: PINK, name: o.name, dur: 1.3 }] })
        later(S2, 1.3, S3 => { fits(S3, o.to); S3.got.add("drawn"); o.then?.(S3) })
      }
      const tap = (S2: Scene, p: Vec) => {
        if (S2.got.has("moved") || S2.got.has("judging")) return
        if (o.guide) {
          const i = got.length
          if (got.some(q => same(p, q))) return
          if (!same(p, o.to[i])) {
            also(S2, { shapes: [dotOf(p, CHALK)] }); later(S2, 0.9, S3 => drop(S3, `tap${p[0]},${p[1]}`))
            slip(S2, wrongs.find(w => w.pts[i] && same(w.pts[i], p))?.say ?? (o.to.some(q => same(p, q)) ? "That is where another corner goes. Look at the corner with the ring." : o.other))
            return
          }
          got.push(p); S2.note = null; S2.flashGood = 0.6; S2.touched = "graph"
          also(S2, { shapes: [dotOf(p, PINK)] })
          o.each?.(S2, i)
          if (got.length === n) { finish(S2); return }
          ringAt(S2, got.length); wants(S2)
          return
        }
        const at = got.findIndex(q => same(p, q))
        if (at >= 0) { got.splice(at, 1); drop(S2, `tap${p[0]},${p[1]}`); wants(S2); return }
        got.push(p); S2.note = null
        also(S2, { shapes: [dotOf(p, YELLOW)] })
        wants(S2)
        if (got.length < n) return
        if (samePlace(got, o.to)) { finish(S2); return }
        // the shape they have drawn is looked at as a whole, then what is right stays
        S2.got.add("judging")
        later(S2, 0.5, S3 => {
          S3.got.delete("judging")
          const w = wrongs.find(q => samePlace(q.pts, got)), good = got.filter(q => o.to.some(t => same(q, t)))
          slip(S3, w?.say ?? (o.moved && !good.length && shifted(got, o.to) ? o.moved : null) ?? (good.length === n - 1 ? "One corner is in the wrong place." : good.length ? `${good.length} of the corners ${good.length === 1 ? "is" : "are"} right. ${o.other}` : o.other))
          for (const q of got.filter(q2 => !good.some(t => same(q2, t)))) drop(S3, `tap${q[0]},${q[1]}`)
          got.splice(0, got.length, ...good)
          wants(S3)
        })
      }
      S.onGraph = (S2, h) => { if (h.x !== undefined && h.y !== undefined) tap(S2, [h.x, h.y]) }
      if (o.guide) ringAt(S, 0)
      wants(S)
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("drawn"),
    advanceAfter: o.wait ?? 3200,
    walk: o.walk,
  }
}

// ── writing a vector ─────────────────────────────────────────────────────

/** Does it stay on the plane? (a wrong answer is only acted out where it can be seen) */
const inView = (S: Scene, ps: Vec[]) => { const G = S.graph!; return ps.some(p => p[0] >= G.x0 && p[0] <= G.x1 && p[1] >= G.y0 && p[1] <= G.y1) }

/**
 * A column vector typed into two boxes. When it is wrong and there is a sheet
 * of tracing paper on the board, the paper does what the student wrote, so they
 * see where that goes, and then it comes back.
 */
export function askVec(id: string, text: string, board: Board, o: {
  v: Vec
  lead?: ENode[]
  after?: ENode[]
  above?: (S: Scene) => ENode
  slips?: { v: Vec; say: string }[]
  walk: Walk
  then?: (S: Scene) => void
  wait?: number
  /** the shape the paper starts on: it slides by whatever is typed */
  act?: boolean
  dec?: boolean
  /** (other names for the two parts, where across and up are not what they are) */
  other?: string
  /** said when neither number is right and nothing else explains it */
  miss?: string
}): Beat {
  const [x, y] = o.v, eq = (a: number, b: number) => Math.abs(a - b) < 1e-9
  const b = askBoxes(id, text, board, {
    n: 2, shape: "split", typed: `${nm(x)}\n${nm(y)}`, answer: x, boxNeg: [true, true], boxDec: o.dec ? [true, true] : undefined,
    check: (_S, [p, q]): Verdict => {
      if (eq(p, x) && eq(q, y)) return { v: "right" }
      const own = o.slips?.find(s => eq(p, s.v[0]) && eq(q, s.v[1]))
      if (own) return { v: "wrong", say: own.say }
      if (eq(p, y) && eq(q, x)) return { v: "wrong", say: "The numbers are the wrong way round. How far across goes on the top." }
      if (eq(p, -x) && eq(q, -y)) return { v: "wrong", say: "That goes back the other way. Check both signs." }
      if (eq(p, -x) && eq(q, y) && x) return { v: "wrong", say: x < 0 ? "It goes to the left, so the top number is negative." : "It goes to the right, so the top number is positive." }
      if (eq(p, x) && eq(q, -y) && y) return { v: "wrong", say: y < 0 ? "It goes down, so the bottom number is negative." : "It goes up, so the bottom number is positive." }
      if (o.other) return { v: "wrong", say: o.other }
      if (eq(p, x)) return { v: "wrong", say: "The top number is right. Count again how far up or down it goes." }
      if (eq(q, y)) return { v: "wrong", say: "The bottom number is right. Count again how far across it goes." }
      return { v: "wrong", say: o.miss ?? "Pick one corner. Count from it to the same corner of the image." }
    },
    form: S => row([...(o.lead ?? []), vecBoxes(S), ...(o.after ?? [])]),
    above: o.above, walk: o.walk, then: o.then ? S => o.then!(S) : undefined, wait: o.wait,
  })
  return {
    ...b,
    enter: S => {
      b.enter(S)
      // (on a phone the boxes stand beside the plane; a longer line goes under it, and so does any line under a plain grid)
      const line = [...(o.lead ?? []), ...(o.after ?? [])], long = line.length > 2 || line.reduce((w, q) => w + (q.k === "a" ? wideOf(q.tex) : 0), 0) > 2.2 || (!!S.graph?.bare && !o.above)
      if (S.w < 760) { if (long) S.room.eq = 3.3; else S.room.aside = 88 }
      const T = S.moves?.tool
      if (!o.act || !T || T.k !== "slide" || !S.input) return
      T.open = false
      S.input.onWrong = S2 => {
        const vals = S2.input!.boxes.map(t => Number(t.replace(/−/g, "-"))), v: Vec = [vals[0], vals[1]], M = S2.moves
        if (!M?.tool || !v.every(Number.isFinite) || !inView(S2, allGo({ k: "slide", v }, M.tool.pts))) return
        perform(S2, { v }, 1.5, S3 => later(S3, 2.1, S4 => { if (S4.input?.state !== "right") goBack(S4, 0.9) }))
      }
      const was = S.input.onRight
      S.input.onRight = S2 => { const T2 = S2.moves?.tool; if (T2) perform(S2, { v: o.v }, 1.5, S3 => { fits(S3, landed(S3)); rest(S3) }); was?.(S2) }
    },
  }
}
/** A vector's working: (3, −2) + the vector, written out: 3 + (−5), −2 + 4. */
export const plus = (a: number, b: number) => `${nm(a)} + ${br(b)}`

export { allGo, also, atom, drop, goBack, goes, landed, later, moves, motionOf, op, perform, putAway, row, samePlace, say, speak, c }
export type { Loose, MovesSpec, Motion }
