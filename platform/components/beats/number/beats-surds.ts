/**
 * Surds (1.18), on the number board.
 *
 * What a surd is: a square of area 9 has side 3; a square of area 2 has side
 * √2, whose digits never end, so it is left as √2 (a surd); the student taps
 * the surds in a list. Multiplying roots: √4 × √9 = 6 = √36, so √a × √b =
 * √ab; √2 × √8; a root times itself (the square's side times its side).
 * Simplifying: four squares of area 5 make a square of area 20 whose side is
 * √20 and also two sides of √5; then the written way (√20 = √4 × √5);
 * √12, √18, √50, √72 (the biggest square number; 2√18 is right but not
 * finished). Adding and taking away: hops of √7 along a line, 5√7 − 2√7;
 * √2 + √3 is not √5 (checked with decimals); √200 − √32. Exam: s25_12
 * Q15(a), s25_13 Q25(a), w25_11 Q23(a). Brackets: a grid, the terms of one
 * bracket across and the other's down; (2 + √3)(1 + √3); w25_12 Q16(a).
 * Rationalising the denominator: 1/√3 times √3/√3; s25_12 Q15(b) 1/√5;
 * 10/√5; (√7 + 2)(√7 − 2) in the grid, the two middle cells cancel (tapped);
 * s25_13 Q25(b), w25_12 Q16(b), w25_11 Q23(b).
 *
 * Colours: squares and hops blue, hops back pink; in the grid one bracket's
 * terms blue, the other's pink, products white; what is lit yellow; green
 * only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, paren, eqSlow, type ENode } from "../equation"
import { type Scene, type StripItem, BLUE, PINK, CHALK, YELLOW, QUIET, resetBeat, tiles, squares, hops, strip, ladder, xgrid, xFill, later } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, lit, inQuestion, qIntro, withSay, askSurd, tapStrip, tapCells } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const at = (S: Scene, list: [number, (S: Scene) => void][]) => list.forEach(([t, f]) => later(S, t, f))
const x = (id: string) => op(id, "\\times")
const eq = (id = "e") => op(id, "=")
const a = (id: string, t: string | number, col?: string, pulse?: boolean) => atom(id, String(t), { col, pulse })
const rt = (n: number | string) => `\\sqrt{${n}}`
/** k√r as maths (k = 1 is just √r). */
const kr = (k: number, r: number) => (k === 1 ? rt(r) : `${k}${rt(r)}`)
/** A surd board: working on its own, room for the surd keypad. */
const surdRoom = (S: Scene, eqRoom = 2.4) => { resetBeat(S); room(S, true, eqRoom, 3) }

// ── 1. What a surd is ────────────────────────────────────────────────────

const LIST: StripItem[] = [
  { id: "a", tex: rt(16) },
  { id: "b", tex: rt(15) },
  { id: "c", tex: rt(25) },
  { id: "d", tex: rt(3) },
  { id: "e", tex: rt(36) },
]
const MARKS = { a: "= 4", c: "= 5", e: "= 6" }

const WHAT: Beat[] = [
  watch("su-9", "A square of area $9$ has a side of $3$. That's why $\\sqrt{9} = 3$.", S => {
    alone(S)
    squares(S, [{ id: "s9", side: 3, area: "9", sideLab: "3", col: BLUE, grid: true }])
    S.eqFn = () => row([a("r9", rt(9)), eq(), a("v9", 3)])
    room(S, false, 2.4)
    look(S, ["eq"])
  }, 4.2),
  watch("su-2", "A square of area $2$ has a side of $\\sqrt{2}$.", S => {
    alone(S)
    squares(S, [{ id: "s2", side: Math.SQRT2, area: "2", sideLab: rt(2), col: BLUE }])
    look(S)
  }, 3.8),
  {
    id: "su-digits",
    say: "As a decimal, $\\sqrt{2} = 1.414\\,213\\,56\\ldots$ Its digits never end and never repeat.",
    enter: S => {
      alone(S)
      squares(S, [{ id: "s2", side: Math.SQRT2, area: "2", sideLab: rt(2), col: BLUE }])
      room(S, false, 2.4)
      S.vals.k = 0
      at(S, [[0.8, S2 => { S2.vals.k = 1 }]])
      S.eqFn = S2 => row([a("q2", rt(2)), eq(), ...(S2.vals.k ? [a("d2", "1.414\\,213\\,56\\ldots")] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.6,
  },
  watch("su-exact", "So we leave it as $\\sqrt{2}$, which is exact. A root left like this is a *surd*.", S => {
    alone(S)
    squares(S, [{ id: "s2", side: Math.SQRT2, area: "2", sideLab: rt(2), col: BLUE, pulse: true }])
    look(S)
  }, 4.6),
  tapStrip("su-pick", "Tap a surd in this list.", S => { alone(S); strip(S, LIST.map(it => ({ ...it }))) }, {
    right: ["b", "d"],
    marks: MARKS,
    notes: { a: "$\\sqrt{16} = 4$, a whole number. It is not a surd.", c: "$\\sqrt{25} = 5$, a whole number. It is not a surd.", e: "$\\sqrt{36} = 6$, a whole number. It is not a surd." },
    then: (S, id) => { S.mem.surd1 = id === "b" ? 1 : 2 },
  }),
  tapStrip("su-pick2", "There is one more. Tap it.", S => {
    alone(S)
    const St = strip(S, LIST.map(it => ({ ...it })))
    const first = S.mem.surd1 === 2 ? "d" : "b"
    St.ring[first] = -99
  }, {
    right: [],
    notes: { a: "$\\sqrt{16} = 4$, a whole number. It is not a surd.", c: "$\\sqrt{25} = 5$, a whole number. It is not a surd.", e: "$\\sqrt{36} = 6$, a whole number. It is not a surd." },
  }),
]
// the second pick wants whichever surd was not tapped first
{
  const b = WHAT[WHAT.length - 1]
  const enter0 = b.enter
  b.enter = S => {
    enter0(S)
    const first = S.mem.surd1 === 2 ? "d" : "b"
    const other = first === "b" ? "d" : "b"
    const St = S.strip
    if (St) St.want = [other]
    const tap0 = S.onStripTap
    S.onStripTap = (S2, id) => {
      if (id === first) { S2.note = { text: "That one is ringed already. Find the other surd.", until: S2.time + 3.6, tone: "calm" }; return }
      if (id === other) {
        const T = S2.strip
        if (!T) return
        T.ring[id] = S2.time
        T.tap = false
        S2.got.add("tapped")
        S2.flashGood = 1
        S2.touched = "strip"
        S2.note = null
        return
      }
      tap0?.(S2, id)
      const it = S2.strip?.items.find(i => i.id === id)
      const m = (MARKS as Record<string, string>)[id]
      if (it && m) { it.note = m; it.noteCol = QUIET }
    }
  }
}

// ── 2. Multiplying roots ─────────────────────────────────────────────────

const MULTIPLY: Beat[] = [
  {
    id: "mu-49",
    say: "$\\sqrt{4} \\times \\sqrt{9}$ is $2 \\times 3$, which is $6$.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      at(S, [[1.2, S2 => { S2.vals.k = 1 }], [2.4, S2 => { S2.vals.k = 2 }]])
      S.eqFn = S2 => row([a("r4", rt(4)), x("x1"), a("r9", rt(9)), ...(S2.vals.k >= 1 ? [eq(), a("t2", 2), x("x2"), a("t3", 3)] : []), ...(S2.vals.k >= 2 ? [eq("e2"), a("t6", 6, BLUE)] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.2,
  },
  ask("mu-36", "What is $\\sqrt{36}$?", S => { alone(S); room(S, true, 2.4) }, {
    answer: 6,
    above: () => row([a("r4", rt(4)), x("x1"), a("r9", rt(9)), eq("ea"), a("t6", 6, BLUE)]),
    form: (_S, box) => row([a("q36", rt(36)), eq(), box]),
    walk: [{ say: "Which number times itself makes $36$?", show: lit("q36") }],
  }),
  {
    id: "mu-rule",
    say: "They are the same. Two roots multiplied make one root of the two numbers multiplied.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      // (√36 comes up to the end of the line above it; then the 6 they share goes, and it closes up)
      at(S, [[2.8, S2 => { S2.vals.k = 1; eqSlow(S2.eq, 1.2, 0.4) }]])
      S.eqFn = S2 => (S2.vals.k
        ? row([a("r4", rt(4)), x("x1"), a("r9", rt(9)), eq("ea"), a("q36", rt(36))])
        : row([a("r4", rt(4)), x("x1"), a("r9", rt(9)), eq("ea"), a("t6", 6, BLUE), eq("e2"), a("q36", rt(36))]))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.6,
  },
  watch("mu-ab", "This works for any two numbers: $\\sqrt{a} \\times \\sqrt{b} = \\sqrt{ab}$.", S => { alone(S); S.eqFn = () => row([a("ra", "\\sqrt{a}"), x("x1"), a("rb", "\\sqrt{b}"), eq("ea"), a("rab", "\\sqrt{ab}", BLUE)]); look(S, ["eq"]) }, 4.4),
  ask("mu-28", "Work out $\\sqrt{2} \\times \\sqrt{8}$.", S => { alone(S); room(S, true, 2.4) }, {
    answer: 4,
    form: (_S, box) => row([a("r2", rt(2)), x("x1"), a("r8", rt(8)), eq(), box]),
    slips: [{ v: "16", say: "$\\sqrt{2} \\times \\sqrt{8}$ is $\\sqrt{16}$. Now find the root." }, { v: "10", say: "The numbers under the roots multiply, they don't add." }],
    walk: [
      { say: "Put them under one root: multiply $2$ and $8$.", tex: "\\sqrt{2} \\times \\sqrt{8} = \\sqrt{2 \\times 8}", show: lit("r2", "r8") },
      { say: "Then find the root of that number.", show: lit("r8") },
    ],
  }),
  watch("mu-55", "A root times itself gives the number back. The square's side times its side is its area.", S => {
    alone(S)
    squares(S, [{ id: "s5", side: Math.sqrt(5), area: "5", sideLab: rt(5), col: BLUE }])
    S.eqFn = () => row([a("r5", rt(5)), x("x1"), a("s5b", rt(5)), eq(), a("v5", 5, BLUE)])
    room(S, false, 2.4)
    look(S, ["eq"])
  }, 5.0),
  ask("mu-77", "What is $\\sqrt{7} \\times \\sqrt{7}$?", S => { alone(S); room(S, true, 2.4) }, {
    answer: 7,
    form: (_S, box) => row([a("r7", rt(7)), x("x1"), a("s7", rt(7)), eq(), box]),
    slips: [{ v: "49", say: "That's $7 \\times 7$. Here it is $\\sqrt{7} \\times \\sqrt{7}$." }, { v: "14", say: "That's $7 + 7$. A root times itself gives the number back." }],
    walk: [{ say: "A square of area $7$ has side $\\sqrt{7}$. Side times side is the area.", show: S => { squares(S, [{ id: "s7", side: Math.sqrt(7), area: "?", sideLab: rt(7), col: BLUE }]) } }],
  }),
]

// ── 3. Simplifying ───────────────────────────────────────────────────────

/** Four squares of area 5, two by two: the big square's side is √20, and two sides of √5. */
function fourFives(S: Scene, o: { appear?: boolean; side?: "20" | "parts" | null; pulse?: boolean } = {}) {
  tiles(S, 4, 2, {
    maxRows: 2, minRows: 2, anchor: "mid", appear: o.appear, cap: 110,
    blocks: [0, 1].flatMap(r => [0, 1].map(c => ({ c0: c, c1: c + 1, r0: r, r1: r + 1, col: BLUE, label: "5", pulse: o.pulse }))),
    sides: o.side === "20" ? true : false, sideTex: o.side === "20" ? rt(20) : null,
    split: o.side === "parts" ? [1, 1] : null, splitTex: o.side === "parts" ? [rt(5), rt(5)] : null,
  })
}

/** Simplify √n: k√r. The walk names the square number, never the answer. */
function simplifyAsk(id: string, text: string, n: number, k: number, r: number, o: { notYet?: (v: string) => string; squaresList?: boolean } = {}): Beat {
  return askSurd(id, text, S => {
    surdRoom(S)
    if (o.squaresList) ladder(S, [4, 9, 16, 25, 36, 49].map(v => ({ id: `q${v}`, top: `${Math.sqrt(v)}^2`, bot: String(v) })), { arrow: "" })
  }, {
    want: [{ c: k, r }],
    lead: rt(n),
    notYet: o.notYet,
    slips: [{ v: `√${n}`, say: "That's where we started. Find a square number that goes into it." }],
    walk: [
      { say: `Find a square number that goes into $${n}$.`, show: lit("ql") },
      { say: `$${n} = ${k * k} \\times ${r}$, so $\\sqrt{${n}} = \\sqrt{${k * k}} \\times \\sqrt{${r}}$.`, tex: `\\sqrt{${n}} = \\sqrt{${k * k}} \\times \\sqrt{${r}}`, show: lit("ql") },
      { say: `What is $\\sqrt{${k * k}}$?`, show: lit("ql") },
    ],
  })
}

const SIMPLIFY: Beat[] = [
  watch("sp-four", "Here are four squares, each of area $5$.", S => { alone(S); fourFives(S, { appear: true }) }, 3.8),
  ask("sp-20", "Together they make one big square. What is its area?", S => { alone(S); room(S, true, 2.4); fourFives(S) }, {
    answer: 20,
    form: (_S, box) => row([a("al", "\\text{area}"), eq(), box]),
    walk: [{ say: "Four squares of $5$.", show: S => { fourFives(S, { pulse: true }) } }],
  }),
  watch("sp-side", "So the big square's side is $\\sqrt{20}$.", S => { alone(S); fourFives(S, { side: "20" }) }, 3.8),
  watch("sp-parts", "But the same side is two sides of $\\sqrt{5}$. That's $2\\sqrt{5}$.", S => { alone(S); fourFives(S, { side: "parts" }) }, 4.4),
  watch("sp-same", "So $\\sqrt{20} = 2\\sqrt{5}$. $2\\sqrt{5}$ is the surd in its simplest form.", S => {
    alone(S)
    fourFives(S, { side: "parts" })
    room(S, false, 2.4)
    S.eqFn = () => row([a("r20", rt(20)), eq(), a("s20", "2\\sqrt{5}", BLUE)])
    look(S, ["eq"])
  }, 4.6),
  {
    id: "sp-how",
    say: "Without a picture, find a square number that goes into $20$. It is $4$.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      at(S, [[1.4, S2 => { S2.vals.k = 1 }]])
      S.eqFn = S2 => row([a("r20", rt(20)), ...(S2.vals.k ? [eq(), a("r45", "\\sqrt{4 \\times 5}")] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.4,
  },
  {
    id: "sp-split",
    say: "Split it into two roots. $\\sqrt{4}$ is $2$, so it is $2\\sqrt{5}$.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      at(S, [[1.0, S2 => { S2.vals.k = 1 }], [2.4, S2 => { S2.vals.k = 2 }]])
      S.eqFn = S2 => row([a("r20", rt(20)), eq(), a("r45", "\\sqrt{4 \\times 5}"), ...(S2.vals.k >= 1 ? [eq("e2"), a("r4", rt(4), YELLOW), x("x1"), a("r5", rt(5))] : []), ...(S2.vals.k >= 2 ? [eq("e3"), a("s20", "2\\sqrt{5}", BLUE)] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.8,
  },
  simplifyAsk("sp-12", "Simplify $\\sqrt{12}$.", 12, 2, 3),
  simplifyAsk("sp-18", "Simplify $\\sqrt{18}$.", 18, 3, 2),
  simplifyAsk("sp-50", "Simplify $\\sqrt{50}$.", 50, 5, 2),
  simplifyAsk("sp-72", "Simplify $\\sqrt{72}$. Use the biggest square number that goes in.", 72, 6, 2, {
    squaresList: true,
    notYet: v => (v.includes("√18") ? "That's the right size, but $\\sqrt{18}$ can be simplified more. A bigger square number goes into $72$." : v.includes("√8") ? "That's the right size, but $\\sqrt{8}$ can be simplified more. A bigger square number goes into $72$." : "That's the right size. Can it be simplified more?"),
  }),
]

// ── 4. Adding and taking away ────────────────────────────────────────────

const R7 = Math.sqrt(7)
/** A line of √7 hops: numbers written as multiples of √7. */
function hopLine(S: Scene, n: number, o: { back?: number; backD?: number } = {}) {
  const nums = [0, 1, 2, 3, 4, 5, 6].map(k => k * R7)
  const numTex: Record<string, string> = {}
  nums.forEach((v, k) => { numTex[String(v)] = k === 0 ? "0" : kr(k, 7) })
  hops(S, [{ id: "s", a: 0, b: 6 * R7, every: R7, tick: R7, nums, numTex, col: BLUE, hop: R7, n, runs: o.back ? [{ from: 5 * R7, hop: -R7, n: o.back, nD: o.backD ?? 0, col: PINK }] : [] }])
}

const Q_S25a = "(a) Simplify. $\\sqrt{175} - \\sqrt{28}$"
const Q_S25b = "(a) Simplify. $\\sqrt{300} - \\sqrt{48}$"
const Q_W25a = "(a) Simplify. $\\sqrt{8} \\times \\sqrt{6} + \\sqrt{3}$"

/** Two simplified surds, then their total: each step its own ask, the last steps kept above. */
function twoRoots(key: string, Q: string, n1: number, k1: number, n2: number, k2: number, r: number, sign: "+" | "-"): Beat[] {
  const total = sign === "-" ? k1 - k2 : k1 + k2
  const head = () => row([a(`${key}h1`, rt(n1)), op(`${key}hs`, sign), a(`${key}h2`, rt(n2))])
  return inQuestion(Q, [
    qIntro(`${key}-intro`, S => { alone(S); S.eqFn = () => head() }),
    simplifyAsk(`${key}-a`, `First simplify $\\sqrt{${n1}}$.`, n1, k1, r),
    simplifyAsk(`${key}-b`, `Now simplify $\\sqrt{${n2}}$.`, n2, k2, r),
    askSurd(`${key}-c`, `So it is $${kr(k1, r)} ${sign} ${kr(k2, r)}$. What is that?`, S => { surdRoom(S, 3.2) }, {
      want: [{ c: total, r }],
      above: () => row([head(), eq("ea"), a(`${key}s1`, kr(k1, r), BLUE), op(`${key}ss`, sign), a(`${key}s2`, kr(k2, r), BLUE)]),
      form: (_S, box) => row([a(`${key}t1`, kr(k1, r)), op(`${key}ts`, sign), a(`${key}t2`, kr(k2, r)), eq(), box]),
      walk: [{ say: `Both are lots of $\\sqrt{${r}}$. ${sign === "-" ? "Take away" : "Add"} the numbers in front.`, show: lit(`${key}t1`, `${key}t2`) }],
    }),
  ])
}

const ADD: Beat[] = [
  {
    id: "ad-hops",
    say: "Here are hops of $\\sqrt{7}$ along a line. $5$ hops make $5\\sqrt{7}$.",
    enter: S => { alone(S); hopLine(S, 0); later(S, 0.8, S2 => { const l = S2.hops?.lines[0]; if (l) l.n = 5 }); look(S) },
    cta: "", ctaAfter: 5.0,
  },
  {
    id: "ad-back",
    say: "To take away $2\\sqrt{7}$, hop back $2$.",
    enter: S => { alone(S); hopLine(S, 5); const l = S.hops?.lines[0]; if (l) l.nD = 5; later(S, 0.8, S2 => { const L2 = S2.hops?.lines[0]; if (L2) L2.runs = [{ from: 5 * R7, hop: -R7, n: 2, nD: 0, col: PINK }] }); look(S) },
    cta: "", ctaAfter: 3.8,
  },
  askSurd("ad-3", "Where does it land? What is $5\\sqrt{7} - 2\\sqrt{7}$?", S => { surdRoom(S); hopLine(S, 5, { back: 2, backD: 2 }); const l = S.hops?.lines[0]; if (l) l.nD = 5 }, {
    want: [{ c: 3, r: 7 }],
    form: (_S, box) => row([a("f5", "5\\sqrt{7}"), op("fm", "-"), a("f2", "2\\sqrt{7}"), eq(), box]),
    slips: [{ v: "3", say: "Three hops of what? Keep the $\\sqrt{7}$." }, { v: "3√0", say: "Three hops of $\\sqrt{7}$." }],
    walk: [
      { say: "Count the hops to where it lands, from $0$.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [3 * R7] } },
      { say: "Each hop is $\\sqrt{7}$.", show: lit("f5", "f2") },
    ],
  }),
  watch("ad-like", "It works like $5$ apples take away $2$ apples. The $\\sqrt{7}$ stays.", S => { alone(S); S.eqFn = () => row([a("f5", "5\\sqrt{7}"), op("fm", "-"), a("f2", "2\\sqrt{7}"), eq(), a("f3", "3\\sqrt{7}", BLUE)]); look(S, ["eq"]) }, 4.4),
  {
    id: "ad-not",
    say: "Can $\\sqrt{2} + \\sqrt{3}$ be put together like that? Let's check with decimals.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      at(S, [[1.6, S2 => { S2.vals.k = 1 }], [3.0, S2 => { S2.vals.k = 2 }]])
      S.eqFn = S2 => row([a("n2", rt(2)), op("np", "+"), a("n3", rt(3)), ...(S2.vals.k >= 1 ? [op("na", "\\approx"), a("d2", "1.41"), op("dp", "+"), a("d3", "1.73")] : []), ...(S2.vals.k >= 2 ? [eq(), a("ds", "3.14", BLUE)] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.8,
  },
  watch("ad-no", "But $\\sqrt{5}$ is only about $2.24$. Different roots can't be put together.", S => {
    alone(S)
    S.eqFn = () => stack2(row([a("n2", rt(2)), op("np", "+"), a("n3", rt(3)), op("na", "\\approx"), a("ds", "3.14", BLUE)]), row([a("n5", rt(5)), op("n5a", "\\approx"), a("d5", "2.24", PINK)]))
    look(S, ["eq"])
  }, 4.6),
  simplifyAsk("ad-200", "Simplify $\\sqrt{200}$.", 200, 10, 2, { squaresList: true }),
  simplifyAsk("ad-32", "Simplify $\\sqrt{32}$.", 32, 4, 2, { notYet: v => (v.includes("√8") ? "That's the right size, but $\\sqrt{8}$ can be simplified more." : "That's the right size. Can it be simplified more?") }),
  askSurd("ad-sub", "So what is $\\sqrt{200} - \\sqrt{32}$?", S => { surdRoom(S, 3.2) }, {
    want: [{ c: 6, r: 2 }],
    above: () => row([a("h1", rt(200)), op("hs", "-"), a("h2", rt(32)), eq("ea"), a("s1", "10\\sqrt{2}", BLUE), op("ss", "-"), a("s2", "4\\sqrt{2}", BLUE)]),
    form: (_S, box) => row([a("t1", "10\\sqrt{2}"), op("ts", "-"), a("t2", "4\\sqrt{2}"), eq(), box]),
    slips: [{ v: "√168", say: "Roots can't be taken away like that. Use the simplified surds." }],
    walk: [{ say: "Both are lots of $\\sqrt{2}$. Take away the numbers in front.", show: lit("t1", "t2") }],
  }),
  ...twoRoots("x1", Q_S25a, 175, 5, 28, 2, 7, "-"),
  ...twoRoots("x2", Q_S25b, 300, 10, 48, 4, 3, "-"),
  ...inQuestion(Q_W25a, [
    qIntro("x3-intro", S => { alone(S); S.eqFn = () => row([a("h1", rt(8)), x("hx"), a("h2", rt(6)), op("hp", "+"), a("h3", rt(3))]) }),
    ask("x3-a", "First, $\\sqrt{8} \\times \\sqrt{6}$ as one root. What number goes under it?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 48,
      form: (_S, box) => row([a("g1", rt(8)), x("gx"), a("g2", rt(6)), eq(), a("gs", "\\surd"), box]),
      slips: [{ v: "14", say: "The numbers under the roots multiply, they don't add." }],
      walk: [{ say: "$\\sqrt{a} \\times \\sqrt{b} = \\sqrt{ab}$. Multiply the numbers under the roots.", show: lit("g1", "g2") }],
    }),
    simplifyAsk("x3-b", "Now simplify $\\sqrt{48}$.", 48, 4, 3, { notYet: v => (v.includes("√12") ? "That's the right size, but $\\sqrt{12}$ can be simplified more. Use the biggest square number." : "That's the right size. Can it be simplified more?") }),
    askSurd("x3-c", "Now add the $\\sqrt{3}$.", S => { surdRoom(S, 3.2) }, {
      want: [{ c: 5, r: 3 }],
      above: () => row([a("h1", rt(8)), x("hx"), a("h2", rt(6)), op("hp", "+"), a("h3", rt(3)), eq("ea"), a("s1", "4\\sqrt{3}", BLUE), op("sp", "+"), a("s3", rt(3), BLUE)]),
      form: (_S, box) => row([a("t1", "4\\sqrt{3}"), op("tp", "+"), a("t3", rt(3)), eq(), box]),
      slips: [{ v: "4√3", say: "Don't forget the $\\sqrt{3}$ on the end." }, { v: "4√6", say: "$\\sqrt{3}$ is one lot of $\\sqrt{3}$. Add the lots." }],
      walk: [{ say: "$\\sqrt{3}$ is one lot of $\\sqrt{3}$. Add the numbers in front.", show: lit("t1", "t3") }],
    }),
  ]),
]
/** Two lines, one under the other (no bar). */
function stack2(top: ENode, bottom: ENode): ENode { return frac("st2", top, bottom, "rgba(0,0,0,0)") }

// ── 5. Brackets ──────────────────────────────────────────────────────────

/** The grid for (2 + √3)(1 + √3): (2 + √3) down, (1 + √3) across. */
const G1 = { across: ["1", rt(3)], down: ["2", rt(3)], cells: [["2", "2\\sqrt{3}"], [rt(3), "3"]] }
/** The grid for (3 + √2)(1 + 4√2). */
const G2 = { across: ["1", "4\\sqrt{2}"], down: ["3", rt(2)], cells: [["3", "12\\sqrt{2}"], [rt(2), "8"]] }
type GSpec = typeof G1
/** A grid with the first `k` cells written (row by row). */
function gridK(S: Scene, G: GSpec, k: number) {
  const cells = G.cells.map((rw, r) => rw.map((t, c) => (r * 2 + c < k ? t : null)))
  xgrid(S, G.across, G.down, { cells })
}
/** Ask one cell's product: the row and column light; the product is written in when right. */
function cellAsk(id: string, text: string, G: GSpec, k: number, want: { c: number; r: number }[], o: { slips?: { v: string; say: string }[]; walk: Walk }): Beat {
  const r = Math.floor(k / 2), c = k % 2
  return askSurd(id, text, S => {
    surdRoom(S)
    gridK(S, G, k)
    const X = S.xgrid
    if (X) X.lit = [`d-${r}`, `a-${c}`, `${r}-${c}`]
  }, {
    want,
    lead: `${G.down[r]} \\times ${G.across[c]}`,
    slips: o.slips,
    walk: o.walk,
    then: S => { xFill(S, r, c, G.cells[r][c]); const X = S.xgrid; if (X) X.lit = [] },
  })
}
const Q_W25b = "(a) Expand and simplify. $(3 + \\sqrt{2})(1 + 4\\sqrt{2})$"

const BRACKETS: Beat[] = [
  watch("br-intro", "To multiply out two brackets, a grid helps. One bracket goes down the side, the other across the top.", S => {
    alone(S)
    room(S, false, 2.4)
    gridK(S, G1, 0)
    S.eqFn = () => row([paren("p1", row([a("b2", 2), op("bp", "+"), a("b3", rt(3))])), paren("p2", row([a("c1", 1), op("cp", "+"), a("c3", rt(3))]))])
    look(S, ["eq"])
  }, 5.2),
  {
    id: "br-c1",
    say: "Each cell is its row times its column. $2 \\times 1 = 2$.",
    enter: S => {
      alone(S)
      gridK(S, G1, 0)
      const X = S.xgrid
      if (X) X.lit = ["d-0", "a-0"]
      later(S, 1.6, S2 => { xFill(S2, 0, 0, "2"); if (S2.xgrid) S2.xgrid.lit = [] })
      look(S)
    },
    cta: "", ctaAfter: 4.0,
  },
  cellAsk("br-c2", "What is $2 \\times \\sqrt{3}$?", G1, 1, [{ c: 2, r: 3 }], {
    slips: [{ v: "√6", say: "$2$ is not under a root. It is $2$ lots of $\\sqrt{3}$." }],
    walk: [{ say: "The row is $2$ and the column is $\\sqrt{3}$: two lots of $\\sqrt{3}$.", show: S => { if (S.xgrid) S.xgrid.lit = ["d-0", "a-1"] } }],
  }),
  cellAsk("br-c3", "What is $\\sqrt{3} \\times 1$?", G1, 2, [{ c: 1, r: 3 }], {
    walk: [{ say: "Anything times $1$ stays the same.", show: S => { if (S.xgrid) S.xgrid.lit = ["d-1", "a-0"] } }],
  }),
  cellAsk("br-c4", "What is $\\sqrt{3} \\times \\sqrt{3}$?", G1, 3, [{ c: 3, r: 1 }], {
    slips: [{ v: "9", say: "That's $3 \\times 3$. A root times itself gives the number back." }],
    walk: [{ say: "A root times itself gives the number back.", show: S => { if (S.xgrid) S.xgrid.lit = ["d-1", "a-1"] } }],
  }),
  askSurd("br-sum", "Add the four cells. Put the whole numbers together and the roots together.", S => { surdRoom(S); gridK(S, G1, 4) }, {
    want: [{ c: 5, r: 1 }, { c: 3, r: 3 }],
    lead: "(2 + \\sqrt{3})(1 + \\sqrt{3})",
    slips: [{ v: "5+2√3", say: "There are three lots of $\\sqrt{3}$: $2\\sqrt{3}$ and $\\sqrt{3}$." }, { v: "2+3√3", say: "The whole numbers are $2$ and $3$. Add them." }],
    walk: [
      { say: "The whole numbers are $2$ and $3$.", show: S => { if (S.xgrid) S.xgrid.lit = ["0-0", "1-1"] } },
      { say: "The roots are $2\\sqrt{3}$ and $\\sqrt{3}$.", show: S => { if (S.xgrid) S.xgrid.lit = ["0-1", "1-0"] } },
    ],
  }),
  ...inQuestion(Q_W25b, [
    qIntro("x4-intro", S => { alone(S); room(S, false, 0); gridK(S, G2, 0) }),
    {
      id: "x4-easy",
      say: "Two cells are quick. $3 \\times 1 = 3$ and $\\sqrt{2} \\times 1 = \\sqrt{2}$.",
      enter: S => {
        alone(S)
        gridK(S, G2, 0)
        at(S, [[1.2, S2 => { xFill(S2, 0, 0, "3") }], [2.6, S2 => { xFill(S2, 1, 0, rt(2)) }]])
        look(S)
      },
      cta: "", ctaAfter: 4.6,
    },
    askSurd("x4-a", "What is $3 \\times 4\\sqrt{2}$?", S => { surdRoom(S); xgrid(S, G2.across, G2.down, { cells: [["3", null], [rt(2), null]] }); if (S.xgrid) S.xgrid.lit = ["d-0", "a-1", "0-1"] }, {
      want: [{ c: 12, r: 2 }],
      lead: "3 \\times 4\\sqrt{2}",
      slips: [{ v: "7√2", say: "That's $3 + 4$. Multiply: $3$ lots of $4\\sqrt{2}$." }],
      walk: [{ say: "$3$ lots of $4\\sqrt{2}$: multiply the numbers in front.", show: S => { if (S.xgrid) S.xgrid.lit = ["d-0", "a-1"] } }],
      then: S => { xFill(S, 0, 1, "12\\sqrt{2}"); if (S.xgrid) S.xgrid.lit = [] },
    }),
    askSurd("x4-b", "What is $\\sqrt{2} \\times 4\\sqrt{2}$?", S => { surdRoom(S); xgrid(S, G2.across, G2.down, { cells: [["3", "12\\sqrt{2}"], [rt(2), null]] }); if (S.xgrid) S.xgrid.lit = ["d-1", "a-1", "1-1"] }, {
      want: [{ c: 8, r: 1 }],
      lead: "\\sqrt{2} \\times 4\\sqrt{2}",
      slips: [{ v: "4√4", say: "$\\sqrt{4}$ is $2$. Work it out." }, { v: "4√2", say: "$\\sqrt{2} \\times \\sqrt{2}$ is $2$, then times $4$." }],
      walk: [
        { say: "It is $4 \\times \\sqrt{2} \\times \\sqrt{2}$.", show: S => { if (S.xgrid) S.xgrid.lit = ["d-1", "a-1"] } },
        { say: "$\\sqrt{2} \\times \\sqrt{2}$ gives the number back.", show: S => { if (S.xgrid) S.xgrid.lit = ["d-1"] } },
      ],
      then: S => { xFill(S, 1, 1, "8"); if (S.xgrid) S.xgrid.lit = [] },
    }),
    askSurd("x4-c", "Now add the four cells.", S => { surdRoom(S); gridK(S, G2, 4) }, {
      want: [{ c: 11, r: 1 }, { c: 13, r: 2 }],
      lead: "(3 + \\sqrt{2})(1 + 4\\sqrt{2})",
      slips: [{ v: "11+12√2", say: "There are thirteen lots of $\\sqrt{2}$: $12\\sqrt{2}$ and $\\sqrt{2}$." }],
      walk: [
        { say: "The whole numbers are $3$ and $8$.", show: S => { if (S.xgrid) S.xgrid.lit = ["0-0", "1-1"] } },
        { say: "The roots are $12\\sqrt{2}$ and $\\sqrt{2}$.", show: S => { if (S.xgrid) S.xgrid.lit = ["0-1", "1-0"] } },
      ],
    }),
  ]),
]

// ── 6. Rationalising the denominator ─────────────────────────────────────

/** top/bottom × m/m: the fraction and what it is multiplied by. */
const timesSame = (t: string, b: string, m: string, o: { lit?: boolean } = {}) =>
  row([frac("f1", a("ft", t), a("fb", b)), x("fx"), frac("f2", a("mt", m, YELLOW, o.lit), a("mb", m, YELLOW, o.lit))])
/** The grid for a pair: (p + q)(p − q) down and across. */
function pairGrid(S: Scene, down: string[], across: string[], cells: string[][], o: { k?: number; struck?: boolean } = {}) {
  const k = o.k ?? 4
  xgrid(S, across, down, { cells: cells.map((rw, r) => rw.map((t, c) => (r * 2 + c < k ? t : null))), struck: o.struck ? ["0-1", "1-0"] : [] })
}
const P7 = { down: [rt(7), "+2"], across: [rt(7), "-2"], cells: [["7", "-2\\sqrt{7}"], ["+2\\sqrt{7}", "-4"]] }
const Q_S25c = "(b) Rationalise the denominator. $\\dfrac{1}{\\sqrt{5}}$"
const Q_S25d = "(b) Rationalise the denominator. Give your answer in its simplest form. $\\dfrac{6}{\\sqrt{7} + 2}$"
const Q_W25c = "(b) Rationalise the denominator. $\\dfrac{1}{1 + \\sqrt{7}}$"
const Q_W25d = "(b) Rationalise the denominator and simplify. $\\dfrac{3}{2 - \\sqrt{5}}$"

const RATIONAL: Beat[] = [
  watch("ra-intro", "Exam answers should have no root on the bottom of a fraction. Clearing it is called *rationalising the denominator*.", S => { alone(S); S.eqFn = () => frac("f1", a("ft", 1), a("fb", rt(3), PINK, true)); look(S, ["eq"]) }, 5.4),
  watch("ra-same", "Multiply the top and the bottom by $\\sqrt{3}$. That's multiplying by $1$, so the value stays the same.", S => { alone(S); S.eqFn = () => timesSame("1", rt(3), rt(3), { lit: true }); look(S, ["eq"]) }, 5.4),
  ask("ra-bot", "What is the new bottom, $\\sqrt{3} \\times \\sqrt{3}$?", S => { alone(S); room(S, true, 3.2) }, {
    answer: 3,
    above: () => timesSame("1", rt(3), rt(3)),
    form: (_S, box) => row([a("q1", rt(3)), x("qx"), a("q2", rt(3)), eq(), box]),
    slips: [{ v: "9", say: "A root times itself gives the number back." }],
    walk: [{ say: "A root times itself gives the number back.", show: lit("q1", "q2") }],
  }),
  watch("ra-done", "The top is $1 \\times \\sqrt{3} = \\sqrt{3}$. So $\\dfrac{1}{\\sqrt{3}} = \\dfrac{\\sqrt{3}}{3}$, with a whole number on the bottom.", S => {
    alone(S)
    S.eqFn = () => row([frac("f1", a("ft", 1), a("fb", rt(3))), eq(), frac("f3", a("rt3", rt(3), BLUE), a("rb3", 3, BLUE))])
    look(S, ["eq"])
  }, 5.6),
  ...inQuestion(Q_S25c, [
    qIntro("r1-intro", S => { alone(S); S.eqFn = () => frac("f1", a("ft", 1), a("fb", rt(5))) }),
    ask("r1-bot", "Multiply the top and the bottom by $\\sqrt{5}$. What is the new bottom?", S => { alone(S); room(S, true, 3.2) }, {
      answer: 5,
      above: () => timesSame("1", rt(5), rt(5)),
      form: (_S, box) => row([a("q1", rt(5)), x("qx"), a("q2", rt(5)), eq(), box]),
      slips: [{ v: "25", say: "A root times itself gives the number back." }],
      walk: [{ say: "The bottom is $\\sqrt{5} \\times \\sqrt{5}$. A root times itself gives the number back.", show: lit("q1", "q2") }],
      then: S => { S.note = { text: "So $\\dfrac{1}{\\sqrt{5}} = \\dfrac{\\sqrt{5}}{5}$.", until: S.time + 600, tone: "calm" } },
    }),
  ]),
  watch("r2-10", "$\\dfrac{10}{\\sqrt{5}}$ works the same way: it becomes $\\dfrac{10\\sqrt{5}}{5}$.", S => {
    alone(S)
    S.eqFn = () => row([frac("f1", a("ft", 10), a("fb", rt(5))), eq(), frac("f4", a("r4t", "10\\sqrt{5}"), a("r4b", 5))])
    look(S, ["eq"])
  }, 4.8),
  askSurd("r2-simp", "That can be simplified. What is $\\dfrac{10\\sqrt{5}}{5}$?", S => { surdRoom(S, 3.2) }, {
    want: [{ c: 2, r: 5 }],
    form: (_S, box) => row([frac("f4", a("r4t", "10\\sqrt{5}"), a("r4b", 5)), eq(), box]),
    slips: [{ v: "10√5", say: "Divide by the $5$ on the bottom too." }, { v: "2", say: "Keep the $\\sqrt{5}$: $10\\sqrt{5}$ is ten lots of $\\sqrt{5}$." }],
    walk: [{ say: "$10\\sqrt{5}$ is ten lots of $\\sqrt{5}$. Divide the ten by $5$.", show: lit("r4t", "r4b") }],
  }),
  watch("pr-intro", "When the bottom is $\\sqrt{7} + 2$, multiplying by $\\sqrt{7}$ won't clear it. We use $\\sqrt{7} - 2$: the same, with the sign changed.", S => {
    alone(S)
    S.eqFn = () => row([paren("p1", row([a("u1", rt(7)), op("up", "+"), a("u2", 2)])), paren("p2", row([a("v1", rt(7)), op("vm", "-"), a("v2", 2)]))])
    look(S, ["eq"])
  }, 6.0),
  {
    id: "pr-grid",
    say: "Here they are in the grid, multiplied out.",
    enter: S => {
      alone(S)
      pairGrid(S, P7.down, P7.across, P7.cells, { k: 0 })
      at(S, [0, 1, 2, 3].map(k => [0.8 + k * 0.9, (S2: Scene) => { xFill(S2, Math.floor(k / 2), k % 2, P7.cells[Math.floor(k / 2)][k % 2]) }]))
      look(S)
    },
    cta: "", ctaAfter: 5.2,
  },
  tapCells("pr-cancel", "Two cells cancel each other out. Tap them.", S => { alone(S); pairGrid(S, P7.down, P7.across, P7.cells) }, {
    right: ["0-1", "1-0"],
    notes: { "0-0": "$7$ has no partner to cancel it.", "1-1": "$-4$ has no partner to cancel it." },
    then: S => { const X = S.xgrid; if (X) { X.struck = { "0-1": S.time + 0.3, "1-0": S.time + 0.3 }; X.lit = [] } },
  }),
  ask("pr-left", "What is left is $7 - 4$. How much is that?", S => { alone(S); room(S, true, 2.4); pairGrid(S, P7.down, P7.across, P7.cells, { struck: true }) }, {
    answer: 3,
    form: (_S, box) => row([a("w7", 7), op("wm", "-"), a("w4", 4), eq(), box]),
    walk: [{ say: "Only $7$ and $-4$ are left.", show: S => { if (S.xgrid) S.xgrid.lit = ["0-0", "1-1"] } }],
    then: S => { S.note = { text: "A whole number. The root has gone.", until: S.time + 600, tone: "calm" } },
  }),
  ...inQuestion(Q_S25d, [
    qIntro("r3-intro", S => { alone(S); S.eqFn = () => frac("f1", a("ft", 6), a("fb", "\\sqrt{7} + 2")) }),
    watch("r3-times", "Multiply the top and the bottom by $\\sqrt{7} - 2$.", S => { alone(S); S.eqFn = () => timesSame("6", "\\sqrt{7} + 2", "\\sqrt{7} - 2", { lit: true }); look(S, ["eq"]) }, 4.2),
    ask("r3-bot", "We found the bottom, $(\\sqrt{7} + 2)(\\sqrt{7} - 2)$, a moment ago. What is it?", S => { alone(S); room(S, true, 2.4); pairGrid(S, P7.down, P7.across, P7.cells, { struck: true }) }, {
      answer: 3,
      form: (_S, box) => row([paren("p1", row([a("u1", rt(7)), op("up", "+"), a("u2", 2)])), paren("p2", row([a("v1", rt(7)), op("vm", "-"), a("v2", 2)])), eq(), box]),
      walk: [{ say: "The two middle cells cancel. Only $7$ and $-4$ are left.", show: S => { if (S.xgrid) S.xgrid.lit = ["0-0", "1-1"] } }],
    }),
    askSurd("r3-ans", "So it is $\\dfrac{6(\\sqrt{7} - 2)}{3}$. Simplify it.", S => { surdRoom(S, 3.2) }, {
      want: [{ c: 2, r: 7 }, { c: -4, r: 1 }],
      form: (_S, box) => row([frac("f5", row([a("s6", 6), paren("sp", row([a("s7", rt(7)), op("sm", "-"), a("s2", 2)]))]), a("s3", 3)), eq(), box]),
      slips: [{ v: "6√7−12", say: "Divide by the $3$ on the bottom too." }, { v: "2√7−2", say: "Both parts are divided by $3$: $6 \\div 3$ is $2$, and $2 \\times 2$ is $4$." }],
      walk: [
        { say: "$6$ divided by $3$ is $2$, so it is $2(\\sqrt{7} - 2)$.", show: lit("s6", "s3") },
        { say: "Multiply both parts in the bracket by $2$.", show: lit("s7", "s2") },
      ],
    }),
  ]),
  ...inQuestion(Q_W25c, [
    qIntro("r4-intro", S => { alone(S); S.eqFn = () => frac("f1", a("ft", 1), a("fb", "1 + \\sqrt{7}")) }),
    watch("r4-times", "Multiply the top and the bottom by $1 - \\sqrt{7}$.", S => { alone(S); S.eqFn = () => timesSame("1", "1 + \\sqrt{7}", "1 - \\sqrt{7}", { lit: true }); look(S, ["eq"]) }, 4.2),
    tapCells("r4-cancel", "In the grid for the bottom, tap the two cells that cancel.", S => { alone(S); pairGrid(S, ["1", "+\\sqrt{7}"], ["1", "-\\sqrt{7}"], [["1", "-\\sqrt{7}"], ["+\\sqrt{7}", "-7"]]) }, {
      right: ["0-1", "1-0"],
      notes: { "0-0": "$1$ has no partner to cancel it.", "1-1": "$-7$ has no partner to cancel it." },
      then: S => { const X = S.xgrid; if (X) { X.struck = { "0-1": S.time + 0.3, "1-0": S.time + 0.3 }; X.lit = [] } },
    }),
    askSurd("r4-bot", "What is left on the bottom?", S => { surdRoom(S); pairGrid(S, ["1", "+\\sqrt{7}"], ["1", "-\\sqrt{7}"], [["1", "-\\sqrt{7}"], ["+\\sqrt{7}", "-7"]], { struck: true }) }, {
      want: [{ c: -6, r: 1 }],
      lead: "1 - 7",
      slips: [{ v: "6", say: "$1 - 7$ is below zero." }, { v: "8", say: "It is $1$ take away $7$." }],
      walk: [{ say: "Only $1$ and $-7$ are left.", show: S => { if (S.xgrid) S.xgrid.lit = ["0-0", "1-1"] } }],
    }),
    watch("r4-ans", "Divide the top and the bottom by $-1$, and the bottom becomes $6$.", S => {
      alone(S)
      S.eqFn = () => row([frac("f6", a("g1", "1 - \\sqrt{7}"), a("g2", "-6")), eq(), frac("f7", a("g3", "\\sqrt{7} - 1", BLUE), a("g4", 6, BLUE))])
      look(S, ["eq"])
    }, 6.0),
  ]),
  ...inQuestion(Q_W25d, [
    qIntro("r5-intro", S => { alone(S); S.eqFn = () => frac("f1", a("ft", 3), a("fb", "2 - \\sqrt{5}")) }),
    askSurd("r5-pick", "We multiply by $2 + \\sqrt{5}$. In the grid, what is left on the bottom? $4 - 5$", S => { surdRoom(S); pairGrid(S, ["2", "-\\sqrt{5}"], ["2", "+\\sqrt{5}"], [["4", "+2\\sqrt{5}"], ["-2\\sqrt{5}", "-5"]], { struck: true }) }, {
      want: [{ c: -1, r: 1 }],
      form: (_S, box) => row([a("w4", 4), op("wm", "-"), a("w5", 5), eq(), box]),
      slips: [{ v: "1", say: "$4 - 5$ is below zero." }],
      walk: [{ say: "The middle cells cancel. $4$ take away $5$.", show: S => { if (S.xgrid) S.xgrid.lit = ["0-0", "1-1"] } }],
    }),
    askSurd("r5-ans", "The top is $3(2 + \\sqrt{5}) = 6 + 3\\sqrt{5}$. Divide it by $-1$.", S => { surdRoom(S, 3.2) }, {
      want: [{ c: -6, r: 1 }, { c: -3, r: 5 }],
      form: (_S, box) => row([frac("f8", a("h6", "6 + 3\\sqrt{5}"), a("hm", "-1")), eq(), box]),
      slips: [{ v: "6+3√5", say: "Dividing by $-1$ changes the sign of every part." }, { v: "−6+3√5", say: "Both parts change sign, the $3\\sqrt{5}$ too." }],
      walk: [{ say: "Dividing by $-1$ changes the sign of every part.", show: lit("h6", "hm") }],
    }),
  ]),
]

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, these are the rules for surds.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "A surd is a root left as a root, like $\\sqrt{2}$.",
          "$\\sqrt{a} \\times \\sqrt{b} = \\sqrt{ab}$, and $\\sqrt{a} \\times \\sqrt{a} = a$.",
          "Simplify with the biggest square number: $\\sqrt{72} = 6\\sqrt{2}$.",
          "Add and take away lots of the same root: $5\\sqrt{7} - 2\\sqrt{7} = 3\\sqrt{7}$.",
          "Rationalise: multiply the top and the bottom so no root is left on the bottom.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...WHAT, ...MULTIPLY, ...SIMPLIFY, ...ADD, ...BRACKETS, ...RATIONAL, ...END]
void CHALK
void PINK

const PARTS: [string, string][] = [
  ["su-9", "What a surd is"],
  ["mu-49", "Multiplying roots"],
  ["sp-four", "Simplifying surds"],
  ["ad-hops", "Adding and taking away"],
  ["br-intro", "Multiplying out brackets"],
  ["ra-intro", "Rationalising the denominator"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
