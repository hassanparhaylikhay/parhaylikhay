/**
 * Angles: what the student works out for themselves where the lesson used to
 * say it, words for the wrong answers, and the exam questions and the check on
 * the number board, where they chase the angles in any order.
 */

import { rework } from "../beat"
import type { Beat as NumberBeat } from "../number/kit"
import { titled } from "../chapter"
import { type Vec, RAD } from "../geometry"
import { type RuleId, polar } from "../number/chase"
import { EIGHT, OUR, X, XY, acrossTwo, made, rays } from "../number/chase-kit"
import { type ChaseQ, chase } from "../number/openchase"
import { type CheckQ, checkUp, practise } from "../number/open-kit"
import { screenScale, PINK } from "./scene"
import { BEATS } from "./beats"

const D = "^\\circ"
const moved = (px: number) => (S: { drag: unknown; moved: number }) => !S.drag && S.moved >= px * screenScale(S as never)
const slip = (v: number, say: string) => ({ v, say })

export const OWN = rework(BEATS, {
  joins: {
    full: "is-360", half: "is-180", quarter: "is-90",
    "make-acute": "acute", "make-obtuse": "obtuse", "make-reflex": "reflex",
    "draw-ray": "share", "guess-180": "half-turn", "guess-360": "full-turn", "add-ray": "still-360",
    "draw-cross": "four", "tap-match": "vert-opp", "draw-par": "parallel", "draw-trans": "eight", "guess-sizes": "two-sizes",
    "par-again-3": "always-180",
  },
  words: {
    "make-reflex": `That's a *reflex* angle. It's bigger than $180${D}$.`,
    "guess-180": `They make half a turn. That's $180${D}$.`,
    "guess-360": `They make a full turn. That's $360${D}$.`,
    "tap-match": "They're *vertically opposite*, and always equal.",
  },
  plays: {
    "add-line": { say: `Move the line. Is it still $180${D}$?`, done: moved(160) },
    "add-point": { say: `Move the lines. Is it still $360${D}$?`, done: moved(160) },
  },
  drop: ["opposite"],
  asks: {
    middle: {
      say: "Which letter is at the corner?", options: ["Middle", "First", "Last"], no: "Look at the corner. Then find its letter in the name.",
      hide: S => { S.pulse = new Set(); S.lineTex = "\\angle ABC" },
    },
    "why-ab": {
      say: "Why are they equal? What do $a$ and $b$ add up to?", options: [`$180${D}$`, `$360${D}$`, `$90${D}$`], no: "They sit side by side on a straight line.",
      yes: `$a$ and $b$ make a straight line. That's $180${D}$.`, hide: S => { S.lineTex = null; S.halfIds = null },
    },
    "why-bc": {
      say: "What about $b$ and $c$?", options: [`$180${D}$`, `$360${D}$`, `$90${D}$`], no: "They're on a straight line too. It's the other line.",
      yes: `$b$ and $c$ make a straight line too.`, hide: S => { S.lineTex = null; S.halfIds = null },
    },
    "why-ac": {
      say: "So what do you know about $a$ and $c$?", options: ["They're the same", `They add up to $180${D}$`], no: `Both of them make $180${D}$ with $b$.`,
      yes: `Both make $180${D}$ with $b$, so $a$ and $c$ are the same.`,
      hide: S => { S.pulse = new Set(); S.fixed = { ...S.fixed, C2: PINK }; S.lineTex = `a + b = 180${D},\\quad b + c = 180${D}` },
    },
    copies: {
      say: "What did you notice about the two crossings?", options: ["They match exactly", "One has bigger angles"], no: "Look at the sizes at each crossing.",
      hide: S => { S.vis.ghost.t = 0 },
    },
    "only-par": {
      say: "Are the two crossings still copies?", options: ["No", "Yes"], no: "Look at the sizes. Do they still match?", yes: "They aren't. Only parallel lines make copies.",
    },
    corr: {
      say: "These are *corresponding*. What do you notice?", options: ["They're equal", `They add up to $180${D}$`], no: "Read both sizes again.",
      then: "corr-f", yes: "Corresponding angles make an F. They're equal.",
    },
    alt: {
      say: "These are *alternate*. What do you notice?", options: ["They're equal", `They add up to $180${D}$`], no: "Read both sizes again.",
      then: "alt-z", yes: "Alternate angles make a Z. They're equal.",
    },
    "alt-why-1": {
      say: "Why? First, what are these two?", options: ["Corresponding", "Co-interior"], no: "Follow the lines from one to the other. Which letter do they make?",
      yes: "They're corresponding, so they're equal.", hide: S => { S.shape = null; S.vis.shape.t = 0 },
    },
    "alt-why-2": {
      say: "What are the two at the bottom?", options: ["Vertically opposite", "Corresponding"], no: "They're at the same crossing, facing each other.",
      then: "alt-why-3", yes: "Those are equal too, so alternate angles are equal.",
    },
    coi: {
      say: "These are *co-interior*. What do you notice?", options: [`They add up to $180${D}$`, "They're equal"], no: "Read both sizes. Are they the same?",
      then: "coi-c", yes: `Co-interior angles make a C. They add up to $180${D}$.`,
    },
    "why-not": {
      say: `Why can't they both be $100${D}$?`, options: ["The lines would meet", `$100${D}$ is too big`], no: `One of them can be $100${D}$. Think about the two lines.`,
      then: "not-parallel", after: 6200,
    },
    "adds-200": {
      say: "What do they add up to now?", options: [`$200${D}$`, `$180${D}$`], no: "Read both sizes and add them.", yes: `$200${D}$. That's too much for parallel lines.`,
      hide: S => { S.vis.sum.t = 0 },
    },
  },
  slips: {
    "line-q1": [slip(230, `A straight line is $180${D}$, not $360${D}$.`), slip(180, `That's both angles. Take $130${D}$ away.`), slip(130, "These two aren't equal. They share a straight line."), slip(60, `Nearly. Work out $180 - 130$ again.`)],
    "line-q2": [slip(115, `That's the two you know. Now take it from $180${D}$.`), slip(140, `Take away the $75${D}$ too.`), slip(105, `Take away the $40${D}$ too.`), slip(245, `A straight line is $180${D}$, not $360${D}$.`), slip(75, `Nearly. Add $40$ and $75$ again.`)],
    "point-q1": [slip(285, `That's the three you know. Now take it from $360${D}$.`), slip(85, `Nearly. Add the three you know again.`), slip(65, `Nearly. Add the three you know again.`), slip(160, `Take away the $85${D}$ too.`), slip(185, `Take away the $90${D}$ too.`)],
    "point-q2": [slip(235, `That's the two you know. Now take it from $360${D}$.`), slip(220, `Take away the $95${D}$ too.`), slip(265, `Take away the $140${D}$ too.`), slip(55, `All the way round is $360${D}$, not $180${D}$.`)],
    "cross-q1": [slip(110, "That's for angles side by side. These are opposite."), slip(290, `That's for all the way round. These two are opposite.`), slip(20, "These two are opposite each other. No taking away.")],
    "cross-q2": [slip(70, "That's for opposite angles. These are side by side."), slip(290, `A straight line is $180${D}$, not $360${D}$.`), slip(20, `A straight line is $180${D}$, not $90${D}$.`)],
    "par-q1": [slip(115, "That's for a C shape. These two make an F."), slip(25, "These two make an F. No taking away.")],
    "par-q2": [slip(115, "That's for a C shape. These two make a Z."), slip(25, "These two make a Z. No taking away.")],
    "par-q3": [slip(65, "That's for an F or a Z. These two make a C."), slip(25, `A C shape adds up to $180${D}$, not $90${D}$.`), slip(295, `A C shape adds up to $180${D}$, not $360${D}$.`)],
    "par-x1": [slip(72, `That's the angle next to $x$. They share a straight line.`), slip(18, `A straight line is $180${D}$, not $90${D}$.`), slip(118, `Nearly. Work out $180 - 72$ again.`), slip(288, `A straight line is $180${D}$, not $360${D}$.`)],
    "par-x2": [slip(115, `$x$ is the smaller size. It makes $180${D}$ with $115${D}$.`), slip(75, `Nearly. Work out $180 - 115$ again.`), slip(245, `They add up to $180${D}$, not $360${D}$.`)],
    "exam-p": [slip(112, "That's for an F or a Z. These two make a C."), slip(78, `Nearly. Work out $180 - 112$ again.`), slip(248, `A C shape adds up to $180${D}$, not $360${D}$.`)],
    "exam-q": [slip(112, `Use $p$. It makes an F with $q$.`), slip(102, `That isn't on this crossing line. Use $p$.`), slip(78, `That isn't on this crossing line. Use $p$.`)],
  },
})

// ── exam questions ───────────────────────────────────────────────────────

const ALL: RuleId[] = ["corr", "alt", "coint", "vert", "line", "point"]

/** 2025 June, Paper 13, question 3(a). */
const straight = (a: number, lean: number): ChaseQ => ({
  fig: rays("P", { A: 180 + lean, B: lean, C: lean + a }, ["APB", "PC"], ["BPC", "APC"]), draw: { names: { A: "A", B: "B", P: OUR("P"), C: OUR("C") } },
  given: { BPC: a }, find: "APC", call: { APC: "x" }, like: ["line"],
})
const S25 = chase({ id: "ex-line", say: "This one is from a past paper. We'll do it together.", guide: true, card: "$AB$ is a straight line. Work out the value of $x$." }, straight(37, -45))

/** 2023 November, Paper 12, question 6: two pairs of parallel lines. */
const twoPairs = (b: number, lean: number): ChaseQ => {
  const o: Vec = [0, 0], up = lean + b, X = polar(o, 1.07, lean), B = polar(o, 2.95, lean), C = polar(X, 0.97, up)
  return {
    fig: {
      at: { A: o, B, X, C, D: polar(C, 2.1, lean), E: polar(X, 0.75, up + 180), F: polar(B, 1.12, up + 180) },
      lines: ["AXB", "EXC", "FB", "CD"], par: [["AB", "CD"], ["EC", "FB"]], angles: ["ABF", "AXE", "BXE", "AXC", "BXC", "DCE"],
    },
    draw: { names: { A: "A", B: "B", C: "C", D: "D", E: "E", F: "F", X: OUR("X") } },
    given: { ABF: b }, find: ["AXE", "DCE"], call: { AXE: "x", DCE: "y" }, like: ALL,
  }
}
const pairsCard = (b: number) => `$AB$ and $CD$ are parallel lines. $EC$ and $FB$ are parallel lines. Angle $ABF = ${b}${D}$. (a) Find the value of $x$. (b) Find the value of $y$.`
const W23 = chase({ id: "ex-pairs", say: "This one is yours. Start with any angle.", card: pairsCard(73) }, twoPairs(73, 10))
const W23B = chase({ id: "ex-pairs-2", say: "Now one like it.", card: pairsCard(58) }, twoPairs(58, -6))

// ── the check ────────────────────────────────────────────────────────────

const round = (a: number, b: number, turn: number): ChaseQ => ({
  fig: rays("P", { A: turn, B: turn + 90, C: turn + 90 + a, D: turn + 90 + a + b }, ["PA", "PB", "PC", "PD"], ["APB", "BPC", "CPD", "DPA"]),
  given: { APB: null, BPC: a, CPD: b }, find: "DPA", call: { DPA: "x" }, like: ["point"],
})
const crossed = (a: number, b: number, lean: number): ChaseQ => ({
  fig: rays("P", { B: lean, E: lean + a, C: lean + a + b, A: lean + 180, D: lean + a + b + 180 }, ["APB", "CPD", "PE"], ["BPE", "CPE", "APC", "APD", "BPD"]),
  given: { BPE: a, CPE: b }, find: "BPD", call: { BPD: "x" }, like: ["line", "vert"],
})
const across = (t: number, tilt: number): ChaseQ => ({ fig: acrossTwo(t, EIGHT, { tilt }), given: { AEG: 180 - t + tilt }, find: "DFE", call: { DFE: "x" }, like: ALL })
const four = (a: number, b: number): ChaseQ => {
  const o: Vec = [0, 0], B: Vec = [2.6, 0], P = polar(o, 1.25, a), h = P[1]
  return {
    fig: { at: { A: o, B, D: P, C: [B[0] - h / Math.tan(b * RAD), h] }, lines: ["AB", "BC", "CD", "DA"], par: [["AB", "DC"]], angles: ["BAD", "ADC", "ABC", "BCD"] },
    given: { BAD: a, ABC: b }, find: ["ADC", "BCD"], call: { ADC: "x", BCD: "y" }, like: ["coint"],
  }
}
const zigzag = (a: number, b: number): ChaseQ => {
  const E: Vec = [0, 0], B = polar(E, 1.05, a), C = polar(E, 1.15, -b)
  return {
    fig: { at: { E, F: [-0.75, 0], G: [1.9, 0], B, A: [B[0] - 1.35, B[1]], C, D: [C[0] - 1.35, C[1]] }, lines: ["AB", "FEG", "DC", "EB", "EC"], par: [["AB", "FG"], ["DC", "FG"]], angles: ["ABE", "BEG", "CEG", "BEC", "DCE"] },
    given: { ABE: a, DCE: b }, find: "BEC", call: { BEC: "x" }, like: ["alt"],
  }
}
const CHECK: CheckQ[] = [
  { ...made("c-point", round(120, 85, 20), `Four lines meet at $P$. ${X}`), what: "Angles round a point", like: made("c-point-2", round(75, 110, -30), `Four lines meet at $P$. ${X}`) },
  { ...made("c-cross", crossed(70, 62, 0), `$AB$ and $CD$ are straight lines. ${X}`), what: "Lines that cross", like: made("c-cross-2", crossed(48, 76, 10), `$AB$ and $CD$ are straight lines. ${X}`) },
  { ...made("c-across", across(64, 0), `$AB$ is parallel to $CD$. ${X}`), what: "A line across parallel lines", like: made("c-across-2", across(128, 0), `$AB$ is parallel to $CD$. ${X}`) },
  { ...made("c-four", four(74, 58), `$AB$ is parallel to $DC$. ${XY}`, "Find $x$ and $y$."), what: "Co-interior angles", like: made("c-four-2", four(66, 81), `$AB$ is parallel to $DC$. ${XY}`, "Find $x$ and $y$.") },
  { ...made("c-zig", zigzag(34, 47), `$AB$, $FG$ and $DC$ are parallel lines. ${X}`), what: "Three parallel lines", like: made("c-zig-2", zigzag(52, 41), `$AB$, $FG$ and $DC$ are parallel lines. ${X}`) },
]
export const PAGE: NumberBeat[] = [...titled("Exam questions", [...practise(S25), ...practise(W23, W23B)]), ...titled("Check yourself", checkUp("c", CHECK))]
