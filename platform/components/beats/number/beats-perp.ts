/**
 * Parallel and perpendicular lines (3.6, 3.7), on the number board's
 * coordinate plane.
 *
 * The step again. Parallel lines take the same step, so they have the same
 * gradient: the student drags a line until it is parallel, then slides a
 * parallel line through a point and finds its equation (the gradient, then a
 * point put in). Perpendicular lines cross at a right angle: the step turns
 * a quarter turn, so its run and rise swap and the new rise goes the other
 * way. The gradient turns upside down and its sign changes (the two
 * multiply to −1). The student turns a line until it is square, then finds
 * perpendicular lines' equations. Last, the perpendicular bisector: through
 * the midpoint, at a right angle.
 *
 * The first exam question of each kind is done together. The next ones are
 * written line by line on the open board, where a wrong line is drawn beside
 * the right one. Five mixed questions at the end.
 *
 * Exam questions (read from the printed papers, marks from the mark
 * schemes): s12_11 Q20(a) Lines 1 and 3 [1]; w25_22 Q18 (a) 1/5 [1],
 * (b)(i) show B is (0, −3) [3] (M1 their 1/5, M1 putting in (15, 0), A1),
 * (b)(ii) C (7.2, 0) [5] (B1 midpoint (7.5, −1.5), M1 −1/their 1/5, M1
 * putting in the midpoint, M1dep y = 0, or B4 for y = −5x + 36); w25_21
 * Q16(b) −1/3 [1] (FT −1/their 3); s25_12 Q17(b) y = 5x/3 − 3 [3] (B1
 * gradient, M1 putting in (6, 7)); s24_11 Q23(c) y = 3x/2 + 8 [4] (M1 grad
 * AB, M1FT perpendicular, M1FT putting in A); s25_13 Q21 y = −2x/5 + 22/5 or
 * 5y + 2x = 22 [4] (M1 5/2, M1FT −2/5, M1FT putting in (1, 4)); s22_21
 * Q11(b) y = x/4 + 1/2 [5] (B1 midpoint (2, 1), M1 grad PQ, M1 −1/their
 * −4, M1 putting in).
 *
 * Colours: x values and runs blue, y values and rises pink, points to drag
 * and c yellow, lines chalk (the student's line yellow), green only when
 * right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import { type Vec } from "../geometry"
import { type Scene, YELLOW, PINK, GREEN, algValue, gcd } from "./scene"
import { type Beat, type Walk, look, watch, ask, askAlg, pickBeat, tapGraph, dragPt, inQuestion, qIntro, withSay, stack } from "./kit"
import { X, Y, nm, coord, named, paired, plane, keys, open, pickRoom, glowEq, dot, grab, lattice, along, upDown, thru, lineAB, lineMC, seg, stepPts, stepAB, askCoord, askGrad, rightMark, drawLine, type Pt, type Line } from "./coord-kit"
import { asked, checkUp, lookBack, pictured, practise } from "./open-kit"
import { speak } from "./openboard"
import { lineKind, perpPart, readPart, samePart, stepPart } from "./openlineq"

const W = (t: string) => `\\text{${t}}`
const C = (t: string | number) => `{\\color{${YELLOW}}${t}}`
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = () => f(); look(S, ["eq"]) }
const ok = `\\;{\\color{${GREEN}}\\checkmark}`
/** a fraction in KaTeX, the minus in front */
const fr = (t: number, b: number) => `${t * b < 0 ? "-" : ""}\\frac{${Math.abs(t)}}{${Math.abs(b)}}`
/** rise over run, pink over blue */
const rr = (rise: number | string, run: number | string) => `\\frac{${Y(rise)}}{${X(run)}}`

/** y = mx + c written out (m as KaTeX, c yellow) */
const yEq = (m: string, c: string | number, id = "y"): ENode => {
  const cs = typeof c === "number" ? (c < 0 ? `- ${C(nm(-c))}` : c === 0 ? "" : `+ ${C(nm(c))}`) : `+ ${C(c)}`
  return row([atom(`${id}y`, "y"), op(`${id}e`, "="), atom(`${id}r`, `${m === "1" ? "" : m === "-1" ? "-" : m}x ${cs}`)])
}
/** the same line? (a typed right side, tried at a few x) */
const notesFor = (m: number, c: number) => (t: string): string | undefined => {
  const at = (f: (x: number) => number) => [0.5, 1.7, 3.1].every(x => { const v = typedAt(t, x); return v !== null && Math.abs(v - f(x)) < 1e-6 })
  if (at(x => m * x - c)) return "Check the sign of $c$."
  if (at(x => -m * x + c)) return "Check the sign of the gradient."
  if (m !== 0 && at(x => x / m + c)) return "That gradient is upside down."
  if (at(x => m * x)) return "You still need $c$."
  return undefined
}
const typedAt = (t: string, x: number) => algValue(t, { x })

/** A perpendicular gradient to type: the usual two slips (sign kept, not turned over), and the parallel one. */
const perpSlips = (m: number) => {
  const out = [{ v: String(1 / m), say: "Turned upside down, yes. Now change its sign too." }, { v: String(-m), say: "The sign has changed. Now turn it upside down too." }]
  if (m !== -m) out.push({ v: String(m), say: "That is the same gradient, which makes a parallel line." })
  return out
}
/** A wrong perpendicular gradient, drawn through the origin beside the line it should be square to. */
const notSquare = (m: number) => (S: Scene, typed: string): string | null => {
  const v = Number(typed.replace(/−/g, "-"))
  if (!Number.isFinite(v) || Math.abs(v + 1 / m) < 0.02) return null
  if (Math.abs(v - m) > 1e-6) drawLine(S, "mine", [0, 0], v)
  return `A line with gradient $${nm(v)}$ goes like this. That isn't a right angle.`
}
const perpWalk = (top: number, bot: number): Walk => [
  { say: `Write the gradient as a fraction, $${fr(top, bot)}$.` },
  { say: "Turn the fraction upside down, then change its sign." },
]

// ── 1. Parallel lines ────────────────────────────────────────────────────

const P1 = plane(-5, 6, -4, 6)
const two = (o: { steps?: boolean; glow?: boolean } = {}) => P1({
  lines: [lineMC("a", 0.5, 3, { at: -9, glow: o.glow }), lineMC("b", 0.5, -3, { at: -9, glow: o.glow })],
  tris: o.steps ? [stepAB("s1", [-4, 1], [-2, 2], { runTex: "2", riseTex: "1", at: 0.3 }), stepAB("s2", [2, -2], [4, -1], { runTex: "2", riseTex: "1", at: 0.9 })] : [],
})
// the student's parallel line: P fixed, Q dragged; the white line y = 2x − 3
const pq = (q: Vec, o: { drag?: boolean; steps?: boolean } = {}) => P1({
  pts: [dot("P", -3, 0, { tex: "P", side: "nw", col: YELLOW }), o.drag ? grab("Q", q[0], q[1], lattice(-5, 6, -4, 6, [[-3, 0]]), { tex: "Q", side: "ne" }) : dot("Q", q[0], q[1], { tex: "Q", side: "ne", col: YELLOW })],
  lines: [lineMC("w", 2, -3, { at: -9 }), thru("y", "P", "Q", { col: YELLOW, at: -9 })],
  tris: [stepPts("t", "P", "Q", { auto: true, at: -9 }), ...(o.steps ? [stepAB("tw", [1, -1], [1 + (q[0] + 3), -1 + q[1]], { auto: true, at: 0.3 })] : [])],
  dragWant: o.drag ? { Q: "-2,2" } : undefined,
})
// tap the parallel one: L is y = 3x − 2 (glowing), three more
const P2 = plane(-5, 5, -5, 8)
const tapLines = (o: { lit?: string; tap?: boolean } = {}): Line[] => [
  lineMC("L", 3, -2, { at: -9, glow: true, name: "$L$" }),
  lineMC("a", -3, 1, { at: -9, glow: o.lit === "a" }), lineMC("b", 3, 4, { at: -9, glow: o.lit === "b" }), lineMC("c", 1, 2, { at: -9, glow: o.lit === "c" }),
]
// y = 4x − 1, and the parallel line through P(1, −3) found by sliding its c
const P3 = plane(-3, 4, -8, 5)
const slideBoard = (c: number, o: { drag?: boolean; done?: boolean } = {}) => (S: Scene) => {
  const Cp = o.drag ? grab("C", 0, c, upDown(0, -8, 1), { side: "nw" }) : dot("C", 0, c, { col: YELLOW })
  P3({
    pts: [dot("P", 1, -3, { tex: named("P", 1, -3), side: "e", col: PINK, ring: o.done ? undefined : PINK }), Cp, dot("S", 1, c + 4, { col: YELLOW })],
    lines: [lineMC("g", 4, -1, { at: -9 }), thru("y", "C", "S", { col: YELLOW, at: -9 })],
    tris: [stepPts("t", "C", "S", { runTex: "1", riseTex: "4", at: -9 })],
    dragWant: o.drag ? { C: "0,-7" } : undefined,
  })(S)
}
const slideLive = (dm: number, dx = 1) => (S: Scene, id: string, _x: number, y: number) => {
  if (id !== "C") return
  const sp = S.graph?.pts.find(p => p.id === "S")
  if (sp) sp.y = y + dm * dx
}

// s12_11 Q20: four lines; Line 4 is 2y − 8 = 3x, so y = 3x/2 + 4
const S12 = plane(-5, 5, -4, 8)
const s12Lines = (lit: string[] = []): Line[] => [
  lineMC("l1", 2, 4, { at: -9, name: "Line $1$", glow: lit.includes("l1") }), lineMC("l2", -1, 2, { at: -9, name: "Line $2$", glow: lit.includes("l2") }),
  lineMC("l3", 2, -1, { at: -9, name: "Line $3$", glow: lit.includes("l3") }), lineMC("l4", 1.5, 4, { at: -9, name: "Line $4$", glow: lit.includes("l4") }),
]
const S12A = "Here are the equations of four straight lines.\nLine 1: $y = 2x + 4$\nLine 2: $y = 2 - x$\nLine 3: $y = 2x - 1$\nLine 4: $2y - 8 = 3x$\n(a) Which two lines are parallel?"
const lineCheck = (S: Scene, line: string | undefined, other?: string): true | string => {
  if (line === "l1" || line === "l3") {
    if (other && line === other) return "You have tapped that one. Tap the other one."
    S.saved.s12 = line; return true
  }
  if (line === "l2") return "Line 2 is $y = 2 - x$, so its gradient is $-1$."
  if (line === "l4") return "Rearrange Line 4 first. $2y = 3x + 8$, so its gradient is $\\frac{3}{2}$."
  return "Tap one of the lines."
}

// w25_22 Q18: L is y = x/5 + 3, M is parallel through A (15, 0), B (0, −3); N the perpendicular bisector of AB, C (7.2, 0)
const W18 = plane(-2, 16, -4, 5)
const w18 = (o: { m?: boolean; ring?: string; n?: boolean; mid?: boolean; cpt?: boolean; bKnown?: boolean } = {}) => W18({
  pts: [
    ...(o.m !== false ? [dot("A", 15, 0, { tex: named("A", 15, 0), side: "n", ring: o.ring === "A" ? YELLOW : undefined }), dot("B", 0, -3, { tex: o.bKnown ? named("B", 0, -3) : "B", side: "se", ring: o.ring === "B" ? YELLOW : undefined })] : []),
    ...(o.mid ? [dot("Mi", 7.5, -1.5, { col: YELLOW, ring: o.ring === "Mi" ? YELLOW : undefined })] : []),
    ...(o.cpt ? [dot("Cp", 7.2, 0, { tex: "C", side: "ne", col: GREEN })] : []),
  ],
  lines: [
    lineMC("L", 0.2, 3, { at: -9, name: "$L$" }),
    ...(o.m !== false ? [lineMC("M", 0.2, -3, { at: -9, name: "$M$" })] : []),
    ...(o.n ? [lineMC("N", -5, 36, { at: 0.2, name: "$N$", col: YELLOW })] : []),
  ],
  areas: o.n ? [rightMark("rm", [7.5, -1.5], [1, 0.2], [1, -5], { at: 1.2 })] : [],
})
const W18A = "The equation of line $L$ is $y = \\frac{x}{5} + 3$.\n(a) Write down the gradient of line $L$."
const W18AB = "The equation of line $L$ is $y = \\frac{x}{5} + 3$.\n(b) Line $M$ is parallel to line $L$.\nLine $M$ crosses the $x$-axis at point $A$ and the $y$-axis at point $B$.\nThe coordinates of point $A$ are $(15, 0)$.\n(i) Show that the coordinates of point $B$ are $(0, -3)$."
const W18ABs = "(i) Show that the coordinates of point $B$ are $(0, -3)$."
const W18Cs = "(ii) Line $N$ is the perpendicular bisector of the line joining point $A$ and point $B$.\nLine $N$ crosses the $x$-axis at point $C$.\nFind the coordinates of point $C$."
const W18C = "The equation of line $L$ is $y = \\frac{x}{5} + 3$.\n(b) Line $M$ is parallel to line $L$.\nLine $M$ crosses the $x$-axis at point $A$ and the $y$-axis at point $B$.\nThe coordinates of point $A$ are $(15, 0)$.\n(ii) Line $N$ is the perpendicular bisector of the line joining point $A$ and point $B$.\nLine $N$ crosses the $x$-axis at point $C$.\nFind the coordinates of point $C$."

const PARALLEL: Beat[] = [
  watch("pa-two", "These two lines never meet, however far they go. Lines like this are *parallel*.", S => { open(S); P1({ lines: [lineMC("a", 0.5, 3, { at: 0.3 }), lineMC("b", 0.5, -3, { at: 1.1 })] })(S) }, 5),
  askGrad("pa-m1", "What is the gradient of the top line?", S => { keys(S); P1({ lines: [lineMC("a", 0.5, 3, { at: -9, glow: true }), lineMC("b", 0.5, -3, { at: -9 })], tris: [stepAB("s1", [-4, 1], [-2, 2], { runTex: "2", riseTex: "1", at: 0.3 })] })(S) }, {
    rise: 1, run: 2, walk: [{ say: `Its step goes $${X(2)}$ across and $${Y(1)}$ up.` }, { say: "Divide the rise by the run." }],
  }),
  askGrad("pa-m2", "What is the gradient of the bottom line?", S => { keys(S); two({ steps: true })(S) }, {
    rise: 1, run: 2, at: [2, -2], wait: 4400,
    then: S => { two({ steps: true, glow: true })(S); speak(S, "Parallel lines have the *same gradient*.") },
    walk: [{ say: `Its step goes $${X(2)}$ across and $${Y(1)}$ up too.` }, { say: "Divide the rise by the run." }],
  }),
  dragPt("pa-drag", "Drag $Q$ so the yellow line is parallel to the white one.", S => { keys(S); pq([0, 1], { drag: true })(S) }, {
    check: (S, x, y, done) => {
      if (!done) return null
      const run = x + 3, rise = y
      if (run === 0) return "That line is upright. Make it slope like the white line."
      const m = rise / run
      if (Math.abs(m - 2) < 1e-9) { S.saved.pq = [x, y]; return true }
      if (m < 0) return "The white line goes up. Make yours go up too."
      if (m > 2) return "That is steeper than the white line. Make it rise less for each step across."
      return "That is less steep than the white line. Make it rise more for each step across."
    },
    then: S => { pq((S.saved.pq as Vec | undefined) ?? [-2, 2], { steps: true })(S); speak(S, "Both lines have gradient $2$, so they are parallel.") }, wait: 4400,
    walk: [{ say: `The white line goes $${X(1)}$ across and $${Y(2)}$ up.` }, { say: `From $P$, go $${X(1)}$ across and $${Y(2)}$ up.` }],
  }),
  tapGraph("pa-tap", "Tap the line that is parallel to $L$.", S => { open(S); P2({ lines: tapLines(), tap: "line", want: ["b:0"] })(S) }, {
    check: (_S, h) => (h.line === "b" ? true : h.line === "L" ? "That is $L$ itself. Tap another line." : h.line === "a" ? "That one goes down, and $L$ goes up." : "That one is less steep than $L$."),
    then: S => P2({ lines: tapLines({ lit: "b" }) })(S),
    walk: [{ say: "A parallel line never meets $L$. It goes up just as steeply." }],
  }),
  pickBeat("pa-pick", "Which line is parallel to $y = 2x + 5$?", S => { pickRoom(S); P2({ lines: [lineMC("g", 2, 5, { at: -9 })] })(S); show(() => yEq("2", 5))(S) }, {
    options: ["$y = 5x + 2$", "$y = 2x - 3$", "$y = -2x + 5$"], answer: 1,
    notes: { 0: "Its gradient is $5$, the number in front of $x$.", 2: "Its gradient is $-2$, so it goes down." },
    then: S => P2({ lines: [lineMC("g", 2, 5, { at: -9 }), lineMC("h", 2, -3, { at: 0.1, col: YELLOW })] })(S),
    rightNote: "The gradients are the same. Only $c$ is different.", after: 4400,
  }),
  ask("pa-m", "A line is parallel to $y = 4x - 1$. What is its gradient?", S => { keys(S); P3({ lines: [lineMC("g", 4, -1, { at: 0.2 })] })(S) }, {
    answer: 4, neg: true,
    above: () => yEq("4", -1),
    form: (_S, box) => row([atom("ql", W("gradient")), op("qe", "="), box]),
    slips: [{ v: "-1", say: "$-1$ is $c$, where the line crosses the $y$-axis. The gradient is the number in front of $x$." }, { v: "-4", say: "Parallel lines go the same way, so the sign stays." }],
    walk: [{ say: "Parallel lines have the same gradient.", show: glowEq("yr") }, { say: "The gradient of $y = 4x - 1$ is the number in front of $x$." }],
  }),
  dragPt("pa-slide", "It also passes through $P(1, -3)$. Slide it there.", S => { keys(S); slideBoard(0, { drag: true })(S); show(() => yEq("4", "c"))(S) }, {
    live: slideLive(4),
    check: (_S, _x, y, done) => (!done ? null : y === -7 ? true : y > -7 ? "Not through $P$ yet. Slide it down." : "Not through $P$ yet. Slide it up."),
    walk: [{ say: "Drag the yellow point on the $y$-axis down." }, { say: "Stop when the line goes through $P$." }],
  }),
  ask("pa-c", `Check it by putting $P$ in. What does $${Y(-3)} = 4 \\times ${X(1)} + c$ give for $c$?`, S => { keys(S); slideBoard(-7, { done: true })(S) }, {
    answer: -7, neg: true, calc: true,
    above: () => row([atom("a", Y(-3)), op("e", "="), atom("b", "4"), op("p", "+"), atom("c", C("c"))]),
    form: (_S, box) => row([atom("cl", C("c")), op("ce", "="), box]),
    slips: [{ v: "1", say: "Moving $4$ across takes it away, so it is $-3 - 4$." }, { v: "7", say: "$-3 - 4$ is negative." }],
    walk: [{ say: "Move the $4$ across.", show: glowEq("b") }, { say: "It becomes $-4$, so it is $-3 - 4$." }],
  }),
  askAlg("pa-eq", "So what is the equation of the line?", S => { keys(S); slideBoard(-7, { done: true })(S) }, {
    target: "4x−7", vars: ["x"], form: "any", lead: "y",
    above: () => row([atom("gm", Y("m")), op("ge", "="), atom("gv", "4"), atom("gs", "\\quad"), atom("hc", C("c")), op("he", "="), atom("hv", "-7")]),
    notes: notesFor(4, -7),
    walk: [{ say: "The gradient is $4$.", show: glowEq("gv") }, { say: `$c$ is $${C(-7)}$.`, show: glowEq("hv") }, { say: `Write $y = ${Y("m")}x + ${C("c")}$ with those in.` }],
  }),
  ...inQuestion(S12A, [
    qIntro("x1-intro", S => { open(S); S12({ lines: s12Lines() })(S) }),
    tapGraph("x1-a", "Tap one of the two parallel lines.", S => { open(S); S12({ lines: s12Lines(), tap: "line", want: ["l1:0"] })(S) }, {
      check: (S, h) => lineCheck(S, h.line),
      then: S => S12({ lines: s12Lines([String(S.saved.s12)]) })(S),
      walk: [{ say: "Parallel lines have the same gradient. Look for two the same." }],
    }),
    tapGraph("x1-b", "Now tap the other one.", S => { const first = String(S.saved.s12 ?? "l1"); open(S); S12({ lines: s12Lines([first]), tap: "line", want: [first === "l1" ? "l3:0" : "l1:0"] })(S) }, {
      check: (S, h) => { const first = String(S.saved.s12 ?? "l1"); const r = lineCheck(S, h.line, first); if (r === true) S.saved.s12 = first; return r },
      then: S => S12({ lines: s12Lines(["l1", "l3"]) })(S),
      walk: [{ say: "Its gradient is $2$ too." }],
    }),
    watch("x1-mark", "Lines $1$ and $3$ both have gradient $2$, and that earns the mark.", S => { keys(S); S12({ lines: s12Lines(["l1", "l3"]) })(S); show(() => stack("w", yEq("2", 4, "a"), yEq("2", -1, "b")))(S) }, 4.6),
  ]),
  ...inQuestion(W18A, [
    qIntro("x2-intro", S => { open(S); w18({ m: false })(S) }),
    ask("x2-a", "(a) What is the gradient of line $L$?", S => { keys(S); w18({ m: false })(S) }, {
      answer: 0.2, calc: true, dec: true, typed: "1÷5",
      above: () => row([atom("ly", "y"), op("le", "="), atom("lx", "\\frac{x}{5}"), op("lp", "+"), atom("lc", "3")]),
      form: (_S, box) => row([atom("ql", W("gradient")), op("qe", "="), box]),
      slips: [{ v: "3", say: "$3$ is where $L$ crosses the $y$-axis. The gradient goes with $x$." }, { v: "5", say: "$x$ is divided by $5$ here, not multiplied by it." }],
      walk: [{ say: "The gradient is the number that multiplies $x$.", show: glowEq("lx") }, { say: "Dividing by $5$ is the same as multiplying by what?", show: glowEq("lx") }],
    }),
  ]),
  ...inQuestion(W18AB, [
    ask("x2-m", "(b)(i) Line $M$ is parallel to line $L$. What is the gradient of $M$?", S => { keys(S); w18()(S) }, {
      answer: 0.2, calc: true, dec: true, typed: "1÷5",
      form: (_S, box) => row([atom("ql", `\\text{gradient of } M`), op("qe", "="), box]),
      slips: [{ v: "-5", say: "That is a perpendicular gradient. Parallel lines have the same gradient." }],
      walk: [{ say: "Parallel lines have the same gradient as each other." }],
    }),
    ask("x2-c", `$A(15, 0)$ is on $M$. Put it into $y = \\frac{1}{5}x + c$. What is $c$?`, S => { keys(S); w18({ ring: "A" })(S) }, {
      answer: -3, calc: true, neg: true,
      above: () => row([atom("ly", "y"), op("le", "="), atom("lx", "\\frac{1}{5}x"), op("lp", "+"), atom("lc", C("c"))]),
      form: (_S, box) => row([atom("cl", C("c")), op("ce", "="), box]),
      slips: [{ v: "3", say: "$0 = 3 + c$, and moving the $3$ across takes it away." }, { v: "15", say: "Put in $x = 15$ and $y = 0$. $\\frac{1}{5} \\times 15 = 3$." }],
      then: S => { w18({ ring: "B", bKnown: true })(S); speak(S, `So $M$ crosses the $y$-axis at $${coord(0, -3)}$, and that is $B$.`) }, wait: 5000,
      walk: [{ say: `At $A$, $${Y(0)} = \\frac{1}{5} \\times ${X(15)} + c$.`, show: glowEq("lx") }, { say: "$\\frac{1}{5} \\times 15 = 3$, so $0 = 3 + c$. Move the $3$ across." }],
    }),
    watch("x2-mark", "The gradient $\\frac{1}{5}$ earns a mark, putting in $(15, 0)$ another, and working that reaches $(0, -3)$ the third.", S => { keys(S); w18({ bKnown: true })(S); show(() => yEq("\\frac{1}{5}", -3))(S) }, 5.6),
  ], { short: W18ABs }),
]

// ── 2. Perpendicular lines ───────────────────────────────────────────────

const Q = plane(-4, 6, -4, 5)
const qLines = (o: { second?: boolean; mark?: boolean; at?: number } = {}): Line[] => [lineMC("a", 0.5, 0, { at: -9 }), ...(o.second !== false ? [lineMC("b", -2, 0, { at: o.at ?? -9 })] : [])]
const qMark = (at = -9) => rightMark("rm", [0, 0], [2, 1], [1, -2], { at })
const turnBoard = (o: { turn?: number; after?: Vec; second?: boolean; at?: number; sizes?: boolean; tap?: boolean } = {}) => (S: Scene) => {
  const tris = o.after
    ? [stepAB("t2", [0, 0], o.after, { runTex: o.sizes === false ? undefined : nm(o.after[0]), riseTex: o.sizes === false ? undefined : nm(o.after[1]), at: o.at ?? 0.2 })]
    : [{ ...stepAB("t1", [0, 0], [2, 1], { runTex: "2", riseTex: "1", at: o.at ?? -9 }), ...(o.turn ? { turn: { t0: S.time + 0.3, dur: 1.8, deg: o.turn } } : {}) }]
  Q({ pts: [dot("O", 0, 0, { col: YELLOW })], lines: qLines({ second: o.second ?? true }), tris, areas: o.second === false ? [] : [qMark()], tap: o.tap ? "grid" : undefined, want: o.tap ? ["1,-2"] : undefined })(S)
}
/** where the student's turned step ends: below on the right, or above on the left */
const turned = (S: Scene): Vec => (S.saved.trn as Vec | undefined) ?? [1, -2]
// turn the yellow line until it is square to the white one: both through P(1, 1); white gradient 2/3
const Q2 = plane(-4, 5, -4, 5)
const angleAt = (m1: number, dx: number, dy: number) => {
  const a1 = Math.atan(m1), a2 = Math.atan2(dy, dx)
  let d = Math.abs(((a2 - a1) * 180) / Math.PI) % 180
  if (d > 90) d = 180 - d
  return Math.round(d)
}
const sqBoard = (q: Vec, o: { drag?: boolean; done?: boolean; stepAt?: number } = {}) => (S: Scene) => {
  Q2({
    pts: [dot("P", 1, 1, { tex: "P", side: "nw", col: YELLOW }), o.drag ? grab("Q", q[0], q[1], lattice(-4, 5, -4, 5, [[1, 1]]), { tex: "Q", side: "ne" }) : dot("Q", q[0], q[1], { tex: "Q", side: "ne", col: YELLOW })],
    lines: [lineMC("w", 2 / 3, 1 / 3, { at: -9 }), thru("y", "P", "Q", { col: YELLOW, at: -9 })],
    tris: [stepAB("tw", [-2, -1], [1, 1], { runTex: "3", riseTex: "2", at: -9 }), stepPts("t", "P", "Q", { auto: true, at: o.stepAt ?? -9 })],
    areas: o.done ? [rightMark("rm", [1, 1], [3, 2], [q[0] - 1, q[1] - 1], { at: 0, lit: true })] : [],
    dragWant: o.drag ? { Q: "3,-2" } : undefined,
  })(S)
  S.eqFn = S2 => {
    const p = S2.graph?.pts.find(x => x.id === "Q")
    // the yellow line's gradient and the angle change while the point moves; their places are always as wide, so nothing else shifts
    const run = p ? p.x - 1 : 1, rise = p ? p.y - 1 : 0, k = gcd(Math.abs(run), Math.abs(rise)) || 1, d = angleAt(2 / 3, run, rise)
    const m = run === 0 ? W("none") : rise === 0 ? Y(0) : `${rise * run < 0 ? "-" : ""}${Math.abs(run) === k ? Y(Math.abs(rise) / k) : rr(Math.abs(rise) / k, Math.abs(run) / k)}`
    return paired([
      { l: atom("wl", W("white line's gradient")), r: [atom("wv", rr(2, 3))] },
      { l: atom("yl", W("yellow line's gradient")), r: [atom("yv", m)] },
      { l: atom("al", W("angle between them")), r: [atom("av", `${d}^\\circ${d === 90 ? ok : ""}`)] },
    ], 2.6, 2.6)
  }
  look(S, ["eq"])
}
// w25_21 Q16: A (3, −2), B (5, 4), AB is y = 3x − 11
const W16 = plane(-1, 7, -3, 6)
const W16B = "$A$ is the point $(3, -2)$ and $B$ is the point $(5, 4)$.\n(a) Find the equation of the line $AB$.\nGive your answer in the form $y = mx + c$.\n(b) Write down the gradient of a line that is perpendicular to the line $AB$."
const w16 = () => W16({ pts: [dot("A", 3, -2, { tex: named("A", 3, -2), side: "e" }), dot("B", 5, 4, { tex: named("B", 5, 4), side: "nw" })], lines: [lineAB("l", [3, -2], [5, 4], { at: -9 })] })

const PERP: Beat[] = [
  watch("pe-meet", "These two lines cross at a right angle. Lines like this are *perpendicular*.", S => { open(S); Q({ pts: [dot("O", 0, 0, { col: YELLOW })], lines: [lineMC("a", 0.5, 0, { at: 0.2 }), lineMC("b", -2, 0, { at: 1 })], areas: [qMark(2)] })(S) }, 5),
  watch("pe-step", `The first line's step is $${X(2)}$ across and $${Y(1)}$ up.`, S => { open(S); turnBoard({ second: false, at: 0.3 })(S) }, 4.4),
  tapGraph("pe-tap", "Turn this step a quarter turn. Tap where it ends.", S => { open(S); turnBoard({ tap: true })(S) }, {
    check: (S, h) => {
      const x = h.x ?? 0, y = h.y ?? 0
      if ((x === 1 && y === -2) || (x === -1 && y === 2)) { S.saved.trn = [x, y]; return true }
      if (y === -2 * x) return "That is on the second line, but too far. The step keeps its size."
      if (Math.abs(x) === 2 && Math.abs(y) === 1) return "That only flips it. Turn it, so that across becomes up or down."
      if (Math.abs(x) === 1 && Math.abs(y) === 2) return "That isn't a right angle. It should end on the second line."
      return "It should end on the second line, as far from the yellow point as before."
    },
    then: S => turnBoard({ turn: turned(S)[0] > 0 ? 90 : -90 })(S), wait: 4200,
    walk: [{ say: `The step was $${X(2)}$ across and $${Y(1)}$ up. Turned, it is $1$ across and $2$ down.` }, { say: "It ends on the second line." }],
  }),
  {
    id: "pe-grad", say: "What is the gradient of the turned step?",
    enter: S => {
      const [x, y] = turned(S)
      askGrad("pe-grad", "", S2 => { keys(S2); turnBoard({ after: [x, y] })(S2) }, {
        rise: y, run: x, walk: [], then: S2 => speak(S2, `$\\tfrac{1}{2}$ became $-2$, upside down with its sign changed.`),
      }).enter(S)
    },
    done: S => S.input?.state === "right",
    advanceAfter: 5000,
    walk: [{ say: "Read the rise in pink and the run in blue." }, { say: "Divide the rise by the run. One of them is negative." }],
  },
  watch("pe-rule", "For a perpendicular gradient, turn it upside down and change its sign.", S => {
    keys(S); turnBoard({ after: turned(S), at: -9, sizes: false })(S)
    show(() => stack("r", row([atom("g1", "\\frac{1}{2}"), op("to", "\\to"), atom("g2", "-\\frac{2}{1}")]), row([atom("h1", "\\text{upside down,}"), atom("h2", "\\text{ then change the sign}")])))(S)
  }, 5.6),
  dragPt("pe-drag", "Drag $Q$ so the yellow line is perpendicular to the white one.", S => { keys(S); sqBoard([4, 1], { drag: true })(S) }, {
    check: (S, x, y, done) => {
      if (!done) return null
      const run = x - 1, rise = y - 1
      if (run === 0) return "Not square yet. Look at the angle where they cross."
      const m = rise / run
      if (Math.abs(m + 1.5) < 1e-9) { S.saved.sq = [x, y]; return true }
      if (Math.abs(m - 2 / 3) < 1e-9) return "That is parallel to the white line, not square to it."
      if (Math.abs(m - 1.5) < 1e-9) return "Upside down is right. A perpendicular line goes the other way too, down instead of up."
      if (Math.abs(m + 2 / 3) < 1e-9) return "Going down is right. Now swap the run and the rise too."
      return "Not square yet. Look at the angle where they cross."
    },
    then: S => { sqBoard((S.saved.sq as Vec | undefined) ?? [3, -2], { done: true })(S); speak(S, "$\\tfrac{2}{3}$ became $-\\tfrac{3}{2}$, upside down with its sign changed.") }, wait: 5200,
    walk: [{ say: `The white line goes $${X(3)}$ across and $${Y(2)}$ up. Turn that step a quarter turn.` }, { say: `From $P$, go $${X(2)}$ across and $${Y(3)}$ down.` }],
  }),
  ask("pe-a", "A line has gradient $4$. What is the gradient of a line perpendicular to it?", S => { keys(S); Q({ lines: [lineMC("a", 4, 0, { at: -9 })] })(S) }, {
    answer: -0.25, calc: true, dec: true, neg: true, typed: "−1÷4",
    form: (_S, box) => row([atom("ql", W("perpendicular gradient")), op("qe", "="), box]),
    slips: perpSlips(4),
    draw: notSquare(4),
    walk: perpWalk(4, 1),
    then: S => Q({ lines: [lineMC("a", 4, 0, { at: -9 }), lineMC("b", -0.25, 0, { at: 0, col: YELLOW })], areas: [rightMark("rm", [0, 0], [1, 4], [4, -1], { at: 0.8 })] })(S),
  }),
  ask("pe-b", "A line has gradient $-\\frac{2}{5}$. What is the gradient of a line perpendicular to it?", S => { keys(S); Q({ lines: [lineMC("a", -0.4, 0, { at: -9 })] })(S) }, {
    answer: 2.5, calc: true, dec: true, neg: true, typed: "5÷2",
    form: (_S, box) => row([atom("ql", W("perpendicular gradient")), op("qe", "="), box]),
    slips: perpSlips(-0.4),
    draw: notSquare(-0.4),
    walk: perpWalk(-2, 5),
    then: S => Q({ lines: [lineMC("a", -0.4, 0, { at: -9 }), lineMC("b", 2.5, 0, { at: 0, col: YELLOW })], areas: [rightMark("rm", [0, 0], [5, -2], [2, 5], { at: 0.8 })] })(S),
  }),
  ask("pe-c", "A line has gradient $-1$. What is the gradient of a line perpendicular to it?", S => { keys(S); Q({ lines: [lineMC("a", -1, 0, { at: -9 })] })(S) }, {
    answer: 1, calc: true, dec: true, neg: true,
    form: (_S, box) => row([atom("ql", W("perpendicular gradient")), op("qe", "="), box]),
    slips: [{ v: "-1", say: "That is the same gradient. Change its sign." }],
    draw: notSquare(-1),
    walk: perpWalk(-1, 1),
    then: S => Q({ lines: [lineMC("a", -1, 0, { at: -9 }), lineMC("b", 1, 0, { at: 0, col: YELLOW })], areas: [rightMark("rm", [0, 0], [1, -1], [1, 1], { at: 0.8 })] })(S),
  }),
  watch("pe-check", "As a check, perpendicular gradients always multiply to $-1$.", S => {
    keys(S); Q({ lines: [lineMC("a", 4, 0, { at: -9 }), lineMC("b", -0.25, 0, { at: -9, col: YELLOW })], areas: [rightMark("rm", [0, 0], [1, 4], [4, -1], { at: -9 })] })(S)
    show(() => row([atom("a", "4"), op("x", "\\times"), atom("b", "\\left(-\\frac{1}{4}\\right)"), op("e", "="), atom("c", "-1")]))(S)
  }, 5),
  ...inQuestion(W16B, [
    qIntro("x3-intro", S => { open(S); w16()(S) }, { say: "Part (a) gave $y = 3x - 11$. We are on part (b)." }),
    ask("x3-b", "(b) What is the gradient of a line perpendicular to $AB$?", S => { keys(S); w16()(S) }, {
      answer: -1 / 3, calc: true, dec: true, neg: true, typed: "−1÷3",
      accept: v => Math.abs(v + 1 / 3) < 0.0051,
      above: () => yEq("3", -11),
      form: (_S, box) => row([atom("ql", W("gradient")), op("qe", "="), box]),
      slips: perpSlips(3),
      walk: [{ say: "The gradient of $AB$ is $3$, which is $\\frac{3}{1}$.", show: glowEq("yr") }, { say: "Turn it upside down, then change its sign." }],
    }),
    watch("x3-mark", "This mark follows on from part (a). Turning a wrong gradient from (a) correctly still earns it.", S => { keys(S); w16()(S); show(() => row([atom("a", "3"), op("t", "\\to"), atom("b", "-\\frac{1}{3}")]))(S) }, 5.2),
  ]),
]

// ── 3. Finding perpendicular lines ───────────────────────────────────────

// perpendicular to y = 2x + 1 through P (4, 1): y = −x/2 + 3
const F = plane(-3, 6, -3, 7)
const crossAt = (c: number): Vec => { const x = (c - 1) / 2.5; return [x, 2 * x + 1] }
const fBoard = (c: number, o: { drag?: boolean; line?: boolean; done?: boolean } = {}) => (S: Scene) => {
  const pts: Pt[] = [dot("P", 4, 1, { tex: named("P", 4, 1), side: "ne", col: PINK, ring: o.done ? undefined : PINK })]
  const lines: Line[] = [lineMC("g", 2, 1, { at: -9 })]
  if (o.line !== false && (o.drag || o.done)) {
    pts.push(o.drag ? grab("C", 0, c, upDown(0, -3, 7), { side: "nw" }) : dot("C", 0, c, { col: YELLOW }), dot("S", 2, c - 1, { col: YELLOW }))
    lines.push(thru("y", "C", "S", { col: YELLOW, at: -9 }))
  }
  F({ pts, lines, tris: o.drag || o.done ? [stepPts("t", "C", "S", { runTex: "2", riseTex: "-1", at: -9 })] : [], areas: o.drag || o.done ? [rightMark("rm", crossAt(c), [1, 2], [2, -1], { at: -9 })] : [], dragWant: o.drag ? { C: "0,3" } : undefined })(S)
}
// the right angle goes where the lines cross
const fLive = (S: Scene, id: string, x: number, y: number) => {
  slideLive(-0.5, 2)(S, id, x, y)
  const a = S.graph?.areas.find(r => r.id === "rm")
  if (a) { const n = rightMark("rm", crossAt(y), [1, 2], [2, -1]); a.pts = n.pts }
}

/** A given line and the point the new one goes through (and the new line itself, once it is found). */
const given = (P: ReturnType<typeof plane>, m: number, c: number, k: Vec, mine?: Vec) => (S: Scene) =>
  P({ pts: [dot("K", k[0], k[1], { tex: coord(k[0], k[1]), side: k[1] > m * k[0] + c ? (m > 0 ? "nw" : "ne") : m > 0 ? "se" : "sw", col: PINK })], lines: [lineMC("L", m, c, { at: -9, name: "$L$" }), ...(mine ? [lineMC("p", mine[0], mine[1], { at: 0.2, col: YELLOW })] : [])] })(S)
/** Two points and the piece of line between them (and its perpendicular bisector, once it is found). */
const ends = (P: ReturnType<typeof plane>, a: Vec, b: Vec, mine?: Vec) => (S: Scene) =>
  P({
    pts: [dot("A", a[0], a[1], { tex: named("A", a[0], a[1]), side: "nw" }), dot("B", b[0], b[1], { tex: named("B", b[0], b[1]), side: "ne" })],
    lines: [seg("ab", a, b, { at: -9 }), ...(mine ? [lineMC("p", mine[0], mine[1], { at: 0.2, col: YELLOW })] : [])],
    areas: mine ? [rightMark("rm", [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [b[0] - a[0], b[1] - a[1]], [1, mine[0]], { at: 1.2 })] : [],
  })(S)

// s25_12 Q17: L is 5y + 3x = 10 (y = 2 − 3x/5); P perpendicular through (6, 7): y = 5x/3 − 3
const S25 = plane(-2, 9, -4, 9)
const s25 = (o: { p?: boolean; ring?: boolean } = {}) => S25({
  pts: [dot("K", 6, 7, { tex: coord(6, 7), side: "e", col: PINK, ring: o.ring ? PINK : undefined })],
  lines: [lineMC("L", -0.6, 2, { at: -9, name: "$L$" }), ...(o.p ? [lineMC("P", 5 / 3, -3, { at: 0.2, col: YELLOW, name: "$P$" })] : [])],
  areas: o.p ? [rightMark("rm", [75 / 34, 23 / 34], [5, -3], [3, 5], { at: 1.2 })] : [],
})
const S25B = "The equation of line $L$ is $5y + 3x = 10$.\n(a) Rearrange $5y + 3x = 10$ to make $y$ the subject.\n(b) Line $P$ is perpendicular to line $L$.\nLine $P$ passes through the point $(6, 7)$.\nFind the equation of line $P$."
// s24_11 Q23: A (−2, 5), B (1, 3); perpendicular through A: y = 3x/2 + 8
const S24 = plane(-5, 4, -2, 10)
const s24 = (o: { tris?: boolean; perp?: boolean; ring?: boolean } = {}) => S24({
  pts: [dot("A", -2, 5, { tex: named("A", -2, 5), side: "nw", ring: o.ring ? YELLOW : undefined }), dot("B", 1, 3, { tex: named("B", 1, 3), side: "ne" })],
  lines: [lineAB("ab", [-2, 5], [1, 3], { at: -9 }), ...(o.perp ? [lineMC("p", 1.5, 8, { at: 0.2, col: YELLOW })] : [])],
  tris: o.tris ? [stepPts("t", "A", "B", { at: 0.2 })] : [],
  areas: o.perp ? [rightMark("rm", [-2, 5], [3, -2], [2, 3], { at: 1.2 })] : [],
})
const S24C = "$AB$ is a line segment joining $A(-2, 5)$ and $B(1, 3)$.\n(c) Find the equation of the line perpendicular to $AB$ that passes through $A$.\nGive your answer in the form $y = mx + c$."
// s25_13 Q21: L is 2y = 5x + 3; perpendicular through (1, 4): y = −2x/5 + 22/5
const S13 = plane(-3, 5, -2, 7)
const s13 = (o: { perp?: boolean } = {}) => S13({
  pts: [dot("K", 1, 4, { tex: coord(1, 4), side: "ne", col: PINK })],
  lines: [lineMC("L", 2.5, 1.5, { at: -9, name: "$L$" }), ...(o.perp ? [lineMC("p", -0.4, 4.4, { at: 0.2, col: YELLOW })] : [])],
})
const S13Q = "Line $L$ has equation $2y = 5x + 3$.\nFind the equation of the line perpendicular to $L$ which passes through the point $(1, 4)$."

const cAsk = (id: string, text: string, board0: (S: Scene) => void, o: { m: string; x: number; y: number; c: number; slips: { v: string; say: string }[]; step: string; dec?: boolean }) =>
  ask(id, text, board0, {
    answer: o.c, calc: true, neg: true, dec: o.dec,
    accept: v => Math.abs(v - o.c) < 0.0051,
    above: () => row([atom("ly", "y"), op("le", "="), atom("lx", `${o.m}x`), op("lp", "+"), atom("lc", C("c"))]),
    form: (_S, box) => row([atom("cl", C("c")), op("ce", "="), box]),
    slips: o.slips,
    walk: [{ say: `Put in $x = ${X(nm(o.x))}$ and $y = ${Y(nm(o.y))}$.`, show: glowEq("lx") }, { say: o.step }],
  })

const FINDP: Beat[] = [
  watch("pq-ask", "Here is a line, $y = 2x + 1$. We want the line perpendicular to it that passes through $P$.", S => { keys(S); fBoard(0, { line: false })(S); show(() => yEq("2", 1))(S) }, 5.4),
  ask("pq-m", "First, what is the gradient of the new line?", S => { keys(S); fBoard(0, { line: false })(S) }, {
    answer: -0.5, calc: true, dec: true, neg: true, typed: "−1÷2",
    above: () => yEq("2", 1),
    form: (_S, box) => row([atom("ql", W("gradient")), op("qe", "="), box]),
    slips: perpSlips(2),
    walk: perpWalk(2, 1),
  }),
  dragPt("pq-slide", "Every line with that gradient crosses at a right angle. Slide one until it passes through $P$.", S => { keys(S); fBoard(5, { drag: true })(S); show(() => yEq("-\\frac{1}{2}", "c"))(S) }, {
    live: fLive,
    check: (_S, _x, y, done) => (!done ? null : y === 3 ? true : y > 3 ? "Not through $P$ yet. Slide it down." : "Not through $P$ yet. Slide it up."),
    walk: [{ say: "Drag the yellow point on the $y$-axis." }, { say: "Stop when the yellow line goes through $P$." }],
  }),
  cAsk("pq-c", "Now find $c$ by putting $P$ in.", S => { keys(S); fBoard(3, { done: true })(S) }, {
    m: "-\\frac{1}{2}", x: 4, y: 1, c: 3,
    slips: [{ v: "-1", say: "$-\\frac{1}{2} \\times 4 = -2$, so $1 = -2 + c$. Moving $-2$ across adds $2$." }],
    step: "$-\\frac{1}{2} \\times 4 = -2$, so $1 = -2 + c$. Move the $-2$ across.",
  }),
  askAlg("pq-eq", "So what is the equation of the line?", S => { keys(S); fBoard(3, { done: true })(S) }, {
    target: "−0.5x+3", vars: ["x"], form: "any", lead: "y", algOps: ["÷", "."], under: { number: true },
    above: () => row([atom("gm", Y("m")), op("ge", "="), atom("gv", "-\\frac{1}{2}"), atom("gs", "\\quad"), atom("hc", C("c")), op("he", "="), atom("hv", "3")]),
    notes: notesFor(-0.5, 3),
    walk: [{ say: "The gradient is $-\\frac{1}{2}$.", show: glowEq("gv") }, { say: `$c$ is $${C(3)}$.`, show: glowEq("hv") }, { say: `Write $y = ${Y("m")}x + ${C("c")}$ with those in.` }],
  }),
  ...inQuestion(S25B, [
    qIntro("x4-intro", S => { open(S); s25()(S) }),
    ask("x4-l", "Part (a) gave $y = 2 - \\frac{3}{5}x$. What is the gradient of $L$?", S => { keys(S); s25()(S) }, {
      answer: -0.6, calc: true, dec: true, neg: true, typed: "−3÷5",
      above: () => row([atom("ly", "y"), op("le", "="), atom("lc", "2"), op("lm", "-"), atom("lx", "\\frac{3}{5}x")]),
      form: (_S, box) => row([atom("ql", `\\text{gradient of } L`), op("qe", "="), box]),
      slips: [{ v: "2", say: "$2$ is where $L$ crosses the $y$-axis. The gradient goes with $x$." }, { v: "0.6", say: "Check the sign. It is $-\\frac{3}{5}x$." }],
      walk: [{ say: "The gradient is the number with $x$, sign and all.", show: glowEq("lx") }],
    }),
    ask("x4-m", "(b) So what is the gradient of line $P$?", S => { keys(S); s25()(S) }, {
      answer: 5 / 3, calc: true, dec: true, neg: true, typed: "5÷3",
      accept: v => Math.abs(v - 5 / 3) < 0.0051,
      form: (_S, box) => row([atom("ql", `\\text{gradient of } P`), op("qe", "="), box]),
      slips: perpSlips(-0.6),
      walk: perpWalk(-3, 5),
    }),
    cAsk("x4-c", "Line $P$ passes through $(6, 7)$. What is $c$?", S => { keys(S); s25({ ring: true })(S) }, {
      m: "\\frac{5}{3}", x: 6, y: 7, c: -3,
      slips: [{ v: "3", say: "$7 - 10$ is negative." }, { v: "17", say: "Moving $10$ across takes it away, so it is $7 - 10$." }],
      step: "$\\frac{5}{3} \\times 6 = 10$, so $7 = 10 + c$. Move the $10$ across.",
    }),
    askAlg("x4-eq", "So what is the equation of line $P$?", S => { keys(S); s25()(S) }, {
      then: S => s25({ p: true })(S),
      target: "5x÷3−3", vars: ["x"], form: "any", lead: "y", algOps: ["÷", "."], under: { number: true },
      above: () => row([atom("gm", Y("m")), op("ge", "="), atom("gv", "\\frac{5}{3}"), atom("gs", "\\quad"), atom("hc", C("c")), op("he", "="), atom("hv", "-3")]),
      notes: notesFor(5 / 3, -3),
      walk: [{ say: "The gradient is $\\frac{5}{3}$.", show: glowEq("gv") }, { say: `$c$ is $${C(-3)}$.`, show: glowEq("hv") }, { say: `Write $y = ${Y("m")}x + ${C("c")}$ with those in.` }],
    }),
    watch("x4-mark", "The gradient $\\frac{5}{3}$ earns a mark, putting in $(6, 7)$ another, and the equation the third.", S => { keys(S); s25({ p: true })(S); show(() => yEq("\\frac{5}{3}", -3))(S) }, 5.2),
  ]),
  ...asked({
    id: "x5", read: "This one on your own. Read it first.", say: "Write your working.", ask: "Start with the gradient.", card: S24C, scene: S => s24()(S), short: "(c) Find the equation of the line perpendicular to $AB$ that passes through $A$.",
    kind: lineKind({
      m: "3÷2", c: "8", at: ["−2", "5"], point: "A(-2, 5)", from: { m: "−2÷3", name: "AB", perp: true }, end: "Yes, that's the line. It crosses $AB$ at a right angle.",
      parts: [stepPart("AB", "−2÷3", "$B$ is $3$ across and $2$ down from $A$."), perpPart("AB", "−2÷3", "3÷2")], drawn: S => s24({ perp: true })(S),
    }),
  }),
  ...inQuestion(S24C, [
    watch("x5-mark", "There are four marks, one for each step. The gradient of $AB$, the perpendicular gradient, putting in $A$, and the answer.", S => { keys(S); s24({ perp: true })(S); show(() => yEq("\\frac{3}{2}", 8))(S) }, 5.6),
  ], { seen: true }),
  ...practise({
    id: "x6", read: "One more on your own.", say: "Write your working.", ask: "Start with the gradient.", card: S13Q, scene: S => s13()(S),
    kind: lineKind({
      m: "−2÷5", c: "22÷5", at: ["1", "4"], from: { m: "5÷2", name: "L", perp: true }, end: "Yes, that's the line. It crosses $L$ at a right angle.",
      parts: [readPart("L", "2y = 5x + 3", "5÷2", [{ t: "$5$", say: "Divide by $2$ first, so that $y$ is on its own." }, { t: "$\\frac{3}{2}$", say: "That's where it crosses the $y$-axis." }]), perpPart("L", "5÷2", "−2÷5")], drawn: S => s13({ perp: true })(S),
    }),
  }, {
    id: "x6-like", say: "Now try one like it.", ask: "Start with the gradient.", card: "Line $L$ has equation $3y = 2x + 6$.\nFind the equation of the line perpendicular to $L$ which passes through the point $(4, 1)$.", scene: given(plane(-3, 7, -4, 6), 2 / 3, 2, [4, 1]),
    kind: lineKind({
      m: "−3÷2", c: "7", at: ["4", "1"], from: { m: "2÷3", name: "L", perp: true }, end: "Yes, that's the line. It crosses $L$ at a right angle.",
      parts: [readPart("L", "3y = 2x + 6", "2÷3", [{ t: "$2$", say: "Divide by $3$ first, so that $y$ is on its own." }]), perpPart("L", "2÷3", "−3÷2")],
      drawn: given(plane(-3, 7, -4, 6), 2 / 3, 2, [4, 1], [-1.5, 7]),
    }),
  }),
  ...inQuestion(S13Q, [
    watch("x6-mark", "The paper also takes $5y + 2x = 22$. One mark each for $\\frac{5}{2}$, for $-\\frac{2}{5}$, for putting in $(1, 4)$, and for the answer.", S => { keys(S); s13({ perp: true })(S); show(() => yEq("-\\frac{2}{5}", "\\frac{22}{5}"))(S) }, 6),
  ], { seen: true }),
]

// ── 4. The perpendicular bisector ────────────────────────────────────────

// A (0, 1), B (4, 3): midpoint (2, 2), the bisector y = −2x + 6
const Bp = plane(-2, 6, -2, 6)
const bBoard = (o: { m?: Vec; drag?: boolean; turn?: boolean; line?: boolean; tri?: boolean } = {}) => (S: Scene) => {
  const m = o.m ?? [2, 2]
  const pts: Pt[] = [dot("A", 0, 1, { tex: named("A", 0, 1), side: "nw" }), dot("B", 4, 3, { tex: named("B", 4, 3), side: "se" })]
  if (o.drag) pts.push(grab("M", m[0], m[1], along([0, 1], [1, 0.5], 0, 4), { tex: "M", side: "nw" }))
  else pts.push(dot("M", m[0], m[1], { tex: "M", side: "nw", col: YELLOW }))
  const tris = o.tri || o.turn ? [{ ...stepAB("t", [2, 2], [4, 3], { runTex: "2", riseTex: "1", at: o.turn ? 0.2 : -9 }), ...(o.turn ? { turn: { t0: S.time + 2.2, dur: 1.8, deg: 90 } } : {}) }] : []
  Bp({
    pts, tris,
    lines: [seg("ab", [0, 1], [4, 3], { at: -9 }), ...(o.line ? [lineMC("pb", -2, 6, { at: 0.2, col: YELLOW })] : [])],
    areas: o.line ? [rightMark("rm", [2, 2], [2, 1], [1, -2], { at: 1.2 })] : [],
    dragWant: o.drag ? { M: "2,2" } : undefined,
  })(S)
}
// s22_21 Q11: P (3, −3), Q (1, 5): midpoint (2, 1), gradient −4, bisector y = x/4 + 1/2
const S22 = plane(-3, 6, -4, 6)
const s22 = (o: { mid?: boolean; tri?: boolean; line?: boolean } = {}) => S22({
  pts: [dot("P", 3, -3, { tex: named("P", 3, -3), side: "e" }), dot("Q", 1, 5, { tex: named("Q", 1, 5), side: "e" }), ...(o.mid ? [dot("M", 2, 1, { col: YELLOW, tex: "M", side: "e" })] : [])],
  lines: [seg("pq", [3, -3], [1, 5], { at: -9 }), ...(o.line ? [lineMC("pb", 0.25, 0.5, { at: 0.2, col: YELLOW })] : [])],
  tris: o.tri ? [stepPts("t", "P", "Q", { at: 0.2 })] : [],
  areas: o.line ? [rightMark("rm", [2, 1], [-1, 4], [4, 1], { at: 1.2 })] : [],
})
const S22B = "$P$ is the point $(3, -3)$ and $Q$ is the point $(1, 5)$.\n(b) Find the equation of the perpendicular bisector of $PQ$."

const BISECT: Beat[] = [
  watch("pb-name", "The *perpendicular bisector* of $AB$ cuts it in half, at a right angle.", S => { open(S); bBoard({ line: true })(S) }, 5.4),
  dragPt("pb-mid", "It goes through the middle of $AB$. Drag $M$ there.", S => { keys(S); bBoard({ m: [1, 1.5], drag: true })(S); show(() => row([atom("ml", "M"), op("me", "="), atom("mv", `\\left(\\frac{${X(0)} + ${X(4)}}{2}, \\frac{${Y(1)} + ${Y(3)}}{2}\\right)`)]))(S) }, {
    check: (_S, x, y, done) => (!done ? null : x === 2 && y === 2 ? true : x < 2 ? "That is nearer $A$. The middle is halfway." : "That is nearer $B$. The middle is halfway."),
    walk: [{ say: "Add the $x$ values and halve, then the same for $y$.", show: glowEq("mv") }],
  }),
  watch("pb-turn", `The step of $AB$ is $${X(2)}$ across and $${Y(1)}$ up. Turn it a quarter turn at $M$.`, S => { open(S); bBoard({ turn: true })(S) }, 5),
  watch("pb-line", "The line through $M$ that way is the perpendicular bisector.", S => { open(S); bBoard({ line: true })(S) }, 4.6),
  {
    id: "pb-recipe", say: "To find its equation, take three steps.",
    enter: S => {
      open(S)
      S.card = { numbered: true, lit: null, lines: ["Find the midpoint.", "Find the gradient, then turn it upside down and change its sign.", `Put the midpoint in to find $${C("c")}$.`] }
      look(S)
    },
    cta: "", ctaAfter: 6,
  },
  ...inQuestion(S22B, [
    qIntro("x7-intro", S => { open(S); s22()(S) }),
    askCoord("x7-mid", "First, the midpoint of $PQ$.", S => { keys(S); s22()(S) }, {
      x: 2, y: 1, lead: "M",
      slip: (a, b) => (a === -1 && b === 4 ? "That is half the step from $P$ to $Q$. The midpoint adds the coordinates, then halves." : a === 4 && b === 2 ? "Add, then halve." : undefined),
      walk: [{ say: `Add the $x$ values and halve, $\\frac{${X(3)} + ${X(1)}}{2}$.` }, { say: `Then the $y$ values, $\\frac{${Y(-3)} + ${Y(5)}}{2}$.` }],
    }),
    askGrad("x7-g", "Next, the gradient of $PQ$.", S => { keys(S); s22({ mid: true, tri: true })(S) }, {
      rise: 8, run: -2,
      walk: [{ say: `From $P$ to $Q$ the rise is $${Y("5 - (-3)")}$.` }, { say: `The run is $${X("1 - 3")}$. Divide the rise by the run.` }],
    }),
    ask("x7-m", "So what is the gradient of the perpendicular bisector?", S => { keys(S); s22({ mid: true })(S) }, {
      answer: 0.25, calc: true, dec: true, neg: true, typed: "1÷4",
      above: () => row([atom("gl", `\\text{gradient of } PQ`), op("ge", "="), atom("gv", "-4")]),
      form: (_S, box) => row([atom("ql", W("perpendicular gradient")), op("qe", "="), box]),
      slips: perpSlips(-4),
      walk: perpWalk(-4, 1),
    }),
    cAsk("x7-c", "Put the midpoint in. What is $c$?", S => { keys(S); s22({ mid: true })(S) }, {
      m: "\\frac{1}{4}", x: 2, y: 1, c: 0.5, dec: true,
      slips: [{ v: "1.5", say: "$1 = \\frac{1}{2} + c$, and moving $\\frac{1}{2}$ across takes it away." }],
      step: "$\\frac{1}{4} \\times 2 = \\frac{1}{2}$, so $1 = \\frac{1}{2} + c$. Move the $\\frac{1}{2}$ across.",
    }),
    askAlg("x7-eq", "So what is the equation of the perpendicular bisector?", S => { keys(S); s22({ mid: true })(S) }, {
      then: S => s22({ mid: true, line: true })(S),
      target: "0.25x+0.5", vars: ["x"], form: "any", lead: "y", algOps: ["÷", "."], under: { number: true },
      above: () => row([atom("gm", Y("m")), op("ge", "="), atom("gv", "\\frac{1}{4}"), atom("gs", "\\quad"), atom("hc", C("c")), op("he", "="), atom("hv", "\\frac{1}{2}")]),
      notes: notesFor(0.25, 0.5),
      walk: [{ say: "The gradient is $\\frac{1}{4}$.", show: glowEq("gv") }, { say: `$c$ is $${C("\\frac{1}{2}")}$.`, show: glowEq("hv") }, { say: `Write $y = ${Y("m")}x + ${C("c")}$ with those in.` }],
    }),
    watch("x7-mark", "There are five marks, for the midpoint, the gradient of $PQ$, the perpendicular gradient, putting in the midpoint, and the answer.", S => { keys(S); s22({ mid: true, line: true })(S); show(() => yEq("\\frac{1}{4}", "\\frac{1}{2}"))(S) }, 6),
  ]),
  ...inQuestion(W18C, [
    qIntro("x8-intro", S => { open(S); w18({ bKnown: true })(S) }, { say: "Here is the rest of that question. Part (i) showed that $B$ is $(0, -3)$." }),
    askCoord("x8-mid", "First, the midpoint of $AB$.", S => { keys(S); w18({ bKnown: true })(S) }, {
      x: 7.5, y: -1.5, lead: "M", dec: true,
      slip: (a, b) => (a === 15 && b === -3 ? "Add, then halve." : undefined),
      walk: [{ say: `Add the $x$ values and halve, $\\frac{${X(15)} + ${X(0)}}{2}$.` }, { say: `Then the $y$ values, $\\frac{${Y(0)} + ${Y(-3)}}{2}$.` }],
    }),
  ], { short: W18Cs }),
  ...asked({
    id: "x8", say: "Now find line $N$ on your own, then $C$.", ask: "Start with the gradient of $N$.", card: W18Cs, scene: S => w18({ mid: true, ring: "Mi", bKnown: true })(S),
    kind: lineKind({
      m: "−5", c: "36", at: ["7.5", "−1.5"], from: { m: "1÷5", name: "AB", perp: true }, finds: [{ u: "x", at: { y: "0" }, is: "7.2" }], more: ["0=−5x+36", "x=7.2"], end: "Yes, so $C$ is $(7.2, 0)$.",
      parts: [readPart("L", "y = \\frac{x}{5} + 3", "1÷5", [{ t: "$5$", say: "$x$ is divided by $5$ here, not multiplied by it." }, { t: "$3$", say: "That's where it crosses the $y$-axis." }], "$AB$ is parallel to $L$. What is the gradient of $L$?"), perpPart("AB", "1÷5", "−5")],
      drawn: S => w18({ mid: true, n: true, cpt: true, bKnown: true })(S),
    }),
  }),
  ...inQuestion(W18C, [
    watch("x8-mark", `So $C$ is $${coord(7.2, 0)}$. The midpoint, the gradient $-5$, putting in the midpoint and $y = 0$ each earn a mark, then the answer.`, S => { keys(S); w18({ mid: true, n: true, cpt: true, bKnown: true })(S); show(() => yEq("-5", 36))(S) }, 7),
  ], { short: W18Cs, seen: true }),
]

// ── check yourself ───────────────────────────────────────────────────────

/** A perpendicular bisector goes through the midpoint: the check asks for it by name. */
const MID = "\\text{the midpoint of }AB"
const midPart = (ends: string, right: string, half: string) => ({
  say: `What is the midpoint of ${ends}?`, right: `$${right}$`, yes: "Yes. The perpendicular bisector goes through it.",
  wrong: [{ t: `$${half}$`, say: "That's half of the step. Add it on to $A$." }],
})

const gradLike = (id: string, text: string, P: ReturnType<typeof plane>, m: number, c: number, want: number, typed: string, slips: { v: string; say: string }[], walk: Walk): Beat =>
  ask(id, text, S => { keys(S); P({ lines: [lineMC("L", m, c, { at: 0.2, name: "$L$" })] })(S) }, {
    answer: want, calc: true, dec: true, neg: true, typed, accept: v => Math.abs(v - want) < 0.0051,
    form: (_S, box) => row([atom("ql", W("gradient")), op("qe", "="), box]), slips, walk,
  })
const G0 = plane(-5, 6, -5, 6)
const CHECK = checkUp("c", [
  pictured("a parallel gradient",
    ["Line $L$ has equation $2y = 6x - 1$.\nWrite down the gradient of a line parallel to $L$.", gradLike("c1", "What is the gradient of a parallel line?", G0, 3, -0.5, 3, "3", [{ v: "6", say: "Divide by $2$ first, so that $y$ is on its own." }, { v: "−1÷3", say: "That is for a perpendicular line." }], [{ say: "Get $y$ on its own first. Divide by $2$." }, { say: "Parallel lines have the same gradient." }])],
    ["Line $L$ has equation $3y = 12x + 5$.\nWrite down the gradient of a line parallel to $L$.", gradLike("c1-like", "One more. What is a parallel line's gradient?", G0, 4, 5 / 3, 4, "4", [{ v: "12", say: "Divide by $3$ first, so that $y$ is on its own." }], [{ say: "Get $y$ on its own first. Divide by $3$." }, { say: "Parallel lines have the same gradient." }])]),
  pictured("a perpendicular gradient",
    ["Line $L$ has gradient $-\\frac{3}{4}$.\nWrite down the gradient of a line perpendicular to $L$.", gradLike("c2", "What is the gradient of a perpendicular line?", G0, -0.75, 1, 4 / 3, "4÷3", perpSlips(-0.75), perpWalk(-3, 4))],
    ["Line $L$ has gradient $\\frac{5}{2}$.\nWrite down the gradient of a line perpendicular to $L$.", gradLike("c2-like", "One more. What is a perpendicular line's gradient?", G0, 2.5, -1, -0.4, "−2÷5", perpSlips(2.5), perpWalk(5, 2))]),
  {
    id: "c3", what: "a parallel line through a point", say: "", made: true, card: "Line $L$ has equation $y = 3x - 4$.\nFind the equation of the line parallel to $L$ that passes through the point $(2, 7)$.", scene: given(plane(-3, 6, -5, 8), 3, -4, [2, 7]),
    kind: lineKind({ m: "3", c: "1", at: ["2", "7"], from: { m: "3", name: "L", perp: false }, end: "Yes, that's the line.", parts: [samePart("L", "3")], drawn: given(plane(-3, 6, -5, 8), 3, -4, [2, 7], [3, 1]) }),
    like: {
      id: "c3-like", say: "One more like it.", card: "Line $L$ has equation $y = -2x + 5$.\nFind the equation of the line parallel to $L$ that passes through the point $(3, 1)$.", scene: given(plane(-2, 6, -4, 8), -2, 5, [3, 1]),
      kind: lineKind({ m: "−2", c: "7", at: ["3", "1"], from: { m: "−2", name: "L", perp: false }, end: "Yes, that's the line.", parts: [samePart("L", "−2")], drawn: given(plane(-2, 6, -4, 8), -2, 5, [3, 1], [-2, 7]) }),
    },
  },
  {
    id: "c4", what: "a perpendicular line through a point", say: "", made: true, card: "Line $L$ has equation $y = 2 - \\frac{1}{3}x$.\nFind the equation of the line perpendicular to $L$ that passes through the point $(2, 1)$.", scene: given(plane(-4, 7, -6, 6), -1 / 3, 2, [2, 1]),
    kind: lineKind({ m: "3", c: "−5", at: ["2", "1"], from: { m: "−1÷3", name: "L", perp: true }, end: "Yes, that's the line.", parts: [perpPart("L", "−1÷3", "3")], drawn: given(plane(-4, 7, -6, 6), -1 / 3, 2, [2, 1], [3, -5]) }),
    like: {
      id: "c4-like", say: "One more like it.", card: "Line $L$ has equation $y = 4x + 1$.\nFind the equation of the line perpendicular to $L$ that passes through the point $(8, 3)$.", scene: given(plane(-2, 9, -2, 7), 4, 1, [8, 3]),
      kind: lineKind({ m: "−1÷4", c: "5", at: ["8", "3"], from: { m: "4", name: "L", perp: true }, end: "Yes, that's the line.", parts: [perpPart("L", "4", "−1÷4")], drawn: given(plane(-2, 9, -2, 7), 4, 1, [8, 3], [-0.25, 5]) }),
    },
  },
  {
    id: "c5", what: "a perpendicular bisector", say: "", made: true, card: "$A$ is the point $(1, 2)$ and $B$ is the point $(5, 8)$.\nFind the equation of the perpendicular bisector of $AB$.", scene: ends(plane(-1, 8, -1, 9), [1, 2], [5, 8]),
    kind: lineKind({ m: "−2÷3", c: "7", at: ["3", "5"], point: MID, mid: midPart("$(1, 2)$ and $(5, 8)$", "(3, 5)", "(2, 3)"), from: { m: "3÷2", name: "AB", perp: true }, end: "Yes, that's the perpendicular bisector.", parts: [stepPart("AB", "3÷2", "$B$ is $4$ across and $6$ up from $A$."), perpPart("AB", "3÷2", "−2÷3")], drawn: ends(plane(-1, 8, -1, 9), [1, 2], [5, 8], [-2 / 3, 7]) }),
    like: {
      id: "c5-like", say: "One more like it.", card: "$A$ is the point $(-2, 1)$ and $B$ is the point $(4, -1)$.\nFind the equation of the perpendicular bisector of $AB$.", scene: ends(plane(-4, 6, -5, 5), [-2, 1], [4, -1]),
      kind: lineKind({ m: "3", c: "−3", at: ["1", "0"], point: MID, mid: midPart("$(-2, 1)$ and $(4, -1)$", "(1, 0)", "(3, -1)"), from: { m: "−1÷3", name: "AB", perp: true }, end: "Yes, that's the perpendicular bisector.", parts: [stepPart("AB", "−1÷3", "$B$ is $6$ across and $2$ down from $A$."), perpPart("AB", "−1÷3", "3")], drawn: ends(plane(-4, 6, -5, 5), [-2, 1], [4, -1], [3, -3]) }),
    },
  },
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, parallel lines take the same step, and perpendicular lines take it turned.",
    enter: S => {
      open(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Parallel lines have the same gradient.",
          "Perpendicular lines cross at a right angle.",
          "For a perpendicular gradient, turn the gradient upside down and change its sign.",
          `To find an equation, find the gradient, then put in a point to find $${C("c")}$.`,
          "The perpendicular bisector goes through the midpoint, at a right angle.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...PARALLEL, ...PERP, ...FINDP, ...BISECT, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["pa-two", "Parallel lines"],
  ["pe-meet", "Perpendicular lines"],
  ["pq-ask", "Finding a perpendicular line"],
  ["pb-name", "The perpendicular bisector"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
