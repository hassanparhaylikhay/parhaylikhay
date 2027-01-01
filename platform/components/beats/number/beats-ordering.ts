/**
 * Ordering numbers (1.5, with 1.4 for changing between forms), on the
 * number board.
 *
 * The signs first, on a number line: the small, pointed end of < and >
 * faces the smaller number; = and ≠; ≤ and ≥. Then the exam's favourite:
 * a list written in different ways. Each one is written as a decimal
 * (a percent out of 100; a fraction made into hundredths or thousandths),
 * the decimals are written under each other with the points in a line and
 * the gaps filled with zeros, compared from the left, and tapped in order;
 * the answer is given in the question's own forms. Fractions can also be
 * made to share a bottom number (bars cut again into twentieths). Powers and
 * roots are worked out, or placed against a square or cube nearby (√17 is
 * just over 4). Standard form: the power first. Lengths: one unit first.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s21_11 Q9 (a) > (b) =; s23_12 Q3 11/20, 0.595, 62%, 5/8, 0.65; w21_11 Q2
 * 3/4, 0.8, 82%, 0.83, 17/20; w24_12 Q3 0.6, 0.606, 16/25, 66%, 2/3;
 * s13_11 Q4(a) <; s21_12 Q1(b) 7/10, 4/5, 17/20; w22_11 Q3 4/5, 13/15,
 * 27/30, 11/12; s20_12 Q3 ∛125, √196, 4³, 9²; s19_11 Q3 ∛63, 4, √17, 4.5;
 * s19_12 Q12(a) 1.7×10⁻⁵, 3.5×10⁻⁴, 4.2×10⁻⁴, 2.1×10⁻³; s22_11 Q9
 * 3300 mm, 34 m, 32 000 cm, 3.1 km.
 *
 * Colours: blue, yellow and pink for the numbers being compared, results
 * white, the place being compared lit yellow, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, type StripItem, BLUE, PINK, CHALK, YELLOW, resetBeat, say, strip, scale, dcol, bars, type Verdict } from "./scene"
import { type Beat, look, watch, room, ask, inQuestion, qIntro, withSay, pickBeat, tapOrder, tapStrip, tapDOrder } from "./kit"
import { speak } from "./openboard"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 2.4, rows = 3) => { resetBeat(S); room(S, true, eq, rows, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const line = (tex: string) => (S: Scene) => { S.eqFn = () => row([atom("l0", tex)]); look(S, ["eq"]) }
/** Two numbers with an empty sign between them (a pink box), or the sign once it is found. */
const signLine = (a: string, b: string, sign?: string) => (S: Scene) => {
  S.eqFn = () => row([atom("sa", a), sign ? op("ss", sign) : atom("sq", "\\square", { col: PINK }), atom("sb", b)], 0.3)
  look(S, ["eq"])
}
const SIGNS = ["$<$", "$>$", "$=$"]
/** The exam's list, as printed; `notes` are what each one is worth, written under it. */
const list = (items: [string, string][], notes: Record<string, string> = {}, o: { pulse?: string[] } = {}) => (S: Scene) => {
  const St = strip(S, items.map(([id, tex]): StripItem => ({ id, tex, note: notes[id], noteCol: CHALK })))
  St.pulse = o.pulse ?? []
}
const fracBox = (t: ENode, b: string, id = "fb") => frac(id, t, atom(`${id}b`, b))
/** Ask for a fraction's top over a new bottom: 11/20 = [ ]/100. */
const overAsk = (id: string, text: string, t: number, b: number, nb: number, board: (S: Scene) => void, then: (S: Scene) => void, slips: { v: string; say: string }[] = []): Beat =>
  ask(id, text, S => { keys(S); board(S) }, {
    calc: true, dec: true, answer: (t * nb) / b,
    form: (_S, box) => row([frac("f0", atom("f0t", String(t)), atom("f0b", String(b))), op("fe", "="), fracBox(box, String(nb))]),
    slips,
    walk: [
      { say: `$${b} \\times ${nb / b} = ${nb}$.`, show: S => { S.eqLit = ["f0b", "fbb"] } },
      { say: "Do the same to the top.", tex: `${t} \\times ${nb / b}`, show: S => { S.eqLit = ["f0t"] } },
    ],
    then,
  })
/** Ask for a fraction as a decimal. */
const decAsk = (id: string, text: string, t: number, b: number, nb: number, board: (S: Scene) => void, then: (S: Scene) => void, slips: { v: string; say: string }[] = []): Beat =>
  ask(id, text, S => { keys(S); board(S) }, {
    calc: true, dec: true, answer: t / b,
    form: (_S, box) => row([frac("f0", atom("f0t", String(t)), atom("f0b", String(b))), op("fe", "="), box]),
    slips,
    walk: [
      { say: `Make the bottom $${nb}$: $${b} \\times ${nb / b} = ${nb}$.`, show: S => { S.eqLit = ["f0b"] } },
      { say: "Do the same to the top, then write it as a decimal.", tex: `\\frac{${t} \\times ${nb / b}}{${nb}}`, show: S => { S.eqLit = ["f0t"] } },
    ],
    then,
  })
/** A Show me how step's light: one item of the exam list breathes. */
const stripPulse = (id: string) => (S: Scene) => { if (S.strip) S.strip.pulse = [id] }
/** ... or one point on the number line. */
const ptPulse = (id: string) => (S: Scene) => { for (const q of S.scale?.pts ?? []) q.pulse = q.id === id }
const writeNote = (id: string, tex: string) => (S: Scene) => { const it = S.strip?.items.find(x => x.id === id); if (it) { it.note = tex; it.noteCol = CHALK } }
/** The answer line in the question's own forms. */
const answerLine = (texs: string[]) => (S: Scene) => {
  S.eqFn = () => row(texs.flatMap((t, i) => (i ? [atom(`ac${i}`, ","), atom(`av${i}`, t)] : [atom(`av${i}`, t)])), 0.3)
  look(S, ["eq"])
}

// ── 1. Bigger and smaller ────────────────────────────────────────────────

const two = (S: Scene) => scale(S, { a: 0, b: 10, every: 1, lie: true, pts: [{ id: "p3", v: 3, tex: "3", col: BLUE }, { id: "p7", v: 7, tex: "7", col: YELLOW }] })

const SYMBOLS: Beat[] = [
  watch("sy-line", "On a number line, numbers get bigger as you go to the right.", S => { keys(S); two(S) }, 4.8),
  watch("sy-less", "$3$ is less than $7$. We write $3 < 7$.", S => { keys(S); two(S); signLine("3", "7", "<")(S) }, 5),
  watch("sy-more", "$7$ is more than $3$. We write $7 > 3$.", S => { keys(S); two(S); signLine("7", "3", ">")(S) }, 5),
  watch("sy-point", "The small, pointed end of the sign always faces the smaller number.", S => {
    keys(S); two(S); S.eqFn = () => row([atom("sa", "3"), op("ss", "<"), atom("sb", "7"), atom("gap", "\\qquad"), atom("sc", "7"), op("st", ">"), atom("sd", "3")], 0.3); S.eqLit = ["ss", "st"]; look(S, ["eq"])
  }, 5.6),
  pickBeat("sy-p1", "Which sign goes between $0.6$ and $0.58$?", S => {
    keys(S); scale(S, { a: 0.5, b: 0.7, every: 0.05, tick: 0.01, lie: true, pts: [{ id: "a", v: 0.6, tex: "0.6", col: BLUE }, { id: "b", v: 0.58, tex: "0.58", col: YELLOW }] }); signLine("0.6", "0.58")(S)
  }, {
    options: SIGNS, answer: 1,
    notes: { 0: "$0.6$ is $0.60$, which is more than $0.58$.", 2: "They are not the same. $0.6$ is $0.60$." },
    then: S => signLine("0.6", "0.58", ">")(S),
  }),
  pickBeat("sy-p2", "Which sign goes between $-3$ and $-5$?", S => {
    keys(S); scale(S, { a: -6, b: 0, every: 1, lie: true, pts: [{ id: "a", v: -3, tex: "-3", col: BLUE }, { id: "b", v: -5, tex: "-5", col: YELLOW }] }); signLine("-3", "-5")(S)
  }, {
    options: SIGNS, answer: 1,
    notes: { 0: "$-3$ is to the right of $-5$ on the line, so it is bigger.", 2: "They are not the same number." },
    then: S => signLine("-3", "-5", ">")(S),
  }),
  watch("sy-ne", "$=$ means equal, and $\\neq$ means not equal.", S => { alone(S); line("\\tfrac{1}{2} = 0.5 \\qquad 0.5 \\neq 5")(S) }, 5),
  watch("sy-le", "$\\leq$ means less than or equal to, and $\\geq$ means more than or equal to.", S => { alone(S); line("4 \\leq 4 \\qquad 5 \\geq 4")(S) }, 6),
]

const Q_S21 = "Insert the correct symbol $=$, $>$ or $<$ to make each statement correct. (a) $0.6$ kg $\\ldots\\ldots$ $60$ g (b) $15$ km $\\ldots\\ldots$ $15\\,000$ m"
const SYMBOLS_X: Beat[] = [
  ...inQuestion(Q_S21, [
    qIntro("x1-intro", S => { keys(S); signLine("0.6\\text{ kg}", "60\\text{ g}")(S) }),
    ask("x1-g", "First write both in grams. What is $0.6$ kg in grams?", S => { keys(S) }, {
      calc: true, dec: true, answer: 600,
      form: (_S, box) => row([atom("ql", "0.6\\text{ kg}"), op("qe", "="), box, atom("qg", "\\text{ g}")]),
      slips: [{ v: "60", say: "$0.6 \\times 1000$ is $600$." }, { v: "0.0006", say: "Kilograms to grams makes the number bigger. Multiply." }],
      walk: [
        { say: "Each kilogram is $1000$ grams.", show: S => { S.eqLit = ["qg"] } },
        { say: "So multiply $0.6$ by $1000$.", tex: "0.6 \\times 1000", show: S => { S.eqLit = ["ql"] } },
      ],
    }),
    pickBeat("x1-a", "So which sign goes between $0.6$ kg and $60$ g?", S => { keys(S); signLine("600\\text{ g}", "60\\text{ g}")(S) }, {
      options: SIGNS, answer: 1,
      notes: { 0: "$600$ g is more than $60$ g.", 2: "$600$ g and $60$ g are not the same." },
      then: S => signLine("0.6\\text{ kg}", "60\\text{ g}", ">")(S),
    }),
    pickBeat("x1-b", "Now $15$ km and $15\\,000$ m. There are $1000$ m in $1$ km.", S => { keys(S); signLine("15\\text{ km}", "15\\,000\\text{ m}")(S) }, {
      options: SIGNS, answer: 2,
      notes: { 0: "$15 \\times 1000 = 15\\,000$, so they are the same.", 1: "$15 \\times 1000 = 15\\,000$, so they are the same." },
      then: S => signLine("15\\text{ km}", "15\\,000\\text{ m}", "=")(S),
    }),
  ]),
]

// ── 2. Decimals in order ─────────────────────────────────────────────────

const D3 = [{ id: "a", dec: "0.65" }, { id: "b", dec: "0.595" }, { id: "c", dec: "0.6" }]
const DECIMALS: Beat[] = [
  watch("de-col", "To compare decimals, write them under each other with the points in a line.", S => { alone(S); dcol(S, D3) }, 5.2),
  watch("de-zero", "Fill the gaps with zeros, so each one has the same number of places.", S => { alone(S); dcol(S, D3, { pad: 3 }) }, 5),
  watch("de-tenths", "Now compare from the left. The tenths are $6$, $5$ and $6$.", S => { alone(S); dcol(S, D3, { pad: 3, lit: 0 }) }, 5.4),
  watch("de-least", "$0.595$ has the fewest tenths, so it is the smallest.", S => { alone(S); dcol(S, D3.map(r => ({ ...r, col: r.id === "b" ? YELLOW : undefined })), { pad: 3, lit: 0 }) }, 5),
  watch("de-hund", "$0.650$ and $0.600$ have the same tenths. In the hundredths, $5$ is more than $0$.", S => { alone(S); dcol(S, D3, { pad: 3, lit: 1 }) }, 6),
  tapDOrder("de-tap", "Tap them from the smallest up.", S => { alone(S); dcol(S, D3, { pad: 3 }) }, {
    order: ["b", "c", "a"],
  }),
]

// ── 3. Fractions, decimals and percentages ──────────────────────────────

const S23: [string, string][] = [["a", "0.65"], ["b", "\\frac{5}{8}"], ["c", "62\\%"], ["d", "\\frac{11}{20}"], ["e", "0.595"]]
const Q_S23 = "Write these numbers in order of size, starting with the smallest. $0.65 \\quad \\frac{5}{8} \\quad 62\\% \\quad \\frac{11}{20} \\quad 0.595$"
const S23N1 = { c: "0.62" }, S23N2 = { ...S23N1, d: "0.55" }
const S23COL = [{ id: "a", tex: "0.65", dec: "0.65" }, { id: "b", tex: "\\frac{5}{8}", dec: "0.625" }, { id: "c", tex: "62\\%", dec: "0.62" }, { id: "d", tex: "\\frac{11}{20}", dec: "0.55" }, { id: "e", tex: "0.595", dec: "0.595" }]

const W21: [string, string][] = [["a", "\\frac{3}{4}"], ["b", "0.83"], ["c", "\\frac{17}{20}"], ["d", "82\\%"], ["e", "0.8"]]
const Q_W21 = "Write these numbers in order of size, starting with the smallest. $\\frac{3}{4} \\quad 0.83 \\quad \\frac{17}{20} \\quad 82\\% \\quad 0.8$"
const W21COL = [{ id: "a", tex: "\\frac{3}{4}", dec: "0.75" }, { id: "b", tex: "0.83", dec: "0.83" }, { id: "c", tex: "\\frac{17}{20}", dec: "0.85" }, { id: "d", tex: "82\\%", dec: "0.82" }, { id: "e", tex: "0.8", dec: "0.8" }]

const W24: [string, string][] = [["a", "\\frac{2}{3}"], ["b", "66\\%"], ["c", "0.6"], ["d", "\\frac{16}{25}"], ["e", "0.606"]]
const Q_W24 = "Write these numbers in order of size, starting with the smallest. $\\frac{2}{3} \\quad 66\\% \\quad 0.6 \\quad \\frac{16}{25} \\quad 0.606$"
const W24COL = [{ id: "a", tex: "\\frac{2}{3}", dec: "0.6666", more: true }, { id: "b", tex: "66\\%", dec: "0.66" }, { id: "c", tex: "0.6", dec: "0.6" }, { id: "d", tex: "\\frac{16}{25}", dec: "0.64" }, { id: "e", tex: "0.606", dec: "0.606" }]

const Q_S13 = "Complete the statement in the answer space using one of these symbols. $\\leq \\quad < \\quad = \\quad > \\quad \\geq$ $\\quad 0.65 \\ldots\\ldots \\frac{27}{40}$"

const MIXED: Beat[] = [
  ...inQuestion(Q_S23, [
    qIntro("x2-intro", S => { keys(S); list(S23)(S) }),
    watch("x2-plan", "They are written in different ways. Let's write each one as a decimal.", S => { keys(S); list(S23, {}, { pulse: ["b", "c", "d"] })(S) }, 5),
    watch("x2-pc", "$62\\%$ means $62$ out of $100$, which is $0.62$.", S => { keys(S); list(S23, S23N1, { pulse: ["c"] })(S) }, 5),
    overAsk("x2-20", "Multiply the top and bottom of $\\frac{11}{20}$ by $5$. What is the new top?", 11, 20, 100, S => list(S23, S23N1, { pulse: ["d"] })(S), S => { writeNote("d", "0.55")(S); say(S, "$\\frac{55}{100}$ is $0.55$.", "calm", 600) }, [{ v: "16", say: "Multiply the top by $5$, don't add." }]),
    overAsk("x2-8", "Multiply the top and bottom of $\\frac{5}{8}$ by $125$. What is the new top?", 5, 8, 1000, S => list(S23, S23N2, { pulse: ["b"] })(S), S => { writeNote("b", "0.625")(S); say(S, "$\\frac{625}{1000}$ is $0.625$.", "calm", 600) }),
    watch("x2-col", "Now write them under each other, with the points in a line.", S => { keys(S); dcol(S, S23COL, { pad: 3 }) }, 5.4),
    tapDOrder("x2-tap", "Tap them from the smallest up.", S => { keys(S); dcol(S, S23COL, { pad: 3 }) }, {
      order: ["d", "e", "c", "b", "a"],
    }),
    watch("x2-ans", "Write the answer the way the question wrote them, not as decimals.", S => {
      keys(S); dcol(S, S23COL, { pad: 3, sorted: true }); answerLine(["\\frac{11}{20}", "0.595", "62\\%", "\\frac{5}{8}", "0.65"])(S)
    }, 6),
  ]),
  ...inQuestion(Q_W21, [
    qIntro("x3-intro", S => { keys(S); list(W21)(S) }),
    decAsk("x3-34", "Write $\\frac{3}{4}$ as a decimal.", 3, 4, 100, S => list(W21, {}, { pulse: ["a"] })(S), writeNote("a", "0.75"), [{ v: "0.34", say: "$\\frac{3}{4}$ is $3$ out of $4$. Make the bottom $100$ first." }]),
    decAsk("x3-1720", "Write $\\frac{17}{20}$ as a decimal.", 17, 20, 100, S => list(W21, { a: "0.75" }, { pulse: ["c"] })(S), writeNote("c", "0.85")),
    watch("x3-pc", "$82\\%$ is $0.82$. Now line them up.", S => { keys(S); dcol(S, W21COL, { pad: 2 }) }, 5),
    tapDOrder("x3-tap", "Tap them from the smallest up.", S => { keys(S); dcol(S, W21COL, { pad: 2 }) }, {
      order: ["a", "e", "d", "b", "c"],
      then: S => { if (S.dcol) S.dcol.sorted = true; answerLine(["\\frac{3}{4}", "0.8", "82\\%", "0.83", "\\frac{17}{20}"])(S) },
      wait: 5200,
    }),
  ]),
  ...inQuestion(Q_W24, [
    qIntro("x4-intro", S => { keys(S); list(W24)(S) }),
    watch("x4-23", "$\\frac{2}{3}$ is $0.666\\ldots$, with the $6$s going on for ever.", S => { keys(S); list(W24, { a: "0.666\\ldots", b: "0.66" }, { pulse: ["a"] })(S) }, 5.6),
    decAsk("x4-25", "Write $\\frac{16}{25}$ as a decimal.", 16, 25, 100, S => list(W24, { a: "0.666\\ldots", b: "0.66" }, { pulse: ["d"] })(S), writeNote("d", "0.64")),
    watch("x4-col", "Line them up. Fill the gaps with zeros, to four places.", S => { keys(S); dcol(S, W24COL, { pad: 4 }) }, 5.4),
    tapDOrder("x4-tap", "Tap them from the smallest up.", S => { keys(S); dcol(S, W24COL, { pad: 4 }) }, {
      order: ["c", "e", "d", "b", "a"],
      notes: { a: "$0.666\\ldots$ is more than $0.660$. Look at the third place." },
      then: S => { if (S.dcol) S.dcol.sorted = true; answerLine(["0.6", "0.606", "\\frac{16}{25}", "66\\%", "\\frac{2}{3}"])(S) },
      wait: 5200,
    }),
  ]),
  ...inQuestion(Q_S13, [
    qIntro("x5-intro", S => { keys(S); signLine("0.65", "\\tfrac{27}{40}")(S) }),
    decAsk("x5-40", "Write $\\frac{27}{40}$ as a decimal.", 27, 40, 1000, S => signLine("0.65", "\\tfrac{27}{40}")(S), () => undefined),
    pickBeat("x5-pick", "So which sign goes between $0.65$ and $\\frac{27}{40}$?", S => { keys(S); signLine("0.650", "0.675")(S) }, {
      options: ["$\\leq$", "$<$", "$=$", "$>$", "$\\geq$"], answer: 1,
      notes: { 0: "They are not equal, so the sign is just $<$.", 2: "$0.650$ and $0.675$ are not the same.", 3: "$0.650$ is less than $0.675$.", 4: "$0.650$ is less than $0.675$." },
      then: S => signLine("0.65", "\\tfrac{27}{40}", "<")(S),
    }),
  ]),
]

// ── 4. Fractions with the same bottom ────────────────────────────────────

const fb = (id: string, n: number, k: number, col: string, label: string) => ({ bar: { id, n, wholes: 1, label, labelCol: col }, seg: { id: `s${id}`, bar: id, from: 0, to: k / n, col } })
function fbars(S: Scene, list: ReturnType<typeof fb>[]) { bars(S, list.map(x => x.bar), list.map(x => x.seg)) }
const S21: [string, string][] = [["a", "\\frac{4}{5}"], ["b", "\\frac{7}{10}"], ["c", "\\frac{17}{20}"]]
const Q_S21B = "(b) Write these fractions in order of size, starting with the smallest. $\\frac{4}{5} \\quad \\frac{7}{10} \\quad \\frac{17}{20}$"
/** The three bars: each in its own parts, or (once worked out) in twentieths. */
const s21 = (twentieths: ("a" | "b")[] = []) => (S: Scene) => fbars(S, [
  twentieths.includes("a") ? fb("a", 20, 16, BLUE, "\\tfrac{16}{20}") : fb("a", 5, 4, BLUE, "\\tfrac{4}{5}"),
  twentieths.includes("b") ? fb("b", 20, 14, PINK, "\\tfrac{14}{20}") : fb("b", 10, 7, PINK, "\\tfrac{7}{10}"),
  fb("c", 20, 17, YELLOW, "\\tfrac{17}{20}"),
])
const W22: [string, string][] = [["a", "\\frac{11}{12}"], ["b", "\\frac{4}{5}"], ["c", "\\frac{27}{30}"], ["d", "\\frac{13}{15}"]]
const Q_W22 = "Write these fractions in order of size, starting with the smallest. $\\frac{11}{12} \\quad \\frac{4}{5} \\quad \\frac{27}{30} \\quad \\frac{13}{15}$"
const lcmCheck = (S: Scene, v: number): Verdict => {
  void S
  if (v === 60) return { v: "right" }
  if (v > 0 && v % 60 === 0) return { v: "notyet", say: "They all go into that, but there is a smaller one." }
  return { v: "wrong", say: [12, 5, 30, 15].filter(d => v % d).map(d => `$${d}$`).slice(0, 1).map(d => `${d} does not go into $${v}$.`)[0] }
}
const w22 = (S: Scene) => fbars(S, [fb("a", 12, 11, BLUE, "\\tfrac{11}{12}"), fb("b", 5, 4, PINK, "\\tfrac{4}{5}"), fb("c", 30, 27, YELLOW, "\\tfrac{27}{30}"), fb("d", 15, 13, CHALK, "\\tfrac{13}{15}")])

const SAME: Beat[] = [
  ...inQuestion(Q_S21B, [
    qIntro("x6-intro", S => { keys(S); s21()(S) }),
    watch("x6-same", "The bottoms are $5$, $10$ and $20$. Both $5$ and $10$ go into $20$.", S => { keys(S); s21()(S) }, 5.4),
    overAsk("x6-5", "Write $\\frac{4}{5}$ in twentieths. What is the top?", 4, 5, 20, S => s21()(S), S => s21(["a"])(S)),
    overAsk("x6-10", "Now $\\frac{7}{10}$ in twentieths. What is the top?", 7, 10, 20, S => s21(["a"])(S), S => s21(["a", "b"])(S)),
    watch("x6-cmp", "Now they are all in twentieths, with $16$, $14$ and $17$ parts.", S => { keys(S); s21(["a", "b"])(S) }, 5.4),
    tapOrder("x6-tap", "Tap them from the smallest up.", S => { keys(S); list(S21, { a: "\\tfrac{16}{20}", b: "\\tfrac{14}{20}", c: "\\tfrac{17}{20}" })(S) }, {
      order: ["b", "a", "c"],
    }),
  ]),
  ...inQuestion(Q_W22, [
    qIntro("x7-intro", S => { keys(S); w22(S) }),
    ask("x7-lcm", "Find a bottom they all go into. What is the smallest number that $12$, $5$, $30$ and $15$ all divide into?", S => { keys(S); w22(S) }, {
      calc: true, dec: true, answer: 60, check: lcmCheck,
      form: (_S, box) => row([atom("ql", "\\text{bottom}"), op("qe", "="), box]),
      walk: [
        { say: "Count up in $30$s, the biggest bottom.", tex: "30,\\ 60,\\ 90", show: S => { for (const b of S.bars?.bars ?? []) b.pulse = b.id === "c" } },
        { say: "Which of those can $12$ go into as well?", show: S => { for (const b of S.bars?.bars ?? []) b.pulse = b.id === "a" } },
      ],
    }),
    watch("x7-a", "$12 \\times 5 = 60$, so $\\frac{11}{12}$ is $\\frac{55}{60}$.", S => { keys(S); list(W22, { a: "\\tfrac{55}{60}" }, { pulse: ["a"] })(S) }, 5.4),
    overAsk("x7-b", "Write $\\frac{4}{5}$ in sixtieths. What is the top?", 4, 5, 60, S => { list(W22, { a: "\\tfrac{55}{60}" }, { pulse: ["b"] })(S) }, writeNote("b", "\\tfrac{48}{60}")),
    overAsk("x7-c", "Now $\\frac{27}{30}$. What is the top?", 27, 30, 60, S => { list(W22, { a: "\\tfrac{55}{60}", b: "\\tfrac{48}{60}" }, { pulse: ["c"] })(S) }, writeNote("c", "\\tfrac{54}{60}")),
    overAsk("x7-d", "Now $\\frac{13}{15}$. What is the top?", 13, 15, 60, S => { list(W22, { a: "\\tfrac{55}{60}", b: "\\tfrac{48}{60}", c: "\\tfrac{54}{60}" }, { pulse: ["d"] })(S) }, writeNote("d", "\\tfrac{52}{60}")),
    tapOrder("x7-tap", "Tap them from the smallest up.", S => { keys(S); list(W22, { a: "\\tfrac{55}{60}", b: "\\tfrac{48}{60}", c: "\\tfrac{54}{60}", d: "\\tfrac{52}{60}" })(S) }, {
      order: ["b", "d", "c", "a"],
    }),
  ]),
]

// ── 5. Powers and roots ──────────────────────────────────────────────────

const S20: [string, string][] = [["a", "4^3"], ["b", "9^2"], ["c", "\\sqrt{196}"], ["d", "\\sqrt[3]{125}"]]
const Q_S20 = "Write these numbers in order of size, starting with the smallest. $4^3 \\quad 9^2 \\quad \\sqrt{196} \\quad \\sqrt[3]{125}$"
const S19: [string, string][] = [["a", "\\sqrt{17}"], ["b", "4"], ["c", "4.5"], ["d", "\\sqrt[3]{63}"]]
const Q_S19 = "Write these numbers in order of size, starting with the smallest. $\\sqrt{17} \\quad 4 \\quad 4.5 \\quad \\sqrt[3]{63}$"
/** √17 and ∛63 placed on a line from 3.5 to 5 against 4 and 4.5. */
const roots = (o: { r17?: boolean; c63?: boolean } = {}) => (S: Scene) => scale(S, {
  a: 3.5, b: 5, every: 0.5, tick: 0.1, lie: true,
  pts: [
    { id: "b", v: 4, tex: "4", col: CHALK }, { id: "c", v: 4.5, tex: "4.5", col: CHALK },
    ...(o.r17 ? [{ id: "a", v: Math.sqrt(17), tex: "\\sqrt{17}", col: BLUE }] : []),
    ...(o.c63 ? [{ id: "d", v: Math.cbrt(63), tex: "\\sqrt[3]{63}", col: PINK }] : []),
  ],
})

const POWROOT: Beat[] = [
  ...inQuestion(Q_S20, [
    qIntro("x8-intro", S => { keys(S); list(S20)(S) }),
    ask("x8-a", "Work each one out. First, $4^3$.", S => { keys(S); list(S20, {}, { pulse: ["a"] })(S) }, {
      calc: true, answer: 64, form: (_S, box) => row([atom("ql", "4^3"), op("qe", "="), box]),
      slips: [{ v: "12", say: "$4^3$ is $4 \\times 4 \\times 4$, not $4 \\times 3$." }],
      walk: [{ say: "$4^3$ means three $4$s multiplied.", tex: "4 \\times 4 \\times 4", show: S => { S.eqLit = ["ql"] } }, { say: "Work out $4 \\times 4$ first, then times $4$ again.", show: stripPulse("a") }],
      then: writeNote("a", "64"),
    }),
    ask("x8-b", "Now $9^2$.", S => { keys(S); list(S20, { a: "64" }, { pulse: ["b"] })(S) }, {
      calc: true, answer: 81, form: (_S, box) => row([atom("ql", "9^2"), op("qe", "="), box]),
      slips: [{ v: "18", say: "$9^2$ is $9 \\times 9$." }],
      walk: [{ say: "$9^2$ means two $9$s multiplied.", tex: "9 \\times 9", show: S => { S.eqLit = ["ql"] } }, { say: "Now type that in.", show: stripPulse("b") }],
      then: writeNote("b", "81"),
    }),
    ask("x8-c", "Now $\\sqrt{196}$. Which number times itself makes $196$?", S => { keys(S); list(S20, { a: "64", b: "81" }, { pulse: ["c"] })(S) }, {
      calc: true, answer: 14, form: (_S, box) => row([atom("ql", "\\sqrt{196}"), op("qe", "="), box]),
      slips: [{ v: "98", say: "That's half of $196$. A square root times itself makes $196$." }],
      walk: [{ say: "$10 \\times 10 = 100$ and $20 \\times 20 = 400$, so it is between $10$ and $20$.", show: S => { S.eqLit = ["ql"] } }, { say: "$196$ ends in $6$, so try a number ending in $4$ or $6$.", tex: "14 \\times 14 \\ \\text{or}\\ 16 \\times 16", show: stripPulse("c") }],
      then: writeNote("c", "14"),
    }),
    ask("x8-d", "And $\\sqrt[3]{125}$. Which number times itself three times makes $125$?", S => { keys(S); list(S20, { a: "64", b: "81", c: "14" }, { pulse: ["d"] })(S) }, {
      calc: true, answer: 5, form: (_S, box) => row([atom("ql", "\\sqrt[3]{125}"), op("qe", "="), box]),
      walk: [{ say: "It is a cube root, so it is a number times itself three times.", show: S => { S.eqLit = ["ql"] } }, { say: "Try small numbers. $4 \\times 4 \\times 4 = 64$.", tex: "4 \\times 4 \\times 4 = 64", show: stripPulse("d") }],
      then: writeNote("d", "5"),
    }),
    tapOrder("x8-tap", "Now tap them from the smallest up.", S => { keys(S); list(S20, { a: "64", b: "81", c: "14", d: "5" })(S) }, {
      order: ["d", "c", "a", "b"],
    }),
  ]),
  ...inQuestion(Q_S19, [
    qIntro("x9-intro", S => { keys(S); list(S19)(S); roots()(S) }),
    ask("x9-16", "$\\sqrt{17}$ is not a whole number. Let's find where it sits. What is $4^2$?", S => { keys(S); list(S19, {}, { pulse: ["a"] })(S); roots()(S) }, {
      calc: true, dec: true, answer: 16, form: (_S, box) => row([atom("ql", "4^2"), op("qe", "="), box]),
      slips: [{ v: "8", say: "$4^2$ is $4 \\times 4$." }],
      walk: [{ say: "$4^2$ means $4 \\times 4$.", tex: "4 \\times 4", show: ptPulse("b") }, { say: "Now type that in.", show: S => { S.eqLit = ["ql"] } }],
    }),
    watch("x9-just", "$17$ is just more than $16$, so $\\sqrt{17}$ is just more than $4$.", S => { keys(S); list(S19, { a: "\\approx 4.1" })(S); roots({ r17: true })(S) }, 5.6),
    ask("x9-45", "Is it less than $4.5$? Work out $4.5^2$.", S => { keys(S); list(S19, { a: "\\approx 4.1" })(S); roots({ r17: true })(S) }, {
      calc: true, dec: true, answer: 20.25, form: (_S, box) => row([atom("ql", "4.5^2"), op("qe", "="), box]),
      slips: [{ v: "9", say: "$4.5^2$ is $4.5 \\times 4.5$." }],
      walk: [{ say: "$4.5^2$ means $4.5 \\times 4.5$.", tex: "4.5 \\times 4.5", show: ptPulse("c") }, { say: "Now type that in.", show: S => { S.eqLit = ["ql"] } }],
      then: S => speak(S, "$17$ is less than $20.25$, so $\\sqrt{17}$ is less than $4.5$."),
    }),
    ask("x9-64", "Now $\\sqrt[3]{63}$. What is $4^3$?", S => { keys(S); list(S19, { a: "\\approx 4.1" }, { pulse: ["d"] })(S); roots({ r17: true })(S) }, {
      calc: true, dec: true, answer: 64, form: (_S, box) => row([atom("ql", "4^3"), op("qe", "="), box]),
      slips: [{ v: "12", say: "$4^3$ is $4 \\times 4 \\times 4$." }],
      walk: [{ say: "$4^3$ means $4 \\times 4 \\times 4$.", tex: "4 \\times 4 \\times 4", show: ptPulse("b") }, { say: "Now type that in.", show: S => { S.eqLit = ["ql"] } }],
    }),
    watch("x9-under", "$63$ is just less than $64$, so $\\sqrt[3]{63}$ is just less than $4$.", S => { keys(S); list(S19, { a: "\\approx 4.1", d: "\\approx 3.98" })(S); roots({ r17: true, c63: true })(S) }, 5.6),
    tapOrder("x9-tap", "Now tap them from the smallest up.", S => { keys(S); list(S19, { a: "\\approx 4.1", d: "\\approx 3.98" })(S); roots({ r17: true, c63: true })(S) }, {
      order: ["d", "b", "a", "c"],
    }),
  ]),
]

// ── 6. Standard form ─────────────────────────────────────────────────────

const S19B: [string, string][] = [["a", "2.1 \\times 10^{-3}"], ["b", "4.2 \\times 10^{-4}"], ["c", "1.7 \\times 10^{-5}"], ["d", "3.5 \\times 10^{-4}"]]
const Q_S19B = "(a) Write these numbers in order of size, starting with the smallest. $2.1 \\times 10^{-3} \\quad 4.2 \\times 10^{-4} \\quad 1.7 \\times 10^{-5} \\quad 3.5 \\times 10^{-4}$"

const STDFORM: Beat[] = [
  ...inQuestion(Q_S19B, [
    qIntro("x10-intro", S => { alone(S); list(S19B)(S) }),
    watch("x10-pow", "Compare the powers of $10$ first. The more negative the power, the smaller the number.", S => { alone(S); list(S19B, { a: "10^{-3}", b: "10^{-4}", c: "10^{-5}", d: "10^{-4}" })(S) }, 6),
    tapStrip("x10-least", "Which one is the smallest? Tap it.", S => { alone(S); list(S19B, { a: "10^{-3}", b: "10^{-4}", c: "10^{-5}", d: "10^{-4}" })(S) }, {
      right: ["c"],
      notes: { a: "$10^{-3}$ is the biggest power here. Find the most negative one.", b: "$10^{-5}$ is more negative than $10^{-4}$.", d: "$10^{-5}$ is more negative than $10^{-4}$." },
    }),
    watch("x10-two", "Two have $10^{-4}$. For those, compare the numbers in front. $3.5$ is less than $4.2$.", S => { alone(S); list(S19B, { b: "4.2", d: "3.5" }, { pulse: ["b", "d"] })(S) }, 6),
    tapOrder("x10-tap", "Now tap them all from the smallest up.", S => { alone(S); list(S19B, { a: "10^{-3}", b: "10^{-4}", c: "10^{-5}", d: "10^{-4}" })(S) }, {
      order: ["c", "d", "b", "a"],
      notes: { b: "$3.5 \\times 10^{-4}$ is smaller than $4.2 \\times 10^{-4}$." },
    }),
  ]),
]

// ── 7. Units ─────────────────────────────────────────────────────────────

const S22: [string, string][] = [["a", "32\\,000\\text{ cm}"], ["b", "3300\\text{ mm}"], ["c", "3.1\\text{ km}"], ["d", "34\\text{ m}"]]
const Q_S22 = "Write these lengths in order of size, starting with the smallest. $32\\,000$ cm $\\quad 3300$ mm $\\quad 3.1$ km $\\quad 34$ m"
const mForm = (lead: string) => (_S: Scene, box: ENode) => row([atom("ql", lead), op("qe", "="), box, atom("qm", "\\text{ m}")])

const UNITS: Beat[] = [
  ...inQuestion(Q_S22, [
    qIntro("x11-intro", S => { keys(S); list(S22)(S) }),
    watch("x11-same", "They are in different units. Let's write them all in metres.", S => { keys(S); list(S22, { d: "34\\text{ m}" }, { pulse: ["a", "b", "c"] })(S) }, 5.2),
    ask("x11-cm", "There are $100$ cm in $1$ m. What is $32\\,000$ cm in metres?", S => { keys(S); list(S22, { d: "34\\text{ m}" }, { pulse: ["a"] })(S) }, {
      calc: true, dec: true, answer: 320, form: mForm("32\\,000\\text{ cm}"),
      slips: [{ v: "3200000", say: "Centimetres to metres makes the number smaller. Divide." }, { v: "32", say: "Divide by $100$, not $1000$." }],
      walk: [{ say: "Every $100$ cm make $1$ m.", show: S => { S.eqLit = ["ql"] } }, { say: "So divide by $100$.", tex: "32\\,000 \\div 100", show: stripPulse("a") }],
      then: writeNote("a", "320\\text{ m}"),
    }),
    ask("x11-mm", "There are $1000$ mm in $1$ m. What is $3300$ mm in metres?", S => { keys(S); list(S22, { a: "320\\text{ m}", d: "34\\text{ m}" }, { pulse: ["b"] })(S) }, {
      calc: true, dec: true, answer: 3.3, form: mForm("3300\\text{ mm}"),
      slips: [{ v: "33", say: "Divide by $1000$, not $100$." }, { v: "3300000", say: "Millimetres to metres makes the number smaller. Divide." }],
      walk: [{ say: "Every $1000$ mm make $1$ m.", show: S => { S.eqLit = ["ql"] } }, { say: "So divide by $1000$.", tex: "3300 \\div 1000", show: stripPulse("b") }],
      then: writeNote("b", "3.3\\text{ m}"),
    }),
    ask("x11-km", "There are $1000$ m in $1$ km. What is $3.1$ km in metres?", S => { keys(S); list(S22, { a: "320\\text{ m}", b: "3.3\\text{ m}", d: "34\\text{ m}" }, { pulse: ["c"] })(S) }, {
      calc: true, dec: true, answer: 3100, form: mForm("3.1\\text{ km}"),
      slips: [{ v: "310", say: "Multiply by $1000$, not $100$." }, { v: "0.0031", say: "Kilometres to metres makes the number bigger. Multiply." }],
      walk: [{ say: "Every kilometre is $1000$ m.", show: S => { S.eqLit = ["ql"] } }, { say: "So multiply by $1000$.", tex: "3.1 \\times 1000", show: stripPulse("c") }],
      then: writeNote("c", "3100\\text{ m}"),
    }),
    tapOrder("x11-tap", "Now tap them from the smallest up.", S => { keys(S); list(S22, { a: "320\\text{ m}", b: "3.3\\text{ m}", c: "3100\\text{ m}", d: "34\\text{ m}" })(S) }, {
      order: ["b", "d", "a", "c"],
    }),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to put numbers in order.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "The small, pointed end of $<$ or $>$ faces the smaller number.",
          "Write every number the same way first, usually as a decimal.",
          "Line decimals up by their points, fill the gaps with zeros, and compare from the left.",
          "Fractions can be compared with the same bottom number.",
          "Give the answer in the question's own form.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...SYMBOLS, ...SYMBOLS_X, ...DECIMALS, ...MIXED, ...SAME, ...POWROOT, ...STDFORM, ...UNITS, ...END]

const PARTS: [string, string][] = [
  ["sy-line", "Bigger and smaller"],
  ["x1-intro", "Signs in the exam"],
  ["de-col", "Decimals in order"],
  ["x2-intro", "Fractions, decimals and percentages"],
  ["x6-intro", "Fractions with the same bottom"],
  ["x8-intro", "Powers and roots"],
  ["x10-intro", "Standard form"],
  ["x11-intro", "Lengths in different units"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)

