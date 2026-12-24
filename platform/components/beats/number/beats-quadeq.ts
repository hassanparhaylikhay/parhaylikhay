/**
 * Quadratic equations (2.5), on the number board.
 *
 * Two answers: the graph of y = (x − 2)(x − 5) meets the x-axis (where y is
 * 0) at x = 2 and x = 5, where one bracket is 0; the student taps both. If
 * two things multiply to 0, one of them is 0. Solving by factorising: make
 * one side 0, factorise, each bracket = 0 (take out x, never divide by it).
 * Completing the square: x² + 6x as areas, the 6x strip cut in half and put
 * round the square, the missing 3 by 3 corner taken away; then halve, square,
 * take away; then solve with ±. The formula (given on the paper): a, b and c
 * with their signs, b² − 4ac first, then each answer to 2 decimal places on
 * the calculator (the top in brackets).
 *
 * Every typed answer is diagnosed: brackets that multiply out wrong, a sign
 * slip from a bracket to its answer, dividing by x, half not taken, the
 * square not taken away, the formula's usual slips (only the root divided,
 * 2 not 2a, +b for −b, the other answer, chopped not rounded).
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * w25_11 Q24(c) 6, −5; w19_11 Q11(b) 0, 3/5; w24_21 Q10(d) 12, −6; s21_12
 * Q21 (x + 5)² − 19, −5 ± √19; w22_11 Q22 a = −3, b = −16, then 7, −1;
 * s19_21 Q4(c) 0.59, −2.26; s20_22 Q5(b) 2x² + 3x − 24 = 0, 2.79, −4.29.
 *
 * Colours: the curve blue, the x-axis yellow while it matters, answers
 * green; a yellow, b blue, c pink in the formula.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import { type Scene, type ABCol, type Verdict, BLUE, YELLOW, PINK, GREEN, resetBeat, later, curve, abox, XLEN, c } from "./scene"
import { type Beat, type Walk, look, lit, watch, room, ask, askAlg, askBoxes, multiBox, stack, inQuestion, qIntro, withSay, growDown, tapCurve } from "./kit"
import { terms, twoBr, lineOf } from "./algrow"
import { P } from "./poly"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
const fmt = (n: number) => String(Number(n.toFixed(4)))
const near = (u: number, w: number, tol = 1e-6) => Math.abs(u - w) < tol

/** Lines written one after another, each after `gap` seconds (the room for all of them kept from the start). */
function cascade(S: Scene, id: string, rs: ENode[], at = 1.2, gap = 1.4) {
  S.vals.cn = 1
  S.eqFn = S2 => lines(id, ...rs.map((r, i) => (i < (S2.vals.cn ?? 1) ? r : row([atom(`${id}g${i}`, "\\phantom{x}")]))))
  rs.slice(1).forEach((_, i) => later(S, at + i * gap, S2 => { S2.vals.cn = i + 2 }))
}

/**
 * Two answers, in either order: x = [ ] or x = [ ]. A slip says which one
 * is right and what to do about the other (`why` gives each answer's
 * reason, from its bracket).
 */
function twoRoots(roots: [number, number], why: Record<string, string>, more: { v: number; say: string }[] = []) {
  const tol = 1e-6
  return (_S: Scene, vals: number[]): Verdict => {
    const [u, v] = vals
    const is = (a: number, b: number) => near(a, b, tol)
    if ((is(u, roots[0]) && is(v, roots[1])) || (is(u, roots[1]) && is(v, roots[0]))) return { v: "right" }
    if (is(u, v)) return { v: "wrong", say: "Both answers are the same. Each bracket gives its own answer.", ok: roots.some(r => is(u, r)) ? [0] : undefined }
    if ((is(u, -roots[0]) && is(v, -roots[1])) || (is(u, -roots[1]) && is(v, -roots[0]))) return { v: "wrong", say: `Both signs are the wrong way round. ${why[String(roots[0])]}` }
    for (const k of [0, 1]) {
      const got = [u, v].findIndex(x => is(x, roots[k]))
      if (got < 0) continue
      const other = roots[1 - k], typed = [u, v][1 - got]
      const hit = more.find(m => near(typed, m.v, 0.006))
      return { v: "wrong", say: `$x = ${fmt(roots[k])}$ is right. ${hit ? hit.say : is(typed, -other) ? `Check the sign of the other. ${why[String(other)]}` : why[String(other)]}`, ok: [got] }
    }
    const hit = more.find(m => near(u, m.v, 0.006) || near(v, m.v, 0.006))
    return { v: "wrong", say: hit?.say ?? "Put each bracket equal to $0$, and solve each one." }
  }
}
/** The boxes for x = [ ] or x = [ ], under the working. */
const rootsForm = (above: () => ENode) => (S: Scene) => lines("rw", above(), row([atom("rx1", "x"), op("re1", "="), multiBox(S, 0), op("ror", "\\text{or}"), atom("rx2", "x"), op("re2", "="), multiBox(S, 1)]))
export function askRoots(id: string, text: string, board0: (S: Scene) => void, o: { roots: [number, number]; why: Record<string, string>; more?: { v: number; say: string }[]; above: () => ENode; walk: Walk; dec?: boolean }): Beat {
  return askBoxes(id, text, board0, {
    n: 2, shape: undefined, typed: `${fmt(o.roots[0]).replace("-", "−")}\n${fmt(o.roots[1]).replace("-", "−")}`, answer: o.roots[0],
    boxNeg: [true, true], boxDec: o.dec ? [true, true] : undefined,
    check: twoRoots(o.roots, o.why, o.more), form: rootsForm(o.above), walk: o.walk,
  })
}

// ── 1. Two answers ───────────────────────────────────────────────────────

const CV = { a: 1, b: -7, c: 10, x0: -1, x1: 7, y0: -3, y1: 7 }
const graph = (S: Scene, o: { axisLit?: boolean; hits?: boolean } = {}) => curve(S, { ...CV, label: "y = (x - 2)(x - 5)", axisLit: o.axisLit, pts: o.hits ? [{ id: "hit2", x: 2, y: 0, tex: "2", col: GREEN, below: true }, { id: "hit5", x: 5, y: 0, tex: "5", col: GREEN, below: true }] : [] })
const prod0 = (p = "q") => row([...twoBr(p, ["x", "−2"], ["x", "−5"]), op(`${p}e`, "="), atom(`${p}z`, "0")])

const TWO: Beat[] = [
  watch("pz-zero", "When two numbers multiply to make $0$, one of them has to be $0$.", S => {
    alone(S); cascade(S, "w", [row([atom("a", "7 \\times 0 = 0")]), row([atom("b", "0 \\times 3 = 0")]), row([atom("d", "\\square \\times \\square = 0 \\;\\Rightarrow\\; \\text{one of them is } 0")])], 1.4, 1.6)
    look(S, ["eq"])
  }, 6.4),
  watch("pz-curve", "Here is the graph of $y = (x - 2)(x - 5)$.", S => { alone(S); graph(S) }, 4.6),
  watch("pz-axis", "On the $x$-axis, $y$ is $0$. So where the curve meets the $x$-axis, $(x - 2)(x - 5) = 0$.", S => { alone(S); graph(S, { axisLit: true }) }, 6.4),
  tapCurve("pz-tap", "Tap the places where the curve meets the $x$-axis.", S => { alone(S); graph(S) }, { right: [2, 5] }),
  watch("pz-why", "At $x = 2$ the first bracket is $0$, and at $x = 5$ the second bracket is $0$.", S => {
    resetBeat(S); room(S, false, 2.6); graph(S, { hits: true })
    growDown(S, "w", prod0(), row([atom("o1", "x - 2 = 0"), op("or", "\\text{or}"), atom("o2", "x - 5 = 0")]), "x - 2 = 0 \\text{ or } x - 5 = 0", 1.4)
    look(S, ["eq"]); S.boxes = [{ ids: ["ql1", "qa0", "qas1", "qa1", "qr1"], col: YELLOW, t0: S.time + 0.4 }, { ids: ["ql2", "qb0", "qbs1", "qb1", "qr2"], col: PINK, t0: S.time + 0.9 }]
  }, 6.4),
  watch("pz-two", "So there are two answers, $x = 2$ or $x = 5$. Each bracket gives one.", S => {
    resetBeat(S); room(S, false, 2.6); graph(S, { hits: true })
    S.eqFn = () => lines("w", prod0(), row([atom("o1", "x = 2", { col: GREEN }), op("or", "\\text{or}"), atom("o2", "x = 5", { col: GREEN })])); look(S, ["eq"])
  }, 5.6),
  askRoots("pz-ask", "Your turn. Solve $(x - 3)(x + 4) = 0$.", S => { keys(S) }, {
    roots: [3, -4],
    why: { "3": "$x - 3 = 0$ means $x = 3$.", "-4": "$x + 4 = 0$ means $x = -4$." },
    above: () => row([...twoBr("q", ["x", "−3"], ["x", "+4"]), op("qe", "="), atom("qz", "0")]),
    walk: [
      { say: "Put the first bracket equal to $0$. What makes $x - 3$ zero?", show: lit("ql1", "qa0", "qas1", "qa1", "qr1") },
      { say: "Then the second. What makes $x + 4$ zero?", show: lit("ql2", "qb0", "qbs1", "qb1", "qr2") },
    ],
  }),
]

// ── 2. Solving by factorising ────────────────────────────────────────────

const eq0 = (p: string, tex: string) => row([atom(`${p}l`, tex), op(`${p}e`, "="), atom(`${p}z`, "0")])
const CV3 = { a: 1, b: -3, c: 0, x0: -1, x1: 4, y0: -3, y1: 4 }

const FACT: Beat[] = [
  watch("sf-steps", "To solve $x^2 - 7x + 10 = 0$, factorise it first. It's the same curve, $(x - 2)(x - 5)$.", S => {
    alone(S); cascade(S, "w", [eq0("a", "x^2 - 7x + 10"), prod0("b"), row([atom("o1", "x = 2", { col: GREEN }), op("or", "\\text{or}"), atom("o2", "x = 5", { col: GREEN })])], 1.6, 1.8); look(S, ["eq"])
  }, 7),
  watch("sf-zero", "One side must be $0$ before you factorise. Then each bracket can be $0$.", S => { alone(S); S.eqFn = () => lines("w", eq0("a", "x^2 - 7x + 10"), prod0("b")); look(S, ["eq"]); S.boxes = [{ ids: ["az"], col: YELLOW, t0: S.time + 0.5 }, { ids: ["bz"], col: YELLOW, t0: S.time + 0.8 }] }, 5.4),
  ...inQuestion("(c) Solve the equation $x^2 - x - 30 = 0$.", [
    qIntro("x1-intro", S => { keys(S); lineOf(atom("q", "x^2 - x - 30"), op("qe", "="), atom("qz", "0"))(S) }),
    askAlg("x1-fac", "First factorise $x^2 - x - 30$. Find two numbers that multiply to $-30$ and add to $-1$.", S => { keys(S) }, {
      target: "(x−6)(x+5)", vars: ["x"], form: "factorised",
      form2: (_S, box) => lines("w", eq0("a", "x^2 - x - 30"), row([box, op("be", "="), atom("bz", "0")])),
      walk: [
        { say: "Pairs that multiply to $-30$ are $1$ and $-30$, $2$ and $-15$, $3$ and $-10$, $5$ and $-6$, and the same with the signs swapped.", show: lit("al") },
        { say: "Which pair adds to $-1$?", show: lit("al") },
      ],
    }),
    askRoots("x1-roots", "Those brackets alone earn two of the three marks. Now put each bracket equal to $0$.", S => { keys(S) }, {
      roots: [6, -5],
      why: { "6": "$x - 6 = 0$ means $x = 6$.", "-5": "$x + 5 = 0$ means $x = -5$." },
      above: () => lines("w", eq0("a", "x^2 - x - 30"), row([...twoBr("b", ["x", "−6"], ["x", "+5"]), op("be", "="), atom("bz", "0")])),
      walk: [
        { say: "What makes $x - 6$ zero?", show: lit("bl1", "ba0", "bas1", "ba1", "br1") },
        { say: "What makes $x + 5$ zero?", show: lit("bl2", "bb0", "bbs1", "bb1", "br2") },
      ],
    }),
  ]),
  watch("sf-x", "With no number on its own, take out $x$. $x^2 - 3x = 0$ is $x(x - 3) = 0$.", S => {
    resetBeat(S); room(S, false, 2.6); curve(S, { ...CV3, label: "y = x^2 - 3x" })
    growDown(S, "w", eq0("a", "x^2 - 3x"), row([atom("bx", "x", { col: YELLOW }), atom("bl", "("), ...terms("bt", ["x", "−3"]), atom("br", ")"), op("be", "="), atom("bz", "0")]), "x(x - 3) = 0", 1.6); look(S, ["eq"])
  }, 6),
  watch("sf-x2", "So $x = 0$ or $x = 3$. The curve meets the $x$-axis at both.", S => {
    resetBeat(S); room(S, false, 2.6)
    curve(S, { ...CV3, label: "y = x^2 - 3x", pts: [{ id: "h0", x: 0, y: 0, col: GREEN, below: true }, { id: "h3", x: 3, y: 0, tex: "3", col: GREEN, below: true }] })
    S.eqFn = () => lines("w", eq0("a", "x^2 - 3x"), row([atom("o1", "x = 0", { col: GREEN }), op("or", "\\text{or}"), atom("o2", "x = 3", { col: GREEN })])); look(S, ["eq"])
  }, 5.6),
  watch("sf-x3", "Never divide both sides by $x$. You would lose the answer $x = 0$.", S => {
    resetBeat(S); room(S, false, 2.6)
    curve(S, { ...CV3, label: "y = x^2 - 3x", pts: [{ id: "h0", x: 0, y: 0, col: PINK, below: true }, { id: "h3", x: 3, y: 0, tex: "3", col: GREEN, below: true }] })
    S.eqFn = () => lines("w", eq0("a", "x^2 - 3x"), row([atom("o1", "x - 3 = 0", { col: PINK, strike: S.time + 1.2 })])); look(S, ["eq"])
  }, 5.8),
  ...inQuestion("(b) Solve the equation $5x^2 - 3x = 0$.", [
    qIntro("x2-intro", S => { keys(S); lineOf(atom("q", "5x^2 - 3x"), op("qe", "="), atom("qz", "0"))(S) }),
    askAlg("x2-fac", "Factorise $5x^2 - 3x$. That line on its own earns a mark.", S => { keys(S) }, {
      target: "x(5x−3)", vars: ["x"], form: "factorised",
      form2: (_S, box) => lines("w", eq0("a", "5x^2 - 3x"), row([box, op("be", "="), atom("bz", "0")])),
      walk: [
        { say: "Both terms have an $x$.", show: lit("al") },
        { say: "Take it out. What is left goes in the bracket.", show: lit("be") },
      ],
    }),
    askRoots("x2-roots", "Now each part equal to $0$. A decimal is fine.", S => { keys(S) }, {
      roots: [0, 0.6], dec: true,
      why: { "0": "The $x$ in front gives $x = 0$.", "0.6": "$5x - 3 = 0$ means $5x = 3$, so $x = 3 \\div 5$." },
      more: [{ v: 5 / 3, say: "$5x = 3$, so $x = 3 \\div 5$, not $5 \\div 3$." }, { v: 3, say: "$5x - 3 = 0$ means $5x = 3$. Then divide by $5$." }, { v: -0.6, say: "$5x = 3$, so $x$ is positive." }],
      above: () => lines("w", eq0("a", "5x^2 - 3x"), row([atom("bx", "x", { col: YELLOW }), atom("bl", "("), ...terms("bt", ["5x", "−3"]), atom("br", ")"), op("be", "="), atom("bz", "0")])),
      walk: [
        { say: "$x = 0$ makes the first part $0$.", show: lit("bx") },
        { say: "What makes $5x - 3$ zero?", show: lit("bl", "bt0", "bts1", "bt1", "br") },
      ],
    }),
  ]),
  ...inQuestion("(d) Solve by factorisation $x^2 - 6x - 72 = 0$.", [
    qIntro("x3-intro", S => { keys(S); lineOf(atom("q", "x^2 - 6x - 72"), op("qe", "="), atom("qz", "0"))(S) }),
    askAlg("x3-fac", "Factorise it first.", S => { keys(S) }, {
      target: "(x+6)(x−12)", vars: ["x"], form: "factorised",
      form2: (_S, box) => lines("w", eq0("a", "x^2 - 6x - 72"), row([box, op("be", "="), atom("bz", "0")])),
      walk: [
        { say: "Two numbers that multiply to $-72$ and add to $-6$.", show: lit("al") },
        { say: "Try pairs like $8$ and $-9$, or $6$ and $-12$.", show: lit("al") },
      ],
    }),
    askRoots("x3-roots", "Now each bracket equal to $0$.", S => { keys(S) }, {
      roots: [12, -6],
      why: { "12": "$x - 12 = 0$ means $x = 12$.", "-6": "$x + 6 = 0$ means $x = -6$." },
      above: () => lines("w", eq0("a", "x^2 - 6x - 72"), row([...twoBr("b", ["x", "+6"], ["x", "−12"]), op("be", "="), atom("bz", "0")])),
      walk: [
        { say: "What makes $x + 6$ zero?", show: lit("bl1", "ba0", "bas1", "ba1", "br1") },
        { say: "What makes $x - 12$ zero?", show: lit("bl2", "bb0", "bbs1", "bb1", "br2") },
      ],
    }),
  ]),
]

// ── 3. Completing the square ─────────────────────────────────────────────

const sd = (tex: string, w: number, col: string): ABCol => ({ tex, w, col })
const X = sd("x", XLEN, BLUE)
const CSQ = (cells: (string | null)[][], o: { lit?: string[] } = {}) => (S: Scene) => abox(S, [X, sd("3", 3, YELLOW)], [X, sd("3", 3, YELLOW)], cells, o)
/** "(x + a)² + b": one bracket squared and at most one number, in either order, and either way round in the bracket ((4 + x)² − 16, −16 + (x + 4)²). */
const squared = (t: string) => {
  const m = /^(−?\d+(?:\.\d+)?\+)?\((?:x[+−]\d+(?:\.\d+)?|−?\d+(?:\.\d+)?[+−]x)\)²([+−]\d+(?:\.\d+)?)?$/.exec(t)
  return !!m && !(m[1] && m[2])
}
const notSquared = "Write it as a bracket squared, then a number, like $(x + a)^2 + b$."

const SQUARE: Beat[] = [
  watch("cs-pic", "Here is $x^2 + 6x$ as areas. An $x$ by $x$ square, and a strip $6$ by $x$.", S => {
    resetBeat(S); room(S, false, 2); abox(S, [X, sd("6", 6, YELLOW)], [X], [["x^2", "6x"]]); lineOf(atom("q", "x^2 + 6x"))(S)
  }, 5.8),
  watch("cs-split", "Cut the strip in half, $3x$ and $3x$, and put one half under the square.", S => {
    resetBeat(S); room(S, false, 2); CSQ([["x^2", "3x"], ["3x", null]])(S); lineOf(atom("q", "x^2 + 6x"))(S)
  }, 5.8),
  watch("cs-gap", "Now it's nearly a square, $x + 3$ each way. Only the corner is missing, $3 \\times 3 = 9$.", S => {
    resetBeat(S); room(S, false, 2); CSQ([["x^2", "3x"], ["3x", "9"]], { lit: ["1-1"] })(S); lineOf(atom("q", "x^2 + 6x"))(S)
  }, 6.4),
  watch("cs-take", "So $x^2 + 6x$ is the whole square, $(x + 3)^2$, take away the corner. $x^2 + 6x = (x + 3)^2 - 9$.", S => {
    resetBeat(S); room(S, false, 2); CSQ([["x^2", "3x"], ["3x", "9"]], { lit: ["1-1"] })(S)
    lineOf(atom("q", "x^2 + 6x"), op("e", "="), atom("s", "(x + 3)^2", { col: BLUE }), op("m", "-"), atom("n", "9", { col: PINK }))(S)
  }, 6.6),
  watch("cs-rule", "The quick way. Halve the $6$ to get $3$, write $(x + 3)^2$, then take away $3^2$, which is $9$.", S => {
    alone(S); cascade(S, "w", [row([atom("q", "x^2 + 6x")]), row([op("e", "="), atom("s", `(x + ${c(YELLOW, "3")})^2`), op("m", "-"), atom("n", `${c(YELLOW, "3")}^2`)]), row([op("e2", "="), atom("s2", "(x + 3)^2 - 9")])], 1.6, 1.8); look(S, ["eq"])
  }, 7),
  askAlg("cs-a1", "Your turn. Write $x^2 + 8x$ as a bracket squared, take away a number.", S => { keys(S) }, {
    target: "(x+4)²−16", vars: ["x"], form: "any",
    prefer: t => (squared(t) ? undefined : notSquared),
    mistakes: [
      { p: P("(x+8)²−64"), say: "Halve the $8$ first. Half of $8$ is $4$." },
      { p: P("(x+4)²"), say: "$(x + 4)^2$ is $x^2 + 8x + 16$. Take the $16$ away." },
      { p: P("(x+4)²+16"), say: "Take the $16$ away, don't add it." },
      { p: P("(x+4)²−4"), say: "Take away $4^2$, which is $16$." },
      { p: P("(x+4)²−8"), say: "Take away $4^2$, which is $4 \\times 4$." },
    ],
    form2: (_S, box) => row([atom("q", "x^2 + 8x"), op("e", "="), box]),
    walk: [
      { say: "Half of $8$ is $4$, so the bracket is $(x + 4)^2$.", show: lit("q") },
      { say: "Then take away $4^2$.", show: lit("e") },
    ],
  }),
  watch("cs-num", "A number on the end comes along. $x^2 + 6x + 2 = (x + 3)^2 - 9 + 2$, which is $(x + 3)^2 - 7$.", S => {
    alone(S); cascade(S, "w", [row([atom("q", "x^2 + 6x + 2")]), row([op("e", "="), atom("s", "(x + 3)^2 - 9 + 2")]), row([op("e2", "="), atom("s2", "(x + 3)^2 - 7")])], 1.6, 1.8); look(S, ["eq"])
  }, 7),
  ...inQuestion("(a) Write $x^2 + 10x + 6$ in the form $(x + a)^2 + b$.", [
    qIntro("x4-intro", S => { keys(S); lineOf(atom("q", "x^2 + 10x + 6"))(S) }),
    askAlg("x4-ask", "Halve, square, take away, then bring the $6$ along. $(x + 5)^2$ on its own earns a mark.", S => { keys(S) }, {
      target: "(x+5)²−19", vars: ["x"], form: "any",
      prefer: t => (squared(t) ? undefined : notSquared),
      mistakes: [
        { p: P("(x+5)²+6"), say: "$(x + 5)^2$ is $x^2 + 10x + 25$. Take away the $25$ as well as adding the $6$." },
        { p: P("(x+5)²−25"), say: "Now bring the $+6$ along. $-25 + 6$." },
        { p: P("(x+5)²+31"), say: "Take the $25$ away, don't add it." },
        { p: P("(x+10)²−94"), say: "Halve the $10$ first." },
        { p: P("(x+5)²+1"), say: "Take away $5^2$, which is $25$." },
      ],
      form2: (_S, box) => row([atom("q", "x^2 + 10x + 6"), op("e", "="), box]),
      walk: [
        { say: "Half of $10$ is $5$. $(x + 5)^2$ makes $x^2 + 10x + 25$.", tex: "(x + 5)^2 - 25 + 6", show: lit("q") },
        { say: "So take away $25$, then add the $6$.", show: lit("e") },
      ],
    }),
  ]),
  watch("cs-solve", "To solve $(x + 5)^2 - 19 = 0$, move the $19$ across, then square root both sides.", S => {
    alone(S); cascade(S, "w", [eq0("a", "(x + 5)^2 - 19"), row([atom("b", "(x + 5)^2"), op("be", "="), atom("bz", "19")]), row([atom("c0", "x + 5"), op("ce", "="), atom("cr", "\\pm\\sqrt{19}", { col: YELLOW })])], 1.6, 1.8); look(S, ["eq"])
  }, 7),
  watch("cs-pm", "A square root can be $+$ or $-$, so write $\\pm$. Then move the $5$ across. $x = -5 \\pm \\sqrt{19}$.", S => {
    alone(S); S.eqFn = () => lines("w", eq0("a", "(x + 5)^2 - 19"), row([atom("b", "(x + 5)^2"), op("be", "="), atom("bz", "19")]), row([atom("c0", "x + 5"), op("ce", "="), atom("cr", "\\pm\\sqrt{19}", { col: YELLOW })]), row([atom("d0", "x"), op("de", "="), atom("dr", "-5 \\pm \\sqrt{19}", { col: GREEN })])); look(S, ["eq"])
    S.boxes = [{ ids: ["cr"], col: YELLOW, t0: S.time + 0.4 }]
  }, 6.4),
  ...inQuestion("(b) Use your answer to part (a) to solve $x^2 + 10x + 6 = 0$.\nGive your answer in the form $p \\pm \\sqrt{q}$.", [
    qIntro("x5-intro", S => { keys(S); lineOf(atom("q", "(x + 5)^2 - 19 = 0"))(S) }, { say: "Now part (b) of the same question." }),
    askBoxes("x5-ask", "Use $(x + 5)^2 - 19 = 0$. What are $p$ and $q$?", S => { keys(S) }, {
      n: 2, shape: undefined, typed: "−5\n19", answer: -5, boxNeg: [true, true],
      check: (_S, [p, q]): Verdict => {
        if (p === -5 && q === 19) return { v: "right" }
        if (p === 5) return { v: "wrong", say: "$x + 5 = \\pm\\sqrt{19}$. Move the $5$ across, so $x = -5 \\pm \\sqrt{19}$." }
        if (p === -5 && q === -19) return { v: "wrong", say: "The $19$ moves across, so $(x + 5)^2 = 19$. Under the root it is $19$." }
        if (q === 25 || q === 6) return { v: "wrong", say: "Use the completed square, $(x + 5)^2 - 19 = 0$. The number under the root is $19$." }
        return { v: "wrong", say: p === -5 ? "$p$ is right. Under the root is the number moved across." : "$x + 5 = \\pm\\sqrt{19}$. Then move the $5$ across." }
      },
      form: S => lines("w", eq0("a", "(x + 5)^2 - 19"), row([atom("f", "x = p \\pm \\sqrt{q}")]), row([atom("pl", "p"), op("pe", "="), multiBox(S, 0), atom("gap", "\\quad"), atom("ql", "q"), op("qe", "="), multiBox(S, 1)])),
      walk: [
        { say: "Move the $19$ across. $(x + 5)^2 = 19$.", tex: "(x + 5)^2 = 19", show: lit("al") },
        { say: "Square root both sides, then move the $5$ across.", tex: "x + 5 = \\pm\\sqrt{19}", show: lit("f") },
      ],
    }),
  ]),
  ...inQuestion("(a) $x^2 - 6x - 7 = (x + a)^2 + b$\nFind the value of $a$ and the value of $b$.", [
    qIntro("x6-intro", S => { keys(S); lineOf(atom("q", "x^2 - 6x - 7 = (x + a)^2 + b"))(S) }),
    askBoxes("x6-ab", "Halve the $-6$ for $a$. Then work out $b$.", S => { keys(S) }, {
      n: 2, shape: undefined, typed: "−3\n−16", answer: -3, boxNeg: [true, true],
      check: (_S, [a, b]): Verdict => {
        if (a === -3 && b === -16) return { v: "right" }
        if (a === 3) return { v: "wrong", say: "Half of $-6$ is $-3$, so $a = -3$." }
        if (a === -6) return { v: "wrong", say: "Halve the $-6$ first." }
        if (b === 2) return { v: "wrong", say: "$(x - 3)^2$ makes $+9$, so take $9$ away. $-7 - 9$." }
        if (b === -7) return { v: "wrong", say: "$(x - 3)^2$ makes an extra $9$. Take it away as well." }
        if (b === -10 || b === -4) return { v: "wrong", say: "Take away $(-3)^2$, which is $9$." }
        return { v: "wrong", say: a === -3 ? "$a$ is right. $(x - 3)^2$ is $x^2 - 6x + 9$, so take away $9$." : "Halve the number of $x$s for $a$." }
      },
      form: S => lines("w", row([atom("q", "x^2 - 6x - 7 = (x + a)^2 + b")]), row([atom("al", "a"), op("ae", "="), multiBox(S, 0), atom("gap", "\\quad"), atom("bl", "b"), op("be", "="), multiBox(S, 1)])),
      walk: [
        { say: "Half of $-6$ is $-3$. $(x - 3)^2$ is $x^2 - 6x + 9$.", tex: "(x - 3)^2 = x^2 - 6x + 9", show: lit("q") },
        { say: "Take away the $9$ and bring the $-7$ along.", tex: "(x - 3)^2 - 9 - 7", show: lit("q") },
      ],
    }),
  ]),
  ...inQuestion("(b) Hence solve the equation $x^2 - 6x - 7 = 0$.\nShow your working.", [
    qIntro("x7-intro", S => { keys(S); lineOf(atom("q", "(x - 3)^2 - 16 = 0"))(S) }, { say: "Now part (b). Use your answer to part (a)." }),
    askRoots("x7-roots", "$(x - 3)^2 - 16 = 0$. Move the $16$ across, then square root, with $\\pm$.", S => { keys(S) }, {
      roots: [7, -1],
      why: { "7": "$x - 3 = 4$ means $x = 7$.", "-1": "$x - 3 = -4$ means $x = -1$." },
      more: [{ v: 4, say: "$x - 3 = \\pm 4$. Then move the $3$ across." }, { v: -4, say: "$x - 3 = \\pm 4$. Then move the $3$ across." }, { v: -7, say: "$x - 3 = 4$ means $x = 3 + 4$." }],
      above: () => lines("w", eq0("a", "(x - 3)^2 - 16"), row([atom("b", "(x - 3)^2"), op("be", "="), atom("bz", "16")])),
      walk: [
        { say: "The square root of $16$ is $4$, so $x - 3 = 4$ or $x - 3 = -4$.", tex: "x - 3 = \\pm 4", show: lit("bz") },
        { say: "Move the $3$ across in each.", show: lit("b") },
      ],
    }),
  ]),
]

// ── 4. The formula ───────────────────────────────────────────────────────

const FORMULA = `x = \\dfrac{-${c(BLUE, "b")} \\pm \\sqrt{${c(BLUE, "b")}^2 - 4${c(YELLOW, "a")}${c(PINK, "c")}}}{2${c(YELLOW, "a")}}`
const formulaRow = () => row([atom("fm", FORMULA)])
export const abcRow = (p: string, a: string, b: string, cc: string, v = "x") => row([atom(`${p}a`, `${a}${v}^2`, { col: YELLOW }), op(`${p}s1`, b.startsWith("−") ? "-" : "+"), atom(`${p}b`, `${b.replace(/^[−+]/, "")}${v}`, { col: BLUE }), op(`${p}s2`, cc.startsWith("−") ? "-" : "+", { col: PINK }), atom(`${p}c`, cc.replace(/^[−+]/, ""), { col: PINK }), op(`${p}e`, "="), atom(`${p}z`, "0")])

/**
 * One answer of the formula, to 2 decimal places, on the calculator (the
 * top in brackets). The usual slips are named: only the root divided, 2 not
 * 2a, +b for −b, the other answer, chopped not rounded.
 */
export function formulaAsk(id: string, text: string, board0: (S: Scene) => void, o: { a: number; b: number; c: number; sign: 1 | -1; form: (S: Scene, box: ENode) => ENode; walk: Walk }): Beat {
  const D = o.b * o.b - 4 * o.a * o.c
  const r = Math.sqrt(D)
  const root = (-o.b + o.sign * r) / (2 * o.a)
  const r2 = Number(root.toFixed(2))
  const pm = o.sign > 0 ? "+" : "−"
  const slips: { w: number; say: string }[] = [
    ...(o.a !== 1 ? [{ w: (-o.b + o.sign * r) / 2, say: `The bottom is $2a$, which is $2 \\times ${o.a} = ${2 * o.a}$.` }] : []),
    { w: -o.b + (o.sign * r) / (2 * o.a), say: "Divide the whole top by $2a$, not just the root. Put the top in brackets on the calculator." },
    { w: (o.b + o.sign * r) / (2 * o.a), say: `The top starts with $-b$, which is $${-o.b}$.` },
    { w: (-o.b - o.sign * r) / (2 * o.a), say: `That's the other answer. This one uses $${o.sign > 0 ? "+" : "-"}$ before the root.` },
  ]
  return ask(id, text, board0, {
    answer: r2, dec: true, neg: true, calc: true, sq: true, dp: 2, max: 22,
    typed: `(${o.b > 0 ? "−" : ""}${Math.abs(o.b)}${pm}√${D})÷${2 * o.a}`,
    form: o.form,
    check: (S, v): Verdict => {
      const raw = S.input?.value ?? ""
      const expr = /[×÷+−√(]/.test(raw)
      if (expr ? near(v, root, 1e-6) : near(v, r2, 1e-9)) return { v: "right" }
      const dps = (raw.split(".")[1] ?? "").length
      if (!expr && near(v, root, 0.0051) && dps > 2) return { v: "notyet", say: "Now round it to 2 decimal places." }
      if (!expr && near(v, root, 0.0101) && dps === 2) return { v: "wrong", say: "Round, don't chop. Look at the third decimal place." }
      const hit = slips.find(s => near(v, s.w, 0.006))
      if (hit) return { v: "wrong", say: hit.say }
      return { v: "wrong", say: expr ? `That makes $${Number(v.toFixed(4))}$. Work out the top, then divide it all by $${2 * o.a}$.` : `Use the calculator, with the top in brackets. $(${-o.b} ${o.sign > 0 ? "+" : "-"} \\sqrt{${D}}) \\div ${2 * o.a}$.` }
    },
    walk: o.walk,
  })
}
/** b² − 4ac, typed or worked out; a slip with the sign of c, or −b², is named. */
export function discAsk(id: string, text: string, board0: (S: Scene) => void, o: { a: number; b: number; c: number; form: (S: Scene, box: ENode) => ENode; walk: Walk }): Beat {
  const D = o.b * o.b - 4 * o.a * o.c
  return ask(id, text, board0, {
    answer: D, neg: true, calc: true, br: true, max: 22,
    slips: [
      { v: String(o.b * o.b + 4 * o.a * o.c).replace("-", "−"), say: `$c$ is $${o.c}$, so $-4ac$ is $-4 \\times ${o.a} \\times (${o.c}) = ${-4 * o.a * o.c}$.` },
      { v: String(-o.b * o.b - 4 * o.a * o.c).replace("-", "−"), say: `$b^2$ is $(${o.b})^2 = ${o.b * o.b}$, always positive.` },
      { v: String(o.b * o.b - o.a * o.c).replace("-", "−"), say: "It is $4 \\times a \\times c$. Don't forget the $4$." },
    ],
    form: o.form,
    walk: o.walk,
  })
}

const QF: Beat[] = [
  watch("qf-when", "Not every quadratic factorises. Then use the quadratic formula. It is given on the exam paper.", S => { alone(S); S.eqFn = formulaRow; look(S, ["eq"]) }, 5.8),
  watch("qf-abc", "For $2x^2 + 5x - 1 = 0$, $a$ is the number of $x^2$, $b$ the number of $x$, and $c$ the number on its own.", S => {
    alone(S); cascade(S, "w", [abcRow("q", "2", "+5", "−1"), row([atom("v", `${c(YELLOW, "a = 2")}, \\quad ${c(BLUE, "b = 5")}, \\quad ${c(PINK, "c = -1")}`)])], 2.4); look(S, ["eq"])
  }, 7),
  ask("qf-c", "$c$ comes with its sign. What is $c$ in $2x^2 + 5x - 1 = 0$?", S => { keys(S) }, {
    answer: -1, neg: true,
    slips: [{ v: "1", say: "The sign comes too. It is $-1$." }, { v: "2", say: "That's $a$, the number of $x^2$." }, { v: "5", say: "That's $b$, the number of $x$." }],
    form: (_S, box) => lines("w", abcRow("q", "2", "+5", "−1"), row([atom("cl", "c", { col: PINK }), op("ce", "="), box])),
    walk: [{ say: "$c$ is the number on its own.", show: lit("qs2", "qc") }, { say: "Its sign is $-$.", show: lit("qs2") }],
  }),
  discAsk("qf-disc", "Work out the part under the root first, $b^2 - 4ac$.", S => { keys(S) }, {
    a: 2, b: 5, c: -1,
    form: (_S, box) => lines("w", abcRow("q", "2", "+5", "−1"), row([atom("d", `${c(BLUE, "5")}^2 - 4 \\times ${c(YELLOW, "2")} \\times (${c(PINK, "-1")})`), op("de", "="), box])),
    walk: [{ say: "$5^2$ is $25$.", show: lit("qb") }, { say: "$-4 \\times 2 \\times (-1)$ is $+8$.", show: lit("qa", "qc") }],
  }),
  watch("qf-sub", "So $x = \\dfrac{-5 \\pm \\sqrt{33}}{4}$. With $+$ you get one answer, and with $-$ the other.", S => {
    alone(S); cascade(S, "w", [formulaRow(), row([atom("s", "x = \\dfrac{-5 \\pm \\sqrt{33}}{2 \\times 2}")])], 1.8); look(S, ["eq"])
  }, 6.4),
  formulaAsk("qf-plus", "Work out the $+$ answer on your calculator, to 2 decimal places. Put the top in brackets.", S => { keys(S) }, {
    a: 2, b: 5, c: -1, sign: 1,
    form: (_S, box) => lines("w", row([atom("s", "x = \\dfrac{-5 + \\sqrt{33}}{4}")]), row([atom("xl", "x"), op("xe", "="), box])),
    walk: [{ say: "Type $(-5 + \\sqrt{33})$ first, in brackets.", show: lit("s") }, { say: "Then divide by $4$, and round to 2 decimal places.", show: lit("xe") }],
  }),
  formulaAsk("qf-minus", "Now the $-$ answer.", S => { keys(S) }, {
    a: 2, b: 5, c: -1, sign: -1,
    form: (_S, box) => lines("w", row([atom("s", "x = \\dfrac{-5 - \\sqrt{33}}{4}")]), row([atom("xl", "x"), op("xe", "="), box])),
    walk: [{ say: "Type $(-5 - \\sqrt{33})$ in brackets.", show: lit("s") }, { say: "Then divide by $4$, and round to 2 decimal places.", show: lit("xe") }],
  }),
  ...inQuestion("(c) Solve $3t^2 + 5t - 4 = 0$.\nShow all your working and give your answers correct to 2 decimal places.", [
    qIntro("x8-intro", S => { keys(S); S.eqFn = () => abcRow("q", "3", "+5", "−4", "t"); look(S, ["eq"]) }),
    discAsk("x8-disc", "First $b^2 - 4ac$. The formula with these numbers in earns two marks on its own.", S => { keys(S) }, {
      a: 3, b: 5, c: -4,
      form: (_S, box) => lines("w", abcRow("q", "3", "+5", "−4", "t"), row([atom("d", "b^2 - 4ac"), op("de", "="), box])),
      walk: [{ say: "$a = 3$, $b = 5$ and $c = -4$.", tex: "5^2 - 4 \\times 3 \\times (-4)", show: lit("qa", "qb", "qs2", "qc") }, { say: "$-4 \\times 3 \\times (-4)$ is positive.", show: lit("qc") }],
    }),
    formulaAsk("x8-plus", "Now the $+$ answer, to 2 decimal places.", S => { keys(S) }, {
      a: 3, b: 5, c: -4, sign: 1,
      form: (_S, box) => lines("w", row([atom("s", "t = \\dfrac{-5 \\pm \\sqrt{73}}{6}")]), row([atom("xl", "t"), op("xe", "="), box])),
      walk: [{ say: "$(-5 + \\sqrt{73})$ in brackets.", show: lit("s") }, { say: "Then divide by $2a = 6$.", show: lit("xe") }],
    }),
    formulaAsk("x8-minus", "And the $-$ answer.", S => { keys(S) }, {
      a: 3, b: 5, c: -4, sign: -1,
      form: (_S, box) => lines("w", row([atom("s", "t = \\dfrac{-5 \\pm \\sqrt{73}}{6}")]), row([atom("xl", "t"), op("xe", "="), box])),
      walk: [{ say: "$(-5 - \\sqrt{73})$ in brackets.", show: lit("s") }, { say: "Then divide by $6$.", show: lit("xe") }],
    }),
  ]),
  ...inQuestion("(b) Solve the equation $2x^2 = 3(8 - x)$.\nShow all your working and give your answers correct to 2 decimal places.", [
    qIntro("x9-intro", S => { keys(S); lineOf(atom("q", "2x^2"), op("qe", "="), atom("qr", "3(8 - x)"))(S) }),
    askAlg("x9-zero", "First make one side $0$. Expand the bracket, then move every term to the left.", S => { keys(S) }, {
      target: "2x²+3x−24", also: ["−2x²−3x+24"], vars: ["x"], form: "simplified",
      mistakes: [
        { p: P("2x²−3x−24"), say: "$-3x$ moves across the $=$ and becomes $+3x$." },
        { p: P("2x²+3x+24"), say: "$24$ moves across the $=$ and becomes $-24$." },
        { p: P("2x²+x−8"), say: "Expand the bracket. $3 \\times 8$ and $3 \\times (-x)$." },
        { p: P("2x²+3x−8"), say: "The $3$ multiplies the $8$ as well. $3 \\times 8 = 24$." },
      ],
      form2: (_S, box) => lines("w", row([atom("q", "2x^2"), op("qe", "="), atom("qr", "3(8 - x)")]), row([box, op("be", "="), atom("bz", "0")])),
      walk: [
        { say: "$3(8 - x)$ is $24 - 3x$.", tex: "2x^2 = 24 - 3x", show: lit("qr") },
        { say: "Move the $24$ and the $-3x$ across. Each changes sign.", show: lit("be") },
      ],
    }),
    discAsk("x9-disc", "That line earns a mark. Now $b^2 - 4ac$ for $2x^2 + 3x - 24 = 0$.", S => { keys(S) }, {
      a: 2, b: 3, c: -24,
      form: (_S, box) => lines("w", abcRow("q", "2", "+3", "−24"), row([atom("d", "b^2 - 4ac"), op("de", "="), box])),
      walk: [{ say: "$a = 2$, $b = 3$ and $c = -24$.", tex: "3^2 - 4 \\times 2 \\times (-24)", show: lit("qa", "qb", "qs2", "qc") }, { say: "$-4 \\times 2 \\times (-24)$ is positive.", show: lit("qc") }],
    }),
    formulaAsk("x9-plus", "The $+$ answer, to 2 decimal places.", S => { keys(S) }, {
      a: 2, b: 3, c: -24, sign: 1,
      form: (_S, box) => lines("w", row([atom("s", "x = \\dfrac{-3 \\pm \\sqrt{201}}{4}")]), row([atom("xl", "x"), op("xe", "="), box])),
      walk: [{ say: "$(-3 + \\sqrt{201})$ in brackets.", show: lit("s") }, { say: "Then divide by $4$.", show: lit("xe") }],
    }),
    formulaAsk("x9-minus", "And the $-$ answer.", S => { keys(S) }, {
      a: 2, b: 3, c: -24, sign: -1,
      form: (_S, box) => lines("w", row([atom("s", "x = \\dfrac{-3 \\pm \\sqrt{201}}{4}")]), row([atom("xl", "x"), op("xe", "="), box])),
      walk: [{ say: "$(-3 - \\sqrt{201})$ in brackets.", show: lit("s") }, { say: "Then divide by $4$.", show: lit("xe") }],
    }),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to solve a quadratic equation.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Make one side $0$, factorise, then put each bracket equal to $0$. There are usually two answers.",
          "Never divide by $x$. Take it out as a factor, and $x = 0$ is one answer.",
          "To complete the square, halve the number of $x$s, then take away its square. $x^2 + 6x = (x + 3)^2 - 9$.",
          "If it doesn't factorise, use the formula. Take $a$, $b$ and $c$ with their signs, and work out $b^2 - 4ac$ first.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...TWO, ...FACT, ...SQUARE, ...QF, ...END]

const PARTS: [string, string][] = [
  ["pz-zero", "Two answers"],
  ["sf-steps", "Solving by factorising"],
  ["cs-pic", "Completing the square"],
  ["qf-when", "The formula"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
