/**
 * Negative enlargements (7.1, the seventh lesson of Unit 7), on the coordinate
 * plane with light from the centre.
 *
 * The student pulls a corner in towards the light and keeps going: the shape
 * comes out on the other side, upside down. That is all a negative scale factor
 * is. The number says how many times as big, and the minus says the other side.
 * One corner's steps show the same thing in numbers: 2 right times −2 is 4 left.
 * Then images are drawn, scale factors are read (the sign first), and the centre
 * is found between the two shapes.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * s24_21 Q6(b) → enlargement, −1/2, (0, 1); s19_12 Q16(b) → (2,5), (6,5), (6,3);
 * w19_22 Q2(b) → enlargement, −3, (−3, 2); w17_22 Q4(a)(ii) → (1,4), (3,4),
 * (3,−2); s25_13 Q19 → enlargement, −1/2, (1, 0).
 *
 * Colours: the shape we start from is blue, its image is pink, the light and
 * what is in the hand are yellow.
 */

import { applyParts } from "../chapter"
import type { Vec } from "../geometry"
import { type Scene, CHALK, PINK, resetBeat } from "./scene"
import { type Beat, ask, inQuestion, look, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { dot, nm } from "./coord-kit"
import { type Motion, type MovesSpec, also, askVec, atom, beside, drop, field, fits, hand, landed, later, on, op, playWith, plot, speak, tapSpots, typing, vecNode } from "./moves-kit"
import type { MShape } from "./moves"
import { act, describe } from "./describe"
import { turn } from "./turn-kit"
import { WRONG_PLACE, became, eachGrows, goesTo, grow, growOn, growWalk, grown, joinUp, joined, lampAt, lightChecks, pair, ray, side, stretch, wrongGrows } from "./grow-kit"

const F = field(-6, 6, -5, 5), O: Vec = [0, 0], { growPoint, drawIt, pointAt } = growOn(F)
const factorOf = (m: Motion) => (m.k === "grow" ? m.f : 1)

// ── 1. through the light ─────────────────────────────────────────────────

const A1: Vec[] = [[1, 1], [3, 1], [3, 2]], A2: Vec[] = [[-1, 0], [1, 0], [1, 1]], C2: Vec = [2, -1]
const pull = (o: Partial<NonNullable<MovesSpec["tool"]>> = {}): MovesSpec => ({ shapes: [{ id: "a", pts: A1, name: "A" }], tool: { k: "grow", pts: A1, c: O, lo: -2, hi: 2, at: 1, ...o }, pin: { at: O, kind: "lamp", wait: 0.4 } })
const THROUGH: Beat[] = [
  playWith("n-pull", "Pull a corner of $A$ towards the light. When you reach the light, keep going.", on(F(pull())), {
    times: 1, wants: [-1.5, -1, -2], still: T => T.n > 0, says: "It comes out on the other side, upside down. Now the scale factor is *negative*.",
  }),
  hand("n-one", "Pull it through again. Stop when it is the same size as $A$.", on(F(pull({ want: -1 }))), {
    check: (_S, m) => { const f = factorOf(m); return f === -1 ? true : f === 1 ? null : f > 0 ? "It is still on the same side as $A$. Pull it through the light." : `Now it is ${Math.abs(f) > 1 ? "bigger" : "smaller"} than $A$. We want the same size.` },
    then: S => { also(S, { arrows: [side("l0", A1, 0, { at: 0.2 }), side("m0", grown(O, -1, A1), 0, { col: PINK, at: 0.9 })] }); speak(S, "The scale factor is $-1$. It is the same size, on the other side of the centre.") }, wait: 5400,
  }),
  watch("n-turn", "Turning the shape $180^{\\circ}$ about the centre does the same thing.", S => {
    on(F({ shapes: pair(A1, O, -1, { at: 0.2 }) }))(S)
    act(S, turn(O, 180), A1, S2 => { fits(S2, landed(S2)); speak(S2, "So a scale factor of $-1$ is the same as a rotation of $180^{\\circ}$.") }, { wait: 1.2, dur: 2.6 })
  }, 9),
  playWith("n-move", "Now drag the light to other places. The scale factor stays $-1$. Watch where $B$ goes.", on(F({ shapes: [{ id: "a", pts: A2, name: "A" }, { id: "b", pts: grown(C2, -1, A2), grown: { of: "a", f: -1 }, col: PINK, name: "B" }], rays: A2.map((p, i) => ray(`r${i}`, C2, p, -1, { live: true, at: 0.6 + i * 0.3 })), pin: { at: C2, kind: "lamp", drag: true, want: [-2, 2], wait: 0.2 } })), {
    times: 3, spots: [[-2, 2], [0, 2], [2, 1], [2, -1]], next: { 1: "Try it above $A$, and below $A$." }, says: "The light is always between $A$ and $B$.",
  }),
  hand("n-two", "Now stop when every side is $2$ times as long, on the other side.", on(F(pull({ want: -2, lo: -2.5 }))), {
    check: (_S, m) => { const f = factorOf(m); return f === -2 ? true : f === 1 ? null : f > 0 ? "It is still on the same side as $A$. Pull it through the light." : `Now the top side is $${nm(2 * Math.abs(f))}$ squares long. We want $4$.` },
    then: S => { also(S, { arrows: [side("l0", A1, 0, { at: 0.2 }), side("m0", grown(O, -2, A1), 0, { col: PINK, at: 0.9 })] }); speak(S, "The scale factor is $-2$. The $2$ means every side is $2$ times as long."); later(S, 4.4, S2 => speak(S2, "The minus sign means it is on the other side of the centre.")) }, wait: 8800,
  }),
]

// ── 2. one point ─────────────────────────────────────────────────────────

const V: Vec = [3, -1], VQ = goesTo(O, -2, V)
const POINT: Beat[] = [
  hand("p-ray", "$P$ is $2$ right and $1$ up from the centre. Pull it through until the scale factor is $-2$.", on(F({ tool: { k: "grow", pts: [O, [2, 0], [2, 1]], c: O, way: true, tell: true, lo: -3, hi: 2, want: -2, at: 1 }, pin: { at: O, kind: "lamp" } }, { pts: [dot("p", 2, 1, { tex: "P", side: "nw", at: 0.4 })] })), {
    check: (_S, m) => { const f = factorOf(m); return f === -2 ? true : f === 1 ? null : f > 0 ? "Pull it through the centre, to the other side." : `That is a scale factor of $${nm(f)}$. We want $-2$.` },
    then: S => { speak(S, "Now it is $4$ left and $2$ down."); later(S, 3, S2 => speak(S2, "Right turned into left, and up turned into down.")) }, wait: 6800,
  }),
  askVec("p-vec", "Here is the vector from the centre to $P$. Multiply it by $-2$.", typing(F({ arrows: [{ id: "o", a: O, b: V, col: "#00abfa", at: 0.8 }], pin: { at: O, kind: "lamp" } }, { pts: [dot("p", V[0], V[1], { tex: "P", side: "ne", at: 0.4 })] })), {
    v: VQ, lead: [atom("k", "-2"), op("tm", "\\times"), vecNode("pv", V[0], V[1]), op("eq", "=")],
    slips: [{ v: [6, -2], say: "Those are $2$ times as big. Now multiply by the minus sign too." }, { v: [-6, -2], say: "The top number is right. The bottom one is $-2 \\times -1$. What sign does that have?" }, { v: [1, -3], say: "You added $-2$. We need to multiply by it." }, { v: [-3, 1], say: "You changed both signs. Now multiply by $2$ as well." }],
    other: "Multiply each number by $-2$. Take care with the signs.",
    walk: [{ say: "Multiply the top number by $-2$. Then do the same with the bottom number." }, { say: "A negative times a negative is positive." }],
    then: S => { stretch(S, O, V, -2, S2 => speak(S2, "$6$ left and $2$ up. It is the same place as going through the light.")) }, wait: 8000,
  }),
  growPoint("p-tap", "The scale factor is $-2$. Tap where $P$ goes.", [1, 2], -2, O, "$1$ right and $2$ up became $2$ left and $4$ down."),
  growPoint("p-cen", "Now the centre is at $(1, -1)$. The scale factor is $-2$. Tap where $P$ goes.", [2, 1], -2, [1, -1], "$1$ right and $2$ up became $2$ left and $4$ down.", { more: "We always count from the centre, not from the origin.", wait: 8200 }),
  growPoint("p-half", "The scale factor is $-\\tfrac{1}{2}$ now. Tap where $P$ goes.", [4, -2], -0.5, O, "$4$ right and $2$ down became $2$ left and $1$ up. It is half as far, on the other side."),
]

// ── 3. drawing the image ─────────────────────────────────────────────────

const T1: Vec[] = [[-4, 1], [-3, 1], [-3, 2]], D1: Vec = [-1, 0], T2: Vec[] = [[-5, 2], [-1, 2], [-1, 4]], D2: Vec = [1, 0]
const COUNT = "Count from the centre to the ring first."
const DRAW: Beat[] = [
  plot("d-one", "Now a whole shape. The scale factor is $-2$. Tap where the corner with the ring goes.", on(F({ shapes: [{ id: "a", pts: T1, name: "A" }], pin: { at: D1, kind: "lamp" } })), {
    from: T1, to: grown(D1, -2, T1), name: "B", guide: true, other: COUNT, slips: wrongGrows(D1, -2), walk: growWalk(T1, D1, -2),
    each: eachGrows(T1, D1, -2, (S, i) => { if (i < 2) speak(S, i ? "Now tap where the last corner goes." : `Yes. ${became(D1, T1[0], -2)}. Now tap where the next corner goes.`) }),
    then: lightChecks(T1, D1, -2, "It lands on your drawing. So every corner is right."), wait: 7400,
  }),
  plot("d-own", "Now do this one on your own. The scale factor is $-\\tfrac{1}{2}$. Tap where the three corners go.", on(F({ shapes: [{ id: "a", pts: T2, name: "A" }], pin: { at: D2, kind: "lamp" } })), {
    from: T2, to: grown(D2, -0.5, T2), name: "B", other: "Count from the centre to a corner. Halve both numbers, and go to the other side of the centre.", moved: WRONG_PLACE, slips: wrongGrows(D2, -0.5), walk: growWalk(T2, D2, -0.5),
    then: lightChecks(T2, D2, -0.5, "It lands on your drawing."), wait: 6600,
  }),
]

// ── 4. which scale factor? ───────────────────────────────────────────────

const N1: Vec[] = [[-4, 1], [-2, 1], [-2, 2]], M1: Vec = [-1, 0], N2: Vec[] = [[1, 1], [5, 1], [5, 5]], M2: Vec = [-1, -1]
const sides = (A: Vec[], c: Vec, f: number) => (S: Scene) => { drop(S, "w*"); S.moves!.shapes.forEach(s => { s.edges = undefined }); also(S, { arrows: [side("l0", A, 0), side("m0", grown(c, f, A), 0, { col: PINK, at: 0.8 })] }) }
const sideWalk = (A: Vec[], c: Vec, f: number) => [
  { say: "These two are the same side. How many times as long is the second one?", show: (S: Scene) => { S.moves!.shapes.forEach(s => { s.edges = [0] }); also(S, { arrows: [side("w0", A, 0), side("w1", grown(c, f, A), 0, { col: PINK, at: 0.8 })] }) } },
  { say: "Now the sign. $B$ is upside down." },
]
const FACTOR: Beat[] = [
  pickBeat("f-sign", "$A$ was enlarged to get $B$. Is the scale factor positive or negative?", beside(F({ shapes: pair(N1, M1, -2) })), {
    options: ["Positive", "Negative"], answer: 1, notes: { 0: "With a positive scale factor, $B$ would be the same way up as $A$." }, rightNote: "Yes. $B$ is upside down, so the scale factor is negative.", after: 3800,
  }),
  ask("f-num", "So what is the scale factor?", typing(F({ shapes: pair(N1, M1, -2, { at: 0 }) })), {
    lead: "\\text{scale factor}", answer: -2, neg: true, calc: true,
    slips: [{ v: "2", say: "The size is right. $B$ is upside down, so what sign does it need?" }, { v: "-4", say: "Compare one side of $B$ with the same side of $A$." }, { v: "-0.5", say: "That takes $B$ to $A$. We start from $A$." }],
    other: "Compare the bottom side of $A$ with the top side of $B$. Then think about the sign.",
    walk: sideWalk(N1, M1, -2), then: S => { sides(N1, M1, -2)(S); speak(S, "Yes. Each side is $2$ times as long, and $B$ is upside down.") }, wait: 4800,
  }),
  ask("f-half", "What is the scale factor here?", typing(F({ shapes: pair(N2, M2, -0.5) })), {
    lead: "\\text{scale factor}", answer: -0.5, typed: "−1÷2", neg: true, dec: true, calc: true,
    slips: [{ v: "0.5", say: "The size is right. $B$ is upside down, so what sign does it need?" }, { v: "-2", say: "That takes $B$ to $A$. We start from $A$, and $B$ is smaller." }, { v: "2", say: "That takes $B$ to $A$. We start from $A$, and $B$ is smaller." }],
    other: "Divide a side of $B$ by the same side of $A$. Then think about the sign.",
    walk: sideWalk(N2, M2, -0.5), then: S => { sides(N2, M2, -0.5)(S); speak(S, "Yes. Each side is half as long, and $B$ is upside down.") }, wait: 4800,
  }),
]

// ── 5. the centre, and describing it ─────────────────────────────────────

const U1: Vec[] = [[1, 3], [3, 3], [3, 4]], V1: Vec = [0, 2], U2: Vec[] = [[3, 2], [4, 2], [4, 3]], V2: Vec = [2, 1]
const TELL: Beat[] = [
  joinUp("t-join", "Now the centre. Tap the corner of $B$ that matches the corner with the ring.", on(F({ shapes: pair(U1, V1, -2, { at: 0.5 }) })), {
    A: U1, c: V1, f: -2, next: "The centre is somewhere on this line. Now match the next corner.", end: "This time the lines cross between $A$ and $B$.",
  }),
  tapSpots("t-tap", "So where is the centre? Tap it.", on(F({ shapes: pair(U1, V1, -2, { at: 0 }), rays: U1.slice(0, 2).map((p, i) => ({ ...joined(`j${i}`, V1, p, -2), at: 0 })) })), {
    spots: [V1], why: () => "The centre is where the two lines cross.",
    then: S => { lampAt(S, V1); act(S, grow(V1, -2), U1, S2 => { fits(S2, landed(S2)); speak(S2, "Yes. The centre is $(0, 2)$.") }, { wait: 0.8, dur: 2.4 }) }, wait: 6600,
  }),
  describe("t-one", "Now describe this one fully. What takes $A$ to $B$?", beside(F({ shapes: pair(U2, V2, -3) })), { from: U2, m: grow(V2, -3), end: "An enlargement, scale factor $-3$, centre $(2, 1)$. Don't forget the minus sign." }),
]

// ── exam questions ───────────────────────────────────────────────────────

const quiet = (s: MShape & { at?: number }): MShape & { at?: number } => ({ ...s, col: CHALK, op: 0.55 })
const G1 = field(-6, 8, -8, 6), G2 = field(-7, 7, 0, 8), G3 = field(-7, 7, -6, 6), G4 = field(-6, 8, -6, 10), G5 = field(-6, 6, -6, 6)
const E1: Vec[] = [[4, 1], [6, 1], [4, -3]], E1C: Vec = [0, 1]
const E2: Vec[] = [[-3, 2], [-1, 2], [-3, 3]], E2C: Vec = [0, 3], E2S: MovesSpec["shapes"] = [{ id: "a", pts: E2, name: "A" }, quiet({ id: "x", pts: [[-6, 6], [-4, 6], [-6, 7]], name: "B", at: 0.6 })]
const E3: Vec[] = [[-6, 1], [-5, 1], [-5, 2], [-6, 3]], E3C: Vec = [-3, 2], E3S: MovesSpec["shapes"] = [...pair(E3, E3C, -3, { at: 0.6, b: "C" }), quiet({ id: "x", pts: [[-6, -3], [-5, -3], [-5, -4], [-6, -5]], name: "B", at: 0.9 })]
const E4: Vec[] = [[-3, 1], [-2, 1], [-3, 4]], E4C: Vec = [-1, 2]
const E5: Vec[] = [[-5, -2], [-1, -2], [-5, -4]], E5C: Vec = [1, 0]
const EXAM: Beat[] = [
  // s24_21 Q6(b)
  ...inQuestion("6 (b) Describe fully the single transformation that maps triangle $A$ onto triangle $B$.", [
    qIntro("x1-intro", on(G1({ shapes: pair(E1, E1C, -0.5, { at: 0.6 }) })), { say: "Here is a question from a past paper. We'll do it together.", after: 6 }),
    pickBeat("x1-s", "$B$ is smaller, so it is an enlargement. Is the scale factor positive or negative?", beside(G1({ shapes: pair(E1, E1C, -0.5, { at: 0 }) })), {
      options: ["Positive", "Negative"], answer: 1, notes: { 0: "With a positive scale factor, $B$ would be the same way up as $A$." }, rightNote: "Yes. $B$ is upside down, so it is negative.", after: 3400,
    }),
    describe("x1-b", "Now the whole answer. What kind of transformation is it?", beside(G1({ shapes: pair(E1, E1C, -0.5, { at: 0 }) })), { from: E1, m: grow(E1C, -0.5), end: "So the answer is an enlargement, scale factor $-\\tfrac{1}{2}$, centre $(0, 1)$." }),
  ]),
  // s19_12 Q16(b)
  ...inQuestion("16 Triangle $A$ and triangle $B$ are drawn on the grid.\n(b) Triangle $A$ is mapped onto triangle $C$ by an enlargement with centre $(0, 3)$ and scale factor $-2$.\nOn the grid, draw triangle $C$.", [
    qIntro("x2-intro", on(G2({ shapes: E2S })), { say: "We'll do this one together too.", after: 7 }),
    tapSpots("x2-c", "First, tap the centre of the enlargement.", on(G2({ shapes: E2S })), { spots: [E2C], why: (_S, p) => `That is $(${nm(p[0])}, ${nm(p[1])})$. We want $(0, 3)$.`, then: S => { lampAt(S, E2C); speak(S, "Yes. Triangle $C$ will be on the other side of it.") }, wait: 3400 }),
    plot("x2-b", "Tap where the corner with the ring goes.", on(G2({ shapes: E2S, pin: { at: E2C, kind: "lamp" } })), {
      from: E2, to: grown(E2C, -2, E2), name: "C", guide: true, other: COUNT, slips: wrongGrows(E2C, -2), walk: growWalk(E2, E2C, -2),
      each: eachGrows(E2, E2C, -2, (S, i) => { if (i < 2) speak(S, i ? "Now tap where the last corner goes." : `Yes. ${became(E2C, E2[0], -2)}. Now tap where the next corner goes.`) }),
      then: lightChecks(E2, E2C, -2, "It lands on your drawing, so triangle $C$ is right."), wait: 7400,
    }),
  ], { short: "(b) Triangle $A$ is mapped onto triangle $C$ by an enlargement with centre $(0, 3)$ and scale factor $-2$.\nOn the grid, draw triangle $C$." }),
  // w19_22 Q2(b)
  ...inQuestion("2 Shapes $A$, $B$ and $C$ are drawn on the grid.\n(b) Describe fully the single transformation that maps shape $A$ onto shape $C$.", [
    qIntro("x3-intro", on(G3({ shapes: E3S })), { say: "Now do this one on your own. Look for shape $C$.", after: 6 }),
    ...tracked("describing a negative enlargement", [describe("x3-b", "What takes $A$ to $C$?", beside(G3({ shapes: E3S })), { from: E3, m: grow(E3C, -3), b: "C", end: "Yes. An enlargement, scale factor $-3$, centre $(-3, 2)$." })]),
  ], { short: "(b) Describe fully the single transformation that maps shape $A$ onto shape $C$." }),
  // w17_22 Q4(a)(ii)
  ...inQuestion("4 (a) Triangle $A$ is shown on the grid.\n(ii) Triangle $A$ is mapped onto triangle $C$ by an enlargement scale factor $-2$, centre $(-1, 2)$.\nDraw and label triangle $C$ on the grid.", [
    qIntro("x4-intro", on(G4({ shapes: [{ id: "a", pts: E4, name: "A" }] })), { say: "Do this one on your own too.", after: 7 }),
    ...tracked("drawing a negative enlargement", [plot("x4-c", "Tap where the three corners of $C$ go.", on(G4({ shapes: [{ id: "a", pts: E4, name: "A" }] })), {
      from: E4, to: grown(E4C, -2, E4), name: "C", other: "Count from the centre to a corner. Multiply both numbers by $2$, and go to the other side of the centre.", moved: WRONG_PLACE, slips: wrongGrows(E4C, -2), walk: growWalk(E4, E4C, -2),
      then: lightChecks(E4, E4C, -2, "It lands on your drawing."), wait: 6600,
    })]),
  ], { short: "(ii) Triangle $A$ is mapped onto triangle $C$ by an enlargement scale factor $-2$, centre $(-1, 2)$.\nDraw and label triangle $C$ on the grid." }),
  // s25_13 Q19
  ...inQuestion("19 The diagram shows triangle $A$ and triangle $B$.\nDescribe fully the single transformation that maps triangle $A$ onto triangle $B$.", [
    qIntro("x5-intro", on(G5({ shapes: pair(E5, E5C, -0.5, { at: 0.6 }) })), { say: "Last one. Do it on your own.", after: 6 }),
    ...tracked("describing a negative enlargement", [describe("x5-a", "What takes $A$ to $B$?", beside(G5({ shapes: pair(E5, E5C, -0.5, { at: 0.6 }) })), { from: E5, m: grow(E5C, -0.5), end: "Yes. An enlargement, scale factor $-\\tfrac{1}{2}$, centre $(1, 0)$." })]),
  ]),
]

// ── the check ────────────────────────────────────────────────────────────

const Y1: Vec[] = [[2, 2], [4, 2], [4, 3]], Y1L: Vec[] = [[-2, 0], [-3, 0], [-3, 1]], Y2: Vec[] = [[-5, 1], [-1, 1], [-1, 5]], Y2L: Vec[] = [[1, 1], [2, 1], [2, 2]]
const CHECK = checkUp("c", [
  pictured("drawing a negative enlargement", ["Triangle $A$ is enlarged by scale factor $-2$, centre $(1, 1)$.", drawIt("c1", "Tap the three corners of the image.", Y1, [1, 1], -2)],
    ["Triangle $A$ is enlarged by scale factor $-2$, centre $(-1, -1)$.", drawIt("c1-like", "One more. Tap the three corners of the image.", Y1L, [-1, -1], -2)]),
  pictured("describing a negative enlargement", ["Triangle $A$ is mapped onto triangle $B$.", describe("c2", "Describe the transformation.", beside(F({ shapes: pair(Y2, [1, -1], -0.5, { at: 0.4 }) })), { from: Y2, m: grow([1, -1], -0.5), wait: 3600, end: "Yes. An enlargement, scale factor $-\\tfrac{1}{2}$, centre $(1, -1)$." })],
    ["Triangle $A$ is mapped onto triangle $B$.", describe("c2-like", "One more. Describe the transformation.", beside(F({ shapes: pair(Y2L, O, -2, { at: 0.4 }) })), { from: Y2L, m: grow(O, -2), wait: 3600, end: "Yes. An enlargement, scale factor $-2$, centre $(0, 0)$." })]),
  pictured("finding where a point goes", ["The point $(4, 2)$ is enlarged by scale factor $-2$, centre $(2, 1)$.", pointAt("c3", "Find the coordinates of its image.", [4, 2], [2, 1], -2)],
    ["The point $(-1, 2)$ is enlarged by scale factor $-2$, centre $(0, 1)$.", pointAt("c3-like", "One more. Find the coordinates of its image.", [-1, 2], [0, 1], -2)]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a negative scale factor puts the image on the other side of the centre.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "The image is upside down, and the centre is between the two shapes.",
          "To draw one, count from the centre to a corner. Multiply both numbers, then go the opposite way.",
          "To read a scale factor, compare two sides first. Then check if the image is upside down.",
          "Lines through corners and their images cross at the centre.",
          "A full answer is like this. Enlargement, scale factor $-2$, centre $(0, 3)$.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...THROUGH, ...POINT, ...DRAW, ...FACTOR, ...TELL, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["n-pull", "Through the light"],
  ["p-ray", "One point"],
  ["d-one", "Drawing the image"],
  ["f-sign", "Finding the scale factor"],
  ["t-join", "Finding the centre"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
