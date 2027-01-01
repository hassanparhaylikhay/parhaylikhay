/**
 * Negative numbers (1.6, with 1.5 for ordering them), on the number board's
 * upright scale.
 *
 * A thermometer first: the level drops to 0 and on below it, where numbers
 * take a minus sign. Lower down the scale is smaller (−6 is colder than −2).
 * A rise or a drop that crosses zero is two moves: to 0 first, then the rest
 * (above zero yellow, below zero blue). The difference between two
 * temperatures is the gap between them, split at zero. Then the scale lies
 * down as a number line: sums move along it; the difference as a sum shows
 * why taking away a negative adds; the two minus signs merge into a plus.
 * Multiplying is jumps along the line, and a pattern table shows why a
 * negative times a negative is positive. Dividing undoes multiplying.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s24_12 Q1(a) −6, −2, 0, 1, 4; s23_11 Q7 (a) −21, −18, −10, −2, 17
 * (b) −23; s23_12 Q4(a) −4; w23_11 Q3(a) 8; w24_11 Q1 (a) 6 (b) −11;
 * s22_12 Q4(a) 21; w22_11 Q1 (a) −10 (b) 8; s18_11 Q5(b) 60; s21_11 Q4
 * (a) 7 (b) −6.3; s24_11 Q3(c) 32; w25_12 Q2(b) 40.
 *
 * Colours: below zero blue, above zero yellow, the unknown pink, the
 * liquid blue, results white, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, eqCentre, eqSlow, type ENode } from "../equation"
import { type Scene, BLUE, PINK, CHALK, YELLOW, resetBeat, scale, chain, chainEnd, moveDur, zoneCol, later, groupNum, tbl } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, inQuestion, qIntro, withSay, tapScale, tapScaleOrder, dragLevel } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

/** A picture with room kept for the keypad (beside the working on a wide screen) and a line of working. */
const keys = (S: Scene, eq = 2.4, rows = 2) => { resetBeat(S); room(S, true, eq, rows, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const g = (v: number) => groupNum(v)
const UNIT = "{}^\\circ\\text{C}"
/** A temperature: 6 °C, −3 °C. */
const deg = (v: number | string) => `${typeof v === "number" ? g(v) : v}\\,^\\circ\\text{C}`
/** Below zero blue, above zero yellow. */
const zc = (v: number) => (v < 0 ? BLUE : v > 0 ? YELLOW : CHALK)
type Pt = { id: string; v: number; tex?: string; col: string; t0?: number; pulse?: boolean }
const pt = (v: number, o: { tex?: string; col?: string; pulse?: boolean; t0?: number } = {}): Pt => ({ id: `p${v}`, v, tex: o.tex ?? g(v), col: o.col ?? zc(v), pulse: o.pulse, t0: o.t0 })
type Opts = Parameters<typeof scale>[1]
/** The thermometer: −10 to 10 unless told otherwise. */
const therm = (S: Scene, o: Partial<Opts> = {}) => scale(S, { a: -10, b: 10, every: 2, tube: true, unit: UNIT, ...o })
/** A plain upright scale (no tube), for points and braces. */
const upright = (S: Scene, o: Partial<Opts> = {}) => scale(S, { a: -10, b: 10, every: 2, unit: UNIT, ...o })
/** The number line: the scale lying down. */
const nline = (S: Scene, o: Partial<Opts> = {}) => scale(S, { a: -10, b: 10, every: 2, lie: true, ...o })
/** A move added now (a Show me how step), coloured by where it is. */
function addMove(S: Scene, id: string, from: number, to: number, o: { tex?: string; carry?: boolean; at?: number; arc?: boolean; col?: string } = {}) {
  const Sc = S.scale
  if (!Sc || Sc.moves.some(m => m.id === id)) return
  Sc.moves = [...Sc.moves, { id, from, to, col: o.col ?? zoneCol(from, to), tex: o.tex, carry: o.carry, arc: o.arc, t0: S.time + (o.at ?? 0.2), dur: moveDur(from, to) }]
}
function addBrace(S: Scene, id: string, lo: number, hi: number, tex: string, col: string, lane = 0) {
  const Sc = S.scale
  if (!Sc || Sc.braces.some(b => b.id === id)) return
  Sc.braces = [...Sc.braces, { id, lo, hi, tex, col, lane, t0: S.time + 0.2 }]
}
const pulsePt = (id: string) => (S: Scene) => { for (const q of S.scale?.pts ?? []) q.pulse = q.id === id }
/** The answer line on the paper: [box] °C. */
const degForm = (_S: Scene, box: ENode) => row([box, atom("qu", UNIT)], 0.08)
const minusSlip = (v: number) => ({ v: String(-v), say: "It is below zero, so it needs a minus sign." })

// ── 1. Below zero ────────────────────────────────────────────────────────

const BELOW: Beat[] = [
  watch("bz-intro", `This is a thermometer. It shows $${deg(6)}$.`, S => { alone(S); therm(S, { a: 0, b: 10, level: 6, levelFrom: 0 }) }, 4.8),
  watch("bz-cold", "When it gets colder, the level goes down.", S => { alone(S); therm(S, { a: 0, b: 10, level: 2, levelFrom: 6 }) }, 4.6),
  watch("bz-zero", `Water freezes at $${deg(0)}$.`, S => { alone(S); therm(S, { a: 0, b: 10, level: 0, levelFrom: 2 }) }, 4.4),
  watch("bz-more", "It can get colder than that. The scale carries on below $0$.", S => { alone(S); therm(S, { level: 0, levelFrom: 0 }) }, 5.2),
  watch("bz-minus", `Below zero, we write a minus sign. This is $${deg(-3)}$.`, S => { alone(S); therm(S, { level: -3, levelFrom: 0, signs: true }) }, 5.4),
  watch("bz-name", "Numbers below zero are *negative*. Numbers above zero are *positive*.", S => { alone(S); therm(S, { level: -3, levelFrom: 0, signs: true }) }, 5.8),
  dragLevel("bz-drag", `Drag the level to $${deg(-5)}$.`, S => { alone(S); therm(S, { level: -3, levelFrom: 0, signs: true, drag: { snap: 1, lo: -10, hi: 10 } }) }, {
    to: -5,
    note: v => (v === 5 ? "That's $5$ above zero. $-5$ is below zero." : v > 0 ? "That's above zero. $-5$ is below zero." : `That's $${g(v)}$. Read the numbers beside the tube.`),
  }),
  ask("bz-read", "What temperature does this thermometer show?", S => { keys(S); therm(S, { level: -8, levelFrom: -5 }) }, {
    neg: true, answer: -8, typed: "−8", form: degForm,
    slips: [minusSlip(-8)],
    walk: [
      { say: "The level is below zero.", show: S => { if (S.scale) S.scale.pts = [{ ...pt(0, { tex: "0", col: CHALK, pulse: true }), t0: S.time }] } },
      { say: "Count down from $0$ to the top of the liquid.", show: S => addMove(S, "w1", 0, -8) },
    ],
  }),
]

// ── 2. Colder or warmer ──────────────────────────────────────────────────

const two = (o: { pulse?: string[]; four?: boolean } = {}) => (S: Scene) =>
  upright(S, { pts: [...(o.four ? [pt(6), pt(2)] : []), pt(-6), pt(-2)].map(q => ({ ...q, pulse: o.pulse?.includes(q.id) })) })

/** The list's points marked one after another, and the order line under them. */
function marked(S: Scene, vals: number[], o: { a: number; b: number; every: number; fresh?: boolean }) {
  upright(S, { a: o.a, b: o.b, every: o.every, tick: 1, pts: vals.map((v, i) => pt(v, { t0: o.fresh ? S.time + 0.5 + i * 0.45 : undefined })) })
}
/** The answer line, written as the points are tapped. */
const orderLine = (vals: number[]) => (S: Scene) => {
  S.eqFn = S2 => {
    const k = S2.vals.ord ?? 0
    if (!k) return null
    const items: ENode[] = []
    vals.slice(0, k).forEach((v, i) => { if (i) items.push(atom(`oc${i}`, ",")); items.push(atom(`ov${i}`, g(v))) })
    return row(items, 0.25)
  }
}

const Q_S24 = "(a) Here are five temperatures in $^\\circ\\text{C}$. $4 \\quad 1 \\quad {-6} \\quad 0 \\quad {-2}$ Write these temperatures in order, starting with the lowest."
const S24V = [4, 1, -6, 0, -2], S24O = [-6, -2, 0, 1, 4]
const Q_S23A = "(a) Here are five temperatures in $^\\circ\\text{C}$. ${-18} \\quad {-21} \\quad {-2} \\quad 17 \\quad {-10}$ Write these temperatures in order from coldest to hottest."
const S23V = [-18, -21, -2, 17, -10], S23O = [-21, -18, -10, -2, 17]

const COLDER: Beat[] = [
  watch("cw-two", `Here are $${deg(-6)}$ and $${deg(-2)}$ on the scale.`, S => { alone(S); two()(S) }, 4.6),
  tapScale("cw-tap", "Which one is colder? Tap it.", S => { alone(S); two()(S) }, {
    right: ["p-6"],
    notes: { "p-2": "$-2$ is nearer to $0$, so it is warmer." },
  }),
  watch("cw-lower", "$-6$ is lower down the scale. So $-6$ is smaller than $-2$.", S => { alone(S); two({ pulse: ["p-6"] })(S) }, 5),
  watch("cw-six", "Above zero, $6$ is higher than $2$, so $6$ is bigger.", S => { alone(S); two({ four: true, pulse: ["p6"] })(S) }, 5),
  watch("cw-flip", "Below zero, $-6$ is further down than $-2$, so $-6$ is smaller.", S => { alone(S); two({ four: true, pulse: ["p-6"] })(S) }, 5.4),
  watch("cw-rule", "The further below zero, the smaller the number.", S => { alone(S); two({ four: true })(S) }, 4.4),
  ...inQuestion(Q_S24, [
    qIntro("x1-intro", S => { keys(S); upright(S, { a: -8, b: 6, every: 2 }) }),
    watch("x1-mark", "Let's mark the five temperatures on the scale.", S => { keys(S); marked(S, S24V, { a: -8, b: 6, every: 2, fresh: true }) }, 4.6),
    tapScaleOrder("x1-order", "Tap them in order, starting with the lowest.", S => { keys(S); marked(S, S24V, { a: -8, b: 6, every: 2 }); orderLine(S24O)(S); look(S, ["eq"]) }, {
      order: S24O.map(v => `p${v}`),
      wrong: "There is a lower one still to go. Look further down.",
    }),
  ]),
  ...inQuestion(Q_S23A, [
    qIntro("x2-intro", S => { keys(S); upright(S, { a: -25, b: 20, every: 5 }) }),
    watch("x2-mark", "Mark them on the scale first.", S => { keys(S); marked(S, S23V, { a: -25, b: 20, every: 5, fresh: true }) }, 4.4),
    tapScaleOrder("x2-order", "Tap them from coldest to hottest.", S => { keys(S); marked(S, S23V, { a: -25, b: 20, every: 5 }); orderLine(S23O)(S); look(S, ["eq"]) }, {
      order: S23O.map(v => `p${v}`),
      wrong: "Coldest comes first. That is the lowest one left on the scale.",
    }),
  ]),
]

// ── 3. Going up and down ─────────────────────────────────────────────────

/** 3 °C, then 5 degrees colder: to 0 first (3), then 2 more below zero. */
const DROP = [3, 0, -2]
const UPS: Beat[] = [
  watch("ud-intro", `It is $${deg(3)}$. Then it gets $5$ degrees colder.`, S => { alone(S); therm(S, { level: 3, levelFrom: 0 }) }, 4.8),
  watch("ud-zero", "First it drops $3$ degrees, down to $0$.", S => {
    alone(S); therm(S, { level: 3, levelFrom: 3, moves: chain(DROP.slice(0, 2), { carry: true, texs: ["3"] }) })
  }, chainEnd(DROP.slice(0, 2)) + 2.2),
  watch("ud-rest", `That is $3$ of the $5$ degrees. The other $2$ take it below zero, to $${deg(-2)}$.`, S => {
    alone(S); therm(S, { level: 3, levelFrom: 3, moves: chain(DROP, { carry: true, texs: ["3", "2"] }) })
  }, chainEnd(DROP) + 2.6),
  ask("ud-up", `It is $${deg(-4)}$. It gets $7$ degrees warmer. What is the temperature now?`, S => { keys(S); therm(S, { level: -4, levelFrom: -4 }) }, {
    neg: true, answer: 3, form: degForm,
    slips: [{ v: "−11", say: "Warmer means the level goes up, not down." }, { v: "11", say: "From $-4$, only $4$ degrees go up to $0$." }, { v: "−3", say: "Up $4$ degrees gets to $0$. The rest go above zero." }],
    walk: [
      { say: "Going up $4$ degrees takes it to $0$.", show: S => addMove(S, "w0", -4, 0, { tex: "4" }) },
      { say: "Then it goes up the rest of the $7$ degrees.", tex: "7 - 4", show: S => addMove(S, "w1", 0, 3) },
    ],
    then: S => therm(S, { level: -4, moves: chain([-4, 0, 3], { carry: true, texs: ["4", "3"] }) }),
  }),
  dragLevel("ud-drag", `It is $${deg(2)}$. It drops $6$ degrees. Drag the level to the new temperature.`, S => { alone(S); therm(S, { level: 2, levelFrom: 2, drag: { snap: 1, lo: -10, hi: 10 } }) }, {
    to: -4,
    note: v => (v > 2 ? "That went up. A drop takes the level down." : v === -8 ? "That's $10$ degrees down. Drop $2$ to reach $0$ first." : "Drop $2$ degrees to reach $0$ first, then the rest of the $6$."),
    then: S => { if (S.scale) S.scale.moves = chain([2, 0, -4], { texs: ["2", "4"], at: 0.2 }).map(m => ({ ...m, col: zoneCol(m.from, m.to), t0: S.time + m.at, dur: moveDur(m.from, m.to) })) },
    wait: 4200,
  }),
  watch("ud-below", `It is $${deg(-3)}$, and it drops $4$ degrees.`, S => { alone(S); therm(S, { level: -3, levelFrom: -3 }) }, 4.2),
  watch("ud-below2", `There is no zero to cross. It goes further down, to $${deg(-7)}$.`, S => {
    alone(S); therm(S, { level: -3, levelFrom: -3, moves: chain([-3, -7], { carry: true, texs: ["4"] }) })
  }, chainEnd([-3, -7]) + 2.6),
]

const Q_S23_12 = `(a) At midday the temperature is $${deg(8)}$. At midnight the temperature is $${deg(12)}$ lower. Find the temperature at midnight.`
const Q_W23_11 = `(a) Work out the temperature that is $20$ degrees higher than $${deg(-12)}$.`
const Q_S23B = `(b) Work out the temperature that is $${deg(5)}$ colder than $${deg(-18)}$.`

const UPS_X: Beat[] = [
  ...inQuestion(Q_S23_12, [
    qIntro("x3-intro", S => { keys(S); therm(S, { level: 8, levelFrom: 0 }) }),
    ask("x3-ask", "What is the temperature at midnight?", S => { keys(S); therm(S, { level: 8, levelFrom: 8 }) }, {
      neg: true, answer: -4, typed: "−4", form: degForm,
      slips: [minusSlip(-4), { v: "20", say: "Lower means the level goes down." }, { v: "−20", say: "From $8$ it is only $8$ degrees down to $0$." }],
      walk: [
        { say: "Dropping $8$ degrees takes it to $0$.", show: S => addMove(S, "w0", 8, 0, { tex: "8" }) },
        { say: "Then it drops the rest of the $12$ degrees.", tex: "12 - 8", show: S => addMove(S, "w1", 0, -4) },
      ],
      then: S => therm(S, { level: 8, moves: chain([8, 0, -4], { carry: true, texs: ["8", "4"] }) }),
    }),
  ]),
  ...inQuestion(Q_W23_11, [
    qIntro("x4-intro", S => { keys(S); therm(S, { a: -15, b: 10, every: 5, level: -12, levelFrom: -15 }) }),
    ask("x4-ask", `What is $20$ degrees higher than $${deg(-12)}$?`, S => { keys(S); therm(S, { a: -15, b: 10, every: 5, level: -12, levelFrom: -12 }) }, {
      neg: true, answer: 8, form: degForm,
      slips: [{ v: "−32", say: "Higher means up the scale." }, { v: "32", say: "From $-12$, only $12$ degrees go up to $0$." }, { v: "−8", say: "Up $12$ degrees gets to $0$. The rest go above zero." }],
      walk: [
        { say: "Going up $12$ degrees takes it to $0$.", show: S => addMove(S, "w0", -12, 0, { tex: "12" }) },
        { say: "Then it goes up the rest of the $20$ degrees.", tex: "20 - 12", show: S => addMove(S, "w1", 0, 8) },
      ],
      then: S => therm(S, { a: -15, b: 10, every: 5, level: -12, moves: chain([-12, 0, 8], { carry: true, texs: ["12", "8"] }) }),
    }),
  ]),
  ...inQuestion(Q_S23B, [
    qIntro("x5-intro", S => { keys(S); therm(S, { a: -25, b: 20, every: 5, level: -18, levelFrom: -25 }) }, { say: "Here is part (b) of the same question." }),
    ask("x5-ask", `What is $5$ degrees colder than $${deg(-18)}$?`, S => { keys(S); therm(S, { a: -25, b: 20, every: 5, level: -18, levelFrom: -18 }) }, {
      neg: true, answer: -23, typed: "−23", form: degForm,
      slips: [minusSlip(-23), { v: "−13", say: "Colder means lower down. That went up." }, { v: "13", say: "Colder means lower down, further below zero." }],
      walk: [
        { say: "It starts below zero, at $-18$.", show: S => addBrace(S, "w0", -18, 0, "", BLUE) },
        { say: "Colder means $5$ degrees further down.", show: S => addMove(S, "w1", -18, -23) },
      ],
      then: S => therm(S, { a: -25, b: 20, every: 5, level: -18, moves: chain([-18, -23], { carry: true, texs: ["5"] }) }),
    }),
  ]),
]

// ── 4. The difference ────────────────────────────────────────────────────

/** Two points, and braces (parts below and above zero, then the whole gap). */
function gap(S: Scene, lo: number, hi: number, o: { parts?: boolean; total?: boolean; a?: number; b?: number; every?: number; unit?: string; tex?: [string?, string?]; pulse?: number } = {}) {
  const braces: Parameters<typeof scale>[1]["braces"] = []
  if (o.parts) {
    if (lo < 0 && hi > 0) {
      braces.push({ id: "b0", lo, hi: 0, tex: g(-lo), col: BLUE, at: 0.3 })
      braces.push({ id: "b1", lo: 0, hi, tex: g(hi), col: YELLOW, at: 0.9 })
    } else braces.push({ id: "b0", lo, hi, tex: g(hi - lo), col: zc(lo + hi), at: 0.3 })
  }
  if (o.total) braces.push({ id: "bt", lo, hi, tex: g(hi - lo), col: CHALK, lane: o.parts && lo < 0 && hi > 0 ? 1 : 0, at: 0.4 })
  upright(S, { a: o.a ?? -10, b: o.b ?? 10, every: o.every ?? 2, unit: o.unit ?? UNIT, pts: [pt(lo, { tex: o.tex?.[0] }), pt(hi, { tex: o.tex?.[1] })], braces })
}
const litBrace = (id: string) => (S: Scene) => { for (const b of S.scale?.braces ?? []) b.pulse = b.id === id }

const Q_W24A = `At midday the temperature is $${deg(-2)}$. At 6 pm the temperature is $${deg(4)}$. (a) Find the difference between these temperatures.`
const Q_W24B = `(b) The temperature at midnight is $${deg(9)}$ lower than the temperature at midday. Find the temperature at midnight.`

/** A difference asked with the two points on the scale: Show me how braces the part below zero, then the part above. */
function diffAsk(id: string, text: string, lo: number, hi: number, o: { a: number; b: number; every: number; unit?: string; slips?: { v: string; say: string }[]; form?: (S: Scene, box: ENode) => ENode; dec?: boolean }): Beat {
  const board = (S: Scene) => gap(S, lo, hi, o)
  const walk: Walk = lo < 0 && hi > 0 ? [
    { say: `From $${g(lo)}$ up to $0$ is $${g(-lo)}$.`, show: S => addBrace(S, "w0", lo, 0, g(-lo), BLUE) },
    { say: `From $0$ up to $${g(hi)}$ is $${g(hi)}$ more.`, show: S => addBrace(S, "w1", 0, hi, g(hi), YELLOW) },
  ] : [
    { say: "Both are on the same side of zero.", show: pulsePt(`p${lo}`) },
    { say: "Count the gap between them.", show: S => addMove(S, "w0", lo, hi) },
  ]
  return ask(id, text, S => { keys(S); board(S) }, {
    answer: hi - lo, dec: o.dec, form: o.form ?? degForm, slips: o.slips, walk,
    then: S => gap(S, lo, hi, { ...o, parts: true, total: true }),
  })
}

const DIFF: Beat[] = [
  watch("df-intro", "The *difference* between two temperatures is how far apart they are.", S => { alone(S); gap(S, 5, 9, { parts: true }) }, 5.4),
  watch("df-two", `Now $${deg(3)}$ and $${deg(-4)}$. Zero is between them.`, S => { alone(S); gap(S, -4, 3) }, 5),
  watch("df-low", "From $-4$ up to $0$ is $4$ degrees.", S => { alone(S); gap(S, -4, 3); addBrace(S, "b0", -4, 0, "4", BLUE) }, 4.6),
  watch("df-high", "From $0$ up to $3$ is $3$ more degrees.", S => { alone(S); gap(S, -4, 3); addBrace(S, "b0", -4, 0, "4", BLUE); addBrace(S, "b1", 0, 3, "3", YELLOW) }, 4.6),
  ask("df-ask", "So what is the difference between them?", S => { keys(S); gap(S, -4, 3, { parts: true }) }, {
    answer: 7, form: degForm,
    slips: [{ v: "1", say: "That takes $3$ from $4$. The gap crosses zero, so add the two parts." }, { v: "−1", say: "The gap crosses zero, so add the two parts." }],
    walk: [
      { say: "The part below zero is $4$.", show: litBrace("b0") },
      { say: "The part above zero is $3$. Add them.", show: litBrace("b1") },
    ],
    then: S => gap(S, -4, 3, { parts: true, total: true }),
  }),
  watch("df-rule", "When zero is between them, add the part below zero to the part above.", S => { alone(S); gap(S, -4, 3, { parts: true, total: true }) }, 5.4),
  watch("df-both", "When both are below zero, there is no zero to cross. From $-8$ to $-3$ is $5$.", S => { alone(S); gap(S, -8, -3, { parts: true }) }, 5.6),
  ...inQuestion(Q_W24A, [
    qIntro("x6-intro", S => { keys(S); gap(S, -2, 4, { a: -12, b: 6 }) }),
    diffAsk("x6-a", `What is the difference between $${deg(-2)}$ and $${deg(4)}$?`, -2, 4, { a: -12, b: 6, every: 2,
      slips: [{ v: "2", say: "That takes $2$ from $4$. The gap crosses zero, so add the two parts." }],
    }),
  ]),
  ...inQuestion(Q_W24B, [
    qIntro("x7-intro", S => { keys(S); therm(S, { a: -12, b: 6, every: 2, level: -2, levelFrom: -12 }) }, { say: "Here is part (b) of the same question." }),
    ask("x7-ask", "What is the temperature at midnight?", S => { keys(S); therm(S, { a: -12, b: 6, every: 2, level: -2, levelFrom: -2 }) }, {
      neg: true, answer: -11, typed: "−11", form: degForm,
      slips: [minusSlip(-11), { v: "7", say: "Lower means down the scale from $-2$." }, { v: "−7", say: "From $-2$, going down $9$ goes further below zero." }],
      walk: [
        { say: "At midday it was $-2$, already below zero.", show: S => addBrace(S, "w0", -2, 0, "", BLUE) },
        { say: "Midnight is $9$ degrees lower than that.", show: S => addMove(S, "w1", -2, -11) },
      ],
      then: S => therm(S, { a: -12, b: 6, every: 2, level: -2, moves: chain([-2, -11], { carry: true, texs: ["9"] }) }),
    }),
  ]),
]

// ── 5. Temperature questions ─────────────────────────────────────────────

const Q_S22 = `(a) The temperature inside Luke's house is $${deg(18)}$. The temperature outside his house is $${deg(-3)}$. Find the difference between these temperatures.`
const Q_W22A = `(a) The temperature was $${deg(-2)}$. The temperature decreases by $${deg(8)}$. Find the temperature after this change.`
const Q_W22B = `(b) On another day, the temperature increases from $${deg(-5)}$ to $${deg(3)}$. Work out the increase in temperature.`
const Q_S18 = `(b) At one time during the flight the temperature inside the plane is $${deg(17)}$. The temperature outside the plane is $${deg(-43)}$. Work out the difference between the inside and outside temperatures.`
const Q_S21A = "(a) A record is kept of the water level in a harbour. One morning, the level is $5$ m. That afternoon, the level is $-2$ m. Find the difference between the level in the morning and the level in the afternoon."
const Q_S21B = `(b) One day, the temperature at midday is $${deg(9)}$. At midnight the temperature has dropped by $${deg(15.3)}$. Find the temperature at midnight.`
const mForm = (_S: Scene, box: ENode) => row([box, atom("qu", "\\text{ m}")], 0.08)

const TEMPS: Beat[] = [
  ...inQuestion(Q_S22, [
    qIntro("x8-intro", S => { keys(S); gap(S, -3, 18, { a: -8, b: 20, every: 4 }) }),
    diffAsk("x8-ask", `What is the difference between $${deg(18)}$ and $${deg(-3)}$?`, -3, 18, { a: -8, b: 20, every: 4,
      slips: [{ v: "15", say: "That takes $3$ from $18$. The gap crosses zero, so add the two parts." }],
    }),
  ]),
  ...inQuestion(Q_W22A, [
    qIntro("x9-intro", S => { keys(S); therm(S, { a: -12, b: 6, every: 2, level: -2, levelFrom: -12 }) }),
    ask("x9-ask", "What is the temperature after the change?", S => { keys(S); therm(S, { a: -12, b: 6, every: 2, level: -2, levelFrom: -2 }) }, {
      neg: true, answer: -10, typed: "−10", form: degForm,
      slips: [minusSlip(-10), { v: "6", say: "A decrease takes the level down." }, { v: "−6", say: "From $-2$, going down $8$ goes further below zero." }],
      walk: [
        { say: "It starts at $-2$, already below zero.", show: S => addBrace(S, "w0", -2, 0, "", BLUE) },
        { say: "A decrease of $8$ goes $8$ further down.", show: S => addMove(S, "w1", -2, -10) },
      ],
      then: S => therm(S, { a: -12, b: 6, every: 2, level: -2, moves: chain([-2, -10], { carry: true, texs: ["8"] }) }),
    }),
  ]),
  ...inQuestion(Q_W22B, [
    qIntro("x10-intro", S => { keys(S); gap(S, -5, 3, { a: -8, b: 6 }) }, { say: "Here is part (b) of the same question." }),
    watch("x10-same", "The increase is how far it went up, so it is the gap from $-5$ to $3$.", S => { keys(S); gap(S, -5, 3, { a: -8, b: 6 }) }, 4.8),
    diffAsk("x10-ask", "What is the increase in temperature?", -5, 3, { a: -8, b: 6, every: 2,
      slips: [{ v: "2", say: "That takes $3$ from $5$. The gap crosses zero, so add the two parts." }, { v: "−2", say: "The gap crosses zero, so add the two parts." }],
    }),
  ]),
  ...inQuestion(Q_S18, [
    qIntro("x11-intro", S => { keys(S); gap(S, -43, 17, { a: -50, b: 20, every: 10 }) }),
    diffAsk("x11-ask", "What is the difference?", -43, 17, { a: -50, b: 20, every: 10,
      slips: [{ v: "26", say: "That takes $17$ from $43$. The gap crosses zero, so add the two parts." }],
    }),
  ]),
  ...inQuestion(Q_S21A, [
    qIntro("x12-intro", S => { keys(S); gap(S, -2, 5, { a: -4, b: 6, unit: "\\text{m}" }) }),
    watch("x12-same", "This scale works like a thermometer, but for the water level.", S => { keys(S); gap(S, -2, 5, { a: -4, b: 6, unit: "\\text{m}" }) }, 4.8),
    diffAsk("x12-ask", "What is the difference between the two levels?", -2, 5, { a: -4, b: 6, every: 2, unit: "\\text{m}", form: mForm,
      slips: [{ v: "3", say: "That takes $2$ from $5$. The gap crosses zero, so add the two parts." }],
    }),
  ]),
  ...inQuestion(Q_S21B, [
    qIntro("x13-intro", S => { keys(S); therm(S, { level: 9, levelFrom: -10 }) }, { say: "Here is part (b) of the same question." }),
    ask("x13-ask", "What is the temperature at midnight?", S => { keys(S); therm(S, { level: 9, levelFrom: 9 }) }, {
      neg: true, dec: true, answer: -6.3, typed: "−6.3", form: degForm,
      slips: [minusSlip(-6.3), { v: "24.3", say: "A drop takes the level down." }, { v: "−24.3", say: "From $9$, only $9$ degrees drop to $0$." }],
      walk: [
        { say: "Dropping $9$ degrees takes it to $0$.", show: S => addMove(S, "w0", 9, 0, { tex: "9" }) },
        { say: "How much of the $15.3$ degrees is left to drop below zero?", tex: "15.3 - 9", show: S => addMove(S, "w1", 0, -6.3) },
      ],
      then: S => therm(S, { level: 9, moves: chain([9, 0, -6.3], { carry: true, texs: ["9", "6.3"] }) }),
    }),
  ]),
]

// ── 6. Adding and taking away ────────────────────────────────────────────

/** A sum's line of working, and what it comes to once it is shown. */
const sumLine = (tex: string, ans?: string) => (S: Scene) => {
  S.eqFn = () => row([atom("s0", tex), ...(ans !== undefined ? [op("se", "="), atom("s1", ans)] : [])])
  look(S, ["eq"])
}
const lineForm = (tex: string) => (_S: Scene, box: ENode) => row([atom("ql", tex), op("qe", "="), box])

/** 4 − (−2): its two minus signs (st 0), then merged into a plus (st 1). */
function mergeLine(a: string, b: string) {
  return (S: Scene) => {
    S.eqFn = S2 => ((S2.vals.st ?? 0) === 0
      ? row([atom("ma", a), op("m1", "-"), atom("lp", "("), atom("m2", "-"), atom("mb", b), atom("rp", ")")], 0.05)
      : row([atom("ma", a), op("pl", "+"), atom("mb", b)]))
  }
}

const ADDSUB: Beat[] = [
  {
    id: "as-turn", say: "Without the degrees, the scale is a number line. A number line is usually drawn lying down.",
    enter: S => { alone(S); scale(S, { a: -10, b: 10, every: 2 }); look(S); later(S, 1.6, S2 => { if (S2.scale) S2.scale.lie = true }) },
    cta: "", ctaAfter: 5.4,
  },
  watch("as-sub", "$3 - 8$ means start at $3$ and move $8$ to the left.", S => {
    alone(S); nline(S, { pts: [pt(3, { col: CHALK })], moves: chain([3, 0, -5], { texs: ["3", "5"] }) })
    later(S, chainEnd([3, 0, -5]) + 0.4, sumLine("3 - 8", "-5"))
  }, chainEnd([3, 0, -5]) + 3),
  ask("as-add", "Work out $-4 + 6$.", S => { keys(S); nline(S, { pts: [pt(-4, { col: CHALK })] }) }, {
    neg: true, answer: 2, form: lineForm("-4 + 6"),
    slips: [{ v: "−10", say: "Adding moves to the right." }, { v: "10", say: "Start at $-4$, not $4$." }, { v: "−2", say: "From $-4$, $4$ steps reach $0$. Then there are $2$ more." }],
    walk: [
      { say: "Start at $-4$. Adding $6$ moves $6$ to the right.", show: pulsePt("p-4") },
      { say: "Moving $4$ to the right takes it to $0$.", show: S => addMove(S, "w0", -4, 0, { tex: "4" }) },
      { say: "Then move the rest of the $6$.", tex: "6 - 4", show: S => addMove(S, "w1", 0, 2) },
    ],
    then: S => nline(S, { pts: [pt(-4, { col: CHALK })], moves: chain([-4, 0, 2], { texs: ["4", "2"] }) }),
  }),
  ask("as-sub2", "Work out $-2 - 5$.", S => { keys(S); nline(S, { pts: [pt(-2, { col: CHALK })] }) }, {
    neg: true, answer: -7, typed: "−7", form: lineForm("-2 - 5"),
    slips: [{ v: "−3", say: "Taking away moves to the left, further below zero." }, { v: "7", say: "It ends below zero, so it needs a minus sign." }, { v: "3", say: "Taking away moves to the left." }],
    walk: [
      { say: "Start at $-2$.", show: pulsePt("p-2") },
      { say: "Taking away $5$ moves $5$ to the left.", show: S => addMove(S, "w0", -2, -7) },
    ],
    then: S => nline(S, { pts: [pt(-2, { col: CHALK })], moves: chain([-2, -7], { texs: ["5"] }) }),
  }),
  watch("as-d1", "The difference between $9$ and $5$ is $9 - 5$, which is $4$.", S => {
    alone(S); nline(S, { pts: [pt(5, { col: CHALK }), pt(9, { col: CHALK })], braces: [{ id: "bd", lo: 5, hi: 9, tex: "4", col: YELLOW, at: 0.5 }] }); sumLine("9 - 5", "4")(S)
  }, 5.6),
  watch("as-d2", "So the difference between $4$ and $-2$ is $4 - (-2)$.", S => {
    alone(S); nline(S, { pts: [pt(-2), pt(4)] }); mergeLine("4", "2")(S); look(S, ["eq"])
  }, 5.4),
  ask("as-d3", "We know how to find this gap. What is $4 - (-2)$?", S => { keys(S); nline(S, { pts: [pt(-2), pt(4)] }) }, {
    neg: true, answer: 6, form: lineForm("4 - (-2)"),
    slips: [{ v: "2", say: "That's $4 - 2$. The gap from $-2$ to $4$ crosses zero." }, { v: "−6", say: "A gap is never below zero. Count it on the line." }],
    walk: [
      { say: "From $-2$ up to $0$ is $2$.", show: S => addBrace(S, "w0", -2, 0, "2", BLUE) },
      { say: "From $0$ up to $4$ is $4$ more.", show: S => addBrace(S, "w1", 0, 4, "4", YELLOW) },
    ],
    then: S => nline(S, { pts: [pt(-2), pt(4)], braces: [{ id: "w0", lo: -2, hi: 0, tex: "2", col: BLUE }, { id: "w1", lo: 0, hi: 4, tex: "4", col: YELLOW }, { id: "bt", lo: -2, hi: 4, tex: "6", col: CHALK, lane: 1 }] }),
  }),
  watch("as-same", "$4 - (-2)$ came to $6$. That's the same as $4 + 2$.", S => {
    alone(S); nline(S, { pts: [pt(-2), pt(4)], braces: [{ id: "bt", lo: -2, hi: 4, tex: "6", col: CHALK }] }); sumLine("4 - (-2) = 4 + 2", "6")(S)
  }, 5.6),
  watch("as-rule", "Taking away a negative number is the same as adding.", S => { alone(S); sumLine("4 - (-2) = 4 + 2")(S) }, 4.4),
  {
    id: "as-merge", say: "On paper, the two minus signs side by side become a plus.",
    enter: S => {
      alone(S); S.vals.st = 0; mergeLine("7", "25")(S); look(S, ["eq"])
      later(S, 2.2, S2 => {
        // the two signs fly together into the plus
        const a = eqCentre(S2.eq, "m1"), b = eqCentre(S2.eq, "m2")
        if (a && b) { const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; S2.eq.goneTo = { m1: mid, m2: mid } }
        S2.vals.st = 1; S2.eqLit = []; eqSlow(S2.eq, 1.6, 0.3)
      })
      later(S, 1.2, S2 => { S2.eqLit = ["m1", "m2"] })
    },
    cta: "", ctaAfter: 5,
  },
  ...inQuestion("Work out. (c) $7 - (-25)$", [
    qIntro("x14-intro", S => { keys(S); nline(S, { a: -30, b: 10, every: 5, pts: [pt(-25), pt(7)] }) }),
    ask("x14-ask", "Work out $7 - (-25)$.", S => { keys(S); nline(S, { a: -30, b: 10, every: 5, pts: [pt(-25), pt(7)] }) }, {
      neg: true, answer: 32, form: lineForm("7 - (-25)"),
      slips: [{ v: "−18", say: "Taking away a negative is the same as adding." }, { v: "18", say: "Taking away a negative is the same as adding." }],
      walk: [
        { say: "The two minus signs side by side make a plus.", tex: "7 - (-25) = 7 + 25" , show: S => { S.eqLit = ["ql"] } },
        { say: "It is the gap from $-25$ up to $7$.", show: S => { addBrace(S, "w0", -25, 0, "25", BLUE); addBrace(S, "w1", 0, 7, "7", YELLOW) } },
      ],
    }),
  ]),
  ask("as-neg2", "Work out $-3 - (-8)$.", S => { keys(S); nline(S, { pts: [pt(-3, { col: CHALK })] }) }, {
    neg: true, answer: 5, form: lineForm("-3 - (-8)"),
    slips: [{ v: "−11", say: "Taking away a negative adds." }, { v: "−5", say: "Start at $-3$, then add $8$." }, { v: "11", say: "Start at $-3$, not $3$." }],
    walk: [
      { say: "The two minus signs make a plus, so it is $-3 + 8$.", show: S => { S.eqLit = ["ql"] } },
      { say: "Start at $-3$ and move $8$ to the right.", show: S => { addMove(S, "w0", -3, 0, { tex: "3" }); addMove(S, "w1", 0, 5, { at: 0.2 + moveDur(-3, 0) }) } },
    ],
  }),
  watch("as-addneg", "Adding a negative number is the same as taking away. $5 + (-3)$ is $5 - 3$.", S => {
    alone(S); nline(S, { pts: [pt(5, { col: CHALK })], moves: chain([5, 2], { texs: ["3"], at: 0.8 }) }); sumLine("5 + (-3) = 5 - 3", "2")(S)
  }, 5.8),
  {
    id: "as-card", say: "Two signs side by side follow these two rules.",
    enter: S => { alone(S); S.card = { numbered: true, lit: null, lines: ["Taking away a negative adds, so $7 - (-2)$ is $7 + 2$.", "Adding a negative takes away, so $7 + (-2)$ is $7 - 2$."] }; look(S) },
    cta: "", ctaAfter: 5.4,
  },
  ask("as-add3", "Work out $6 + (-9)$.", S => { keys(S); nline(S, { pts: [pt(6, { col: CHALK })] }) }, {
    neg: true, answer: -3, typed: "−3", form: lineForm("6 + (-9)"),
    slips: [{ v: "15", say: "Adding a negative takes away." }, { v: "3", say: "It goes below zero, so it needs a minus sign." }, { v: "−15", say: "Start at $6$, then take away $9$." }],
    walk: [
      { say: "Adding a negative takes away, so it is $6 - 9$.", show: S => { S.eqLit = ["ql"] } },
      { say: "From $6$, move $9$ to the left.", show: S => { addMove(S, "w0", 6, 0, { tex: "6" }); addMove(S, "w1", 0, -3, { at: 0.2 + moveDur(6, 0) }) } },
    ],
  }),
]

// ── 7. Multiplying ───────────────────────────────────────────────────────

/** k jumps of size s from 0, along the number line. */
const jumps = (k: number, s: number, at = 0.5) => Array.from({ length: k }, (_, i) => ({ id: `j${i}`, from: i * s, to: (i + 1) * s, arc: true, at: at + i * 0.85, dur: 0.75, col: s > 0 ? YELLOW : BLUE }))
const jumpsEnd = (k: number, at = 0.5) => at + (k - 1) * 0.85 + 0.75
/** Rows of the pattern: −3 × 2 down to −3 × (the last one shown); asked rows show "?". */
const PAT = [2, 1, 0, -1, -2]
function pattern(S: Scene, upto: number, o: { ask?: number; arcs?: number; fresh?: boolean; pulseR?: boolean; litLast?: boolean } = {}) {
  const rows = PAT.slice(0, upto + 1).map((m, i) => {
    const asked = o.ask === i
    return { id: `r${i}`, l: `-3 \\times ${m < 0 ? `(${m})` : m}`, r: asked ? "?" : g(-3 * m), rcol: asked ? PINK : CHALK, at: o.fresh ? 0.4 + i * 0.9 : 0.2, rpulse: o.pulseR && !asked, pulse: o.litLast && i >= 3 }
  })
  const arcs = Array.from({ length: Math.max(0, Math.min(o.arcs ?? 0, upto)) }, (_, i) => ({ from: i, to: i + 1, tex: "+3", at: 0.4 + i * 0.6 }))
  tbl(S, rows, arcs)
}
const MCALC = { calc: true, neg: true } as const

const RULES = ["Same signs make a positive, like $3 \\times 2 = 6$ and $-3 \\times -2 = 6$.", "Different signs make a negative, like $3 \\times -2 = -6$ and $-3 \\times 2 = -6$."]
const rulesCard = (lit: number | null = null) => (S: Scene) => { S.card = { numbered: true, lit, lines: RULES } }

const MULT: Beat[] = [
  watch("mu-pos", "$3 \\times 2$ means three jumps of $2$.", S => {
    keys(S, 2.4, 3); nline(S, { moves: jumps(3, 2) }); later(S, jumpsEnd(3) + 0.3, sumLine("3 \\times 2", "6"))
  }, jumpsEnd(3) + 3),
  watch("mu-neg", "$3 \\times (-2)$ means three jumps of $-2$.", S => {
    keys(S, 2.4, 3); nline(S, { moves: jumps(3, -2) }); later(S, jumpsEnd(3) + 0.3, sumLine("3 \\times (-2)", "-6"))
  }, jumpsEnd(3) + 3),
  ask("mu-a0", "What is $4 \\times (-2)$?", S => { keys(S, 2.4, 3); nline(S, {}) }, {
    ...MCALC, answer: -8, typed: "−8", form: lineForm("4 \\times (-2)"),
    slips: [{ v: "8", say: "The jumps go to the left, below zero." }, { v: "−6", say: "That's three jumps. There are four." }],
    walk: [
      { say: "Each jump is $2$ to the left.", show: S => addMove(S, "w0", 0, -2, { arc: true }) },
      { say: "Make four of them.", show: S => { for (let i = 1; i < 4; i++) addMove(S, `w${i}`, -2 * i, -2 * (i + 1), { arc: true, at: 0.2 + (i - 1) * 0.85 }) } },
    ],
    then: S => nline(S, { moves: jumps(4, -2, 0.2) }),
  }),
  watch("mu-order", "$-2 \\times 3$ is the same as $3 \\times (-2)$. The order does not matter.", S => { keys(S, 2.4, 3); nline(S, { moves: jumps(3, -2, 0.2) }); sumLine("-2 \\times 3 = 3 \\times (-2)", "-6")(S) }, 5.4),
  watch("mu-pat", "What about a negative times a negative? Let's look at a pattern.", S => { keys(S, 2.4, 3); pattern(S, 2, { fresh: true }) }, 5.6),
  watch("mu-up", "Each time, the answer goes up by $3$.", S => { keys(S, 2.4, 3); pattern(S, 2, { arcs: 2 }) }, 5),
  ask("mu-p1", "Keep the pattern going. What is $-3 \\times (-1)$?", S => { keys(S, 2.4, 3); pattern(S, 3, { arcs: 2, ask: 3 }) }, {
    ...MCALC, answer: 3, form: lineForm("-3 \\times (-1)"),
    slips: [{ v: "−3", say: "The answers go up by $3$ each time. What comes after $0$?" }],
    walk: [
      { say: "The answers so far go $-6$, $-3$, $0$.", show: S => pattern(S, 3, { arcs: 2, ask: 3, pulseR: true }) },
      { say: "Each one is $3$ more than the one before.", show: S => pattern(S, 3, { arcs: 3, ask: 3 }) },
    ],
    then: S => pattern(S, 3, { arcs: 3 }),
  }),
  ask("mu-p2", "Now, what is $-3 \\times (-2)$?", S => { keys(S, 2.4, 3); pattern(S, 4, { arcs: 3, ask: 4 }) }, {
    ...MCALC, answer: 6, form: lineForm("-3 \\times (-2)"),
    slips: [{ v: "−6", say: "The answers go up by $3$ each time." }],
    walk: [
      { say: "The last answer was $3$.", show: S => pattern(S, 4, { arcs: 3, ask: 4, pulseR: true }) },
      { say: "Go up $3$ more.", show: S => pattern(S, 4, { arcs: 4, ask: 4 }) },
    ],
    then: S => pattern(S, 4, { arcs: 4 }),
  }),
  watch("mu-rule", "So a negative times a negative is positive.", S => { keys(S, 2.4, 3); pattern(S, 4, { arcs: 4, litLast: true }) }, 5),
  watch("mu-card", "These two rules are all you need.", S => { keys(S, 2.4, 3); rulesCard()(S); look(S) }, 6),
  ask("mu-a1", "Work out $-4 \\times 5$.", S => { keys(S, 2.4, 3); rulesCard()(S) }, {
    ...MCALC, answer: -20, typed: "−20", form: lineForm("-4 \\times 5"),
    slips: [{ v: "20", say: "The signs are different, so the answer is negative." }],
    walk: [
      { say: "One is negative and one is positive, so the signs are different.", show: rulesCard(1) },
      { say: "Work out $4 \\times 5$, then give it the sign.", show: S => { S.eqLit = ["ql"] } },
    ],
  }),
  ask("mu-a2", "Work out $-6 \\times -7$.", S => { keys(S, 2.4, 3); rulesCard()(S) }, {
    ...MCALC, answer: 42, form: lineForm("-6 \\times -7"),
    slips: [{ v: "−42", say: "Both are negative, so the signs are the same. Same signs make a positive." }],
    walk: [
      { say: "Both are negative, so the signs are the same.", show: rulesCard(0) },
      { say: "Work out $6 \\times 7$, then give it the sign.", show: S => { S.eqLit = ["ql"] } },
    ],
  }),
  ...inQuestion("Work out. (b) $-8 \\times -5$", [
    qIntro("x15-intro", S => { keys(S, 2.4, 3); rulesCard()(S); sumLine("-8 \\times -5")(S) }),
    ask("x15-ask", "Work out $-8 \\times -5$.", S => { keys(S, 2.4, 3); rulesCard()(S) }, {
      ...MCALC, answer: 40, form: lineForm("-8 \\times -5"),
      slips: [{ v: "−40", say: "Both are negative, so the signs are the same. Same signs make a positive." }],
      walk: [
        { say: "Both numbers are negative, so the signs are the same.", show: rulesCard(0) },
        { say: "Work out $8 \\times 5$, then give it the sign.", show: S => { S.eqLit = ["ql"] } },
      ],
    }),
  ]),
  ask("mu-sq", "$(-4)^2$ means $-4 \\times -4$. What is it?", S => { keys(S, 2.4, 3); rulesCard()(S) }, {
    ...MCALC, answer: 16, form: lineForm("(-4)^2"),
    slips: [{ v: "−16", say: "Two negatives multiplied make a positive." }, { v: "−8", say: "Squaring means times itself, not times $2$." }, { v: "8", say: "Squaring means times itself, not times $2$." }],
    walk: [
      { say: "It is $-4 \\times -4$, so the signs are the same.", show: rulesCard(0) },
      { say: "Work out $4 \\times 4$, then give it the sign.", show: S => { S.eqLit = ["ql"] } },
    ],
  }),
]

// ── 8. Dividing ──────────────────────────────────────────────────────────

const DRULES = ["Same signs make a positive, like $-18 \\div -3 = 6$.", "Different signs make a negative, like $-20 \\div 4 = -5$."]
const divCard = (lit: number | null = null) => (S: Scene) => { S.card = { numbered: true, lit, lines: DRULES } }

const DIVIDE: Beat[] = [
  watch("dv-undo", "Dividing undoes multiplying. Four jumps of $-3$ make $-12$.", S => {
    keys(S, 2.4, 3); nline(S, { a: -14, b: 2, every: 2, moves: jumps(4, -3) }); later(S, jumpsEnd(4) + 0.3, sumLine("4 \\times (-3)", "-12"))
  }, jumpsEnd(4) + 3),
  watch("dv-back", "So $-12$ shared into $4$ equal jumps makes jumps of $-3$. That is $-12 \\div 4 = -3$.", S => {
    keys(S, 2.4, 3); nline(S, { a: -14, b: 2, every: 2, moves: jumps(4, -3, 0.2) }); sumLine("-12 \\div 4", "-3")(S)
  }, 5.6),
  watch("dv-rule", "The same sign rules work for dividing.", S => { keys(S, 2.4, 3); divCard()(S); look(S) }, 5.4),
  ask("dv-a1", "Work out $-20 \\div 4$.", S => { keys(S, 2.4, 3); divCard()(S) }, {
    ...MCALC, answer: -5, typed: "−5", form: lineForm("-20 \\div 4"),
    slips: [{ v: "5", say: "The signs are different, so the answer is negative." }],
    walk: [
      { say: "One is negative and one is positive, so the signs are different.", show: divCard(1) },
      { say: "Work out $20 \\div 4$, then give it the sign.", show: S => { S.eqLit = ["ql"] } },
    ],
  }),
  ask("dv-a2", "Work out $-18 \\div -3$.", S => { keys(S, 2.4, 3); divCard()(S) }, {
    ...MCALC, answer: 6, form: lineForm("-18 \\div -3"),
    slips: [{ v: "−6", say: "Both are negative, so the signs are the same. Same signs make a positive." }],
    walk: [
      { say: "Both are negative, so the signs are the same.", show: divCard(0) },
      { say: "Work out $18 \\div 3$, then give it the sign.", show: S => { S.eqLit = ["ql"] } },
    ],
  }),
  ask("dv-a3", "Work out $24 \\div -6$.", S => { keys(S, 2.4, 3); divCard()(S) }, {
    ...MCALC, answer: -4, typed: "−4", form: lineForm("24 \\div -6"),
    slips: [{ v: "4", say: "The signs are different, so the answer is negative." }],
    walk: [
      { say: "One is positive and one is negative, so the signs are different.", show: divCard(1) },
      { say: "Work out $24 \\div 6$, then give it the sign.", show: S => { S.eqLit = ["ql"] } },
    ],
  }),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how negative numbers work.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Below zero, numbers are negative. The further down, the smaller the number.",
          "To go across zero, go to $0$ first, then the rest.",
          "When zero is between two numbers, the gap is the part below zero plus the part above.",
          "Taking away a negative adds, so $7 - (-2) = 7 + 2$. Adding a negative takes away.",
          "When multiplying or dividing, same signs make a positive and different signs make a negative.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...BELOW, ...COLDER, ...UPS, ...UPS_X, ...DIFF, ...TEMPS, ...ADDSUB, ...MULT, ...DIVIDE, ...END]

const PARTS: [string, string][] = [
  ["bz-intro", "Below zero"],
  ["cw-two", "Colder or warmer"],
  ["ud-intro", "Going up and down"],
  ["x3-intro", "Up and down in the exam"],
  ["df-intro", "The difference"],
  ["x8-intro", "Temperature questions"],
  ["as-turn", "Adding and taking away"],
  ["mu-pos", "Multiplying"],
  ["dv-undo", "Dividing"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)

