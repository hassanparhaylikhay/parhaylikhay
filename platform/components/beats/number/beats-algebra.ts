/**
 * Algebra basics (2.1, and collecting like terms from 2.2), on the number
 * board with algebra tiles.
 *
 * A letter stands for a number: x is a blue bar whose length we do not know
 * yet; 3x is three bars, x + 3 a bar and three small squares, x² a square of
 * side x (when x = 3, 2x is 6 but x² is 9). Substitution fills each bar with
 * its number of unit squares, then the paper way: the number flies in where
 * the letter was (a negative one in brackets). Like terms are tiles of one
 * kind: they slide together; a sign belongs to the term after it; an x and a
 * −x meet and vanish; a square is never a bar. Exam questions are done the
 * paper way: tap the like terms, then type the answer.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * w22_22 Q8(d)(i) r = 43; w21_11 Q5 4a; s21_11 Q8(a) 4x + 23; s24_11 Q6(a)
 * 5r + 10s; w24_11 Q5(a) −3a + b; w23_21 Q7(a) 5a − 3b.
 *
 * Colours: x blue, y pink, numbers yellow; a hollow tile is negative; green
 * only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, eqSlow, type ENode } from "../equation"
import { type Scene, type ATile, BLUE, PINK, YELLOW, XLEN, YLEN, resetBeat, say, later, atiles, tileRun, abox } from "./scene"
import { type Beat, look, watch, room, ask, askAlg, stack, inQuestion, qIntro, withSay, tapTiles, grow, growDown } from "./kit"
import { likeMistakes } from "./poly"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const texOf = (b: string) => b.replace(/²/g, "^2").replace(/−/g, "-")
/** A line of terms, each with its own sign piece: ids `${p}0`, `${p}s1`, `${p}1` ... */
function termsRow(p: string, list: string[], o: { cols?: Record<number, string>; tail?: ENode[] } = {}): ENode {
  const items: ENode[] = []
  list.forEach((t, i) => {
    const neg = t.startsWith("−")
    const body = t.replace(/^[+−]/, "")
    if (i > 0 || neg) items.push(op(`${p}s${i}`, neg ? "-" : "+"))
    items.push(atom(`${p}${i}`, texOf(body), { col: o.cols?.[i] }))
  })
  return row([...items, ...(o.tail ?? [])])
}
const line = (tex: string) => (S: Scene) => { S.eqFn = () => row([atom("l0", tex)]); look(S, ["eq"]) }
type T = Omit<ATile, "t0"> & { at?: number }
/** Tiles for a list of terms (2x, +3, −y ...) in the written order, one group per term. */
function tilesOf(list: string[], o: { regroup?: boolean; lit?: string; at?: number; fill?: Record<string, number> } = {}): T[] {
  const out: T[] = []
  const count: Record<string, number> = {}
  // x (or the first letter) is blue; y (or the second letter) is pink
  const letters = [...new Set(list.map(t => /[a-z]/.exec(t)?.[0]).filter((v): v is string => !!v))]
  list.forEach((t, gi) => {
    const neg = t.startsWith("−")
    const body = t.replace(/^[+−]/, "")
    const m = /^(\d*)([a-z]?)(²?)$/.exec(body)!
    const pink = m[2] === "y" || (m[2] !== "x" && m[2] !== "" && letters.indexOf(m[2]) === 1)
    const k: ATile["k"] = m[3] ? "x2" : !m[2] ? "1" : pink ? "y" : "x"
    const v = m[2] && m[2] !== "x" && m[2] !== "y" ? m[2] : undefined
    const n = m[2] ? (m[1] ? Number(m[1]) : 1) : Number(m[1])
    const kind = `${k}${neg ? "n" : "p"}`
    for (let i = 0; i < n; i++) {
      const c = (count[kind] = (count[kind] ?? 0) + 1)
      out.push({ id: `${kind}${c}`, k, v, neg, g: o.regroup ? k : `g${gi}`, lit: o.lit === k, at: o.at, fill: m[2] ? o.fill?.[m[2]] : undefined })
    }
  })
  return out
}
/** Tap every term of one kind in the working (with its sign): each gets a box in its colour. */
function tapTerms(id: string, text: string, board0: (S: Scene) => void, o: { p: string; n: number; right: number[]; col: string; wrong: string }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const all = Array.from({ length: o.n }, (_, i) => [`${o.p}${i}`, `${o.p}s${i}`]).flat()
      S.atomTaps = all
      S.atomWant = o.right.map(i => `${o.p}${i}`)
      S.vals.tapped = 0
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("tapped")) return
        const i = Number(aid.replace(o.p, "").replace("s", ""))
        if (!o.right.includes(i)) { say(S2, o.wrong, "wrong", 4.4); return }
        if (S2.boxes.some(b => b.ids.includes(`${o.p}${i}`))) return
        S2.boxes = [...S2.boxes, { ids: [...(i > 0 || S2.eq.atoms[`${o.p}s${i}`] ? [`${o.p}s${i}`] : []), `${o.p}${i}`], col: o.col, t0: S2.time }]
        S2.atomWant = o.right.filter(r => !S2.boxes.some(b => b.ids.includes(`${o.p}${r}`))).map(r => `${o.p}${r}`)
        S2.note = null
        if (!S2.atomWant.length) { S2.got.add("tapped"); S2.atomTaps = null; S2.flashGood = 1; S2.touched = "eq" }
        else say(S2, "That's one. Are there more?", "calm", 600)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: 2600,
  }
}

// ── 1. Letters for numbers ───────────────────────────────────────────────

const LETTERS: Beat[] = [
  watch("lb-letter", "In algebra, a letter stands for a number.", S => { alone(S); atiles(S, [{ id: "x1", k: "x" }]) }, 4.4),
  {
    id: "lb-any", say: "We may not know the number yet. $x$ could be $3$, or $5$, or any number.",
    enter: S => {
      alone(S); atiles(S, [{ id: "x1", k: "x" }]); look(S)
      later(S, 1.4, S2 => { const t = S2.atiles?.tiles[0]; if (t) t.fill = 3 })
      later(S, 3.4, S2 => { const t = S2.atiles?.tiles[0]; if (t) t.fill = 5 })
      later(S, 5.4, S2 => { const t = S2.atiles?.tiles[0]; if (t) t.fill = undefined })
    },
    cta: "", ctaAfter: 6.8,
  },
  watch("lb-3x", "$3x$ means three lots of $x$, so $x + x + x$.", S => {
    alone(S); atiles(S, tileRun("x", "x", 3, { g: "x", at: 0.3, step: 0.5 }).map((t, i) => ({ ...t, id: `x${i + 1}` })))
    S.eqFn = () => row([atom("a0", "x + x + x"), op("ae", "="), atom("a1", "3x")]); look(S, ["eq"])
  }, 5.4),
  watch("lb-first", "We write $3x$, with the number in front and no $\\times$ sign.", S => {
    alone(S); atiles(S, tileRun("x", "x", 3, { g: "x" }).map((t, i) => ({ ...t, id: `x${i + 1}` })))
    S.eqFn = () => row([atom("a0", "3 \\times x"), op("ae", "="), atom("a1", "3x")]); look(S, ["eq"])
  }, 5),
  watch("lb-plus", "$x + 3$ means $x$, and $3$ more.", S => {
    alone(S); atiles(S, [{ id: "x1", k: "x", g: "x" }, ...tileRun("u", "1", 3, { g: "1", at: 0.4, step: 0.3 })]); line("x + 3")(S)
  }, 4.8),
  watch("lb-sq", "$x^2$ means $x \\times x$. Think of a square whose sides are both $x$ long.", S => {
    alone(S); atiles(S, [{ id: "q1", k: "x2" }]); line("x^2 = x \\times x")(S)
  }, 5.6),
  tapTiles("lb-pick", "Which of these is $2x$? Tap it.", S => {
    alone(S); atiles(S, [{ id: "x1", k: "x", g: "a" }, { id: "x2", k: "x", g: "a" }, { id: "q1", k: "x2", g: "b" }])
  }, {
    right: ["x1", "x2"],
    notes: { q1: "That's $x^2$, $x$ times $x$. $2x$ is two lots of $x$." },
  }),
  {
    id: "lb-vs", say: "Say $x = 3$. Then $2x$ is $6$, but $x^2$ is $9$.",
    enter: S => {
      alone(S); atiles(S, [{ id: "x1", k: "x", g: "a" }, { id: "x2", k: "x", g: "a" }, { id: "q1", k: "x2", g: "b" }]); look(S)
      later(S, 1, S2 => { for (const t of S2.atiles?.tiles ?? []) t.fill = 3 })
    },
    cta: "", ctaAfter: 5.6,
  },
  watch("lb-xy", "$xy$ means $x \\times y$. Think of a rectangle $x$ long and $y$ high.", S => {
    alone(S); abox(S, [{ tex: "x", w: XLEN, col: BLUE }], [{ tex: "y", w: YLEN, col: PINK }], [[null]])
    line("xy = x \\times y")(S)
    later(S, 1.4, S2 => { if (S2.abox) { S2.abox.cells = [["xy"]]; S2.abox.lit = ["0-0"] } })
  }, 5.6),
  watch("lb-half", "$\\frac{x}{2}$ means $x \\div 2$, half of $x$.", S => {
    // an x bar cut into two equal halves
    alone(S); const h = { tex: "\\frac{x}{2}", w: XLEN / 2, col: BLUE }
    abox(S, [h, h], [{ tex: "", w: 1, col: BLUE }], [[null, null]], { lit: ["0-0"] }); line("\\frac{x}{2} = x \\div 2")(S)
  }, 5),
  {
    id: "lb-card", say: "These are the ways letters are written.",
    enter: S => { alone(S); S.card = { numbered: true, lit: null, lines: ["$3x$ means $3 \\times x$.", "$xy$ means $x \\times y$.", "$x^2$ means $x \\times x$.", "$\\frac{x}{2}$ means $x \\div 2$."] }; look(S) },
    cta: "", ctaAfter: 6,
  },
]

// ── 2. Substitution ──────────────────────────────────────────────────────

const threeX2 = (o: { fill?: number; lit?: "x" | "1" } = {}) => (S: Scene) =>
  atiles(S, [...tileRun("x", "x", 3, { g: "x", fill: o.fill, lit: o.lit === "x" }), ...tileRun("u", "1", 2, { g: "1", lit: o.lit === "1" })])
/** A substitution written on paper: the expression, then each number flying in where its letter was. */
function subst(lead: string, before: ENode[], after: (S: Scene) => ENode[]) {
  return (S: Scene) => {
    S.vals.st = 0
    S.eqFn = S2 => ((S2.vals.st ?? 0) === 0 ? row([atom("sl", lead), op("se", "="), ...before]) : row([atom("sl", lead), op("se", "="), ...after(S2)]))
    later(S, 1.3, S2 => { S2.vals.st = 1; eqSlow(S2.eq, 1.6, 0.3) })
  }
}
const num = (id: string, tex: string, col = YELLOW) => atom(id, tex, { col })

const SUBST: Beat[] = [
  watch("sb-fill", "When $x = 4$, every $x$ is worth $4$.", S => {
    alone(S); threeX2()(S); line("x = 4")(S)
    later(S, 1, S2 => { for (const t of S2.atiles?.tiles ?? []) if (t.k === "x") t.fill = 4 })
  }, 5.6),
  ask("sb-count", "So what is $3x + 2$ when $x = 4$?", S => { keys(S); threeX2({ fill: 4 })(S) }, {
    calc: true, answer: 14, form: (_S, box) => row([atom("ql", "3x + 2"), op("qe", "="), box]),
    slips: [{ v: "12", say: "Count the $2$ small squares too." }, { v: "36", say: "$3x$ is $3 \\times 4$, not $34$." }],
    walk: [
      { say: "The three bars hold $4$ each.", show: threeX2({ fill: 4, lit: "x" }) },
      { say: "Then add the $2$ small squares.", show: threeX2({ fill: 4, lit: "1" }) },
    ],
  }),
  watch("sb-paper", "On paper, write the $4$ where the $x$ was. A $\\times$ sign goes back in.", S => {
    alone(S)
    subst("3x + 2", [atom("c3", "3"), atom("vx", "x"), op("p", "+"), atom("k2", "2")], () => [atom("c3", "3"), op("tm", "\\times"), num("n4", "4"), op("p", "+"), atom("k2", "2"), op("e2", "="), atom("r", "14")])(S)
    look(S, ["eq"])
  }, 6),
  ask("sb-two", "Work out $5a - 2b$ when $a = 3$ and $b = 2$.", S => {
    keys(S); atiles(S, tilesOf(["5a", "−2b"]))
    // each a fills with 3, then each b with 2
    later(S, 0.9, S2 => { for (const t of S2.atiles?.tiles ?? []) if (t.v === "a") t.fill = 3 })
    later(S, 1.7, S2 => { for (const t of S2.atiles?.tiles ?? []) if (t.v === "b") t.fill = 2 })
  }, {
    calc: true, answer: 11, form: (_S, box) => row([atom("ql", "5a - 2b"), op("qe", "="), box]),
    slips: [{ v: "21", say: "$5a - 2b$ takes away. It is $15 - 4$." }, { v: "49", say: "$5a$ is $5 \\times 3$, not $53$." }],
    walk: [
      { say: "The five $a$ bars hold $3$ each. That is $5 \\times 3$.", tex: "5 \\times 3", show: S => { atiles(S, tilesOf(["5a", "−2b"], { fill: { a: 3, b: 2 } })); for (const t of S.atiles!.tiles) t.lit = t.v === "a" } },
      { say: "The two dashed $b$ bars are taken away, $2 \\times 2$.", tex: "5 \\times 3 - 2 \\times 2", show: S => { atiles(S, tilesOf(["5a", "−2b"], { fill: { a: 3, b: 2 } })); for (const t of S.atiles!.tiles) t.lit = t.v === "b" } },
    ],
  }),
  watch("sb-neg", "A negative number goes in brackets. When $x = -3$, $2x + 7$ is $2 \\times (-3) + 7$.", S => {
    alone(S)
    subst("2x + 7", [atom("c2", "2"), atom("vx", "x"), op("p", "+"), atom("k7", "7")], () => [atom("c2", "2"), op("tm", "\\times"), num("n3", "(-3)"), op("p", "+"), atom("k7", "7")])(S)
    look(S, ["eq"])
  }, 6.4),
  ask("sb-negask", "So what is $2x + 7$ when $x = -3$?", S => { keys(S) }, {
    calc: true, neg: true, answer: 1, form: (_S, box) => row([atom("ql", "2 \\times (-3) + 7"), op("qe", "="), box]),
    slips: [{ v: "13", say: "$2 \\times (-3)$ is $-6$, not $6$." }, { v: "−13", say: "$-6 + 7$ goes up past zero." }, { v: "−1", say: "$-6 + 7$ is $1$ above zero." }],
    walk: [
      { say: "Multiply first. Different signs make a negative.", tex: "2 \\times (-3) = -6", show: S => { S.eqLit = ["ql"] } },
      { say: "Then add $7$ to that.", show: S => { S.eqLit = ["qe"] } },
    ],
  }),
  ask("sb-sq", "Work out $x^2$ when $x = -3$.", S => { keys(S) }, {
    calc: true, neg: true, answer: 9, form: (_S, box) => row([atom("ql", "(-3)^2"), op("qe", "="), box]),
    slips: [{ v: "−9", say: "$(-3) \\times (-3)$. Two negatives make a positive." }, { v: "−6", say: "Squaring means times itself, not times $2$." }, { v: "6", say: "Squaring means times itself, not times $2$." }],
    walk: [
      { say: "$x^2$ means $x \\times x$.", tex: "(-3) \\times (-3)", show: S => { S.eqLit = ["ql"] } },
      { say: "Same signs make a positive.", show: S => { S.eqLit = ["qe"] } },
    ],
  }),
  ask("sb-2sq", "Now $2x^2$ when $x = 3$.", S => { keys(S); atiles(S, [{ id: "q1", k: "x2", g: "a", fill: 3 }, { id: "q2", k: "x2", g: "a", fill: 3 }]) }, {
    calc: true, neg: true, answer: 18, form: (_S, box) => row([atom("ql", "2x^2"), op("qe", "="), box]),
    slips: [{ v: "36", say: "The power comes first. $3^2 = 9$, then $\\times 2$." }, { v: "12", say: "$x^2$ is $3 \\times 3$, not $3 \\times 2$." }],
    walk: [
      { say: "The power comes first. Each square is $3 \\times 3$.", show: S => { for (const t of S.atiles?.tiles ?? []) t.lit = t.id === "q1" } },
      { say: "$2x^2$ is two of those squares.", show: S => { for (const t of S.atiles?.tiles ?? []) t.lit = true } },
    ],
  }),
]

const Q_W22 = "(d) $r = 4p - 3t$\n(i) Find the value of $r$ when $p = 7$ and $t = -5$."
const SUBST_X: Beat[] = [
  ...inQuestion(Q_W22, [
    qIntro("xr-intro", S => { keys(S); S.eqFn = () => row([atom("sl", "r"), op("se", "="), atom("c4", "4"), atom("vp", "p"), op("m", "-"), atom("c3", "3"), atom("vt", "t")]); look(S, ["eq"]) }),
    watch("xr-put", "Put $7$ where $p$ is, and $(-5)$ where $t$ is.", S => {
      keys(S)
      subst("r", [atom("c4", "4"), atom("vp", "p"), op("m", "-"), atom("c3", "3"), atom("vt", "t")], () => [atom("c4", "4"), op("tm", "\\times"), num("p7", "7"), op("m", "-"), atom("c3", "3"), op("tm2", "\\times"), num("t5", "(-5)")])(S)
      look(S, ["eq"])
    }, 5.6),
    ask("xr-ask", "What is $r$?", S => { keys(S) }, {
      calc: true, neg: true, answer: 43,
      form: (_S, box) => stack("w", row([atom("sl", "r"), op("se", "="), atom("c4", "4"), op("tm", "\\times"), num("p7", "7"), op("m", "-"), atom("c3", "3"), op("tm2", "\\times"), num("t5", "(-5)")]), row([atom("rl", "r"), op("re", "="), box])),
      slips: [{ v: "13", say: "$3 \\times (-5)$ is $-15$. Taking away $-15$ adds $15$." }, { v: "−43", say: "$28$ take away $-15$ goes up, to more than $28$." }],
      walk: [
        { say: "Multiply first. $4 \\times 7$ is $28$.", show: S => { S.eqLit = ["c4", "tm", "p7"] } },
        { say: "And $3 \\times (-5)$ is $-15$. Taking it away adds $15$.", tex: "28 - (-15)", show: S => { S.eqLit = ["c3", "tm2", "t5"] } },
      ],
    }),
  ]),
]

// ── 3. Like terms ────────────────────────────────────────────────────────

const LIKE: Beat[] = [
  watch("lt-terms", "$2x + 3y + 5$ has three *terms*. They are $2x$, $3y$ and $5$.", S => {
    alone(S); atiles(S, tilesOf(["2x", "+3y", "+5"]))
    S.eqFn = () => termsRow("t", ["2x", "+3y", "+5"]); S.boxes = [{ ids: ["t0"], col: BLUE, t0: S.time + 0.6 }, { ids: ["ts1", "t1"], col: PINK, t0: S.time + 1.2 }, { ids: ["ts2", "t2"], col: YELLOW, t0: S.time + 1.8 }]; look(S, ["eq"])
  }, 6),
  watch("lt-like", "Terms with the same letter are *like terms*. Only like terms can be put together.", S => {
    alone(S); atiles(S, tilesOf(["2x", "+3y", "+5"]))
    S.eqFn = () => termsRow("t", ["2x", "+3y", "+5"]); look(S, ["eq"])
  }, 5.4),
  watch("lt-mix", "Here is $2x + 3 + 4x + 1$.", S => {
    alone(S); atiles(S, tilesOf(["2x", "+3", "+4x", "+1"])); S.eqFn = () => termsRow("t", ["2x", "+3", "+4x", "+1"]); look(S, ["eq"])
  }, 4.4),
  watch("lt-slide", "The $x$ tiles go together, and so do the numbers. That makes $6x + 4$.", S => {
    alone(S); atiles(S, tilesOf(["2x", "+3", "+4x", "+1"]))
    growDown(S, "w", termsRow("t", ["2x", "+3", "+4x", "+1"]), row([op("e1", "="), atom("r", "6x + 4")]), "= 6x + 4", 2.9); look(S, ["eq"])
    later(S, 1, S2 => { atiles(S2, tilesOf(["2x", "+3", "+4x", "+1"], { regroup: true })); S2.atiles!.tiles.sort((a, b) => (a.k === b.k ? 0 : a.k === "x" ? -1 : 1)) })
  }, 6.4),
  askAlg("lt-ask1", "Simplify $3x + 5 + 2x + 1$.", S => { keys(S); atiles(S, tilesOf(["3x", "+5", "+2x", "+1"])) }, {
    target: "5x+6", vars: ["x"], mistakes: likeMistakes(["3x", "5", "2x", "1"]), lead: "3x + 5 + 2x + 1",
    slips: [{ v: "11x", say: "The numbers have no $x$. Keep them apart from the $x$ terms." }, { v: "6x+5", say: "There are $3x$ and $2x$, so $5x$." }],
    walk: [
      { say: "The $x$ terms are $3x$ and $2x$.", show: S => { for (const t of S.atiles?.tiles ?? []) t.lit = t.k === "x" } },
      { say: "The numbers are $5$ and $1$.", show: S => { for (const t of S.atiles?.tiles ?? []) t.lit = t.k === "1" } },
    ],
    then: S => { atiles(S, tilesOf(["3x", "+5", "+2x", "+1"], { regroup: true })); S.atiles!.tiles.sort((a, b) => (a.k === b.k ? 0 : a.k === "x" ? -1 : 1)) },
  }),
  watch("lt-sign", "A sign belongs to the term after it. In $5x - 2x$, the $-$ goes with the $2x$.", S => {
    alone(S); atiles(S, tilesOf(["5x", "−2x"]))
    S.eqFn = () => termsRow("t", ["5x", "−2x"]); S.boxes = [{ ids: ["ts1", "t1"], col: BLUE, t0: S.time + 0.8 }]; look(S, ["eq"])
  }, 5.8),
  {
    id: "lt-cancel", say: "An $x$ and a $-x$ cancel each other out. That leaves $3x$.",
    enter: S => {
      alone(S); atiles(S, tilesOf(["5x", "−2x"]))
      grow(S, (termsRow("t", ["5x", "−2x"]) as { items: ENode[] }).items, [op("e1", "="), atom("r", "3x")], 4.6); look(S, ["eq"])
      // the hollow bar next to the solid ones meets its neighbour and both go; then the next pair, through the gap
      const pair = (a: string, b: string) => (S2: Scene) => { for (const t of S2.atiles?.tiles ?? []) { if (t.id === a) t.meet = { at: b, t0: S2.time }; if (t.id === b) t.meet = { at: a, t0: S2.time } } }
      later(S, 1, pair("xp5", "xn1"))
      later(S, 2.5, pair("xp4", "xn2"))
      // what is left closes up in the middle
      later(S, 4, S2 => atiles(S2, tilesOf(["3x"])))
    },
    cta: "", ctaAfter: 6.2,
  },
  askAlg("lt-ask2", "Simplify $7y - 3y + 2$.", S => { keys(S); atiles(S, tilesOf(["7y", "−3y", "+2"])) }, {
    target: "4y+2", vars: ["y"], mistakes: likeMistakes(["7y", "−3y", "2"]), lead: "7y - 3y + 2",
    slips: [{ v: "10y+2", say: "The $-$ goes with the $3y$. It takes $3y$ away." }, { v: "6y", say: "The $2$ has no $y$, so it stays on its own." }],
    walk: [
      { say: "$7y$ and $-3y$ are like terms.", show: S => { for (const t of S.atiles?.tiles ?? []) t.lit = t.k === "y" } },
      { say: "The $2$ has no letter, so it stays as it is.", show: S => { for (const t of S.atiles?.tiles ?? []) t.lit = t.k === "1" } },
    ],
  }),
  watch("lt-unlike", "$x^2$ and $x$ are not like terms. A square is not a bar.", S => {
    alone(S); atiles(S, tilesOf(["3x²", "+2x", "+x²"]))
    growDown(S, "w", termsRow("t", ["3x²", "+2x", "+x²"]), row([op("e1", "="), atom("r", "4x^2 + 2x")]), "= 4x^2 + 2x", 3.1); look(S, ["eq"])
    later(S, 1.4, S2 => { atiles(S2, tilesOf(["3x²", "+2x", "+x²"], { regroup: true })); S2.atiles!.tiles.sort((a, b) => (a.k === b.k ? 0 : a.k === "x2" ? -1 : 1)) })
  }, 6.4),
]

const LIKE_X: Beat[] = [
  ...inQuestion("Simplify $3a - a + 2a$.", [
    qIntro("x1-intro", S => { keys(S); S.eqFn = () => termsRow("t", ["3a", "−a", "+2a"]); look(S, ["eq"]) }),
    askAlg("x1-ask", "Simplify $3a - a + 2a$. A single $a$ means $1a$.", S => { keys(S) }, {
      target: "4a", vars: ["a"], mistakes: likeMistakes(["3a", "−a", "2a"]), lead: "3a - a + 2a",
      slips: [{ v: "6a", say: "The $-a$ takes one $a$ away." }, { v: "5a", say: "Add $3a$ and $2a$, then take one $a$ away." }],
      walk: [
        { say: "$-a$ is the same as $-1a$.", show: S => { S.eqLit = ["ql"] } },
        { say: "So it is $3 - 1 + 2$ lots of $a$.", tex: "3 - 1 + 2", show: S => { S.eqLit = ["qe"] } },
      ],
    }),
  ]),
  ...inQuestion("(a) Simplify $6x + 15 - 2x + 8$.", [
    qIntro("x2-intro", S => { keys(S); S.eqFn = () => termsRow("t", ["6x", "+15", "−2x", "+8"]); look(S, ["eq"]) }),
    tapTerms("x2-tapx", "Tap the $x$ terms, with their signs.", S => { keys(S); S.eqFn = () => termsRow("t", ["6x", "+15", "−2x", "+8"]) }, { p: "t", n: 4, right: [0, 2], col: BLUE, wrong: "That's a number. Tap the terms with $x$ in them." }),
    askAlg("x2-ask", "The rest are numbers. Now simplify it.", S => {
      keys(S); S.eqFn = () => termsRow("t", ["6x", "+15", "−2x", "+8"])
      S.boxes = [{ ids: ["t0"], col: BLUE, t0: -9 }, { ids: ["ts2", "t2"], col: BLUE, t0: -9 }, { ids: ["ts1", "t1"], col: YELLOW, t0: S.time + 0.3 }, { ids: ["ts3", "t3"], col: YELLOW, t0: S.time + 0.6 }]
    }, {
      target: "4x+23", vars: ["x"], mistakes: likeMistakes(["6x", "15", "−2x", "8"]), form2: (_S, box) => stack("w", termsRow("t", ["6x", "+15", "−2x", "+8"]), row([op("e1", "="), box])),
      slips: [{ v: "8x+23", say: "The $-$ goes with the $2x$. It takes $2x$ away." }, { v: "27x", say: "Numbers and $x$ terms are not like terms." }],
      walk: [
        { say: "The $x$ terms make $6x - 2x$.", show: S => { S.eqLit = ["t0", "ts2", "t2"] } },
        { say: "The numbers make $15 + 8$.", show: S => { S.eqLit = ["t1", "t3"] } },
      ],
    }),
  ]),
  ...inQuestion("(a) Simplify $6r + 7s - r + 3s$.", [
    qIntro("x3-intro", S => { keys(S); S.eqFn = () => termsRow("t", ["6r", "+7s", "−r", "+3s"]); look(S, ["eq"]) }),
    askAlg("x3-ask", "Collect the $r$ terms, then the $s$ terms.", S => { keys(S) }, {
      target: "5r+10s", vars: ["r", "s"], mistakes: likeMistakes(["6r", "7s", "−r", "3s"]), form2: (_S, box) => stack("w", termsRow("t", ["6r", "+7s", "−r", "+3s"]), row([op("e1", "="), box])),
      slips: [{ v: "7r+10s", say: "The $-r$ takes one $r$ away." }, { v: "15rs", say: "$r$ terms and $s$ terms are not like terms." }],
      walk: [
        { say: "The $r$ terms are $6r$ and $-r$.", show: S => { S.eqLit = ["t0", "ts2", "t2"] } },
        { say: "The $s$ terms are $7s$ and $3s$.", show: S => { S.eqLit = ["ts1", "t1", "ts3", "t3"] } },
      ],
    }),
  ]),
  ...inQuestion("(a) Simplify.\n$2a - 3b + 4b - 5a$", [
    qIntro("x4-intro", S => { keys(S); S.eqFn = () => termsRow("t", ["2a", "−3b", "+4b", "−5a"]); look(S, ["eq"]) }),
    askAlg("x4-ask", "Collect the $a$ terms and the $b$ terms. Watch the signs.", S => { keys(S) }, {
      target: "−3a+b", vars: ["a", "b"], mistakes: likeMistakes(["2a", "−3b", "4b", "−5a"]), form2: (_S, box) => stack("w", termsRow("t", ["2a", "−3b", "+4b", "−5a"]), row([op("e1", "="), box])),
      slips: [{ v: "3a+b", say: "$2a - 5a$ goes below zero. It is $-3a$." }, { v: "−3a+7b", say: "The $-$ goes with the $3b$. It takes $3b$ away." }, { v: "−3a+1b", say: "Write $b$, not $1b$." }],
      walk: [
        { say: "The $a$ terms are $2a$ and $-5a$.", tex: "2 - 5", show: S => { S.eqLit = ["t0", "ts3", "t3"] } },
        { say: "The $b$ terms are $-3b$ and $4b$.", tex: "-3 + 4", show: S => { S.eqLit = ["ts1", "t1", "ts2", "t2"] } },
      ],
    }),
  ]),
  ...inQuestion("(a) Simplify.\n$7a - 4b - 2a + b$", [
    qIntro("x5-intro", S => { keys(S); S.eqFn = () => termsRow("t", ["7a", "−4b", "−2a", "+b"]); look(S, ["eq"]) }),
    askAlg("x5-ask", "Simplify it.", S => { keys(S) }, {
      target: "5a−3b", vars: ["a", "b"], mistakes: likeMistakes(["7a", "−4b", "−2a", "b"]), form2: (_S, box) => stack("w", termsRow("t", ["7a", "−4b", "−2a", "+b"]), row([op("e1", "="), box])),
      slips: [{ v: "5a−5b", say: "The $+b$ adds one $b$ back." }, { v: "9a−3b", say: "The $-$ goes with the $2a$. It takes $2a$ away." }],
      walk: [
        { say: "The $a$ terms are $7a$ and $-2a$.", show: S => { S.eqLit = ["t0", "ts2", "t2"] } },
        { say: "The $b$ terms are $-4b$ and $+b$.", show: S => { S.eqLit = ["ts1", "t1", "ts3", "t3"] } },
      ],
    }),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how letters work in algebra.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "A letter stands for a number. $3x$ means $3 \\times x$, and $x^2$ means $x \\times x$.",
          "To substitute, write the number where the letter was. A negative number goes in brackets.",
          "Like terms have the same letters. Add or take away their numbers.",
          "A sign belongs to the term after it.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...LETTERS, ...SUBST, ...SUBST_X, ...LIKE, ...LIKE_X, ...END]

const PARTS: [string, string][] = [
  ["lb-letter", "Letters for numbers"],
  ["sb-fill", "Substitution"],
  ["xr-intro", "Substitution in the exam"],
  ["lt-terms", "Like terms"],
  ["x1-intro", "Simplifying in the exam"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
