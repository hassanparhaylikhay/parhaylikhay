/**
 * Changing the subject (2.5), on the number board.
 *
 * The subject is the letter on its own. A function machine shows what was
 * done to the new subject (n → ×4 → −3 → m); the student taps the last step
 * and picks what undoes it, building the undo row under it (m → +3 → ÷4 →
 * n): undo in reverse order. On paper that is moving across the =, with
 * letters now: a number multiplying moves across as a divide, a number
 * dividing as a times, a square is undone by a square root. When the
 * subject is in two places: multiply out, get its terms on one side, take it
 * out as a common factor, divide.
 *
 * Exam questions (read from the printed papers): s22_22 Q2(e) a = 3b;
 * s20_21 Q3(a) m = 4n − 3; s24_12 Q12(b) c = 4d − 9; s25_12 Q17(a)
 * 5y + 3x = 10; s21_22 Q3(c) u = (t + 4)/3; s23_22 Q2(d) y = 3x²/5;
 * w21_22 Q5(c) r = 2t/(t − 5); w25_21 Q21 w = (2a + 5)/(3a − 1).
 *
 * Colours: the new subject blue, the steps yellow, their undos pink, green
 * only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, eqHop, type ENode } from "../equation"
import { type Scene, type FBox, BLUE, PINK, YELLOW, CHALK, resetBeat, say, later, fmach } from "./scene"
import { type Beat, look, watch, room, askAlg, stack, inQuestion, qIntro, withSay, pickBeat, tapAtoms, crossBeat } from "./kit"
import { P, expandMistakes, factorMistakes } from "./poly"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const A = (id: string, tex: string, more: Parameters<typeof atom>[2] = {}) => atom(id, tex, more)
/** The new subject, in blue (touching the number before it). */
const sub = (id: string, tex: string, glue = false) => atom(id, tex, { col: BLUE, glue })
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = f; look(S, ["eq"]) }
const at = (f: () => ENode) => (S: Scene) => { keys(S); show(f)(S) }
/** Write the line the other way round (the subject first): the subject hops over. */
const swap = (id: string, text: string, from: () => ENode, to: () => ENode, subj: string[], after = 5) => watch(id, text, S => {
  keys(S); show(from)(S)
  later(S, 0.9, S2 => { S2.eqFn = to; eqHop(S2.eq, subj, 1.6, 0.2) })
}, after)

/** The machine for m = 4n − 3: n, ×4, −3, m; and its undo row as far as built. */
const VAL = (id: string, tex: string, col = CHALK): Omit<FBox, "t0"> => ({ id, tex, kind: "val", col })
const OP = (id: string, tex: string, col = YELLOW, lit = false): Omit<FBox, "t0"> => ({ id, tex, kind: "op", col, lit })
const mach = (k: number, o: { lit?: string; step?: number } = {}) => (S: Scene) => {
  const top = [VAL("n", "n", BLUE), OP("t4", "\\times 4", YELLOW, o.lit === "t4"), OP("m3", "-3", YELLOW, o.lit === "m3"), VAL("m", "m")]
  const bot = [k >= 2 ? VAL("bn", "n", BLUE) : null, k >= 2 ? OP("b4", "\\div 4", PINK) : null, k >= 1 ? OP("b3", "+3", PINK) : null, k >= 1 ? VAL("bm", "m") : null]
  fmach(S, top, bot, { step: o.step })
}
/** Tap a step in the machine. A wrong one says why. */
function tapStep(id: string, text: string, board0: (S: Scene) => void, o: { right: string; notes: Record<string, string>; then?: (S: Scene) => void; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const F = S.fmach!
      F.tap = true; F.want = [o.right]
      S.onFmTap = (S2, bid) => {
        const F2 = S2.fmach
        if (!F2?.tap) return
        if (bid !== o.right) { say(S2, o.notes[bid] ?? "Not that one.", "wrong", 4); return }
        F2.tap = false; F2.want = []
        for (const b of F2.top) b.lit = b.id === bid
        S2.got.add("tapped"); S2.flashGood = 0.6; S2.touched = "fmach"; S2.note = null
        o.then?.(S2)
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 2600,
  }
}
const DIV = (k: string) => [`$\\div ${k}$`, `$-${k}$`, `$\\times ${k}$`]
const MOVE = "Moving across does the opposite."

// ── 1. The subject ───────────────────────────────────────────────────────

const SUBJECT: Beat[] = [
  watch("su-what", "In $v = u + at$, $v$ is on its own on one side. $v$ is the subject.", S => { alone(S); S.eqFn = () => row([sub("v", "v"), op("eq", "="), A("u", "u"), op("p", "+"), A("at", "at")]); look(S, ["eq"]) }, 5.4),
  tapAtoms("su-tap", "Which letter is the subject of $A = lw$? Tap it.", S => { alone(S); S.eqFn = () => row([A("sa", "A"), op("eq", "="), A("sl", "l"), A("sw", "w", { glue: true })]) }, {
    taps: ["sa", "sl", "sw"], right: ["sa"], wrong: "The subject is the letter on its own, on one side.",
  }),
  watch("su-make", "To make $n$ the subject of $m = 4n - 3$, get $n$ on its own.", S => { alone(S); S.eqFn = () => row([A("fm", "m"), op("eq", "="), A("f4", "4"), sub("fn", "n", true), op("fs", "-"), A("f3", "3")]); look(S, ["eq"]); S.eqLit = ["fn"] }, 5.4),
]

// ── 2. Undo it, in reverse order ─────────────────────────────────────────

const F2 = {
  s0: () => row([A("fm", "m"), op("eq", "="), A("f4", "4"), sub("fn", "n", true), op("fs", "-"), A("f3", "3")]),
  s1: () => row([A("fm", "m"), op("fs", "+"), A("f3", "3"), op("eq", "="), A("f4", "4"), sub("fn", "n", true)]),
  s2: () => row([frac("ff", row([A("fm", "m"), op("fs", "+"), A("f3", "3")]), A("f4", "4")), op("eq", "="), sub("fn", "n")]),
  s3: () => row([sub("fn", "n"), op("eq", "="), frac("ff", row([A("fm", "m"), op("fs", "+"), A("f3", "3")]), A("f4", "4"))]),
}
const UNDO: Beat[] = [
  watch("fm-build", "Start with $n$. Multiply by $4$, then take away $3$. That makes $m$.", S => { alone(S); mach(0, { step: 0.7 })(S); show(F2.s0)(S) }, 6),
  tapStep("fm-last", "To get back to $n$, undo the steps. Which step was done last? Tap it.", S => { alone(S); mach(0)(S); show(F2.s0)(S) }, {
    right: "m3", notes: { t4: "$\\times 4$ was done first. Undo the last step first." },
  }),
  pickBeat("fm-undo1", "What undoes taking away $3$?", S => { alone(S); mach(0, { lit: "m3" })(S); show(F2.s0)(S) }, {
    options: ["$+3$", "$-3$", "$\\times 3$"], answer: 0,
    notes: { 1: "That takes away $3$ again. Undo it by doing the opposite.", 2: "The opposite of taking away is adding." },
    then: S => mach(1, { lit: "m3" })(S),
  }),
  pickBeat("fm-undo2", "And what undoes $\\times 4$?", S => { alone(S); mach(1, { lit: "t4" })(S); show(F2.s0)(S) }, {
    options: ["$\\div 4$", "$-4$", "$\\times 4$"], answer: 0,
    notes: { 1: "Taking away undoes adding. Multiplying is undone by dividing.", 2: "That multiplies again." },
    then: S => mach(2, { lit: "t4" })(S),
  }),
  watch("fm-read", "Undo in reverse order. Add $3$, then divide by $4$. So $n = \\frac{m + 3}{4}$.", S => { alone(S); mach(2)(S); show(F2.s3)(S) }, 6.4),
]

// ── 3. On paper ──────────────────────────────────────────────────────────

const F1 = {
  s0: () => row([A("fa", "a"), op("eq", "="), A("f3", "3"), sub("fb", "b", true)]),
  s1: () => row([frac("ff", row([A("fa", "a")]), A("f3", "3")), op("eq", "="), sub("fb", "b")]),
  s2: () => row([sub("fb", "b"), op("eq", "="), frac("ff", row([A("fa", "a")]), A("f3", "3"))]),
}
const F4 = {
  s0: () => row([A("g5", "5"), sub("gy", "y", true), op("gs", "+"), A("g3", "3x"), op("eq", "="), A("g10", "10")]),
  s1: () => row([A("g5", "5"), sub("gy", "y", true), op("eq", "="), A("g10", "10"), op("gs", "-"), A("g3", "3x")]),
  s2: () => row([sub("gy", "y"), op("eq", "="), frac("gf", row([A("g10", "10"), op("gs", "-"), A("g3", "3x")]), A("g5", "5"))]),
}
const PAPER: Beat[] = [
  watch("pp-same", "On paper, undoing is moving across the $=$, just like solving an equation.", S => { keys(S); show(F2.s0)(S) }, 5),
  ...inQuestion("(a) Rearrange $m = 4n - 3$ to make $n$ the subject.", [
    qIntro("x2-intro", at(F2.s0)),
    crossBeat("x2-a", "The last step was $-3$. Drag it over the $=$.", at(F2.s0), { ids: ["f3", "fs"], label: "-3", options: ["$+3$", "$-3$", "$\\div 3$"], answer: 0, notes: { 1: MOVE, 2: "The $3$ is taken away, so it is added." }, then: S => { S.eqFn = F2.s1 } }),
    crossBeat("x2-b", "Now the $4$ that multiplies $n$.", at(F2.s1), { ids: ["f4"], label: "4", options: DIV("4"), answer: 0, notes: { 1: "The $4$ multiplies $n$, so it divides.", 2: MOVE } , then: S => { S.eqFn = F2.s2 } }),
    swap("x2-swap", "Write it with $n$ first. $n = \\frac{m + 3}{4}$.", F2.s2, F2.s3, ["fn"]),
  ]),
  ...inQuestion("(e) Rearrange $a = 3b$ to make $b$ the subject.", [
    qIntro("x1-intro", at(F1.s0)),
    crossBeat("x1-a", "The $3$ multiplies $b$. Move it across.", at(F1.s0), { ids: ["f3"], label: "3", options: DIV("3"), answer: 0, notes: { 1: "The $3$ multiplies $b$, so it divides.", 2: MOVE }, then: S => { S.eqFn = F1.s1 } }),
    swap("x1-swap", "So $b = \\frac{a}{3}$.", F1.s1, F1.s2, ["fb"]),
  ]),
  ...inQuestion("(b) $c = 4d - 9$\nRearrange the formula to make $d$ the subject.", [
    qIntro("x3-intro", S => { keys(S); show(() => row([A("q", "c = 4d - 9")]))(S) }),
    askAlg("x3-ask", "Your turn. Make $d$ the subject. Type a fraction with brackets and $\\div$.", S => {
      keys(S)
      fmach(S, [VAL("d", "d", BLUE), OP("t4", "\\times 4"), OP("m9", "-9"), VAL("c", "c")])
    }, {
      target: "(c+9)÷4", vars: ["c"], form: "any", algOps: ["÷"],
      form2: (_S, box) => stack("w", row([A("q", "c = 4d - 9")]), row([sub("fd", "d"), op("fe", "="), box])),
      slips: [{ v: "c÷4+9", say: "Undo in reverse order. Add $9$ first, then divide." }, { v: "(c−9)÷4", say: "$-9$ is undone by adding $9$." }, { v: "c+9÷4", say: "Put $c + 9$ in brackets, so all of it is divided by $4$." }],
      walk: [
        { say: "Undo $-9$ first. That makes $c + 9$.", tex: "c + 9", show: S => { if (S.fmach) for (const b of S.fmach.top) b.lit = b.id === "m9" } },
        { say: "Then undo $\\times 4$. Type it with brackets and $\\div$.", show: S => { if (S.fmach) for (const b of S.fmach.top) b.lit = b.id === "t4" } },
      ],
    }),
  ]),
  ...inQuestion("(a) Rearrange $5y + 3x = 10$ to make $y$ the subject.", [
    qIntro("x4-intro", at(F4.s0)),
    crossBeat("x4-a", "Move the $3x$ away from $5y$.", at(F4.s0), { ids: ["g3", "gs"], label: "+3x", options: ["$-3x$", "$+3x$", "$\\div 3x$"], answer: 0, notes: { 1: MOVE, 2: "The $3x$ is added, so it is taken away." }, then: S => { S.eqFn = F4.s1 } }),
    crossBeat("x4-b", "Now the $5$ that multiplies $y$.", at(F4.s1), { ids: ["g5"], label: "5", options: DIV("5"), answer: 0, notes: { 1: "The $5$ multiplies $y$, so it divides.", 2: MOVE }, then: S => { S.eqFn = F4.s2 } }),
    watch("x4-done", "So $y = \\frac{10 - 3x}{5}$. The whole of $10 - 3x$ is divided by $5$.", at(F4.s2), 5.4),
  ]),
]

// ── 4. Fractions and roots ───────────────────────────────────────────────

const F5 = {
  s0: () => row([A("hu", "u"), op("eq", "="), frac("hf", row([sub("ht", "t"), op("hs", "+"), A("h4", "4")]), A("h3", "3"))]),
  s1: () => row([A("h3", "3"), A("hu", "u", { glue: true }), op("eq", "="), sub("ht", "t"), op("hs", "+"), A("h4", "4")]),
  s2: () => row([A("h3", "3"), A("hu", "u", { glue: true }), op("hs", "-"), A("h4", "4"), op("eq", "="), sub("ht", "t")]),
  s3: () => row([sub("ht", "t"), op("eq", "="), A("h3", "3"), A("hu", "u", { glue: true }), op("hs", "-"), A("h4", "4")]),
}
const F6 = {
  s0: () => row([A("iy", "y"), op("eq", "="), frac("if", row([A("i3", "3"), sub("ix", "x^2", true)]), A("i5", "5"))]),
  s1: () => row([A("i5", "5"), A("iy", "y", { glue: true }), op("eq", "="), A("i3", "3"), sub("ix", "x^2", true)]),
  s2: () => row([frac("ig", row([A("i5", "5"), A("iy", "y", { glue: true })]), A("i3", "3")), op("eq", "="), sub("ix", "x^2")]),
  s3: () => row([A("ir", "\\sqrt{\\frac{5y}{3}}"), op("eq", "="), sub("ix", "x")]),
  s4: () => row([sub("ix", "x"), op("eq", "="), A("ir", "\\sqrt{\\frac{5y}{3}}")]),
}
const ROOTS: Beat[] = [
  watch("fr-times", "A number that divides moves across as a times.", S => { keys(S); show(F5.s0)(S) }, 4.6),
  ...inQuestion("(c) Rearrange $u = \\frac{t + 4}{3}$ to make $t$ the subject.", [
    qIntro("x5-intro", at(F5.s0)),
    crossBeat("x5-a", "The $3$ divides everything on top. Move it across.", at(F5.s0), { ids: ["h3"], label: "3", options: ["$\\times 3$", "$\\div 3$", "$-3$"], answer: 0, notes: { 1: "The $3$ divides, so across it multiplies.", 2: MOVE }, then: S => { S.eqFn = F5.s1 } }),
    crossBeat("x5-b", "Now move the $+4$ away from $t$.", at(F5.s1), { ids: ["h4", "hs"], label: "+4", options: ["$-4$", "$+4$", "$\\div 4$"], answer: 0, notes: { 1: MOVE }, then: S => { S.eqFn = F5.s2 } }),
    swap("x5-swap", "So $t = 3u - 4$.", F5.s2, F5.s3, ["ht"]),
  ]),
  watch("sq-undo", "A square is undone by a square root.", S => { keys(S); show(() => row([A("sq", "\\sqrt{x^2} = x")]))(S) }, 4.4),
  ...inQuestion("(d) Rearrange the formula $y = \\frac{3x^2}{5}$ to make $x$ the subject.", [
    qIntro("x6-intro", at(F6.s0)),
    crossBeat("x6-a", "The $5$ divides. Move it across.", at(F6.s0), { ids: ["i5"], label: "5", options: ["$\\times 5$", "$\\div 5$", "$-5$"], answer: 0, notes: { 1: "The $5$ divides, so across it multiplies.", 2: MOVE }, then: S => { S.eqFn = F6.s1 } }),
    crossBeat("x6-b", "The $3$ multiplies $x^2$. Move it across.", at(F6.s1), { ids: ["i3"], label: "3", options: DIV("3"), answer: 0, notes: { 1: "The $3$ multiplies, so it divides.", 2: MOVE }, then: S => { S.eqFn = F6.s2 } }),
    pickBeat("x6-root", "Now $x$ is squared. How do you undo that?", at(F6.s2), {
      options: ["Square root both sides", "Halve both sides", "Square both sides"], answer: 0,
      notes: { 1: "Halving undoes doubling, not squaring.", 2: "That squares again." },
      then: S => { S.eqFn = F6.s3 },
    }),
    swap("x6-swap", "So $x$ is the square root of $5y$ over $3$.", F6.s3, F6.s4, ["ix"]),
  ]),
]

// ── 5. The subject in two places ─────────────────────────────────────────

const rt = "r{\\color{#00abfa}t}"
const F7 = {
  s0: () => row([A("jr", "r"), op("eq", "="), frac("jf", row([A("j2", "2"), sub("jt", "t", true)]), row([sub("jt2", "t"), op("js", "-"), A("j5", "5")]))]),
  s1: () => row([A("jr", "r"), A("jl", "("), sub("jt2", "t"), op("js", "-"), A("j5", "5"), A("jp", ")"), op("eq", "="), A("j2", "2"), sub("jt", "t", true)]),
  s2: () => row([A("ja", rt), op("jb", "-"), A("jc", "5r"), op("eq", "="), A("j2", "2"), sub("jt", "t", true)]),
  s3: () => row([A("ja", rt), op("eq", "="), A("j2", "2"), sub("jt", "t", true), op("jb", "+"), A("jc", "5r")]),
  s4: () => row([A("ja", rt), op("jm", "-"), A("j2", "2"), sub("jt", "t", true), op("eq", "="), A("jc", "5r")]),
  s5: () => row([sub("jt3", "t"), A("kl", "("), A("kr", "r"), op("km", "-"), A("k2", "2"), A("kp", ")"), op("eq", "="), A("jc", "5r")]),
  s6: () => row([sub("jt3", "t"), op("eq", "="), frac("kf", row([A("jc", "5r")]), row([A("kr", "r"), op("km", "-"), A("k2", "2")]))]),
}
const TWICE: Beat[] = [
  watch("st-plan", "When the subject is in two places, get both on one side, then take it out as a common factor.", S => { keys(S); show(F7.s0)(S); S.eqLit = ["jt", "jt2"] }, 6),
  ...inQuestion("(c) Rearrange the formula $r = \\frac{2t}{t - 5}$ to make $t$ the subject.", [
    qIntro("x7-intro", at(F7.s0)),
    crossBeat("x7-a", "First clear the fraction. Drag $t - 5$ over the $=$.", at(F7.s0), { ids: ["jt2", "js", "j5"], label: "t - 5", options: ["$\\times (t - 5)$", "$\\div (t - 5)$", "$-(t - 5)$"], answer: 0, notes: { 1: "$t - 5$ divides, so across it multiplies.", 2: MOVE }, then: S => { S.eqFn = F7.s1 } }),
    askAlg("x7-exp", "Multiply out the bracket.", at(F7.s1), {
      target: "rt−5r", vars: ["r", "t"], form: "expanded", mistakes: expandMistakes("r", ["t", "−5"]),
      form2: (_S, box) => stack("w", F7.s1(), row([box, op("e2", "="), A("j2b", "2t")])),
      slips: [{ v: "rt−5", say: "The $r$ multiplies the $5$ as well." }],
      walk: [{ say: "$r \\times t$, then $r \\times (-5)$.", show: S => { S.eqLit = ["jr", "jt2", "j5"] } }, { say: "Type both terms.", show: S => { S.eqLit = ["e2"] } }],
    }),
    crossBeat("x7-b", "Get the $t$ terms on the left. First move the $-5r$ across.", at(F7.s2), { ids: ["jc", "jb"], label: "-5r", options: ["$+5r$", "$-5r$", "$\\div 5r$"], answer: 0, notes: { 1: MOVE }, then: S => { S.eqFn = F7.s3 } }),
    crossBeat("x7-c", "Now bring the $2t$ over to the left.", at(F7.s3), { ids: ["j2", "jt"], label: "2t", options: ["$-2t$", "$+2t$", "$\\div 2t$"], answer: 0, notes: { 1: MOVE }, then: S => { S.eqFn = F7.s4 } }),
    askAlg("x7-fac", "Both terms on the left have $t$. Take it out as a common factor.", at(F7.s4), {
      target: "t(r−2)", vars: ["r", "t"], form: "factorised", mistakes: factorMistakes("t", ["r", "−2"]),
      form2: (_S, box) => stack("w", F7.s4(), row([box, op("e2", "="), A("jc2", "5r")])),
      walk: [{ say: "$rt$ is $t \\times r$, and $2t$ is $t \\times 2$.", show: S => { S.eqLit = ["ja", "jt"] } }, { say: "So $t$ times a bracket.", show: S => { S.eqLit = ["e2"] } }],
    }),
    crossBeat("x7-d", "Last, $(r - 2)$ multiplies $t$. Move it across.", at(F7.s5), { ids: ["kl", "kr", "km", "k2", "kp"], label: "(r - 2)", options: ["$\\div (r - 2)$", "$\\times (r - 2)$", "$-(r - 2)$"], answer: 0, notes: { 1: "It multiplies $t$, so it divides.", 2: MOVE }, then: S => { S.eqFn = F7.s6 } }),
    watch("x7-done", "So $t = \\frac{5r}{r - 2}$.", at(F7.s6), 4.6),
  ]),
  ...inQuestion("Rearrange the formula to make $a$ the subject.\n$w = \\frac{2a + 5}{3a - 1}$", [
    qIntro("x8-intro", S => { keys(S); show(() => row([A("q", "w = \\dfrac{2a + 5}{3a - 1}")]))(S) }),
    askAlg("x8-mul", "Times both sides by $3a - 1$, and multiply out the left side.", S => { keys(S) }, {
      target: "3aw−w", vars: ["a", "w"], form: "expanded", mistakes: expandMistakes("w", ["3a", "−1"]),
      form2: (_S, box) => stack("w", row([A("q", "w = \\dfrac{2a + 5}{3a - 1}")]), row([box, op("e2", "="), A("r", "2a + 5")])),
      slips: [{ v: "3aw−1", say: "The $w$ multiplies the $-1$ as well." }],
      walk: [{ say: "It is $w(3a - 1)$.", tex: "w(3a - 1)", show: S => { S.eqLit = ["q"] } }, { say: "Multiply $w$ by each term.", show: S => { S.eqLit = ["e2"] } }],
    }),
    askAlg("x8-col", "Get the $a$ terms on the left and the rest on the right. What is the left side now?", S => { keys(S) }, {
      target: "3aw−2a", vars: ["a", "w"], form: "simplified", mistakes: [{ p: P("3aw+2a"), say: "$2a$ moves across to the left, so it becomes $-2a$." }, { p: P("3aw−w"), say: "Bring the $2a$ over to the left, with the $3aw$." }],
      form2: (_S, box) => stack("w", row([A("q", "3aw - w = 2a + 5")]), row([box, op("e2", "="), A("r", "w + 5")])),
      slips: [{ v: "3aw+2a", say: "$2a$ moves across, so it becomes $-2a$." }],
      walk: [{ say: "The $a$ terms are $3aw$ and $2a$.", show: S => { S.eqLit = ["q"] } }, { say: "Move $2a$ across, and $-w$ the other way.", show: S => { S.eqLit = ["r"] } }],
    }),
    askAlg("x8-fac", "Take out $a$ as a common factor.", S => { keys(S) }, {
      target: "a(3w−2)", vars: ["a", "w"], form: "factorised", mistakes: factorMistakes("a", ["3w", "−2"]),
      form2: (_S, box) => stack("w", row([A("q", "3aw - 2a = w + 5")]), row([box, op("e2", "="), A("r", "w + 5")])),
      walk: [{ say: "Both terms have $a$.", show: S => { S.eqLit = ["q"] } }, { say: "So $a$ times a bracket.", show: S => { S.eqLit = ["e2"] } }],
    }),
    askAlg("x8-ans", "So what is $a$? Use $\\div$ and brackets.", S => { keys(S) }, {
      target: "(w+5)÷(3w−2)", vars: ["w"], form: "any", algOps: ["÷"],
      form2: (_S, box) => stack("w", row([A("q", "a(3w - 2) = w + 5")]), row([sub("fa", "a"), op("e2", "="), box])),
      slips: [{ v: "w+5÷(3w−2)", say: "Put $w + 5$ in brackets, so all of it is divided." }, { v: "(w+5)÷3w−2", say: "Put $3w - 2$ in brackets too." }],
      walk: [{ say: "$(3w - 2)$ multiplies $a$, so it divides.", show: S => { S.eqLit = ["q"] } }, { say: "Type the top in brackets, $\\div$, then the bottom in brackets.", show: S => { S.eqLit = ["fa"] } }],
    }),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to change the subject.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "The subject is the letter on its own.",
          "Undo what was done to it, in reverse order, moving terms across.",
          "A number that divides moves across as a times. A square is undone by a square root.",
          "With the subject in two places, multiply out, get its terms together, factorise, then divide.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...SUBJECT, ...UNDO, ...PAPER, ...ROOTS, ...TWICE, ...END]

const PARTS: [string, string][] = [
  ["su-what", "The subject"],
  ["fm-build", "Undo it"],
  ["pp-same", "On paper"],
  ["fr-times", "Fractions and roots"],
  ["st-plan", "The subject twice"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
