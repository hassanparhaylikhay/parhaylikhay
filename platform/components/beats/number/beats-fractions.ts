/**
 * Fractions (1.4), on the number board.
 *
 * A bar is one whole; cut into 4 equal parts with 3 lit, it is 3/4 (the
 * bottom counts the parts in the whole, the top the parts we have). The
 * student makes 2/5 (taps the bar to cut it, then lights two parts). Every
 * part cut in half gives 6/8, the same size: equivalent fractions, top and
 * bottom multiplied by the same number; going back divides, down to the
 * simplest form (18/24 by the HCF; w20_11 Q6(b), 48 minutes over 2 hours 18
 * minutes). Quarters lit past one whole make 7/4 = 1 3/4: improper fractions
 * and mixed numbers, both ways (s20_11 Q1(a), 23/5). Two fractions are
 * compared by cutting both into the same parts (3/5 and 2/3 in fifteenths).
 *
 * Colours: lit parts blue, a second fraction pink, the bar chalk, what to
 * tap yellow, results white, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, eqSlow, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, type Bar, type BSeg, BLUE, PINK, CHALK, YELLOW, QUIET, resetBeat, bars, barOf, barsGeom, drawnBox, layout, later, say, over } from "./scene"
import { type Beat, look, watch, room, ask, askFrac, askMixed, pickBeat, fr, mixed, stack, lit, inQuestion, qIntro, withSay } from "./kit"

// ── boards ───────────────────────────────────────────────────────────────

/** Bars, with what is lit. */
function barBoard(S: Scene, list: Bar[], segs: BSeg[] = [], o: { keys?: boolean; eq?: number } = {}) {
  resetBeat(S)
  room(S, o.keys ?? false, o.eq ?? 2.4)
  return bars(S, list, segs)
}
/** One bar cut into n, `lit` parts lit (blue). */
const oneBar = (S: Scene, n: number, lit: number, o: { keys?: boolean; wholes?: number; label?: string; eq?: number } = {}) =>
  barBoard(S, [{ id: "a", n, wholes: o.wholes ?? 1, label: o.label }], lit ? [{ id: "la", bar: "a", from: 0, to: lit / n, col: BLUE }] : [], o)
/** Where the middle of a bar's lit part is, and its right end (for numbers flying from them). */
function barPoints(S: Scene, id = "a"): { lit: Vec; end: Vec } {
  const B = S.bars
  const L = layout(S)
  if (!B) return { lit: [S.w / 2, S.h / 2], end: [S.w / 2, S.h / 2] }
  const g = barsGeom(S, B, drawnBox(S, L, "bars"))
  const y = (g.rowsOf[id]?.[0] ?? S.h / 2) + g.h / 2
  const sg = B.segs.find(s => s.bar === id)
  return { lit: [g.x0 + g.W * ((sg?.to ?? 0.5) / 2), y], end: [g.x0 + g.W + 10, y] }
}

// ── 1. What a fraction is ────────────────────────────────────────────────

const WHAT: Beat[] = [
  watch("whole", "This bar is one whole.", S => { oneBar(S, 1, 0); look(S) }, 2.2),
  {
    id: "cut4",
    say: "Let's cut it into $4$ equal parts.",
    enter: S => {
      oneBar(S, 1, 0)
      later(S, 1.0, S2 => { const b = barOf(S2, "a"); if (b) b.n = 2 })
      later(S, 2.6, S2 => { const b = barOf(S2, "a"); if (b) b.n = 4 })
      look(S)
    },
    cta: "", ctaAfter: 4.8,
  },
  {
    id: "light3",
    say: "Now we light $3$ of the $4$ parts.",
    enter: S => {
      const B = oneBar(S, 4, 0)
      B.segs = [{ id: "la", bar: "a", from: 0, to: 0, col: BLUE }]
      for (let i = 1; i <= 3; i++) later(S, 0.6 + i * 1.0, S2 => { const sg = S2.bars?.segs.find(x => x.id === "la"); if (sg) sg.to = i / 4 })
      look(S)
    },
    cta: "", ctaAfter: 5.0,
  },
  {
    id: "is34",
    say: "That is $\\frac{3}{4}$.",
    enter: S => {
      oneBar(S, 4, 3)
      S.vals.k = 0
      later(S, 0.8, S2 => { S2.vals.k = 1 })
      later(S, 3.0, S2 => { S2.vals.k = 2 })
      S.eqFn = S2 => {
        if (!S2.vals.k) return null
        const P = barPoints(S2)
        return frac("f", atom("ft", "3", { col: BLUE, from: P.lit, fly: 1.6 }), S2.vals.k >= 2 ? atom("fb", "4", { from: P.end, fly: 1.6 }) : atom("fb", "\\phantom{4}"))
      }
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.6,
  },
  watch("bottom", "The bottom says how many equal parts the whole is cut into.", S => {
    const B = oneBar(S, 4, 3)
    B.bars[0].pulse = true
    S.eqFn = () => fr("f", "3", "4", { tcol: BLUE, bpulse: true })
    look(S, ["eq"])
  }, 3.4),
  watch("top", "The top says how many of those parts we have.", S => {
    const B = oneBar(S, 4, 3)
    B.segs[0].pulse = true
    S.eqFn = () => fr("f", "3", "4", { tcol: BLUE, tpulse: true })
    look(S, ["eq"])
  }, 3.4),
  watch("names", "The top is the *numerator*. The bottom is the *denominator*.", S => {
    oneBar(S, 4, 3)
    S.eqFn = () => fr("f", "3", "4", { tcol: BLUE })
    look(S, ["eq"])
  }, 3.2),
  {
    id: "make5",
    say: "Let's make $\\frac{2}{5}$. Tap the bar until it has $5$ equal parts.",
    enter: S => {
      const B = oneBar(S, 1, 0)
      B.bars[0].tap = "bar"
      S.onBarTap = S2 => {
        const b = barOf(S2, "a")
        if (!b || S2.got.has("five")) return
        b.n = b.n >= 9 ? 1 : b.n + 1
        if (b.n === 5) { S2.got.add("five"); b.tap = undefined; S2.flashGood = 1; S2.touched = "a"; S2.note = null }
        else if (b.n > 5) say(S2, `That's $${b.n}$ parts. Keep tapping and it starts again.`, "calm", 2.6)
      }
      S.eqFn = () => frac("f", atom("ft", "2", { col: QUIET }), atom("fb", "5"))
      look(S, ["eq"])
    },
    done: S => S.got.has("five"),
    advanceAfter: 1600,
  },
  {
    id: "light2",
    say: "Now tap $2$ of the parts to light them.",
    enter: S => {
      const B = oneBar(S, 5, 0)
      B.bars[0].tap = "parts"
      const lit = new Set<number>()
      const redraw = () => { B.segs = [...lit].map(k => ({ id: `p${k}`, bar: "a", from: k / 5, to: (k + 1) / 5, col: BLUE })) }
      S.onPartTap = (S2, _b, k) => {
        if (S2.got.has("done")) return
        if (lit.has(k)) lit.delete(k); else lit.add(k)
        redraw()
        if (lit.size > 2) say(S2, "That's more than $2$. Tap one again to turn it off.", "calm", 3)
        else S2.note = null
        if (lit.size === 2) later(S2, 0.5, S3 => { if (lit.size === 2 && !S3.got.has("done")) { S3.got.add("done"); B.bars[0].tap = undefined; S3.flashGood = 1; S3.touched = "a" } })
      }
      S.eqFn = () => frac("f", atom("ft", "2", { col: BLUE }), atom("fb", "5"))
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 2200,
  },
]

// ── 2. Equivalent fractions ──────────────────────────────────────────────

/** a/b, then × (or ÷) k written small beside the top and the bottom, then the new fraction. */
function byK(id: string, a: number, b: number, k: number, kind: "×" | "÷", o: { show?: number; tail?: ENode[] } = {}): ENode {
  const s = o.show ?? 3
  const t = kind === "×" ? a * k : a / k, d = kind === "×" ? b * k : b / k
  const mark = kind === "×" ? "\\times" : "\\div"
  const items: ENode[] = [fr(`${id}a`, a, b)]
  if (s >= 1) items.push(stack(`${id}k`, atom(`${id}kt`, `${mark} ${k}`, { col: YELLOW, scale: 0.7 }), s >= 2 ? atom(`${id}kb`, `${mark} ${k}`, { col: YELLOW, scale: 0.7 }) : atom(`${id}kb`, "\\phantom{0}", { scale: 0.7 })))
  if (s >= 3) items.push(op(`${id}e`, "="), fr(`${id}b`, t, d))
  return row([...items, ...(o.tail ?? [])])
}

const Q_W20 = "Write $\\dfrac{48 \\text{ minutes}}{2 \\text{ hours } 18 \\text{ minutes}}$ as a fraction in its simplest form."

const EQUIV: Beat[] = [
  {
    id: "halve",
    say: "What if we cut every part in half?",
    enter: S => {
      oneBar(S, 4, 3)
      later(S, 1.6, S2 => { const b = barOf(S2, "a"); if (b) b.n = 8 })
      S.eqFn = () => fr("f", "3", "4", { tcol: BLUE })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.6,
  },
  watch("same-size", "The lit part is the same size, but now it is $6$ eighths.", S => {
    const B = oneBar(S, 8, 6)
    B.segs[0].pulse = true
    S.eqFn = () => row([fr("f", "3", "4", { tcol: BLUE }), op("e", "="), fr("g", "6", "8", { tcol: BLUE })])
    look(S, ["eq"])
  }, 3.4),
  {
    id: "times2",
    say: "The top and the bottom were both multiplied by $2$.",
    enter: S => {
      oneBar(S, 8, 6)
      S.vals.s = 0
      later(S, 1.0, S2 => { S2.vals.s = 1 })
      later(S, 2.6, S2 => { S2.vals.s = 2 })
      later(S, 4.2, S2 => { S2.vals.s = 3 })
      S.eqFn = S2 => byK("m", 3, 4, 2, "×", { show: S2.vals.s })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.0,
  },
  watch("equiv", "Fractions that are the same size are *equivalent*.", S => {
    oneBar(S, 8, 6)
    S.eqFn = () => byK("m", 3, 4, 2, "×")
    look(S, ["eq"])
  }, 3.4),
  ask("twelfths", "What goes on top to make this true?", S => { oneBar(S, 4, 3, { keys: true }) }, {
    answer: 9,
    form: (_S, box) => row([fr("f", "3", "4", { tcol: BLUE }), op("e", "="), frac("g", box, atom("gb", "12"))]),
    slips: [{ v: "11", say: "Adding $8$ to both changes the size. Multiply instead." }, { v: "3", say: "The parts are smaller now, so there are more of them." }],
    then: S => { later(S, 0.4, S2 => { const b = barOf(S2, "a"); if (b) b.n = 12 }) },
    walk: [
      { say: "What do we multiply $4$ by to make $12$?", tex: "4 \\times ? = 12", show: S => { const b = barOf(S, "a"); if (b) b.pulse = true } },
      { say: "Multiply the top by the same number.", tex: "3 \\times 3", show: S => { const b = barOf(S, "a"); if (b) { b.pulse = false; b.n = 12 } } },
    ],
  }),
  {
    id: "back",
    say: "Going back, we divide the top and the bottom by the same number.",
    enter: S => {
      oneBar(S, 8, 6)
      S.vals.s = 0
      later(S, 1.0, S2 => { S2.vals.s = 1 })
      later(S, 2.6, S2 => { S2.vals.s = 2 })
      later(S, 4.2, S2 => { S2.vals.s = 3 })
      later(S, 5.4, S2 => { const b = barOf(S2, "a"); if (b) b.n = 4 })
      S.eqFn = S2 => byK("d", 6, 8, 2, "÷", { show: S2.vals.s })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 7.0,
  },
  watch("simplest", "$\\frac{3}{4}$ can't be made any simpler. It is in its *simplest form*.", S => {
    oneBar(S, 4, 3)
    S.eqFn = () => fr("f", "3", "4", { tcol: BLUE })
    later(S, 1.4, S2 => say(S2, "Simplest form and lowest terms mean the same thing.", "calm", 600))
    look(S, ["eq"])
  }, 3.4),
  askFrac("s1824", "Write $\\frac{18}{24}$ in its simplest form.", S => { oneBar(S, 24, 18, { keys: true }) }, {
    top: 3, bot: 4, lowest: true, typed: "9\n12",
    lead: fr("q", "18", "24", { tcol: BLUE }),
    walk: [
      { say: "Find a number that goes into both $18$ and $24$.", tex: "18 \\div ?,\\ 24 \\div ?", show: lit("qt", "qb") },
      { say: "Divide the top and the bottom by it.", tex: "\\frac{18 \\div ?}{24 \\div ?}", show: S => { const b = S.bars?.bars[0]; if (b) b.pulse = true } },
    ],
  }),
  watch("hcf6", "Dividing by the HCF of $18$ and $24$, which is $6$, does it in one step.", S => {
    oneBar(S, 4, 3)
    S.eqFn = () => byK("h", 18, 24, 6, "÷")
    look(S, ["eq"])
  }, 3.2),
  // w20_11 Q6(b)
  ...inQuestion(Q_W20, [
    qIntro("w20", S => {
      resetBeat(S)
      room(S, true, 2.4)
      S.eqFn = () => frac("q", atom("qt", "48 \\text{ minutes}"), atom("qb", "2 \\text{ hours } 18 \\text{ minutes}"))
    }),
    watch("w20-units", "The top is in minutes. To compare them, the bottom must be in minutes too.", S => {
      resetBeat(S)
      room(S, true, 2.4)
      S.eqFn = () => frac("q", atom("qt", "48 \\text{ minutes}", { pulse: true }), atom("qb", "2 \\text{ hours } 18 \\text{ minutes}"))
      look(S, ["eq"])
    }, 4.0),
    ask("w20-mins", "How many minutes is $2$ hours $18$ minutes?", S => { resetBeat(S); room(S, true, 2.4) }, {
      answer: 138, after: "\\text{ minutes}",
      form: (_S, box) => row([atom("a", "2 \\text{ h } 18 \\text{ min}"), op("e", "="), box, atom("u", "\\text{ min}")]),
      slips: [{ v: "218", say: "An hour is $60$ minutes, not $100$." }, { v: "78", say: "There are $2$ hours: $120$ minutes." }],
      walk: [
        { say: "One hour is $60$ minutes, so $2$ hours is $120$ minutes.", tex: "2 \\times 60 = 120", show: lit("a") },
        { say: "Add the $18$ minutes.", tex: "120 + 18", show: lit("a") },
      ],
    }),
    {
      id: "w20-138",
      say: "So the fraction is $\\frac{48}{138}$.",
      enter: S => {
        resetBeat(S)
        room(S, true, 2.4)
        S.vals.k = 0
        later(S, 1.4, S2 => { S2.vals.k = 1; eqSlow(S2.eq, 1.8, 0.5) })
        S.eqFn = S2 => (S2.vals.k
          ? frac("q", atom("qt2", "48"), atom("qb2", "138"))
          : frac("q", row([atom("qt2", "48"), atom("qtu", "\\text{ minutes}")]), atom("qb", "2 \\text{ hours } 18 \\text{ minutes}")))
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 4.8,
    },
    askFrac("w20-q6", "Now write $\\frac{48}{138}$ in its simplest form.", S => { resetBeat(S); room(S, true, 2.4) }, {
      top: 8, bot: 23, lowest: true, typed: "24\n69",
      lead: fr("q", "48", "138"),
      walk: [
        { say: "Both $48$ and $138$ are even, so $2$ goes into both.", tex: "\\frac{48 \\div 2}{138 \\div 2}", show: lit("qt", "qb") },
        { say: "Keep going until nothing else goes into both.", tex: "\\frac{24}{69}", show: lit("qt", "qb") },
      ],
    }),
  ]),
]

// ── 3. Bigger than one whole ─────────────────────────────────────────────

/** Bars of `wholes`, cut into n, lit up to `lit` parts (blue). */
const wholeBars = (S: Scene, n: number, wholes: number, lit: number, o: { keys?: boolean } = {}) => barBoard(S, [{ id: "a", n, wholes }], [{ id: "la", bar: "a", from: 0, to: lit / n, col: BLUE }], o)
/** Light the parts one after another, from `from` to `to` (in parts). */
const lightOn = (S: Scene, n: number, from: number, to: number, per = 0.35, wait = 0.6) => {
  for (let k = from + 1; k <= to; k++) later(S, wait + (k - from) * per, S2 => { const sg = S2.bars?.segs.find(x => x.id === "la"); if (sg) sg.to = k / n })
}

const Q_S20 = "Write $\\dfrac{23}{5}$ as a mixed number."

const MIXED: Beat[] = [
  {
    id: "seven4",
    say: "What is $\\frac{7}{4}$? Let's light $7$ quarters.",
    enter: S => { wholeBars(S, 4, 2, 0); lightOn(S, 4, 0, 7, 0.55); look(S) },
    cta: "", ctaAfter: 5,
  },
  watch("fill-one", "$4$ quarters fill one whole bar. $3$ more go into the next.", S => {
    const B = wholeBars(S, 4, 2, 7)
    B.segs = [{ id: "la", bar: "a", from: 0, to: 1, col: BLUE, pulse: true }, { id: "lb", bar: "a", from: 1, to: 1.75, col: BLUE }]
    look(S)
  }, 3.4),
  watch("mixed", "So $\\frac{7}{4}$ is $1\\frac{3}{4}$, a *mixed number*.", S => {
    wholeBars(S, 4, 2, 7)
    S.eqFn = () => row([fr("f", "7", "4", { tcol: BLUE }), op("e", "="), mixed("m", 1, 3, 4)])
    look(S, ["eq"])
  }, 3.4),
  watch("improper", "A fraction with a bigger top, like $\\frac{7}{4}$, is *improper*.", S => {
    wholeBars(S, 4, 2, 7)
    S.eqFn = () => row([fr("f", "7", "4", { tcol: BLUE, tpulse: true }), op("e", "="), mixed("m", 1, 3, 4)])
    look(S, ["eq"])
  }, 3.4),
  // s20_11 Q1(a)
  ...inQuestion(Q_S20, [
    qIntro("s20", S => { wholeBars(S, 5, 5, 0, { keys: true }); S.eqFn = () => fr("q", "23", "5", { tcol: BLUE }) }),
    {
      id: "s20-light",
      say: "Let's light $23$ fifths. Watch each bar fill.",
      enter: S => {
        wholeBars(S, 5, 5, 0, { keys: true })
        // a fifth at a time, with a pause each time a bar is full
        for (let k = 1; k <= 23; k++) later(S, 0.8 + k * 0.22 + Math.floor((k - 1) / 5) * 0.6, S2 => { const sg = S2.bars?.segs.find(x => x.id === "la"); if (sg) sg.to = k / 5 })
        S.eqFn = () => fr("q", "23", "5", { tcol: BLUE })
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 9.4,
    },
    askMixed("s20-q1", "So what is $\\frac{23}{5}$ as a mixed number?", S => { wholeBars(S, 5, 5, 23, { keys: true }) }, {
      w: 4, t: 3, b: 5,
      lead: fr("q", "23", "5", { tcol: BLUE }),
      slips: [{ v: "3/3/5", say: "Count the whole bars that are full." }],
      walk: [
        { say: "Count the bars that are full.", show: S => { if (S.bars) S.bars.segs = [{ id: "la", bar: "a", from: 0, to: 4, col: BLUE, pulse: true }, { id: "lb", bar: "a", from: 4, to: 4.6, col: BLUE }] } },
        { say: "Then count the fifths in the last bar.", show: S => { if (S.bars) S.bars.segs = [{ id: "la", bar: "a", from: 0, to: 4, col: BLUE }, { id: "lb", bar: "a", from: 4, to: 4.6, col: BLUE, pulse: true }] } },
      ],
    }),
    watch("s20-paper", "On paper: $5$ goes into $23$ four times, with $3$ left over.", S => {
      wholeBars(S, 5, 5, 23)
      S.eqFn = () => stack("w", row([atom("a", "23"), op("d", "\\div"), atom("b", "5"), op("e", "="), atom("c", "4"), atom("r", "\\text{ remainder } 3", { col: QUIET })]), row([fr("q", "23", "5", { tcol: BLUE }), op("e2", "="), mixed("m", 4, 3, 5)]))
      look(S, ["eq"])
    }, 4.4),
  ]),
  watch("back", "Going back: let's write $2\\frac{2}{3}$ as an improper fraction.", S => {
    wholeBars(S, 3, 3, 8, { keys: true })
    S.eqFn = () => mixed("m", 2, 2, 3)
    look(S, ["eq"])
  }, 3.4),
  watch("back-wholes", "Each whole is $3$ thirds, so $2$ wholes are $6$ thirds.", S => {
    const B = wholeBars(S, 3, 3, 8, { keys: true })
    B.segs = [{ id: "la", bar: "a", from: 0, to: 2, col: BLUE, pulse: true }, { id: "lb", bar: "a", from: 2, to: 8 / 3, col: BLUE }]
    S.eqFn = () => row([atom("a", "2"), op("x", "\\times"), atom("b", "3"), op("e", "="), atom("c", "6")])
    look(S, ["eq"])
  }, 3.4),
  askFrac("back-ask", "So how many thirds are in $2\\frac{2}{3}$?", S => { wholeBars(S, 3, 3, 8, { keys: true }) }, {
    top: 8, bot: 3, lowest: true,
    lead: mixed("lm", 2, 2, 3),
    above: () => row([atom("a", "2"), op("x", "\\times"), atom("b", "3"), op("e", "="), atom("c", "6")]),
    slips: [{ v: "6/3", say: "That's the wholes. Add the $2$ thirds as well." }, { v: "7/3", say: "The wholes are $6$ thirds. Then add $2$ more." }],
    walk: [
      { say: "The $2$ wholes are $6$ thirds.", show: S => { if (S.bars) S.bars.segs = [{ id: "la", bar: "a", from: 0, to: 2, col: BLUE, pulse: true }, { id: "lb", bar: "a", from: 2, to: 8 / 3, col: BLUE }] } },
      { say: "Add the $2$ thirds in the last bar.", tex: "6 + 2", show: S => { if (S.bars) S.bars.segs = [{ id: "la", bar: "a", from: 0, to: 2, col: BLUE }, { id: "lb", bar: "a", from: 2, to: 8 / 3, col: BLUE, pulse: true }] } },
    ],
  }),
  watch("rule", "On paper: the whole times the bottom, plus the top, over the bottom.", S => {
    resetBeat(S)
    room(S, true, 2.4)
    S.eqFn = () => row([mixed("m", 2, 2, 3), op("e", "="), frac("f", atom("ft", "2 \\times 3 + 2"), atom("fb", "3")), op("e2", "="), fr("g", "8", "3")])
    look(S, ["eq"])
  }, 3.4),
  askFrac("imp147", "Write $1\\frac{4}{7}$ as an improper fraction.", S => { wholeBars(S, 7, 2, 11, { keys: true }) }, {
    top: 11, bot: 7, lowest: true,
    lead: mixed("lm", 1, 4, 7),
    slips: [{ v: "4/7", say: "Don't forget the whole: it is $7$ sevenths." }, { v: "5/7", say: "The whole is $7$ sevenths, not $1$." }],
    walk: [
      { say: "The whole is $7$ sevenths.", tex: "1 \\times 7 = 7", show: S => { if (S.bars) S.bars.segs = [{ id: "la", bar: "a", from: 0, to: 1, col: BLUE, pulse: true }, { id: "lb", bar: "a", from: 1, to: 11 / 7, col: BLUE }] } },
      { say: "Add the $4$ sevenths.", tex: "7 + 4", show: S => { if (S.bars) S.bars.segs = [{ id: "la", bar: "a", from: 0, to: 1, col: BLUE }, { id: "lb", bar: "a", from: 1, to: 11 / 7, col: BLUE, pulse: true }] } },
    ],
  }),
  askFrac("imp513", "Now write $5\\frac{1}{3}$ as an improper fraction.", S => { wholeBars(S, 3, 6, 16, { keys: true }) }, {
    top: 16, bot: 3, lowest: true,
    lead: mixed("lm", 5, 1, 3),
    slips: [{ v: "6/3", say: "The $5$ wholes are $5 \\times 3$ thirds." }, { v: "15/3", say: "That's the wholes. Add the $1$ third." }],
    walk: [
      { say: "Each whole is $3$ thirds, so $5$ wholes are $5 \\times 3$ thirds.", tex: "5 \\times 3 = 15", show: S => { if (S.bars) S.bars.segs = [{ id: "la", bar: "a", from: 0, to: 5, col: BLUE, pulse: true }, { id: "lb", bar: "a", from: 5, to: 16 / 3, col: BLUE }] } },
      { say: "Add the $1$ third.", tex: "15 + 1", show: S => { if (S.bars) S.bars.segs = [{ id: "la", bar: "a", from: 0, to: 5, col: BLUE }, { id: "lb", bar: "a", from: 5, to: 16 / 3, col: BLUE, pulse: true }] } },
    ],
  }),
]

// ── 4. Which is bigger? ──────────────────────────────────────────────────

/** 3/5 (blue) over 2/3 (pink), cut into `n1` and `n2` parts. */
const TWO = (n1: number, n2: number): [Bar[], BSeg[]] => [
  [{ id: "a", n: n1, wholes: 1, label: "\\dfrac{3}{5}", labelCol: BLUE }, { id: "b", n: n2, wholes: 1, label: "\\dfrac{2}{3}", labelCol: PINK }],
  [{ id: "la", bar: "a", from: 0, to: 0.6, col: BLUE }, { id: "lb", bar: "b", from: 0, to: 2 / 3, col: PINK }],
]
function twoBars(S: Scene, n1: number, n2: number, o: { keys?: boolean } = {}) {
  const [l, sg] = TWO(n1, n2)
  return barBoard(S, l, sg, o)
}

const COMPARE: Beat[] = [
  {
    id: "guess",
    say: "Which is bigger, $\\frac{3}{5}$ or $\\frac{2}{3}$? Tap one.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      S.atomTaps = ["pa", "pat", "pab", "pb", "pbt", "pbb"]
      S.onAtomTap = (S2, id) => {
        if (S2.got.has("done")) return
        const right = id.startsWith("pb")
        S2.vals.pick = right ? 2 : 1
        S2.got.add("done")
        say(S2, right ? "Spot on." : "Let's see.", "calm", 600)
        later(S2, 0.6, S3 => { const [l, sg] = TWO(5, 3); bars(S3, l, sg) })
      }
      S.eqFn = S2 => row([fr("pa", "3", "5", { col: BLUE, pulse: S2.vals.pick === 1 }), atom("sp", "\\qquad"), fr("pb", "2", "3", { col: PINK, pulse: S2.vals.pick === 2 })])
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 3400,
  },
  watch("hard", "The parts are different sizes, so it is hard to tell.", S => { twoBars(S, 5, 3); look(S) }, 2.8),
  {
    id: "recut",
    say: "Let's cut both bars into fifteenths.",
    enter: S => {
      twoBars(S, 5, 3)
      later(S, 1.0, S2 => { const a = barOf(S2, "a"); if (a) a.n = 15 })
      later(S, 2.0, S2 => { const b = barOf(S2, "b"); if (b) b.n = 15 })
      look(S)
    },
    cta: "", ctaAfter: 3.4,
  },
  watch("nine-ten", "$\\frac{3}{5}$ is $9$ fifteenths. $\\frac{2}{3}$ is $10$ fifteenths.", S => {
    twoBars(S, 15, 15)
    S.eqFn = () => row([fr("a", "3", "5", { col: BLUE }), op("e", "="), fr("b", "9", "15", { col: BLUE }), atom("sp", "\\qquad"), fr("c", "2", "3", { col: PINK }), op("f", "="), fr("d", "10", "15", { col: PINK })])
    look(S, ["eq"])
  }, 3.2),
  watch("bigger", "So $\\frac{2}{3}$ is bigger, by one fifteenth.", S => {
    const B = twoBars(S, 15, 15)
    B.segs[1].pulse = true
    S.eqFn = () => row([fr("b", "9", "15", { col: BLUE }), op("l", "<"), fr("d", "10", "15", { col: PINK })])
    look(S, ["eq"])
  }, 3.4),
  watch("lcm15", "$15$ is the LCM of $5$ and $3$: the smallest number both go into.", S => {
    twoBars(S, 15, 15)
    S.eqFn = () => row([fr("b", "9", "15", { col: BLUE }), op("l", "<"), fr("d", "10", "15", { col: PINK })])
    look(S, ["eq"])
  }, 3.4),
  pickBeat("cmp58", "Which is bigger, $\\frac{5}{8}$ or $\\frac{3}{4}$?", S => {
    barBoard(S, [{ id: "a", n: 8, wholes: 1, label: "\\dfrac{5}{8}", labelCol: BLUE }, { id: "b", n: 4, wholes: 1, label: "\\dfrac{3}{4}", labelCol: PINK }], [], { keys: true })
  }, {
    options: ["$\\dfrac{5}{8}$", "$\\dfrac{3}{4}$"], answer: 1,
    notes: { 0: "Cut the quarters in half: $\\frac{3}{4} = \\frac{6}{8}$. Which is bigger now?" },
    then: S => {
      const B = S.bars
      if (!B) return
      B.segs = [{ id: "la", bar: "a", from: 0, to: 5 / 8, col: BLUE }, { id: "lb", bar: "b", from: 0, to: 3 / 4, col: PINK }]
      later(S, 0.8, S2 => { const b = barOf(S2, "b"); if (b) b.n = 8 })
      later(S, 1.6, S2 => say(S2, "$\\frac{3}{4} = \\frac{6}{8}$, which is more than $\\frac{5}{8}$.", "calm", 600))
    },
    after: 4200,
  }),
]

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, multiplying or dividing the top and the bottom by the same number keeps a fraction the same size.",
    enter: S => {
      oneBar(S, 8, 6)
      S.eqFn = () => byK("m", 3, 4, 2, "×")
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...WHAT, ...EQUIV, ...MIXED, ...COMPARE, ...END]
void CHALK
void over

const PARTS: [string, string][] = [
  ["whole", "What a fraction is"],
  ["halve", "Equivalent fractions"],
  ["seven4", "Bigger than one whole"],
  ["guess", "Which is bigger?"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
