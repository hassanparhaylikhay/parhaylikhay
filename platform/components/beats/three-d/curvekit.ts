/**
 * Shared pieces for the lessons with curved solids side by side or joined
 * (5.4 Pyramids, cones and spheres; 5.5 Compound solids): a board of curved
 * solids, each where it stands; which one a tap is on; a cone's labelled
 * parts (its middle, its point and the edge of its base); words written on
 * the board; the calculator question; and a run of timed steps.
 */

import type { Vec } from "../geometry"
import type { WalkStep } from "../walk"
import type { ENode } from "../equation"
import { VOL_KEYS } from "../calc"
import { type Scene, type V3, CHALK, resetBeat, goodView, proj, inPoly } from "./scene"
import { type Beat, askBeat, num } from "./kit"
import { type Curved, placedBounds, place, curvedCloud, hull } from "./solids"

export const UNIT: Record<string, string> = { cm: "\\text{ cm}", cm2: "\\text{ cm}^2", cm3: "\\text{ cm}^3" }

/**
 * A board of curved solids (and any named points), the view turned to
 * `view` and fitted round all of them. `extra` adds points to fit round
 * that no solid has yet (where a cone will be lifted to).
 */
export function curvedBoard(S: Scene, solids: Curved[], o: { pts?: Record<string, V3>; names?: Partial<Record<string, string>>; view?: [number, number]; extra?: V3[]; rect?: boolean } = {}) {
  resetBeat(S)
  S.box = null
  S.pyr = null
  for (const n of Object.keys(S.P3)) delete S.P3[n]
  S.faces = null
  S.curveds = solids
  solids.forEach((c, i) => placedBounds(c).forEach((p, j) => { S.P3[`_k${i}_${j}`] = p }))
  ;(o.extra ?? []).forEach((p, j) => { S.P3[`_x${j}`] = p })
  Object.assign(S.P3, o.pts ?? {})
  S.fitPts = Object.keys(S.P3)
  S.names = o.names ?? {}
  const v = o.view ?? [-28, 16]
  goodView(S, ...v)
  // fitted round a sphere through its points, so turning it anywhere never puts a letter or a length off the screen;
  // a wide board with no letters at its edges (`rect`) is fitted to how it looks from the start, so it is drawn bigger
  S.fitRect = o.rect && S.w >= 560 ? v : null
}

/** Which curved solid a screen point is on (the front one first), or −1. */
export function curvedHit(S: Scene, p: Vec): number {
  for (let i = S.curveds.length - 1; i >= 0; i--) {
    const c = S.curveds[i]
    if ((c.op ?? 1) < 0.5) continue
    const H = hull(curvedCloud(c).map(q => proj(S, place(c, q))))
    if (inPoly(p, H)) return i
  }
  return -1
}

/** A cone's points where it stands: the middle of its base, its point, and the edge of its base (towards `side`). */
export function coneParts(c: Curved, side: V3 = [-1, 0, 0]): { O: V3; T: V3; R: V3 } {
  const s = Math.hypot(side[0], side[1]) || 1
  return { O: place(c, [0, 0, 0]), T: place(c, [0, 0, c.h]), R: place(c, [(side[0] / s) * c.r, (side[1] / s) * c.r, 0]) }
}

/** Words written on the board at a world point (a result on its part). */
export const tag = (S: Scene, key: string, at: V3, tex: string, col = CHALK, pulse = false) => { S.tags = [...S.tags.filter(t => t.key !== key), { key, at, tex, col, pulse }] }

/** A number typed on the calculator keys: `lead = [box] unit`, under the working so far when there is some; `then` writes the result on the board. */
export function ask(id: string, text: string, board: (S: Scene) => void, o: {
  lead: string; col?: string; unit?: keyof typeof UNIT; answer: number; shown?: string; typed?: string
  sf?: number; dp?: number; piForm?: boolean; slips?: { v: number; say: string }[]; walk: WalkStep<Scene>[]; then?: (S: Scene) => void; above?: () => ENode; rightNote?: string
  /** the calculator's keys (default: the volume keys, with x³) */
  keys?: string[][]
}): Beat {
  const unit = o.unit ? UNIT[o.unit] : ""
  return askBeat(id, text, S => { board(S); S.keyRows = 3; S.keySet = o.keys ?? VOL_KEYS }, {
    name: o.lead, col: o.col ?? CHALK, answer: o.answer, shown: `${o.shown ?? num(o.answer)}${unit}`, typed: o.typed ?? String(o.answer),
    exact: !o.sf && o.dp === undefined && !o.piForm, sf: o.sf, dp: o.dp, piForm: o.piForm, slips: o.slips, walk: o.walk, after: unit || undefined, then: o.then,
    above: o.above ? () => o.above!() : undefined, rightNote: o.rightNote,
  })
}

/** Run something over time: `set(S, t)` with t from 0 to 1, after a pause. */
export const over = (S: Scene, dur: number, set: (S: Scene, t: number) => void, wait = 0.4, end?: (S: Scene) => void) =>
  S.acts.push({ dur: wait }, { dur, run: (S2, _e, t) => set(S2, t), end: S2 => { set(S2, 1); end?.(S2) } })
/** Things to do in turn, a pause before each. */
export const inTurn = (S: Scene, steps: [number, (S: Scene) => void][]) => { for (const [wait, fn] of steps) S.acts.push({ dur: wait, end: fn }) }
/** Smooth start and end. */
export const ease = (t: number) => t * t * (3 - 2 * t)
