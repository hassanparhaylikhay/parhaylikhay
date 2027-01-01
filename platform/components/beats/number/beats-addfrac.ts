/**
 * Adding and subtracting fractions (1.6), on the number board.
 *
 * Same bottoms first: 1/5 + 2/5, the pink parts slide onto the blue bar,
 * three fifths (not tenths: those parts are smaller). Different bottoms:
 * 1/2 and 1/3 can't be counted together until both bars are cut into the
 * same parts (the student taps each bar until the cuts line up: sixths, or
 * twelfths, both carried). Then the written method, a line at a time: the
 * smallest common bottom (the LCM), each top, then add the tops (s12_12
 * Q9(a), s21_11 Q3(a), s14_12 Q9(a)). Taking away (w22_11 Q7(a), s16_11
 * Q2(a), w22_12 Q6(a), then s11_12 Q3(a) and s18_11 Q2(b) in one go). An
 * answer over one becomes a mixed number (w24_12 Q7). Mixed numbers go
 * improper first (s23_12 Q8, w25_11 Q13, w10_12 Q1(a)). A story: Kate's
 * grapes (s23_11 Q10(b)).
 *
 * Colours: the first fraction blue, the second pink, the common bottom
 * yellow while it is found, results white, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, type Bar, type BSeg, BLUE, PINK, CHALK, YELLOW, QUIET, resetBeat, bars, barOf, later, say, lcm } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, askBoxes, askFrac, multiBox, fr, mixed, stack, lit, inQuestion, qIntro, writeOn, withSay } from "./kit"

// ── boards ───────────────────────────────────────────────────────────────

function barBoard(S: Scene, list: Bar[], segs: BSeg[] = [], o: { keys?: boolean } = {}) {
  resetBeat(S)
  room(S, o.keys ?? false, 2.4)
  return bars(S, list, segs)
}
/** Two bars: a/n1 blue and b/n2 pink, with their fractions written beside them. */
function pair(S: Scene, a: number, n1: number, b: number, n2: number, o: { keys?: boolean; cut1?: number; cut2?: number } = {}) {
  return barBoard(S, [
    { id: "a", n: o.cut1 ?? n1, wholes: 1, label: `\\dfrac{${a}}{${n1}}`, labelCol: BLUE },
    { id: "b", n: o.cut2 ?? n2, wholes: 1, label: `\\dfrac{${b}}{${n2}}`, labelCol: PINK },
  ], [{ id: "la", bar: "a", from: 0, to: a / n1, col: BLUE }, { id: "lb", bar: "b", from: 0, to: b / n2, col: PINK }], o)
}
/** The board with no picture, keeping the keypad's room (written working only). */
const paper = (S: Scene) => { resetBeat(S); room(S, true, 2.4) }

/** a/b + c/d (or −), each in its colour. */
const sum = (id: string, a: number | string, b: number | string, c: number | string, d: number | string, sign: "+" | "-", o: { tail?: ENode[]; lit?: "b" | "d" } = {}): ENode =>
  row([fr(`${id}1`, a, b, { col: BLUE, bpulse: o.lit === "b" }), op(`${id}o`, sign), fr(`${id}2`, c, d, { col: PINK, bpulse: o.lit === "d" }), ...(o.tail ?? [])])

// ── the written method, step by step ─────────────────────────────────────

/** The smallest bottom both go into (the LCM). A bigger common bottom is the right kind, not the smallest: a calm "not yet". */
function bottomAsk(id: string, a: number, b: number, c: number, d: number, sign: "+" | "-", board0: (S: Scene) => void = paper): Beat {
  const L = lcm(b, d)
  return ask(id, `To ${sign === "+" ? "add" : "take away"}, the bottoms must match. What is the smallest bottom both $${b}$ and $${d}$ go into?`, board0, {
    answer: L,
    above: () => sum("q", a, b, c, d, sign),
    lead: "\\text{bottom}",
    onWrong: (S, as) => {
      const v = Number(as)
      // a bigger bottom they both go into is the right kind: not wrong, just not the smallest
      if (v > L && v % b === 0 && v % d === 0) { S.input!.state = "idle"; S.input!.fresh = true; say(S, `$${v}$ works, but there is a smaller one.`, "calm", 4) }
      else if (v % b && v % d) say(S, `Neither $${b}$ nor $${d}$ goes into $${v}$.`, "wrong", 3.6)
      else if (v % b) say(S, `$${d}$ goes into $${v}$, but $${b}$ doesn't.`, "wrong", 3.6)
      else if (v % d) say(S, `$${b}$ goes into $${v}$, but $${d}$ doesn't.`, "wrong", 3.6)
    },
    walk: [
      { say: `List the multiples of $${d}$.`, show: lit("q2b"), tex: Array.from({ length: Math.min(6, L / d + 1) }, (_, i) => (i + 1) * d).join(",\\ ") },
      { say: `Which is the first one that $${b}$ goes into?`, tex: `${b} \\times ?`, show: lit("q1b") },
    ],
  })
}
/** Both tops over the common bottom: [ ]/L ± [ ]/L. */
function topsAsk(id: string, a: number, b: number, c: number, d: number, sign: "+" | "-", board0: (S: Scene) => void = paper): Beat {
  const L = lcm(b, d), t1 = a * (L / b), t2 = c * (L / d)
  return askBoxes(id, `Now write each fraction over $${L}$.`, board0, {
    n: 2, shape: "split", typed: `${t1}\n${t2}`, answer: t1,
    check: (_S, [x, y]) => {
      if (x === t1 && y === t2) return { v: "right" }
      if (x !== t1) return { v: "wrong", say: `$${b}$ was multiplied by $${L / b}$ to make $${L}$. Do the same to the top, $${a}$.` }
      return { v: "wrong", say: `$${d}$ was multiplied by $${L / d}$ to make $${L}$. Do the same to the top, $${c}$.` }
    },
    above: () => sum("q", a, b, c, d, sign),
    form: S => row([frac("t1", multiBox(S, 0), atom("t1b", String(L), { col: YELLOW })), op("to", sign), frac("t2", multiBox(S, 1), atom("t2b", String(L), { col: YELLOW }))]),
    walk: [
      { say: `$${b}$ times what makes $${L}$? Multiply the top $${a}$ by the same.`, show: lit("q1t", "q1b"), tex: `\\frac{${a} \\times ${L / b}}{${b} \\times ${L / b}}` },
      { say: `$${d}$ times what makes $${L}$? Multiply the top $${c}$ by the same.`, show: lit("q2t", "q2b"), tex: `\\frac{${c} \\times ${L / d}}{${d} \\times ${L / d}}` },
    ],
  })
}
/** Add (or take away) the tops: the answer, simplified (and as a mixed number when asked). */
function resultAsk(id: string, text: string, a: number, b: number, c: number, d: number, sign: "+" | "-", o: { mixed?: boolean; board0?: (S: Scene) => void; then?: (S: Scene) => void } = {}): Beat {
  const L = lcm(b, d), t1 = a * (L / b), t2 = c * (L / d)
  const top = sign === "+" ? t1 + t2 : t1 - t2
  return askFrac(id, text, o.board0 ?? paper, {
    top, bot: L, lowest: true, mixed: o.mixed,
    lead: sum("w", t1, L, t2, L, sign),
    above: () => sum("q", a, b, c, d, sign),
    slips: [{ v: `${top}/${L * 2}`, say: "The bottom stays the same. Only the tops are added." }, { v: `${sign === "+" ? t1 - t2 : t1 + t2}/${L}`, say: sign === "+" ? "Add the tops." : "Take the second top away from the first." }],
    walk: [
      { say: `The bottom stays $${L}$.`, tex: `\\frac{?}{${L}}`, show: lit("w1b", "w2b") },
      { say: sign === "+" ? "Add the tops." : "Take the second top away from the first.", tex: `${t1} ${sign} ${t2}`, show: lit("w1t", "w2t") },
    ],
    then: o.then,
  })
}
/** A whole question at once, for a student who has the method: the walk is the method. */
function wholeAsk(id: string, text: string, a: number, b: number, c: number, d: number, sign: "+" | "-"): Beat {
  const L = lcm(b, d), t1 = a * (L / b), t2 = c * (L / d)
  const top = sign === "+" ? t1 + t2 : t1 - t2
  const walk: Walk = [
    { say: `The smallest bottom both $${b}$ and $${d}$ go into is $${L}$.`, tex: `\\text{bottom} = ${L}`, show: lit("q1b", "q2b") },
    { say: `Write each fraction over $${L}$.`, tex: `\\frac{${t1}}{${L}} ${sign} \\frac{${t2}}{${L}}`, show: lit("q1t", "q1b", "q2t", "q2b") },
    { say: sign === "+" ? "Add the tops." : "Take the second top away from the first.", tex: `\\frac{${t1} ${sign} ${t2}}{${L}}`, show: lit("q1t", "q2t") },
  ]
  return askFrac(id, text, paper, { top, bot: L, lowest: true, lead: sum("q", a, b, c, d, sign), walk })
}
const intro = (id: string, a: number, b: number, c: number, d: number, sign: "+" | "-") =>
  qIntro(id, S => { paper(S); S.eqFn = () => sum("q", a, b, c, d, sign) })
/** The written question as given (with mixed numbers), then a second line written under it: the same sum, improper. The first line keeps still. */
function improperNow(id: string, text: string, given: () => ENode, a: number, b: number, c: number, d: number, sign: "+" | "-"): Beat {
  return {
    id, say: text,
    enter: S => {
      paper(S)
      // written a piece at a time under the question: =, the first fraction, the sign, the second
      const pieces = [
        { node: op("e2", "="), tex: "=", sign: true },
        { node: fr("q1", a, b, { col: BLUE }), tex: `\\dfrac{${a}}{${b}}` },
        { node: op("qo", sign), tex: sign, sign: true },
        { node: fr("q2", c, d, { col: PINK }), tex: `\\dfrac{${c}}{${d}}` },
      ]
      S.vals.k = 0
      ;[1.4, 2.4, 3.4, 4.2].forEach((t, i) => later(S, t, S2 => { S2.vals.k = i + 1 }))
      S.eqFn = S2 => stack("w", given(), writeOn(pieces, S2.vals.k))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.6,
  }
}
/** "So what is a/b + c/d?" */
const soWhat = (a: string, sign: "+" | "-", c: string, tail = "") => `So what is $${a} ${sign} ${c}$${tail}?`

// ── 1. The same bottom ───────────────────────────────────────────────────

const SAME: Beat[] = [
  watch("add15", "Let's add $\\frac{1}{5} + \\frac{2}{5}$.", S => {
    pair(S, 1, 5, 2, 5)
    S.eqFn = () => sum("s", 1, 5, 2, 5, "+")
    look(S, ["eq"])
  }, 3.4),
  {
    id: "slide",
    say: "The pink parts slide onto the blue bar.",
    enter: S => {
      pair(S, 1, 5, 2, 5)
      later(S, 1.2, S2 => { const sg = S2.bars?.segs.find(x => x.id === "lb"); if (sg) { sg.bar = "a"; sg.from = 0.2; sg.to = 0.6 } })
      later(S, 3.4, S2 => { const b = barOf(S2, "b"); if (b) b.op = 0.25 })
      S.eqFn = () => sum("s", 1, 5, 2, 5, "+")
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.8,
  },
  watch("three5", "That makes $3$ fifths: $\\frac{3}{5}$.", S => {
    const B = barBoard(S, [{ id: "a", n: 5, wholes: 1 }], [{ id: "la", bar: "a", from: 0, to: 0.2, col: BLUE }, { id: "lb", bar: "a", from: 0.2, to: 0.6, col: PINK }])
    void B
    S.eqFn = () => sum("s", 1, 5, 2, 5, "+", { tail: [op("e", "="), fr("r", "3", "5")] })
    look(S, ["eq"])
  }, 3.4),
  watch("stay5", "The parts are still fifths, so the bottom stays $5$. Only the tops are added.", S => {
    barBoard(S, [{ id: "a", n: 5, wholes: 1, pulse: true }], [{ id: "la", bar: "a", from: 0, to: 0.2, col: BLUE }, { id: "lb", bar: "a", from: 0.2, to: 0.6, col: PINK }])
    S.eqFn = () => row([fr("s1", "1", "5", { col: BLUE, bpulse: true }), op("so", "+"), fr("s2", "2", "5", { col: PINK, bpulse: true }), op("e", "="), fr("r", "3", "5", { bpulse: true })])
    look(S, ["eq"])
  }, 3.4),
  watch("not10", "It is not $\\frac{3}{10}$. Tenths are smaller parts, so $\\frac{3}{10}$ is much less.", S => {
    barBoard(S, [{ id: "a", n: 5, wholes: 1, label: "\\dfrac{3}{5}" }, { id: "c", n: 10, wholes: 1, label: "\\dfrac{3}{10}", labelCol: QUIET }], [
      { id: "la", bar: "a", from: 0, to: 0.2, col: BLUE }, { id: "lb", bar: "a", from: 0.2, to: 0.6, col: PINK },
      { id: "lc", bar: "c", from: 0, to: 0.3, col: CHALK, op: 0.2 },
    ])
    look(S)
  }, 3.6),
  askFrac("a37", "Work out $\\frac{3}{7} + \\frac{2}{7}$.", S => { pair(S, 3, 7, 2, 7, { keys: true }) }, {
    top: 5, bot: 7, lowest: true, lead: sum("q", 3, 7, 2, 7, "+"),
    slips: [{ v: "5/14", say: "The parts are still sevenths, so the bottom stays $7$." }],
    walk: [
      { say: "The parts are sevenths, so the bottom stays $7$.", show: S => { const b = barOf(S, "a"); if (b) b.pulse = true } },
      { say: "Add the tops.", tex: "3 + 2", show: S => { const b = barOf(S, "a"); if (b) b.pulse = false; S.eqLit = ["q1t", "q2t"] } },
    ],
  }),
  askFrac("s59", "Work out $\\frac{5}{9} - \\frac{1}{9}$.", S => { pair(S, 5, 9, 1, 9, { keys: true }) }, {
    top: 4, bot: 9, lowest: true, lead: sum("q", 5, 9, 1, 9, "-"),
    slips: [{ v: "4/0", say: "The bottom stays $9$. Only the tops are taken away." }],
    walk: [
      { say: "The parts are ninths, so the bottom stays $9$.", tex: "\\frac{?}{9}", show: lit("q1b", "q2b") },
      { say: "Take $1$ ninth away from $5$ ninths.", tex: "5 - 1", show: lit("q1t", "q2t") },
    ],
  }),
]

// ── 2. Different bottoms ─────────────────────────────────────────────────

const STEPS_A = [2, 4, 6, 8, 10, 12], STEPS_B = [3, 6, 9, 12]
const DIFF: Beat[] = [
  watch("half-third", "Now we add $\\frac{1}{2}$ and $\\frac{1}{3}$.", S => {
    pair(S, 1, 2, 1, 3)
    S.eqFn = () => sum("s", 1, 2, 1, 3, "+")
    look(S, ["eq"])
  }, 3.4),
  watch("diff", "Halves and thirds are different sizes, so we can't count them together.", S => {
    const B = pair(S, 1, 2, 1, 3)
    B.bars.forEach(b => { b.pulse = true })
    look(S)
  }, 3.2),
  {
    id: "recut",
    say: "Tap each bar to cut its parts smaller, until the cuts line up.",
    enter: S => {
      const B = pair(S, 1, 2, 1, 3)
      B.bars.forEach(b => { b.tap = "bar" })
      S.onBarTap = (S2, id) => {
        if (S2.got.has("done")) return
        const b = barOf(S2, id)
        if (!b) return
        const steps = id === "a" ? STEPS_A : STEPS_B
        b.n = steps[(steps.indexOf(b.n) + 1) % steps.length]
        const a = barOf(S2, "a")!, c = barOf(S2, "b")!
        if (a.n === c.n) {
          S2.got.add("done")
          S2.mem.cd = a.n
          a.tap = undefined; c.tap = undefined
          S2.flashGood = 1; S2.touched = "a"
          say(S2, a.n === 6 ? "Both are cut into sixths." : `Both are cut into ${a.n === 12 ? "twelfths" : `$${a.n}$ parts`}. That works too.`, "calm", 600)
        }
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: 2600,
  },
  {
    id: "count",
    say: "Now the parts are the same size, so we can count them together.",
    enter: S => {
      const n = S.mem.cd || 6
      pair(S, 1, 2, 1, 3, { cut1: n, cut2: n })
      later(S, 1.4, S2 => { const sg = S2.bars?.segs.find(x => x.id === "lb"); if (sg) { sg.bar = "a"; sg.from = 0.5; sg.to = 0.5 + 1 / 3 } })
      later(S, 3.6, S2 => { const b = barOf(S2, "b"); if (b) b.op = 0.25 })
      S.eqFn = () => sum("s", n / 2, n, n / 3, n, "+", { tail: [op("e", "="), fr("r", String((5 * n) / 6), String(n))] })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.2,
  },
  watch("lcm6", "$6$ is the LCM of $2$ and $3$: the smallest bottom both go into.", S => {
    barBoard(S, [{ id: "a", n: 6, wholes: 1 }], [{ id: "la", bar: "a", from: 0, to: 0.5, col: BLUE }, { id: "lb", bar: "a", from: 0.5, to: 5 / 6, col: PINK }])
    S.eqFn = () => sum("s", 3, 6, 2, 6, "+", { tail: [op("e", "="), fr("r", "5", "6")] })
    look(S, ["eq"])
  }, 3.4),
]

// ── 3. The written method ────────────────────────────────────────────────

const Q_S12 = "Evaluate $\\dfrac{2}{5} + \\dfrac{3}{8}$."
const Q_S21 = "Work out $\\dfrac{3}{7} + \\dfrac{2}{5}$."
const Q_S14 = "Evaluate $\\dfrac{1}{7} + \\dfrac{3}{4}$."

const WRITTEN: Beat[] = [
  // s12_12 Q9(a)
  ...inQuestion(Q_S12, [
    intro("s12", 2, 5, 3, 8, "+"),
    bottomAsk("s12-bottom", 2, 5, 3, 8, "+"),
    topsAsk("s12-tops", 2, 5, 3, 8, "+"),
    resultAsk("s12-q9a", soWhat("\\frac{2}{5}", "+", "\\frac{3}{8}") + " Add the tops.", 2, 5, 3, 8, "+"),
  ]),
  watch("steps", "Here are the steps.", S => {
    resetBeat(S)
    room(S, false, 0)
    S.card = { numbered: true, lit: null, lines: ["Find the smallest bottom both go into.", "Write each fraction over it.", "Add or take away the tops. The bottom stays.", "Simplify if you can."] }
    look(S)
  }, 4.4),
  // s21_11 Q3(a)
  ...inQuestion(Q_S21, [
    intro("s21", 3, 7, 2, 5, "+"),
    bottomAsk("s21-bottom", 3, 7, 2, 5, "+"),
    topsAsk("s21-tops", 3, 7, 2, 5, "+"),
    resultAsk("s21-q3a", soWhat("\\frac{3}{7}", "+", "\\frac{2}{5}"), 3, 7, 2, 5, "+"),
  ]),
  // s14_12 Q9(a)
  ...inQuestion(Q_S14, [
    intro("s14", 1, 7, 3, 4, "+"),
    bottomAsk("s14-bottom", 1, 7, 3, 4, "+"),
    topsAsk("s14-tops", 1, 7, 3, 4, "+"),
    resultAsk("s14-q9a", soWhat("\\frac{1}{7}", "+", "\\frac{3}{4}"), 1, 7, 3, 4, "+"),
  ]),
]

// ── 4. Taking away ───────────────────────────────────────────────────────

const Q_W22 = "Work out $\\dfrac{7}{8} - \\dfrac{3}{4}$."
const Q_S16 = "Evaluate $\\dfrac{2}{3} - \\dfrac{5}{8}$."
const Q_W22B = "Work out $\\dfrac{11}{15} - \\dfrac{2}{3}$."
const Q_S11 = "Evaluate $\\dfrac{2}{3} - \\dfrac{3}{8}$."
const Q_S18 = "Work out $\\dfrac{3}{5} - \\dfrac{2}{7}$. Give your answer as a fraction in its simplest form."

const TAKE: Beat[] = [
  // w22_11 Q7(a)
  ...inQuestion(Q_W22, [
    qIntro("w22", S => { pair(S, 7, 8, 3, 4); S.eqFn = () => sum("q", 7, 8, 3, 4, "-") }),
    ask("w22-38", "To take away, the parts must be the same size. Quarters cut in half are eighths. What is $\\frac{3}{4}$ in eighths?", S => { pair(S, 7, 8, 3, 4, { keys: true }); later(S, 1.6, S2 => { const b = barOf(S2, "b"); if (b) b.n = 8 }) }, {
      answer: 6,
      form: (_S, box) => row([fr("a", "3", "4", { col: PINK }), op("e", "="), frac("b", box, atom("bb", "8", { col: YELLOW }))]),
      walk: [
        { say: "Each quarter is cut into $2$ eighths.", show: S => { const b = barOf(S, "b"); if (b) b.pulse = true } },
        { say: "So the top is multiplied by $2$ as well.", tex: "3 \\times 2", show: S => { const b = barOf(S, "b"); if (b) b.pulse = false } },
      ],
    }),
    askFrac("w22-q7a", soWhat("\\frac{7}{8}", "-", "\\frac{3}{4}"), S => {
      pair(S, 7, 8, 3, 4, { keys: true, cut2: 8 })
    }, {
      top: 1, bot: 8, lowest: true,
      lead: sum("w", 7, 8, 6, 8, "-"),
      above: () => sum("q", 7, 8, 3, 4, "-"),
      then: S => { const sg = S.bars?.segs.find(x => x.id === "la"); if (sg) { sg.from = 6 / 8; sg.to = 7 / 8 } },
      walk: [
        { say: "The bottom stays $8$.", tex: "\\frac{?}{8}", show: lit("w1b", "w2b") },
        { say: "Take $6$ eighths away from $7$ eighths.", tex: "7 - 6", show: lit("w1t", "w2t") },
      ],
    }),
  ]),
  // s16_11 Q2(a)
  ...inQuestion(Q_S16, [
    intro("s16", 2, 3, 5, 8, "-"),
    bottomAsk("s16-bottom", 2, 3, 5, 8, "-"),
    topsAsk("s16-tops", 2, 3, 5, 8, "-"),
    resultAsk("s16-q2a", soWhat("\\frac{2}{3}", "-", "\\frac{5}{8}") + " Take the second top away from the first.", 2, 3, 5, 8, "-"),
  ]),
  // w22_12 Q6(a): fewer steps now
  ...inQuestion(Q_W22B, [
    intro("w22b", 11, 15, 2, 3, "-"),
    bottomAsk("w22b-bottom", 11, 15, 2, 3, "-"),
    resultAsk("w22b-q6a", "$\\frac{2}{3} = \\frac{10}{15}$. " + soWhat("\\frac{11}{15}", "-", "\\frac{2}{3}"), 11, 15, 2, 3, "-"),
  ]),
  // s11_12 Q3(a) and s18_11 Q2(b): the whole question at once
  ...inQuestion(Q_S11, [
    intro("s11", 2, 3, 3, 8, "-"),
    wholeAsk("s11-q3a", "Now on your own. " + soWhat("\\frac{2}{3}", "-", "\\frac{3}{8}"), 2, 3, 3, 8, "-"),
  ]),
  ...inQuestion(Q_S18, [
    intro("s18", 3, 5, 2, 7, "-"),
    wholeAsk("s18-q2b", "On your own again. " + soWhat("\\frac{3}{5}", "-", "\\frac{2}{7}"), 3, 5, 2, 7, "-"),
  ]),
]

// ── 5. More than one ─────────────────────────────────────────────────────

const Q_W24 = "Work out $\\dfrac{3}{4} + \\dfrac{5}{6}$. Give your answer as a mixed number in its simplest form."

const OVER: Beat[] = [
  // w24_12 Q7
  ...inQuestion(Q_W24, [
    intro("w24", 3, 4, 5, 6, "+"),
    bottomAsk("w24-bottom", 3, 4, 5, 6, "+"),
    topsAsk("w24-tops", 3, 4, 5, 6, "+"),
    resultAsk("w24-q7", soWhat("\\frac{3}{4}", "+", "\\frac{5}{6}", " as a mixed number"), 3, 4, 5, 6, "+", {
      mixed: true,
      board0: S => {
        resetBeat(S)
        room(S, true, 2.4)
        bars(S, [{ id: "a", n: 12, wholes: 2 }], [{ id: "la", bar: "a", from: 0, to: 9 / 12, col: BLUE }, { id: "lb", bar: "a", from: 9 / 12, to: 19 / 12, col: PINK }])
      },
    }),
  ]),
]

// ── 6. Mixed numbers ─────────────────────────────────────────────────────

/** A mixed number made improper: whole × bottom + top, over the bottom. */
function improperAsk(id: string, text: string, w: number, t: number, b: number, above?: () => ENode): Beat {
  return askFrac(id, text, paper, {
    top: w * b + t, bot: b, lowest: true,
    lead: mixed("lm", w, t, b),
    above,
    slips: [{ v: `${t}/${b}`, say: `Don't forget the ${w === 1 ? "whole" : `$${w}$ wholes`}: ${w === 1 ? "it is" : "they are"} $${w * b}$ parts.` }],
    walk: [
      { say: `${w === 1 ? "The whole is" : `The $${w}$ wholes are`} $${w} \\times ${b}$ parts.`, tex: `${w} \\times ${b} = ${w * b}`, show: lit("lmw", "lmfb") },
      { say: `Add the top, $${t}$.`, tex: `${w * b} + ${t}`, show: lit("lmft") },
    ],
  })
}

const Q_S23 = "Work out $1\\dfrac{3}{4} + \\dfrac{5}{6}$. Give your answer as a mixed number in its simplest form."
const Q_W25 = "Work out $2\\dfrac{2}{3} + 3\\dfrac{3}{4}$. Give your answer as a mixed number in its simplest form."
const Q_W10 = "Evaluate $3\\dfrac{1}{7} - 2\\dfrac{1}{3}$."
const S23_GIVEN = () => row([mixed("m", 1, 3, 4, { col: BLUE }), op("o", "+"), fr("f", "5", "6", { col: PINK })])
const W25_GIVEN = () => row([mixed("m", 2, 2, 3, { col: BLUE }), op("o", "+"), mixed("n", 3, 3, 4, { col: PINK })])
const W10_GIVEN = () => row([mixed("m", 3, 1, 7, { col: BLUE }), op("o", "-"), mixed("n", 2, 1, 3, { col: PINK })])

const MIXED: Beat[] = [
  // s23_12 Q8
  ...inQuestion(Q_S23, [
    qIntro("s23", S => { paper(S); S.eqFn = S23_GIVEN }),
    watch("s23-improper", "With mixed numbers, we make them improper first.", S => {
      paper(S)
      S.eqFn = () => row([mixed("m", 1, 3, 4, { col: BLUE, pulse: true }), op("o", "+"), fr("f", "5", "6", { col: PINK })])
      look(S, ["eq"])
    }, 3.6),
    improperAsk("s23-imp", "Write $1\\frac{3}{4}$ as an improper fraction.", 1, 3, 4, S23_GIVEN),
    improperNow("s23-now", "So the question becomes $\\frac{7}{4} + \\frac{5}{6}$.", S23_GIVEN, 7, 4, 5, 6, "+"),
    bottomAsk("s23-bottom", 7, 4, 5, 6, "+"),
    topsAsk("s23-tops", 7, 4, 5, 6, "+"),
    resultAsk("s23-q8", soWhat("1\\frac{3}{4}", "+", "\\frac{5}{6}", " as a mixed number"), 7, 4, 5, 6, "+", { mixed: true }),
  ]),
  // w25_11 Q13
  ...inQuestion(Q_W25, [
    qIntro("w25", S => { paper(S); S.eqFn = W25_GIVEN }),
    improperAsk("w25-imp1", "Both are mixed numbers, so both become improper. Make $2\\frac{2}{3}$ improper.", 2, 2, 3, W25_GIVEN),
    improperAsk("w25-imp2", "Now make $3\\frac{3}{4}$ improper.", 3, 3, 4, () => row([mixed("m", 2, 2, 3), op("e", "="), fr("f", "8", "3", { col: BLUE })])),
    improperNow("w25-now", "So the question becomes $\\frac{8}{3} + \\frac{15}{4}$.", W25_GIVEN, 8, 3, 15, 4, "+"),
    bottomAsk("w25-bottom", 8, 3, 15, 4, "+"),
    topsAsk("w25-tops", 8, 3, 15, 4, "+"),
    resultAsk("w25-q13", soWhat("2\\frac{2}{3}", "+", "3\\frac{3}{4}", " as a mixed number"), 8, 3, 15, 4, "+", { mixed: true }),
  ]),
  // w10_12 Q1(a)
  ...inQuestion(Q_W10, [
    qIntro("w10", S => { paper(S); S.eqFn = W10_GIVEN }),
    improperAsk("w10-imp1", "First make $3\\frac{1}{7}$ improper.", 3, 1, 7, W10_GIVEN),
    improperAsk("w10-imp2", "Now make $2\\frac{1}{3}$ improper.", 2, 1, 3, () => row([mixed("m", 3, 1, 7), op("e", "="), fr("f", "22", "7", { col: BLUE })])),
    improperNow("w10-now", "So the question becomes $\\frac{22}{7} - \\frac{7}{3}$.", W10_GIVEN, 22, 7, 7, 3, "-"),
    bottomAsk("w10-bottom", 22, 7, 7, 3, "-"),
    topsAsk("w10-tops", 22, 7, 7, 3, "-"),
    resultAsk("w10-q1a", soWhat("3\\frac{1}{7}", "-", "2\\frac{1}{3}"), 22, 7, 7, 3, "-"),
  ]),
]

// ── 7. In a story ────────────────────────────────────────────────────────

const Q_KATE = "Kate has a bunch of grapes. She ate $\\dfrac{1}{4}$ of the grapes in the morning. She ate $\\dfrac{2}{3}$ of the grapes in the afternoon. Work out the fraction of the grapes that she has not eaten."
const grapes = (S: Scene, segs: BSeg[]) => barBoard(S, [{ id: "a", n: 12, wholes: 1 }], segs, { keys: true })

const STORY: Beat[] = [
  // s23_11 Q10(b)
  ...inQuestion(Q_KATE, [
    qIntro("kate", S => { grapes(S, []) }),
    {
      id: "kate-bar",
      say: "Let's draw the bunch as one bar. First the morning, then the afternoon.",
      enter: S => {
        const B = grapes(S, [{ id: "la", bar: "a", from: 0, to: 0, col: BLUE }, { id: "lb", bar: "a", from: 0.25, to: 0.25, col: PINK }])
        later(S, 1.2, () => { B.segs[0].to = 0.25 })
        later(S, 3.0, () => { B.segs[1].to = 0.25 + 2 / 3 })
        S.eqFn = () => sum("q", 1, 4, 2, 3, "+")
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 5.4,
    },
    watch("kate-left", "The part not lit is what she has not eaten. That is what the question asks for.", S => {
      grapes(S, [{ id: "la", bar: "a", from: 0, to: 0.25, col: BLUE }, { id: "lb", bar: "a", from: 0.25, to: 0.25 + 2 / 3, col: PINK }, { id: "lc", bar: "a", from: 11 / 12, to: 1, col: CHALK, op: 0.12, pulse: true }])
      look(S)
    }, 4.4),
    askFrac("kate-eaten", "First, how much did she eat altogether?", S => {
      grapes(S, [{ id: "la", bar: "a", from: 0, to: 0.25, col: BLUE }, { id: "lb", bar: "a", from: 0.25, to: 0.25 + 2 / 3, col: PINK }])
    }, {
      top: 11, bot: 12, lowest: true,
      lead: sum("q", 1, 4, 2, 3, "+"),
      walk: [
        { say: "The smallest bottom both $4$ and $3$ go into is $12$.", tex: "\\frac{3}{12} + \\frac{8}{12}", show: lit("q1b", "q2b") },
        { say: "Add the tops.", tex: "3 + 8", show: lit("q1t", "q2t") },
      ],
    }),
    askFrac("kate-q10b", "The whole bunch is $\\frac{12}{12}$. So what fraction has she not eaten?", S => {
      grapes(S, [{ id: "la", bar: "a", from: 0, to: 11 / 12, col: BLUE }, { id: "lc", bar: "a", from: 11 / 12, to: 1, col: CHALK, op: 0.12, pulse: true }])
    }, {
      top: 1, bot: 12, lowest: true,
      // the 11/12 she ate is carried in the line asked
      lead: row([fr("a", "12", "12"), op("o", "-"), fr("b", "11", "12", { col: BLUE })]),
      walk: [
        { say: "The whole bunch is $12$ twelfths.", tex: "\\frac{12}{12}", show: lit("at", "ab") },
        { say: "Take away the $11$ twelfths she ate.", tex: "12 - 11", show: lit("bt") },
      ],
    }),
  ]),
]

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, fractions are added or taken away once their bottoms match, and the LCM gives the smallest bottom.",
    enter: S => {
      barBoard(S, [{ id: "a", n: 6, wholes: 1 }], [{ id: "la", bar: "a", from: 0, to: 0.5, col: BLUE }, { id: "lb", bar: "a", from: 0.5, to: 5 / 6, col: PINK }])
      S.eqFn = () => stack("w", sum("s", 1, 2, 1, 3, "+"), sum("t", 3, 6, 2, 6, "+", { tail: [op("e", "="), fr("r", "5", "6")] }))
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...SAME, ...DIFF, ...WRITTEN, ...TAKE, ...OVER, ...MIXED, ...STORY, ...END]
void YELLOW

const PARTS: [string, string][] = [
  ["add15", "The same bottom"],
  ["half-third", "Different bottoms"],
  ["s12", "Written as in the exam"],
  ["w22", "Taking away"],
  ["w24", "Answers bigger than one"],
  ["s23", "Mixed numbers"],
  ["kate", "In a story"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
