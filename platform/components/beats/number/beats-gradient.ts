/**
 * Coordinates and gradient (3.1, 3.3), on the number board's coordinate plane.
 *
 * The student drags a point and finds out what its two numbers do: x across
 * and y up from the origin (negatives left and down). Two points make a
 * line; going from one to the other is a step: the run across (blue), then
 * the rise up or down (pink), each counted out square by square. The
 * gradient is the rise divided by the run: worked out, made by the student
 * (a steeper line, then a gradient of −2 built by dragging), the same
 * wherever the step sits on the line, negative for lines going down and 0
 * for flat ones. From coordinates alone the rise is the change in y and the
 * run the change in x, taken from the same point. A missing coordinate is
 * found by walking steps of the gradient from the known point.
 *
 * The first exam question of each kind is done together, the next ones alone;
 * a wrong gradient is drawn as a line, so that the student sees it miss the
 * other point. Five mixed questions at the end.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s25_13 Q6(a) plot D (3, 6) [1]; w25_12 Q8 (a) A (−2, 1) [1], (b) p = 6
 * [2] (M1 a line of gradient −2 drawn through B, or C marked at (6, −1), or
 * (−1 − 3)/(p − 4) = −2); w22_11 Q16(a) gradient of L = 2 [1]; w24_11 Q11(b)
 * A (2, 4), B (5, −2): −2 [2] (M1 (4 − (−2))/(2 − 5)); w22_12 Q16(b)(i)
 * P (−2, 1), Q (6, 13): 3/2 [2] (M1 (13 − 1)/(6 − −2)); w17_12 Q20(a)
 * P (−3, 10), M (0, 4): −2 [1]; s17_12 Q16(b) B (1, 5), C (p, −1),
 * gradient −3/4: p = 9 [2] (M1 (5 − −1)/(1 − p) = −3/4).
 */

import { applyParts } from "../chapter"
import { atom, row, op } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, YELLOW, PINK } from "./scene"
import { type Beat, look, watch, ask, tapGraph, dragPt, pickBeat, inQuestion, qIntro, withSay, stack, fr } from "./kit"
import { checkUp, lookBack, pictured } from "./open-kit"
import { speak } from "./openboard"
import {
  X, Y, nm, coord, named, plane, keys, open, pickRoom, glowEq, dot, grab, lattice, along, thru, lineAB, seg, stepPts, stepAB,
  askCoord, askGrad, gradRule, type Pt, type Line, type Tri,
} from "./coord-kit"

const W = (t: string) => `\\text{${t}}`
const saved = (S: Scene, k: string, d: Vec): Vec => (S.saved[k] as Vec | undefined) ?? d

// ── 1. Coordinates ───────────────────────────────────────────────────────

const C = plane(-6, 6, -5, 5)
const xAxis = (glow = true): Line => lineAB("xa", [-6, 0], [6, 0], { col: BLUE, glow, at: 0.1, dur: 1 })
const yAxis = (glow = true): Line => lineAB("ya", [0, -5], [0, 5], { col: PINK, glow, at: 0.1, dur: 1 })
/** where the student's point is (it stays where they leave it from beat to beat) */
const cp = (S: Scene): Vec => saved(S, "cp", [3, 2])
const CL = lattice(-6, 6, -5, 5)
/** the student's point, dragged; its label says where it is */
const live = (S: Scene, _id: string, x: number, y: number) => { S.saved.cp = [x, y]; const q = S.graph?.pts.find(p => p.id === "p"); if (q) { q.tex = coord(x, y); q.side = x < 0 ? "nw" : "ne" } }
/** The student's point, with the way to it from the origin following it: across (blue), then up or down (pink). */
const walker = (S: Scene, want?: Vec, o: { lines?: Line[]; tris?: Tri[]; from?: Vec } = {}) => {
  const [x, y] = o.from ?? cp(S)
  C({ pts: [dot("o", 0, 0), grab("p", x, y, CL, { tex: coord(x, y), side: x < 0 ? "nw" : "ne" })], lines: o.lines, tris: o.tris ?? [stepPts("way", "o", "p", { at: 0.4 })], dragWant: want ? { p: want.join(",") } : undefined })(S)
}
/** The student's point, shown and not dragged. */
const stays = (S: Scene): Pt[] => { const [x, y] = cp(S); return [dot("p", x, y, { tex: coord(x, y), side: x < 0 ? "nw" : "ne", col: YELLOW })] }
/** A place where only that number has changed. */
const aside = (k: 0 | 1, [x, y]: Vec): Vec => (k ? [x, y > 1 ? y - 3 : y + 3] : [x > 2 ? x - 3 : x + 3, y])
/** One of its two numbers is to change and the other to stay (from where the point was put down last). */
const onlyOne = (k: 0 | 1) => (S: Scene, x: number, y: number, done: boolean): true | string | null => {
  if (!done) return null
  const at: Vec = [x, y], was = S.saved.c0 as Vec
  const me = at[k] !== was[k], other = at[1 - k] !== was[1 - k]
  if (!me && !other) return null
  if (me && !other) return true
  S.saved.c0 = at
  if (S.graph) S.graph.dragWant = { p: aside(k, at).join(",") }
  return me ? `Both numbers changed. Move it straight ${k ? "up or down" : "across"}.` : `That changed the ${k ? "first" : "second"} number. Move it straight ${k ? "up or down" : "across"}.`
}
const startHere = (S: Scene) => { S.saved.c0 = cp(S) }

const COORDS: Beat[] = [
  dragPt("c-play", "Drag the point, and watch its two numbers.", S => { open(S); walker(S) }, { live, free: true, minPlay: 5 }),
  dragPt("c-first", "Now change only the *first* number.", S => { open(S); startHere(S); walker(S, aside(0, cp(S))) }, {
    live, check: onlyOne(0), wait: 4400,
    then: S => speak(S, `The first number, $${X("x")}$, is how far *across*.`),
    walk: [{ say: "Move it straight across, left or right." }],
  }),
  dragPt("c-second", "Now change only the *second* number.", S => { open(S); startHere(S); walker(S, aside(1, cp(S))) }, {
    live, check: onlyOne(1), wait: 4400,
    then: S => speak(S, `The second number, $${Y("y")}$, is how far *up*.`),
    walk: [{ say: "Move it straight up or down." }],
  }),
  watch("c-xax", "The line going across is the $x$-axis.", S => { open(S); C({ pts: stays(S), lines: [xAxis()] })(S) }, 3.8),
  watch("c-yax", "The line going up is the $y$-axis.", S => { open(S); C({ pts: stays(S), lines: [yAxis()] })(S) }, 3.8),
  dragPt("c-o", "Drag the point to where the two axes cross.", S => { open(S); const [x, y] = cp(S); walker(S, [0, 0], { tris: [], from: x || y ? [x, y] : [3, 2] }) }, {
    live, wait: 4200,
    check: (_S, x, y, done) => (x === 0 && y === 0 ? true : !done ? null : `That is $${coord(x, y)}$. Go to where the two axes cross.`),
    then: S => speak(S, "This point is called the *origin*."),
    walk: [{ say: "The $x$-axis goes across and the $y$-axis goes up.", show: S => walker(S, [0, 0], { tris: [], lines: [xAxis(), yAxis()] }) }],
  }),
  dragPt("c-drag", "Drag the point to $(5, 4)$.", S => { open(S); const [x, y] = cp(S); walker(S, [5, 4], { from: x === 5 && y === 4 ? [0, 0] : [x, y] }) }, {
    live,
    check: (_S, x, y, done) => (x === 5 && y === 4 ? true : !done ? null : x === 4 && y === 5 ? `That is $${coord(4, 5)}$. Go $${X(5)}$ across first, then $${Y(4)}$ up.` : `That is $${coord(x, y)}$. Look for $${coord(5, 4)}$.`),
    walk: [{ say: `Start at the origin and go $${X(5)}$ across.`, show: S => walker(S, [5, 4], { tris: [stepAB("wr", [0, 0], [5, 0], { runTex: "5" })] }) }, { say: `Then $${Y(4)}$ up.` }],
  }),
  dragPt("c-left", "Drag the point to the left of the $y$-axis.", S => { open(S); const [x, y] = cp(S); walker(S, [-4, y], { lines: [yAxis()], from: x < 0 ? [5, 4] : [x, y] }) }, {
    live, wait: 4400,
    check: (_S, x, _y, done) => (!done ? null : x < 0 ? true : x === 0 ? "That is on the $y$-axis. Go further left." : "That is still on the right of the $y$-axis."),
    then: S => speak(S, `Left of the $y$-axis, $${X("x")}$ is *negative*.`),
    walk: [{ say: "Take it across the pink line." }],
  }),
  dragPt("c-down", "Now drag it below the $x$-axis.", S => { open(S); const [x, y] = cp(S); walker(S, [x, -3], { lines: [xAxis()], from: y < 0 ? [x, 2] : [x, y] }) }, {
    live, wait: 4400,
    check: (_S, _x, y, done) => (!done ? null : y < 0 ? true : y === 0 ? "That is on the $x$-axis. Go further down." : "That is still above the $x$-axis."),
    then: S => speak(S, `Below the $x$-axis, $${Y("y")}$ is *negative*.`),
    walk: [{ say: "Take it down across the blue line." }],
  }),
  dragPt("c-drag2", "Drag the point to $(-3, -2)$.", S => { open(S); const [x, y] = cp(S); walker(S, [-3, -2], { from: x === -3 && y === -2 ? [2, -3] : [x, y] }) }, {
    live,
    check: (_S, x, y, done) => {
      if (x === -3 && y === -2) return true
      if (!done) return null
      if (x === 3 && y === -2) return `That is $${coord(3, -2)}$. For $${X(-3)}$, go left.`
      if (x === -3 && y === 2) return `That is $${coord(-3, 2)}$. For $${Y(-2)}$, go down.`
      if (x === -2 && y === -3) return `That is $${coord(-2, -3)}$. Across comes first, then down.`
      return `That is $${coord(x, y)}$. Look for $${coord(-3, -2)}$.`
    },
    walk: [{ say: `Go $3$ to the left, to $${X(-3)}$.`, show: S => walker(S, [-3, -2], { tris: [stepAB("wr", [0, 0], [-3, 0], { runTex: "-3" })] }) }, { say: `Then $2$ down, to $${Y(-2)}$.` }],
  }),
]

// s25_13 Q6: the paper's grid, A (3, −3), B (0, 3), C (0, 5), AB drawn
const Q6 = plane(-4, 6, -4, 8)
const q6Pts = (more: Pt[] = []): Pt[] => [dot("A", 3, -3, { tex: "A", side: "se", cross: true }), dot("B", 0, 3, { tex: "B", side: "ne", cross: true }), dot("C", 0, 5, { tex: "C", side: "ne", cross: true }), ...more]
const q6Line = (): Line => seg("ab", [0, 3], [3, -3], { at: -9 })
const Q6A = "Point $A$, point $B$ and point $C$ are plotted on the grid.\n(a) On the grid, plot and label the point $D (3, 6)$."

// w25_12 Q8: the paper's grid, A (−2, 1), B (4, 3)
const Q8 = plane(-4, 8, -5, 5)
const q8Pts = (more: Pt[] = []): Pt[] => [dot("A", -2, 1, { tex: "A", side: "nw" }), dot("B", 4, 3, { tex: "B", side: "ne" }), ...more]
const Q8A = "Point $A$ and point $B$ are plotted on the grid.\n(a) Write down the coordinates of point $A$."

const COORD_Q: Beat[] = [
  ...inQuestion(Q6A, [
    qIntro("x1-intro", S => { open(S); Q6({ pts: q6Pts(), lines: [q6Line()] })(S) }),
    tapGraph("x1-plot", "Tap where $D (3, 6)$ goes.", S => { open(S); Q6({ pts: q6Pts(), lines: [q6Line()], tap: "grid", want: ["3,6"] })(S) }, {
      check: (_S, h) => (h.x === 3 && h.y === 6 ? true : h.x === 6 && h.y === 3 ? `That is $${coord(6, 3)}$. Go $${X(3)}$ across first, then $${Y(6)}$ up.` : `That is $${coord(h.x ?? 0, h.y ?? 0)}$. $D$ is $${X(3)}$ across and $${Y(6)}$ up.`),
      then: S => { Q6({ pts: q6Pts([dot("D", 3, 6, { tex: "D", side: "ne", cross: true, col: YELLOW })]), lines: [q6Line()] })(S) },
      walk: [{ say: `Go $${X(3)}$ across from the origin.`, show: S => { Q6({ pts: q6Pts(), lines: [q6Line()], tris: [stepAB("wr", [0, 0], [3, 0], { runTex: "3" })], tap: "grid", want: ["3,6"] })(S) } }, { say: `Then $${Y(6)}$ up.` }],
    }),
    watch("x1-mark", "A cross at $(3, 6)$, labelled $D$, earns the mark.", S => { open(S); Q6({ pts: q6Pts([dot("D", 3, 6, { tex: "D", side: "ne", cross: true, col: YELLOW, ring: YELLOW })]), lines: [q6Line()] })(S) }, 4.2),
  ]),
  ...inQuestion(Q8A, [
    qIntro("x2-intro", S => { keys(S); Q8({ pts: q8Pts() })(S) }),
    askCoord("x2-a", "What are the coordinates of $A$?", S => { keys(S); Q8({ pts: q8Pts([dot("ra", -2, 1, { ring: YELLOW })]) })(S) }, {
      x: -2, y: 1,
      walk: [
        { say: `$A$ is $2$ to the left of the origin, so its $${X("x")}$ is negative.`, show: S => { Q8({ pts: q8Pts(), tris: [stepAB("wr", [0, 0], [-2, 0], { runTex: "-2" })] })(S) } },
        { say: `Then it is $1$ up.`, show: S => { Q8({ pts: q8Pts(), tris: [stepAB("wr", [0, 0], [-2, 0], { runTex: "-2" }), stepAB("wu", [-2, 0], [-2, 1], { riseTex: "1" })] })(S) } },
      ],
      then: S => { Q8({ pts: q8Pts().map(p => (p.id === "A" ? { ...p, tex: named("A", -2, 1) } : p)) })(S) },
    }),
  ]),
]

// ── 2. Steepness ─────────────────────────────────────────────────────────

const B = plane(-1, 9, -1, 7)
const A11 = (o: { tex?: string } = {}): Pt => dot("A", 1, 1, { tex: o.tex ?? "A", side: "nw" })
const BL = lattice(-1, 9, -1, 7, [[1, 1]])
const ptB = (x: number, y: number, o: { tex?: string; drag?: boolean } = {}): Pt => (o.drag ? grab("B", x, y, BL, { tex: o.tex ?? "B", side: "ne" }) : dot("B", x, y, { tex: o.tex ?? "B", side: "ne" }))
/** the run and the rise written in the working as they are found */
const runRise = (run?: number, rise?: number) => (S: Scene) => {
  S.eqFn = () => {
    const r1 = row([atom("rl", W("run")), op("re", "="), atom("rv", X(run ?? ""))])
    const r2 = row([atom("ul", W("rise")), op("ue", "="), atom("uv", Y(rise ?? ""))])
    return rise === undefined ? r1 : stack("rr", r1, r2)
  }
  look(S, ["eq"])
}

/** where the student left B while making lines */
const sB = (S: Scene): Vec => saved(S, "sB", [5, 3])
const slopeOf = (x: number, y: number) => (x === 1 ? Infinity : (y - 1) / (x - 1))
const steepBoard = (S: Scene, from: Vec, want?: Vec) => { keys(S); B({ pts: [A11(), ptB(from[0], from[1], { drag: true })], lines: [thru("l", "A", "B", { at: 0.4 })], dragWant: want ? { B: want.join(",") } : undefined })(S) }
const keepB = (S: Scene, _id: string, x: number, y: number) => { S.saved.sB = [x, y] }
/** A to B with its line, and the step so far */
const onAB = (S: Scene, tris: Tri[]) => B({ pts: [A11(), ptB(5, 3)], lines: [thru("l", "A", "B", { at: -9 })], tris })(S)

const STEEP: Beat[] = [
  dragPt("s-play", "Two points make a line. Drag $B$ and watch it.", S => steepBoard(S, sB(S)), { live: keepB, free: true, minPlay: 5 }),
  dragPt("s-steep", "Now make the line steep.", S => { const b = sB(S); steepBoard(S, slopeOf(b[0], b[1]) >= 2 ? [5, 3] : b, [3, 7]) }, {
    live: keepB, wait: 3600,
    check: (_S, x, y, done) => {
      if (!done) return null
      const m = slopeOf(x, y)
      return m === Infinity ? "That goes straight up. Move $B$ a little to the right." : m >= 2 ? true : m < 0 ? "That line goes down. Make it climb to the right." : "Steeper than that. Take $B$ higher, or closer to $A$."
    },
    then: S => speak(S, "It climbs fast, so it is *steep*."),
    walk: [{ say: "Drag $B$ up high, just to the right of $A$." }],
  }),
  dragPt("s-gentle", "Now make it gentle, but still climbing.", S => { const b = sB(S), m = slopeOf(b[0], b[1]); steepBoard(S, m > 0 && m <= 0.5 ? [3, 7] : b, [8, 3]) }, {
    live: keepB, wait: 3600,
    check: (_S, x, y, done) => {
      if (!done) return null
      const m = slopeOf(x, y)
      return m > 0 && m <= 0.5 ? true : m === 0 ? "That is flat. Make it climb a little." : m < 0 ? "That line goes down. Make it climb a little." : "Gentler than that. Take $B$ lower, and further from $A$."
    },
    then: S => speak(S, "It climbs slowly, so it is *gentle*."),
    walk: [{ say: "Drag $B$ far to the right, just a little higher than $A$." }],
  }),
  tapGraph("s-which", "Which of these two lines is steeper? Tap it.", S => {
    keys(S); B({ pts: [A11()], lines: [lineAB("g", [1, 1], [8, 3], { at: 0.2 }), lineAB("s", [1, 1], [3, 6], { at: 0.5 })], tap: "line", want: ["s:0"] })(S)
  }, {
    check: (_S, h) => (h.line === "s" ? true : "That one is gentler. It rises less as it goes across."),
    then: S => { B({ pts: [A11()], lines: [lineAB("g", [1, 1], [8, 3]), lineAB("s", [1, 1], [3, 6], { glow: true })] })(S) },
    walk: [{ say: "Follow each line from $A$ to the right. Which one climbs faster?" }],
  }),
  watch("s-how", "To measure how steep a line is, we step from $A$ to $B$.", S => { keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [thru("l", "A", "B", { at: 0.2 })] })(S) }, 4.4),
  ask("s-run", "First, how far across is it to get under $B$?", S => { keys(S); onAB(S, [stepAB("r", [1, 1], [5, 1], { at: 0.4 })]) }, {
    answer: 4, calc: true, wait: 4400,
    form: (_S, box) => row([atom("rl", W("across")), op("re", "="), box]),
    slips: [{ v: "5", say: `$${X(5)}$ is how far $B$ is from the origin. Count from $A$.` }, { v: "2", say: "That is how far up. Count the squares across." }, { v: "6", say: "Go only until you are right under $B$." }],
    then: S => { onAB(S, [stepAB("r", [1, 1], [5, 1], { runTex: "4", at: -9, lit: "run" })]); speak(S, "This is called the *run*.") },
    walk: [{ say: "Count the squares along the blue arrow.", show: S => onAB(S, [stepAB("rc", [1, 1], [5, 1], { count: 0.5, at: 0 })]) }],
  }),
  ask("s-rise", "From there, how far up is it to $B$?", S => { keys(S); onAB(S, [stepAB("r", [1, 1], [5, 1], { runTex: "4", at: -9 }), stepAB("u", [5, 1], [5, 3], { at: 0.4 })]) }, {
    answer: 2, calc: true, wait: 4400,
    form: (_S, box) => row([atom("ul", W("up")), op("ue", "="), box]),
    above: () => row([atom("rl", W("run")), op("re", "="), atom("rv", X(4))]),
    slips: [{ v: "3", say: `$${Y(3)}$ is how high $B$ is. Count from the end of the run.` }, { v: "4", say: "That is the run. Count the squares going up." }],
    then: S => { onAB(S, [stepAB("r", [1, 1], [5, 1], { runTex: "4", at: -9 }), stepAB("u", [5, 1], [5, 3], { riseTex: "2", at: -9, lit: "rise" })]); speak(S, "This is called the *rise*.") },
    walk: [{ say: "Count the squares along the pink arrow.", show: S => onAB(S, [stepAB("r", [1, 1], [5, 1], { runTex: "4", at: -9 }), stepAB("uc", [5, 1], [5, 3], { count: 0.5, at: 0 })]) }],
  }),
  dragPt("s-make", "Drag $B$ to $(7, 5)$, and watch the step.", S => {
    keys(S); B({ pts: [A11(), ptB(5, 3, { drag: true })], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "A", "B", { auto: true, fill: true, at: -9 })], dragWant: { B: "7,5" } })(S)
  }, {
    check: (_S, x, y, done) => (x === 7 && y === 5 ? true : !done ? null : x === 5 && y === 7 ? `That is $${coord(5, 7)}$. Go $${X(7)}$ across first.` : `That is $${coord(x, y)}$. Look for $${coord(7, 5)}$.`),
    walk: [{ say: `$${X(7)}$ across from the origin, then $${Y(5)}$ up.` }],
  }),
  ask("s-arun", "How long is the run now?", S => {
    keys(S); B({ pts: [A11(), ptB(7, 5)], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "A", "B", { fill: true, at: -9, lit: "run" })] })(S)
  }, {
    answer: 6, calc: true,
    form: (_S, box) => row([atom("rl", W("run")), op("re", "="), box]),
    slips: [{ v: "7", say: `$${X(7)}$ is how far $B$ is from the origin. The run starts at $A$.` }, { v: "4", say: "That is the rise. The run goes across." }],
    walk: [
      { say: "Count the squares across, from $A$ to under $B$.", show: S => { B({ pts: [A11(), ptB(7, 5)], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepAB("r", [1, 1], [7, 1], { count: 0.45 })] })(S) } },
      { say: `Or take $A$'s $${X(1)}$ from $B$'s $${X(7)}$.` },
    ],
  }),
  ask("s-arise", "How long is the rise now?", S => {
    keys(S); B({ pts: [A11(), ptB(7, 5)], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "A", "B", { fill: true, at: -9, lit: "rise", runTex: "6" })] })(S)
  }, {
    answer: 4, calc: true,
    form: (_S, box) => row([atom("ul", W("rise")), op("ue", "="), box]),
    above: () => row([atom("rl", W("run")), op("re", "="), atom("rv", X(6))]),
    slips: [{ v: "5", say: `$${Y(5)}$ is how high $B$ is. The rise starts level with $A$.` }, { v: "6", say: "That is the run. The rise goes up." }],
    walk: [
      { say: "Count the squares up, from the end of the run to $B$.", show: S => { B({ pts: [A11(), ptB(7, 5)], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepAB("r", [1, 1], [7, 1], { runTex: "6", at: -9 }), stepAB("u", [7, 1], [7, 5], { count: 0.45 })] })(S) } },
      { say: `Or take $A$'s $${Y(1)}$ from $B$'s $${Y(5)}$.` },
    ],
  }),
]

// ── 3. Gradient ──────────────────────────────────────────────────────────

const lineAB_ = (glow = false): Line => thru("l", "A", "B", { at: -9, glow })
/** gradient = rise/run, with lines under it (a worked value) */
const gradLine = (vals?: [string, string, string]) => (S: Scene) => {
  S.eqFn = S2 => {
    const r = gradRule()
    if (!vals) return r
    const v = row([atom("gv", W("gradient")), op("gve", "="), fr("gvf", vals[0], vals[1], { tcol: PINK, bcol: BLUE }), op("gve2", "="), atom("gvr", vals[2])])
    // a short phone has room for one line under the plane: the worked one
    return S2.h < 700 && S2.w < 500 ? v : stack("gw", r, v)
  }
  look(S, ["eq"])
}
const half = "\\tfrac{1}{2}"
/** unit steps along the line from A: 1 across and a half up, one after another */
const unitSteps = (from: Vec, m: number, n: number, at = 0.4, gap = 0.75): Tri[] =>
  Array.from({ length: n }, (_, k) => stepAB(`us${k}`, [from[0] + k, from[1] + m * k], [from[0] + k + 1, from[1] + m * (k + 1)], { at: at + k * gap, runTex: k === 0 ? "1" : undefined, riseTex: k === 0 ? (m === 0.5 ? half : nm(m)) : undefined }))

const GRAD: Beat[] = [
  watch("g-name", "The *gradient* of a line is a number that says how steep it is.", S => {
    keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S); runRise(4, 2)(S)
  }, 4.6),
  watch("g-rule", "To find it, divide the rise by the run.", S => {
    keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S); gradLine()(S)
  }, 4.2),
  askGrad("g-first", "Work out the gradient of this line.", S => { keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S) }, {
    rise: 2, run: 4, above: () => gradRule(), wait: 4400,
    then: S => speak(S, `$2 \\div 4 = ${half}$, so its gradient is $${half}$.`),
    walk: [
      { say: `The rise is $${Y(2)}$.`, show: S => { B({ pts: [A11(), ptB(5, 3)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9, lit: "rise" })] })(S) } },
      { say: `The run is $${X(4)}$.`, show: S => { B({ pts: [A11(), ptB(5, 3)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9, lit: "run" })] })(S) } },
      { say: "Divide the rise by the run." },
    ],
  }),
  watch("g-each", `For every $${X(1)}$ across, this line rises $${Y(half)}$.`, S => {
    keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [lineAB_()], tris: unitSteps([1, 1], 0.5, 4) })(S); gradLine([Y(2), X(4), half])(S)
  }, 6),
  dragPt("g-steeper", "Drag $B$ to make the line steeper than this one.", S => {
    keys(S); B({ pts: [A11(), ptB(5, 3, { drag: true })], lines: [lineAB_(), lineAB("old", [1, 1], [5, 3], { col: "#7a7875", dash: true, at: -9 })], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })], dragWant: { B: "4,5" } })(S); gradLine()(S)
  }, {
    check: (S, x, y, done) => {
      if (!done) return null
      if (x <= 1) return "Keep $B$ to the right of $A$ for now."
      const m = (y - 1) / (x - 1)
      if (m > 0.5) { S.saved.gB = [x, y]; return true }
      if (Math.abs(m - 0.5) < 1e-9) return "That is just as steep. Make it rise more for the same run."
      return "That is less steep. Make it rise faster as it goes across."
    },
    walk: [{ say: "Drag $B$ higher up, above the dashed line." }],
  }),
  {
    id: "g-yours", say: "Work out the gradient of your line.",
    enter: S => {
      const [bx, by] = saved(S, "gB", [4, 5])
      const pts = [A11(), ptB(bx, by)]
      askGrad("g-yours", "", S2 => { keys(S2); B({ pts, lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S2) }, {
        rise: by - 1, run: bx - 1, above: () => gradRule(), walk: [], then: S2 => speak(S2, "It is steeper, so its gradient is *bigger*."),
      }).enter(S)
    },
    done: S => S.input?.state === "right",
    advanceAfter: 4200,
    walk: [
      { say: "Read the rise of your step, in pink.", show: S => { const [bx, by] = saved(S, "gB", [4, 5]); B({ pts: [A11(), ptB(bx, by)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9, lit: "rise" })] })(S) } },
      { say: "Read its run, in blue.", show: S => { const [bx, by] = saved(S, "gB", [4, 5]); B({ pts: [A11(), ptB(bx, by)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9, lit: "run" })] })(S) } },
      { say: "Divide the rise by the run." },
    ],
  },
  dragPt("g-make", "Now drag $B$ to make a gradient of $3$.", S => {
    const [bx, by] = saved(S, "gB", [4, 5]), was = (by - 1) / (bx - 1) === 3
    keys(S); B({ pts: [A11(), ptB(was ? 5 : bx, was ? 3 : by, { drag: true })], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })], dragWant: { B: "3,7" } })(S); gradLine()(S)
  }, {
    check: (_S, x, y, done) => {
      if (!done) return null
      const run = x - 1, rise = y - 1
      if (run === 0) return "That goes straight up. Move it across too."
      const m = rise / run
      if (Math.abs(m - 3) < 1e-9) return true
      if (Math.abs(m - 1 / 3) < 1e-9) return "That is $1$ up for every $3$ across. We want $3$ up for every $1$."
      if (Math.abs(m + 3) < 1e-9) return "That goes down. Make it go up."
      return `Here it is $${Y(nm(rise))} \\div ${X(nm(run))}$. We want $3$.`
    },
    then: S => speak(S, "It goes $3$ up for every $1$ across."), wait: 4000,
    walk: [{ say: "The rise must be $3$ times the run." }, { say: "From $A$, go $1$ across and $3$ up." }],
  }),
  watch("g-which", "Does it matter which two points on a line we use?", S => {
    keys(S); B({ pts: [A11(), dot("C", 5, 3, { tex: "C", side: "nw" })], lines: [lineAB("l", [1, 1], [5, 3], { at: 0.2 })], tris: [stepPts("t", "A", "C", { auto: true, at: 0.6 })] })(S); gradLine([Y(2), X(4), half])(S)
  }, 4.4),
  dragPt("g-far", "Drag $C$ along the line, as far as it goes.", S => {
    keys(S); B({ pts: [A11(), grab("C", 5, 3, along([1, 1], [2, 1], 1, 4), { tex: "C", side: "nw" })], lines: [lineAB("l", [1, 1], [5, 3], { at: -9 })], tris: [stepPts("t", "A", "C", { auto: true, at: -9 })], dragWant: { C: "9,5" } })(S); gradLine()(S)
  }, {
    check: (_S, x, _y, done) => (x === 9 ? true : done ? "Keep going, to the end of the line." : null),
    walk: [{ say: "Drag $C$ up the line, to the right." }],
  }),
  askGrad("g-still", "What is the gradient from this bigger step?", S => {
    keys(S); B({ pts: [A11(), dot("C", 9, 5, { tex: "C", side: "nw" })], lines: [lineAB("l", [1, 1], [5, 3], { at: -9 })], tris: [stepPts("t", "A", "C", { auto: true, at: -9 })] })(S)
  }, {
    rise: 4, run: 8, above: () => gradRule(), wait: 4200,
    then: S => speak(S, `It is still $${half}$, the same all along the line.`),
    walk: [{ say: `The rise is $${Y(4)}$ and the run is $${X(8)}$.` }, { say: "Divide the rise by the run." }],
  }),
  watch("g-any", `The step can go anywhere on the line. Its gradient is always $${half}$.`, S => {
    keys(S); B({ pts: [], lines: [lineAB("l", [1, 1], [5, 3], { at: -9 })], tris: [stepAB("a1", [-1, 0], [1, 1], { at: 0.3 }), stepAB("a2", [3, 2], [5, 3], { at: 1.2 }), stepAB("a3", [7, 4], [9, 5], { at: 2.1 })] })(S); gradLine()(S)
  }, 5.4),
]

// w22_11 Q16(a): the paper's grid 0 to 4 across, 0 to 6 up; L through (0, 1) and (2.5, 6); x = 1, y = 5 and the shaded triangle
const Q16 = plane(0, 4, 0, 6)
const q16Base = (more: PlaneXLike = {}) => Q16({
  lines: [seg("L", [0, 1], [2.5, 6], { at: -9, name: "$L$" }), seg("v1", [1, 0], [1, 6], { at: -9, w: 1.6 }), seg("h5", [0, 5], [4, 5], { at: -9, w: 1.6 }), ...(more.lines ?? [])],
  areas: [{ id: "sh", pts: [[1, 3], [1, 5], [2, 5]], col: "#7a7875", at: -9 }],
  pts: more.pts, tris: more.tris, tap: more.tap, want: more.want,
})
type PlaneXLike = { lines?: Line[]; pts?: Pt[]; tris?: Tri[]; tap?: "grid"; want?: string[] }
const ON_L: Vec[] = [[0, 1], [1, 3], [2, 5]]
/** The two corners the student tapped, or the first pair when fewer than two were (they came here another way). */
const picked = (S: Scene): Vec[] => { const p = S.saved.x3 as Vec[] | undefined; return p && p.length > 1 ? p : [[0, 1], [2, 5]] }
const Q16A = "(a) Find the gradient of the line $L$."

const GRAD_Q: Beat[] = inQuestion(Q16A, [
  qIntro("x3-intro", S => { keys(S); q16Base()(S) }),
  tapGraph("x3-pick", "Find two points where $L$ goes exactly through a corner of the grid. Tap them.", S => {
    keys(S); S.saved.x3 = []; q16Base({ tap: "grid", want: ["0,1", "2,5"] })(S)
  }, {
    need: 2, key: h => `${h.x},${h.y}`,
    check: (_S, h) => (ON_L.some(p => p[0] === h.x && p[1] === h.y) ? true : "The line does not go exactly through that corner."),
    each: (S, found) => {
      const ps = found.map(f => f.split(",").map(Number) as Vec)
      S.saved.x3 = ps
      q16Base({ pts: ps.map((p, i) => dot(`k${i}`, p[0], p[1], { col: YELLOW })), tap: found.length < 2 ? "grid" : undefined, want: ON_L.filter(p => !found.includes(`${p[0]},${p[1]}`)).map(p => `${p[0]},${p[1]}`) })(S)
    },
    walk: [{ say: "Follow $L$ and look for where it crosses exactly where two grid lines meet." }, { say: "It goes through $(1, 3)$ exactly." }],
  }),
  {
    id: "x3-grad", say: "Work out the gradient of $L$.",
    enter: S => {
      const [p, q] = picked(S)
      const [a, b] = p[0] <= q[0] ? [p, q] : [q, p]
      askGrad("x3-grad", "", S2 => { keys(S2); q16Base({ pts: [dot("k0", a[0], a[1], { col: YELLOW }), dot("k1", b[0], b[1], { col: YELLOW })], tris: [stepPts("t", "k0", "k1", { auto: true, at: 0.2 })] })(S2) }, {
        rise: b[1] - a[1], run: b[0] - a[0], above: () => gradRule(), walk: [],
      }).enter(S)
    },
    done: S => S.input?.state === "right",
    advanceAfter: 3200,
    walk: [{ say: "Read the rise of the step, in pink." }, { say: "Read the run, in blue." }, { say: "Divide the rise by the run." }],
  },
])

// ── 4. Lines that go down ────────────────────────────────────────────────

const A15 = (): Pt => dot("A", 1, 5, { tex: "A", side: "ne" })
const B53 = (): Pt => dot("B", 5, 3, { tex: "B", side: "ne" })
const downLine = (glow = false): Line => thru("l", "A", "B", { at: -9, glow })

const DOWN: Beat[] = [
  watch("n-down", "This line goes down as it goes across.", S => { keys(S); B({ pts: [A15(), B53()], lines: [downLine(true)] })(S) }, 3.8),
  watch("n-neg", "Now we step across, then down. Going down, the rise is *negative*.", S => {
    keys(S); B({ pts: [A15(), B53()], lines: [downLine()], tris: [stepAB("r", [1, 5], [5, 5], { runTex: "4", at: 0.3 }), stepAB("u", [5, 5], [5, 3], { at: 1.4, lit: "rise" })] })(S); runRise(4)(S)
  }, 5),
  ask("n-rise", "So what is the rise here?", S => {
    keys(S); B({ pts: [A15(), B53()], lines: [downLine()], tris: [stepAB("r", [1, 5], [5, 5], { runTex: "4", at: -9 }), stepAB("u", [5, 5], [5, 3], { at: -9, lit: "rise" })] })(S)
  }, {
    answer: -2, calc: true, neg: true,
    form: (_S, box) => row([atom("ul", W("rise")), op("ue", "="), box]),
    above: () => row([atom("rl", W("run")), op("re", "="), atom("rv", X(4))]),
    slips: [{ v: "2", say: "You counted right. It goes down, so it needs a minus sign." }, { v: "3", say: `$${Y(3)}$ is how high $B$ is. Count down from the end of the run.` }, { v: "4", say: "That is the run. Count the squares going down." }],
    walk: [{ say: "Count the squares along the pink arrow." }, { say: "It goes down, so put a minus sign in front." }],
  }),
  askGrad("n-grad", "Work out the gradient of this line.", S => { keys(S); B({ pts: [A15(), B53()], lines: [downLine()], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S) }, {
    rise: -2, run: 4, above: () => gradRule(), wait: 4400,
    then: S => speak(S, `It is $-${half}$. A line going down has a *negative* gradient.`),
    walk: [
      { say: `The rise is $${Y(-2)}$, because the line goes down.`, show: S => { B({ pts: [A15(), B53()], lines: [downLine()], tris: [stepPts("t", "A", "B", { auto: true, at: -9, lit: "rise" })] })(S) } },
      { say: `The run is $${X(4)}$.`, show: S => { B({ pts: [A15(), B53()], lines: [downLine()], tris: [stepPts("t", "A", "B", { auto: true, at: -9, lit: "run" })] })(S) } },
      { say: "Divide the rise by the run. Keep the minus sign." },
    ],
  }),
  dragPt("n-flat", "Now drag $B$ to make the gradient $0$.", S => {
    keys(S); B({ pts: [A15(), grab("B", 5, 3, lattice(-1, 9, -1, 7, [[1, 5]]), { tex: "B", side: "ne" })], lines: [downLine()], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })], dragWant: { B: "6,5" } })(S); gradLine()(S)
  }, {
    check: (_S, x, y, done) => (!done ? null : x === 1 ? "That is straight up and down. Move it across too." : y === 5 ? true : `Here the rise is $${Y(nm(y - 5))}$. For a gradient of $0$, it must be $0$.`),
    then: S => speak(S, "A *flat* line has gradient $0$."), wait: 3800,
    walk: [{ say: `The rise has to be $${Y(0)}$.` }, { say: "Put $B$ level with $A$." }],
  }),
  tapGraph("n-tap", "Tap the line with a negative gradient.", S => {
    keys(S); B({ lines: [lineAB("up", [0, 1], [4, 7], { at: 0.2 }), lineAB("fl", [0, 3], [5, 3], { at: 0.5 }), lineAB("dn", [3, 7], [9, 1], { at: 0.8 })], tap: "line", want: ["dn:0"] })(S); gradLine()(S)
  }, {
    check: (_S, h) => (h.line === "dn" ? true : h.line === "up" ? "That line goes up, so its gradient is positive." : "That line is flat. Its gradient is $0$."),
    then: S => { B({ lines: [lineAB("up", [0, 1], [4, 7]), lineAB("fl", [0, 3], [5, 3]), lineAB("dn", [3, 7], [9, 1], { glow: true })] })(S) },
    walk: [{ say: "Follow each line from left to right. Which one goes down?" }],
  }),
  dragPt("n-build", "Drag $B$ to make a gradient of $-2$.", S => {
    keys(S); B({ pts: [dot("A", 2, 6, { tex: "A", side: "nw" }), grab("B", 6, 6, lattice(-1, 9, -1, 7, [[2, 6]]), { tex: "B", side: "ne" })], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })], dragWant: { B: "4,2" } })(S); gradLine()(S)
  }, {
    check: (S, x, y, done) => {
      if (!done) return null
      const run = x - 2, rise = y - 6
      if (run === 0) return "That is straight up and down. Move it across too."
      const m = rise / run
      if (Math.abs(m + 2) < 1e-9) { S.saved.nB = [x, y]; return true }
      if (Math.abs(m - 2) < 1e-9) return "That goes up, a gradient of $2$. A gradient of $-2$ goes down."
      if (Math.abs(m + 0.5) < 1e-9) return `That is $-${half}$, $1$ down for every $2$ across. We want $2$ down for every $1$ across.`
      return `That gradient is $${Y(nm(rise))} \\div ${X(nm(run))}$. We want $-2$.`
    },
    walk: [{ say: "$-2$ means $2$ down for every $1$ across." }, { say: "From $A$, go $1$ across and $2$ down." }],
  }),
  watch("n-many", "Any $B$ on this line gives $-2$, because the gradient is the same all along.", S => {
    const [bx, by] = saved(S, "nB", [3, 4])
    keys(S); B({ pts: [dot("A", 2, 6, { tex: "A", side: "nw" }), dot("B", bx, by, { tex: "B", side: "ne" }), ...[[3, 4], [4, 2], [5, 0], [1, 8]].filter(p => p[0] !== bx).filter(p => p[1] <= 7).map((p, i) => dot(`m${i}`, p[0], p[1], { col: YELLOW, at: 0.4 + i * 0.35 }))], lines: [thru("l", "A", "B", { at: -9 })] })(S); gradLine()(S)
  }, 5),
]

// ── 5. Gradient from two points ──────────────────────────────────────────

const E = plane(-1, 8, -1, 10)
const A21 = (): Pt => dot("A", 2, 1, { tex: named("A", 2, 1), side: "nw" })
const B69 = (side: Pt["side"] = "nw"): Pt => dot("B", 6, 9, { tex: named("B", 6, 9), side })
const drops = (o: { x?: boolean; y?: boolean } = {}): Line[] => [
  ...(o.x ? [seg("dxa", [2, 1], [2, 0], { col: BLUE, dash: true, at: 0.3, w: 2 }), seg("dxb", [6, 9], [6, 0], { col: BLUE, dash: true, at: 0.5, w: 2 })] : []),
  ...(o.y ? [seg("dya", [2, 1], [0, 1], { col: PINK, dash: true, at: 0.3, w: 2 }), seg("dyb", [6, 9], [0, 9], { col: PINK, dash: true, at: 0.5, w: 2 })] : []),
]
const ln = (id: string, name: string, a: string, b: string, v: string, col: string) => row([atom(`${id}l`, W(name)), op(`${id}e`, "="), atom(`${id}a`, c2(col, a)), op(`${id}m`, "-"), atom(`${id}b`, c2(col, b)), op(`${id}e2`, "="), atom(`${id}v`, c2(col, v))])
const c2 = (col: string, t: string) => (col === BLUE ? X(t) : Y(t))

const FROM: Beat[] = [
  watch("f-coords", "Often you are only given the coordinates, like $A(2, 1)$ and $B(6, 9)$.", S => { keys(S); E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: 0.6 })] })(S) }, 5),
  ask("f-run", `How far across is it from $x = ${X(2)}$ to $x = ${X(6)}$?`, S => { keys(S); E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: -9 }), ...drops({ x: true })] })(S) }, {
    answer: 4, calc: true,
    form: (_S, box) => row([atom("rl", W("run")), op("re", "="), box]),
    slips: [{ v: "6", say: `That is where $B$ is. The run starts at $A$, at $x = ${X(2)}$.` }, { v: "8", say: "That is the rise. The run goes across." }],
    walk: [{ say: `$A$ is at $x = ${X(2)}$ and $B$ is at $x = ${X(6)}$.`, show: S => { E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: -9 }), ...drops({ x: true })], tris: [stepAB("r", [2, 1], [6, 1], { count: 0.4 })] })(S) } }, { say: "The run is the gap between them. Take $2$ from $6$.", tex: `${X("6 - 2")}` }],
  }),
  ask("f-rise", `And how far up is it from $y = ${Y(1)}$ to $y = ${Y(9)}$?`, S => { keys(S); E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: -9 }), ...drops({ y: true })], tris: [stepAB("r", [2, 1], [6, 1], { runTex: "4", at: -9 })] })(S) }, {
    answer: 8, calc: true,
    form: (_S, box) => row([atom("ul", W("rise")), op("ue", "="), box]),
    above: () => ln("rr", "run", "6", "2", "4", BLUE),
    slips: [{ v: "9", say: `That is how high $B$ is. The rise starts level with $A$, at $y = ${Y(1)}$.` }, { v: "4", say: "That is the run. The rise goes up." }],
    walk: [{ say: `$A$ is at $y = ${Y(1)}$ and $B$ is at $y = ${Y(9)}$.`, show: S => { E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: -9 }), ...drops({ y: true })], tris: [stepAB("r", [2, 1], [6, 1], { runTex: "4", at: -9 }), stepAB("u", [6, 1], [6, 9], { count: 0.3 })] })(S) } }, { say: "The rise is the gap between them. Take $1$ from $9$.", tex: `${Y("9 - 1")}` }],
  }),
  askGrad("f-grad", "So what is the gradient of $AB$?", S => { keys(S); E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S) }, {
    rise: 8, run: 4,
    above: () => stack("ab", ln("rr", "run", "6", "2", "4", BLUE), ln("uu", "rise", "9", "1", "8", PINK)),
    walk: [{ say: "The rise goes on top.", show: glowEq("uuv") }, { say: "Divide it by the run.", show: glowEq("rrv") }],
  }),
  watch("f-rule", "The rise is the change in $y$, and the run is the change in $x$.", S => {
    keys(S); E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S)
    S.eqFn = () => row([atom("gl", W("gradient")), op("ge", "="), fr("gf", "9 - 1", "6 - 2", { tcol: PINK, bcol: BLUE }), op("ge2", "="), atom("gv", "2")]); look(S, ["eq"])
  }, 5),
  pickBeat("f-pick", "Which one gives the gradient of $CD$?", S => {
    pickRoom(S); E({ pts: [dot("C", 1, 2, { tex: named("C", 1, 2), side: "se" }), dot("D", 4, 8, { tex: named("D", 4, 8), side: "se" })], lines: [thru("cd", "C", "D", { at: 0.3 })] })(S)
  }, {
    options: ["$\\dfrac{8 - 2}{1 - 4}$", "$\\dfrac{8 - 2}{4 - 1}$", "$\\dfrac{4 - 1}{8 - 2}$"], answer: 1,
    notes: { 0: "The top goes from $C$ to $D$, but the bottom goes from $D$ to $C$.", 2: "That is the run over the rise. The change in $y$ goes on top." },
    rightNote: "Both go the *same way*, from $C$ to $D$.", after: 4200,
  }),
]

// w24_11 Q11(b): A (2, 4), B (5, −2)
const Q11 = plane(-1, 6, -3, 5)
const q11Pts = (): Pt[] => [dot("A", 2, 4, { tex: named("A", 2, 4), side: "ne" }), dot("B", 5, -2, { tex: named("B", 5, -2), side: "e" })]
const q11 = (more: { tris?: Tri[]; lines?: Line[] } = {}) => Q11({ pts: q11Pts(), lines: [seg("ab", [2, 4], [5, -2], { at: -9 }), ...(more.lines ?? [])], tris: more.tris })
const Q11B = "Point $A (2, 4)$ is joined to point $B (5, -2)$ by a straight line.\n(b) Find the gradient of the line $AB$."
// w22_12 Q16(b)(i): P (−2, 1), Q (6, 13)
const Q16b = plane(-3, 7, -1, 14)
const q16bPts = (): Pt[] => [dot("P", -2, 1, { tex: named("P", -2, 1), side: "nw" }), dot("Q", 6, 13, { tex: named("Q", 6, 13), side: "w" })]
const Q16B = "$P$ is the point $(-2, 1)$ and $Q$ is the point $(6, 13)$.\n$M$ is the midpoint of the line $PQ$.\n(b) (i) Find the gradient of the line $PQ$."
// w17_12 Q20(a): P (−3, 10), M (0, 4)
const Q20 = plane(-4, 4, -1, 11)
const q20Pts = (): Pt[] => [dot("P", -3, 10, { tex: named("P", -3, 10), side: "ne" }), dot("M", 0, 4, { tex: named("M", 0, 4), side: "e" })]
const Q20A = "The coordinates of $P$ and $M$ are $(-3, 10)$ and $(0, 4)$.\n(a) Find the gradient of the line $PM$."

const FROM_Q: Beat[] = [
  ...inQuestion(Q11B, [
    qIntro("x4-intro", S => { keys(S); q11()(S) }),
    ask("x4-rise", "Work out the rise from $A$ to $B$.", S => { keys(S); q11({ lines: [seg("da", [2, 4], [0, 4], { col: PINK, dash: true, at: 0.3, w: 2 }), seg("db", [5, -2], [0, -2], { col: PINK, dash: true, at: 0.5, w: 2 })] })(S) }, {
      answer: -6, calc: true, neg: true, dec: true,
      form: (_S, box) => row([atom("ul", W("rise")), op("ue", "="), box]),
      slips: [{ v: "6", say: `From $${Y(4)}$ down to $${Y(-2)}$ is going down, so the rise is negative.` }, { v: "2", say: "$-2 - 4$ is $-6$. Going from $4$ down to $-2$ passes $0$." }, { v: "−2", say: `That is $B$'s $y$. The rise starts level with $A$, at $${Y(4)}$.` }],
      walk: [{ say: `$B$ is at $y = ${Y(-2)}$ and $A$ is at $y = ${Y(4)}$.`, show: S => { q11({ tris: [stepAB("u", [5, 4], [5, -2], { count: 0.4, at: 0.2 })] })(S) } }, { say: "Take $A$'s $y$ from $B$'s, which is $-2 - 4$.", tex: `${Y("-2 - 4")}` }],
    }),
    ask("x4-run", "Now work out the run from $A$ to $B$.", S => { keys(S); q11({ tris: [stepPts("t", "A", "B", { riseTex: "-6", at: -9 })] })(S) }, {
      answer: 3, calc: true, neg: true, dec: true,
      form: (_S, box) => row([atom("rl", W("run")), op("re", "="), box]),
      above: () => ln("uu", "rise", "-2", "4", "-6", PINK),
      slips: [{ v: "5", say: `That is $B$'s $x$. The run starts at $A$, at $x = ${X(2)}$.` }, { v: "−3", say: "That is $2 - 5$. Take $A$ from $B$, the same way as the rise." }],
      walk: [{ say: `$B$ is at $x = ${X(5)}$ and $A$ is at $x = ${X(2)}$.`, show: S => { q11({ lines: [seg("da", [2, 4], [2, 0], { col: BLUE, dash: true, at: 0, w: 2 }), seg("db", [5, -2], [5, 0], { col: BLUE, dash: true, at: 0.2, w: 2 })], tris: [stepPts("t", "A", "B", { riseTex: "-6", at: -9, lit: "run" })] })(S) } }, { say: "Take $A$'s $x$ from $B$'s, the same way as the rise.", tex: `${X("5 - 2")}` }],
    }),
    askGrad("x4-grad", "So what is the gradient of $AB$?", S => { keys(S); q11({ tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S) }, {
      rise: -6, run: 3,
      above: () => stack("ab", ln("uu", "rise", "-2", "4", "-6", PINK), ln("rr", "run", "5", "2", "3", BLUE)),
      walk: [{ say: "Divide the rise by the run.", show: glowEq("uuv", "rrv") }, { say: "Keep the minus sign." }],
    }),
    watch("x4-mark", "On paper, this line of working earns one mark, and $-2$ earns the other.", S => {
      keys(S); q11({ tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S)
      S.eqFn = () => row([atom("gl", W("gradient")), op("ge", "="), fr("gf", "-2 - 4", "5 - 2", { tcol: PINK, bcol: BLUE }), op("ge2", "="), atom("gv", "-2")]); look(S, ["eq"])
    }, 5),
  ]),
  ...inQuestion(Q16B, [
    qIntro("x5-intro", S => { keys(S); Q16b({ pts: q16bPts(), lines: [seg("pq", [-2, 1], [6, 13], { at: 0.4 })] })(S) }),
    askGrad("x5-grad", "This one on your own. Find the gradient of $PQ$.", S => { keys(S); Q16b({ pts: q16bPts(), lines: [seg("pq", [-2, 1], [6, 13], { at: -9 })] })(S) }, {
      rise: 12, run: 8, at: [-2, 1],
      slips: [{ v: "3", say: "$6 - (-2)$ is $6 + 2 = 8$, not $4$." }],
      walk: [
        { say: `The rise is $${Y("13 - 1")}$.`, show: S => { Q16b({ pts: q16bPts(), lines: [seg("pq", [-2, 1], [6, 13], { at: -9 })], tris: [stepAB("t", [-2, 1], [6, 13], { at: 0, lit: "rise" })] })(S) } },
        { say: `The run is $${X("6 - (-2)")}$, which is $6 + 2$.`, show: S => { Q16b({ pts: q16bPts(), lines: [seg("pq", [-2, 1], [6, 13], { at: -9 })], tris: [stepAB("t", [-2, 1], [6, 13], { at: 0, lit: "run" })] })(S) } },
        { say: "Divide the rise by the run." },
      ],
    }),
    watch("x5-mark", `This line of working earns one mark, and $\\frac{3}{2}$ earns the other.`, S => {
      keys(S); Q16b({ pts: q16bPts(), lines: [seg("pq", [-2, 1], [6, 13], { at: -9 })], tris: [stepAB("t", [-2, 1], [6, 13], { at: -9, runTex: "8", riseTex: "12" })] })(S)
      S.eqFn = () => row([atom("gl", W("gradient")), op("ge", "="), fr("gf", "13 - 1", "6 - (-2)", { tcol: PINK, bcol: BLUE }), op("ge2", "="), fr("gv", "3", "2")]); look(S, ["eq"])
    }, 5),
  ]),
  ...inQuestion(Q20A, [
    qIntro("x6-intro", S => { keys(S); Q20({ pts: q20Pts(), lines: [seg("pm", [-3, 10], [0, 4], { at: 0.4 })] })(S) }),
    askGrad("x6-grad", "On your own again. Find the gradient of $PM$.", S => { keys(S); Q20({ pts: q20Pts(), lines: [seg("pm", [-3, 10], [0, 4], { at: -9 })] })(S) }, {
      rise: -6, run: 3, at: [-3, 10],
      walk: [
        { say: `From $P$ to $M$ the rise is $${Y("4 - 10")}$.`, show: S => { Q20({ pts: q20Pts(), lines: [seg("pm", [-3, 10], [0, 4], { at: -9 })], tris: [stepAB("t", [-3, 10], [0, 4], { at: 0, lit: "rise" })] })(S) } },
        { say: `The run is $${X("0 - (-3)")}$.`, show: S => { Q20({ pts: q20Pts(), lines: [seg("pm", [-3, 10], [0, 4], { at: -9 })], tris: [stepAB("t", [-3, 10], [0, 4], { at: 0, lit: "run" })] })(S) } },
        { say: "Divide the rise by the run." },
      ],
    }),
  ]),
]

// ── 6. A missing coordinate ──────────────────────────────────────────────

const Q8B = "Point $A$ and point $B$ are plotted on the grid.\n(b) The coordinates of point $C$ are $(p, -1)$.\nThe gradient of the line $BC$ is $-2$.\nFind the value of $p$."
const yLine = (glow = true): Line => lineAB("ym1", [-4, -1], [8, -1], { col: PINK, dash: true, at: 0.2, glow })
const st1 = (o: Partial<Tri> = {}): Tri => stepAB("s1", [4, 3], [5, 1], { runTex: "1", riseTex: "-2", ...o })
// the second step is the same as the first: its sizes are not written again
const st2 = (o: Partial<Tri> = {}): Tri => stepAB("s2", [5, 1], [6, -1], { ...o })

// s17_12 Q16(b): A (0, 3), B (1, 5), C (p, −1), gradient −3/4
const Q17 = plane(-1, 10, -2, 6)
const q17Pts = (): Pt[] => [dot("A", 0, 3, { tex: named("A", 0, 3), side: "nw" }), dot("B", 1, 5, { tex: named("B", 1, 5), side: "ne" })]
const Q17B = "$A$ is the point $(0, 3)$, $B$ is the point $(1, 5)$ and $C$ is the point $(p, -1)$.\n(b) The gradient of the line $BC$ is $-\\dfrac{3}{4}$.\nFind the value of $p$."
const yLine17 = (): Line => lineAB("ym1", [-1, -1], [10, -1], { col: PINK, dash: true, at: -9 })
const big1 = (o: Partial<Tri> = {}): Tri => stepAB("b1", [1, 5], [5, 2], { runTex: "4", riseTex: "-3", ...o })
const big2 = (o: Partial<Tri> = {}): Tri => stepAB("b2", [5, 2], [9, -1], { runTex: "4", riseTex: "-3", ...o })

const MISSING: Beat[] = [
  ...inQuestion(Q8B, [
    qIntro("x7-intro", S => { keys(S); Q8({ pts: q8Pts() })(S) }, { say: "Here is part (b) of an earlier question. Read it first." }),
    watch("x7-line", `$C$ has $y = ${Y(-1)}$, so it is somewhere on this line.`, S => { keys(S); Q8({ pts: q8Pts(), lines: [yLine()] })(S) }, 4.4),
    watch("x7-mean", "A gradient of $-2$ means $2$ down for every $1$ across.", S => { keys(S); Q8({ pts: q8Pts(), lines: [yLine(false)], tris: [st1({ at: 0.4 })] })(S) }, 4.8),
    tapGraph("x7-s1", "Move $1$ right from $B$. Tap where the line is.", S => { keys(S); Q8({ pts: q8Pts(), lines: [yLine(false)], tap: "grid", want: ["5,1"] })(S) }, {
      check: (_S, h) => (h.x === 5 && h.y === 1 ? true : h.x === 6 && h.y === 1 ? "That is $2$ right. Move only $1$ right, then $2$ down." : h.x === 5 && h.y === 2 ? "That is only $1$ down. The line goes $2$ down each time." : `From $B$, go $1$ right and $2$ down.`),
      then: S => { Q8({ pts: [...q8Pts(), dot("k1", 5, 1, { col: YELLOW })], lines: [yLine(false)], tris: [st1({ at: 0 })] })(S) },
      walk: [{ say: "From $B$, go $1$ across to the right." }, { say: "Then $2$ down." }],
    }),
    tapGraph("x7-s2", "Now move $1$ right from there. Tap where the line is.", S => { keys(S); Q8({ pts: [...q8Pts(), dot("k1", 5, 1, { col: YELLOW })], lines: [yLine(false)], tris: [st1({ at: -9 })], tap: "grid", want: ["6,-1"] })(S) }, {
      check: (_S, h) => (h.x === 6 && h.y === -1 ? true : "From the yellow point, go $1$ right and $2$ down again."),
      then: S => { Q8({ pts: [...q8Pts(), dot("k1", 5, 1, { col: YELLOW }), dot("C", 6, -1, { tex: "C", side: "se", col: YELLOW })], lines: [yLine(false), lineAB("bc", [4, 3], [6, -1], { at: 0.3 })], tris: [st1({ at: -9 }), st2({ at: 0 })] })(S) },
      walk: [{ say: "From the yellow point, go $1$ right and $2$ down." }],
    }),
    ask("x7-p", "$C$ is at $(p, -1)$. So what is $p$?", S => { keys(S); Q8({ pts: [...q8Pts(), dot("C", 6, -1, { tex: "C", side: "se", col: YELLOW, ring: YELLOW })], lines: [yLine(false), lineAB("bc", [4, 3], [6, -1], { at: -9 })], tris: [st1({ at: -9 }), st2({ at: -9 })] })(S) }, {
      answer: 6, calc: true,
      form: (_S, box) => row([atom("pl", "p"), op("pe", "="), box]),
      slips: [{ v: "2", say: "That is how far across from $B$. $B$ is at $x = 4$." }],
      walk: [{ say: "$p$ is $C$'s $x$.", show: S => { Q8({ pts: [...q8Pts(), dot("C", 6, -1, { tex: "C", side: "se", col: YELLOW, ring: YELLOW })], lines: [yLine(false), lineAB("bc", [4, 3], [6, -1], { at: -9 })], tris: [stepAB("w", [0, -1], [6, -1], { count: 0.35 })] })(S) } }, { say: "Read how far across $C$ is from the origin." }],
    }),
    watch("x7-mark", "Drawing this line through $B$, or marking $C$ at $(6, -1)$, earns the first mark.", S => {
      keys(S); Q8({ pts: [...q8Pts(), dot("C", 6, -1, { tex: named("C", 6, -1), side: "se" })], lines: [yLine(false), lineAB("bc", [4, 3], [6, -1], { at: -9, glow: true })] })(S)
    }, 5),
  ]),
  ...inQuestion(Q17B, [
    qIntro("x8-intro", S => { keys(S); Q17({ pts: q17Pts() })(S) }),
    ask("x8-p", "This one on your own. Find $p$.", S => { keys(S); Q17({ pts: q17Pts() })(S) }, {
      answer: 9, calc: true, neg: true, dec: true, wait: 3600,
      form: (_S, box) => row([atom("pl", "p"), op("pe", "="), box]),
      slips: [
        { v: "8", say: "That is how far across from $B$. $B$ is at $x = 1$, so add the $1$." },
        { v: "5.5", say: `$-\\frac{3}{4}$ is $${Y(3)}$ down for every $${X(4)}$ across, not $4$ down for every $3$.` },
        { v: "4.5", say: `$-\\frac{3}{4}$ is $${Y(3)}$ down for every $${X(4)}$ across, not $4$ down for every $3$.` },
        { v: "−7", say: "To go down with a negative gradient, go to the right of $B$." },
        { v: "5", say: "That is one step, down to $y = 2$. Keep going, down to $-1$." },
        { v: "6", say: "$6$ is how far down it goes. How far across is that?" },
      ],
      then: S => { Q17({ pts: [...q17Pts(), dot("C", 9, -1, { tex: "C", side: "se", col: YELLOW })], lines: [yLine17()], tris: [big1({ at: 0 }), big2({ at: 0.5 })] })(S) },
      walk: [
        { say: "$C$ has $y = -1$. How far down is that from $B$?", show: S => { Q17({ pts: q17Pts(), lines: [yLine17()], tris: [stepAB("c", [1, 5], [1, -1], { at: 0 })] })(S) } },
        { say: `$-\\frac{3}{4}$ means $${Y(3)}$ down for every $${X(4)}$ across.`, show: S => { Q17({ pts: q17Pts(), lines: [yLine17()], tris: [big1({ at: 0 })] })(S) } },
        { say: "How many of those steps reach $y = -1$? Start from $B$'s $x$.", show: S => { Q17({ pts: q17Pts(), lines: [yLine17()], tris: [big1({ at: -9 }), big2({ at: 0 })] })(S) } },
      ],
    }),
    watch("x8-mark", "On paper, this equation earns the first mark, and $p = 9$ the second.", S => {
      keys(S); Q17({ pts: [...q17Pts(), dot("C", 9, -1, { tex: named("C", 9, -1), side: "se" })], lines: [yLine17(), lineAB("bc", [1, 5], [9, -1], { at: 0.2 })] })(S)
      S.eqFn = () => row([fr("ef", "-1 - 5", "p - 1", { tcol: PINK, bcol: BLUE }), op("ee", "="), atom("em", "-"), fr("eg", "3", "4")]); look(S, ["eq"])
    }, 5.4),
  ]),
]

// ── check yourself ───────────────────────────────────────────────────────

const readPt = (id: string, text: string, x: number, y: number, n: string): Beat => {
  const base = (more: Pt[] = [], tris: Tri[] = []) => C({ pts: [dot(n, x, y, { tex: n, side: x < 0 ? "nw" : "ne" }), ...more], tris })
  return askCoord(id, text, S => { keys(S); base()(S) }, {
    x, y,
    walk: [
      { say: `Start at the origin. How far across is $${n}$, and which way?`, show: base([], [stepAB("wr", [0, 0], [x, 0], { at: 0 })]) },
      { say: "Then how far up or down?", show: base([], [stepAB("wr", [0, 0], [x, 0], { at: -9 }), stepAB("wu", [x, 0], [x, y], { at: 0 })]) },
    ],
  })
}
type Named = [string, number, number]
/** The gradient through two points, with no step drawn: from a picture, or from their coordinates. */
const gradOf = (id: string, text: string, P: ReturnType<typeof plane>, [a, ax, ay]: Named, [b, bx, by]: Named, coords: boolean): Beat => {
  const down = by < ay
  const base = (tris: Tri[] = []) => P({
    pts: [dot(a, ax, ay, { tex: coords ? named(a, ax, ay) : a, side: down ? "ne" : "nw" }), dot(b, bx, by, { tex: coords ? named(b, bx, by) : b, side: down ? "ne" : "nw" })],
    lines: [thru("l", a, b, { at: coords ? 0.5 : 0.2 })], tris,
  })
  return askGrad(id, text, S => { keys(S); base()(S) }, {
    rise: by - ay, run: bx - ax, at: [ax, ay],
    walk: [
      { say: `How far up or down is it from $${a}$ to $${b}$? That is the rise.`, show: base([stepAB("t", [ax, ay], [bx, by], { at: 0, lit: "rise" })]) },
      { say: "How far across is it? That is the run.", show: base([stepAB("t", [ax, ay], [bx, by], { at: -9, lit: "run" })]) },
      { say: "Divide the rise by the run." },
    ],
  })
}
/** Drag B so that the line from A has this gradient (its rise and run). */
const makeGrad = (id: string, text: string, A: Vec, from: Vec, [up, across]: Vec, tex: string): Beat => {
  const base = (tris: Tri[] = []) => B({ pts: [dot("A", A[0], A[1], { tex: "A", side: "nw" }), grab("B", from[0], from[1], lattice(-1, 9, -1, 7, [A]), { tex: "B", side: "ne" })], lines: [thru("l", "A", "B", { at: 0.3 })], tris, dragWant: { B: `${A[0] + across},${A[1] + up}` } })
  return dragPt(id, text, S => { keys(S); base()(S) }, {
    check: (_S, x, y, done) => {
      if (!done) return null
      const run = x - A[0], rise = y - A[1], want = up / across
      if (run === 0) return "That is straight up and down. Move it across too."
      const m = rise / run
      if (Math.abs(m - want) < 1e-9) return true
      if (Math.abs(m + want) < 1e-9) return want < 0 ? "That goes up. A negative gradient goes down." : "That goes down. A positive gradient goes up."
      if (Math.abs(m * want - 1) < 1e-9) return "You used the run over the rise. The rise goes on top."
      return `Here the rise is $${Y(nm(rise))}$ and the run is $${X(nm(run))}$. That is not $${tex}$.`
    },
    walk: [{ say: `$${tex}$ is $${Y(Math.abs(up))}$ ${up < 0 ? "down" : "up"} for every $${X(across)}$ across.` }, { say: `From $A$, go $${X(across)}$ across, then $${Y(Math.abs(up))}$ ${up < 0 ? "down" : "up"}.` }],
  })
}
/** B is known, C is (p, y1), and the gradient of BC is m. */
const findP = (id: string, text: string, [bx, by]: Vec, y1: number, m: number): Beat => {
  const P = plane(-1, 7, -1, 9), rise = y1 - by, run = rise / m, k = Math.abs(m), way = m < 0 ? "down" : "up"
  const base = (lines: Line[] = [], tris: Tri[] = []) => P({ pts: [dot("B", bx, by, { tex: named("B", bx, by), side: "ne" })], lines, tris })
  const yl = lineAB("yl", [-1, y1], [7, y1], { col: PINK, dash: true, at: 0 })
  return ask(id, text, S => { keys(S); base()(S) }, {
    answer: bx + run, calc: true, neg: true, dec: true,
    form: (_S, box) => row([atom("pl", "p"), op("pe", "="), box]),
    slips: [
      { v: String(run), say: `That is how far across from $B$. $B$ is at $x = ${bx}$, so add that on.` },
      { v: String(bx - run).replace("-", "−"), say: "That is to the left of $B$. Which way does this gradient go?" },
      { v: String(bx + Math.abs(rise) * k), say: `It goes $${Y(k)}$ ${way} for every $${X(1)}$ across, not the other way.` },
      { v: String(Math.abs(rise)), say: `That is how far ${way} it goes. How far across is that?` },
    ],
    walk: [
      { say: `$C$ has $y = ${y1}$. How far ${way} is that from $B$?`, show: base([yl], [stepAB("u", [bx, by], [bx, y1], { at: 0 })]) },
      { say: `The gradient means $${Y(k)}$ ${way} for every $${X(1)}$ across.`, show: base([yl], [stepAB("s", [bx, by], [bx + 1, by + m], { at: 0 })]) },
      { say: "So how far across is it? Start from $B$'s $x$." },
    ],
  })
}
const CHECK = checkUp("c", [
  pictured("reading coordinates",
    ["Write down the coordinates of the point $P$.", readPt("c1", "What are the coordinates of $P$?", -3, 4, "P")],
    ["Write down the coordinates of the point $Q$.", readPt("c1-like", "One more. What are the coordinates of $Q$?", 5, -2, "Q")]),
  pictured("gradient from a picture",
    ["The line passes through $A$ and $B$.\nFind the gradient of the line.", gradOf("c2", "What is the gradient of this line?", B, ["A", 1, 6], ["B", 5, 0], false)],
    ["The line passes through $A$ and $B$.\nFind the gradient of the line.", gradOf("c2-like", "One more. What is the gradient?", B, ["A", 1, 2], ["B", 7, 5], false)]),
  pictured("gradient from coordinates",
    ["$A$ is the point $(-1, 3)$ and $B$ is the point $(5, -9)$.\nFind the gradient of the line $AB$.", gradOf("c3", "Find the gradient of $AB$.", plane(-3, 7, -10, 4), ["A", -1, 3], ["B", 5, -9], true)],
    ["$A$ is the point $(-4, 1)$ and $B$ is the point $(2, 10)$.\nFind the gradient of the line $AB$.", gradOf("c3-like", "One more. Find the gradient of $AB$.", plane(-6, 4, -1, 11), ["A", -4, 1], ["B", 2, 10], true)]),
  pictured("drawing a gradient",
    ["$A$ is a point on the grid.\nThe gradient of the line $AB$ is $\\frac{3}{2}$.", makeGrad("c4", "Drag $B$ so that the gradient is $\\tfrac{3}{2}$.", [2, 1], [7, 2], [3, 2], "\\frac{3}{2}")],
    ["$A$ is a point on the grid.\nThe gradient of the line $AB$ is $-\\frac{1}{2}$.", makeGrad("c4-like", "One more. Make the gradient $-\\tfrac{1}{2}$.", [1, 5], [5, 6], [-1, 2], "-\\frac{1}{2}")]),
  pictured("a missing coordinate",
    ["$B$ is the point $(1, 1)$ and $C$ is the point $(p, 7)$.\nThe gradient of the line $BC$ is $3$.\nFind the value of $p$.", findP("c5", "Find $p$.", [1, 1], 7, 3)],
    ["$B$ is the point $(2, 8)$ and $C$ is the point $(p, 2)$.\nThe gradient of the line $BC$ is $-2$.\nFind the value of $p$.", findP("c5-like", "One more. Find $p$.", [2, 8], 2, -2)]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, the gradient of a line is its rise divided by its run.",
    enter: S => {
      open(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          `A point $(${X("x")}, ${Y("y")})$ is $${X("x")}$ across and $${Y("y")}$ up from the origin. Negatives go left and down.`,
          `The gradient is $\\dfrac{${Y("\\text{rise}")}}{${X("\\text{run}")}}$, going from one point on the line to another.`,
          "A line going up has a positive gradient, a line going down a negative one, and a flat line has gradient $0$.",
          "A straight line has the same gradient all the way along.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...COORDS, ...COORD_Q, ...STEEP, ...GRAD, ...GRAD_Q, ...DOWN, ...FROM, ...FROM_Q, ...MISSING, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["c-play", "Coordinates"],
  ["s-play", "How steep is a line?"],
  ["g-name", "Gradient"],
  ["n-down", "Lines that go down"],
  ["f-coords", "Gradient from two points"],
  ["x7-intro", "A missing coordinate"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)

