/**
 * Expanding and factorising (2.2), on the number board.
 *
 * One bracket: 3(x + 2) is three rows of tiles (three x's and six ones), then
 * the same as a rectangle 3 high and x + 2 long, cut into 3x and 6; on paper,
 * claws from the outside term to each term inside. A minus outside multiplies
 * both terms. Two brackets: the rectangle (x + 3) by (x + 2), its four parts
 * written one at a time, then the grid drawn on paper (sizes do not matter),
 * then arrows with no grid, the like terms in the middle collected.
 * (x − 5)² is (x − 5)(x − 5). An unfinished answer (like terms left) is kept
 * as a line and the student finishes it on the next.
 * Factorising is expanding backwards: each term written as the biggest
 * common factor times what is left, the factor written once in front of a
 * bracket. Letters too: each term as all its factors, what is in both comes
 * out. Every typed answer is diagnosed (poly.ts): which slip gives it.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * w24_11 Q5(b) 15x − 10; w23_21 Q7(b) 11x + 1; s22_11 Q13(a) (i) x² − x − 12
 * (ii) x + 12; s22_22 Q2(b) 7x − 8; w20_11 Q3(b) 7 + 5y; w22_11 Q12(b)
 * x² + 2x − 15; s21_11 Q8(b) x² − 10x + 25; s23_11 Q14(b) 2x² − 11x − 21;
 * w23_11 Q21(a) 3(2a − 3); w22_11 Q8 3a(a + 4); s22_22 Q2(d) 4r(3r − 2s).
 *
 * Colours: x terms blue, numbers yellow, the side still to find pink, claws
 * yellow, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, eqSlow, type ENode } from "../equation"
import { type Scene, type ABCol, BLUE, YELLOW, PINK, resetBeat, later, atiles, abox, XLEN } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, askAlg, stack, inQuestion, qIntro, withSay, grow, growDown, writeOn } from "./kit"
import { texOf, terms, brk, claws, twoBr, arrows4, lineOf } from "./algrow"
import { P, add, expandMistakes, twoBracketMistakes, factorMistakes, likeMistakes, type Mistake } from "./poly"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
/** A side of the area box for a term: an x part is long (x is not a whole number), a number is its own size. */
const side = (tex: string, o: { ask?: boolean } = {}): ABCol => {
  const letter = /[a-z]/.test(tex)
  const n = Math.abs(Number(tex.replace(/[^\d.]/g, "")) || 1)
  return { tex: texOf(tex), w: letter ? XLEN * (tex.replace(/^[−+]/, "").match(/^\d+/) ? Math.min(2, n) : 1) : Math.max(1, Math.min(5, n)), col: letter ? BLUE : YELLOW, ask: o.ask }
}
const lit = (cells: string[]) => (S: Scene) => { if (S.abox) S.abox.lit = cells }
/** Like terms boxed in their colours on the line "c": the x terms blue, the numbers yellow. */
const likeBoxes = (S: Scene) => { S.boxes = [{ ids: ["c0"], col: BLUE, t0: S.time + 0.5 }, { ids: ["cs2", "c2"], col: BLUE, t0: S.time + 0.8 }, { ids: ["cs1", "c1"], col: YELLOW, t0: S.time + 1.2 }, { ids: ["cs3", "c3"], col: YELLOW, t0: S.time + 1.5 }] }

/** Mistakes in one part of an answer, the rest of it right (2(2x + 5) + 3(x − 6): a slip in the first bracket, the second done right). */
const plus = (ms: Mistake[], rest: string): Mistake[] => ms.map(m => ({ p: add(m.p, P(rest)), say: m.say }))

// ── 1. One bracket ───────────────────────────────────────────────────────

const rowsOfX2 = (o: { lit?: "x" | "1" } = {}) => (S: Scene) =>
  atiles(S, [0, 1, 2].flatMap(r => [{ id: `x${r}`, k: "x" as const, row: r, g: "x", lit: o.lit === "x", at: 0.3 + r * 0.5 }, { id: `u${r}a`, k: "1" as const, row: r, g: "1", lit: o.lit === "1", at: 0.4 + r * 0.5 }, { id: `u${r}b`, k: "1" as const, row: r, g: "1", lit: o.lit === "1", at: 0.5 + r * 0.5 }]))
const box3 = (cells: (string | null)[], o: { lit?: string[] } = {}) => (S: Scene) => abox(S, [side("x"), side("2")], [side("3")], [cells], o)

const ONE: Beat[] = [
  watch("eb-rows", "$3(x + 2)$ means three lots of $x + 2$.", S => { alone(S); rowsOfX2()(S); lineOf(...brk("a", "3", ["x", "+2"]))(S) }, 5),
  watch("eb-count", "Altogether that's three $x$s and six ones, so $3x + 6$.", S => {
    alone(S); rowsOfX2({ lit: "x" })(S); lineOf(...brk("a", "3", ["x", "+2"]), op("e", "="), atom("r", "3x + 6"))(S)
    later(S, 2, rowsOfX2({ lit: "1" }))
  }, 5.6),
  watch("eb-box", "Here it is as a rectangle, $3$ high and $x + 2$ long.", S => { alone(S); box3([null, null])(S); lineOf(...brk("a", "3", ["x", "+2"]))(S) }, 5),
  watch("eb-p1", "The first part is $3 \\times x$, which is $3x$.", S => { alone(S); box3(["3x", null], { lit: ["0-0"] })(S); lineOf(...brk("a", "3", ["x", "+2"]))(S) }, 4.8),
  watch("eb-p2", "The second part is $3 \\times 2$, which is $6$.", S => { alone(S); box3(["3x", "6"], { lit: ["0-1"] })(S); lineOf(...brk("a", "3", ["x", "+2"]), op("e", "="), atom("r", "3x + 6"))(S) }, 5),
  watch("eb-claw", "On paper, multiply the outside by each term inside.", S => {
    alone(S); grow(S, brk("a", "3", ["x", "+2"]), [op("e", "="), atom("r", "3x + 6")], 2.4); look(S, ["eq"]); claws("a", 2)(S)
  }, 5.4),
  askAlg("eb-a1", "Expand $4(2x - 3)$.", S => { keys(S); abox(S, [side("2x"), side("−3")], [side("4")], [[null, null]]) }, {
    target: "8x−12", vars: ["x"], form: "expanded", mistakes: expandMistakes("4", ["2x", "−3"]), form2: (_S, box) => row([...brk("q", "4", ["2x", "−3"]), op("qe", "="), box]),
    slips: [{ v: "8x−3", say: "The $4$ multiplies the $3$ as well." }, { v: "6x−7", say: "Multiply, don't add. It is $4 \\times 2x$." }],
    walk: [
      { say: "$4 \\times 2x$ is the first part.", show: S => { lit(["0-0"])(S); S.claws = [{ from: "qo", to: "qt0", col: YELLOW, t0: S.time }] } },
      { say: "$4 \\times (-3)$ is the second part.", show: S => { lit(["0-1"])(S); S.claws = [{ from: "qo", to: "qt1", col: YELLOW, t0: S.time }] } },
    ],
    then: S => abox(S, [side("2x"), side("−3")], [side("4")], [["8x", "-12"]]),
  }),
  askAlg("eb-a2", "Expand $-2(x - 5)$. The $-2$ multiplies both terms.", S => { keys(S); abox(S, [side("x"), side("−5")], [side("−2")], [[null, null]]) }, {
    target: "−2x+10", vars: ["x"], form: "expanded", mistakes: expandMistakes("−2", ["x", "−5"]), form2: (_S, box) => row([...brk("q", "−2", ["x", "−5"]), op("qe", "="), box]),
    slips: [{ v: "−2x−10", say: "$-2 \\times (-5)$ is $+10$. Same signs make a positive." }, { v: "2x+10", say: "$-2 \\times x$ is $-2x$." }],
    walk: [
      { say: "$-2 \\times x$ is the first part.", show: S => { lit(["0-0"])(S); S.claws = [{ from: "qo", to: "qt0", col: YELLOW, t0: S.time }] } },
      { say: "$-2 \\times (-5)$ has the same signs.", show: S => { lit(["0-1"])(S); S.claws = [{ from: "qo", to: "qt1", col: YELLOW, t0: S.time }] } },
    ],
    then: S => abox(S, [side("x"), side("−5")], [side("−2")], [["-2x", "+10"]]),
  }),
  askAlg("eb-a3", "Expand $x(x + 3)$. Now a letter is outside.", S => { keys(S); abox(S, [side("x"), side("3")], [side("x")], [[null, null]]) }, {
    target: "x²+3x", vars: ["x"], form: "expanded", mistakes: expandMistakes("x", ["x", "3"]), form2: (_S, box) => row([...brk("q", "x", ["x", "+3"]), op("qe", "="), box]),
    slips: [{ v: "2x+3x", say: "$x \\times x$ is $x^2$, a square." }, { v: "x²+3", say: "The $x$ outside multiplies the $3$ too." }],
    walk: [
      { say: "$x \\times x$ makes a square, $x^2$.", show: S => { lit(["0-0"])(S); S.claws = [{ from: "qo", to: "qt0", col: YELLOW, t0: S.time }] } },
      { say: "$x \\times 3$ is the second part.", show: S => { lit(["0-1"])(S); S.claws = [{ from: "qo", to: "qt1", col: YELLOW, t0: S.time }] } },
    ],
    then: S => abox(S, [side("x"), side("3")], [side("x")], [["x^2", "3x"]]),
  }),
  ...inQuestion("(b) Expand.\n$5(3x - 2)$", [
    qIntro("x1-intro", S => { keys(S); lineOf(...brk("q", "5", ["3x", "−2"]))(S) }),
    askAlg("x1-ask", "Expand $5(3x - 2)$.", S => { keys(S); abox(S, [side("3x"), side("−2")], [side("5")], [[null, null]]) }, {
      target: "15x−10", vars: ["x"], form: "expanded", mistakes: expandMistakes("5", ["3x", "−2"]), form2: (_S, box) => row([...brk("q", "5", ["3x", "−2"]), op("qe", "="), box]),
      slips: [{ v: "15x−2", say: "The $5$ multiplies the $2$ as well." }, { v: "8x−7", say: "Multiply, don't add. It is $5 \\times 3x$." }],
      walk: [
        { say: "Multiply the $5$ by the $3x$.", show: S => { lit(["0-0"])(S); S.claws = [{ from: "qo", to: "qt0", col: YELLOW, t0: S.time }] } },
        { say: "Then the $5$ by the $-2$.", show: S => { lit(["0-1"])(S); S.claws = [{ from: "qo", to: "qt1", col: YELLOW, t0: S.time }] } },
      ],
      then: S => abox(S, [side("3x"), side("−2")], [side("5")], [["15x", "-10"]]),
    }),
  ]),
]

// ── 2. Expand and simplify ───────────────────────────────────────────────

const Q_W23 = "(b) Expand and simplify.\n$3(2x - 3) + 5(x + 2)$"
const w23 = () => [...brk("a", "3", ["2x", "−3"]), op("pl", "+"), ...brk("b", "5", ["x", "+2"])]
const Q_S22A = "(a) Expand and simplify.\n(ii) $5(x + 2) - 2(2x - 1)$"
const s22 = () => [...brk("a", "5", ["x", "+2"]), op("mn", "-"), ...brk("b", "2", ["2x", "−1"])]

const SIMPLIFY: Beat[] = [
  watch("es-plan", "To expand and simplify, multiply out each bracket, then collect like terms.", S => { alone(S); lineOf(...w23())(S) }, 5.4),
  ...inQuestion(Q_W23, [
    qIntro("x2-intro", S => { keys(S); lineOf(...w23())(S) }),
    askAlg("x2-a", "First, expand $3(2x - 3)$.", S => { keys(S); abox(S, [side("2x"), side("−3")], [side("3")], [[null, null]]) }, {
      target: "6x−9", vars: ["x"], form: "expanded", mistakes: expandMistakes("3", ["2x", "−3"]), form2: (_S, box) => stack("w", row(w23()), row([atom("ea", "3(2x - 3)"), op("qe", "="), box])),
      slips: [{ v: "6x−3", say: "The $3$ multiplies the $-3$ as well." }],
      walk: [
        { say: "Multiply the $3$ by the $2x$.", show: S => { lit(["0-0"])(S); S.claws = [{ from: "ao", to: "at0", col: YELLOW, t0: S.time }] } },
        { say: "Then the $3$ by the $-3$.", show: S => { lit(["0-1"])(S); S.claws = [{ from: "ao", to: "at1", col: YELLOW, t0: S.time }] } },
      ],
      then: S => abox(S, [side("2x"), side("−3")], [side("3")], [["6x", "-9"]]),
    }),
    askAlg("x2-b", "Now expand $5(x + 2)$.", S => { keys(S); abox(S, [side("x"), side("2")], [side("5")], [[null, null]]) }, {
      target: "5x+10", vars: ["x"], form: "expanded", mistakes: expandMistakes("5", ["x", "2"]), form2: (_S, box) => stack("w", row(w23()), row([atom("eb", "5(x + 2)"), op("qe", "="), box])),
      slips: [{ v: "5x+2", say: "The $5$ multiplies the $2$ as well." }],
      walk: [
        { say: "Multiply the $5$ by the $x$.", show: S => { lit(["0-0"])(S); S.claws = [{ from: "bo", to: "bt0", col: YELLOW, t0: S.time }] } },
        { say: "Then the $5$ by the $2$.", show: S => { lit(["0-1"])(S); S.claws = [{ from: "bo", to: "bt1", col: YELLOW, t0: S.time }] } },
      ],
      then: S => abox(S, [side("x"), side("2")], [side("5")], [["5x", "10"]]),
    }),
    askAlg("x2-c", "Now collect the like terms.", S => { keys(S); likeBoxes(S) }, {
      target: "11x+1", vars: ["x"], mistakes: likeMistakes(["6x", "−9", "5x", "10"]), form2: (_S, box) => stack("w", stack("w0", row(w23()), row([op("e1", "="), ...terms("c", ["6x", "−9", "+5x", "+10"])])), row([op("e2", "="), box])),
      slips: [{ v: "11x+19", say: "It's $-9$, so $-9 + 10$." }, { v: "11x−1", say: "$-9 + 10$ is $+1$." }],
      walk: [
        { say: "The $x$ terms are $6x$ and $5x$.", show: S => { S.eqLit = ["c0", "cs2", "c2"] } },
        { say: "The numbers are $-9$ and $+10$.", show: S => { S.eqLit = ["cs1", "c1", "cs3", "c3"] } },
      ],
    }),
  ]),
  watch("es-minus", "A minus in front of a bracket goes with the number. It multiplies both terms inside.", S => {
    alone(S); S.eqFn = () => row([...brk("a", "5", ["x", "+2"]), atom("bo", "-2"), atom("bl", "("), ...terms("bt", ["2x", "−1"]), atom("br", ")")]); look(S, ["eq"]); claws("b", 2)(S)
  }, 6),
  ...inQuestion(Q_S22A, [
    qIntro("x3-intro", S => { keys(S); lineOf(...s22())(S) }),
    askAlg("x3-a", "Expand $-2(2x - 1)$. Watch the signs.", S => { keys(S) }, {
      target: "−4x+2", vars: ["x"], form: "expanded", mistakes: expandMistakes("−2", ["2x", "−1"]), form2: (_S, box) => stack("w", row(s22()), row([atom("eb", "-2(2x - 1)"), op("qe", "="), box])),
      slips: [{ v: "−4x−2", say: "$-2 \\times (-1)$ is $+2$. Same signs make a positive." }, { v: "4x−2", say: "$-2 \\times 2x$ is $-4x$." }],
      walk: [
        { say: "$-2 \\times 2x$ first.", show: S => { S.eqLit = ["mn", "bo", "bt0"] } },
        { say: "Then $-2 \\times (-1)$. Same signs make a positive.", show: S => { S.eqLit = ["mn", "bo", "bts1", "bt1"] } },
      ],
    }),
    askAlg("x3-b", "$5(x + 2)$ is $5x + 10$, as before. Now collect the like terms.", S => { keys(S); likeBoxes(S) }, {
      target: "x+12", vars: ["x"], mistakes: likeMistakes(["5x", "10", "−4x", "2"]), form2: (_S, box) => stack("w", stack("w0", row(s22()), row([op("e1", "="), ...terms("c", ["5x", "+10", "−4x", "+2"])])), row([op("e2", "="), box])),
      slips: [{ v: "1x+12", say: "Write $x$, not $1x$." }, { v: "x+8", say: "It's $+2$, so $10 + 2$." }, { v: "9x+12", say: "It's $-4x$, so $5x - 4x$." }],
      walk: [
        { say: "The $x$ terms are $5x$ and $-4x$.", show: S => { S.eqLit = ["c0", "cs2", "c2"] } },
        { say: "The numbers are $10$ and $2$.", show: S => { S.eqLit = ["cs1", "c1", "cs3", "c3"] } },
      ],
    }),
  ]),
  ...inQuestion("(b) Expand and simplify $2(2x + 5) + 3(x - 6)$.", [
    qIntro("x4-intro", S => { keys(S); lineOf(...brk("a", "2", ["2x", "+5"]), op("pl", "+"), ...brk("b", "3", ["x", "−6"]))(S) }),
    askAlg("x4-ask", "Expand both brackets, then simplify.", S => { keys(S) }, {
      target: "7x−8", vars: ["x"], mistakes: [...plus(expandMistakes("2", ["2x", "5"]), "3x−18"), ...plus(expandMistakes("3", ["x", "−6"]), "4x+10")], form2: (_S, box) => row([...brk("a", "2", ["2x", "+5"]), op("pl", "+"), ...brk("b", "3", ["x", "−6"]), op("qe", "="), box]),
      slips: [{ v: "7x−1", say: "Each bracket's number multiplies both terms, so $2 \\times 5$ and $3 \\times (-6)$." }, { v: "7x+28", say: "$3 \\times (-6)$ is $-18$." }],
      walk: [
        { say: "The first bracket gives $4x + 10$.", tex: "4x + 10", show: claws("a", 2, 0) },
        { say: "The second gives $3x - 18$. Then collect the like terms.", tex: "4x + 10 + 3x - 18", show: claws("b", 2, 0) },
      ],
    }),
  ]),
  ...inQuestion("(b) Simplify $16 + 2y - 3(3 - y)$.", [
    qIntro("x5-intro", S => { keys(S); lineOf(atom("a0", "16"), op("as1", "+"), atom("a1", "2y"), atom("bo", "-3"), atom("bl", "("), ...terms("bt", ["3", "−y"]), atom("br", ")"))(S) }),
    askAlg("x5-ask", "Expand the bracket first. The $-3$ multiplies both terms.", S => { keys(S) }, {
      target: "7+5y", vars: ["y"], mistakes: plus(expandMistakes("−3", ["3", "−y"]), "16+2y"), form2: (_S, box) => row([atom("a0", "16"), op("as1", "+"), atom("a1", "2y"), atom("bo", "-3"), atom("bl", "("), ...terms("bt", ["3", "−y"]), atom("br", ")"), op("qe", "="), box]),
      slips: [{ v: "7−y", say: "$-3 \\times (-y)$ is $+3y$." }, { v: "25−y", say: "$-3 \\times 3$ is $-9$, and $-3 \\times (-y)$ is $+3y$." }],
      walk: [
        { say: "$-3 \\times 3$ is $-9$, and $-3 \\times (-y)$ is $+3y$.", tex: "16 + 2y - 9 + 3y", show: claws("b", 2, 0) },
        { say: "Now collect the like terms.", show: S => { S.eqLit = ["a0", "a1"] } },
      ],
    }),
  ]),
]

// ── 3. Two brackets ──────────────────────────────────────────────────────

/** The (x + 3)(x + 2) rectangle, its parts written up to `k` (in reading order), the k-th one lit. */
const big = (k: number, o: { even?: boolean } = {}) => (S: Scene) => {
  const all = [["x^2", "2x"], ["3x", "6"]]
  const cells = all.map((r, i) => r.map((c, j) => (i * 2 + j < k ? c : null)))
  abox(S, [side("x"), side("2")], [side("x"), side("3")], cells, { lit: k > 0 && k <= 4 ? [`${Math.floor((k - 1) / 2)}-${(k - 1) % 2}`] : [], even: o.even })
}
const PART = ["The top left is $x \\times x$, which is $x^2$.", "The top right is $x \\times 2$, which is $2x$.", "The bottom left is $3 \\times x$, which is $3x$.", "The bottom right is $3 \\times 2$, which is $6$."]
/** A two-bracket grid on paper (sizes even), cells written up to the ones given; `ask` lights one cell. */
const grid = (cols: string[], rows: string[], cells: (string | null)[][], litCell?: string) => (S: Scene) =>
  abox(S, cols.map(c => side(c)), rows.map(r => side(r)), cells, { even: true, lit: litCell ? [litCell] : [] })
const Q_S22B = "(a) Expand and simplify.\n(i) $(x + 3)(x - 4)$"
const s22b = (cells: (string | null)[][], l?: string) => grid(["x", "−4"], ["x", "3"], cells, l)
const cellAsk = (id: string, text: string, cells: (string | null)[][], l: string, target: string, walk: Walk, slips: { v: string; say: string }[] = []): Beat =>
  askAlg(id, text, S => { keys(S); s22b(cells, l)(S) }, { target, vars: ["x"], form: "any", form2: (_S, box) => row([...cellProduct(l), op("qe", "="), box]), walk, slips })
/** The lit cell's sum, its parts in their colours: the term beside it times the term above it. */
function cellProduct(l: string): ENode[] {
  const [r, c] = l.split("-").map(Number)
  const part = (id: string, t: string) => { const s = side(t); const tex = texOf(t); return atom(id, tex.startsWith("-") ? `(${tex})` : tex, { col: s.col }) }
  return [part("pr", ["x", "3"][r]), op("pt", "\\times"), part("pc", ["x", "−4"][c])]
}

const TWO: Beat[] = [
  watch("tb-box", "$(x + 3)(x + 2)$ is a rectangle, $x + 2$ long and $x + 3$ high.", S => { alone(S); big(0)(S); lineOf(atom("q", "(x + 3)(x + 2)"))(S) }, 5.4),
  ...[1, 2, 3, 4].map(k => watch(`tb-p${k}`, PART[k - 1], S => { alone(S); big(k)(S); lineOf(atom("q", "(x + 3)(x + 2)"))(S) }, 4.6)),
  askAlg("tb-sum", "Add the four parts. The two middle parts are like terms.", S => { keys(S); abox(S, [side("x"), side("2")], [side("x"), side("3")], [["x^2", "2x"], ["3x", "6"]], { lit: ["0-1", "1-0"] }) }, {
    target: "x²+5x+6", vars: ["x"], form: "expanded", mistakes: twoBracketMistakes(["x", "3"], ["x", "2"]), lead: "(x + 3)(x + 2)",
    slips: [{ v: "x²+6", say: "Don't forget the two middle parts, $2x$ and $3x$." }],
    walk: [
      { say: "There is one $x^2$ and one number part, $6$.", show: lit(["0-0", "1-1"]) },
      { say: "The middle parts make $2x + 3x$.", show: lit(["0-1", "1-0"]) },
    ],
  }),
  watch("tb-grid", "On paper, draw it as a grid. The sizes don't matter.", S => { alone(S); big(4, { even: true })(S); lineOf(atom("q", "(x + 3)(x + 2) = x^2 + 5x + 6"))(S) }, 5.4),
  ...inQuestion(Q_S22B, [
    qIntro("x6-intro", S => { keys(S); s22b([[null, null], [null, null]])(S) }),
    cellAsk("x6-c1", "Work out the lit part. It is the term beside it times the term above it.", [[null, null], [null, null]], "0-0", "x²", [{ say: "Above it is $x$, and beside it is $x$.", show: lit(["0-0"]) }, { say: "$x \\times x$ makes a square.", show: lit(["0-0"]) }], [{ v: "2x", say: "$x \\times x$ is $x^2$, not $2x$." }]),
    cellAsk("x6-c2", "Now this one. Watch the sign.", [["x^2", null], [null, null]], "0-1", "−4x", [{ say: "Above it is $-4$, and beside it is $x$.", show: lit(["0-1"]) }, { say: "A negative times a positive is negative.", show: lit(["0-1"]) }], [{ v: "4x", say: "$x \\times (-4)$ is negative." }]),
    cellAsk("x6-c3", "And this one.", [["x^2", "-4x"], [null, null]], "1-0", "3x", [{ say: "Above it is $x$, and beside it is $3$.", show: lit(["1-0"]) }, { say: "Multiply them.", show: lit(["1-0"]) }]),
    cellAsk("x6-c4", "And the last one.", [["x^2", "-4x"], ["3x", null]], "1-1", "−12", [{ say: "Above it is $-4$, and beside it is $3$.", show: lit(["1-1"]) }, { say: "Different signs make a negative.", show: lit(["1-1"]) }], [{ v: "12", say: "$3 \\times (-4)$ is negative." }, { v: "−1", say: "Multiply, don't add." }]),
    askAlg("x6-sum", "Now add the four parts.", S => { keys(S); s22b([["x^2", "-4x"], ["3x", "-12"]])(S) }, {
      target: "x²−x−12", vars: ["x"], form: "expanded", mistakes: twoBracketMistakes(["x", "3"], ["x", "−4"]), lead: "(x + 3)(x - 4)",
      slips: [{ v: "x²−7x−12", say: "$-4x + 3x$ is $-x$." }, { v: "x²+x−12", say: "$-4x + 3x$ is $-x$, below zero." }, { v: "x²−1x−12", say: "Write $-x$, not $-1x$." }],
      walk: [
        { say: "The middle parts are like terms.", show: lit(["0-1", "1-0"]) },
        { say: "$-4x + 3x$, then the $x^2$ and the $-12$.", tex: "-4x + 3x", show: lit(["0-0", "1-1"]) },
      ],
    }),
  ]),
  watch("ar-show", "Without a grid, draw arrows. Each term in the first bracket times each term in the second.", S => {
    alone(S)
    const pieces = [op("e", "="), atom("m1", "x^2"), op("p1", "+"), atom("m2", "2x"), op("p2", "+"), atom("m3", "3x"), op("p3", "+"), atom("m4", "6")]
      .map(n => ({ node: n, tex: n.k === "a" ? n.tex : "", sign: n.k === "a" && !!n.op }))
    S.vals.wk = 0
    S.eqFn = S2 => stack("aw", row(twoBr("a", ["x", "+3"], ["x", "+2"])), writeOn(pieces, S2.vals.wk ?? 0))
    look(S, ["eq"]); arrows4("a", 0.6, 1)(S)
    // each part is written as its arrow is drawn
    ;[2, 4, 6, 8].forEach((k, i) => later(S, 1.2 + i, S2 => { S2.vals.wk = k }))
  }, 6.4),
  watch("ar-sum", "Then put the middle terms together. $(x + 3)(x + 2) = x^2 + 5x + 6$.", S => {
    alone(S); S.eqFn = () => stack("aw", row(twoBr("a", ["x", "+3"], ["x", "+2"])), row([op("e", "="), atom("m1", "x^2"), op("p1", "+"), atom("m2", "2x"), op("p2", "+"), atom("m3", "3x"), op("p3", "+"), atom("m4", "6")])); look(S, ["eq"])
    S.boxes = [{ ids: ["m2"], col: BLUE, t0: S.time + 0.6 }, { ids: ["p2", "m3"], col: BLUE, t0: S.time + 0.9 }]
  }, 5.4),
  askAlg("ar-ask", "Now you. Expand and simplify $(x + 4)(x - 1)$ with arrows.", S => { keys(S); arrows4("q", 0.5, 0.5)(S) }, {
    target: "x²+3x−4", vars: ["x"], form: "expanded", mistakes: twoBracketMistakes(["x", "4"], ["x", "−1"]),
    form2: (_S, box) => row([...twoBr("q", ["x", "+4"], ["x", "−1"]), op("qe", "="), box]),
    walk: [
      { say: "$x$ times $x$, and $x$ times $-1$.", show: arrows4("q", 0, 0.5, [0, 1]) },
      { say: "$4$ times $x$, and $4$ times $-1$. Then put the middle terms together.", show: arrows4("q", 0, 0.5, [2, 3]) },
    ],
  }),
  ...inQuestion("(b) Expand and simplify.\n$(x + 5)(x - 3)$", [
    qIntro("x7-intro", S => { keys(S); lineOf(...twoBr("q", ["x", "+5"], ["x", "−3"]))(S) }),
    askAlg("x7-ask", "Use arrows or a grid, whichever you like.", S => { keys(S) }, {
      target: "x²+2x−15", vars: ["x"], form: "expanded", mistakes: twoBracketMistakes(["x", "5"], ["x", "−3"]),
      form2: (_S, box) => row([...twoBr("q", ["x", "+5"], ["x", "−3"]), op("qe", "="), box]),
      slips: [{ v: "x²+8x−15", say: "$-3x + 5x$ is $+2x$." }, { v: "x²−15", say: "Don't forget the middle parts." }],
      walk: [
        { say: "Four arrows, four parts.", show: arrows4("q", 0, 0.6) },
        { say: "Then put the middle parts together.", show: S => { S.eqLit = ["qa1", "qb1"] } },
      ],
    }),
  ]),
  watch("sq-mean", "$(x - 5)^2$ means $(x - 5)(x - 5)$. It is not just $x^2 - 25$.", S => { alone(S); grid(["x", "−5"], ["x", "−5"], [[null, null], [null, null]])(S); lineOf(atom("q", "(x - 5)^2 = (x - 5)(x - 5)"))(S) }, 6),
  ...inQuestion("(b) Expand and simplify $(x - 5)^2$.", [
    qIntro("x8-intro", S => { keys(S); grid(["x", "−5"], ["x", "−5"], [[null, null], [null, null]])(S) }),
    askAlg("x8-ask", "Use the grid for $(x - 5)(x - 5)$.", S => { keys(S); grid(["x", "−5"], ["x", "−5"], [[null, null], [null, null]])(S) }, {
      target: "x²−10x+25", vars: ["x"], form: "expanded", mistakes: twoBracketMistakes(["x", "−5"], ["x", "−5"]), lead: "(x - 5)^2",
      slips: [{ v: "x²+25", say: "There are two middle parts, $-5x$ and $-5x$." }, { v: "x²−25", say: "$-5 \\times (-5)$ is $+25$, and there are two middle parts." }, { v: "x²−10x−25", say: "$-5 \\times (-5)$ is $+25$." }],
      walk: [
        { say: "The four parts are $x^2$, $-5x$, $-5x$ and $+25$.", show: S => grid(["x", "−5"], ["x", "−5"], [["x^2", "-5x"], ["-5x", "+25"]])(S) },
        { say: "Collect the middle parts.", show: lit(["0-1", "1-0"]) },
      ],
    }),
  ]),
  ...inQuestion("(b) Expand and simplify.\n$(2x + 3)(x - 7)$", [
    qIntro("x9-intro", S => { keys(S); grid(["x", "−7"], ["2x", "3"], [[null, null], [null, null]])(S) }),
    askAlg("x9-ask", "Use the grid. The $2x$ makes the first part $2x^2$.", S => { keys(S); grid(["x", "−7"], ["2x", "3"], [[null, null], [null, null]])(S) }, {
      target: "2x²−11x−21", vars: ["x"], form: "expanded", mistakes: twoBracketMistakes(["2x", "3"], ["x", "−7"]), lead: "(2x + 3)(x - 7)",
      slips: [{ v: "2x²−17x−21", say: "$-14x + 3x$ is $-11x$." }, { v: "2x²+11x−21", say: "$-14x + 3x$ is below zero." }],
      walk: [
        { say: "The four parts are $2x^2$, $-14x$, $3x$ and $-21$.", show: S => grid(["x", "−7"], ["2x", "3"], [["2x^2", "-14x"], ["3x", "-21"]])(S) },
        { say: "Collect the middle parts.", show: lit(["0-1", "1-0"]) },
      ],
    }),
  ]),
]

// ── 4. Factorising ───────────────────────────────────────────────────────

/** Each term as the common factor times what is left: 2 × 2x + 2 × 5 (the factor in yellow). */
const split = (p: string, f: string, rest: string[]): ENode[] => rest.flatMap((r, i) => {
  const neg = r.startsWith("−")
  return [...(i > 0 || neg ? [op(`${p}s${i}`, neg ? "-" : "+")] : []), atom(`${p}f${i}`, texOf(f), { col: YELLOW }), op(`${p}x${i}`, "\\times"), atom(`${p}${i}`, texOf(r.replace(/^[+−]/, "")))]
})
/** The factor once, in front of a bracket of what is left: 2(2x + 5) (the first factor's piece moves to the front). */
const outside = (p: string, f: string, rest: string[]): ENode[] => [atom(`${p}f0`, texOf(f), { col: YELLOW }), atom(`${p}l`, "("), ...rest.flatMap((r, i) => { const neg = r.startsWith("−"); return [...(i > 0 || neg ? [op(`${p}s${i}`, neg ? "-" : "+")] : []), atom(`${p}${i}`, texOf(r.replace(/^[+−]/, "")))] }), atom(`${p}r`, ")")]
/** A term as all its factors: 2x² = 2 × x × x (ids `${p}0`, `${p}1`... for the factors). */
const factors = (p: string, term: string, fs: string[]): ENode => row([atom(`${p}t`, texOf(term)), op(`${p}e`, "="), ...fs.flatMap((f, i) => [...(i ? [op(`${p}x${i}`, "\\times")] : []), atom(`${p}${i}`, texOf(f))])])
const two = (a: ENode, b: ENode) => stack("fw", a, b)

const FACTOR: Beat[] = [
  watch("fa-back", "Factorising is expanding backwards. $2(2x + 5)$ makes $4x + 10$.", S => {
    alone(S); grow(S, brk("a", "2", ["2x", "+5"]), [op("e", "="), atom("r", "4x + 10")], 2.4); look(S, ["eq"]); claws("a", 2)(S)
  }, 5.4),
  watch("fa-hcf", "So start from $4x + 10$. Find the biggest number that goes into every term. $2$ goes into $4x$ and into $10$.", S => {
    alone(S); growDown(S, "w", row(terms("q", ["4x", "+10"])), row([op("e", "="), ...split("p", "2", ["2x", "+5"])]), "= 2 \\times 2x + 2 \\times 5", 1.4); look(S, ["eq"])
  }, 6),
  watch("fa-out", "Write the $2$ once, in front of a bracket. What is left of each term goes inside.", S => {
    alone(S); S.vals.st = 0
    S.eqFn = S2 => two(row(terms("q", ["4x", "+10"])), row([op("e", "="), ...(S2.vals.st ? outside("p", "2", ["2x", "+5"]) : split("p", "2", ["2x", "+5"]))]))
    look(S, ["eq"]); later(S, 1.3, S2 => { S2.vals.st = 1; eqSlow(S2.eq, 1.6, 0.2) })
  }, 5.6),
  watch("fa-check", "Check by multiplying out. $2(2x + 5)$ gives back $4x + 10$.", S => { alone(S); lineOf(...brk("a", "2", ["2x", "+5"]), op("e", "="), atom("r", "4x + 10"))(S); claws("a", 2)(S) }, 5),
  ...inQuestion("(a) Factorise $6a - 9$.", [
    qIntro("x10-intro", S => { keys(S); lineOf(...terms("q", ["6a", "−9"]))(S) }),
    ask("x10-hcf", "What is the biggest number that goes into both $6$ and $9$?", S => { keys(S) }, {
      calc: true, answer: 3, form: (_S, box) => two(row(terms("q", ["6a", "−9"])), row([atom("ql", "\\text{HCF}"), op("qe", "="), box])),
      slips: [{ v: "1", say: "$1$ goes into both, but a bigger number does too." }, { v: "18", say: "That's a number both go into. We want the biggest number that goes into both." }, { v: "6", say: "$6$ doesn't go into $9$." }, { v: "9", say: "$9$ doesn't go into $6$." }],
      walk: [
        { say: "The numbers that go into $6$ are $1, 2, 3$ and $6$.", tex: "1,\\ 2,\\ 3,\\ 6", show: S => { S.eqLit = ["q0"] } },
        { say: "Which of those also goes into $9$?", show: S => { S.eqLit = ["q1"] } },
      ],
    }),
    askAlg("x10-ask", "So $3$ goes in front. Write $6a - 9$ factorised.", S => { keys(S) }, {
      target: "3(2a−3)", vars: ["a"], form: "factorised", mistakes: factorMistakes("3", ["2a", "−3"]),
      form2: (_S, box) => two(row(terms("q", ["6a", "−9"])), row([op("e", "="), box])),
      walk: [
        { say: "Write each term as $3 \\times$ something.", tex: "3 \\times 2a - 3 \\times 3", show: S => { S.eqLit = ["q0", "q1"] } },
        { say: "The $3$ goes in front. What is left goes inside the bracket.", show: S => { S.eqLit = ["e"] } },
      ],
    }),
  ]),
]

// ── 5. Letters as common factors ─────────────────────────────────────────

const LETTERS: Beat[] = [
  watch("fl-intro", "Letters can be common factors too. Write each term as everything multiplied together.", S => {
    alone(S); growDown(S, "w", factors("a", "2x^2", ["2", "x", "x"]), factors("b", "6x", ["2", "3", "x"]), "6x = 2 \\times 3 \\times x", 1.4); look(S, ["eq"])
  }, 5.6),
  watch("fl-common", "$2$ is in both terms, and so is one $x$. So $2x$ goes into both.", S => {
    alone(S); S.eqFn = () => two(factors("a", "2x^2", ["2", "x", "x"]), factors("b", "6x", ["2", "3", "x"])); look(S, ["eq"])
    S.boxes = [{ ids: ["a0"], col: YELLOW, t0: S.time + 0.6 }, { ids: ["b0"], col: YELLOW, t0: S.time + 0.9 }, { ids: ["a1"], col: BLUE, t0: S.time + 1.6 }, { ids: ["b2"], col: BLUE, t0: S.time + 1.9 }]
  }, 6),
  watch("fl-left", "What is left is $x$ from the first term and $3$ from the second. So $2x^2 + 6x = 2x(x + 3)$.", S => {
    alone(S)
    S.eqFn = () => stack("w2", two(factors("a", "2x^2", ["2", "x", "x"]), factors("b", "6x", ["2", "3", "x"])), row([atom("q", "2x^2 + 6x"), op("e", "="), atom("o", "2x", { col: YELLOW }), atom("l", "("), atom("i1", "x", { col: PINK }), op("p", "+"), atom("i2", "3", { col: PINK }), atom("r", ")")]))
    look(S, ["eq"])
    S.boxes = [{ ids: ["a2"], col: PINK, t0: S.time + 0.6 }, { ids: ["b1"], col: PINK, t0: S.time + 0.9 }]
  }, 6.4),
  ...inQuestion("Factorise $3a^2 + 12a$.", [
    qIntro("x11-intro", S => { keys(S); lineOf(...terms("q", ["3a²", "+12a"]))(S) }),
    askAlg("x11-ask", "Your turn. What goes into both terms? Factorise it fully.", S => { keys(S) }, {
      target: "3a(a+4)", vars: ["a"], form: "factorised", mistakes: factorMistakes("3a", ["a", "4"]),
      form2: (_S, box) => two(row(terms("q", ["3a²", "+12a"])), row([op("e", "="), box])),
      walk: [
        { say: "Write each term as its factors.", tex: "3 \\times a \\times a, \\quad 3 \\times 4 \\times a", show: S => { S.eqLit = ["q0", "q1"] } },
        { say: "$3$ and one $a$ are in both. They go in front.", show: S => { S.eqLit = ["e"] } },
      ],
    }),
  ]),
  watch("fl-two", "With two letters, a letter in only one term stays inside. In $6xy + 9x$, $3$ and $x$ are in both, but $y$ is not.", S => {
    alone(S); S.eqFn = () => two(factors("a", "6xy", ["3", "2", "x", "y"]), factors("b", "9x", ["3", "3", "x"])); look(S, ["eq"])
    S.boxes = [{ ids: ["a0"], col: YELLOW, t0: S.time + 0.8 }, { ids: ["b0"], col: YELLOW, t0: S.time + 1.1 }, { ids: ["a2"], col: BLUE, t0: S.time + 1.6 }, { ids: ["b2"], col: BLUE, t0: S.time + 1.9 }, { ids: ["a3"], col: PINK, t0: S.time + 2.6 }]
  }, 6.6),
  watch("fl-two-out", "So $3x$ goes in front, and $6xy + 9x = 3x(2y + 3)$.", S => {
    alone(S)
    S.eqFn = () => stack("w2", two(factors("a", "6xy", ["3", "2", "x", "y"]), factors("b", "9x", ["3", "3", "x"])), row([atom("q", "6xy + 9x"), op("e", "="), atom("o", "3x", { col: YELLOW }), atom("l", "("), atom("i1", "2y"), op("p", "+"), atom("i2", "3"), atom("r", ")")]))
    look(S, ["eq"])
  }, 5.6),
  ...inQuestion("(d) Factorise $12r^2 - 8rs$.", [
    qIntro("x12-intro", S => { keys(S); lineOf(...terms("q", ["12r²", "−8rs"]))(S) }),
    askAlg("x12-hcf", "What goes into both terms? Find the number first, then the letters.", S => { keys(S) }, {
      target: "4r", vars: ["r", "s"], form: "any",
      form2: (_S, box) => two(row(terms("q", ["12r²", "−8rs"])), row([atom("hl", "\\text{common factor}"), op("e", "="), box])),
      mistakes: [
        { p: P("4"), say: "$4$ goes into both. A letter is in both terms as well." },
        { p: P("2r"), say: "A bigger number than $2$ goes into $12$ and $8$." },
        { p: P("2"), say: "A bigger number than $2$ goes into $12$ and $8$, and a letter is in both terms too." },
        { p: P("4rs"), say: "$s$ is only in the second term, so it can't come out." },
        { p: P("4r²"), say: "$8rs$ has only one $r$." },
        { p: P("8r"), say: "$8$ doesn't go into $12$." },
        { p: P("r"), say: "$r$ is right, but a number goes into both terms as well." },
      ],
      notes: () => "Find the biggest number that goes into $12$ and $8$, then the letters in both terms.",
      walk: [
        { say: "The biggest number into $12$ and $8$ is $4$.", tex: "12 = 4 \\times 3, \\quad 8 = 4 \\times 2", show: S => { S.eqLit = ["q0", "q1"] } },
        { say: "$12r^2$ has $r \\times r$, and $8rs$ has $r \\times s$. The letter in both is one $r$.", show: S => { S.eqLit = ["hl"] } },
      ],
    }),
    askAlg("x12-ask", "So $4r$ goes in front. Factorise $12r^2 - 8rs$.", S => { keys(S) }, {
      target: "4r(3r−2s)", vars: ["r", "s"], form: "factorised", mistakes: factorMistakes("4r", ["3r", "−2s"]),
      form2: (_S, box) => two(row(terms("q", ["12r²", "−8rs"])), row([op("e", "="), box])),
      walk: [
        { say: "Divide each term by $4r$.", tex: "12r^2 \\div 4r, \\quad 8rs \\div 4r", show: S => { S.eqLit = ["q0", "q1"] } },
        { say: "$4r$ goes in front. What is left goes inside, with the minus.", show: S => { S.eqLit = ["e"] } },
      ],
    }),
  ]),
  watch("fa-check2", "You can always check by expanding. $4r(3r - 2s)$ gives back $12r^2 - 8rs$.", S => {
    alone(S); S.eqFn = () => row([...brk("a", "4r", ["3r", "−2s"]), op("e", "="), atom("r", "12r^2 - 8rs")]); look(S, ["eq"]); claws("a", 2)(S)
  }, 5.6),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to expand and factorise.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "To expand a bracket, multiply the outside by each term inside. A minus outside goes with the number.",
          "With two brackets, multiply every term by every term, with a grid or arrows. Then collect the like terms.",
          "$(x - 5)^2$ means $(x - 5)(x - 5)$.",
          "To factorise, take out the biggest thing that goes into every term. Check by expanding.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...ONE, ...SIMPLIFY, ...TWO, ...FACTOR, ...LETTERS, ...END]

const PARTS: [string, string][] = [
  ["eb-rows", "One bracket"],
  ["es-plan", "Expand and simplify"],
  ["tb-box", "Two brackets"],
  ["fa-back", "Factorising"],
  ["fl-intro", "Letters as common factors"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
