/**
 * Sequences (2.7), on the number board.
 *
 * Counter patterns first: count them, see what each new pattern adds (the
 * new row lights yellow), so the terms go up by the same each time (the
 * term-to-term rule, a hop over each pair). Then the position n and the nth
 * term, read off the picture (n rows of 3 blue, 2 more pink: 3n + 2), used
 * forwards (a term from its position) and backwards (a position from a term).
 * Finding the nth term of a linear sequence: the times table of the
 * difference written over it, the arrows down give the number to add.
 * Powers (squares, cubes, 2ⁿ, 3ⁿ⁻¹), two sequences joined (2ⁿ⁺¹ + 5n + 1,
 * a fraction of two), and quadratic sequences (the second differences are
 * the same; half of it is the number of n², the rest is linear).
 *
 * Every typed nth term is checked by what it gives: a wrong rule is written
 * out as a grey row under the sequence ("yours"), and the note compares
 * ("Your rule gives 7, 13, 19. Each is 6 too big."); the usual slips (n + 6,
 * the first term as the number added, the sign of the difference) each have
 * their own note.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s22_12 Q9 counters 5, 8, 11 (a) 14, 17 (b) 3n + 2 (c) Pattern k = 12;
 * s21_11 Q14 (a) ×2 + 3 from 13 is 29 (b) square − 5: 11, first term ±2;
 * s19_11 Q12 u_r = 3r + 2: u₃ = 11, u_k = 50 gives k = 16; w22_11 Q13 (a)
 * 3n² − 1 is 2, 11, 26 (b) 1, 3, 9, 27, 81 is 3ⁿ⁻¹; s20_11 Q23 (a) 2n³ at
 * n = 3 is 54 (b) 4/3, 9/5, 16/7, 25/9: 36/11 and (n + 1)²/(2n + 1);
 * s23_11 Q15 1, 7, 13, 19 is 6n − 5; w24_11 Q8 2, 8, 14, 20: 26, 6n − 4;
 * s23_12 Q13 (a) 1, 3, 9, 27: 81 (b) 35, 31, 27, 23, 19 is 39 − 4n; w23_21
 * Q4(a) 5, 12, 19, 26, 33: 40, 7n − 2, T_k + T_(k+1) = 703 gives k = 50;
 * w21_22 Q4(a) 8, 12, 16: 4n + 4, 150 counters gives Pattern 36; w23_12 Q15
 * (a) 2nd term 28, 5th 16: 32, 24, 20 (b) 3, 9, 19, 33, 51 is 2n² + 1;
 * w21_11 Q20 4, 8, ..., 64: 128, 2ⁿ⁺¹ − 3, 2ⁿ⁺¹ + 5n + 1; w19_21 Q6
 * rectangles 3, 8, 15: 24, 35, n(n + 2); s20_12 Q17 T_n = n² + 5n − 2,
 * T₅ = 48.
 *
 * Colours: positions n blue, the hops (differences) yellow, a times table
 * blue, the number added pink, results green, the student's rule grey.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import { type Scene, type SDot, type SRow, type SHop, type SDown, type SPat, type FBox, BLUE, YELLOW, PINK, GREEN, CHALK, QUIET, resetBeat, seq, fmach, algValue, c } from "./scene"
import { type Beat, type Walk, look, lit, watch, room, ask, askAlg, askBoxes, askFrac, stack, inQuestion, qIntro, withSay, tapSeq, multiBox } from "./kit"
import { type Mistake } from "./poly"
import { solve, parseEq } from "./linear"
import { asked, checkUp, lookBack, pictured } from "./open-kit"
import { linearKind } from "./openlinear"
import { numTex } from "./mono"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
const A = (id: string, tex: string, col?: string) => atom(id, tex, { col })
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = f; look(S, ["eq"]) }
type R = Omit<SRow, "t0"> & { at?: number }
type H = Omit<SHop, "t0"> & { at?: number }
type D = Omit<SDown, "t0"> & { at?: number }
type Pt = Omit<SPat, "t0"> & { at?: number }
type Board = { rows: R[]; hops?: H[]; downs?: D[]; pats?: Pt[]; cols?: number; ring?: string[] }
/** A board of rows, hops, arrows and patterns (a function, so a beat can open it cold). */
const B = (b: Board) => (S: Scene) => { seq(S, b) }
const fmtN = (v: number) => (Number.isInteger(v) ? String(v) : numTex(v))
/** A row of terms. */
const terms = (id: string, label: string | undefined, vs: (number | string | null)[], o: { col?: string; cellCols?: (string | undefined)[]; at?: number; lit?: number[] } = {}): R =>
  ({ id, label, cells: vs.map(v => (v === null ? null : typeof v === "number" ? String(v) : v)), ...o })
/** The positions 1 to k. */
const posRow = (k: number, label = "$n$"): R => terms("n", label, Array.from({ length: k }, (_, i) => i + 1), { col: BLUE })
/** Hops over a row, each with the same change written over it. */
const hops = (row: string, k: number, tex: string | string[], o: { col?: string; at?: number; level?: number; gap?: number; below?: boolean } = {}): H[] =>
  Array.from({ length: k }, (_, i) => ({ row, i, tex: Array.isArray(tex) ? tex[i] : tex, col: o.col ?? YELLOW, level: o.level, below: o.below, at: (o.at ?? 0.3) + i * (o.gap ?? 0.35) }))
/** Arrows down from one row to another, each with its change. */
const downs = (from: string, to: string, k: number, tex: string, o: { col?: string; at?: number } = {}): D[] =>
  Array.from({ length: k }, (_, i) => ({ from, to, i, tex, col: o.col ?? PINK, at: (o.at ?? 0.3) + i * 0.3 }))

// counter patterns, each a function of n
type Mode = "plain" | "new" | "parts"
/** Shani's: a counter on top, n rows of 3, a counter underneath. */
const shani = (n: number, m: Mode): SDot[] => [
  { x: 1, y: 0, col: m === "parts" ? PINK : CHALK },
  ...Array.from({ length: n }, (_, r) => [0, 1, 2].map(x => ({ x, y: r + 1, col: m === "parts" ? BLUE : m === "new" && r === n - 1 && n > 1 ? YELLOW : CHALK }))).flat(),
  { x: 1, y: n + 1, col: m === "parts" ? PINK : CHALK },
]
/** Jamal's: a middle row of 4, with n rows of 2 above it and n below. */
const jamal = (n: number): SDot[] => [
  ...Array.from({ length: n }, (_, r) => [1, 2].map(x => ({ x, y: r, col: CHALK }))).flat(),
  ...[0, 1, 2, 3].map(x => ({ x, y: n, col: CHALK })),
  ...Array.from({ length: n }, (_, r) => [1, 2].map(x => ({ x, y: n + 1 + r, col: CHALK }))).flat(),
]
/** A rectangle n rows by n + 2 (the square blue and the two columns pink when shown in parts). */
const rect = (n: number, parts = false): SDot[] => Array.from({ length: n }, (_, r) => Array.from({ length: n + 2 }, (_, x) => ({ x, y: r, col: parts ? (x < n ? BLUE : PINK) : CHALK }))).flat()
/** An n by n square. */
const square = (n: number): SDot[] => Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, x) => ({ x, y: r, col: BLUE }))).flat()
const pats = (gen: (n: number) => SDot[], ns: number[], at = 0.3, gap = 0.9): Pt[] => ns.map((n, k) => ({ n, i: n - 1, dots: gen(n), at: at + k * gap }))

// ── the student's own rule, written out ──────────────────────────────────

const step = (d: number) => (d >= 0 ? `goes up by $${fmtN(d)}$` : `goes down by $${fmtN(-d)}$`)
/** What a typed nth term gives, term by term, compared with the sequence. */
function seqNote(t: string, ts: number[]): string | undefined {
  const v = ts.map((_, k) => algValue(t, { n: k + 1 }))
  if (v.some(x => x === null || !Number.isFinite(x))) return undefined
  const u = v as number[]
  const said = u.slice(0, 3).map(fmtN).join(", ")
  const gap = u.map((x, k) => x - ts[k])
  if (gap.every(g => Math.abs(g - gap[0]) < 1e-9) && Math.abs(gap[0]) > 1e-9) return `Your rule gives $${said}$. Each is $${fmtN(Math.abs(gap[0]))}$ too ${gap[0] > 0 ? "big" : "small"}.`
  const lin = (a: number[]) => a.slice(2).every((x, k) => Math.abs(x - a[k + 1] - (a[1] - a[0])) < 1e-9)
  if (lin(u) && lin(ts)) return `Your rule gives $${said}$. It ${step(u[1] - u[0])} each time, but the sequence ${step(ts[1] - ts[0])}.`
  return `Your rule gives $${said}$, but the sequence starts $${ts.slice(0, 3).map(fmtN).join(", ")}$.`
}
/** The typed rule's own row, grey, under the sequence row `under`. */
function yours(S: Scene, t: string, ts: number[], under: string) {
  const Q = S.seq
  if (!Q) return
  const v = ts.map((_, k) => algValue(t, { n: k + 1 }))
  if (v.some(x => x === null || !Number.isFinite(x))) return
  const rowY: R = { id: "you", label: "yours", cells: (v as number[]).map(fmtN), col: QUIET, cellCols: (v as number[]).map((x, k) => (Math.abs(x - ts[k]) < 1e-9 ? GREEN : QUIET)) }
  const rows = Q.rows.filter(r => r.id !== "you").map(({ t0, ...r }) => ({ ...r, at: t0 - S.time }))
  const k = rows.findIndex(r => r.id === under)
  rows.splice(k + 1, 0, { ...rowY, at: 0 })
  seq(S, { rows, hops: Q.hops.map(({ t0, ...h }) => ({ ...h, at: t0 - S.time })), downs: Q.downs.map(({ t0, ...d }) => ({ ...d, at: t0 - S.time })), pats: Q.pats.map(({ t0, ...p }) => ({ ...p, at: t0 - S.time })), cols: Q.cols, ring: Q.ring })
}
const unYours = (S: Scene) => {
  const Q = S.seq
  if (!Q || !Q.rows.some(r => r.id === "you")) return
  seq(S, { rows: Q.rows.filter(r => r.id !== "you").map(({ t0, ...r }) => ({ ...r, at: t0 - S.time })), hops: Q.hops.map(({ t0, ...h }) => ({ ...h, at: t0 - S.time })), downs: Q.downs.map(({ t0, ...d }) => ({ ...d, at: t0 - S.time })), pats: Q.pats.map(({ t0, ...p }) => ({ ...p, at: t0 - S.time })), cols: Q.cols, ring: Q.ring })
}
const L1 = (a: number, b: number) => Object.fromEntries(Object.entries({ n: a, "": b }).filter(([, v]) => v !== 0))
/** The usual slips for the nth term dn + c of a linear sequence. */
function nthMistakes(d: number, cc: number): Mistake[] {
  const first = d + cc
  const dn = `${d === -1 ? "-" : d}n`
  const out: Mistake[] = []
  if (d !== 1) out.push({ p: L1(1, d), say: `That adds $${d}$ to the position. The terms ${step(d)} each time, so it starts with $${dn}$.` })
  out.push({ p: L1(d, first), say: `$${dn} ${first < 0 ? "-" : "+"} ${Math.abs(first)}$ gives $${d + first}$ first, not $${first}$. Compare the terms with $${dn}$.` })
  if (cc !== 0) out.push({ p: L1(d, 0), say: `$${dn}$ gives $${d}, ${2 * d}, ${3 * d}$. Compare each term with it.` })
  if (cc !== 0) out.push({ p: L1(d, -cc), say: `Each term is $${Math.abs(cc)}$ ${cc < 0 ? "less" : "more"} than $${dn}$, so ${cc < 0 ? "take away" : "add"} $${Math.abs(cc)}$.` })
  if (cc !== d) out.push({ p: L1(cc, d), say: `The number in front of $n$ is the difference, $${d}$.` })
  const wrongWay = d < 0 ? `The terms go down, so it is $${dn}$.` : "The terms go up, so the number in front of $n$ is positive."
  out.push({ p: L1(-d, cc), say: wrongWay })
  // the sign of the difference wrong, but made to fit the first term
  out.push({ p: L1(-d, first + d), say: wrongWay })
  return out.filter(m => !(m.p.n === d && (m.p[""] ?? 0) === cc))
}
/** An nth term to type. A wrong one is written out under the sequence, and compared. */
function nthAsk(id: string, text: string, board0: (S: Scene) => void, o: { target: string; ts: number[]; under: string; mistakes?: Mistake[]; slips?: { v: string; say: string }[]; ops?: string[]; walk: Walk; lead?: string; form?: "simplified" | "any"; then?: (S: Scene) => void }): Beat {
  return askAlg(id, text, board0, {
    target: o.target, vars: ["n"], algOps: o.ops, form: o.form ?? "simplified", mistakes: o.mistakes, slips: o.slips,
    notes: t => seqNote(t, o.ts),
    onWrong: (S, t) => yours(S, t, o.ts, o.under),
    then: S => { unYours(S); o.then?.(S) },
    form2: (_S, box) => row([A("nl", o.lead ?? "n\\text{th term}"), op("ne", "="), box]),
    walk: o.walk,
  })
}
const POW = ["x²", "xⁿ", "÷"]

// ── 1. Terms and rules ───────────────────────────────────────────────────

const SH = (m: Mode) => pats(n => shani(n, m), [1, 2, 3])
const SH_TABLE = (cells: (number | null)[], o: { lit?: number[] } = {}): R[] => [terms("pn", "Pattern", [1, 2, 3, 4, 5], { col: BLUE }), terms("pc", "Counters", cells, o)]

const RULES: Beat[] = [
  watch("tr-pats", "Here are three patterns made of counters.", S => { alone(S); B({ pats: SH("plain"), rows: [], cols: 5 })(S) }, 5.2),
  ask("tr-count", "Pattern $1$ has $5$ counters and Pattern $2$ has $8$. How many are in Pattern $3$?", S => { keys(S); B({ pats: SH("plain"), rows: SH_TABLE([5, 8, null, null, null]), cols: 5 })(S) }, {
    answer: 11,
    slips: [{ v: "9", say: "Count the counters on the top and the bottom too." }, { v: "10", say: "Count again, row by row. Three rows of $3$, and $2$ more." }],
    form: (_S, box) => row([A("p3", "\\text{Pattern } 3"), op("e", "="), box]),
    walk: [{ say: "Count the rows of $3$.", show: lit("p3") }, { say: "Then the top and the bottom counters.", show: lit("e") }],
  }),
  watch("tr-name", "The numbers $5, 8, 11$ make a *sequence*. Each number in it is a *term*.", S => { alone(S); B({ pats: SH("plain"), rows: SH_TABLE([5, 8, 11, null, null], { lit: [0, 1, 2] }), cols: 5 })(S) }, 5.6),
  tapSeq("tr-tap", "Tap the $3$rd term.", S => { alone(S); B({ pats: SH("plain"), rows: SH_TABLE([5, 8, 11, null, null]), cols: 5 })(S) }, {
    row: "pc", right: [2],
    notes: { 0: "That's the $1$st term, from Pattern $1$.", 1: "That's the $2$nd term, from Pattern $2$." },
  }),
  watch("tr-new", "Each pattern has one more row of $3$ than the one before.", S => { alone(S); B({ pats: SH("new"), rows: SH_TABLE([5, 8, 11, null, null]), cols: 5 })(S) }, 5),
  watch("tr-hop", "So each term is $3$ more than the term before.", S => { alone(S); B({ pats: SH("new"), rows: SH_TABLE([5, 8, 11, null, null]), hops: hops("pc", 2, "+3", { at: 0.5, gap: 0.8 }), cols: 5 })(S) }, 5),
  watch("tr-rule", "Add $3$ is the *term-to-term rule*. It takes you from each term to the next.", S => { alone(S); B({ pats: SH("new"), rows: SH_TABLE([5, 8, 11, null, null]), hops: hops("pc", 2, "+3"), cols: 5 })(S) }, 5.4),
  ...inQuestion("Shani makes a sequence of patterns using counters.\n(a) Complete the table.", [
    qIntro("x1-intro", S => { keys(S); B({ pats: SH("plain"), rows: SH_TABLE([5, 8, 11, null, null]), cols: 5 })(S) }),
    ask("x1-p4", "How many counters are in Pattern $4$?", S => { keys(S); B({ pats: SH("plain"), rows: SH_TABLE([5, 8, 11, null, null]), hops: hops("pc", 2, "+3"), cols: 5 })(S) }, {
      answer: 14,
      slips: [{ v: "13", say: "The rule is add $3$. $11 + 3$." }, { v: "12", say: "The rule is add $3$, not add $1$." }, { v: "15", say: "The rule is add $3$. $11 + 3$." }],
      form: (_S, box) => row([A("p", "\\text{Pattern } 4"), op("e", "="), box]),
      walk: [{ say: "Pattern $3$ has $11$.", show: lit("p") }, { say: "Use the rule, add $3$.", show: lit("e") }],
    }),
    ask("x1-p5", "How many counters are in Pattern $5$?", S => { keys(S); B({ pats: SH("plain"), rows: SH_TABLE([5, 8, 11, 14, null]), hops: hops("pc", 3, "+3"), cols: 5 })(S) }, {
      answer: 17,
      slips: [{ v: "20", say: "One more step from $14$. $14 + 3$." }, { v: "16", say: "The rule is add $3$. $14 + 3$." }],
      form: (_S, box) => row([A("p", "\\text{Pattern } 5"), op("e", "="), box]),
      walk: [{ say: "Pattern $4$ has $14$.", show: lit("p") }, { say: "Add $3$ again.", show: lit("e") }],
    }),
    watch("x1-done", "Both numbers are needed for the mark.", S => { alone(S); B({ pats: SH("plain"), rows: SH_TABLE([5, 8, 11, 14, 17], { lit: [3, 4] }), hops: hops("pc", 4, "+3"), cols: 5 })(S) }, 4),
  ]),
  ...inQuestion("(a) This is the term-to-term rule for a sequence.\nMultiply by 2 and add 3\nThe first three terms in this sequence are 1, 5 and 13.\nWrite down the next term in this sequence.", [
    qIntro("x2-intro", S => { keys(S); B({ rows: [terms("t", undefined, [1, 5, 13, "?"], { cellCols: [undefined, undefined, undefined, PINK] })], hops: hops("t", 2, "\\times 2 + 3") })(S) }),
    ask("x2-ask", "Use the rule on $13$. What is the next term?", S => { keys(S); B({ rows: [terms("t", undefined, [1, 5, 13, "?"], { cellCols: [undefined, undefined, undefined, PINK] })], hops: [...hops("t", 2, "\\times 2 + 3"), { row: "t", i: 2, tex: "\\times 2 + 3", col: YELLOW }] })(S) }, {
      answer: 29,
      slips: [
        { v: "16", say: "Multiply by $2$ first, then add $3$." },
        { v: "26", say: "That's $13 \\times 2$. Now add $3$ as well." },
        { v: "32", say: "Multiply first, then add. $13 \\times 2$, then $+ 3$." },
        { v: "21", say: "Use the rule on $13$, not the gaps between the terms." },
      ],
      form: (_S, box) => row([A("q", "13 \\times 2 + 3"), op("e", "="), box]),
      walk: [{ say: "Multiply $13$ by $2$.", show: lit("q") }, { say: "Then add $3$.", show: lit("e") }],
    }),
  ]),
  ...inQuestion("(b) This is the term-to-term rule for a different sequence.\nSquare and subtract 5\nThe second and third terms in this sequence are $-1$ and $-4$.\n(i) Write down the fourth term in this sequence.", [
    qIntro("x3-intro", S => { keys(S); B({ rows: [posRow(4, "position"), terms("t", undefined, ["?", -1, -4, "?"], { cellCols: [PINK, undefined, undefined, PINK] })], hops: [{ row: "t", i: 1, tex: "(\\;)^2 - 5", col: YELLOW }] })(S) }),
    ask("x3-ask", "Use the rule on $-4$. What is the fourth term?", S => { keys(S); B({ rows: [posRow(4, "position"), terms("t", undefined, ["?", -1, -4, "?"], { cellCols: [PINK, undefined, undefined, PINK] })], hops: [{ row: "t", i: 1, tex: "(\\;)^2 - 5", col: YELLOW }, { row: "t", i: 2, tex: "(\\;)^2 - 5", col: YELLOW }] })(S) }, {
      answer: 11, neg: true,
      slips: [{ v: "−21", say: "$(-4)^2$ is $+16$. A negative number squared is positive." }, { v: "21", say: "Square, then subtract $5$. $16 - 5$." }, { v: "16", say: "Then subtract $5$ as well." }, { v: "3", say: "$(-4)^2$ is $-4 \\times -4$, which is $16$." }],
      form: (_S, box) => row([A("q", "(-4)^2 - 5"), op("e", "="), box]),
      walk: [{ say: "Square $-4$. Two negatives multiply to a positive.", show: lit("q") }, { say: "Then subtract $5$.", show: lit("e") }],
    }),
  ]),
  ...inQuestion("(b) Square and subtract 5\nThe second and third terms in this sequence are $-1$ and $-4$.\n(ii) Write down the two possible values for the first term in this sequence.", [
    qIntro("x4-intro", S => { keys(S); machine(0)(S) }, { say: "Here is part (ii) of the same question." }),
    watch("x4-back", "The rule took the first term to $-1$. To go back, undo each step, the last one first.", S => { alone(S); machine(2)(S) }, 6.4),
    askBoxes("x4-ask", "Undo it. $-1 + 5$, then a square root. What are the two possible first terms?", S => { keys(S); machine(2)(S) }, {
      n: 2, shape: undefined, typed: "2\n−2", answer: 2, boxNeg: [true, true],
      check: (_S, vs) => {
        const [a, b] = vs
        if ((a === 2 && b === -2) || (a === -2 && b === 2)) return { v: "right" }
        if (a === b) return { v: "wrong", say: "The two answers are different. One is positive and one negative." }
        if ([a, b].includes(2) || [a, b].includes(-2)) return { v: "wrong", say: "One is right. A negative number squared is positive too, so there is a negative answer as well." }
        if ([a, b].includes(4) || [a, b].includes(-4)) return { v: "wrong", say: "$-1 + 5$ is $4$. Then undo the square with a square root." }
        if ([a, b].includes(-6) || [a, b].includes(6)) return { v: "wrong", say: "Undo the $-5$ with $+5$. $-1 + 5$ is $4$." }
        return { v: "wrong", say: "Undo the $-5$ first, then the square." }
      },
      form: S => row([A("f1", "\\text{first term}"), op("e1", "="), multiBox(S, 0), op("or", "\\text{or}"), multiBox(S, 1)]),
      walk: [{ say: "Undo the $-5$ with $+5$. $-1 + 5 = 4$.", show: lit("f1") }, { say: "Undo the square with a square root. Two numbers square to $4$.", show: lit("e1") }],
    }),
    watch("x4-mark", "Undoing it, $\\sqrt{-1 + 5}$, earns a method mark on its own.", S => { alone(S); machine(3)(S) }, 4.6),
  ]),
]
/** The rule as a machine, and the undo row as far as built (k: 0 none, 2 the steps, 3 the answers). */
function machine(k: number) {
  const V = (id: string, tex: string, col = CHALK): Omit<FBox, "t0"> => ({ id, tex, kind: "val", col })
  const O = (id: string, tex: string, col = YELLOW): Omit<FBox, "t0"> => ({ id, tex, kind: "op", col })
  return (S: Scene) => {
    fmach(S, [V("f", "?", PINK), O("sq", "(\\;)^2"), O("m5", "-5"), V("t2", "-1")],
      [k >= 3 ? V("b0", "\\pm 2", GREEN) : null, k >= 2 ? O("rt", "\\sqrt{\\;}", PINK) : null, k >= 2 ? O("p5", "+5", PINK) : null, k >= 1 ? V("b3", "-1") : null], { step: 0.6 })
  }
}

// ── 2. The nth term ──────────────────────────────────────────────────────

const SHN = (cells: (number | string | null)[], m: Mode = "parts"): Board => ({ pats: SH(m), rows: [terms("n", "$n$", [1, 2, 3, 4, 5], { col: BLUE }), terms("pc", "Counters", cells)], cols: 5 })

const NTH: Beat[] = [
  watch("nt-pos", "Each term has a position, $1$st, $2$nd, $3$rd and so on. The position is called $n$.", S => { alone(S); B(SHN([5, 8, 11, 14, 17], "plain"))(S) }, 6),
  watch("nt-pic", "Pattern $n$ has $n$ rows of $3$, and $2$ more counters.", S => { alone(S); B(SHN([5, 8, 11, 14, 17]))(S) }, 5.2),
  watch("nt-rule", "So Pattern $n$ has $3n + 2$ counters. This is the *nth term*. It gives any term from its position.", S => {
    resetBeat(S); room(S, false, 1.4); B(SHN([5, 8, 11, 14, 17]))(S)
    S.eqFn = () => row([A("nt", "n\\text{th term}"), op("e", "="), A("r", `${c(BLUE, "3n")} + ${c(PINK, "2")}`)]); look(S, ["eq"])
  }, 6.6),
  ask("nt-use", "Use it. How many counters are in Pattern $20$?", S => { keys(S); B(SHN([5, 8, 11, 14, 17]))(S) }, {
    answer: 62, calc: true,
    slips: [{ v: "100", say: "It is $3 \\times 20 + 2$. Multiply first, then add." }, { v: "22", say: "$3n$ means $3 \\times n$. So $3 \\times 20$ first." }, { v: "66", say: "Multiply first, then add. $3 \\times 20 + 2$." }],
    form: (_S, box) => row([A("q", `${c(BLUE, "3 \\times 20")} + ${c(PINK, "2")}`), op("e", "="), box]),
    walk: [{ say: "Put $20$ in for $n$.", show: lit("q") }, { say: "$3 \\times 20$, then add $2$.", show: lit("e") }],
  }),
  ...inQuestion("The $r$th term of a sequence, $u_r$, is given by $u_r = 3r + 2$.\n(a) Find the third term, $u_3$, in this sequence.", [
    qIntro("x5-intro", S => { keys(S); show(() => row([A("u", "u_r"), op("e", "="), A("r", "3r + 2")]))(S) }),
    ask("x5-a", "Here the position is called $r$. Put $3$ in for $r$. What is $u_3$?", S => { keys(S) }, {
      answer: 11,
      slips: [{ v: "33", say: "$3r$ means $3 \\times r$, so $3 \\times 3$." }, { v: "15", say: "Multiply first, then add. $3 \\times 3 + 2$." }, { v: "8", say: "It is $3 \\times 3$, not $3 + 3$." }],
      form: (_S, box) => lines("w", row([A("u", "u_r"), op("e", "="), A("r", "3r + 2")]), row([A("u3", "u_3"), op("e2", "="), A("s", "3 \\times 3 + 2"), op("e3", "="), box])),
      walk: [{ say: "$r$ is $3$.", show: lit("s") }, { say: "Multiply, then add $2$.", show: lit("e3") }],
    }),
  ]),
  ...inQuestion("(b) Given that $u_k = 50$, find the value of $k$.", [
    qIntro("x6-intro", S => { keys(S); show(() => row([A("u", "u_r"), op("e", "="), A("r", "3r + 2")]))(S) }, { say: "Here is part (b) of the same question." }),
    watch("x6-back", "This time $50$ is a term, and we want its position, $k$. So $3k + 2 = 50$.", S => { alone(S); show(() => lines("w", row([A("u", "u_k"), op("e", "="), A("r", "3k + 2")]), row([A("l", "3k + 2"), op("e2", "="), A("f", "50", PINK)])))(S) }, 6),
    ...solve("x6s", parseEq("3k+2=50", "k"), [
      { k: "cross", id: "b", text: "Move the $+2$ across.", options: ["$-2$", "$+2$", "$\\div 2$"], answer: 0, notes: { 1: "Moving across does the opposite.", 2: "The $2$ is added, not multiplying." } },
      { k: "sum", side: "R", text: "Work out the right side." },
      { k: "div", text: "What is multiplying $k$? Move it across.", options: ["$\\div 3$", "$\\times 3$", "$-3$"], answer: 0, notes: { 1: "Moving across does the opposite.", 2: "The $3$ multiplies $k$." } },
      { k: "final", text: "So what is $k$?" },
    ]),
  ]),
  watch("nt-sq", "An $n$th term can have a power. For $3n^2 - 1$, square $n$ first, then multiply by $3$. When $n = 2$, that is $11$.", S => {
    alone(S); show(() => lines("w", row([A("a", "3n^2 - 1")]), row([A("c", `3 \\times ${c(BLUE, "2")}^2 - 1 = 3 \\times 4 - 1 = 11`)])))(S)
  }, 6.4),
  ...inQuestion("(a) The $n$th term of a sequence is $3n^2 - 1$.\nFind the first three terms of the sequence.", [
    qIntro("x7-intro", S => { keys(S); B({ rows: [posRow(3), terms("t", "term", ["?", "?", "?"], { col: PINK })] })(S) }),
    askBoxes("x7-ask", "Put $n = 1$, $2$ and $3$ into $3n^2 - 1$.", S => { keys(S); B({ rows: [posRow(3), terms("t", "term", ["?", "?", "?"], { col: PINK })] })(S) }, {
      n: 3, shape: undefined, typed: "2\n11\n26", answer: 2, boxNeg: [true, true, true],
      check: (_S, vs) => {
        const right = [2, 11, 26]
        const ok = vs.map((v, k) => v === right[k])
        if (ok.every(Boolean)) return { v: "right" }
        if (vs.join() === "8,35,80") return { v: "wrong", say: "Square $n$ first, then multiply by $3$. $3 \\times 1^2$ is $3$." }
        if (vs.join() === "-1,2,11") return { v: "wrong", say: "The first term is when $n = 1$, not $n = 0$." }
        if (vs.join() === "5,11,17" || vs.join() === "2,5,8") return { v: "wrong", say: "$n^2$ means $n \\times n$, not $n \\times 2$." }
        const bad = ok.findIndex(x => !x)
        return { v: "wrong", say: ok.filter(Boolean).length === 2 ? `Two are right. Check the term for $n = ${bad + 1}$.` : `Check each one. For $n = ${bad + 1}$, it is $3 \\times ${bad + 1}^2 - 1$.` }
      },
      form: S => row([multiBox(S, 0), op("c1", ","), multiBox(S, 1), op("c2", ","), multiBox(S, 2)]),
      walk: [{ say: "For $n = 1$, $3 \\times 1^2 - 1$.", show: lit("c1") }, { say: "Square first each time, then multiply by $3$.", show: lit("c2") }],
      then: S => B({ rows: [posRow(3), terms("t", "term", [2, 11, 26], { col: GREEN })] })(S),
    }),
  ]),
  ...inQuestion("(a) The formula for the $n$th term of a sequence is $2n^3$.\nFind the 3rd term of this sequence.", [
    qIntro("x8-intro", S => { keys(S); show(() => row([A("a", "2n^3")]))(S) }),
    ask("x8-ask", "Put $n = 3$ into $2n^3$. What is the 3rd term?", S => { keys(S) }, {
      answer: 54, calc: true,
      slips: [{ v: "216", say: "Only the $n$ is cubed. Cube $3$ first, then multiply by $2$." }, { v: "18", say: "$n^3$ is $n \\times n \\times n$, so $3^3 = 27$." }, { v: "12", say: "$n^3$ is $n \\times n \\times n$, not $n \\times 3$." }],
      form: (_S, box) => row([A("a", "2 \\times 3^3"), op("e", "="), box]),
      walk: [{ say: "$3^3$ is $3 \\times 3 \\times 3$.", show: lit("a") }, { say: "Then times $2$.", show: lit("e") }],
    }),
  ]),
]

// ── 3. Finding the nth term ──────────────────────────────────────────────

const S8 = [1, 7, 13, 19]
const F8 = (o: { hop?: boolean; six?: boolean; down?: boolean } = {}): Board => ({
  rows: [posRow(4), ...(o.six ? [terms("m", "$6n$", [6, 12, 18, 24], { col: BLUE })] : []), terms("t", "term", S8)],
  hops: o.hop ? hops("t", 3, "+6", { below: true }) : [],
  downs: o.down ? downs("m", "t", 4, "-5") : [],
})
const S10 = [35, 31, 27, 23, 19]
const F10 = (o: { m?: boolean; down?: boolean } = {}): Board => ({
  rows: [posRow(5), ...(o.m ? [terms("m", "$-4n$", [-4, -8, -12, -16, -20], { col: BLUE })] : []), terms("t", "term", S10)],
  hops: hops("t", 4, "-4", { below: true }),
  downs: o.down ? downs("m", "t", 5, "+39") : [],
})
const S11 = [5, 12, 19, 26, 33]
const JM = (k = 3) => pats(jamal, [1, 2, 3].slice(0, k), 0.3, 0.7)

const FIND: Beat[] = [
  ...inQuestion("These are the first four terms of a sequence.\n$1 \\quad 7 \\quad 13 \\quad 19$\nFind an expression, in terms of $n$, for the $n$th term of this sequence.", [
    qIntro("x9-intro", S => { keys(S); B(F8())(S) }),
    ask("x9-d", "What does it go up by each time?", S => { keys(S); B(F8())(S) }, {
      answer: 6,
      slips: [{ v: "7", say: "That's the second term. How much is added each time?" }, { v: "1", say: "That's the first term. How much is added each time?" }],
      form: (_S, box) => row([A("d", "\\text{up by}"), op("e", "="), box]),
      walk: [{ say: "From $1$ to $7$.", show: lit("d") }, { say: "And from $7$ to $13$. The same each time.", show: lit("e") }],
      then: S => B(F8({ hop: true }))(S),
    }),
    watch("x9-six", "The $6$ times table goes up by $6$ too. Its $n$th term is $6n$. Write it over the sequence.", S => { alone(S); B(F8({ hop: true, six: true }))(S) }, 6),
    ask("x9-gap", "Each term is the $6$ times table, take away what?", S => { keys(S); B(F8({ hop: true, six: true }))(S) }, {
      answer: 5,
      slips: [{ v: "6", say: "Compare $1$ with $6$, and $7$ with $12$." }, { v: "1", say: "Compare each term with the number above it. $6$ take away what makes $1$?" }],
      form: (_S, box) => row([A("d", "\\text{take away}"), box]),
      walk: [{ say: "Look at the first column, $6$ and $1$.", show: lit("d") }, { say: "Each column is the same.", show: lit("d") }],
      then: S => B(F8({ hop: true, six: true, down: true }))(S),
    }),
    nthAsk("x9-ask", "So what is the $n$th term?", S => { keys(S); B(F8({ hop: true, six: true, down: true }))(S) }, {
      target: "6n−5", ts: S8, under: "t", mistakes: nthMistakes(6, -5),
      walk: [{ say: "It starts with $6n$.", show: S => { S.eqLit = ["nl"] } }, { say: "Then each term is $5$ less.", show: S => { S.eqLit = ["ne"] } }],
    }),
    watch("x9-check", "Check it. When $n = 1$, $6 \\times 1 - 5 = 1$. $6n$ with any number after it earns one mark.", S => {
      resetBeat(S); room(S, false, 1.4); B(F8({ hop: true, six: true, down: true }))(S)
      show(() => row([A("a", "6 \\times 1 - 5 = 1", GREEN)]))(S)
    }, 6),
  ]),
  ...inQuestion("These are the first four terms of a sequence.\n$2 \\quad 8 \\quad 14 \\quad 20$\n(a) Find the next number in the sequence.\n(b) Find an expression, in terms of $n$, for the $n$th term of this sequence.", [
    qIntro("x10-intro", S => { keys(S); B({ rows: [posRow(5), terms("t", "term", [2, 8, 14, 20, "?"], { cellCols: [undefined, undefined, undefined, undefined, PINK] })] })(S) }),
    ask("x10-a", "Your turn. What is the next number?", S => { keys(S); B({ rows: [posRow(5), terms("t", "term", [2, 8, 14, 20, "?"], { cellCols: [undefined, undefined, undefined, undefined, PINK] })] })(S) }, {
      answer: 26,
      slips: [{ v: "22", say: "It goes up by $6$ each time. $20 + 6$." }, { v: "28", say: "It goes up by $6$ each time, not $8$." }],
      form: (_S, box) => row([A("d", "\\text{next}"), op("e", "="), box]),
      walk: [{ say: "What does it go up by?", show: lit("d") }, { say: "Add that to $20$.", show: lit("e") }],
    }),
    nthAsk("x10-b", "Now find the $n$th term.", S => { keys(S); B({ rows: [posRow(5), terms("t", "term", [2, 8, 14, 20, 26])], hops: hops("t", 4, "+6") })(S) }, {
      target: "6n−4", ts: [2, 8, 14, 20, 26], under: "t", mistakes: nthMistakes(6, -4),
      walk: [{ say: "It goes up by $6$, so it starts with $6n$.", show: S => { S.eqLit = ["nl"] } }, { say: "Compare each term with the $6$ times table.", show: S => { S.eqLit = ["ne"] } }],
    }),
  ]),
  watch("fn-down", "When the terms go down, the number in front of $n$ is negative. $35, 31, 27$ goes down by $4$ each time, so it starts with $-4n$.", S => { alone(S); B(F10({ m: true }))(S) }, 7),
  ...inQuestion("(b) These are the first five terms of a different sequence.\n$35 \\quad 31 \\quad 27 \\quad 23 \\quad 19$\nFind an expression, in terms of $n$, for the $n$th term of this sequence.", [
    qIntro("x11-intro", S => { keys(S); B(F10())(S) }),
    ask("x11-gap", "Each term is $-4n$ add what?", S => { keys(S); B(F10({ m: true }))(S) }, {
      answer: 39,
      slips: [{ v: "31", say: "Compare $35$ with $-4$. From $-4$ up to $35$ is $39$." }, { v: "35", say: "$35$ is the first term. $-4n$ is $-4$ there, so add more than $35$." }, { v: "4", say: "Compare each term with the number above it, $35$ with $-4$." }],
      form: (_S, box) => row([A("d", "\\text{add}"), box]),
      walk: [{ say: "Look at the first column, $-4$ and $35$.", show: lit("d") }, { say: "From $-4$ up to $0$ is $4$, then up to $35$.", show: lit("d") }],
      then: S => B(F10({ m: true, down: true }))(S),
    }),
    nthAsk("x11-ask", "So what is the $n$th term?", S => { keys(S); B(F10({ m: true, down: true }))(S) }, {
      target: "39−4n", ts: S10, under: "t", mistakes: nthMistakes(-4, 39),
      walk: [{ say: "It starts with $-4n$.", show: S => { S.eqLit = ["nl"] } }, { say: "Then add the number you just found.", show: S => { S.eqLit = ["ne"] } }],
    }),
  ]),
  ...inQuestion("(a) These are the first five terms of a sequence.\n$5 \\quad 12 \\quad 19 \\quad 26 \\quad 33$\n(i) Find the next term of the sequence.\n(ii) Find an expression for the $n$th term of the sequence.", [
    qIntro("x12-intro", S => { keys(S); B({ rows: [posRow(5), terms("t", "term", S11)] })(S) }),
    ask("x12-i", "What is the next term?", S => { keys(S); B({ rows: [posRow(5), terms("t", "term", S11)] })(S) }, {
      answer: 40,
      slips: [{ v: "38", say: "It goes up by $7$ each time. $33 + 7$." }, { v: "39", say: "It goes up by $7$ each time. $33 + 7$." }],
      form: (_S, box) => row([A("d", "\\text{next}"), op("e", "="), box]),
      walk: [{ say: "What does it go up by?", show: lit("d") }, { say: "Add that to $33$.", show: lit("e") }],
    }),
    nthAsk("x12-ii", "What is the $n$th term?", S => { keys(S); B({ rows: [posRow(5), terms("t", "term", S11)], hops: hops("t", 4, "+7") })(S) }, {
      target: "7n−2", ts: S11, under: "t", mistakes: nthMistakes(7, -2),
      walk: [{ say: "It goes up by $7$, so it starts with $7n$.", show: S => { S.eqLit = ["nl"] } }, { say: "Compare $5$ with $7$.", show: S => { S.eqLit = ["ne"] } }],
    }),
  ]),
  ...inQuestion("(iii) $T_k$ and $T_{k + 1}$ are consecutive terms of the sequence.\nThe sum of these two terms is $703$.\nFind the value of $k$.", [
    qIntro("x13-intro", S => { keys(S); show(() => row([A("t", "T_n"), op("e", "="), A("r", "7n - 2")]))(S) }, { say: "Here is part (iii). It uses the $n$th term $7n - 2$." }),
    watch("x13-tk", "$T_k$ is the term in position $k$. Put $k$ in for $n$. $T_k = 7k - 2$.", S => { alone(S); show(() => lines("w", row([A("t", "T_n"), op("e", "="), A("r", "7n - 2")]), row([A("tk", "T_k"), op("e2", "="), A("rk", `7${c(BLUE, "k")} - 2`)])))(S) }, 5.6),
    askAlg("x13-next", "The next term is in position $k + 1$. What is $T_{k + 1}$, multiplied out?", S => { keys(S) }, {
      target: "7k+5", vars: ["k"], form: "expanded",
      mistakes: [
        { p: { k: 7, "": -1 }, say: "Put all of $k + 1$ in for $n$, in a bracket. $7(k + 1) - 2$." },
        { p: { k: 7, "": -2 }, say: "That's $T_k$. The next term is in position $k + 1$." },
        { p: { k: 1, "": 1 }, say: "That's the position. Put it in the rule, $7(k + 1) - 2$." },
        { p: { k: 7, "": 1 }, say: "$7(k + 1)$ is $7k + 7$. Then take away $2$." },
      ],
      form2: (_S, box) => lines("w", row([A("tk", "T_k"), op("e2", "="), A("rk", "7k - 2")]), row([A("t1", "T_{k + 1}"), op("e3", "="), A("s", `7${c(BLUE, "(k + 1)")} - 2`), op("e4", "="), box])),
      walk: [{ say: "Put $k + 1$ in for $n$, in a bracket.", show: lit("s") }, { say: "$7(k + 1)$ is $7k + 7$. Then take away $2$.", show: lit("e4") }],
    }),
    watch("x13-sum", "Their sum is $703$. Add the terms, not the positions.", S => {
      alone(S); show(() => row([A("a", "7k - 2"), op("p", "+"), A("b", "7k + 5"), op("e", "="), A("r", "703")]))(S)
    }, 5),
  ]),
  ...asked({ id: "x13-solve", say: "So solve it, line by line. Collect the $k$s first.", card: "(iii) $T_k$ and $T_{k + 1}$ are consecutive terms of the sequence.\nThe sum of these two terms is $703$.\nFind the value of $k$.", kind: linearKind("7k−2+7k+5=703", ["14k+3=703", "14k=703−3", "14k=700", "k=50"], "k") }),
  ...inQuestion("Shani makes a sequence of patterns using counters.\n(b) Find an expression, in terms of $n$, for the number of counters in Pattern $n$.", [
    qIntro("x14-intro", S => { keys(S); B({ pats: SH("plain"), rows: SH_TABLE([5, 8, 11, 14, 17]), hops: hops("pc", 4, "+3"), cols: 5 })(S) }, { say: "Back to Shani's patterns. Here is part (b)." }),
    nthAsk("x14-b", "Find it the same way. What is the $n$th term?", S => { keys(S); B({ pats: SH("plain"), rows: SH_TABLE([5, 8, 11, 14, 17]), hops: hops("pc", 4, "+3"), cols: 5 })(S) }, {
      target: "3n+2", ts: [5, 8, 11, 14, 17], under: "pc", mistakes: nthMistakes(3, 2),
      walk: [{ say: "It goes up by $3$, so it starts with $3n$.", show: S => { S.eqLit = ["nl"] } }, { say: "Compare $5$ with $3$.", show: S => { S.eqLit = ["ne"] } }],
    }),
  ]),
  ...inQuestion("(c) Shani has 100 counters.\nShe uses some of the counters to make Pattern 20.\nShe uses all the remaining counters to make Pattern $k$.\nFind the value of $k$.", [
    qIntro("x15-intro", S => { keys(S); show(() => row([A("r", "3n + 2")]))(S) }, { say: "Here is part (c)." }),
    ask("x15-20", "How many counters does Pattern $20$ use?", S => { keys(S) }, {
      answer: 62, calc: true,
      slips: [{ v: "100", say: "It is $3 \\times 20 + 2$. Multiply first." }, { v: "22", say: "$3n$ means $3 \\times n$." }],
      form: (_S, box) => row([A("q", "3 \\times 20 + 2"), op("e", "="), box]),
      walk: [{ say: "Put $20$ in for $n$.", show: lit("q") }, { say: "Multiply, then add $2$.", show: lit("e") }],
    }),
    ask("x15-left", "That earns a method mark. How many counters are left for Pattern $k$?", S => { keys(S) }, {
      answer: 38, calc: true,
      slips: [{ v: "162", say: "She uses $62$ of her $100$. Take it away." }, { v: "48", say: "$100 - 62$ is $38$." }],
      form: (_S, box) => row([A("q", "100 - 62"), op("e", "="), box]),
      walk: [{ say: "She has $100$ and uses $62$.", show: lit("q") }, { say: "Take them away.", show: lit("e") }],
    }),
  ]),
  ...asked({ id: "x15-solve", say: "Pattern $k$ uses all $38$. So solve $3k + 2 = 38$.", card: "(c) Shani has 100 counters.\nShe uses some of the counters to make Pattern 20.\nShe uses all the remaining counters to make Pattern $k$.\nFind the value of $k$.", kind: linearKind("3k+2=38", ["3k=38−2", "3k=36", "k=12"], "k") }),
  ...inQuestion("Here are the first three patterns in a sequence made from counters.\n(ii) Find an expression, in terms of $n$, for the number of counters in Pattern $n$.", [
    qIntro("x16-intro", S => { keys(S); B({ pats: JM(), rows: [terms("pn", "Pattern", [1, 2, 3, 4, 5], { col: BLUE }), terms("pc", "Counters", [8, 12, 16, 20, 24])], cols: 5 })(S) }),
    nthAsk("x16-ii", "What is the $n$th term?", S => { keys(S); B({ pats: JM(), rows: [terms("pn", "Pattern", [1, 2, 3, 4, 5], { col: BLUE }), terms("pc", "Counters", [8, 12, 16, 20, 24])], hops: hops("pc", 4, "+4"), cols: 5 })(S) }, {
      target: "4n+4", ts: [8, 12, 16, 20, 24], under: "pc", mistakes: nthMistakes(4, 4),
      walk: [{ say: "It goes up by $4$, so it starts with $4n$.", show: S => { S.eqLit = ["nl"] } }, { say: "Compare $8$ with $4$.", show: S => { S.eqLit = ["ne"] } }],
    }),
  ]),
  ...asked({ id: "x17-solve", say: "When is $4p + 4$ exactly $150$? Solve it.", card: "(iii) Jamal has 150 counters.\nHe uses these counters to make the largest pattern possible, Pattern $p$.\nFind the value of $p$.", kind: linearKind("4p+4=150", ["4p=150−4", "4p=146", "p=36.5"], "p") }),
  ...inQuestion("(iii) Jamal has 150 counters.\nHe uses these counters to make the largest pattern possible, Pattern $p$.\nFind the value of $p$.", [
    ask("x17-whole", "A pattern number is a whole number. So what is the largest pattern he can make?", S => { keys(S); show(() => row([A("a", "p = 36.5")]))(S) }, {
      answer: 36,
      slips: [{ v: "37", say: "Pattern $37$ needs $4 \\times 37 + 4 = 152$ counters. He only has $150$." }],
      form: (_S, box) => lines("w", row([A("a", "p = 36.5")]), row([A("p", "p"), op("e", "="), box])),
      walk: [{ say: "Pattern $37$ would need $152$ counters.", show: lit("a") }, { say: "So round down.", show: lit("e") }],
    }),
  ], { seen: true }),
  ...inQuestion("(a) The second term of a linear sequence is 28.\nThe fifth term of the sequence is 16.\nFind the first term, the third term and the fourth term of this sequence.", [
    qIntro("x18-intro", S => { keys(S); B(LN())(S) }),
    watch("x18-steps", "From the $2$nd term to the $5$th term is $3$ steps. In a linear sequence, every step is the same.", S => { alone(S); B(LN(true))(S) }, 6.4),
    ask("x18-total", "How much does it change over the $3$ steps altogether?", S => { keys(S); B(LN(true))(S) }, {
      answer: -12, neg: true,
      slips: [{ v: "12", say: "It goes down, from $28$ to $16$. So the change is negative." }, { v: "44", say: "Take $28$ away from $16$." }],
      form: (_S, box) => row([A("q", "16 - 28"), op("e", "="), box]),
      walk: [{ say: "From $28$ to $16$.", show: lit("q") }, { say: "Down is negative.", show: lit("e") }],
    }),
    ask("x18-step", "That is $3$ equal steps. What is each step?", S => { keys(S); B(LN(true))(S) }, {
      answer: -4, neg: true,
      slips: [{ v: "−12", say: "That's all $3$ steps together. Share it between the $3$ steps." }, { v: "4", say: "It goes down, so each step is negative." }, { v: "−36", say: "Share $-12$ between $3$ steps. Divide, don't multiply." }],
      form: (_S, box) => row([A("q", "-12 \\div 3"), op("e", "="), box]),
      walk: [{ say: "$-12$ over $3$ steps.", show: lit("q") }, { say: "Divide it by $3$.", show: lit("e") }],
      then: S => B(LN(true, true))(S),
    }),
    askBoxes("x18-ans", "So what are the first, the third and the fourth terms?", S => { keys(S); B(LN(true, true))(S) }, {
      n: 3, shape: undefined, typed: "32\n24\n20", answer: 32,
      check: (_S, vs) => {
        const [f, t3, t4] = vs
        if (f === 32 && t3 === 24 && t4 === 20) return { v: "right" }
        if (f === 24 && t3 === 32) return { v: "wrong", say: "The first term is one step before $28$, so it is $4$ more." }
        if (f !== 32) return { v: "wrong", say: "The first term is one step before $28$. Going back, add $4$." }
        if (t3 !== 24) return { v: "wrong", say: "The third term is one step after $28$. Take away $4$." }
        return { v: "wrong", say: "The fourth term is one step after the third. Take away $4$ again." }
      },
      form: S => row([A("l1", "1\\text{st}"), op("e1", "="), multiBox(S, 0), op("c1", ","), A("l3", "3\\text{rd}"), op("e3", "="), multiBox(S, 1), op("c3", ","), A("l4", "4\\text{th}"), op("e4", "="), multiBox(S, 2)]),
      walk: [{ say: "Each step is $-4$.", show: lit("l3") }, { say: "Going back one step from $28$, add $4$.", show: lit("l1") }],
    }),
  ]),
]
/** The linear sequence with its 2nd and 5th terms known (the steps between them shown, then each step's size). */
function LN(steps = false, each = false): Board {
  return {
    rows: [posRow(5, "position"), terms("t", "term", ["?", 28, "?", "?", 16], { cellCols: [PINK, undefined, PINK, PINK, undefined] })],
    hops: steps ? [1, 2, 3].map((i, k) => ({ row: "t", i, tex: each ? "-4" : "?", col: YELLOW, at: 0.3 + k * 0.5 })) : [],
  }
}

// ── 4. Powers in sequences ───────────────────────────────────────────────

const P16 = [1, 3, 9, 27, 81]
const T20 = [1, 5, 13, 29, 61]
const U20 = [10, 19, 32, 53, 90]
const pow2 = (k: number) => terms("p", "$2^{n + 1}$", [4, 8, 16, 32, 64].slice(0, k), { col: BLUE })

const POWERS: Beat[] = [
  watch("pw-sq", "Some sequences don't add the same each time. $1, 4, 9, 16$ are the square numbers. Their $n$th term is $n^2$.", S => {
    alone(S); B({ pats: pats(square, [1, 2, 3, 4], 0.3, 0.7), rows: [posRow(4), terms("t", "term", [1, 4, 9, 16])], cols: 4 })(S)
  }, 7),
  watch("pw-cube", "$1, 8, 27, 64$ are the cube numbers. Their $n$th term is $n^3$.", S => { alone(S); B({ rows: [posRow(4), terms("t", "$n^3$", [1, 8, 27, 64])] })(S) }, 5),
  watch("pw-two", "$2, 4, 8, 16$ is times $2$ each time. These are the powers of $2$, so the $n$th term is $2^n$.", S => { alone(S); B({ rows: [posRow(4), terms("t", "$2^n$", [2, 4, 8, 16])], hops: hops("t", 3, "\\times 2") })(S) }, 6),
  ...inQuestion("(a) These are the first four terms of a sequence.\n$1 \\quad 3 \\quad 9 \\quad 27$\nFind the next term of the sequence.", [
    qIntro("x19-intro", S => { keys(S); B({ rows: [terms("t", undefined, [1, 3, 9, 27, "?"], { cellCols: [undefined, undefined, undefined, undefined, PINK] })] })(S) }),
    ask("x19-ask", "How do you get from one term to the next? What is the next term?", S => { keys(S); B({ rows: [terms("t", undefined, [1, 3, 9, 27, "?"], { cellCols: [undefined, undefined, undefined, undefined, PINK] })] })(S) }, {
      answer: 81, calc: true,
      slips: [{ v: "45", say: "It doesn't add the same each time. $1$ to $3$ to $9$ is times $3$." }, { v: "54", say: "It is times $3$ each time, not times $2$." }, { v: "36", say: "It doesn't add the same each time. Try multiplying." }],
      form: (_S, box) => row([A("d", "\\text{next}"), op("e", "="), box]),
      walk: [{ say: "$1 \\times 3 = 3$ and $3 \\times 3 = 9$.", show: lit("d") }, { say: "Do the same to $27$.", show: lit("e") }],
      then: S => B({ rows: [terms("t", undefined, [1, 3, 9, 27, 81])], hops: hops("t", 4, "\\times 3") })(S),
    }),
  ]),
  ...inQuestion("(b) These are the first five terms of a different sequence.\n$1 \\quad 3 \\quad 9 \\quad 27 \\quad 81$\nFind an expression, in terms of $n$, for the $n$th term of this sequence.", [
    qIntro("x20-intro", S => { keys(S); B({ rows: [posRow(5), terms("t", "term", P16)] })(S) }),
    watch("x20-pow", "Write each term as a power of $3$. $1$ is $3^0$, $3$ is $3^1$, $9$ is $3^2$.", S => { alone(S); B({ rows: [posRow(5), terms("t", "term", P16), terms("p", "power", ["3^0", "3^1", "3^2", "3^3", "3^4"], { col: YELLOW, at: 0.6 })] })(S) }, 6.4),
    ask("x20-less", "Compare each index with $n$. The index is $n$ take away what?", S => { keys(S); B({ rows: [posRow(5), terms("t", "term", P16), terms("p", "power", ["3^0", "3^1", "3^2", "3^3", "3^4"], { col: YELLOW })] })(S) }, {
      answer: 1,
      slips: [{ v: "0", say: "When $n = 1$, the index is $0$. So it is $1$ less than $n$." }, { v: "3", say: "$3$ is the number being powered. Compare the index with $n$." }],
      form: (_S, box) => row([A("d", "\\text{index} = n -"), box]),
      walk: [{ say: "When $n = 1$, the index is $0$.", show: lit("d") }, { say: "When $n = 2$, it is $1$.", show: lit("d") }],
    }),
    nthAsk("x20-ask", "So what is the $n$th term?", S => { keys(S); say0(S); B({ rows: [posRow(5), terms("t", "term", P16), terms("p", "power", ["3^0", "3^1", "3^2", "3^3", "3^4"], { col: YELLOW })] })(S) }, {
      target: "3^{n−1}", ts: P16, under: "t", ops: POW, form: "any",
      slips: [{ v: "3^{n}", say: "$3^n$ gives $3, 9, 27$. This sequence starts one step earlier, at $1$." }, { v: "3n", say: "$3n$ is the $3$ times table, $3, 6, 9$." }, { v: "n^{3}", say: "Those are the cube numbers, $1, 8, 27$." }],
      walk: [{ say: "Each term is a power of $3$.", show: S => { S.eqLit = ["nl"] } }, { say: "The index is $n - 1$.", show: S => { S.eqLit = ["ne"] } }],
    }),
    watch("x20-mark", "$3$ to any power of $n$ earns one mark, even with the index wrong.", S => { resetBeat(S); room(S, false, 1.4); B({ rows: [posRow(5), terms("t", "term", P16)] })(S); show(() => row([A("a", "3^{n - 1}", GREEN)]))(S) }, 4.6),
  ]),
  ...inQuestion("These are the first five terms of a sequence.\n$4 \\quad 8 \\quad 16 \\quad 32 \\quad 64$\n(a) Find the next number in the sequence.", [
    qIntro("x21-intro", S => { keys(S); B({ rows: [terms("t", undefined, [4, 8, 16, 32, 64, "?"], { cellCols: [undefined, undefined, undefined, undefined, undefined, PINK] })] })(S) }),
    ask("x21-a", "What is the next number?", S => { keys(S); B({ rows: [terms("t", undefined, [4, 8, 16, 32, 64, "?"], { cellCols: [undefined, undefined, undefined, undefined, undefined, PINK] })], hops: hops("t", 4, "\\times 2") })(S) }, {
      answer: 128, calc: true,
      slips: [{ v: "96", say: "It is times $2$ each time, not add $32$." }, { v: "80", say: "It is times $2$ each time." }],
      form: (_S, box) => row([A("d", "\\text{next}"), op("e", "="), box]),
      walk: [{ say: "Each term is times $2$.", show: lit("d") }, { say: "Do the same to $64$.", show: lit("e") }],
    }),
  ]),
  ...inQuestion("(b) The $n$th term of the sequence above is $2^{n + 1}$.\nWrite down an expression, in terms of $n$, for the $n$th term of these sequences.\n(i) $1 \\quad 5 \\quad 13 \\quad 29 \\quad 61 \\quad \\ldots$", [
    qIntro("x22-intro", S => { keys(S); B({ rows: [posRow(5), pow2(5), terms("t", "term", T20)] })(S) }, { say: "Here is part (b). It gives the $n$th term of $4, 8, 16, 32, 64$." }),
    watch("x22-cmp", "Compare each term with $2^{n + 1}$ above it. $4$ to $1$, $8$ to $5$, $16$ to $13$.", S => { alone(S); B({ rows: [posRow(5), pow2(5), terms("t", "term", T20)], downs: downs("p", "t", 5, "-3") })(S) }, 6.6),
    nthAsk("x22-ask", "So what is the $n$th term?", S => { keys(S); say0(S); B({ rows: [posRow(5), pow2(5), terms("t", "term", T20)], downs: downs("p", "t", 5, "-3") })(S) }, {
      target: "2^{n+1}−3", ts: T20, under: "t", ops: POW, form: "any",
      slips: [{ v: "2^{n+1}+3", say: "Each term is $3$ less than $2^{n + 1}$, so take away $3$." }, { v: "2^{n}−3", say: "Keep the $2^{n + 1}$ from the question. Only take away $3$." }],
      walk: [{ say: "Start with $2^{n + 1}$.", show: S => { S.eqLit = ["nl"] } }, { say: "Each term is $3$ less.", show: S => { S.eqLit = ["ne"] } }],
    }),
  ]),
  // the harder one: worked a step at a time before the student types it
  ...inQuestion("(ii) $10 \\quad 19 \\quad 32 \\quad 53 \\quad 90 \\quad \\ldots$", [
    qIntro("x23-intro", S => { keys(S); B({ rows: [posRow(5), pow2(5), terms("t", "term", U20)] })(S) }, { say: "Here is (ii). It is harder, so take it a step at a time." }),
    watch("x23-take", "Take $2^{n + 1}$ from each term. $10 - 4 = 6$ and $19 - 8 = 11$.", S => { alone(S); B({ rows: [posRow(5), pow2(5), terms("t", "term", U20), terms("l", "left", [6, 11, 16, 21, 26], { col: PINK, at: 0.8 })], downs: downs("t", "l", 5, "") })(S) }, 6.4),
    ask("x23-d", "What do $6, 11, 16, 21$ go up by?", S => { keys(S); B({ rows: [posRow(5), pow2(5), terms("t", "term", U20), terms("l", "left", [6, 11, 16, 21, 26], { col: PINK })] })(S) }, {
      answer: 5,
      slips: [{ v: "6", say: "That's the first one. How much is added each time?" }],
      form: (_S, box) => row([A("d", "\\text{up by}"), op("e", "="), box]),
      walk: [{ say: "From $6$ to $11$.", show: lit("d") }, { say: "The same each time.", show: lit("e") }],
      then: S => B({ rows: [posRow(5), pow2(5), terms("t", "term", U20), terms("l", "left", [6, 11, 16, 21, 26], { col: PINK })], hops: hops("l", 4, "+5", { col: PINK }) })(S),
    }),
    nthAsk("x23-lin", "So what is the $n$th term of $6, 11, 16, 21, 26$?", S => { keys(S); B({ rows: [posRow(5), terms("l", "left", [6, 11, 16, 21, 26], { col: PINK })], hops: hops("l", 4, "+5", { col: PINK }) })(S) }, {
      target: "5n+1", ts: [6, 11, 16, 21, 26], under: "l", mistakes: nthMistakes(5, 1),
      walk: [{ say: "It goes up by $5$, so it starts with $5n$.", show: S => { S.eqLit = ["nl"] } }, { say: "Compare $6$ with $5$.", show: S => { S.eqLit = ["ne"] } }],
    }),
    watch("x23-join", "So each term is $2^{n + 1}$, plus $5n + 1$. Finding $6, 11, 16, 21$ earns a method mark on its own.", S => { resetBeat(S); room(S, false, 1.4); B({ rows: [posRow(5), pow2(5), terms("t", "term", U20), terms("l", "left", [6, 11, 16, 21, 26], { col: PINK })] })(S); show(() => row([A("a", `${c(BLUE, "2^{n + 1}")} + ${c(PINK, "5n + 1")}`)]))(S) }, 6.8),
    nthAsk("x23-ans", "Write the $n$th term of $10, 19, 32, 53, 90$.", S => { keys(S); say0(S); B({ rows: [posRow(5), terms("t", "term", U20)] })(S) }, {
      target: "2^{n+1}+5n+1", ts: U20, under: "t", ops: POW, form: "any",
      walk: [{ say: "Start with $2^{n + 1}$.", show: S => { S.eqLit = ["nl"] } }, { say: "Then add $5n + 1$.", show: S => { S.eqLit = ["ne"] } }],
    }),
  ]),
  ...inQuestion("(b) Here are the first four terms of another sequence.\n$\\dfrac{4}{3} \\quad \\dfrac{9}{5} \\quad \\dfrac{16}{7} \\quad \\dfrac{25}{9}$\n(i) Write down the next term of this sequence.\n(ii) Find a formula for the $n$th term of this sequence.", [
    qIntro("x24-intro", S => { keys(S); B(FR())(S) }),
    watch("x24-two", "The tops and the bottoms are two sequences of their own.", S => { alone(S); B(FR(true))(S) }, 4.8),
    askFrac("x24-i", "So what is the next term?", S => { keys(S); B(FR(true))(S) }, {
      top: 36, bot: 11,
      slips: [{ v: "36/10", say: "The bottoms go up by $2$. $9 + 2$." }, { v: "30/11", say: "The tops are square numbers. After $25$ comes $36$." }],
      form: (_S, boxes) => row([A("d", "\\text{next}"), op("e", "="), boxes]),
      walk: [{ say: "The tops are $2^2, 3^2, 4^2, 5^2$.", show: lit("d") }, { say: "The bottoms go up by $2$.", show: lit("e") }],
    }),
    nthAsk("x24-top", "The tops are $4, 9, 16, 25$. What is their $n$th term?", S => { keys(S); B(FR(true))(S) }, {
      target: "(n+1)²", ts: [4, 9, 16, 25], under: "tp", ops: ["x²"], form: "any",
      slips: [{ v: "n²", say: "$n^2$ gives $1, 4, 9$. These start at $2^2$, one step later." }, { v: "n²+3", say: "They are square numbers starting at $2^2$. The number squared is $n + 1$." }],
      walk: [{ say: "When $n = 1$ the top is $2^2$.", show: S => { S.eqLit = ["nl"] } }, { say: "The number squared is one more than $n$.", show: S => { S.eqLit = ["ne"] } }],
    }),
    nthAsk("x24-bot", "The bottoms are $3, 5, 7, 9$. What is their $n$th term?", S => { keys(S); B(FR(true))(S) }, {
      target: "2n+1", ts: [3, 5, 7, 9], under: "bt", mistakes: nthMistakes(2, 1),
      walk: [{ say: "They go up by $2$, so they start with $2n$.", show: S => { S.eqLit = ["nl"] } }, { say: "Compare $3$ with $2$.", show: S => { S.eqLit = ["ne"] } }],
    }),
    askAlg("x24-ans", "Each part earns marks on its own. Now write the whole fraction.", S => { keys(S); B(FR(true))(S) }, {
      target: "(n+1)²÷(2n+1)", vars: ["n"], algOps: ["x²", "÷"], form: "any",
      slips: [{ v: "(2n+1)÷(n+1)²", say: "That's upside down. The squares are on the top." }],
      form2: (_S, box) => row([A("nl", "n\\text{th term}"), op("ne", "="), box]),
      walk: [{ say: "The top is $(n + 1)^2$.", show: lit("nl") }, { say: "The bottom is $2n + 1$. Use $\\div$ for the fraction line.", show: lit("ne") }],
    }),
  ]),
]
function FR(split = false): Board {
  return {
    rows: [posRow(4), split ? terms("tp", "tops", [4, 9, 16, 25], { col: YELLOW }) : terms("t", "term", ["\\dfrac{4}{3}", "\\dfrac{9}{5}", "\\dfrac{16}{7}", "\\dfrac{25}{9}"]), ...(split ? [terms("bt", "bottoms", [3, 5, 7, 9], { col: PINK })] : [])],
  }
}
/** The keypad note for a power, the first time a power is typed in a beat. */
const say0 = (S: Scene) => { S.note = { text: "Press $\\square^n$ to go up into a power, and press it again to come back down.", until: S.time + 600, tone: "calm" } }

// ── 5. Quadratic sequences ───────────────────────────────────────────────

const Q20 = [3, 9, 19, 33, 51]
const QB = (o: { d1?: boolean; d2?: boolean; sq?: boolean; down?: boolean } = {}): Board => ({
  rows: [posRow(5), ...(o.sq ? [terms("m", "$2n^2$", [2, 8, 18, 32, 50], { col: BLUE })] : []), terms("t", "term", Q20)],
  hops: [...(o.d1 ? hops("t", 4, ["+6", "+10", "+14", "+18"], { below: true }) : []), ...(o.d2 ? hops("t", 3, "+4", { level: 1, col: PINK, at: 0.4, below: true }) : [])],
  downs: o.down ? downs("m", "t", 5, "+1") : [],
})
const R21 = [3, 8, 15, 24, 35]
const RB = (o: { parts?: boolean; d?: boolean; sq?: boolean } = {}): Board => ({
  pats: o.sq ? [] : pats(n => rect(n, o.parts), [1, 2, 3, 4], 0.3, 0.6),
  rows: [terms("pn", "Pattern", [1, 2, 3, 4, 5], { col: BLUE }), terms("pc", "Counters", R21), ...(o.sq ? [terms("m", "$n^2$", [1, 4, 9, 16, 25], { col: BLUE }), terms("l", "left", [2, 4, 6, 8, 10], { col: PINK })] : [])],
  hops: o.d ? [...hops("pc", 4, ["+5", "+7", "+9", "+11"]), ...hops("pc", 3, "+2", { level: 1, col: PINK, at: 0.5 })] : [],
  cols: 5,
})

const QUADS: Beat[] = [
  ...inQuestion("(b) These are the first five terms of a different sequence.\n$3 \\quad 9 \\quad 19 \\quad 33 \\quad 51$\nFind an expression for the $n$th term of this sequence.", [
    qIntro("x25-intro", S => { keys(S); B(QB())(S) }),
    watch("x25-d1", "The differences are $6, 10, 14, 18$. They are not the same, so it is not linear.", S => { alone(S); B(QB({ d1: true }))(S) }, 6),
    ask("x25-d2", "What do the differences go up by?", S => { keys(S); B(QB({ d1: true }))(S) }, {
      answer: 4,
      slips: [{ v: "6", say: "That's the first difference. How much do the differences go up by?" }],
      form: (_S, box) => row([A("d", "\\text{up by}"), op("e", "="), box]),
      walk: [{ say: "From $6$ to $10$.", show: lit("d") }, { say: "And from $10$ to $14$.", show: lit("e") }],
      then: S => B(QB({ d1: true, d2: true }))(S),
    }),
    watch("x25-rule", "These are the *second differences*. When they are all the same, the $n$th term has $n^2$ in it. The number of $n^2$ is half the second difference.", S => { alone(S); B(QB({ d1: true, d2: true }))(S) }, 7.4),
    ask("x25-half", "How many $n^2$ are there?", S => { keys(S); B(QB({ d1: true, d2: true }))(S) }, {
      answer: 2,
      slips: [{ v: "4", say: "It is half the second difference. Half of $4$." }, { v: "6", say: "Use the second difference, $4$, and halve it." }],
      form: (_S, box) => row([box, A("n2", "n^2")]),
      walk: [{ say: "The second difference is $4$.", show: lit("n2") }, { say: "Halve it.", show: lit("n2") }],
    }),
    watch("x25-take", "Write $2n^2$ over the sequence, and compare each term with it.", S => { alone(S); B(QB({ d1: true, d2: true, sq: true }))(S) }, 5.6),
    ask("x25-left", "Each term is $2n^2$ add what?", S => { keys(S); B(QB({ d1: true, d2: true, sq: true }))(S) }, {
      answer: 1,
      slips: [{ v: "2", say: "Compare each term with the number above it. $2$ to $3$, $8$ to $9$." }, { v: "3", say: "Compare each term with the number above it. $2$ to $3$." }],
      form: (_S, box) => row([A("d", "\\text{add}"), box]),
      walk: [{ say: "Look at the first column, $2$ and $3$.", show: lit("d") }, { say: "Every column is the same.", show: lit("d") }],
      then: S => B(QB({ d1: true, d2: true, sq: true, down: true }))(S),
    }),
    nthAsk("x25-ask", "So what is the $n$th term?", S => { keys(S); B(QB({ d1: true, d2: true, sq: true, down: true }))(S) }, {
      target: "2n²+1", ts: Q20, under: "t", ops: ["x²"],
      slips: [{ v: "4n²+1", say: "The number of $n^2$ is half the second difference." }, { v: "2n²", say: "$2n^2$ gives $2, 8, 18$. Each term is $1$ more." }, { v: "2n²−1", say: "Each term is $1$ more than $2n^2$, so add $1$." }],
      walk: [{ say: "It starts with $2n^2$.", show: S => { S.eqLit = ["nl"] } }, { say: "Each term is $1$ more.", show: S => { S.eqLit = ["ne"] } }],
    }),
  ]),
  ...inQuestion("These are the first four patterns in a sequence made using counters.\n(a) Complete the table for the patterns in this sequence.", [
    qIntro("x26-intro", S => { keys(S); B({ pats: pats(n => rect(n), [1, 2, 3, 4], 0.3, 0.6), rows: [terms("pn", "Pattern", [1, 2, 3, 4, 5], { col: BLUE }), terms("pc", "Counters", [3, 8, 15, null, null])], cols: 5 })(S) }),
    askBoxes("x26-a", "Count Pattern $4$, then work out Pattern $5$.", S => { keys(S); B({ pats: pats(n => rect(n), [1, 2, 3, 4], 0.3, 0.6), rows: [terms("pn", "Pattern", [1, 2, 3, 4, 5], { col: BLUE }), terms("pc", "Counters", [3, 8, 15, null, null])], cols: 5 })(S) }, {
      n: 2, shape: undefined, typed: "24\n35", answer: 24,
      check: (_S, vs) => {
        const [a, b] = vs
        if (a === 24 && b === 35) return { v: "right" }
        if (a !== 24) return { v: "wrong", say: "Pattern $4$ has $4$ rows. Count the counters in one row." }
        if (b === 33) return { v: "wrong", say: "The differences go up by $2$. After $+9$ comes $+11$." }
        return { v: "wrong", say: "Pattern $5$ has $5$ rows of $7$." }
      },
      form: S => row([A("p4", "\\text{Pattern } 4"), op("e4", "="), multiBox(S, 0), op("c", ","), A("p5", "\\text{Pattern } 5"), op("e5", "="), multiBox(S, 1)]),
      walk: [{ say: "Pattern $4$ is $4$ rows of $6$.", show: lit("p4") }, { say: "Pattern $5$ is $5$ rows of $7$.", show: lit("p5") }],
    }),
  ]),
  ...inQuestion("(b) Find an expression, in terms of $n$, for the number of counters in Pattern $n$.", [
    nthAsk("x27-ans", "This one on your own. What is the $n$th term?", S => { keys(S); B(RB())(S) }, {
      target: "n²+2n", ts: R21, under: "pc", ops: ["x²"], form: "any",
      slips: [{ v: "n²", say: "$n^2$ gives $1, 4, 9$. The terms are $2, 4, 6$ more, so add their $n$th term." }, { v: "2n", say: "Add the $n^2$ as well." }, { v: "2n²+n", say: "Half the second difference is $1$, so it starts with $n^2$." }, { v: "n²+2", say: "That fits Pattern $1$ only. What is left goes $2, 4, 6$." }],
      walk: [
        { say: "Find the differences, $5, 7, 9, 11$. They go up by $2$.", show: S => B(RB({ d: true }))(S) },
        { say: "Half of $2$ is $1$, so it starts with $n^2$." },
        { say: "Take $n^2$ from each term. That leaves $2, 4, 6, 8, 10$.", show: S => B(RB({ d: true, sq: true }))(S) },
        { say: "Find the $n$th term of what is left, and add it on." },
      ],
    }),
    watch("x27-pic", "The patterns show it too. Pattern $n$ is $n$ rows of $n + 2$. That is $n(n + 2)$, which is $n^2 + 2n$.", S => {
      resetBeat(S); room(S, false, 1.4); B(RB({ parts: true }))(S)
      show(() => row([A("a", `n(n + 2) = ${c(BLUE, "n^2")} + ${c(PINK, "2n")}`)]))(S)
    }, 7.4),
  ]),
  ...inQuestion("Here are the first four terms of a number sequence.\n$T_1 = 1^2 + 3 = 4$\n$T_2 = 2^2 + 8 = 12$\n$T_3 = 3^2 + 13 = 22$\n$T_4 = 4^2 + 18 = 34$\n(a) Find $T_5$.\n(b) Find an expression, in terms of $n$, for $T_n$.", [
    qIntro("x28-intro", S => { keys(S); B(TB())(S) }),
    watch("x28-two", "Each term is a square, plus a number. The squares are $n^2$. The numbers added are $3, 8, 13, 18$.", S => { alone(S); B(TB(true))(S) }, 6.6),
    ask("x28-a", "What is $T_5$?", S => { keys(S); B(TB(true))(S) }, {
      answer: 48, calc: true,
      slips: [{ v: "43", say: "The number added goes up by $5$ too. After $18$ comes $23$." }, { v: "41", say: "$T_5$ is $5^2$ plus the next number, $23$." }, { v: "23", say: "Add $5^2$ as well." }],
      form: (_S, box) => row([A("t", "T_5 = 5^2 + 23"), op("e", "="), box]),
      walk: [{ say: "The square is $5^2$.", show: lit("t") }, { say: "The number added goes up by $5$, so $23$.", show: lit("e") }],
    }),
    nthAsk("x28-add", "What is the $n$th term of $3, 8, 13, 18$?", S => { keys(S); B(TB(true))(S) }, {
      target: "5n−2", ts: [3, 8, 13, 18], under: "a", mistakes: nthMistakes(5, -2),
      walk: [{ say: "They go up by $5$.", show: S => { S.eqLit = ["nl"] } }, { say: "Compare $3$ with $5$.", show: S => { S.eqLit = ["ne"] } }],
    }),
    nthAsk("x28-ans", "That alone earns two marks. So what is $T_n$?", S => { keys(S); B(TB(true))(S) }, {
      target: "n²+5n−2", ts: [4, 12, 22, 34], under: "t", ops: ["x²"], lead: "T_n",
      slips: [{ v: "5n−2", say: "Add the square, $n^2$, as well." }, { v: "n²+5n+2", say: "The numbers added are $5n - 2$." }],
      walk: [{ say: "The square is $n^2$.", show: S => { S.eqLit = ["nl"] } }, { say: "Plus $5n - 2$.", show: S => { S.eqLit = ["ne"] } }],
    }),
  ]),
]
function TB(split = false): Board {
  return {
    rows: [posRow(4), ...(split ? [terms("s", "$n^2$", [1, 4, 9, 16], { col: BLUE }), terms("a", "added", [3, 8, 13, 18], { col: PINK })] : []), terms("t", "$T_n$", [4, 12, 22, 34])],
    hops: split ? hops("a", 3, "+5", { col: PINK }) : [],
  }
}

// ── check yourself ───────────────────────────────────────────────────────

const N = (say: string, end: string) => [{ say, show: lit("nl") }, { say: end, show: lit("ne") }]
/** One number of the check, with its sequence (or its rule) over it. */
const one = (id: string, say: string, b: Board | null, lead: string, o: { answer: number; slips?: { v: string; say: string }[]; walk: Walk }): Beat => ask(id, say, S => { keys(S); if (b) B(b)(S) }, {
  answer: o.answer, calc: true, neg: true, slips: o.slips, form: (_S, box) => row([A("nl", lead), op("ne", "="), box]), walk: o.walk,
})
const row1 = (ts: (number | string)[]): Board => ({ rows: [terms("t", undefined, ts, { cellCols: ts.map(v => (v === "?" ? PINK : undefined)) })] })
const rowN = (ts: number[]): Board => ({ rows: [posRow(ts.length), terms("t", "term", ts)] })
const CHECK = checkUp("c", [
  pictured("using a term-to-term rule",
    ["This is the term-to-term rule for a sequence.\nMultiply by 3 and subtract 2\nThe first three terms are 2, 4 and 10.\nWrite down the next term.", one("c1", "What is the next term?", row1([2, 4, 10, "?"]), "\\text{next}", { answer: 28, slips: [{ v: "30", say: "That's $10 \\times 3$. Now subtract $2$." }, { v: "16", say: "Use the rule on $10$. Multiply by $3$, then subtract $2$." }, { v: "24", say: "Multiply first, then subtract. $10 \\times 3 - 2$." }], walk: N("Multiply $10$ by $3$.", "Then subtract $2$.") })],
    ["This is the term-to-term rule for a sequence.\nMultiply by 2 and subtract 3\nThe first three terms are 5, 7 and 11.\nWrite down the next term.", one("c1-like", "One more. What is the next term?", row1([5, 7, 11, "?"]), "\\text{next}", { answer: 19, slips: [{ v: "22", say: "That's $11 \\times 2$. Now subtract $3$." }, { v: "16", say: "Multiply first, then subtract. $11 \\times 2 - 3$." }], walk: N("Multiply $11$ by $2$.", "Then subtract $3$.") })]),
  pictured("a term from the $n$th term",
    ["The $n$th term of a sequence is $7n - 3$.\nFind the 20th term.", one("c2", "What is the $20$th term?", null, "\\text{20th term}", { answer: 137, slips: [{ v: "119", say: "Multiply first, then subtract. $7 \\times 20 - 3$." }, { v: "140", say: "That's $7 \\times 20$. Now subtract $3$." }], walk: N("Put $20$ in for $n$.", "Multiply, then subtract $3$.") })],
    ["The $n$th term of a sequence is $4n + 5$.\nFind the 15th term.", one("c2-like", "One more. What is the $15$th term?", null, "\\text{15th term}", { answer: 65, slips: [{ v: "80", say: "Multiply first, then add. $4 \\times 15 + 5$." }, { v: "60", say: "That's $4 \\times 15$. Now add $5$." }], walk: N("Put $15$ in for $n$.", "Multiply, then add $5$.") })]),
  pictured("a linear $n$th term",
    ["These are the first four terms of a sequence.\n$4 \\quad 9 \\quad 14 \\quad 19$\nFind an expression for the $n$th term.", nthAsk("c3", "What is the $n$th term?", S => { keys(S); B(rowN([4, 9, 14, 19]))(S) }, { target: "5n−1", ts: [4, 9, 14, 19], under: "t", mistakes: nthMistakes(5, -1), walk: N("It goes up by $5$, so it starts with $5n$.", "Compare $4$ with $5$.") })],
    ["These are the first four terms of a sequence.\n$20 \\quad 17 \\quad 14 \\quad 11$\nFind an expression for the $n$th term.", nthAsk("c3-like", "One more. What is the $n$th term?", S => { keys(S); B(rowN([20, 17, 14, 11]))(S) }, { target: "23−3n", ts: [20, 17, 14, 11], under: "t", mistakes: nthMistakes(-3, 23), walk: N("It goes down by $3$, so it starts with $-3n$.", "Compare $20$ with $-3$.") })]),
  { what: "finding which term it is", id: "c4", say: "Write your working.", made: true, card: "Pattern $n$ uses $4n + 3$ counters.\nPattern $k$ uses $63$ counters.\nFind the value of $k$.", kind: linearKind("4k+3=63", ["4k=63−3", "4k=60", "k=15"], "k"),
    like: { id: "c4-like", say: "One more like it.", card: "Pattern $n$ uses $3n + 5$ counters.\nPattern $k$ uses $62$ counters.\nFind the value of $k$.", kind: linearKind("3k+5=62", ["3k=62−5", "3k=57", "k=19"], "k") } },
  pictured("a quadratic $n$th term",
    ["These are the first five terms of a sequence.\n$0 \\quad 3 \\quad 8 \\quad 15 \\quad 24$\nFind an expression for the $n$th term.", nthAsk("c5", "What is the $n$th term?", S => { keys(S); B(rowN([0, 3, 8, 15, 24]))(S) }, { target: "n²−1", ts: [0, 3, 8, 15, 24], under: "t", ops: ["x²"], slips: [{ v: "n²+1", say: "$n^2$ gives $1, 4, 9$. Each term is $1$ less." }, { v: "n²", say: "$n^2$ gives $1, 4, 9$. Compare each term with it." }], walk: N("The differences are $3, 5, 7, 9$, so it has $n^2$ in it.", "Compare the terms with $1, 4, 9, 16, 25$.") })],
    ["These are the first five terms of a sequence.\n$3 \\quad 6 \\quad 11 \\quad 18 \\quad 27$\nFind an expression for the $n$th term.", nthAsk("c5-like", "One more. What is the $n$th term?", S => { keys(S); B(rowN([3, 6, 11, 18, 27]))(S) }, { target: "n²+2", ts: [3, 6, 11, 18, 27], under: "t", ops: ["x²"], slips: [{ v: "n²−2", say: "$n^2$ gives $1, 4, 9$. Each term is $2$ more." }, { v: "n²", say: "$n^2$ gives $1, 4, 9$. Compare each term with it." }], walk: N("The differences are $3, 5, 7, 9$, so it has $n^2$ in it.", "Compare the terms with $1, 4, 9, 16, 25$.") })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, the nth term gives any term from its position.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "The term-to-term rule takes each term to the next. The $n$th term works out a term from its position $n$.",
          "For a linear sequence, the difference goes in front of $n$. Compare the terms with that times table to find the number to add.",
          "Squares, cubes and powers make $n^2$, $n^3$ and $2^n$. Compare a sequence with them to see what is added.",
          "If the second differences are the same, half of one is the number of $n^2$. Take that away, and what is left is linear.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...RULES, ...NTH, ...FIND, ...POWERS, ...QUADS, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["tr-pats", "Terms and rules"],
  ["nt-pos", "The nth term"],
  ["x9-intro", "Finding the nth term"],
  ["pw-sq", "Powers in sequences"],
  ["x25-intro", "Quadratic sequences"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
