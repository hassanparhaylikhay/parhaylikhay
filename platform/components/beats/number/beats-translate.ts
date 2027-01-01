/**
 * Translations (7.1, the first lesson of Unit 7), on the coordinate plane with
 * a sheet of tracing paper.
 *
 * The student traces a triangle and slides the paper about. Nothing turns and
 * nothing grows, and that is what a translation is. Then they fit it onto
 * another triangle and count how far one corner went, and that count is the
 * column vector. A vector they type is what the paper does, so a wrong one
 * lands in the wrong place in front of them. Drawing an image is the same thing
 * from the other end: each corner goes the way the vector says.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * w25_12 Q11(a) → translation (−5, −4); w24_12 Q16(a) → (1,−3), (5,−3), (5,−2),
 * (2,−2), (2,−1), (1,−1); w22_21 Q7(a) → translation (2, −5); w24_11 Q9(b) →
 * (−2,3), (−1,3), (−2,5); s17_11 Q22(b) → (−1, 4).
 *
 * Colours: the shape we start from is blue, its image is pink, the paper in the
 * hand is yellow. In a vector the run is blue and the rise is pink.
 */

import { applyParts } from "../chapter"
import { atom, op, row } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, CHALK, PINK, YELLOW, resetBeat } from "./scene"
import { type Beat, askBoxes, inQuestion, look, multiBox, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { type PlaneX, askCoord, dot, nm, plane } from "./coord-kit"
import { type MovesSpec, allGo, also, askVec, beside, colV, field, fits, fitsOn, goBack, hand, heldVec, landed, later, moves, on, perform, pickShape, playWith, plot, plus, putAway, speak, tapSpots, typing, vecNode } from "./moves-kit"
import { act, describe, written } from "./describe"

const slide = (x: number, y: number) => ({ k: "slide" as const, v: [x, y] as Vec })
const F = field(-6, 6, -5, 5)
/** A shape and where it lands, with the paper on the first one when `paper`. */
const pair = (A: Vec[], v: Vec, o: { a?: string; b?: string; paper?: boolean; ring?: number; dash?: boolean } = {}): MovesSpec => ({
  shapes: [{ id: "a", pts: A, name: o.a ?? "A", ring: o.ring === undefined ? undefined : [o.ring] }, { id: "b", pts: allGo(slide(v[0], v[1]), A), col: PINK, name: o.b ?? "B", at: 0.9, dash: o.dash, ring: o.ring === undefined ? undefined : [o.ring] }],
  tool: o.paper ? { k: "slide", pts: A, open: false, at: 1.8, step: 0 } : undefined,
})
/** The step a corner makes, drawn: across in blue, then up or down in pink, with its numbers. */
const step = (id: string, p: Vec, v: Vec, at = 0): NonNullable<MovesSpec["arrows"]> => [
  ...(v[0] ? [{ id: `${id}x`, a: p, b: [p[0] + v[0], p[1]] as Vec, col: BLUE, tex: String(Math.abs(v[0])), side: (v[0] * v[1] > 0 || !v[1] ? -1 : 1) as 1 | -1, at, dur: 1 }] : []),
  ...(v[1] ? [{ id: `${id}y`, a: [p[0] + v[0], p[1]] as Vec, b: [p[0] + v[0], p[1] + v[1]] as Vec, col: PINK, tex: String(Math.abs(v[1])), side: (v[0] * v[1] > 0 ? -1 : 1) as 1 | -1, at: at + (v[0] ? 0.9 : 0), dur: 1 }] : []),
]

// ── 1. sliding ───────────────────────────────────────────────────────────

const A1: Vec[] = [[-4, -3], [-1, -3], [-4, -1]], B1: Vec = [5, 4]
const SLIDE: Beat[] = [
  watch("s-trace", "Here is triangle $A$. Let's put tracing paper over it and draw it.", S => {
    on(F({ shapes: [{ id: "a", pts: A1, name: "A" }] }))(S)
    later(S, 2.6, S2 => moves(S2, { shapes: [{ id: "a", pts: A1, name: "A" }], tool: { k: "slide", pts: A1, open: false, trace: true } }))
    later(S, 6, S2 => speak(S2, "You can use tracing paper in the exam too."))
  }, 8.8),
  playWith("s-play", "Drag the paper and slide it around.", on(F({ shapes: [{ id: "a", pts: A1, name: "A" }], tool: { k: "slide", pts: A1 } })), {
    times: 3, next: { 1: "Slide it somewhere else.", 2: "Slide it once more." }, says: "Look at the triangle on the paper. It hasn't turned, and it is still the same size.",
  }),
  watch("s-name", "When a shape slides like this, it is called a *translation*.", S => {
    on(F({ shapes: [{ id: "a", pts: A1, name: "A" }], tool: { k: "slide", pts: A1, open: false, v: [0, 0], trail: true } }))(S)
    perform(S, { v: B1 }, 2, S2 => {
      also(S2, { shapes: [{ id: "b", pts: landed(S2), col: PINK, name: "B", print: true }] })
      later(S2, 0.8, S3 => putAway(S3, "tool"))
      later(S2, 1.4, S3 => { also(S3, { shapes: [{ id: "b", pts: allGo(slide(...B1), A1), col: PINK, name: "B", print: true, lit: true }] }); speak(S3, "$B$ is where it ended up. We call $B$ the *image* of $A$.") })
    }, 1.6)
  }, 9),
  watch("s-maps", "In the exam you will read “*maps* $A$ onto $B$”. It just means it takes $A$ to $B$.", S => {
    on(F({ ...pair(A1, B1), tool: { k: "slide", pts: A1, open: false, trail: true, at: 0.8 } }))(S)
    perform(S, { v: B1 }, 2, S2 => fits(S2, landed(S2)), 2)
  }, 7),
  (() => {
    const A: Vec[] = [[-2, 1], [0, 1], [-2, 4]], shapes: MovesSpec["shapes"] = [
      { id: "a", pts: A, name: "A" },
      { id: "p", pts: allGo(slide(4, -5), A), col: CHALK, name: "P", at: 0.8 }, { id: "q", pts: [[6, 1], [4, 1], [6, 4]], col: CHALK, name: "Q", at: 1.1 },
      { id: "r", pts: [[-2, -2], [-2, -4], [1, -2]], col: CHALK, name: "R", at: 1.4 }, { id: "s", pts: [[-6, -5], [-3, -5], [-6, -0.5]], col: CHALK, name: "S", at: 1.7 },
    ]
    const to: Record<string, Vec> = { q: [6, 0], r: [0, -5], s: [-4, -6] }
    return pickShape("s-which", "Only one of these is a translation of $A$. Which one? Tap it.", on(F({ shapes })), {
      from: ["p", "q", "r", "s"], right: "p",
      why: { q: "It doesn't fit. $Q$ faces the other way, so it was flipped over.", r: "It doesn't fit. $R$ has been turned.", s: "It doesn't fit. $S$ is bigger than $A$." },
      show: (S, id) => act(S, slide(...to[id]), A, S2 => later(S2, 2.4, S3 => goBack(S3, 0.8, S4 => putAway(S4, "tool"))), { dur: 1.5, trail: false, wait: 0.2 }),
      then: S => { S.moves!.shapes.find(q => q.id === "p")!.col = PINK; act(S, slide(4, -5), A, S2 => { fits(S2, landed(S2)); speak(S2, "$A$ fits on $P$ just by sliding. So $P$ is a translation of $A$.") }, { trail: false, wait: 0.3 }) },
      wait: 6400,
    })
  })(),
]

// ── 2. how far ───────────────────────────────────────────────────────────

const A2: Vec[] = [[-5, -4], [-3, -4], [-5, -1]], V2: Vec = [6, 5], AT2 = allGo(slide(...V2), A2)
const A3: Vec[] = [[1, 2], [4, 2], [1, 4]]
/** The vector the paper has made so far, written as it slides. */
const liveVec = (S: Scene) => heldVec(S)
const FAR: Beat[] = [
  hand("v-fit", "Now slide triangle $A$ until it fits on $B$.", on(F({ ...pair(A2, V2, { dash: true }), tool: { k: "slide", pts: A2, want: V2, at: 1.6 } })), {
    check: fitsOn(AT2, (_S, m) => (m.k === "slide" && (m.v[0] || m.v[1]) ? "Not quite. All three corners should sit on the corners of $B$." : null)),
    wait: 2600,
  }),
  askBoxes("v-count", "How far did this corner go? Count the squares.", typing(F(pair(A2, V2, { ring: 0 }))), {
    n: 2, shape: "split", typed: "6\n5", answer: 6,
    check: (_S, [a, b]) => (a === 6 && b === 5 ? { v: "right" } : a === 5 && b === 6 ? { v: "wrong", say: "Those are the right numbers, the other way round." } : a === 4 ? { v: "wrong", say: "That is the gap between the triangles. Count from one ring to the other ring." } : { v: "wrong", say: a === 6 ? "$6$ right is correct. Now count how many squares up." : b === 5 ? "$5$ up is correct. Now count how many squares to the right." : "Start at the ring on $A$. Count to the right, then up to the ring on $B$." }),
    form: S => row([multiBox(S, 0), atom("rt", "\\text{ right}", { col: BLUE }), atom("cm", ",\\;\\;"), multiBox(S, 1), atom("up", "\\text{ up}", { col: PINK })]),
    walk: [
      { say: "Start at the ring on $A$. Count the squares to the right until you are under the ring on $B$.", show: S => also(S, { arrows: [{ id: "wx", a: A2[0], b: [A2[0][0] + 6, A2[0][1]], col: BLUE }] }) },
      { say: "Now count the squares up to the ring on $B$.", show: S => also(S, { arrows: [{ id: "wx", a: A2[0], b: [A2[0][0] + 6, A2[0][1]], col: BLUE }, { id: "wy", a: [A2[0][0] + 6, A2[0][1]], b: AT2[0], col: PINK }] }) },
    ],
    then: S => { moves(S, { ...pair(A2, V2, { ring: 0 }), arrows: step("s", A2[0], V2) }); speak(S, "This corner went $6$ right and $5$ up.") }, wait: 4600,
  }),
  tapSpots("v-all", "Did the other corners go the same way? Tap the other two corners of $A$.", on(F({ ...pair(A2, V2), arrows: step("s0", A2[0], V2) })), {
    spots: [A2[1], A2[2]], why: () => "Tap a corner of triangle $A$.",
    each: (S, i) => { const M = S.moves!; moves(S, { shapes: M.shapes, arrows: step(`s${i + 1}`, A2[i + 1], V2) }) },
    then: S => speak(S, "Every corner goes $6$ right and $5$ up. So you only have to count from one corner."), rest: 2.6, wait: 5200,
  }),
  watch("v-write", "We write how far it goes as a *column vector*.", S => {
    beside(F({ ...pair(A2, V2), arrows: step("s0", A2[0], V2) }))(S)
    let k = 0
    S.eqFn = () => vecNode("v", 6, 5, { xp: k === 1, yp: k === 2 })
    const light = (S2: Scene, i: number) => { k = i; moves(S2, { ...pair(A2, V2), arrows: step("s0", A2[0], V2).map((a, j) => ({ ...a, lit: j === i - 1 })) }) }
    later(S, 3.4, S2 => { light(S2, 1); speak(S2, "The top number is how far it goes across. $6$ to the right.") })
    later(S, 7.4, S2 => { light(S2, 2); speak(S2, "The bottom number is how far it goes up. That is $5$.") })
    later(S, 10.6, S2 => light(S2, 0))
  }, 11.4),
  hand("v-left", "Now slide this one $4$ to the left and $3$ down. Watch the vector change.", S => {
    beside(F({ shapes: [{ id: "a", pts: A3, name: "A" }], tool: { k: "slide", pts: A3, step: 0, want: [-4, -3] } }))(S)
    S.eqFn = liveVec
  }, {
    check: (_S, m) => {
      if (m.k !== "slide" || (!m.v[0] && !m.v[1])) return null
      const [x, y] = m.v
      return x === -4 && y === -3 ? true : x === 4 ? "That is $4$ to the right. Go to the left." : x !== -4 ? `It has gone $${Math.abs(x)}$ ${x < 0 ? "left" : "right"}. We want $4$ left.` : y > 0 ? "It has gone up. We want $3$ down." : `It has gone $${Math.abs(y)}$ down. We want $3$ down.`
    },
    then: S => speak(S, "Left makes the top number negative. Down makes the bottom number negative."), wait: 6000,
  }),
  askVec("v-one", "Which vector takes $A$ to $B$? The paper will do what you write.", typing(F(pair([[-4, 3], [-2, 3], [-4, 4]], [6, -5], { paper: true }))), {
    v: [6, -5], act: true, slips: [{ v: [4, -5], say: "$4$ is the gap between the triangles. Count from a corner to the same corner." }, { v: [4, -4], say: "That is the gap between the triangles. Count from a corner to the same corner." }, { v: [8, -5], say: "Those are two different corners. Count from a corner to the same corner." }],
    walk: [{ say: "Pick a corner of $A$ and find the same corner of $B$.", show: S => also(S, { shapes: pair([[-4, 3], [-2, 3], [-4, 4]], [6, -5], { ring: 0 }).shapes }) }, { say: "Count across first. Right is positive and left is negative.", show: S => also(S, { arrows: [{ id: "wx", a: [-4, 3], b: [2, 3], col: BLUE }] }) }, { say: "Then count up or down. Down is negative.", show: S => also(S, { arrows: [{ id: "wy", a: [2, 3], b: [2, -2], col: PINK }] }) }],
    then: S => later(S, 1.8, S2 => speak(S2, "$6$ to the right and $5$ down. It fits.")), wait: 5000,
  }),
  askVec("v-two", "Now this one. Which vector takes $A$ to $B$?", typing(F(pair([[1, -4], [4, -4], [4, -3], [2, -2]], [-6, 5], { paper: true }))), {
    v: [-6, 5], act: true, slips: [{ v: [-3, 5], say: "That is the gap between the shapes. Count from a corner to the same corner." }, { v: [-9, 5], say: "Those are two different corners. Count from a corner to the same corner." }],
    walk: [{ say: "Pick a corner of $A$ and find the same corner of $B$.", show: S => also(S, { shapes: pair([[1, -4], [4, -4], [4, -3], [2, -2]], [-6, 5], { ring: 0 }).shapes }) }, { say: "Count across first. This time it goes to the left.", show: S => also(S, { arrows: [{ id: "wx", a: [1, -4], b: [-5, -4], col: BLUE }] }) }, { say: "Then count how far up it goes.", show: S => also(S, { arrows: [{ id: "wy", a: [-5, -4], b: [-5, 1], col: PINK }] }) }],
    wait: 3600,
  }),
  askVec("v-zero", "Here is another one. Which vector takes $A$ to $B$?", typing(F(pair([[2, 1], [5, 1], [5, 3]], [-7, 0], { paper: true }))), {
    v: [-7, 0], act: true, slips: [{ v: [-4, 0], say: "That is the gap between the triangles. Count from a corner to the same corner." }],
    walk: [{ say: "Count across from a corner of $A$ to the same corner of $B$.", show: S => also(S, { arrows: [{ id: "wx", a: [2, 1], b: [-5, 1], col: BLUE }] }) }, { say: "It doesn't go up or down at all. Which number says that?" }],
    then: S => later(S, 1.8, S2 => speak(S2, "It doesn't go up or down, so the bottom number is $0$.")), wait: 5400,
  }),
  askVec("v-back", `The vector $${colV(3, -4)}$ takes $A$ to $B$. Which vector takes $B$ back to $A$?`, typing(F({
    shapes: [{ id: "a", pts: [[-2, 1], [0, 1], [0, 4]], name: "A" }, { id: "b", pts: [[1, -3], [3, -3], [3, 0]], col: PINK, name: "B", at: 0.6 }], arrows: [{ id: "go", a: [-2, 1], b: [1, -3], at: 1.4 }], tool: { k: "slide", pts: [[1, -3], [3, -3], [3, 0]], open: false, at: 2.4, step: 0 },
  })), {
    v: [-3, 4], act: true, slips: [{ v: [3, -4], say: "That goes further away. We want to go from $B$ back to $A$." }],
    walk: [{ say: "Start at a corner of $B$ this time. Which way do you go across to get to $A$?" }, { say: "Now do you go up or down?" }],
    then: S => later(S, 1.8, S2 => speak(S2, "To go back, change both signs.")), wait: 5000,
  }),
]

// ── 3. drawing the image ─────────────────────────────────────────────────

const A4: Vec[] = [[1, -3], [4, -3], [4, -1]], A5: Vec[] = [[-5, 1], [-3, 1], [-3, 3], [-5, 4]]
/** Once it is drawn, the paper slides over it: it fits. */
const paperChecks = (A: Vec[], v: Vec, text: string) => (S: Scene) => { speak(S, "Let's check it with the tracing paper."); act(S, slide(...v), A, S2 => { fits(S2, landed(S2)); speak(S2, text) }, { trail: true, wait: 0.8 }) }
/** The point and the vector, then x: 3 + (−5) = −2, then y: −2 + 4 = 2, a line at a time. */
const adding = (p: Vec, v: Vec, k: number) => {
  const one = (i: string, a: number, b: number, col: string) => row([atom(`${i}l`, plus(a, b), { col }), op(`${i}e`, "="), atom(`${i}r`, nm(a + b), { col })])
  return written([
    row([atom("ap0", "("), atom("apx", nm(p[0]), { col: BLUE, pulse: k === 1 }), atom("apc", ",\\;"), atom("apy", nm(p[1]), { col: PINK, pulse: k === 2 }), atom("ap1", ")\\;\\;"), vecNode("av", v[0], v[1], { xp: k === 1, yp: k === 2 })], 0.06),
    ...(k > 0 ? [one("ax", p[0], v[0], BLUE)] : []), ...(k > 1 ? [one("ay", p[1], v[1], PINK)] : []),
  ])
}
const wide = plane(-15, 15, -10, 10, 5)
const pt = (id: string, p: Vec, tex: string, col = CHALK, at = 0.3, side: "ne" | "nw" | "se" | "sw" = "ne") => dot(id, p[0], p[1], { tex, col, at, side })
const DRAW: Beat[] = [
  pickBeat("d-read", `Now you draw the image. First, which way does the vector $${colV(-5, 4)}$ go?`, beside(F({ shapes: [{ id: "a", pts: A4, name: "A" }] })), {
    options: ["$5$ right, $4$ up", "$5$ left, $4$ up", "$4$ left, $5$ up", "$5$ left, $4$ down"], answer: 1,
    notes: { 0: "The $5$ is negative. Which way is that?", 2: "The top number is across. Which number is on the top?", 3: "The $4$ is positive. Which way is that?" }, after: 1800,
  }),
  plot("d-one", `Translate $A$ by $${colV(-5, 4)}$. Tap where the corner with the ring goes.`, on(F({ shapes: [{ id: "a", pts: A4, name: "A" }] })), {
    from: A4, to: allGo(slide(-5, 4), A4), name: "B", guide: true, other: "Start at the ring. Go $5$ left, then $4$ up.",
    slips: [{ m: slide(5, 4), say: "That is $5$ to the right. The $5$ is negative, so go left." }, { m: slide(-4, 5), say: "You went $4$ left and $5$ up. The top number is the one across." }, { m: slide(-5, 0), say: "That is $5$ left. Now go $4$ up from there." }],
    each: (S, i) => { if (i < 2) { also(S, { arrows: step(`e${i}`, A4[i], [-5, 4]) }); if (i) S.moves!.arrows = S.moves!.arrows.filter(a => !a.id.startsWith("e0")); speak(S, i ? "Now tap where the last corner goes." : "Yes. Now the next corner goes the same way. Tap where it lands.") } else S.moves!.arrows = [] },
    then: paperChecks(A4, [-5, 4], "The paper fits on it. So every corner is in the right place."), wait: 6400,
  }),
  plot("d-own", `Now translate $C$ by $${colV(6, -4)}$. Tap where its four corners go.`, on(F({ shapes: [{ id: "a", pts: A5, name: "C" }] })), {
    from: A5, to: allGo(slide(6, -4), A5), name: "D", other: "Take each corner $6$ to the right and $4$ down.", slips: [{ m: slide(4, -6), say: "The top number is how far across. Go $6$ right and $4$ down." }],
    walk: [{ say: "Start with one corner of $C$. Go $6$ to the right.", show: S => also(S, { arrows: [{ id: "wx", a: A5[0], b: [1, 1], col: BLUE }] }) }, { say: "Then go $4$ down, and tap there. Do the same for the other corners.", show: S => also(S, { arrows: [{ id: "wy", a: [1, 1], b: [1, -3], col: PINK }] }) }],
    then: paperChecks(A5, [6, -4], "The paper fits on your drawing."), wait: 5000,
  }),
  askCoord("d-point", `Translate the point $P$ by $${colV(-5, 4)}$. Where does it go?`, typing(S => { F({}, { pts: [pt("p", [3, -2], "P")] })(S) }), {
    x: -2, y: 2, walk: [{ say: "Start at $P$ and go $5$ to the left.", show: S => also(S, { arrows: [{ id: "wx", a: [3, -2], b: [-2, -2], col: BLUE }] }) }, { say: "Then go $4$ up. Read the coordinates there.", show: S => also(S, { arrows: [{ id: "wy", a: [-2, -2], b: [-2, 2], col: PINK }] }) }],
    slip: (x, y) => (x === 3 && y === -2 ? "That is where $P$ is now. Where does it go?" : x === 8 && y === 2 ? "That is $5$ to the right. The $5$ is negative, so go left." : x === -2 && y === -6 ? "That is $4$ down. The $4$ is positive, so go up." : x === -5 && y === 4 ? "Those are the numbers in the vector. Start from $P$ and go that far." : undefined),
    then: S => { F({ arrows: step("s", [3, -2], [-5, 4]) }, { pts: [pt("p", [3, -2], "P"), pt("q", [-2, 2], "(-2, 2)", PINK, 1.9, "nw")] })(S) }, wait: 4400,
  }),
  watch("d-add", "You can also do it without counting. Just add the numbers.", S => {
    beside(F({ arrows: step("s", [3, -2], [-5, 4]).map(a => ({ ...a, at: 0 })) }, { pts: [pt("p", [3, -2], "(3, -2)", CHALK, 0, "se"), pt("q", [-2, 2], "(-2, 2)", PINK, 0, "nw")] }))(S)
    let k = 0
    S.eqFn = () => adding([3, -2], [-5, 4], k)
    later(S, 3, S2 => { k = 1; speak(S2, "Add the top number to $x$. $3 + (-5) = -2$.") })
    later(S, 7, S2 => { k = 2; speak(S2, "Add the bottom number to $y$. $-2 + 4 = 2$.") })
    later(S, 10.4, () => { k = 3 })
  }, 11),
  askCoord("d-nogrid", `Translate $Q(12, -7)$ by $${colV(-20, 15)}$. Where does it go?`, typing(S => { wide({ pts: [pt("p", [12, -7], "Q")] })(S); moves(S, {}) }), {
    x: -8, y: 8, walk: [{ say: "Add the top number to $x$. What is $12 + (-20)$?" }, { say: "Add the bottom number to $y$. What is $-7 + 15$?" }],
    slip: (x, y) => (x === 32 ? "You added $20$. The top number is $-20$, so it gets smaller." : x === -8 && y === -22 ? "The bottom number is positive, so add it. $-7 + 15$." : x === 8 && y === 8 ? "$12 - 20$ goes below zero." : x === 8 ? "$12 - 20$ goes below zero." : undefined),
    then: S => { wide({ pts: [pt("p", [12, -7], "Q"), pt("q", [-8, 8], "(-8, 8)", PINK, 1.2, "nw")] })(S); moves(S, { arrows: [{ id: "go", a: [12, -7], b: [-8, 8], at: 0.1 }] }) }, wait: 3800,
  }),
  askVec("d-find", "A translation takes $P(-3, 1)$ to $Q(4, -2)$. What is the vector?", typing(F({}, { pts: [pt("p", [-3, 1], "P", CHALK, 0.3, "nw"), pt("q", [4, -2], "Q", PINK, 0.8, "se")] })), {
    v: [7, -3], slips: [{ v: [1, -1], say: "You added the coordinates. How far is it from $P$ to $Q$?" }, { v: [1, -3], say: "From $-3$ to $4$ is more than $1$. Count across from $P$." }, { v: [7, -1], say: "From $1$ down to $-2$ is more than $1$. Count again." }],
    walk: [{ say: "Start at $P$. How far across is it to $Q$?", show: S => also(S, { arrows: [{ id: "wx", a: [-3, 1], b: [4, 1], col: BLUE }] }) }, { say: "Then how far down?", show: S => also(S, { arrows: [{ id: "wy", a: [4, 1], b: [4, -2], col: PINK }] }) }],
    then: S => moves(S, { arrows: step("s", [-3, 1], [7, -3]) }), wait: 3800,
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

const G1 = field(-5, 5, -5, 5), G2 = field(-6, 8, -5, 8), G3 = field(-6, 6, -6, 6), G5 = field(-5, 7, -2, 6)
const E1: Vec[] = [[1, 2], [1, 3], [2, 3], [3, 2]]
const E2: Vec[] = [[-2, 2], [2, 2], [2, 3], [-1, 3], [-1, 4], [-2, 4]], E2B: Vec[] = [[5, 3], [6, 3], [6, 6], [7, 6], [7, 7], [5, 7]]
const E3: Vec[] = [[1, 3], [3, 3], [3, 4], [2, 4]]
const E4: Vec[] = [[1, 1], [2, 1], [1, 3]], E4B: Vec[] = [[-3, 1], [-3, -5], [0, -5]]
const two = (A: Vec[], B: Vec[]): MovesSpec["shapes"] => [{ id: "a", pts: A, name: "A" }, { id: "b", pts: B, col: PINK, name: "B", at: 0.8 }]
const e2 = two(E2, E2B)!.map(s => (s.id === "b" ? { ...s, col: CHALK, op: 0.55 } : s)), e4 = two(E4, E4B)!.map(s => (s.id === "b" ? { ...s, col: CHALK, op: 0.55 } : s))
const AB: PlaneX = { pts: [pt("p", [2, 3], "A", BLUE, 0.2, "nw"), pt("q", [5, 4], "B", BLUE, 0.4)], lines: [{ id: "ab", pts: [[2, 3], [5, 4]], col: BLUE, at: 0.5, dur: 1 }] }

const EXAM: Beat[] = [
  // w25_12 Q11(a)
  ...inQuestion("11 Shape $A$ and shape $B$ are drawn on the grid.\n(a) Describe fully the single transformation that maps shape $A$ onto shape $B$.", [
    qIntro("x1-intro", on(G1({ shapes: two(E1, allGo(slide(-5, -4), E1)) })), { say: "Here is a question from a past paper. We'll do it together.", after: 7 }),
    describe("x1-a", "First, what kind of transformation takes $A$ to $B$?", beside(G1({ shapes: two(E1, allGo(slide(-5, -4), E1)) })), {
      from: E1, m: slide(-5, -4), end: "So the answer is the word translation and the vector. You need both.",
    }),
  ], { short: "(a) Describe fully the single transformation that maps shape $A$ onto shape $B$." }),
  // w24_12 Q16(a)
  ...inQuestion(`16 (a) Draw the image of shape $A$ after a translation by vector $${colV(3, -5, true)}$.`, [
    qIntro("x2-intro", on(G2({ shapes: e2 })), { say: "This one asks you to draw. We'll do it together too.", after: 6 }),
    plot("x2-a", "Start with the corner that has the ring. Tap where it goes.", on(G2({ shapes: e2 })), {
      from: E2, to: allGo(slide(3, -5), E2), guide: true, other: "From the ring, go $3$ to the right and $5$ down.",
      slips: [{ m: slide(-5, 3), say: "The top number is across. Go $3$ right, then $5$ down." }, { m: slide(3, 0), say: "That is $3$ right. Now go $5$ down from there." }],
      each: (S, i) => { if (i === 0) { also(S, { arrows: step("e0", E2[0], [3, -5]) }); speak(S, "Good. Now tap the next one. You can count again, or copy the side from $A$.") } else { S.moves!.arrows = []; if (i < 5) speak(S, i === 4 ? "Now tap where the last corner goes." : "Now tap where the next corner goes.") } },
      then: paperChecks(E2, [3, -5], "The paper fits on it. Always check your drawing like this."), wait: 6000,
    }),
  ]),
  // w22_21 Q7(a)
  ...inQuestion("7 (a) Describe fully the single transformation that maps shape $A$ onto shape $B$.", [
    qIntro("x3-intro", on(G3({ shapes: two(E3, allGo(slide(2, -5), E3)) })), { say: "Now do this one on your own.", after: 5 }),
    ...tracked("describing a translation", [describe("x3-a", "What takes $A$ to $B$?", beside(G3({ shapes: two(E3, allGo(slide(2, -5), E3)) })), { from: E3, m: slide(2, -5), end: "Yes. The word translation and the vector." })]),
  ]),
  // w24_11 Q9(b)
  ...inQuestion(`9 The grid shows triangle $A$ and triangle $B$.\n(b) Triangle $A$ is mapped onto triangle $C$ by the translation $${colV(-3, 2, true)}$.\nDraw triangle $C$.`, [
    qIntro("x4-intro", on(G3({ shapes: e4 })), { say: "Do this one on your own too.", after: 6 }),
    ...tracked("drawing an image", [plot("x4-b", "Tap where the three corners of triangle $C$ go.", on(G3({ shapes: e4 })), {
      from: E4, to: allGo(slide(-3, 2), E4), name: "C", other: "Take each corner of $A$ $3$ to the left and $2$ up.", slips: [{ m: slide(3, 2), say: "That is $3$ to the right. The $3$ is negative." }, { m: slide(2, -3), say: "The top number is across. Go $3$ left and $2$ up." }, { m: slide(-3, -2), say: "That is $2$ down. The $2$ is positive." }, { m: allGo(slide(-3, 2), E4B), say: "You moved triangle $B$. The question says triangle $A$." }],
      walk: [{ say: "The top number is $-3$. So go $3$ to the left from a corner of $A$.", show: S => also(S, { arrows: [{ id: "wx", a: [1, 1], b: [-2, 1], col: BLUE }] }) }, { say: "Then go $2$ up, and tap there. Do the same for the other two corners.", show: S => also(S, { arrows: [{ id: "wy", a: [-2, 1], b: [-2, 3], col: PINK }] }) }],
      then: paperChecks(E4, [-3, 2], "The paper fits on your drawing."), wait: 5000,
    })]),
  ], { short: `(b) Triangle $A$ is mapped onto triangle $C$ by the translation $${colV(-3, 2, true)}$.\nDraw triangle $C$.` }),
  // s17_11 Q22(b)
  ...inQuestion(`22 The diagram shows a line segment $AB$ joining $A(2, 3)$ and $B(5, 4)$.\n(b) $AB$ is mapped onto $CD$ by the translation $${colV(-3, 1, true)}$.\nFind the coordinates of $C$.`, [
    qIntro("x5-intro", on(G5({}, AB)), { say: "Last one. Do it on your own.", after: 7 }),
    ...tracked("translating a point", [askCoord("x5-b", "What are the coordinates of $C$?", typing(G5({}, AB)), {
      x: -1, y: 4, lead: "C", slip: (x, y) => (x === 2 && y === 5 ? "That is where $B$ goes. $C$ is the image of $A$." : x === 5 && y === 4 ? "That is $3$ to the right. The $3$ is negative." : x === -1 && y === 2 ? "That is $1$ down. The $1$ is positive." : undefined),
      walk: [{ say: "$A$ is mapped onto $C$. So start at $A$, and go $3$ to the left.", show: S => also(S, { arrows: [{ id: "wx", a: [2, 3], b: [-1, 3], col: BLUE }] }) }, { say: "Then go $1$ up and read the coordinates.", show: S => also(S, { arrows: [{ id: "wy", a: [-1, 3], b: [-1, 4], col: PINK }] }) }],
      then: S => { G5({}, { pts: [...AB.pts!, pt("c", [-1, 4], "C", PINK, 0.6, "nw"), pt("d", [2, 5], "D", PINK, 1.2)], lines: [...AB.lines!, { id: "cd", pts: [[-1, 4], [2, 5]], col: PINK, at: 1.2, dur: 1 }] })(S) }, wait: 4000,
    })]),
  ], { short: `(b) $AB$ is mapped onto $CD$ by the translation $${colV(-3, 1, true)}$.\nFind the coordinates of $C$.` }),
]

// ── the check ────────────────────────────────────────────────────────────

const C1: Vec[] = [[-5, 1], [-2, 1], [-5, 3]], C1L: Vec[] = [[2, 1], [5, 1], [3, 4]], C2: Vec[] = [[-1, 2], [2, 2], [2, 4]], C2L: Vec[] = [[-4, -3], [-1, -3], [-3, -1]]
const CHECK = checkUp("c", [
  pictured("finding the vector", ["Triangle $A$ is mapped onto triangle $B$ by a translation.", askVec("c1", "Write down the vector.", typing(F(pair(C1, [7, -4], { paper: true }))), {
    v: [7, -4], act: true, slips: [{ v: [4, -4], say: "That is the gap between the triangles. Count from a corner to the same corner." }], walk: [{ say: "Pick a corner of $A$. Count across, then down, to the same corner of $B$." }], wait: 3400,
  })], ["Triangle $A$ is mapped onto triangle $B$ by a translation.", askVec("c1-like", "One more. Write down the vector.", typing(F(pair(C1L, [-7, -5], { paper: true }))), {
    v: [-7, -5], act: true, slips: [{ v: [-4, -5], say: "That is the gap between the triangles. Count from a corner to the same corner." }], walk: [{ say: "Pick a corner of $A$. Count across, then down, to the same corner of $B$." }], wait: 3400,
  })]),
  pictured("drawing the image", [`Triangle $A$ is translated by $${colV(-4, -6, true)}$.`, plot("c2", "Tap the three corners of the image.", on(F({ shapes: [{ id: "a", pts: C2, name: "A" }] })), {
    from: C2, to: allGo(slide(-4, -6), C2), name: "B", other: "Take each corner $4$ to the left and $6$ down.", slips: [{ m: slide(4, -6), say: "The $4$ is negative, so go left." }], walk: [{ say: "Start at one corner. Go $4$ to the left and $6$ down." }], then: paperChecks(C2, [-4, -6], "The paper fits on your drawing."), wait: 4600,
  })], [`Triangle $A$ is translated by $${colV(5, 4, true)}$.`, plot("c2-like", "One more. Tap the three corners of the image.", on(F({ shapes: [{ id: "a", pts: C2L, name: "A" }] })), {
    from: C2L, to: allGo(slide(5, 4), C2L), name: "B", other: "Take each corner $5$ to the right and $4$ up.", slips: [{ m: slide(4, 5), say: "The top number is across. Go $5$ right and $4$ up." }], walk: [{ say: "Start at one corner. Go $5$ to the right and $4$ up." }], then: paperChecks(C2L, [5, 4], "The paper fits on your drawing."), wait: 4600,
  })]),
  pictured("translating a point", [`The point $R(-6, 9)$ is translated by $${colV(10, -14, true)}$.`, askCoord("c3", "Find the coordinates of its image.", typing(S => { wide({ pts: [pt("p", [-6, 9], "R", CHALK, 0.3, "nw")] })(S); moves(S, {}) }), {
    x: 4, y: -5, slip: (x, y) => (x === -16 ? "Add the top number to $x$. What is $-6 + 10$?" : x === 4 && y === 23 ? "The bottom number is negative. What is $9 + (-14)$?" : x === 4 && y === 5 ? "$9 - 14$ goes below zero." : undefined), walk: [{ say: "Add the top number to $x$, and the bottom number to $y$." }],
    then: S => { wide({ pts: [pt("p", [-6, 9], "R", CHALK, 0.3, "nw"), pt("q", [4, -5], "(4, -5)", PINK, 1.2, "se")] })(S); moves(S, { arrows: [{ id: "go", a: [-6, 9], b: [4, -5], at: 0.1 }] }) }, wait: 3400,
  })], [`The point $R(8, -3)$ is translated by $${colV(-13, 9, true)}$.`, askCoord("c3-like", "One more. Find the coordinates of its image.", typing(S => { wide({ pts: [pt("p", [8, -3], "R", CHALK, 0.3, "se")] })(S); moves(S, {}) }), {
    x: -5, y: 6, slip: (x, y) => (x === 21 ? "The top number is negative. What is $8 + (-13)$?" : x === -5 && y === -12 ? "The bottom number is positive. What is $-3 + 9$?" : x === 5 ? "$8 - 13$ goes below zero." : undefined), walk: [{ say: "Add the top number to $x$, and the bottom number to $y$." }],
    then: S => { wide({ pts: [pt("p", [8, -3], "R", CHALK, 0.3, "se"), pt("q", [-5, 6], "(-5, 6)", PINK, 1.2, "nw")] })(S); moves(S, { arrows: [{ id: "go", a: [8, -3], b: [-5, 6], at: 0.1 }] }) }, wait: 3400,
  })]),
  pictured("going back", [`A translation by $${colV(-2, 7, true)}$ takes shape $A$ to shape $B$.`, askVec("c4", "Write down the vector that takes $B$ back to $A$.", typing(F({ shapes: two([[1, -4], [4, -4], [4, -2]], [[-1, 3], [2, 3], [2, 5]]), arrows: [{ id: "go", a: [1, -4], b: [-1, 3], at: 1.4 }], tool: { k: "slide", pts: [[-1, 3], [2, 3], [2, 5]], open: false, at: 2.4, step: 0 } })), {
    v: [2, -7], act: true, slips: [{ v: [-2, 7], say: "That is the way from $A$ to $B$. We want to come back." }], walk: [{ say: "Going back is the same distance the other way. What happens to the signs?" }], wait: 3400,
  })], [`A translation by $${colV(6, 3, true)}$ takes shape $A$ to shape $B$.`, askVec("c4-like", "One more. Write down the vector that takes $B$ back to $A$.", typing(F({ shapes: two([[-5, -3], [-2, -3], [-3, -1]], [[1, 0], [4, 0], [3, 2]]), arrows: [{ id: "go", a: [-5, -3], b: [1, 0], at: 1.4 }], tool: { k: "slide", pts: [[1, 0], [4, 0], [3, 2]], open: false, at: 2.4, step: 0 } })), {
    v: [-6, -3], act: true, slips: [{ v: [6, 3], say: "That is the way from $A$ to $B$. We want to come back." }], walk: [{ say: "Going back is the same distance the other way. What happens to the signs?" }], wait: 3400,
  })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a translation slides a shape. It doesn't turn, flip or change size.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "The vector says how far. The top number is across, and the bottom number is up or down.",
          "Left is negative, and down is negative.",
          "Always count from a corner to the same corner of the image.",
          "To describe a translation, write the word translation and the vector.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...SLIDE, ...FAR, ...DRAW, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["s-trace", "Sliding a shape"],
  ["v-fit", "How far it slides"],
  ["d-read", "Drawing the image"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)
void YELLOW

export const BEATS = withSay(BEATS_LIST)
