/**
 * What the two reflection lessons share: a shape and its image in a mirror
 * line, the ties from each corner straight across the mirror, and the check at
 * the end of every drawing (the tracing paper is folded over it).
 */

import type { Vec } from "../geometry"
import { type Scene, CHALK, PINK } from "./scene"
import { nm } from "./coord-kit"
import type { Line2, MTie } from "./moves"
import { type MovesSpec, allGo, also, drop, fits, goes, landed, speak } from "./moves-kit"
import { act } from "./describe"

export const flip = (m: Line2) => ({ k: "flip" as const, m })
export const img = (m: Line2, A: Vec[]) => allGo(flip(m), A)
type Shapes = NonNullable<MovesSpec["shapes"]>
type Arrow = NonNullable<MovesSpec["arrows"]>[number]
/** A shape and its image. */
export const pair = (A: Vec[], m: Line2, o: { ring?: number; at?: number } = {}): Shapes => {
  const ring = o.ring === undefined ? undefined : [o.ring]
  return [{ id: "a", pts: A, name: "A", ring }, { id: "b", pts: img(m, A), col: PINK, name: "B", at: o.at ?? 0.9, ring }]
}
/** From a corner straight over the mirror to its image, with the squares on each side (over a slanted mirror, the diagonals of squares). */
export const tie = (id: string, p: Vec, m: Line2, at = 0): MTie & { at: number } => {
  const q = goes(flip(m), p), dx = Math.abs(q[0] - p[0]), dy = Math.abs(q[1] - p[1])
  return { id, a: p, b: q, marks: true, tex: nm(Math.max(dx, dy) / 2), at }
}
/** A plain line from a corner to the mirror, with its number of squares. */
export const half = (id: string, a: Vec, b: Vec, tex: string | undefined, col = CHALK, at = 0): Arrow => ({ id, a, b, plain: true, tex, col, side: a[0] < b[0] || a[1] < b[1] ? 1 : -1, at })
/** Once it is drawn, the paper folds over it: it fits. */
export const foldChecks = (A: Vec[], m: Line2, text: string, name?: string) => (S: Scene) => {
  drop(S, "t0", "t1", "t2", "t3", "w*")
  speak(S, "Let's check it by folding the paper over the mirror line.")
  act(S, flip(m), A, S2 => { fits(S2, landed(S2)); speak(S2, text) }, { wait: 0.9, mirrorName: name })
}
/** The working that a Show me how step draws. */
export const draws = (...arrows: Arrow[]) => (S: Scene) => also(S, { arrows })
