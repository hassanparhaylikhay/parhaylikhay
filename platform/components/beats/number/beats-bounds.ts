/**
 * Limits of accuracy (1.10), on the number board.
 *
 * Upper and lower bounds: a rope measured as 8 m to the nearest metre; the
 * student slides a point along the line and every length that rounds to 8
 * is painted, so the stretch from 7.5 to 8.5 appears under their finger;
 * they tap its ends (lower and upper bound); 8.5 itself rounds up, but
 * every length just under it rounds to 8, so 8.5 is the upper bound we
 * write; both are half a metre from 8. Finding the bounds: halve the unit,
 * take it away, add it (40 kg to the nearest 10, 7.6 s to the nearest 0.1).
 * Exam: s21_12 Q14(a), w14_12 Q9(a), s16_11 Q3(b), w19_12 Q6(b), s22_12
 * Q4(b). Adding: two planks as rods that sway in their bands; the smallest
 * total uses both lower bounds. Exam: s21_11 Q22, s21_12 Q14(b). Taking
 * away: a pole and a stick one under the other; the gap is biggest with the
 * pole long and the stick short. Exam: s24_12 Q19. Areas and perimeters: a
 * rectangle that sways between its dashed bounds. Exam: s14_12 Q14, s18_21
 * (b). Dividing: 12 km shared over the hours; fewer hours make each hour's
 * piece longer. Exam: s22_22 (b), s25_22 Q23, w17_12 Q9. Last: s25_23 Q21,
 * the length from a perimeter.
 *
 * Colours: the measured value and the stretch that rounds to it blue; the
 * lower bound pink, the upper bound yellow; a second rod pink; green only
 * when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac } from "../equation"
import { type Scene, type HopLine, type HopRun, type Probe, type Rod, type MRow, BLUE, PINK, CHALK, YELLOW, resetBeat, hops, rods, rect, mbar, later, say, over, groupNum } from "./scene"
import { type Beat, look, watch, room, ask, stack, inQuestion, qIntro, pickBeat, withSay } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

/** Working on its own. */
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
/** A picture with room kept for the keypad and a line of working. */
const keys = (S: Scene, eq = 2.4, rows?: number) => { resetBeat(S); room(S, true, eq, rows) }
const n = (v: number) => groupNum(v)
const words = (t: string) => `\\text{${t}}`

/** One number line with the measured value marked on it. */
function line(S: Scene, a: number, b: number, o: Partial<HopLine> & { at: number }) {
  const { at, ...rest } = o
  hops(S, [{ id: "n", a, b, every: (b - a) / 2, col: BLUE, hop: 0, n: 0, marks: [at], ...rest }])
}
/** The lower bound (pink) and the upper bound (yellow) written over the line. */
const ends = (lo: number | null, hi: number | null) => [
  ...(lo === null ? [] : [{ v: lo, tex: n(lo), col: PINK }]),
  ...(hi === null ? [] : [{ v: hi, tex: n(hi), col: YELLOW }]),
]
/** The stretch that rounds to the value: closed at the lower bound, open at the upper. */
const band = (lo: number, hi: number, now = false, S?: Scene) => ({ from: lo, to: hi, col: BLUE, t0: now && S ? S.time + 0.3 : -99, open: true })
/** Half a unit out from the value each way, labelled. */
const halves = (at: number, half: number, label: string): HopRun[] => [
  { from: at, hop: half, n: 1, nD: 0, col: YELLOW, label },
  { from: at, hop: -half, n: 1, nD: 0, col: PINK, label },
]

/** Tap a value on the line: right within `tol`; `other` is the wrong end. */
function tapLine(id: string, text: string, board0: (S: Scene) => void, o: { right: number; tol: number; other?: number; otherNote?: string; missNote: string; then?: (S: Scene) => void; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const l = S.hops?.lines[0]
      if (l) l.tap = true
      S.lineWant = { line: "n", v: o.right }
      S.onLineTap = (S2, _ln, v) => {
        if (S2.got.has("tapped")) return
        if (Math.abs(v - o.right) <= o.tol + 1e-9) {
          S2.got.add("tapped")
          const L2 = S2.hops?.lines[0]
          if (L2) L2.tap = false
          S2.flashGood = 1
          S2.touched = "hops"
          S2.note = null
          o.then?.(S2)
        } else if (o.other !== undefined && Math.abs(v - o.other) <= o.tol + 1e-9) say(S2, o.otherNote ?? "That's the other end.", "wrong", 4.4)
        else say(S2, o.missNote, "wrong", 4.4)
      }
      look(S)
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3000,
  }
}

// ── 1. Upper and lower bounds ────────────────────────────────────────────

const probe = (v: number, o: Partial<Probe> = {}): Probe => ({ v, lo: 7, hi: 9, step: 0.1, unit: 1, to: 8, dp: 1, seen: [], drag: false, rope: true, ...o })
/** The rope's line, 7 to 9, with 8 marked. */
function rope(S: Scene, o: Partial<HopLine> = {}) {
  line(S, 7, 9, { at: 8, tick: 0.1, every: 1, ...o })
}
const ropeProbe = (S: Scene) => S.hops?.lines[0].probe ?? null
/** Move the rope's point (not painted) from where it is to v, over `dur`. */
function slideTo(S: Scene, v: number, dur = 1.4, wait = 0.5, dp?: number) {
  const P = ropeProbe(S)
  if (!P) return
  const from = P.v
  over(S, dur, (S2, e) => { const Q = ropeProbe(S2); if (Q) { Q.v = Number((from + (v - from) * e).toFixed(4)); if (dp !== undefined && e > 0.5) Q.dp = dp } }, wait)
}
/** The student has found both ends of the stretch that rounds to 8. */
const foundEnds = (P: Probe | null) => !!P && P.seen.some(v => Math.abs(v - 7.5) < 1e-6) && P.seen.some(v => Math.abs(v - 8.4) < 1e-6)

const BOUNDS: Beat[] = [
  watch("lb-intro", "A rope is measured as $8$ m, to the nearest metre.", S => { alone(S); rope(S, { probe: probe(8, { quiet: true }) }) }, 4),
  watch("lb-real", "Its real length is probably not exactly $8$ m.", S => { alone(S); rope(S, { probe: probe(8, { quiet: true }) }) }, 3.6),
  {
    id: "lb-83",
    say: "It could be $8.3$ m. That rounds to $8$.",
    enter: S => { alone(S); rope(S, { probe: probe(8) }); slideTo(S, 8.3, 1.4, 0.6); look(S) },
    cta: "", ctaAfter: 4.2,
  },
  {
    id: "lb-76",
    say: "It could be $7.6$ m. That rounds to $8$ too.",
    enter: S => { alone(S); rope(S, { probe: probe(8.3) }); slideTo(S, 7.6, 1.6, 0.6); look(S) },
    cta: "", ctaAfter: 4.4,
  },
  {
    id: "lb-drag",
    say: "Slide the point. Find every length that rounds to $8$.",
    enter: S => {
      alone(S)
      rope(S, { probe: probe(7.6, { drag: true }) })
      S.onProbe = (S2, _l, v) => {
        const P = ropeProbe(S2)
        if (Math.abs(v - 8.5) < 1e-6 && !S2.got.has("n85")) { S2.got.add("n85"); say(S2, "$8.5$ is exactly halfway, so it rounds up to $9$.", "calm", 4.6) }
        else if (Math.abs(v - 7.4) < 1e-6 && !S2.got.has("n74")) { S2.got.add("n74"); say(S2, "$7.4$ is nearer to $7$, so it doesn't count.", "calm", 4) }
        if (foundEnds(P)) S2.got.add("found")
      }
      later(S, 16, S2 => { if (!foundEnds(ropeProbe(S2))) say(S2, "Try sliding it all the way to each end.", "calm", 5) })
      look(S)
    },
    done: S => S.got.has("found"),
    free: true, minPlay: 4,
  },
  watch("lb-band", "Every length from $7.5$ up to $8.5$ rounds to $8$.", S => { alone(S); rope(S, { nums: [7, 7.5, 8, 8.5, 9], band: band(7.5, 8.5, true, S) }) }, 4.4),
  tapLine("lb-lo", "Tap the smallest length that rounds to $8$.", S => { alone(S); rope(S, { nums: [7, 7.5, 8, 8.5, 9], band: band(7.5, 8.5) }) }, {
    right: 7.5, tol: 0.12, other: 8.5, otherNote: "That's the biggest end. We want the smallest.", missNote: "Look where the blue stretch starts.",
    then: S => { const l = S.hops?.lines[0]; if (l) l.pts = ends(7.5, null) },
  }),
  watch("lb-lower", "$7.5$ is the *lower bound*. It is the smallest the rope could be.", S => { alone(S); rope(S, { nums: [7, 8, 9], band: band(7.5, 8.5), pts: ends(7.5, null) }) }, 4.4),
  tapLine("lb-hi", "Now tap where the lengths that round to $8$ stop.", S => { alone(S); rope(S, { nums: [7, 8, 9], band: band(7.5, 8.5), pts: ends(7.5, null) }) }, {
    right: 8.5, tol: 0.12, other: 7.5, otherNote: "That's where they start. Where do they stop?", missNote: "Look where the blue stretch ends.",
    then: S => { const l = S.hops?.lines[0]; if (l) l.pts = ends(7.5, 8.5) },
  }),
  watch("lb-upper", "$8.5$ is the *upper bound*.", S => { alone(S); rope(S, { nums: [7, 8, 9], band: band(7.5, 8.5), pts: ends(7.5, 8.5) }) }, 3.6),
  {
    id: "lb-but",
    say: "But $8.5$ itself rounds up to $9$.",
    enter: S => { alone(S); rope(S, { nums: [7, 8, 9], band: band(7.5, 8.5), pts: ends(7.5, null), probe: probe(8.5) }); look(S) },
    cta: "", ctaAfter: 3.6,
  },
  {
    id: "lb-just",
    say: "Anything just under $8.5$ still rounds to $8$.",
    enter: S => {
      alone(S)
      rope(S, { nums: [7, 8, 9], band: band(7.5, 8.5), pts: ends(7.5, null), probe: probe(8.5) })
      slideTo(S, 8.49, 0.8, 0.5, 2)
      later(S, 2.8, S2 => { const P = ropeProbe(S2); if (P) { P.dp = 3; P.v = 8.499 } })
      look(S)
    },
    cta: "", ctaAfter: 5.4,
  },
  watch("lb-close", "They get as close to $8.5$ as you like. So $8.5$ is the upper bound we write.", S => { alone(S); rope(S, { nums: [7, 8, 9], band: band(7.5, 8.5), pts: ends(7.5, 8.5) }) }, 5),
  watch("lb-half", "Both bounds are half a metre from $8$.", S => { alone(S); rope(S, { nums: [7, 8, 9], band: band(7.5, 8.5), runs: halves(8, 0.5, "0.5") }) }, 4.6),
  watch("lb-why", "That's because the rope was measured to the nearest metre.", S => { alone(S); rope(S, { nums: [7, 8, 9], band: band(7.5, 8.5), runs: halves(8, 0.5, "0.5"), pts: [] }) }, 4),
]

// ── 2. Finding the bounds ────────────────────────────────────────────────

const STEPS = [
  "Find what it was rounded to.",
  "Halve it.",
  "Take the half away for the lower bound.",
  "Add the half on for the upper bound.",
]
const kg = (S: Scene, o: Partial<HopLine> = {}) => line(S, 30, 50, { at: 40, every: 10, tick: 1, ...o })
const sec = (S: Scene, o: Partial<HopLine> = {}) => line(S, 7.5, 7.7, { at: 7.6, every: 0.1, tick: 0.01, ...o })

const FINDING: Beat[] = [
  {
    id: "st-intro",
    say: "Here is how to find the bounds of any measurement.",
    enter: S => { alone(S); S.card = { numbered: true, lit: null, lines: STEPS }; look(S) },
    cta: "", ctaAfter: 6,
  },
  watch("st-kg", "A suitcase has a mass of $40$ kg, to the nearest $10$ kg.", S => { keys(S); kg(S) }, 4),
  ask("st-half", "It was rounded to the nearest $10$ kg. What is half of $10$?", S => { keys(S); kg(S) }, {
    calc: true, answer: 5, lead: "10 \\div 2",
    walk: [
      { say: "Halving shares $10$ into two equal parts.", show: S => { const l = S.hops?.lines[0]; if (l) l.runs = [{ from: 30, hop: 5, n: 2, nD: 0, col: YELLOW }] } },
      { say: "Count the steps in one of them.", show: S => { const l = S.hops?.lines[0]; if (l) l.runs = [{ from: 30, hop: 1, n: 5, nD: 0, col: YELLOW }] } },
    ],
    then: S => { const l = S.hops?.lines[0]; if (l) l.runs = halves(40, 5, "5") },
  }),
  ask("st-lo", "So what is the lower bound?", S => { keys(S); kg(S, { runs: halves(40, 5, "5") }) }, {
    answer: 35, lead: words("Lower bound"),
    slips: [
      { v: "30", say: "That's a whole $10$ below. Take away only half of $10$." },
      { v: "45", say: "That's the upper bound. The lower bound is the smaller one." },
      { v: "39.5", say: "That takes away half of $1$. It was rounded to the nearest $10$." },
    ],
    walk: [
      { say: "The lower bound is below $40$.", show: S => { const l = S.hops?.lines[0]; if (l) l.runs = [halves(40, 5, "5")[1]] } },
      { say: "It is $5$ below $40$.", show: S => { const l = S.hops?.lines[0]; if (l) l.runs = [{ from: 40, hop: -1, n: 5, nD: 0, col: PINK }] } },
    ],
    then: S => { const l = S.hops?.lines[0]; if (l) l.pts = ends(35, null) },
  }),
  ask("st-hi", "Now, what is the upper bound?", S => { keys(S); kg(S, { runs: halves(40, 5, "5"), pts: ends(35, null) }) }, {
    answer: 45, lead: words("Upper bound"),
    slips: [
      { v: "50", say: "That's a whole $10$ above. Add only half of $10$." },
      { v: "35", say: "That's the lower bound. The upper bound is the bigger one." },
    ],
    walk: [
      { say: "The upper bound is above $40$.", show: S => { const l = S.hops?.lines[0]; if (l) l.runs = [halves(40, 5, "5")[0]] } },
      { say: "It is $5$ above $40$.", show: S => { const l = S.hops?.lines[0]; if (l) l.runs = [{ from: 40, hop: 1, n: 5, nD: 0, col: YELLOW }] } },
    ],
    then: S => { const l = S.hops?.lines[0]; if (l) { l.pts = ends(35, 45); l.band = band(35, 45, true, S) } },
  }),
  watch("st-sec", "A race takes $7.6$ seconds, to the nearest $0.1$ of a second.", S => { keys(S); sec(S) }, 4.2),
  ask("st-half2", "What is half of $0.1$?", S => { keys(S); sec(S) }, {
    answer: 0.05, lead: "0.1 \\div 2", dec: true,
    slips: [
      { v: "0.5", say: "That's half of $1$. Half of $0.1$ is much smaller." },
      { v: "0.2", say: "That's double $0.1$. Half is smaller." },
    ],
    walk: [
      { say: "$0.1$ is the same as $0.10$, ten hundredths.", show: S => { const l = S.hops?.lines[0]; if (l) l.runs = [{ from: 7.6, hop: 0.01, n: 10, nD: 0, col: YELLOW }] } },
      { say: "Half of ten hundredths is five hundredths.", show: S => { const l = S.hops?.lines[0]; if (l) l.runs = [{ from: 7.6, hop: 0.01, n: 5, nD: 0, col: YELLOW }] } },
    ],
    then: S => { const l = S.hops?.lines[0]; if (l) l.runs = halves(7.6, 0.05, "0.05") },
  }),
  ask("st-lo2", "So what is the lower bound?", S => { keys(S); sec(S, { runs: halves(7.6, 0.05, "0.05") }) }, {
    answer: 7.55, lead: words("Lower bound"), dec: true,
    slips: [
      { v: "7.5", say: "That takes away a whole $0.1$. Take away only $0.05$." },
      { v: "7.65", say: "That's the upper bound. The lower bound is the smaller one." },
      { v: "7.1", say: "Take away $0.05$, not $0.5$." },
    ],
    walk: [
      { say: "The lower bound is $0.05$ below $7.6$.", show: S => { const l = S.hops?.lines[0]; if (l) l.runs = [halves(7.6, 0.05, "0.05")[1]] } },
      { say: "Count back $5$ hundredths from $7.6$.", show: S => { const l = S.hops?.lines[0]; if (l) l.runs = [{ from: 7.6, hop: -0.01, n: 5, nD: 0, col: PINK }] } },
    ],
    then: S => { const l = S.hops?.lines[0]; if (l) l.pts = ends(7.55, null) },
  }),
  ask("st-hi2", "Now, what is the upper bound?", S => { keys(S); sec(S, { runs: halves(7.6, 0.05, "0.05"), pts: ends(7.55, null) }) }, {
    answer: 7.65, lead: words("Upper bound"), dec: true,
    slips: [
      { v: "7.7", say: "That adds a whole $0.1$. Add only $0.05$." },
      { v: "7.55", say: "That's the lower bound. The upper bound is the bigger one." },
    ],
    walk: [
      { say: "The upper bound is $0.05$ above $7.6$.", show: S => { const l = S.hops?.lines[0]; if (l) l.runs = [halves(7.6, 0.05, "0.05")[0]] } },
      { say: "Count on $5$ hundredths from $7.6$.", show: S => { const l = S.hops?.lines[0]; if (l) l.runs = [{ from: 7.6, hop: 0.01, n: 5, nD: 0, col: YELLOW }] } },
    ],
    then: S => { const l = S.hops?.lines[0]; if (l) { l.pts = ends(7.55, 7.65); l.band = band(7.55, 7.65, true, S) } },
  }),
]

// ── exam questions on one measurement ────────────────────────────────────

const Q_S21A = "(a) The length of a path is measured as $62$ m, correct to the nearest metre. Write down the upper bound for the length of the path."
const Q_W14 = "The time taken to run a race is given as $54.3$ seconds, correct to the nearest $0.1$ of a second. (a) Find the lower bound for the time taken."
const Q_S16 = "(b) The aircraft flies a distance of $3200$ km, correct to the nearest $100$ km. Write down the lower bound for the distance."
const Q_W19 = "(b) The size of a television screen is given as $95$ cm, correct to the nearest $5$ cm. Write down the upper bound of the size of the television screen."
const Q_S22 = "(b) Luke's thermometer measures the temperature correct to the nearest degree. At midnight, the thermometer measures the temperature outside as $-6\\,^{\\circ}\\mathrm{C}$. Find the upper bound of the temperature outside at midnight."

const path = (S: Scene, o: Partial<HopLine> = {}) => line(S, 61, 63, { at: 62, every: 1, tick: 0.1, ...o })
const race = (S: Scene, o: Partial<HopLine> = {}) => line(S, 54.2, 54.4, { at: 54.3, every: 0.1, tick: 0.01, ...o })
const flight = (S: Scene, o: Partial<HopLine> = {}) => line(S, 3100, 3300, { at: 3200, every: 100, tick: 10, ...o })
const screen = (S: Scene, o: Partial<HopLine> = {}) => line(S, 90, 100, { at: 95, every: 5, tick: 0.5, ...o })
const temp = (S: Scene, o: Partial<HopLine> = {}) => line(S, -7, -5, { at: -6, every: 1, tick: 0.1, ...o })
const runsOn = (S: Scene, r: HopRun[]) => { const l = S.hops?.lines[0]; if (l) l.runs = r }
const ptsOn = (S: Scene, lo: number | null, hi: number | null) => { const l = S.hops?.lines[0]; if (l) l.pts = ends(lo, hi) }
/** The unit as one hop over the value (what it was rounded to). */
const unitHop = (at: number, unit: number, label: string): HopRun[] => [{ from: at, hop: unit, n: 1, nD: 0, col: BLUE, label }]

const ONE: Beat[] = [
  ...inQuestion(Q_S21A, [
    qIntro("x1-intro", S => { keys(S); path(S) }),
    ask("x1-ask", "What is the upper bound for the length of the path?", S => { keys(S); path(S) }, {
      answer: 62.5, lead: words("Upper bound"), after: words(" m"), dec: true,
      slips: [
        { v: "63", say: "That's a whole metre above. Add only half a metre." },
        { v: "61.5", say: "That's the lower bound. We want the upper bound." },
        { v: "62.4", say: "Every length just under $62.5$ rounds to $62$, so we write the upper bound as the halfway point." },
      ],
      walk: [
        { say: "It was measured to the nearest metre.", show: S => runsOn(S, unitHop(62, 1, "1")) },
        { say: "Half of a metre is $0.5$ m.", show: S => runsOn(S, halves(62, 0.5, "0.5")) },
        { say: "The upper bound is $0.5$ m above $62$.", show: S => runsOn(S, [halves(62, 0.5, "0.5")[0]]) },
      ],
      then: S => { runsOn(S, halves(62, 0.5, "0.5")); ptsOn(S, null, 62.5) },
    }),
  ]),
  ...inQuestion(Q_W14, [
    qIntro("x2-intro", S => { keys(S); race(S) }),
    ask("x2-ask", "What is the lower bound for the time taken?", S => { keys(S); race(S) }, {
      answer: 54.25, lead: words("Lower bound"), after: words(" s"), dec: true,
      slips: [
        { v: "54.2", say: "That's a whole $0.1$ below. The bound is only half of $0.1$ below." },
        { v: "54.35", say: "That's the upper bound. We want the lower bound." },
        { v: "53.8", say: "Take away half of $0.1$, which is $0.05$." },
      ],
      walk: [
        { say: "It was given to the nearest $0.1$ of a second.", show: S => runsOn(S, unitHop(54.3, 0.1, "0.1")) },
        { say: "Half of $0.1$ is $0.05$.", show: S => runsOn(S, halves(54.3, 0.05, "0.05")) },
        { say: "The lower bound is $0.05$ below $54.3$.", show: S => runsOn(S, [halves(54.3, 0.05, "0.05")[1]]) },
      ],
      then: S => { runsOn(S, halves(54.3, 0.05, "0.05")); ptsOn(S, 54.25, null) },
    }),
  ]),
  ...inQuestion(Q_S16, [
    qIntro("x3-intro", S => { keys(S); flight(S) }),
    ask("x3-ask", "What is the lower bound for the distance?", S => { keys(S); flight(S) }, {
      answer: 3150, lead: words("Lower bound"), after: words(" km"),
      slips: [
        { v: "3100", say: "That's a whole $100$ below. Take away only half of $100$." },
        { v: "3250", say: "That's the upper bound. We want the lower bound." },
        { v: "3199.5", say: "That takes away half of $1$. It was rounded to the nearest $100$ km." },
      ],
      walk: [
        { say: "It was rounded to the nearest $100$ km.", show: S => runsOn(S, unitHop(3200, 100, "100")) },
        { say: "Half of $100$ is $50$.", show: S => runsOn(S, halves(3200, 50, "50")) },
        { say: "The lower bound is $50$ below $3200$.", show: S => runsOn(S, [halves(3200, 50, "50")[1]]) },
      ],
      then: S => { runsOn(S, halves(3200, 50, "50")); ptsOn(S, 3150, null) },
    }),
  ]),
  ...inQuestion(Q_W19, [
    qIntro("x4-intro", S => { keys(S); screen(S) }),
    ask("x4-half", "It was rounded to the nearest $5$ cm. What is half of $5$?", S => { keys(S); screen(S) }, {
      answer: 2.5, lead: "5 \\div 2", dec: true,
      slips: [{ v: "0.5", say: "That's half of $1$. We want half of $5$." }],
      walk: [
        { say: "Here is one step of $5$ cm.", show: S => runsOn(S, unitHop(95, 5, "5")) },
        { say: "Split it into two equal halves.", show: S => runsOn(S, [{ from: 95, hop: 2.5, n: 2, nD: 0, col: YELLOW }]) },
      ],
      then: S => runsOn(S, halves(95, 2.5, "2.5")),
    }),
    ask("x4-ask", "So what is the upper bound of the size of the screen?", S => { keys(S); screen(S, { runs: halves(95, 2.5, "2.5") }) }, {
      answer: 97.5, lead: words("Upper bound"), after: words(" cm"), dec: true,
      slips: [
        { v: "100", say: "That's the next $5$. Add only half of $5$." },
        { v: "95.5", say: "That adds half of $1$. It was rounded to the nearest $5$ cm." },
        { v: "92.5", say: "That's the lower bound. We want the upper bound." },
      ],
      walk: [
        { say: "The upper bound is above $95$.", show: S => runsOn(S, [halves(95, 2.5, "2.5")[0]]) },
        { say: "It is $2.5$ cm above $95$.", show: S => runsOn(S, [{ from: 95, hop: 0.5, n: 5, nD: 0, col: YELLOW }]) },
      ],
      then: S => ptsOn(S, null, 97.5),
    }),
  ]),
  ...inQuestion(Q_S22, [
    qIntro("x5-intro", S => { keys(S); temp(S) }),
    ask("x5-ask", "What is the upper bound of the temperature?", S => { keys(S); temp(S) }, {
      answer: -5.5, typed: "−5.5", lead: words("Upper bound"), after: "{}^{\\circ}\\mathrm{C}", dec: true, neg: true,
      slips: [
        { v: "-6.5", say: "That's the lower bound. The upper bound is the warmer one, to the right." },
        { v: "5.5", say: "It is below zero, so it starts with a minus." },
        { v: "-5", say: "That's a whole degree warmer. Go only half a degree." },
      ],
      walk: [
        { say: "It was measured to the nearest degree.", show: S => runsOn(S, unitHop(-6, 1, "1")) },
        { say: "The bounds are half a degree each side of $-6$.", show: S => runsOn(S, halves(-6, 0.5, "0.5")) },
        { say: "The upper bound is the warmer one, to the right.", show: S => runsOn(S, [halves(-6, 0.5, "0.5")[0]]) },
      ],
      then: S => { runsOn(S, halves(-6, 0.5, "0.5")); ptsOn(S, null, -5.5) },
    }),
  ]),
]

// ── 3. Adding bounds ─────────────────────────────────────────────────────

const plank = (o: Partial<Rod> = {}): Rod => ({ id: "a", v: 3, lo: 2.5, hi: 3.5, col: BLUE, tex: "3", ...o })
const plank2 = (o: Partial<Rod> = {}): Rod => ({ id: "b", v: 2, lo: 1.5, hi: 2.5, col: PINK, tex: "2", ...o })
const plankEnds = { a: { loTex: "2.5", hiTex: "3.5" }, b: { loTex: "1.5", hiTex: "2.5" } }

const Q_S21_11 = "A car has a mass of $2400$ kg, correct to the nearest hundred kilograms. A caravan has a mass of $1460$ kg, correct to the nearest ten kilograms. Calculate the lower bound for the total mass of the car and caravan."
const car = (o: Partial<Rod> = {}): Rod => ({ id: "car", v: 2400, lo: 2350, hi: 2450, col: BLUE, name: "Car", tex: "2400", ...o })
const van = (o: Partial<Rod> = {}): Rod => ({ id: "van", v: 1460, lo: 1455, hi: 1465, col: PINK, name: "Caravan", tex: "1460", ...o })

const Q_S21B = "(b) The mass of a bag of peanuts is $80$ g, correct to the nearest $10$ grams. Calculate the lower bound for the mass of $5$ of these bags of peanuts."
const bags = (st: number, o: Partial<Rod> = {}): Rod[] => [0, 1, 2, 3, 4].map(i => ({ id: `p${i}`, v: 80, lo: 75, hi: 85, col: i % 2 ? PINK : BLUE, tex: st < 0 ? "75" : "80", ...o }))
const bagSt = (st: number) => Object.fromEntries([0, 1, 2, 3, 4].map(i => [`p${i}`, st]))

const ADDING: Beat[] = [
  watch("ad-intro", "Two planks are $3$ m and $2$ m long, each to the nearest metre.", S => { keys(S); rods(S, [plank(), plank2()], { bands: false }) }, 4.2),
  watch("ad-band", "Each plank could really end anywhere in its dashed band.", S => {
    keys(S)
    rods(S, [plank(plankEnds.a), plank2(plankEnds.b)], { sway: true })
  }, 5.4),
  watch("ad-total", "End to end, they make a total length.", S => {
    keys(S)
    rods(S, [plank(plankEnds.a), plank2(plankEnds.b)], { sway: true, brace: { tex: words("Total") } })
  }, 4.6),
  pickBeat("ad-pick", "When is the total the smallest?", S => { keys(S); rods(S, [plank(plankEnds.a), plank2(plankEnds.b)], { sway: true, brace: { tex: words("Total") } }) }, {
    options: ["When both planks are at their smallest", "When one is smallest and one is biggest", "When both are at their biggest"],
    answer: 0,
    notes: { 1: "The biggest one adds extra length. Try both at their smallest.", 2: "That gives the biggest total." },
    then: S => { rods(S, [plank({ ...plankEnds.a, tex: "2.5" }), plank2({ ...plankEnds.b, tex: "1.5" })], { st: { a: -1, b: -1 }, brace: { tex: words("Total") } }) },
  }),
  watch("ad-low", "So the smallest total uses both lower bounds.", S => { keys(S); rods(S, [plank({ ...plankEnds.a, tex: "2.5" }), plank2({ ...plankEnds.b, tex: "1.5" })], { st: { a: -1, b: -1 }, brace: { tex: words("Total") } }) }, 4),
  ask("ad-ask", "Work out the lower bound of the total.", S => { keys(S); rods(S, [plank({ ...plankEnds.a, tex: "2.5" }), plank2({ ...plankEnds.b, tex: "1.5" })], { st: { a: -1, b: -1 }, brace: { tex: words("Total") } }) }, {
    answer: 4, lead: words("Lower bound"), dec: true,
    slips: [
      { v: "5", say: "That's $3 + 2$. Use the lower bounds." },
      { v: "6", say: "That uses the upper bounds. We want the smallest total." },
    ],
    walk: [
      { say: "The first plank at its smallest is $2.5$ m.", show: S => { const r = S.rods?.rods[0]; if (r) r.pulse = true } },
      { say: "The second plank at its smallest is $1.5$ m.", show: S => { const R = S.rods; if (R) { R.rods[0].pulse = false; R.rods[1].pulse = true } } },
      { say: "Add them together.", show: S => { const R = S.rods; if (R) { R.rods[0].pulse = true; R.rods[1].pulse = true } } },
    ],
    then: S => { if (S.rods?.brace) S.rods.brace.tex = "4" },
  }),
  ask("ad-up", "Now work out the upper bound of the total.", S => { keys(S); rods(S, [plank(plankEnds.a), plank2(plankEnds.b)], { brace: { tex: words("Total") } }) }, {
    answer: 6, lead: words("Upper bound"), dec: true,
    slips: [
      { v: "5", say: "That's $3 + 2$. Use the upper bounds." },
      { v: "4", say: "That's the lower bound. We want the biggest total." },
    ],
    walk: [
      { say: "The biggest total uses both upper bounds.", show: S => { if (S.rods) rods(S, [plank({ ...plankEnds.a, tex: "3.5" }), plank2({ ...plankEnds.b, tex: "2.5" })], { st: { a: 1, b: 1 }, brace: { tex: words("Total") } }) } },
      { say: "Add $3.5$ and $2.5$.", show: S => { const R = S.rods; if (R) { R.rods[0].pulse = true; R.rods[1].pulse = true } } },
    ],
    then: S => { rods(S, [plank({ ...plankEnds.a, tex: "3.5" }), plank2({ ...plankEnds.b, tex: "2.5" })], { st: { a: 1, b: 1 }, brace: { tex: "6" } }) },
  }),

  ...inQuestion(Q_S21_11, [
    qIntro("x6-intro", S => { keys(S); rods(S, [car(), van()], { brace: { tex: words("Total") } }) }),
    ask("x6-car", "What is the lower bound of the car's mass?", S => { keys(S); rods(S, [car({ pulse: true }), van()], { brace: { tex: words("Total") } }) }, {
      answer: 2350, lead: words("Car"), after: words(" kg"),
      slips: [
        { v: "2300", say: "That's a whole hundred below. Take away half of $100$." },
        { v: "2395", say: "That takes away half of $10$. The car was to the nearest hundred." },
        { v: "2450", say: "That's the upper bound. We want the lower bound." },
      ],
      walk: [
        { say: "The car was rounded to the nearest hundred kilograms.", show: S => { const r = S.rods?.rods[0]; if (r) r.pulse = true } },
        { say: "Half of $100$ is $50$. The lower bound is $50$ below $2400$.", show: S => { if (S.rods) S.rods.st.car.t = -1 } },
      ],
      then: S => rods(S, [car({ loTex: "2350" }), van()], { brace: { tex: words("Total") } }),
    }),
    ask("x6-van", "What is the lower bound of the caravan's mass?", S => { keys(S); rods(S, [car({ loTex: "2350" }), van({ pulse: true })], { brace: { tex: words("Total") } }) }, {
      answer: 1455, lead: words("Caravan"), after: words(" kg"),
      slips: [
        { v: "1450", say: "That's a whole ten below. Take away half of $10$." },
        { v: "1410", say: "The caravan was rounded to the nearest ten, not the nearest hundred." },
        { v: "1465", say: "That's the upper bound. We want the lower bound." },
      ],
      walk: [
        { say: "The caravan was rounded to the nearest ten kilograms.", show: S => { const r = S.rods?.rods[1]; if (r) r.pulse = true } },
        { say: "Half of $10$ is $5$. The lower bound is $5$ below $1460$.", show: S => { if (S.rods) S.rods.st.van.t = -1 } },
      ],
      then: S => rods(S, [car({ loTex: "2350" }), van({ loTex: "1455" })], { brace: { tex: words("Total") } }),
    }),
    ask("x6-tot", "So what is the lower bound for the total mass?", S => { keys(S); rods(S, [car({ loTex: "2350" }), van({ loTex: "1455" })], { brace: { tex: words("Total") } }) }, {
      answer: 3805, lead: words("Total"), after: words(" kg"),
      slips: [
        { v: "3860", say: "That adds the measured masses. Use the lower bounds." },
        { v: "3915", say: "That's the upper bound of the total. We want the lower bound." },
        { v: "3800", say: "Add $2350$ and $1455$ exactly." },
      ],
      walk: [
        { say: "The lightest total has both at their lower bounds.", show: S => { if (S.rods) { S.rods.st.car.t = -1; S.rods.st.van.t = -1 } } },
        { say: "Add $2350$ and $1455$.", show: S => { const R = S.rods; if (R) { R.rods[0].pulse = true; R.rods[1].pulse = true } } },
      ],
      then: S => rods(S, [car({ loTex: "2350", tex: "2350" }), van({ loTex: "1455", tex: "1455" })], { st: { car: -1, van: -1 }, brace: { tex: "3805" } }),
    }),
  ]),

  ...inQuestion(Q_S21B, [
    qIntro("x7-intro", S => { keys(S); rods(S, bags(0), { bands: false }) }),
    ask("x7-one", "What is the lower bound of one bag?", S => { keys(S); rods(S, bags(0), { bands: false }) }, {
      answer: 75, lead: words("One bag"), after: words(" g"),
      slips: [
        { v: "70", say: "That's a whole $10$ below. Take away half of $10$." },
        { v: "79.5", say: "That takes away half of $1$. It was to the nearest $10$ grams." },
        { v: "85", say: "That's the upper bound. We want the lower bound." },
      ],
      walk: [
        { say: "Each bag was rounded to the nearest $10$ grams.", show: S => { const r = S.rods?.rods[0]; if (r) r.pulse = true } },
        { say: "The lower bound is half of $10$ below $80$.", show: S => { const r = S.rods?.rods[0]; if (r) r.pulse = true } },
      ],
    }),
    watch("x7-all", "Each of the $5$ bags could be as light as $75$ g.", S => { keys(S); rods(S, bags(-1), { st: bagSt(-1), bands: false }) }, 4.4),
    ask("x7-ask", "So what is the lower bound for $5$ bags?", S => { keys(S); rods(S, bags(-1), { st: bagSt(-1), bands: false, brace: { tex: words("5 bags") } }) }, {
      calc: true, answer: 375, lead: words("Lower bound"), after: words(" g"),
      slips: [
        { v: "400", say: "That's $5 \\times 80$. Each bag could be as light as $75$ g." },
        { v: "395", say: "That takes $5$ g off only once. Every bag could be $5$ g lighter." },
        { v: "425", say: "That's the upper bound. We want the lower bound." },
      ],
      walk: [
        { say: "There are $5$ bags, each $75$ g at the lightest.", show: S => { for (const r of S.rods?.rods ?? []) r.pulse = true } },
        { say: "Multiply $75$ by $5$.", show: S => { for (const r of S.rods?.rods ?? []) r.pulse = false } },
      ],
      then: S => { if (S.rods?.brace) S.rods.brace.tex = "375" },
    }),
  ]),
]

// ── 4. Taking away bounds ────────────────────────────────────────────────

const pole = (o: Partial<Rod> = {}): Rod => ({ id: "pole", v: 9, lo: 8.5, hi: 9.5, col: BLUE, name: "Pole", tex: "9", ...o })
const stick = (o: Partial<Rod> = {}): Rod => ({ id: "stick", v: 4, lo: 3.5, hi: 4.5, col: PINK, name: "Stick", tex: "4", ...o })
const poleEnds = { loTex: "8.5", hiTex: "9.5" }, stickEnds = { loTex: "3.5", hiTex: "4.5" }

const Q_S24A = "(a) The mass of a bag of almonds is $125$ g, correct to the nearest gram. Write down the lower bound of the mass of the bag of almonds."
const Q_S24B = "(b) The mass of a large box is $500$ g, correct to the nearest $10$ grams. The mass of a small box is $250$ g, correct to the nearest $10$ grams. Calculate the upper bound of the difference between the mass of a large box and the mass of a small box."
const almond = (S: Scene, o: Partial<HopLine> = {}) => line(S, 124, 126, { at: 125, every: 1, tick: 0.1, ...o })
const big = (o: Partial<Rod> = {}): Rod => ({ id: "big", v: 500, lo: 495, hi: 505, col: BLUE, name: "Large", tex: "500", ...o })
const small = (o: Partial<Rod> = {}): Rod => ({ id: "small", v: 250, lo: 245, hi: 255, col: PINK, name: "Small", tex: "250", ...o })

const TAKING: Beat[] = [
  watch("df-intro", "A pole is $9$ m and a stick is $4$ m, each to the nearest metre.", S => { keys(S); rods(S, [pole(), stick()], { mode: "stack", bands: false }) }, 4.4),
  watch("df-gap", "The difference between them is this gap.", S => { keys(S); rods(S, [pole(), stick()], { mode: "stack", bands: false, brace: { tex: words("Gap"), col: YELLOW } }) }, 4),
  watch("df-sway", "Each could end anywhere in its band. Watch the gap change.", S => {
    keys(S)
    rods(S, [pole(poleEnds), stick(stickEnds)], { mode: "stack", sway: true, brace: { tex: words("Gap"), col: YELLOW } })
  }, 5.6),
  pickBeat("df-pick", "When is the gap the biggest?", S => { keys(S); rods(S, [pole(poleEnds), stick(stickEnds)], { mode: "stack", sway: true, brace: { tex: words("Gap"), col: YELLOW } }) }, {
    options: ["Pole at its biggest, stick at its smallest", "Both at their biggest", "Both at their smallest"],
    answer: 0,
    notes: { 1: "If both grow, the gap hardly changes. Make the stick short.", 2: "If both shrink, the gap hardly changes. Make the pole long." },
    then: S => { rods(S, [pole({ ...poleEnds, tex: "9.5" }), stick({ ...stickEnds, tex: "3.5" })], { mode: "stack", st: { pole: 1, stick: -1 }, brace: { tex: words("Gap"), col: YELLOW } }) },
  }),
  ask("df-ask", "Work out the upper bound of the difference.", S => { keys(S); rods(S, [pole({ ...poleEnds, tex: "9.5" }), stick({ ...stickEnds, tex: "3.5" })], { mode: "stack", st: { pole: 1, stick: -1 }, brace: { tex: words("Gap"), col: YELLOW } }) }, {
    answer: 6, lead: words("Biggest gap"), dec: true,
    slips: [
      { v: "5", say: "That's $9 - 4$. Use the bounds." },
      { v: "13", say: "That adds them. A difference takes the small one away." },
      { v: "4", say: "That's the smallest gap. We want the biggest." },
    ],
    walk: [
      { say: "The pole at its longest is $9.5$ m.", show: S => { const r = S.rods?.rods[0]; if (r) r.pulse = true } },
      { say: "The stick at its shortest is $3.5$ m.", show: S => { const R = S.rods; if (R) { R.rods[0].pulse = false; R.rods[1].pulse = true } } },
      { say: "Take the stick away from the pole.", show: S => { const R = S.rods; if (R) R.rods[1].pulse = false } },
    ],
    then: S => { if (S.rods?.brace) S.rods.brace.tex = "6" },
  }),
  ask("df-low", "Now work out the lower bound of the difference.", S => { keys(S); rods(S, [pole(poleEnds), stick(stickEnds)], { mode: "stack", brace: { tex: words("Gap"), col: YELLOW } }) }, {
    answer: 4, lead: words("Smallest gap"), dec: true,
    slips: [
      { v: "5", say: "That's $9 - 4$. Use the bounds." },
      { v: "6", say: "That's the biggest gap. We want the smallest." },
    ],
    walk: [
      { say: "The smallest gap is the other way round: the pole short, the stick long.", show: S => { if (S.rods) rods(S, [pole({ ...poleEnds, tex: "8.5" }), stick({ ...stickEnds, tex: "4.5" })], { mode: "stack", st: { pole: -1, stick: 1 }, brace: { tex: words("Gap"), col: YELLOW } }) } },
      { say: "Take $4.5$ away from $8.5$.", show: S => { const R = S.rods; if (R) { R.rods[0].pulse = true; R.rods[1].pulse = true } } },
    ],
    then: S => { rods(S, [pole({ ...poleEnds, tex: "8.5" }), stick({ ...stickEnds, tex: "4.5" })], { mode: "stack", st: { pole: -1, stick: 1 }, brace: { tex: "4", col: YELLOW } }) },
  }),

  ...inQuestion(Q_S24A, [
    qIntro("x8-intro", S => { keys(S); almond(S) }),
    ask("x8-ask", "What is the lower bound of the mass of the bag?", S => { keys(S); almond(S) }, {
      answer: 124.5, lead: words("Lower bound"), after: words(" g"), dec: true,
      slips: [
        { v: "124", say: "That's a whole gram below. Take away half a gram." },
        { v: "125.5", say: "That's the upper bound. We want the lower bound." },
      ],
      walk: [
        { say: "It was measured to the nearest gram.", show: S => runsOn(S, unitHop(125, 1, "1")) },
        { say: "The lower bound is half a gram below $125$.", show: S => runsOn(S, [halves(125, 0.5, "0.5")[1]]) },
      ],
      then: S => { runsOn(S, halves(125, 0.5, "0.5")); ptsOn(S, 124.5, null) },
    }),
  ]),
  ...inQuestion(Q_S24B, [
    qIntro("x9-intro", S => { keys(S); rods(S, [big(), small()], { mode: "stack", bands: false, brace: { tex: words("Difference"), col: YELLOW } }) }, { say: "Here is part (b) of the same question." }),
    pickBeat("x9-pick", "For the biggest difference, which bounds do we use?", S => { keys(S); rods(S, [big(), small()], { mode: "stack", brace: { tex: words("Difference"), col: YELLOW } }) }, {
      options: ["Large box upper, small box lower", "Both upper bounds", "Large box lower, small box upper"],
      answer: 0,
      notes: { 1: "If both are big, the difference hardly changes. Make the small box light.", 2: "That gives the smallest difference." },
    }),
    ask("x9-big", "What is the upper bound of the large box?", S => { keys(S); rods(S, [big({ pulse: true }), small()], { mode: "stack", brace: { tex: words("Difference"), col: YELLOW } }) }, {
      answer: 505, lead: words("Large box"), after: words(" g"),
      slips: [
        { v: "510", say: "That's a whole $10$ above. Add half of $10$." },
        { v: "495", say: "That's the lower bound. We want the upper bound of the large box." },
      ],
      walk: [
        { say: "It was to the nearest $10$ grams, so half of that is $5$.", show: S => { const r = S.rods?.rods[0]; if (r) r.pulse = true } },
        { say: "The upper bound is $5$ above $500$.", show: S => { if (S.rods) S.rods.st.big.t = 1 } },
      ],
      then: S => rods(S, [big({ tex: "505" }), small()], { mode: "stack", st: { big: 1 }, brace: { tex: words("Difference"), col: YELLOW } }),
    }),
    ask("x9-small", "What is the lower bound of the small box?", S => { keys(S); rods(S, [big({ tex: "505" }), small({ pulse: true })], { mode: "stack", st: { big: 1 }, brace: { tex: words("Difference"), col: YELLOW } }) }, {
      answer: 245, lead: words("Small box"), after: words(" g"),
      slips: [
        { v: "240", say: "That's a whole $10$ below. Take away half of $10$." },
        { v: "255", say: "That's the upper bound. We want the lower bound of the small box." },
      ],
      walk: [
        { say: "Half of $10$ grams is $5$.", show: S => { const r = S.rods?.rods[1]; if (r) r.pulse = true } },
        { say: "The lower bound is $5$ below $250$.", show: S => { if (S.rods) S.rods.st.small.t = -1 } },
      ],
      then: S => rods(S, [big({ tex: "505" }), small({ tex: "245" })], { mode: "stack", st: { big: 1, small: -1 }, brace: { tex: words("Difference"), col: YELLOW } }),
    }),
    ask("x9-ask", "So what is the upper bound of the difference?", S => { keys(S); rods(S, [big({ tex: "505" }), small({ tex: "245" })], { mode: "stack", st: { big: 1, small: -1 }, brace: { tex: words("Difference"), col: YELLOW } }) }, {
      answer: 260, lead: words("Difference"), after: words(" g"),
      slips: [
        { v: "250", say: "That uses $500$ and $250$. Use the bounds you found." },
        { v: "750", say: "That adds them. Take the small box away." },
        { v: "240", say: "That's the smallest difference. We want the biggest." },
      ],
      walk: [
        { say: "The large box at its heaviest is $505$ g.", show: S => { const r = S.rods?.rods[0]; if (r) r.pulse = true } },
        { say: "Take away the small box at its lightest, $245$ g.", show: S => { const R = S.rods; if (R) { R.rods[0].pulse = false; R.rods[1].pulse = true } } },
      ],
      then: S => { if (S.rods?.brace) S.rods.brace.tex = "260" },
    }),
  ]),
]

// ── 5. Areas and perimeters ──────────────────────────────────────────────

const card8 = (S: Scene, o: Parameters<typeof rect>[3] = {}) => rect(S, 8, 5, { wLo: 7.5, wHi: 8.5, hLo: 4.5, hHi: 5.5, wTex: "8", hTex: "5", ...o })

const GARDEN = "A rectangular garden has length $35$ metres and width $25$ metres. These distances are measured correct to the nearest metre."
const Q_S14A = `${GARDEN} (a) Write down the upper bound of the length of the garden.`
const Q_S14B = `${GARDEN} (b) Work out the lower bound of the perimeter of the garden.`
const garden = (S: Scene, o: Parameters<typeof rect>[3] = {}) => rect(S, 35, 25, { wLo: 34.5, wHi: 35.5, hLo: 24.5, hHi: 25.5, wTex: "35", hTex: "25", ...o })
const Q_S18 = "(b) A rectangular field has dimensions $220$ m by $350$ m, each correct to the nearest $10$ metres. Calculate the upper bound for the area of the field."
const field = (S: Scene, o: Parameters<typeof rect>[3] = {}) => rect(S, 350, 220, { wLo: 345, wHi: 355, hLo: 215, hHi: 225, wTex: "350", hTex: "220", bands: true, ...o })
/** Light the sides one after another, round the rectangle. */
function walkRound(S: Scene, gap = 0.9, sides = ["t", "r", "b", "l"]) {
  sides.forEach((sd, i) => later(S, 0.5 + i * gap, S2 => { if (S2.rect) S2.rect.lit = sides.slice(0, i + 1) }))
}

const AREAS: Beat[] = [
  watch("ar-intro", "This rectangle is $8$ cm by $5$ cm, each to the nearest cm.", S => { keys(S); card8(S) }, 4.2),
  watch("ar-sway", "Each side could be anywhere between its bounds.", S => { keys(S); card8(S, { bands: true, sway: true, wTex: "7.5 \\text{ to } 8.5", hTex: "4.5 \\text{ to } 5.5" }) }, 5.6),
  pickBeat("ar-pick", "Which sides give the biggest area?", S => { keys(S); card8(S, { bands: true, sway: true, wTex: "7.5 \\text{ to } 8.5", hTex: "4.5 \\text{ to } 5.5" }) }, {
    options: ["Both at their upper bounds", "Both at their lower bounds", "One of each"],
    answer: 0,
    notes: { 1: "That gives the smallest area.", 2: "The smaller side makes the area smaller. Make both big." },
    then: S => { card8(S, { bands: true, sw: 1, sh: 1, wTex: "8.5", hTex: "5.5" }) },
  }),
  ask("ar-ask", "Work out the upper bound of the area.", S => { keys(S); card8(S, { bands: true, sw: 1, sh: 1, wTex: "8.5", hTex: "5.5" }) }, {
    calc: true, ops: "×", answer: 46.75, lead: words("Area"), after: "\\text{ cm}^2", dec: true,
    slips: [
      { v: "40", say: "That's $8 \\times 5$. Use the upper bounds." },
      { v: "28", say: "That's the distance round. The area is length times width." },
      { v: "33.75", say: "That's the lower bound. We want the biggest area." },
    ],
    walk: [
      { say: "The length at its biggest is $8.5$ cm.", show: S => { if (S.rect) S.rect.lit = ["b"] } },
      { say: "The width at its biggest is $5.5$ cm.", show: S => { if (S.rect) S.rect.lit = ["l"] } },
      { say: "Area is length times width.", show: S => { if (S.rect) S.rect.lit = [] } },
    ],
    then: S => { if (S.rect) S.rect.inTex = "46.75" },
  }),

  ...inQuestion(Q_S14A, [
    qIntro("y1-intro", S => { keys(S); garden(S) }),
    ask("y1-ask", "What is the upper bound of the length?", S => { keys(S); garden(S, { lit: ["b"] }) }, {
      answer: 35.5, lead: words("Length"), after: words(" m"), dec: true,
      slips: [
        { v: "36", say: "That's a whole metre more. Add half a metre." },
        { v: "34.5", say: "That's the lower bound. We want the upper bound." },
        { v: "25.5", say: "That's the width. We want the length, $35$ m." },
      ],
      walk: [
        { say: "The length was measured to the nearest metre.", show: S => { if (S.rect) S.rect.lit = ["b"] } },
        { say: "The upper bound is half a metre more than $35$.", show: S => { if (S.rect) { S.rect.bands = true; S.rect.sw.t = 1 } } },
      ],
      then: S => garden(S, { wTex: "35.5", sw: 1, bands: true }),
    }),
  ]),
  ...inQuestion(Q_S14B, [
    qIntro("y2-intro", S => { keys(S); garden(S) }, { say: "Here is part (b) of the same question." }),
    pickBeat("y2-pick", "For the smallest perimeter, which bounds do we use?", S => { keys(S); garden(S, { bands: true }) }, {
      options: ["Both lower bounds", "Both upper bounds", "One of each"],
      answer: 0,
      notes: { 1: "That gives the biggest perimeter.", 2: "The bigger side adds length. Make both small." },
      then: S => garden(S, { bands: true, sw: -1, sh: -1, wTex: "34.5", hTex: "24.5", all: true }),
    }),
    {
      id: "y2-round",
      say: "The perimeter goes all the way round the four sides.",
      enter: S => { keys(S); garden(S, { bands: true, sw: -1, sh: -1, wTex: "34.5", hTex: "24.5", all: true }); walkRound(S); look(S) },
      cta: "", ctaAfter: 4.8,
    },
    ask("y2-ask", "Work out the lower bound of the perimeter.", S => { keys(S); garden(S, { bands: true, sw: -1, sh: -1, wTex: "34.5", hTex: "24.5", all: true }) }, {
      answer: 118, lead: words("Perimeter"), after: words(" m"), dec: true,
      slips: [
        { v: "120", say: "That uses $35$ and $25$. Use the lower bounds." },
        { v: "59", say: "That's only two sides. Go all the way round." },
        { v: "122", say: "That's the upper bound. We want the smallest perimeter." },
      ],
      walk: [
        { say: "The top and bottom are each $34.5$ m.", show: S => { if (S.rect) S.rect.lit = ["t", "b"] } },
        { say: "The two sides are each $24.5$ m.", show: S => { if (S.rect) S.rect.lit = ["l", "r"] } },
        { say: "Add all four.", show: S => { if (S.rect) S.rect.lit = ["t", "r", "b", "l"] } },
      ],
      then: S => { if (S.rect) { S.rect.lit = []; S.rect.inTex = words("Perimeter ") + "118" } },
    }),
  ]),
  ...inQuestion(Q_S18, [
    qIntro("y3-intro", S => { keys(S); field(S) }),
    ask("y3-w", "What is the upper bound of $350$ m?", S => { keys(S); field(S, { lit: ["b"] }) }, {
      answer: 355, lead: words("Upper bound"), after: words(" m"),
      slips: [
        { v: "360", say: "That's a whole $10$ more. Add half of $10$." },
        { v: "345", say: "That's the lower bound. We want the upper bound." },
      ],
      walk: [
        { say: "It was to the nearest $10$ metres. Half of that is $5$.", show: S => { if (S.rect) S.rect.lit = ["b"] } },
        { say: "Add $5$ to $350$.", show: S => { if (S.rect) S.rect.sw.t = 1 } },
      ],
      then: S => field(S, { wTex: "355", sw: 1 }),
    }),
    ask("y3-h", "What is the upper bound of $220$ m?", S => { keys(S); field(S, { wTex: "355", sw: 1, lit: ["l"] }) }, {
      answer: 225, lead: words("Upper bound"), after: words(" m"),
      slips: [
        { v: "230", say: "That's a whole $10$ more. Add half of $10$." },
        { v: "215", say: "That's the lower bound. We want the upper bound." },
      ],
      walk: [
        { say: "Half of $10$ is $5$ again.", show: S => { if (S.rect) S.rect.lit = ["l"] } },
        { say: "Add $5$ to $220$.", show: S => { if (S.rect) S.rect.sh.t = 1 } },
      ],
      then: S => field(S, { wTex: "355", hTex: "225", sw: 1, sh: 1 }),
    }),
    ask("y3-ask", "So what is the upper bound for the area of the field?", S => { keys(S); field(S, { wTex: "355", hTex: "225", sw: 1, sh: 1 }) }, {
      calc: true, answer: 79875, lead: words("Area"), after: "\\text{ m}^2",
      slips: [
        { v: "77000", say: "That's $350 \\times 220$. Use the upper bounds." },
        { v: "74175", say: "That's the lower bound. We want the biggest area." },
        { v: "1160", say: "That's the distance round. The area is length times width." },
      ],
      walk: [
        { say: "The biggest area uses both upper bounds, $355$ and $225$.", show: S => { if (S.rect) S.rect.lit = ["b", "l"] } },
        { say: "Multiply them on your calculator.", show: S => { if (S.rect) S.rect.lit = [] } },
      ],
      then: S => { if (S.rect) S.rect.inTex = "79\\,875" },
    }),
  ]),
]

// ── 6. Dividing bounds ───────────────────────────────────────────────────

/** A distance cut into hours: each block is one hour's distance (the speed). */
function road(S: Scene, hours: number, km: number, o: { vals?: boolean; span?: number; tex?: string } = {}) {
  const per = km / hours
  const r: MRow = { id: "road", line: 0, start: 0, n: hours, w: per, col: BLUE, vals: o.vals ? Array(Math.floor(hours)).fill(n(per)) : undefined }
  // the hours written under the cuts (only the end of the last one when there are not a whole number of them)
  const whole = Math.abs(hours - Math.round(hours)) < 1e-9
  const marks = whole ? Array.from({ length: hours }, (_, j) => ({ line: 0, at: (j + 1) * per, bot: `${j + 1}\\text{ h}` })) : [{ line: 0, at: km, bot: `${n(hours)}\\text{ hours}` }]
  mbar(S, [r], { span: o.span ?? 16, marks, braces: [{ line: 0, from: 0, to: km, side: "up", tex: o.tex ?? `${km} \\text{ km}`, col: CHALK }] })
}
const RULES = () => stack("rules",
  row([atom("r1", "\\text{Biggest speed}"), op("re1", "="), frac("rf1", atom("r1t", "\\text{biggest distance}"), atom("r1b", "\\text{smallest time}"))]),
  row([atom("r2", "\\text{Smallest speed}"), op("re2", "="), frac("rf2", atom("r2t", "\\text{smallest distance}"), atom("r2b", "\\text{biggest time}"))]))

const Q_S22B = "(b) A car travels $352$ km, correct to the nearest kilometre. The time taken to travel this distance is $4.2$ hours, correct to the nearest $0.1$ hour. Calculate the upper bound for the average speed of the car."
const Q_S25 = "Zara cycles a distance of $500$ metres, correct to the nearest $5$ metres. This takes $24.7$ seconds, correct to the nearest $0.1$ seconds. Calculate the lower bound of her average speed."
const AREA8 = "The area of a rectangle is given as $8\\text{ cm}^2$, correct to the nearest $\\text{cm}^2$."
const Q_W17A = `${AREA8} (a) Write down the lower bound for the area of the rectangle.`
const Q_W17B = `${AREA8} (b) The width of the rectangle is given as $2$ cm, correct to the nearest cm. Calculate the lower bound for the length of the rectangle.`
const speedLine = () => row([atom("sp", "\\text{Speed}"), op("se", "="), frac("sf", atom("st", "\\text{distance}"), atom("sb", "\\text{time}"))])
/** 500 m shared over 24.7 seconds. */
function zara(S: Scene) {
  mbar(S, [{ id: "z", line: 0, start: 0, n: 24.7, w: 500 / 24.7, col: PINK }], { span: 520, marks: [{ line: 0, at: 500, bot: "24.7 \\text{ s}" }], braces: [{ line: 0, from: 0, to: 500, side: "up", tex: "500 \\text{ m}", col: CHALK }] })
}
const plate = (S: Scene, o: Parameters<typeof rect>[3] = {}) => rect(S, 4, 2, { wLo: 3, wHi: 4, hLo: 2, hHi: 2.5, inTex: "8", ...o })

const DIVIDING: Beat[] = [
  watch("dv-intro", "A car goes $12$ km in $4$ hours. Each block is one hour.", S => { keys(S, 3.4); road(S, 4, 12) }, 4.6),
  watch("dv-each", "Each hour it goes $3$ km. So its speed is $3$ km/h.", S => { keys(S, 3.4); road(S, 4, 12, { vals: true }) }, 4.6),
  {
    id: "dv-3h",
    say: "What if it took only $3$ hours?",
    enter: S => { keys(S, 3.4); road(S, 4, 12, { vals: true }); later(S, 1.2, S2 => road(S2, 3, 12)); later(S, 3.2, S2 => road(S2, 3, 12, { vals: true })); look(S) },
    cta: "", ctaAfter: 4.6,
  },
  watch("dv-3each", "Now each hour covers $4$ km. That is faster.", S => { keys(S, 3.4); road(S, 3, 12, { vals: true }) }, 4),
  {
    id: "dv-2h",
    say: "In $2$ hours, each hour covers $6$ km.",
    enter: S => { keys(S, 3.4); road(S, 3, 12, { vals: true }); later(S, 1, S2 => road(S2, 2, 12)); later(S, 3, S2 => road(S2, 2, 12, { vals: true })); look(S) },
    cta: "", ctaAfter: 4.6,
  },
  watch("dv-less", "The less time it takes, the bigger the speed.", S => { keys(S, 3.4); road(S, 2, 12, { vals: true }) }, 3.8),
  pickBeat("dv-pick", "So for the biggest speed, which time do we use?", S => { keys(S, 3.4); road(S, 2, 12, { vals: true }) }, {
    options: ["The lower bound of the time", "The upper bound of the time"],
    answer: 0,
    notes: { 1: "More time makes each hour's piece shorter. That is a smaller speed." },
  }),
  {
    id: "dv-far",
    say: "Going further in the same time is faster too.",
    enter: S => { keys(S, 3.4); road(S, 4, 12, { vals: true }); later(S, 1.2, S2 => road(S2, 4, 16)); later(S, 3.2, S2 => road(S2, 4, 16, { vals: true })); look(S) },
    cta: "", ctaAfter: 4.8,
  },
  watch("dv-rule", "So the biggest speed uses the biggest distance and the smallest time.", S => {
    keys(S, 3.4)
    road(S, 4, 16, { vals: true })
    S.eqFn = () => row([atom("r1", "\\text{Biggest speed}"), op("re1", "="), frac("rf1", atom("r1t", "\\text{biggest distance}"), atom("r1b", "\\text{smallest time}"))])
    look(S, ["eq"])
  }, 5),
  watch("dv-rule2", "The smallest speed is the other way round.", S => { alone(S); road(S, 4, 16, { vals: true }); S.eqFn = RULES; room(S, false, 6.6); look(S, ["eq"]) }, 5),

  ...inQuestion(Q_S22B, [
    qIntro("z1-intro", S => { keys(S, 3.4); road(S, 4.2, 352, { span: 370, tex: "352 \\text{ km}" }); S.eqFn = speedLine }),
    pickBeat("z1-pick", "For the upper bound of the speed, which bounds do we use?", S => { keys(S, 3.4); road(S, 4.2, 352, { span: 370, tex: "352 \\text{ km}" }); S.eqFn = speedLine }, {
      options: ["Upper bound of the distance, lower bound of the time", "Upper bound of both", "Lower bound of both"],
      answer: 0,
      notes: { 1: "More time makes the speed smaller. Use the smallest time.", 2: "Less distance makes the speed smaller. Use the biggest distance." },
    }),
    ask("z1-d", "What is the upper bound of the distance?", S => { keys(S, 3.4); road(S, 4.2, 352, { span: 370, tex: "352 \\text{ km}" }) }, {
      answer: 352.5, lead: words("Distance"), after: words(" km"), dec: true,
      slips: [
        { v: "353", say: "That's a whole kilometre more. Add half a kilometre." },
        { v: "351.5", say: "That's the lower bound. We want the upper bound." },
      ],
      walk: [
        { say: "It was to the nearest kilometre.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
        { say: "Add half a kilometre to $352$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = false } },
      ],
      then: S => road(S, 4.2, 352.5, { span: 370, tex: "352.5 \\text{ km}" }),
    }),
    ask("z1-t", "What is the lower bound of the time?", S => { keys(S, 3.4); road(S, 4.2, 352.5, { span: 370, tex: "352.5 \\text{ km}" }) }, {
      answer: 4.15, lead: words("Time"), after: words(" hours"), dec: true,
      slips: [
        { v: "4.1", say: "That takes away a whole $0.1$. Take away half of $0.1$." },
        { v: "4.25", say: "That's the upper bound of the time. We want the smallest time." },
      ],
      walk: [
        { say: "It was to the nearest $0.1$ hour. Half of that is $0.05$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
        { say: "Take $0.05$ away from $4.2$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = false } },
      ],
      then: S => road(S, 4.15, 352.5, { span: 370, tex: "352.5 \\text{ km}" }),
    }),
    ask("z1-ask", "Work out the upper bound for the average speed.", S => { keys(S, 3.4); road(S, 4.15, 352.5, { span: 370, tex: "352.5 \\text{ km}" }) }, {
      calc: true, ops: "÷", answer: 84.94, lead: undefined, dec: true, max: 8,
      form: (_S, box) => row([atom("sp", "\\text{Speed}"), op("se", "="), frac("sf", atom("st", "352.5"), atom("sb", "4.15")), op("se2", "="), box, atom("su", "\\text{ km/h}")]),
      accept: v => Math.abs(v - 352.5 / 4.15) <= 0.051,
      slips: [
        { v: "83.8", say: "That uses $352$ and $4.2$. Use the bounds you found." },
        { v: "85", say: "Give it to $3$ significant figures." },
        { v: "82.9", say: "That uses the upper bound of the time. The smallest time gives the biggest speed." },
      ],
      walk: [
        { say: "The distance goes on top.", show: S => { S.eqLit = ["st"] } },
        { say: "The time goes underneath.", show: S => { S.eqLit = ["sb"] } },
        { say: "Divide on your calculator and give $3$ significant figures.", show: S => { S.eqLit = [] } },
      ],
    }),
  ]),
  ...inQuestion(Q_S25, [
    qIntro("z2-intro", S => { keys(S, 3.4); zara(S); S.eqFn = speedLine }),
    pickBeat("z2-pick", "For the lower bound of her speed, which bounds do we use?", S => { keys(S, 3.4); zara(S); S.eqFn = speedLine }, {
      options: ["Lower bound of the distance, upper bound of the time", "Upper bound of the distance, lower bound of the time", "Lower bound of both"],
      answer: 0,
      notes: { 1: "That gives the biggest speed. We want the smallest.", 2: "Less time makes the speed bigger. Use the biggest time." },
    }),
    ask("z2-d", "What is the lower bound of the distance?", S => { keys(S, 3.4); zara(S) }, {
      answer: 497.5, lead: words("Distance"), after: words(" m"), dec: true,
      slips: [
        { v: "495", say: "That takes away a whole $5$. Take away half of $5$." },
        { v: "499.5", say: "That takes away half of $1$. It was to the nearest $5$ metres." },
        { v: "502.5", say: "That's the upper bound. We want the lower bound." },
      ],
      walk: [
        { say: "It was to the nearest $5$ metres. Half of $5$ is $2.5$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
        { say: "Take $2.5$ away from $500$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = false } },
      ],
    }),
    ask("z2-t", "What is the upper bound of the time?", S => { keys(S, 3.4); zara(S) }, {
      answer: 24.75, lead: words("Time"), after: words(" s"), dec: true,
      slips: [
        { v: "24.8", say: "That adds a whole $0.1$. Add half of $0.1$." },
        { v: "24.65", say: "That's the lower bound of the time. We want the biggest time." },
      ],
      walk: [
        { say: "Half of $0.1$ is $0.05$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
        { say: "Add $0.05$ to $24.7$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = false } },
      ],
    }),
    ask("z2-ask", "Work out the lower bound of her average speed.", S => { keys(S, 3.4); zara(S) }, {
      calc: true, ops: "÷", answer: 20.1, dec: true, max: 8,
      form: (_S, box) => row([atom("sp", "\\text{Speed}"), op("se", "="), frac("sf", atom("st", "497.5"), atom("sb", "24.75")), op("se2", "="), box, atom("su", "\\text{ m/s}")]),
      accept: v => Math.abs(v - 497.5 / 24.75) <= 0.0051,
      slips: [
        { v: "20.2", say: "That uses $500$ and $24.7$. Use the bounds you found." },
        { v: "20", say: "Give it to $3$ significant figures." },
        { v: "20.3", say: "That uses the lower bound of the time. The biggest time gives the smallest speed." },
      ],
      walk: [
        { say: "The smallest distance goes on top.", show: S => { S.eqLit = ["st"] } },
        { say: "The biggest time goes underneath.", show: S => { S.eqLit = ["sb"] } },
        { say: "Divide on your calculator and give $3$ significant figures.", show: S => { S.eqLit = [] } },
      ],
    }),
  ]),
  ...inQuestion(Q_W17A, [
    qIntro("z3-intro", S => { keys(S); plate(S, { inTex: "8 \\text{ cm}^2" }) }),
    ask("z3-ask", "What is the lower bound for the area?", S => { keys(S); plate(S, { inTex: "8 \\text{ cm}^2" }) }, {
      answer: 7.5, lead: words("Area"), after: "\\text{ cm}^2", dec: true,
      slips: [
        { v: "7", say: "That's a whole unit below. Take away half." },
        { v: "8.5", say: "That's the upper bound. We want the lower bound." },
      ],
      walk: [
        { say: "It was to the nearest $\\text{cm}^2$.", show: S => { if (S.rect) S.rect.lit = ["t", "r", "b", "l"] } },
        { say: "The lower bound is half a $\\text{cm}^2$ below $8$.", show: S => { if (S.rect) S.rect.lit = [] } },
      ],
    }),
  ]),
  ...inQuestion(Q_W17B, [
    qIntro("z4-intro", S => { keys(S, 3.4); plate(S, { hTex: "2", wTex: "?" }) }, { say: "Here is part (b) of the same question." }),
    watch("z4-rule", "The length is the area divided by the width.", S => {
      keys(S, 3.4)
      plate(S, { hTex: "2", wTex: "?" })
      S.eqFn = () => row([atom("lg", "\\text{Length}"), op("le", "="), frac("lf", atom("lt", "\\text{area}"), atom("lb", "\\text{width}"))])
      look(S, ["eq"])
    }, 4.4),
    pickBeat("z4-pick", "For the smallest length, which bounds do we use?", S => {
      keys(S, 3.4); plate(S, { hTex: "2", wTex: "?" })
      S.eqFn = () => row([atom("lg", "\\text{Length}"), op("le", "="), frac("lf", atom("lt", "\\text{area}"), atom("lb", "\\text{width}"))])
    }, {
      options: ["Smallest area, biggest width", "Smallest area, smallest width", "Biggest area, smallest width"],
      answer: 0,
      notes: { 1: "A narrower rectangle has to be longer. Make the width big.", 2: "That gives the longest length." },
    }),
    ask("z4-w", "What is the upper bound of the width?", S => { keys(S, 3.4); plate(S, { hTex: "2", wTex: "?", lit: ["l"] }) }, {
      answer: 2.5, lead: words("Width"), after: words(" cm"), dec: true,
      slips: [
        { v: "3", say: "That's a whole centimetre more. Add half a centimetre." },
        { v: "1.5", say: "That's the lower bound. We want the biggest width." },
      ],
      walk: [
        { say: "The width was to the nearest cm.", show: S => { if (S.rect) S.rect.lit = ["l"] } },
        { say: "Add half a centimetre to $2$.", show: S => { if (S.rect) S.rect.sh.t = 1 } },
      ],
      then: S => plate(S, { hTex: "2.5", wTex: "?", sh: 1 }),
    }),
    ask("z4-ask", "So what is the lower bound for the length?", S => { keys(S, 3.4); plate(S, { hTex: "2.5", wTex: "?", sh: 1, inTex: "7.5" }) }, {
      calc: true, ops: "÷", answer: 3, dec: true,
      form: (_S, box) => row([atom("lg", "\\text{Length}"), op("le", "="), frac("lf", atom("lt", "7.5"), atom("lb", "2.5")), op("le2", "="), box, atom("lu", "\\text{ cm}")]),
      slips: [
        { v: "5", say: "That uses the smallest width. A wide rectangle is shorter, so use $2.5$." },
        { v: "4", say: "That's $8 \\div 2$. Use the bounds." },
        { v: "3.4", say: "That uses the upper bound of the area. We want the smallest length." },
      ],
      walk: [
        { say: "The smallest area, $7.5$, goes on top.", show: S => { S.eqLit = ["lt"] } },
        { say: "The biggest width, $2.5$, goes underneath.", show: S => { S.eqLit = ["lb"] } },
      ],
      then: S => plate(S, { hTex: "2.5", wTex: "3", sh: 1, sw: -1, inTex: "7.5" }),
    }),
  ]),
]

// ── 7. Bounds from a perimeter ───────────────────────────────────────────

const WIDTH = "The width of a rectangle is $5.4$ cm, correct to the nearest $0.1$ cm."
const Q_S25A = `${WIDTH} (a) Write down the upper bound of the width of the rectangle.`
const Q_S25B = `${WIDTH} (b) The perimeter of the rectangle is $26.4$ cm, correct to the nearest $0.1$ cm. Calculate the lower bound of the length of the rectangle.`
const tile = (S: Scene, o: Parameters<typeof rect>[3] = {}) => rect(S, 7.8, 5.4, { wLo: 7.725, wHi: 7.8, hLo: 5.4, hHi: 5.45, hTex: "5.4", ...o })
const halfLine = (val: string) => row([atom("hp", "\\text{Half the perimeter}"), op("he", "="), atom("hv", val)])

const PERIM: Beat[] = [
  ...inQuestion(Q_S25A, [
    qIntro("p1-intro", S => { keys(S); tile(S) }),
    ask("p1-ask", "What is the upper bound of the width?", S => { keys(S); tile(S, { lit: ["l"] }) }, {
      answer: 5.45, lead: words("Width"), after: words(" cm"), dec: true,
      slips: [
        { v: "5.5", say: "That adds a whole $0.1$. Add half of $0.1$." },
        { v: "5.35", say: "That's the lower bound. We want the upper bound." },
      ],
      walk: [
        { say: "It was to the nearest $0.1$ cm. Half of that is $0.05$.", show: S => { if (S.rect) S.rect.lit = ["l"] } },
        { say: "Add $0.05$ to $5.4$.", show: S => { if (S.rect) S.rect.lit = [] } },
      ],
    }),
  ]),
  ...inQuestion(Q_S25B, [
    qIntro("p2-intro", S => { keys(S, 4.6); tile(S, { wTex: "?" }) }, { say: "Here is part (b) of the same question." }),
    {
      id: "p2-round",
      say: "The perimeter goes all the way round the four sides.",
      enter: S => { keys(S, 4.6); tile(S, { wTex: "?" }); walkRound(S); look(S) },
      cta: "", ctaAfter: 4.8,
    },
    {
      id: "p2-half",
      say: "Half the perimeter is one length and one width.",
      enter: S => { keys(S, 4.6); tile(S, { wTex: "?" }); walkRound(S, 1.1, ["b", "l"]); look(S) },
      cta: "", ctaAfter: 4.4,
    },
    ask("p2-lo", "What is the lower bound of the perimeter?", S => { keys(S, 4.6); tile(S, { wTex: "?", lit: ["b", "l"] }) }, {
      answer: 26.35, lead: words("Perimeter"), after: words(" cm"), dec: true,
      slips: [
        { v: "26.3", say: "That takes away a whole $0.1$. Take away half of $0.1$." },
        { v: "26.45", say: "That's the upper bound. We want the smallest perimeter." },
      ],
      walk: [
        { say: "It was to the nearest $0.1$ cm. Half of that is $0.05$.", show: S => { if (S.rect) S.rect.lit = ["t", "r", "b", "l"] } },
        { say: "Take $0.05$ away from $26.4$.", show: S => { if (S.rect) S.rect.lit = ["b", "l"] } },
      ],
    }),
    ask("p2-hp", "So half of the perimeter is at least what?", S => { keys(S, 4.6); tile(S, { wTex: "?", lit: ["b", "l"] }) }, {
      calc: true, ops: "÷", answer: 13.175, lead: "26.35 \\div 2", dec: true, max: 7,
      slips: [{ v: "13.2", say: "Keep every digit. Don't round in the middle of a question." }],
      walk: [
        { say: "One length and one width are half of the perimeter.", show: S => { if (S.rect) S.rect.lit = ["b", "l"] } },
        { say: "Halve $26.35$ on your calculator.", show: S => { if (S.rect) S.rect.lit = [] } },
      ],
    }),
    watch("p2-len", "Take the width away to leave the length.", S => {
      keys(S, 4.6)
      tile(S, { wTex: "?", lit: ["b"] })
      S.eqFn = () => row([atom("lg", "\\text{Length}"), op("le", "="), atom("lv", "13.175"), op("lm", "-"), atom("lw", "\\text{width}")])
      look(S, ["eq"])
    }, 4.6),
    pickBeat("p2-pick", "For the smallest length, which width do we take away?", S => {
      keys(S, 4.6); tile(S, { wTex: "?", lit: ["b"] })
      S.eqFn = () => row([atom("lg", "\\text{Length}"), op("le", "="), atom("lv", "13.175"), op("lm", "-"), atom("lw", "\\text{width}")])
    }, {
      options: ["The upper bound, $5.45$", "The lower bound, $5.35$"],
      answer: 0,
      notes: { 1: "Taking away less leaves more. We want the length small." },
    }),
    ask("p2-ask", "Work out the lower bound of the length.", S => { keys(S, 4.6); tile(S, { wTex: "?", hTex: "5.45", sh: 1, lit: ["b"] }) }, {
      calc: true, ops: "−", answer: 7.725, dec: true, max: 7,
      form: (_S, box) => row([atom("lg", "\\text{Length}"), op("le", "="), atom("lv", "13.175"), op("lm", "-"), atom("lw", "5.45"), op("le2", "="), box]),
      above: () => halfLine("13.175"),
      slips: [
        { v: "7.825", say: "That takes away the smallest width. Take away the biggest width." },
        { v: "7.8", say: "That uses the measured values. Use the bounds." },
        { v: "7.7", say: "Keep every digit. Don't round it." },
      ],
      walk: [
        { say: "Half the perimeter at its smallest is $13.175$.", show: S => { S.eqLit = ["lv"] } },
        { say: "Take away the biggest width, $5.45$.", show: S => { S.eqLit = ["lw"] } },
      ],
      then: S => tile(S, { wTex: "7.725", hTex: "5.45", sh: 1, sw: -1 }),
    }),
  ]),
]

// ── summary ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to work with bounds.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Halve the unit it was rounded to.",
          "Take the half away for the lower bound. Add it for the upper bound.",
          "A biggest total or area uses the upper bounds.",
          "A biggest difference is the biggest take away the smallest.",
          "A biggest division is the biggest over the smallest.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...BOUNDS, ...FINDING, ...ONE, ...ADDING, ...TAKING, ...AREAS, ...DIVIDING, ...PERIM, ...END]

const PARTS: [string, string][] = [
  ["lb-intro", "Upper and lower bounds"],
  ["st-intro", "Finding the bounds"],
  ["x1-intro", "Exam questions on bounds"],
  ["ad-intro", "Adding bounds"],
  ["df-intro", "Taking bounds away"],
  ["ar-intro", "Areas and perimeters"],
  ["dv-intro", "Dividing bounds"],
  ["p1-intro", "A length from a perimeter"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
