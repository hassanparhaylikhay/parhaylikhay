/**
 * Reflections (7.1, the second lesson of Unit 7), on the coordinate plane with
 * tracing paper that folds.
 *
 * The student folds the paper over a line: the shape lands on the other side
 * and faces the other way. Then they count how far a corner is from the line,
 * on both sides, and pull the mirror line and the corners about to see that the
 * two distances always match. That is all it takes to draw an image, and read
 * backwards (halfway between a corner and its image) it is how a mirror line is
 * found. Slanted mirror lines have the next lesson to themselves.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * w23_21 Q2(a) → x = 2, (6,4), (5,4), (5,2); s21_11 Q16(a) → reflection in
 * x = −1; w22_22 Q6(a) → (5,2), (5,5), (4,2); w22_21 Q7(b) → (1,−3), (3,−3),
 * (3,−4), (2,−4); s20_22 Q11(a) → reflection in y = −1.
 *
 * Colours: the shape we start from is blue, its image is pink, what is in the
 * hand (the paper, a mirror line to drag) is yellow.
 */

import { applyParts } from "../chapter"
import type { Vec } from "../geometry"
import { type Scene, CHALK, PINK, YELLOW, resetBeat } from "./scene"
import { type Beat, ask, inQuestion, look, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { type PlaneX, askCoord, dot, grab, lattice, nm } from "./coord-kit"
import { type MovesSpec, allGo, also, beside, drop, field, fits, goes, hand, landed, later, leave, moves, on, pickShape, playWith, plot, speak, typing } from "./moves-kit"
import type { Line2, MShape } from "./moves"
import { dragPt } from "./kit"
import { act, describe, level, mirrorTex, upright } from "./describe"
import { flip, foldChecks, half, img, pair, tie } from "./mirror-kit"

const F = field(-6, 6, -5, 5)
/** A mirror that is dragged stays upright (or level) and clicks from line to line. */
const sideways = (lo: number, hi: number) => (p: Vec) => upright(Math.max(lo, Math.min(hi, Math.round(p[0]))))

// ── 1. folding ───────────────────────────────────────────────────────────

const A1: Vec[] = [[-4, 1], [-1, 2], [-3, 4]], M1 = upright(1)
const FOLD: Beat[] = [
  hand("r-fold", "Here is a triangle and a dashed line. Fold the paper over the line.", on(F({ shapes: [{ id: "a", pts: A1, name: "A" }], mirror: { m: M1, wait: 0.9 }, tool: { k: "fold", pts: A1, m: M1, want: 1, at: 1.9 } })), {
    check: (S, m) => (m.k === "flip" && S.moves!.tool!.n > 0.5 ? true : null),
    then: S => { later(S, 0.8, S2 => leave(S2, { id: "b", name: "B" }, 0.8)); speak(S, "It is on the other side of the line now, and it faces the other way.") }, wait: 6200,
  }),
  watch("r-name", "This is called a *reflection*. We say $B$ is the *image* of $A$.", S => {
    on(F({ shapes: pair(A1, M1, { at: 0.2 }), mirror: { m: M1 } }))(S)
    later(S, 4.6, S2 => { moves(S2, { shapes: pair(A1, M1), mirror: { m: M1, glow: true } }); speak(S2, "The line is called the *mirror line*. If you stood a mirror there, you would see $B$ in it.") })
  }, 9.4),
  (() => {
    const A: Vec[] = [[-3, 1], [-1, 1], [-3, 4]], shapes: MovesSpec["shapes"] = [
      { id: "a", pts: A, name: "A" },
      { id: "p", pts: img(M1, A), col: CHALK, name: "P", at: 0.9 }, { id: "q", pts: allGo({ k: "slide", v: [6, -5] }, A), col: CHALK, name: "Q", at: 1.2 },
      { id: "r", pts: [[-1, -1], [-3, -1], [-1, -4]], col: CHALK, name: "R", at: 1.5 },
    ]
    return pickShape("r-which", "Which one is the reflection of $A$ in the mirror line? Tap it.", on(F({ shapes, mirror: { m: M1, wait: 0.5 } })), {
      from: ["p", "q", "r"], right: "p",
      why: { q: "$A$ only has to slide to get to $Q$. It isn't flipped over.", r: "$A$ has to turn to get to $R$. It isn't flipped over." },
      show: (S, id) => act(S, id === "q" ? { k: "slide", v: [6, -5] } : { k: "turn", c: [-2, 0], deg: 180 }, A, S2 => later(S2, 2.2, S3 => { const T = S3.moves?.tool; if (T) { S3.moves!.oldTool = null; moves(S3, { shapes: S3.moves!.shapes, mirror: { m: M1 }, tap: ["p", "q", "r"], tapWant: "p", onTap: S3.moves!.onTap }) } }), { dur: 1.7, trail: false, wait: 0.2, keep: true }),
      then: S => { S.moves!.shapes.find(q => q.id === "p")!.col = PINK; act(S, flip(M1), A, S2 => { fits(S2, landed(S2)); speak(S2, "Folded over the mirror line, $A$ lands on $P$.") }, { wait: 0.3 }) },
      wait: 6000,
    })
  })(),
]

// ── 2. how far from the mirror line ──────────────────────────────────────

const P1 = A1[1], Q1 = goes(flip(M1), P1)
const FAR: Beat[] = [
  ask("d-count", "How far is this corner from the mirror line? Count the squares.", typing(F({ shapes: [{ id: "a", pts: A1, name: "A", ring: [1] }], mirror: { m: M1 } })), {
    answer: 2, slips: [{ v: "1", say: "That is how far it is from the $y$-axis. Count to the dashed line." }], other: "Count the squares straight across, from the ring to the dashed line.",
    walk: [{ say: "Start at the ring. Go straight across to the dashed line, and count the squares.", show: S => also(S, { arrows: [half("w0", P1, [1, 2], undefined)] }) }],
    then: S => also(S, { arrows: [half("h0", P1, [1, 2], "2")] }), wait: 3000,
  }),
  ask("d-other", "Now the same corner on $B$. How far is that one from the mirror line?", typing(F({ shapes: pair(A1, M1, { ring: 1, at: 0.3 }), mirror: { m: M1 }, arrows: [half("h0", P1, [1, 2], "2")] })), {
    answer: 2, slips: [{ v: "3", say: "That is how far it is from the $y$-axis. Count to the dashed line." }, { v: "4", say: "That is all the way from $A$ to $B$. Count from the dashed line." }], other: "Count the squares straight across, from the dashed line to the ring on $B$.",
    walk: [{ say: "Start at the dashed line. Go straight across to the ring on $B$, and count the squares.", show: S => also(S, { arrows: [half("w1", [1, 2], Q1, undefined)] }) }],
    then: S => { also(S, { arrows: [half("h1", [1, 2], Q1, "2")] }); speak(S, "$2$ again. It is the same paper folded over, so both sides are the same.") }, wait: 5200,
  }),
  watch("d-all", "It is the same for every corner.", S => {
    on(F({ shapes: pair(A1, M1), mirror: { m: M1 }, ties: [tie("t1", A1[1], M1, 0.3), tie("t0", A1[0], M1, 1.7), tie("t2", A1[2], M1, 3.1)] }))(S)
    later(S, 5.6, S2 => speak(S2, "Each corner goes straight across the mirror line, at $90^{\\circ}$ to it."))
  }, 9.6),
  playWith("d-move", "Now drag the mirror line. Watch the numbers.", on(F({
    shapes: [{ id: "a", pts: A1, name: "A" }, { id: "b", pts: img(M1, A1), flip: "a", col: PINK, name: "B" }], ties: A1.map((p, i) => ({ id: `f${i}`, a: p, b: goes(flip(M1), p), flip: true, marks: true, at: 0.4 })), mirror: { m: M1, drag: sideways(-3, 1), col: YELLOW, glow: true },
  })), {
    times: 3, next: { 1: "Drag it again. What do you notice about the two sides?" }, says: "A corner and its image are always the same distance from the mirror line.", spots: [[-1, 0], [0, 0], [-3, 0]],
  }),
  (() => {
    let over = false, asked = false
    const A: Vec[] = [[-3, -1], [-1, 1], [-3, 3]], X: PlaneX = { pts: A.map((p, i) => grab(`k${i}`, p[0], p[1], lattice(-5, 5, -4, 4), { col: YELLOW })), dragWant: { k1: "2,1" } }
    return dragPt("d-shape", "This time drag the corners of $A$. $B$ copies what you do.", S => {
      over = false; asked = false
      on(F({ shapes: [{ id: "a", pts: A, by: ["k0", "k1", "k2"], name: "A" }, { id: "b", pts: img(upright(0), A), flip: "a", col: PINK, name: "B" }], ties: A.map((p, i) => ({ id: `f${i}`, a: p, b: goes(flip(upright(0)), p), by: `k${i}`, flip: true, marks: true, at: 0.4 })), mirror: { m: upright(0), glow: true } }, X))(S)
    }, {
      free: true, minPlay: 5,
      live: (S, _pt, x) => { if (x > 0 && !over) { over = true; speak(S, "That corner crossed the mirror line, so its image crossed too.") } },
      check: (S, _x, _y, done) => { if (done && !over && !asked) { asked = true; later(S, 0.8, S2 => { if (!over) speak(S2, "Now drag a corner right across the mirror line.") }) } return null },
    })
  })(),
]

// ── 3. drawing the image ─────────────────────────────────────────────────

const A2: Vec[] = [[-1, 1], [-1, 4], [-4, 1]], M2 = upright(1)
const A3: Vec[] = [[-5, 1], [-2, 0], [-3, 3]], M3 = level(-1)
const A4: Vec[] = [[1, -3], [1, 3], [-3, -3]], M4 = upright(1)
const A5: Vec[] = [[-4, 0], [-1, 0], [-1, 4]], M5 = level(1)
const DRAW: Beat[] = [
  plot("w-one", "Now you draw it. Tap where the image of the corner with the ring goes.", on(F({ shapes: [{ id: "a", pts: A2, name: "A" }], mirror: { m: M2 } })), {
    from: A2, to: img(M2, A2), name: "B", guide: true, other: "Count from the ring to the dashed line. Go the same number of squares past it.",
    slips: [{ m: flip(upright(0)), say: "You counted from the $y$-axis. The mirror is the dashed line." }],
    each: (S, i) => { also(S, { ties: [tie(`t${i}`, A2[i], M2)] }); if (i) drop(S, `t${i - 1}`); if (i < 2) speak(S, i ? "Now tap where the last corner goes." : "Yes, $2$ squares on each side. Now tap where the next corner goes.") },
    then: foldChecks(A2, M2, "It lands on your drawing. So every corner is right."), wait: 6000,
  }),
  plot("w-own", "This mirror line goes across. Tap where the three corners of $A$ go.", on(F({ shapes: [{ id: "a", pts: A3, name: "A" }], mirror: { m: M3 } })), {
    from: A3, to: img(M3, A3), name: "B", other: "Count down from a corner to the dashed line. Then go the same number of squares below it.",
    slips: [{ m: flip(level(0)), say: "You counted from the $x$-axis. The mirror is the dashed line." }, { m: { k: "slide", v: [0, -4] }, say: "You moved every corner the same way. Count to the mirror line for each corner." }],
    walk: [{ say: "Start at this corner. How many squares is it above the dashed line?", show: S => also(S, { arrows: [half("w0", A3[0], [-5, -1], undefined)] }) }, { say: "It goes the same number of squares below the line.", show: S => also(S, { arrows: [half("w1", [-5, -1], [-5, -3], undefined, PINK)] }) }],
    then: foldChecks(A3, M3, "It lands on your drawing."), wait: 5000,
  }),
  plot("w-on", "Here two corners are on the mirror line. Where does the corner with the ring go?", on(F({ shapes: [{ id: "a", pts: A4, name: "A" }], mirror: { m: M4 } })), {
    from: A4, to: img(M4, A4), name: "B", guide: true, other: "How far is the ring from the mirror line? Go that far on the other side.",
    each: (S, i) => { if (i < 2) speak(S, i ? "That one stays too. Now tap where the last corner goes." : "It is $0$ squares from the mirror line, so it stays where it is. Now tap where the next corner goes.") },
    then: foldChecks(A4, M4, "The corners on the mirror line didn't move."), wait: 6000,
  }),
  plot("w-cross", "This mirror line cuts through the triangle. Tap where its three corners go.", on(F({ shapes: [{ id: "a", pts: A5, name: "A" }], mirror: { m: M5 } })), {
    from: A5, to: img(M5, A5), name: "B", other: "A corner above the line goes below it. A corner below the line goes above it.",
    slips: [{ m: flip(level(0)), say: "You counted from the $x$-axis. The mirror is the dashed line." }],
    walk: [{ say: "This corner is $3$ squares above the line. So it goes $3$ squares below the line.", show: S => also(S, { arrows: [half("w0", A5[2], [-1, 1], undefined)] }) }, { say: "This corner is $1$ square below the line. Which side does it go to?", show: S => also(S, { arrows: [half("w1", A5[0], [-4, 1], undefined)] }) }],
    then: foldChecks(A5, M5, "It lands on your drawing. Each corner went to the other side of the line."), wait: 6000,
  }),
]

// ── 4. the equation of a mirror line ─────────────────────────────────────

const pt = (id: string, p: Vec, side: "ne" | "nw" | "se" | "sw" | "n" | "s" | "e" | "w" = "e", at = 0.3) => dot(id, p[0], p[1], { tex: `(${nm(p[0])}, ${nm(p[1])})`, side, at })
const A6: Vec[] = [[1, 1], [4, 1], [4, 3]], M6 = upright(-1)
const line = (id: string, m: Line2, at: number): NonNullable<MovesSpec["arrows"]>[number] => { const up = m[0][0] === m[1][0]; return { id, a: up ? [m[0][0], -5] : [-6, m[0][1]], b: up ? [m[0][0], 5] : [6, m[0][1]], plain: true, dash: true, at, dur: 1 } }
const NAME: Beat[] = [
  watch("n-points", "Look at the points on this mirror line. $x$ is $3$ at every one of them.", S => {
    const X: PlaneX = { pts: [pt("p0", [3, 4], "e", 1.2), pt("p1", [3, 1], "e", 1.8), pt("p2", [3, -3], "e", 2.4)] }
    on(F({ mirror: { m: upright(3) } }, X))(S)
    later(S, 5.6, S2 => { moves(S2, { mirror: { m: upright(3), name: "x = 3", glow: true } }); speak(S2, "So its equation is $x = 3$.") })
  }, 8.6),
  (() => {
    const ls: [string, Line2][] = [["l0", upright(-2)], ["l1", level(-2)], ["l2", upright(2)], ["l3", level(2)]]
    return pickShape("n-which", "Which of these is the line $y = -2$? Tap it.", on(F({ arrows: ls.map(([id, m], i) => line(id, m, 0.4 + i * 0.3)) })), {
      from: ls.map(l => l[0]), right: "l1",
      why: { l0: "Here $x$ is $-2$ at every point. We want $y = -2$.", l2: "Here $x$ is $2$ at every point. We want $y = -2$.", l3: "This one goes through $2$ on the $y$-axis. We want $-2$." },
      then: S => { const a = S.moves!.arrows.find(q => q.id === "l1")!; a.lit = true; for (const q of S.moves!.arrows) if (q !== a) q.op = 0.35; speak(S, "$y$ is $-2$ at every point on it.") }, wait: 4200,
    })
  })(),
  hand("n-place", "The exam often gives only the equation. Drag the mirror line to $x = -1$.", on(F({ shapes: [{ id: "a", pts: A6, name: "A" }], mirror: { m: upright(3), drag: sideways(-6, 6), want: [-1, 0], col: YELLOW, glow: true } })), {
    check: (_S, m) => { if (m.k !== "flip") return null; const x = m.m[0][0]; return x === -1 ? true : x === 1 ? "That is $x = 1$. We want $x = -1$, on the left of the $y$-axis." : `That is the line $x = ${nm(x)}$. We want $x = -1$.` },
    then: S => { S.moves!.mirror!.name = "x = -1" }, wait: 2600,
  }),
  plot("n-draw", "Now reflect $A$ in it. Tap where its three corners go.", on(F({ shapes: [{ id: "a", pts: A6, name: "A" }], mirror: { m: M6, name: "x = -1" } })), {
    from: A6, to: img(M6, A6), name: "B", other: "Count from a corner to the dashed line. Go the same number of squares past it.",
    slips: [{ m: flip(upright(0)), say: "You counted from the $y$-axis. The mirror is the dashed line." }],
    walk: [{ say: "Start at this corner. Count the squares to the dashed line.", show: S => also(S, { arrows: [half("w0", A6[0], [-1, 1], undefined)] }) }, { say: "Go the same number of squares past the line, and tap there.", show: S => also(S, { arrows: [half("w1", [-1, 1], [-3, 1], undefined, PINK)] }) }],
    then: foldChecks(A6, M6, "It lands on your drawing.", "x = -1"), wait: 5000,
  }),
  pickBeat("n-axis", "The $x$-axis can be a mirror line too. What is its equation?", beside(F({ mirror: { m: level(0), glow: true } }, { pts: [pt("p0", [-4, 0], "n", 0.8), pt("p1", [3, 0], "n", 1.2)] })), {
    options: ["$x = 0$", "$y = 0$"], answer: 1, notes: { 0: "Look at the two points. Which number is $0$ in both, $x$ or $y$?" }, rightNote: "$y$ is $0$ at every point on the $x$-axis. So its equation is $y = 0$.", after: 5000,
  }),
]

// ── 5. finding the mirror line ───────────────────────────────────────────

const A7: Vec[] = [[-5, 1], [-3, 1], [-5, 3]], M7 = upright(-1)
const A8: Vec[] = [[1, 3], [4, 3], [4, 5]], M8 = level(1)
const A9: Vec[] = [[-1, -4], [1, -4], [1, -1]], M9 = upright(2)
const FIND: Beat[] = [
  hand("f-drag", "Here $B$ is the image of $A$. Drag the mirror line until $A$ lands on $B$.", on(F({
    shapes: [...pair(A7, M7), { id: "g", pts: img(upright(-4), A7), flip: "a", col: YELLOW, dash: true, at: 1.6 }], mirror: { m: upright(-4), drag: sideways(-6, 2), want: [-1, 0], col: YELLOW, glow: true, wait: 1.4 },
  })), {
    check: (_S, m) => (m.k !== "flip" ? null : m.m[0][0] === -1 ? true : m.m[0][0] < -1 ? "Not there yet. Move the mirror line closer to $B$." : "Too far. Move the mirror line closer to $A$."),
    then: S => { S.moves!.mirror!.name = "x = -1"; drop(S, "g"); also(S, { ties: [tie("t1", A7[1], M7), tie("t2", A7[2], M7, 0.9)] }); speak(S, "The mirror line is halfway between $A$ and $B$. It is $x = -1$.") }, wait: 6200,
  }),
  ask("f-apart", "Here is another one. How many squares is it from ring to ring?", typing(F({ shapes: pair(A8, M8, { ring: 1 }) })), {
    answer: 4, slips: [{ v: "2", say: "That is only half of it. Count all the way from ring to ring." }], other: "Start at the ring on $A$. Count straight down to the ring on $B$.",
    walk: [{ say: "Start at the ring on $A$, and count the squares straight down to the ring on $B$.", show: S => also(S, { arrows: [half("w0", A8[1], [4, -1], undefined)] }) }],
    then: S => also(S, { arrows: [half("h0", A8[1], [4, -1], "4")] }), wait: 3000,
  }),
  ask("f-half", "The mirror line is halfway. How many squares is it from each ring?", typing(F({ shapes: pair(A8, M8, { ring: 1 }), arrows: [half("h0", A8[1], [4, -1], "4")] })), {
    answer: 2, slips: [{ v: "4", say: "That is all the way from ring to ring. The mirror line is halfway." }], walk: [{ say: "It is $4$ squares from ring to ring. What is half of $4$?" }],
    then: S => { drop(S, "h0"); also(S, { ties: [tie("t1", A8[1], M8)] }) }, wait: 3400,
  }),
  describe("f-line", "So which kind of line is the mirror line?", beside(F({ shapes: pair(A8, M8, { ring: 1 }), ties: [tie("t1", A8[1], M8)] })), {
    from: A8, m: flip(M8), known: true, end: "It lands on $B$ exactly. So the mirror line is $y = 1$.",
  }),
  describe("f-own", "Now describe this one. What takes $A$ to $B$?", beside(F({ shapes: pair(A9, M9) })), { from: A9, m: flip(M9), end: "The word reflection and the mirror line. You need both." }),
]

// ── exam questions ───────────────────────────────────────────────────────

const G1 = field(-5, 7, -5, 6), G2 = field(-6, 6, -6, 6), G5 = field(-8, 8, -7, 7)
const quiet = (s: MShape & { at?: number }): MShape & { at?: number } => ({ ...s, col: CHALK, op: 0.55 })
const E1: Vec[] = [[-2, 4], [-1, 4], [-1, 2]], E1S: MovesSpec["shapes"] = [{ id: "a", pts: E1, name: "A" }, quiet({ id: "b", pts: [[-4, -1], [-2, -1], [-4, -2]], name: "B", at: 0.6 })]
const R = { m: upright(2), name: "R", dash: false, wait: 0.9 }
const E2: Vec[] = [[1, 2], [3, 2], [3, 3]], E2S: MovesSpec["shapes"] = [...pair(E2, upright(-1), { at: 0.6 }), quiet({ id: "c", pts: [[1, -2], [1, 0], [2, -2]], name: "C", at: 0.9 })]
const E3: Vec[] = [[-3, 2], [-3, 5], [-2, 2]], E3S: MovesSpec["shapes"] = [{ id: "a", pts: E3, name: "A" }, quiet({ id: "d", pts: [[1, -2], [4, -2], [4, -1]], name: "D", at: 0.6 })]
const E4: Vec[] = [[1, 3], [3, 3], [3, 4], [2, 4]], E4S: MovesSpec["shapes"] = [{ id: "a", pts: E4, name: "A" }, quiet({ id: "b", pts: [[3, -2], [5, -2], [5, -1], [4, -1]], name: "B", at: 0.6 })]
const E5: Vec[] = [[3, 2], [4, 2], [4, 5]], E5S: MovesSpec["shapes"] = [...pair(E5, level(-1), { at: 0.6 }), quiet({ id: "c", pts: [[-5, 4], [-2, 4], [-2, 3]], name: "C", at: 0.9 })]

const EXAM: Beat[] = [
  // w23_21 Q2(a)
  ...inQuestion("2 Triangle $A$, triangle $B$ and line $R$ are drawn on the grid.\n(a) (i) Write down the equation of line $R$.\n(ii) Draw the image of triangle $A$ after a reflection in line $R$.", [
    qIntro("x1-intro", on(G1({ shapes: E1S, mirror: R })), { say: "Here is a question from a past paper. We'll do it together.", after: 8 }),
    pickBeat("x1-i", "Start with (i). What is the equation of line $R$?", beside(G1({ shapes: E1S, mirror: { ...R, glow: true } })), {
      options: ["$y = 2$", "$x = 2$", "$y = 2x$", "$x = -2$"], answer: 1, notes: { 0: "That line goes straight across. Look at the points on $R$. Is it $x$ or $y$ that is always $2$?", 2: "That line is slanted. $R$ goes straight up.", 3: "That line is on the left of the $y$-axis. $R$ is on the right." },
      rightNote: "$x$ is $2$ at every point on $R$. So it is $x = 2$.", after: 4200,
    }),
    plot("x1-ii", "Now (ii). Tap where the corner with the ring goes.", on(G1({ shapes: E1S, mirror: R })), {
      from: E1, to: img(upright(2), E1), guide: true, other: "Count from the ring to line $R$. Go the same number of squares past it.",
      slips: [{ m: flip(upright(0)), say: "You counted from the $y$-axis. The mirror is line $R$." }],
      each: (S, i) => { also(S, { ties: [tie(`t${i}`, E1[i], upright(2))] }); if (i) drop(S, `t${i - 1}`); if (i < 2) speak(S, i ? "Now tap where the last corner goes." : "Yes, $4$ squares on each side. Now tap where the next corner goes.") },
      then: foldChecks(E1, upright(2), "It lands on your drawing. You can check like this in the exam too.", "R"), wait: 6200,
    }),
  ], { shorts: { "x1-ii": "(a) (ii) Draw the image of triangle $A$ after a reflection in line $R$." } }),
  // s21_11 Q16(a)
  ...inQuestion("16 Triangles $A$, $B$ and $C$ are drawn on the grid.\n(a) Describe fully the single transformation that maps triangle $A$ onto triangle $B$.", [
    qIntro("x2-intro", on(G2({ shapes: E2S })), { say: "We'll do this one together too.", after: 6 }),
    describe("x2-a", "First, what kind of transformation takes $A$ to $B$?", beside(G2({ shapes: E2S })), { from: E2, m: flip(upright(-1)), end: "So the answer is a reflection in the line $x = -1$." }),
  ], { short: "(a) Describe fully the single transformation that maps triangle $A$ onto triangle $B$." }),
  // w22_22 Q6(a)
  ...inQuestion("6 (a) Reflect triangle $A$ in the line $x = 1$.\nLabel the image $B$.", [
    qIntro("x3-intro", on(G2({ shapes: E3S })), { say: "Now do this one on your own.", after: 5 }),
    ...tracked("drawing a reflection", [plot("x3-a", "Tap where the three corners of $B$ go.", on(G2({ shapes: E3S })), {
      from: E3, to: img(upright(1), E3), name: "B", other: "The mirror line is $x = 1$. Count from each corner to it, and the same number past it.",
      slips: [{ m: flip(level(1)), say: "That is a reflection in $y = 1$. The line $x = 1$ goes straight up." }, { m: flip(upright(0)), say: "That is a reflection in the $y$-axis. The mirror line is $x = 1$." }, { m: flip(upright(-1)), say: "That is a reflection in $x = -1$. The mirror line is $x = 1$." }],
      walk: [{ say: "First find the mirror line. $x = 1$ goes straight up, through $1$ on the $x$-axis.", show: S => { S.moves = moves(S, { shapes: S.moves!.shapes, tap: S.moves!.tap ?? undefined, mirror: { m: upright(1), name: "x = 1" } }) } }, { say: "Count from a corner to the line, and go the same number of squares past it." }],
      then: foldChecks(E3, upright(1), "It lands on your drawing.", "x = 1"), wait: 5000,
    })]),
  ]),
  // w22_21 Q7(b)
  ...inQuestion("7 (b) Reflect shape $A$ in the $x$-axis.", [
    qIntro("x4-intro", on(G2({ shapes: E4S })), { say: "Do this one on your own too.", after: 5 }),
    ...tracked("drawing a reflection", [plot("x4-b", "Tap where the four corners of the image go.", on(G2({ shapes: E4S })), {
      from: E4, to: img(level(0), E4), other: "The $x$-axis goes across. Count from each corner down to it, and the same number below it.",
      slips: [{ m: flip(upright(0)), say: "That is a reflection in the $y$-axis. The question says the $x$-axis." }],
      walk: [{ say: "The mirror line is the $x$-axis. It is the one that goes across.", show: S => { moves(S, { shapes: S.moves!.shapes, mirror: { m: level(0), glow: true } }) } }, { say: "This corner is $3$ squares above it. So where does it go?", show: S => also(S, { arrows: [half("w0", E4[0], [1, 0], undefined)] }) }],
      then: foldChecks(E4, level(0), "It lands on your drawing."), wait: 5000,
    })]),
  ]),
  // s20_22 Q11(a)
  ...inQuestion("11 (a) Describe fully the single transformation that maps triangle $A$ onto triangle $B$.", [
    qIntro("x5-intro", on(G5({ shapes: E5S })), { say: "Last one. Do it on your own.", after: 5 }),
    ...tracked("describing a reflection", [describe("x5-a", "What takes $A$ to $B$?", beside(G5({ shapes: E5S })), { from: E5, m: flip(level(-1)), end: "Yes. A reflection in the line $y = -1$." })]),
  ]),
]

// ── the check ────────────────────────────────────────────────────────────

const C1: Vec[] = [[1, 1], [4, 1], [1, 3]], C1L: Vec[] = [[-4, -1], [-2, 2], [-4, 2]], C2: Vec[] = [[0, 1], [2, 1], [2, 4]], C2L: Vec[] = [[-3, 3], [1, 3], [-3, 5]]
const other = (of: string) => `Find the line $${of}$ first. Count from each corner to it, and the same number past it.`
/** A point reflected in a line that is only named: the line is drawn, then the point goes over it. */
const over = (id: string, text: string, p: Vec, m: Line2, slip: (x: number, y: number) => string | undefined) => {
  const q = goes(flip(m), p), name = mirrorTex(m)
  return askCoord(id, text, typing(F({}, { pts: [dot("p", p[0], p[1], { tex: `(${nm(p[0])}, ${nm(p[1])})`, side: p[0] > 0 ? "ne" : "nw", at: 0.3 })] })), {
    x: q[0], y: q[1], slip, walk: [{ say: `First find the line $${name}$.`, show: S => { moves(S, { mirror: { m, name } }) } }, { say: "Count from the point to the line, and go the same number of squares past it." }],
    then: S => { F({ mirror: { m, name, wait: 0 }, ties: [tie("t0", p, m, 0.8)] }, { pts: [dot("p", p[0], p[1], { tex: `(${nm(p[0])}, ${nm(p[1])})`, side: p[0] > 0 ? "ne" : "nw" }), dot("q", q[0], q[1], { tex: `(${nm(q[0])}, ${nm(q[1])})`, side: q[1] < p[1] ? "sw" : "nw", col: PINK, at: 2 })] })(S) }, wait: 4200,
  })
}
const CHECK = checkUp("c", [
  pictured("drawing a reflection", ["Triangle $A$ is reflected in the line $y = -1$.", plot("c1", "Tap the three corners of the image.", on(F({ shapes: [{ id: "a", pts: C1, name: "A" }] })), {
    from: C1, to: img(level(-1), C1), name: "B", other: other("y = -1"), slips: [{ m: flip(level(0)), say: "That is a reflection in the $x$-axis. The mirror line is $y = -1$." }, { m: flip(upright(-1)), say: "That is a reflection in $x = -1$. The line $y = -1$ goes across." }],
    walk: [{ say: "First find the mirror line. $y = -1$ goes across, through $-1$ on the $y$-axis.", show: S => { moves(S, { shapes: S.moves!.shapes, mirror: { m: level(-1), name: "y = -1" } }) } }], then: foldChecks(C1, level(-1), "It lands on your drawing.", "y = -1"), wait: 4600,
  })], ["Triangle $A$ is reflected in the line $x = 1$.", plot("c1-like", "One more. Tap the three corners of the image.", on(F({ shapes: [{ id: "a", pts: C1L, name: "A" }] })), {
    from: C1L, to: img(upright(1), C1L), name: "B", other: other("x = 1"), slips: [{ m: flip(upright(0)), say: "That is a reflection in the $y$-axis. The mirror line is $x = 1$." }, { m: flip(level(1)), say: "That is a reflection in $y = 1$. The line $x = 1$ goes straight up." }],
    walk: [{ say: "First find the mirror line. $x = 1$ goes straight up, through $1$ on the $x$-axis.", show: S => { moves(S, { shapes: S.moves!.shapes, mirror: { m: upright(1), name: "x = 1" } }) } }], then: foldChecks(C1L, upright(1), "It lands on your drawing.", "x = 1"), wait: 4600,
  })]),
  pictured("describing a reflection", ["Triangle $A$ is mapped onto triangle $B$.", describe("c2", "Describe the transformation.", beside(F({ shapes: pair(C2, upright(-2)) })), { from: C2, m: flip(upright(-2)), wait: 3400, end: "Yes. A reflection in the line $x = -2$." })],
    ["Triangle $A$ is mapped onto triangle $B$.", describe("c2-like", "One more. Describe the transformation.", beside(F({ shapes: pair(C2L, level(2)) })), { from: C2L, m: flip(level(2)), wait: 3400, end: "Yes. A reflection in the line $y = 2$." })]),
  pictured("reflecting a point", ["The point $(4, 1)$ is reflected in the line $x = -1$.", over("c3", "Find the coordinates of its image.", [4, 1], upright(-1), (x, y) => (x === -4 && y === 1 ? "That is a reflection in the $y$-axis. The mirror line is $x = -1$." : x === 4 && y === -3 ? "That is a reflection in $y = -1$. The line $x = -1$ goes straight up." : x === -1 ? "That point is on the mirror line. Go the same distance past it." : undefined))],
    ["The point $(-3, 5)$ is reflected in the line $y = 2$.", over("c3-like", "One more. Find the coordinates of its image.", [-3, 5], level(2), (x, y) => (x === -3 && y === -5 ? "That is a reflection in the $x$-axis. The mirror line is $y = 2$." : x === 7 && y === 5 ? "That is a reflection in $x = 2$. The line $y = 2$ goes across." : y === 2 ? "That point is on the mirror line. Go the same distance past it." : undefined))]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a reflection folds a shape over a mirror line.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "A corner and its image are the same distance from the mirror line.",
          "A corner that is on the mirror line stays where it is.",
          "$x = 3$ goes straight up. $y = 3$ goes straight across.",
          "To find the mirror line, look halfway between a corner and its image.",
          "To describe a reflection, write the word reflection and the equation of the mirror line.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...FOLD, ...FAR, ...DRAW, ...NAME, ...FIND, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["r-fold", "Folding over a line"],
  ["d-count", "How far from the mirror line"],
  ["w-one", "Drawing the image"],
  ["n-points", "The equation of a mirror line"],
  ["f-drag", "Finding the mirror line"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
