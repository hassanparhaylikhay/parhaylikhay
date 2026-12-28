/**
 * What the vector lessons share (Unit 7): arrows on a plain grid, vectors as
 * they are written, and the beat where the student draws one with a finger.
 *
 * Colours: an arrow's run is blue and its rise is pink, as in the translation
 * lesson. Where two vectors are added, each vector has one colour, in the
 * picture and in the working (a blue, b pink), and what they make is chalk.
 */

import { type ENode, atom, op, paren, row } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, CHALK, PINK, later } from "./scene"
import { type Beat, type Walk, stack } from "./kit"
import { type PlaneX, nm } from "./coord-kit"
import { type Board, type MovesSpec, also, field, hand, landed, putAway } from "./moves-kit"
import type { MArrow } from "./moves"

export type ArrowSpec = NonNullable<MovesSpec["arrows"]>[number]
export const plusV = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]]
export const timesV = (k: number, a: Vec): Vec => [k * a[0] || 0, k * a[1] || 0]

// ── as they are written ──────────────────────────────────────────────────

/** A vector's letter, bold as in print. */
export const bold = (s: string) => `\\mathbf{${s}}`
/** A vector by its two ends: PQ with an arrow over it. */
export const ends = (s: string) => `\\overrightarrow{${s}}`
/** A column vector in the working, all in one colour (its numbers can be lit: `${id}x`, `${id}y`). */
export const colN = (id: string, x: number | string, y: number | string, col?: string): ENode =>
  paren(`${id}p`, stack(`${id}s`, atom(`${id}x`, typeof x === "number" ? nm(x) : x, { col }), atom(`${id}y`, typeof y === "number" ? nm(y) : y, { col })))
export const eqs = (id: string, ...ns: ENode[]) => row([...ns.slice(0, 1), op(`${id}e`, "="), ...ns.slice(1)])
/** How far a vector goes, in words. */
export const way = (v: Vec) => {
  const x = v[0] ? `$${Math.abs(v[0])}$ ${v[0] > 0 ? "right" : "left"}` : "", y = v[1] ? `$${Math.abs(v[1])}$ ${v[1] > 0 ? "up" : "down"}` : ""
  return x && y ? `${x} and ${y}` : x || y || "nowhere"
}

// ── on the grid ──────────────────────────────────────────────────────────

/** A plain grid: no axes, as the papers print it for vectors. */
export const grid = (x0: number, x1: number, y0: number, y1: number) => (m: MovesSpec = {}, p: PlaneX = {}): Board => field(x0, x1, y0, y1)(m, { bare: "axes", ...p })
/** Its name goes on the side its run and rise are not on. */
export const sideOf = (v: Vec): 1 | -1 => (v[0] * v[1] < 0 ? -1 : 1)
/** A vector drawn from here. */
export const vec = (id: string, from: Vec, v: Vec, tex?: string, o: Partial<ArrowSpec> = {}): ArrowSpec => ({ id, a: from, b: plusV(from, v), tex, col: BLUE, side: sideOf(v), w: 3.4, ...o })
/** Its run in blue, then its rise in pink, with their numbers. */
export const arms = (id: string, from: Vec, v: Vec, at = 0): ArrowSpec[] => [
  ...(v[0] ? [{ id: `${id}x`, a: from, b: [from[0] + v[0], from[1]] as Vec, col: BLUE, tex: nm(v[0]), side: (v[0] * v[1] > 0 || !v[1] ? -1 : 1) as 1 | -1, at, dur: 1 }] : []),
  ...(v[1] ? [{ id: `${id}y`, a: [from[0] + v[0], from[1]] as Vec, b: plusV(from, v), col: PINK, tex: nm(v[1]), side: (v[0] * v[1] > 0 ? -1 : 1) as 1 | -1, at: at + (v[0] ? 0.9 : 0), dur: 1 }] : []),
]
/** The board, with a line of working beside it. */
export const withEq = (b: Board, f: (S: Scene) => ENode): Board => S => { b(S); S.eqFn = () => f(S) }

/** The arrow in the hand stays where it is, in its own colour. */
export function settle(S: Scene, o: Partial<MArrow> & { id: string }, wait = 0.35) {
  const [a, b] = landed(S)
  also(S, { arrows: [{ a, b, col: PINK, w: 3.4, side: sideOf([b[0] - a[0], b[1] - a[1]]), ...o, dur: 0.01 }] })
  later(S, wait, S2 => putAway(S2, "tool"))
}

/**
 * The student draws a vector: the finger goes down where it starts and lets go
 * where it ends (or two taps). It may be anywhere on the grid. What is wrong is
 * said in the numbers of the arrow they drew.
 */
export function drawVec(id: string, text: string, board: (tool: NonNullable<MovesSpec["tool"]>) => Board, o: {
  v: Vec
  name?: string
  /** the colour it keeps when it is right, and the side its name goes on */
  col?: string
  side?: 1 | -1
  slips?: { v: Vec; say: string }[]
  /** after what their arrow does: what to do about it */
  hint: string
  walk?: Walk
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  const [x, y] = o.v
  return hand(id, text, board({ k: "tip", draw: true, pts: [[0, 0], [0, 0]], want: o.v, at: 0 }), {
    check: (_S, m) => {
      if (m.k !== "slide") return null
      const [p, q] = m.v
      if (p === x && q === y) return true
      const own = o.slips?.find(s => s.v[0] === p && s.v[1] === q)
      if (own) return own.say
      if (p === -x && q === -y) return "That is the right length, but it points the opposite way."
      if (p === y && q === x) return "The numbers are the wrong way round. The top one is how far across."
      const went = `Your arrow goes ${way(m.v)}.`
      if (p === -x && q === y) return `${went} It should go ${x < 0 ? "left" : "right"}, not ${x < 0 ? "right" : "left"}.`
      if (p === x && q === -y) return `${went} It should go ${y < 0 ? "down" : "up"}, not ${y < 0 ? "up" : "down"}.`
      return `${went} ${o.hint}`
    },
    then: S => { settle(S, { id: "drawn", tex: o.name, ...(o.col ? { col: o.col } : {}), ...(o.side ? { side: o.side } : {}) }); o.then?.(S) },
    walk: o.walk, wait: o.wait,
  })
}

/** A column vector on the card of a question. */
export const pm = (x: number, y: number) => `\\begin{pmatrix}${nm(x)}\\\\${nm(y)}\\end{pmatrix}`
export { BLUE, CHALK, PINK }
