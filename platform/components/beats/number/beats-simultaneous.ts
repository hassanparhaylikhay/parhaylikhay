/**
 * Simultaneous equations (2.5), on the number board.
 *
 * First a balance: 2x + y on one pan, 11 on the other. We also know x + y is
 * 7, so x + y comes off the left and 7 off the right: it still balances, and
 * one x is 4. On paper the two lines are written one under the other with
 * like terms in columns (x blue, y pink). When one letter's terms match, the
 * lines are added (signs different: the terms make zero) or one is taken
 * away (signs the same); that column is struck out. When nothing matches, a
 * line is multiplied first (a ×2 tag, its numbers doubling). The letter
 * found is put back into an equation for the other.
 *
 * Exam questions (read from the printed papers): w20_12 Q10 (2, −3); s23_12
 * Q10 (−3, 5); w21_11 Q12 (5, −2); s19_11 Q22 (5, −2); w21_22 Q5(a) cards
 * and envelopes (16 g, 7 g).
 *
 * Colours: x blue, y pink, numbers white, a struck column grey, green only
 * when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, BLUE, PINK, QUIET, resetBeat, later, atiles, tileRun } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, stack, inQuestion, qIntro, withSay, pickBeat, tapAtoms, boxNode } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 4.4) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const neg = (v: number) => (v < 0 ? `-${-v}` : String(v))
const RULE = "rgba(232,230,224,0.7)"
const CLEAR = "rgba(0,0,0,0)"

/** An equation ax + by = k, as three numbers. */
type Eq3 = [number, number, number]
const term = (c: number, v: string) => (c === 0 ? "" : `${c < 0 ? "-" : ""}${Math.abs(c) === 1 ? "" : Math.abs(c)}${v}`)
const eqTex = (e: Eq3, v: [string, string]) => `${term(e[0], v[0])} ${e[1] < 0 ? "-" : "+"} ${term(Math.abs(e[1]), v[1])} = ${neg(e[2])}`

/** One line of working in columns: the row's sign (+ or − in front), the x term, the sign, the y term, =, the number, a tag (×2). */
interface Ln { id: string; e: Eq3; op?: "+" | "-"; tag?: string; box?: boolean; hideX?: boolean; hideY?: boolean; strike?: number; strikeX?: number }
/** The widest of each column, so every line's columns line up. */
function widths(lines: Ln[], v: [string, string]) {
  const w = (f: (l: Ln) => string) => lines.map(f).reduce((a, t) => (t.length > a.length ? t : a), "")
  return { x: w(l => term(l.e[0], v[0])), y: w(l => term(Math.abs(l.e[1]), v[1])), k: w(l => neg(l.e[2])) }
}
const right = (id: string, tex: string, widest: string, more: Parameters<typeof atom>[2] = {}) => atom(id, `\\hphantom{${widest}}\\mathllap{${tex}}`, more)
const left = (id: string, tex: string, widest: string, more: Parameters<typeof atom>[2] = {}) => atom(id, `\\mathrlap{${tex}}\\hphantom{${widest}}`, more)
function lnNode(S: Scene, l: Ln, W: ReturnType<typeof widths>, v: [string, string]): ENode {
  const p = l.id
  return row([
    right(`${p}o`, l.op ?? "", "+"),
    right(`${p}x`, l.hideX ? "" : term(l.e[0], v[0]), W.x, { col: BLUE, strike: l.strikeX }),
    // a y term with no x before it carries its own sign (5y, −7e), not a sign between terms
    right(`${p}s`, l.hideY || l.hideX || l.e[1] === 0 ? "" : `\\;${l.e[1] < 0 ? "-" : "+"}\\;`, "\\;+\\;", { strike: l.strike }),
    right(`${p}y`, l.hideY ? "" : l.hideX ? term(l.e[1], v[1]) : term(Math.abs(l.e[1]), v[1]), W.y, { col: PINK, strike: l.strike }),
    atom(`${p}e`, "\\;=\\;"),
    l.box ? boxNode(S) : left(`${p}k`, neg(l.e[2]), W.k),
    ...(l.tag ? [atom(`${p}t`, `\\quad ${l.tag}`, { col: QUIET })] : []),
  ])
}
/** Two lines in columns, and (with `res`) a rule under them and the line they make. */
function block(S: Scene, p: string, a: Ln, b: Ln, v: [string, string], res?: Ln): ENode {
  const W = widths(res ? [a, b, res] : [a, b], v)
  const two = frac(`${p}ab`, lnNode(S, a, W, v), lnNode(S, b, W, v), CLEAR, true)
  return res ? frac(`${p}rl`, two, lnNode(S, res, W, v), RULE, true) : two
}
const times = (e: Eq3, m: number): Eq3 => [e[0] * m, e[1] * m, e[2] * m]

/**
 * A pair of equations solved by elimination, as beats: multiply a line or
 * both (if asked), add or take away, the number column typed, the first
 * letter, then the second put back in.
 */
interface Sys {
  pre: string
  a: Eq3
  b: Eq3
  v?: [string, string]
  /** the letter that goes: 0 the first, 1 the second */
  kill: 0 | 1
  ma?: number
  mb?: number
  /** the second line goes on top (take the first away from it) */
  swap?: boolean
  /** the equation the letter found is put back into */
  into: "a" | "b"
  intro?: string
  first?: (S: Scene) => void
  texts?: Partial<{ ma: string; mb: string; op: string; col: string; one: string; two: string }>
}
function system(s: Sys): Beat[] {
  const v = s.v ?? ["x", "y"]
  const ma = s.ma ?? 1, mb = s.mb ?? 1
  const A2 = times(s.a, ma), B2 = times(s.b, mb)
  const add = Math.sign(A2[s.kill]) !== Math.sign(B2[s.kill])
  const [top, bot] = s.swap ? [B2, A2] : [A2, B2]
  const res: Eq3 = add ? [top[0] + bot[0], top[1] + bot[1], top[2] + bot[2]] : [top[0] - bot[0], top[1] - bot[1], top[2] - bot[2]]
  const keep = s.kill === 0 ? 1 : 0
  const found = res[2] / res[keep]
  const other = s.into === "a" ? s.a : s.b
  const second = (other[2] - other[keep] * found) / other[s.kill]
  const kv = v[s.kill], fv = v[keep]
  const p = s.pre
  const board = (S: Scene) => { keys(S); s.first?.(S) }
  // the lines as they stand at each step
  const lnA = (m: boolean): Ln => ({ id: `${p}a`, e: m ? A2 : s.a, tag: m && ma > 1 ? `\\times ${ma}` : undefined })
  const lnB = (m: boolean): Ln => ({ id: `${p}b`, e: m ? B2 : s.b, tag: m && mb > 1 ? `\\times ${mb}` : undefined })
  const pair = (S: Scene, m: boolean, o: { op?: boolean; strike?: number } = {}) => {
    const [t, b] = s.swap ? [lnB(m), lnA(m)] : [lnA(m), lnB(m)]
    const kill = (l: Ln): Ln => (o.strike === undefined ? l : s.kill === 1 ? { ...l, strike: o.strike } : { ...l, strikeX: o.strike })
    return [kill(t), kill({ ...b, op: o.op ? (add ? "+" : "-") : undefined })] as [Ln, Ln]
  }
  const resLn = (o: { box?: boolean }): Ln => ({ id: `${p}r`, e: res, box: o.box, hideX: s.kill === 0, hideY: s.kill === 1 })
  const beats: Beat[] = []
  if (ma > 1 || mb > 1) {
    const which = ma > 1 && mb > 1 ? "both" : ma > 1 ? "a" : "b"
    const mOpts = (m: number) => [2, 3, 4, 5].filter(k => k !== m).slice(0, 2).concat(m).sort((x, y) => x - y)
    if (ma > 1) {
      const opts = mOpts(ma)
      beats.push(pickBeat(`${p}-ma`, s.texts?.ma ?? `Make the $${kv}$ terms match. Multiply the first line by what?`, S => { board(S); S.eqFn = S2 => block(S2, p, lnA(false), lnB(false), v); look(S, ["eq"]) }, {
        options: opts.map(k => `$\\times ${k}$`), answer: opts.indexOf(ma),
        notes: Object.fromEntries(opts.map((k, i) => [i, `That makes $${term(s.a[s.kill] * k, kv)}$. It needs to match $${term(which === "both" ? B2[s.kill] : s.b[s.kill], kv).replace(/^-/, "")}$.`])),
        then: S => { S.vals.ma = 1 },
      }))
    }
    if (mb > 1) {
      const opts = mOpts(mb)
      beats.push(pickBeat(`${p}-mb`, s.texts?.mb ?? (which === "both" ? `And the second line, to make $${term(Math.abs(A2[s.kill]), kv)}$ too?` : `Make the $${kv}$ terms match. Multiply the second line by what?`), S => { board(S); S.eqFn = S2 => block(S2, p, lnA(ma > 1), lnB(false), v); look(S, ["eq"]) }, {
        options: opts.map(k => `$\\times ${k}$`), answer: opts.indexOf(mb),
        notes: Object.fromEntries(opts.map((k, i) => [i, `That makes $${term(s.b[s.kill] * k, kv)}$. It needs to match $${term(A2[s.kill], kv).replace(/^-/, "")}$.`])),
      }))
    }
  }
  beats.push(pickBeat(`${p}-op`, s.texts?.op ?? `Now the $${kv}$ terms match. Add the lines, or take one away?`, S => {
    board(S); const [t, b] = pair(S, true); S.eqFn = S2 => block(S2, p, t, b, v); look(S, ["eq"])
    S.boxes = [{ ids: [`${t.id}${s.kill ? "s" : "x"}`, ...(s.kill ? [`${t.id}y`] : [])], col: s.kill ? PINK : BLUE, t0: S.time + 0.6 }, { ids: [`${b.id}${s.kill ? "s" : "x"}`, ...(s.kill ? [`${b.id}y`] : [])], col: s.kill ? PINK : BLUE, t0: S.time + 0.9 }]
  }, {
    options: ["Add", "Take one away"], answer: add ? 0 : 1,
    notes: add ? { 1: `The signs are different. Adding makes the $${kv}$ terms zero.` } : { 0: `The signs are the same. Taking away makes the $${kv}$ terms zero.` },
  }))
  const colWalk: Walk = [
    { say: `The $${kv}$ column makes zero. The $${fv}$ column makes $${term(res[keep], fv)}$.`, show: S => { S.eqLit = [`${p}r${keep ? "y" : "x"}`] } },
    { say: `Then the numbers, $${neg(top[2])}$ ${add ? "add" : "take away"} $${neg(bot[2])}$.`, tex: add ? `${neg(top[2])} + ${bot[2] < 0 ? `(${neg(bot[2])})` : bot[2]}` : `${neg(top[2])} - ${bot[2] < 0 ? `(${neg(bot[2])})` : bot[2]}`, show: S => { S.eqLit = [`${p}ak`, `${p}bk`] } },
  ]
  beats.push(ask(`${p}-col`, s.texts?.col ?? `${add ? "Add" : "Take away"} column by column. What do the numbers make?`, S => {
    // the matching column is struck out a moment after the rule comes
    board(S); S.vals.kt = S.time + 0.9
  }, {
    answer: res[2], calc: true, neg: true,
    form: S => { const [t, b] = pair(S, true, { op: true, strike: S.vals.kt ?? S.time }); return block(S, p, t, b, v, resLn({ box: true })) },
    slips: [
      { v: String(add ? top[2] - bot[2] : top[2] + bot[2]), say: add ? "You are adding the lines, so add the numbers too." : "You are taking away, so take the numbers away too." },
      // a minus in the number column read as a plus, or lost when taking away a negative
      ...(bot[2] < 0 ? [{ v: String(add ? top[2] - bot[2] : top[2] - Math.abs(bot[2])), say: add ? `Adding $${neg(bot[2])}$ makes it smaller.` : `Taking away $${neg(bot[2])}$ is the same as adding $${-bot[2]}$.` }] : []),
      ...(top[2] < 0 ? [{ v: String(add ? -top[2] + bot[2] : -top[2] - bot[2]), say: `The top number is $${neg(top[2])}$, below zero.` }] : []),
    ].filter(m => Number(m.v) !== res[2]),
    walk: colWalk,
  }))
  // with one of the letter left (x = 4) the line already says it; only 3x = 12 or -x = 3 needs a divide
  if (res[keep] !== 1) beats.push(ask(`${p}-one`, s.texts?.one ?? `So what is $${fv}$?`, S => { board(S) }, {
    answer: found, calc: true, neg: true, dec: true, accept: x => Math.abs(x - found) < 0.0051,
    // only the line it comes from: the columns were the last step
    form: (_S, box) => stack(`${p}w1`, row([atom(`${p}rv`, term(res[keep], fv), { col: keep ? PINK : BLUE }), op(`${p}re`, "="), atom(`${p}rk`, neg(res[2]))]), row([atom(`${p}fv`, fv), op(`${p}fe`, "="), box])),
    slips: [
      ...(res[keep] < 0 ? [{ v: neg(-found), say: `It is $${term(res[keep], fv)}$, so divide by $${neg(res[keep])}$.` }] : [{ v: neg(-found), say: "Check the sign." }]),
      ...(res[2] !== 0 ? [{ v: String(res[keep] / res[2]), say: `It is $${neg(res[2])}$ divided by $${neg(res[keep])}$, not the other way round.` }] : []),
    ].filter(m => Math.abs(Number(m.v) - found) > 1e-9),
    walk: [
      { say: `It is $${neg(res[2])}$ divided by $${neg(res[keep])}$.`, show: S => { S.eqLit = [`${p}rv`, `${p}rk`] } },
      { say: "Type what that makes.", show: S => { S.eqLit = [`${p}fv`] } },
    ],
  }))
  // put it back into one of the first equations
  const put = s.kill === 1
    ? `${Math.abs(other[0]) === 1 ? (other[0] < 0 ? "-" : "") : `${other[0]} \\times `}${found < 0 ? `(${neg(found)})` : neg(found)} ${other[1] < 0 ? "-" : "+"} ${term(Math.abs(other[1]), kv)} = ${neg(other[2])}`
    : `${term(other[0], kv)} ${other[1] < 0 ? "-" : "+"} ${Math.abs(other[1]) === 1 ? "" : `${Math.abs(other[1])} \\times `}${found < 0 ? `(${neg(found)})` : neg(found)} = ${neg(other[2])}`
  beats.push(ask(`${p}-two`, s.texts?.two ?? `Put $${fv} = ${neg(found)}$ into the ${s.into === "a" ? "first" : "second"} equation. What is $${kv}$?`, S => { board(S) }, {
    answer: second, calc: true, neg: true, dec: true, accept: x => Math.abs(x - second) < 0.0051,
    slips: second !== 0 ? [{ v: String(-second), say: `Check the sign. Moving $${found < 0 ? `(${neg(found)})` : neg(found)}$ across changes its sign.` }] : [],
    form: (_S, box) => stack(`${p}w2`, row([atom(`${p}pq`, eqTex(other, v)), op(`${p}pa`, "\\Rightarrow"), atom(`${p}pu`, put)]), row([atom(`${p}kv`, kv), op(`${p}ke`, "="), box])),
    walk: [
      { say: `$${fv}$ is $${neg(found)}$ there.`, show: S => { S.eqLit = [`${p}pu`] } },
      { say: `Then solve for $${kv}$ like any equation.`, show: S => { S.eqLit = [`${p}kv`] } },
    ],
  }))
  return beats
}

// ── 1. Two unknowns, on a balance ────────────────────────────────────────

/** 2x + y on the left pan, 11 on the right; `take` lifts x + y and 7 off. */
const scale2 = (o: { take?: boolean; left?: boolean } = {}) => (S: Scene) => {
  const off = (i: number) => (o.take ? S.time + 0.8 + i * 0.1 : undefined)
  if (o.left) { atiles(S, [{ id: "x0", k: "x", side: "L" }, ...tileRun("r", "1", 4, { side: "R" })], { balance: { tilt: 0 } }); return }
  atiles(S, [
    { id: "x0", k: "x", side: "L" }, { id: "x1", k: "x", side: "L", off: off(0) }, { id: "y0", k: "y", side: "L", off: off(1) },
    ...tileRun("r", "1", 11, { side: "R" }).map((t, i) => ({ ...t, off: i >= 4 ? off(i - 2) : undefined })),
  ], { balance: { tilt: 0 } })
}
const two = (a: string, b: string) => (S: Scene) => { S.eqFn = () => stack("tw", row([atom("ta", a)]), row([atom("tb", b)])); look(S, ["eq"]) }

const BALANCE: Beat[] = [
  watch("tu-one", "$x + y = 7$ on its own has lots of answers, like $3$ and $4$, or $5$ and $2$.", S => { alone(S); S.eqFn = () => row([atom("ta", "x + y = 7")]); look(S, ["eq"]) }, 5.4),
  watch("tu-two", "Add a second equation, true at the same time, and only one pair works for both. These are simultaneous equations.", S => { alone(S); two("2x + y = 11", "x + y = 7")(S) }, 5.6),
  watch("tb-bal", "On a balance, $2x + y$ weighs the same as $11$.", S => { alone(S); scale2()(S); S.eqFn = () => row([atom("ta", "2x + y = 11")]); look(S, ["eq"]) }, 5),
  watch("tb-take", "And $x + y$ weighs $7$. So take $x + y$ off the left, and $7$ off the right. It still balances.", S => {
    alone(S); scale2({ take: true })(S); two("2x + y = 11", "x + y = 7")(S)
    later(S, 2.8, scale2({ left: true }))
  }, 6.4),
  ask("tb-x", "What is $x$?", S => { keys(S); scale2({ left: true })(S) }, {
    answer: 4, form: (_S, box) => row([atom("fx", "x"), op("fe", "="), box]),
    walk: [{ say: "One $x$ balances what is left.", show: S => { if (S.atiles) for (const t of S.atiles.tiles) t.lit = t.k === "1" } }, { say: "Count the small squares.", show: S => { S.eqLit = ["fx"] } }],
  }),
  ask("tb-y", "And $x + y = 7$, so what is $y$?", S => { keys(S) }, {
    answer: 3, form: (_S, box) => stack("w", row([atom("ta", "4 + y = 7")]), row([atom("fy", "y"), op("fe", "="), box])),
    walk: [{ say: "$x$ is $4$, so $4 + y = 7$.", show: S => { S.eqLit = ["ta"] } }, { say: "What adds to $4$ to make $7$?", show: S => { S.eqLit = ["fy"] } }],
  }),
]

// ── 2. On paper: take one away ───────────────────────────────────────────

const T1A: Eq3 = [2, 1, 11], T1B: Eq3 = [1, 1, 7]
const V: [string, string] = ["x", "y"]
const PAPER: Beat[] = [
  watch("sp-line", "On paper, write them one under the other, with like terms in columns.", S => { keys(S); S.eqFn = S2 => block(S2, "t1", { id: "t1a", e: T1A }, { id: "t1b", e: T1B }, V); look(S, ["eq"]) }, 5.4),
  tapAtoms("sp-tap", "Which letter's terms match? Tap one of them.", S => { keys(S); S.eqFn = S2 => block(S2, "t1", { id: "t1a", e: T1A }, { id: "t1b", e: T1B }, V) }, {
    taps: ["t1ax", "t1bx", "t1ay", "t1by"], right: ["t1ay", "t1by"],
    notes: { t1ax: "$2x$ and $x$ are different.", t1bx: "$2x$ and $x$ are different." },
  }),
  ...system({ pre: "t1", a: T1A, b: T1B, kill: 1, into: "b", texts: { op: "Both are $+y$. Add the lines, or take one away?", col: "Take the second line away, column by column. What do the numbers make?" } }),
  watch("sp-check", "Check in the other line. $2 \\times 4 + 3 = 11$. It works.", S => { keys(S); S.eqFn = () => row([atom("ck", "2 \\times 4 + 3 = 11")]); look(S, ["eq"]) }, 4.6),
]

// ── 3. Adding ────────────────────────────────────────────────────────────

const ADDING: Beat[] = [
  watch("ad-pair", "Here the $y$ terms are $+2y$ and $-2y$. Together they make zero.", S => { keys(S); S.eqFn = S2 => block(S2, "t2", { id: "t2a", e: [3, 2, 16] }, { id: "t2b", e: [1, -2, 0] }, V); look(S, ["eq"]); S.boxes = [{ ids: ["t2as", "t2ay"], col: PINK, t0: S.time + 0.8 }, { ids: ["t2bs", "t2by"], col: PINK, t0: S.time + 1.2 }] }, 5.4),
  ...system({ pre: "t2", a: [3, 2, 16], b: [1, -2, 0], kill: 1, into: "b" }),
  watch("ad-rule", "Same signs, take one away. Different signs, add.", S => { keys(S); S.eqFn = () => stack("w", row([atom("r1", "+2y \\text{ and } +2y \\;\\to\\; \\text{take away}")]), row([atom("r2", "+2y \\text{ and } -2y \\;\\to\\; \\text{add}")])); look(S, ["eq"]) }, 5),
]

// ── 4. Making them match ─────────────────────────────────────────────────

const MATCH: Beat[] = [
  watch("mm-none", "In $2x + y = 7$ and $3x + 2y = 12$, nothing matches yet.", S => { keys(S); S.eqFn = S2 => block(S2, "t3", { id: "t3a", e: [2, 1, 7] }, { id: "t3b", e: [3, 2, 12] }, V); look(S, ["eq"]) }, 5),
  watch("mm-times", "Multiply a whole line, every term, to make one letter match.", S => { keys(S); S.eqFn = S2 => block(S2, "t3", { id: "t3a", e: [4, 2, 14], tag: "\\times 2" }, { id: "t3b", e: [3, 2, 12] }, V); look(S, ["eq"]) }, 5),
  ...system({ pre: "t3", a: [2, 1, 7], b: [3, 2, 12], kill: 1, ma: 2, into: "a" }),
  ...inQuestion("Solve the simultaneous equations.\n$3x - 2y = 12$\n$4x + y = 5$", [
    qIntro("x1-intro", S => { keys(S); S.eqFn = S2 => block(S2, "x1", { id: "x1a", e: [3, -2, 12] }, { id: "x1b", e: [4, 1, 5] }, V); look(S, ["eq"]) }),
    ...system({ pre: "x1", a: [3, -2, 12], b: [4, 1, 5], kill: 1, mb: 2, into: "b" }),
  ]),
  ...inQuestion("Solve the simultaneous equations.\nShow your working.\n$x + 2y = 7$\n$3x + 4y = 11$", [
    qIntro("x2-intro", S => { keys(S); S.eqFn = S2 => block(S2, "x2", { id: "x2a", e: [1, 2, 7] }, { id: "x2b", e: [3, 4, 11] }, V); look(S, ["eq"]) }),
    ...system({ pre: "x2", a: [1, 2, 7], b: [3, 4, 11], kill: 1, ma: 2, swap: true, into: "a" }),
  ]),
  ...inQuestion("Solve the simultaneous equations.\nShow all your working.\n$2x - y = 12$\n$7x + 3y = 29$", [
    qIntro("x3-intro", S => { keys(S); S.eqFn = S2 => block(S2, "x3", { id: "x3a", e: [2, -1, 12] }, { id: "x3b", e: [7, 3, 29] }, V); look(S, ["eq"]) }),
    ...system({ pre: "x3", a: [2, -1, 12], b: [7, 3, 29], kill: 1, ma: 3, into: "a" }),
  ]),
]

// ── 5. Both lines ────────────────────────────────────────────────────────

const BOTH: Beat[] = [
  watch("bo-why", "Sometimes both lines need multiplying. Make the $x$ terms both $6x$.", S => { keys(S); S.eqFn = S2 => block(S2, "x4", { id: "x4a", e: [2, 3, 4] }, { id: "x4b", e: [3, 2, 11] }, V); look(S, ["eq"]) }, 5.4),
  ...inQuestion("Solve the simultaneous equations.\nShow your working.\n$2x + 3y = 4$\n$3x + 2y = 11$", [
    qIntro("x4-intro", S => { keys(S); S.eqFn = S2 => block(S2, "x4", { id: "x4a", e: [2, 3, 4] }, { id: "x4b", e: [3, 2, 11] }, V); look(S, ["eq"]) }),
    ...system({ pre: "x4", a: [2, 3, 4], b: [3, 2, 11], kill: 0, ma: 3, mb: 2, into: "a" }),
  ]),
]

// ── 6. From words ────────────────────────────────────────────────────────

const VC: [string, string] = ["c", "e"]
const WORDS: Beat[] = [
  ...inQuestion("(a) The mass of 4 cards and 3 envelopes is 85 g.\nThe mass of 2 cards and 5 envelopes is 67 g.\nForm a pair of simultaneous equations and solve them to find the mass of one card and the mass of one envelope.", [
    qIntro("x5-intro", S => { keys(S) }),
    watch("x5-let", "A card is $c$ grams, an envelope $e$ grams. So $4c + 3e = 85$.", S => { keys(S); S.eqFn = () => row([atom("w1", "4c + 3e = 85")]); look(S, ["eq"]) }, 6),
    pickBeat("x5-form", "Which equation says the second sentence?", S => { keys(S); S.eqFn = () => row([atom("w1", "4c + 3e = 85")]); look(S, ["eq"]) }, {
      options: ["$2c + 5e = 67$", "$5c + 2e = 67$", "$2c + 5e = 85$"], answer: 0,
      notes: { 1: "$2$ cards, so $2c$. $5$ envelopes, so $5e$.", 2: "The second mass is $67$ g." },
    }),
    ...system({ pre: "x5", a: [4, 3, 85], b: [2, 5, 67], v: VC, kill: 0, mb: 2, swap: true, into: "a", texts: { two: "Put $e = 7$ into the first equation. What is $c$?" } }),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to solve simultaneous equations.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Write the equations one under the other, like terms in columns.",
          "Multiply a line if you need to, so one letter's terms match.",
          "Same signs, take one away. Different signs, add.",
          "Find one letter, then put it back in to find the other.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...BALANCE, ...PAPER, ...ADDING, ...MATCH, ...BOTH, ...WORDS, ...END]

const PARTS: [string, string][] = [
  ["tu-one", "Two unknowns"],
  ["sp-line", "Taking one away"],
  ["ad-pair", "Adding"],
  ["mm-none", "Making them match"],
  ["bo-why", "Multiplying both"],
  ["x5-intro", "From words"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
