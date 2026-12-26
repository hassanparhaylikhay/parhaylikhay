/**
 * Bearings: what the student works out for themselves where the lesson used to
 * say it, and exam questions and the check on the number board, line by line.
 * The lesson's own exam questions, one step at a time on its map, come first.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Vec } from "../geometry"
import { NORTH, backSlips, backWork, brg, deg, endBrg, halfTurn, north, on } from "../number/brg-kit"
import { type GeoSpec, geoLit } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { type CheckQ, type Q, checkUp, led, practise } from "../number/open-kit"
import type { Work } from "../number/openwork"
import { ownWork, pyth, worked } from "../number/pyth-kit"
import { type Scene, PINK } from "../number/scene"
import { BEATS } from "./beats"

export const OWN = rework(BEATS, {
  asks: {
    depends: { say: "Does ship $B$ know which way to go?", options: ["No, it depends which way it faces", "Yes, it turns right"], no: "Look at the two ships. Would their rights point the same way?" },
    half: { say: "You turned right round. How far is that?", options: ["$180^\\circ$", "$90^\\circ$", "$360^\\circ$"], no: ["$90^\\circ$ would only take you to one side.", "That would bring you all the way back to where you started."] },
    differ: { say: "What do you notice about the two bearings?", options: ["They differ by $180^\\circ$", "They add up to $360^\\circ$"], no: "Add them and see. Then take the smaller from the bigger." },
    less: { say: "This time, is the bearing back more or less?", options: ["$180^\\circ$ less", "$180^\\circ$ more"], no: "It's past $180^\\circ$ already. A full turn is only $360^\\circ$." },
  },
})

const work = (W: Work) => pyth({ bearing: true, unit: "^\\circ", ...W, ops: [] })
/** An angle written on the figure once it is found. */
const mark = (id: string, tex: string) => (S: Scene) => { const G = S.geo; if (G) G.angs = [...G.angs.filter(x => x.id !== id), { id, tex, t0: S.time }] }

// ── exam questions ───────────────────────────────────────────────────────

/** 2017 November, Paper 21, question 3(a): three towns, one due north of another. */
const townsQ = (id: string, say: string, ab: number, ac: number, b: number): Q => {
  const A: Vec = [0, 0]
  return worked(id, say, `The diagram shows the positions of three towns, $A$, $B$ and $C$. $B$ is due north of $A$ and the bearing of $C$ from $A$ is ${brg(b)}. $AB = ${ab}$ km and $AC = ${ac}$ km. (a) Find the bearing of $A$ from $C$.`,
    work(backWork(b, "A", "C")),
    { at: { A, B: [0, ab], C: on(A, b, ac), m: [ac * 0.62, ab * 0.45], n: [ac * 0.62, ab] }, names: { A: "A", B: "B", C: "C", n: NORTH }, segs: [north("m", "n"), { a: "A", b: "B", tex: String(ab) }, { a: "A", b: "C", tex: String(ac) }, { a: "C", b: "B" }], angs: [{ id: "BAC*", tex: deg(b) }] },
    { short: `$B$ is due north of $A$. The bearing of $C$ from $A$ is ${brg(b)}. (a) Find the bearing of $A$ from $C$.` })
}

/** 2012 November, Paper 11, question 10: an equilateral triangle, and the bearing of one side. */
const triFig = (b: number, back = false): GeoSpec => {
  const A: Vec = [0, 0], B = on(A, b, 10)
  return { at: { A, B, C: on(A, b + 60, 10), n: [0, 6], ...(back ? { m: [B[0], B[1] + 6] } : {}) }, names: { A: "A", B: "B", C: "C", n: NORTH }, segs: [north("A", "n"), ...(back ? [north("B", "m")] : []), { a: "A", b: "B", tick: 1 }, { a: "B", b: "C", tick: 1 }, { a: "A", b: "C", tick: 1 }], angs: [{ id: "nAB", tex: deg(b) }] }
}
const TRI = (b: number) => `In the diagram, the triangle $ABC$ is equilateral. The bearing of $B$ from $A$ is ${brg(b)}.`
const SIXTY = { say: "The triangle is equilateral. How big is each of its angles?", right: "$60^\\circ$", wrong: [{ t: "$90^\\circ$", say: "Three equal angles add up to $180^\\circ$. So how big is each?" }], yes: "Yes, $180^\\circ \\div 3 = 60^\\circ$." }
const triA = (id: string, say: string, b: number): Q => worked(id, say, `${TRI(b)} (a) Find the bearing of $C$ from $A$.`, work({
  ways: [[{ v: b + 60, as: `${b}+60`, start: `${b}+`, show: mark("BAC", deg(60)), ask: [SIXTY, { say: `North to $B$ is $${b}^\\circ$. How do you get round to $C$?`, right: "Turn $60^\\circ$ more", wrong: [{ t: "Turn $60^\\circ$ back", say: "That goes back towards North. $C$ is further round." }], yes: "Yes, first to $B$, then on to $C$." }] }]],
  end: endBrg(b + 60, "$C$ from $A$"),
  slips: [{ v: b - 60, say: "$C$ is further round from North than $B$, so add.", what: "adding or taking away" }, { v: b + 90, say: "The angles of an equilateral triangle are $60^\\circ$, not $90^\\circ$.", what: "the triangle's angles" }, { v: b, say: "That's the bearing of $B$. $C$ is further round.", what: "which place it is" }, { v: 60, say: "That's the angle in the triangle. Start from North.", what: "starting from North" }, { v: b + 180, say: "That looks back from $B$ to $A$. You want to face $C$ from $A$.", what: "where you stand" }],
}), triFig(b), { short: `$ABC$ is equilateral. The bearing of $B$ from $A$ is ${brg(b)}. (a) Find the bearing of $C$ from $A$.` })
const triB = (id: string, say: string, b: number): Q => worked(id, say, `${TRI(b)} (b) Find the bearing of $C$ from $B$.`, work({
  ways: [[
    { v: b + 180, name: "the bearing of $A$ from $B$", as: `${b}+180`, start: `${b}+`, ask: { ...halfTurn(b), say: "Stand at $B$ and look back at $A$. How far round is that?" } },
    { v: b + 120, as: `${b + 180}−60`, start: `${b + 180}−`, show: mark("ABC", deg(60)), ask: { say: `$A$ is on ${brg(b + 180)} from $B$. Which do you meet first, from North?`, right: "$C$, then $A$", wrong: [{ t: "$A$, then $C$", say: "Turn clockwise from North at $B$. Which do you meet first?" }], yes: "Yes, so $C$ is $60^\\circ$ less." } },
  ]],
  end: endBrg(b + 120, "$C$ from $B$"),
  slips: [{ v: b + 240, say: "From North at $B$, $C$ comes before $A$. So take $60^\\circ$ away.", what: "adding or taking away" }, { v: b + 60, say: "That's the bearing of $C$ from $A$. Now you're standing at $B$.", what: "where you stand" }, { v: 180 - b, say: "To look back at $A$, add half a turn to the bearing.", what: "the way back" }],
}), triFig(b, true), { short: `$ABC$ is equilateral. The bearing of $B$ from $A$ is ${brg(b)}. (b) Find the bearing of $C$ from $B$.` })

/** 2015 June, Paper 11, question 20(a)(ii): four oil-rigs at the corners of a rectangle. */
const rigsQ = (id: string, say: string, b: number): Q => {
  const A: Vec = [0, 0], B = on(A, b, 10), D = on(A, b + 90, 5.2), C: Vec = [B[0] + D[0], B[1] + D[1]]
  return worked(id, say, `Four oil-rigs are positioned at the vertices of a rectangle $ABCD$. The bearing of $B$ from $A$ is ${brg(b)}. (a) Find the bearing of (ii) $C$ from $B$.`, work({
    ways: [
      [{ v: b + 180, name: "the bearing of $A$ from $B$", as: `${b}+180`, start: `${b}+`, ask: { ...halfTurn(b), say: "Stand at $B$ and look back at $A$. How far round is that?" } }, { v: b + 90, as: `${b + 180}−90`, start: `${b + 180}−`, ask: { say: `$A$ is on ${brg(b + 180)} from $B$. How big is angle $ABC$?`, right: "$90^\\circ$", wrong: [{ t: `$${b}^\\circ$`, say: "That one is at $A$. Look at the corner of the rectangle." }], yes: "Yes, and you come to $C$ before $A$, so take it away." } }],
      [{ v: b + 90, as: `${b}+90` }],
    ],
    end: endBrg(b + 90, "$C$ from $B$"),
    slips: [{ v: b + 270, say: "From North at $B$, $C$ comes before $A$. So take $90^\\circ$ away.", what: "adding or taking away" }, { v: 90 - b, say: `The $${b}^\\circ$ and the right angle go on from each other here.`, what: "adding or taking away" }, { v: b, say: "That's the bearing of $B$ from $A$. Now stand at $B$ and face $C$.", what: "where you stand" }, { v: 90, say: "That's the corner of the rectangle. Measure from North.", what: "starting from North" }],
  }), { at: { A, B, C, D, n: [0, 5.4], m: [B[0], B[1] + 5.4] }, names: { A: "A", B: "B", C: "C", D: "D", n: NORTH }, segs: [north("A", "n"), north("B", "m"), { a: "A", b: "B" }, { a: "B", b: "C" }, { a: "C", b: "D" }, { a: "D", b: "A" }], angs: [{ id: "nAB", tex: deg(b) }, { id: "ABC", right: true }, { id: "BCD", right: true }, { id: "CDA", right: true }, { id: "DAB", right: true }] },
  { short: `$ABCD$ is a rectangle. The bearing of $B$ from $A$ is ${brg(b)}. (a) Find the bearing of (ii) $C$ from $B$.` })
}

/** 2013 June, Paper 22, question 6(a): four hotels. The angle between two directions, one of them looking back. */
const hotelsQ = (id: string, say: string, b: number, r: number, pq: number, sq: number): Q => {
  const P: Vec = [0, 0], T: Vec = on(P, b, pq), k = b + 180 - r, R = on(T, r, pq * 1.06), up = pq * 0.36, Z = on(T, b + 270, sq)
  return worked(id, say, `The diagram shows the positions, $P$, $Q$, $R$ and $S$, of four hotels. The bearing of $Q$ from $P$ is ${brg(b)} and the bearing of $R$ from $Q$ is ${brg(r)}. $PQ = ${pq}$ m, $SQ = ${sq}$ m and $P\\hat{Q}S = 90^\\circ$. (a) Calculate $P\\hat{Q}R$.`, work({
    ways: [
      [{ v: b + 180, name: "the bearing of $P$ from $Q$", as: `${b}+180`, start: `${b}+`, ask: { ...halfTurn(b), say: "Angle $PQR$ is at $Q$. So what helps, first of all?", right: "The bearing of $P$ from $Q$", wrong: [{ t: "The length of $PQ$", say: "You want an angle at $Q$. Lengths don't help with that." }], yes: "Yes, look back along $QP$. That's half a turn more." } }, { v: k, as: `${b + 180}−${r}`, start: `${b + 180}−`, show: mark("PQR", deg(k)), ask: { say: "You know both bearings from $Q$. How do you get the angle?", right: "Take one from the other", wrong: [{ t: "Add them", say: "The smaller one is part of the bigger one already." }], yes: "Yes, what is left is the angle between them." } }],
      [{ v: r - 180, name: "the angle between $QR$ and South", as: `${r}−180` }, { v: k, as: `${b}−${r - 180}` }],
    ],
    bearing: false, tag: "P\\hat{Q}R", end: `Yes, $P\\hat{Q}R$ is $${k}^\\circ$.`,
    slips: [{ v: r - b, say: "Those two bearings are from different places. You want both of them from $Q$.", what: "where you stand" }, { v: b + r - 180, say: "$QP$ and $QR$ are both on the same side of South here, so subtract.", what: "adding or taking away" }, ...backSlips(b, "P", "Q")],
  }), { at: { P, Q: T, R, S: Z, n: [0, up], m: [T[0], T[1] + up] }, names: { P: "P", Q: "Q", R: "R", S: "S", n: NORTH }, segs: [north("P", "n"), north("Q", "m"), { a: "P", b: "Q", tex: String(pq) }, { a: "Q", b: "R" }, { a: "P", b: "R" }, { a: "Q", b: "S", tex: String(sq) }, { a: "P", b: "S" }], angs: [{ id: "nPQ", tex: deg(b) }, { id: "mQR*", tex: deg(r) }, { id: "PQS", right: true }] },
  { read: "Read the question first.", short: `The bearing of $Q$ from $P$ is ${brg(b)} and of $R$ from $Q$ is ${brg(r)}. (a) Calculate $P\\hat{Q}R$.` })
}

// ── the check ────────────────────────────────────────────────────────────

const backQ = (id: string, b: number): Q => {
  const P: Vec = [0, 0], T = on(P, b, 10), up = 5
  return ownWork(id, `The bearing of $Q$ from $P$ is ${brg(b)}. Work out the bearing of $P$ from $Q$.`, work(backWork(b, "P", "Q")), { at: { P, Q: T, n: [0, up], m: [T[0], T[1] + up] }, names: { P: "P", Q: "Q", n: NORTH }, segs: [north("P", "n"), north("Q", "m"), { a: "P", b: "Q" }], angs: [{ id: b > 180 ? "nPQ*" : "nPQ", tex: deg(b) }] })
}
/** The angle on the left of North is given. */
const leftQ = (id: string, g: number): Q => {
  const A: Vec = [0, 0], v = 360 - g
  return ownWork(id, `$AB$ makes an angle of $${g}^\\circ$ with the North line, on its left. Work out the bearing of $B$ from $A$.`, work({
    ways: [[{ v, as: `360−${g}`, start: "360−", show: mark("nAB*", deg(v)), ask: { say: "Which way does a bearing turn from North?", right: "Clockwise, to the right", wrong: [{ t: "The shorter way", say: "It always turns clockwise, even the long way round." }], yes: `Yes, so it's the rest of the full turn, not $${g}^\\circ$.` } }]],
    end: endBrg(v, "$B$ from $A$"), slips: [{ v: g, say: "That's to the left of North. A bearing turns clockwise, the long way round.", what: "turning clockwise" }, { v: 180 - g, say: "A full turn is $360^\\circ$. Take the angle from that.", what: "the full turn" }, { v: 180 + g, say: "That starts from South. Take the angle from a full turn, $360^\\circ$.", what: "the full turn" }],
  }), { at: { A, B: on(A, v, 10), n: [0, 7] }, names: { A: "A", B: "B", n: NORTH }, segs: [north("A", "n"), { a: "A", b: "B" }], angs: [{ id: "nAB", tex: deg(g) }] })
}
/** Two places seen from one: the angle between them. */
const gapQ = (id: string, b: number, c: number): Q => {
  const A: Vec = [0, 0], v = c - b, lit = (S: Scene) => geoLit(S, ["AB", "AC"])
  return ownWork(id, `The bearing of $B$ from $A$ is ${brg(b)}. The bearing of $C$ from $A$ is ${brg(c)}. Work out angle $BAC$.`, work({
    ways: [[{ v, as: `${c}−${b}`, start: `${c}−`, show: mark("BAC", deg(v)), ask: { say: "Both start at North. How do you get the angle?", right: `Take ${brg(b)} from ${brg(c)}`, wrong: [{ t: "Add the two bearings", say: `The ${brg(b)} is part of the ${brg(c)} already.` }], yes: "Yes, what is left is the angle between them.", show: lit } }]],
    bearing: false, tag: "BAC", end: `Yes, angle $BAC$ is $${v}^\\circ$.`, slips: [{ v: b + c, say: "The smaller bearing is part of the bigger one.", what: "the angle between two bearings" }, { v: 360 - c, say: `That's what is left of a full turn after ${brg(c)}. You want the angle from $B$ round to $C$.`, what: "the angle between two bearings" }],
  }), { at: { A, B: on(A, b, 9), C: on(A, c, 9), n: [0, 6] }, names: { A: "A", B: "B", C: "C", n: NORTH }, segs: [north("A", "n"), { a: "A", b: "B" }, { a: "A", b: "C" }], angs: [{ id: "nAB", tex: deg(b) }] })
}
/** A ship turns through a right angle. */
const turnQ = (id: string, b: number): Q => {
  const A: Vec = [0, 0], B = on(A, b, 8), v = b + 90
  return ownWork(id, `A ship sails from $A$ to $B$ on a bearing of ${brg(b)}. At $B$ it turns right through $90^\\circ$ and sails to $C$. Work out the bearing of $C$ from $B$.`, work({
    ways: [[{ v, as: `${b}+90`, start: `${b}+`, ask: { say: "The ship turns right. Is its new bearing more or less?", right: "More, it turns clockwise", wrong: [{ t: "Less", say: "Left makes it less. Right is clockwise, like a bearing." }], yes: "Yes, so add the turn." } }], [{ v: b + 180, name: "the bearing of $A$ from $B$", as: `${b}+180` }, { v, as: `${b + 180}−90` }]],
    end: endBrg(v, "$C$ from $B$"), slips: [{ v: Math.abs(b - 90), say: "Right is clockwise, and a bearing grows that way. So add $90^\\circ$.", what: "adding or taking away" }, { v: b, say: "That's the way it was going before it turned.", what: "the turn" }, { v: b + 270, say: "That's a turn to the left.", what: "adding or taking away" }],
  }), { at: { A, B, C: on(B, v, 6), n: [0, 5], m: [B[0], B[1] + 4] }, names: { A: "A", B: "B", C: "C", n: NORTH }, segs: [north("A", "n"), north("B", "m"), { a: "A", b: "B" }, { a: "B", b: "C" }], angs: [{ id: "nAB", tex: deg(b) }, { id: "mBC", tex: "?", col: PINK }] })
}
const CHECK: CheckQ[] = [
  { ...backQ("c-back", 64), what: "The bearing back", like: backQ("c-back-2", 37) },
  { ...leftQ("c-left", 52), what: "Turning clockwise from North", like: leftQ("c-left-2", 75) },
  { ...gapQ("c-gap", 48, 125), what: "The angle between two bearings", like: gapQ("c-gap-2", 35, 142) },
  { ...backQ("c-past", 235), what: "The bearing back past $180^\\circ$", like: backQ("c-past-2", 310) },
  { ...turnQ("c-turn", 55), what: "A bearing after a turn", like: turnQ("c-turn-2", 38) },
]

export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [
    ...practise(townsQ("ex-towns", "This one is yours.", 25, 38, 220), townsQ("ex-towns-2", "Now one like it.", 20, 34, 235)),
    ...led(triA("ex-tri", "", 75), triA("ex-tri-2", "", 40), "A new kind, so let's do it together."),
    ...led(triB("ex-tri-b", "", 75), triB("ex-tri-b2", "", 40), "Now part (b). We'll do this one together too."),
    ...practise(rigsQ("ex-rigs", "Now this one.", 40), rigsQ("ex-rigs-2", "Now one like it.", 55)),
    ...practise(hotelsQ("ex-hotels", "This is the hardest one.", 65, 210, 500, 335), hotelsQ("ex-hotels-2", "Now one like it.", 70, 205, 450, 300)),
  ]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
