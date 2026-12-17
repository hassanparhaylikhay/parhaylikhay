/**
 * Expanding and factorising (2.2), on the number board.
 *
 * One bracket: 3(x + 2) is three rows of tiles (three x's and six ones), then
 * the same as a rectangle 3 high and x + 2 long, cut into 3x and 6; on paper,
 * claws from the outside term to each term inside. A minus outside multiplies
 * both terms. Two brackets: the rectangle (x + 3) by (x + 2), its four parts
 * written one at a time, then the grid drawn on paper (sizes do not matter),
 * the like terms in the middle collected. (x − 5)² is (x − 5)(x − 5).
 * Factorising is the rectangle backwards: the parts are known, the side
 * outside is the HCF, the parts divided by it give the inside.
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
import { atom, row, op, type ENode } from "../equation"
import { type Scene, type ABCol, BLUE, YELLOW, PINK, resetBeat, later, atiles, abox, XLEN } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, askAlg, stack, inQuestion, qIntro, withSay, grow } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const texOf = (b: string) => b.replace(/²/g, "^2").replace(/−/g, "-")
/** Terms with their own sign pieces: ids `${p}0`, `${p}s1`, `${p}1` ... */
function terms(p: string, list: string[]): ENode[] {
  const items: ENode[] = []
  list.forEach((t, i) => {
    const neg = t.startsWith("−")
    if (i > 0 || neg) items.push(op(`${p}s${i}`, neg ? "-" : "+"))
    items.push(atom(`${p}${i}`, texOf(t.replace(/^[+−]/, ""))))
  })
  return items
}
/** A bracket with its outside term: ids `${p}o` (outside), `${p}l`, the terms `${p}0`.., `${p}r`. */
const brk = (p: string, outside: string, inside: string[]): ENode[] => [...(outside ? [atom(`${p}o`, texOf(outside))] : []), atom(`${p}l`, "("), ...terms(`${p}t`, inside), atom(`${p}r`, ")")]
/** Claws from a bracket's outside term to each term inside, one after another. */
const claws = (p: string, n: number, at = 0.4) => (S: Scene) => { S.claws = Array.from({ length: n }, (_, i) => ({ from: `${p}o`, to: `${p}t${i}`, col: YELLOW, t0: S.time + at + i * 0.9 })) }
/** A side of the area box for a term: an x part is long (x is not a whole number), a number is its own size. */
const side = (tex: string, o: { ask?: boolean } = {}): ABCol => {
  const letter = /[a-z]/.test(tex)
  const n = Math.abs(Number(tex.replace(/[^\d.]/g, "")) || 1)
  return { tex: texOf(tex), w: letter ? XLEN * (tex.replace(/^[−+]/, "").match(/^\d+/) ? Math.min(2, n) : 1) : Math.max(1, Math.min(5, n)), col: letter ? BLUE : YELLOW, ask: o.ask }
}
const lineOf = (...nodes: ENode[]) => (S: Scene) => { S.eqFn = () => row(nodes); look(S, ["eq"]) }
const lit = (cells: string[]) => (S: Scene) => { if (S.abox) S.abox.lit = cells }
/** Like terms boxed in their colours on the line "c": the x terms blue, the numbers yellow. */
const likeBoxes = (S: Scene) => { S.boxes = [{ ids: ["c0"], col: BLUE, t0: S.time + 0.5 }, { ids: ["cs2", "c2"], col: BLUE, t0: S.time + 0.8 }, { ids: ["cs1", "c1"], col: YELLOW, t0: S.time + 1.2 }, { ids: ["cs3", "c3"], col: YELLOW, t0: S.time + 1.5 }] }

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
    target: "8x−12", vars: ["x"], form: "expanded", form2: (_S, box) => row([...brk("q", "4", ["2x", "−3"]), op("qe", "="), box]),
    slips: [{ v: "8x−3", say: "The $4$ multiplies the $3$ as well." }, { v: "6x−7", say: "Multiply, don't add. It is $4 \\times 2x$." }],
    walk: [
      { say: "$4 \\times 2x$ is the first part.", show: S => { lit(["0-0"])(S); S.claws = [{ from: "qo", to: "qt0", col: YELLOW, t0: S.time }] } },
      { say: "$4 \\times (-3)$ is the second part.", show: S => { lit(["0-1"])(S); S.claws = [{ from: "qo", to: "qt1", col: YELLOW, t0: S.time }] } },
    ],
    then: S => abox(S, [side("2x"), side("−3")], [side("4")], [["8x", "-12"]]),
  }),
  askAlg("eb-a2", "Expand $-2(x - 5)$. The $-2$ multiplies both terms.", S => { keys(S); abox(S, [side("x"), side("−5")], [side("−2")], [[null, null]]) }, {
    target: "−2x+10", vars: ["x"], form: "expanded", form2: (_S, box) => row([...brk("q", "−2", ["x", "−5"]), op("qe", "="), box]),
    slips: [{ v: "−2x−10", say: "$-2 \\times (-5)$ is $+10$. Same signs make a positive." }, { v: "2x+10", say: "$-2 \\times x$ is $-2x$." }],
    walk: [
      { say: "$-2 \\times x$ is the first part.", show: S => { lit(["0-0"])(S); S.claws = [{ from: "qo", to: "qt0", col: YELLOW, t0: S.time }] } },
      { say: "$-2 \\times (-5)$ has the same signs.", show: S => { lit(["0-1"])(S); S.claws = [{ from: "qo", to: "qt1", col: YELLOW, t0: S.time }] } },
    ],
    then: S => abox(S, [side("x"), side("−5")], [side("−2")], [["-2x", "+10"]]),
  }),
  askAlg("eb-a3", "Expand $x(x + 3)$. Now a letter is outside.", S => { keys(S); abox(S, [side("x"), side("3")], [side("x")], [[null, null]]) }, {
    target: "x²+3x", vars: ["x"], form: "expanded", form2: (_S, box) => row([...brk("q", "x", ["x", "+3"]), op("qe", "="), box]),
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
      target: "15x−10", vars: ["x"], form: "expanded", form2: (_S, box) => row([...brk("q", "5", ["3x", "−2"]), op("qe", "="), box]),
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
      target: "6x−9", vars: ["x"], form: "expanded", form2: (_S, box) => stack("w", row(w23()), row([atom("ea", "3(2x - 3)"), op("qe", "="), box])),
      slips: [{ v: "6x−3", say: "The $3$ multiplies the $-3$ as well." }],
      walk: [
        { say: "Multiply the $3$ by the $2x$.", show: S => { lit(["0-0"])(S); S.claws = [{ from: "ao", to: "at0", col: YELLOW, t0: S.time }] } },
        { say: "Then the $3$ by the $-3$.", show: S => { lit(["0-1"])(S); S.claws = [{ from: "ao", to: "at1", col: YELLOW, t0: S.time }] } },
      ],
      then: S => abox(S, [side("2x"), side("−3")], [side("3")], [["6x", "-9"]]),
    }),
    askAlg("x2-b", "Now expand $5(x + 2)$.", S => { keys(S); abox(S, [side("x"), side("2")], [side("5")], [[null, null]]) }, {
      target: "5x+10", vars: ["x"], form: "expanded", form2: (_S, box) => stack("w", row(w23()), row([atom("eb", "5(x + 2)"), op("qe", "="), box])),
      slips: [{ v: "5x+2", say: "The $5$ multiplies the $2$ as well." }],
      walk: [
        { say: "Multiply the $5$ by the $x$.", show: S => { lit(["0-0"])(S); S.claws = [{ from: "bo", to: "bt0", col: YELLOW, t0: S.time }] } },
        { say: "Then the $5$ by the $2$.", show: S => { lit(["0-1"])(S); S.claws = [{ from: "bo", to: "bt1", col: YELLOW, t0: S.time }] } },
      ],
      then: S => abox(S, [side("x"), side("2")], [side("5")], [["5x", "10"]]),
    }),
    askAlg("x2-c", "Now collect the like terms.", S => { keys(S); likeBoxes(S) }, {
      target: "11x+1", vars: ["x"], form2: (_S, box) => stack("w", stack("w0", row(w23()), row([op("e1", "="), ...terms("c", ["6x", "−9", "+5x", "+10"])])), row([op("e2", "="), box])),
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
      target: "−4x+2", vars: ["x"], form: "expanded", form2: (_S, box) => stack("w", row(s22()), row([atom("eb", "-2(2x - 1)"), op("qe", "="), box])),
      slips: [{ v: "−4x−2", say: "$-2 \\times (-1)$ is $+2$. Same signs make a positive." }, { v: "4x−2", say: "$-2 \\times 2x$ is $-4x$." }],
      walk: [
        { say: "$-2 \\times 2x$ first.", show: S => { S.eqLit = ["mn", "bo", "bt0"] } },
        { say: "Then $-2 \\times (-1)$. Same signs make a positive.", show: S => { S.eqLit = ["mn", "bo", "bts1", "bt1"] } },
      ],
    }),
    askAlg("x3-b", "$5(x + 2)$ is $5x + 10$, as before. Now collect the like terms.", S => { keys(S); likeBoxes(S) }, {
      target: "x+12", vars: ["x"], form2: (_S, box) => stack("w", stack("w0", row(s22()), row([op("e1", "="), ...terms("c", ["5x", "+10", "−4x", "+2"])])), row([op("e2", "="), box])),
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
      target: "7x−8", vars: ["x"], form2: (_S, box) => row([...brk("a", "2", ["2x", "+5"]), op("pl", "+"), ...brk("b", "3", ["x", "−6"]), op("qe", "="), box]),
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
      target: "7+5y", vars: ["y"], form2: (_S, box) => row([atom("a0", "16"), op("as1", "+"), atom("a1", "2y"), atom("bo", "-3"), atom("bl", "("), ...terms("bt", ["3", "−y"]), atom("br", ")"), op("qe", "="), box]),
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
    target: "x²+5x+6", vars: ["x"], form: "expanded", lead: "(x + 3)(x + 2)",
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
      target: "x²−x−12", vars: ["x"], form: "expanded", lead: "(x + 3)(x - 4)",
      slips: [{ v: "x²−7x−12", say: "$-4x + 3x$ is $-x$." }, { v: "x²+x−12", say: "$-4x + 3x$ is $-x$, below zero." }, { v: "x²−1x−12", say: "Write $-x$, not $-1x$." }],
      walk: [
        { say: "The middle parts are like terms.", show: lit(["0-1", "1-0"]) },
        { say: "$-4x + 3x$, then the $x^2$ and the $-12$.", tex: "-4x + 3x", show: lit(["0-0", "1-1"]) },
      ],
    }),
  ]),
  ...inQuestion("(b) Expand and simplify.\n$(x + 5)(x - 3)$", [
    qIntro("x7-intro", S => { keys(S); grid(["x", "−3"], ["x", "5"], [[null, null], [null, null]])(S) }),
    askAlg("x7-ask", "Use the grid, then add the parts.", S => { keys(S); grid(["x", "−3"], ["x", "5"], [[null, null], [null, null]])(S) }, {
      target: "x²+2x−15", vars: ["x"], form: "expanded", lead: "(x + 5)(x - 3)",
      slips: [{ v: "x²+8x−15", say: "$-3x + 5x$ is $+2x$." }, { v: "x²−15", say: "Don't forget the middle parts." }],
      walk: [
        { say: "The four parts are $x^2$, $-3x$, $5x$ and $-15$.", show: S => grid(["x", "−3"], ["x", "5"], [["x^2", "-3x"], ["5x", "-15"]])(S) },
        { say: "Collect the middle parts.", show: lit(["0-1", "1-0"]) },
      ],
    }),
  ]),
  watch("sq-mean", "$(x - 5)^2$ means $(x - 5)(x - 5)$. It is not just $x^2 - 25$.", S => { alone(S); grid(["x", "−5"], ["x", "−5"], [[null, null], [null, null]])(S); lineOf(atom("q", "(x - 5)^2 = (x - 5)(x - 5)"))(S) }, 6),
  ...inQuestion("(b) Expand and simplify $(x - 5)^2$.", [
    qIntro("x8-intro", S => { keys(S); grid(["x", "−5"], ["x", "−5"], [[null, null], [null, null]])(S) }),
    askAlg("x8-ask", "Use the grid for $(x - 5)(x - 5)$.", S => { keys(S); grid(["x", "−5"], ["x", "−5"], [[null, null], [null, null]])(S) }, {
      target: "x²−10x+25", vars: ["x"], form: "expanded", lead: "(x - 5)^2",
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
      target: "2x²−11x−21", vars: ["x"], form: "expanded", lead: "(2x + 3)(x - 7)",
      slips: [{ v: "2x²−17x−21", say: "$-14x + 3x$ is $-11x$." }, { v: "2x²+11x−21", say: "$-14x + 3x$ is below zero." }],
      walk: [
        { say: "The four parts are $2x^2$, $-14x$, $3x$ and $-21$.", show: S => grid(["x", "−7"], ["2x", "3"], [["2x^2", "-14x"], ["3x", "-21"]])(S) },
        { say: "Collect the middle parts.", show: lit(["0-1", "1-0"]) },
      ],
    }),
  ]),
]

// ── 4. Factorising ───────────────────────────────────────────────────────

const back = (o: { row?: string; cols?: [string, string] } = {}) => (S: Scene) =>
  abox(S, o.cols ? [side(o.cols[0]), side(o.cols[1])] : [{ tex: "?", w: XLEN * 0.9, col: PINK, ask: true }, { tex: "?", w: 2.5, col: PINK, ask: true }], [o.row ? side(o.row) : { tex: "?", w: 2, col: PINK, ask: true }], [["4x", "10"]])

const FACTOR: Beat[] = [
  watch("fa-back", "Factorising is expanding backwards. We know the parts, and find the sides.", S => { alone(S); back()(S); lineOf(atom("q", "4x + 10"))(S) }, 5.6),
  watch("fa-hcf", "The side outside is the biggest thing that goes into both parts. Here that's $2$.", S => { alone(S); back({ row: "2" })(S); lineOf(atom("q", "4x + 10"))(S) }, 5.6),
  watch("fa-in", "Divide each part by it. $4x \\div 2 = 2x$ and $10 \\div 2 = 5$.", S => { alone(S); back({ row: "2", cols: ["2x", "5"] })(S); lineOf(atom("q", "4x + 10"), op("e", "="), atom("r", "2(2x + 5)"))(S) }, 6),
  ...inQuestion("(a) Factorise $6a - 9$.", [
    qIntro("x10-intro", S => { keys(S); abox(S, [{ tex: "?", w: XLEN * 0.9, col: PINK, ask: true }, { tex: "?", w: 3, col: PINK, ask: true }], [{ tex: "?", w: 2, col: PINK, ask: true }], [["6a", "-9"]]) }),
    ask("x10-hcf", "What is the biggest number that goes into both $6$ and $9$?", S => { keys(S); abox(S, [{ tex: "?", w: XLEN * 0.9, col: PINK, ask: true }, { tex: "?", w: 3, col: PINK, ask: true }], [{ tex: "?", w: 2, col: PINK, ask: true }], [["6a", "-9"]]) }, {
      calc: true, answer: 3, form: (_S, box) => row([atom("ql", "\\text{HCF}"), op("qe", "="), box]),
      slips: [{ v: "1", say: "$1$ goes into both, but a bigger number does too." }, { v: "18", say: "That's a number both go into. We want the biggest that goes into both." }],
      walk: [
        { say: "The numbers that go into $6$ are $1, 2, 3$ and $6$.", tex: "1,\\ 2,\\ 3,\\ 6", show: lit(["0-0"]) },
        { say: "Which of those also goes into $9$?", show: lit(["0-1"]) },
      ],
      then: S => abox(S, [{ tex: "?", w: XLEN * 0.9, col: PINK, ask: true }, { tex: "?", w: 3, col: PINK, ask: true }], [side("3")], [["6a", "-9"]]),
    }),
    askAlg("x10-ask", "Divide each part by $3$. Write $6a - 9$ factorised.", S => { keys(S); abox(S, [{ tex: "?", w: XLEN * 0.9, col: PINK, ask: true }, { tex: "?", w: 3, col: PINK, ask: true }], [side("3")], [["6a", "-9"]]) }, {
      target: "3(2a−3)", vars: ["a"], form: "factorised", lead: "6a - 9",
      slips: [{ v: "3(2a−9)", say: "Divide the $9$ by $3$ as well." }, { v: "3(6a−9)", say: "Divide each part by $3$." }],
      walk: [
        { say: "$6a \\div 3$ is the first part inside.", show: lit(["0-0"]) },
        { say: "$-9 \\div 3$ is the second part inside.", show: lit(["0-1"]) },
      ],
    }),
  ]),
  ...inQuestion("Factorise $3a^2 + 12a$.", [
    qIntro("x11-intro", S => { keys(S); abox(S, [{ tex: "?", w: XLEN, col: PINK, ask: true }, { tex: "?", w: 3, col: PINK, ask: true }], [{ tex: "?", w: 2.4, col: PINK, ask: true }], [["3a^2", "12a"]]) }),
    watch("x11-both", "This time, $a$ goes into both parts as well as $3$.", S => { keys(S); abox(S, [{ tex: "?", w: XLEN, col: PINK, ask: true }, { tex: "?", w: 3, col: PINK, ask: true }], [{ tex: "?", w: 2.4, col: PINK, ask: true }], [["3a^2", "12a"]]) }, 5),
    askAlg("x11-ask", "Factorise it fully.", S => { keys(S); abox(S, [{ tex: "?", w: XLEN, col: PINK, ask: true }, { tex: "?", w: 3, col: PINK, ask: true }], [{ tex: "?", w: 2.4, col: PINK, ask: true }], [["3a^2", "12a"]]) }, {
      target: "3a(a+4)", vars: ["a"], form: "factorised", lead: "3a^2 + 12a",
      slips: [{ v: "3a(a+12)", say: "$12a \\div 3a$ is $4$." }],
      walk: [
        { say: "$3$ goes into $3$ and $12$. $a$ goes into $a^2$ and $a$. So $3a$ goes outside.", show: S => abox(S, [{ tex: "?", w: XLEN, col: PINK, ask: true }, { tex: "?", w: 3, col: PINK, ask: true }], [side("3a")], [["3a^2", "12a"]]) },
        { say: "Divide each part by $3a$.", tex: "3a^2 \\div 3a, \\quad 12a \\div 3a", show: lit(["0-0", "0-1"]) },
      ],
    }),
  ]),
  ...inQuestion("(d) Factorise $12r^2 - 8rs$.", [
    qIntro("x12-intro", S => { keys(S); abox(S, [{ tex: "?", w: XLEN, col: PINK, ask: true }, { tex: "?", w: XLEN, col: PINK, ask: true }], [{ tex: "?", w: 2.4, col: PINK, ask: true }], [["12r^2", "-8rs"]]) }),
    askAlg("x12-ask", "Find what goes into both parts, numbers and letters. Factorise fully.", S => { keys(S); abox(S, [{ tex: "?", w: XLEN, col: PINK, ask: true }, { tex: "?", w: XLEN, col: PINK, ask: true }], [{ tex: "?", w: 2.4, col: PINK, ask: true }], [["12r^2", "-8rs"]]) }, {
      target: "4r(3r−2s)", vars: ["r", "s"], form: "factorised", lead: "12r^2 - 8rs",
      walk: [
        { say: "The biggest number into $12$ and $8$ is $4$. The letter in both is $r$.", show: S => abox(S, [{ tex: "?", w: XLEN, col: PINK, ask: true }, { tex: "?", w: XLEN, col: PINK, ask: true }], [side("4r")], [["12r^2", "-8rs"]]) },
        { say: "Divide each part by $4r$.", show: lit(["0-0", "0-1"]) },
      ],
    }),
  ]),
  watch("fa-check", "You can always check by expanding. $4r(3r - 2s)$ gives back $12r^2 - 8rs$.", S => {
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
          "With two brackets, use a grid. Then collect the like terms in the middle.",
          "$(x - 5)^2$ means $(x - 5)(x - 5)$.",
          "To factorise, take out the biggest thing that goes into every term. Check by expanding.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...ONE, ...SIMPLIFY, ...TWO, ...FACTOR, ...END]

const PARTS: [string, string][] = [
  ["eb-rows", "One bracket"],
  ["es-plan", "Expand and simplify"],
  ["tb-box", "Two brackets"],
  ["fa-back", "Factorising"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
