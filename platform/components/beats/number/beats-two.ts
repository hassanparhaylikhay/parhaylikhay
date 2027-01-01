/**
 * Two transformations (7.1, the ninth lesson of Unit 7), one after the other,
 * on the coordinate plane.
 *
 * The student does one, and then does the next to what they have made. They do
 * the same two in the other order and see the shape land somewhere else, so
 * they know why RM(A) has to be read from the letter next to A. Two moves are
 * then found again as one (two mirror lines side by side slide a shape, two
 * that cross turn it), and at the end a move is undone to work backwards.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * s18_21 Q8(b)(c) → (4,−3), (2,−3), (2,−4) and reflection in y = x; s20_22
 * Q11(c) → (−1,−2), (0,−2), (0,−5); s24_21 Q6(c) → (−5,4), (−3,4), (−3,5);
 * w22_22 Q6(b) → rotation, 90° anticlockwise, (0, 0); s18_12 Q24 → 2, (5,−1),
 * (8,−1), (8,1), (5, −1).
 *
 * Colours: in each step the shape we start from is blue and its image is pink.
 * A shape from an earlier step goes grey. What is in the hand is yellow.
 */

import { applyParts } from "../chapter"
import { type ENode, atom, op, row } from "../equation"
import { type Vec, clamp } from "../geometry"
import { type Scene, CHALK, PINK, YELLOW, resetBeat } from "./scene"
import { type Beat, ask, inQuestion, look, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { dot, lineX, nm } from "./coord-kit"
import { type Board, type Motion, type MovesSpec, allGo, also, askVec, beside, colV, drop, field, fits, goes, hand, landed, later, leave, on, playWith, plot, putAway, speak, typing, vecNode } from "./moves-kit"
import { type MShape } from "./moves"
import { ANTI, DIAG, act, describe, level, upright, written } from "./describe"
import { ACW, CW, turn, turned, wrongTurns } from "./turn-kit"
import { flip, img, tie } from "./mirror-kit"
import { grow, lampAt, ray } from "./grow-kit"

const F = field(-6, 6, -5, 5), O: Vec = [0, 0]
const slide = (x: number, y: number): Motion => ({ k: "slide", v: [x, y] })
type Shape = NonNullable<MovesSpec["shapes"]>[number]
const start = (pts: Vec[], name: string, id = name.toLowerCase(), at = 0): Shape => ({ id, pts, name, at })
const image = (pts: Vec[], name: string, id = name.toLowerCase(), at = 0): Shape => ({ id, pts, name, col: PINK, at })
/** A shape from an earlier step, or one the question isn't about. */
const quiet = (pts: Vec[], name: string, id = name.toLowerCase(), at = 0): Shape => ({ id, pts, name, col: CHALK, op: 0.55, at } as MShape & { at: number })

/** These are done to a shape one after another, each to what the one before has made. */
const chain = (A: Vec[], ms: { m: Motion; name: string; says?: string; mirror?: string }[], then: (S: Scene) => void, wait = 0.8) => (S: Scene) => {
  const go = (S2: Scene, i: number, from: Vec[]) => {
    if (i === ms.length) { then(S2); return }
    const to = allGo(ms[i].m, from)
    if (ms[i].says) speak(S2, ms[i].says!)
    act(S2, ms[i].m, from, S3 => {
      fits(S3, landed(S3))
      also(S3, { shapes: [{ id: `z${i}`, pts: to, name: ms[i].name, col: PINK, print: true }] })
      later(S3, 1.6, S4 => { putAway(S4, "tool", "pin", "mirror"); go(S4, i + 1, to) })
    }, { wait: i ? 0.7 : wait, dur: 2, mirrorName: ms[i].mirror })
  }
  go(S, 0, A)
}

// ── 1. one after the other ───────────────────────────────────────────────

const A1: Vec[] = [[1, 1], [4, 1], [4, 3]], B1 = img(upright(0), A1), C1 = turned(O, 180, B1)
const FIRST: Beat[] = [
  plot("a-one", "First, reflect $A$ in the $y$-axis. Tap where the three corners go.", on(F({ shapes: [start(A1, "A", "a", 0.3)], mirror: { m: upright(0), wait: 0.9 } })), {
    from: A1, to: B1, name: "B", other: "Count from a corner to the $y$-axis. Go the same number of squares past it.",
    slips: [{ m: flip(level(0)), say: "You reflected it in the $x$-axis. The $y$-axis goes straight up." }],
    walk: [{ say: "How far is this corner from the $y$-axis? It goes the same distance on the other side.", show: S => also(S, { ties: [tie("t0", A1[0], upright(0))] }) }], wait: 3600,
  }),
  plot("a-two", "Now rotate $B$ by $180^{\\circ}$ about $(0, 0)$. Tap where the three corners go.", on(F({ shapes: [quiet(A1, "A"), start(B1, "B", "image")], pin: { at: O } })), {
    from: B1, to: C1, name: "C", other: "Count from the pin to a corner of $B$. Then go the same way in the opposite direction.",
    slips: [{ m: turned(O, 180, A1), say: "That is $A$ turned. Turn $B$, the triangle you have just drawn." }, ...wrongTurns(O, 180)],
    walk: [{ say: "Left turns into right, and up turns into down. Try it with one corner of $B$." }],
    then: S => { speak(S, "That is two transformations. $A$ went to $B$, and then $B$ went to $C$."); }, wait: 6000,
  }),
]

// ── 2. the order ─────────────────────────────────────────────────────────

const A2: Vec[] = [[1, 2], [2, 2], [2, 4]], Y = upright(0)
const MA = img(Y, A2), RMA = turned(O, CW, MA), RA = turned(O, CW, A2), MRA = img(Y, RA)
const folds = (S: Scene, m: Motion): true | null => (m.k === "flip" && S.moves!.tool!.n > 0.5 ? true : null)
const quarter = (_S: Scene, m: Motion): true | string | null => { const d = m.k === "turn" ? ((m.deg % 360) + 360) % 360 : 0; return d === 270 ? true : d === 90 ? "That is anticlockwise. A clock's hands go the other way." : d === 180 ? "That is half a turn. $90^{\\circ}$ is only a quarter turn." : null }
const ORDER: Beat[] = [
  hand("o-fold", "Let's do two with tracing paper. Fold $A$ over the $y$-axis.", on(F({ shapes: [start(A2, "A", "a", 0.3)], mirror: { m: Y, wait: 0.8 }, tool: { k: "fold", pts: A2, m: Y, want: 1, at: 1.6 } })), {
    check: folds, then: S => later(S, 0.5, S2 => leave(S2, { id: "b", name: "B" }, 0.6)), wait: 2800,
  }),
  hand("o-turn", "Now turn $B$ by $90^{\\circ}$ clockwise about the pin.", on(F({ shapes: [quiet(A2, "A"), start(MA, "B")], pin: { at: O }, tool: { k: "turn", pts: MA, c: O, want: CW, at: 0.7, trail: true } })), {
    check: quarter, then: S => { later(S, 0.5, S2 => leave(S2, { id: "c", name: "C" }, 0.6)); speak(S, "It lands here, at $C$. Remember this place.") }, wait: 4600,
  }),
  pickBeat("o-guess", "Now swap the order. Turn $A$ first, and then fold it. Will it land on $C$ again?", beside(F({ shapes: [start(A2, "A"), quiet(RMA, "C")] })), {
    options: ["Yes", "No"], answer: 1, guess: true, after: 2600,
  }),
  hand("o-turn2", "Let's see. Turn $A$ by $90^{\\circ}$ clockwise about the pin.", on(F({ shapes: [start(A2, "A"), quiet(RMA, "C")], pin: { at: O }, tool: { k: "turn", pts: A2, c: O, want: CW, at: 0.7, trail: true } })), {
    check: quarter, then: S => later(S, 0.5, S2 => leave(S2, { id: "p", name: "P" }, 0.6)), wait: 2800,
  }),
  hand("o-fold2", "And now fold it over the $y$-axis.", on(F({ shapes: [quiet(A2, "A"), quiet(RMA, "C"), start(RA, "P")], mirror: { m: Y, wait: 0.3 }, tool: { k: "fold", pts: RA, m: Y, want: 1, at: 0.9 } })), {
    check: folds,
    then: S => {
      later(S, 0.5, S2 => leave(S2, { id: "q", name: "Q" }, 0.6))
      speak(S, "This time it lands at $Q$, not at $C$.")
      later(S, 3.4, S2 => { for (const s of S2.moves!.shapes) if (s.id === "c") { s.col = PINK; s.op = 1 } speak(S2, "They are the same two moves, but the order is different. So the order matters.") })
    }, wait: 8200,
  }),
]

// ── 3. reading the letters ───────────────────────────────────────────────

const M = "\\text{M}", R = "\\text{R}", T = "\\text{T}"
const big = (id: string, t: string) => atom(id, t)
/** RM(A): each letter a piece of its own, so it can be lit. */
const letters = (a: string, b: string, shape: string): ENode => row([big("la", a), big("lb", b), op("l1", "("), big("ls", shape), op("l2", ")")], 0.04)
const eqLine = (id: string, l: string, from: string, to: string) => row([atom(`${id}l`, l), op(`${id}1`, "("), atom(`${id}f`, from), op(`${id}2`, ")"), op(`${id}e`, "="), atom(`${id}t`, to, { col: PINK })], 0.04)
const LETTERS: Beat[] = [
  watch("n-let", `Exam questions often use letters. Here $${M}$ is the reflection in the $y$-axis.`, S => {
    beside(F({ shapes: [start(A2, "A", "a", 0.2)] }), 3)(S)
    S.eqFn = () => written([eqLine("m", M, "A", "B")])
    look(S, ["eq"])
    act(S, flip(Y), A2, S2 => { fits(S2, landed(S2)); also(S2, { shapes: [{ id: "b", pts: MA, name: "B", col: PINK, print: true }] }); speak(S2, `$${M}(A)$ is where $A$ lands when you do $${M}$.`) }, { wait: 1.6, dur: 2.2 })
  }, 8.6),
  watch("n-rm", `$${R}$ is the rotation, $90^{\\circ}$ clockwise about $(0, 0)$. So what is $${R}${M}(A)$?`, S => {
    beside(F({ shapes: [start(A2, "A")] }), 3)(S)
    let n = 0
    S.eqFn = () => written([letters(R, M, "A"), ...(n > 0 ? [eqLine("m", M, "A", "B")] : []), ...(n > 1 ? [eqLine("r", R, "B", "C")] : [])])
    look(S, ["eq"])
    later(S, 4.2, S2 => {
      S2.eqLit = ["lb"]
      speak(S2, `The letter next to $A$ goes first. So do $${M}$ first.`)
      act(S2, flip(Y), A2, S3 => {
        n = 1; fits(S3, landed(S3))
        also(S3, { shapes: [{ id: "b", pts: MA, name: "B", col: PINK, print: true }] })
        later(S3, 2, S4 => {
          S4.eqLit = ["la"]
          putAway(S4, "tool", "mirror")
          speak(S4, `Then do $${R}$ to what you have, which is $B$.`)
          act(S4, turn(O, CW), MA, S5 => { n = 2; S5.eqLit = []; fits(S5, landed(S5)); also(S5, { shapes: [{ id: "c", pts: RMA, name: "C", col: PINK, print: true }] }); speak(S5, `So $${R}${M}(A)$ is $C$.`) }, { wait: 1.2, dur: 2.2 })
        })
      }, { wait: 1.2, dur: 2.2 })
    })
  }, 19),
  pickBeat("n-first", `What do you do first to find $${M}${R}(A)$?`, S => { beside(F({ shapes: [start(A2, "A")] }), 3)(S); S.eqFn = () => letters(M, R, "A") }, {
    options: [`The reflection $${M}$`, `The rotation $${R}$`], answer: 1, notes: { 0: "Which letter is next to $A$? That one goes first." }, rightNote: `Yes. $${R}$ is next to $A$, so it goes first.`,
    then: S => { S.eqLit = ["lb"]; chain(A2, [{ m: turn(O, CW), name: "P" }, { m: flip(Y), name: "Q" }], S2 => { S2.eqLit = []; speak(S2, `$${M}${R}(A)$ is $Q$. The first letter you read is the last one you do.`) }, 1.4)(S) }, after: 14.5 * 1000,
  }),
]

// ── 4. one that does both ────────────────────────────────────────────────

const W = field(-8, 8, -4, 5), A3: Vec[] = [[-7, 1], [-6, 1], [-6, 3]], B3 = img(upright(-5), A3)
const A4: Vec[] = [[1, 1], [4, 1], [4, 3]], B4 = img(upright(0), A4), C4 = img(level(0), B4)
const SINGLE: Beat[] = [
  playWith("s-two", "$A$ is reflected to $B$, and then $B$ is reflected to $C$. Drag the yellow mirror line.", on(W({
    shapes: [start(A3, "A", "a", 0.2), quiet(B3, "B", "b", 0.8), { ...image(img(upright(0), B3), "C", "c", 1.4), flip: "b" }], mirror: { m: upright(0), drag: p => upright(clamp(Math.round(p[0]), -2, 2)), col: YELLOW, glow: true, wait: 1 },
  }, { lines: [lineX("m1", -5, { dash: true, at: 0.5 })] })), {
    times: 3, spots: [[2, 0], [-1, 0], [1, 0]], next: { 1: "Which way does $C$ face? Compare it with $A$." }, says: "$C$ always faces the same way as $A$. So these two reflections together are one translation.",
  }),
  askVec("s-vec", "Which single translation takes $A$ straight to $C$?", typing(field(-8, 4, -3, 5)({ shapes: [start(A3, "A"), quiet(B3, "B"), image(img(upright(-1), B3), "C")], tool: { k: "slide", pts: A3, open: false, at: 0.6, step: 0 } }, { lines: [lineX("m1", -5, { dash: true, at: 0 }), lineX("m2", -1, { dash: true, at: 0 })] })), {
    v: [8, 0], act: true, slips: [{ v: [4, 0], say: "That is how far apart the mirror lines are. Count from a corner of $A$ to the same corner of $C$." }, { v: [4, 0], say: "Count all the way from $A$ to $C$." }],
    walk: [{ say: "Pick a corner of $A$. Count across to the same corner of $C$. It doesn't go up or down." }],
    then: S => later(S, 1.8, S2 => speak(S2, "The mirror lines are $4$ apart, and the shape moved $8$. It is always twice as far.")), wait: 7400,
  }),
  describe("s-turn", "These mirror lines cross. $A$ goes to $B$, then $B$ goes to $C$. What takes $A$ straight to $C$?", beside(F({ shapes: [start(A4, "A", "a", 0.2), quiet(B4, "B", "b", 0.9), image(C4, "C", "c", 1.6)] })), {
    from: A4, m: turn(O, 180), b: "C", end: "Reflect in one axis and then the other, and it is one rotation of $180^{\\circ}$.", wait: 6000,
  }),
]

// ── 5. working backwards ─────────────────────────────────────────────────

const P5: Vec[] = [[-4, 1], [-2, 1], [-2, 4]], V5: Vec = [3, -2], Q5 = allGo(slide(V5[0], V5[1]), P5)
const Q6: Vec[] = [[1, -2], [1, -4], [4, -4]], P6 = turned(O, ACW, Q6), Q7: Vec[] = [[2, 1], [5, 1], [5, 4]]
/** Once a drawing is right: the shape it came from does the move again. */
const again = (from: Vec[], m: Motion, text: string) => (S: Scene) => { drop(S, "w*"); speak(S, "Let's check it by doing the move forwards."); act(S, m, from, S2 => { fits(S2, landed(S2)); speak(S2, text) }, { wait: 1, dur: 2.2 }) }
const BACK: Beat[] = [
  plot("b-slide", "This translation took $P$ to $Q$. Tap the three corners of $P$.", S => { beside(F({ shapes: [start(Q5, "Q", "q", 0.3)] }))(S); S.eqFn = () => vecNode("tv", V5[0], V5[1]) }, {
    from: Q5, to: P5, name: "P", other: "Go back from $Q$. $3$ right becomes $3$ left, and $2$ down becomes $2$ up.", slips: [{ m: slide(V5[0], V5[1]), say: "That goes forward again from $Q$. We need to go back." }],
    walk: [{ say: "To go back, do the opposite. $3$ right becomes $3$ left. $2$ down becomes $2$ up." }],
    then: again(P5, slide(V5[0], V5[1]), "It lands on $Q$. To undo a translation, change both signs."), wait: 7200,
  }),
  pickBeat("b-turn", "$P$ was rotated $90^{\\circ}$ clockwise about $(0, 0)$ to get $Q$. How do we get back to $P$?", beside(F({ shapes: [start(Q6, "Q", "q", 0.3)], pin: { at: O } })), {
    options: ["Turn $Q$ clockwise", "Turn $Q$ anticlockwise"], answer: 1, notes: { 0: "That turns it further round. We want to go back." }, rightNote: "Yes. Turn it back the other way, about the same centre.",
    then: S => act(S, turn(O, ACW), Q6, S2 => { fits(S2, landed(S2)); also(S2, { shapes: [{ id: "p", pts: P6, name: "P", col: PINK, print: true }] }) }, { wait: 1.4, dur: 2.2 }), after: 7000,
  }),
  pickBeat("b-flip", "This time $P$ was reflected in the $y$-axis to get $Q$. How do we get back to $P$?", beside(F({ shapes: [start(Q7, "Q", "q", 0.3)], mirror: { m: Y, wait: 0.6 } })), {
    options: ["Reflect $Q$ in the $y$-axis", "Reflect $Q$ in the $x$-axis"], answer: 0, notes: { 1: "That takes it below the $x$-axis. We want to go back over the $y$-axis." }, rightNote: "Yes. Fold it over the same line again, and it comes back.",
    then: S => act(S, flip(Y), Q7, S2 => { fits(S2, landed(S2)); also(S2, { shapes: [{ id: "p", pts: img(Y, Q7), name: "P", col: PINK, print: true }] }) }, { wait: 1.4, dur: 2.2 }), after: 7000,
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

const G1 = field(-6, 6, -6, 6), G2 = field(-8, 8, -7, 7), G3 = field(-6, 8, -8, 6), G5 = field(0, 11, -5, 6)
const X1A: Vec[] = [[-4, 2], [-3, 2], [-3, 4]], X1B: Vec[] = [[-4, -3], [-2, -3], [-2, -4]], X1C = img(Y, X1B), X1R: Vec[] = [[1, 2], [4, 2], [4, 3], [1, 3]]
const X2A: Vec[] = [[3, 2], [4, 2], [4, 5]], X2X: Shape[] = [quiet([[3, -4], [4, -4], [4, -7]], "B", "xb"), quiet([[-5, 4], [-2, 4], [-2, 3]], "C", "xc")], X2M = img(upright(2), X2A), X2D = turned(O, 180, X2M)
const X3B: Vec[] = [[-3, 1], [-2, 1], [-2, 3]], X3X = quiet([[4, 1], [6, 1], [4, -3]], "A", "xa"), X3C: Vec = [1, 1], X3M = img(level(-1), X3B), X3Q = turned(X3C, CW, X3M)
const X4A: Vec[] = [[-3, 2], [-3, 5], [-2, 2]], X4C = turned(O, ACW, X4A), X4D = allGo(slide(6, 1), X4C)
const X5A: Vec[] = [[0, 0], [3, 0], [3, 2]], X5C: Vec[] = [[5, -1], [8, -1], [8, 1]], X5K: Vec = [10, -4], X5B = allGo(grow(X5K, 2), X5C)
const X1_B = "(b) Triangle $B$ is mapped onto triangle $C$ by a reflection in the $y$-axis.\nOn the diagram, draw triangle $C$.", X1_C = `(c) Triangle $A$ is mapped onto triangle $C$ by the single transformation $\\text{L}$.\nDescribe fully the single transformation $\\text{L}$.`
const X5_TOP = "Triangle $A$ is mapped onto triangle $B$ by a translation, followed by an enlargement with centre $(10, -4)$.\nThe translation maps triangle $A$ onto triangle $C$.\nThe enlargement maps triangle $C$ onto triangle $B$."
const X5_A = "(a) Write down the scale factor of the enlargement.", X5_B = "(b) Draw triangle $C$ on the grid.", X5_C = "(c) Find the column vector that represents the translation that maps triangle $A$ onto triangle $C$."
const five = (o: { c?: boolean } = {}): Shape[] => [start(X5A, "A"), image(X5B, "B"), ...(o.c ? [quiet(X5C, "C")] : [])]
const EXAM: Beat[] = [
  // s18_21 Q8(b)(c)
  ...inQuestion(`8 The grid shows triangles $A$ and $B$ and rectangle $R$.\n${X1_B}\n${X1_C}`, [
    qIntro("x1-intro", on(G1({ shapes: [quiet(X1A, "A", "a", 0.3), start(X1B, "B", "b", 0.6), quiet(X1R, "R", "r", 0.9)] })), { say: "Here is a question from a past paper. We'll do it together.", after: 8 }),
    plot("x1-b", "First, reflect $B$ in the $y$-axis. Tap where the corner with the ring goes.", on(G1({ shapes: [quiet(X1A, "A"), start(X1B, "B"), quiet(X1R, "R", "r")], mirror: { m: Y } })), {
      from: X1B, to: X1C, name: "C", guide: true, other: "Count from the ring to the $y$-axis. Go the same number of squares past it.", slips: [{ m: flip(level(0)), say: "You reflected it in the $x$-axis. The $y$-axis goes straight up." }],
      each: (S, i) => { if (i < 2) speak(S, i ? "Now tap where the last corner goes." : "Yes. Now tap where the next corner goes.") }, walk: [{ say: "How far is the ring from the $y$-axis? Its image is just as far on the other side." }],
      then: S => speak(S, "That is triangle $C$. Now we need one move that takes $A$ straight to $C$."), wait: 5200,
    }),
    describe("x1-c", "What kind of transformation takes $A$ to $C$?", beside(G1({ shapes: [start(X1A, "A"), quiet(X1B, "B"), quiet(X1R, "R", "r"), image(X1C, "C", "image")] })), { from: X1A, m: flip(DIAG), b: "C", end: "So the answer is a reflection in the line $y = x$." }),
  ], { shorts: { "x1-b": X1_B, "x1-c": X1_C } }),
  // s20_22 Q11(c)
  ...inQuestion(`11 (c) Transformation $${M}$ is a reflection in the line $x = 2$.\nTransformation $${R}$ is a rotation $180^{\\circ}$ about $(0, 0)$.\nTriangle $A$ is mapped onto triangle $D$ such that $${R}${M}(A) = D$.\nDraw and label triangle $D$.`, [
    qIntro("x2-intro", on(G2({ shapes: [start(X2A, "A", "a", 0.3), ...X2X] })), { say: "We'll do this one together too.", after: 8 }),
    pickBeat("x2-first", "What do we do first?", beside(G2({ shapes: [start(X2A, "A"), ...X2X] })), { options: [`The reflection $${M}$`, `The rotation $${R}$`], answer: 0, notes: { 1: "Which letter is next to $A$? That one goes first." }, rightNote: `Yes. $${M}$ is next to $A$, so it goes first.`, after: 2800 }),
    plot("x2-m", "Reflect $A$ in the line $x = 2$. Tap where the corner with the ring goes.", on(G2({ shapes: [start(X2A, "A"), ...X2X], mirror: { m: upright(2), name: "x = 2" } })), {
      from: X2A, to: X2M, guide: true, other: "Count from the ring to the dashed line. Go the same number of squares past it.", slips: [{ m: flip(Y), say: "You counted from the $y$-axis. The mirror is the dashed line." }],
      each: (S, i) => { if (i < 2) speak(S, i ? "Now tap where the last corner goes." : "Yes. Now tap where the next corner goes.") }, walk: [{ say: "How far is the ring from the dashed line? Its image is just as far on the other side." }],
      then: S => speak(S, `That is $${M}(A)$. It isn't the answer yet.`), wait: 4400,
    }),
    plot("x2-r", "Now turn this triangle $180^{\\circ}$ about $(0, 0)$. Tap where the corner with the ring goes.", on(G2({ shapes: [quiet(X2A, "A"), ...X2X, { id: "image", pts: X2M }], pin: { at: O } })), {
      from: X2M, to: X2D, name: "D", guide: true, other: "Count from the pin to the ring. Then go the same way in the opposite direction.", slips: wrongTurns(O, 180),
      each: (S, i) => { if (i < 2) speak(S, i ? "Now tap where the last corner goes." : "Yes. Now tap where the next corner goes.") }, walk: [{ say: "Right turns into left, and up turns into down." }],
      then: S => speak(S, "Now both are done. So this is triangle $D$."), wait: 4600,
    }),
  ]),
  // s24_21 Q6(c)
  ...inQuestion(`6 (c) Transformation $${M}$ is a reflection in the line $y = -1$.\nTransformation $${R}$ is a rotation $90^{\\circ}$ clockwise about $(1, 1)$.\n$${R}${M}(B) = Q$.\nDraw triangle $Q$.`, [
    qIntro("x3-intro", on(G3({ shapes: [X3X, start(X3B, "B", "b", 0.3)] })), { say: "Now do this one on your own.", after: 7 }),
    ...tracked("two transformations", [
      plot("x3-m", "Start with $B$. Tap the three corners after the first transformation.", on(G3({ shapes: [X3X, start(X3B, "B")] })), {
        from: X3B, to: X3M, other: "Count from a corner of $B$ to the line $y = -1$. Go the same number of squares past it.",
        slips: [{ m: turned(X3C, CW, X3B), say: `That is $${R}$. The letter next to $B$ goes first, and that is $${M}$.` }, { m: flip(level(0)), say: "You reflected it in the $x$-axis. The mirror line is $y = -1$." }, { m: flip(upright(-1)), say: "You reflected it in $x = -1$. The line $y = -1$ goes straight across." }],
        walk: [{ say: `The letter next to $B$ goes first, so do $${M}$. Here is its mirror line.`, show: S => S.graph!.lines.push({ id: "wm", pts: [[0, -1], [1, -1]], ext: true, col: CHALK, dash: true, t0: S.time, dur: 1.2 }) }], wait: 3200,
      }),
      plot("x3-r", "Now do the second one. Tap the three corners of $Q$.", on(G3({ shapes: [X3X, quiet(X3B, "B"), { id: "image", pts: X3M }] })), {
        from: X3M, to: X3Q, name: "Q", other: "Count from the centre $(1, 1)$ to a corner. Then turn each step $90^{\\circ}$ clockwise.",
        slips: [{ m: turned(X3C, CW, X3B), say: "That is $B$ turned. Turn the triangle you have just drawn." }, ...wrongTurns(X3C, CW)],
        walk: [{ say: "The centre is $(1, 1)$. How far left and down is each corner from it?", show: S => S.graph!.pts.push({ ...dot("wc", 1, 1, { tex: "(1, 1)", side: "ne" }), t0: S.time }) }, { say: "Clockwise, left turns into up, and down turns into left." }],
        then: S => { act(S, turn(X3C, CW), X3M, S2 => { fits(S2, landed(S2)); speak(S2, "Yes. That is triangle $Q$.") }, { wait: 0.6, dur: 2 }) }, wait: 6400,
      }),
    ]),
  ]),
  // w22_22 Q6(b)
  ...inQuestion(`6 (b) Triangle $A$ is mapped onto triangle $D$ by a combination of two transformations.\nTriangle $A$ is first mapped onto triangle $C$ by transformation $\\text{Y}$.\nTriangle $C$ is then mapped onto triangle $D$ by a translation of $${colV(6, 1, true)}$.\nDescribe fully transformation $\\text{Y}$.`, [
    qIntro("x4-intro", on(G1({ shapes: [start(X4A, "A", "a", 0.3), image(X4D, "D", "d", 0.8)] })), { say: "This one works backwards. We'll do it together.", after: 9 }),
    plot("x4-c", "We know $D$, so go back to $C$. Tap where the corner with the ring came from.", on(G1({ shapes: [quiet(X4A, "A"), start(X4D, "D")] })), {
      from: X4D, to: X4C, name: "C", guide: true, other: "The translation went $6$ right and $1$ up. Go back, $6$ left and $1$ down.", slips: [{ m: slide(6, 1), say: "That goes forward again. We need to go back." }, { m: slide(-6, 1), say: "It went $1$ up, so going back is $1$ down." }],
      each: (S, i) => { if (i < 2) speak(S, i ? "Now tap where the last corner goes." : "Yes, $6$ left and $1$ down. Now tap where the next corner goes.") }, walk: [{ say: "The translation went $6$ right and $1$ up. What takes you back?" }],
      then: S => speak(S, "That is triangle $C$. Now find what takes $A$ to $C$."), wait: 4600,
    }),
    describe("x4-y", "What kind of transformation takes $A$ to $C$?", beside(G1({ shapes: [start(X4A, "A"), image(X4C, "C", "image"), quiet(X4D, "D")] })), { from: X4A, m: turn(O, ACW), b: "C", end: "So $\\text{Y}$ is a rotation, $90^{\\circ}$ anticlockwise, centre $(0, 0)$." }),
  ]),
  // s18_12 Q24
  ...inQuestion(`24 ${X5_TOP}\n${X5_A}`, [
    qIntro("x5-intro", on(G5({ shapes: [start(X5A, "A", "a", 0.3), image(X5B, "B", "b", 0.8)] })), { say: "Last one, in three parts. Do it on your own.", after: 10 }),
    ...tracked("working backwards", [
      ask("x5-a", "What is the scale factor of the enlargement?", typing(G5({ shapes: five() })), {
        lead: "\\text{scale factor}", answer: 2, calc: true, slips: [{ v: "4", say: "That is how many times the area it is. Compare two sides." }, { v: "0.5", say: "That takes $B$ to $C$. The enlargement takes $C$ to $B$." }], other: "$C$ is the same size as $A$. Compare a side of $B$ with the same side of $A$.",
        walk: [{ say: "A translation doesn't change the size. So $C$ is the same size as $A$." }, { say: "Compare the bottom sides of $A$ and $B$." }], wait: 2600,
      }),
      plot("x5-b", "Now tap the three corners of $C$.", on(G5({ shapes: [quiet(X5A, "A"), start(X5B, "B")] })), {
        from: X5B, to: X5C, name: "C", other: "Go from the centre $(10, -4)$ to a corner of $B$. The corner of $C$ is halfway there.", slips: [{ m: allGo(grow(O, 0.5), X5B), say: "You used the origin as the centre. The centre is $(10, -4)$." }],
        walk: [{ say: "The centre is $(10, -4)$. The light goes through $C$ on its way to $B$.", show: S => { lampAt(S, X5K); also(S, { rays: X5B.map((p, i) => ray(`w${i}`, X5K, p, 1, { at: 0.5 + i * 0.5 })) }) } }, { say: "The scale factor is $2$, so each corner of $C$ is halfway along." }],
        then: S => { drop(S, "w*"); act(S, grow(X5K, 2), X5C, S2 => { fits(S2, landed(S2)); speak(S2, "Yes. Enlarge $C$ from $(10, -4)$ and it lands on $B$.") }, { wait: 0.6, dur: 2.2 }) }, wait: 6400,
      }),
      askVec("x5-c", "Which column vector takes $A$ to $C$?", typing(G5({ shapes: [start(X5A, "A"), quiet(X5B, "B"), image(X5C, "C", "image")], tool: { k: "slide", pts: X5A, open: false, at: 0.5, step: 0 } })), {
        v: [5, -1], act: true, walk: [{ say: "Pick one corner of $A$. Count across to the same corner of $C$, then down." }], then: S => later(S, 1.7, S2 => speak(S2, "Yes. $5$ right and $1$ down.")), wait: 5000,
      }),
    ]),
  ], { parts: { "x5-b": `24 ${X5_TOP}\n${X5_B}`, "x5-c": `24 ${X5_TOP}\n${X5_C}` }, shorts: { "x5-a": "Triangle $A$ is mapped onto triangle $B$ by a translation, followed by an enlargement with centre $(10, -4)$.\n" + X5_A, "x5-b": "The enlargement, centre $(10, -4)$, maps triangle $C$ onto triangle $B$.\n" + X5_B, "x5-c": X5_C } }),
]

// ── the check ────────────────────────────────────────────────────────────

const Y1: Vec[] = [[1, 1], [3, 1], [3, 3]], Y1L: Vec[] = [[1, 1], [4, 1], [4, 2]], Y2: Vec[] = [[1, 1], [4, 1], [4, 3]], Y3Q: Vec[] = [[-1, 0], [1, 0], [1, 2]], Y3L: Vec[] = [[-1, -1], [2, -1], [2, 0]]
/** Both are done in the head, and the last triangle is drawn. */
const both = (id: string, text: string, A: Vec[], m1: Motion, m2: Motion, wrong: string): Beat => {
  const to = allGo(m2, allGo(m1, A))
  return plot(id, text, on(F({ shapes: [start(A, "A", "a", 0.3)] })), {
    from: A, to, name: "B", other: "Do the first one to a corner of $A$. Then do the second one to what you get.",
    slips: [{ m: allGo(m1, allGo(m2, A)), say: wrong }, { m: m1, say: "That is only the first one. Now do the second one to it." }, { m: m2, say: wrong }],
    walk: [{ say: "The letter next to $A$ goes first." }, { say: "This is where it takes $A$. Now do the other one to this triangle.", show: S => also(S, { shapes: [{ id: "wz", pts: allGo(m1, A), dash: true, col: YELLOW }] }) }],
    then: S => { drop(S, "wz"); chain(A, [{ m: m1, name: "" }, { m: m2, name: "" }], S2 => speak(S2, "Yes. It lands on your drawing."))(S) }, wait: 11500,
  })
}
const back = (id: string, text: string, Q: Vec[], v: Vec): Beat => plot(id, text, on(F({ shapes: [start(Q, "Q", "q", 0.3)] })), {
  from: Q, to: allGo(slide(-v[0], -v[1]), Q), name: "P", other: "Go back from $Q$. Do the opposite of each number in the vector.", slips: [{ m: slide(v[0], v[1]), say: "That goes forward again from $Q$. We need to go back." }],
  walk: [{ say: "The translation took $P$ to $Q$. To go back, do the opposite of each number." }], then: again(allGo(slide(-v[0], -v[1]), Q), slide(v[0], v[1]), "Yes. It lands on $Q$."), wait: 6400,
})
const CHECK = checkUp("c", [
  pictured("two transformations", [`$${M}$ is a reflection in the $x$-axis. $${T}$ is a translation of $${colV(-4, 1, true)}$.`, both("c1", `Draw $${T}${M}(A)$. Tap its three corners.`, Y1, flip(level(0)), slide(-4, 1), `That is $${T}$ first. The letter next to $A$ goes first.`)],
    [`$${R}$ is a rotation of $180^{\\circ}$ about $(0, 0)$. $${T}$ is a translation of $${colV(-1, 4, true)}$.`, both("c1-like", `One more. Draw $${T}${R}(A)$. Tap its three corners.`, Y1L, turn(O, 180), slide(-1, 4), `That is $${T}$ first. The letter next to $A$ goes first.`)]),
  pictured("finding a single transformation", ["$A$ is reflected in the $y$-axis to get $B$. Then $B$ is rotated $180^{\\circ}$ about $(0, 0)$ to get $C$.", describe("c2", "Describe the single transformation that takes $A$ to $C$.", beside(F({ shapes: [start(Y2, "A", "a", 0.2), quiet(img(Y, Y2), "B", "b", 0.7), image(img(level(0), Y2), "C", "c", 1.2)] })), { from: Y2, m: flip(level(0)), b: "C", wait: 3800, end: "Yes. A reflection in the line $y = 0$." })],
    ["$A$ is reflected in the line $y = x$ to get $B$. Then $B$ is reflected in the line $y = -x$ to get $C$.", describe("c2-like", "One more. Describe the single transformation that takes $A$ to $C$.", beside(F({ shapes: [start(Y2, "A", "a", 0.2), quiet(img(DIAG, Y2), "B", "b", 0.7), image(img(ANTI, img(DIAG, Y2)), "C", "c", 1.2)] })), { from: Y2, m: turn(O, 180), b: "C", wait: 3800, end: "Yes. A rotation, $180^{\\circ}$, centre $(0, 0)$." })]),
  pictured("working backwards", [`A translation of $${colV(4, -2, true)}$ maps triangle $P$ onto triangle $Q$.`, back("c3", "Tap the three corners of $P$.", Y3Q, [4, -2])],
    [`A translation of $${colV(-4, 3, true)}$ maps triangle $P$ onto triangle $Q$.`, back("c3-like", "One more. Tap the three corners of $P$.", Y3L, [-4, 3])]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, do the first one, and then do the second to what you get.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "The order matters. In another order, the shape can land in another place.",
          `In $${R}${M}(A)$, the letter next to $A$ goes first. So do $${M}$, and then $${R}$.`,
          "To find a single transformation, compare the first shape with the last one.",
          "To go back, do the opposite. Change the signs of a vector, or turn the other way.",
          "To undo a reflection, reflect in the same line again.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...FIRST, ...ORDER, ...LETTERS, ...SINGLE, ...BACK, ...EXAM, ...CHECK, ...END]
void goes; void nm

const PARTS: [string, string][] = [
  ["a-one", "One after the other"],
  ["o-fold", "Does the order matter?"],
  ["n-let", "Reading the letters"],
  ["s-two", "One that does both"],
  ["b-slide", "Working backwards"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
export type { Board }
