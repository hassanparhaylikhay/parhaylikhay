/** Figures on a circle for angle questions: each point by its degrees round from the right. */

import type { Vec } from "../geometry"
import { type AngleFig, onCircle, polar } from "./chase"

/** Points on a circle with centre O. `more`: points off it; `lines`: O is a letter in them where they pass through it. */
export const round = (on: Record<string, number>, lines: string[], angles: string[], o: { more?: Record<string, Vec>; c?: string | null } & Partial<AngleFig> = {}): AngleFig => {
  const { more, c = "O", ...rest } = o
  return { at: { ...(c ? { [c]: [0, 0] as Vec } : {}), ...onCircle(on), ...more }, lines, angles, circle: { ...(c ? { c } : {}), on: Object.keys(on).join("") }, ...rest }
}
/** A point on the tangent at `t` degrees, this far along it (+: on round). */
export const along = (t: number, d: number): Vec => { const p = polar([0, 0], 1, t), q = polar([0, 0], 1, t + 90); return [p[0] + q[0] * d, p[1] + q[1] * d] }
