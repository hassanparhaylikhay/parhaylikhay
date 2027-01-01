/**
 * Describing rotations (7.1, the fifth lesson of Unit 7), on the coordinate
 * plane with tracing paper held by a pin.
 *
 * Two questions, one after the other. How far has it turned, and which way? The
 * student turns the paper until the shape points the same way as its image, and
 * then sees it from one side alone. Where is the centre? They drag the pin and
 * watch where the shape would land, and then see why only one place works: the
 * centre is the same distance from a corner and its image, so it is on a line
 * between them, and two such lines cross at one point.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * w23_21 Q2(b) → 90° anticlockwise, (0, 0); s21_11 Q16(b) → 90° clockwise,
 * (0, 1); w24_12 Q16(b) → 90° clockwise, (4, 1); s25_12 Q12(a) → 90° clockwise,
 * (−2, 1); s15_22 Q10(a)(i) → 90° anticlockwise, (1, 1).
 *
 * Colours: the shape we start from is blue, its image is pink, what is in the
 * hand (the paper, the pin, a point to drag) is yellow.
 */

import { applyParts } from "../chapter"
import type { Vec } from "../geometry"
import { type Scene, CHALK, PINK, YELLOW, resetBeat } from "./scene"
import { type Beat, dragPt, inQuestion, look, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { askCoord, dot, grab, lattice, lineAB, nm } from "./coord-kit"
import { type MovesSpec, also, beside, drop, field, fits, goes, hand, landed, later, on, speak, tapSpots, typing } from "./moves-kit"
import type { MShape } from "./moves"
import { act, degSay, describe } from "./describe"
import { ACW, CW, at, findPin, pair, pinDown, turn, turned } from "./turn-kit"

const F = field(-6, 6, -5, 5)

// ── 1. the angle and the way ─────────────────────────────────────────────

const A1: Vec[] = [[-4, 1], [-1, 1], [-4, 3]], K1: Vec = [1, 0]
const A2: Vec[] = [[1, -1], [4, -1], [1, -3]], K2: Vec = [-1, -1]
const A3: Vec[] = [[1, 1], [4, 1], [4, 3]], K3: Vec = [0, 0]
/** An arrow along one side of the shape, and along the same side of its image. */
const sideArrows = (A: Vec[], i: number, j: number, c: Vec, deg: number, t = 0.8): NonNullable<MovesSpec["arrows"]> => [
  { id: "s0", a: A[i], b: A[j], col: YELLOW, w: 4, at: t }, { id: "s1", a: goes(turn(c, deg), A[i]), b: goes(turn(c, deg), A[j]), col: YELLOW, w: 4, at: t + 1.2 },
]
const TURNS = ["$90^{\\circ}$ clockwise", "$90^{\\circ}$ anticlockwise", "$180^{\\circ}$"]
const ANGLE: Beat[] = [
  hand("h-turn", "Someone turned $A$ to get $B$. Turn the paper until it points the same way as $B$.", on(F({ shapes: pair(A1, K1, CW), tool: { k: "turn", pts: A1, c: A1[0], want: CW, at: 1.8 }, pin: { at: A1[0], wait: 1.8 } })), {
    check: (_S, m) => { const d = m.k === "turn" ? ((m.deg % 360) + 360) % 360 : 0; return d === 270 ? true : d === 90 ? "Now it points up and left. Look at $B$ again, and try the other way." : d === 180 ? "Now it is upside down. $B$ isn't upside down." : null },
    then: S => speak(S, "Now they point the same way. So the angle is $90^{\\circ}$ clockwise."), wait: 5000,
  }),
  pickBeat("h-side", "You can see it from one side too. This side points right on $A$ and up on $B$. Which turn is it?", beside(F({ shapes: pair(A2, K2, ACW, { at: 0.4 }), arrows: sideArrows(A2, 0, 1, K2, ACW) })), {
    options: TURNS, answer: 1, notes: { 0: "A clock's hand that points right goes down next, not up.", 2: "After $180^{\\circ}$ it would point left." },
    rightNote: "Yes. From right to up is a quarter turn anticlockwise.", after: 4200,
  }),
  pickBeat("h-own", "Now find a side yourself. Which turn takes $A$ to $B$?", beside(F({ shapes: pair(A3, K3, 180, { at: 0.4 }) })), {
    options: TURNS, answer: 2, notes: { 0: "The bottom side of $A$ would go straight up and down. Look at that side on $B$.", 1: "The bottom side of $A$ would go straight up and down. Look at that side on $B$." },
    then: S => also(S, { arrows: sideArrows(A3, 0, 1, K3, 180, 0) }), rightNote: "Yes. This side points right on $A$ and left on $B$. That is half a turn.", after: 5000,
  }),
]

// ── 2. the centre ────────────────────────────────────────────────────────

const A4: Vec[] = [[-4, 0], [-2, 0], [-2, 3]], K4: Vec = [0, -1], B4 = turned(K4, CW, A4)
const A5: Vec[] = [[0, 2], [3, 2], [3, 4]], K5: Vec = [-1, 1]
const far = (p: Vec, q: Vec) => Math.hypot(p[0] - q[0], p[1] - q[1])
/** The line of the points that are as far from p as from q. */
const between = (id: string, p: Vec, q: Vec, t = 0.2) => { const m: Vec = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return lineAB(id, m, [m[0] - (q[1] - p[1]), m[1] + (q[0] - p[0])], { col: CHALK, dash: true, at: t, dur: 1.6 }) }
const P1 = A4[2], Q1 = B4[2], P2 = A4[1], Q2 = B4[1]
const rings = (i: number): MShape[] => pair(A4, K4, CW, { ring: i }).map(s => ({ ...s, op: 0.75 }))
const CENTRE: Beat[] = [
  findPin("c-try", "Now the centre. $A$ turns $90^{\\circ}$ clockwise. Drag the pin until it lands on $B$.", F, { A: A4, c: K4, deg: CW, from: [-2, -2], end: "It lands on $B$. So the centre is $(0, -1)$.", walk: [{ say: "The yellow triangle moves with the pin. Which way does it need to go to get to $B$?" }, { say: "Try the pin a little lower than $A$, and to the right of it." }] }),
  watch("c-same", "The pin stays the same distance from a corner all the way round.", S => {
    on(F({ shapes: pair(A4, K4, CW, { ring: 2, at: 0.2 }), pin: { at: K4, wait: 0 }, arrows: [{ id: "s0", a: K4, b: P1, plain: true, at: 0.8 }], arcs: [{ id: "v", c: K4, from: P1, deg: CW, at: 2, dur: 2 }] }))(S)
    later(S, 4.2, S2 => also(S2, { arrows: [{ id: "s1", a: K4, b: Q1, plain: true }] }))
    later(S, 5.4, S2 => speak(S2, "So the centre is the same distance from a corner and its image."))
  }, 9),
  // the points that are as far from one ring as from the other: two are found, and the line through them is drawn
  ((): Beat => {
    const start: Vec = [3, 4], got: Vec[] = [], ok = (x: number, y: number) => Math.abs(far([x, y], P1) - far([x, y], Q1)) < 1e-6
    const num = (p: Vec, q: Vec) => nm(Math.round(far(p, q) * 10) / 10)
    const set = (S: Scene, p: Vec | null) => { for (const [i, q] of [P1, Q1].entries()) { const a = S.moves!.arrows.find(z => z.id === `k${i}`); if (a) a.tex = p ? num(p, q) : undefined } }
    return dragPt("c-eq", "Drag the yellow point until it is the same distance from both rings.", S => {
      got.length = 0
      on(F({ shapes: rings(2), arrows: [{ id: "k0", a: "k", b: P1, plain: true, tex: num(start, P1), side: 1, at: 0.6 }, { id: "k1", a: "k", b: Q1, plain: true, tex: num(start, Q1), side: -1, at: 0.9 }] }, { pts: [grab("k", start[0], start[1], lattice(-5, 5, -5, 5, [P1, Q1]), {})], dragWant: { k: "1,2" } }))(S)
    }, {
      live: S => set(S, null),
      check: (S, x, y, done) => {
        if (!done) return null
        set(S, [x, y])
        if (!ok(x, y)) return null
        if (got.some(q => q[0] === x && q[1] === y)) { speak(S, "You have that one already. Find one more."); return null }
        got.push([x, y]); S.flashGood = 0.8; S.touched = "graph"
        also(S, { shapes: [{ id: `f${got.length}`, pts: [[x, y]], open: true, dots: true, col: PINK, dur: 0.01 }] })
        if (got.length < 2) { S.graph!.dragWant = { k: "0,-1" }; speak(S, "Both are the same now. Find one more point like that."); return null }
        return true
      },
      then: S => {
        drop(S, "k*")
        S.graph!.lines.push({ ...between("m", P1, Q1), t0: S.time + 0.2, dur: 1.6 })
        speak(S, "All the points like that are on one line. So the centre is somewhere on this line.")
      }, wait: 6000,
    })
  })(),
  tapSpots("c-cross", "Another corner and its image give another line. Where is the centre? Tap it.", on(F({ shapes: rings(1) }, { lines: [between("m", P1, Q1, 0), between("m2", P2, Q2, 0.8)] })), {
    spots: [K4], why: (_S, p) => (Math.abs(far(p, P1) - far(p, Q1)) < 1e-6 || Math.abs(far(p, P2) - far(p, Q2)) < 1e-6 ? "That is on only one of the lines. The centre is on both of them." : "The centre is on both dashed lines. Which point is that?"),
    walk: [{ say: "The centre is on the first line, and it is on the second line too. Which point is on both?" }],
    then: S => { pinDown(S, K4); later(S, 0.6, S2 => act(S2, turn(K4, CW), A4, S3 => { fits(S3, landed(S3)); speak(S3, "The two lines cross at $(0, -1)$. It is the only place the pin can go.") }, { dur: 2, wait: 0.2 })) }, wait: 7600,
  }),
  tapSpots("c-half", "After $180^{\\circ}$ there is a quicker way. Join each corner to its image. Where is the centre?", on(F({ shapes: pair(A5, K5, 180, { at: 0.3 }), ties: A5.map((p, i) => ({ id: `t${i}`, a: p, b: goes(turn(K5, 180), p), at: 1.4 + i * 0.7 })) })), {
    spots: [K5], why: () => "Look for the point where all three lines cross.",
    then: S => { pinDown(S, K5); later(S, 0.6, S2 => act(S2, turn(K5, 180), A5, S3 => { fits(S3, landed(S3)); speak(S3, "Yes. After $180^{\\circ}$, the centre is halfway between a corner and its image.") }, { dur: 2.6, wait: 0.2 })) }, wait: 8000,
  }),
]

// ── 3. describing it ─────────────────────────────────────────────────────

const A6: Vec[] = [[1, 1], [4, 1], [4, 2]], K6: Vec = [0, 0], A7: Vec[] = [[1, 2], [4, 2], [1, 4]], K7: Vec = [0, 1]
const TELL: Beat[] = [
  describe("d-one", "Now describe it fully. What takes $A$ to $B$?", beside(F({ shapes: pair(A6, K6, ACW) })), { from: A6, m: turn(K6, ACW), end: "The word rotation, the angle with its direction, and the centre. You need all of them." }),
  describe("d-half", "Here is another one. What takes $A$ to $B$?", beside(F({ shapes: pair(A7, K7, 180) })), { from: A7, m: turn(K7, 180), end: "It lands on $B$. For $180^{\\circ}$ you don't need to say which way." }),
]

// ── exam questions ───────────────────────────────────────────────────────

const quiet = (s: MShape & { at?: number }): MShape & { at?: number } => ({ ...s, col: CHALK, op: 0.55 })
const G1 = field(-5, 7, -5, 6), G2 = field(-6, 6, -6, 6), G3 = field(-6, 8, -5, 8), G4 = field(-6, 6, -6, 4), G5 = field(-7, 7, -6, 6)
const E1: Vec[] = [[-2, 4], [-1, 4], [-1, 2]], E1C: Vec = [0, 0]
const E2: Vec[] = [[1, 2], [3, 2], [3, 3]], E2C: Vec = [0, 1], E2S: MovesSpec["shapes"] = [...pair(E2, E2C, CW, { at: 0.6, b: "C" }), quiet({ id: "x", pts: [[-5, 2], [-5, 3], [-3, 2]], name: "B", at: 0.9 })]
const E3: Vec[] = [[-2, 2], [2, 2], [2, 3], [-1, 3], [-1, 4], [-2, 4]], E3C: Vec = [4, 1]
const E4: Vec[] = [[1, 1], [3, 2], [4, 1]], E4C: Vec = [-2, 1]
const E5: Vec[] = [[2, 3], [3, 5], [2, 6]], E5C: Vec = [1, 1]
const EXAM: Beat[] = [
  // w23_21 Q2(b)
  ...inQuestion("2 Triangle $A$ and triangle $B$ are drawn on the grid.\n(b) Describe fully the single transformation that maps triangle $A$ onto triangle $B$.", [
    qIntro("x1-intro", on(G1({ shapes: pair(E1, E1C, ACW, { at: 0.6 }) })), { say: "Here is a question from a past paper. We'll do it together.", after: 6 }),
    describe("x1-b", "First, what kind of transformation takes $A$ to $B$?", beside(G1({ shapes: pair(E1, E1C, ACW, { at: 0.6 }) })), { from: E1, m: turn(E1C, ACW), end: "So the answer is a rotation, $90^{\\circ}$ anticlockwise, centre $(0, 0)$." }),
  ], { short: "(b) Describe fully the single transformation that maps triangle $A$ onto triangle $B$." }),
  // s21_11 Q16(b)
  ...inQuestion("16 Triangles $A$, $B$ and $C$ are drawn on the grid.\n(b) Describe fully the single transformation that maps triangle $A$ onto triangle $C$.", [
    qIntro("x2-intro", on(G2({ shapes: E2S })), { say: "We'll do this one together too. Look for triangle $C$.", after: 6 }),
    describe("x2-b", "First, what kind of transformation takes $A$ to $C$?", beside(G2({ shapes: E2S })), { from: E2, m: turn(E2C, CW), b: "C", end: "So the answer is a rotation, $90^{\\circ}$ clockwise, centre $(0, 1)$." }),
  ], { short: "(b) Describe fully the single transformation that maps triangle $A$ onto triangle $C$." }),
  // w24_12 Q16(b)
  ...inQuestion("16 (b) Describe fully the single transformation that maps shape $A$ onto shape $B$.", [
    qIntro("x3-intro", on(G3({ shapes: pair(E3, E3C, CW, { at: 0.6 }) })), { say: "Now do this one on your own.", after: 5 }),
    ...tracked("describing a rotation", [describe("x3-b", "What takes $A$ to $B$?", beside(G3({ shapes: pair(E3, E3C, CW, { at: 0.6 }) })), { from: E3, m: turn(E3C, CW), end: "Yes. A rotation, $90^{\\circ}$ clockwise, centre $(4, 1)$." })]),
  ]),
  // s25_12 Q12(a)
  ...inQuestion("12 (a) Describe fully the single transformation that maps triangle $A$ onto triangle $B$.", [
    qIntro("x4-intro", on(G4({ shapes: pair(E4, E4C, CW, { at: 0.6 }) })), { say: "Do this one on your own too.", after: 5 }),
    ...tracked("describing a rotation", [describe("x4-a", "What takes $A$ to $B$?", beside(G4({ shapes: pair(E4, E4C, CW, { at: 0.6 }) })), { from: E4, m: turn(E4C, CW), end: "Yes. A rotation, $90^{\\circ}$ clockwise, centre $(-2, 1)$." })]),
  ]),
  // s15_22 Q10(a)(i)
  ...inQuestion("10 (a) (i) Describe fully the single transformation that maps triangle $A$ onto triangle $B$.", [
    qIntro("x5-intro", on(G5({ shapes: pair(E5, E5C, ACW, { at: 0.6 }) })), { say: "Last one. Do it on your own.", after: 5 }),
    ...tracked("describing a rotation", [describe("x5-a", "What takes $A$ to $B$?", beside(G5({ shapes: pair(E5, E5C, ACW, { at: 0.6 }) })), { from: E5, m: turn(E5C, ACW), end: "Yes. A rotation, $90^{\\circ}$ anticlockwise, centre $(1, 1)$." })]),
  ]),
]

// ── the check ────────────────────────────────────────────────────────────

const C1: Vec[] = [[-4, 1], [-2, 1], [-2, 4]], C1C: Vec = [-1, 0], C1L: Vec[] = [[1, -4], [3, -4], [1, -1]], C1LC: Vec = [0, 0]
const C2: Vec[] = [[1, 1], [4, 1], [4, 4]], C2C: Vec = [0, 0], C2L: Vec[] = [[-4, 1], [-1, 1], [-1, 3]], C2LC: Vec = [0, 0]
const whereC = (id: string, text: string, A: Vec[], c: Vec, deg: number): Beat => askCoord(id, text, typing(F({ shapes: pair(A, c, deg, { at: 0.4 }) })), {
  x: c[0], y: c[1], slip: (x, y) => `Turn it ${degSay(deg)} about $(${nm(x)}, ${nm(y)})$, and $A$ doesn't land on $B$.`,
  walk: [{ say: "The centre is the same distance from a corner and its image. These lines show those points.", show: S => { const B = turned(c, deg, A); S.graph!.lines.push({ ...between("w1", A[0], B[0]), t0: S.time, dur: 1.4 }, { ...between("w2", A[2], B[2]), t0: S.time + 1, dur: 1.4 }) } }, { say: "The centre is where the two lines cross." }],
  then: S => { act(S, turn(c, deg), A, S2 => { fits(S2, landed(S2)); speak(S2, `It lands on $B$. So the centre is $${at(c)}$.`) }, { wait: 0.7, dur: 2 }) }, wait: 6000,
})
const CHECK = checkUp("c", [
  pictured("finding the centre of a rotation", ["A rotation of $90^{\\circ}$ clockwise maps triangle $A$ onto triangle $B$.", whereC("c1", "Find the coordinates of the centre.", C1, C1C, CW)],
    ["A rotation of $90^{\\circ}$ anticlockwise maps triangle $A$ onto triangle $B$.", whereC("c1-like", "One more. Find the coordinates of the centre.", C1L, C1LC, ACW)]),
  pictured("describing a rotation", ["Triangle $A$ is mapped onto triangle $B$.", describe("c2", "Describe the transformation.", beside(F({ shapes: pair(C2, C2C, ACW, { at: 0.4 }) })), { from: C2, m: turn(C2C, ACW), wait: 3600, end: "Yes. A rotation, $90^{\\circ}$ anticlockwise, centre $(0, 0)$." })],
    ["Triangle $A$ is mapped onto triangle $B$.", describe("c2-like", "One more. Describe the transformation.", beside(F({ shapes: pair(C2L, C2LC, 180, { at: 0.4 }) })), { from: C2L, m: turn(C2LC, 180), wait: 3600, end: "Yes. A rotation, $180^{\\circ}$, centre $(0, 0)$." })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, describing a rotation takes an angle, a direction and a centre.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Look at one side of $A$ and the same side of $B$. That gives the angle and the direction.",
          "The centre is the same distance from a corner and its image.",
          "With tracing paper, try a centre and turn. If it doesn't land on $B$, try another.",
          "After $180^{\\circ}$, the centre is halfway between a corner and its image.",
          "A full answer is like this. Rotation, $90^{\\circ}$ clockwise, centre $(4, 1)$.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...ANGLE, ...CENTRE, ...TELL, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["h-turn", "How far, and which way"],
  ["c-try", "Finding the centre"],
  ["d-one", "Describing it fully"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
