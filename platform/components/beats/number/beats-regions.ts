/**
 * Regions and inequalities (the graphs part of 2.6), on the number board's
 * coordinate plane.
 *
 * A line splits the plane in two. The student taps points where x = 2 and sees
 * the line they make, then drags a point to the side where x > 2, and to
 * where y > x + 1. On the line itself the two sides are equal, so a solid
 * line is included (≤, ≥) and a broken one is not (<, >). Which side: test a
 * point, (0, 0) when the line misses it. Several inequalities make one region
 * (the points that fit all of them); exams shade the side not wanted and
 * leave the region clear. Finding a region's inequalities: the first exam
 * question an edge at a time, together; the others on the open board
 * (openregion.ts), where the student writes them and an edge turns green once
 * it is right. A check of five at the end.
 *
 * Exam questions (read from the printed papers, marks from the mark
 * schemes): w22_11 Q16(b) x ≥ 1, y ≤ 5, y ≥ 2x + 1 [3] (B1 each, the third
 * FT their gradient; SC1 for the three lines); w24_12 Q17(a) x ≤ 4,
 * y ≤ x + 1 [2] (0 ≤ x not needed; SC1 for x = 4 and y = x + 1); s25_23 Q15
 * y < 2, y ≥ x/2, y ≥ 2 − x [4] (B1, B1, B2 or B1 for y = 2 − x); w20_12
 * Q21 (a) y > 2, y < 2x [2], (b) k = 4 and 5 [2] (M1 putting y = 7 into a
 * line, x = 5.5 or 3.5).
 *
 * Colours: lines chalk, the side being looked at a faint blue, the side not
 * wanted grey as on the paper, points to drag yellow, x blue and y pink,
 * green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import { type Vec } from "../geometry"
import { type Scene, BLUE, YELLOW, GREEN, CHALK, algValue } from "./scene"
import { type Beat, look, watch, askAlg, pickBeat, tapGraph, dragPt, inQuestion, qIntro, withSay, stack } from "./kit"
import { asked, checkUp, lookBack, pictured, practise } from "./open-kit"
import { speak } from "./openboard"
import { regionKind } from "./openregion"
import { X, Y, nm, coord, named, paired, plane, keys, open, pickRoom, glowEq, dot, grab, lattice, lineAB, lineMC, lineX, seg, region, type Area, type Line, type Pt } from "./coord-kit"

const typedAt = (t: string, x: number) => algValue(t, { x })
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = () => f(); look(S, ["eq"]) }
const ok = `\\;{\\color{${GREEN}}\\checkmark}`
const no = `\\;{\\color{#7a7875}\\times}`
type Cut = [number, number, number]
/** the side looked at: a clear blue tint (grey is for the side not wanted) */
const lit = (id: string, cut: Cut[], o: { tex?: string; labAt?: Vec; op?: number; at?: number } = {}): Area => region(id, cut, { col: BLUE, op: o.op ?? 0.14, tex: o.tex, labAt: o.labAt, at: o.at })
/** a side to tap: not shown */
const side = (id: string, cut: Cut[]): Area => region(id, cut, { op: 0, at: 0 })
/** the side not wanted: grey, as the paper shades it */
const grey = (id: string, cut: Cut[], at = 0.1): Area => region(id, cut, { at })
const sgn = (d: number) => (Math.abs(d) < 1e-9 ? "=" : d > 0 ? ">" : "<")
const signs = (lhs: string, rhs: string) => [`$${lhs} \\ge ${rhs}$`, `$${lhs} \\le ${rhs}$`, `$${lhs} > ${rhs}$`, `$${lhs} < ${rhs}$`]
const signNotes = (right: number, solid: boolean) => {
  // the options are ≥, ≤, >, <; say what each wrong one gets wrong
  const notes: Record<number, string> = {}
  const dir = (k: number) => (k === 0 || k === 2 ? ">" : "<")
  const incl = (k: number) => k < 2
  for (let k = 0; k < 4; k++) {
    if (k === right) continue
    const wrongSide = dir(k) !== dir(right)
    const wrongLine = incl(k) !== solid
    notes[k] = wrongSide
      ? "The region is on the other side of the line. Test a point inside it."
      : wrongLine ? (solid ? "The line is solid, so points on it are included." : "The line is broken, so points on it are left out.") : "Look again at the side and the line."
  }
  return notes
}

// ── 1. One side of a line ────────────────────────────────────────────────

const R1 = plane(-4, 5, -4, 5)
const RIGHT: Cut = [1, 0, -2], LEFT: Cut = [-1, 0, 2]
const UP: Cut = [0, 1, -1], DOWN: Cut = [0, -1, 1]
const x2 = (o: { dash?: boolean; glow?: boolean; at?: number } = {}) => lineX("l", 2, { at: o.at ?? -9, dash: o.dash, glow: o.glow, name: "$x = 2$" })
const y1 = (o: { dash?: boolean; at?: number } = {}) => lineAB("l", [0, 1], [1, 1], { at: o.at ?? -9, dash: o.dash, name: "$y = 1$" })
/** the point P to drag about, and the side it is on lit */
const sideBoard = (p: Vec, o: { line: Line; cuts: [Cut, Cut]; want?: string }) => (S: Scene) => {
  R1({
    pts: [grab("P", p[0], p[1], lattice(-4, 5, -4, 5), { tex: coord(p[0], p[1]), side: "ne" })],
    lines: [o.line],
    areas: [lit("a", [o.cuts[0]], { op: 0 }), lit("b", [o.cuts[1]], { op: 0 })],
    dragWant: o.want ? { P: o.want } : undefined,
  })(S)
}
/** light the side the point is on (f > 0: the first side) */
const lightSide = (S: Scene, f: number) => {
  const A = S.graph?.areas
  if (!A) return
  for (const a of A) a.op = Math.abs(f) < 1e-9 ? 0 : (a.id === "a") === f > 0 ? 0.14 : 0
}

const onY1: Pt = dot("Q", -2, 1, { tex: coord(-2, 1), side: "n", col: YELLOW, ring: YELLOW })
/** A point the student tapped on the line x = 2. */
const on2 = (at: string): Pt => { const [x, y] = at.split(",").map(Number); return dot(`v${y}`, x, y, { tex: coord(x, y), side: "e", col: YELLOW, at: 0 }) }

const ONE: Beat[] = [
  tapGraph("r-line", "Tap three points where $x = 2$.", S => { open(S); R1({ tap: "grid", want: ["2,-2", "2,1", "2,3"] })(S) }, {
    need: 3, key: h => `${h.x},${h.y}`,
    check: (_S, h) => (h.x === 2 ? true : `There, $x$ is $${nm(h.x ?? 0)}$. $x$ is how far across it is.`),
    each: (S, found) => { S.saved.on2 = found; R1({ pts: found.map(f => on2(f)), tap: "grid", want: ["2,-2", "2,1", "2,3"] })(S) },
    then: S => { R1({ pts: (S.saved.on2 as string[]).map(f => on2(f)), lines: [x2({ at: 0.2 })] })(S); speak(S, "They are all on one upright line. It is the line $x = 2$.") },
    walk: [{ say: "$x$ is how far across. Go $2$ across first." }, { say: "Then go up or down as far as you like." }],
    wait: 4200,
  }),
  dragPt("r-drag", "Drag $P$ to where $x > 2$.", S => {
    keys(S); sideBoard([-2, 2], { line: x2(), cuts: [RIGHT, LEFT], want: "4,2" })(S); lightSide(S, -4)
    S.eqFn = S2 => {
      const p = S2.graph?.pts.find(q => q.id === "P")
      if (!p) return row([atom("xl", X("x")), op("xe", "?"), atom("xv", "2")])
      return paired([{ l: atom("xl", X(nm(p.x))), eq: op("xe", sgn(p.x - 2)), r: [atom("xv", "2")] }], 1, 1.1)
    }
    look(S, ["eq"])
  }, {
    live: (S, _id, x, y) => { const q = S.graph?.pts.find(p => p.id === "P"); if (q) q.tex = coord(x, y); lightSide(S, x - 2) },
    check: (_S, x, _y, done) => (!done ? null : x > 2 ? true : x === 2 ? "On the line, $x$ is exactly $2$. It has to be more." : `There, $x$ is $${nm(x)}$, and that is less than $2$.`),
    then: S => {
      const p = S.graph!.pts.find(q => q.id === "P")!
      R1({ pts: [grab("P", p.x, p.y, lattice(-4, 5, -4, 5), { tex: coord(p.x, p.y), side: "ne" })], lines: [x2()], areas: [lit("a", [RIGHT], { op: 0.16 }), lit("aw", [RIGHT], { op: 0, tex: "x > 2", labAt: [3.6, p.y > 1 ? -2.5 : 3.5], at: 0.2 })] })(S)
      speak(S, "Everywhere on this side, $x > 2$. The whole side is called a *region*.")
    },
    walk: [{ say: "Bigger $x$ values are further to the right." }],
    wait: 4600,
  }),
  tapGraph("r-left", "Tap the region $x < 2$.", S => { open(S); R1({ lines: [x2()], areas: [side("R", [RIGHT]), side("L", [LEFT])], tap: "area", want: ["L"] })(S) }, {
    check: (_S, h) => (h.area === "L" ? true : "On that side, $x$ is more than $2$."),
    then: S => R1({ lines: [x2()], areas: [lit("L", [LEFT], { op: 0.16, tex: "x < 2", labAt: [-1.5, 3.5] })] })(S),
    walk: [{ say: "Less than $2$ is to the left, towards the smaller numbers." }],
  }),
  tapGraph("r-up", "Here is the line $y = 1$. Tap the region $y > 1$.", S => { open(S); R1({ lines: [y1({ at: 0.2 })], areas: [side("U", [UP]), side("D", [DOWN])], tap: "area", want: ["U"] })(S) }, {
    check: (_S, h) => (h.area === "U" ? true : "Below the line, $y$ is less than $1$."),
    then: S => R1({ lines: [y1()], areas: [lit("U", [UP], { op: 0.16, tex: "y > 1", labAt: [3.3, 3.5] })] })(S),
    walk: [{ say: "Bigger $y$ is higher up." }],
  }),
  pickBeat("r-solid", "$(-2, 1)$ is on the line. Is it in the region $y \\ge 1$?", S => {
    pickRoom(S); R1({ lines: [y1()], pts: [onY1] })(S)
    show(() => row([atom("a", Y(1)), op("e", "\\ge"), atom("b", "1"), atom("c", "\\;?")]))(S)
  }, {
    options: ["Yes", "No"], answer: 0, notes: { 1: "$\\ge$ means more than or equal to, and $1$ is equal to $1$." },
    then: S => { R1({ lines: [y1()], areas: [lit("U", [UP], { op: 0.16, tex: "y \\ge 1", labAt: [3.3, 3.5] })], pts: [onY1] })(S); show(() => row([atom("a", Y(1)), op("e", "\\ge"), atom("b", "1"), atom("c", ok)]))(S) },
    rightNote: "So the line is part of this region. It is drawn *solid*.", after: 4600,
  }),
  pickBeat("r-dash", "Is the same point in the region $y > 1$?", S => {
    pickRoom(S); R1({ lines: [y1()], pts: [onY1] })(S)
    show(() => row([atom("a", Y(1)), op("e", ">"), atom("b", "1"), atom("c", "\\;?")]))(S)
  }, {
    options: ["Yes", "No"], answer: 1, notes: { 0: "$1$ is not more than $1$." },
    then: S => { R1({ lines: [y1({ dash: true })], areas: [lit("U", [UP], { op: 0.16, tex: "y > 1", labAt: [3.3, 3.5] })], pts: [onY1] })(S); show(() => row([atom("a", Y(1)), op("e", ">"), atom("b", "1"), atom("c", no)]))(S) },
    rightNote: "So the line is left out of this region. It is drawn *broken*.", after: 4600,
  }),
  pickBeat("r-which", "Which inequality gives this region?", S => { pickRoom(S); R1({ lines: [lineAB("l", [0, -1], [1, -1], { at: 0.2, dash: true })], areas: [lit("D", [[0, -1, -1]], { op: 0.16 })] })(S) }, {
    options: ["$y < -1$", "$y \\le -1$", "$y > -1$"], answer: 0,
    notes: { 1: "The line is broken, so points on it are left out.", 2: "The region is below the line, where $y$ is less than $-1$." },
  }),
  pickBeat("r-which2", "Here is another region. Which inequality gives it?", S => { pickRoom(S); R1({ lines: [lineX("l", -2, { at: 0.2 })], areas: [lit("R", [[1, 0, 2]], { op: 0.16 })] })(S) }, {
    options: ["$x \\ge -2$", "$x > -2$", "$x \\le -2$"], answer: 0,
    notes: { 1: "The line is solid, so points on it are included.", 2: "The region is to the right, where $x$ is more than $-2$." },
  }),
]

// ── 2. Sloping lines ─────────────────────────────────────────────────────

const R2 = plane(-4, 5, -4, 6)
const ABOVE: Cut = [-1, 1, -1], BELOW: Cut = [1, -1, 1]
const yx1 = (o: { at?: number } = {}) => lineMC("l", 1, 1, { at: o.at ?? -9, name: "$y = x + 1$" })
// y = 2x − 3: the side y < 2x − 3 is away from (0, 0)
const L2: Cut = [2, -1, -3], L2o: Cut = [-2, 1, 3]
const y2x3 = (o: { dash?: boolean; at?: number } = {}) => lineMC("l", 2, -3, { at: o.at ?? -9, dash: o.dash, name: "$y = 2x - 3$" })
// x + y ≤ 4 holds (0, 0)
const S4: Cut = [-1, -1, 4], S4o: Cut = [1, 1, -4]

const Y2X: Cut = [-2, 1, 0], Y2Xo: Cut = [2, -1, 0]
const y2x = (o: { at?: number } = {}) => lineMC("l", 2, 0, { at: o.at ?? -9, name: "$y = 2x$" })
/** the point the student chose to test, and what it comes to in y ≥ 2x */
const testPt = (x: number, y: number) => dot("T", x, y, { tex: coord(x, y), side: x >= 0 ? "se" : "nw", col: YELLOW, ring: YELLOW, at: 0 })
const testRow = (x: number, y: number) => show(() => row([atom("a", Y(nm(y))), op("e", "\\ge"), atom("b", `2 \\times ${X(x < 0 ? `(${nm(x)})` : nm(x))}`), atom("c", y >= 2 * x ? ok : no)]))

const SLOPE: Beat[] = [
  dragPt("s-drag", "Drag $P$ to where its $y$ is more than $x + 1$.", S => {
    keys(S)
    R2({ pts: [grab("P", 2, -1, lattice(-4, 5, -4, 6), { tex: coord(2, -1), side: "ne" })], lines: [yx1({ at: 0.2 })], areas: [lit("a", [ABOVE], { op: 0 }), lit("b", [BELOW], { op: 0 })], dragWant: { P: "1,4" } })(S)
    lightSide(S, -4)
    S.eqFn = S2 => {
      const p = S2.graph?.pts.find(q => q.id === "P")
      if (!p) return row([atom("yl", Y("y")), op("ye", "?"), atom("yr", `${X("x")} + 1`)])
      return paired([{ l: atom("yl", Y(nm(p.y))), eq: op("ye", sgn(p.y - p.x - 1)), r: [atom("yr", `${X(p.x < 0 ? `(${nm(p.x)})` : nm(p.x))} + 1`)] }], 3, 1.1)
    }
    look(S, ["eq"])
  }, {
    live: (S, _id, x, y) => { const q = S.graph?.pts.find(p => p.id === "P"); if (q) q.tex = coord(x, y); lightSide(S, y - x - 1) },
    check: (_S, x, y, done) => (!done ? null : y > x + 1 ? true : y === x + 1 ? "On the line, $y$ is equal to $x + 1$. It has to be more." : `There, $y$ is $${nm(y)}$ and $x + 1$ is $${nm(x + 1)}$. $y$ is less.`),
    then: S => {
      const p = S.graph!.pts.find(q => q.id === "P")!
      R2({ pts: [grab("P", p.x, p.y, lattice(-4, 5, -4, 6), { tex: coord(p.x, p.y), side: "ne" })], lines: [yx1()], areas: [lit("a", [ABOVE], { op: 0.16 }), lit("aw", [ABOVE], { op: 0, tex: "y > x + 1", labAt: p.x < 0 ? [1.2, 5.2] : [-2.2, 4.2], at: 0.2 })] })(S)
      speak(S, "Everywhere above this line, $y > x + 1$.")
    },
    walk: [{ say: "A bigger $y$ is higher up. Drag $P$ up past the line." }],
    wait: 4200,
  }),
  tapGraph("s-below", "Now tap the region $y < x + 1$.", S => { open(S); R2({ lines: [yx1()], areas: [side("a", [ABOVE]), side("b", [BELOW])], tap: "area", want: ["b"] })(S) }, {
    check: (_S, h) => (h.area === "b" ? true : "Above the line, $y$ is more than $x + 1$."),
    then: S => R2({ lines: [yx1()], areas: [lit("b", [BELOW], { op: 0.16, tex: "y < x + 1", labAt: [3, -2] })] })(S),
    walk: [{ say: "Less $y$ is lower down." }],
  }),
  pickBeat("s-put", "Which side is $y < 2x - 3$? Test $(0, 0)$ in it. Is it true?", S => {
    pickRoom(S); R2({ lines: [y2x3({ at: 0.2 })], pts: [dot("O", 0, 0, { col: YELLOW, ring: YELLOW })] })(S)
    show(() => row([atom("a", Y(0)), op("e", "<"), atom("b", `2 \\times ${X(0)} - 3`), atom("c", "\\;?")]))(S)
  }, {
    options: ["True", "Not true"], answer: 1,
    notes: { 0: "$2 \\times 0 - 3 = -3$, and $0$ is not less than $-3$." },
    then: S => show(() => row([atom("a", Y(0)), op("e", "<"), atom("b", "-3"), atom("c", no)]))(S),
    rightNote: "It isn't true, so $(0, 0)$ is on the *other* side of the line.",
  }),
  tapGraph("s-tap", "Now tap the region $y < 2x - 3$.", S => {
    keys(S); R2({ lines: [y2x3()], pts: [dot("O", 0, 0, { col: YELLOW })], areas: [side("N", [L2]), side("O2", [L2o])], tap: "area", want: ["N"] })(S)
    show(() => row([atom("a", Y(0)), op("e", "<"), atom("b", "-3"), atom("c", no)]))(S)
  }, {
    check: (_S, h) => (h.area === "N" ? true : "That side has $(0, 0)$ in it, and $(0, 0)$ did not fit."),
    then: S => R2({ lines: [y2x3()], pts: [dot("O", 0, 0, { col: YELLOW })], areas: [lit("N", [L2], { op: 0.16, tex: "y < 2x - 3", labAt: [3.6, -2.4] })] })(S),
    walk: [{ say: "The region is the side without $(0, 0)$." }],
  }),
  tapGraph("s-xy", "Now $x + y \\le 4$. Test $(0, 0)$, then tap the region.", S => {
    keys(S); R2({ lines: [lineMC("l", -1, 4, { at: 0.2, name: "$x + y = 4$" })], pts: [dot("O", 0, 0, { col: YELLOW, ring: YELLOW })], areas: [side("A", [S4]), side("B", [S4o])], tap: "area", want: ["A"] })(S)
    show(() => row([atom("a", `${X(0)} + ${Y(0)}`), op("e", "\\le"), atom("b", "4"), atom("c", "\\;?")]))(S)
  }, {
    check: (_S, h) => (h.area === "A" ? true : "Test $(0, 0)$. $0 + 0 = 0$, which is less than $4$, so $(0, 0)$ is in the region."),
    then: S => {
      R2({ lines: [lineMC("l", -1, 4, { at: -9, name: "$x + y = 4$" })], pts: [dot("O", 0, 0, { col: YELLOW })], areas: [lit("A", [S4], { op: 0.16, tex: "x + y \\le 4", labAt: [-1.8, -1.6] })] })(S)
      show(() => row([atom("a", `${X(0)} + ${Y(0)}`), op("e", "\\le"), atom("b", "4"), atom("c", ok)]))(S)
    },
    walk: [{ say: "$0 + 0 = 0$, and $0 \\le 4$ is true.", show: glowEq("a") }, { say: "So the region is the side with $(0, 0)$ in it." }],
  }),
  tapGraph("s-origin", "This line goes through $(0, 0)$. Tap another point to test.", S => {
    keys(S); R2({ lines: [y2x({ at: 0.2 })], pts: [dot("O", 0, 0, { col: CHALK })], tap: "grid", want: ["2,0"] })(S)
  }, {
    check: (_S, h) => (h.y !== 2 * (h.x ?? 0) ? true : "That point is on the line too. Pick one that is off it."),
    then: (S, h) => {
      const x = h.x ?? 2, y = h.y ?? 0
      S.saved.test = [x, y]
      R2({ lines: [y2x()], pts: [testPt(x, y)] })(S); testRow(x, y)(S)
      speak(S, y >= 2 * x ? "Your point fits $y \\ge 2x$, so it is in the region." : "Your point doesn't fit $y \\ge 2x$, so it isn't in the region.")
    },
    walk: [{ say: "Any point that isn't on the line will do." }],
    wait: 4600,
  }),
  tapGraph("s-origin2", "So tap the region $y \\ge 2x$.", S => {
    const [x, y] = (S.saved.test as Vec | undefined) ?? [2, 0]
    keys(S); R2({ lines: [y2x()], pts: [testPt(x, y)], areas: [side("U", [Y2X]), side("D", [Y2Xo])], tap: "area", want: ["U"] })(S); testRow(x, y)(S)
  }, {
    check: (S, h) => {
      const [x, y] = (S.saved.test as Vec | undefined) ?? [2, 0]
      return h.area === "U" ? true : y >= 2 * x ? "Your point fits, and it is on the other side." : "Your point is on that side, and it didn't fit."
    },
    then: S => R2({ lines: [y2x()], pts: S.graph!.pts.map(p => ({ ...p })), areas: [lit("U", [Y2X], { op: 0.16, tex: "y \\ge 2x", labAt: [-2.2, 3.5] })] })(S),
    walk: [{ say: "Look at the line under the graph. Does your point fit?" }],
  }),
]

// ── 3. Shading a region ──────────────────────────────────────────────────

// x ≥ 1 (solid), y < 4 (broken), y ≥ x − 1 (solid): the triangle (1, 0), (1, 4), (5, 4)
const R3 = plane(-2, 6, -2, 6)
const XL: Cut = [-1, 0, 1], YU: Cut = [0, 1, -4], DIAG: Cut = [1, -1, -1]
const XLin: Cut = [1, 0, -1], YUin: Cut = [0, -1, 4], DIAGin: Cut = [-1, 1, 1]
const hLines = (n: number, lit0?: number): Line[] => [
  lineX("a", 1, { at: -9, glow: lit0 === 0 }),
  ...(n > 1 ? [lineAB("b", [0, 4], [1, 4], { at: -9, dash: true, glow: lit0 === 1 })] : []),
  ...(n > 2 ? [lineMC("c", 1, -1, { at: -9, glow: lit0 === 2 })] : []),
]
const hShade = (n: number): Area[] => [grey("ga", [XL], -9), ...(n > 1 ? [grey("gb", [YU], -9)] : []), ...(n > 2 ? [grey("gc", [DIAG], -9)] : [])]
/** the three inequalities, each ticked once drawn; a short screen keeps one line under the plane (the one being drawn, else the last) */
const hList = (n: number, lit0?: number) => (S: Scene) => {
  S.eqFn = S2 => {
    const rows = ["x \\ge 1", "y < 4", "y \\ge x - 1"].map((t, i) => row([atom(`h${i}`, i === lit0 ? `{\\color{${YELLOW}}${t}}` : i < n ? `${t}${ok}` : t)]))
    if (S2.h < 700) return rows[lit0 ?? Math.min(2, Math.max(0, n - 1))]
    return stack("h1", stack("h0", rows[0], rows[1]), rows[2])
  }
  look(S, ["eq"])
}
/** draw edge i: solid or broken */
const lineKind = (id: string, i: number, text: string, solid: boolean) => pickBeat(id, text, S => { pickRoom(S); R3({ lines: hLines(i), areas: hShade(i) })(S); hList(i, i)(S) }, {
  options: ["Solid", "Broken"], answer: solid ? 0 : 1,
  notes: { [solid ? 1 : 0]: solid ? "With $\\le$ or $\\ge$ the line is included, so it is solid." : "With $<$ or $>$ the line is left out, so it is broken." },
  then: S => R3({ lines: hLines(i + 1, i), areas: hShade(i) })(S),
})
/** shade the side not wanted for edge i */
const shadeSide = (id: string, i: number, text: string, keep: Cut, drop: Cut, wrong: string) => tapGraph(id, text, S => {
  keys(S); R3({ lines: hLines(i + 1, i), areas: [...hShade(i), side("k", [keep]), side("d", [drop])], tap: "area", want: ["d"] })(S); hList(i, i)(S)
}, {
  check: (_S, h) => (h.area === "d" ? true : h.area === "k" ? wrong : "Tap one side of the yellow line."),
  then: S => { R3({ lines: hLines(i + 1), areas: hShade(i + 1) })(S); hList(i + 1)(S) },
  walk: [{ say: "Shade the side whose points do not fit." }],
})

/** what is left clear, with its name */
const clearR = lit("R", [XLin, YUin, DIAGin], { op: 0.14, tex: "R", labAt: [1.5, 1.4] })

const SHADE: Beat[] = [
  watch("h-many", "A region can have several inequalities. Its points fit all of them.", S => { keys(S); R3({ lines: hLines(0) })(S); hList(0)(S) }, 4.6),
  lineKind("h-a1", 0, "Start with $x \\ge 1$. Is its line solid or broken?", true),
  shadeSide("h-a2", 0, "Exams shade the side that is *not* wanted. Tap that side.", XLin, XL, "Those points fit $x \\ge 1$, so they stay clear."),
  lineKind("h-b1", 1, "Now $y < 4$. Solid or broken?", false),
  shadeSide("h-b2", 1, "Tap the side that does not fit $y < 4$.", YUin, YU, "Those points have $y$ less than $4$, so they fit."),
  lineKind("h-c1", 2, "Last, $y \\ge x - 1$. Solid or broken?", true),
  shadeSide("h-c2", 2, "Test $(0, 0)$ in $y \\ge x - 1$, then tap the side that does not fit.", DIAGin, DIAG, "That side has $(0, 0)$, and $0 \\ge 0 - 1$ is true. It fits."),
  tapGraph("h-in", "The clear part is called $R$. Tap a point inside it.", S => {
    keys(S); R3({ lines: hLines(3), areas: [...hShade(3), clearR], tap: "grid", want: ["2,3"] })(S); hList(3)(S)
  }, {
    check: (S, h) => {
      const x = h.x ?? 99, y = h.y ?? 99
      if (x >= 1 && y < 4 && y >= x - 1) { S.saved.rin = [x, y]; return true }
      if (y === 4 && x >= 1 && x <= 5) return "Points on the broken line are left out, because it is $y < 4$."
      return "That point is in a shaded part. Its coordinates do not fit all three."
    },
    then: S => {
      const p = (S.saved.rin as Vec | undefined) ?? [2, 3]
      R3({ lines: hLines(3), areas: [...hShade(3), clearR], pts: [dot("T", p[0], p[1], { tex: coord(p[0], p[1]), side: "nw", col: GREEN })] })(S)
      speak(S, "Your point fits all three inequalities.")
    },
    walk: [{ say: "Look for a corner of the grid that isn't shaded." }, { say: "Keep off the broken line." }],
  }),
]

// ── 4. Finding the inequalities ──────────────────────────────────────────

// w22_11 Q16: x = 1, y = 5 and L (y = 2x + 1); the shaded triangle (1, 3), (1, 5), (2, 5) is the region
const Q16 = plane(0, 4, 0, 6)
const q16 = (o: { lit?: string; name?: boolean } = {}) => Q16({
  lines: [lineX("x1", 1, { at: -9, glow: o.lit === "x1" }), lineAB("y5", [0, 5], [1, 5], { at: -9, glow: o.lit === "y5" }), lineMC("L", 2, 1, { at: -9, name: "$L$", glow: o.lit === "L" })],
  areas: [region("R", [[1, 0, -1], [0, -1, 5], [-2, 1, -1]], { at: -9, op: 0.3 })],
})
const Q16B = "(b) The shaded region on the diagram is defined by three inequalities.\nWrite down these three inequalities."
// w24_12 Q17: A (0, 1), B (4, 5), C (4, −5); AC is y = −3x/2 + 1, the shaded triangle ABC
const W24 = plane(-1, 5, -5, 5)
const w24 = (o: { lit?: string } = {}) => W24({
  pts: [dot("A", 0, 1, { tex: "A", side: "nw", col: "#e8e6e0" }), dot("B", 4, 5, { tex: "B", side: "ne", col: "#e8e6e0" }), dot("Cc", 4, -5, { tex: "C", side: "se", col: "#e8e6e0" })],
  lines: [seg("ab", [0, 1], [4, 5], { at: -9, glow: o.lit === "ab" }), seg("bc", [4, 5], [4, -5], { at: -9, glow: o.lit === "bc" }), seg("ca", [4, -5], [0, 1], { at: -9 })],
  areas: [region("T", [[-1, 0, 4], [1, -1, 1], [1.5, 1, -1]], { at: -9, op: 0.3 })],
})
const W24A = "The diagram shows a shaded triangle, $ABC$, drawn on a $1$ cm square grid.\nThe equation of the line $AC$ is $y = -\\frac{3}{2}x + 1$.\n(a) The shaded region inside triangle $ABC$ is defined by three inequalities.\nOne of these inequalities is $y \\ge -\\frac{3}{2}x + 1$.\nFind the other two inequalities."
// s25_23 Q15: y = 2 (broken), y = 2 − x, y = x/2; R (unshaded) is y < 2, y ≥ x/2, y ≥ 2 − x
const S25 = plane(-5, 5, -4, 6)
const s25Grey = (): Area[] => [grey("g1", [[0, 1, -2]], -9), grey("g2", [[0, -1, 2], [0.5, -1, 0]], -9), grey("g3", [[0, -1, 2], [-0.5, 1, 0], [-1, -1, 2]], -9)]
const s25 = (o: { lit?: string; test?: boolean } = {}) => S25({
  lines: [lineAB("y2", [0, 2], [1, 2], { at: -9, dash: true, glow: o.lit === "y2" }), lineMC("d", -1, 2, { at: -9, glow: o.lit === "d" }), lineMC("h", 0.5, 0, { at: -9, glow: o.lit === "h" })],
  areas: [...s25Grey(), region("R", [[0, -1, 2], [-0.5, 1, 0], [1, 1, -2]], { op: 0, tex: "R", labAt: [1.5, 1.4], at: -9 })],
  pts: o.test ? [dot("T", 2, 1.5, { tex: coord(2, 1.5), side: "ne", col: YELLOW, ring: YELLOW })] : [],
})
const S25Q = "Find the three inequalities that define the unshaded region, $R$."
// w20_12 Q21: A (1, 2), B (13, 2), C (4, 8); BC is 2x + 3y = 32; inside: y > 2, y < 2x
const W20 = plane(0, 14, 0, 9)
const w20 = (o: { lit?: string; tap?: boolean; found?: Vec[]; guide?: boolean } = {}) => W20({
  pts: [dot("A", 1, 2, { tex: named("A", 1, 2), side: "s", col: "#e8e6e0" }), dot("B", 13, 2, { tex: named("B", 13, 2), side: "s", col: "#e8e6e0" }), dot("Cc", 4, 8, { tex: named("C", 4, 8), side: "ne", col: "#e8e6e0" }),
    ...(o.found ?? []).map((p, i) => dot(`k${i}`, p[0], p[1], { col: GREEN, at: 0 }))],
  lines: [seg("ab", [1, 2], [13, 2], { at: -9, glow: o.lit === "ab" }), seg("bc", [13, 2], [4, 8], { at: -9 }), seg("ca", [4, 8], [1, 2], { at: -9, glow: o.lit === "ca" }), ...(o.guide ? [lineAB("g7", [0, 7], [1, 7], { at: 0.1, dash: true, col: YELLOW })] : [])],
  areas: [region("T", [[0, 1, -2], [2, -1, 0], [-2, -3, 32]], { at: -9, op: 0.3 })],
  tap: o.tap ? "grid" : undefined, want: o.tap ? ["4,7", "5,7"] : undefined,
})
const W20S = "The diagram shows a triangle formed by joining the points $A(1, 2)$, $B(13, 2)$ and $C(4, 8)$.\nThe equation of the line $BC$ is $2x + 3y = 32$.\n"
const W20A = W20S + "(a) The region inside triangle $ABC$ is defined by three inequalities.\nOne of these is $2x + 3y < 32$.\nWrite down the other two inequalities."
const W20B = W20S + "(b) The point $(k, 7)$, where $k$ is an integer, lies inside triangle $ABC$.\nFind the possible values of $k$."

const lineNotes = (m: number, c: number) => (t: string): string | undefined => {
  const at = (f: (x: number) => number) => [0.5, 1.7, 3.1].every(x => { const v = typedAt(t, x); return v !== null && Math.abs(v - f(x)) < 1e-6 })
  if (at(x => m * x - c)) return "Check the sign of $c$."
  if (at(x => -m * x + c)) return "Check the sign of the gradient."
  if (m !== 0 && at(x => x / m + c)) return "That gradient is upside down."
  return undefined
}

const other = (c: Cut): Cut => [-c[0], -c[1], -c[2]]
/** A region left clear, with the rest shaded a piece at a time (no part is shaded twice). */
const unshaded = (P: ReturnType<typeof plane>, lines: Line[], cuts: Cut[], labAt: Vec) => P({ lines, areas: [...cuts.map((c, i) => grey(`g${i}`, [other(c), ...cuts.slice(0, i)], -9)), region("R", cuts, { op: 0, tex: "R", labAt, at: -9 })] })
/** A region shaded on its own, as some papers print it. */
const shaded = (P: ReturnType<typeof plane>, lines: Line[], cuts: Cut[]) => P({ lines, areas: [region("R", cuts, { at: -9, op: 0.3 })] })

const FIND: Beat[] = [
  ...inQuestion(Q16B, [
    qIntro("x1-intro", S => { open(S); q16()(S) }),
    pickBeat("x1-x", "The *shaded* part is the region here. Which goes with $x = 1$?", S => { pickRoom(S); q16({ lit: "x1" })(S) }, {
      options: signs("x", "1"), answer: 0, notes: signNotes(0, true),
    }),
    pickBeat("x1-y", "Which inequality goes with the flat edge, $y = 5$?", S => { pickRoom(S); q16({ lit: "y5" })(S); show(() => row([atom("a", `x \\ge 1${ok}`)]))(S) }, {
      options: signs("y", "5"), answer: 1, notes: signNotes(1, true),
    }),
    askAlg("x1-l", "Last, the line $L$. Part (a) found its gradient is $2$. What is its equation?", S => { keys(S); q16({ lit: "L" })(S) }, {
      target: "2x+1", vars: ["x"], form: "any", lead: "y",
      above: () => stack("p", row([atom("a", `x \\ge 1${ok}`)]), row([atom("b", `y \\le 5${ok}`)])),
      notes: lineNotes(2, 1),
      walk: [{ say: "The gradient, $2$, goes in front of $x$." }, { say: "The number on the end is where $L$ crosses the $y$-axis." }],
    }),
    pickBeat("x1-L", "So which inequality goes with $L$?", S => { pickRoom(S); q16({ lit: "L" })(S); show(() => stack("p", row([atom("a", `x \\ge 1${ok}`)]), row([atom("b", `y \\le 5${ok}`)])))(S) }, {
      options: signs("y", "2x + 1"), answer: 0, notes: signNotes(0, true),
    }),
    watch("x1-mark", "Each inequality earns a mark. The three equations alone would earn just one.", S => {
      keys(S); q16()(S); show(() => stack("p", row([atom("a", "x \\ge 1,\\;\\; y \\le 5")]), row([atom("c", "y \\ge 2x + 1")])))(S)
    }, 6.4),
  ]),
  ...asked({
    id: "x2", read: "This one on your own. Read it first.", say: "Write the other two inequalities.", ask: "Start with either edge.", card: W24A, scene: S => w24()(S),
    short: "(a) One inequality is $y \\ge -\\frac{3}{2}x + 1$. Find the other two that define the shaded region.",
    kind: regionKind({
      at: [3, 1], region: "the triangle", given: "y≥−3x÷2+1", end: "Yes. Those two and the one given make the triangle.",
      edges: [
        { v: "x≤4", line: "bc", parts: [{ say: "Look at $BC$. What is its equation?", right: "$x = 4$", wrong: [{ t: "$y = 4$", say: "It stands upright, so it is $x$ that stays the same." }], yes: "Yes, every point on it has $x = 4$." }] },
        { v: "y≤x+1", line: "ab", parts: [
          { say: "Where does $AB$ cross the $y$-axis?", right: "At $1$", wrong: [{ t: "At $5$", say: "That is how high $B$ is. Look at $A$." }], yes: "Yes, so $c = 1$." },
          { say: "$B$ is $4$ across and $4$ up from $A$. What's the gradient?", right: "$1$", wrong: [{ t: "$4$", say: "That's the rise. Divide it by the run." }], yes: "Yes, so $AB$ is $y = x + 1$." },
        ] },
      ],
    }),
  }),
  ...inQuestion(W24A, [
    watch("x2-mark", "One mark each. If both signs go wrong, the two lines $x = 4$ and $y = x + 1$ still earn one.", S => { keys(S); w24()(S); show(() => stack("p", row([atom("a", "x \\le 4")]), row([atom("b", "y \\le x + 1")])))(S) }, 5.6),
  ], { seen: true }),
  ...practise({
    id: "x3", read: "Here $R$ is the *unshaded* part. Read the question first.", say: "Write the three inequalities.", ask: "Start with any edge.", card: S25Q, scene: S => s25()(S),
    kind: regionKind({
      at: [2, 1.5], region: "$R$", end: "Yes, those three define $R$.",
      edges: [
        { v: "y<2", line: "y2", parts: [{ say: "One line is flat. What is its equation?", right: "$y = 2$", wrong: [{ t: "$x = 2$", say: "It is flat, so it is $y$ that stays the same." }], yes: "Yes, every point on it has $y = 2$." }] },
        { v: "y≥2−x", line: "d", parts: [
          { say: "Where does the line going down cross the $y$-axis?", right: "At $2$", wrong: [{ t: "At $0$", say: "That's the other sloping line. Follow the one going down." }], yes: "Yes, so $c = 2$." },
          { say: "It goes $1$ down for each $1$ across. What's the gradient?", right: "$-1$", wrong: [{ t: "$1$", say: "It goes down, so its gradient is negative." }], yes: "Yes, so its equation is $y = 2 - x$." },
        ] },
        { v: "y≥x÷2", line: "h", parts: [{ say: "One line goes through $(0, 0)$. What's its gradient?", right: "$\\frac{1}{2}$", wrong: [{ t: "$2$", say: "That's the run over the rise. The rise goes on top." }], yes: "Yes, so its equation is $y = \\frac{1}{2}x$." }] },
      ],
    }),
  }, {
    id: "x3-like", say: "Now try one like it.", ask: "Start with any edge.", card: S25Q, scene: unshaded(plane(-4, 5, -3, 6), [lineAB("f", [0, -1], [1, -1], { at: -9 }), lineMC("d", 1, 1, { at: -9, dash: true }), lineX("u", 3, { at: -9 })], [[0, 1, 1], [1, -1, 1], [-1, 0, 3]], [1.6, 0.6]),
    kind: regionKind({
      at: [2, 1], region: "$R$", end: "Yes, those three define $R$.",
      edges: [
        { v: "y≥−1", line: "f", parts: [{ say: "One line is flat. What is its equation?", right: "$y = -1$", wrong: [{ t: "$x = -1$", say: "It is flat, so it is $y$ that stays the same." }], yes: "Yes, every point on it has $y = -1$." }] },
        { v: "x≤3", line: "u", parts: [{ say: "One line stands upright. What is its equation?", right: "$x = 3$", wrong: [{ t: "$y = 3$", say: "It stands upright, so it is $x$ that stays the same." }], yes: "Yes, every point on it has $x = 3$." }] },
        { v: "y<x+1", line: "d", parts: [{ say: "What's the gradient of the sloping line?", right: "$1$", wrong: [{ t: "$-1$", say: "It goes up, so its gradient is positive." }], yes: "Yes, so its equation is $y = x + 1$." }] },
      ],
    }),
  }),
  ...inQuestion(S25Q, [
    watch("x3-mark", "$y < 2$ and $y \\ge \\frac{1}{2}x$ earn a mark each, and $y \\ge 2 - x$ two. Its line, $y = 2 - x$, earns one of those on its own.", S => {
      keys(S); s25()(S); show(() => stack("p", row([atom("a", "y < 2,\\;\\; y \\ge \\frac{1}{2}x")]), row([atom("c", "y \\ge 2 - x")])))(S)
    }, 7),
  ], { seen: true }),
  ...asked({
    id: "x4", read: "One more on your own. Read it first.", say: "Write the other two inequalities.", ask: "Start with either edge.", card: W20A, scene: S => w20()(S),
    short: "(a) The region inside triangle $ABC$ has $2x + 3y < 32$. Write the other two inequalities.",
    kind: regionKind({
      at: [5, 4], region: "the triangle", given: "2x+3y<32", strict: "The one given uses $<$, so points on these edges don't count.", end: "Yes, those two are right.",
      edges: [
        { v: "y>2", line: "ab", parts: [{ say: "$A$ and $B$ both have $y = 2$. What is the line $AB$?", right: "$y = 2$", wrong: [{ t: "$x = 2$", say: "It is flat, so it is $y$ that stays the same." }], yes: "Yes, $AB$ is $y = 2$." }] },
        { v: "y<2x", line: "ca", parts: [
          { say: "$C$ is $3$ across and $6$ up from $A$. What's the gradient?", right: "$2$", wrong: [{ t: "$\\frac{1}{2}$", say: "That's the run over the rise. The rise goes on top." }], yes: "Yes, so $y = 2x + c$." },
          { say: "Put in $A$, so $2 = 2 \\times 1 + c$. What is $c$?", right: "$0$", wrong: [{ t: "$2$", say: "$2 \\times 1$ is $2$ already." }], yes: "Yes, so $AC$ is $y = 2x$." },
        ] },
      ],
    }),
  }),
  ...inQuestion(W20B, [
    tapGraph("x4-k", "(b) Tap each point $(k, 7)$, with $k$ a whole number, inside the triangle.", S => { open(S); w20({ tap: true })(S); if (S.h >= 700) show(() => stack("p", row([atom("a", "y > 2,\\; y < 2x")]), row([atom("b", "2x + 3y < 32")])))(S) }, {
      need: 2, key: h => `${h.x},${h.y}`,
      check: (_S, h) => {
        const x = h.x ?? 99, y = h.y ?? 99
        if (y !== 7) return "The point is $(k, 7)$, so its $y$ is $7$."
        if (y < 2 * x && 2 * x + 3 * y < 32) return true
        return "That point is outside the triangle."
      },
      each: (S, found) => w20({ tap: true, found: found.map(f => f.split(",").map(Number) as Vec) })(S),
      then: S => w20({ found: [[4, 7], [5, 7]] })(S),
      walk: [{ say: "All these points are on the line $y = 7$.", show: S => { w20({ tap: true, guide: true })(S) } }, { say: "Look along it for whole numbers inside the triangle." }],
    }),
    watch("x4-mark", "So $k = 4$ or $5$. Putting $y = 7$ into the lines gives $x = 3.5$ and $x = 5.5$, and that earns the method mark.", S => {
      keys(S); w20({ found: [[4, 7], [5, 7]], guide: true })(S)
      show(() => stack("p", row([atom("a", `${Y(7)} = 2x`), op("e", "\\Rightarrow"), atom("b", "x = 3.5")]), row([atom("c", `2x + 3 \\times ${Y(7)} = 32`), op("f", "\\Rightarrow"), atom("g", "x = 5.5")])))(S)
    }, 7),
  ]),
]

// ── the check ────────────────────────────────────────────────────────────

const K = plane(-4, 5, -4, 5)
/** Which inequality is this region? */
const whichOne = (id: string, line: Line, cut: Cut, lhs: string, rhs: string, right: number, solid: boolean): Beat =>
  pickBeat(id, "Which inequality is it?", S => { pickRoom(S); shaded(K, [line], [cut])(S) }, { options: signs(lhs, rhs), answer: right, notes: signNotes(right, solid) })
/** Tap one side of a line: the one that fits, or the one to shade. */
const oneSide = (id: string, text: string, line: Line, fits: Cut, o: { shade?: boolean; note: string }): Beat => {
  const want = o.shade ? other(fits) : fits
  return tapGraph(id, text, S => { open(S); K({ lines: [line], areas: [side("w", [want]), side("n", [other(want)])], tap: "area", want: ["w"] })(S) }, {
    check: (_S, h) => (h.area === "w" ? true : o.note),
    then: S => K({ lines: [{ ...line, at: -9 }], areas: [o.shade ? grey("w", [want]) : lit("w", [want], { op: 0.18 })] })(S),
    walk: [{ say: "Test $(0, 0)$. Does it fit?" }],
  })
}
/** Tap a point that fits two inequalities, with only their lines drawn. */
const inBoth = (id: string, lines: Line[], cuts: Cut[], want: string): Beat =>
  tapGraph(id, "Tap a whole-number point in the region.", S => { open(S); K({ lines, tap: "grid", want: [want] })(S) }, {
    check: (S, h) => {
      const v = cuts.map(c => c[0] * (h.x ?? 99) + c[1] * (h.y ?? 99) + c[2])
      if (v.every(t => t > 0)) { S.saved[id] = [h.x, h.y]; return true }
      return v.every(t => t >= 0) ? "That point is on a broken line, so it is left out." : `Put $(${nm(h.x ?? 0)}, ${nm(h.y ?? 0)})$ into both. It has to fit each one.`
    },
    then: S => { const [x, y] = S.saved[id] as Vec; K({ lines, areas: [lit("w", cuts, { op: 0.18 })], pts: [dot("T", x, y, { tex: coord(x, y), side: "ne", col: GREEN })] })(S) },
    walk: [{ say: "Find the side of each line that fits. The region is where they overlap." }],
  })
const THREE = "The shaded region on the diagram is defined by three inequalities.\nWrite down these three inequalities."

const CHECK = checkUp("c", [
  pictured("solid and broken lines",
    ["The shaded part is a region.", whichOne("c1", lineAB("l", [0, 3], [1, 3], { at: 0.2 }), [0, -1, 3], "y", "3", 1, true)],
    ["The shaded part is a region.", whichOne("c1-like", lineX("l", -1, { at: 0.2, dash: true }), [1, 0, 1], "x", "-1", 2, false)]),
  pictured("which side of a line",
    ["The diagram shows the line $2x + y = 4$.", oneSide("c2", "Tap the region $2x + y \\ge 4$.", lineMC("l", -2, 4, { at: 0.2 }), [2, 1, -4], { note: "Test $(0, 0)$. $2 \\times 0 + 0$ is not $4$ or more." })],
    ["The diagram shows the line $y = x - 2$.", oneSide("c2-like", "Tap the region $y > x - 2$.", lineMC("l", 1, -2, { at: 0.2, dash: true }), [-1, 1, 2], { note: "Test $(0, 0)$. $0$ is more than $0 - 2$, so it fits." })]),
  pictured("shading the side not wanted",
    ["A region has $y \\le 2x + 1$.\nThe side that is not wanted is shaded.", oneSide("c3", "Tap the side to shade.", lineMC("l", 2, 1, { at: 0.2 }), [2, -1, 1], { shade: true, note: "Points on that side fit $y \\le 2x + 1$. Test $(0, 0)$." })],
    ["A region has $x + y \\ge 3$.\nThe side that is not wanted is shaded.", oneSide("c3-like", "Tap the side to shade.", lineMC("l", -1, 3, { at: 0.2 }), [1, 1, -3], { shade: true, note: "Points on that side fit $x + y \\ge 3$. Test $(0, 0)$." })]),
  {
    id: "c4", what: "the inequalities of a region", say: "", made: true, card: THREE,
    scene: shaded(plane(-3, 5, -3, 8), [lineX("u", 3, { at: -9 }), lineAB("f", [0, -1], [1, -1], { at: -9, dash: true }), lineMC("d", 2, 1, { at: -9 })], [[-1, 0, 3], [0, 1, 1], [2, -1, 1]]),
    kind: regionKind({
      at: [2, 1], region: "the region", end: "Yes, those three define the region.",
      edges: [
        { v: "x≤3", line: "u", parts: [{ say: "One line stands upright. What is its equation?", right: "$x = 3$", wrong: [{ t: "$y = 3$", say: "It stands upright, so it is $x$ that stays the same." }], yes: "Yes, every point on it has $x = 3$." }] },
        { v: "y>−1", line: "f", parts: [{ say: "One line is flat. What is its equation?", right: "$y = -1$", wrong: [{ t: "$x = -1$", say: "It is flat, so it is $y$ that stays the same." }], yes: "Yes, every point on it has $y = -1$." }] },
        { v: "y≤2x+1", line: "d", parts: [{ say: "What's the gradient of the sloping line?", right: "$2$", wrong: [{ t: "$3$", say: "That's how high $(1, 3)$ is. How far up is it from $(0, 1)$?" }], yes: "Yes, so its equation is $y = 2x + 1$." }] },
      ],
    }),
    like: {
      id: "c4-like", say: "One more like it.", card: THREE,
      scene: shaded(plane(-4, 4, -3, 5), [lineX("u", -2, { at: -9 }), lineAB("f", [0, 3], [1, 3], { at: -9 }), lineMC("d", 1, 1, { at: -9, dash: true })], [[1, 0, 2], [0, -1, 3], [-1, 1, -1]]),
      kind: regionKind({
        at: [-1, 2], region: "the region", end: "Yes, those three define the region.",
        edges: [
          { v: "x≥−2", line: "u", parts: [{ say: "One line stands upright. What is its equation?", right: "$x = -2$", wrong: [{ t: "$y = -2$", say: "It stands upright, so it is $x$ that stays the same." }], yes: "Yes, every point on it has $x = -2$." }] },
          { v: "y≤3", line: "f", parts: [{ say: "One line is flat. What is its equation?", right: "$y = 3$", wrong: [{ t: "$x = 3$", say: "It is flat, so it is $y$ that stays the same." }], yes: "Yes, every point on it has $y = 3$." }] },
          { v: "y>x+1", line: "d", parts: [{ say: "What's the gradient of the sloping line?", right: "$1$", wrong: [{ t: "$-1$", say: "It goes up, so its gradient is positive." }], yes: "Yes, so its equation is $y = x + 1$." }] },
        ],
      }),
    },
  },
  pictured("a point that fits them all",
    ["A region has $x > 1$ and $y < 3 - x$.", inBoth("c5", [lineX("a", 1, { at: 0.2, dash: true }), lineMC("b", -1, 3, { at: 0.4, dash: true })], [[1, 0, -1], [-1, -1, 3]], "2,0")],
    ["A region has $y > -2$ and $y < x$.", inBoth("c5-like", [lineAB("a", [0, -2], [1, -2], { at: 0.2, dash: true }), lineMC("b", 1, 0, { at: 0.4, dash: true })], [[0, 1, 2], [1, -1, 0]], "3,0")]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, an inequality is one side of a line, and a region is where they all fit.",
    enter: S => {
      open(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "A line splits the plane into two regions, one on each side.",
          "A solid line is included, for $\\le$ and $\\ge$. A broken line is not, for $<$ and $>$.",
          "To find the side, test a point such as $(0, 0)$.",
          "Exams usually shade the part not wanted and leave the region clear.",
          "For each edge of a region, write its equation, then its sign.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...ONE, ...SLOPE, ...SHADE, ...FIND, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["r-line", "One side of a line"],
  ["s-drag", "Sloping lines"],
  ["h-many", "Shading a region"],
  ["x1-intro", "Finding the inequalities"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
