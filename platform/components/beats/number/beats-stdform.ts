/**
 * Standard form (1.8), on the number board.
 *
 * Powers of ten: a ladder 10¹ to 10⁶, each ten times the last; zeros counted.
 * Big numbers: a number from 1 up to 10 times a power of ten (4.2 × 10⁶ is
 * 4 200 000; which of three is in standard form); 3 500 000 written out with
 * its point at the end, the student taps the first digit, the point hops left
 * over the digits one place at a time (each hop counted), the zeros at the
 * end go, × 10⁶; 280 000 typed. Exam: s24_12 Q14(a) 42 000 000, w16_11 Q10(a)
 * 450 000 000, s20_12 Q14(a) Egypt 97 500 000, w17_12 Q16(a) 360 million.
 * Small numbers: the ladder down to 10⁻³; 0.0036, the point hops right, the
 * power is negative; 0.000 72 typed. Exam: s17_11 Q14(a), w23_12 Q8(a),
 * s21_12 Q13(a). Back to ordinary numbers: the point hops back, zeros fill
 * in; s22_12 Q14(a) four numbers put in order. Not yet in standard form:
 * s16_11 Q6(a) 0.034 × 10⁻³, w19_12 Q11(a) 4500 × 1000². Multiplying and
 * dividing: numbers together, powers together (they glide into place);
 * w23_12 Q8(b), s21_12 Q13(b) (12 × 10²⁰ is right but not finished),
 * w20_11 Q9(b). Adding and taking away: the powers made the same first;
 * w24_12 Q13, s24_12 Q14(b).
 *
 * Colours: the point yellow, its hops yellow; the first number blue, the
 * power of ten pink; green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, paren, eqSlow, eqHop, type ENode } from "../equation"
import { type Scene, BLUE, PINK, CHALK, YELLOW, QUIET, resetBeat, ladder, strip, later, groupNum } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, stack, lit, inQuestion, qIntro, pickBeat, withSay, askSF, sfNode, pwAsk, tapOrder } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const at = (S: Scene, list: [number, (S: Scene) => void][]) => list.forEach(([t, f]) => later(S, t, f))
const x = (id: string) => op(id, "\\times")
const eq = (id = "e") => op(id, "=")
const n = (id: string, t: string | number, col?: string) => atom(id, String(t), { col })
/** 10 to a power, as working (ids `${id}t`, `${id}n`). */
const ten = (id: string, p: number | string, col = PINK) => row([atom(`${id}t`, "10"), atom(`${id}n`, String(p), { col, scale: 0.62, raise: 0.4 })], 0.06)

// ── the point moving over the digits ─────────────────────────────────────

/** A number's digits (no point), the digit the point sits after at first, and which digits show. */
interface PSpec { p: string; D: string; pt0: number; lo?: number; hi?: number }

/**
 * The digits from `lo` to `hi` with the point just after digit `pt` (hidden
 * when `showPt` is false). Digits that leave fade; digits that come fade in.
 */
function ptRow(P: PSpec, pt: number, o: { lo?: number; hi?: number; showPt?: boolean; tail?: ENode[]; quiet?: number[] } = {}): ENode {
  const lo = Math.max(0, Math.min(o.lo ?? P.lo ?? 0, pt)), hi = Math.min(P.D.length - 1, Math.max(o.hi ?? P.hi ?? P.D.length - 1, pt))
  const items: ENode[] = []
  for (let i = lo; i <= hi; i++) {
    items.push(atom(`${P.p}${i}`, P.D[i], { col: o.quiet?.includes(i) ? QUIET : CHALK }))
    if (i === pt && o.showPt !== false) items.push(atom(`${P.p}pt`, ".", { col: YELLOW }))
  }
  return row([row(items, 0.03), ...(o.tail ?? [])], 0.1)
}
/** The point hops from `from` to `to`, one place every `gap` seconds; each hop is drawn as an arc over the digit it passes, counted. */
function hop(S: Scene, P: PSpec, from: number, to: number, t0 = 0.4, gap = 0.62, o: { label?: boolean } = {}) {
  const dir = to < from ? -1 : 1
  S.vals.pt = from
  const steps = Math.abs(to - from)
  for (let k = 1; k <= steps; k++) {
    later(S, t0 + (k - 1) * gap, S2 => {
      // each hop goes to its own place (an answer typed mid-hop may already have moved the point)
      const was = from + (k - 1) * dir
      const now = from + k * dir
      const passed = dir < 0 ? was : now
      S2.vals.pt = now
      eqSlow(S2.eq, gap * 0.85, 0.4, true)
      S2.overArcs = [...S2.overArcs, { over: `${P.p}${passed}`, t0: S2.time, col: YELLOW, dir: dir as 1 | -1, label: o.label === false ? undefined : String(k) }]
    })
  }
}
/** The arcs of hops already made (from a cold open). */
function arcsMade(S: Scene, P: PSpec, from: number, to: number, label = true) {
  const dir = to < from ? -1 : 1
  S.overArcs = []
  for (let k = 1; k <= Math.abs(to - from); k++) {
    const was = from + (k - 1) * dir, now = was + dir
    S.overArcs.push({ over: `${P.p}${dir < 0 ? was : now}`, t0: -99, col: YELLOW, dir: dir as 1 | -1, label: label ? String(k) : undefined })
  }
}
/** Whether the point shows: always for a decimal, and for a whole number once it has moved. */
const ptShown = (P: PSpec, pt: number) => P.pt0 < P.D.length - 1 || pt !== P.pt0
/** First digit that is not 0. */
const firstNZ = (D: string) => D.split("").findIndex(c => c !== "0")
/** Last digit that is not 0. */
const lastNZ = (D: string) => D.length - 1 - D.split("").reverse().findIndex(c => c !== "0")
/** The power standard form needs: how far the point moves (left is positive). */
const powerOf = (P: PSpec) => P.pt0 - firstNZ(P.D)
/** The number's first part in standard form (4.2), as written. */
const aOf = (P: PSpec) => { const f = firstNZ(P.D), l = lastNZ(P.D); return P.D[f] + (l > f ? "." + P.D.slice(f + 1, l + 1) : "") }
/** The number as an ordinary number, grouped as on the papers. */
function ordinary(P: PSpec): string {
  const s = P.D.slice(0, P.pt0 + 1) + (P.pt0 < P.D.length - 1 ? "." + P.D.slice(P.pt0 + 1) : "")
  return groupNum(s.replace(/^0+(?=\d)/, ""))
}

/** The number written out, its point where it is (stage: 0 no point; 1 point at its place). */
function numBoard(P: PSpec, o: { point?: boolean; keys?: boolean } = {}) {
  return (S: Scene) => {
    resetBeat(S)
    room(S, !!o.keys, o.keys ? 3.6 : 0)
    S.vals.pt = P.pt0
    S.eqFn = S2 => ptRow(P, S2.vals.pt ?? P.pt0, { showPt: !!o.point || ptShown(P, S2.vals.pt ?? P.pt0) })
  }
}
/** Tap the digit the point goes after; then the point hops there. */
function tapFirst(id: string, text: string, P: PSpec, o: { wait?: number; label?: boolean } = {}): Beat {
  const f = firstNZ(P.D)
  return {
    id, say: text,
    enter: S => {
      numBoard(P, { point: true })(S)
      S.atomTaps = P.D.split("").map((_, i) => `${P.p}${i}`)
      S.atomWant = [`${P.p}${f}`]
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("tapped")) return
        const i = Number(aid.slice(P.p.length))
        if (i !== f) {
          S2.note = { text: P.D[i] === "0" ? "That's a $0$. The point goes after the first digit that is not $0$." : "Not that digit. Look for the first digit that is not $0$.", until: S2.time + 4.6, tone: "wrong" }
          return
        }
        S2.got.add("tapped")
        S2.atomTaps = null
        S2.flashGood = 1
        S2.touched = "eq"
        S2.note = null
        hop(S2, P, P.pt0, f, 0.5, 0.62, { label: o.label })
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 1000 + Math.abs(P.pt0 - f) * 620 + 2000,
  }
}

/** Show me how for writing a number in standard form: the point after the first digit, the hops drawn, the sign. Never the answer. */
function sfWalk(P: PSpec): Walk {
  const f = firstNZ(P.D)
  const big = P.pt0 > f
  return [
    { say: `The point goes just after the first digit that is not $0$, the $${P.D[f]}$.`, show: S => { S.eqLit = [`${P.p}${f}`] } },
    { say: "Watch it hop, one place at a time. Count the hops.", show: S => { S.eqLit = []; S.overArcs = []; hop(S, P, P.pt0, f, 0.3, 0.5, { label: false }) } },
    { say: big ? "The number is big, so the power is positive." : "The number is small, so the power is negative.", show: S => { S.eqLit = [`${P.p}pt`] } },
  ]
}
/** Write a number in standard form: the number written out above, the boxes under it. */
function sfAsk(id: string, text: string, P: PSpec, o: { slips?: { a: number; n: number; say: string }[] } = {}): Beat {
  return askSF(id, text, numBoard(P, { keys: true }), {
    a: Number(aOf(P)), n: powerOf(P),
    above: S => ptRow(P, S.vals.pt ?? P.pt0, { showPt: ptShown(P, S.vals.pt ?? P.pt0) }),
    form: (_S, b) => row([atom(`${P.p}q`, ordinary(P)), eq("eqa"), b]),
    slips: o.slips,
    walk: sfWalk(P),
    then: S => { const f = firstNZ(P.D); S.timers = []; S.vals.pt = f },
  })
}

// ── 1. Powers of ten ─────────────────────────────────────────────────────

const UP = [1, 2, 3, 4, 5].map(k => ({ id: `u${k}`, top: `10^{${k}}`, bot: groupNum(10 ** k) }))
const DOWN = [2, 1, 0, -1, -2, -3].map(k => ({ id: `d${k}`, top: `10^{${k}}`, bot: k >= 0 ? String(10 ** k) : (10 ** k).toFixed(-k) }))

const POWERS: Beat[] = [
  watch("pt-intro", "The Sun is about $150\\,000\\,000$ km from the Earth. That's a lot of zeros to write.", S => { alone(S); S.eqFn = () => row([atom("sun", "150\\,000\\,000"), atom("km", "\\text{ km}")]); look(S, ["eq"]) }, 4.6),
  {
    id: "pt-ladder",
    say: "Here are the powers of $10$. Each one is ten times the one before.",
    enter: S => {
      alone(S)
      ladder(S, UP, { shown: 0, arrow: "\\times 10" })
      at(S, UP.map((_, i) => [0.5 + i * 0.7, (S2: Scene) => { if (S2.ladder) S2.ladder.shown = i + 1 }]))
      look(S)
    },
    cta: "", ctaAfter: 5.6,
  },
  ask("pt-zeros", "How many zeros does $10^5$ have?", S => { alone(S); room(S, true, 2.4); ladder(S, UP, { arrow: "\\times 10" }) }, {
    answer: 5,
    form: (_S, box) => row([atom("q", "10^5"), atom("qh", "\\text{ has }"), box, atom("qz", "\\text{ zeros}")]),
    walk: [{ say: "Look at $10^5$ in the row. Count its zeros.", show: S => { if (S.ladder) S.ladder.lit = 4 } }],
  }),
  watch("pt-same", "The power says how many zeros. $10^5$ is $1$ followed by $5$ zeros.", S => { alone(S); ladder(S, UP, { arrow: "\\times 10", lit: 4 }) }, 4.2),
]

// ── 2. Big numbers ───────────────────────────────────────────────────────

const B1: PSpec = { p: "a", D: "3500000", pt0: 6 }
const B2: PSpec = { p: "bb", D: "280000", pt0: 5 }

const BIG: Beat[] = [
  watch("bg-sf", "In *standard form*, a number is written as a number from $1$ up to $10$, times a power of $10$.", S => { alone(S); S.eqFn = () => sfNode("s", "4.2", 6, { acol: BLUE, ncol: PINK }); look(S, ["eq"]) }, 5.2),
  {
    id: "bg-means",
    say: "$4.2 \\times 10^6$ means $4.2 \\times 1\\,000\\,000$.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      later(S, 1.2, S2 => { S2.vals.k = 1 })
      S.eqFn = S2 => row([sfNode("s", "4.2", 6, { acol: BLUE, ncol: PINK }), ...(S2.vals.k ? [eq(), n("m0", "4.2", BLUE), x("mx"), n("m1", "1\\,000\\,000", PINK)] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3.8,
  },
  ask("bg-work", "What is $4.2 \\times 1\\,000\\,000$?", S => { alone(S); room(S, true, 2.4) }, {
    answer: 4200000, max: 8,
    above: () => row([sfNode("s", "4.2", 6, { acol: BLUE, ncol: PINK }), eq("ea"), n("m0", "4.2", BLUE), x("mx"), n("m1", "1\\,000\\,000", PINK)]),
    form: (_S, box) => row([n("w0", "4.2"), x("wx"), n("w1", "1\\,000\\,000"), eq(), box]),
    slips: [{ v: "42000000", say: "That's ten times too big. $4.2$ is $4$ and a bit." }, { v: "420000", say: "That's ten times too small. Count the zeros again." }],
    walk: [
      { say: "$4 \\times 1\\,000\\,000$ is $4$ million.", show: lit("w0") },
      { say: "$4.2$ is a little more than $4$, so the answer is a little more than $4$ million.", show: lit("w1") },
    ],
  }),
  pickBeat("bg-pick", "All three of these are $4\\,200\\,000$. Which one is in standard form?", S => { alone(S); room(S, true, 2.4); S.eqFn = () => atom("n42", "4\\,200\\,000") }, {
    options: ["$42 \\times 10^5$", "$4.2 \\times 10^6$", "$0.42 \\times 10^7$"],
    answer: 1,
    notes: { 0: "$42$ is more than $10$. The first number must be less than $10$.", 2: "$0.42$ is less than $1$. The first number must be $1$ or more." },
  }),
  watch("bg-35", "Let's write $3\\,500\\,000$ in standard form.", S => { numBoard(B1)(S); look(S, ["eq"]) }, 3.4),
  {
    id: "bg-pt",
    say: "A whole number has its point at the end. We don't usually write it.",
    enter: S => { numBoard(B1)(S); later(S, 1.2, S2 => { S2.eqFn = S3 => ptRow(B1, S3.vals.pt ?? B1.pt0, { showPt: true }); S2.eqLit = ["apt"] }); look(S, ["eq"]) },
    cta: "", ctaAfter: 4.0,
  },
  tapFirst("bg-tap", "The point must go just after the first digit. Tap that digit.", B1),
  ask("bg-count", "How many places did the point move?", S => {
    alone(S)
    room(S, true, 2.4)
    arcsMade(S, B1, B1.pt0, 0, false)
    S.vals.pt = 0
  }, {
    answer: 6,
    above: S => ptRow(B1, S.vals.pt ?? 0),
    form: (_S, box) => row([atom("cq", "\\text{places}"), eq(), box]),
    walk: [
      { say: "Each arc is one place the point moved.", show: S => { S.overArcs = []; hop(S, B1, B1.pt0, 0, 0.2, 0.45, { label: false }) } },
      { say: "Count the arcs from the right.", show: lit("a6", "a5", "a4", "a3", "a2", "a1") },
    ],
    then: S => { arcsMade(S, B1, B1.pt0, 0) },
  }),
  {
    id: "bg-zeros",
    say: "Now the zeros at the end come after the point. They change nothing, so they go.",
    enter: S => {
      alone(S)
      arcsMade(S, B1, B1.pt0, 0)
      S.vals.k = 0
      later(S, 1.6, S2 => { S2.vals.k = 1; S2.overArcs = []; eqSlow(S2.eq, 1.0, 0.4, true) })
      S.eqFn = S2 => ptRow(B1, 0, { hi: S2.vals.k ? 1 : 6, quiet: [2, 3, 4, 5, 6] })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.4,
  },
  {
    id: "bg-ten",
    say: "The point moved $6$ places, so we multiply by $10^6$. $3\\,500\\,000 = 3.5 \\times 10^6$.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      later(S, 1.0, S2 => { S2.vals.k = 1 })
      S.eqFn = S2 => ptRow(B1, 0, { hi: 1, tail: S2.vals.k ? [x("tx"), ten("tp", 6)] : [] })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.8,
  },
  sfAsk("bg-280", "Write $280\\,000$ in standard form.", B2),
]

// ── exam questions on big numbers ────────────────────────────────────────

const X1: PSpec = { p: "c", D: "42000000", pt0: 7 }
const X2: PSpec = { p: "d", D: "450000000", pt0: 8 }
const X3: PSpec = { p: "f", D: "97500000", pt0: 7 }
const X4: PSpec = { p: "g", D: "360000000", pt0: 8 }
const Q_S24a = "(a) Write $42\\,000\\,000$ in standard form."
const Q_W16 = "(a) Write the number $450\\,000\\,000$ in standard form."
const Q_S20 = "(a) In 2017, the population of Egypt was $97\\,500\\,000$. Write this population in standard form."
const Q_W17 = "(a) Write the number $360$ million in standard form."

const BIGEXAM: Beat[] = [
  ...inQuestion(Q_S24a, [
    qIntro("x1-intro", numBoard(X1)),
    tapFirst("x1-tap", "Tap the digit the point goes after.", X1),
    askSF("x1-ask", "So what is $42\\,000\\,000$ in standard form?", S => { alone(S); room(S, true, 3.6); arcsMade(S, X1, X1.pt0, 0); S.vals.pt = 0 }, {
      a: 4.2, n: 7,
      above: () => ptRow(X1, 0),
      form: (_S, b) => row([atom("cq", "42\\,000\\,000"), eq("eqa"), b]),
      walk: [
        { say: "The first number is the digits that are left, with the point after the $4$.", show: lit("c0", "c1") },
        { say: "Count the arcs. That's how many places the point moved.", show: S => { S.overArcs = []; hop(S, X1, X1.pt0, 0, 0.2, 0.4) } },
      ],
    }),
  ]),
  ...inQuestion(Q_W16, [
    qIntro("x2-intro", numBoard(X2)),
    sfAsk("x2-ask", "Write $450\\,000\\,000$ in standard form.", X2),
  ]),
  ...inQuestion(Q_S20, [
    qIntro("x3-intro", numBoard(X3)),
    sfAsk("x3-ask", "Write $97\\,500\\,000$ in standard form.", X3),
  ]),
  ...inQuestion(Q_W17, [
    qIntro("x4-intro", S => { alone(S); S.eqFn = () => row([atom("mq", "360"), atom("mw", "\\text{ million}")]) }),
    ask("x4-num", "A million is $1\\,000\\,000$. Write $360$ million as a number.", S => { alone(S); room(S, true, 2.4) }, {
      answer: 360000000, max: 10,
      form: (_S, box) => row([atom("mq", "360"), x("mx"), atom("mm", "1\\,000\\,000"), eq(), box]),
      slips: [{ v: "3600000", say: "Count the zeros: $360$ has one, and a million has six." }, { v: "36000000", say: "Count the zeros: $360$ has one, and a million has six." }],
      walk: [
        { say: "Multiplying by a million puts six zeros after the number.", show: lit("mm") },
        { say: "Write $360$, then six more zeros.", show: lit("mq") },
      ],
    }),
    sfAsk("x4-ask", "Now write it in standard form.", X4),
  ]),
]

// ── 3. Small numbers ─────────────────────────────────────────────────────

const M1: PSpec = { p: "h", D: "00036", pt0: 0 }
const M2: PSpec = { p: "i", D: "000072", pt0: 0 }

const SMALL: Beat[] = [
  {
    id: "sm-ladder",
    say: "Going down, each power of $10$ is a tenth of the one before.",
    enter: S => {
      alone(S)
      ladder(S, DOWN, { shown: 0, arrow: "\\div 10" })
      at(S, DOWN.map((_, i) => [0.5 + i * 0.7, (S2: Scene) => { if (S2.ladder) S2.ladder.shown = i + 1 }]))
      look(S)
    },
    cta: "", ctaAfter: 5.6,
  },
  watch("sm-neg", "A negative power makes a small number. $10^{-3}$ is $0.001$.", S => { alone(S); ladder(S, DOWN, { arrow: "\\div 10", lit: 5 }) }, 4.2),
  watch("sm-36", "Let's write $0.0036$ in standard form.", S => { numBoard(M1, { point: true })(S); look(S, ["eq"]) }, 3.4),
  tapFirst("sm-tap", "The point goes just after the first digit that is not $0$. Tap it.", M1),
  {
    id: "sm-lead",
    say: "The zeros in front now come before the point. They change nothing, so they go.",
    enter: S => {
      alone(S)
      arcsMade(S, M1, 0, 3)
      S.vals.k = 0
      later(S, 1.6, S2 => { S2.vals.k = 1; S2.overArcs = []; eqSlow(S2.eq, 1.0, 0.4, true) })
      S.eqFn = S2 => ptRow(M1, 3, { lo: S2.vals.k ? 3 : 0, quiet: [0, 1, 2] })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.4,
  },
  {
    id: "sm-sign",
    say: "It moved $3$ places, and the number is small, so the power is negative. $0.0036 = 3.6 \\times 10^{-3}$.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      later(S, 1.2, S2 => { S2.vals.k = 1 })
      S.eqFn = S2 => ptRow(M1, 3, { lo: 3, tail: S2.vals.k ? [x("tx"), ten("tp", -3)] : [] })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.4,
  },
  sfAsk("sm-72", "Write $0.000\\,72$ in standard form.", M2, { slips: [{ a: 7.2, n: 4, say: "The number is small, so the power is negative." }] }),
]

const Y1: PSpec = { p: "j", D: "0000186", pt0: 0 }
const Y2: PSpec = { p: "k", D: "000493", pt0: 0 }
const Y3: PSpec = { p: "l", D: "0000053", pt0: 0 }
const Q_S17 = "(a) Write $0.000\\,186$ in standard form."
const Q_W23a = "(a) Write the number $0.004\\,93$ in standard form."
const Q_S21a = "(a) Write $0.000\\,053$ in standard form."

const SMALLEXAM: Beat[] = [
  ...inQuestion(Q_S17, [
    qIntro("y1-intro", numBoard(Y1, { point: true })),
    sfAsk("y1-ask", "Write $0.000\\,186$ in standard form.", Y1),
  ]),
  ...inQuestion(Q_W23a, [
    qIntro("y2-intro", numBoard(Y2, { point: true })),
    sfAsk("y2-ask", "Write $0.004\\,93$ in standard form.", Y2),
  ]),
  ...inQuestion(Q_S21a, [
    qIntro("y3-intro", numBoard(Y3, { point: true })),
    sfAsk("y3-ask", "Write $0.000\\,053$ in standard form.", Y3),
  ]),
]

// ── 4. Back to ordinary numbers ──────────────────────────────────────────

const O1: PSpec = { p: "m", D: "26000", pt0: 0, hi: 1 }
const O2: PSpec = { p: "o", D: "0004", pt0: 3, lo: 3 }
const Q_S22 = "(a) Write these numbers in order of size, starting with the smallest. $2000$ $\\quad 0.002$ $\\quad 2 \\times 10^{-4}$ $\\quad 2 \\times 10^{-2}$"
const S22_ITEMS = [
  { id: "a", tex: "2000" },
  { id: "b", tex: "0.002" },
  { id: "c", tex: "2 \\times 10^{-4}" },
  { id: "d", tex: "2 \\times 10^{-2}" },
]

const BACK: Beat[] = [
  {
    id: "bk-26",
    say: "To go back, the point hops the other way. In $2.6 \\times 10^4$ it hops $4$ places right, one power of ten for each hop.",
    enter: S => {
      alone(S)
      S.vals.pt = 0
      later(S, 1.4, S2 => { hop(S2, O1, 0, 4, 0, 0.9) })
      S.eqFn = S2 => { const pt = S2.vals.pt ?? 0; return ptRow(O1, pt, { hi: Math.max(1, pt), showPt: pt < Math.max(1, pt), tail: pt < 4 ? [x("tx"), ten("tp", 4 - pt)] : [] }) }
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.6,
  },
  watch("bk-fill", "Each hop past the end puts in a $0$. So $2.6 \\times 10^4 = 26\\,000$.", S => { alone(S); arcsMade(S, O1, 0, 4); S.eqFn = () => ptRow(O1, 4, { showPt: false }); look(S, ["eq"]) }, 4.2),
  ask("bk-31", "Write $3.1 \\times 10^5$ as an ordinary number.", S => { alone(S); room(S, true, 2.4) }, {
    answer: 310000, max: 8,
    form: (_S, box) => row([sfNode("q", "3.1", 5, { acol: BLUE, ncol: PINK }), eq(), box]),
    slips: [{ v: "31000", say: "Count the hops: the point moves $5$ places." }, { v: "3100000", say: "Count the hops: the point moves $5$ places." }],
    walk: [
      { say: "The power is $5$, so the point hops $5$ places right.", show: lit("qn") },
      { say: "Each hop past the end puts in a $0$.", show: lit("qa") },
    ],
  }),
  {
    id: "bk-4",
    say: "A negative power hops the point left. In $4 \\times 10^{-3}$ it hops $3$ places left.",
    enter: S => {
      alone(S)
      S.vals.pt = 3
      later(S, 1.4, S2 => { hop(S2, O2, 3, 0, 0, 0.9) })
      S.eqFn = S2 => { const pt = S2.vals.pt ?? 3; return ptRow(O2, pt, { showPt: pt < 3, tail: pt > 0 ? [x("tx"), ten("tp", -pt)] : [] }) }
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.0,
  },
  watch("bk-fill2", "Each hop puts in a $0$ in front. So $4 \\times 10^{-3} = 0.004$.", S => { alone(S); arcsMade(S, O2, 3, 0); S.eqFn = () => ptRow(O2, 0, { lo: 0 }); look(S, ["eq"]) }, 4.2),
  ask("bk-52", "Write $5.2 \\times 10^{-4}$ as an ordinary number.", S => { alone(S); room(S, true, 2.4) }, {
    answer: 0.00052, dec: true, max: 9, typed: "0.00052",
    form: (_S, box) => row([sfNode("q", "5.2", -4, { acol: BLUE, ncol: PINK }), eq(), box]),
    slips: [{ v: "0.0052", say: "Count the hops: the point moves $4$ places left." }, { v: "52000", say: "The power is negative, so the number is small." }],
    walk: [
      { say: "The power is $-4$, so the point hops $4$ places left.", show: lit("qn") },
      { say: "Each hop puts in a $0$ in front.", show: lit("qa") },
    ],
  }),
  ...inQuestion(Q_S22, [
    qIntro("s22-intro", S => { alone(S); strip(S, S22_ITEMS) }),
    ask("s22-c", "First, what is $2 \\times 10^{-4}$ as an ordinary number?", S => { alone(S); room(S, true, 2.4); strip(S, S22_ITEMS) }, {
      answer: 0.0002, dec: true, max: 8, typed: "0.0002",
      form: (_S, box) => row([sfNode("q", 2, -4, { acol: BLUE, ncol: PINK }), eq(), box]),
      slips: [{ v: "20000", say: "The power is negative, so the number is small." }],
      walk: [{ say: "The point hops $4$ places left, a $0$ in front for each.", show: lit("qn") }],
      then: S => { const it = S.strip?.items.find(i => i.id === "c"); if (it) { it.note = "= 0.0002"; it.noteCol = QUIET } },
    }),
    ask("s22-d", "Now, what is $2 \\times 10^{-2}$ as an ordinary number?", S => { alone(S); room(S, true, 2.4); strip(S, S22_ITEMS.map(i => (i.id === "c" ? { ...i, note: "= 0.0002", noteCol: QUIET } : i))) }, {
      answer: 0.02, dec: true, max: 8, typed: "0.02",
      form: (_S, box) => row([sfNode("r", 2, -2, { acol: BLUE, ncol: PINK }), eq(), box]),
      slips: [{ v: "200", say: "The power is negative, so the number is small." }],
      walk: [{ say: "The point hops $2$ places left, a $0$ in front for each.", show: lit("rn") }],
      then: S => { const it = S.strip?.items.find(i => i.id === "d"); if (it) { it.note = "= 0.02"; it.noteCol = QUIET } },
    }),
    tapOrder("s22-order", "Now tap them in order, smallest first.", S => {
      alone(S)
      strip(S, S22_ITEMS.map(i => (i.id === "c" ? { ...i, note: "= 0.0002", noteCol: QUIET } : i.id === "d" ? { ...i, note: "= 0.02", noteCol: QUIET } : i)))
    }, {
      order: ["c", "b", "d", "a"],
      notes: { a: "$2000$ is the biggest of all.", b: "$0.002$ is bigger than $0.0002$.", d: "$0.02$ is bigger than $0.002$." },
    }),
  ]),
]

// ── 5. Not yet in standard form ──────────────────────────────────────────

const Q_S16 = "(a) Write the number $0.034 \\times 10^{-3}$ in standard form."
const Q_W19 = "(a) Express $4500 \\times 1000^2$ in standard form."
const F1: PSpec = { p: "q", D: "0034", pt0: 0 }
const F2: PSpec = { p: "r", D: "4500", pt0: 3 }

const FIX: Beat[] = [
  ...inQuestion(Q_S16, [
    qIntro("f1-intro", S => { alone(S); S.eqFn = () => row([atom("fa", "0.034", { col: BLUE }), x("fx"), ten("ft", -3)]) }, { say: "Here is a question from a past paper. The first number is not from $1$ up to $10$ yet." }),
    askSF("f1-a", "First write $0.034$ in standard form.", S => { numBoard(F1, { point: true, keys: true })(S) }, {
      a: 3.4, n: -2,
      above: S => ptRow(F1, S.vals.pt ?? 0, { showPt: true }),
      form: (_S, b) => row([atom("fq", "0.034"), eq("eqa"), b]),
      walk: sfWalk(F1),
      then: S => { S.vals.pt = 2 },
    }),
    askSF("f1-b", "So it is $3.4 \\times 10^{-2} \\times 10^{-3}$. Put the powers of ten together.", S => { alone(S); room(S, true, 3.6) }, {
      a: 3.4, n: -5,
      above: () => row([atom("fa", "3.4", { col: BLUE }), x("fx1"), ten("f1", -2), x("fx2"), ten("f2", -3)]),
      form: (_S, b) => row([atom("ga", "3.4"), x("gx1"), ten("g1", -2), x("gx2"), ten("g2", -3), eq("eqa"), b]),
      slips: [{ a: 3.4, n: 6, say: "Multiplying powers adds the indices. $-2$ and $-3$ add to a negative number." }, { a: 3.4, n: -1, say: "Multiplying powers adds the indices, it doesn't take them away." }, { a: 3.4, n: 1, say: "Multiplying powers adds the indices. $-2$ and $-3$ add to a negative number." }],
      walk: [
        { say: "Multiplying powers of the same number: add the indices.", show: lit("g1n", "g2n") },
        { say: "Adding two negative numbers makes a bigger negative number.", show: lit("g1n", "g2n") },
      ],
    }),
  ]),
  ...inQuestion(Q_W19, [
    qIntro("f2-intro", S => { alone(S); S.eqFn = () => row([atom("fa", "4500", { col: BLUE }), x("fx"), row([atom("fk", "1000"), atom("fkn", "2", { scale: 0.62, raise: 0.4 })], 0.06)]) }),
    ask("f2-k", "$1000 = 10^3$. What is $1000^2$ as a power of ten?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 6,
      form: S2 => row([row([atom("fk", "1000"), atom("fkn", "2", { scale: 0.62, raise: 0.4 })], 0.06), eq(), paren("fp", ten("fe", 3)), atom("fpn", "2", { scale: 0.62, raise: 0.78 }), eq("e2"), pwAsk(S2, "pz", 10)]),
      slips: [{ v: "5", say: "$(10^3)^2$ is $10^3 \\times 10^3$. Add the indices." }, { v: "9", say: "$(10^3)^2$ is two lots of $10^3$ multiplied. Add $3$ and $3$." }],
      walk: [
        { say: "$1000^2$ means $1000 \\times 1000$.", tex: "1000^2 = 10^3 \\times 10^3", show: lit("fk") },
        { say: "Multiplying powers of ten: add the indices.", show: lit("fen") },
      ],
    }),
    askSF("f2-a", "Now write $4500$ in standard form.", S => { numBoard(F2, { keys: true })(S) }, {
      a: 4.5, n: 3,
      above: S => ptRow(F2, S.vals.pt ?? 3, { showPt: (S.vals.pt ?? 3) !== 3 }),
      form: (_S, b) => row([atom("fq", "4500"), eq("eqa"), b]),
      walk: sfWalk(F2),
      then: S => { S.vals.pt = 0 },
    }),
    askSF("f2-b", "So it is $4.5 \\times 10^3 \\times 10^6$. Put the powers together.", S => { alone(S); room(S, true, 3.6) }, {
      a: 4.5, n: 9,
      above: () => row([atom("fa", "4.5", { col: BLUE }), x("fx1"), ten("f1", 3), x("fx2"), ten("f2", 6)]),
      form: (_S, b) => row([atom("ga", "4.5"), x("gx1"), ten("g1", 3), x("gx2"), ten("g2", 6), eq("eqa"), b]),
      slips: [{ a: 4.5, n: 18, say: "Multiplying powers adds the indices. It doesn't multiply them." }],
      walk: [{ say: "Multiplying powers of ten: add the indices.", show: lit("g1n", "g2n") }],
    }),
  ]),
]

// ── 6. Multiplying and dividing ──────────────────────────────────────────

/**
 * (a × 10^p) × (b × 10^q), and on its way to numbers together, powers together, as a hand would do it: 1 the brackets
 * go, 2 "× b" is carried over to stand beside a, 3 there is room for brackets round the numbers and round the powers,
 * 4 they are drawn.
 */
function mulPair(a: string, p: number, b: string, q: number, step: number): ENode {
  const A = atom("ma", a, { col: BLUE }), B = atom("mb", b, { col: BLUE })
  const TA = ten("mp", p), TB = ten("mq", q)
  if (step === 0) return row([paren("m1", row([A, x("mx1"), TA])), x("mx"), paren("m2", row([B, x("mx2"), TB]))])
  if (step === 1) return row([A, x("mx1"), TA, x("mx"), B, x("mx2"), TB])
  if (step === 2) return row([A, x("mx"), B, x("mx1"), TA, x("mx2"), TB])
  const [p1, p2, col] = step === 3 ? ["r1", "r2", "rgba(0,0,0,0)"] : ["n1", "n2", undefined]
  return row([paren(p1, row([A, x("mx"), B]), col), x("mx1"), paren(p2, row([TA, x("mx2"), TB]), col)])
}
/** (a × 10^p) ÷ (b × 10^q) as a fraction, and split into the numbers' fraction times the powers' fraction. */
function divPair(a: string, p: number, b: string, q: number, split: boolean): ENode {
  const A = atom("ma", a, { col: BLUE }), B = atom("mb", b, { col: BLUE })
  const TA = ten("mp", p), TB = ten("mq", q)
  if (!split) return frac("d1", row([A, x("mx1"), TA]), row([B, x("mx2"), TB]))
  return row([frac("d2", A, B), x("mx"), frac("d3", TA, TB)])
}
/** A watch beat: a product is regrouped, one step after another (mulPair). */
function swap(id: string, text: string, pair: (step: number) => ENode): Beat {
  return {
    id, say: text,
    enter: S => {
      alone(S)
      S.vals.k = 0
      later(S, 1.2, S2 => { S2.vals.k = 1; eqSlow(S2.eq, 0.7, 0.1) })
      later(S, 2.1, S2 => { S2.vals.k = 2; eqHop(S2.eq, ["mx", "mb"], 1.7, 0.1) })
      later(S, 4, S2 => { S2.vals.k = 3; eqSlow(S2.eq, 0.6, 0.1) })
      later(S, 4.7, S2 => { S2.vals.k = 4 })
      S.eqFn = S2 => pair(S2.vals.k)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.8,
  }
}
/** A watch beat: a quotient, then split into two with a slow glide. */
function regroup(id: string, text: string, pair: (k: boolean) => ENode, after = 4.6): Beat {
  return {
    id, say: text,
    enter: S => {
      alone(S)
      S.vals.k = 0
      later(S, 1.4, S2 => { S2.vals.k = 1; eqSlow(S2.eq, 1.6, 0.5) })
      S.eqFn = S2 => pair(!!S2.vals.k)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: after,
  }
}

const Q_W23b = "(b) Evaluate $(4 \\times 10^9) \\times (2 \\times 10^{-2})$. Give your answer in standard form."
const Q_S21b = "(b) Evaluate $(1.5 \\times 10^{14}) \\times (8 \\times 10^6)$. Give your answer in standard form."
const Q_W20b = "(b) Evaluate $\\dfrac{1.2 \\times 10^7}{2 \\times 10^{-3}}$, giving your answer in standard form."

const MULDIV: Beat[] = [
  watch("md-intro", "To multiply, we can put the numbers together and the powers of ten together.", S => { alone(S); S.eqFn = () => mulPair("3", 4, "2", 5, 0); look(S, ["eq"]) }, 4.2),
  swap("md-swap", "Multiplying can be done in any order, so the pieces can move.", k => mulPair("3", 4, "2", 5, k)),
  askSF("md-ask", "Multiply the numbers, and add the indices.", S => { alone(S); room(S, true, 3.6) }, {
    a: 6, n: 9,
    above: () => mulPair("3", 4, "2", 5, 4),
    form: (_S, b) => row([atom("w", "="), b]),
    slips: [{ a: 6, n: 20, say: "Multiplying powers adds the indices. It doesn't multiply them." }, { a: 5, n: 9, say: "The powers are right. Multiply the numbers, don't add them." }],
    walk: [
      { say: "Multiply the numbers: $3 \\times 2$.", show: lit("ma", "mb") },
      { say: "Multiplying powers of ten: add the indices.", show: lit("mpn", "mqn") },
    ],
  }),
  ...inQuestion(Q_W23b, [
    qIntro("m1-intro", S => { alone(S); S.eqFn = () => mulPair("4", 9, "2", -2, 0) }),
    swap("m1-swap", "Put the numbers together and the powers together.", k => mulPair("4", 9, "2", -2, k)),
    askSF("m1-ask", "Now multiply the numbers and add the indices.", S => { alone(S); room(S, true, 3.6) }, {
      a: 8, n: 7,
      above: () => mulPair("4", 9, "2", -2, 4),
      form: (_S, b) => row([atom("w", "="), b]),
      slips: [{ a: 8, n: 11, say: "Adding $-2$ takes $2$ away." }, { a: 8, n: -18, say: "Multiplying powers adds the indices. It doesn't multiply them." }],
      walk: [
        { say: "Multiply the numbers: $4 \\times 2$.", show: lit("ma", "mb") },
        { say: "Add the indices: $9$ and $-2$.", show: lit("mpn", "mqn") },
      ],
    }),
  ]),
  ...inQuestion(Q_S21b, [
    qIntro("m2-intro", S => { alone(S); S.eqFn = () => mulPair("1.5", 14, "8", 6, 0) }),
    swap("m2-swap", "Put the numbers together and the powers together.", k => mulPair("1.5", 14, "8", 6, k)),
    askSF("m2-ask", "Multiply the numbers and add the indices. Check the first number is less than $10$.", S => { alone(S); room(S, true, 3.6) }, {
      a: 1.2, n: 21,
      above: () => mulPair("1.5", 14, "8", 6, 4),
      form: (_S, b) => row([atom("w", "="), b]),
      notYet: (a, p) => (a === 12 && p === 20 ? "Right size. But $12$ is more than $10$. Write $12$ as $1.2 \\times 10$, then put the powers together." : `That's the right size, but the first number must be from $1$ up to $10$.`),
      walk: [
        { say: "$1.5 \\times 8$ is $8$ and half of $8$ more.", show: lit("ma", "mb") },
        { say: "Add the indices: $14$ and $6$.", show: lit("mpn", "mqn") },
        { say: "If the first number is $10$ or more, write it as a number from $1$ to $10$ times $10$.", show: lit("ma") },
      ],
    }),
  ]),
  watch("md-div", "To divide, divide the numbers and take away the indices.", S => { alone(S); S.eqFn = () => divPair("6", 8, "2", 3, true); look(S, ["eq"]) }, 4.4),
  ...inQuestion(Q_W20b, [
    qIntro("m3-intro", S => { alone(S); S.eqFn = () => divPair("1.2", 7, "2", -3, false) }),
    regroup("m3-split", "Split it into the numbers and the powers.", k => divPair("1.2", 7, "2", -3, k)),
    askSF("m3-ask", "Divide the numbers and take away the indices.", S => { alone(S); room(S, true, 3.6) }, {
      a: 6, n: 9,
      above: () => divPair("1.2", 7, "2", -3, true),
      form: (_S, b) => row([atom("w", "="), b]),
      notYet: (a, p) => (a === 0.6 && p === 10 ? "Right size. But $0.6$ is less than $1$. Write $0.6$ as $6 \\times 10^{-1}$, then put the powers together." : "That's the right size, but the first number must be from $1$ up to $10$."),
      slips: [{ a: 0.6, n: 4, say: "Taking away $-3$ is the same as adding $3$." }, { a: 6, n: 3, say: "Taking away $-3$ is the same as adding $3$." }],
      walk: [
        { say: "Divide the numbers: $1.2 \\div 2$.", show: lit("ma", "mb") },
        { say: "Take away the indices: $7$ take away $-3$.", show: lit("mpn", "mqn") },
        { say: "Taking away a negative number is the same as adding.", show: lit("mqn") },
      ],
    }),
  ]),
]

// ── 7. Adding and taking away ────────────────────────────────────────────

const Q_W24 = "Evaluate. $5 \\times 10^7 - 8 \\times 10^6$ Give your answer in standard form."
const Q_S24b = "(b) Evaluate $(1.3 \\times 10^{-4}) + (7.4 \\times 10^{-3})$. Give your answer in standard form."

/** Two numbers in standard form added or taken away. */
const sum = (id: string, a: string, p: number, sign: string, b: string, q: number) =>
  row([sfNode(`${id}1`, a, p, { acol: BLUE, ncol: PINK }), op(`${id}s`, sign), sfNode(`${id}2`, b, q, { acol: BLUE, ncol: PINK })])

const ADDSUB: Beat[] = [
  watch("ad-intro", "To add or take away, the powers must be the same first.", S => { alone(S); S.eqFn = () => sum("p", "3", 5, "+", "4", 4); look(S, ["eq"]) }, 4.0),
  ask("ad-30", "$10^5$ is ten times $10^4$. Write $3 \\times 10^5$ with the power $4$.", S => { alone(S); room(S, true, 2.4) }, {
    answer: 30,
    above: () => sum("p", "3", 5, "+", "4", 4),
    form: (_S, box) => row([sfNode("q", "3", 5, { acol: BLUE, ncol: PINK }), eq(), box, x("qx2"), ten("qt", 4)]),
    slips: [{ v: "3", say: "$10^4$ is ten times smaller than $10^5$, so the number must be ten times bigger." }, { v: "300", say: "Only one power less, so only ten times bigger." }],
    walk: [
      { say: "$10^5$ is $10 \\times 10^4$.", show: lit("qn") },
      { say: "So $3 \\times 10^5$ is $3 \\times 10 \\times 10^4$.", show: lit("qa") },
    ],
  }),
  ask("ad-34", "Now both have $10^4$. Add $30$ lots and $4$ lots.", S => { alone(S); room(S, true, 2.4) }, {
    answer: 34,
    above: () => row([sfNode("r1", "30", 4, { acol: BLUE, ncol: PINK }), op("rs", "+"), sfNode("r2", "4", 4, { acol: BLUE, ncol: PINK })]),
    form: (_S, box) => row([atom("w", "="), box, x("sx"), ten("st", 4)]),
    walk: [{ say: "Like $30$ apples and $4$ apples, add the numbers. The $10^4$ stays.", show: lit("r1a", "r2a") }],
  }),
  askSF("ad-sf", "Write $34 \\times 10^4$ in standard form.", S => { alone(S); room(S, true, 3.6) }, {
    a: 3.4, n: 5,
    above: () => sfNode("u", "34", 4, { acol: BLUE, ncol: PINK }),
    form: (_S, b) => row([atom("w", "="), b]),
    walk: [
      { say: "$34$ is $3.4 \\times 10$.", show: lit("ua") },
      { say: "That gives one more power of ten.", show: lit("un") },
    ],
  }),
  ...inQuestion(Q_W24, [
    qIntro("a1-intro", S => { alone(S); S.eqFn = () => sum("p", "5", 7, "-", "8", 6) }),
    ask("a1-50", "Write $5 \\times 10^7$ with the power $6$, like the other one.", S => { alone(S); room(S, true, 2.4) }, {
      answer: 50,
      above: () => sum("p", "5", 7, "-", "8", 6),
      form: (_S, box) => row([sfNode("q", "5", 7, { acol: BLUE, ncol: PINK }), eq(), box, x("qx2"), ten("qt", 6)]),
      slips: [{ v: "5", say: "$10^6$ is ten times smaller than $10^7$, so the number must be ten times bigger." }],
      walk: [{ say: "$10^7$ is $10 \\times 10^6$.", show: lit("qn") }],
    }),
    ask("a1-42", "Now take away: $50 \\times 10^6 - 8 \\times 10^6$.", S => { alone(S); room(S, true, 2.4) }, {
      answer: 42,
      above: () => row([sfNode("r1", "50", 6, { acol: BLUE, ncol: PINK }), op("rs", "-"), sfNode("r2", "8", 6, { acol: BLUE, ncol: PINK })]),
      form: (_S, box) => row([atom("w", "="), box, x("sx"), ten("st", 6)]),
      walk: [{ say: "Take away the numbers. The $10^6$ stays.", show: lit("r1a", "r2a") }],
    }),
    askSF("a1-sf", "Write $42 \\times 10^6$ in standard form.", S => { alone(S); room(S, true, 3.6) }, {
      a: 4.2, n: 7,
      above: () => sfNode("u", "42", 6, { acol: BLUE, ncol: PINK }),
      form: (_S, b) => row([atom("w", "="), b]),
      walk: [{ say: "$42$ is $4.2 \\times 10$. That gives one more power of ten.", show: lit("ua") }],
    }),
  ]),
  ...inQuestion(Q_S24b, [
    qIntro("a2-intro", S => { alone(S); S.eqFn = () => sum("p", "1.3", -4, "+", "7.4", -3) }),
    ask("a2-74", "$-4$ is the smaller power. Write $7.4 \\times 10^{-3}$ with the power $-4$.", S => { alone(S); room(S, true, 2.4) }, {
      answer: 74,
      above: () => sum("p", "1.3", -4, "+", "7.4", -3),
      form: (_S, box) => row([sfNode("q", "7.4", -3, { acol: BLUE, ncol: PINK }), eq(), box, x("qx2"), ten("qt", -4)]),
      dec: true,
      slips: [{ v: "0.74", say: "$10^{-4}$ is ten times smaller than $10^{-3}$, so the number must be ten times bigger." }],
      walk: [{ say: "$10^{-4}$ is a tenth of $10^{-3}$, so the number must be ten times bigger.", show: lit("qn") }],
    }),
    ask("a2-753", "Now add: $1.3 \\times 10^{-4} + 74 \\times 10^{-4}$.", S => { alone(S); room(S, true, 2.4) }, {
      answer: 75.3, dec: true, typed: "75.3",
      above: () => row([sfNode("r1", "1.3", -4, { acol: BLUE, ncol: PINK }), op("rs", "+"), sfNode("r2", "74", -4, { acol: BLUE, ncol: PINK })]),
      form: (_S, box) => row([atom("w", "="), box, x("sx"), ten("st", -4)]),
      walk: [{ say: "Add the numbers. The $10^{-4}$ stays.", show: lit("r1a", "r2a") }],
    }),
    askSF("a2-sf", "Write $75.3 \\times 10^{-4}$ in standard form.", S => { alone(S); room(S, true, 3.6) }, {
      a: 7.53, n: -3,
      above: () => sfNode("u", "75.3", -4, { acol: BLUE, ncol: PINK }),
      form: (_S, b) => row([atom("w", "="), b]),
      slips: [{ a: 7.53, n: -5, say: "$75.3$ is $7.53 \\times 10$, so the power goes up by one: $-4$ up one is $-3$." }],
      walk: [
        { say: "$75.3$ is $7.53 \\times 10$.", show: lit("ua") },
        { say: "That's one more power of ten. One up from $-4$.", show: lit("un") },
      ],
    }),
  ]),
]

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is standard form.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "A number from $1$ up to $10$, times a power of $10$.",
          "A big number: the point moves left, the power is positive.",
          "A small number: the point moves right, the power is negative.",
          "Multiply: numbers together, add the indices. Divide: take them away.",
          "Add or take away: make the powers the same first.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...POWERS, ...BIG, ...BIGEXAM, ...SMALL, ...SMALLEXAM, ...BACK, ...FIX, ...MULDIV, ...ADDSUB, ...END]
void stack
void CHALK

const PARTS: [string, string][] = [
  ["pt-intro", "Powers of ten"],
  ["bg-sf", "Big numbers"],
  ["x1-intro", "Exam questions on big numbers"],
  ["sm-ladder", "Small numbers"],
  ["y1-intro", "Exam questions on small numbers"],
  ["bk-26", "Back to ordinary numbers"],
  ["f1-intro", "Putting it in standard form"],
  ["md-intro", "Multiplying and dividing"],
  ["ad-intro", "Adding and taking away"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
