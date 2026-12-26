/**
 * Trigonometry, finding a side: what the student works out for themselves
 * where the lesson used to say it, and exam questions and the check on the
 * number board, line by line. The lesson's own four exam questions, one step
 * at a time on its triangle, come first.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { type GeoSpec, geoLit } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { type CheckQ, type Q, checkUp, led, practise } from "../number/open-kit"
import type { Work } from "../number/openwork"
import { ownWork, worked } from "../number/pyth-kit"
import { BLUE, ORANGE, PINK } from "../number/scene"
import { type SideQ, endSide, fn, found, sideSlips, sideStep, sideWork, trig } from "../number/trig-kit"
import { BEATS } from "./beats-main"

export const OWN = rework(BEATS, {
  asks: {
    "needs-two": { say: "Can Pythagoras find $x$ here?", options: ["No", "Yes"], no: "You only know one side. Pythagoras needs two." },
    swapped: { say: "What happened to the opposite and the adjacent?", options: ["They swapped places", "They stayed the same"], no: "Look at $O$ and $A$ again. The angle has moved." },
    stays: { say: "And what about the hypotenuse?", options: ["It stayed the same", "It moved too"], no: "It's across from the right angle. That hasn't moved." },
    "undo-30": { say: "What undoes dividing by $10$?", options: ["Multiplying by $10$", "Dividing by $10$"], no: "That would divide $x$ a second time.", hide: S => { S.chips = [] } },
    "ten-tenths": { say: "How many tenths make the whole $x$ again?", options: ["$10$", "$1$", "$5$"], no: "Each piece is one tenth of it.", hide: S => { S.tenth = { since: S.time - 5, ten: null } } },
    longest: { say: "How can you tell that $9.93$ makes sense?", options: ["The hypotenuse is the longest", "It's close to $9$"], no: "Close isn't enough. Which side has to be the longest?" },
    "too-short": { say: "Could this hypotenuse be $8.16$ long?", options: ["No, it's too short", "Yes"], no: "The side next to it is already $9$.", hide: S => { S.ghost = null } },
  },
})

// ── figures ──────────────────────────────────────────────────────────────

/** A right-angled triangle: up from B to A, along from B to C, with the angle written in at one end of the longest side. */
interface Rt { up: number; along: number; at: "A" | "C"; ang: string; tex: { up?: string; along?: string; far?: string }; names?: string }
const rt = ({ up, along, at, ang, tex, names = "" }: Rt): GeoSpec => {
  const s = (a: string, b: string, t?: string) => ({ a, b, tex: t, id: a + b, ...(t && /^[a-z?]/.test(t) ? { col: PINK } : {}) })
  return {
    at: { A: [0, up], B: [0, 0], C: [along, 0] }, segs: [s("A", "B", tex.up), s("B", "C", tex.along), s("C", "A", tex.far)],
    angs: [{ id: "ABC", right: true }, { id: at === "A" ? "BAC" : "BCA", tex: ang }], names,
  }
}
const deg = (t: number) => `${t}^\\circ`

// ── exam questions ───────────────────────────────────────────────────────

/** 2012 November, Paper 21, question 1(a). (Its figure isn't to scale, and nor is this one.) */
const PQ = (k: number, th: number): Work => sideWork({ f: "cos", th, k, x: "PQ", over: true, on: ["PR", "QP"] }, { unit: "m" })
const pqFig = (k: number, th: number): GeoSpec => ({ at: { P: [0, 4], Q: [0, 0], R: [-2.1, 0] }, segs: [{ a: "P", b: "R", tex: String(k), left: false }, { a: "R", b: "Q" }, { a: "Q", b: "P", tex: "?", col: PINK }], angs: [{ id: "PQR", right: true }, { id: "RPQ", tex: deg(th) }] })
const PQQ = (id: string, say: string, k: number, th: number) => worked(id, say, `In triangle $PQR$, $R\\hat{P}Q = ${deg(th)}$, $P\\hat{Q}R = 90^\\circ$ and $PR = ${k}$ m. Find $PQ$.`, PQ(k, th), pqFig(k, th))

/** 2017 November, Paper 21, question 11(b)(i): a line across a rectangle. */
const aqFig = (w: number, h: number, t: number, half: number): GeoSpec => {
  const q = h * Math.tan((t * Math.PI) / 180), p = w - h * Math.tan((half * Math.PI) / 180), r = (w * Math.tan((half * Math.PI) / 180)) / (Math.tan((half * Math.PI) / 180) + 1 / Math.tan((half * Math.PI) / 180))
  const R: [number, number] = [w - r, h - r / Math.tan((half * Math.PI) / 180)]
  return {
    at: { A: [0, h], B: [w, h], C: [w, 0], D: [0, 0], P: [p, 0], Q: [q, 0], R },
    fills: [{ id: "top", pts: ["A", "B", "R"], col: BLUE }, { id: "low", pts: ["P", "Q", "R"], col: BLUE }],
    segs: [{ a: "A", b: "B", tex: String(w), left: true }, { a: "B", b: "C" }, { a: "C", b: "D" }, { a: "D", b: "A", tex: String(h), left: true }, { a: "A", b: "Q" }, { a: "B", b: "P" }],
    angs: [{ id: "DAQ", tex: deg(t) }, { id: "CBP", tex: deg(half) }, { id: "ARB", right: true }],
  }
}
const AQ = (id: string, say: string, w: number, h: number, t: number) => worked(id, say,
  `In rectangle $ABCD$, $AB = ${w}$ cm and $AD = ${h}$ cm. $D\\hat{A}Q = ${deg(t)}$, $C\\hat{B}P = ${deg(90 - t)}$ and $AQ$ is perpendicular to $BP$. Calculate $AQ$.`,
  sideWork({ f: "cos", th: t, k: h, x: "AQ", over: false, on: ["DA", "AQ"] }), aqFig(w, h, t, 90 - t))

/** 2011 November, Paper 21, question 1: a triangle inside a triangle. */
interface Two { bc: number; A: number; P: number }
const twoFig = ({ bc, A, P }: Two, pb?: string): GeoSpec => {
  // (not to scale, as the paper draws it: lower and wider, so that the angle at C has room for its size)
  const a = (0.72 * bc) / fn("tan", A), p = 0.92 * bc * fn("tan", P)
  return {
    at: { A: [0, a], B: [0, 0], C: [bc, 0], P: [0, p] }, segs: [{ a: "A", b: "P" }, { a: "P", b: "B", tex: pb }, { a: "B", b: "C", tex: String(bc) }, { a: "C", b: "A" }, { a: "P", b: "C" }],
    angs: [{ id: "ABC", right: true }, { id: "BAC", tex: deg(A) }, { id: "PCB", tex: deg(P) }],
  }
}
const TWO = ({ bc, A, P }: Two) => `$ABC$ is a triangle in which $A\\hat{B}C = 90^\\circ$, $B\\hat{A}C = ${deg(A)}$ and $BC = ${bc}$ cm. $P$ is the point on $AB$ such that $P\\hat{C}B = ${deg(P)}$. Calculate`
const pbQ = (o: Two): SideQ => ({ f: "tan", th: o.P, k: o.bc, x: "PB", over: true, on: ["BC", "PB"] })
const PB = (id: string, say: string, o: Two) => worked(id, say, `${TWO(o)} (a) $PB$.`, sideWork(pbQ(o)), twoFig(o))
const AP = (id: string, say: string, o: Two): Q => {
  const ab: SideQ = { f: "tan", th: o.A, k: o.bc, x: "AB", over: false, on: ["BC"] }, whole = o.bc / fn("tan", o.A), pb = o.bc * fn("tan", o.P), v = whole - pb, r = (x: number) => String(Number(x.toFixed(2)))
  const big = sideStep(ab, { name: "all of $AB$" }), first = { say: "$AP$ is part of $AB$. How can you get it?", right: "$AB$ take away $PB$", wrong: [{ t: "$AB$ add $PB$", say: "$PB$ is part of $AB$ already. Look at the figure." }], yes: "Yes, so find all of $AB$ first.", show: (S: Parameters<typeof geoLit>[0]) => geoLit(S, ["AP"]) }
  return worked(id, say, `${TWO(o)} (b) $AP$.`, trig({
    ways: [[
      { ...big, ask: [first, ...[big.ask!].flat()] },
      { v, as: `${r(whole)}−${r(pb)}`, start: `${r(whole)}−`, ask: { say: "That's all of $AB$. What do you take away?", right: "$PB$", wrong: [{ t: "$BC$", say: "$BC$ goes along the bottom. $AP$ is on $AB$." }], yes: "Yes, $PB$ from part (a).", show: S => geoLit(S, ["PB"]) } },
    ], [{ v, as: `${o.bc}÷tan(${o.A})−${o.bc}×tan(${o.P})` }]],
    also: [{ v: pb, name: "$PB$" }, { v: fn("tan", o.A), name: `$\\tan ${deg(o.A)}$`, unit: "" }], tag: "AP", unit: "\\text{ cm}", end: endSide(v, "$AP$"),
    slips: [{ v: whole + pb, say: "$PB$ is part of $AB$ already, so take it away.", what: "adding or taking away" }, { v: o.bc / fn("tan", o.A - o.P), say: "Triangle $APC$ has no right angle, so this doesn't work in it.", what: "using a right-angled triangle" }, ...sideSlips(ab), ...sideSlips(ab, -pb)],
  }), twoFig(o, pb.toFixed(2)))
}
const T1: Two = { bc: 10, A: 40, P: 20 }, T2: Two = { bc: 12, A: 35, P: 25 }

// ── the check ────────────────────────────────────────────────────────────

const LEN = "The diagram shows a right-angled triangle with lengths in centimetres. Work out the value of $x$. Give your answer correct to $3$ significant figures."
const lone = (id: string, q: Omit<SideQ, "x">, fig: Rt) => ownWork(id, LEN, { ...sideWork({ ...q, x: "x" }), unit: "", end: `Yes, $x = ${(q.over ? q.k * fn(q.f, q.th) : q.k / fn(q.f, q.th)).toPrecision(3)}$.` }, rt(fig))
const oppo = (id: string, k: number, th: number) => lone(id, { f: "sin", th, k, over: true }, { up: k * fn("sin", th), along: k * fn("cos", th), at: "C", ang: deg(th), tex: { up: "x", far: String(k) } })
const tang = (id: string, k: number, th: number) => lone(id, { f: "tan", th, k, over: true }, { up: k, along: k * fn("tan", th), at: "A", ang: deg(th), tex: { up: String(k), along: "x" } })
const far = (id: string, k: number, th: number) => lone(id, { f: "cos", th, k, over: false }, { up: k * fn("tan", th), along: k, at: "C", ang: deg(th), tex: { along: String(k), far: "x" } })
/** A ladder against a wall, in words only. */
const ladder = (id: string, k: number, th: number) => ownWork(id, `A ladder is $${k}$ m long. It leans against a vertical wall and makes an angle of $${deg(th)}$ with the horizontal ground. Work out how far up the wall it reaches.`, sideWork({ f: "sin", th, k, x: "h", over: true, from: "the angle with the ground" }, { name: "the height", unit: "m" }),
  { at: { a: [0, k * fn("sin", th)], b: [0, 0], c: [k * fn("cos", th), 0], w: [0, k * fn("sin", th) + 0.8], g: [k * fn("cos", th) + 1, 0] }, names: {}, segs: [{ a: "w", b: "b" }, { a: "b", b: "g" }, { a: "a", b: "c", col: ORANGE, w: 3 }] })
/** An isosceles triangle cut in two by its height. */
const roof = (id: string, b: number, th: number) => {
  const h = b / 2, q: SideQ = { f: "tan", th, k: h, x: "AM", over: true }, v = h * fn("tan", th), s = sideStep(q)
  return ownWork(id, `Triangle $ABC$ is isosceles. $AB = AC$, $BC = ${b}$ cm and angle $ABC = ${deg(th)}$. $M$ is the midpoint of $BC$. Work out the height $AM$.`, trig({
    ways: [[{ v: h, name: "$BM$", as: `${b}÷2`, start: `${b}÷`, ask: { say: "$M$ is the midpoint. So how long is $BM$?", right: `Half of $${b}$`, wrong: [{ t: `$${b}$`, say: "That's all of $BC$. $BM$ is only half of it." }], yes: "Yes, and triangle $ABM$ has a right angle." }, show: found("B", "M", h) }, s]],
    tag: "AM", unit: "\\text{ cm}", end: endSide(v, "the height"), slips: [{ v: b * fn("tan", th), say: `$BC$ is $${b}$. The right-angled triangle only has half of it.`, what: "half of the base" }, ...sideSlips(q)],
  }), { at: { A: [0, v], B: [-h, 0], C: [h, 0], M: [0, 0] }, segs: [{ a: "B", b: "A", tick: 1 }, { a: "A", b: "C", tick: 1 }, { a: "B", b: "M" }, { a: "M", b: "C" }, { a: "A", b: "M", dash: true, tex: "?", col: PINK }], angs: [{ id: "ABC", tex: deg(th) }, { id: "AMC", right: true }] })
}
const CHECK: CheckQ[] = [
  { ...oppo("c-opp", 14, 36), what: "The opposite side", like: oppo("c-opp-2", 17, 28) },
  { ...tang("c-tan", 9, 52), what: "The opposite, from the adjacent", like: tang("c-tan-2", 7, 48) },
  { ...far("c-far", 6, 48), what: "The hypotenuse", like: far("c-far-2", 8, 37) },
  { ...ladder("c-ladder", 5, 68), what: "A ladder against a wall", like: ladder("c-ladder-2", 6, 72) },
  { ...roof("c-roof", 12, 35), what: "The height of a triangle", like: roof("c-roof-2", 18, 42) },
]

export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [
    ...practise(PQQ("ex-pq", "This one is yours.", 4.5, 18), PQQ("ex-pq-2", "Now one like it.", 6.2, 24)),
    ...practise(AQ("ex-aq", "Now try this one.", 9, 5, 55), AQ("ex-aq-2", "Now one like it.", 11, 6, 52)),
    ...practise(PB("ex-pb", "This one has two parts.", T1), PB("ex-pb-2", "Now one like it.", T2)),
    ...led(AP("ex-ap", "", T1), AP("ex-ap-2", "", T2), "Now the second part. We'll do it together."),
  ]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
