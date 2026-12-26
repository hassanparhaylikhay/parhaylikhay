/** Bearings worked out line by line: the figures (a place on a bearing, a North line at it), and the way back along a line. */

import type { Vec } from "../geometry"
import type { Work } from "./openwork"
import type { Part } from "./openwords"
import { go, trig } from "./trig-kit"

export const deg = (t: number | string) => `${t}^\\circ`
/** A bearing in its three figures. */
export const three = (b: number) => String(b).padStart(3, "0")
export const brg = (b: number) => `$${three(b)}^\\circ$`
/** A place on a bearing from another. */
export const on = (p: Vec, b: number, r: number): Vec => go(p, r, 90 - b)
/** A North line at a place, with its arrow. */
export const north = (from: string, to: string) => ({ a: from, b: to, id: from + to, par: 1, mid: 0.96, w: 1.6 })
export const NORTH = "\\text{North}"
export const endBrg = (b: number, name: string, dp = 0) => `Yes, the bearing of ${name} is $${b.toFixed(dp).padStart(dp ? 5 : 3, "0")}^\\circ$.`

/** Half a turn, asked before the line is written. */
export const halfTurn = (b: number): Part => ({ say: "To look back along the same line, how far do you turn?", right: "Half a turn, $180^\\circ$", wrong: [{ t: "A right angle, $90^\\circ$", say: "That faces sideways. To look back you turn right round." }], yes: `Yes. $${b}^\\circ$ is ${b >= 180 ? "more" : "less"} than $180^\\circ$, so ${b >= 180 ? "take $180^\\circ$ away" : "add $180^\\circ$"}.` })
/** What goes wrong with it. */
export const backSlips = (b: number, from: string, to: string): NonNullable<Work["slips"]> => {
  const v = b >= 180 ? b - 180 : b + 180
  return [
    { v: b, say: `That's the bearing of $${to}$ from $${from}$. You're standing at $${to}$.`, what: "where you stand" }, { v: 360 - b, say: "Don't take it from $360^\\circ$. Looking back is half a turn, $180^\\circ$.", what: "the way back" },
    { v: Math.abs(180 - b) === v ? NaN : Math.abs(180 - b), say: `$${b}^\\circ$ is less than $180^\\circ$, so add $180^\\circ$ to it.`, what: "the way back" }, { v: b + 180, say: "That's more than a full turn. Take $180^\\circ$ away.", what: "the way back" },
  ]
}
/** The bearing of `from` as seen from `to`, when the bearing of `to` from `from` is `b`. */
export const backWork = (b: number, from: string, to: string): Work => {
  const more = b >= 180, v = more ? b - 180 : b + 180
  return trig({ ways: [[{ v, as: `${b}${more ? "−" : "+"}180`, start: `${b}`, ask: halfTurn(b) }]], bearing: true, unit: "^\\circ", end: endBrg(v, `$${from}$ from $${to}$`), slips: backSlips(b, from, to) })
}
