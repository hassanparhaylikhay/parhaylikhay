/**
 * Time, speed and rates (1.12 rates, 1.15 time, 1.16 money, 1.14 reading
 * a calculator's hours), on the number board.
 *
 * Time on a line of the day in minutes: count on to the next whole hour,
 * then whole hours, then the minutes left (hops over the line); back is
 * under the line. Two lines, one under the other, for two places' clocks.
 * An hour bar of 60 minutes for hours as decimals (a quarter is 15, a tenth
 * is 6). Rates, money and speed on a double number line: two scales that
 * match, and what is done to one is done to the other.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s24_12 Q8 (a) 2 h 44 min (b) 36 km/h; s20_12 Q10 (a) Bilal 2 h 13 min
 * (b) Sonia 12 49; s21_11 Q15(a) Abdul 12 56; s18_11 Q5(a) Dubai 07 30;
 * s24_11 Q10(b) fuel 16.2; w24_21 Q1(b) Basma 17.20; s21_11 Q12 kwacha 200;
 * s18_22 Q1(c) Henry 259; w24_12 Q8 Sophia 3 h 15 min; w17_11 Q6 Samantha
 * 11 km/h; s25_22 Q16 Kenya 95.2.
 *
 * Colours: the first scale blue, the second pink, hops and arrows yellow,
 * results white, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, type MRow, type MMark, type HopLine, type Verdict, BLUE, PINK, CHALK, YELLOW, resetBeat, hops, mbar, dline, later, groupNum, isCompact } from "./scene"
import { type Beat, look, watch, room, ask, askBoxes, inQuestion, qIntro, withSay, multiBox } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

/** A picture with room kept for the keypad (beside the working on a wide screen) and a line of working. */
const keys = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, true, eq, undefined, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const n = (v: number) => groupNum(v)
const D = "\\text{\\textdollar}"
const m = (v: number | string) => `${D}${v}`
const words = (t: string) => `\\text{${t}}`
const two = (v: number) => String(v).padStart(2, "0")
/** A clock time from minutes after midnight: 463 is 07 43. */
const T = (min: number) => `${two(Math.floor(min / 60) % 24)}\\,${two(min % 60)}`
const hm = (h: number, mi: number) => h * 60 + mi

/** Hours and minutes in two boxes: [ ] h [ ] min. */
const hmBoxes = (S: Scene): ENode => row([multiBox(S, 0), atom("th", words(" h ")), multiBox(S, 1), atom("tm", words(" min"))], 0.06)
/** A clock time in two boxes: [ ] [ ]. */
const clockBoxes = (S: Scene): ENode => row([multiBox(S, 0), atom("tc", "\\,"), multiBox(S, 1)], 0.1)
/** Judges hours and minutes (or a clock time) by the minutes they make; 60 or more minutes is not finished. */
const byMinutes = (want: number, slips: { h: number; m: number; say: string }[] = []) => (_S: Scene, [h, mi]: number[]): Verdict => {
  const slip = slips.find(x => x.h === h && x.m === mi)
  if (slip) return { v: "wrong", say: slip.say }
  if (mi >= 60 && h * 60 + mi === want) return { v: "notyet", say: "That's the right length, but $60$ minutes make an hour. Carry them into the hours." }
  if (h * 60 + mi === want && mi < 60) return { v: "right" }
  return { v: "wrong" }
}
const near = (ans: number, tol: number, ny?: { tol: number; say: string }) => (_S: Scene, v: number): Verdict => {
  if (Math.abs(v - ans) <= tol + 1e-9) return { v: "right" }
  if (ny && Math.abs(v - ans) <= ny.tol) return { v: "notyet", say: ny.say }
  return { v: "wrong" }
}

/** A line of clock times in minutes from `a` to `b` (whole hours): big marks on the hours. */
function timeLine(a: number, b: number, o: Partial<HopLine> & { at?: number[]; tick?: number } = {}): Partial<HopLine> {
  const at = o.at ?? []
  const numTex: Record<string, string> = {}
  for (const v of at) numTex[String(v)] = T(v)
  return { id: "t", a, b, every: 60, tick: o.tick ?? 5, col: YELLOW, nums: at, numTex, stagger: true, ...o }
}
/** A run of hops along the time line, labelled (forward above the line, back below it). */
const run = (from: number, hop: number, k: number, label: string, col = YELLOW) => ({ from, hop, n: k, nD: 0, col, label })
const minLab = (v: number) => `${v} \\text{ min}`
const hLab = (v: number) => `${v} \\text{ h}`

// ── 1. The 24-hour clock ─────────────────────────────────────────────────

const DAYNUMS = [0, 6, 12, 18, 24]
const dayTex: Record<string, string> = { 0: "00\\,00", 6: "06\\,00", 12: "12\\,00", 18: "18\\,00", 24: "24\\,00" }
function day(S: Scene, o: { pm?: boolean; pts?: { v: number; tex: string; col?: string }[]; runs?: ReturnType<typeof run>[]; nums?: number[]; tex?: Record<string, string> } = {}) {
  hops(S, [{
    id: "d", a: 0, b: 24, every: 6, tick: 1, col: BLUE, nums: o.nums ?? DAYNUMS, numTex: { ...dayTex, ...(o.tex ?? {}) },
    band: o.pm ? { from: 12, to: 24, col: PINK, t0: S.time + 0.3 } : null,
    pts: (o.pts ?? []).map(p => ({ ...p, t0: S.time + 0.4 })), runs: o.runs ?? [],
  }])
}

const CLOCK: Beat[] = [
  watch("tc-intro", "A day starts at midnight and runs for $24$ hours to the next midnight.", S => { keys(S); day(S) }, 4.6),
  watch("tc-12", "The *12-hour clock* counts to $12$ twice, with a.m. before midday and p.m. after it.", S => {
    keys(S); day(S, { pm: true, pts: [{ v: 6, tex: words("a.m."), col: BLUE }, { v: 18, tex: words("p.m."), col: PINK }] })
  }, 5.4),
  watch("tc-24", "The *24-hour clock* keeps counting after midday. So $3$ p.m. is $15\\,00$.", S => {
    keys(S); day(S, { pm: true, nums: [0, 6, 12, 15, 18, 24], tex: { 15: "15\\,00" }, runs: [run(12, 1, 3, "+3", PINK)] })
  }, 5.4),
  askBoxes("tc-315", "What is $3.15$ p.m. on the 24-hour clock?", S => { keys(S); day(S, { pm: true, nums: [0, 6, 12, 15, 18, 24], tex: { 15: "15\\,00" } }) }, {
    n: 2, shape: "time", typed: "15\n15", answer: 1515,
    check: (S2, v) => byMinutes(hm(15, 15), [{ h: 3, m: 15, say: "That's the 12-hour time. After midday, add $12$ to the hours." }])(S2, v),
    form: clockBoxes,
    walk: [
      { say: "p.m. is after midday, so add $12$ to the hours.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [15] } },
      { say: "The minutes stay the same.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [15] } },
    ],
  }),
  askBoxes("tc-940", "What is $9.40$ a.m. on the 24-hour clock?", S => { keys(S); day(S, { pm: true }) }, {
    n: 2, shape: "time", typed: "9\n40", answer: 940,
    check: (S2, v) => byMinutes(hm(9, 40), [{ h: 21, m: 40, say: "a.m. is before midday. Nothing is added." }])(S2, v),
    form: clockBoxes,
    walk: [
      { say: "a.m. is before midday.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [9] } },
      { say: "Before midday the hours stay the same. It is written with four figures.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [9] } },
    ],
    then: S => day(S, { pm: true, nums: [0, 6, 9, 12, 18, 24], tex: { 9: "09\\,40" } }),
  }),
]

// ── 2. How long ──────────────────────────────────────────────────────────

const F0 = hm(18, 45), F1 = hm(21, 20)
/** The film: 18 45 to 21 20, the runs found so far. */
function film(S: Scene, k: number, o: { pulse?: boolean } = {}) {
  const runs = [run(F0, 15, 1, minLab(15)), run(hm(19, 0), 60, 2, hLab(2)), run(hm(21, 0), 20, 1, minLab(20))].slice(0, k)
  hops(S, [timeLine(hm(18, 0), hm(21, 30), { at: [F0, hm(19, 0), hm(21, 0), F1], marks: [F0, F1], runs, n: 0 })])
  if (o.pulse && S.hops) S.hops.lines[0].band = { from: F0, to: F1, col: YELLOW, t0: S.time }
}

const HOWLONG: Beat[] = [
  watch("hl-intro", `A film starts at $${T(F0)}$ and ends at $${T(F1)}$. How long is it?`, S => { keys(S); film(S, 0) }, 4.8),
  watch("hl-way", "Count on from the start. Go to the next whole hour, then whole hours, then the minutes left.", S => { keys(S); film(S, 0) }, 5.2),
  ask("hl-1", `From $${T(F0)}$, how many minutes is it to $19\\,00$?`, S => { keys(S); film(S, 0) }, {
    calc: true, answer: 15, form: (_S, box) => row([box, atom("qm", words(" min"))]),
    slips: [{ v: "55", say: "$19\\,00$ is the next whole hour, only a few minutes on." }],
    walk: [
      { say: "An hour is $60$ minutes.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [F0, hm(19, 0)] } },
      { say: "$45$ minutes are gone. How many more make $60$?", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [F0] } },
    ],
    then: S => film(S, 1),
  }),
  ask("hl-2", "From $19\\,00$ to $21\\,00$ is how many whole hours?", S => { keys(S); film(S, 1) }, {
    answer: 2, form: (_S, box) => row([box, atom("qh", words(" h"))]),
    walk: [
      { say: "Each big mark is a whole hour.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [hm(19, 0), hm(20, 0), hm(21, 0)] } },
      { say: "Count the hops from $19\\,00$ to $21\\,00$.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [hm(19, 0), hm(21, 0)] } },
    ],
    then: S => film(S, 2),
  }),
  ask("hl-3", "From $21\\,00$ to $21\\,20$ is how many minutes?", S => { keys(S); film(S, 2) }, {
    answer: 20, form: (_S, box) => row([box, atom("qm", words(" min"))]),
    walk: [
      { say: "Both times are in the same hour.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [hm(21, 0), F1] } },
      { say: "Read the minutes.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [F1] } },
    ],
    then: S => film(S, 3),
  }),
  askBoxes("hl-tot", "So how long is the film?", S => { keys(S, 3.4); film(S, 3) }, {
    n: 2, shape: "time", typed: "2\n35", answer: 235,
    check: (S2, v) => byMinutes(155, [{ h: 2, m: 75, say: "$75$ minutes is more than an hour. Carry $60$ of them into the hours." }])(S2, v),
    above: () => row([atom("a1", minLab(15)), op("ap", "+"), atom("a2", hLab(2)), op("aq", "+"), atom("a3", minLab(20))]),
    form: hmBoxes,
    walk: [
      { say: "The whole hours make $2$ hours.", show: S => { S.eqLit = ["a2"] } },
      { say: "Then add the $15$ and $20$ minutes.", show: S => { S.eqLit = ["a1", "a3"] } },
    ],
  }),
  watch("hl-trap", "Taking the times away like normal numbers gives $2120 - 1845 = 275$. That is wrong, because an hour is $60$ minutes, not $100$.", S => {
    keys(S); film(S, 3)
    const t0 = S.time + 1.6
    S.eqFn = () => row([atom("a", "2120 - 1845 = 275", { strike: t0 })])
    look(S, ["eq"])
  }, 6.4),
]

// exam: s24_12 Q8(a)
const Q_S24A = `(a) A train leaves station A at $07\\,43$. The train arrives at station B at $10\\,27$. Work out the time the train takes to travel from station A to station B.`
const TR0 = hm(7, 43), TR1 = hm(10, 27)
function train(S: Scene, k: number) {
  const runs = [run(TR0, 17, 1, minLab(17)), run(hm(8, 0), 60, 2, hLab(2)), run(hm(10, 0), 27, 1, minLab(27))].slice(0, k)
  hops(S, [timeLine(hm(7, 0), hm(11, 0), { at: [TR0, hm(8, 0), hm(10, 0), TR1], marks: [TR0, TR1], runs })])
}
// exam: s20_12 Q10(a)
const Q_S20A = "(a) Bilal goes for a cycle ride. He starts at $3$ pm. He finishes at $5.38$ pm. He has a total of $25$ minutes rest during the ride. Work out how long, in hours and minutes, he spends cycling."
const B0 = hm(15, 0), B1 = hm(17, 38)
function bilal(S: Scene, k: number) {
  const runs = [run(B0, 60, 2, hLab(2)), run(hm(17, 0), 38, 1, minLab(38)), run(B1, -25, 1, minLab(25), PINK)].slice(0, k)
  hops(S, [timeLine(hm(15, 0), hm(18, 0), { at: [B0, hm(17, 0), B1], marks: [B0, B1], runs })])
}
// exam: s21_11 Q15(a)
const Q_S21A = "Two villages, Foxby and Glanton, are joined by a footpath and a road. (a) Abdul walks along the footpath from Foxby to Glanton. He walks for $2$ hours $14$ minutes and arrives at Glanton at $15\\,10$. Calculate the time Abdul left Foxby."
const A1 = hm(15, 10)
function abdul(S: Scene, k: number) {
  const runs = [run(A1, -60, 2, hLab(2), PINK), run(hm(13, 10), -10, 1, minLab(10), PINK), run(hm(13, 0), -4, 1, minLab(4), PINK)].slice(0, k)
  hops(S, [timeLine(hm(12, 0), hm(15, 30), { at: [A1, ...(k >= 1 ? [hm(13, 10)] : []), ...(k >= 2 ? [hm(13, 0)] : []), ...(k >= 3 ? [hm(12, 56)] : [])], marks: [A1], runs })])
}
// exam: s18_11 Q5(a)
const Q_S18A = "A plane leaves London on a flight to Dubai. (a) The plane lands in Dubai where the local time is $17\\,20$. The flight time is $6$ hours $50$ minutes. The local time in Dubai is $3$ hours ahead of the local time in London. Calculate the local time in London when the flight left."
const DU = hm(17, 20), LO = hm(14, 20)
function clocks(S: Scene, k: number) {
  const runs = [run(LO, -60, 6, hLab(6), PINK), run(hm(8, 20), -50, 1, minLab(50), PINK)].slice(0, Math.max(0, k - 1))
  hops(S, [
    timeLine(hm(10, 0), hm(18, 0), { id: "du", name: "Dubai", col: BLUE, at: [DU], marks: [DU] }),
    timeLine(hm(7, 0), hm(15, 0), { id: "lo", name: "London", col: PINK, at: [...(k >= 1 ? [LO] : []), ...(k >= 2 ? [hm(8, 20)] : []), ...(k >= 3 ? [hm(7, 30)] : [])], marks: k >= 1 ? [LO] : [], runs }),
  ])
  if (k >= 1 && S.hops) S.hops.joins = [{ v: DU, t0: S.time + 0.3 }]
}

const HOWLONG_X: Beat[] = [
  ...inQuestion(Q_S24A, [
    qIntro("x1-intro", S => { keys(S); train(S, 0) }),
    ask("x1-a", "How many minutes from $07\\,43$ to the next whole hour?", S => { keys(S); train(S, 0) }, {
      calc: true, answer: 17, form: (_S, box) => row([box, atom("qm", words(" min"))]),
      slips: [{ v: "57", say: "The next whole hour is $08\\,00$, only a few minutes on." }],
      walk: [
        { say: "The next whole hour is $08\\,00$.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [TR0, hm(8, 0)] } },
        { say: "$43$ minutes are gone. How many more make $60$?", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [TR0] } },
      ],
      then: S => train(S, 1),
    }),
    askBoxes("x1-b", "From $08\\,00$, count the whole hours and then the minutes to $10\\,27$.", S => { keys(S); train(S, 1) }, {
      n: 2, shape: "time", typed: "2\n27", answer: 227, check: (S2, v) => byMinutes(147)(S2, v), form: hmBoxes,
      walk: [
        { say: "$08\\,00$ to $10\\,00$ is whole hours.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [hm(8, 0), hm(10, 0)] } },
        { say: "Then $10\\,00$ to $10\\,27$.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [hm(10, 0), TR1] } },
      ],
      then: S => train(S, 3),
    }),
    askBoxes("x1-tot", "So how long does the train take?", S => { keys(S, 3.4); train(S, 3) }, {
      n: 2, shape: "time", typed: "2\n44", answer: 244,
      check: (S2, v) => byMinutes(164, [{ h: 3, m: 84, say: "That takes the times away like normal numbers. An hour is $60$ minutes." }, { h: 2, m: 84, say: "That takes the times away like normal numbers. An hour is $60$ minutes." }])(S2, v),
      above: () => row([atom("a1", minLab(17)), op("ap", "+"), atom("a2", hLab(2)), op("aq", "+"), atom("a3", minLab(27))]),
      form: hmBoxes,
      walk: [
        { say: "The whole hours make $2$ hours.", show: S => { S.eqLit = ["a2"] } },
        { say: "Then add the $17$ and $27$ minutes.", show: S => { S.eqLit = ["a1", "a3"] } },
      ],
    }),
  ]),
  ...inQuestion(Q_S20A, [
    qIntro("x2-intro", S => { keys(S); bilal(S, 0) }),
    askBoxes("x2-a", "First, how long is it from $3$ pm to $5.38$ pm?", S => { keys(S); bilal(S, 0) }, {
      n: 2, shape: "time", typed: "2\n38", answer: 238, check: (S2, v) => byMinutes(158)(S2, v), form: hmBoxes,
      walk: [
        { say: "$3$ pm is $15\\,00$, a whole hour. Count whole hours to $17\\,00$.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [B0, hm(17, 0)] } },
        { say: "Then the minutes to $17\\,38$.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [hm(17, 0), B1] } },
      ],
      then: S => bilal(S, 2),
    }),
    askBoxes("x2-b", "He rests for $25$ minutes of that. How long does he spend cycling?", S => { keys(S); bilal(S, 3) }, {
      n: 2, shape: "time", typed: "2\n13", answer: 213,
      check: (S2, v) => byMinutes(133, [{ h: 3, m: 3, say: "The rest is not cycling, so it comes off." }])(S2, v),
      form: hmBoxes,
      walk: [
        { say: "The ride was $2$ hours $38$ minutes.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [B0, B1] } },
        { say: "Take $25$ minutes off the $38$ minutes.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [B1, B1 - 25] } },
      ],
    }),
  ]),
  ...inQuestion(Q_S21A, [
    qIntro("x3-intro", S => { keys(S); abdul(S, 0) }),
    watch("x3-back", "He arrives at $15\\,10$, so count back from there.", S => { keys(S); abdul(S, 0) }, 4.2),
    askBoxes("x3-a", "Count back $2$ hours from $15\\,10$. What time is it?", S => { keys(S); abdul(S, 0) }, {
      n: 2, shape: "time", typed: "13\n10", answer: 1310, check: (S2, v) => byMinutes(hm(13, 10), [{ h: 17, m: 10, say: "Count back, not on. He left before he arrived." }])(S2, v), form: clockBoxes,
      walk: [
        { say: "Back $1$ hour is $14\\,10$.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [A1, hm(14, 10)] } },
        { say: "Back one more hour.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [hm(14, 10)] } },
      ],
      then: S => abdul(S, 1),
    }),
    askBoxes("x3-b", "Now count back $14$ minutes, $10$ to $13\\,00$ and then $4$ more. When did he leave?", S => { keys(S); abdul(S, 2) }, {
      n: 2, shape: "time", typed: "12\n56", answer: 1256,
      check: (S2, v) => byMinutes(hm(12, 56), [{ h: 13, m: 4, say: "$13\\,00$ back $4$ minutes goes into the hour before, $12\\,\\ldots$" }, { h: 12, m: 96, say: "An hour is $60$ minutes, not $100$." }])(S2, v),
      form: clockBoxes,
      walk: [
        { say: "Back $10$ minutes is $13\\,00$.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [hm(13, 0)] } },
        { say: "$4$ minutes before $13\\,00$ is in the hour before, at $60 - 4$ minutes past $12$.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [hm(13, 0), hm(12, 0)] } },
      ],
      then: S => abdul(S, 3),
    }),
  ]),
  ...inQuestion(Q_S18A, [
    qIntro("x4-intro", S => { keys(S); clocks(S, 0) }),
    watch("x4-lines", "Here are the two clocks. London is $3$ hours behind Dubai.", S => { keys(S); clocks(S, 0) }, 4.8),
    askBoxes("x4-a", "When the plane lands, what time is it in London?", S => { keys(S); clocks(S, 0) }, {
      n: 2, shape: "time", typed: "14\n20", answer: 1420, check: (S2, v) => byMinutes(LO, [{ h: 20, m: 20, say: "London is behind Dubai: its clocks show an earlier time." }])(S2, v), form: clockBoxes,
      walk: [
        { say: "Dubai is $3$ hours ahead of London.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [DU] } },
        { say: "So London shows $3$ hours less.", show: S => { const l = S.hops?.lines[1]; if (l) l.marks = [LO] } },
      ],
      then: S => clocks(S, 1),
    }),
    askBoxes("x4-b", "The flight took $6$ hours $50$ minutes. Count back on London's clock. When did it leave?", S => { keys(S); clocks(S, 2) }, {
      n: 2, shape: "time", typed: "7\n30", answer: 730,
      check: (S2, v) => byMinutes(hm(7, 30), [{ h: 10, m: 30, say: "That is Dubai's time. The question asks for London's." }])(S2, v), form: clockBoxes,
      walk: [
        { say: "Back $6$ hours from $14\\,20$ is $08\\,20$.", show: S => { const l = S.hops?.lines[1]; if (l) l.marks = [LO, hm(8, 20)] } },
        { say: "Then back $50$ minutes.", show: S => { const l = S.hops?.lines[1]; if (l) l.marks = [hm(8, 20)] } },
      ],
      then: S => clocks(S, 3),
    }),
  ]),
]

// ── 3. Hours as decimals ─────────────────────────────────────────────────

/** The hour bar: 60 minutes cut into `k` equal blocks; `lit` blocks lit; values written in. */
function hourBar(S: Scene, k: number, o: { lit?: number[]; vals?: boolean; marks?: MMark[]; pulse?: boolean } = {}) {
  const w = 60 / k
  mbar(S, [{ id: "h", line: 0, start: 0, n: k, w, col: BLUE, lit: o.lit, vals: o.vals ? Array(k).fill(String(w)) : undefined, pulse: o.pulse }], {
    span: 60, lines: 1, marks: [{ line: 0, at: 0, bot: "0" }, { line: 0, at: 60, top: words("1 hour"), bot: "60 \\text{ min}" }, ...(o.marks ?? [])],
  })
}

const DECIMAL: Beat[] = [
  watch("hd-intro", "An hour is $60$ minutes, not $100$.", S => { keys(S); hourBar(S, 1) }, 4),
  watch("hd-half", "Half an hour is $30$ minutes. So $2.5$ hours is $2$ hours $30$ minutes.", S => { keys(S); hourBar(S, 2, { lit: [0], vals: true, marks: [{ line: 0, at: 30, top: "0.5 \\text{ h}", col: YELLOW }] }) }, 5.2),
  ask("hd-q", "A quarter of an hour is how many minutes?", S => { keys(S); hourBar(S, 4, { lit: [0], marks: [{ line: 0, at: 15, top: "0.25 \\text{ h}", col: YELLOW }] }) }, {
    calc: true, answer: 15, form: (_S, box) => row([atom("ql", "0.25 \\text{ h}"), op("qe", "="), box, atom("qm", words(" min"))]),
    slips: [{ v: "25", say: "That treats an hour as $100$ minutes. It is $60$." }],
    walk: [
      { say: "The hour is cut into $4$ equal blocks.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
      { say: "Share $60$ minutes into $4$.", show: S => { const r = S.mbar?.rows[0]; if (r) { r.pulse = false; r.lit = [0] } } },
    ],
    then: S => hourBar(S, 4, { lit: [0], vals: true, marks: [{ line: 0, at: 15, top: "0.25 \\text{ h}", col: YELLOW }] }),
  }),
  ask("hd-tenth", "A tenth of an hour, $0.1$ h, is how many minutes?", S => { keys(S); hourBar(S, 10, { lit: [0], marks: [{ line: 0, at: 6, top: "0.1 \\text{ h}", col: YELLOW }] }) }, {
    calc: true, answer: 6, form: (_S, box) => row([atom("ql", "0.1 \\text{ h}"), op("qe", "="), box, atom("qm", words(" min"))]),
    slips: [{ v: "10", say: "That treats an hour as $100$ minutes. It is $60$." }],
    walk: [
      { say: "The hour is cut into $10$ equal blocks.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
      { say: "Share $60$ minutes into $10$.", show: S => { const r = S.mbar?.rows[0]; if (r) { r.pulse = false; r.lit = [0] } } },
    ],
    then: S => hourBar(S, 10, { lit: [0], vals: true, marks: [{ line: 0, at: 6, top: "0.1 \\text{ h}", col: YELLOW }] }),
  }),
  ask("hd-04", "So $0.4$ h is how many minutes?", S => { keys(S); hourBar(S, 10, { lit: [0, 1, 2, 3], vals: true, marks: [{ line: 0, at: 24, top: "0.4 \\text{ h}", col: YELLOW }] }) }, {
    calc: true, answer: 24, form: (_S, box) => row([atom("ql", "0.4 \\text{ h}"), op("qe", "="), box, atom("qm", words(" min"))]),
    slips: [{ v: "40", say: "That treats an hour as $100$ minutes. Each tenth is $6$ minutes." }],
    walk: [
      { say: "Each tenth of an hour is $6$ minutes.", show: S => { const r = S.mbar?.rows[0]; if (r) r.lit = [0] } },
      { say: "$0.4$ is four tenths.", show: S => { const r = S.mbar?.rows[0]; if (r) r.lit = [0, 1, 2, 3] } },
    ],
  }),
  watch("hd-calc", "A calculator gives hours as a decimal. $3.25$ hours is $3$ hours and a quarter, which is $3$ hours $15$ minutes, not $3$ hours $25$ minutes.", S => { keys(S); hourBar(S, 4, { lit: [0], vals: true, marks: [{ line: 0, at: 15, top: "0.25 \\text{ h}", col: YELLOW }] }) }, 6.4),
  ask("hd-45", "Now the other way. What decimal of an hour is $45$ minutes?", S => { keys(S); hourBar(S, 4, { lit: [0, 1, 2], vals: true }) }, {
    calc: true, dec: true, ops: "÷", answer: 0.75, form: (_S, box) => row([atom("ql", "45 \\text{ min}"), op("qe", "="), box, atom("qh", words(" h"))]),
    slips: [{ v: "0.45", say: "That treats an hour as $100$ minutes. $45$ out of $60$ is three quarters." }],
    walk: [
      { say: "$45$ minutes is three blocks of $15$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.lit = [0, 1, 2] } },
      { say: "Three quarters of an hour. Or divide $45$ by $60$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
    ],
  }),
]

// ── 4. Rates ─────────────────────────────────────────────────────────────

type Pair = { id: string; b: number; aTex: string; bTex: string; ask?: "a" | "b"; pulse?: boolean; col?: string }
type Hop = { from: string; to: string; tex: string }
const DL = (aName: string, bName: string, bMax: number, pairs: Pair[], hopsIn: Hop[] = [], even = false) => (S: Scene) => dline(S, { aName, bName, bMax, pairs, hops: hopsIn, even })
const pulsePair = (id: string) => (S: Scene) => { for (const p of S.dline?.pairs ?? []) p.pulse = p.id === id }

const pay = (k: 0 | 1 | 2) => DL("dollars", "hours", 6, [
  { id: "p1", b: 1, aTex: "12", bTex: "1" },
  ...(k >= 1 ? [{ id: "p5", b: 5, aTex: "60", bTex: "5", ask: k === 1 ? ("a" as const) : undefined }] : []),
], k >= 1 ? [{ from: "p1", to: "p5", tex: "\\times 5" }] : [])

const RATES: Beat[] = [
  watch("rt-intro", `*Per* means for each one. $${m(12)}$ per hour means $${m(12)}$ for each hour worked.`, S => { keys(S); pay(0)(S) }, 5.2),
  watch("rt-lines", "The two lines match. The dollars on top go with the hours under them.", S => { keys(S); pay(0)(S); later(S, 0.5, pulsePair("p1")) }, 5),
  ask("rt-5", "Work $5$ hours instead of $1$. How much is the pay?", S => { keys(S); pay(1)(S) }, {
    calc: true, answer: 60, form: (_S, box) => row([atom("ql", words("Pay")), op("qe", "="), atom("qd", D), box]),
    slips: [{ v: "17", say: "Each hour is paid $\\text{\\textdollar}12$. Five hours is five lots of it." }],
    walk: [
      { say: "$5$ hours is $5$ times $1$ hour.", show: pulsePair("p5") },
      { say: "Do the same to the dollars, times $5$.", show: pulsePair("p1") },
    ],
    then: S => pay(2)(S),
  }),
  watch("rt-same", "Whatever is done to one line is done to the other. That keeps the rate the same.", S => { keys(S); pay(2)(S) }, 5),
]

// exam: s24_11 Q10(b)
const Q_S24B = "(b) The car uses $5.4$ litres of fuel for every $100$ km travelled. Calculate the amount of fuel that the car will use on a journey of $300$ km."
const fuel = (k: 0 | 1 | 2) => DL("litres", "km", 340, [
  { id: "f1", b: 100, aTex: "5.4", bTex: "100" },
  ...(k >= 1 ? [{ id: "f3", b: 300, aTex: "16.2", bTex: "300", ask: k === 1 ? ("a" as const) : undefined }] : []),
], k >= 1 ? [{ from: "f1", to: "f3", tex: "\\times 3" }] : [])
// exam: w24_21 Q1(b)
const Q_W24 = `(b) Basma employs $5$ sales assistants and $2$ supervisors. On one particular week, the $5$ sales assistants each work for $30$ hours and the $2$ supervisors each work for $38$ hours. For that week, the total amount Basma pays these $7$ employees is $${m("3324.70")}$. Basma pays each sales assistant $${m("13.45")}$ per hour. Calculate the amount Basma pays each supervisor per hour.`
/** Basma's pay bill: the assistants' part and the supervisors' part. */
function bill(S: Scene, k: number) {
  const rows: MRow[] = [
    { id: "as", line: 0, start: 0, n: 1, w: 2017.5, col: BLUE, vals: [k >= 1 ? m("2017.50") : words("assistants")] },
    { id: "su", line: 0, start: 2017.5, n: 1, w: 1307.2, col: PINK, vals: [k >= 3 ? `${m("1307.20")} \\text{ for } 76 \\text{ h}` : k >= 2 ? m("1307.20") : words("supervisors")] },
  ]
  mbar(S, rows, {
    span: 3324.7 * 1.02, lines: 1,
    // a short phone keeps the bar alone: the card has the total
    braces: isCompact(S) && S.h < 700 ? [] : [{ line: 0, from: 0, to: 3324.7, side: "up", tex: m("3324.70"), col: CHALK }],
  })
}

const RATES_X: Beat[] = [
  ...inQuestion(Q_S24B, [
    qIntro("x5-intro", S => { keys(S); fuel(0)(S) }),
    ask("x5-ask", "$300$ km is how many lots of $100$ km? Do the same to the litres.", S => { keys(S); fuel(1)(S) }, {
      calc: true, dec: true, ops: "×", answer: 16.2, form: (_S, box) => row([atom("ql", words("Fuel")), op("qe", "="), box, atom("qu", words(" litres"))]),
      slips: [{ v: "1.8", say: "That divides by $3$. More km uses more fuel, so multiply." }, { v: "1620", say: "Check the point: $5.4 \\times 3$." }],
      walk: [
        { say: "$300$ km is $3$ lots of $100$ km.", show: pulsePair("f3") },
        { say: "So the fuel is $3$ lots of $5.4$ litres.", show: pulsePair("f1") },
      ],
      then: S => fuel(2)(S),
    }),
  ]),
  ...inQuestion(Q_W24, [
    qIntro("x6-intro", S => { keys(S); bill(S, 0) }),
    ask("x6-as", "First, how much are the $5$ sales assistants paid altogether?", S => { keys(S); bill(S, 0) }, {
      calc: true, dec: true, ops: "×", answer: 2017.5, form: (_S, box) => row([atom("ql", words("Assistants")), op("qe", "="), atom("qd", D), box]),
      slips: [{ v: "403.5", say: "That's one assistant. There are $5$ of them." }, { v: "67.25", say: "Each assistant works $30$ hours too." }],
      walk: [
        { say: "Each assistant works $30$ hours at $\\text{\\textdollar}13.45$ per hour.", show: S => { const r = S.mbar?.rows.find(x => x.id === "as"); if (r) r.pulse = true } },
        { say: "There are $5$ of them.", show: S => { const r = S.mbar?.rows.find(x => x.id === "as"); if (r) r.pulse = true }, tex: "5 \\times 30 \\times 13.45" },
      ],
      then: S => bill(S, 1),
    }),
    ask("x6-su", "What is left of the bill for the supervisors?", S => { keys(S); bill(S, 1) }, {
      calc: true, dec: true, ops: "−", answer: 1307.2, form: (_S, box) => row([atom("ql", words("Supervisors")), op("qe", "="), atom("qd", D), box]),
      walk: [
        { say: "The whole bill is $\\text{\\textdollar}3324.70$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "su"); if (r) r.pulse = true } },
        { say: "Take away the assistants' part.", show: S => { const r = S.mbar?.rows.find(x => x.id === "as"); if (r) r.pulse = true } },
      ],
      then: S => bill(S, 2),
    }),
    ask("x6-h", "How many hours do the $2$ supervisors work altogether?", S => { keys(S); bill(S, 2) }, {
      calc: true, answer: 76, form: (_S, box) => row([box, atom("qh", words(" hours"))]),
      slips: [{ v: "38", say: "That's one supervisor. There are $2$." }],
      walk: [
        { say: "Each supervisor works $38$ hours.", show: S => { const r = S.mbar?.rows.find(x => x.id === "su"); if (r) r.pulse = true } },
        { say: "There are $2$ of them.", show: S => { const r = S.mbar?.rows.find(x => x.id === "su"); if (r) r.pulse = true } },
      ],
      then: S => bill(S, 3),
    }),
    ask("x6-ask", "So how much is each supervisor paid per hour?", S => { keys(S); bill(S, 3) }, {
      calc: true, dec: true, ops: "÷", answer: 17.2, form: (_S, box) => row([atom("qd", D), box, atom("qh", words(" per hour"))]),
      slips: [{ v: "34.4", say: "That shares it into $38$ hours. The two supervisors work $76$ hours." }],
      walk: [
        { say: "$\\text{\\textdollar}1307.20$ is paid for $76$ hours.", show: S => { const r = S.mbar?.rows.find(x => x.id === "su"); if (r) r.pulse = true } },
        { say: "Per hour means for each one hour: share it into $76$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "su"); if (r) r.pulse = true } },
      ],
    }),
  ]),
]

// ── 5. Money ─────────────────────────────────────────────────────────────

const rupee = (k: 0 | 1 | 2 | 3) => DL("rupees", "dollars", 11, [
  { id: "r1", b: 1, aTex: "280", bTex: "1" },
  ...(k >= 1 ? [{ id: "r5", b: 5, aTex: n(1400), bTex: "5", ask: k === 1 ? ("a" as const) : undefined }] : []),
  ...(k >= 2 ? [{ id: "r10", b: 10, aTex: n(2800), bTex: "10", ask: k === 2 ? ("b" as const) : undefined }] : []),
], [...(k >= 1 ? [{ from: "r1", to: "r5", tex: "\\times 5" }] : []), ...(k >= 3 ? [{ from: "r1", to: "r10", tex: "\\times 10" }] : [])])

const MONEY: Beat[] = [
  watch("mo-intro", `An *exchange rate* says what one unit of money is worth in another. Here, $${m(1)}$ buys $280$ rupees.`, S => { keys(S); rupee(0)(S) }, 5.6),
  ask("mo-5", `How many rupees do you get for $${m(5)}$?`, S => { keys(S); rupee(1)(S) }, {
    calc: true, answer: 1400, form: (_S, box) => row([box, atom("qu", words(" rupees"))]),
    slips: [{ v: "56", say: "Each dollar buys $280$ rupees. Five dollars buy five lots." }],
    walk: [
      { say: "$5$ dollars is $5$ times $1$ dollar.", show: pulsePair("r5") },
      { say: "So times the rupees by $5$ too.", show: pulsePair("r1") },
    ],
  }),
  ask("mo-back", "Going back: how many dollars is $2800$ rupees?", S => { keys(S); rupee(2)(S) }, {
    calc: true, answer: 10, form: (_S, box) => row([atom("qd", D), box]),
    slips: [{ v: "784000", say: "Going back to dollars, divide by $280$. A dollar is worth many rupees." }],
    walk: [
      { say: "Each dollar is $280$ rupees.", show: pulsePair("r1") },
      { say: "How many lots of $280$ make $2800$?", show: pulsePair("r10") },
    ],
    then: S => rupee(3)(S),
  }),
  watch("mo-rule", "Into rupees, multiply by $280$. Back into dollars, divide by $280$.", S => {
    keys(S); rupee(3)(S)
    S.eqFn = () => row([atom("a", "\\text{dollars} \\xrightarrow{\\;\\times 280\\;} \\text{rupees} \\xrightarrow{\\;\\div 280\\;} \\text{dollars}")])
    look(S, ["eq"])
  }, 5.4),
]

// exam: s21_11 Q12
const Q_S21B = `Bernard bought a game in the USA for $${m(15)}$. Alice bought the same game in Zambia and paid the equivalent price in Zambian kwacha (ZK). Exchange Rate: $1 \\text{ ZK} = ${m("0.075")}$. Calculate the price that Alice paid.`
const kwacha = (k: number) => DL("dollars", "ZK", 220, [
  { id: "k1", b: 1, aTex: "0.075", bTex: "1" },
  ...(k >= 1 ? [{ id: "k10", b: 10, aTex: "0.75", bTex: "10", ask: k === 1 ? ("b" as const) : undefined }] : []),
  ...(k >= 2 ? [{ id: "k200", b: 200, aTex: "15", bTex: "200", ask: k <= 3 ? ("b" as const) : undefined }] : []),
], [...(k >= 1 ? [{ from: "k1", to: "k10", tex: "\\times 10" }] : []), ...(k >= 3 ? [{ from: "k10", to: "k200", tex: "\\times 20" }] : [])], true)
// exam: s18_22 Q1(c)
const Q_S18B = `(c) The exchange rate between dollars ($${D}$) and euros (€) is $${m(1)} = $ €$0.44$. Henry changes $${m(850)}$ to euros for his holiday. He spends €$260$ when he is on holiday. He changes the rest of the money back to dollars at the same exchange rate. Calculate how much money in dollars he receives. Give your answer correct to the nearest dollar.`
const henry = (k: number) => DL("euros", "dollars", 920, [
  { id: "h1", b: 1, aTex: "0.44", bTex: "1" },
  { id: "h850", b: 850, aTex: k >= 1 ? "374" : "?", bTex: "850", ask: k === 0 ? ("a" as const) : undefined },
  ...(k >= 2 ? [{ id: "h114", b: 114 / 0.44, aTex: "114", bTex: k >= 3 ? "259" : "?", ask: k === 2 ? ("b" as const) : undefined }] : []),
], [], true)

const MONEY_X: Beat[] = [
  ...inQuestion(Q_S21B, [
    qIntro("x7-intro", S => { keys(S); kwacha(0)(S) }),
    ask("x7-10", `How many kwacha make $${m("0.75")}$?`, S => { keys(S); kwacha(1)(S) }, {
      calc: true, dec: true, ops: "÷", answer: 10, form: (_S, box) => row([box, atom("qu", words(" ZK"))]),
      walk: [
        { say: "Each kwacha is worth $\\text{\\textdollar}0.075$.", show: pulsePair("k1") },
        { say: "$0.75$ is $10$ times $0.075$.", show: pulsePair("k10") },
      ],
    }),
    ask("x7-20", `$${m(15)}$ is how many lots of $${m("0.75")}$?`, S => { keys(S); kwacha(2)(S) }, {
      calc: true, dec: true, ops: "÷", answer: 20, form: (_S, box) => row([box, atom("qu", words(" lots"))]),
      walk: [
        { say: "$4$ lots of $0.75$ make $3$.", show: pulsePair("k10") },
        { say: "So $20$ lots make $15$? Check: $3 \\times 5 = 15$.", show: pulsePair("k200") },
      ],
      then: S => kwacha(3)(S),
    }),
    ask("x7-ask", "So what price did Alice pay in kwacha?", S => { keys(S); kwacha(3)(S) }, {
      calc: true, answer: 200, form: (_S, box) => row([box, atom("qu", words(" ZK"))]),
      slips: [{ v: "1.125", say: "That multiplies by $0.075$. A kwacha is worth less than a dollar, so there are more of them." }],
      walk: [
        { say: "$\\text{\\textdollar}0.75$ is $10$ kwacha.", show: pulsePair("k10") },
        { say: "Do the same $\\times 20$ to the kwacha.", show: pulsePair("k200") },
      ],
      then: S => kwacha(4)(S),
    }),
  ]),
  ...inQuestion(Q_S18B, [
    qIntro("x8-intro", S => { keys(S); henry(0)(S) }),
    ask("x8-eur", `How many euros does Henry get for $${m(850)}$?`, S => { keys(S); henry(0)(S) }, {
      calc: true, dec: true, ops: "×", answer: 374, form: (_S, box) => row([box, atom("qu", words(" euros"))]),
      slips: [{ v: "1931.82", say: "That divides. Each dollar buys $0.44$ euros, so multiply." }],
      walk: [
        { say: "Each dollar buys €$0.44$.", show: pulsePair("h1") },
        { say: "$850$ dollars buy $850$ times as much.", show: pulsePair("h850") },
      ],
      then: S => henry(1)(S),
    }),
    ask("x8-left", "He spends €$260$. How many euros are left?", S => { keys(S); henry(1)(S) }, {
      answer: 114, form: (_S, box) => row([box, atom("qu", words(" euros"))]),
      walk: [
        { say: "He had €$374$.", show: pulsePair("h850") },
        { say: "Take away the €$260$ he spends.", show: pulsePair("h850") },
      ],
      then: S => henry(2)(S),
    }),
    ask("x8-ask", "He changes them back. How many dollars, to the nearest dollar?", S => { keys(S); henry(2)(S) }, {
      calc: true, dec: true, ops: "÷", answer: 259, check: near(259, 0, { tol: 0.5, say: "Nearly. Give it to the nearest dollar." }), form: (_S, box) => row([atom("qd", D), box]),
      slips: [{ v: "50.16", say: "That multiplies by $0.44$ again. Going back to dollars, divide." }],
      walk: [
        { say: "Each dollar is €$0.44$.", show: pulsePair("h1") },
        { say: "How many lots of $0.44$ make $114$? Divide.", show: pulsePair("h114") },
      ],
      then: S => henry(3)(S),
    }),
  ]),
]

// ── 6. Speed ─────────────────────────────────────────────────────────────

const cyc = (k: 0 | 1 | 2) => DL("km", "minutes", 66, [
  { id: "c30", b: 30, aTex: "10", bTex: "30" },
  ...(k >= 1 ? [{ id: "c60", b: 60, aTex: "20", bTex: "60", ask: k === 1 ? ("a" as const) : undefined }] : []),
], k >= 1 ? [{ from: "c30", to: "c60", tex: "\\times 2" }] : [])
// exam: s24_12 Q8(b)
const Q_S24C = "(b) A bus leaves the bus station at $06\\,25$. It arrives at the airport at $07\\,05$. The distance from the bus station to the airport is $24$ km. Calculate the average speed of the bus for this journey. Give your answer in km/h."
const bus = (k: number) => DL("km", "minutes", 66, [
  { id: "b40", b: 40, aTex: "24", bTex: k >= 1 ? "40" : "?", ask: k === 0 ? ("b" as const) : undefined },
  ...(k >= 2 ? [{ id: "b20", b: 20, aTex: "12", bTex: "20", ask: k === 2 ? ("a" as const) : undefined }] : []),
  ...(k >= 3 ? [{ id: "b60", b: 60, aTex: "36", bTex: "60", ask: k === 3 ? ("a" as const) : undefined }] : []),
], [...(k === 2 ? [{ from: "b40", to: "b20", tex: "\\div 2" }] : []), ...(k >= 3 ? [{ from: "b20", to: "b60", tex: "\\times 3" }] : [])])
// exam: w24_12 Q8
const Q_W24B = "Sophia walks at an average speed of $4$ km/h. Work out the time Sophia takes to walk $13$ km. Give your answer in hours and minutes."
const sophia = (k: number) => DL("km", "hours", 3.6, [
  { id: "s1", b: 1, aTex: "4", bTex: "1" }, { id: "s2", b: 2, aTex: "8", bTex: "2" }, { id: "s3", b: 3, aTex: "12", bTex: "3" },
  { id: "s13", b: 3.25, aTex: "13", bTex: k >= 1 ? "3.25" : "?", ask: k === 0 ? ("b" as const) : undefined, col: YELLOW },
])
// exam: s20_12 Q10(b)
const Q_S20B = "(b) Sonia walks to her aunt's house. She leaves home at $10\\,25$. She walks a total of $12$ km at an average speed of $5$ km/h. Work out the time Sonia arrives at her aunt's house."
const sonia = (k: number) => DL("km", "hours", 2.9, [
  { id: "n1", b: 1, aTex: "5", bTex: "1" }, { id: "n2", b: 2, aTex: "10", bTex: "2" },
  { id: "n12", b: 2.4, aTex: "12", bTex: k >= 1 ? "2.4" : "?", ask: k === 0 ? ("b" as const) : undefined, col: YELLOW },
])
function soniaLine(S: Scene, k: number) {
  const s0 = hm(10, 25)
  const runs = [run(s0, 60, 2, hLab(2)), run(hm(12, 25), 24, 1, minLab(24))].slice(0, k)
  hops(S, [timeLine(hm(10, 0), hm(13, 0), { at: [s0, hm(12, 25), ...(k >= 2 ? [hm(12, 49)] : [])], marks: [s0], runs })])
}
// exam: w17_11 Q6
const Q_W17 = "As part of her training, Samantha runs for $2$ hours. For the first $1\\tfrac{1}{2}$ hours she runs at an average speed of $10$ km/h. She runs $7$ km in the remaining $\\tfrac{1}{2}$ hour. Calculate her average speed for the $2$ hours."
function sam(S: Scene, k: number) {
  mbar(S, [
    { id: "f", line: 0, start: 0, n: 3, w: 30, col: BLUE, vals: k >= 1 ? ["5", "5", "5"] : undefined },
    { id: "l", line: 0, start: 90, n: 1, w: 30, col: PINK, vals: ["7"] },
  ], {
    span: 126, lines: 1,
    marks: [{ line: 0, at: 0, bot: "0" }, { line: 0, at: 90, bot: "1\\tfrac{1}{2} \\text{ h}" }, { line: 0, at: 120, bot: "2 \\text{ h}" }],
    braces: [
      ...(k >= 1 ? [{ line: 0, from: 0, to: 90, side: "up" as const, tex: "15 \\text{ km}", col: BLUE }] : []),
      ...(k >= 2 ? [{ line: 0, from: 90, to: 120, side: "up" as const, tex: "7 \\text{ km}", col: PINK }] : []),
    ],
  })
}

const SPEED: Beat[] = [
  watch("sp-intro", "*Speed* says how far something goes in each hour. $20$ km/h means $20$ km in each hour.", S => { keys(S); cyc(0)(S) }, 5.2),
  watch("sp-cyc", "A cyclist rides $10$ km in $30$ minutes.", S => { keys(S); cyc(0)(S); later(S, 0.6, pulsePair("c30")) }, 4.2),
  ask("sp-60", "At the same speed, how far would she ride in $60$ minutes?", S => { keys(S); cyc(1)(S) }, {
    calc: true, answer: 20, form: (_S, box) => row([box, atom("qu", words(" km"))]),
    slips: [{ v: "5", say: "$60$ minutes is longer than $30$, so she goes further." }],
    walk: [
      { say: "$60$ minutes is $2$ lots of $30$ minutes.", show: pulsePair("c60") },
      { say: "Do the same to the km.", show: pulsePair("c30") },
    ],
    then: S => cyc(2)(S),
  }),
  watch("sp-20", "$60$ minutes is an hour. So her speed is $20$ km per hour, written $20$ km/h.", S => { keys(S); cyc(2)(S) }, 5),
  watch("sp-rule", "On a calculator: speed is the distance divided by the time in hours.", S => {
    keys(S, 3.4); cyc(2)(S)
    S.eqFn = () => row([atom("a", words("Speed")), op("e1", "="), frac("f", atom("ft", words("distance")), atom("fb", words("time"))), op("e2", "="), frac("g", atom("gt", "10"), atom("gb", "0.5")), op("e3", "="), atom("c", "20")])
    look(S, ["eq"])
  }, 6),
  watch("sp-turn", "Turned round, the time is the distance divided by the speed.", S => {
    keys(S, 3.4); cyc(2)(S)
    S.eqFn = () => row([atom("a", words("Time")), op("e1", "="), frac("f", atom("ft", words("distance")), atom("fb", words("speed")))])
    look(S, ["eq"])
  }, 5),
]

const SPEED_X: Beat[] = [
  ...inQuestion(Q_S24C, [
    qIntro("x9-intro", S => { keys(S); bus(0)(S) }),
    ask("x9-t", "How many minutes is the journey?", S => { keys(S); bus(0)(S) }, {
      calc: true, answer: 40, form: (_S, box) => row([box, atom("qm", words(" min"))]),
      slips: [{ v: "80", say: "That takes the times away like normal numbers. Count on to $07\\,00$ first." }],
      walk: [
        { say: "$06\\,25$ to $07\\,00$ is $35$ minutes.", show: pulsePair("b40") },
        { say: "Then $5$ more to $07\\,05$.", show: pulsePair("b40") },
      ],
      then: S => bus(1)(S),
    }),
    ask("x9-20", "Halve the time first. How far in $20$ minutes?", S => { keys(S); bus(2)(S) }, {
      calc: true, answer: 12, form: (_S, box) => row([box, atom("qu", words(" km"))]),
      walk: [
        { say: "$20$ minutes is half of $40$ minutes.", show: pulsePair("b20") },
        { say: "Halve the km too.", show: pulsePair("b40") },
      ],
    }),
    ask("x9-ask", "$60$ minutes is $3$ lots of $20$. What is the speed?", S => { keys(S); bus(3)(S) }, {
      calc: true, answer: 36, form: (_S, box) => row([atom("ql", words("Speed")), op("qe", "="), box, atom("qu", words(" km/h"))]),
      slips: [{ v: "0.6", say: "That's km per minute. Per hour is $60$ minutes." }, { v: "16", say: "That divides. In an hour it goes further than in $20$ minutes." }],
      walk: [
        { say: "$60$ minutes is $3$ times $20$ minutes.", show: pulsePair("b60") },
        { say: "Do the same $\\times 3$ to the $12$ km.", show: pulsePair("b20") },
      ],
      then: S => bus(4)(S),
    }),
  ]),
  ...inQuestion(Q_W24B, [
    qIntro("y1-intro", S => { keys(S); sophia(0)(S) }),
    ask("y1-h", "How many hours is $13 \\div 4$?", S => { keys(S); sophia(0)(S) }, {
      calc: true, dec: true, ops: "÷", answer: 3.25, form: (_S, box) => row([atom("ql", words("Time")), op("qe", "="), box, atom("qu", words(" h"))]),
      slips: [{ v: "52", say: "That multiplies. Time is distance divided by speed." }],
      walk: [
        { say: "Time is distance divided by speed. Each hour she walks $4$ km.", show: pulsePair("s1") },
        { say: "$13$ km is a bit more than $3$ hours' worth.", show: pulsePair("s13") },
      ],
      then: S => sophia(1)(S),
    }),
    askBoxes("y1-hm", "Write $3.25$ hours in hours and minutes.", S => { keys(S); sophia(1)(S) }, {
      n: 2, shape: "time", typed: "3\n15", answer: 315,
      check: (S2, v) => byMinutes(195, [{ h: 3, m: 25, say: "$0.25$ of an hour is a quarter of $60$ minutes." }])(S2, v),
      form: hmBoxes,
      walk: [
        { say: "$3.25$ is $3$ whole hours and $0.25$ of an hour.", show: pulsePair("s3") },
        { say: "$0.25$ is a quarter. A quarter of $60$ minutes.", show: pulsePair("s13") },
      ],
    }),
  ]),
  ...inQuestion(Q_S20B, [
    qIntro("y2-intro", S => { keys(S); sonia(0)(S) }),
    ask("y2-h", "How many hours does she walk?", S => { keys(S); sonia(0)(S) }, {
      calc: true, dec: true, ops: "÷", answer: 2.4, form: (_S, box) => row([atom("ql", words("Time")), op("qe", "="), box, atom("qu", words(" h"))]),
      slips: [{ v: "60", say: "That multiplies. Time is distance divided by speed." }],
      walk: [
        { say: "She walks $5$ km each hour.", show: pulsePair("n1") },
        { say: "Divide the $12$ km by the speed.", show: pulsePair("n12") },
      ],
      then: S => sonia(1)(S),
    }),
    ask("y2-m", "$0.4$ of an hour is how many minutes?", S => { keys(S); sonia(1)(S) }, {
      calc: true, dec: true, ops: "×", answer: 24, form: (_S, box) => row([atom("ql", "0.4 \\text{ h}"), op("qe", "="), box, atom("qm", words(" min"))]),
      slips: [{ v: "40", say: "That treats an hour as $100$ minutes. Each tenth is $6$ minutes." }],
      walk: [
        { say: "A tenth of an hour is $6$ minutes.", show: pulsePair("n12") },
        { say: "$0.4$ is four tenths.", show: pulsePair("n12") },
      ],
    }),
    askBoxes("y2-ask", "She walks $2$ hours $24$ minutes from $10\\,25$. When does she arrive?", S => { keys(S); soniaLine(S, 1) }, {
      n: 2, shape: "time", typed: "12\n49", answer: 1249,
      check: (S2, v) => byMinutes(hm(12, 49), [{ h: 12, m: 65, say: "$65$ minutes past is into the next hour." }, { h: 2, m: 24, say: "That's how long she walks. Add it to $10\\,25$." }])(S2, v),
      form: clockBoxes,
      walk: [
        { say: "On $2$ hours from $10\\,25$ is $12\\,25$.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [hm(10, 25), hm(12, 25)] } },
        { say: "Then $24$ minutes more.", show: S => { const l = S.hops?.lines[0]; if (l) l.marks = [hm(12, 25)] } },
      ],
      then: S => soniaLine(S, 2),
    }),
  ]),
  watch("av-intro", "*Average speed* for a whole journey is the total distance divided by the total time.", S => { keys(S); sam(S, 0) }, 5),
  ...inQuestion(Q_W17, [
    qIntro("y3-intro", S => { keys(S); sam(S, 0) }),
    ask("y3-15", "How far does she run in the first $1\\tfrac{1}{2}$ hours?", S => { keys(S); sam(S, 0) }, {
      calc: true, dec: true, ops: "×", answer: 15, form: (_S, box) => row([box, atom("qu", words(" km"))]),
      walk: [
        { say: "At $10$ km/h, each half hour is $5$ km.", show: S => { const r = S.mbar?.rows.find(x => x.id === "f"); if (r) r.lit = [0] } },
        { say: "There are three half hours.", show: S => { const r = S.mbar?.rows.find(x => x.id === "f"); if (r) r.lit = [0, 1, 2] } },
      ],
      then: S => sam(S, 1),
    }),
    ask("y3-tot", "How far does she run altogether?", S => { keys(S); sam(S, 1) }, {
      answer: 22, form: (_S, box) => row([atom("ql", words("Total")), op("qe", "="), box, atom("qu", words(" km"))]),
      walk: [
        { say: "$15$ km first.", show: S => { const r = S.mbar?.rows.find(x => x.id === "f"); if (r) r.pulse = true } },
        { say: "Then $7$ km.", show: S => { const r = S.mbar?.rows.find(x => x.id === "l"); if (r) r.pulse = true } },
      ],
      then: S => sam(S, 2),
    }),
    ask("y3-ask", "So what is her average speed for the $2$ hours?", S => { keys(S); sam(S, 2) }, {
      calc: true, answer: 11, form: (_S, box) => row([atom("ql", words("Average speed")), op("qe", "="), box, atom("qu", words(" km/h"))]),
      slips: [{ v: "12", say: "That's the mean of the two speeds. Use the total distance and the total time." }, { v: "44", say: "That multiplies. Divide the distance by the time." }],
      walk: [
        { say: "$22$ km in total.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = true } },
        { say: "In $2$ hours. Divide.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = false } },
      ],
    }),
  ]),
]

// ── 7. A rate from a formula ─────────────────────────────────────────────

const Q_S25 = "The population of Kenya is $5.71 \\times 10^{7}$ people. The area of Kenya is $6 \\times 10^{5}$ km$^2$. The population density is the number of people per km$^2$. Calculate the population density of Kenya."
const kenya = (k: number) => DL("people", "km$^2$", 1, [
  { id: "k6", b: 600000, aTex: "5.71 \\times 10^{7}", bTex: "6 \\times 10^{5}" },
  ...(k >= 1 ? [{ id: "k1", b: 1, aTex: k >= 2 ? "95.2" : "?", bTex: "1", ask: k === 1 ? ("a" as const) : undefined }] : []),
], k >= 1 ? [{ from: "k6", to: "k1", tex: "\\div (6 \\times 10^{5})" }] : [], true)

const FORMULA: Beat[] = [
  ...inQuestion(Q_S25, [
    qIntro("y4-intro", S => { keys(S); kenya(0)(S) }),
    watch("y4-per", "Per km$^2$ means for each one km$^2$.", S => { keys(S); kenya(1)(S) }, 5),
    ask("y4-ask", "Divide the people by the area. What is the density?", S => { keys(S); kenya(1)(S) }, {
      calc: true, dec: true, ops: "÷", answer: 95.2,
      check: (_S, v) => (Math.abs(v - 95.2) < 0.051 || Math.abs(v - 95) < 1e-9 ? { v: "right" } : Math.abs(v - 95.17) < 0.6 ? { v: "notyet", say: "Nearly. Give it to $3$ significant figures." } : { v: "wrong" }),
      form: (_S, box) => row([box, atom("qu", "\\text{ people per km}^{2}")]),
      slips: [{ v: "0.0105", say: "That divides the area by the people. People per km$^2$ puts the people first." }],
      walk: [
        { say: "Per km$^2$ means for each one.", show: pulsePair("k1") },
        { say: "Share the people into the area.", show: pulsePair("k6"), tex: "5.71 \\times 10^{7} \\div (6 \\times 10^{5})" },
      ],
      then: S => kenya(2)(S),
    }),
  ]),
]

// ── summary ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to work with time and rates.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "After midday, add $12$ to the hours for the 24-hour clock.",
          "To find how long, count on: to the next hour, whole hours, then the minutes left.",
          "An hour is $60$ minutes, so $0.25$ h is $15$ minutes and $0.1$ h is $6$ minutes.",
          "Per means for each one. Do the same to both lines.",
          "Speed $=$ distance $\\div$ time. Average speed is the total distance $\\div$ the total time.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...CLOCK, ...HOWLONG, ...HOWLONG_X, ...DECIMAL, ...RATES, ...RATES_X, ...MONEY, ...MONEY_X, ...SPEED, ...SPEED_X, ...FORMULA, ...END]

const PARTS: [string, string][] = [
  ["tc-intro", "The 24-hour clock"],
  ["hl-intro", "How long"],
  ["x1-intro", "Time in the exam"],
  ["hd-intro", "Hours as decimals"],
  ["rt-intro", "Rates"],
  ["mo-intro", "Money"],
  ["sp-intro", "Speed"],
  ["y4-intro", "A rate from a formula"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
