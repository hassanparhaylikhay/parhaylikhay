/**
 * What the two rotation lessons share: a shape and its image after a turn, the
 * steps from the centre to a corner (across in blue, then up or down in pink)
 * and the same steps after the turn, what students do in place of the right
 * turn, and the check at the end of every drawing (the paper is turned).
 */

import type { Vec } from "../geometry"
import { type Scene, BLUE, PINK, YELLOW } from "./scene"
import { type Beat, type Walk, look, slipper } from "./kit"
import { nm } from "./coord-kit"
import { type MPin, type Motion, beside as numSide, leanOf } from "./moves"
import { type MovesSpec, type field, allGo, drop, fits, goes, landed, later, on, rest, speak } from "./moves-kit"
import { act, degSay, level, upright } from "./describe"

export const CW = -90, ACW = 90
export const turn = (c: Vec, deg: number) => ({ k: "turn" as const, c, deg })
export const turned = (c: Vec, deg: number, A: Vec[]) => allGo(turn(c, deg), A)
type Shapes = NonNullable<MovesSpec["shapes"]>
type Arrows = NonNullable<MovesSpec["arrows"]>
/** A shape and its image. */
export const pair = (A: Vec[], c: Vec, deg: number, o: { at?: number; ring?: number; b?: string } = {}): Shapes => {
  const ring = o.ring === undefined ? undefined : [o.ring]
  return [{ id: "a", pts: A, name: "A", ring }, { id: "b", pts: turned(c, deg, A), col: PINK, name: o.b ?? "B", at: o.at ?? 0.9, ring }]
}
export const at = (p: Vec) => `(${nm(p[0])}, ${nm(p[1])})`

// ── the way from the centre to a point ───────────────────────────────────

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]]
/** The side of an arrow (1: its left) that looks this way. */
const sideTo = (a: Vec, b: Vec, want: Vec): 1 | -1 => (-(b[1] - a[1]) * want[0] + (b[0] - a[0]) * want[1] >= 0 ? 1 : -1)
/** The corners of the way from the centre to a point: across first, then up or down. */
export const wayPts = (c: Vec, p: Vec): Vec[] => [c, ...(p[0] !== c[0] && p[1] !== c[1] ? [[p[0], c[1]] as Vec] : []), p]
/** The steps from the centre to a point, as arrows with their numbers; `deg`: after the paper has turned that much (each keeps its colour). `only`: one of the two. */
export const steps = (id: string, c: Vec, p: Vec, o: { deg?: number; at?: number; only?: "x" | "y"; op?: number } = {}): Arrows => {
  const M = turn(c, o.deg ?? 0), a = c, b = goes(M, [p[0], c[1]]), d = goes(M, p), out: Arrows = [], t = o.at ?? 0, X = p[0] !== c[0], Y = p[1] !== c[1]
  if (X && o.only !== "y") out.push({ id: `${id}x`, a, b, col: BLUE, tex: String(Math.abs(p[0] - c[0])), side: sideTo(a, b, numSide(a, b, Y ? sub(b, d) : [0, 0])), at: t, dur: 1, op: o.op })
  if (Y && o.only !== "x") out.push({ id: `${id}y`, a: b, b: d, col: PINK, tex: String(Math.abs(p[1] - c[1])), side: sideTo(b, d, numSide(b, d, X ? sub(b, a) : [0, 0])), at: t + (X && !o.only ? 0.9 : 0), dur: 1, op: o.op })
  return out
}
const word = (v: Vec) => (Math.abs(v[0]) > Math.abs(v[1]) ? `$${Math.abs(Math.round(v[0]))}$ ${v[0] > 0 ? "right" : "left"}` : `$${Math.abs(Math.round(v[1]))}$ ${v[1] > 0 ? "up" : "down"}`)
/** "$4$ right" and "$2$ up", as they are (or after the turn). */
export const stepWords = (c: Vec, p: Vec, deg = 0): string[] => ([[p[0] - c[0], 0], [0, p[1] - c[1]]] as Vec[]).filter(v => v[0] || v[1]).map(v => word(goes(turn([0, 0], deg), v)))
export const waySay = (c: Vec, p: Vec, deg = 0) => stepWords(c, p, deg).join(" and ")

// ── right and wrong ──────────────────────────────────────────────────────

const O: Vec = [0, 0], isO = (c: Vec) => !c[0] && !c[1]
/** What students do in place of this turn, and what to say. */
export const wrongTurns = (c: Vec, deg: number): { m: Motion; say: string }[] => [
  ...(Math.abs(deg) === 180
    ? [90, -90].map(d => ({ m: turn(c, d), say: "That is a quarter turn. $180^{\\circ}$ is two of them." }))
    : [{ m: turn(c, -deg), say: `That is ${deg < 0 ? "anticlockwise" : "clockwise"}. ${deg < 0 ? "Clockwise is the way a clock's hands go." : "Anticlockwise is the other way from a clock's hands."}` }, { m: turn(c, 180), say: "That is half a full turn. $90^{\\circ}$ is only a quarter turn." }]),
  ...(isO(c) ? [] : [{ m: turn(O, deg), say: `You turned it about the origin. The centre is $${at(c)}$.` }]),
  { m: { k: "flip", m: upright(c[0]) }, say: "That is a reflection. The paper is turned here, not folded." },
  { m: { k: "flip", m: level(c[1]) }, say: "That is a reflection. The paper is turned here, not folded." },
]
/** The same for one point that is tapped. */
export const whyPoint = (c: Vec, p: Vec, deg: number, name = "P") => (_S: Scene, q: Vec): string => {
  const same = (a: Vec) => a[0] === q[0] && a[1] === q[1]
  if (same(p)) return `That is where $${name}$ is now. Turn it ${degSay(deg)}.`
  const w = wrongTurns(c, deg).find(x => same(goes(x.m, p)))
  if (w) return w.say
  const d2 = (a: Vec) => (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2
  return d2(q) !== d2(p) ? `That is not as far from the ${isO(c) ? "pin" : "centre"} as $${name}$ is. Count the squares again.` : `Count from the ${isO(c) ? "pin" : "centre"} to $${name}$. Then turn each step.`
}
/** Once it is drawn, the paper turns onto it. */
export const turnChecks = (A: Vec[], c: Vec, deg: number, text: string, kind?: MPin["kind"]) => (S: Scene) => {
  drop(S, "w*", "o*", "v*")
  speak(S, "Let's check it by turning the paper.")
  act(S, turn(c, deg), A, S2 => { fits(S2, landed(S2)); speak(S2, text) }, { wait: 1, kind, dur: 2.2 })
}
/** The way to a point is drawn on the paper, and the paper turns with it. */
export const swing = (S: Scene, c: Vec, p: Vec, deg: number, then: (S: Scene) => void, wait = 0.6) => {
  const pts = wayPts(c, p)
  act(S, turn(c, deg), pts, S2 => later(S2, 0.4, then), { way: true, trail: pts.length - 1, wait, dur: 2 })
}
/** A pin is pressed in here. */
export const pinDown = (S: Scene, p: Vec, kind: MPin["kind"] = "pin") => { const M = S.moves; if (!M) return; M.pin = { at: p, kind, lean: leanOf(M, p), drag: false, want: null, t0: S.time + 0.1 }; S.dl["mv:cx"] = p[0]; S.dl["mv:cy"] = p[1] }
/** The pin is dragged, and where the shape would land goes with it, until it lands on the image. */
export const findPin = (id: string, text: string, F: ReturnType<typeof field>, o: { A: Vec[]; c: Vec; deg: number; from: Vec; end: string; walk: Walk; wait?: number }): Beat => ({
  id, say: text,
  enter: S => {
    const slip = slipper(o.walk)
    on(F({ shapes: [...pair(o.A, o.c, o.deg), { id: "g", pts: o.A, spin: { of: "a", deg: o.deg }, col: YELLOW, dash: true, at: 1.6 }], pin: { at: o.from, drag: true, want: o.c, wait: 1.4 } }))(S)
    S.moves!.pin!.onDrop = (S2, p, done) => {
      if (!done || S2.got.has("moved")) return
      if (p[0] !== o.c[0] || p[1] !== o.c[1]) { slip(S2, "It would land on the yellow triangle. That isn't $B$ yet."); return }
      S2.got.add("moved"); S2.note = null; S2.flashGood = 1; S2.touched = "graph"
      rest(S2)
      later(S2, 0.5, S3 => { drop(S3, "g"); act(S3, turn(o.c, o.deg), o.A, S4 => { fits(S4, landed(S4)); speak(S4, o.end); S4.got.add("fits") }, { dur: 2, wait: 0.4 }) })
    }
    look(S)
  },
  done: S => S.got.has("fits"),
  advanceAfter: o.wait ?? 4200,
  walk: o.walk,
})
