/**
 * Rounding and estimating (1.9), on the number board.
 *
 * Nearest ten: 37 on a number line between 30 and 40, tapped to the nearer
 * ten, with the steps to each counted as hops; 32; 35 exactly halfway goes
 * up; 5764 to the nearest thousand. Rounding with the digits: tap the place,
 * a dashed cut goes after it, the digit after the cut decides (5 or more goes
 * up), the digits after the cut become 0 (or go, after the point); 4382 and
 * 2649. Exam: s22_11 (b) 35 687 to the nearest ten, w20_11 Q4(a) 3456.789 to
 * the nearest 100, s21_12 Q4(a) 64 785 491 to the nearest million, w25_12 Q4
 * Petra's multiple of 7 (the numbers that round to 30 lit on the line).
 * Significant figures: the first is the first digit that is not 0 (tapped in
 * 0.0372), counted from there; 4819. Exam: w14_11 Q1(b), s22_12 Q12(a),
 * w15_11 Q6(a), w16_11 Q5(a), s14_12 Q10(a). Estimating: round every number
 * to 1 significant figure, then work it out; 48.7 × 3.1. Exam: s16_11 Q7,
 * s25_13 Q7 (Asif's lawn), w22_12 Q9, w25_11 Q9, w23_12 Q10.
 *
 * Colours: the number being rounded blue on the line, the steps up blue and
 * back pink; the kept digits boxed blue, the cut and the deciding digit
 * yellow; digits that will go grey; green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, type HopLine, BLUE, PINK, CHALK, YELLOW, QUIET, resetBeat, hops, later, say, startInput, groupNum, tightAbove } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, stack, lit, inQuestion, qIntro, pickBeat, withSay, multiBox } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

/** Working on its own. */
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }

/** One number line, `a` to `b`, with the number being rounded on it. */
function line(S: Scene, a: number, b: number, o: Partial<HopLine> = {}) {
  hops(S, [{ id: "n", a, b, every: b - a, col: BLUE, hop: 0, n: 0, ...o }])
}
const pt = (v: number, t0?: number) => ({ v, tex: groupNum(v), col: BLUE, t0 })

// ── a number written digit by digit, to be rounded ───────────────────────

/** Digits are written a little bigger than the working, so the cut and the deciding digit read clearly. */
const BIG = 1.25
/** A digit after the cut once the kept digit has changed: it is on its way out. */
const GONE = "#55534f"

/** The digits of `raw`, the last one kept (`keep`, by its place in raw), and where the significant figures start (`first`). */
interface RSpec { p: string; raw: string; keep: number; first?: number }

/** The place value of digit i (1000, 100, 10, 1, 0.1, ...). */
function placeOf(raw: string, i: number): number {
  const ptAt = raw.indexOf("."), intLen = ptAt < 0 ? raw.length : ptAt
  return i < intLen ? Math.pow(10, intLen - 1 - i) : Math.pow(10, -(i - intLen))
}
/** raw rounded to the place of digit `keep`. */
export function roundTo(raw: string, keep: number): string {
  const pv = placeOf(raw, keep)
  const r = Math.round(Number(raw) / pv) * pv
  return pv >= 1 ? String(Math.round(r)) : r.toFixed(Math.round(-Math.log10(pv)))
}
/** The digit after the kept one (past the point). */
const nextOf = (R: RSpec) => (R.raw[R.keep + 1] === "." ? R.keep + 2 : R.keep + 1)
/** The id of digit i at a stage: a kept digit that changed, or a digit that became 0, is a new piece (it fades in). */
function idOf(R: RSpec, i: number, stage: number): string {
  const out = roundTo(R.raw, R.keep)
  if (i <= R.keep) return stage >= 3 && out[i] !== R.raw[i] ? `${R.p}${i}u` : `${R.p}${i}`
  return stage >= 4 ? `${R.p}${i}z` : `${R.p}${i}`
}
/** The digits' ids that can be tapped. */
const digitIds = (R: RSpec) => R.raw.split("").map((ch, i) => (ch === "." ? null : `${R.p}${i}`)).filter((x): x is string => !!x)

/**
 * The number, at a stage of rounding: 0 written; 1 cut (the digits after it
 * go grey); 2 the digit after the cut lit; 3 the kept digit goes up (or
 * stays); 4 the digits after the cut become 0, or go after the point.
 */
function roundRow(R: RSpec, stage: number, o: { pulse?: number[] } = {}): ENode {
  const out = roundTo(R.raw, R.keep)
  const shown = stage >= 4 ? out : stage >= 3 ? out.slice(0, R.keep + 1) + R.raw.slice(R.keep + 1) : R.raw
  const ptAt = shown.indexOf("."), intLen = ptAt < 0 ? shown.length : ptAt
  const nx = nextOf(R)
  const items: ENode[] = []
  for (let i = 0; i < shown.length; i++) {
    const ch = shown[i]
    // a gap between groups of three, as on the papers
    const fromPt = i - ptAt
    if (i > 0 && ch !== "." && ((i < intLen && intLen >= 5 && (intLen - i) % 3 === 0) || (ptAt >= 0 && i > ptAt + 1 && shown.length - ptAt - 1 >= 5 && (fromPt - 1) % 3 === 0))) items.push(atom(`${R.p}g${i}`, "\\phantom{0}", { scale: 0.32 * BIG }))
    const going = stage >= 3 ? GONE : QUIET
    if (ch === ".") { items.push(atom(`${R.p}pt`, ".", { col: i < (R.first ?? 0) ? QUIET : stage >= 1 && i > R.keep && stage < 4 ? going : CHALK, scale: BIG })); continue }
    let col = CHALK
    if (R.first !== undefined && i < R.first) col = QUIET
    else if (i > R.keep && stage >= 1 && stage < 4) col = i === nx && stage === 2 ? YELLOW : going
    items.push(atom(idOf(R, i, stage), ch, { col, pulse: o.pulse?.includes(i), scale: BIG }))
  }
  return row(items, 0.02)
}
/** The cut after the kept digit (it follows the digit when that changes). */
const cutOn = (S: Scene, R: RSpec, stage: number, t0 = S.time) => { S.cut = { after: idOf(R, R.keep, stage), t0, col: YELLOW } }
/** The kept significant figures boxed in blue. */
function keepBox(S: Scene, R: RSpec, stage: number, t0 = S.time) {
  const ids: string[] = []
  for (let i = R.first ?? 0; i <= R.keep; i++) if (R.raw[i] !== ".") ids.push(idOf(R, i, stage))
  S.boxes = [{ ids, col: BLUE, t0 }]
}
/** Set a stage: the row redraws from S.vals.st; the cut (and box) come with stage 1. */
function stageTo(S: Scene, R: RSpec, st: number, o: { box?: boolean } = {}) {
  const was = S.vals.st ?? 0
  S.vals.st = st
  if (st >= 1) { cutOn(S, R, st, was >= 1 ? -99 : S.time); if (o.box) keepBox(S, R, st, was >= 1 ? -99 : S.time) }
}

/** The number on its own at a stage, ready for a phrase. */
function digitBoard(R: RSpec, st: number, o: { box?: boolean; keys?: boolean } = {}) {
  return (S: Scene) => {
    resetBeat(S)
    room(S, !!o.keys, o.keys ? 2.4 : 0)
    S.vals.st = st
    if (st >= 1) { cutOn(S, R, st, -99); if (o.box) keepBox(S, R, st, -99) }
    S.eqFn = S2 => roundRow(R, S2.vals.st ?? 0)
  }
}

/** Tap one digit of the number. A right tap is lit; `then` follows (the cut). */
function tapDigit(id: string, text: string, R: RSpec, o: { right: number; stage?: number; notes?: (i: number) => string | undefined; then?: (S: Scene) => void; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      digitBoard(R, o.stage ?? 0)(S)
      S.atomTaps = digitIds(R)
      S.atomWant = [`${R.p}${o.right}`]
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("tapped")) return
        const i = Number(aid.slice(R.p.length))
        if (i !== o.right) { say(S2, o.notes?.(i) ?? "Not that digit. Look again.", "wrong", 4.6); return }
        S2.got.add("tapped")
        S2.atomTaps = null
        S2.flashGood = 1
        S2.touched = "eq"
        S2.note = null
        o.then?.(S2)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3000,
  }
}

/** The usual notes for a digit tapped in the wrong place, by place name. */
const PLACE = ["units", "tens", "hundreds", "thousands", "ten thousands", "hundred thousands", "millions", "ten millions", "hundred millions"]
function placeNote(R: RSpec) {
  return (i: number) => {
    const ptAt = R.raw.indexOf("."), intLen = ptAt < 0 ? R.raw.length : ptAt
    if (i > intLen) return "That digit is after the point. Look before it."
    const k = intLen - 1 - i
    return `That's the ${PLACE[k]} digit.`
  }
}

/** Steps of Show me how for rounding a number already cut: the next digit, what it does, and the zeros. Never the answer. */
function roundWalk(R: RSpec, cutSay: string, o: { box?: boolean } = {}): Walk {
  const nx = R.raw[nextOf(R)], kd = R.raw[R.keep]
  const up = Number(nx) >= 5
  const ptAt = R.raw.indexOf(".")
  const after = R.raw.split("").map((ch, i) => (i > R.keep && ch !== "." ? i : -1)).filter(i => i >= 0)
  const beforePt = after.filter(i => ptAt < 0 || i < ptAt), afterPt = after.filter(i => ptAt >= 0 && i > ptAt)
  const steps: Walk = [
    { say: cutSay, show: S => { stageTo(S, R, 1, o); S.eqLit = [idOf(R, R.keep, 1)] } },
    { say: `The digit after the cut is $${nx}$.`, show: S => { stageTo(S, R, 2, o); S.eqLit = [`${R.p}${nextOf(R)}`] } },
    { say: up ? `$${nx}$ is $5$ or more, so the $${kd}$ goes up by one.` : `$${nx}$ is less than $5$, so the $${kd}$ stays.`, show: S => { stageTo(S, R, 3, o); S.eqLit = [idOf(R, R.keep, 3)] } },
  ]
  if (beforePt.length) steps.push({ say: afterPt.length ? "Each digit after the cut, before the point, becomes $0$." : "Each digit after the cut becomes $0$.", show: S => { S.eqLit = beforePt.map(i => idOf(R, i, 3)) } })
  if (afterPt.length) steps.push({ say: "The digits after the point just go.", show: S => { S.eqLit = afterPt.map(i => idOf(R, i, 3)) } })
  return steps
}

/** Type the rounded number, the working (the cut number) kept above. */
function roundAsk(id: string, text: string, R: RSpec, o: { stage?: number; box?: boolean; walk: Walk; slips?: { v: string; say: string }[] }): Beat {
  const out = roundTo(R.raw, R.keep)
  return ask(id, text, S => { digitBoard(R, o.stage ?? 0, { box: o.box, keys: true })(S) }, {
    answer: Number(out),
    typed: out,
    dec: out.includes("."),
    max: Math.max(6, out.length + 1),
    form: (S, box) => row([roundRow(R, S.vals.st ?? 0), op(`${R.p}to`, "\\to"), box]),
    slips: o.slips,
    walk: o.walk,
    then: S => { stageTo(S, R, 4, { box: o.box }); S.eqLit = [] },
  })
}

// ── 1. Nearest ten ───────────────────────────────────────────────────────

/** Tap the end of the line the number is nearer to. */
function tapEnd(id: string, text: string, board0: (S: Scene) => void, o: { right: number; other: number; wrongNote: string; then?: (S: Scene) => void; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const l = S.hops?.lines[0]
      if (l) l.tap = true
      S.lineWant = { line: "n", v: o.right }
      S.onLineTap = (S2, _ln, v) => {
        if (S2.got.has("tapped")) return
        const span = Math.abs(o.right - o.other)
        if (Math.abs(v - o.right) <= span * 0.15) {
          S2.got.add("tapped")
          const L2 = S2.hops?.lines[0]
          if (L2) { L2.tap = false; L2.marks = [o.right] }
          S2.flashGood = 1
          S2.touched = "hops"
          S2.note = null
          o.then?.(S2)
        } else if (Math.abs(v - o.other) <= span * 0.15) say(S2, o.wrongNote, "wrong", 4.6)
        else say(S2, `Tap $${groupNum(o.right < o.other ? o.right : o.other)}$ or $${groupNum(o.right < o.other ? o.other : o.right)}$.`, "wrong", 3.6)
      }
      look(S)
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3000,
  }
}

const NEAREST: Beat[] = [
  watch("rn-intro", "Rounding swaps a number for a simpler one that is close to it.", S => { alone(S); line(S, 30, 40, { pts: [pt(37, S.time + 0.6)] }) }, 3.8),
  tapEnd("rn-37", "$37$ is between $30$ and $40$. Tap the one it is nearer to.", S => { alone(S); line(S, 30, 40, { pts: [pt(37)] }) }, {
    right: 40, other: 30, wrongNote: "Count the steps from $37$ to each of them.",
  }),
  watch("rn-3", "From $37$ up to $40$ is $3$ steps.", S => { alone(S); line(S, 30, 40, { pts: [pt(37)], runs: [{ from: 37, hop: 1, n: 3, nD: 0, col: BLUE }] }) }, 3.6),
  watch("rn-7", "From $37$ back to $30$ is $7$ steps.", S => { alone(S); line(S, 30, 40, { pts: [pt(37)], runs: [{ from: 37, hop: 1, n: 3, nD: 3, col: BLUE }, { from: 37, hop: -1, n: 7, nD: 0, col: PINK }] }) }, 5.4),
  watch("rn-40", "$40$ is nearer. So $37$ to the nearest ten is $40$.", S => { alone(S); line(S, 30, 40, { pts: [pt(37)], marks: [40], runs: [{ from: 37, hop: 1, n: 3, nD: 3, col: BLUE }] }) }, 3.8),
  tapEnd("rn-32", "Now $32$. Tap the ten it is nearer to.", S => { alone(S); line(S, 30, 40, { pts: [pt(32)] }) }, {
    right: 30, other: 40, wrongNote: "From $32$, which ten takes fewer steps?",
    then: S => { const l = S.hops?.lines[0]; if (l) l.runs = [{ from: 32, hop: -1, n: 2, nD: 0, col: PINK }] },
  }),
  {
    id: "rn-35",
    say: "What about $35$? It is $5$ steps from each.",
    enter: S => {
      alone(S)
      line(S, 30, 40, { pts: [pt(35)], runs: [{ from: 35, hop: 1, n: 5, nD: 0, col: BLUE }, { from: 35, hop: -1, n: 0, nD: 0, col: PINK }] })
      later(S, 3.4, S2 => { const l = S2.hops?.lines[0]; if (l) l.runs[1].n = 5 })
      look(S)
    },
    cta: "", ctaAfter: 6.8,
  },
  watch("rn-up", "When a number is exactly halfway, it rounds up. So $35$ rounds to $40$.", S => { alone(S); line(S, 30, 40, { pts: [pt(35)], marks: [40], runs: [{ from: 35, hop: 1, n: 5, nD: 5, col: BLUE }] }) }, 4.2),
  tapEnd("rn-5764", "Now round $5764$ to the nearest thousand. Tap the thousand it is nearer to.", S => { alone(S); line(S, 5000, 6000, { tick: 100, nums: [5000, 6000], pts: [pt(5764)] }) }, {
    right: 6000, other: 5000, wrongNote: "Halfway is $5500$. Is $5764$ before it or past it?",
  }),
  watch("rn-half", "Halfway is $5500$. $5764$ is past it, so it rounds up to $6000$.", S => { alone(S); line(S, 5000, 6000, { tick: 100, nums: [5000, 5500, 6000], marks: [6000], pts: [pt(5764)] }) }, 4.4),
]

// ── 2. Rounding with the digits ──────────────────────────────────────────

const R1: RSpec = { p: "a", raw: "5764", keep: 0 }
const R2: RSpec = { p: "b", raw: "4382", keep: 1 }
const R3: RSpec = { p: "c", raw: "2649", keep: 2 }

const DIGITS: Beat[] = [
  watch("rd-intro", "There is a quicker way that uses the digits.", S => { digitBoard(R1, 0)(S); look(S, ["eq"]) }, 3.2),
  tapDigit("rd-tap", "We want the nearest thousand. Tap the thousands digit.", R1, { right: 0, notes: placeNote(R1), then: S => { stageTo(S, R1, 1) } }),
  watch("rd-cut", "We cut the number just after it. The digits after the cut will go.", S => { digitBoard(R1, 1)(S); look(S, ["eq"]) }, 3.8),
  watch("rd-next", "The digit just after the cut decides.", S => { digitBoard(R1, 2)(S); S.eqLit = ["a1"]; look(S, ["eq"]) }, 3.2),
  watch("rd-up", "If it is $5$ or more, the digit before the cut goes up by one.", S => { digitBoard(R1, 2)(S); S.eqLit = ["a0"]; look(S, ["eq"]) }, 3.8),
  watch("rd-stay", "If it is less than $5$, the digit before the cut stays the same.", S => { digitBoard(R1, 2)(S); S.eqLit = ["a0"]; look(S, ["eq"]) }, 3.8),
  pickBeat("rd-7", "Here it is $7$. What happens to the $5$?", S => { digitBoard(R1, 2)(S) }, {
    options: ["It goes up to $6$", "It stays $5$"],
    answer: 0,
    notes: { 1: "$7$ is $5$ or more, so the digit before the cut goes up." },
    then: S => { stageTo(S, R1, 3) },
  }),
  {
    id: "rd-zeros",
    say: "Each digit after the cut becomes $0$. That keeps the number the right size.",
    enter: S => {
      digitBoard(R1, 3)(S)
      later(S, 1.4, S2 => { stageTo(S2, R1, 4) })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.4,
  },
  watch("rd-same", "It is $6000$, the same as on the number line.", S => {
    digitBoard(R1, 4)(S)
    line(S, 5000, 6000, { tick: 100, nums: [5000, 6000], marks: [6000], pts: [pt(5764)] })
    room(S, false, 2.4)
    look(S, ["eq"])
  }, 3.6),
  roundAsk("rd-4382", "Round $4382$ to the nearest hundred.", R2, {
    walk: roundWalk(R2, "The hundreds digit is $3$. Cut just after it."),
    slips: [
      { v: "4300", say: "The digit after the cut is $8$, which is $5$ or more. The $3$ goes up." },
      { v: "4380", say: "That's the nearest ten. We want the nearest hundred." },
      { v: "44", say: "Keep the zeros. They keep the number the right size." },
    ],
  }),
  roundAsk("rd-2649", "Round $2649$ to the nearest ten.", R3, {
    walk: roundWalk(R3, "The tens digit is $4$. Cut just after it."),
    slips: [
      { v: "2640", say: "The digit after the cut is $9$. Does the $4$ go up?" },
      { v: "2600", say: "That's the nearest hundred. We want the nearest ten." },
      { v: "265", say: "Keep the zero. It keeps the number the right size." },
    ],
  }),
]

// ── exam questions on places ─────────────────────────────────────────────

const X1: RSpec = { p: "d", raw: "35687", keep: 3 }
const X2: RSpec = { p: "e", raw: "3456.789", keep: 1 }
const X3: RSpec = { p: "f", raw: "64785491", keep: 1 }
const Q_S22 = "(b) The crowd at a sports event is exactly $35\\,687$. Write this number correct to the nearest ten."
const Q_W20 = "(a) Write the number $3456.789$ correct to the nearest $100$."
const Q_S21 = "(a) Write $64\\,785\\,491$ correct to the nearest million."
const Q_W25 = "Petra thinks of a number. The number is a multiple of $7$. Petra says: When I write my number correct to the nearest ten it is $30$. Find the number that Petra thinks of."

/** Petra's line: 20 to 40, with the stretch that rounds to 30 and the multiples of 7. */
function petra(S: Scene, o: { band?: boolean; sevens?: boolean; now?: boolean } = {}) {
  const t = o.now ? S.time + 0.4 : undefined
  line(S, 20, 40, { every: 10, nums: [20, 25, 30, 35, 40], band: o.band ? { from: 25, to: 35, col: BLUE, t0: o.now && !o.sevens ? S.time + 0.4 : -99, open: true } : null, pts: o.sevens ? [21, 28, 35].map((v, i) => ({ v, tex: String(v), col: YELLOW, t0: t === undefined ? undefined : t + i * 0.9 })) : [] })
}

const PLACES: Beat[] = [
  ...inQuestion(Q_S22, [
    qIntro("x1-intro", digitBoard(X1, 0)),
    tapDigit("x1-tap", "Which digit is in the tens place? Tap it.", X1, { right: 3, notes: placeNote(X1), then: S => { stageTo(S, X1, 1) } }),
    roundAsk("x1-ask", "So what is $35\\,687$ to the nearest ten?", X1, {
      stage: 1,
      walk: roundWalk(X1, "The tens digit is $8$. The cut is just after it."),
      slips: [
        { v: "35680", say: "The digit after the cut is $7$, which is $5$ or more. The $8$ goes up." },
        { v: "35700", say: "That's the nearest hundred. We want the nearest ten." },
        { v: "3569", say: "Keep the zero at the end. It keeps the number the right size." },
      ],
    }),
  ]),
  ...inQuestion(Q_W20, [
    qIntro("x2-intro", digitBoard(X2, 0)),
    tapDigit("x2-tap", "Tap the hundreds digit.", X2, { right: 1, notes: placeNote(X2), then: S => { stageTo(S, X2, 1) } }),
    {
      id: "x2-five",
      say: "The digit after the cut is $5$. A $5$ rounds up too.",
      enter: S => {
        digitBoard(X2, 2)(S)
        S.eqLit = ["e2"]
        later(S, 2.2, S2 => { stageTo(S2, X2, 3); S2.eqLit = ["e1u"] })
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 4.6,
    },
    roundAsk("x2-ask", "So what is $3456.789$ to the nearest $100$?", X2, {
      stage: 3,
      walk: roundWalk(X2, "The hundreds digit is $4$. The cut is just after it."),
      slips: [
        { v: "3400", say: "The digit after the cut is $5$, and $5$ rounds up." },
        { v: "3460", say: "That's the nearest ten. We want the nearest hundred." },
        { v: "35", say: "Keep the zeros before the point. They keep the number the right size." },
      ],
    }),
  ]),
  ...inQuestion(Q_S21, [
    qIntro("x3-intro", digitBoard(X3, 0)),
    tapDigit("x3-tap", "Which digit is in the millions place? Tap it.", X3, { right: 1, notes: placeNote(X3), then: S => { stageTo(S, X3, 1) } }),
    roundAsk("x3-ask", "So what is $64\\,785\\,491$ to the nearest million?", X3, {
      stage: 1,
      walk: roundWalk(X3, "The millions digit is $4$. The cut is just after it."),
      slips: [
        { v: "64000000", say: "The digit after the cut is $7$, so the $4$ goes up." },
        { v: "65", say: "Write the zeros too. $65$ is much smaller than $64\\,785\\,491$." },
        { v: "64800000", say: "That's to the nearest hundred thousand. Cut after the millions digit." },
      ],
    }),
  ]),
  ...inQuestion(Q_W25, [
    qIntro("x4-intro", S => { alone(S); petra(S) }),
    watch("x4-band", "Which numbers round to $30$? Every number from $25$ up to just under $35$.", S => { alone(S); petra(S, { band: true, now: true }) }, 4.8),
    watch("x4-sevens", "The multiples of $7$ near here are $21$, $28$ and $35$.", S => { alone(S); petra(S, { band: true, sevens: true, now: true }) }, 4.6),
    ask("x4-ask", "Which one is Petra's number?", S => { alone(S); room(S, true, 2.4); petra(S, { band: true, sevens: true }) }, {
      answer: 28,
      lead: "\\text{Petra's number}",
      slips: [
        { v: "35", say: "$35$ is exactly halfway, so it rounds up to $40$." },
        { v: "21", say: "$21$ rounds to $20$, not $30$." },
        { v: "30", say: "$30$ is not a multiple of $7$." },
      ],
      walk: [
        { say: "These numbers round to $30$.", show: S => { const l = S.hops?.lines[0]; if (l?.band) l.band.t0 = S.time } },
        { say: "$21$ sits before the lit part. It rounds to $20$.", show: S => { const l = S.hops?.lines[0]; if (l) l.pts = l.pts.map(p => ({ ...p, col: p.v === 21 ? PINK : YELLOW })) } },
        { say: "$35$ is halfway, so it rounds up to $40$.", show: S => { const l = S.hops?.lines[0]; if (l) l.pts = l.pts.map(p => ({ ...p, col: p.v === 21 || p.v === 35 ? PINK : YELLOW })) } },
      ],
      then: S => { const l = S.hops?.lines[0]; if (l) { l.marks = [28]; l.pts = l.pts.filter(p => p.v === 28) } },
    }),
  ]),
]

// ── 3. Significant figures ───────────────────────────────────────────────

const G0: RSpec = { p: "g", raw: "0.0372", keep: 4, first: 3 }
const G1: RSpec = { p: "h", raw: "4819", keep: 1, first: 0 }

/** Light each figure in turn, counted from the first significant one. */
function countFigs(S: Scene, R: RSpec, n: number, t0 = 0.6, gap = 1.1) {
  const figs: number[] = []
  for (let i = R.first ?? 0; figs.length < n && i < R.raw.length; i++) if (R.raw[i] !== ".") figs.push(i)
  figs.forEach((i, k) => later(S, t0 + k * gap, S2 => { S2.eqLit = [`${R.p}${i}`] }))
  later(S, t0 + figs.length * gap, S2 => { S2.eqLit = [] })
}

const SIGFIG: Beat[] = [
  watch("sg-intro", "Very big and very small numbers are often rounded to *significant figures*.", S => { digitBoard({ ...G0, first: undefined }, 0)(S); look(S, ["eq"]) }, 4.2),
  tapDigit("sg-first", "The first significant figure is the first digit that is not $0$. Tap it.", { ...G0, first: undefined }, {
    right: 3,
    notes: i => (G0.raw[i] === "0" ? "That's a $0$. Zeros at the front don't count." : "That's not the first one. Look further left."),
  }),
  watch("sg-zeros", "The zeros at the front only hold the places. They are not significant.", S => { digitBoard(G0, 0)(S); S.eqLit = ["g0", "g2"]; look(S, ["eq"]) }, 4.2),
  {
    id: "sg-count",
    say: "Count the figures from the first one: $3$, then $7$, then $2$.",
    enter: S => { digitBoard(G0, 0)(S); countFigs(S, G0, 3); look(S, ["eq"]) },
    cta: "", ctaAfter: 4.8,
  },
  {
    id: "sg-two",
    say: "For $2$ significant figures, keep two of them and cut after the second.",
    enter: S => { digitBoard(G0, 0)(S); later(S, 1.2, S2 => { stageTo(S2, G0, 1, { box: true }) }); look(S, ["eq"]) },
    cta: "", ctaAfter: 4.4,
  },
  roundAsk("sg-ask", "So what is $0.0372$ to $2$ significant figures?", G0, {
    stage: 1, box: true,
    walk: [
      { say: "The digit after the cut is $2$.", show: S => { stageTo(S, G0, 2, { box: true }); S.eqLit = ["g5"] } },
      { say: "$2$ is less than $5$, so the $7$ stays.", show: S => { stageTo(S, G0, 3, { box: true }); S.eqLit = ["g4"] } },
      { say: "The digit after the cut is after the point, so it just goes.", show: S => { S.eqLit = ["g5"] } },
    ],
    slips: [
      { v: "0.038", say: "The digit after the cut is $2$, which is less than $5$. The $7$ stays." },
      { v: "0.04", say: "That's $1$ significant figure. Keep two." },
      { v: "37", say: "Keep the zeros in front. They hold the places." },
    ],
  }),
  watch("sg-whole", "In a whole number like $4819$, the first digit is the first significant figure.", S => { digitBoard(G1, 0)(S); S.eqLit = ["h0"]; look(S, ["eq"]) }, 4.2),
  roundAsk("sg-4819", "Round $4819$ to $2$ significant figures.", G1, {
    box: true,
    walk: [
      { say: "Count two figures: $4$ and $8$. Cut after the $8$.", show: S => { stageTo(S, G1, 1, { box: true }) } },
      ...roundWalk(G1, "").slice(1),
    ],
    slips: [
      { v: "48", say: "Keep the zeros. They keep the number the right size." },
      { v: "4820", say: "That's $3$ significant figures. Keep two." },
      { v: "4900", say: "The digit after the cut is $1$, which is less than $5$. The $8$ stays." },
    ],
  }),
]

// ── exam questions on significant figures ────────────────────────────────

const Y1: RSpec = { p: "i", raw: "237400", keep: 1, first: 0 }
const Y2: RSpec = { p: "j", raw: "0.00203561", keep: 6, first: 4 }
const Y3: RSpec = { p: "k", raw: "30682", keep: 2, first: 0 }
const Y4: RSpec = { p: "l", raw: "357.864", keep: 1, first: 0 }
const Y5: RSpec = { p: "m", raw: "405917628", keep: 2, first: 0 }
const Q_W14 = "(b) Write $237\\,400$ correct to two significant figures."
const Q_S22b = "(a) Write $0.002\\,035\\,61$ correct to $3$ significant figures."
const Q_W15 = "(a) Write $30\\,682$ correct to three significant figures."
const Q_W16 = "(a) Write the number $357.864$ correct to $2$ significant figures."
const Q_S14 = "(a) Write $405\\,917\\,628$ correct to three significant figures."

/** Show me how for significant figures: count from the first, cut, then the usual rounding steps. */
const sfWalk = (R: RSpec, count: string): Walk => [
  { say: count, show: S => { stageTo(S, R, 1, { box: true }) } },
  ...roundWalk(R, "", { box: true }).slice(1),
]

const SIGEXAM: Beat[] = [
  ...inQuestion(Q_W14, [
    qIntro("y1-intro", digitBoard(Y1, 0)),
    roundAsk("y1-ask", "Count two figures from the first, and cut. What is $237\\,400$ to $2$ significant figures?", Y1, {
      box: true,
      walk: sfWalk(Y1, "The first two figures are $2$ and $3$. Cut after the $3$."),
      slips: [
        { v: "230000", say: "The digit after the cut is $7$, so the $3$ goes up." },
        { v: "24", say: "Keep the zeros. $24$ is much smaller than $237\\,400$." },
        { v: "237000", say: "That's $3$ significant figures. Keep two." },
      ],
    }),
  ]),
  ...inQuestion(Q_S22b, [
    qIntro("y2-intro", digitBoard({ ...Y2, first: undefined }, 0)),
    tapDigit("y2-tap", "Tap the first significant figure.", { ...Y2, first: undefined }, {
      right: 4,
      notes: i => (Y2.raw[i] === "0" ? "That's a $0$ at the front. It only holds a place." : "That's not the first one. Look further left."),
    }),
    {
      id: "y2-mid",
      say: "The $0$ after the $2$ is between other digits, so it counts. The first three are $2$, $0$ and $3$.",
      enter: S => { digitBoard(Y2, 0)(S); S.eqLit = ["j5"]; later(S, 2.4, S2 => { S2.eqLit = []; stageTo(S2, Y2, 1, { box: true }) }); look(S, ["eq"]) },
      cta: "", ctaAfter: 5.2,
    },
    roundAsk("y2-ask", "So what is $0.002\\,035\\,61$ to $3$ significant figures?", Y2, {
      stage: 1, box: true,
      walk: roundWalk(Y2, "The cut is after the $3$, the third figure.", { box: true }),
      slips: [
        { v: "0.00203", say: "The digit after the cut is $5$, and $5$ rounds up." },
        { v: "0.0020", say: "That's $2$ significant figures. Keep three." },
        { v: "0.002", say: "That's $1$ significant figure. Keep three." },
      ],
    }),
  ]),
  ...inQuestion(Q_W15, [
    qIntro("y3-intro", digitBoard(Y3, 0)),
    roundAsk("y3-ask", "A $0$ between other digits counts. What is $30\\,682$ to $3$ significant figures?", Y3, {
      box: true,
      walk: sfWalk(Y3, "The first three figures are $3$, $0$ and $6$. Cut after the $6$."),
      slips: [
        { v: "30600", say: "The digit after the cut is $8$, so the $6$ goes up." },
        { v: "307", say: "Keep the zeros. $307$ is much smaller than $30\\,682$." },
        { v: "31000", say: "That's $2$ significant figures. The $0$ in the middle counts too." },
        { v: "30680", say: "That's $4$ significant figures. Keep three." },
      ],
    }),
  ]),
  ...inQuestion(Q_W16, [
    qIntro("y4-intro", digitBoard(Y4, 0)),
    roundAsk("y4-ask", "What is $357.864$ to $2$ significant figures?", Y4, {
      box: true,
      walk: sfWalk(Y4, "The first two figures are $3$ and $5$. Cut after the $5$."),
      slips: [
        { v: "350", say: "The digit after the cut is $7$, so the $5$ goes up." },
        { v: "36", say: "Keep the zero before the point. $36$ is much smaller than $357.864$." },
        { v: "357", say: "That's $3$ significant figures. Keep two." },
      ],
    }),
  ]),
  ...inQuestion(Q_S14, [
    qIntro("y5-intro", digitBoard(Y5, 0)),
    roundAsk("y5-ask", "What is $405\\,917\\,628$ to $3$ significant figures?", Y5, {
      box: true,
      walk: sfWalk(Y5, "The first three figures are $4$, $0$ and $5$. Cut after the $5$."),
      slips: [
        { v: "405000000", say: "The digit after the cut is $9$, so the $5$ goes up." },
        { v: "406", say: "Keep the zeros. They keep the number the right size." },
        { v: "410000000", say: "That's $2$ significant figures. The $0$ in the middle counts too." },
      ],
    }),
  ]),
]

// ── 4. Estimating ────────────────────────────────────────────────────────

/** Round several numbers at once: a box for each, each judged on its own. */
function roundBoxes(id: string, text: string, board0: (S: Scene) => void, o: { vals: number[]; names: string[]; form: (S: Scene) => ENode; above?: (S: Scene) => ENode; walk: Walk; then?: (S: Scene) => void }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      startInput(S, {
        kind: "multi", boxes: o.vals.map(() => ""), boxDec: o.vals.map(() => true), answer: 0, typed: o.vals.join("\n"),
        check: (_S2, inp) => {
          const k = inp.boxes.findIndex((b, i) => Math.abs(Number(b) - o.vals[i]) > 1e-9)
          if (k < 0) return { v: "right" }
          return { v: "wrong", say: `Check $${o.names[k]}$. Keep its first figure, then cut.` }
        },
        onRight: S2 => o.then?.(S2),
      })
      S.eqFn = S2 => (o.above && !tightAbove(S2) ? stack("work", o.above(S2), o.form(S2)) : o.form(S2))
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 3200,
    walk: o.walk,
  }
}
const ap = (id: string) => op(id, "\\approx")
const x = (id: string) => op(id, "\\times")
const n = (id: string, t: string | number, col?: string, pulse?: boolean) => atom(id, String(t), { col, pulse })
/** A walk step that lights one number of the working and says how it rounds (never what it becomes). */
const rStep = (id: string, num: string, first: string, next: string): Walk[number] => ({ say: `$${num}$: its first figure is $${first}$, and the digit after it is $${next}$.`, show: lit(id) })

const Q_S16 = "By writing each number correct to $1$ significant figure, estimate the value of $\\dfrac{29.2 \\times 8.17}{0.396}$."
const Q_S25 = "Asif is making a rectangular lawn $14$ m by $19$ m. He uses grass seed to make the lawn. The grass seed costs $\\text{\\textdollar}0.34$ for $1\\text{ m}^2$. By writing each number correct to $1$ significant figure, estimate the cost of seed needed."
const Q_W22 = "By writing each number correct to $1$ significant figure, estimate the value of $\\dfrac{47.5 + 36.1}{64.9 \\div 17.7}$."
const Q_W25e = "By writing each number correct to $1$ significant figure, work out an estimate for the value of $\\dfrac{\\sqrt{102.5} \\times 8.7}{27}$."
const Q_W23 = "By writing each number correct to $1$ significant figure, estimate the value of $\\sqrt{\\dfrac{1240 \\times 3.8}{11.2}}$."

// the first example: 48.7 × 3.1
const e0 = () => row([n("o0", "48.7"), x("ox"), n("o1", "3.1")])
const e0r = () => row([n("r0", 50), x("rx"), n("r1", 3)])
// s16_11 Q7
const e1 = () => frac("of", row([n("o0", "29.2"), x("ox"), n("o1", "8.17")]), n("o2", "0.396"))
const e1r = () => frac("rf", row([n("r0", 30), x("rx"), n("r1", 8)]), n("r2", "0.4"))
// s25_13 Q7
const e2 = () => row([n("o0", 14), x("ox"), n("o1", 19), x("ox2"), n("o2", "0.34")])
// w22_12 Q9
const e3 = () => frac("of", row([n("o0", "47.5"), op("op", "+"), n("o1", "36.1")]), row([n("o2", "64.9"), op("od", "\\div"), n("o3", "17.7")]))
const e3r = () => frac("rf", row([n("r0", 50), op("rp", "+"), n("r1", 40)]), row([n("r2", 60), op("rd", "\\div"), n("r3", 20)]))
// w25_11 Q9
const e4 = () => frac("of", row([n("o0", "\\sqrt{102.5}"), x("ox"), n("o1", "8.7")]), n("o2", 27))
const e4r = () => frac("rf", row([n("r0", "\\sqrt{100}"), x("rx"), n("r1", 9)]), n("r2", 30))
// w23_12 Q10
const e5 = () => atom("o5", "\\sqrt{\\dfrac{1240 \\times 3.8}{11.2}}")

const ESTIMATE: Beat[] = [
  watch("es-intro", "To estimate, round every number to $1$ significant figure first. Then work it out.", S => { alone(S); S.eqFn = () => e0(); look(S, ["eq"]) }, 4.6),
  roundBoxes("es-round", "Round $48.7$ and $3.1$ to $1$ significant figure.", S => { alone(S); room(S, true, 2.4) }, {
    vals: [50, 3], names: ["48.7", "3.1"],
    form: S => row([e0(), ap("ap"), multiBox(S, 0), x("bx"), multiBox(S, 1)]),
    walk: [rStep("o0", "48.7", "4", "8"), rStep("o1", "3.1", "3", "1")],
  }),
  ask("es-work", "Now work out $50 \\times 3$.", S => { alone(S); room(S, true, 2.4) }, {
    answer: 150,
    above: () => row([e0(), ap("ap"), e0r()]),
    form: (_S, box) => row([n("s0", 50), x("sx"), n("s1", 3), op("eq", "="), box]),
    walk: [{ say: "$5 \\times 3 = 15$, and $50$ is ten times $5$.", show: lit("s0") }],
  }),
  watch("es-close", "So $48.7 \\times 3.1$ is about $150$. Worked out in full, it is $150.97$.", S => { alone(S); S.eqFn = () => row([e0(), ap("ap"), n("res", 150, BLUE)]); look(S, ["eq"]) }, 4.6),

  ...inQuestion(Q_S16, [
    qIntro("e1-intro", S => { alone(S); S.eqFn = () => e1() }),
    roundBoxes("e1-round", "Round each number to $1$ significant figure.", S => { alone(S); room(S, true, 3.2) }, {
      vals: [30, 8, 0.4], names: ["29.2", "8.17", "0.396"],
      form: S => row([e1(), ap("ap"), frac("bf", row([multiBox(S, 0), x("bx"), multiBox(S, 1)]), multiBox(S, 2))]),
      walk: [rStep("o0", "29.2", "2", "9"), rStep("o1", "8.17", "8", "1"), { say: "$0.396$: the zeros at the front don't count. Its first figure is $3$, and the next digit is $9$.", show: lit("o2") }],
    }),
    ask("e1-top", "Work out the top, $30 \\times 8$.", S => { alone(S); room(S, true, 3.2) }, {
      answer: 240,
      above: () => row([e1(), ap("ap"), e1r()]),
      form: (_S, box) => row([n("t0", 30), x("tx"), n("t1", 8), op("eq", "="), box]),
      walk: [{ say: "$3 \\times 8 = 24$, and $30$ is ten times $3$.", show: lit("t0", "t1") }],
    }),
    ask("e1-div", "Now work out $240 \\div 0.4$.", S => { alone(S); room(S, true, 3.2) }, {
      answer: 600,
      above: () => row([e1(), ap("ap"), frac("rf", n("t", 240), n("r2", "0.4"))]),
      form: (_S, box) => row([frac("df", n("dt", 240), n("db", "0.4")), op("eq", "="), box]),
      slips: [{ v: "96", say: "That's $240 \\times 0.4$. We are dividing by $0.4$." }, { v: "60", say: "Check the zeros: $\\dfrac{2400}{4}$." }],
      walk: [
        { say: "Dividing is easier when the bottom is a whole number.", show: lit("db") },
        { say: "Multiply the top and the bottom by $10$. The fraction keeps its value.", tex: "\\dfrac{240}{0.4} = \\dfrac{2400}{4}", show: lit("dt", "db") },
      ],
    }),
  ]),

  ...inQuestion(Q_S25, [
    qIntro("e2-intro", S => { alone(S); S.eqFn = () => e2() }),
    roundBoxes("e2-round", "Round the two lengths and the cost to $1$ significant figure.", S => { alone(S); room(S, true, 2.4) }, {
      vals: [10, 20, 0.3], names: ["14", "19", "0.34"],
      form: S => row([e2(), ap("ap"), multiBox(S, 0), x("bx"), multiBox(S, 1), x("bx2"), multiBox(S, 2)]),
      walk: [rStep("o0", "14", "1", "4"), rStep("o1", "19", "1", "9"), rStep("o2", "0.34", "3", "4")],
    }),
    ask("e2-area", "The lawn is about $10$ m by $20$ m. What is its area?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 200,
      form: (_S, box) => row([n("a0", 10), x("ax"), n("a1", 20), op("eq", "="), box, atom("au", "\\text{ m}^2")]),
      slips: [{ v: "30", say: "That's $10 + 20$. The area is length times width." }, { v: "60", say: "That's the distance round the edge. The area is length times width." }],
      walk: [{ say: "The area of a rectangle is its length times its width.", show: lit("a0", "a1") }],
    }),
    ask("e2-cost", "Each $1\\text{ m}^2$ costs about $\\text{\\textdollar}0.3$. Estimate the cost.", S => { alone(S); room(S, true, 2.4) }, {
      answer: 60,
      above: () => row([n("a0", 10), x("ax"), n("a1", 20), op("eqa", "="), n("ar", 200), atom("au", "\\text{ m}^2")]),
      form: (_S, box) => row([n("c0", 200), x("cx"), n("c1", "0.3"), op("eq", "="), atom("cd", "\\text{\\textdollar}"), box]),
      slips: [{ v: "600", say: "Check the point: $0.3$ is $3$ tenths, so the answer is smaller than $200$." }, { v: "6", say: "$200 \\times 0.3$ is $2 \\times 3$ tens. Check the size." }],
      walk: [
        { say: "$0.3$ is $3$ tenths. Find a tenth of $200$ first.", show: lit("c1") },
        { say: "A tenth of $200$ is $20$. Now take $3$ of them.", tex: "200 \\times 0.3 = 3 \\times 20", show: lit("c0") },
      ],
    }),
  ]),

  ...inQuestion(Q_W22, [
    qIntro("e3-intro", S => { alone(S); S.eqFn = () => e3() }),
    roundBoxes("e3-round", "Round each of the four numbers to $1$ significant figure.", S => { alone(S); room(S, true, 3.2) }, {
      vals: [50, 40, 60, 20], names: ["47.5", "36.1", "64.9", "17.7"],
      form: S => row([e3(), ap("ap"), frac("bf", row([multiBox(S, 0), op("bp", "+"), multiBox(S, 1)]), row([multiBox(S, 2), op("bd", "\\div"), multiBox(S, 3)]))]),
      walk: [rStep("o0", "47.5", "4", "7"), rStep("o1", "36.1", "3", "6"), rStep("o2", "64.9", "6", "4"), rStep("o3", "17.7", "1", "7")],
    }),
    ask("e3-top", "Work out the top, $50 + 40$.", S => { alone(S); room(S, true, 3.2) }, {
      answer: 90,
      above: () => row([e3(), ap("ap"), e3r()]),
      form: (_S, box) => row([n("t0", 50), op("tp", "+"), n("t1", 40), op("eq", "="), box]),
      walk: [{ say: "$5$ tens and $4$ tens make $9$ tens.", show: lit("t0", "t1") }],
    }),
    ask("e3-bot", "Work out the bottom, $60 \\div 20$.", S => { alone(S); room(S, true, 3.2) }, {
      answer: 3,
      above: () => row([e3(), ap("ap"), e3r()]),
      form: (_S, box) => row([n("u0", 60), op("ud", "\\div"), n("u1", 20), op("eq", "="), box]),
      walk: [{ say: "How many $20$s make $60$?", show: lit("u0", "u1") }],
    }),
    ask("e3-ans", "So what is the estimate?", S => { alone(S); room(S, true, 3.2) }, {
      answer: 30,
      above: () => row([e3(), ap("ap"), frac("vf", n("v0", 90), n("v1", 3))]),
      form: (_S, box) => row([frac("wf", n("w0", 90), n("w1", 3)), op("eq", "="), box]),
      walk: [{ say: "The top is divided by the bottom.", show: lit("w0", "w1") }],
    }),
  ]),

  ...inQuestion(Q_W25e, [
    qIntro("e4-intro", S => { alone(S); S.eqFn = () => e4() }),
    roundBoxes("e4-round", "Round each number to $1$ significant figure, the one under the root too.", S => { alone(S); room(S, true, 3.2) }, {
      vals: [100, 9, 30], names: ["102.5", "8.7", "27"],
      form: S => row([e4(), ap("ap"), frac("bf", row([atom("bs", "\\surd"), multiBox(S, 0), x("bx"), multiBox(S, 1)]), multiBox(S, 2))]),
      walk: [rStep("o0", "102.5", "1", "0"), rStep("o1", "8.7", "8", "7"), rStep("o2", "27", "2", "7")],
    }),
    ask("e4-root", "What is $\\sqrt{100}$?", S => { alone(S); room(S, true, 3.2) }, {
      answer: 10,
      above: () => row([e4(), ap("ap"), e4r()]),
      form: (_S, box) => row([n("q0", "\\sqrt{100}"), op("eq", "="), box]),
      walk: [{ say: "Which number times itself makes $100$?", show: lit("q0") }],
    }),
    ask("e4-ans", "Now work out $\\frac{10 \\times 9}{30}$.", S => { alone(S); room(S, true, 3.2) }, {
      answer: 3,
      above: () => row([e4(), ap("ap"), frac("rf", row([n("r0", 10, BLUE), x("rx"), n("r1", 9)]), n("r2", 30))]),
      form: (_S, box) => row([frac("wf", row([n("w0", 10), x("wx"), n("w1", 9)]), n("w2", 30)), op("eq", "="), box]),
      slips: [{ v: "90", say: "That's only the top. Divide it by the bottom too." }],
      walk: [
        { say: "Work out the top first.", show: lit("w0", "w1") },
        { say: "Then divide it by the bottom, $30$.", show: lit("w2") },
      ],
    }),
  ]),

  ...inQuestion(Q_W23, [
    qIntro("e5-intro", S => { alone(S); S.eqFn = () => e5() }),
    roundBoxes("e5-round", "Round each number under the root to $1$ significant figure.", S => { alone(S); room(S, true, 3.2) }, {
      vals: [1000, 4, 10], names: ["1240", "3.8", "11.2"],
      form: S => row([e5(), ap("ap"), atom("bs", "\\surd"), frac("bf", row([multiBox(S, 0), x("bx"), multiBox(S, 1)]), multiBox(S, 2))]),
      walk: [
        { say: "$1240$: its first figure is $1$, and the digit after it is $2$.", show: lit("o5") },
        { say: "$3.8$: its first figure is $3$, and the digit after it is $8$.", show: lit("o5") },
        { say: "$11.2$: its first figure is $1$, and the digit after it is $1$.", show: lit("o5") },
      ],
    }),
    ask("e5-in", "Work out what is under the root first.", S => { alone(S); room(S, true, 3.2) }, {
      answer: 400,
      above: () => row([e5(), ap("ap"), atom("r5", "\\sqrt{\\dfrac{1000 \\times 4}{10}}")]),
      form: (_S, box) => row([frac("wf", row([n("w0", 1000), x("wx"), n("w1", 4)]), n("w2", 10)), op("eq", "="), box]),
      slips: [{ v: "4000", say: "That's only the top. Divide it by $10$ too." }],
      walk: [
        { say: "The top is $1000 \\times 4$.", show: lit("w0", "w1") },
        { say: "Then divide by $10$.", show: lit("w2") },
      ],
    }),
    ask("e5-root", "So what is $\\sqrt{400}$?", S => { alone(S); room(S, true, 3.2) }, {
      answer: 20,
      above: () => row([e5(), ap("ap"), atom("r6", "\\sqrt{400}")]),
      form: (_S, box) => row([n("q0", "\\sqrt{400}"), op("eq", "="), box]),
      slips: [{ v: "200", say: "$200 \\times 200$ is much more than $400$." }],
      walk: [
        { say: "$400$ is $4 \\times 100$. Both are square numbers.", show: lit("q0") },
        { say: "Which number times itself makes $4$? And $100$?", tex: "\\sqrt{4} \\times \\sqrt{100}", show: lit("q0") },
      ],
    }),
  ]),
]

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to round and estimate.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Cut after the place, or the significant figures, you want.",
          "The digit after the cut decides: $5$ or more goes up.",
          "Digits after the cut become $0$, or go after the point.",
          "Significant figures start at the first digit that is not $0$.",
          "To estimate, round every number to $1$ significant figure first.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...NEAREST, ...DIGITS, ...PLACES, ...SIGFIG, ...SIGEXAM, ...ESTIMATE, ...END]

const PARTS: [string, string][] = [
  ["rn-intro", "Rounding on a number line"],
  ["rd-intro", "Rounding with the digits"],
  ["x1-intro", "Exam questions on rounding"],
  ["sg-intro", "Significant figures"],
  ["y1-intro", "Exam questions on significant figures"],
  ["es-intro", "Estimating"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
