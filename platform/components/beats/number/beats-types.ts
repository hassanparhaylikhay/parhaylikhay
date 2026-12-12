/**
 * Types of number (1.1), on the number board.
 *
 * Natural numbers: dots light along a number line as we count; the line
 * carries on past 0 and the integers are named; the student taps the
 * integers from −3 to 2. Numbers in words: thousand, million, billion in
 * groups of three; six billion typed; w14_11 Q1(a). Rational numbers: points
 * between the integers; any number that is a fraction of two integers;
 * 0.7 typed as a fraction; 0.3̇ = 1/3. Irrational numbers: squares of 1, 2
 * and 4 side by side, the middle side unknown; tries that get close to 2;
 * the digits of √2 run on and never repeat, beside 1/7 repeating; √9 is 3
 * but √2, √3, √10 and π are irrational; √16 and √15 picked; √10 between 3
 * and 4 (squares of 9, 10, 16); √30 between which whole numbers; s17_12
 * Q9(c) and s22_11 Q6(b), typed with √ and π (any right value). Sorting:
 * the nested families, and the student drags 4, −3, ¾, 0.6, √2, π and √9
 * in. Reciprocals: 7 and 1/7 on a bar; a fraction turned upside down;
 * s25_13 Q5 and w25_11 Q1. List questions, tapped on the list: s21_11 Q2,
 * w19_12 Q3, w24_12 Q12.
 *
 * Colours: natural numbers blue, integers pink, rational yellow, irrational
 * orange (the families' colours); the unknown pink; green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, eqSlow, type ENode } from "../equation"
import { type Scene, type Verdict, type NRegion, type StripItem, BLUE, PINK, CHALK, YELLOW, ORANGE, GREEN, QUIET, resetBeat, hops, squares, strip, nest, bars, later, say, parseExpr } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, askFrac, askBoxes, askExpr, multiBox, tapStrip, nestSort, pickBeat, stack, lit, inQuestion, qIntro, fr, pw, withSay } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const at = (S: Scene, list: [number, (S: Scene) => void][]) => list.forEach(([t, f]) => later(S, t, f))
const eq = (id = "e") => op(id, "=")
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)

/** The number line from −6 to 6, with dots on `marks` in `col`. */
function line(S: Scene, marks: number[], col: string, o: { tap?: boolean; a?: number; b?: number; pts?: { v: number; tex: string; col?: string; t0?: number }[] } = {}) {
  hops(S, [{ id: "n", a: o.a ?? -6, b: o.b ?? 6, every: 1, col, hop: 0, n: 0, marks, tap: o.tap, pts: o.pts }])
}

/** A square number's root is whole; any other whole number's root is irrational. */
const about = (v: number) => (Math.round(v * 100) / 100).toString()
/** Judges a number typed with √ or π: it must be irrational and between lo and hi (no bounds: any irrational number). */
function irrationalIn(lo = -Infinity, hi = Infinity) {
  const between = Number.isFinite(lo) ? `between $${lo}$ and $${hi}$` : ""
  return (_S: Scene, e: NonNullable<ReturnType<typeof parseExpr>>): Verdict => {
    if (e.kind === "num") return { v: "wrong", say: `$${e.value}$ is a decimal that stops, so it is rational. Try a square root, using the $\\sqrt{\\;}$ key.` }
    if (e.kind === "root") {
      const r = Math.sqrt(e.n)
      if (Number.isInteger(Math.round(r * 1e6) / 1e6) && Math.abs(r - Math.round(r)) < 1e-9) return { v: "wrong", say: `$\\sqrt{${e.n}} = ${Math.round(r)}$, which is rational. Use a number that is not a square number.` }
      if (r <= lo || r >= hi) return { v: "wrong", say: `$\\sqrt{${e.n}}$ is about $${about(r)}$, which is not ${between}.` }
      return { v: "right" }
    }
    if (e.k === 0) return { v: "wrong", say: "That is $0$, which is rational." }
    if (e.value <= lo || e.value >= hi) return { v: "wrong", say: `That is about $${about(e.value)}$, which is not ${between}.` }
    return { v: "right" }
  }
}

// ── 1. Natural numbers and integers ──────────────────────────────────────

const NATURAL: Beat[] = [
  {
    id: "ty-count",
    say: "We count with $1$, $2$, $3$, and so on.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      line(S, [], BLUE)
      range(1, 6).forEach((v, i) => later(S, 0.8 + i * 0.7, S2 => { const l = S2.hops?.lines[0]; if (l) l.marks = range(1, v) }))
      look(S)
    },
    cta: "", ctaAfter: 5.6,
  },
  watch("ty-natural", "These counting numbers are called the *natural numbers*.", S => {
    resetBeat(S)
    room(S, false, 0)
    line(S, range(1, 6), BLUE)
  }, 3.8),
  {
    id: "ty-left",
    say: "The number line carries on to the left of $0$. These are negative numbers.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      line(S, [], PINK)
      range(1, 6).forEach((v, i) => later(S, 1.0 + i * 0.6, S2 => { const l = S2.hops?.lines[0]; if (l) l.marks = range(-v, -1) }))
      look(S)
    },
    cta: "", ctaAfter: 5.4,
  },
  watch("ty-integers", "Whole numbers, positive, negative or zero, are called *integers*.", S => {
    resetBeat(S)
    room(S, false, 0)
    line(S, range(-6, 6), PINK)
  }, 4.2),
  {
    id: "ty-tap",
    say: "Tap the integers from $-3$ to $2$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      line(S, [], PINK, { tap: true })
      S.onLineTap = (S2, _id, v) => {
        const l = S2.hops?.lines[0]
        if (!l || S2.got.has("tapped")) return
        if (v < -3) { say(S2, `$${v}$ is further left than $-3$.`, "wrong", 3.4); return }
        if (v > 2) { say(S2, `$${v}$ is past $2$.`, "wrong", 3.4); return }
        if (!l.marks.includes(v)) l.marks = [...l.marks, v]
        S2.note = null
        if (l.marks.length === 6) { S2.got.add("tapped"); l.tap = false; S2.flashGood = 1; S2.touched = "hops"; say(S2, "Six integers. $0$ is one of them.", "calm", 600) }
      }
      look(S)
    },
    done: S => S.got.has("tapped"),
    advanceAfter: 3400,
  },
]

// ── 2. Numbers in words ──────────────────────────────────────────────────

const Q_W14 = "(a) Write the number forty one thousand and six in figures."

const WORDS: Beat[] = [
  {
    id: "w-thousand",
    say: "Big numbers are written in groups of three digits. A thousand has three zeros.",
    enter: S => {
      alone(S)
      S.eqFn = () => atom("a", "1\\,000")
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3.6,
  },
  {
    id: "w-million",
    say: "A million is a thousand thousands. It has six zeros.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      later(S, 1.2, S2 => { eqSlow(S2.eq, 1.2); S2.vals.k = 1 })
      S.eqFn = S2 => (S2.vals.k ? stack("w", atom("a", "1\\,000"), atom("b", "1\\,000\\,000")) : atom("a", "1\\,000"))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.2,
  },
  {
    id: "w-billion",
    say: "A billion is a thousand millions. It has nine zeros.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      later(S, 1.2, S2 => { eqSlow(S2.eq, 1.2); S2.vals.k = 1 })
      S.eqFn = S2 => (S2.vals.k ? stack("w2", stack("w", atom("a", "1\\,000"), atom("b", "1\\,000\\,000")), atom("c", "1\\,000\\,000\\,000")) : stack("w", atom("a", "1\\,000"), atom("b", "1\\,000\\,000")))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.2,
  },
  ask("w-six", "Write six billion in figures.", S => { alone(S); room(S, true, 2.4) }, {
    answer: 6000000000,
    max: 10,
    form: (_S, box) => box,
    above: () => atom("bn", "1\\,000\\,000\\,000", { col: QUIET }),
    slips: [{ v: "6000000", say: "That's six million. A billion has nine zeros." }, { v: "6000", say: "That's six thousand. A billion has nine zeros." }],
    walk: [
      { say: "This is one billion: a $1$ and nine zeros.", show: lit("bn") },
      { say: "Six billion is six of those, so the $1$ becomes a $6$.", tex: "6\\,000\\,000\\,000 = \\square", show: lit("bn") },
    ],
  }),
  ...inQuestion(Q_W14, [
    qIntro("w14-intro", S => { alone(S); room(S, true, 2.4) }),
    ask("w14-41", "Let's take it in two steps. First, write forty one thousand in figures.", S => { alone(S); room(S, true, 2.4) }, {
      answer: 41000,
      form: (_S, box) => box,
      above: () => atom("t1", "1\\,000", { col: QUIET }),
      slips: [{ v: "41", say: "That's forty one. A thousand has three zeros." }, { v: "4100", say: "That's four thousand one hundred. Forty one thousand is $41$ thousands." }],
      walk: [
        { say: "A thousand is a $1$ and three zeros.", show: lit("t1") },
        { say: "So forty one thousand is $41$ and three zeros.", tex: "41\\,\\square\\square\\square", show: lit("t1") },
      ],
    }),
    ask("w14-q1a", "Now add six ones. What is forty one thousand and six?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 41006,
      form: (_S, box) => box,
      above: () => atom("t41", "41\\,000"),
      slips: [
        { v: "416", say: "That's four hundred and sixteen. Forty one thousand has three digits after the $41$." },
        { v: "41600", say: "That's forty one thousand six hundred. The six is just six ones." },
        { v: "4106", say: "That's four thousand one hundred and six." },
        { v: "41060", say: "That's forty one thousand and sixty." },
      ],
      walk: [
        { say: "Here is forty one thousand.", show: lit("t41") },
        { say: "The six takes the place of the last zero, the ones.", tex: "41\\,00\\square", show: lit("t41") },
      ],
    }),
  ]),
]

// ── 3. Rational numbers ──────────────────────────────────────────────────

const RATIONAL: Beat[] = [
  {
    id: "ra-between",
    say: "Some numbers sit between the integers, like $\\frac12$, $1.75$ and $-1.5$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      line(S, [], YELLOW, { a: -3, b: 3, pts: [] })
      const pts = [{ v: 0.5, tex: "\\tfrac12" }, { v: 1.75, tex: "1.75" }, { v: -1.5, tex: "-1.5" }]
      pts.forEach((_, i) => later(S, 1.2 + i * 1.2, S2 => { const l = S2.hops?.lines[0]; if (l) l.pts = pts.slice(0, i + 1).map(p => ({ ...p, col: YELLOW })) }))
      look(S)
    },
    cta: "", ctaAfter: 5.4,
  },
  {
    id: "ra-name",
    say: "A number that can be written as a fraction of two integers is *rational*.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      at(S, [[1.2, S2 => { S2.vals.k = 1 }], [2.6, S2 => { S2.vals.k = 2 }], [4.0, S2 => { S2.vals.k = 3 }]])
      const l1 = () => row([atom("a", "1.75"), eq("e1"), fr("f1", 7, 4, { col: YELLOW })])
      const l2 = () => row([atom("b", "-1.5"), eq("e2"), atom("m", "-"), fr("f2", 3, 2, { col: YELLOW })])
      const l3 = () => row([atom("c", "5"), eq("e3"), fr("f3", 5, 1, { col: YELLOW })])
      const g = (t: string, id: string) => atom(id, `\\phantom{${t}}`)
      S.eqFn = S2 => {
        const k = S2.vals.k
        return stack("w2", stack("w", k >= 1 ? l1() : g("1.75 = \\frac74", "g1"), k >= 2 ? l2() : g("-1.5 = -\\frac32", "g2")), k >= 3 ? l3() : g("5 = \\frac51", "g3"))
      }
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.6,
  },
  watch("ra-whole", "So every integer is rational too: $5$ is $5$ over $1$.", S => {
    alone(S)
    S.eqFn = () => row([atom("c", "5"), eq("e3"), fr("f3", 5, 1, { col: YELLOW, pulse: true })])
    look(S, ["eq"])
  }, 3.6),
  askFrac("ra-07", "Write $0.7$ as a fraction.", S => { alone(S); room(S, true, 2.4) }, {
    top: 7, bot: 10,
    lead: atom("q", "0.7"),
    slips: [{ v: "7/100", say: "That's $0.07$. The $7$ in $0.7$ is in the tenths." }, { v: "1/7", say: "That's one seventh. $0.7$ is seven tenths." }],
    walk: [
      { say: "The $7$ is in the tenths place.", show: lit("q") },
      { say: "So $0.7$ is seven tenths.", tex: "0.7 = \\frac{\\square}{10}", show: lit("q") },
    ],
  }),
  watch("ra-rec", "Recurring decimals are rational too. We turned $0.\\dot{3}$ into $\\frac13$.", S => {
    alone(S)
    S.eqFn = () => row([atom("a", "0.\\dot{3}"), eq(), atom("b", "0.333\\ldots"), eq("e2"), fr("f", 1, 3, { col: YELLOW })])
    look(S, ["eq"])
  }, 4.2),
]

// ── 4. Irrational numbers ────────────────────────────────────────────────

const sq3 = (S: Scene, lo: number, mid: number, hi: number, o: { midLab?: string; midArea?: string; ask?: boolean } = {}) => squares(S, [
  { id: "a", side: Math.sqrt(lo), area: String(lo), sideLab: String(Math.sqrt(lo)), col: BLUE, grid: true },
  { id: "b", side: Math.sqrt(mid), area: o.midArea ?? String(mid), sideLab: o.midLab ?? "?", col: PINK, ask: o.ask ?? true },
  { id: "c", side: Math.sqrt(hi), area: String(hi), sideLab: String(Math.sqrt(hi)), col: BLUE, grid: true },
])

const SQRT2 = "1.41421356237"
const SEVENTH = "0.142857142857"
/** A decimal written a digit at a time; `cols` colours each digit. */
function digits(id: string, d: string, k: number, cols?: (i: number) => string | undefined): ENode {
  const shown = d.slice(0, k)
  return row([...shown.split("").map((ch, i) => atom(`${id}${i}`, ch, { col: cols?.(i) })), ...(k >= d.length ? [atom(`${id}dots`, "\\ldots", { col: QUIET })] : [])], 0.02)
}

const Q_S17 = "(c) Write down an irrational value of $n$ that satisfies this inequality. $2 < n < 3$"
const Q_S22 = "Write down (a) a prime number between $10$ and $15$, (b) an irrational number between $10$ and $15$."

/** An irrational number between two whole numbers, typed with √ or π. */
function betweenAsk(id: string, text: string, lo: number, hi: number, walk: Walk, lead?: string): Beat {
  return askExpr(id, text, S => { resetBeat(S); room(S, true, 2.4); sq3(S, lo * lo, (lo * lo + hi * hi) / 2, hi * hi, lead ? { midLab: lead, midArea: `${lead}^2` } : { midArea: "?" }) }, {
    check: irrationalIn(lo, hi),
    typed: `√${lo * lo + 1}`,
    lead,
    walk,
  })
}

const IRRATIONAL: Beat[] = [
  watch("ir-sq", "Which number times itself makes $2$?", S => {
    resetBeat(S)
    room(S, false, 2.4)
    sq3(S, 1, 2, 4)
  }, 3.8),
  {
    id: "ir-try",
    say: "Its side is between $1$ and $2$. Let's try some numbers.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      sq3(S, 1, 2, 4)
      S.vals.k = 0
      at(S, [[1.4, S2 => { S2.vals.k = 1 }], [3.2, S2 => { S2.vals.k = 2 }], [5.0, S2 => { S2.vals.k = 3 }]])
      const ln = (i: number, a: string, b: string) => row([pw(`t${i}`, a, 2), eq(`te${i}`), atom(`tv${i}`, b)])
      const g = (i: number, t: string) => atom(`tg${i}`, `\\phantom{${t}}`)
      S.eqFn = S2 => {
        const k = S2.vals.k
        return stack("w2", stack("w", k >= 1 ? ln(1, "1.4", "1.96") : g(1, "1.4^2 = 1.96"), k >= 2 ? ln(2, "1.41", "1.9881") : g(2, "1.41^2 = 1.9881")), k >= 3 ? ln(3, "1.414", "1.999396") : g(3, "1.414^2 = 1.999396"))
      }
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.6,
  },
  watch("ir-close", "Each try gets closer to $2$, but never lands on it exactly.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    sq3(S, 1, 2, 4)
    const ln = (i: number, a: string, b: string) => row([pw(`t${i}`, a, 2), eq(`te${i}`), atom(`tv${i}`, b, { pulse: true })])
    S.eqFn = () => stack("w2", stack("w", ln(1, "1.4", "1.96"), ln(2, "1.41", "1.9881")), ln(3, "1.414", "1.999396"))
  }, 4.0),
  {
    id: "ir-digits",
    say: "This number is $\\sqrt{2}$. Its digits never stop, and they never repeat.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      SQRT2.split("").forEach((_, i) => later(S, 1.0 + i * 0.32, S2 => { S2.vals.k = i + 1 }))
      S.eqFn = S2 => row([atom("r", "\\sqrt{2}"), eq(), digits("d", SQRT2, S2.vals.k)])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.2,
  },
  {
    id: "ir-seventh",
    say: "Compare $\\frac17$. Its digits repeat: $142857$, again and again.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      SEVENTH.split("").forEach((_, i) => later(S, 1.0 + i * 0.32, S2 => { S2.vals.k = i + 1 }))
      S.eqFn = S2 => stack("w", row([atom("r", "\\sqrt{2}"), eq(), digits("d", SQRT2, SQRT2.length)]), row([fr("s", 1, 7), eq("e2"), digits("p", SEVENTH, S2.vals.k, i => (i >= 2 ? BLUE : undefined))]))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.4,
  },
  watch("ir-name", "A number like $\\sqrt{2}$ can't be written as a fraction. It is *irrational*.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    sq3(S, 1, 2, 4, { midLab: "\\sqrt{2}", ask: false })
    if (S.squares) S.squares.items[1].col = ORANGE
  }, 4.4),
  watch("ir-9", "But $\\sqrt{9}$ is $3$, because $9$ is a square number. So $\\sqrt{9}$ is rational.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    squares(S, [{ id: "n9", side: 3, area: "9", sideLab: "3", col: BLUE, grid: true }])
    S.eqFn = () => row([atom("q", "\\sqrt{9}"), eq(), atom("r", "3")])
    look(S, ["eq"])
  }, 4.6),
  watch("ir-rule", "The square root of a whole number that is not a square number is irrational. So is $\\pi$.", S => {
    alone(S)
    S.eqFn = () => row([atom("a", "\\sqrt{2}", { col: ORANGE }), atom("c1", ",\\;", { col: QUIET }), atom("b", "\\sqrt{3}", { col: ORANGE }), atom("c2", ",\\;", { col: QUIET }), atom("c", "\\sqrt{10}", { col: ORANGE }), atom("c3", ",\\;", { col: QUIET }), atom("d", "\\pi", { col: ORANGE })], 0.06)
    look(S, ["eq"])
  }, 4.8),
  pickBeat("ir-16", "Is $\\sqrt{16}$ rational or irrational?", S => { alone(S); S.eqFn = () => atom("q", "\\sqrt{16}") }, {
    options: ["Rational", "Irrational"], answer: 0,
    notes: { 1: "$16$ is a square number: $4 \\times 4$." },
    then: S => { S.eqFn = () => row([atom("q", "\\sqrt{16}"), eq(), atom("r", "4", { col: GREEN })]) },
    rightNote: "$\\sqrt{16} = 4$, which is rational.",
  }),
  pickBeat("ir-15", "Is $\\sqrt{15}$ rational or irrational?", S => { alone(S); S.eqFn = () => atom("q", "\\sqrt{15}") }, {
    options: ["Rational", "Irrational"], answer: 1,
    notes: { 0: "$15$ is not a square number. $3 \\times 3 = 9$ and $4 \\times 4 = 16$." },
    rightNote: "$15$ is not a square number, so its root is irrational.",
  }),
  watch("ir-10", "$\\sqrt{10}$ is between $3$ and $4$, because $10$ is between $9$ and $16$.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    sq3(S, 9, 10, 16, { midLab: "\\sqrt{10}" })
  }, 5.0),
  askBoxes("ir-30", "$\\sqrt{30}$ is between which two whole numbers?", S => { resetBeat(S); room(S, true, 2.4); sq3(S, 25, 30, 36, { midLab: "\\sqrt{30}" }); const Q = S.squares; if (Q) { Q.items[0].sideLab = "?"; Q.items[2].sideLab = "?"; Q.items[0].area = "25"; Q.items[2].area = "36" } }, {
    n: 2, shape: "split", typed: "5\n6", answer: 5,
    check: (_S, [a, b]) => (a === 5 && b === 6 ? { v: "right" } : a === 6 && b === 5 ? { v: "wrong", say: "Put the smaller one first." } : { v: "wrong", say: "Find the square numbers either side of $30$." }),
    form: S => row([multiBox(S, 0), op("l1", "<"), atom("q", "\\sqrt{30}", { col: PINK }), op("l2", "<"), multiBox(S, 1)]),
    walk: [
      { say: "Which square numbers are either side of $30$?", show: S => { const Q = S.squares; if (Q) { Q.items[0].pulse = true; Q.items[2].pulse = true } } },
      { say: "$25 = 5 \\times 5$ and $36 = 6 \\times 6$.", tex: "25 < 30 < 36", show: lit("q") },
    ],
    then: S => { const Q = S.squares; if (Q) { Q.items[0].sideLab = "5"; Q.items[2].sideLab = "6" } },
  }),
  ...inQuestion(Q_S17, [
    qIntro("s17-intro", S => { resetBeat(S); room(S, true, 2.4); sq3(S, 4, 6.5, 9, { midLab: "n", midArea: "n^2" }) }),
    watch("s17-sq", "Square both ends. $2 = \\sqrt{4}$ and $3 = \\sqrt{9}$.", S => {
      resetBeat(S)
      room(S, true, 2.4)
      sq3(S, 4, 6.5, 9, { midLab: "n", midArea: "n^2" })
      S.eqFn = () => row([atom("a", "\\sqrt{4}"), op("l1", "<"), atom("n", "n", { col: PINK }), op("l2", "<"), atom("b", "\\sqrt{9}")])
      look(S, ["eq"])
    }, 4.6),
    betweenAsk("s17-q9c", "So $n$ can be the square root of any number between $4$ and $9$. Write one down.", 2, 3, [
      { say: "Which whole numbers are between $4$ and $9$?", tex: "4 < \\square < 9", show: S => { const Q = S.squares; if (Q) { Q.items[0].pulse = true; Q.items[2].pulse = true } } },
      { say: "The square root of any of them is between $2$ and $3$. Use the $\\sqrt{\\;}$ key.", tex: "\\sqrt{\\square}", show: S => { const Q = S.squares; if (Q) { Q.items[0].pulse = false; Q.items[2].pulse = false; Q.items[1].pulse = true } } },
    ], "n"),
  ]),
  ...inQuestion(Q_S22, [
    qIntro("s22-intro", S => { resetBeat(S); room(S, true, 2.4); sq3(S, 100, 162.5, 225, { midArea: "?" }) }, { say: "Here is part (b) of a question from a past paper." }),
    betweenAsk("s22-q6b", "$10 = \\sqrt{100}$ and $15 = \\sqrt{225}$. Write down an irrational number between $10$ and $15$.", 10, 15, [
      { say: "Square both ends: $100$ and $225$.", tex: "\\sqrt{100} < \\square < \\sqrt{225}", show: S => { const Q = S.squares; if (Q) { Q.items[0].pulse = true; Q.items[2].pulse = true } } },
      { say: "Pick a number between them that is not a square number, and use the $\\sqrt{\\;}$ key.", tex: "\\sqrt{\\square}", show: S => { const Q = S.squares; if (Q) { Q.items[0].pulse = false; Q.items[2].pulse = false; Q.items[1].pulse = true } } },
    ]),
  ]),
]

// ── 5. Sorting numbers ───────────────────────────────────────────────────

const ITEMS: { id: string; tex: string; at: NRegion }[] = [
  { id: "n4", tex: "4", at: "N" },
  { id: "m3", tex: "-3", at: "Z" },
  { id: "q34", tex: "\\tfrac34", at: "Q" },
  { id: "q06", tex: "0.6", at: "Q" },
  { id: "r2", tex: "\\sqrt{2}", at: "I" },
  { id: "pi", tex: "\\pi", at: "I" },
  { id: "r9", tex: "\\sqrt{9}", at: "N" },
]
const WHERE: Record<string, NRegion> = Object.fromEntries(ITEMS.map(it => [it.id, it.at]))

const SORT: Beat[] = [
  {
    id: "so-in",
    say: "Natural numbers are integers too, and integers are rational. So the families sit inside each other.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      const Ns = nest(S, [], { show: [] })
      Ns.show = []
      at(S, [[0.6, S2 => { if (S2.nest) { S2.nest.show = ["N"]; S2.nest.lit = ["N"] } }], [2.4, S2 => { if (S2.nest) { S2.nest.show = ["N", "Z"]; S2.nest.lit = ["Z"] } }], [4.2, S2 => { if (S2.nest) { S2.nest.show = ["N", "Z", "Q"]; S2.nest.lit = ["Q"] } }]])
      look(S)
    },
    cta: "", ctaAfter: 6.4,
  },
  {
    id: "so-ir",
    say: "Irrational numbers sit on their own, beside the rational ones.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      nest(S, [], { show: ["N", "Z", "Q"] })
      later(S, 0.8, S2 => { if (S2.nest) { S2.nest.show = ["N", "Z", "Q", "I"]; S2.nest.lit = ["I"] } })
      look(S)
    },
    cta: "", ctaAfter: 3.6,
  },
  nestSort("so-sort", "Drag each number into the smallest family it fits.", S => {
    resetBeat(S)
    room(S, false, 0)
    nest(S, ITEMS.map(it => ({ id: it.id, tex: it.tex, at: null, pulse: true })))
  }, {
    where: WHERE,
    notes: (id, to) => {
      if (id === "r9") return to === "I" ? "$\\sqrt{9} = 3$, a whole number." : "$\\sqrt{9} = 3$. Which is the smallest family $3$ fits in?"
      if (id === "n4") return "$4$ fits there, but it fits a smaller family too."
      if (id === "m3") return to === "N" ? "Natural numbers start at $1$. $-3$ is negative." : "$-3$ is a whole number, so it is an integer."
      if (id === "q34" || id === "q06") return to === "I" ? `It is a fraction${id === "q06" ? ": $0.6 = \\frac{6}{10}$" : ""}, so it is rational.` : "It is not a whole number."
      if (id === "r2" || id === "pi") return "It can't be written as a fraction."
      return undefined
    },
    onPlaced: (S, id) => { if (id === "r9") say(S, "$\\sqrt{9} = 3$, so it is a natural number.", "calm", 3.6) },
    wait: 4200,
  }),
]

// ── 6. Reciprocals ───────────────────────────────────────────────────────

const Q_S25 = "Write down (a) the reciprocal of $7$ (b) an irrational number."
const Q_W25 = "Write down the reciprocal of $\\dfrac{7}{2}$."

const RECIP: Beat[] = [
  {
    id: "rc-7",
    say: "The *reciprocal* of $7$ is $\\frac17$: one over it.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      bars(S, [{ id: "b", n: 7, wholes: 1 }], [{ id: "s", bar: "b", from: 0, to: 1 / 7, col: BLUE }])
      S.eqFn = () => row([atom("a", "7"), atom("ar", "\\longrightarrow", { col: QUIET }), fr("f", 1, 7, { col: BLUE })])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.2,
  },
  {
    id: "rc-whole",
    say: "A number times its reciprocal makes $1$. Seven sevenths make one whole.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      bars(S, [{ id: "b", n: 7, wholes: 1 }], [{ id: "s", bar: "b", from: 0, to: 1 / 7, col: BLUE }])
      later(S, 1.2, S2 => { const sg = S2.bars?.segs[0]; if (sg) sg.to = 1 })
      S.eqFn = () => row([atom("a", "7"), op("x", "\\times"), fr("f", 1, 7, { col: BLUE }), eq(), atom("r", "1")])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.0,
  },
  {
    id: "rc-flip",
    say: "The reciprocal of a fraction turns it upside down.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      later(S, 1.4, S2 => { eqSlow(S2.eq, 1.8); S2.vals.k = 1 })
      S.eqFn = S2 => (S2.vals.k ? frac("f", atom("b", "3", { col: PINK }), atom("a", "2", { col: BLUE })) : frac("f", atom("a", "2", { col: BLUE }), atom("b", "3", { col: PINK })))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.6,
  },
  watch("rc-check", "Check: $\\frac23 \\times \\frac32 = 1$.", S => {
    alone(S)
    S.eqFn = () => row([fr("f", 2, 3), op("x", "\\times"), fr("g", 3, 2), eq(), fr("h", 6, 6), eq("e2"), atom("r", "1")])
    look(S, ["eq"])
  }, 4.0),
  ...inQuestion(Q_S25, [
    qIntro("s25-intro", S => { alone(S); room(S, true, 2.4) }),
    askFrac("s25-a", "Let's do part (a). What is the reciprocal of $7$? Remember, $7$ times its reciprocal is $1$.", S => { alone(S); room(S, true, 2.4) }, {
      top: 1, bot: 7,
      form: (_S, boxes) => row([atom("q", "7"), op("x", "\\times"), boxes, eq(), atom("one", "1")]),
      slips: [{ v: "7/1", say: "That's $7$ itself. The reciprocal is one over it." }],
      walk: [
        { say: "The reciprocal is one over the number.", tex: "\\frac{1}{\\square}", show: lit("q") },
        { say: "Check: the number times its reciprocal makes $1$.", tex: "7 \\times \\frac{1}{\\square} = 1", show: lit("q", "one") },
      ],
    }),
    askExpr("s25-b", "Now part (b). Write down any irrational number.", S => { resetBeat(S); room(S, true, 2.4); sq3(S, 1, 2, 4, { midLab: "?" }) }, {
      check: irrationalIn(),
      typed: "√2",
      walk: [
        { say: "The side of a square of $2$ can't be written as a fraction.", show: S => { const Q = S.squares; if (Q) Q.items[1].pulse = true } },
        { say: "The square root of any number that is not a square number is irrational. Use the $\\sqrt{\\;}$ key, or the $\\pi$ key.", tex: "\\sqrt{\\square}", show: S => { const Q = S.squares; if (Q) Q.items[1].pulse = true } },
      ],
    }),
  ]),
  ...inQuestion(Q_W25, [
    qIntro("w25-intro", S => { alone(S); S.eqFn = () => fr("q", 7, 2) }),
    askFrac("w25-q1", "What is the reciprocal of $\\frac72$? Remember, $\\frac72$ times its reciprocal is $1$.", S => { alone(S); room(S, true, 2.4) }, {
      top: 2, bot: 7,
      form: (_S, boxes) => row([fr("q", 7, 2), op("x", "\\times"), boxes, eq(), atom("one", "1")]),
      slips: [{ v: "7/2", say: "That's the same fraction. Turn it upside down." }, { v: "1/7", say: "That's the reciprocal of $7$. Here the whole fraction turns over." }],
      walk: [
        { say: "The top and bottom swap places.", show: lit("qt", "qb") },
        { say: "The $2$ goes on top.", tex: "\\frac{2}{\\square}", show: lit("qb") },
      ],
    }),
  ]),
]

// ── 7. List questions ────────────────────────────────────────────────────

const L21: StripItem[] = [["a", "15"], ["b", "125"], ["c", "\\sqrt{8}"], ["d", "11"], ["e", "\\sqrt{25}"], ["f", "14"], ["g", "60"]].map(([id, tex]) => ({ id, tex }))
const Q_S21 = "$15 \\quad 125 \\quad \\sqrt{8} \\quad 11 \\quad \\sqrt{25} \\quad 14 \\quad 60$. From the numbers above, write down (a) a factor of $70$, (b) a cube number, (c) an irrational number."
const L19: StripItem[] = [["a", "\\sqrt{35}"], ["b", "\\sqrt{36}"], ["c", "36"], ["d", "\\frac{36}{37}"], ["e", "37"], ["f", "\\frac{37}{36}"], ["g", "3.7"]].map(([id, tex]) => ({ id, tex }))
const Q_W19 = "$\\sqrt{35} \\quad \\sqrt{36} \\quad 36 \\quad \\frac{36}{37} \\quad 37 \\quad \\frac{37}{36} \\quad 3.7$. From this list of numbers, write down (a) a prime number, (b) a square number, (c) an irrational number."
const L24: StripItem[] = [["a", "\\frac{1}{3}"], ["b", "\\sqrt{4}"], ["c", "2^0"], ["d", "\\sqrt{5}"], ["e", "\\frac{10}{8}"], ["f", "2^{-1}"]].map(([id, tex]) => ({ id, tex }))
const Q_W24 = "Here is a list of numbers. $\\frac{1}{3} \\quad \\sqrt{4} \\quad 2^0 \\quad \\sqrt{5} \\quad \\frac{10}{8} \\quad 2^{-1}$. Write down the number in the list that is irrational."

/** The list, with the answers to earlier parts ringed and labelled. */
function listBoard(items: StripItem[], done: [string, string][] = []) {
  return (S: Scene) => {
    resetBeat(S)
    room(S, false, 0)
    const St = strip(S, items.map(it => ({ ...it })))
    for (const [id, part] of done) { St.ring[id] = -99; const it = St.items.find(x => x.id === id); if (it) { it.note = part; it.noteCol = GREEN } }
  }
}
const partNote = (part: string) => (S: Scene, id: string) => { const it = S.strip?.items.find(x => x.id === id); if (it) { it.note = part; it.noteCol = GREEN } }

const LISTS: Beat[] = [
  ...inQuestion(Q_S21, [
    qIntro("s21-intro", listBoard(L21)),
    tapStrip("s21-a", "Part (a). Which number in the list is a factor of $70$? Tap it.", listBoard(L21), {
      right: ["f"],
      notes: { a: "$15$ doesn't go into $70$ exactly.", b: "$125$ is bigger than $70$.", c: "$\\sqrt{8}$ is not a whole number.", d: "$11$ doesn't go into $70$ exactly.", e: "$\\sqrt{25}$ is $5$, which does go into $70$. Look for a number that is a factor as it is written.", g: "$60$ doesn't go into $70$ exactly." },
      marks: { e: "= 5" },
      then: partNote("(a)"),
    }),
    tapStrip("s21-b", "Part (b). Which one is a cube number?", listBoard(L21, [["f", "(a)"]]), {
      right: ["b"],
      notes: { a: "$15$ is not a cube number.", c: "$\\sqrt{8}$ is a square root. It is not $2$.", d: "$11$ is not a cube number.", e: "$\\sqrt{25} = 5$, which is not a cube number.", f: "$14$ is not a cube number.", g: "$60$ is not a cube number." },
      rightNote: () => "$125 = 5 \\times 5 \\times 5$.",
      then: partNote("(b)"),
    }),
    tapStrip("s21-c", "Part (c). Which one is irrational?", listBoard(L21, [["f", "(a)"], ["b", "(b)"]]), {
      right: ["c"],
      notes: { e: "$\\sqrt{25} = 5$, which is rational.", a: "A whole number is rational.", b: "A whole number is rational.", d: "A whole number is rational.", f: "A whole number is rational.", g: "A whole number is rational." },
      marks: { e: "= 5" },
      rightNote: () => "$8$ is not a square number, so $\\sqrt{8}$ is irrational.",
      then: partNote("(c)"),
    }),
  ]),
  ...inQuestion(Q_W19, [
    qIntro("w19-intro", listBoard(L19)),
    tapStrip("w19-a", "Part (a). Which number in the list is prime?", listBoard(L19), {
      right: ["e"],
      notes: { a: "$\\sqrt{35}$ is not a whole number.", b: "$\\sqrt{36} = 6$, which is not prime.", c: "$36$ is $6 \\times 6$, so it is not prime.", d: "That's a fraction.", f: "That's a fraction.", g: "$3.7$ is not a whole number." },
      marks: { b: "= 6" },
      then: partNote("(a)"),
    }),
    tapStrip("w19-b", "Part (b). Which one is a square number?", listBoard(L19, [["e", "(a)"]]), {
      right: ["c"],
      notes: { a: "$\\sqrt{35}$ is not a whole number.", b: "$\\sqrt{36}$ is $6$. Is $6$ a square number?", d: "That's a fraction.", f: "That's a fraction.", g: "$3.7$ is not a whole number." },
      marks: { b: "= 6" },
      rightNote: () => "$36 = 6 \\times 6$.",
      then: partNote("(b)"),
    }),
    tapStrip("w19-c", "Part (c). Which one is irrational?", listBoard(L19, [["e", "(a)"], ["c", "(b)"]]), {
      right: ["a"],
      notes: { b: "$\\sqrt{36} = 6$, which is rational.", d: "A fraction is rational.", f: "A fraction is rational.", g: "$3.7 = \\frac{37}{10}$, which is rational.", c: "A whole number is rational.", e: "A whole number is rational." },
      marks: { b: "= 6" },
      rightNote: () => "$35$ is not a square number, so $\\sqrt{35}$ is irrational.",
      then: partNote("(c)"),
    }),
  ]),
  ...inQuestion(Q_W24, [
    qIntro("w24-intro", listBoard(L24)),
    tapStrip("w24-q12", "Which number in the list is irrational? Some of them need working out first.", listBoard(L24), {
      right: ["d"],
      notes: { a: "A fraction is rational.", b: "$\\sqrt{4} = 2$, which is rational.", c: "$2^0 = 1$, which is rational.", e: "A fraction is rational.", f: "$2^{-1} = \\frac12$, which is rational." },
      marks: { b: "= 2", c: "= 1", f: "= \\frac12" },
      rightNote: () => "$5$ is not a square number, so $\\sqrt{5}$ is irrational.",
    }),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, natural numbers are integers, and integers are rational. Irrational numbers can't be written as a fraction.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      nest(S, ITEMS.map(it => ({ id: it.id, tex: it.tex, at: it.at })))
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...NATURAL, ...WORDS, ...RATIONAL, ...IRRATIONAL, ...SORT, ...RECIP, ...LISTS, ...END]
void CHALK

const PARTS: [string, string][] = [
  ["ty-count", "Natural numbers and integers"],
  ["w-thousand", "Numbers in words"],
  ["ra-between", "Rational numbers"],
  ["ir-sq", "Irrational numbers"],
  ["so-in", "Families of numbers"],
  ["rc-7", "Reciprocals"],
  ["s21-intro", "List questions"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
