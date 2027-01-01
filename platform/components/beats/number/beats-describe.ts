/**
 * Describing transformations (7.1, the eighth lesson of Unit 7): all four kinds
 * together, on the coordinate plane.
 *
 * Which kind is it? The student has a loose sheet of tracing paper and makes it
 * fit. Only sliding it is a translation, turning it is a rotation, flipping it
 * over is a reflection, and an enlargement never fits. Then they see the same
 * thing without the paper. What does each kind need? A student's answer has a
 * part missing, and the board shows all the places the shape could land without
 * it. Then why "single" is in the question: two moves are found again as one.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * s23_12 Q12(a) → enlargement, 2, (1, −1); s21_12 Q23(a) → rotation, 90°
 * clockwise, (1, −1); w20_12 Q19(a)(i) → reflection in the x-axis; w21_11
 * Q13(a) → translation (−5, 4); s16_22 Q10(b)(c)(d) → (−6, 3), reflection in
 * y = x, enlargement −2, (−4, 2).
 *
 * Colours: the shape we start from is blue, its image is pink, the paper, the
 * pin and the light in the hand are yellow.
 */

import { applyParts } from "../chapter"
import { type ENode, atom } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, CHALK, PINK, resetBeat } from "./scene"
import { type Beat, inQuestion, look, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { type Loose, type Motion, type MovesSpec, allGo, also, askVec, beside, field, fits, goBack, landed, later, on, pickShape, playWith, putAway, speak, typing } from "./moves-kit"
import { type MShape, heart } from "./moves"
import { type Board } from "./moves-kit"
import { ANTI, DIAG, act, degTex, describe, level, upright, word, written } from "./describe"
import { fitOn, learnPaper, lies, loose } from "./loose-kit"
import { ACW, CW, findPin, turn } from "./turn-kit"
import { grow } from "./grow-kit"

const F = field(-6, 6, -5, 5), O: Vec = [0, 0]
const flip = (m: Extract<Motion, { k: "flip" }>["m"]): Motion => ({ k: "flip", m })
const slide = (x: number, y: number): Motion => ({ k: "slide", v: [x, y] })
type Shapes = NonNullable<MovesSpec["shapes"]>
/** A shape and its image under any of the four. */
const pair = (A: Vec[], m: Motion, o: { a?: string; b?: string; at?: number } = {}): Shapes => [{ id: "a", pts: A, name: o.a ?? "A" }, { id: "b", pts: allGo(m, A), col: PINK, name: o.b ?? "B", at: o.at ?? 0.9 }]

// ── 1. making the paper fit ──────────────────────────────────────────────

const A1: Vec[] = [[-5, 2], [-3, 2], [-3, 3]]
const ON_B: Loose = { v: [6, -4], n: 0, over: 0 }, ON_C: Loose = { v: [6, -4], n: CW, over: 0 }, ON_D: Loose = { v: [6, 0], n: 0, over: 1 }
const E1: Vec[] = [[1, -4], [5, -4], [5, -2]]
const sheetOn = (id: string, name: string, to: Vec[]) => on(F({ shapes: [{ id: "a", pts: A1, name: "A" }, { id, pts: to, col: PINK, name, at: 0.5 }], tool: loose(A1, { at: 1 }) }))
const FIT: Beat[] = [
  learnPaper("l-play", [
    "Here is $A$ on tracing paper. Drag the paper to slide it.",
    "Now drag the yellow dot at the corner to turn it.",
    "Now drag the other dot across to the far side. That flips it over.",
    "You can slide it, turn it, or flip it over. The shape always stays the same size.",
  ], on(F({ shapes: [{ id: "a", pts: A1, name: "A" }], tool: loose(A1, { at: 1.6, trace: true }) }))),
  fitOn("l-b", "Now make it fit on $B$.", sheetOn("b", "B", lies(A1, ON_B)), {
    to: lies(A1, ON_B), want: ON_B, name: "B", says: "You only had to slide it. So $A$ to $B$ is a translation.",
    walk: [{ say: "$B$ is the same way up as $A$. So you only need to slide the paper." }],
  }),
  fitOn("l-c", "Now make it fit on $C$.", sheetOn("c", "C", lies(A1, ON_C)), {
    to: lies(A1, ON_C), want: ON_C, name: "C", says: "You had to turn it, but you didn't flip it over. So this one is a rotation.",
    walk: [{ say: "The long side of $A$ is flat. On $C$ it goes straight up and down. Turn the paper with the corner dot." }, { say: "If it points the other way, keep turning." }],
  }),
  fitOn("l-d", "Now make it fit on $D$.", sheetOn("d", "D", lies(A1, ON_D)), {
    to: lies(A1, ON_D), want: ON_D, name: "D", says: "You had to flip it over. So this one is a reflection.",
    walk: [{ say: "You can turn it any way you like, and it won't look like $D$. Try flipping it over." }, { say: "Drag the dot at the edge across to the other side." }],
    then: S => later(S, 3.4, S2 => { speak(S2, "Folding along the mirror line does the same thing."); act(S2, flip(upright(-1)), A1, S3 => fits(S3, landed(S3)), { wait: 1.2, mirrorName: "x = -1" }) }), wait: 9400,
  }),
  playWith("l-e", "Now try to make it fit on $E$.", sheetOn("e", "E", E1), {
    times: 1, wants: [{ v: [6, -5], n: 0, over: 0 }], says: "$E$ is bigger, so the paper can never fit. Only an enlargement changes the size.",
  }),
]

// ── 2. telling them apart ────────────────────────────────────────────────

const W = field(-7, 7, -6, 6), A2: Vec[] = [[1, 1], [3, 1], [3, 2]]
const M_B = slide(3, -4), M_C = flip(level(0)), M_D = turn(O, ACW), M_E = grow([7, 6], 2)
const FOUR: Shapes = [{ id: "a", pts: A2, name: "A" }, ...([["b", "B", M_B], ["c", "C", M_C], ["d", "D", M_D], ["e", "E", M_E]] as [string, string, Motion][]).map(([id, name, m], i) => ({ id, name, pts: allGo(m, A2), col: PINK, at: 0.7 + i * 0.3 }))]
/** The paper is slid over the shape that was tapped, to see if it fits, and comes back. */
const tryOn = (S: Scene, id: string) => {
  const s = S.moves!.shapes.find(q => q.id === id)
  if (!s) return
  const h = heart(A2), g = heart(s.pts)
  act(S, slide(Math.round(g[0] - h[0]), Math.round(g[1] - h[1])), A2, S2 => later(S2, 1.6, S3 => { if (!S3.got.has("moved")) goBack(S3, 0.9, S4 => { if (!S4.got.has("moved")) putAway(S4, "tool") }) }), { trail: false, dur: 1.5 })
}
/** The right one: the board does it. */
const shows = (m: Motion, says: string, more?: string) => (S: Scene) => later(S, 0.5, S2 => act(S2, m, A2, S3 => { fits(S3, landed(S3)); speak(S3, says); if (more) later(S3, 3.6, S4 => speak(S4, more)) }, { wait: 0.4, dur: 2.2 }))
const which = (id: string, text: string, right: string, why: Record<string, string>, then: (S: Scene) => void, wait: number, walk: string): Beat =>
  pickShape(id, text, on(W({ shapes: FOUR })), { from: ["b", "c", "d", "e"], right, why, show: tryOn, then, wait, walk: [{ say: walk }] })
const TELL: Beat[] = [
  which("w-e", "Here are four images of $A$. Which one is an enlargement? Tap it.", "e",
    { b: "$B$ is the same size as $A$. An enlargement changes the size.", c: "$C$ is the same size as $A$. An enlargement changes the size.", d: "$D$ is the same size as $A$. An enlargement changes the size." },
    shows(M_E, "Yes. $E$ is the only one with a different size."), 7600, "Look for the one that isn't the same size as $A$."),
  which("w-c", "Which one is a reflection of $A$?", "c",
    { b: "$B$ faces the same way as $A$. A reflection flips the shape over.", d: "The paper fits on $D$ if you turn it. You don't need to flip it over.", e: "$E$ is bigger than $A$. A reflection doesn't change the size." },
    shows(M_C, "Yes. The paper has to flip over to fit on $C$."), 7600, "Think about the tracing paper. Which one can't you fit on by sliding or turning?"),
  which("w-d", "Which one is a rotation of $A$?", "d",
    { b: "$B$ is the same way up as $A$. It only moved.", c: "$C$ is flipped over. Turning the paper can't do that.", e: "$E$ is bigger than $A$. A rotation doesn't change the size." },
    shows(M_D, "Yes. The paper only has to turn to fit on $D$.", "That leaves $B$. It only slides, so it is a translation."), 11000, "Look for the one that is the same size, but points a different way."),
]

// ── 3. what each one needs ───────────────────────────────────────────────

/** What a student wrote, beside the plane. */
const wrote = (m: MovesSpec, parts: () => ENode[]): Board => S => { beside(F(m), 3)(S); S.eqFn = () => written(parts()) }
/** The shape is moved in each of these ways, one after another, and each place it lands stays drawn. */
const many = (A: Vec[], ms: Motion[], says: string) => (S: Scene) => {
  const go = (S2: Scene, i: number) => {
    if (i === ms.length) { putAway(S2, "tool", "pin", "mirror"); speak(S2, says); return }
    act(S2, ms[i], A, S3 => { also(S3, { shapes: [{ id: `l${i}`, pts: allGo(ms[i], A), col: PINK, print: true }] }); later(S3, 0.6, S4 => go(S4, i + 1)) }, { dur: 1.5, trail: false, wait: i ? 0.35 : 0.9 })
  }
  later(S, 1.2, S2 => go(S2, 0))
}
const A3: Vec[] = [[1, 1], [3, 1], [3, 2]], A4: Vec[] = [[1, 1], [2, 1], [2, 2]], A5: Vec[] = [[2, -3], [4, -3], [4, -2]]
const A6: Vec[] = [[-4, 1], [-2, 1], [-2, 2]], K6: Vec = [0, -1]
const NEEDS: Beat[] = [
  pickBeat("m-turn", "A student wrote this answer. Which part is missing?", wrote({ shapes: [{ id: "a", pts: A3, name: "A" }] }, () => [word("s0", "Rotation"), atom("s1", degTex(CW))]), {
    options: ["The centre", "The angle", "The direction"], answer: 0, notes: { 1: "The angle is there. It is $90^{\\circ}$.", 2: "The direction is there. It is clockwise." },
    rightNote: "Yes. Watch where $A$ lands with different centres.", then: many(A3, [turn(O, CW), turn([-2, 1], CW), turn([4, 0], CW)], "It could be any of these. So the answer must say where the centre is."), after: 13500,
  }),
  pickBeat("m-flip", "Another student wrote this. Which part is missing?", wrote({ shapes: [{ id: "a", pts: A3, name: "A" }] }, () => [word("s0", "Reflection")]), {
    options: ["The mirror line", "The centre", "The scale factor"], answer: 0, notes: { 1: "A reflection has no centre. What does the paper fold along?", 2: "A reflection doesn't change the size, so it has no scale factor." },
    rightNote: "Yes. Watch where $A$ lands with different mirror lines.", then: many(A3, [flip(upright(0)), flip(level(0)), flip(ANTI)], "So the answer must give the equation of the mirror line."), after: 14500,
  }),
  pickBeat("m-grow", "Here is a third answer. Which part is missing?", wrote({ shapes: [{ id: "a", pts: A4, name: "A" }] }, () => [word("s0", "Enlargement"), word("s1", "centre (0, 0)")]), {
    options: ["The mirror line", "The angle", "The scale factor"], answer: 2, notes: { 0: "An enlargement has no mirror line. What says how big it gets?", 1: "An enlargement doesn't turn the shape. What says how big it gets?" },
    rightNote: "Yes. Watch $A$ with different scale factors.", then: many(A4, [grow(O, 2), grow(O, -1), grow(O, -2)], "So the answer must say the scale factor too."), after: 13500,
  }),
  askVec("m-vec", "This translation goes $5$ left and $4$ up. Write it as a column vector.", typing(F({ shapes: [{ id: "a", pts: A5, name: "A" }], tool: { k: "slide", pts: A5, open: false, at: 0.9, step: 0 } })), {
    v: [-5, 4], act: true, walk: [{ say: "How far across goes on the top. Left is negative." }, { say: "How far up goes on the bottom." }],
    then: S => later(S, 1.7, S2 => speak(S2, "A translation needs its column vector. That is all it needs.")), wait: 6600,
  }),
  watch("m-two", "This student turned the paper first, and then slid it.", S => {
    on(F({ shapes: pair(A6, turn(K6, CW), { at: 0.3 }) }))(S)
    const mid = allGo(turn(A6[1], CW), A6)
    act(S, turn(A6[1], CW), A6, S2 => later(S2, 0.5, S3 => act(S3, slide(4, 0), mid, S4 => {
      fits(S4, landed(S4)); speak(S4, "It lands on $B$. But that is two transformations, and the question asks for a *single* one.")
    }, { dur: 1.8 })), { wait: 1.9, dur: 2 })
  }, 13),
  findPin("m-pin", "One rotation can do it on its own. Drag the pin until $A$ lands on $B$.", F, {
    A: A6, c: K6, deg: CW, from: [-2, 1], end: "Now it is one transformation, a rotation about $(0, -1)$.", wait: 5200,
    walk: [{ say: "The yellow triangle moves with the pin. Which way does it need to go to get to $B$?" }, { say: "The centre is as far from a corner of $A$ as from the same corner of $B$. Try the pin lower down." }],
  }),
]

// ── 4. a full answer ─────────────────────────────────────────────────────

const A7: Vec[] = [[1, 2], [4, 2], [4, 3]]
const FULL: Beat[] = [
  describe("t-one", "Now write a full answer. What takes $A$ to $B$?", beside(F({ shapes: pair(A7, flip(ANTI)) })), { from: A7, m: flip(ANTI), end: "It lands on it exactly. A reflection needs its mirror line, and nothing else." }),
]

// ── exam questions ───────────────────────────────────────────────────────

const quiet = (s: MShape & { at?: number }): MShape & { at?: number } => ({ ...s, col: CHALK, op: 0.55 })
const G1 = field(-6, 6, -6, 6), G2 = field(-6, 8, -6, 6), G3 = field(-7, 7, -5, 5), G4 = field(-7, 7, -7, 7)
const X1: Vec[] = [[1, 1], [3, 1], [2, 2], [1, 2]], X1M = grow([1, -1], 2)
const X2: Vec[] = [[-4, 0], [-2, 0], [-2, -4]], X2M = turn([1, -1], CW)
const X3: Vec[] = [[2, 2], [6, 2], [2, 4]], X3M = flip(level(0))
const X4: Vec[] = [[2, -3], [3, -3], [3, -1]], X4M = slide(-5, 4)
const X5A: Vec[] = [[1, 1], [3, 1], [3, 0]], X5B = allGo(slide(-6, 3), X5A), X5C = allGo(flip(DIAG), X5B), X5D = allGo(grow([-4, 2], -2), X5B)
/** The four triangles, with the two that a part is about in blue and pink. */
const five = (from: string, to: string, at = 0): Shapes => ([["a", "A", X5A], ["b", "B", X5B], ["c", "C", X5C], ["d", "D", X5D]] as [string, string, Vec[]][]).map(([id, name, pts], i) => (name === from ? { id, name, pts, at: at + i * 0.25 } : name === to ? { id, name, pts, col: PINK, at: at + i * 0.25 } : quiet({ id, name, pts, at: at + i * 0.25 })))
const X5_TOP = "Triangles $A$, $B$, $C$ and $D$ are drawn on a centimetre square grid."
const X5_B = "(b) Triangle $A$ is mapped onto triangle $B$ by the translation $\\text{T}$.\nWrite down the column vector that represents $\\text{T}$.", X5_C = "(c) Describe fully the single transformation that maps triangle $B$ onto triangle $C$.", X5_D = "(d) Describe fully the single transformation that maps triangle $B$ onto triangle $D$."
const EXAM: Beat[] = [
  // s23_12 Q12(a)
  ...inQuestion("12 Shape $A$ and shape $B$ are drawn on the grid.\n(a) Describe fully the single transformation that maps shape $A$ onto shape $B$.", [
    qIntro("x1-intro", on(G1({ shapes: pair(X1, X1M, { at: 0.6 }) })), { say: "Here is a question from a past paper. We'll do it together.", after: 6 }),
    describe("x1-a", "First, what kind is it? Compare the sizes of $A$ and $B$.", beside(G1({ shapes: pair(X1, X1M, { at: 0 }) })), { from: X1, m: X1M, end: "So the answer is an enlargement, scale factor $2$, centre $(1, -1)$." }),
  ], { short: "(a) Describe fully the single transformation that maps shape $A$ onto shape $B$." }),
  // s21_12 Q23(a)
  ...inQuestion("23 Triangle $A$ and triangle $B$ are drawn on the grid.\n(a) Describe fully the single transformation that maps triangle $A$ onto triangle $B$.", [
    qIntro("x2-intro", on(G2({ shapes: pair(X2, X2M, { at: 0.6 }) })), { say: "We'll do this one together too.", after: 6 }),
    describe("x2-a", "First, what kind is it? They are the same size. Is one of them flipped over?", beside(G2({ shapes: pair(X2, X2M, { at: 0 }) })), { from: X2, m: X2M, end: "So the answer is a rotation, $90^{\\circ}$ clockwise, centre $(1, -1)$." }),
  ], { short: "(a) Describe fully the single transformation that maps triangle $A$ onto triangle $B$." }),
  // w20_12 Q19(a)(i)
  ...inQuestion("19 (a) (i) Describe, fully, the single transformation that maps triangle $A$ onto triangle $B$.", [
    qIntro("x3-intro", on(G3({ shapes: pair(X3, X3M, { at: 0.6 }) })), { say: "Now do this one on your own.", after: 5 }),
    ...tracked("describing a transformation", [describe("x3-a", "What takes $A$ to $B$?", beside(G3({ shapes: pair(X3, X3M, { at: 0.6 }) })), { from: X3, m: X3M, end: "Yes. A reflection in the line $y = 0$. You can also call that line the $x$-axis." })]),
  ]),
  // w21_11 Q13(a)
  ...inQuestion("13 The diagram shows triangle $A$ and triangle $B$.\n(a) Describe fully the single transformation that maps triangle $A$ onto triangle $B$.", [
    qIntro("x4-intro", on(G4({ shapes: pair(X4, X4M, { at: 0.6 }) })), { say: "Do this one on your own too.", after: 5 }),
    ...tracked("describing a transformation", [describe("x4-a", "What takes $A$ to $B$?", beside(G4({ shapes: pair(X4, X4M, { at: 0.6 }) })), { from: X4, m: X4M, end: "Yes. A translation, and its column vector." })]),
  ], { short: "(a) Describe fully the single transformation that maps triangle $A$ onto triangle $B$." }),
  // s16_22 Q10(b)(c)(d)
  ...inQuestion(`10 ${X5_TOP}\n${X5_B}`, [
    qIntro("x5-intro", on(G1({ shapes: five("A", "B", 0.4) })), { say: "Last one, in three parts. Do it on your own.", after: 7 }),
    ...tracked("describing a transformation", [
      askVec("x5-b", "Which column vector takes $A$ to $B$?", typing(G1({ shapes: five("A", "B"), tool: { k: "slide", pts: X5A, open: false, at: 0.5, step: 0 } })), {
        v: [-6, 3], act: true, walk: [{ say: "Pick one corner of $A$. Count across to the same corner of $B$, then up." }], then: S => later(S, 1.7, S2 => speak(S2, "Yes. $6$ left and $3$ up.")), wait: 5000,
      }),
      describe("x5-c", "Now part (c). What takes $B$ to $C$?", beside(G1({ shapes: five("B", "C") })), { from: X5B, m: flip(DIAG), a: "B", b: "C", end: "Yes. A reflection in the line $y = x$." }),
      describe("x5-d", "And part (d). What takes $B$ to $D$?", beside(G1({ shapes: five("B", "D") })), { from: X5B, m: grow([-4, 2], -2), a: "B", b: "D", end: "Yes. An enlargement, scale factor $-2$, centre $(-4, 2)$." }),
    ]),
  ], { parts: { "x5-c": `10 ${X5_TOP}\n${X5_C}`, "x5-d": `10 ${X5_TOP}\n${X5_D}` }, shorts: { "x5-b": X5_B, "x5-c": X5_C, "x5-d": X5_D } }),
]

// ── the check ────────────────────────────────────────────────────────────

const Y1: Vec[] = [[1, 1], [4, 1], [4, 3]], Y1L: Vec[] = [[2, 1], [5, 1], [5, 2]], Y2: Vec[] = [[1, 1], [4, 1], [1, 3]], Y2L: Vec[] = [[-4, -2], [-1, -2], [-1, 2]], Y3: Vec[] = [[1, 1], [3, 1], [3, 2]], Y3L: Vec[] = [[1, 2], [2, 2], [2, 3]]
const full = (id: string, text: string, A: Vec[], m: Motion, end: string): Beat => describe(id, text, beside(F({ shapes: pair(A, m, { at: 0.4 }) })), { from: A, m, wait: 3800, end })
const MAPS = "Triangle $A$ is mapped onto triangle $B$."
const CHECK = checkUp("c", [
  pictured("describing a rotation", [MAPS, full("c1", "Describe the transformation.", Y1, turn([0, 1], 180), "Yes. A rotation, $180^{\\circ}$, centre $(0, 1)$.")],
    [MAPS, full("c1-like", "One more. Describe the transformation.", Y1L, turn(O, ACW), "Yes. A rotation, $90^{\\circ}$ anticlockwise, centre $(0, 0)$.")]),
  pictured("describing a reflection", [MAPS, full("c2", "Describe the transformation.", Y2, flip(level(-1)), "Yes. A reflection in the line $y = -1$.")],
    [MAPS, full("c2-like", "One more. Describe the transformation.", Y2L, flip(upright(1)), "Yes. A reflection in the line $x = 1$.")]),
  pictured("describing an enlargement", [MAPS, full("c3", "Describe the transformation.", Y3, grow([5, 5], 2), "Yes. An enlargement, scale factor $2$, centre $(5, 5)$.")],
    [MAPS, full("c3-like", "One more. Describe the transformation.", Y3L, grow([0, 1], -2), "Yes. An enlargement, scale factor $-2$, centre $(0, 1)$.")]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, find the kind of transformation first, and then everything it needs.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "If the size is different, it is an enlargement. It needs a scale factor and a centre.",
          "If the paper has to flip over, it is a reflection. It needs a mirror line.",
          "If the paper has to turn, it is a rotation. It needs an angle, a direction and a centre.",
          "If the paper only slides, it is a translation. It needs a column vector.",
          "The question says single, so write one transformation, never two.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...FIT, ...TELL, ...NEEDS, ...FULL, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["l-play", "Making the paper fit"],
  ["w-e", "Telling them apart"],
  ["m-turn", "What each one needs"],
  ["t-one", "A full answer"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
