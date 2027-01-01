/**
 * Enlargements (7.1, the sixth lesson of Unit 7), on the coordinate plane with
 * light in place of tracing paper: paper can't change the size of a shape.
 *
 * Light shines from one point through the corners of a shape, and the student
 * pulls the shape out along it. Every side grows by the same scale factor. Then
 * the point the light comes from: the centre. A corner's steps from the centre
 * are multiplied by the scale factor, and that is all it takes to draw an image.
 * A scale factor of a half brings the shape in, and it is still an enlargement.
 * How many of A fit into B shows why the area grows by the square. Last, the
 * centre is found the way it is done in the exam, with a ruler through corners
 * and their images.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * w24_11 Q9(a) → enlargement, 3, (3, 4); w21_11 Q13(b) → (6,−1), (6,−5), (4,−5);
 * w20_11 Q20(a) → centre (4, 2), scale factor 3; s22_21 Q10(c) → (−1,0),
 * (−1,−3), (5,−3); s24_22 Q5(b) → (−4, 5), 13.5; w23_12 Q7(b) → (−7,2), (−1,2),
 * (−1,−4), (−4,−4), (−4,−1), (−7,−1).
 *
 * Colours: the shape we start from is blue, its image is pink, the light and
 * what is in the hand are yellow.
 */

import { applyParts } from "../chapter"
import type { Vec } from "../geometry"
import { type Scene, CHALK, PINK, YELLOW, resetBeat } from "./scene"
import { type Beat, ask, inQuestion, look, pickBeat, qIntro, room, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { dot, nm } from "./coord-kit"
import { type Motion, type MovesSpec, also, beside, drop, field, fits, hand, landed, later, on, pickShape, playWith, plot, speak, tapSpots, typing } from "./moves-kit"
import type { MShape } from "./moves"
import { act, describe } from "./describe"
import { WRONG_PLACE, at, became, eachGrows, grow, growOn, growWalk, grown, joinUp, joined, lampAt, lightChecks, pair, ray, side, wrongGrows } from "./grow-kit"

const F = field(-6, 6, -5, 5), O: Vec = [0, 0], { pt, growPoint, drawIt, pointAt } = growOn(F)
const factorOf = (m: Motion) => (m.k === "grow" ? m.f : 1)

// ── 1. bigger, and still the same shape ──────────────────────────────────

const A1: Vec[] = [[-4, -3], [-2, -3], [-2, -2]], C1: Vec = [-5, -4]
const A3: Vec[] = [[-5, 2], [-3, 2], [-3, 3]], B3: Vec[] = [[-1, -2], [5, -2], [5, 1]]
const A4: Vec[] = [[-5, 2], [-3, 2], [-3, 3]], P4: Vec[] = [[-5, -3], [-1, -3], [-1, -2]], Q4: Vec[] = [[0, 1], [4, 1], [4, 3]], R4: Vec[] = [[2, -4], [4, -4], [4, -2]]
const GROW: Beat[] = [
  playWith("g-pull", "Light shines from this point through the corners of $A$. Pull one of the yellow corners.", on(F({ shapes: [{ id: "a", pts: A1, name: "A" }], tool: { k: "grow", pts: A1, c: C1, lo: 1, hi: 3, at: 1.6 }, pin: { at: C1, kind: "lamp", wait: 0.8 } })), {
    times: 3, next: { 1: "Pull it further. Then let it come back in." }, says: "The shape gets bigger, but it is still the same shape. This is called an *enlargement*.",
  }),
  hand("g-twice", "The bottom side of $A$ is $2$ squares long. Pull a corner until it is $4$ squares long.", on(F({ shapes: [{ id: "a", pts: A1, name: "A", edges: [0] }], arrows: [side("l0", A1, 0, { at: 1.2 })], tool: { k: "grow", pts: A1, c: C1, lo: 1, hi: 3, want: 2, at: 0.6 }, pin: { at: C1, kind: "lamp" } })), {
    check: (_S, m) => { const f = factorOf(m); return f === 2 ? true : f === 1 ? null : `Now it is $${nm(2 * f)}$ squares long. We want $4$.` },
    then: S => {
      const B = grown(C1, 2, A1), a = S.moves!.shapes.find(s => s.id === "a")
      if (a) a.edges = undefined
      also(S, { arrows: [side("m0", B, 0, { col: PINK, at: 0.2 }), side("l1", A1, 1, { at: 2.6 }), side("m1", B, 1, { col: PINK, at: 3.4 })] })
      speak(S, "The bottom side is $2$ times as long. So is every other side.")
      later(S, 5, S2 => speak(S2, "We say the *scale factor* is $2$."))
    }, wait: 9000,
  }),
  ask("g-fac", "Here $A$ was enlarged again to get $B$. What is the scale factor?", typing(F({ shapes: [{ id: "a", pts: A3, name: "A" }, { id: "b", pts: B3, col: PINK, name: "B", at: 0.9 }] })), {
    lead: "\\text{scale factor}", answer: 3, calc: true,
    slips: [{ v: "4", say: "That is how much longer the bottom side is. How many times as long is it?" }, { v: "9", say: "That is how many times the area it is. Compare one side with the same side." }, { v: String(1 / 3), say: "That takes $B$ to $A$. We start from $A$." }],
    other: "Count the bottom side of $A$, then the bottom side of $B$. How many times as long is it?",
    walk: [
      { say: "Look at the same side on both. On $A$ it is $2$ squares long.", show: S => { const M = S.moves!; M.shapes.forEach(s => { s.edges = [0] }); also(S, { arrows: [side("w0", A3, 0)] }) } },
      { say: "On $B$ it is $6$ squares long. How many times as long is that?", show: S => also(S, { arrows: [side("w1", B3, 0, { col: PINK })] }) },
    ],
    then: S => { drop(S, "w*"); S.moves!.shapes.forEach(s => { s.edges = undefined }); also(S, { arrows: [side("l0", A3, 0), side("m0", B3, 0, { col: PINK, at: 0.8 })] }); speak(S, "Yes. $6 \\div 2 = 3$, so every side of $B$ is $3$ times as long.") }, wait: 5200,
  }),
  (() => {
    const show = (S: Scene, k: string) => { const i = k === "p" ? 1 : 0; for (const s of S.moves!.shapes) s.edges = s.id === "a" || s.id === k ? [i] : undefined }
    return pickShape("g-which", "Only one of these is an enlargement of $A$. Tap it.", on(F({ shapes: [{ id: "a", pts: A4, name: "A" }, ...[P4, Q4, R4].map((pts, i): MShape & { at: number } => ({ id: "pqr"[i], pts, name: "PQR"[i], col: CHALK, at: 0.8 + i * 0.35 }))] })), {
      from: ["p", "q", "r"], right: "q", show,
      why: { p: "$P$ is longer across, but this side is the same as on $A$.", r: "$R$ is taller, but its bottom side is the same as on $A$." },
      then: S => {
        const M = S.moves!
        M.shapes = M.shapes.map(s => (s.id === "q" ? { ...s, col: PINK } : s.id === "a" ? { ...s, edges: undefined } : { ...s, op: 0.35, edges: undefined }))
        also(S, { arrows: [side("l0", A4, 0), side("l1", A4, 1, { at: 0.4 }), side("m0", Q4, 0, { col: PINK, at: 1.2 }), side("m1", Q4, 1, { col: PINK, at: 1.6 })] })
        speak(S, "Yes. In an enlargement, every side grows by the same scale factor.")
      }, wait: 5600,
    })
  })(),
]

// ── 2. the centre ────────────────────────────────────────────────────────

const A5: Vec[] = [[-4, -2], [-2, -2], [-2, -1]], C5: Vec = [-5, -3]
const A6: Vec[] = [[-1, 0], [1, 0], [1, 1]], C6: Vec = [-3, -2]
const CENTRE: Beat[] = [
  tapSpots("c-find", "Each line joins a corner to its image. Tap the point where they meet.", on(F({ shapes: pair(A5, C5, 3), rays: A5.map((p, i) => joined(`j${i}`, C5, p, 3, 2 + i * 0.9)) })), {
    spots: [C5], why: () => "Follow the dashed lines back until all three meet.",
    then: S => { drop(S, "j*"); lampAt(S, C5); speak(S, "This is the point the light comes from. It is called the *centre of enlargement*."); act(S, grow(C5, 3), A5, S2 => fits(S2, landed(S2)), { wait: 1, dur: 2.4 }) }, wait: 6400,
  }),
  hand("c-ray", "$P$ is $2$ right and $1$ up from the centre. Pull $P$ until it is $2$ times as far away.", on(F({ tool: { k: "grow", pts: [O, [2, 0], [2, 1]], c: O, way: true, lo: 1, hi: 3, want: 2, at: 1 }, pin: { at: O, kind: "lamp" } }, pt([2, 1], "nw"))), {
    check: (_S, m) => { const f = factorOf(m); return f === 2 ? true : f === 1 ? null : `That is $${nm(f)}$ times as far. We want $2$ times.` },
    then: S => speak(S, "Now it is $4$ right and $2$ up. Both steps are $2$ times as long."), wait: 5200,
  }),
  growPoint("c-tap", "The scale factor is $2$ again. Tap where $P$ goes.", [-2, 1], 2, O, "$2$ left and $1$ up became $4$ left and $2$ up.", { side: "nw" }),
  growPoint("c-cen", "Now the centre is at $(-4, -3)$ and the scale factor is $3$. Tap where $P$ goes.", [-3, -1], 3, [-4, -3], "$1$ right and $2$ up became $3$ right and $6$ up.", { more: "We always count from the centre, not from the origin.", wait: 8200, side: "nw" }),
  playWith("c-move", "Now drag the light to another place. Watch what happens to $B$.", on(F({ shapes: [{ id: "a", pts: A6, name: "A" }, { id: "b", pts: grown(C6, 2, A6), grown: { of: "a", f: 2 }, col: PINK, name: "B" }], rays: A6.map((p, i) => ray(`r${i}`, C6, p, 2, { live: true, at: 0.6 + i * 0.3 })), pin: { at: C6, kind: "lamp", drag: true, want: [3, -2], wait: 0.2 } })), {
    times: 3, spots: [[3, -2], [2, 3], [0, 1], [-3, -2]], next: { 1: "Try it on the other side of $A$.", 2: "Now try it very close to $A$." }, says: "$B$ is always the same size. The centre only changes where it lands.",
  }),
]

// ── 3. drawing the image ─────────────────────────────────────────────────

const T1: Vec[] = [[-4, -2], [-2, -2], [-2, -1]], D1: Vec = [-5, -4], T2: Vec[] = [[-3, -2], [-1, -2], [-1, -1]], D2: Vec = [-3, -2], T3: Vec[] = [[0, 1], [2, 1], [2, 2]], D3: Vec = [1, -1]
const COUNT = "Count from the centre to the ring first."
const DRAW: Beat[] = [
  plot("d-one", "Now a whole shape. The scale factor is $2$. Tap where the corner with the ring goes.", on(F({ shapes: [{ id: "a", pts: T1, name: "A" }], pin: { at: D1, kind: "lamp" } })), {
    from: T1, to: grown(D1, 2, T1), name: "B", guide: true, other: COUNT, slips: wrongGrows(D1, 2), walk: growWalk(T1, D1, 2),
    each: eachGrows(T1, D1, 2, (S, i) => { if (i < 2) speak(S, i ? "Now tap where the last corner goes." : `Yes. ${became(D1, T1[0], 2)}. Now tap where the next corner goes.`) }),
    then: lightChecks(T1, D1, 2, "It lands on your drawing. So every corner is right."), wait: 7400,
  }),
  plot("d-on", "Here one corner of $A$ is the centre. The scale factor is $3$. Where does that corner go?", on(F({ shapes: [{ id: "a", pts: T2, name: "A" }], pin: { at: D2, kind: "lamp" } })), {
    from: T2, to: grown(D2, 3, T2), name: "B", guide: true, other: COUNT, slips: wrongGrows(D2, 3), walk: growWalk(T2, D2, 3, 1),
    each: eachGrows(T2, D2, 3, (S, i) => { if (i < 2) speak(S, i ? "Now tap where the last corner goes." : "The centre never moves, so that corner stays where it is. Now the next one.") }),
    then: lightChecks(T2, D2, 3, "It lands on your drawing. $A$ is inside $B$ this time."), wait: 7400,
  }),
  plot("d-own", "Now do this one on your own. The scale factor is $2$. Tap where the three corners go.", on(F({ shapes: [{ id: "a", pts: T3, name: "A" }], pin: { at: D3, kind: "lamp" } })), {
    from: T3, to: grown(D3, 2, T3), name: "B", other: "Count from the centre to a corner. Then multiply both numbers by $2$.", moved: WRONG_PLACE, slips: wrongGrows(D3, 2), walk: growWalk(T3, D3, 2, 1),
    then: lightChecks(T3, D3, 2, "It lands on your drawing."), wait: 6600,
  }),
]

// ── 4. a scale factor less than 1 ────────────────────────────────────────

const H1: Vec[] = [[-1, 1], [5, 1], [5, 5]], J1: Vec = [-3, -3], H3: Vec[] = [[3, 1], [5, 1], [5, 5]], J3: Vec = [-1, -1]
const H4: Vec[] = [[-5, -1], [1, -1], [1, 2]], K4: Vec[] = [[3, 2], [5, 2], [5, 3]]
const LESS: Beat[] = [
  hand("h-pull", "This time pull a corner towards the centre. Stop when each side is half as long.", on(F({ shapes: [{ id: "a", pts: H1, name: "A" }], tool: { k: "grow", pts: H1, c: J1, lo: 0.25, hi: 1, snap: 0.25, want: 0.5, at: 0.8 }, pin: { at: J1, kind: "lamp" } })), {
    check: (_S, m) => { const f = factorOf(m); return f === 0.5 ? true : f === 1 ? null : `Now the bottom side is $${nm(6 * f)}$ squares long. Half of $6$ is $3$.` },
    then: S => { also(S, { arrows: [side("l0", H1, 0, { at: 0.2 }), side("m0", grown(J1, 0.5, H1), 0, { col: PINK, at: 1 })] }); speak(S, "The scale factor is $\\tfrac{1}{2}$, because each side is half as long."); later(S, 4.4, S2 => speak(S2, "The shape got smaller, but it is still called an enlargement.")) }, wait: 8800,
  }),
  growPoint("h-tap", "The scale factor is $\\tfrac{1}{2}$. Tap where $P$ goes.", [4, 2], 0.5, O, "$4$ right and $2$ up became $2$ right and $1$ up. It is halfway to $P$."),
  plot("h-own", "Now a whole shape. The scale factor is $\\tfrac{1}{2}$. Tap where the three corners go.", on(F({ shapes: [{ id: "a", pts: H3, name: "A" }], pin: { at: J3, kind: "lamp" } })), {
    from: H3, to: grown(J3, 0.5, H3), name: "B", other: "Count from the centre to a corner. Then halve both numbers.", moved: WRONG_PLACE, slips: wrongGrows(J3, 0.5), walk: growWalk(H3, J3, 0.5),
    then: lightChecks(H3, J3, 0.5, "It lands on your drawing."), wait: 6600,
  }),
  ask("h-fac", "$A$ was enlarged to get $B$. What is the scale factor?", typing(F({ shapes: [{ id: "a", pts: H4, name: "A" }, { id: "b", pts: K4, col: PINK, name: "B", at: 0.9 }] })), {
    lead: "\\text{scale factor}", answer: 1 / 3, typed: "1÷3", calc: true, dec: true,
    slips: [{ v: "3", say: "That takes $B$ to $A$. We start from $A$, and $B$ is smaller." }, { v: "0.3", say: "That is not exact. You can type it as a division." }, { v: "0.33", say: "That is not exact. You can type it as a division." }],
    other: "Divide the bottom side of $B$ by the bottom side of $A$.",
    walk: [
      { say: "Look at the same side on both. On $A$ it is $6$ squares long, and on $B$ it is $2$.", show: S => { S.moves!.shapes.forEach(s => { s.edges = [0] }); also(S, { arrows: [side("w0", H4, 0), side("w1", K4, 0, { col: PINK, at: 0.9 })] }) } },
      { say: "Start with the side of $B$, and divide it by the side of $A$." },
    ],
    then: S => { drop(S, "w*"); S.moves!.shapes.forEach(s => { s.edges = undefined }); also(S, { arrows: [side("l0", H4, 0), side("m0", K4, 0, { col: PINK, at: 0.8 })] }); speak(S, "Yes. $2 \\div 6 = \\tfrac{1}{3}$, so each side is a third as long.") }, wait: 5400,
  }),
]

// ── 5. the area ──────────────────────────────────────────────────────────

const box = (x: number, y: number, w: number, h: number): Vec[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
/** Copies of A laid into B, one after another. */
const tiles = (x: number, y: number, n: number, from = 0, to = n * n, t = 0, gap = 0.45): NonNullable<MovesSpec["shapes"]> => Array.from({ length: to - from }, (_, k) => { const i = from + k; return { id: `t${i}`, pts: box(x + (i % n) * 2, y + Math.floor(i / n), 2, 1), col: YELLOW, print: true, at: t + k * gap } })
const R1 = box(-5, 2, 2, 1), S1 = box(0, -1, 4, 2), S2x = box(-1, -2, 6, 3)
const AREA: Beat[] = [
  pickBeat("a-fit", "The scale factor here is $2$. How many of $A$ fit into $B$?", beside(F({ shapes: [{ id: "a", pts: R1, name: "A" }, { id: "b", pts: S1, col: PINK, name: "B", at: 0.8 }] })), {
    options: ["$2$", "$4$", "$8$"], answer: 1, notes: { 0: "$2$ of them only fill the bottom half of $B$.", 2: "Count them. How many fit across, and how many fit up?" },
    then: S => { S.moves!.shapes.forEach(s => { if (s.id === "b") s.name = undefined }); also(S, { shapes: tiles(0, -1, 2, 0, 4, 0.2, 0.6) }) },
    rightNote: "Yes. $2$ fit across and $2$ fit up, so $B$ has $4$ times the area.", after: 6000,
  }),
  ask("a-three", "Now the scale factor is $3$, and the area of $A$ is $2$. What is the area of $B$?", typing(F({ shapes: [{ id: "a", pts: R1, name: "A" }, { id: "b", pts: S2x, col: PINK, name: "B", at: 0.8 }] })), {
    lead: "\\text{area of }B", answer: 18, calc: true,
    slips: [{ v: "6", say: "$B$ is $3$ times as long, but it is $3$ times as tall too." }, { v: "9", say: "That is how many of $A$ fit into $B$. Each one has an area of $2$." }, { v: "36", say: "You squared the area too. Only the scale factor is squared." }],
    other: "How many of $A$ fit into $B$? Each one has an area of $2$.",
    walk: [
      { say: "$3$ of them fit across the bottom of $B$.", show: S => { S.moves!.shapes.forEach(s => { if (s.id === "b") s.name = undefined }); also(S, { shapes: tiles(-1, -2, 3, 0, 3) }) } },
      { say: "How many fit in the whole of $B$? Multiply that by the area of one.", show: S => also(S, { shapes: tiles(-1, -2, 3, 0, 9) }) },
    ],
    then: S => { S.moves!.shapes.forEach(s => { if (s.id === "b") s.name = undefined }); also(S, { shapes: tiles(-1, -2, 3, 0, 9, 0.2, 0.3) }); speak(S, "Yes. $3 \\times 3 = 9$ of them fit, and $9 \\times 2 = 18$."); later(S, 4.6, S2 => speak(S2, "So the area is multiplied by the scale factor squared.")) }, wait: 9000,
  }),
]

// ── 6. describing one ────────────────────────────────────────────────────

const U1: Vec[] = [[-3, 1], [-1, 1], [-1, 2]], V1: Vec = [-4, 3], U2: Vec[] = [[2, 1], [3, 1], [3, 2]], V2: Vec = [4, 3], U3: Vec[] = [[1, 1], [-5, 1], [-5, 5]], V3: Vec = [5, -5]
const lines = (A: Vec[], c: Vec, f: number, n: number) => A.slice(0, n).map((p, i) => ({ ...joined(`j${i}`, c, p, f), at: 0 }))
const TELL: Beat[] = [
  joinUp("t-join", "Now let's find a centre. Tap the corner of $B$ that matches the ring.", on(F({ shapes: pair(U1, V1, 2, { at: 0.5 }) })), {
    A: U1, c: V1, f: 2, next: "Draw a line through the two with a ruler. Now match the next corner.", end: "The centre is on both lines.",
  }),
  tapSpots("t-tap", "So where is the centre? Tap it.", on(F({ shapes: pair(U1, V1, 2, { at: 0 }), rays: lines(U1, V1, 2, 2) })), {
    spots: [V1], why: () => "The centre is where the two lines cross.",
    then: S => { lampAt(S, V1); act(S, grow(V1, 2), U1, S2 => { fits(S2, landed(S2)); speak(S2, "Yes. The centre is $(-4, 3)$.") }, { wait: 0.8, dur: 2 }) }, wait: 6200,
  }),
  describe("t-one", "Now describe one fully. What takes $A$ to $B$?", beside(F({ shapes: pair(U2, V2, 3) })), { from: U2, m: grow(V2, 3), end: "The word enlargement, the scale factor and the centre. You need all three." }),
  describe("t-half", "Here is another one. What takes $A$ to $B$?", beside(F({ shapes: pair(U3, V3, 0.5) })), { from: U3, m: grow(V3, 0.5), end: "It lands on $B$. It got smaller, and we still write enlargement." }),
]

// ── exam questions ───────────────────────────────────────────────────────

const quiet = (s: MShape & { at?: number }): MShape & { at?: number } => ({ ...s, col: CHALK, op: 0.55 })
const G1 = field(-6, 6, -6, 6), G2 = field(-7, 7, -7, 7), G3 = field(-5, 5, -4, 6), G4 = field(-5, 6, -5, 6), G5 = field(-7, 6, -3, 8), G6 = field(-8, 7, -7, 6)
const E1: Vec[] = [[1, 1], [2, 1], [1, 3]], E1C: Vec = [3, 4]
const E2: Vec[] = [[2, -3], [3, -3], [3, -1]], E2C: Vec = [0, -1], E2S: MovesSpec["shapes"] = [{ id: "a", pts: E2, name: "A" }, quiet({ id: "x", pts: [[-3, 1], [-2, 1], [-2, 3]], name: "B", at: 0.6 })]
const E3: Vec[] = [[1, 2], [1, 3], [3, 3]], E3C: Vec = [4, 2]
const E4: Vec[] = [[1, 1], [3, 1], [1, 2]], E4C: Vec = [2, 3], E4S: MovesSpec["shapes"] = [{ id: "a", pts: E4, name: "A" }, quiet({ id: "x", pts: [[-3, 4], [-1, 4], [-3, 5]], name: "B", at: 0.6 }), quiet({ id: "y", pts: [[-3, 1], [-1, 1], [-1, 2]], name: "C", at: 0.8 })]
const E5: Vec[] = [[-2, 5], [-1, 4], [-1, 6], [-2, 6]], E5C: Vec = [-4, 5], E5S: MovesSpec["shapes"] = [{ id: "a", pts: E5, name: "A" }, quiet({ id: "x", pts: [[-6, 1], [-4, 1], [-5, 2], [-6, 2]], name: "B", at: 0.6 })]
const E6: Vec[] = [[1, 3], [2, 3], [2, 2], [3, 2], [3, 4], [1, 4]], E6C: Vec = [5, 5], E6S: MovesSpec["shapes"] = [{ id: "a", pts: E6, name: "A" }, quiet({ id: "x", pts: [[5, 1], [6, 1], [6, 3]], name: "P", at: 0.6 }), quiet({ id: "y", pts: [[1, -6], [3, -6], [1, -5]], name: "Q", at: 0.8 })]
const known = (t = 0) => ({ pts: [dot("m", 2, 5, { tex: "(2, 5)", side: "ne", col: PINK, at: t }), dot("n", 5, 2, { tex: "(5, 2)", side: "se", col: PINK, at: t ? t + 0.4 : 0 })] })
const SIDES = E5.map((p, i) => ({ id: `s${i}`, a: p, b: E5[(i + 1) % 4], plain: true, col: "#00abfa", w: 4 }))
const Q5 = "5 (b) Shape $A$ is mapped onto shape $C$ by an enlargement of scale factor $3$.\nTwo of the vertices of shape $C$ are $(2, 5)$ and $(5, 2)$.\n(i) Find the coordinates of the centre of the enlargement.\n(ii) Find the area of shape $C$."
const EXAM: Beat[] = [
  // w24_11 Q9(a)
  ...inQuestion("9 The grid shows triangle $A$ and triangle $B$.\n(a) Describe fully the single transformation that maps triangle $A$ onto triangle $B$.", [
    qIntro("x1-intro", on(G1({ shapes: pair(E1, E1C, 3, { at: 0.6 }) })), { say: "Here is a question from a past paper. We'll do it together.", after: 6 }),
    describe("x1-a", "First, what kind of transformation takes $A$ to $B$?", beside(G1({ shapes: pair(E1, E1C, 3, { at: 0.6 }) })), { from: E1, m: grow(E1C, 3), end: "So the answer is an enlargement, scale factor $3$, centre $(3, 4)$." }),
  ], { short: "(a) Describe fully the single transformation that maps triangle $A$ onto triangle $B$." }),
  // w21_11 Q13(b)
  ...inQuestion("13 The diagram shows triangle $A$ and triangle $B$.\n(b) Triangle $A$ is mapped onto triangle $C$ by an enlargement, centre $(0, -1)$ and scale factor $2$.\nDraw triangle $C$.", [
    qIntro("x2-intro", on(G2({ shapes: E2S })), { say: "We'll do this one together too.", after: 7 }),
    tapSpots("x2-c", "First, tap the centre of the enlargement.", on(G2({ shapes: E2S })), { spots: [E2C], why: (_S, p) => `That is $${at(p)}$. We want $(0, -1)$.`, then: S => { lampAt(S, E2C); speak(S, "Yes. Now we count from here to each corner of $A$.") }, wait: 3400 }),
    plot("x2-b", "Tap where the corner with the ring goes.", on(G2({ shapes: E2S, pin: { at: E2C, kind: "lamp" } })), {
      from: E2, to: grown(E2C, 2, E2), name: "C", guide: true, other: COUNT, slips: wrongGrows(E2C, 2), walk: growWalk(E2, E2C, 2),
      each: eachGrows(E2, E2C, 2, (S, i) => { if (i < 2) speak(S, i ? "Now tap where the last corner goes." : `Yes. ${became(E2C, E2[0], 2)}. Now tap where the next corner goes.`) }),
      then: lightChecks(E2, E2C, 2, "It lands on your drawing, so triangle $C$ is right."), wait: 7400,
    }),
  ], { short: "(b) Triangle $A$ is mapped onto triangle $C$ by an enlargement, centre $(0, -1)$ and scale factor $2$.\nDraw triangle $C$." }),
  // w20_11 Q20(a)
  ...inQuestion("20 Triangle $A$ and triangle $B$ are drawn on the grid.\n(a) Complete the description of the transformation that maps triangle $A$ onto triangle $B$.\nEnlargement ......", [
    qIntro("x3-intro", on(G3({ shapes: pair(E3, E3C, 3, { at: 0.6 }) })), { say: "Now do this one on your own. The paper gives you the word enlargement.", after: 6 }),
    ...tracked("describing an enlargement", [describe("x3-a", "The paper has the word enlargement already. What is the scale factor?", beside(G3({ shapes: pair(E3, E3C, 3, { at: 0.6 }) })), { from: E3, m: grow(E3C, 3), known: true, end: "Yes. Enlargement, scale factor $3$, centre $(4, 2)$." })]),
  ], { short: "(a) Complete the description of the transformation that maps triangle $A$ onto triangle $B$.\nEnlargement ......" }),
  // s22_21 Q10(c)
  ...inQuestion("10 The diagram shows triangles $A$, $B$ and $C$.\n(c) Triangle $A$ is mapped onto triangle $D$ by an enlargement with centre $(2, 3)$ and scale factor $3$.\nDraw triangle $D$.", [
    qIntro("x4-intro", on(G4({ shapes: E4S })), { say: "Do this one on your own too.", after: 7 }),
    ...tracked("drawing an enlargement", [plot("x4-c", "Tap where the three corners of $D$ go.", on(G4({ shapes: E4S })), {
      from: E4, to: grown(E4C, 3, E4), name: "D", other: "Count from the centre to a corner. Then multiply both numbers by $3$.", moved: WRONG_PLACE, slips: wrongGrows(E4C, 3), walk: growWalk(E4, E4C, 3),
      then: lightChecks(E4, E4C, 3, "It lands on your drawing."), wait: 6600,
    })]),
  ], { short: "(c) Triangle $A$ is mapped onto triangle $D$ by an enlargement with centre $(2, 3)$ and scale factor $3$.\nDraw triangle $D$." }),
  // s24_22 Q5(b)
  ...inQuestion(Q5, [
    qIntro("x5-intro", on(G5({ shapes: E5S }, known(1.4))), { say: "This one is longer, so we'll do it together. $C$ is not drawn, but we know two of its corners.", after: 9 }),
    pickShape("x5-side", "The side of $C$ between these two points slopes down. Which side of $A$ is it? Tap it.", on(G5({ shapes: E5S, arrows: [...SIDES.map(s => ({ ...s, at: 0.4 })), { id: "m", a: [2, 5], b: [5, 2], plain: true, col: PINK, dash: true, at: 1 }] }, known())), {
      from: SIDES.map(s => s.id), right: "s0", why: { s1: "That side goes straight up. We want the one that slopes.", s2: "That side goes straight across. We want the one that slopes.", s3: "That side goes straight up. We want the one that slopes." },
      then: S => { drop(S, "s1", "s2", "s3"); also(S, { arrows: [{ ...SIDES[0], col: YELLOW, lit: true }, { id: "m", a: [2, 5], b: [5, 2], plain: true, col: YELLOW, dash: true, lit: true }] }); speak(S, "Yes. An enlargement never turns a side, so these two sides point the same way.") }, wait: 4800,
    }),
    tapSpots("x5-c", "Draw lines through the matching corners. Where is the centre? Tap it.", on(G5({ shapes: E5S, rays: [{ ...joined("j0", E5C, E5[0], 3), at: 0.8 }, { ...joined("j1", E5C, E5[1], 3), at: 1.8 }] }, known())), {
      spots: [E5C], why: () => "Follow the two lines back. The centre is where they cross.",
      then: S => { lampAt(S, E5C); act(S, grow(E5C, 3), E5, S2 => { fits(S2, landed(S2)); speak(S2, "It lands on both points. So the answer to (i) is $(-4, 5)$.") }, { wait: 0.8, dur: 2.4 }) }, wait: 7000,
    }),
    ask("x5-a", "For part (ii) we need the area of $A$ first. What is it?", typing(G5({ shapes: E5S })), {
      lead: "\\text{area of }A", answer: 1.5, dec: true, calc: true,
      slips: [{ v: "2", say: "Part of that is cut off. The bottom of $A$ is only half of a square." }, { v: "1", say: "That is the square at the top. There is half a square under it." }, { v: "3", say: "Count the squares again. There is one whole square and one half." }],
      other: "Count the squares inside $A$.",
      walk: [{ say: "The top of $A$ is one whole square.", show: S => also(S, { shapes: [{ id: "w0", pts: box(-2, 5, 1, 1), col: YELLOW, print: true }] }) }, { say: "The bottom part is a triangle. How much of a square is it?", show: S => also(S, { shapes: [{ id: "w1", pts: [[-2, 5], [-1, 4], [-1, 5]], col: YELLOW, print: true }] }) }],
      then: S => { drop(S, "w*"); speak(S, "Yes. One square and half of another make $1\\tfrac{1}{2}$.") }, wait: 4200,
    }),
    ask("x5-ii", "The scale factor is $3$. So what is the area of $C$?", typing(G5({ shapes: [...pair(E5, E5C, 3, { at: 0.6, b: "C" }), E5S[1]] })), {
      lead: "\\text{area of }C", answer: 13.5, dec: true, calc: true,
      slips: [{ v: "4.5", say: "That is $3$ times the area. The area is multiplied by the scale factor squared." }, { v: "9", say: "That is what the area is multiplied by. Multiply the area of $A$ by it." }],
      other: "Multiply the area of $A$ by the scale factor squared.",
      walk: [{ say: "$C$ is $3$ times as long and $3$ times as tall. What is the area multiplied by?" }, { say: "It is $3 \\times 3$. Now multiply the area of $A$, $1.5$, by that." }],
      then: S => speak(S, "Yes. $1.5 \\times 3^2 = 13.5$ square units."), wait: 4600,
    }),
  ], { shorts: { "x5-side": "(b) Shape $A$ is mapped onto shape $C$ by an enlargement of scale factor $3$.\nTwo of the vertices of shape $C$ are $(2, 5)$ and $(5, 2)$.\n(i) Find the coordinates of the centre of the enlargement.", "x5-c": "(b) Shape $A$ is mapped onto shape $C$ by an enlargement of scale factor $3$.\nTwo of the vertices of shape $C$ are $(2, 5)$ and $(5, 2)$.\n(i) Find the coordinates of the centre of the enlargement.", "x5-a": "(b) Shape $A$ is mapped onto shape $C$ by an enlargement of scale factor $3$.\n(ii) Find the area of shape $C$.", "x5-ii": "(b) Shape $A$ is mapped onto shape $C$ by an enlargement of scale factor $3$.\n(ii) Find the area of shape $C$." } }),
  // w23_12 Q7(b)
  ...inQuestion("7 Shape $A$ and triangles $P$ and $Q$ are drawn on a centimetre square grid.\n(b) Shape $B$ is an enlargement of shape $A$.\nThe centre of enlargement is $(5, 5)$.\nThe area of shape $B$ is $27\\text{ cm}^{2}$.\nDraw shape $B$ on the grid.", [
    qIntro("x6-intro", on(G6({ shapes: E6S })), { say: "Last one. Do it on your own. It uses the area too.", after: 9 }),
    ...tracked("using the area to find a scale factor", [ask("x6-k", "First, what is the scale factor?", typing(G6({ shapes: E6S })), {
      lead: "\\text{scale factor}", answer: 3, calc: true,
      slips: [{ v: "9", say: "The area is $9$ times as big. That is the scale factor squared." }, { v: "27", say: "That is the area of $B$. Compare it with the area of $A$." }, { v: "4.5", say: "Half of $9$ is not what we need. Which number times itself makes $9$?" }],
      other: "Count the squares in $A$ first. How many times that is $27$?",
      walk: [{ say: "Count the squares in $A$. How many times that is $27$?", show: S => { S.moves!.shapes.forEach(s => { s.lit = s.id === "a" }) } }, { say: "The area is $9$ times as big. The scale factor squared is $9$." }],
      then: S => { S.moves!.shapes.forEach(s => { s.lit = false }); speak(S, "Yes. $27 \\div 3 = 9$, and $3^2 = 9$. So the scale factor is $3$.") }, wait: 4800,
    }), plot("x6-b", "The scale factor is $3$. Now tap where the six corners of $B$ go.", on(G6({ shapes: E6S })), {
      from: E6, to: grown(E6C, 3, E6), name: "B", other: "Count from the centre to a corner. Then multiply both numbers by $3$.", moved: WRONG_PLACE, slips: wrongGrows(E6C, 3), walk: growWalk(E6, E6C, 3),
      then: lightChecks(E6, E6C, 3, "It lands on your drawing."), wait: 6600,
    })]),
  ], { short: "(b) Shape $B$ is an enlargement of shape $A$. The centre of enlargement is $(5, 5)$.\nThe area of shape $B$ is $27\\text{ cm}^{2}$. Draw shape $B$ on the grid." }),
]

// ── the check ────────────────────────────────────────────────────────────

const Y1: Vec[] = [[-3, 3], [-1, 3], [-1, 4]], Y1C: Vec = [-4, 5], Y1L: Vec[] = [[2, -2], [4, -2], [4, -1]], Y1LC: Vec = [3, -4]
const Y2: Vec[] = [[-5, 1], [1, 1], [1, -3]], Y2L: Vec[] = [[2, 2], [3, 2], [3, 3]], Y2C: Vec = [5, 5]
const CHECK = checkUp("c", [
  pictured("drawing an enlargement", ["Triangle $A$ is enlarged by scale factor $3$, centre $(-4, 5)$.", drawIt("c1", "Tap the three corners of the image.", Y1, Y1C, 3)],
    ["Triangle $A$ is enlarged by scale factor $2$, centre $(3, -4)$.", drawIt("c1-like", "One more. Tap the three corners of the image.", Y1L, Y1LC, 2)]),
  pictured("describing an enlargement", ["Triangle $A$ is mapped onto triangle $B$.", describe("c2", "Describe the transformation.", beside(F({ shapes: pair(Y2, Y2C, 0.5, { at: 0.4 }) })), { from: Y2, m: grow(Y2C, 0.5), wait: 3600, end: "Yes. An enlargement, scale factor $\\tfrac{1}{2}$, centre $(5, 5)$." })],
    ["Triangle $A$ is mapped onto triangle $B$.", describe("c2-like", "One more. Describe the transformation.", beside(F({ shapes: pair(Y2L, Y2C, 3, { at: 0.4 }) })), { from: Y2L, m: grow(Y2C, 3), wait: 3600, end: "Yes. An enlargement, scale factor $3$, centre $(5, 5)$." })]),
  pictured("finding where a point goes in an enlargement", ["The point $(3, 2)$ is enlarged by scale factor $2$, centre $(1, 0)$.", pointAt("c3", "Find the coordinates of its image.", [3, 2], [1, 0], 2)],
    ["The point $(0, 1)$ is enlarged by scale factor $3$, centre $(-1, 2)$.", pointAt("c3-like", "One more. Find the coordinates of its image.", [0, 1], [-1, 2], 3)]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, an enlargement changes the size but keeps the shape.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "The scale factor is a side of the image divided by the same side of the shape.",
          "To draw one, count from the centre to a corner. Then multiply both numbers by the scale factor.",
          "If the scale factor is less than $1$, the image is smaller. It is still an enlargement.",
          "To find the centre, draw lines through corners and their images. They cross at the centre.",
          "The area is multiplied by the scale factor squared.",
          "A full answer is like this. Enlargement, scale factor $3$, centre $(3, 4)$.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...GROW, ...CENTRE, ...DRAW, ...LESS, ...AREA, ...TELL, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["g-pull", "Making a shape bigger"],
  ["c-find", "The centre"],
  ["d-one", "Drawing the image"],
  ["h-pull", "A scale factor less than 1"],
  ["a-fit", "What happens to the area"],
  ["t-join", "Describing an enlargement"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
