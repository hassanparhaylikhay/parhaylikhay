/**
 * Measuring and drawing angles: what the student works out for themselves
 * where the lesson used to say it, then exam questions and the check done
 * alone, with the protractor free from the start.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { ToolQ } from "../join"
import type { Vec } from "../geometry"
import { angleAlone, drawAlone } from "./alone"
import { type Fig, fig } from "./angle-kit"
import { BEATS } from "./beats-measure"
import { type Scene, along, brgOf } from "./scene"
import { type Beat, look, mapBoard, watch } from "./scale-kit"

export const OWN = rework(BEATS, {
  asks: {
    corner: { say: "Which letter of $BAC$ is the corner?", options: ["The middle one, $A$", "The first one, $B$"], no: "The angle is where the two lines meet.", hide: S => { delete S.nameCol.A } },
    "row-a": { say: "Which row do we read here?", options: ["The one with $0$ on $AB$", "The one with $180$ on $AB$"], no: "We count up from $0$, starting at one of the lines.", hide: S => { if (S.prot) S.prot = { ...S.prot, lit: null, find: undefined } } },
    "not-a": { say: "Can angle $BAC$ be $150^\\circ$?", options: ["No", "Yes"], no: "$150^\\circ$ is wider than a right angle. Is this angle?", hide: S => { S.squares = [] } },
  },
})

// ── exam questions, alone ────────────────────────────────────────────────

/** A triangle with the angle at `q` as asked: its two sides on bearings b1 and b2, so many cm long. */
const tri = (names: [string, string, string], b1: number, l1: number, b2: number, l2: number, prot: Vec, rest = 90): Fig => {
  const [p, q, r] = names
  return fig({ pts: { [q]: [0, 0], [p]: along([0, 0], b1, l1), [r]: along([0, 0], b2, l2) }, segs: [[p, q], [q, r], [r, p]], prot, noProt: true, rest })
}
/** 4024/12/O/N/23 Q14: angle ABC is 49°. */
const W23 = tri(["A", "B", "C"], 303, 8, 254, 10.6, [-1.4, -3.2])
/** 4024/12/O/N/17 Q23: AB upright, angle ABC is 98°. */
const W17 = tri(["A", "B", "C"], 0, 7.5, 98, 5, [2.6, -2])

const one = (id: string, say: string, names: [string, string, string], b1: number, l1: number, b2: number, l2: number, prot: Vec, ang: number, rest = 90) =>
  angleAlone(id, `${say}Measure angle $${names.join("")}$.`, tri(names, b1, l1, b2, l2, prot, rest), names[1], names[0], names[2], names.join(""), ang)
const NOW = "Now one like it. "

export const ALONE: ToolQ<Scene>[] = [
  {
    what: "measuring an angle",
    beats: titled("On your own", [
      watch("a1", "This one is yours. Here is triangle $ABC$.", S => { mapBoard(S, W23); look(S) }, 2.4),
      angleAlone("a1-ang", "Measure angle $ABC$.", W23, "B", "A", "C", "ABC", 49),
    ]),
    like: [one("a1-like", NOW, ["P", "Q", "R"], 20, 6.4, 88, 7, [3.4, -1.2], 68)],
  },
  {
    what: "measuring an angle wider than $90^\\circ$",
    beats: [
      watch("a2", "The diagram shows the triangle $ABC$.", S => { mapBoard(S, W17); look(S) }, 2.4),
      angleAlone("a2-ang", "Measure angle $ABC$.", W17, "B", "A", "C", "ABC", 98),
    ],
    like: [one("a2-like", NOW, ["P", "Q", "R"], 300, 5.6, 74, 6, [0.6, -1.4], 134)],
  },
]

// ── the check ────────────────────────────────────────────────────────────

/** A line to draw an angle on, along the page (or sloping). */
const base = (a: string, b: string, brg: number, target: number): Fig => fig({ pts: { [a]: [0, 0], [b]: along([0, 0], brg, 6) }, segs: [[a, b]], prot: [3, -1.2], noProt: true, rest: 90, room: [along([0, 0], target, 6)] })
const draw = (id: string, say: string, a: string, b: string, brg: number, value: number): Beat =>
  drawAlone(id, `${say}Draw an angle of $${value}^\\circ$ at $${a}$, above $${a}${b}$.`, base(a, b, brg, brg - value), a, b, ((brg - value) % 360 + 360) % 360, value, 6, { side: `The angle goes above $${a}${b}$. Turn the protractor round to that side.` })
/** A triangle with no angle marked: the name says which one. */
function named(id: string, say: string, P: Record<string, Vec>, name: string, prot: Vec): Beat {
  const at = (s: string) => { const [p, q, r] = [...s], d = Math.abs(brgOf(P[q], P[p]) - brgOf(P[q], P[r])); return Math.round(Math.min(d, 360 - d)) }
  const [p, q, r] = [...name], all = Object.keys(P)
  const others = all.filter(x => x !== q).map(x => { const [u, v] = all.filter(y => y !== x); return { name: `${u}${x}${v}`, v: at(`${u}${x}${v}`) } })
  const [a, b, c] = all
  return angleAlone(id, `${say}Measure angle $${name}$.`, fig({ pts: P, segs: [[a, b], [b, c], [c, a]], prot, noProt: true, rest: 90 }), q, p, r, name, at(name), { named: others })
}
export const CHECK: ToolQ<Scene>[] = [
  { what: "An angle less than $90^\\circ$", beats: [one("k1", "", ["D", "E", "F"], 35, 6.4, 90, 7, [3.4, -1.2], 55)], like: [one("k1-2", NOW, ["D", "E", "F"], 272, 7, 310, 6.6, [-3.4, -1.2], 38)] },
  { what: "An angle more than $90^\\circ$", beats: [one("k2", "", ["J", "K", "L"], 325, 5.6, 90, 6, [1.4, -1.2], 125)], like: [one("k2-2", NOW, ["J", "K", "L"], 270, 6, 52, 5.8, [-0.8, -1.2], 142)] },
  { what: "Drawing an angle less than $90^\\circ$", beats: [draw("k3", "", "P", "Q", 90, 65)], like: [draw("k3-2", NOW, "P", "Q", 90, 25)] },
  { what: "Drawing an angle more than $90^\\circ$", beats: [draw("k4", "", "S", "T", 90, 115)], like: [draw("k4-2", NOW, "S", "T", 90, 150)] },
  { what: "Finding the angle from its name", beats: [named("k5", "", { X: [0, 0], Y: [7.4, 0], Z: [2.2, 5.0] }, "XYZ", [3.6, -1.2])], like: [named("k5-2", NOW, { X: [0, 0], Y: [7.0, 1.0], Z: [4.8, 5.6] }, "YXZ", [3.6, -1.4])] },
]
