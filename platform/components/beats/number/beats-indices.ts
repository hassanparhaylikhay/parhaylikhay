/**
 * Indices (1.7), on the number board.
 *
 * The index named. Multiplying: 2³ × 2⁴ written out as three blue 2s and
 * four pink 2s, counted (7), then the indices fly down into 3 + 4; 5² × 5⁶
 * and 3⁴ × 3 typed into a box up in the index's place. Dividing: 2⁵ ÷ 2³ as
 * a fraction of 2s, pairs cancelled one at a time, then 5 − 3; 7⁸ ÷ 7³ and
 * 6⁵ ÷ 6⁴. A power of a power: (2³)² as two lots of 2³, 3 + 3 = 3 × 2;
 * (5⁴)³. Zero: 2³ ÷ 2³ cancels to 1, and by the rule it is 2⁰; the halving
 * ladder 8, 4, 2, 1; 7⁰; w16_11 Q8(a) 2³ − 2⁰; w16_12 Q16(a) 3² + 3¹ + 3⁰.
 * Negative: the ladder runs on to ⅛; 2² ÷ 2⁵ leaves 1 over 2³; the
 * reciprocal named; 3⁻¹; w20_11 Q4(c) 1 − 3⁻¹; s17_11 Q18(a)(i) 3⁻²;
 * w23_11 Q11(b) 5⁻¹ × 5³; s22_11 Q15(a) 7⁻³ ÷ 7⁻⁴; w16_12 Q16(b) (4/3)⁻²
 * (the fraction flips). Fractional: 9^½ × 9^½ = 9, so 9^½ = √9; 8^⅓ = ∛8;
 * s19_11 Q6(a) 36^½ and 5⁻²; 8^⅔ = (∛8)²; s17_11 Q18(a)(ii) 125^⅔;
 * w15_11 Q14(a) 9^−½; s24_12 Q18(a) 125^−⅓; w25_11 Q21(a) 27^−⅔; w25_12
 * Q19 16^−¾ and 9² × 3^−½ as a single power of 3; s22_11 Q15(b) (3⁶)^k = 3².
 *
 * Colours: the first power's numbers blue, the second's pink; yellow for
 * what to touch; cancelled pairs struck in pink; green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, paren, eqSlow, eqCentre, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, PINK, CHALK, YELLOW, QUIET, resetBeat, ladder, tiles, later } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, askFrac, stack, lit, inQuestion, qIntro, pw, pwAsk, fr, times, timesOn, withSay } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const at = (S: Scene, list: [number, (S: Scene) => void][]) => list.forEach(([t, f]) => later(S, t, f))
const eq = (id = "e") => op(id, "=")
/** A small raised piece of an index. */
const ex = (id: string, tex: string, o: { col?: string; from?: Vec; fly?: number; pulse?: boolean } = {}) => atom(id, tex, { scale: 0.62, raise: 0.4, ...o })
/** A fraction as an index: \tfrac{a}{b}. */
const fx = (a: number | string, b: number | string) => `\\tfrac{${a}}{${b}}`
/** A power with brackets round it, and an index outside: (inner)^e. */
const bracketPow = (id: string, inner: ENode, e: string, col?: string) => row([paren(`${id}p`, inner), atom(`${id}o`, e, { scale: 0.6, raise: 0.78, col })], 0.03)

/**
 * A rule seen at work: the left side, then the base with its index made of
 * the old indices (each flying down from its place), then the one index.
 */
function ruleBeat(id: string, text: string, o: {
  left: () => ENode
  base: string | number
  parts: { id: string; tex: string; from?: string; col?: string }[]
  result: string
  tail?: ENode[]
  after?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      alone(S)
      S.vals.k = 0
      const from: Record<string, Vec> = {}
      at(S, [
        [1.2, S2 => { for (const p of o.parts) if (p.from) { const c = eqCentre(S2.eq, p.from); if (c) from[p.id] = c } S2.vals.k = 1 }],
        [3.8, S2 => { S2.vals.k = 2 }],
        ...(o.tail ? [[5.4, (S2: Scene) => { S2.vals.k = 3 }] as [number, (S: Scene) => void]] : []),
      ])
      S.eqFn = S2 => row([
        o.left(),
        ...(S2.vals.k >= 1 ? [eq(), row([atom("rb", String(o.base)), ...o.parts.map(p => ex(p.id, p.tex, { col: p.col, from: from[p.id], fly: from[p.id] ? 1.5 : undefined }))], 0.04)] : []),
        ...(S2.vals.k >= 2 ? [eq("e2"), pw("rr", o.base, o.result)] : []),
        ...(S2.vals.k >= 3 ? o.tail ?? [] : []),
      ])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: o.after ?? (o.tail ? 7.4 : 6.0),
  }
}

/** An index to type: the line `left = base^[ ]`. */
function indexAsk(id: string, text: string, left: () => ENode, base: string | number, answer: number, o: { slips?: { v: string; say: string }[]; walk: Walk; above?: (S: Scene) => ENode; board?: (S: Scene) => void; then?: (S: Scene) => void }): Beat {
  return ask(id, text, S => { alone(S); room(S, true, 2.4); o.board?.(S) }, {
    answer,
    form: S2 => row([left(), eq(), pwAsk(S2, "q", base)]),
    above: o.above,
    slips: o.slips,
    walk: o.walk,
    then: o.then,
  })
}

// ── 1. The index ─────────────────────────────────────────────────────────

const INDEX: Beat[] = [
  {
    id: "ix-name",
    say: "In $2^5$, the small $5$ is called the *index*. It is also called the power.",
    enter: S => {
      alone(S)
      S.eqFn = () => pw("p", 2, 5, { epulse: true })
      later(S, 2.4, S2 => { S2.note = { text: "When there is more than one index, we say *indices*.", until: S2.time + 600, tone: "calm" } })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.6,
  },
  {
    id: "ix-means",
    say: "It says how many $2$s are multiplied: five of them.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      at(S, [[1.2, S2 => { S2.vals.k = 1 }], ...[2, 3, 4, 5, 6, 7, 8, 9].map((k, i): [number, (S: Scene) => void] => [1.8 + i * 0.55, S2 => { S2.vals.k = k + 1 }])])
      S.eqFn = S2 => row([pw("p", 2, 5), ...(S2.vals.k >= 1 ? [eq(), timesOn("f", 5, 2, S2.vals.k - 1)] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.6,
  },
]

// ── 2. Multiplying powers ────────────────────────────────────────────────

const p23x24 = () => row([pw("a", 2, 3, { col: BLUE }), op("m", "\\times"), pw("b", 2, 4, { col: PINK })])
/** 2 × 2 × 2 × 2 × 2 × 2 × 2: three blue then four pink, written a piece at a time. */
function sevenTwos(k: number): ENode {
  const pieces = [...times("u", 3, 2, { col: BLUE }), op("um", "\\times"), ...times("v", 4, 2, { col: PINK })].map((node, i) => ({ node, tex: i % 2 ? "\\times" : "2", sign: i % 2 === 1 }))
  return row(pieces.map((p, i) => (i < k ? p.node : p.sign ? op(`wg${i}`, `\\phantom{${p.tex}}`) : atom(`wg${i}`, `\\phantom{${p.tex}}`))))
}

const MULTIPLY: Beat[] = [
  {
    id: "mul-out",
    say: "Let's multiply $2^3$ by $2^4$. We write each one out.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      at(S, [...Array.from({ length: 13 }, (_, i): [number, (S: Scene) => void] => [1.4 + i * 0.42, S2 => { S2.vals.k = i + 1 }])])
      S.eqFn = S2 => stack("w", p23x24(), sevenTwos(S2.vals.k))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 8.0,
  },
  ask("mul-count", "How many $2$s are multiplied altogether?", S => { alone(S); room(S, true, 2.4) }, {
    answer: 7,
    form: S2 => row([sevenTwos(13), eq(), pwAsk(S2, "q", 2)]),
    above: () => p23x24(),
    slips: [{ v: "12", say: "That multiplies the indices. Count the $2$s: the blue ones, then the pink ones." }, { v: "1", say: "Count every $2$ in the line, blue and pink." }],
    walk: [
      { say: "Three blue $2$s come from $2^3$.", show: lit("u0", "u1", "u2") },
      { say: "Four pink $2$s come from $2^4$.", show: lit("v0", "v1", "v2", "v3") },
    ],
  }),
  ruleBeat("mul-rule", "So the indices add: $3 + 4 = 7$.", {
    left: p23x24, base: 2,
    parts: [{ id: "g3", tex: "3", from: "ae", col: BLUE }, { id: "gp", tex: "+" }, { id: "g4", tex: "4", from: "be", col: PINK }],
    result: "7",
  }),
  indexAsk("mul-56", "Try this one. $5^2 \\times 5^6$ is $5$ to what power?", () => row([pw("a", 5, 2, { col: BLUE }), op("m", "\\times"), pw("b", 5, 6, { col: PINK })]), 5, 8, {
    slips: [{ v: "12", say: "That multiplies the indices. When powers are multiplied, the indices add." }, { v: "4", say: "That takes away. When powers are multiplied, the indices add." }],
    walk: [
      { say: "$5^2$ is two $5$s, and $5^6$ is six $5$s.", show: lit("ae", "be") },
      { say: "Multiplied together, how many $5$s is that?", tex: "2 + 6", show: lit("qb") },
    ],
  }),
  indexAsk("mul-31", "$3^4 \\times 3$ is $3$ to what power?", () => row([pw("a", 3, 4, { col: BLUE }), op("m", "\\times"), atom("b", "3", { col: PINK })]), 3, 5, {
    slips: [{ v: "4", say: "The $3$ on its own is one more $3$. It is $3^1$." }],
    walk: [
      { say: "A $3$ on its own is $3^1$.", tex: "3 = 3^1", show: lit("b") },
      { say: "So add the indices $4$ and $1$.", tex: "4 + 1", show: lit("ae", "b") },
    ],
  }),
]

// ── 3. Dividing powers ───────────────────────────────────────────────────

/** A fraction of 2s: `top` blue over `bot` pink, the first `k` pairs struck. */
function twosOver(S: Scene, top: number, bot: number, struck: number, t0: number, gap = 1.3): ENode {
  const st = (i: number) => (i < struck ? t0 + i * gap : undefined)
  return frac("fq", row(times("t", top, 2, { col: BLUE, strike: st })), row(times("d", bot, 2, { col: PINK, strike: st })))
}
const p25d23 = () => row([pw("a", 2, 5, { col: BLUE }), op("m", "\\div"), pw("b", 2, 3, { col: PINK })])

const DIVIDE: Beat[] = [
  watch("div-out", "Now $2^5 \\div 2^3$. We write it as a fraction, with each power written out.", S => {
    alone(S)
    S.vals.k = 0
    later(S, 1.4, S2 => { eqSlow(S2.eq, 1.4); S2.vals.k = 1 })
    S.eqFn = S2 => row([p25d23(), ...(S2.vals.k ? [eq(), twosOver(S2, 5, 3, 0, 0)] : [])])
  }, 5.0),
  {
    id: "div-cancel",
    say: "Each $2$ on the bottom cancels a $2$ on the top.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      const t0 = S.time + 1.0
      later(S, 5.2, S2 => { S2.vals.k = 1 })
      S.eqFn = S2 => row([p25d23(), eq(), twosOver(S2, 5, 3, 3, t0), ...(S2.vals.k ? [eq("e2"), atom("r0", "2", { col: BLUE }), op("rx", "\\times"), atom("r1", "2", { col: BLUE })] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 7.0,
  },
  ruleBeat("div-rule", "Two $2$s are left. The indices take away: $5 - 3 = 2$.", {
    left: p25d23, base: 2,
    parts: [{ id: "g5", tex: "5", from: "ae", col: BLUE }, { id: "gm", tex: "-" }, { id: "g3", tex: "3", from: "be", col: PINK }],
    result: "2",
  }),
  indexAsk("div-78", "$7^8 \\div 7^3$ is $7$ to what power?", () => row([pw("a", 7, 8, { col: BLUE }), op("m", "\\div"), pw("b", 7, 3, { col: PINK })]), 7, 5, {
    slips: [{ v: "11", say: "That adds. When powers are divided, the indices take away." }],
    walk: [
      { say: "Three $7$s on the bottom cancel three of the eight on top.", show: lit("ae", "be") },
      { say: "How many $7$s are left on top?", tex: "8 - 3", show: lit("qb") },
    ],
  }),
  indexAsk("div-65", "$6^5 \\div 6^4$ is $6$ to what power?", () => row([pw("a", 6, 5, { col: BLUE }), op("m", "\\div"), pw("b", 6, 4, { col: PINK })]), 6, 1, {
    slips: [{ v: "9", say: "That adds. Dividing takes the indices away." }],
    walk: [
      { say: "Take the bottom index from the top one.", show: lit("ae", "be") },
      { say: "One $6$ is left.", tex: "5 - 4", show: lit("qb") },
    ],
    then: S => { S.note = { text: "$6^1$ is just $6$.", until: S.time + 600, tone: "calm" } },
  }),
]

// ── 4. A power of a power ────────────────────────────────────────────────

const p23sq = () => bracketPow("h", pw("a", 2, 3, { col: BLUE }), "2")

const POWPOW: Beat[] = [
  {
    id: "pp-out",
    say: "$(2^3)^2$ means two lots of $2^3$, multiplied.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      at(S, [[1.4, S2 => { S2.vals.k = 1 }], [3.4, S2 => { S2.vals.k = 2 }]])
      S.eqFn = S2 => row([p23sq(), ...(S2.vals.k >= 1 ? [eq(), pw("c", 2, 3, { col: BLUE }), op("m", "\\times"), pw("d", 2, 3, { col: PINK })] : []), ...(S2.vals.k >= 2 ? [eq("e2"), row([atom("rb", "2"), ex("g1", "3", { col: BLUE }), ex("gp", "+"), ex("g2", "3", { col: PINK })], 0.04)] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.8,
  },
  ruleBeat("pp-rule", "Two lots of $3$ is $3 \\times 2$. The indices multiply.", {
    left: p23sq, base: 2,
    parts: [{ id: "g3", tex: "3", from: "ae", col: BLUE }, { id: "gx", tex: "\\times" }, { id: "g2", tex: "2", from: "ho" }],
    result: "6",
  }),
  indexAsk("pp-54", "What is $(5^4)^3$ as a power of $5$?", () => bracketPow("h", pw("a", 5, 4, { col: BLUE }), "3"), 5, 12, {
    slips: [{ v: "7", say: "That adds them. A power of a power multiplies the indices." }, { v: "64", say: "That's $4^3$. Multiply the indices: $4 \\times 3$." }],
    walk: [
      { say: "$(5^4)^3$ means three lots of $5^4$.", tex: "5^4 \\times 5^4 \\times 5^4", show: lit("ho") },
      { say: "Three lots of $4$ fives. Multiply the indices.", tex: "4 \\times 3", show: lit("ae", "ho") },
    ],
  }),
]

// ── 5. The zero index ────────────────────────────────────────────────────

const p23d23 = () => row([pw("a", 2, 3, { col: BLUE }), op("m", "\\div"), pw("b", 2, 3, { col: PINK })])
const halving = (from: number, to: number, base = 2) => {
  const cols = []
  for (let e = from; e >= to; e--) cols.push({ id: `l${e}`, top: `${base}^{${e}}`, bot: e >= 0 ? String(base ** e) : `\\tfrac{1}{${base ** -e}}` })
  return cols
}

const Q_W16 = "(a) Evaluate $2^3 - 2^0$."
const Q_W16B = "(a) Evaluate $3^2 + 3^1 + 3^0$. (b) Evaluate $\\left(\\dfrac{4}{3}\\right)^{-2}$."

const ZERO: Beat[] = [
  {
    id: "z-cancel",
    say: "What is $2^3 \\div 2^3$? Every $2$ cancels.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      const t0 = S.time + 1.2
      later(S, 5.2, S2 => { S2.vals.k = 1 })
      S.eqFn = S2 => row([p23d23(), eq(), twosOver(S2, 3, 3, 3, t0), ...(S2.vals.k ? [eq("e2"), atom("r1", "1")] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.8,
  },
  ruleBeat("z-rule", "Anything divided by itself is $1$. By the rule, it is $2^0$.", {
    left: p23d23, base: 2,
    parts: [{ id: "g3", tex: "3", from: "ae", col: BLUE }, { id: "gm", tex: "-" }, { id: "g4", tex: "3", from: "be", col: PINK }],
    result: "0",
    tail: [eq("e3"), atom("one", "1")],
  }),
  {
    id: "z-ladder",
    say: "Here is another way to see it. Each step down a power halves the number.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      ladder(S, halving(3, 0), { shown: 1, arrow: "\\div 2", topArrow: "-1" })
      at(S, [[1.6, S2 => { if (S2.ladder) S2.ladder.shown = 2 }], [3.2, S2 => { if (S2.ladder) S2.ladder.shown = 3 }], [4.8, S2 => { if (S2.ladder) S2.ladder.shown = 4 }], [6.2, S2 => { if (S2.ladder) S2.ladder.lit = 3 }]])
      look(S)
    },
    cta: "", ctaAfter: 7.6,
  },
  ask("z-7", "What is $7^0$?", S => { alone(S); room(S, true, 2.4) }, {
    answer: 1,
    form: (_S, box) => row([pw("q", 7, 0), eq(), box]),
    slips: [{ v: "0", say: "Any number to the power $0$ is $1$, not $0$." }, { v: "7", say: "That's $7^1$. $7^0$ is one step further down." }],
    walk: [
      { say: "$7^0$ is a power of $7$ divided by itself.", tex: "7^1 \\div 7^1 = 7^0", show: lit("qe") },
      { say: "Anything divided by itself gives the same answer.", tex: "7 \\div 7", show: lit("qb") },
    ],
  }),
  ...inQuestion(Q_W16, [
    qIntro("w16-intro", S => { alone(S); S.eqFn = () => row([pw("ha", 2, 3), op("hs", "-"), pw("hb", 2, 0)]) }),
    ask("w16-8", "Let's work out each power. What is $2^3$?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 8,
      form: (_S, box) => row([pw("pa", 2, 3), eq(), box]),
      above: () => row([pw("ha", 2, 3), op("hs", "-"), pw("hb", 2, 0)]),
      slips: [{ v: "6", say: "That's $2 \\times 3$. $2^3$ is three $2$s multiplied." }],
      walk: [{ say: "Three $2$s multiplied.", tex: "2 \\times 2 \\times 2", show: lit("pae") }, { say: "$2 \\times 2$ is $4$. Times $2$ again.", tex: "4 \\times 2", show: lit("pab") }],
    }),
    ask("w16-1", "Now, what is $2^0$?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 1,
      form: (_S, box) => row([pw("pb", 2, 0), eq(), box]),
      above: () => row([pw("pa", 2, 3), eq("ea"), atom("va", "8")]),
      slips: [{ v: "0", say: "Any number to the power $0$ is $1$, not $0$." }, { v: "2", say: "That's $2^1$. $2^0$ is one step further down." }],
      walk: [{ say: "Remember the ladder: $2^1 = 2$, then halve.", show: S => { ladder(S, halving(3, 1), { lit: 2 }) } }, { say: "Halve $2$.", tex: "2 \\div 2", show: S => { ladder(S, halving(3, 1), { lit: 2 }); S.eqLit = ["pbb"] } }],
    }),
    ask("w16-q8a", "So what is $2^3 - 2^0$?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 7,
      form: (_S, box) => row([pw("ha", 2, 3), op("hs", "-"), pw("hb", 2, 0), eq(), atom("va", "8"), op("s", "-"), atom("vb", "1"), eq("e2"), box]),
      slips: [{ v: "8", say: "$2^0$ is $1$, so take $1$ away." }],
      walk: [{ say: "Each power is replaced by its value.", show: lit("va", "vb") }, { say: "Take $1$ from $8$.", tex: "8 - 1", show: lit("s") }],
    }),
  ]),
  ...inQuestion(Q_W16B, [
    qIntro("w16b-intro", S => { alone(S); S.eqFn = () => w16bHead() }),
    ask("w16b-q16a", "Each power of $3$ is a third of the one before. What is $3^2 + 3^1 + 3^0$?", S => {
      resetBeat(S)
      room(S, true, 2.4)
      ladder(S, halving(2, 0, 3), { arrow: "\\div 3", topArrow: "-1" })
    }, {
      answer: 13,
      form: (_S, box) => row([w16bHead(), eq(), box]),
      slips: [{ v: "12", say: "$3^0$ is $1$, not $0$. Add it too." }, { v: "9", say: "$3^1$ is $3$ and $3^0$ is $1$. Add them too." }],
      walk: [
        { say: "$3^2 = 9$ and $3^1 = 3$.", show: S => { if (S.ladder) S.ladder.lit = 0 } },
        { say: "And $3^0$ is $1$.", show: S => { if (S.ladder) S.ladder.lit = 2 } },
        { say: "Add all three.", tex: "9 + 3 + 1", show: S => { if (S.ladder) S.ladder.lit = null; S.eqLit = ["hab", "hbb", "hcb"] } },
      ],
    }),
  ]),
]
function w16bHead(): ENode { return row([pw("ha", 3, 2), op("hp", "+"), pw("hb", 3, 1), op("hq", "+"), pw("hc", 3, 0)]) }

// ── 6. Negative indices ──────────────────────────────────────────────────

const p22d25 = () => row([pw("a", 2, 2, { col: BLUE }), op("m", "\\div"), pw("b", 2, 5, { col: PINK })])

const Q_W20 = "(c) Evaluate $1 - 3^{-1}$."
const Q_S17 = "(a) Evaluate (i) $3^{-2}$, (ii) $125^{\\frac{2}{3}}$."
const Q_W23 = "(b) Evaluate $5^{-1} \\times 5^3$."
const Q_S22 = "(a) Evaluate $7^{-3} \\div 7^{-4}$. (b) Find the value of $k$ when $(3^6)^k = 3^2$."

const NEGATIVE: Beat[] = [
  {
    id: "n-ladder",
    say: "Let's keep halving past $2^0$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      ladder(S, halving(3, -3), { shown: 4, arrow: "\\div 2", topArrow: "-1" })
      at(S, [[1.6, S2 => { if (S2.ladder) S2.ladder.shown = 5 }], [3.4, S2 => { if (S2.ladder) S2.ladder.shown = 6 }], [5.2, S2 => { if (S2.ladder) S2.ladder.shown = 7 }]])
      look(S)
    },
    cta: "", ctaAfter: 7.4,
  },
  watch("n-why", "So $2^{-1}$ is a half, $2^{-2}$ is a quarter, and $2^{-3}$ is an eighth.", S => {
    resetBeat(S)
    room(S, false, 0)
    ladder(S, halving(3, -3), { arrow: "\\div 2", topArrow: "-1", lit: 6 })
  }, 4.4),
  {
    id: "n-cancel",
    say: "The rule agrees. Two pairs cancel, and three $2$s are left on the bottom.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      const t0 = S.time + 1.2
      later(S, 4.4, S2 => { S2.vals.k = 1 })
      S.eqFn = S2 => row([p22d25(), eq(), twosOver(S2, 2, 5, 2, t0), ...(S2.vals.k ? [eq("e2"), frac("rf", atom("r1", "1"), row([atom("rb", "2", { col: PINK }), ex("re", "3", { col: PINK })], 0.03))] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.8,
  },
  ruleBeat("n-rule", "By the rule it is $2^{2-5}$, which is $2^{-3}$.", {
    left: p22d25, base: 2,
    parts: [{ id: "g2", tex: "2", from: "ae", col: BLUE }, { id: "gm", tex: "-" }, { id: "g5", tex: "5", from: "be", col: PINK }],
    result: "-3",
    tail: [eq("e3"), frac("rf", atom("r1", "1"), row([atom("rb2", "2"), ex("re2", "3")], 0.03))],
  }),
  watch("n-recip", "A negative index means one over the power. One over a number is called its *reciprocal*.", S => {
    alone(S)
    S.eqFn = () => row([pw("a", 2, "-3"), eq(), frac("f1", atom("t1", "1"), pw("b", 2, 3)), eq("e2"), fr("f2", 1, 8)])
    look(S, ["eq"])
  }, 5.0),
  askFrac("n-31", "What is $3^{-1}$ as a fraction?", S => { alone(S); room(S, true, 2.4) }, {
    top: 1, bot: 3,
    lead: pw("q", 3, "-1"),
    slips: [{ v: "3/1", say: "That's $3^1$. A negative index means one over the power." }],
    walk: [
      { say: "A negative index means one over the power.", tex: "3^{-1} = \\frac{1}{3^1}", show: lit("qe") },
      { say: "And $3^1$ is just $3$. So what goes on the bottom?", show: lit("qb") },
    ],
  }),
  ...inQuestion(Q_W20, [
    qIntro("w20-intro", S => { alone(S); S.eqFn = () => row([atom("h1", "1"), op("hs", "-"), pw("hb", 3, "-1")]) }),
    askFrac("w20-q4c", "$3^{-1}$ is $\\frac{1}{3}$. So what is $1 - \\frac{1}{3}$?", S => { alone(S); room(S, true, 2.4) }, {
      top: 2, bot: 3,
      lead: row([atom("h1", "1"), op("hs", "-"), pw("hb", 3, "-1"), eq("e0"), atom("o1", "1"), op("os", "-"), fr("of", 1, 3)]),
      walk: [
        { say: "Write $1$ as thirds.", tex: "1 = \\frac{3}{3}", show: lit("o1") },
        { say: "Take one third away.", tex: "\\frac{3}{3} - \\frac{1}{3}", show: lit("oft", "ofb") },
      ],
    }),
  ]),
  ...inQuestion(Q_S17, [
    qIntro("s17-intro", S => { alone(S); S.eqFn = () => pw("q", 3, "-2") }),
    askFrac("s17-i", "Let's do part (i). What is $3^{-2}$?", S => { alone(S); room(S, true, 2.4) }, {
      top: 1, bot: 9,
      lead: pw("q", 3, "-2"),
      slips: [{ v: "1/6", say: "$3^2$ is $3 \\times 3$, not $3 \\times 2$." }, { v: "9/1", say: "That's $3^2$. A negative index means one over it." }],
      walk: [
        { say: "A negative index means one over the power.", tex: "3^{-2} = \\frac{1}{3^2}", show: lit("qe") },
        { say: "$3^2$ is $3 \\times 3$.", tex: "\\frac{1}{3 \\times 3}", show: lit("qb") },
      ],
    }),
  ]),
  ...inQuestion(Q_W23, [
    qIntro("w23-intro", S => { alone(S); S.eqFn = () => w23Head() }),
    indexAsk("w23-ix", "The indices add. $5^{-1} \\times 5^3$ is $5$ to what power?", w23Head, 5, 2, {
      slips: [{ v: "4", say: "Careful with the minus. $-1 + 3$ is $2$." }, { v: "3", say: "Add the indices: $-1 + 3$." }],
      walk: [
        { say: "When powers are multiplied, the indices add.", show: lit("ae", "be") },
        { say: "Start at $-1$ and go up $3$.", tex: "-1 + 3", show: lit("ae", "be") },
      ],
    }),
    ask("w23-q11b", "So what is $5^2$?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 25,
      form: (_S, box) => row([w23Head(), eq(), pw("r", 5, 2), eq("e2"), box]),
      slips: [{ v: "10", say: "That's $5 \\times 2$. $5^2$ is $5 \\times 5$." }],
      walk: [{ say: "The small $2$ says two $5$s are multiplied.", tex: "5 \\times 5", show: lit("re") }, { say: "That makes $5$ rows of $5$ squares.", show: S => { tiles(S, 25, 5, { maxRows: 5, minRows: 5, anchor: "mid", sides: true, appear: true }) } }],
    }),
  ]),
  ...inQuestion(Q_S22, [
    qIntro("s22-intro", S => { alone(S); S.eqFn = () => s22Head() }),
    indexAsk("s22-ix", "The indices take away. $7^{-3} \\div 7^{-4}$ is $7$ to what power?", s22Head, 7, 1, {
      slips: [{ v: "7", say: "Careful with the signs. Take away $-4$: $-3 - (-4) = -3 + 4$." }],
      walk: [
        { say: "When powers are divided, take the bottom index away.", tex: "-3 - (-4)", show: lit("ae", "be") },
        { say: "Taking away $-4$ is the same as adding $4$.", tex: "-3 + 4", show: lit("be") },
      ],
    }),
    ask("s22-q15a", "So what is $7^1$?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 7,
      form: (_S, box) => row([s22Head(), eq(), pw("r", 7, 1), eq("e2"), box]),
      walk: [{ say: "The index $1$ says one $7$.", show: lit("re") }, { say: "So it is just the number itself.", show: lit("rb") }],
    }),
  ]),
  ...inQuestion(Q_W16B, [
    qIntro("w16c-intro", S => { alone(S); S.eqFn = () => w16cHead() }, { say: "Here is part (b) of an earlier question." }),
    {
      id: "w16c-flip",
      say: "A negative index means one over it. One over a fraction turns it upside down.",
      enter: S => {
        alone(S)
        S.vals.k = 0
        later(S, 1.4, S2 => { eqSlow(S2.eq, 1.6); S2.vals.k = 1 })
        S.eqFn = S2 => row([w16cHead(), ...(S2.vals.k ? [eq(), bracketPow("f", fr("g", 3, 4), "2")] : [])])
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 4.6,
    },
    askFrac("w16c-q16b", "So what is $\\left(\\frac{3}{4}\\right)^2$?", S => { alone(S); room(S, true, 2.4) }, {
      top: 9, bot: 16,
      lead: row([w16cHead(), eq("e0"), bracketPow("f", fr("g", 3, 4), "2")]),
      slips: [{ v: "16/9", say: "That's $\\left(\\frac{4}{3}\\right)^2$. The negative index turned it over first." }, { v: "6/8", say: "Squaring is multiplying by itself: $\\frac{3}{4} \\times \\frac{3}{4}$." }],
      walk: [
        { say: "Squaring a fraction multiplies it by itself.", tex: "\\frac{3}{4} \\times \\frac{3}{4}", show: lit("fo") },
        { say: "Multiply the tops, then the bottoms.", tex: "\\frac{3 \\times 3}{4 \\times 4}", show: lit("gt", "gb") },
      ],
    }),
  ]),
]
function w23Head(): ENode { return row([pw("a", 5, "-1", { col: BLUE }), op("m", "\\times"), pw("b", 5, 3, { col: PINK })]) }
function s22Head(): ENode { return row([pw("a", 7, "-3", { col: BLUE }), op("m", "\\div"), pw("b", 7, "-4", { col: PINK })]) }
function w16cHead(): ENode { return bracketPow("h", fr("hf", 4, 3), "-2") }

// ── 7. Fractional indices ────────────────────────────────────────────────

const Q_S19 = "(a) Evaluate. (i) $36^{\\frac{1}{2}}$ (ii) $5^{-2}$"
const Q_W15 = "(a) Evaluate $9^{-\\frac{1}{2}}$."
const Q_S24 = "(a) Evaluate $125^{-\\frac{1}{3}}$."
const Q_W25 = "(a) Evaluate. $27^{-\\frac{2}{3}}$"
const Q_W25B = "(a) Evaluate $16^{-\\frac{3}{4}}$. (b) Write $9^2 \\times 3^{-\\frac{1}{2}}$ as a single power of $3$."

const rootTex = (n: number, d: number) => (d === 2 ? `\\sqrt{${n}}` : `\\sqrt[${d}]{${n}}`)
const rootWord = (d: number) => (d === 2 ? "square root" : d === 3 ? "cube root" : `${d === 4 ? "fourth" : `${d}th`} root`)

/**
 * base^(-num/den): the root first, then the power (if the top is more than
 * 1), then one over it.
 */
function negFrac(key: string, Q: string, base: number, num: number, den: number, o: { intro?: string; rootSlip?: { v: string; say: string }[] } = {}): Beat[] {
  const r = Math.round(base ** (1 / den)), p = r ** num
  const idx = `-${fx(num, den)}`
  const head = () => pw("h", base, idx)
  const beats: Beat[] = [
    qIntro(`${key}-intro`, S => { alone(S); S.eqFn = () => head() }, o.intro ? { say: o.intro } : {}),
    ask(`${key}-root`, `The bottom of the index, $${den}$, is a ${rootWord(den)}. What is $${rootTex(base, den)}$?`, S => { alone(S); room(S, true, 2.4) }, {
      answer: r,
      form: (_S, box) => row([atom("pr", rootTex(base, den)), eq(), box]),
      above: () => head(),
      slips: o.rootSlip,
      walk: [
        { say: den === 2 ? `Which number, times itself, makes $${base}$?` : `Which number, ${den === 3 ? "three" : "four"} times multiplied, makes $${base}$?`, show: lit("pr") },
        { say: `Try small numbers: $2$, then $3$.`, show: lit("pr"), tex: den === 2 ? "\\square \\times \\square" : den === 3 ? "\\square \\times \\square \\times \\square" : "\\square \\times \\square \\times \\square \\times \\square" },
      ],
    }),
  ]
  if (num > 1) beats.push(ask(`${key}-pow`, `The top of the index, $${num}$, is a power. What is $${r}^${num}$?`, S => { alone(S); room(S, true, 2.4) }, {
    answer: p,
    form: (_S, box) => row([pw("pp", r, num), eq(), box]),
    above: () => row([atom("pr", rootTex(base, den)), eq("ea"), atom("vr", String(r))]),
    slips: [{ v: String(r * num), say: `That's $${r} \\times ${num}$. $${r}^${num}$ is ${num === 2 ? "two" : "three"} $${r}$s multiplied.` }],
    walk: [
      { say: `$${num}$ of the $${r}$s multiplied.`, tex: num === 2 ? `${r} \\times ${r}` : `${r} \\times ${r} \\times ${r}`, show: lit("ppe") },
      { say: "Work along them.", show: lit("ppb"), tex: num === 2 ? `${r} \\times ${r}` : `${r * r} \\times ${r}` },
    ],
  }))
  beats.push(askFrac(`${key}-q`, `The minus means one over it. So what is $${base}^{${idx}}$?`, S => { alone(S); room(S, true, 2.4) }, {
    top: 1, bot: p,
    lead: row([head(), eq("e0"), frac("of", atom("o1", "1"), pw("ob", base, fx(num, den)))]),
    slips: [{ v: `${p}/1`, say: `That's $${base}^{${fx(num, den)}}$. The minus sign means one over it.` }],
    walk: [
      { say: `$${base}^{${fx(num, den)}}$ is $${p}$.`, show: lit("ob", "obe") },
      { say: "The minus sign puts it on the bottom, under a $1$.", show: lit("o1") },
    ],
  }))
  return inQuestion(Q, beats)
}

const FRACTIONAL: Beat[] = [
  {
    id: "f-half",
    say: "What could $9^{\\frac12}$ mean? Let's multiply it by itself.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      at(S, [[1.4, S2 => { S2.vals.k = 1 }], [3.6, S2 => { S2.vals.k = 2 }], [5.4, S2 => { S2.vals.k = 3 }]])
      S.eqFn = S2 => row([
        pw("a", 9, fx(1, 2), { col: BLUE }),
        ...(S2.vals.k >= 1 ? [op("m", "\\times"), pw("b", 9, fx(1, 2), { col: PINK })] : []),
        ...(S2.vals.k >= 2 ? [eq(), row([atom("rb", "9"), ex("g1", fx(1, 2), { col: BLUE }), ex("gp", "+"), ex("g2", fx(1, 2), { col: PINK })], 0.04)] : []),
        ...(S2.vals.k >= 3 ? [eq("e2"), pw("n1", 9, 1), eq("e3"), atom("nine", "9")] : []),
      ])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 7.6,
  },
  watch("f-root", "So $9^{\\frac12}$ times itself makes $9$. That is $\\sqrt{9}$, which is $3$.", S => {
    alone(S)
    S.eqFn = () => row([pw("a", 9, fx(1, 2)), eq(), atom("s", "\\sqrt{9}"), eq("e2"), atom("r", "3")])
    look(S, ["eq"])
  }, 4.6),
  {
    id: "f-third",
    say: "Three lots of $8^{\\frac13}$ multiply to $8^1$. So $8^{\\frac13}$ is $\\sqrt[3]{8}$, which is $2$.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      later(S, 2.6, S2 => { eqSlow(S2.eq, 1.4); S2.vals.k = 1 })
      S.eqFn = S2 => (S2.vals.k
        ? row([pw("a", 8, fx(1, 3)), eq(), atom("s", "\\sqrt[3]{8}"), eq("e2"), atom("r", "2")])
        : row([pw("a", 8, fx(1, 3)), op("m1", "\\times"), pw("b", 8, fx(1, 3)), op("m2", "\\times"), pw("c", 8, fx(1, 3)), eq(), pw("d", 8, 1)]))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.6,
  },
  watch("f-rule", "The bottom of a fraction index says which root to take.", S => {
    alone(S)
    S.eqFn = () => stack("w", row([pw("a", 9, fx(1, 2), { epulse: true }), eq(), atom("s", "\\sqrt{9}")]), row([pw("b", 8, fx(1, 3), { epulse: true }), eq("e2"), atom("t", "\\sqrt[3]{8}")]))
    look(S, ["eq"])
  }, 4.4),
  ...inQuestion(Q_S19, [
    qIntro("s19-intro", S => { alone(S); S.eqFn = () => pw("q", 36, fx(1, 2)) }),
    ask("s19-i", "Let's do part (i). What is $36^{\\frac12}$?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 6,
      form: (_S, box) => row([pw("q", 36, fx(1, 2)), eq(), box]),
      slips: [{ v: "18", say: "That's half of $36$. The index $\\frac12$ means the square root." }],
      walk: [
        { say: "The index $\\frac12$ means the square root.", tex: "36^{\\frac12} = \\sqrt{36}", show: lit("qe") },
        { say: "Which number, times itself, makes $36$?", tex: "\\square \\times \\square = 36", show: lit("qb") },
      ],
    }),
    askFrac("s19-ii", "Now part (ii). What is $5^{-2}$?", S => { alone(S); room(S, true, 2.4) }, {
      top: 1, bot: 25,
      lead: pw("q", 5, "-2"),
      slips: [{ v: "1/10", say: "$5^2$ is $5 \\times 5$, not $5 \\times 2$." }, { v: "25/1", say: "That's $5^2$. A negative index means one over it." }],
      walk: [
        { say: "A negative index means one over the power.", tex: "5^{-2} = \\frac{1}{5^2}", show: lit("qe") },
        { say: "$5^2$ is $5 \\times 5$.", tex: "\\frac{1}{5 \\times 5}", show: lit("qb") },
      ],
    }),
  ]),
  {
    id: "f-23",
    say: "What about $8^{\\frac23}$? The bottom $3$ is a cube root. The top $2$ is a square.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      at(S, [[1.8, S2 => { S2.vals.k = 1 }], [3.8, S2 => { S2.vals.k = 2 }], [5.6, S2 => { S2.vals.k = 3 }]])
      S.eqFn = S2 => row([
        pw("a", 8, fx(2, 3)),
        ...(S2.vals.k >= 1 ? [eq(), bracketPow("b", atom("br", "\\sqrt[3]{8}", { col: BLUE }), "2")] : []),
        ...(S2.vals.k >= 2 ? [eq("e2"), pw("c", 2, 2)] : []),
        ...(S2.vals.k >= 3 ? [eq("e3"), atom("r", "4")] : []),
      ])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 7.4,
  },
  ...inQuestion(Q_S17, [
    qIntro("s17b-intro", S => { alone(S); S.eqFn = () => pw("h", 125, fx(2, 3)) }, { say: "Here is part (ii) of an earlier question." }),
    ask("s17b-root", "The bottom $3$ is a cube root. What is $\\sqrt[3]{125}$?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 5,
      form: (_S, box) => row([atom("pr", "\\sqrt[3]{125}"), eq(), box]),
      above: () => row([pw("h", 125, fx(2, 3)), eq("ea"), bracketPow("b", atom("br", "\\sqrt[3]{125}"), "2")]),
      walk: [
        { say: "Which number, three times multiplied, makes $125$?", tex: "\\square \\times \\square \\times \\square = 125", show: lit("pr") },
        { say: "Think of the cube numbers: $8$, $27$, $64$, $125$.", tex: "4 \\times 4 \\times 4 = 64", show: lit("pr") },
      ],
    }),
    ask("s17b-q18aii", "The top $2$ is a square. So what is $5^2$?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 25,
      form: (_S, box) => row([pw("h", 125, fx(2, 3)), eq(), pw("c", 5, 2), eq("e2"), box]),
      slips: [{ v: "10", say: "That's $5 \\times 2$. $5^2$ is $5 \\times 5$." }],
      walk: [
        { say: "The cube root of $125$ is $5$.", show: lit("cb") },
        { say: "Now square it.", tex: "5 \\times 5", show: lit("ce") },
      ],
    }),
  ]),
  ...negFrac("w15", Q_W15, 9, 1, 2),
  ...negFrac("s24", Q_S24, 125, 1, 3),
  ...negFrac("w25", Q_W25, 27, 2, 3),
  ...negFrac("w25b", Q_W25B, 16, 3, 4),
  ...inQuestion(Q_W25B, [
    qIntro("w25c-intro", S => { alone(S); S.eqFn = () => w25cHead() }, { say: "Here is part (b) of the same question." }),
    indexAsk("w25c-9", "We need everything as a power of $3$. $9$ is $3$ to what power?", () => atom("n9", "9"), 3, 2, {
      above: () => w25cHead(),
      walk: [{ say: "$9$ is $3 \\times 3$.", tex: "9 = 3 \\times 3", show: lit("n9") }, { say: "How many $3$s is that?", tex: "3 \\times 3", show: lit("qb") }],
    }),
    indexAsk("w25c-81", "So $9^2$ is $(3^2)^2$. What power of $3$ is that?", () => bracketPow("c", pw("ci", 3, 2), "2"), 3, 4, {
      above: () => w25cHead(),
      slips: [{ v: "22", say: "A power of a power multiplies the indices: $2 \\times 2$." }],
      walk: [{ say: "A power of a power multiplies the indices.", tex: "2 \\times 2", show: lit("cie", "co") }, { say: "So $9^2 = 3^{\\square}$.", show: lit("cie", "co") }],
    }),
    askFrac("w25c-q19b", "Now $3^4 \\times 3^{-\\frac12}$. The indices add. What is $4 - \\frac{1}{2}$?", S => { alone(S); room(S, true, 2.4) }, {
      top: 7, bot: 2,
      form: (_S, boxes) => stack("w", row([w25cHead(), eq(), pw("d", 3, 4, { col: BLUE }), op("dm", "\\times"), pw("e", 3, `-${fx(1, 2)}`, { col: PINK })]), row([atom("i4", "4", { col: BLUE }), op("im", "-"), fr("ih", 1, 2, { col: PINK }), eq("e9"), boxes])),
      walk: [
        { say: "Write $4$ as halves.", tex: "4 = \\frac{8}{2}", show: lit("i4") },
        { say: "Take one half away.", tex: "\\frac{8}{2} - \\frac{1}{2}", show: lit("iht", "ihb") },
      ],
      then: S => { S.note = { text: "So the answer is $3^{\\frac{7}{2}}$.", until: S.time + 600, tone: "calm" } },
    }),
  ]),
  ...inQuestion(Q_S22, [
    qIntro("s22b-intro", S => { alone(S); S.eqFn = () => s22bHead() }, { say: "Here is part (b) of an earlier question." }),
    watch("s22b-mul", "A power of a power multiplies the indices. So $6$ times $k$ must make $2$.", S => {
      alone(S)
      S.vals.k = 0
      later(S, 1.6, S2 => { S2.vals.k = 1 })
      S.eqFn = S2 => stack("w", s22bHead(), S2.vals.k ? row([atom("s6", "6"), op("sx", "\\times"), atom("sk", "k", { col: PINK }), eq("e2"), atom("s2", "2")]) : atom("sg", "\\phantom{6 \\times k = 2}"))
      look(S, ["eq"])
    }, 4.6),
    askFrac("s22b-q15b", "What is $k$?", S => { alone(S); room(S, true, 2.4) }, {
      top: 1, bot: 3, lowest: true,
      lead: atom("k", "k", { col: PINK }),
      above: () => row([atom("s6", "6"), op("sx", "\\times"), atom("sk", "k", { col: PINK }), eq("e2"), atom("s2", "2")]),
      slips: [{ v: "3/1", say: "$6 \\times 3$ is $18$. We need $6 \\times k$ to make $2$." }],
      walk: [
        { say: "Move the $6$ across: it divides the $2$.", tex: "k = \\frac{2}{6}", show: lit("s6") },
        { say: "Then simplify.", tex: "\\frac{2}{6}", show: lit("s2") },
      ],
    }),
  ]),
]
function w25cHead(): ENode { return row([pw("a", 9, 2), op("m", "\\times"), pw("b", 3, `-${fx(1, 2)}`)]) }
function s22bHead(): ENode { return row([bracketPow("h", pw("a", 3, 6), "k"), eq("he"), pw("b", 3, 2)]) }

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, these are the rules for indices.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Multiply: add the indices. $2^3 \\times 2^4 = 2^7$",
          "Divide: take them away. $2^5 \\div 2^3 = 2^2$",
          "A power of a power: multiply. $(2^3)^2 = 2^6$",
          "$2^0 = 1$, and $2^{-3} = \\frac{1}{2^3}$",
          "$9^{\\frac12} = \\sqrt{9}$ and $8^{\\frac13} = \\sqrt[3]{8}$",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...INDEX, ...MULTIPLY, ...DIVIDE, ...POWPOW, ...ZERO, ...NEGATIVE, ...FRACTIONAL, ...END]
void CHALK
void YELLOW
void QUIET

const PARTS: [string, string][] = [
  ["ix-name", "The index"],
  ["mul-out", "Multiplying powers"],
  ["div-out", "Dividing powers"],
  ["pp-out", "A power of a power"],
  ["z-cancel", "The zero index"],
  ["n-ladder", "Negative indices"],
  ["f-half", "Fractional indices"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
