/**
 * Ratio and proportion (1.11), on the number board.
 *
 * What a ratio is: a drink of 3 cups of juice for every 5 of water, as
 * blocks; juice : water = 3 : 5; the order matters; twice as much is
 * 6 : 10, the same mix in two lots. Simplifying: divide every part by the
 * same number (20 : 30 : 40 as blocks of 10; 12 : 18); the units first.
 * Exam: s20_11 Q9(a) 75 g : 3 kg, s25_22 Q3(a) 175 ml : 2.5 litres,
 * s24_22 (c) 1.6 kg : 600 g : 2.4 kg. Sharing: everyone's blocks make one
 * bar, the amount spread over it, each block's value written in. Exam:
 * w24_11 Q2, w17_11 (b), s25_22 Q3(b), s14_11 Q6(a), w14_11 (c). One share
 * known: w16_12 Q17(a), s18_11 (c), s23_11 Q8. The difference known: the
 * bar splits into a row each, the extra blocks tapped: s14_11 Q6(b),
 * w23_12 Q5, s20_11 Q9(b). Mixing and scaling: s19_12 Q8, s21_12 Q5(b),
 * s18_12 (b). Best value: the price of one; w14_21 Q1(c)(ii).
 *
 * Colours: the first person blue, the second pink, a third yellow; results
 * white; green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, type MRow, type Verdict, BLUE, PINK, CHALK, YELLOW, resetBeat, mbar, later, say, gcd, groupNum } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, askBoxes, multiBox, inQuestion, qIntro, pickBeat, withSay } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const keys = (S: Scene, eq = 2.4, rows?: number) => { resetBeat(S); room(S, true, eq, rows) }
const n = (v: number) => groupNum(v)
const D = "\\text{\\textdollar}"
const m = (v: number | string) => `${D}${typeof v === "number" ? n(v) : v}`
const words = (t: string) => `\\text{${t}}`
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const COLS = [BLUE, PINK, YELLOW]

/** People (or things) in a ratio. */
interface Who { id: string; name: string; parts: number }
/** One bar of everyone's blocks, end to end; `each` written in every block; `shares` under each person. */
function shareBar(S: Scene, who: Who[], o: { total?: string; each?: string; shares?: Record<string, string>; lit?: Record<string, number[]>; pulse?: string[]; tap?: boolean } = {}) {
  let at = 0
  const rows: MRow[] = who.map((w, i) => {
    const r: MRow = {
      id: w.id, line: 0, start: at, n: w.parts, w: 1, col: COLS[i % 3], name: w.name,
      nameTex: o.shares?.[w.id] ? `${w.name} = $${o.shares[w.id]}$` : undefined,
      vals: o.each ? Array(w.parts).fill(o.each) : undefined, lit: o.lit?.[w.id], pulse: o.pulse?.includes(w.id),
    }
    at += w.parts
    return r
  })
  mbar(S, rows, { span: at, lines: 2, tap: o.tap, braces: o.total ? [{ line: 0, from: 0, to: at, side: "up", tex: o.total, col: CHALK }] : [] })
}
/** A row each, one under another (to compare); the longer row's extra blocks lit and braced. */
function rowsBar(S: Scene, who: Who[], o: { each?: string; extra?: string; litExtra?: boolean; shares?: Record<string, string>; tap?: boolean; span?: number; want?: string[] } = {}) {
  const rows: MRow[] = who.map((w, i) => ({
    id: w.id, line: i, start: 0, n: w.parts, w: 1, col: COLS[i % 3], name: w.name,
    nameTex: o.shares?.[w.id] ? `${w.name} = $${o.shares[w.id]}$` : undefined,
    vals: o.each ? Array(w.parts).fill(o.each) : undefined,
  }))
  const lo = Math.min(...who.map(w => w.parts)), hiI = who.reduce((b, w, i) => (w.parts > who[b].parts ? i : b), 0)
  if (o.litExtra) rows[hiI].lit = range(lo, who[hiI].parts)
  const braces = o.extra ? [{ line: hiI, from: lo, to: who[hiI].parts, side: "up" as const, tex: o.extra, col: YELLOW }] : []
  mbar(S, rows, { span: o.span ?? Math.max(...who.map(w => w.parts)), lines: Math.max(2, who.length), braces, tap: o.tap, want: o.want })
}
/** Fill each block's value in, one after another. */
function fillEach(S: Scene, draw: (S: Scene, upto: number) => void, count: number, dt = 0.28, t0 = 0.4) {
  for (let k = 1; k <= count; k++) later(S, t0 + k * dt, S2 => draw(S2, k))
}
/** A beat where the student taps blocks: right ones light (all of a kind at once), wrong ones get a note. */
function tapBlocks(id: string, text: string, board0: (S: Scene) => void, o: { right: (row: string, i: number) => boolean; note: (row: string, i: number) => string; then: (S: Scene) => void; want: string[] }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      if (S.mbar) { S.mbar.tap = true; S.mbar.want = o.want }
      S.onBlockTap = (S2, rw, i) => {
        if (S2.got.has("tapped")) return
        if (!o.right(rw, i)) { say(S2, o.note(rw, i), "wrong", 4.4); return }
        S2.got.add("tapped")
        if (S2.mbar) S2.mbar.tap = false
        S2.flashGood = 1
        S2.touched = "mbar"
        S2.note = null
        o.then(S2)
      }
      look(S)
    },
    done: S => S.got.has("tapped"),
    advanceAfter: 3200,
  }
}

/** Type a ratio: a box for each part. Right only in its simplest form; the right size not yet simplest is "not yet". */
function askRatio(id: string, text: string, board0: (S: Scene) => void, o: { want: number[]; lead?: string; walk: Walk; then?: (S: Scene) => void; above?: (S: Scene) => ENode; notes?: (v: number[]) => string | undefined }): Beat {
  const k = o.want.length
  return askBoxes(id, text, board0, {
    n: k, shape: "split", typed: o.want.join("\n"), answer: o.want[0],
    check: (_S, v): Verdict => {
      if (v.every((x, i) => x === o.want[i])) return { v: "right" }
      const r = v[0] / o.want[0]
      const same = v.every((x, i) => x > 0 && Math.abs(x / o.want[i] - r) < 1e-9)
      if (same && r > 1) {
        const g = v.reduce((a, b) => gcd(a, b))
        return { v: "notyet", say: `That's the same ratio, but every part can still be divided by $${g}$.` }
      }
      if (v.every((x, i) => x === o.want[k - 1 - i]) && k > 1) return { v: "wrong", say: "The order matters. Keep the parts in the order the question gives them." }
      return { v: "wrong", say: o.notes?.(v) ?? "Divide every part by the same number." }
    },
    above: o.above,
    form: S => row([...(o.lead ? [atom("rl", o.lead), op("re", "=")] : []), ...Array.from({ length: k }, (_, i) => [...(i ? [op(`rc${i}`, ":")] : []), multiBox(S, i)]).flat()]),
    walk: o.walk,
    then: o.then ? S => o.then!(S) : undefined,
  })
}

// ── 1. What a ratio is ───────────────────────────────────────────────────

const drink = (j: number, w: number, o: { lit?: boolean; each?: boolean } = {}) => (S: Scene) => {
  mbar(S, [
    { id: "j", line: 0, start: 0, n: j, w: 1, col: PINK, name: "Juice", lit: o.lit ? range(0, 3) : undefined },
    { id: "w", line: 1, start: 0, n: w, w: 1, col: BLUE, name: "Water", lit: o.lit ? range(0, 5) : undefined },
  ], { span: 10, lines: 2 })
}
const jw = (a: string, b: string) => row([atom("jn", "\\text{juice}", { col: PINK }), op("jc", ":"), atom("wn", "\\text{water}", { col: BLUE }), op("je", "="), atom("ja", a, { col: PINK }), op("jc2", ":"), atom("wa", b, { col: BLUE })])

const MEANING: Beat[] = [
  watch("ra-intro", "A drink is made with $3$ cups of juice for every $5$ cups of water.", S => { keys(S); drink(3, 5)(S) }, 5),
  watch("ra-write", "We write this as a *ratio*: juice to water is $3 : 5$.", S => { keys(S); drink(3, 5)(S); S.eqFn = () => jw("3", "5"); look(S, ["eq"]) }, 4.8),
  watch("ra-order", "The order matters. Water to juice is $5 : 3$.", S => {
    keys(S); drink(3, 5)(S)
    S.eqFn = () => row([atom("wn", "\\text{water}", { col: BLUE }), op("jc", ":"), atom("jn", "\\text{juice}", { col: PINK }), op("je", "="), atom("wa", "5", { col: BLUE }), op("jc2", ":"), atom("ja", "3", { col: PINK })])
    look(S, ["eq"])
  }, 4.8),
  {
    id: "ra-double",
    say: "Let's make twice as much: $6$ cups of juice and $10$ of water.",
    enter: S => { keys(S); drink(3, 5)(S); later(S, 1.2, drink(6, 10)); look(S) },
    cta: "", ctaAfter: 4.8,
  },
  pickBeat("ra-same", "Does it taste the same as before?", S => { keys(S); drink(6, 10)(S) }, {
    options: ["Yes, it is the same mix", "No, it is stronger", "No, it is weaker"],
    answer: 0, guess: true,
    then: S => drink(6, 10, { lit: true })(S),
  }),
  watch("ra-lots", "It is two lots of the same mix: $3$ juice with $5$ water, twice.", S => { keys(S); drink(6, 10, { lit: true })(S) }, 5),
  watch("ra-equal", "So $6 : 10$ is the same ratio as $3 : 5$.", S => {
    keys(S); drink(6, 10, { lit: true })(S)
    S.eqFn = () => row([atom("a", "6 : 10"), op("e", "="), atom("b", "3 : 5")])
    look(S, ["eq"])
  }, 4.6),
]

// ── 2. Simplifying ───────────────────────────────────────────────────────

const Q_S20A = "(a) Write the ratio $75$ g : $3$ kg in its simplest form."
const Q_S25A = "(a) Write the ratio $175$ ml : $2.5$ litres in its simplest form."
const Q_S24 = "(c) Write the ratio $1.6$ kg : $600$ g : $2.4$ kg in its simplest form."
/** 20 : 30 : 40 as blocks of 10. */
const tens3 = (S: Scene, each = true) => mbar(S, [
  { id: "a", line: 0, start: 0, n: 2, w: 1, col: BLUE, name: "20", vals: each ? ["10", "10"] : undefined },
  { id: "b", line: 1, start: 0, n: 3, w: 1, col: PINK, name: "30", vals: each ? ["10", "10", "10"] : undefined },
  { id: "c", line: 2, start: 0, n: 4, w: 1, col: YELLOW, name: "40", vals: each ? ["10", "10", "10", "10"] : undefined },
], { span: 4, lines: 3 })
/** 12 : 18 as bars, then cut into sixes. */
const twelve = (S: Scene, cut: boolean) => mbar(S, [
  { id: "a", line: 0, start: 0, n: cut ? 2 : 1, w: cut ? 6 : 12, col: BLUE, name: "12", vals: cut ? ["6", "6"] : undefined },
  { id: "b", line: 1, start: 0, n: cut ? 3 : 1, w: cut ? 6 : 18, col: PINK, name: "18", vals: cut ? ["6", "6", "6"] : undefined },
], { span: 18, lines: 3 })
/** Two amounts in different units, as bars to scale once they are in the same units. */
function units(S: Scene, a: { name: string; v: number }, b: { name: string; v: number }, c?: { name: string; v: number }) {
  const span = Math.max(a.v, b.v, c?.v ?? 0)
  mbar(S, [
    { id: "a", line: 0, start: 0, n: 1, w: a.v, col: BLUE, nameTex: a.name },
    { id: "b", line: 1, start: 0, n: 1, w: b.v, col: PINK, nameTex: b.name },
    ...(c ? [{ id: "c", line: 2, start: 0, n: 1, w: c.v, col: YELLOW, nameTex: c.name }] : []),
  ], { span, lines: 3 })
}

const SIMPLIFY: Beat[] = [
  watch("rs-intro", "To simplify a ratio, divide every part by the same number.", S => {
    keys(S); drink(6, 10, { lit: true })(S)
    S.eqFn = () => row([atom("a", "6 : 10"), op("ar", "\\xrightarrow{\\div 2}"), atom("b", "3 : 5")])
    look(S, ["eq"])
  }, 5),
  watch("rs-3", "Here are $20$, $30$ and $40$ as blocks of $10$.", S => { keys(S); tens3(S) }, 4.6),
  askRatio("rs-203040", "Simplify $20 : 30 : 40$.", S => { keys(S); tens3(S) }, {
    want: [2, 3, 4], lead: "20 : 30 : 40",
    walk: [
      { say: "Every part is made of blocks of $10$.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = true } },
      { say: "Count the blocks in each row.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = false } },
    ],
  }),
  askRatio("rs-1218", "Simplify $12 : 18$.", S => { keys(S); twelve(S, false) }, {
    want: [2, 3], lead: "12 : 18",
    walk: [
      { say: "Find the biggest number that goes into both $12$ and $18$.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = true } },
      { say: "$6$ goes into both. Divide each by $6$.", show: S => twelve(S, true) },
    ],
    then: S => twelve(S, true),
  }),
  watch("rs-units", "Before you simplify, every part must be in the same units.", S => { keys(S); units(S, { name: "$75$ g", v: 75 }, { name: "$3$ kg", v: 3000 }) }, 4.8),
  ...inQuestion(Q_S20A, [
    qIntro("x1-intro", S => { keys(S); units(S, { name: "$75$ g", v: 75 }, { name: "$3$ kg", v: 3000 }) }),
    ask("x1-g", "How many grams is $3$ kg?", S => { keys(S); units(S, { name: "$75$ g", v: 75 }, { name: "$3$ kg", v: 3000 }) }, {
      calc: true, answer: 3000, lead: "3 \\text{ kg}", after: words(" g"),
      slips: [{ v: "300", say: "$1$ kg is $1000$ g." }, { v: "30", say: "$1$ kg is $1000$ g." }],
      walk: [
        { say: "$1$ kg is $1000$ g.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = true } },
        { say: "$3$ kg is $3$ lots of that.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = false } },
      ],
      then: S => units(S, { name: "$75$ g", v: 75 }, { name: "$3000$ g", v: 3000 }),
    }),
    askRatio("x1-ask", "Now simplify $75 : 3000$.", S => { keys(S); units(S, { name: "$75$ g", v: 75 }, { name: "$3000$ g", v: 3000 }) }, {
      want: [1, 40], lead: "75 : 3000",
      notes: v => (v[0] === 75 || v[1] === 3 ? "Use the grams: $75 : 3000$." : undefined),
      walk: [
        { say: "$75$ goes into $3000$ exactly.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
        { say: "Divide both parts by $75$.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = true } },
      ],
    }),
  ]),
  ...inQuestion(Q_S25A, [
    qIntro("x2-intro", S => { keys(S); units(S, { name: "$175$ ml", v: 175 }, { name: "$2.5$ litres", v: 2500 }) }),
    ask("x2-ml", "How many millilitres is $2.5$ litres?", S => { keys(S); units(S, { name: "$175$ ml", v: 175 }, { name: "$2.5$ litres", v: 2500 }) }, {
      answer: 2500, lead: "2.5 \\text{ litres}", after: words(" ml"),
      slips: [{ v: "250", say: "$1$ litre is $1000$ ml." }, { v: "25", say: "$1$ litre is $1000$ ml." }],
      walk: [
        { say: "$1$ litre is $1000$ ml.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = true } },
        { say: "Multiply $2.5$ by $1000$.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = false } },
      ],
      then: S => units(S, { name: "$175$ ml", v: 175 }, { name: "$2500$ ml", v: 2500 }),
    }),
    askRatio("x2-ask", "Now simplify $175 : 2500$.", S => { keys(S); units(S, { name: "$175$ ml", v: 175 }, { name: "$2500$ ml", v: 2500 }) }, {
      want: [7, 100], lead: "175 : 2500",
      walk: [
        { say: "Both end in $5$ or $0$, so $5$ goes into both. $25$ does too.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = true } },
        { say: "Divide both by $25$.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = false } },
      ],
    }),
  ]),
  ...inQuestion(Q_S24, [
    qIntro("x3-intro", S => { keys(S); units(S, { name: "$1.6$ kg", v: 1600 }, { name: "$600$ g", v: 600 }, { name: "$2.4$ kg", v: 2400 }) }),
    askBoxes("x3-g", "Write all three in grams.", S => { keys(S); units(S, { name: "$1.6$ kg", v: 1600 }, { name: "$600$ g", v: 600 }, { name: "$2.4$ kg", v: 2400 }) }, {
      n: 3, shape: "split", typed: "1600\n600\n2400", answer: 1600,
      check: (_S, v) => (v[0] === 1600 && v[1] === 600 && v[2] === 2400 ? { v: "right" } : v[1] !== 600 ? { v: "wrong", say: "$600$ g is already in grams." } : { v: "wrong", say: "$1$ kg is $1000$ g." }),
      form: S => row([multiBox(S, 0), op("c1", ":"), multiBox(S, 1), op("c2", ":"), multiBox(S, 2)]),
      walk: [
        { say: "$1$ kg is $1000$ g.", show: S => { const R = S.mbar?.rows; if (R) { R[0].pulse = true; R[2].pulse = true } } },
        { say: "$600$ g is already in grams.", show: S => { const R = S.mbar?.rows; if (R) { R[0].pulse = false; R[2].pulse = false; R[1].pulse = true } } },
      ],
      then: S => units(S, { name: "$1600$ g", v: 1600 }, { name: "$600$ g", v: 600 }, { name: "$2400$ g", v: 2400 }),
    }),
    askRatio("x3-ask", "Now simplify $1600 : 600 : 2400$.", S => { keys(S); units(S, { name: "$1600$ g", v: 1600 }, { name: "$600$ g", v: 600 }, { name: "$2400$ g", v: 2400 }) }, {
      want: [8, 3, 12], lead: "1600 : 600 : 2400",
      walk: [
        { say: "$100$ goes into all three. Then $2$ does too.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = true } },
        { say: "The biggest number that goes into all three is $200$.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = false } },
      ],
    }),
  ]),
]

// ── 3. Sharing in a ratio ────────────────────────────────────────────────

const AS: Who[] = [{ id: "a", name: "Ali", parts: 3 }, { id: "s", name: "Sara", parts: 5 }]
const Q_W24 = `Amber and Pablo share $${m(280)}$ in the ratio $2 : 5$. Work out Pablo's share.`
const AP: Who[] = [{ id: "a", name: "Amber", parts: 2 }, { id: "p", name: "Pablo", parts: 5 }]
const Q_W17 = `(b) Two brothers share $${m(200)}$ in the ratio $2 : 3$. Calculate the larger share.`
const BRO: Who[] = [{ id: "a", name: "Younger", parts: 2 }, { id: "b", name: "Older", parts: 3 }]
const Q_S25B = `(b) Dan, Erika and Fatik share $${m(540)}$ in the ratio $4 : 5 : 3$. Find the amount that Erika receives.`
const DEF: Who[] = [{ id: "d", name: "Dan", parts: 4 }, { id: "e", name: "Erika", parts: 5 }, { id: "f", name: "Fatik", parts: 3 }]
const Q_S14A = "(a) The angles of a triangle are in the ratio $3 : 4 : 5$. Calculate the smallest angle in the triangle."
const ANG: Who[] = [{ id: "a", name: "First", parts: 3 }, { id: "b", name: "Second", parts: 4 }, { id: "c", name: "Third", parts: 5 }]
const Q_W14 = `(c) $${m(360)}$ is shared in the ratio $3 : 5$. Calculate the difference between the larger share and the smaller share.`
const W14: Who[] = [{ id: "a", name: "Smaller", parts: 3 }, { id: "b", name: "Larger", parts: 5 }]
const STEPS = ["Add the parts.", "Divide the amount by the parts to find one part.", "Multiply for each share."]

const SHARING: Beat[] = [
  watch("sh-intro", `Ali and Sara share $${m(40)}$ in the ratio $3 : 5$.`, S => { keys(S); shareBar(S, AS, { total: m(40) }) }, 4.8),
  ask("sh-parts", "Ali has $3$ parts and Sara has $5$. How many parts are there altogether?", S => { keys(S); shareBar(S, AS, { total: m(40) }) }, {
    answer: 8, lead: words("Parts"),
    walk: [
      { say: "Ali's $3$ parts are blue.", show: S => shareBar(S, AS, { total: m(40), pulse: ["a"] }) },
      { say: "Sara's $5$ parts are pink. Add them.", show: S => shareBar(S, AS, { total: m(40), pulse: ["s"] }) },
    ],
  }),
  ask("sh-one", `$${m(40)}$ is spread over the $8$ parts. What is one part worth?`, S => { keys(S); shareBar(S, AS, { total: m(40) }) }, {
    calc: true, answer: 5, lead: words("One part"),
    slips: [{ v: "8", say: "That's how many parts. Share $40$ between them." }, { v: "13.3", say: "Share between all $8$ parts, not $3$." }],
    walk: [
      { say: "All $8$ parts together make $40$.", show: S => shareBar(S, AS, { total: m(40), pulse: ["a", "s"] }) },
      { say: "Share $40$ equally between the $8$.", show: S => shareBar(S, AS, { total: m(40) }) },
    ],
    then: S => fillEach(S, (S2, k) => shareBar(S2, [{ ...AS[0] }, { ...AS[1] }], { total: m(40), each: "5", lit: { a: range(0, Math.min(3, k)), s: range(0, Math.max(0, k - 3)) } }), 8, 0.22),
  }),
  ask("sh-ali", "So how much does Ali get?", S => { keys(S); shareBar(S, AS, { total: m(40), each: "5", pulse: ["a"] }) }, {
    calc: true, answer: 15, lead: words("Ali"),
    slips: [{ v: "5", say: "That's one part. Ali has $3$ parts." }, { v: "25", say: "That's Sara's share. Ali has the $3$ blue parts." }],
    walk: [
      { say: "Ali has $3$ parts.", show: S => shareBar(S, AS, { total: m(40), each: "5", pulse: ["a"] }) },
      { say: "Each part is $5$.", show: S => shareBar(S, AS, { total: m(40), each: "5", lit: { a: [0, 1, 2] } }) },
    ],
    then: S => shareBar(S, AS, { total: m(40), each: "5", shares: { a: "15" } }),
  }),
  ask("sh-sara", "And how much does Sara get?", S => { keys(S); shareBar(S, AS, { total: m(40), each: "5", shares: { a: "15" }, pulse: ["s"] }) }, {
    calc: true, answer: 25, lead: words("Sara"),
    walk: [
      { say: "Sara has $5$ parts.", show: S => shareBar(S, AS, { total: m(40), each: "5", shares: { a: "15" }, pulse: ["s"] }) },
      { say: "Each part is $5$.", show: S => shareBar(S, AS, { total: m(40), each: "5", shares: { a: "15" }, lit: { s: range(0, 5) } }) },
    ],
    then: S => shareBar(S, AS, { total: m(40), each: "5", shares: { a: "15", s: "25" } }),
  }),
  watch("sh-check", "Check: $15 + 25 = 40$. That's all of it.", S => { keys(S); shareBar(S, AS, { total: m(40), each: "5", shares: { a: "15", s: "25" } }) }, 4.4),
  watch("sh-steps", "Here are the steps for sharing in a ratio.", S => { alone(S); S.card = { numbered: true, lit: null, lines: STEPS } }, 6),

  ...inQuestion(Q_W24, [
    qIntro("y1-intro", S => { keys(S); shareBar(S, AP, { total: m(280) }) }),
    ask("y1-one", "There are $7$ parts. What is one part worth?", S => { keys(S); shareBar(S, AP, { total: m(280) }) }, {
      calc: true, answer: 40, lead: words("One part"),
      slips: [{ v: "140", say: "That shares it between $2$. There are $7$ parts altogether." }, { v: "56", say: "That shares it between $5$. There are $7$ parts altogether." }],
      walk: [
        { say: "$2 + 5 = 7$ parts make $280$.", show: S => shareBar(S, AP, { total: m(280), pulse: ["a", "p"] }) },
        { say: "Share $280$ between the $7$.", show: S => shareBar(S, AP, { total: m(280) }) },
      ],
      then: S => fillEach(S, (S2, k) => shareBar(S2, AP, { total: m(280), each: "40", lit: { a: range(0, Math.min(2, k)), p: range(0, Math.max(0, k - 2)) } }), 7, 0.22),
    }),
    ask("y1-ask", "So what is Pablo's share?", S => { keys(S); shareBar(S, AP, { total: m(280), each: "40", pulse: ["p"] }) }, {
      calc: true, answer: 200, lead: words("Pablo"),
      slips: [{ v: "80", say: "That's Amber's share. Pablo has the $5$ pink parts." }],
      walk: [
        { say: "Pablo has $5$ parts.", show: S => shareBar(S, AP, { total: m(280), each: "40", pulse: ["p"] }) },
        { say: "Each part is $40$.", show: S => shareBar(S, AP, { total: m(280), each: "40", lit: { p: range(0, 5) } }) },
      ],
      then: S => shareBar(S, AP, { total: m(280), each: "40", shares: { p: m(200) } }),
    }),
  ]),
  ...inQuestion(Q_W17, [
    qIntro("y2-intro", S => { keys(S); shareBar(S, BRO, { total: m(200) }) }),
    ask("y2-one", "What is one part worth?", S => { keys(S); shareBar(S, BRO, { total: m(200) }) }, {
      calc: true, answer: 40, lead: words("One part"),
      slips: [{ v: "100", say: "There are $2 + 3 = 5$ parts, not $2$." }],
      walk: [
        { say: "$2 + 3 = 5$ parts make $200$.", show: S => shareBar(S, BRO, { total: m(200), pulse: ["a", "b"] }) },
        { say: "Share $200$ between the $5$.", show: S => shareBar(S, BRO, { total: m(200) }) },
      ],
      then: S => shareBar(S, BRO, { total: m(200), each: "40" }),
    }),
    ask("y2-ask", "So what is the larger share?", S => { keys(S); shareBar(S, BRO, { total: m(200), each: "40" }) }, {
      calc: true, answer: 120, lead: words("Larger share"),
      slips: [{ v: "80", say: "That's the smaller share. The larger share has $3$ parts." }],
      walk: [
        { say: "The larger share is the $3$ parts.", show: S => shareBar(S, BRO, { total: m(200), each: "40", pulse: ["b"] }) },
        { say: "Each part is $40$.", show: S => shareBar(S, BRO, { total: m(200), each: "40", lit: { b: [0, 1, 2] } }) },
      ],
      then: S => shareBar(S, BRO, { total: m(200), each: "40", shares: { b: m(120) } }),
    }),
  ]),
  ...inQuestion(Q_S25B, [
    qIntro("y3-intro", S => { keys(S); shareBar(S, DEF, { total: m(540) }) }),
    ask("y3-one", "How many parts are there, and what is one part worth?", S => { keys(S); shareBar(S, DEF, { total: m(540) }) }, {
      calc: true, answer: 45, lead: words("One part"),
      slips: [{ v: "12", say: "That's how many parts. Share $540$ between them." }, { v: "108", say: "There are $4 + 5 + 3 = 12$ parts, not $5$." }],
      walk: [
        { say: "$4 + 5 + 3 = 12$ parts make $540$.", show: S => shareBar(S, DEF, { total: m(540), pulse: ["d", "e", "f"] }) },
        { say: "Share $540$ between the $12$.", show: S => shareBar(S, DEF, { total: m(540) }) },
      ],
      then: S => shareBar(S, DEF, { total: m(540), each: "45" }),
    }),
    ask("y3-ask", "So how much does Erika receive?", S => { keys(S); shareBar(S, DEF, { total: m(540), each: "45" }) }, {
      calc: true, answer: 225, lead: words("Erika"),
      slips: [{ v: "180", say: "That's Dan's share. Erika has $5$ parts." }],
      walk: [
        { say: "Erika has $5$ parts.", show: S => shareBar(S, DEF, { total: m(540), each: "45", pulse: ["e"] }) },
        { say: "Each part is $45$.", show: S => shareBar(S, DEF, { total: m(540), each: "45", lit: { e: range(0, 5) } }) },
      ],
      then: S => shareBar(S, DEF, { total: m(540), each: "45", shares: { e: m(225) } }),
    }),
  ]),
  ...inQuestion(Q_S14A, [
    qIntro("y4-intro", S => { keys(S); shareBar(S, ANG, { total: "?" }) }),
    ask("y4-tot", "The three angles share the angles of a triangle. What do they add up to?", S => { keys(S); shareBar(S, ANG, { total: "?" }) }, {
      answer: 180, lead: words("Total"), after: "{}^\\circ",
      slips: [{ v: "360", say: "That's the angles round a point. A triangle's angles add up to less." }],
      walk: [
        { say: "These are the three angles of one triangle.", show: S => shareBar(S, ANG, { total: "?", pulse: ["a", "b", "c"] }) },
        { say: "Remember what a triangle's angles always add up to.", show: S => shareBar(S, ANG, { total: "?" }) },
      ],
      then: S => shareBar(S, ANG, { total: "180^\\circ" }),
    }),
    ask("y4-one", "What is one part worth?", S => { keys(S); shareBar(S, ANG, { total: "180^\\circ" }) }, {
      calc: true, answer: 15, lead: words("One part"), after: "{}^\\circ",
      slips: [{ v: "60", say: "There are $3 + 4 + 5 = 12$ parts, not $3$." }],
      walk: [
        { say: "$3 + 4 + 5 = 12$ parts make $180^\\circ$.", show: S => shareBar(S, ANG, { total: "180^\\circ", pulse: ["a", "b", "c"] }) },
        { say: "Share $180$ between the $12$.", show: S => shareBar(S, ANG, { total: "180^\\circ" }) },
      ],
      then: S => shareBar(S, ANG, { total: "180^\\circ", each: "15^\\circ" }),
    }),
    ask("y4-ask", "So what is the smallest angle?", S => { keys(S); shareBar(S, ANG, { total: "180^\\circ", each: "15^\\circ" }) }, {
      calc: true, answer: 45, lead: words("Smallest angle"), after: "{}^\\circ",
      slips: [{ v: "75", say: "That's the biggest angle. The smallest has $3$ parts." }, { v: "15", say: "That's one part. The smallest angle has $3$ parts." }],
      walk: [
        { say: "The smallest angle has $3$ parts.", show: S => shareBar(S, ANG, { total: "180^\\circ", each: "15^\\circ", pulse: ["a"] }) },
        { say: "Each part is $15^\\circ$.", show: S => shareBar(S, ANG, { total: "180^\\circ", each: "15^\\circ", lit: { a: [0, 1, 2] } }) },
      ],
    }),
  ]),
  ...inQuestion(Q_W14, [
    qIntro("y5-intro", S => { keys(S); shareBar(S, W14, { total: m(360) }) }),
    ask("y5-one", "What is one part worth?", S => { keys(S); shareBar(S, W14, { total: m(360) }) }, {
      calc: true, answer: 45, lead: words("One part"),
      walk: [
        { say: "$3 + 5 = 8$ parts make $360$.", show: S => shareBar(S, W14, { total: m(360), pulse: ["a", "b"] }) },
        { say: "Share $360$ between the $8$.", show: S => shareBar(S, W14, { total: m(360) }) },
      ],
      then: S => shareBar(S, W14, { total: m(360), each: "45" }),
    }),
    {
      id: "y5-split",
      say: "Let's put the two shares one under the other to compare them.",
      enter: S => { keys(S); shareBar(S, W14, { total: m(360), each: "45" }); later(S, 1.2, S2 => rowsBar(S2, W14, { each: "45" })); look(S) },
      cta: "", ctaAfter: 4.6,
    },
    tapBlocks("y5-tap", "Tap a part the larger share has that the smaller one doesn't.", S => { keys(S); rowsBar(S, W14, { each: "45" }) }, {
      right: (rw, i) => rw === "b" && i >= 3,
      note: rw => (rw === "a" ? "That part is in both shares. Look for the parts the smaller share has no match for." : "The smaller share has one of those too. Look further along."),
      want: ["b:3", "b:4"],
      then: S => rowsBar(S, W14, { each: "45", litExtra: true, extra: words("difference") }),
    }),
    ask("y5-ask", "So what is the difference between the shares?", S => { keys(S); rowsBar(S, W14, { each: "45", litExtra: true, extra: words("difference") }) }, {
      calc: true, answer: 90, lead: words("Difference"),
      slips: [{ v: "45", say: "There are $2$ extra parts." }, { v: "225", say: "That's the larger share. We want how much more it is." }],
      walk: [
        { say: "The difference is the $2$ extra parts.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = true } },
        { say: "Each part is $45$.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = false } },
      ],
      then: S => rowsBar(S, W14, { each: "45", litExtra: true, extra: m(90) }),
    }),
  ]),
]

// ── 4. When you know one share ───────────────────────────────────────────

const Q_W16 = `(a) Some money is shared between Ali, Ben and Carl in the ratio $5 : 3 : 2$. Ben receives $${m(60)}$. How much money is shared?`
const ABC: Who[] = [{ id: "a", name: "Ali", parts: 5 }, { id: "b", name: "Ben", parts: 3 }, { id: "c", name: "Carl", parts: 2 }]
const Q_S18 = `(c) Ben is given some money. He spends some of it and saves the remainder. The ratio of the money he spends to the money he saves is $3 : 1$. He spends $${m(15)}$. Calculate the amount of money Ben was given.`
const SS: Who[] = [{ id: "s", name: "Spends", parts: 3 }, { id: "v", name: "Saves", parts: 1 }]
const ROPE = "A rope is cut into three pieces with lengths in the ratio $3 : 5 : 4$. The length of the shortest piece of rope is $180$ cm."
const Q_S23A = `${ROPE} (a) Find the length, in cm, of the longest piece of rope.`
const Q_S23B = `${ROPE} (b) Find the total length of rope.`
const R354: Who[] = [{ id: "a", name: "Shortest", parts: 3 }, { id: "b", name: "Longest", parts: 5 }, { id: "c", name: "Middle", parts: 4 }]

const ONE: Beat[] = [
  watch("on-intro", "Sometimes you know one share, not the total.", S => { keys(S); shareBar(S, ABC, { total: "?", shares: { b: m(60) } }) }, 4.4),
  ...inQuestion(Q_W16, [
    qIntro("z1-intro", S => { keys(S); shareBar(S, ABC, { total: "?", shares: { b: m(60) } }) }),
    ask("z1-one", "Ben's $3$ parts are $60$. What is one part worth?", S => { keys(S); shareBar(S, ABC, { total: "?", shares: { b: m(60) }, pulse: ["b"] }) }, {
      calc: true, answer: 20, lead: words("One part"),
      slips: [{ v: "6", say: "There are $10$ parts altogether, but Ben's $60$ is only his $3$ parts." }, { v: "180", say: "That multiplies. Share Ben's $60$ between his $3$ parts." }],
      walk: [
        { say: "Ben has $3$ parts.", show: S => shareBar(S, ABC, { total: "?", shares: { b: m(60) }, pulse: ["b"] }) },
        { say: "Share his $60$ between them.", show: S => shareBar(S, ABC, { total: "?", shares: { b: m(60) }, lit: { b: [0, 1, 2] } }) },
      ],
      then: S => fillEach(S, (S2, k) => shareBar(S2, ABC, { total: "?", shares: { b: m(60) }, each: "20", lit: { a: range(0, Math.min(5, k)), b: range(0, Math.min(3, Math.max(0, k - 5))), c: range(0, Math.max(0, k - 8)) } }), 10, 0.2),
    }),
    ask("z1-ask", "So how much money is shared?", S => { keys(S); shareBar(S, ABC, { total: "?", shares: { b: m(60) }, each: "20" }) }, {
      calc: true, answer: 200, lead: words("Total"),
      slips: [{ v: "60", say: "That's only Ben's share. We want all of it." }, { v: "100", say: "That's Ali's share. Count every part." }],
      walk: [
        { say: "There are $5 + 3 + 2 = 10$ parts.", show: S => shareBar(S, ABC, { total: "?", shares: { b: m(60) }, each: "20", pulse: ["a", "b", "c"] }) },
        { say: "Each part is $20$.", show: S => shareBar(S, ABC, { total: "?", shares: { b: m(60) }, each: "20" }) },
      ],
      then: S => shareBar(S, ABC, { total: m(200), shares: { b: m(60) }, each: "20" }),
    }),
  ]),
  ...inQuestion(Q_S18, [
    qIntro("z2-intro", S => { keys(S); shareBar(S, SS, { total: "?", shares: { s: m(15) } }) }),
    ask("z2-one", "His $3$ spending parts are $15$. What is one part?", S => { keys(S); shareBar(S, SS, { total: "?", shares: { s: m(15) }, pulse: ["s"] }) }, {
      calc: true, answer: 5, lead: words("One part"),
      walk: [
        { say: "Spending is $3$ parts.", show: S => shareBar(S, SS, { total: "?", shares: { s: m(15) }, pulse: ["s"] }) },
        { say: "Share $15$ between them.", show: S => shareBar(S, SS, { total: "?", shares: { s: m(15) } }) },
      ],
      then: S => shareBar(S, SS, { total: "?", shares: { s: m(15) }, each: "5" }),
    }),
    ask("z2-ask", "So how much money was Ben given?", S => { keys(S); shareBar(S, SS, { total: "?", shares: { s: m(15) }, each: "5" }) }, {
      calc: true, answer: 20, lead: words("Given"),
      slips: [{ v: "5", say: "That's what he saves. He was given all $4$ parts." }, { v: "15", say: "That's what he spends. He was given all $4$ parts." }],
      walk: [
        { say: "He was given all the parts: $3 + 1 = 4$.", show: S => shareBar(S, SS, { total: "?", shares: { s: m(15) }, each: "5", pulse: ["s", "v"] }) },
        { say: "Each part is $5$.", show: S => shareBar(S, SS, { total: "?", shares: { s: m(15) }, each: "5" }) },
      ],
      then: S => shareBar(S, SS, { total: m(20), shares: { s: m(15) }, each: "5" }),
    }),
  ]),
  ...inQuestion(Q_S23A, [
    qIntro("z3-intro", S => { keys(S); shareBar(S, R354, { total: "?", shares: { a: "180" } }) }),
    ask("z3-one", "The shortest piece is $3$ parts. What is one part?", S => { keys(S); shareBar(S, R354, { total: "?", shares: { a: "180" }, pulse: ["a"] }) }, {
      calc: true, answer: 60, lead: words("One part"), after: words(" cm"),
      walk: [
        { say: "The shortest piece has $3$ parts.", show: S => shareBar(S, R354, { total: "?", shares: { a: "180" }, pulse: ["a"] }) },
        { say: "Share $180$ between them.", show: S => shareBar(S, R354, { total: "?", shares: { a: "180" } }) },
      ],
      then: S => shareBar(S, R354, { total: "?", shares: { a: "180" }, each: "60" }),
    }),
    ask("z3-ask", "So how long is the longest piece?", S => { keys(S); shareBar(S, R354, { total: "?", shares: { a: "180" }, each: "60" }) }, {
      calc: true, answer: 300, lead: words("Longest"), after: words(" cm"),
      slips: [{ v: "240", say: "That's the piece with $4$ parts. The longest has $5$." }],
      walk: [
        { say: "The longest piece has $5$ parts.", show: S => shareBar(S, R354, { total: "?", shares: { a: "180" }, each: "60", pulse: ["b"] }) },
        { say: "Each part is $60$ cm.", show: S => shareBar(S, R354, { total: "?", shares: { a: "180" }, each: "60" }) },
      ],
      then: S => shareBar(S, R354, { total: "?", shares: { a: "180", b: "300" }, each: "60" }),
    }),
  ]),
  ...inQuestion(Q_S23B, [
    qIntro("z4-intro", S => { keys(S); shareBar(S, R354, { total: "?", shares: { a: "180", b: "300" }, each: "60" }) }, { say: "Here is part (b) of the same question." }),
    ask("z4-ask", "What is the total length of rope?", S => { keys(S); shareBar(S, R354, { total: "?", shares: { a: "180", b: "300" }, each: "60" }) }, {
      calc: true, answer: 720, lead: words("Total"), after: words(" cm"),
      walk: [
        { say: "There are $3 + 5 + 4 = 12$ parts.", show: S => shareBar(S, R354, { total: "?", shares: { a: "180", b: "300" }, each: "60", pulse: ["a", "b", "c"] }) },
        { say: "Each part is $60$ cm.", show: S => shareBar(S, R354, { total: "?", shares: { a: "180", b: "300" }, each: "60" }) },
      ],
      then: S => shareBar(S, R354, { total: "720", shares: { a: "180", b: "300" }, each: "60" }),
    }),
  ]),
]

// ── 5. When you know the difference ──────────────────────────────────────

const Q_S14B = "(b) The ratio of boys to girls in a class is $4 : 5$. There are $3$ more girls than boys. Calculate the total number of students in the class."
const BG: Who[] = [{ id: "a", name: "Boys", parts: 4 }, { id: "b", name: "Girls", parts: 5 }]
const Q_W23 = `Anna and Ria share some money in the ratio $5 : 9$. Ria receives $${m(8)}$ more than Anna. Work out the total amount of money that is shared.`
const AR: Who[] = [{ id: "a", name: "Anna", parts: 5 }, { id: "b", name: "Ria", parts: 9 }]
const Q_S20B = "(b) In a tennis club the ratio number of junior members : number of senior members $= 7 : 10$. There are $18$ more senior members than junior members. Calculate the total number of club members."
const JS: Who[] = [{ id: "a", name: "Junior", parts: 7 }, { id: "b", name: "Senior", parts: 10 }]

/** The three "how many more" questions: tap the extra, one part, then the total. */
function moreQ(p: string, q: string, who: Who[], diff: number, unit: { pre?: string }, total: number, tapSay: string): Beat[] {
  const extra = who[1].parts - who[0].parts
  const each = diff / extra
  const all = who[0].parts + who[1].parts
  const v = (x: number) => (unit.pre === D ? m(x) : n(x))
  const dTex = v(diff)
  return inQuestion(q, [
    qIntro(`${p}-intro`, S => { keys(S); rowsBar(S, who) }),
    tapBlocks(`${p}-tap`, tapSay, S => { keys(S); rowsBar(S, who) }, {
      right: (rw, i) => rw === "b" && i >= who[0].parts,
      note: rw => (rw === "a" ? "The other row has one of those too. Look for a part with no match." : "That one has a match above it. Look further along."),
      want: range(who[0].parts, who[1].parts).map(i => `b:${i}`),
      then: S => rowsBar(S, who, { litExtra: true, extra: dTex }),
    }),
    ask(`${p}-one`, `${extra === 1 ? "That extra part is" : `Those $${extra}$ extra parts are`} the $${dTex}$ more. What is one part?`, S => { keys(S); rowsBar(S, who, { litExtra: true, extra: dTex }) }, {
      calc: true, answer: each, lead: words("One part"),
      slips: [{ v: String(diff / all), say: `The difference is only the $${extra}$ extra parts, not all of them.` }],
      walk: [
        { say: `The extra is $${extra}$ ${extra === 1 ? "part" : "parts"}.`, show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = true } },
        { say: `${extra === 1 ? "That part is" : "Share"} $${diff}$${extra === 1 ? "." : ` between the $${extra}$.`}`, show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = false } },
      ],
      then: S => rowsBar(S, who, { litExtra: true, extra: dTex, each: n(each) }),
    }),
    ask(`${p}-ask`, "So what is the total?", S => { keys(S); rowsBar(S, who, { litExtra: true, extra: dTex, each: n(each) }) }, {
      calc: true, answer: total, lead: words("Total"),
      slips: [{ v: String(each * who[1].parts), say: "That's only the longer row. Add the other row too." }, { v: String(diff), say: "That's the difference. We want both rows together." }],
      walk: [
        { say: `There are $${who[0].parts} + ${who[1].parts} = ${all}$ parts.`, show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = true } },
        { say: `Each part is $${n(each)}$.`, show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = false } },
      ],
      then: S => rowsBar(S, who, { litExtra: true, extra: dTex, each: n(each), shares: { a: v(each * who[0].parts), b: v(each * who[1].parts) } }),
    }),
  ])
}

const DIFF: Beat[] = [
  watch("df-intro", "Sometimes you know how many more one has than the other.", S => { keys(S); rowsBar(S, BG) }, 4.4),
  ...moreQ("w1", Q_S14B, BG, 3, {}, 27, "Tap a part the girls have that the boys don't."),
  ...moreQ("w2", Q_W23, AR, 8, { pre: D }, 28, "Tap a part Ria has that Anna doesn't."),
  ...moreQ("w3", Q_S20B, JS, 18, {}, 102, "Tap a part the seniors have that the juniors don't."),
]

// ── 6. Mixing, scaling and best value ────────────────────────────────────

const Q_S19 = "A drink is made by mixing fruit juice and water in the ratio $3 : 5$. The drink is made using $2$ litres of water. Calculate the amount of fruit juice used. Give your answer in millilitres."
const Q_S21B = "(b) Increase $40$ in the ratio $5 : 8$."
const Q_S18B = "(b) Some money is shared between Miriam and Nina in the ratio $2 : 3$. What percentage of the total money shared does Miriam receive?"
const MN: Who[] = [{ id: "a", name: "Miriam", parts: 2 }, { id: "b", name: "Nina", parts: 3 }]
const SOUP = "The table shows some of the nutritional information for a $300$ g tin of soup. (c) During March there is a special promotion and the soup is on sale in tins containing $20\\%$ extra."
const Q_W14B = `${SOUP} (ii) The special promotion tins cost $${m("0.80")}$. The soup can also be bought in larger tins containing $500$ g for $${m("1.12")}$. Is it better value to buy the $500$ g tin or the special promotion tin?`
/** The drink: juice and water rows, water known. */
function mix(S: Scene, o: { each?: string; water?: string; juice?: string } = {}) {
  mbar(S, [
    { id: "j", line: 0, start: 0, n: 3, w: 1, col: PINK, name: "Juice", nameTex: o.juice ? `Juice = ${o.juice}` : undefined, vals: o.each ? Array(3).fill(o.each) : undefined },
    { id: "w", line: 1, start: 0, n: 5, w: 1, col: BLUE, name: "Water", nameTex: o.water ? `Water = ${o.water}` : undefined, vals: o.each ? Array(5).fill(o.each) : undefined },
  ], { span: 5, lines: 2 })
}
/** 40 as 5 parts, grown to 8 parts. */
function grow(S: Scene, o: { each?: string; to?: string } = {}) {
  mbar(S, [
    { id: "a", line: 0, start: 0, n: 5, w: 1, col: BLUE, nameTex: "$40$", vals: o.each ? Array(5).fill(o.each) : undefined },
    { id: "b", line: 1, start: 0, n: 8, w: 1, col: PINK, nameTex: o.to ? `$${o.to}$` : "?", vals: o.each ? Array(8).fill(o.each) : undefined },
  ], { span: 8, lines: 2 })
}
/** Eggs: a box of 6 and a box of 10, an egg a block, each egg's price in it. */
function eggs(S: Scene, o: { a?: string; b?: string } = {}) {
  mbar(S, [
    { id: "a", line: 0, start: 0, n: 6, w: 1, col: BLUE, nameTex: `$${m("1.50")}$`, vals: o.a ? Array(6).fill(o.a) : undefined },
    { id: "b", line: 1, start: 0, n: 10, w: 1, col: PINK, nameTex: `$${m("2.40")}$`, vals: o.b ? Array(10).fill(o.b) : undefined },
  ], { span: 10, lines: 2 })
}
/** Soup tins in blocks of 100 g; the cost of 100 g written in. */
function soup(S: Scene, o: { promo?: number; a?: string; b?: string } = {}) {
  mbar(S, [
    { id: "a", line: 0, start: 0, n: (o.promo ?? 300) / 100, w: 1, col: BLUE, nameTex: `$${o.promo ?? 300}$ g`, vals: o.a ? Array(3).fill(o.a) : undefined },
    { id: "b", line: 1, start: 0, n: 5, w: 1, col: PINK, nameTex: "$500$ g", vals: o.b ? Array(5).fill(o.b) : undefined },
  ], { span: 5, lines: 2 })
}

const MIXING: Beat[] = [
  ...inQuestion(Q_S19, [
    qIntro("m1-intro", S => { keys(S); mix(S, { water: "$2$ litres" }) }),
    ask("m1-ml", "First, how many millilitres is $2$ litres?", S => { keys(S); mix(S, { water: "$2$ litres" }) }, {
      calc: true, answer: 2000, lead: "2 \\text{ litres}", after: words(" ml"),
      slips: [{ v: "200", say: "$1$ litre is $1000$ ml." }],
      walk: [
        { say: "$1$ litre is $1000$ ml.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = true } },
        { say: "Two litres is two lots of that.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = false } },
      ],
      then: S => mix(S, { water: "$2000$ ml" }),
    }),
    ask("m1-one", "The $5$ water parts are $2000$ ml. What is one part?", S => { keys(S); mix(S, { water: "$2000$ ml" }) }, {
      calc: true, answer: 400, lead: words("One part"), after: words(" ml"),
      slips: [{ v: "250", say: "There are $5$ water parts. Share $2000$ between the $5$." }],
      walk: [
        { say: "Water has $5$ parts.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = true } },
        { say: "Share $2000$ between them.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = false } },
      ],
      then: S => mix(S, { water: "$2000$ ml", each: "400" }),
    }),
    ask("m1-ask", "So how much fruit juice is used?", S => { keys(S); mix(S, { water: "$2000$ ml", each: "400" }) }, {
      calc: true, answer: 1200, lead: words("Juice"), after: words(" ml"),
      slips: [{ v: "1.2", say: "Give it in millilitres." }, { v: "750", say: "Each part is $400$ ml. Juice has $3$ parts." }],
      walk: [
        { say: "Juice has $3$ parts.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
        { say: "Each part is $400$ ml.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = false } },
      ],
      then: S => mix(S, { water: "$2000$ ml", each: "400", juice: "$1200$ ml" }),
    }),
  ]),
  ...inQuestion(Q_S21B, [
    qIntro("m2-intro", S => { keys(S); grow(S) }),
    watch("m2-what", "$40$ becomes $5$ parts, and the answer is $8$ of those parts.", S => { keys(S); grow(S) }, 5),
    ask("m2-one", "What is one part?", S => { keys(S); grow(S) }, {
      calc: true, answer: 8, lead: words("One part"),
      walk: [
        { say: "$40$ is $5$ parts.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
        { say: "Share $40$ between the $5$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = false } },
      ],
      then: S => grow(S, { each: "8" }),
    }),
    ask("m2-ask", "So what is $40$ increased in the ratio $5 : 8$?", S => { keys(S); grow(S, { each: "8" }) }, {
      calc: true, answer: 64, lead: words("Answer"),
      slips: [{ v: "25", say: "That makes it smaller. Increasing makes it bigger: $8$ parts." }],
      walk: [
        { say: "The new amount is $8$ parts.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = true } },
        { say: "Each part is $8$.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = false } },
      ],
      then: S => grow(S, { each: "8", to: "64" }),
    }),
  ]),
  ...inQuestion(Q_S18B, [
    qIntro("m3-intro", S => { keys(S, 3.4); shareBar(S, MN, { total: words("all") }) }),
    ask("m3-frac", "What fraction of all the parts does Miriam have?", S => { keys(S, 3.4); shareBar(S, MN, { total: words("all"), pulse: ["a"] }) }, {
      answer: 2, form: (_S, box) => row([atom("mf", "\\text{Miriam}"), op("me", "="), frac("mfr", box, atom("mfb", "5"))]),
      walk: [
        { say: "There are $2 + 3 = 5$ parts.", show: S => shareBar(S, MN, { total: words("all"), pulse: ["a", "b"] }) },
        { say: "Miriam has the blue ones.", show: S => shareBar(S, MN, { total: words("all"), lit: { a: [0, 1] } }) },
      ],
    }),
    ask("m3-ask", "As a percentage, what does Miriam receive?", S => { keys(S, 3.4); shareBar(S, MN, { total: words("all"), lit: { a: [0, 1] } }) }, {
      calc: true, answer: 40, dec: false, form: (_S, box) => row([atom("mf", "\\tfrac{2}{5}"), op("me", "="), box, atom("pct", "\\%")]),
      slips: [{ v: "2", say: "Make it out of $100$." }, { v: "66.7", say: "Out of all $5$ parts, not $3$." }],
      walk: [
        { say: "Miriam has $2$ of the $5$ parts.", show: S => { S.eqLit = ["mf"] } },
        { say: "Make it out of $100$: each part is $20\\%$.", show: S => shareBar(S, MN, { total: words("all"), each: "20\\%" }) },
      ],
      then: S => shareBar(S, MN, { total: "100\\%", each: "20\\%", shares: { a: "40\\%" } }),
    }),
  ]),
  watch("bv-intro", `Best value: $6$ eggs for $${m("1.50")}$, or $10$ eggs for $${m("2.40")}$?`, S => { keys(S); eggs(S) }, 5),
  ask("bv-a", `What does one egg cost in the box of $6$?`, S => { keys(S); eggs(S) }, {
    calc: true, ops: "÷", answer: 0.25, lead: words("One egg"), dec: true,
    walk: [
      { say: "$6$ eggs cost $1.50$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
      { say: "Share $1.50$ between the $6$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = false } },
    ],
    then: S => eggs(S, { a: "0.25" }),
  }),
  ask("bv-b", "What does one egg cost in the box of $10$?", S => { keys(S); eggs(S, { a: "0.25" }) }, {
    calc: true, ops: "÷", answer: 0.24, lead: words("One egg"), dec: true,
    walk: [
      { say: "$10$ eggs cost $2.40$.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = true } },
      { say: "Share $2.40$ between the $10$.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = false } },
    ],
    then: S => eggs(S, { a: "0.25", b: "0.24" }),
  }),
  pickBeat("bv-pick", "Which is better value?", S => { keys(S); eggs(S, { a: "0.25", b: "0.24" }) }, {
    options: ["The box of $10$", "The box of $6$"],
    answer: 0,
    notes: { 1: "Better value means each egg costs less." },
  }),
  ...inQuestion(Q_W14B, [
    qIntro("bv-x-intro", S => { keys(S); soup(S) }),
    ask("bv-x-g", "First, how many grams are in a promotion tin?", S => { keys(S); soup(S) }, {
      answer: 360, lead: words("Promotion tin"), after: words(" g"),
      slips: [{ v: "320", say: "$20\\%$ of $300$ is $60$, not $20$." }, { v: "60", say: "That's the extra. Add it to the $300$ g." }],
      walk: [
        { say: "The tin is $300$ g, with $20\\%$ extra.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
        { say: "$10\\%$ of $300$ is $30$, so $20\\%$ is double that. Add it on.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = false } },
      ],
      then: S => soup(S, { promo: 360 }),
    }),
    ask("bv-x-a", "How many cents does $100$ g of the promotion tin cost?", S => { keys(S); soup(S, { promo: 360 }) }, {
      calc: true, ops: "÷", answer: 22.2, lead: words("100 g"), after: words(" cents"), dec: true, max: 7,
      accept: v => Math.abs(v - 80 / 3.6) <= 0.031,
      slips: [{ v: "22", say: "Keep one more digit. The two tins are very close." }],
      walk: [
        { say: "$360$ g is $3.6$ lots of $100$ g, and it costs $80$ cents.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
        { say: "Share $80$ between $3.6$ on your calculator.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = false } },
      ],
      then: S => soup(S, { promo: 360, a: "22.2" }),
    }),
    ask("bv-x-b", "How many cents does $100$ g of the $500$ g tin cost?", S => { keys(S); soup(S, { promo: 360, a: "22.2" }) }, {
      calc: true, ops: "÷", answer: 22.4, lead: words("100 g"), after: words(" cents"), dec: true, max: 7,
      walk: [
        { say: "$500$ g is $5$ lots of $100$ g, and it costs $112$ cents.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = true } },
        { say: "Share $112$ between the $5$.", show: S => { const r = S.mbar?.rows[1]; if (r) r.pulse = false } },
      ],
      then: S => soup(S, { promo: 360, a: "22.2", b: "22.4" }),
    }),
    pickBeat("bv-x-pick", "So which is better value?", S => { keys(S); soup(S, { promo: 360, a: "22.2", b: "22.4" }) }, {
      options: ["The special promotion tin", "The $500$ g tin"],
      answer: 0,
      notes: { 1: "Better value means $100$ g costs less. Compare $22.2$ and $22.4$." },
    }),
  ]),
]

// ── summary ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to work with ratios.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "A ratio compares parts, in order: $3 : 5$.",
          "To simplify, divide every part by the same number. Use the same units first.",
          "To share, add the parts and find what one part is worth.",
          "If you know one share or a difference, find one part from it.",
          "Best value: compare the price of the same amount.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...MEANING, ...SIMPLIFY, ...SHARING, ...ONE, ...DIFF, ...MIXING, ...END]

const PARTS: [string, string][] = [
  ["ra-intro", "What a ratio is"],
  ["rs-intro", "Simplifying ratios"],
  ["sh-intro", "Sharing in a ratio"],
  ["on-intro", "When you know one share"],
  ["df-intro", "When you know the difference"],
  ["m1-intro", "Mixing, scaling and best value"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
