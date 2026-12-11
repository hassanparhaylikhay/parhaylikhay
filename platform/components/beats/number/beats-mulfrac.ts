/**
 * Multiplying and dividing fractions (1.6), on the number board.
 *
 * A fraction of an amount: 15 dots fall into 3 equal groups, 2 groups are
 * 2/3 of 15; "of" means multiply. Multiplying: a square cut into thirds one
 * way and halves the other shows 1/2 of 1/3 = 1/6, then 2/3 × 3/4 = 6/12:
 * multiply the tops and the bottoms, or cancel first. Exam questions:
 * s21_11 Q3(b), then mixed numbers made improper first (s11_12 Q3(b),
 * w10_12 Q1(b), s12_12 Q9(b), s23_11 Q10(a)). The reciprocal turns a
 * fraction upside down (s25_13 Q5(a)). Dividing: how many thirds fit into
 * 2, how many eighths into 3/4; dividing by a fraction is multiplying by
 * its reciprocal (the student taps the ÷ and the second fraction turns
 * over). Exam questions: s24_12 Q7(a), s16_11 Q2(b), s20_11 Q1(b), w22_12
 * Q6(b), w22_11 Q7(b), w24_11 Q13, w25_12 Q10, s14_12 Q9(b).
 *
 * Colours: the first fraction blue, the second pink, where they overlap
 * white, the ÷ to tap yellow, results white, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, eqSlow, type ENode } from "../equation"
import { type Scene, BLUE, PINK, CHALK, YELLOW, resetBeat, area, dots, bars, later, say, gcd } from "./scene"
import { type Beat, look, watch, room, ask, askFrac, fr, mixed, stack, lit } from "./kit"

// ── boards ───────────────────────────────────────────────────────────────

const paper = (S: Scene) => { resetBeat(S); room(S, true, 2.4) }
/** a/b × c/d (or ÷), blue then pink. */
const prod = (id: string, a: number | string, b: number | string, c: number | string, d: number | string, sign: "×" | "÷" = "×", o: { tail?: ENode[]; signPulse?: boolean } = {}): ENode =>
  row([fr(`${id}1`, a, b, { col: BLUE }), op(`${id}o`, sign === "×" ? "\\times" : "\\div", { col: o.signPulse ? YELLOW : undefined, pulse: o.signPulse }), fr(`${id}2`, c, d, { col: PINK }), ...(o.tail ?? [])])

/** The square cut into `cols` (blue `blue` of them) and `rows` (pink `pink` of them). */
function sq(S: Scene, cols: number, rows: number, blue: number, pink: number, o: { keys?: boolean; top?: string; side?: string; pinkOn?: boolean } = {}) {
  resetBeat(S)
  room(S, o.keys ?? false, 2.4)
  return area(S, cols, rows, { blue, pink, topLab: o.top, sideLab: o.side, on: true })
}

// ── 1. A fraction of an amount ───────────────────────────────────────────

const OF: Beat[] = [
  watch("dots15", "Here are $15$ dots.", S => { resetBeat(S); room(S, true, 2.4); dots(S, 15, 3, { gathered: false }); look(S) }, 2.4),
  {
    id: "share3",
    say: "To find $\\frac{2}{3}$ of them, we share them into $3$ equal groups.",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      const D = dots(S, 15, 3, { gathered: false })
      later(S, 0.8, () => { D.gather.t = 1 })
      look(S)
    },
    cta: "", ctaAfter: 4.2,
  },
  ask("each", "How many dots are in each group?", S => { resetBeat(S); room(S, true, 2.4); dots(S, 15, 3, { gathered: true }) }, {
    answer: 5,
    form: (_S, box) => row([atom("a", "15"), op("d", "\\div"), atom("b", "3"), op("e", "="), box]),
    walk: [
      { say: "The $15$ dots are shared into $3$ groups.", tex: "15 \\div 3", show: lit("a", "b") },
      { say: "Count the dots in one group.", show: S => { if (S.dots) S.dots.lit = 1 } },
    ],
  }),
  ask("two-groups", "$\\frac{2}{3}$ of them is $2$ of the groups. How many dots is that?", S => { resetBeat(S); room(S, true, 2.4); dots(S, 15, 3, { gathered: true, lit: 2 }) }, {
    answer: 10,
    above: () => row([atom("a", "15"), op("d", "\\div"), atom("b", "3"), op("e", "="), atom("c", "5")]),
    form: (_S, box) => row([atom("t", "2"), op("x", "\\times"), atom("f", "5"), op("e2", "="), box]),
    slips: [{ v: "5", say: "That's one group. We want $2$ of them." }],
    walk: [
      { say: "Each group has $5$ dots.", tex: "5", show: S => { if (S.dots) S.dots.lit = 1 } },
      { say: "Count the dots in the $2$ lit groups.", tex: "5 + 5", show: S => { if (S.dots) S.dots.lit = 2 } },
    ],
  }),
  watch("of-means", "So $\\frac{2}{3}$ of $15$ is $10$. The word “of” means multiply.", S => {
    resetBeat(S)
    room(S, true, 2.4)
    dots(S, 15, 3, { gathered: true, lit: 2 })
    S.eqFn = () => row([fr("f", "2", "3", { col: BLUE }), op("x", "\\times"), atom("n", "15"), op("e", "="), atom("r", "10")])
    look(S, ["eq"])
  }, 3.2),
]

// ── 2. Multiplying fractions ─────────────────────────────────────────────

const MUL: Beat[] = [
  watch("third", "What is $\\frac{1}{2}$ of $\\frac{1}{3}$? Here is $\\frac{1}{3}$ of a square.", S => {
    const A = sq(S, 3, 1, 1, 0, { top: "\\dfrac{1}{3}" })
    A.pinkOn = { v: 0, t: 0 }
    look(S)
  }, 3),
  {
    id: "half",
    say: "Now cut the square across, in half.",
    enter: S => {
      const A = sq(S, 3, 2, 1, 1, { top: "\\dfrac{1}{3}", side: "\\dfrac{1}{2}" })
      A.rowsCut = { v: 0, t: 1 }
      A.pinkOn = { v: 0, t: 0 }
      later(S, 1.4, () => { A.pinkOn.t = 1 })
      look(S)
    },
    cta: "", ctaAfter: 3.6,
  },
  watch("sixth", "The white part is in both. It is $1$ of $6$ equal parts: $\\frac{1}{6}$.", S => {
    const A = sq(S, 3, 2, 1, 1, { top: "\\dfrac{1}{3}", side: "\\dfrac{1}{2}" })
    A.over.t = 1
    A.pulse = "over"
    S.eqFn = () => row([fr("a", "1", "2", { col: PINK }), op("x", "\\times"), fr("b", "1", "3", { col: BLUE }), op("e", "="), fr("c", "1", "6")])
    look(S, ["eq"])
  }, 3.4),
  {
    id: "two34",
    say: "Now $\\frac{2}{3} \\times \\frac{3}{4}$. Here are $\\frac{2}{3}$ and $\\frac{3}{4}$ of the square.",
    enter: S => {
      const A = sq(S, 3, 4, 2, 3, { top: "\\dfrac{2}{3}", side: "\\dfrac{3}{4}" })
      A.rowsCut = { v: 0, t: 1 }
      A.pinkOn = { v: 0, t: 0 }
      later(S, 1.2, () => { A.pinkOn.t = 1 })
      look(S)
    },
    cta: "", ctaAfter: 3.4,
  },
  askFrac("two34-ask", "What fraction of the square is white?", S => { const A = sq(S, 3, 4, 2, 3, { keys: true, top: "\\dfrac{2}{3}", side: "\\dfrac{3}{4}" }); A.over.t = 1 }, {
    top: 1, bot: 2, lowest: true, typed: "6\n12",
    lead: prod("q", 2, 3, 3, 4),
    slips: [{ v: "6/7", say: "Count all the small parts in the square for the bottom." }, { v: "5/12", say: "Count the white parts again." }],
    walk: [
      { say: "Count the white parts.", show: S => { if (S.area) S.area.pulse = "over" } },
      { say: "Now count all the small parts in the square.", show: S => { if (S.area) S.area.pulse = null } },
    ],
  }),
  watch("tops-bottoms", "The white parts are $2 \\times 3$, out of $3 \\times 4$.", S => {
    const A = sq(S, 3, 4, 2, 3, { top: "\\dfrac{2}{3}", side: "\\dfrac{3}{4}" })
    A.over.t = 1
    S.eqFn = () => row([prod("q", 2, 3, 3, 4), op("e", "="), frac("f", atom("ft", "2 \\times 3"), atom("fb", "3 \\times 4")), op("e2", "="), fr("g", "6", "12")])
    look(S, ["eq"])
  }, 3.4),
  watch("rule", "So we multiply the tops, and multiply the bottoms.", S => {
    resetBeat(S)
    room(S, false, 0)
    S.card = { numbered: false, lit: null, lines: ["$\\dfrac{a}{b} \\times \\dfrac{c}{d} = \\dfrac{a \\times c}{b \\times d}$"] }
    look(S)
  }, 3),
  {
    id: "cancel",
    say: "Before multiplying, we can cancel. The two $3$s cancel.",
    enter: S => {
      paper(S)
      S.vals.st = 0
      later(S, 1.0, S2 => { S2.vals.st = 1 })
      later(S, 2.2, S2 => { S2.vals.st = 2; eqSlow(S2.eq, 1.1) })
      S.eqFn = S2 => {
        const st = S2.vals.st
        const t2 = atom("q2t", "3", { col: PINK, strike: st >= 1 ? S2.beatStart + 1.0 : undefined })
        const b1 = atom("q1b", "3", { col: BLUE, strike: st >= 1 ? S2.beatStart + 1.0 : undefined })
        const one = (id: string) => atom(id, "1", { scale: 0.62, col: CHALK })
        // as on paper: the 1 is written over a struck top, and under a struck bottom
        const left = st >= 2 ? frac("q1", atom("q1t", "2", { col: BLUE }), stack("q1s", b1, one("o1"))) : frac("q1", atom("q1t", "2", { col: BLUE }), b1)
        const right = st >= 2 ? frac("q2", stack("q2s", one("o2"), t2), atom("q2b", "4", { col: PINK })) : frac("q2", t2, atom("q2b", "4", { col: PINK }))
        return row([left, op("qo", "\\times"), right, ...(st >= 2 ? [op("e", "="), fr("r", "2", "4"), op("e2", "="), fr("s", "1", "2")] : [])])
      }
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4,
  },
  watch("cancel-why", "Cancelling first gives smaller numbers, and the same answer.", S => {
    paper(S)
    S.eqFn = () => stack("w", row([prod("q", 2, 3, 3, 4), op("e", "="), fr("g", "6", "12"), op("e2", "="), fr("h", "1", "2")]), row([prod("p", 2, "1", "1", 4), op("f", "="), fr("i", "2", "4"), op("f2", "="), fr("j", "1", "2")]))
    look(S, ["eq"])
  }, 3.2),
  // s21_11 Q3(b)
  askFrac("s21-q3b", "Find $\\frac{2}{3}$ of $\\frac{6}{11}$.", paper, {
    top: 4, bot: 11, lowest: true, typed: "12\n33",
    lead: prod("q", 2, 3, 6, 11),
    walk: [
      { say: "“Of” means multiply.", tex: "\\frac{2}{3} \\times \\frac{6}{11}", show: lit("qo") },
      { say: "Multiply the tops, and multiply the bottoms.", tex: "\\frac{2 \\times 6}{3 \\times 11}", show: lit("q1t", "q2t") },
    ],
  }),
]

// ── 3. Mixed numbers ─────────────────────────────────────────────────────

/** A mixed number made improper, with the question kept above. */
function improperAsk(id: string, text: string, w: number, t: number, b: number, above: () => ENode): Beat {
  return askFrac(id, text, paper, {
    top: w * b + t, bot: b, lowest: true,
    lead: mixed("lm", w, t, b),
    above,
    slips: [{ v: `${t}/${b}`, say: `Don't forget the ${w === 1 ? "whole" : `$${w}$ wholes`}: $${w} \\times ${b}$ parts.` }],
    walk: [
      { say: `${w === 1 ? "The whole is" : `The $${w}$ wholes are`} $${w} \\times ${b}$ parts.`, tex: `${w} \\times ${b} = ${w * b}`, show: lit("lmw", "lmfb") },
      { say: `Add the top, $${t}$.`, tex: `${w * b} + ${t}`, show: lit("lmft") },
    ],
  })
}
/** The product (or quotient made a product), simplified, and as a mixed number when asked. */
function productAsk(id: string, text: string, a: number, b: number, c: number, d: number, o: { mixed?: boolean; above?: () => ENode } = {}): Beat {
  const t = a * c, bt = b * d
  return askFrac(id, text, paper, {
    top: t / gcd(t, bt), bot: bt / gcd(t, bt), lowest: true, mixed: o.mixed, typed: `${t}\n${bt}`,
    lead: prod("w", a, b, c, d),
    above: o.above,
    slips: [{ v: `${a * d}/${b * c}`, say: "Multiply top by top and bottom by bottom." }],
    walk: [
      { say: "Multiply the tops.", tex: `${a} \\times ${c}`, show: lit("w1t", "w2t") },
      { say: "Multiply the bottoms.", tex: `${b} \\times ${d}`, show: lit("w1b", "w2b") },
    ],
  })
}

const MIXED_MUL: Beat[] = [
  watch("s11", "Work out $1\\frac{3}{4} \\times \\frac{2}{9}$. Mixed numbers are made improper first.", S => {
    paper(S)
    S.eqFn = () => row([mixed("m", 1, 3, 4, { col: BLUE }), op("x", "\\times"), fr("f", "2", "9", { col: PINK })])
    look(S, ["eq"])
  }, 3),
  improperAsk("s11-imp", "Write $1\\frac{3}{4}$ as an improper fraction.", 1, 3, 4, () => row([mixed("m", 1, 3, 4, { col: BLUE }), op("x", "\\times"), fr("f", "2", "9", { col: PINK })])),
  productAsk("s11-q3b", "Now multiply, and simplify.", 7, 4, 2, 9, { above: () => row([mixed("m", 1, 3, 4), op("x", "\\times"), fr("f", "2", "9")]) }),
  improperAsk("w10-imp", "Work out $\\frac{2}{9} \\times 1\\frac{7}{8}$. First make $1\\frac{7}{8}$ improper.", 1, 7, 8, () => row([fr("f", "2", "9", { col: BLUE }), op("x", "\\times"), mixed("m", 1, 7, 8, { col: PINK })])),
  productAsk("w10-q1b", "Now multiply, and simplify.", 2, 9, 15, 8, { above: () => row([fr("f", "2", "9"), op("x", "\\times"), mixed("m", 1, 7, 8)]) }),
  improperAsk("s12-imp1", "Work out $1\\frac{2}{3} \\times 2\\frac{1}{4}$. First make $1\\frac{2}{3}$ improper.", 1, 2, 3, () => row([mixed("m", 1, 2, 3, { col: BLUE }), op("x", "\\times"), mixed("n", 2, 1, 4, { col: PINK })])),
  improperAsk("s12-imp2", "Now make $2\\frac{1}{4}$ improper.", 2, 1, 4, () => row([mixed("m", 1, 2, 3), op("e", "="), fr("f", "5", "3", { col: BLUE })])),
  productAsk("s12-q9b", "Now multiply, and give the answer as a mixed number.", 5, 3, 9, 4, { mixed: true, above: () => row([mixed("m", 1, 2, 3), op("x", "\\times"), mixed("n", 2, 1, 4)]) }),
  improperAsk("s23-imp", "Work out $1\\frac{1}{3} \\times \\frac{8}{9}$. First make $1\\frac{1}{3}$ improper.", 1, 1, 3, () => row([mixed("m", 1, 1, 3, { col: BLUE }), op("x", "\\times"), fr("f", "8", "9", { col: PINK })])),
  productAsk("s23-q10a", "Now multiply, and give the answer as a mixed number.", 4, 3, 8, 9, { mixed: true, above: () => row([mixed("m", 1, 1, 3), op("x", "\\times"), fr("f", "8", "9")]) }),
]

// ── 4. Reciprocals ───────────────────────────────────────────────────────

const RECIP: Beat[] = [
  {
    id: "flip",
    say: "Turn a fraction upside down, and you get its *reciprocal*.",
    enter: S => {
      paper(S)
      S.vals.st = 0
      later(S, 1.2, S2 => { eqSlow(S2.eq, 1.3); S2.vals.st = 1 })
      // the top and the bottom swap places, passing round each other
      S.eqFn = S2 => (S2.vals.st ? frac("f", atom("fb", "7", { col: PINK }), atom("ft", "2", { col: PINK })) : frac("f", atom("ft", "2", { col: PINK }), atom("fb", "7", { col: PINK })))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3.2,
  },
  watch("times1", "A number times its reciprocal is always $1$.", S => {
    paper(S)
    S.eqFn = () => row([fr("a", "2", "7"), op("x", "\\times"), fr("b", "7", "2", { col: PINK }), op("e", "="), fr("c", "14", "14"), op("e2", "="), atom("d", "1")])
    look(S, ["eq"])
  }, 3),
  askFrac("s25-q5a", "Write down the reciprocal of $7$.", paper, {
    top: 1, bot: 7, lowest: true,
    lead: row([atom("a", "\\text{reciprocal of }"), atom("b", "7")]),
    slips: [{ v: "7/1", say: "That is $7$ itself. Turn it upside down." }],
    walk: [
      { say: "$7$ is $\\frac{7}{1}$.", tex: "7 = \\frac{7}{1}", show: lit("b") },
      { say: "Turn it upside down.", tex: "\\frac{?}{?}", show: lit("b") },
    ],
  }),
]

// ── 5. Dividing ──────────────────────────────────────────────────────────

/** Tap the ÷: it turns into × and the second fraction turns upside down. */
function flipBeat(id: string, text: string, a: number | string, b: number | string, c: number | string, d: number | string, above?: () => ENode): Beat {
  return {
    id, say: text,
    enter: S => {
      paper(S)
      S.atomTaps = ["qo"]
      S.onAtomTap = S2 => {
        if (S2.got.has("flipped")) return
        S2.got.add("flipped")
        S2.flashGood = 1
        S2.touched = "eq"
        eqSlow(S2.eq, 1.3)
      }
      S.eqFn = S2 => {
        const f = S2.got.has("flipped")
        const second = f ? frac("q2", atom("q2b", String(d), { col: PINK }), atom("q2t", String(c), { col: PINK })) : frac("q2", atom("q2t", String(c), { col: PINK }), atom("q2b", String(d), { col: PINK }))
        const line = row([fr("q1", a, b, { col: BLUE }), op("qo", f ? "\\times" : "\\div", { col: f ? undefined : YELLOW, pulse: !f }), second])
        return above ? stack("w", above(), line) : line
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("flipped"),
    advanceAfter: 2600,
  }
}

const DIV: Beat[] = [
  {
    id: "fit2",
    say: "How many $\\frac{1}{3}$s fit into $2$?",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      const B = bars(S, [{ id: "a", n: 3, wholes: 2 }], [{ id: "la", bar: "a", from: 0, to: 0, col: BLUE }])
      for (let k = 1; k <= 6; k++) later(S, 0.4 + k * 0.6, () => { B.segs = [{ id: "la", bar: "a", from: 0, to: k / 3, col: BLUE }]; S.vals.k = k })
      S.eqFn = S2 => (S2.vals.k ? atom("c", String(S2.vals.k), { col: BLUE }) : null)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.8,
  },
  watch("six", "$6$ of them. So $2 \\div \\frac{1}{3} = 6$, the same as $2 \\times 3$.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    bars(S, [{ id: "a", n: 3, wholes: 2 }], [{ id: "la", bar: "a", from: 0, to: 2, col: BLUE }])
    S.eqFn = () => row([atom("a", "2"), op("d", "\\div"), fr("b", "1", "3", { col: PINK }), op("e", "="), atom("c", "6"), op("e2", "="), atom("f", "2"), op("x", "\\times"), atom("g", "3", { col: PINK })])
    look(S, ["eq"])
  }, 3.4),
  ask("eighths", "How many $\\frac{1}{8}$s fit into $\\frac{3}{4}$?", S => {
    resetBeat(S)
    room(S, true, 2.4)
    const B = bars(S, [{ id: "a", n: 4, wholes: 1 }], [{ id: "la", bar: "a", from: 0, to: 0.75, col: BLUE }])
    later(S, 1.0, () => { B.bars[0].n = 8 })
  }, {
    answer: 6,
    form: (_S, box) => row([fr("a", "3", "4", { col: BLUE }), op("d", "\\div"), fr("b", "1", "8", { col: PINK }), op("e", "="), box]),
    walk: [
      { say: "The bar is cut into eighths now.", show: S => { const b = S.bars?.bars[0]; if (b) b.pulse = true } },
      { say: "Count the eighths in the lit part.", show: S => { const b = S.bars?.bars[0]; if (b) b.pulse = false; const sg = S.bars?.segs[0]; if (sg) sg.pulse = true } },
    ],
  }),
  watch("same-as", "$\\frac{3}{4} \\div \\frac{1}{8} = 6$, the same as $\\frac{3}{4} \\times 8$.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    bars(S, [{ id: "a", n: 8, wholes: 1 }], [{ id: "la", bar: "a", from: 0, to: 0.75, col: BLUE }])
    S.eqFn = () => row([fr("a", "3", "4", { col: BLUE }), op("d", "\\div"), fr("b", "1", "8", { col: PINK }), op("e", "="), fr("c", "3", "4", { col: BLUE }), op("x", "\\times"), fr("g", "8", "1", { col: PINK })])
    look(S, ["eq"])
  }, 3.4),
  watch("div-rule", "Dividing by a fraction is the same as multiplying by its reciprocal.", S => {
    resetBeat(S)
    room(S, false, 0)
    S.card = { numbered: true, lit: null, lines: ["Keep the first fraction.", "Change $\\div$ to $\\times$.", "Turn the second fraction upside down.", "Multiply."] }
    look(S)
  }, 4),
  // s24_12 Q7(a)
  flipBeat("s24-flip", "Work out $\\frac{2}{7} \\div \\frac{1}{3}$. Tap the $\\div$ to change it.", 2, 7, 1, 3),
  productAsk("s24-q7a", "Now multiply.", 2, 7, 3, 1, { above: () => prod("q", 2, 7, 1, 3, "÷") }),
  // s16_11 Q2(b)
  flipBeat("s16-flip", "Work out $\\frac{1}{3} \\div \\frac{7}{9}$. Tap the $\\div$.", 1, 3, 7, 9),
  productAsk("s16-q2b", "Now multiply, and simplify.", 1, 3, 9, 7, { above: () => prod("q", 1, 3, 7, 9, "÷") }),
  // s20_11 Q1(b)
  watch("s20", "Work out $\\frac{3}{8} \\div 6$. A whole number is itself over $1$: $6 = \\frac{6}{1}$.", S => {
    paper(S)
    S.eqFn = () => row([fr("q1", "3", "8", { col: BLUE }), op("qo", "\\div"), atom("n", "6", { col: PINK }), op("e", "="), fr("q1b", "3", "8", { col: BLUE }), op("qo2", "\\div"), fr("q2", "6", "1", { col: PINK })])
    look(S, ["eq"])
  }, 3.4),
  flipBeat("s20-flip", "Tap the $\\div$.", 3, 8, 6, 1),
  productAsk("s20-q1b", "Now multiply, and simplify.", 3, 8, 1, 6, { above: () => row([fr("a", "3", "8"), op("d", "\\div"), atom("b", "6")]) }),
  // w22_12 Q6(b)
  askFrac("w22-q6b", "Now on your own: $\\frac{3}{10} \\div 6$, in its simplest form.", paper, {
    top: 1, bot: 20, lowest: true, typed: "3\n60",
    lead: row([fr("q1", "3", "10", { col: BLUE }), op("qo", "\\div"), atom("n", "6", { col: PINK })]),
    slips: [{ v: "18/10", say: "We divide by $6$, so multiply by $\\frac{1}{6}$." }, { v: "9/5", say: "We divide by $6$, so multiply by $\\frac{1}{6}$." }],
    walk: [
      { say: "$6 = \\frac{6}{1}$, so its reciprocal is $\\frac{1}{6}$.", tex: "\\frac{3}{10} \\times \\frac{1}{6}", show: lit("n") },
      { say: "Multiply the tops, and multiply the bottoms.", tex: "\\frac{3 \\times 1}{10 \\times 6}", show: lit("q1t", "q1b") },
    ],
  }),
]

// ── 6. Dividing mixed numbers ────────────────────────────────────────────

/** A division of a mixed number by a fraction: make it improper, flip, multiply (mixed answer). */
function mixedDiv(key: string, w: number, t: number, b: number, c: number, d: number, first: string): Beat[] {
  const q = () => row([mixed("m", w, t, b, { col: BLUE }), op("o", "\\div"), fr("f", c, d, { col: PINK })])
  const T = w * b + t
  return [
    improperAsk(`${key}-imp`, first, w, t, b, q),
    flipBeat(`${key}-flip`, "Now tap the $\\div$.", T, b, c, d, q),
    productAsk(`${key}-q`, "Now multiply, and give the answer as a mixed number.", T, b, d, c, { mixed: true, above: q }),
  ]
}

const MIXED_DIV: Beat[] = [
  ...mixedDiv("w22b", 1, 3, 5, 4, 7, "Work out $1\\frac{3}{5} \\div \\frac{4}{7}$. First make $1\\frac{3}{5}$ improper."),
  ...mixedDiv("w24", 2, 1, 5, 3, 4, "Work out $2\\frac{1}{5} \\div \\frac{3}{4}$. First make $2\\frac{1}{5}$ improper."),
  ...mixedDiv("w25", 1, 2, 5, 3, 10, "Work out $1\\frac{2}{5} \\div \\frac{3}{10}$. First make $1\\frac{2}{5}$ improper."),
  improperAsk("s14-imp1", "Work out $5\\frac{1}{3} \\div 1\\frac{3}{5}$. First make $5\\frac{1}{3}$ improper.", 5, 1, 3, () => row([mixed("m", 5, 1, 3, { col: BLUE }), op("o", "\\div"), mixed("n", 1, 3, 5, { col: PINK })])),
  improperAsk("s14-imp2", "Now make $1\\frac{3}{5}$ improper.", 1, 3, 5, () => row([mixed("m", 5, 1, 3), op("e", "="), fr("f", "16", "3", { col: BLUE })])),
  flipBeat("s14-flip", "Now tap the $\\div$.", 16, 3, 8, 5, () => row([mixed("m", 5, 1, 3), op("o", "\\div"), mixed("n", 1, 3, 5)])),
  productAsk("s14-q9b", "Now multiply, and give the answer as a mixed number.", 16, 3, 5, 8, { mixed: true, above: () => row([mixed("m", 5, 1, 3), op("o", "\\div"), mixed("n", 1, 3, 5)]) }),
]

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, we multiply the tops and the bottoms, and dividing is multiplying by the reciprocal.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.eqFn = () => stack("w", row([prod("a", 2, 3, 3, 4), op("e", "="), fr("b", "6", "12")]), row([fr("c", "2", "7"), op("d", "\\div"), fr("f", "1", "3"), op("e2", "="), fr("g", "2", "7"), op("x", "\\times"), fr("h", "3", "1")]))
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...OF, ...MUL, ...MIXED_MUL, ...RECIP, ...DIV, ...MIXED_DIV, ...END]
void CHALK
void say

const PARTS: [string, string][] = [
  ["dots15", "A fraction of an amount"],
  ["third", "Multiplying fractions"],
  ["s11", "Multiplying mixed numbers"],
  ["flip", "Reciprocals"],
  ["fit2", "Dividing fractions"],
  ["w22b-imp", "Dividing mixed numbers"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = BEATS_LIST
