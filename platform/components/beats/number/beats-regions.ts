/**
 * Regions and inequalities (the graphs part of 2.6), on the number board's
 * coordinate plane.
 *
 * A line splits the plane in two. The student drags a point about and sees
 * which side fits x > 2, then y > x + 1: the sign is the side. On the line
 * itself the two sides are equal, so a solid line is included (≤, ≥) and a
 * broken one is not (<, >), like filled and open circles on a number line.
 * Which side: test a point, (0, 0) when the line misses it. Several
 * inequalities make one region (the points that fit all of them); exams
 * shade the side not wanted and leave the region clear. Finding a region's
 * inequalities: each edge in turn, its equation, then its sign.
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
import { type Scene, BLUE, YELLOW, GREEN, algValue } from "./scene"
import { type Beat, look, watch, askAlg, pickBeat, tapGraph, dragPt, inQuestion, qIntro, withSay, stack } from "./kit"
import { X, Y, nm, coord, named, plane, keys, open, pickRoom, glowEq, dot, grab, lattice, lineAB, lineMC, lineX, seg, region, type Area, type Line } from "./coord-kit"

const C = (t: string | number) => `{\\color{${YELLOW}}${t}}`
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

const ONE: Beat[] = [
  watch("r-line", "Here is the line $x = 2$. Every point on it has $x = 2$.", S => { open(S); R1({ lines: [x2({ at: 0.2 })], pts: [-3, 1, 4].map((y, i) => dot(`v${i}`, 2, y, { tex: coord(2, y), side: "e", col: YELLOW, at: 0.8 + i * 0.4 })) })(S) }, 5),
  dragPt("r-drag", "Drag $P$ about, and watch its $x$.", S => {
    keys(S); sideBoard([4, 2], { line: x2(), cuts: [RIGHT, LEFT] })(S); lightSide(S, 2)
    S.eqFn = S2 => {
      const p = S2.graph?.pts.find(q => q.id === "P")
      if (!p || S2.drag) return row([atom("xl", X("x")), op("xe", "?"), atom("xv", "2")])
      return row([atom("xl", X(nm(p.x))), op("xe", sgn(p.x - 2)), atom("xv", "2")])
    }
    look(S, ["eq"])
  }, {
    live: (S, _id, x, y) => { const q = S.graph?.pts.find(p => p.id === "P"); if (q) q.tex = coord(x, y); lightSide(S, x - 2) },
    free: true, minPlay: 6,
  }),
  watch("r-right", "Every point to the right of the line has $x > 2$. That whole side is the region $x > 2$.", S => {
    open(S); R1({ lines: [x2()], areas: [lit("a", [RIGHT], { op: 0.16, tex: "x > 2", labAt: [3.5, 3.5] })], pts: [[3, -2], [4, 1], [5, 4]].map((q, i) => dot(`r${i}`, q[0], q[1], { col: YELLOW, at: 0.4 + i * 0.3 })) })(S)
  }, 5.4),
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
  watch("r-solid", "Is the line itself in the region? For $y \\ge 1$ it is, so the line is drawn solid.", S => {
    keys(S); R1({ lines: [y1()], areas: [lit("U", [UP], { op: 0.16, tex: "y \\ge 1", labAt: [3.3, 3.5] })], pts: [dot("Q", -2, 1, { tex: coord(-2, 1), side: "n", col: YELLOW, ring: YELLOW })] })(S)
    show(() => row([atom("a", Y(1)), op("e", "\\ge"), atom("b", "1"), atom("c", ok)]))(S)
  }, 5.4),
  watch("r-dash", "For $y > 1$ the line is left out, like an open circle on a number line. So it is drawn broken.", S => {
    keys(S); R1({ lines: [y1({ dash: true })], areas: [lit("U", [UP], { op: 0.16, tex: "y > 1", labAt: [3.3, 3.5] })], pts: [dot("Q", -2, 1, { tex: coord(-2, 1), side: "n", col: YELLOW, ring: YELLOW })] })(S)
    show(() => row([atom("a", Y(1)), op("e", ">"), atom("b", "1"), atom("c", no)]))(S)
  }, 6),
  pickBeat("r-which", "Which inequality gives this region?", S => { pickRoom(S); R1({ lines: [lineAB("l", [0, -1], [1, -1], { at: 0.2, dash: true })], areas: [lit("D", [[0, -1, -1]], { op: 0.16 })] })(S) }, {
    options: ["$y < -1$", "$y \\le -1$", "$y > -1$"], answer: 0,
    notes: { 1: "The line is broken, so points on it are left out.", 2: "The region is below the line, where $y$ is less than $-1$." },
  }),
  pickBeat("r-which2", "And this one?", S => { pickRoom(S); R1({ lines: [lineX("l", -2, { at: 0.2 })], areas: [lit("R", [[1, 0, 2]], { op: 0.16 })] })(S) }, {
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

const SLOPE: Beat[] = [
  watch("s-line", "Here is the line $y = x + 1$.", S => { open(S); R2({ lines: [yx1({ at: 0.2 })] })(S) }, 3.4),
  dragPt("s-drag", "Drag $P$ above and below the line. Compare its $y$ with $x + 1$.", S => {
    keys(S)
    R2({ pts: [grab("P", 1, 4, lattice(-4, 5, -4, 6), { tex: coord(1, 4), side: "ne" })], lines: [yx1()], areas: [lit("a", [ABOVE], { op: 0 }), lit("b", [BELOW], { op: 0 })] })(S)
    lightSide(S, 2)
    S.eqFn = S2 => {
      const p = S2.graph?.pts.find(q => q.id === "P")
      if (!p || S2.drag) return row([atom("yl", Y("y")), op("ye", "?"), atom("yr", `${X("x")} + 1`)])
      return row([atom("yl", Y(nm(p.y))), op("ye", sgn(p.y - p.x - 1)), atom("yr", `${X(p.x < 0 ? `(${nm(p.x)})` : nm(p.x))} + 1`)])
    }
    look(S, ["eq"])
  }, {
    live: (S, _id, x, y) => { const q = S.graph?.pts.find(p => p.id === "P"); if (q) q.tex = coord(x, y); lightSide(S, y - x - 1) },
    free: true, minPlay: 6,
  }),
  watch("s-above", "Above the line, $y$ is more than $x + 1$. That region is $y > x + 1$.", S => { open(S); R2({ lines: [yx1()], areas: [lit("a", [ABOVE], { op: 0.16, tex: "y > x + 1", labAt: [-2, 4] })] })(S) }, 5),
  watch("s-below", "Below it, $y < x + 1$.", S => { open(S); R2({ lines: [yx1()], areas: [lit("b", [BELOW], { op: 0.16, tex: "y < x + 1", labAt: [3, -2] })] })(S) }, 3.6),
  watch("s-test", "To tell which side is which, test a point. $(0, 0)$ is the easiest to put in.", S => {
    keys(S); R2({ lines: [y2x3({ at: 0.2 })], pts: [dot("O", 0, 0, { col: YELLOW, ring: YELLOW, at: 0.8 })] })(S)
    show(() => row([atom("q", "y < 2x - 3"), atom("s", "\\;?")]))(S)
  }, 5),
  pickBeat("s-put", `Put $${coord(0, 0)}$ into $y < 2x - 3$. Is $${Y(0)} < 2 \\times ${X(0)} - 3$ true?`, S => {
    pickRoom(S); R2({ lines: [y2x3()], pts: [dot("O", 0, 0, { col: YELLOW, ring: YELLOW })] })(S)
    show(() => row([atom("a", Y(0)), op("e", "<"), atom("b", `2 \\times ${X(0)} - 3`)]))(S)
  }, {
    options: ["Yes", "No"], answer: 1,
    notes: { 0: "$2 \\times 0 - 3 = -3$, and $0$ is not less than $-3$." },
    then: S => show(() => row([atom("a", Y(0)), op("e", "<"), atom("b", "-3"), atom("c", no)]))(S),
  }),
  tapGraph("s-tap", "So $(0, 0)$ is not in the region. Tap the region $y < 2x - 3$.", S => {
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
  watch("s-origin", "A line through $(0, 0)$ cannot use it as a test. Test another point, like $(1, 0)$.", S => {
    keys(S); R2({ lines: [lineMC("l", 2, 0, { at: 0.2, name: "$y = 2x$" })], pts: [dot("T", 1, 0, { tex: coord(1, 0), side: "se", col: YELLOW, ring: YELLOW, at: 0.6 })] })(S)
    show(() => row([atom("a", "y \\ge 2x"), atom("s", "\\quad"), atom("b", `${Y(0)} \\ge 2 \\times ${X(1)}`), atom("c", no)]))(S)
  }, 6),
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

const SHADE: Beat[] = [
  watch("h-many", "A region can have several inequalities. Its points fit all of them.", S => { keys(S); R3({ lines: hLines(0) })(S); hList(0)(S) }, 4.6),
  watch("h-grey", "Exams usually shade the side you do not want. The region you want is left clear.", S => { keys(S); R3({ lines: hLines(1), areas: [grey("ga", [XL], 0.4)] })(S); hList(0, 0)(S) }, 5.4),
  lineKind("h-a1", 0, "Draw $x \\ge 1$. Is its line solid or broken?", true),
  shadeSide("h-a2", 0, "Tap the side to shade, the side that does not fit $x \\ge 1$.", XLin, XL, "Those points fit $x \\ge 1$, so they stay clear."),
  lineKind("h-b1", 1, "Now $y < 4$. Solid or broken?", false),
  shadeSide("h-b2", 1, "Tap the side that does not fit $y < 4$.", YUin, YU, "Those points have $y$ less than $4$, so they fit."),
  lineKind("h-c1", 2, "Last, $y \\ge x - 1$. Solid or broken?", true),
  shadeSide("h-c2", 2, "Test $(0, 0)$ in $y \\ge x - 1$, then tap the side that does not fit.", DIAGin, DIAG, "That side has $(0, 0)$, and $0 \\ge 0 - 1$ is true. It fits."),
  watch("h-R", "The clear part is the region. Its points fit all three inequalities, and it is often called $R$.", S => {
    keys(S); R3({ lines: hLines(3), areas: [...hShade(3), lit("R", [XLin, YUin, DIAGin], { op: 0.18, tex: "R", labAt: [2.2, 3] })] })(S); hList(3)(S)
  }, 5.6),
  tapGraph("h-in", "Tap a point with whole-number coordinates inside $R$.", S => {
    keys(S); R3({ lines: hLines(3), areas: hShade(3), tap: "grid", want: ["2,3"] })(S); hList(3)(S)
  }, {
    check: (S, h) => {
      const x = h.x ?? 99, y = h.y ?? 99
      if (x >= 1 && y < 4 && y >= x - 1) { S.saved.rin = [x, y]; return true }
      if (y === 4 && x >= 1 && x <= 5) return "Points on the broken line are left out, because it is $y < 4$."
      return "That point is in a shaded part. Its coordinates do not fit all three."
    },
    then: S => {
      const p = (S.saved.rin as Vec | undefined) ?? [2, 3]
      R3({ lines: hLines(3), areas: hShade(3), pts: [dot("T", p[0], p[1], { tex: coord(p[0], p[1]), side: "nw", col: GREEN })] })(S)
    },
    walk: [{ say: "Inside $R$ is the clear part." }, { say: "For example, $(2, 3)$." }],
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
const W24 = plane(0, 5, -5, 5)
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

const FIND: Beat[] = [
  watch("f-how", "To write a region's inequalities, take each edge in turn. Find its equation, then the side the region is on, then whether the line is solid or broken.", S => { open(S); q16()(S) }, 7),
  ...inQuestion(Q16B, [
    qIntro("x1-intro", S => { open(S); q16()(S) }),
    watch("x1-shaded", "Here the shaded part is the region.", S => { open(S); q16()(S) }, 3.4),
    pickBeat("x1-x", "Start with the upright edge, $x = 1$. Which inequality?", S => { pickRoom(S); q16({ lit: "x1" })(S) }, {
      options: signs("x", "1"), answer: 0, notes: signNotes(0, true),
    }),
    pickBeat("x1-y", "Next, the flat edge, $y = 5$. Which inequality?", S => { pickRoom(S); q16({ lit: "y5" })(S); show(() => row([atom("a", `x \\ge 1${ok}`)]))(S) }, {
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
  ...inQuestion(W24A, [
    qIntro("x2-intro", S => { open(S); w24()(S) }),
    pickBeat("x2-bc", "The edge $BC$ is the line $x = 4$. Which inequality?", S => { pickRoom(S); w24({ lit: "bc" })(S) }, {
      options: signs("x", "4"), answer: 1, notes: signNotes(1, true),
    }),
    askAlg("x2-ab", "What is the equation of the line through $A$ and $B$?", S => { keys(S); w24({ lit: "ab" })(S) }, {
      target: "x+1", vars: ["x"], form: "any", lead: "y",
      above: () => row([atom("a", `x \\le 4${ok}`)]),
      notes: lineNotes(1, 1),
      walk: [{ say: `$AB$ crosses the $y$-axis at $A$, so $c = ${C(1)}$.` }, { say: `From $A$ to $B$ is $${X(4)}$ across and $${Y(4)}$ up, so the gradient is $1$.` }],
    }),
    pickBeat("x2-abs", "So which inequality goes with $AB$?", S => { pickRoom(S); w24({ lit: "ab" })(S); show(() => row([atom("a", `x \\le 4${ok}`)]))(S) }, {
      options: signs("y", "x + 1"), answer: 1, notes: signNotes(1, true),
    }),
    watch("x2-mark", "One mark each. If both signs go wrong, the two lines $x = 4$ and $y = x + 1$ still earn one.", S => { keys(S); w24()(S); show(() => stack("p", row([atom("a", "x \\le 4")]), row([atom("b", "y \\le x + 1")])))(S) }, 5.6),
  ]),
  ...inQuestion(S25Q, [
    qIntro("x3-intro", S => { open(S); s25()(S) }),
    watch("x3-clear", "Here the shaded parts are not wanted, and $R$ is the clear part.", S => { open(S); s25()(S) }, 4.4),
    pickBeat("x3-y2", "Start with the broken line, $y = 2$. Which inequality?", S => { pickRoom(S); s25({ lit: "y2" })(S) }, {
      options: signs("y", "2"), answer: 3, notes: signNotes(3, false),
    }),
    askAlg("x3-d", "What is the equation of the line going down?", S => { keys(S); s25({ lit: "d" })(S) }, {
      target: "2−x", vars: ["x"], form: "any", lead: "y",
      above: () => row([atom("a", `y < 2${ok}`)]),
      notes: lineNotes(-1, 2),
      walk: [{ say: `It crosses the $y$-axis at $${C(2)}$.` }, { say: `For each $${X(1)}$ across it goes $${Y(1)}$ down, so the gradient is $-1$.` }],
    }),
    pickBeat("x3-ds", "Which inequality goes with $y = 2 - x$?", S => { pickRoom(S); s25({ lit: "d" })(S); show(() => row([atom("a", `y < 2${ok}`)]))(S) }, {
      options: signs("y", "2 - x"), answer: 0, notes: signNotes(0, true),
    }),
    askAlg("x3-h", "And the equation of the line through $(0, 0)$?", S => { keys(S); s25({ lit: "h" })(S) }, {
      target: "0.5x", vars: ["x"], form: "any", lead: "y", algOps: ["÷", "."], under: { number: true },
      above: () => stack("p", row([atom("a", `y < 2${ok}`)]), row([atom("b", `y \\ge 2 - x${ok}`)])),
      notes: lineNotes(0.5, 0),
      walk: [{ say: `It goes through $(0, 0)$, so $c = ${C(0)}$.` }, { say: `It goes $${X(2)}$ across for $${Y(1)}$ up, so the gradient is $\\frac{1}{2}$.` }],
    }),
    pickBeat("x3-hs", "It goes through $(0, 0)$, so test a point inside $R$, like $(2, 1.5)$. Which inequality?", S => {
      pickRoom(S); s25({ lit: "h", test: true })(S)
      show(() => stack("p", row([atom("a", `y < 2${ok}`)]), row([atom("b", `y \\ge 2 - x${ok}`)])))(S)
    }, {
      options: signs("y", "\\frac{1}{2}x"), answer: 0, notes: signNotes(0, true),
    }),
    watch("x3-mark", "$y < 2$ and $y \\ge \\frac{1}{2}x$ earn a mark each, and $y \\ge 2 - x$ two. Its line, $y = 2 - x$, earns one of those on its own.", S => {
      keys(S); s25()(S); show(() => stack("p", row([atom("a", "y < 2,\\;\\; y \\ge \\frac{1}{2}x")]), row([atom("c", "y \\ge 2 - x")])))(S)
    }, 7),
  ]),
  ...inQuestion(W20A, [
    qIntro("x4-intro", S => { open(S); w20()(S) }),
    watch("x4-strict", "The inequality they give uses $<$, so the lines are left out. The other two use $<$ or $>$ as well.", S => { keys(S); w20()(S); show(() => row([atom("a", "2x + 3y < 32")]))(S) }, 5.6),
    pickBeat("x4-ab", "(a) The edge $AB$ is the line $y = 2$. Which inequality?", S => { pickRoom(S); w20({ lit: "ab" })(S); show(() => row([atom("a", "2x + 3y < 32")]))(S) }, {
      options: [`$y > 2$`, `$y \\ge 2$`, `$y < 2$`], answer: 0,
      notes: { 1: "Inside the triangle, so the line is left out. Use $>$.", 2: "The region is above $AB$, where $y$ is more than $2$." },
    }),
    askAlg("x4-ca", "What is the equation of the line through $A$ and $C$?", S => { keys(S); w20({ lit: "ca" })(S) }, {
      target: "2x", vars: ["x"], form: "any", lead: "y",
      above: () => row([atom("a", `y > 2${ok}`)]),
      notes: lineNotes(2, 0),
      walk: [{ say: `From $A$ to $C$ is $${X(3)}$ across and $${Y(6)}$ up, so the gradient is $2$.` }, { say: `Put in $A$. $${Y(2)} = 2 \\times ${X(1)} + c$, so $c = 0$.` }],
    }),
    pickBeat("x4-cas", "So which inequality goes with $AC$?", S => { pickRoom(S); w20({ lit: "ca" })(S); show(() => row([atom("a", `y > 2${ok}`)]))(S) }, {
      options: [`$y < 2x$`, `$y > 2x$`, `$y \\le 2x$`], answer: 0,
      notes: { 1: "Test a point inside, like $(4, 4)$. $4 > 8$ is not true.", 2: "Inside the triangle, so the line is left out. Use $<$." },
    }),
  ]),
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
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...ONE, ...SLOPE, ...SHADE, ...FIND, ...END]

const PARTS: [string, string][] = [
  ["r-line", "One side of a line"],
  ["s-line", "Sloping lines"],
  ["h-many", "Shading a region"],
  ["f-how", "Finding the inequalities"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
