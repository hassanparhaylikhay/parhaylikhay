/**
 * Inequalities (2.6), on the number board.
 *
 * The signs first, each drawn on a number line (an open circle: that number
 * is not included; filled: it is; the line runs the way the values go). The
 * student then draws one: taps the number, fills the circle or leaves it,
 * taps the side. Two ends make a stretch between them. Integers are tapped on
 * the line. Solving is like an equation (a tipped balance stays tipped when
 * the same comes off both sides), moving terms across the sign; times −1 and
 * two points swap sides, so dividing by a negative number turns the sign
 * round. Last, three-part inequalities: the same to all three parts.
 *
 * Exam questions (read from the printed papers): s19_22 Q3(a) −3 < x ≤ 2;
 * w22_12 Q12 (a) −4 ≤ x < 2 (b) 10 − n < 2n − 5; w20_21 Q6(a) 6x − 7 > 5 − 2x;
 * s23_11 Q11 x − 5 > 3x + 7; w21_12 Q16 23 + 2n > 5 − 6n; w24_22 Q7(c)
 * integers with −3/2 ≤ x < 3; s20_11 Q16(b) integers with −5 ≤ 3x ≤ 6;
 * s19_21 Q6(a) 10 < 3(x + 1) ≤ 24, and how many integers.
 *
 * Colours: x and the student's line blue, numbers yellow, a second point
 * pink, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op } from "../equation"
import { type Scene, type IRay, BLUE, PINK, YELLOW, resetBeat, say, later, iline, atiles, tileRun } from "./scene"
import { type Beat, look, watch, room, ask, askAlg, askBoxes, stack, inQuestion, qIntro, withSay, pickBeat, multiBox, growDown } from "./kit"
import { parseEq, solve } from "./linear"
import { expandMistakes } from "./poly"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const line = (tex: string, id = "l0") => (S: Scene) => { S.eqFn = () => row([atom(id, tex)]); look(S, ["eq"]) }
/** A ray for x: from lo (null: off to the left) to hi (null: off to the right). */
const ray = (lo: number | null, hi: number | null, loIn: boolean, hiIn: boolean, id = "r", col = BLUE): Omit<IRay, "t0"> => ({ id, lo, hi, loIn, hiIn, col })
/** The number line, −5 to 5 unless given. */
const NL = (o: Partial<Parameters<typeof iline>[1]> = {}) => (S: Scene) => iline(S, { a: -5, b: 5, ...o })
const neg = (v: number) => (v < 0 ? `-${-v}` : String(v))

/** Tap numbers on the line: a hollow circle goes on each (two make a stretch between them). */
function tapEnds(id: string, text: string, board0: (S: Scene) => void, o: { vals: number[]; wrong?: string; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const I = S.iline!
      I.tap = "vals"
      I.want = o.vals.filter(v => !I.ends.some(e => e.v === v)).map(v => `v:${v}`)
      S.onILineTap = (S2, t) => {
        const I2 = S2.iline
        if (!I2 || I2.tap !== "vals" || I2.ends.some(e => e.v === t.v)) return
        if (!o.vals.includes(t.v)) { say(S2, o.wrong ?? `That's $${neg(t.v)}$. Look for ${o.vals.map(v => `$${neg(v)}$`).join(" and ")}.`, "wrong", 3.6); return }
        I2.ends.push({ v: t.v, filled: false, t0: S2.time })
        I2.want = (I2.want ?? []).filter(w => w !== `v:${t.v}`)
        if (o.vals.every(v => I2.ends.some(e => e.v === v))) { I2.tap = null; S2.got.add("lined"); S2.flashGood = 0.6; S2.touched = "iline"; S2.note = null }
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("lined"),
    advanceAfter: o.wait ?? 2600,
  }
}
/** Tap the circles that are included: they fill in. A circle that stays open says why. */
function tapFill(id: string, text: string, board0: (S: Scene) => void, o: { fill: number[]; open?: Record<number, string>; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const I = S.iline!
      I.tap = "circles"
      I.want = o.fill.map(v => `c:${v}`)
      S.onILineTap = (S2, t) => {
        const I2 = S2.iline
        if (!I2 || I2.tap !== "circles") return
        const e = I2.ends.find(en => en.v === t.v)
        if (!e) { say(S2, "Tap one of the circles.", "calm", 2.6); return }
        if (!o.fill.includes(e.v)) { say(S2, o.open?.[e.v] ?? `$${neg(e.v)}$ is not included, so its circle stays open.`, "wrong", 4.2); return }
        if (e.filled) return
        e.filled = true; e.fillT = S2.time
        I2.want = (I2.want ?? []).filter(w => w !== `c:${e.v}`)
        if (o.fill.every(v => I2.ends.find(en => en.v === v)?.filled)) { I2.tap = null; S2.got.add("lined"); S2.flashGood = 0.6; S2.touched = "iline"; S2.note = null }
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("lined"),
    advanceAfter: o.wait ?? 2600,
  }
}
/** Tap the side the values go: the line grows that way with an arrow. */
function tapSide(id: string, text: string, board0: (S: Scene) => void, o: { dir: 1 | -1; wrong: string; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const I = S.iline!
      I.tap = "side"
      I.want = [`side:${o.dir}`]
      S.onILineTap = (S2, t) => {
        const I2 = S2.iline
        if (!I2 || I2.tap !== "side" || !I2.ends[0]) return
        const side = Math.sign(t.v - I2.ends[0].v)
        if (!side) { say(S2, "Tap to one side of the circle.", "calm", 2.6); return }
        if (side !== o.dir) { say(S2, o.wrong, "wrong", 4); return }
        I2.dir = o.dir; I2.dirT0 = S2.time; I2.tap = null; I2.want = []
        S2.got.add("lined"); S2.flashGood = 0.6; S2.touched = "iline"; S2.note = null
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("lined"),
    advanceAfter: o.wait ?? 2800,
  }
}
/** Tap every integer asked for: each lights up. One that is not included says why. */
function tapInts(id: string, text: string, board0: (S: Scene) => void, o: { want: number[]; notes?: (v: number) => string | undefined; wait?: number; then?: (S: Scene) => void }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const I = S.iline!
      I.tap = "ints"
      I.want = o.want.map(v => `v:${v}`)
      S.onILineTap = (S2, t) => {
        const I2 = S2.iline
        if (!I2 || I2.tap !== "ints" || I2.picks.includes(t.v)) return
        if (!o.want.includes(t.v)) { say(S2, o.notes?.(t.v) ?? `$${neg(t.v)}$ is not included.`, "wrong", 4); return }
        I2.picks.push(t.v); I2.pickT[t.v] = S2.time
        I2.want = (I2.want ?? []).filter(w => w !== `v:${t.v}`)
        if (o.want.every(v => I2.picks.includes(v))) { I2.tap = null; S2.got.add("lined"); S2.flashGood = 0.6; S2.touched = "iline"; S2.note = null; o.then?.(S2) }
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("lined"),
    advanceAfter: o.wait ?? 2800,
  }
}

// ── 1. The signs ─────────────────────────────────────────────────────────

const SIGNS: Beat[] = [
  watch("is-more", "$x > 2$ means $x$ is more than $2$.", S => { alone(S); NL({ rays: [ray(2, null, false, false)] })(S); line("x > 2")(S) }, 5),
  watch("is-open", "$2$ itself is not more than $2$, so its circle is left open.", S => { alone(S); NL({ rays: [ray(2, null, false, false)], rings: [2] })(S); line("x > 2")(S) }, 5),
  watch("is-less", "$x < -1$ means $x$ is less than $-1$. The line runs the other way.", S => { alone(S); NL({ rays: [ray(null, -1, false, false)] })(S); line("x < -1")(S) }, 5.4),
  watch("is-ge", "$x \\ge 1$ means more than $1$, or equal to it. $1$ is included, so its circle is filled in.", S => { alone(S); NL({ rays: [ray(1, null, true, false)] })(S); line("x \\ge 1")(S) }, 6),
  pickBeat("is-pick", "Which inequality is this?", S => { alone(S); NL({ rays: [ray(null, 0, false, true)] })(S) }, {
    options: ["$x \\le 0$", "$x < 0$", "$x \\ge 0$"], answer: 0,
    notes: { 1: "The circle is filled in, so $0$ is included.", 2: "The line runs left, to the smaller numbers." },
  }),
  {
    id: "is-card", say: "These are the four signs.",
    enter: S => {
      alone(S)
      S.card = { numbered: true, lit: null, lines: ["$>$ more than", "$<$ less than", "$\\ge$ more than or equal to", "$\\le$ less than or equal to"] }
      look(S)
    },
    cta: "", ctaAfter: 5,
  },
]

// ── 2. Drawing one ───────────────────────────────────────────────────────

const DRAW: Beat[] = [
  tapEnds("dr-tap", "Show $x \\ge -2$. First tap $-2$ on the line.", S => { alone(S); NL()(S); line("x \\ge -2")(S) }, { vals: [-2] }),
  tapFill("dr-fill", "$x$ can be $-2$ itself. Tap the circle to fill it in.", S => { alone(S); NL({ ends: [{ v: -2, filled: false }] })(S); line("x \\ge -2")(S) }, { fill: [-2] }),
  tapSide("dr-side", "$x$ is more than $-2$. Tap the side with the bigger numbers.", S => { alone(S); NL({ ends: [{ v: -2, filled: true }] })(S); line("x \\ge -2")(S) }, { dir: 1, wrong: "The bigger numbers are to the right." }),
  tapEnds("d2-tap", "Now show $x < 3$. Tap $3$.", S => { alone(S); NL()(S); line("x < 3")(S) }, { vals: [3] }),
  pickBeat("d2-open", "Is $3$ included?", S => { alone(S); NL({ ends: [{ v: 3, filled: false }] })(S); line("x < 3")(S) }, {
    options: ["No, it stays open", "Yes, fill it in"], answer: 0,
    notes: { 1: "$x$ is less than $3$, so $3$ itself is not included." },
  }),
  tapSide("d2-side", "Which way do the values go? Tap that side.", S => { alone(S); NL({ ends: [{ v: 3, filled: false }] })(S); line("x < 3")(S) }, { dir: -1, wrong: "$x$ is less than $3$. The smaller numbers are to the left." }),
]

// ── 3. Between two numbers ───────────────────────────────────────────────

const BETWEEN: Beat[] = [
  watch("db-mean", "$-1 < x \\le 3$ means $x$ is between $-1$ and $3$.", S => { alone(S); NL({ rays: [ray(-1, 3, false, true)] })(S); line("-1 < x \\le 3")(S) }, 5.4),
  watch("db-ends", "$x$ is more than $-1$, so $-1$ is open. $x$ can be $3$, so $3$ is filled in.", S => { alone(S); NL({ rays: [ray(-1, 3, false, true)] })(S); line("-1 < x \\le 3")(S) }, 6),
  ...inQuestion("(a) Represent the inequality $-3 < x \\le 2$ on the number line below.", [
    qIntro("x1-intro", S => { alone(S); NL()(S) }),
    tapEnds("x1-ends", "Tap the two ends, $-3$ and $2$.", S => { alone(S); NL()(S) }, { vals: [-3, 2] }),
    tapFill("x1-fill", "Now fill in the circle of the end that is included.", S => { alone(S); NL({ ends: [{ v: -3, filled: false }, { v: 2, filled: false }] })(S) }, {
      fill: [2], open: { [-3]: "$x$ is more than $-3$, so $-3$ is not included. It stays open." },
    }),
  ]),
  ...inQuestion("(a) Represent the inequality $-4 \\le x < 2$ on the number line below.", [
    qIntro("x2-intro", S => { alone(S); NL({ b: 6 })(S) }),
    tapEnds("x2-ends", "Tap the two ends.", S => { alone(S); NL({ b: 6 })(S) }, { vals: [-4, 2] }),
    tapFill("x2-fill", "Fill in the circle of the end that is included.", S => { alone(S); NL({ b: 6, ends: [{ v: -4, filled: false }, { v: 2, filled: false }] })(S) }, {
      fill: [-4], open: { 2: "$x$ is less than $2$, so $2$ is not included. It stays open." },
    }),
  ]),
]

// ── 4. Integers ──────────────────────────────────────────────────────────

const INTS: Beat[] = [
  watch("in-what", "Integers are whole numbers, like $-2$, $0$ and $5$.", S => { alone(S); NL({ picks: [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5] })(S) }, 4.6),
  tapInts("in-tap", "Tap every integer in $-2 < x \\le 3$.", S => { alone(S); NL({ rays: [ray(-2, 3, false, true)] })(S); line("-2 < x \\le 3")(S) }, {
    want: [-1, 0, 1, 2, 3],
    notes: v => (v === -2 ? "$-2$ has an open circle, so it is not included." : "That one is outside the line."),
  }),
  ...inQuestion("(c) Write down all the integers that satisfy this inequality.\n$-\\frac{3}{2} \\le x < 3$", [
    qIntro("x3-intro", S => { alone(S); NL({ rays: [ray(-1.5, 3, true, false)], pts: [{ id: "h", v: -1.5, tex: "-\\tfrac{3}{2}", col: YELLOW, dot: false }] })(S) }),
    tapInts("x3-tap", "$-\\frac{3}{2}$ is $-1.5$. Tap every integer in the stretch.", S => { alone(S); NL({ rays: [ray(-1.5, 3, true, false)], pts: [{ id: "h", v: -1.5, tex: "-\\tfrac{3}{2}", col: YELLOW, dot: false }] })(S) }, {
      want: [-1, 0, 1, 2],
      notes: v => (v === 3 ? "$3$ has an open circle. $x$ is less than $3$." : v === -2 ? "$-2$ is less than $-1.5$, so it is outside." : "That one is outside the stretch."),
    }),
  ]),
]

// ── 5. Solving ───────────────────────────────────────────────────────────

/** x + 3 on the left pan, 7 on the right, the left heavier. */
const tipped = (o: { three?: boolean; lift?: boolean } = {}) => (S: Scene) => {
  const off = o.lift ? S.time + 0.6 : undefined
  atiles(S, [
    { id: "x0", k: "x", side: "L" },
    ...(o.three === false ? [] : tileRun("l", "1", 3, { side: "L" }).map((t, i) => ({ ...t, off: off !== undefined ? off + i * 0.12 : undefined }))),
    ...tileRun("r", "1", o.three === false ? 4 : 7, { side: "R" }).map((t, i) => ({ ...t, off: off !== undefined && i >= 4 ? off + (i - 4) * 0.12 : undefined })),
  ], { balance: { tilt: -0.7 } })
}

const SOLVE: Beat[] = [
  watch("so-bal", "$x + 3 > 7$. The left side is heavier, so the balance tips that way.", S => { alone(S); tipped()(S); line("x + 3 > 7")(S) }, 5.4),
  watch("so-same", "Take $3$ off both sides. It still tips the same way, so $x > 4$.", S => {
    alone(S); tipped({ lift: true })(S); line("x + 3 > 7")(S)
    later(S, 2.2, S2 => { tipped({ three: false })(S2); S2.eqFn = () => stack("w", row([atom("l0", "x + 3 > 7")]), row([atom("l1", "x > 4")])) })
  }, 6),
  watch("so-rule", "So solve an inequality like an equation. Its sign stays as it is.", S => { alone(S); S.eqFn = () => stack("w", row([atom("l0", "x + 3 > 7")]), row([atom("l1", "x > 7 - 3")])); look(S, ["eq"]) }, 5),
  ...solve("i1", parseEq("2x+1<9"), [
    { k: "cross", id: "b", text: "Solve $2x + 1 < 9$. Move the $+1$ across.", options: ["$-1$", "$+1$", "$\\div 1$"], answer: 0, notes: { 1: "Moving across does the opposite.", 2: "The $1$ is added, so it is taken away." } },
    { k: "sum", side: "R", text: "Work out the right side." },
    { k: "div", text: "The $2$ multiplies $x$. Move it across.", options: ["$\\div 2$", "$-2$", "$\\times 2$"], answer: 0 },
    { k: "final", text: "So $x$ is less than what?" },
  ]),
  watch("i1-line", "On the number line, $x < 4$ looks like this. $4$ itself is not included.", S => { alone(S); NL({ rays: [ray(null, 4, false, false)] })(S); line("x < 4")(S) }, 5),
  ...inQuestion("(a) Solve the inequality $6x - 7 > 5 - 2x$.", [
    qIntro("x4-intro", S => { keys(S); S.eqFn = () => row([atom("q", "6x - 7 > 5 - 2x")]); look(S, ["eq"]) }),
    ...solve("x4", parseEq("6x−7>5−2x"), [
      { k: "cross", id: "d", text: "Move the $-2x$ to the left, with the $6x$.", options: ["$+2x$", "$-2x$", "$\\div 2x$"], answer: 0 },
      { k: "cross", id: "b", text: "Now move the $-7$ to the right.", options: ["$+7$", "$-7$", "$\\div 7$"], answer: 0 },
      { k: "sum", side: "L", text: "Put the $x$ terms together." },
      { k: "sum", side: "R", text: "And work out the right side." },
      { k: "div", text: "Move the $8$ across.", options: ["$\\div 8$", "$-8$", "$\\times 8$"], answer: 0 },
      { k: "final", text: "So $x$ is more than what? A decimal is fine." },
    ]),
  ]),
]

// ── 6. Dividing by a negative ────────────────────────────────────────────

const pq = (a: number, b: number, at = 0.3) => (S: Scene) => NL({ a: -6, b: 6, pts: [{ id: "p", v: a, tex: neg(a), col: YELLOW }, { id: "q", v: b, tex: neg(b), col: PINK }], at })(S)
const FLIP_RULE = "$-2$ is to the right of $-5$, so $-2 > -5$. The sign has turned round."

const NEGS: Beat[] = [
  watch("ng-pts", "$2 < 5$. On the line, $2$ is to the left of $5$.", S => { alone(S); pq(2, 5)(S); line("2 < 5")(S) }, 5),
  watch("ng-times", "Times both by $-1$. They become $-2$ and $-5$.", S => {
    alone(S); pq(2, 5)(S)
    growDown(S, "w", row([atom("l0", "2 < 5")]), row([atom("l1", "-2 \\quad -5")]), "-2 \\quad -5", 2.8); look(S, ["eq"])
    // the points travel with their numbers hidden, and get their new numbers when they land
    later(S, 1.2, S2 => NL({ a: -6, b: 6, pts: [{ id: "p", v: -2, tex: "", col: YELLOW }, { id: "q", v: -5, tex: "", col: PINK }] })(S2))
    later(S, 2.6, pq(-2, -5))
  }, 5.6),
  watch("ng-flip", FLIP_RULE, S => { alone(S); pq(-2, -5)(S); S.eqFn = () => stack("w", row([atom("l0", "2 < 5")]), row([atom("l1", "-2 > -5")])); look(S, ["eq"]) }, 6),
  watch("ng-rule", "When you multiply or divide both sides by a negative number, turn the sign round.", S => { alone(S); pq(-2, -5)(S); S.eqFn = () => stack("w", row([atom("l0", "2 < 5")]), row([atom("l1", "-2 > -5")])); look(S, ["eq"]) }, 5.6),
  ...solve("i2", parseEq("−3x≥12"), [
    { k: "div", text: "Solve $-3x \\ge 12$. The $-3$ multiplies $x$. Move it across.", options: ["$\\div (-3)$, and turn the sign round", "$\\div (-3)$", "$\\div 3$"], answer: 0, notes: { 1: "You are dividing by a negative number. The sign turns round.", 2: "The minus goes with the $3$." } },
    { k: "final", text: "So $x$ is less than or equal to what?" },
  ]),
  ...inQuestion("Solve the inequality $x - 5 > 3x + 7$.", [
    qIntro("x5-intro", S => { keys(S); S.eqFn = () => row([atom("q", "x - 5 > 3x + 7")]); look(S, ["eq"]) }),
    ...solve("x5", parseEq("x−5>3x+7"), [
      { k: "cross", id: "c", text: "Move the $3x$ to the left, with the $x$.", options: ["$-3x$", "$+3x$", "$\\div 3x$"], answer: 0 },
      { k: "cross", id: "b", text: "Now move the $-5$ to the right.", options: ["$+5$", "$-5$", "$\\div 5$"], answer: 0 },
      { k: "sum", side: "L", text: "Put the $x$ terms together.", slips: [{ v: "2x", say: "It is $x - 3x$. That goes below zero." }] },
      { k: "sum", side: "R", text: "And the right side." },
      { k: "div", text: "Now $x$ is multiplied by $-2$. Move the $-2$ across.", options: ["$\\div (-2)$, and turn the sign round", "$\\div (-2)$", "$+2$"], answer: 0, notes: { 1: "Dividing by a negative number turns the sign round.", 2: "The $-2$ multiplies $x$, so it divides." } },
      { k: "final", text: "So $x$ is less than what?", slips: [{ v: "6", say: "$12 \\div (-2)$ is negative." }] },
    ]),
  ]),
  ...inQuestion("(b) Solve the inequality.\n$10 - n < 2n - 5$", [
    qIntro("x6-intro", S => { keys(S); S.eqFn = () => row([atom("q", "10 - n < 2n - 5")]); look(S, ["eq"]) }),
    ...solve("x6", parseEq("10−n<2n−5", "n"), [
      { k: "cross", id: "c", text: "Move the $2n$ to the left.", options: ["$-2n$", "$+2n$", "$\\div 2n$"], answer: 0 },
      { k: "cross", id: "a", text: "Move the $10$ to the right.", options: ["$-10$", "$+10$", "$\\div 10$"], answer: 0 },
      { k: "sum", side: "L", text: "Put the $n$ terms together." },
      { k: "sum", side: "R", text: "And the right side." },
      { k: "div", text: "Move the $-3$ across.", options: ["$\\div (-3)$, and turn the sign round", "$\\div (-3)$", "$+3$"], answer: 0, notes: { 1: "Dividing by a negative number turns the sign round." } },
      { k: "final", text: "So $n$ is more than what?" },
    ]),
  ]),
  ...inQuestion("Solve the inequality.\n$23 + 2n > 5 - 6n$", [
    qIntro("x7-intro", S => { keys(S); S.eqFn = () => row([atom("q", "23 + 2n > 5 - 6n")]); look(S, ["eq"]) }),
    ...solve("x7", parseEq("23+2n>5−6n", "n"), [
      { k: "cross", id: "d", text: "Move the $-6n$ to the left.", options: ["$+6n$", "$-6n$", "$\\div 6n$"], answer: 0 },
      { k: "cross", id: "a", text: "Move the $23$ to the right.", options: ["$-23$", "$+23$", "$\\div 23$"], answer: 0 },
      { k: "sum", side: "L", text: "Put the $n$ terms together." },
      { k: "sum", side: "R", text: "And the right side. It goes below zero." },
      { k: "div", text: "Move the $8$ across. Is the $8$ negative?", options: ["$\\div 8$", "$\\div 8$, and turn the sign round", "$-8$"], answer: 0, notes: { 1: "You divide by $8$, which is positive. The sign stays. Only the answer is negative." } },
      { k: "final", text: "So $n$ is more than what? A decimal is fine." },
    ]),
  ]),
]

// ── 7. Three parts ───────────────────────────────────────────────────────

const THREE: Beat[] = [
  watch("tp-rule", "$-5 \\le 3x \\le 6$ has three parts. Do the same to all three.", S => { keys(S); S.eqFn = () => row([atom("q", "-5 \\le 3x \\le 6")]); look(S, ["eq"]) }, 5),
  ...inQuestion("(b) Find the integers that satisfy $-5 \\le 3x \\le 6$.", [
    qIntro("x8-intro", S => { keys(S); S.eqFn = () => row([atom("q", "-5 \\le 3x \\le 6")]); look(S, ["eq"]) }),
    askBoxes("x8-div", "Divide all three parts by $3$. Two decimal places is fine.", S => { keys(S) }, {
      n: 2, shape: "split", typed: "−1.67\n2", answer: 2, boxNeg: [true, false], boxDec: [true, false],
      check: (_S, v) => (Math.abs(v[0] + 5 / 3) < 0.011 && v[1] === 2 ? { v: "right" } : v[1] !== 2 ? { v: "wrong", say: "$6 \\div 3$ on the right." } : { v: "wrong", say: "$-5 \\div 3$ on the left is negative, a bit less than $-1.5$." }),
      form: S => stack("w", row([atom("q", "-5 \\le 3x \\le 6")]), row([multiBox(S, 0), op("r1", "\\le"), atom("x", "x"), op("r2", "\\le"), multiBox(S, 1)])),
      walk: [
        { say: "On the left, $-5 \\div 3$.", tex: "-5 \\div 3", show: S => { S.eqLit = ["q"] } },
        { say: "On the right, $6 \\div 3$.", tex: "6 \\div 3", show: S => { S.eqLit = ["q"] } },
      ],
    }),
    tapInts("x8-ints", "Tap the integers from about $-1.67$ to $2$.", S => { alone(S); NL({ rays: [ray(-5 / 3, 2, true, true)], pts: [{ id: "h", v: -5 / 3, tex: "-1.67", col: YELLOW, dot: false }] })(S); line("-1.67 \\le x \\le 2")(S) }, {
      want: [-1, 0, 1, 2],
      notes: v => (v === -2 ? "$-2$ is less than $-1.67$, so it is outside." : "That one is outside the stretch."),
    }),
  ]),
  ...inQuestion("(a) (i) Solve the inequality $10 < 3(x + 1) \\le 24$.", [
    qIntro("x9-intro", S => { keys(S); S.eqFn = () => row([atom("q", "10 < 3(x + 1) \\le 24")]); look(S, ["eq"]) }),
    askAlg("x9-exp", "First multiply out the bracket in the middle.", S => { keys(S) }, {
      target: "3x+3", vars: ["x"], form: "expanded", mistakes: expandMistakes("3", ["x", "1"]),
      form2: (_S, box) => stack("w", row([atom("q", "10 < 3(x + 1) \\le 24")]), row([atom("a", "10"), op("r1", "<"), box, op("r2", "\\le"), atom("b", "24")])),
      slips: [{ v: "3x+1", say: "The $3$ multiplies the $1$ as well." }],
      walk: [{ say: "$3 \\times x$ and $3 \\times 1$.", show: S => { S.eqLit = ["q"] } }, { say: "Type both terms.", show: S => { S.eqLit = ["r1", "r2"] } }],
    }),
    askBoxes("x9-sub", "Take $3$ from all three parts.", S => { keys(S) }, {
      n: 2, shape: "split", typed: "7\n21", answer: 7,
      check: (_S, v) => (v[0] === 7 && v[1] === 21 ? { v: "right" } : { v: "wrong", say: "$10 - 3$ on the left, and $24 - 3$ on the right." }),
      form: S => stack("w", row([atom("a", "10"), op("r1", "<"), atom("m", "3x + 3"), op("r2", "\\le"), atom("b", "24")]), row([multiBox(S, 0), op("s1", "<"), atom("m2", "3x"), op("s2", "\\le"), multiBox(S, 1)])),
      walk: [{ say: "On the left, $10 - 3$.", show: S => { S.eqLit = ["a"] } }, { say: "On the right, $24 - 3$.", show: S => { S.eqLit = ["b"] } }],
    }),
    askBoxes("x9-div", "Now divide all three parts by $3$. Two decimal places is fine.", S => { keys(S) }, {
      n: 2, shape: "split", typed: "2.33\n7", answer: 7, boxDec: [true, false],
      check: (_S, v) => (Math.abs(v[0] - 7 / 3) < 0.011 && v[1] === 7 ? { v: "right" } : { v: "wrong", say: "$7 \\div 3$ on the left, and $21 \\div 3$ on the right." }),
      form: S => stack("w", row([atom("a", "7"), op("r1", "<"), atom("m", "3x"), op("r2", "\\le"), atom("b", "21")]), row([multiBox(S, 0), op("s1", "<"), atom("x", "x"), op("s2", "\\le"), multiBox(S, 1)])),
      walk: [{ say: "On the left, $7 \\div 3$.", tex: "7 \\div 3", show: S => { S.eqLit = ["a"] } }, { say: "On the right, $21 \\div 3$.", show: S => { S.eqLit = ["b"] } }],
    }),
  ]),
  ...inQuestion("(ii) State the number of integers, $x$, satisfying $10 < 3(x + 1) \\le 24$.", [
    tapInts("x9-ints", "The answer was $2.33 < x \\le 7$. Tap the integers in it.", S => { alone(S); NL({ a: -1, b: 9, rays: [ray(7 / 3, 7, false, true)], pts: [{ id: "h", v: 7 / 3, tex: "2.33", col: YELLOW, dot: false }] })(S); line("2.33 < x \\le 7")(S) }, {
      want: [3, 4, 5, 6, 7],
      notes: v => (v === 2 ? "$2$ is less than $2.33$, so it is outside." : v === 8 ? "$x$ is at most $7$." : "That one is outside the stretch."),
    }),
    ask("x9-count", "So how many integers are there?", S => { keys(S); NL({ a: -1, b: 9, rays: [ray(7 / 3, 7, false, true)], picks: [3, 4, 5, 6, 7] })(S) }, {
      answer: 5, form: (_S, box) => row([atom("ql", "\\text{integers}"), op("qe", "="), box]),
      slips: [{ v: "7", say: "Count the lit integers, from $3$ to $7$." }, { v: "4", say: "Count $7$ as well. It is included." }],
      walk: [{ say: "They are $3, 4, 5, 6$ and $7$.", show: S => { if (S.iline) S.iline.picks = [3, 4, 5, 6, 7] } }, { say: "Count them.", show: S => { S.eqLit = ["ql"] } }],
    }),
  ]),
]
// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how inequalities work.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "On a number line, a filled circle is included and an open circle is not.",
          "Solve an inequality like an equation, moving terms across.",
          "Dividing or multiplying by a negative number turns the sign round.",
          "With three parts, do the same to all three.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...SIGNS, ...DRAW, ...BETWEEN, ...INTS, ...SOLVE, ...NEGS, ...THREE, ...END]

const PARTS: [string, string][] = [
  ["is-more", "The signs"],
  ["dr-tap", "Drawing an inequality"],
  ["db-mean", "Between two numbers"],
  ["in-what", "Integers"],
  ["so-bal", "Solving"],
  ["ng-pts", "Dividing by a negative"],
  ["tp-rule", "Three parts"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
