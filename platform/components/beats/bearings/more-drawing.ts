/**
 * Measuring and drawing bearings: what the student works out for themselves
 * where the lesson used to say it, then exam questions and the check done
 * alone, with the protractor free from the start. The lesson's own exam
 * questions, one job at a time, come first.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { ToolQ } from "../join"
import { bearingAlone, leftAlone, lineAlone } from "./alone"
import { BEATS } from "./beats-protractor"
import { type Scene, BLUE, addSeg, along } from "./scene"
import { type Beat, type MapSpec, cross, crossBeat, look, mapBoard, watch } from "./scale-kit"

export const OWN = rework(BEATS, {
  asks: {
    "which-row": { say: "Which row do we read here?", options: ["The one with $0$ on North", "The one with $180$ on North"], no: "A bearing starts at North, so we count up from $0$ there.", hide: S => { if (S.prot) S.prot = { ...S.prot, lit: null, find: undefined } } },
    "left-big": { say: "Is this bearing more or less than $180^\\circ$?", options: ["More than $180^\\circ$", "Less than $180^\\circ$"], no: "South is half a turn, $180^\\circ$. Does this one stop before South, or go past it?" },
    "left-full": { say: "What do the two angles make together?", options: ["$360^\\circ$", "$180^\\circ$"], no: "Together they go all the way round $A$.", hide: S => { S.eqFn = null } },
  },
})

// ── exam questions, alone ────────────────────────────────────────────────

/** 4024/11/M/J/20 Q21: B is 7.0 cm from A on a bearing of 128°. */
const S20: MapSpec = {
  pts: { A: [0, 0], B: along([0, 0], 128, 7) }, names: { A: "A", B: "B" }, norths: ["A", "B"], segs: [["A", "B"]],
  scale: "\\text{Scale: }2\\text{ cm to }1\\text{ km}", ruler: { zero: [-1.2, -6.2], len: 9 }, prot: [7.4, 1.4], rest: 270, room: [[11.4, 1], [6.6, 5.2]],
}
/** 4024/12/O/N/20 Q17: three boats; B is on a bearing of 330° from A. */
const W20: MapSpec = {
  pts: { A: [0, 0], B: along([0, 0], 330, 8.6), C: [-10.3, 1.8] }, names: { A: "A", B: "B", C: "C" }, norths: ["A"], segs: [["A", "B"], ["B", "C"], ["C", "A"]],
  scale: "", ruler: { zero: [-9, -2.4], len: 10 }, prot: [-7, -2.4], rest: 90,
}
/** 4024/12/M/J/20 Q9: B is 8.5 cm from A on a bearing of 084.5°; C on 140° from A and 235° from B. */
const TOWN_B = along([0, 0], 84.5, 8.5)
const TOWNS: MapSpec = {
  pts: { A: [0, 0], B: TOWN_B }, names: { A: "A", B: "B" }, norths: ["A", "B"], segs: [],
  scale: "\\text{Scale: }1\\text{ cm to }10\\text{ km}", ruler: { zero: [-0.4, -4.4], len: 11 }, prot: [4.2, -1.6], rest: 90,
  room: [along([0, 0], 140, 6.6), along(TOWN_B, 235, 8.6)],
}

/** A line already ruled from a place on a bearing. */
const ruled = (at: string, brg: number, far: number) => (S: Scene) => { S.P[`${at}${brg}`] = along(S.P[at], brg, far); addSeg(S, at, `${at}${brg}`, { col: BLUE }) }
/** Both lines drawn and the place tapped: C is on `b1` from `p` and on `b2` from `q`. */
function placeFrom(id: string, M: MapSpec, name: string, what: string, p: string, b1: number, f1: number, q: string, b2: number, f2: number, say = ""): Beat[] {
  const one = ruled(p, b1, f1), two = ruled(q, b2, f2), three = (v: number) => String(v).padStart(3, "0")
  return [
    lineAlone(`${id}-1`, `${say}${what} is on a bearing of $${three(b1)}^\\circ$ from $${p}$. Draw that line.`.trim(), M, p, b1, f1),
    lineAlone(`${id}-2`, `It is also on a bearing of $${three(b2)}^\\circ$ from $${q}$. Draw that line.`, M, q, b2, f2, one),
    crossBeat(`${id}-3`, `Now mark $${name}$.`, S => { mapBoard(S, M); one(S); two(S) }, cross(M.pts[p], b1, M.pts[q], b2), name, [b1, b2]),
  ]
}

/** Two places on a map of our own, one on a bearing from the other. */
const pair = (a: string, b: string, brg: number, len: number, prot: [number, number], rest = 90): MapSpec => ({
  pts: { [a]: [0, 0], [b]: along([0, 0], brg, len) }, names: { [a]: a, [b]: b }, norths: [a], segs: [[a, b]], scale: "", ruler: { zero: [0, -5], len: 9 }, prot, rest,
})
/** One place, with room for a line. */
const lone = (a: string, brg: number, prot: [number, number], rest = 90): MapSpec => ({ pts: { [a]: [0, 0] }, names: { [a]: a }, norths: [a], segs: [], scale: "", ruler: { zero: [0, -5], len: 9 }, prot, rest, room: [along([0, 0], brg, 5)] })
const measure = (id: string, a: string, b: string, brg: number, len: number, prot: [number, number], say = "", rest = 90) => bearingAlone(id, `${say}Measure the bearing of $${b}$ from $${a}$.`, pair(a, b, brg, len, prot, rest), a, brg, `${a}${b}`)
const draw = (id: string, a: string, brg: number, prot: [number, number], say = "", rest = 90) => lineAlone(id, `${say}Draw a line from $${a}$ on a bearing of $${String(brg).padStart(3, "0")}^\\circ$.`, lone(a, brg, prot, rest), a, brg, 5)
/** Two villages 7 cm apart, C to be found from both. */
const two = (b: number, b1: number, b2: number): MapSpec => { const B = along([0, 0], b, 7); return { pts: { A: [0, 0], B }, names: { A: "A", B: "B" }, norths: ["A", "B"], segs: [], scale: "", ruler: { zero: [0, -5], len: 9 }, prot: [3.5, -1.9], rest: 90, room: [along([0, 0], b1, 7), along(B, b2, 7)] } }
const NOW = "Now one like it. "

export const ALONE: ToolQ<Scene>[] = [
  {
    what: "measuring a bearing",
    beats: titled("On your own", [
      watch("a1", "This one is yours. The diagram shows the positions of two ships, $A$ and $B$.", S => { mapBoard(S, S20); look(S) }, 2.8),
      bearingAlone("a1-brg", "Measure the bearing of $B$ from $A$.", S20, "A", 128, "AB"),
    ]),
    like: [measure("a1-like", "P", "Q", 72, 6, [3, -1.6], NOW)],
  },
  {
    what: "a bearing past $180^\\circ$",
    beats: [
      watch("a2", "The diagram shows the positions of three boats $A$, $B$ and $C$.", S => { mapBoard(S, W20); look(S) }, 2.8),
      bearingAlone("a2-brg", "By measurement, find the bearing of $B$ from $A$.", W20, "A", 330, "AB"),
    ],
    like: [measure("a2-like", "P", "Q", 255, 6, [-6.4, 0.8], NOW, 270)],
  },
  {
    what: "finding a place from two bearings",
    beats: [
      watch("a3", "The scale drawing shows the positions of town $A$ and town $B$.", S => { mapBoard(S, TOWNS); look(S) }, 2.6),
      ...placeFrom("a3", TOWNS, "C", "Town $C$", "A", 140, 6.6, "B", 235, 8.6),
    ],
    like: placeFrom("a3b", two(80, 125, 240), "C", "Village $C$", "A", 125, 7, "B", 240, 7, NOW),
  },
]

// ── the check ────────────────────────────────────────────────────────────

export const CHECK: ToolQ<Scene>[] = [
  { what: "Measuring a bearing", beats: [measure("k1", "P", "Q", 64, 6, [3.2, -1.6])], like: [measure("k1-2", "P", "Q", 143, 6, [6.4, 0.6], NOW, 270)] },
  { what: "Measuring one past $180^\\circ$", beats: [measure("k2", "R", "S", 285, 6, [-2.6, -1.6])], like: [measure("k2-2", "R", "S", 220, 6, [-6.4, 0.8], NOW, 270)] },
  {
    what: "The angle on the left of North",
    beats: [leftAlone("k3", "How big is the angle on the left of North?", pair("P", "Q", 295, 5, [0, -3]), "P", 295)],
    like: [leftAlone("k3-2", "Now one like it. How big is the angle on the left of North?", pair("P", "Q", 218, 5, [0, -3]), "P", 218)],
  },
  { what: "Drawing a bearing", beats: [draw("k4", "T", 125, [6, 0.8], "", 270)], like: [draw("k4-2", "T", 48, [3, -1.6], NOW)] },
  {
    what: "Finding a place from two bearings",
    beats: placeFrom("k5", two(95, 55, 315), "C", "Village $C$", "A", 55, 7, "B", 315, 7),
    like: placeFrom("k5b", two(88, 130, 230), "C", "Village $C$", "A", 130, 7, "B", 230, 7, "One more like it. "),
  },
]
