/**
 * Recurring decimals to fractions (1.4). 0.4̇ has no last digit to count,
 * so call it x. A copy of it slides one place left (10x); after the point
 * the 4s line up, and taking x away strikes them all out, leaving 4. Ten
 * x take away one x is 9x, so 9x = 4, and the 9 moves across: x = 4/9
 * (checked by 4 ÷ 9). The student does 0.7̇. For 0.2̇7̇ one place does not
 * line them up (a 2 over a 7); two places do (100x), and 27/99 goes down to
 * 3/11. Then the shortcut, found from those: one repeating digit goes over
 * 9 (0.2̇ = 2/9, every digit in turn), two go over 99 (0.1̇4̇ = 14/99), with
 * 0.6̇ and 0.3̇6̇ in their lowest terms. Last, the exam question w25_11 Q18:
 * 0.14̇, where the 1 does not repeat, so no shortcut: slid until the 4s
 * first line up, 9x = 1.3, then × 10 top and bottom: 13/90.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, eqSlow, type ENode } from "../equation"
import { type Scene, CHALK, PINK, digitsOf, table, fbar, resetBeat, say, later, placeCol } from "./scene"
import { type Beat, look, watch, numRow, stack, ask, askFrac } from "./kit"
import { divShown, runDiv } from "./divsum"
import { type RecQ, type RecOpts, X, recBoard, recText, strikeAll, liftCopy, tagOf } from "./rec"
import { startCross, crossDone } from "./cross"

// ── helpers ──────────────────────────────────────────────────────────────

const fr = (id: string, top: string, bot: string, col = CHALK, o: { pulse?: boolean } = {}): ENode => frac(id, atom(`${id}t`, top, { col, pulse: o.pulse }), atom(`${id}b`, bot, { col, pulse: o.pulse }), col)
const eqOp = (id = "eq") => op(id, "=")
const xAtom = (id = "x") => atom(id, X)
/** `n` x written together: 9x. */
const nx = (n: string, id = "n9") => row([atom(id, n), xAtom()], 0.02)

const Q4: RecQ = { whole: "0", pre: "", rep: "4" }
const Q7: RecQ = { whole: "0", pre: "", rep: "7" }
const Q27: RecQ = { whole: "0", pre: "", rep: "27" }
const Q14: RecQ = { whole: "0", pre: "1", rep: "4" }
const Q36: RecQ = { whole: "0", pre: "", rep: "36" }

/** x written as a recurring decimal: x = 0.4444… */
const xIs = (q: RecQ) => row([xAtom(), eqOp(), numRow("z", recText(q, 0, 5), { more: true })])

/**
 * Drag the copy (the top row) left a column at a time until it has gone
 * `want` places. It lifts off x first when it starts where x is (`lift`).
 */
function slideBeat(id: string, text: string, q: RecQ, o: { want: number; from?: number; max?: number; lift?: boolean; tagCopy?: boolean; links?: boolean; rightNote: string; sooner?: boolean }): Beat {
  const from = o.from ?? 0
  const opts = (shift: number): RecOpts => ({ copy: shift, tags: true, links: !!o.links && shift >= 1 })
  const board = (S: Scene, shift: number) => {
    recBoard(S, q, opts(shift))
    // the copy says what it is only once that has been shown
    if (!o.tagCopy && S.table?.tags) delete S.table.tags.b
  }
  const arm = (S: Scene, shift: number) => { if (S.table) S.table.slide = { rows: ["b"], min: 0, max: o.max ?? 3, shift } }
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      if (o.lift) {
        liftCopy(S, q, { tags: true, copy: 0 }, 0.7)
        later(S, 0.75, S2 => { board(S2, from); arm(S2, from) })
      } else { board(S, from); arm(S, from) }
      S.onSlide = (S2, shift, ended) => {
        if (S2.got.has("done")) return
        board(S2, shift)
        arm(S2, shift)
        if (!ended) return
        if (shift === o.want) {
          S2.got.add("done")
          if (S2.table) S2.table.slide = null
          S2.touched = "table"
          S2.flashGood = 1
          say(S2, o.rightNote, "calm", 600)
          return
        }
        if (shift === from) return
        if (shift > o.want) say(S2, o.sooner ? "They lined up one place sooner. Bring it back." : shift - o.want === 1 ? "That's one place too far. Bring it back one." : "That's too far. Bring it back.", "wrong", 3.8)
        else say(S2, "Keep going.", "calm", 2.4)
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: 2400,
  }
}

/** Ten x tiles in a row (the last `gone` of them taken away). */
function tiles(S: Scene, n = 10): ENode {
  const gone = S.vals.gone ?? 0
  const items: ENode[] = []
  for (let i = 0; i < n - gone; i++) items.push(atom(`tile${i}`, X, { pulse: !!S.vals.tp }))
  return row(items, 0.35)
}

/** What is 10x − x (or 100x − x)? The tags on the table breathe; the answer row gets its tag when right. */
function lotsBeat(id: string, text: string, q: RecQ, o: { shift: number; diff: string; walkTiles?: boolean }): Beat {
  const big = 10 ** o.shift
  const base: RecOpts = { copy: o.shift, tags: true, links: true, minus: true, diff: o.diff, struck: Infinity }
  return ask(id, text, S => {
    resetBeat(S)
    recBoard(S, q, { ...base, tagPulse: ["b", "a"] })
  }, {
    answer: big - 1,
    form: (_S, box) => row([nx(String(big), "lb"), op("m", "-"), atom("lx", X), eqOp(), box, atom("bx", X)]),
    above: o.walkTiles ? S => tiles(S) : undefined,
    slips: [
      { v: big, say: "We took one $x$ away." },
      { v: big + 1, say: "Take away, don't add." },
      ...(big === 100 ? [{ v: 90, say: "$100 - 1$ is $99$." }] : []),
    ],
    then: S => recBoard(S, q, { ...base, ansTag: `${big - 1}${X}`, tagPulse: ["ans"] }),
    walk: o.walkTiles
      ? [
          { say: "$10x$ is $10$ lots of $x$.", show: S => { S.vals.tp = 1 } },
          { say: "Take $1$ lot of $x$ away. Count what is left.", show: S => { S.vals.tp = 1; S.vals.gone = 1 } },
        ]
      : [
          { say: `$${big}${X}$ is $${big}$ lots of $x$.`, show: S => { if (S.table) S.table.tagPulse = ["b"] } },
          { say: "Take $1$ lot of $x$ away.", tex: `${big} - 1`, show: S => { if (S.table) S.table.tagPulse = ["a"] } },
        ],
  })
}

/** Take x from its copy: what is left? Once right, the matching columns are struck out. */
function subBeat(id: string, text: string, q: RecQ, o: { shift: number; diff: string; top: string; bot: string; slips?: { v: number; say: string }[] }): Beat {
  const base: RecOpts = { copy: o.shift, tags: true, links: true, minus: true }
  return ask(id, text, S => {
    resetBeat(S)
    recBoard(S, q, base)
  }, {
    answer: Number(o.diff),
    form: (_S, box) => row([numRow("p", o.top, { more: true }), op("m", "-"), numRow("q", o.bot, { more: true }), eqOp(), box]),
    slips: o.slips,
    then: S => { recBoard(S, q, { ...base, diff: o.diff }); strikeAll(S, q, { ...base, diff: o.diff }, 2.4, 0.4) },
    walk: [
      { say: "After the point, the repeating digits line up: each one sits over the same digit.", show: S => recBoard(S, q, { ...base, links: "pulse" }) },
      { say: "They take each other away to $0$, for ever. Look at what is in front of them.", show: S => strikeAll(S, q, base, 2.2, 0.3) },
    ],
  })
}

/** Move the number in front of x across the =. */
function crossBeat(id: string, text: string, q: RecQ, o: { shift: number; diff: string; n: string; right: string }): Beat {
  const n = o.n
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      recBoard(S, q, { copy: o.shift, tags: true, links: true, minus: true, diff: o.diff, struck: Infinity, ansTag: `${n}${X}` })
      startCross(S, {
        ids: ["n9"], label: n,
        options: [`$\\div ${n}$`, `$-\\,${n}$`, `$\\times ${n}$`], answer: 0,
        notes: {
          1: `$-\\,${n}$ would undo $+\\,${n}$. Here the $${n}$ is multiplying $x$.`,
          2: `Moving across does the opposite. The $${n}$ is multiplying, so it divides.`,
        },
        before: st => row([row([atom("n9", n, { grab: st.grab.has("n9") || undefined, pulse: st.pulse.has("n9") || undefined }), xAtom()], 0.02), eqOp(), atom("r", o.right)]),
        after: () => row([xAtom(), eqOp(), frac("f", atom("r", o.right), atom("n9", n))]),
        landed: `So $x = \\frac{${o.right}}{${n}}$.`,
      })
      look(S, ["eq", "chips"])
    },
    done: crossDone,
    advanceAfter: 2000,
  }
}

/** A number whose digits all repeat from just after the point: 0.2̇7̇ is pure("27"). */
const pure = (rep: string): RecQ => ({ whole: "0", pre: "", rep })
const nines = (rep: string) => "9".repeat(rep.length)

/**
 * The shortcut written out: 0.2̇7̇ = 27/99, each repeating digit in its own
 * colour in both places. The pieces that change are keyed by the digits, so
 * a new number fades in where the old one fades out.
 */
function shortLine(rep: string, id = "s", o: { pulse?: boolean } = {}): ENode {
  const ds = rep.split("")
  const digs = (pre: string, dot: boolean) => ds.map((c, i) => atom(`${id}${pre}${rep}-${i}`, dot && (i === 0 || i === ds.length - 1) ? `\\dot{${c}}` : c, { col: placeCol(i + 1), pulse: o.pulse }))
  return row([
    row([atom(`${id}0`, "0"), atom(`${id}pt`, "."), ...digs("d", true)], 0.02),
    eqOp(`${id}e`),
    frac(`${id}f`, row(digs("t", false), 0.02), atom(`${id}b${ds.length}`, nines(rep))),
  ])
}

/** The worked board for one number after another (x, its copy, the take-away), with the shortcut line under it. */
function cycle(S: Scene, reps: string[], shift: number, per = 1.15) {
  const draw = (S2: Scene, r: string) => recBoard(S2, pure(r), { copy: shift, tags: true, links: true, minus: true, diff: r, struck: Infinity, ansTag: `${nines(r)}${X}` })
  S.vals.ci = 0
  draw(S, reps[0])
  reps.forEach((r, k) => { if (k) later(S, per * k, S2 => { S2.vals.ci = k; draw(S2, r) }) })
  S.eqFn = S2 => shortLine(reps[S2.vals.ci ?? 0])
  look(S, ["eq"])
}

/** Watch the division that checks the answer run on by itself. */
function checkBeat(id: string, text: string, num: string, d: number, eq: () => ENode): Beat {
  return watch(id, text, S => {
    const dv = divShown(S, num, d, -1, { fade: true })
    dv.ans = {}
    dv.rem = {}
    runDiv(S, 0, 6, { per: 0.55, wait: 0.9, then: S2 => { if (S2.table) S2.table.dots = ["a", "ans"] } })
    S.eqFn = eq
    look(S, ["eq"])
  }, 5.6)
}

// ── the beats ────────────────────────────────────────────────────────────

const BEATS_LIST: Beat[] = [
  // ── 1. One repeating digit ──
  watch("r-start", "Let's turn $0.\\dot{4}$ into a fraction.", S => {
    resetBeat(S)
    recBoard(S, Q4)
    S.eqFn = () => row([numRow("n", "0.4", { dots: [1] }), eqOp(), numRow("z", "0.44444", { more: true })])
    look(S, ["eq"])
  }),
  watch("r-before", "Before, we counted the digits after the point.", S => {
    resetBeat(S)
    table(S, [0, 1, 2, 3], [{ id: "a", digits: digitsOf("0.347") }], { pulse: ["a:1", "a:2", "a:3"] })
    S.eqFn = () => row([numRow("n", "0.347"), eqOp(), fr("f", "347", "1000")])
    look(S, ["eq"])
  }),
  watch("r-never", "Here they never end, so that can't work.", S => {
    resetBeat(S)
    recBoard(S, Q4, { pulseFrom: 1 })
    S.eqFn = () => row([numRow("z", "0.44444", { more: true }), eqOp(), frac("f", atom("ft", "?", { col: PINK }), atom("fb", "?", { col: PINK }))])
    look(S, ["eq"])
  }),
  watch("r-x", "Let's call this number $x$.", S => {
    resetBeat(S)
    recBoard(S, Q4, { tags: true, tagPulse: ["a"] })
    S.eqFn = () => xIs(Q4)
    look(S, ["eq"])
  }),
  slideBeat("r-slide4", "Drag a copy one place to the left.", Q4, { want: 1, max: 3, lift: true, rightNote: "Every digit moved one place to the left." }),
  watch("r-10x", "One place left makes it $10$ times bigger. This is $10x$.", S => {
    resetBeat(S)
    recBoard(S, Q4, { copy: 1, tags: true, tagPulse: ["b"] })
    S.eqFn = () => row([nx("10", "t10"), eqOp(), numRow("z", recText(Q4, 1, 5), { more: true })])
    look(S, ["eq"])
  }, 2.6),
  watch("r-look", "Look at the digits after the point.", S => {
    resetBeat(S)
    recBoard(S, Q4, { copy: 1, tags: true, links: "pulse" })
    later(S, 1.6, S2 => say(S2, "Every $4$ sits over a $4$.", "calm", 600))
  }, 2.8),
  subBeat("r-sub4", "What is $4.444\\ldots - 0.444\\ldots$?", Q4, {
    shift: 1, diff: "4", top: "4.444", bot: "0.444",
    slips: [{ v: 8, say: "Take away, don't add." }, { v: 0, say: "The $4$ in front of the point has nothing under it." }, { v: 4.4, say: "After the point, every $4$ takes away a $4$." }],
  }),
  watch("r-gone4", "The $4$s take each other away, for ever. Only $4$ is left.", S => {
    resetBeat(S)
    const o: RecOpts = { copy: 1, tags: true, links: true, minus: true, diff: "4" }
    recBoard(S, Q4, o)
    strikeAll(S, Q4, o, 2.6, 0.6)
    S.eqFn = () => row([numRow("p", "4.444", { more: true }), op("m", "-"), numRow("q", "0.444", { more: true }), eqOp(), atom("r", "4")])
    look(S, ["eq"])
  }, 3.6),
  lotsBeat("r-9x", "What is $10x - x$?", Q4, { shift: 1, diff: "4", walkTiles: true }),
  watch("r-9x4", "So $9x = 4$.", S => {
    resetBeat(S)
    recBoard(S, Q4, { copy: 1, tags: true, links: true, minus: true, diff: "4", struck: Infinity, ansTag: `9${X}`, tagPulse: ["ans"] })
    S.eqFn = () => row([nx("9"), eqOp(), atom("r", "4")])
    look(S, ["eq"])
  }),
  watch("r-move4", "$9$ is multiplying $x$. Move it across and it divides.", S => {
    resetBeat(S)
    recBoard(S, Q4, { copy: 1, tags: true, links: true, minus: true, diff: "4", struck: Infinity, ansTag: `9${X}` })
    S.vals.m = 0
    later(S, 1.2, S2 => { S2.vals.m = 1; eqSlow(S2.eq, 1.4) })
    S.eqFn = S2 => (S2.vals.m ? row([xAtom(), eqOp(), frac("f", atom("r", "4"), atom("n9", "9"))]) : row([nx("9"), eqOp(), atom("r", "4")]))
    look(S, ["eq"])
  }, 3.2),
  checkBeat("r-check4", "So $0.\\dot{4} = \\frac{4}{9}$. Let's check: $4 \\div 9$.", "4.000000", 9, () => row([numRow("n", "0.4", { dots: [1] }), eqOp(), fr("f", "4", "9")])),
  slideBeat("r-slide7", "Now try $0.\\dot{7}$. Drag a copy one place to the left.", Q7, { want: 1, max: 3, lift: true, tagCopy: true, links: true, rightNote: "The $7$s line up." }),
  subBeat("r-sub7", "What is $7.777\\ldots - 0.777\\ldots$?", Q7, {
    shift: 1, diff: "7", top: "7.777", bot: "0.777",
    slips: [{ v: 14, say: "Take away, don't add." }, { v: 0, say: "The $7$ in front of the point has nothing under it." }, { v: 7.7, say: "After the point, every $7$ takes away a $7$." }],
  }),
  crossBeat("r-cross7", "$9x = 7$. Move the $9$ across. What does it become?", Q7, { shift: 1, diff: "7", n: "9", right: "7" }),
  askFrac("r-frac7", "So what is $0.\\dot{7}$ as a fraction?", S => {
    resetBeat(S)
    recBoard(S, Q7, { copy: 1, tags: true, links: true, minus: true, diff: "7", struck: Infinity, ansTag: `9${X}` })
  }, {
    answer: 7 / 9, lead: "0.\\dot{7}", typed: "7\n9",
    slips: [
      { v: "9/7", say: "That's upside down. $x$ is $7$ divided by $9$." },
      { v: "7/10", say: "That's $0.7$, which stops." },
    ],
    walk: [
      { say: "We found $9x = 7$.", tex: `9${X} = 7`, show: S => { if (S.table) S.table.tagPulse = ["ans"] } },
      { say: "Move the $9$ across. It divides the $7$.", tex: `${X} = \\frac{7}{?}`, show: S => { if (S.table) S.table.tagPulse = ["ans"] } },
    ],
  }),

  // ── 2. Two repeating digits ──
  watch("r-27", "Now let's try $0.\\dot{2}\\dot{7}$, which is $0.272727\\ldots$", S => {
    resetBeat(S)
    recBoard(S, Q27, { tags: true })
    S.eqFn = () => xIs(Q27)
    look(S, ["eq"])
  }),
  slideBeat("r-slide27a", "Drag a copy one place to the left.", Q27, { want: 1, max: 3, lift: true, tagCopy: true, links: true, rightNote: "That's one place." }),
  watch("r-27-no", "They don't line up. A $2$ sits over a $7$.", S => {
    resetBeat(S)
    recBoard(S, Q27, { copy: 1, tags: true, links: "pulse" })
  }),
  slideBeat("r-slide27b", "Drag it one more place.", Q27, { want: 2, from: 1, max: 3, tagCopy: true, links: true, rightNote: "Now every digit sits over the same digit." }),
  watch("r-27-yes", "Now they line up. Two places left is $100$ times bigger, so this is $100x$.", S => {
    resetBeat(S)
    recBoard(S, Q27, { copy: 2, tags: true, links: true, tagPulse: ["b"] })
    S.eqFn = () => row([nx("100", "t100"), eqOp(), numRow("z", recText(Q27, 2, 4), { more: true })])
    look(S, ["eq"])
  }, 3),
  subBeat("r-sub27", "What is $27.2727\\ldots - 0.2727\\ldots$?", Q27, {
    shift: 2, diff: "27", top: "27.2727", bot: "0.2727",
    slips: [{ v: 27.27, say: "After the point, every digit takes away the same digit." }, { v: 2.7, say: "In front of the point is $27$." }, { v: 0, say: "The $27$ in front of the point has nothing under it." }],
  }),
  lotsBeat("r-99x", "What is $100x - x$?", Q27, { shift: 2, diff: "27" }),
  crossBeat("r-cross27", "Move the $99$ across. What does it become?", Q27, { shift: 2, diff: "27", n: "99", right: "27" }),
  askFrac("r-low27", "Put $\\frac{27}{99}$ in its lowest terms.", S => {
    resetBeat(S)
    fbar(S, 99, 99, 27)
  }, {
    answer: 27 / 99, lead: "", typed: "3\n11", lowest: true,
    leadNode: () => fr("lf", "27", "99"),
    slips: [
      { v: "9/33", say: "Smaller still. $3$ goes into both $9$ and $33$." },
      { v: "27/99", say: "That's the right size, but not in its lowest terms yet. What goes into both $27$ and $99$?" },
    ],
    walk: [
      { say: "$27$ and $99$ are both in the $9$ times table.", tex: "\\frac{27 \\div 9}{99 \\div 9}", show: S => { if (S.fbar) S.fbar.pulse = true } },
      { say: "Divide the top and the bottom by $9$.", show: S => { if (S.fbar) S.fbar.pulse = true } },
    ],
  }),
  checkBeat("r-check27", "So $0.\\dot{2}\\dot{7} = \\frac{3}{11}$. Let's check: $3 \\div 11$.", "3.000000", 11, () => row([numRow("n", "0.27", { dots: [1, 2] }), eqOp(), fr("f", "3", "11")])),
  watch("r-rule", "One repeating digit, one place. Two repeating digits, two places.", S => {
    resetBeat(S)
    recBoard(S, Q27, { copy: 2, tags: true, links: true })
    S.eqFn = () => stack("ru", row([numRow("a", "0.4", { dots: [1] }), op("ar", "\\to"), atom("ax", tagOf(1))]), row([numRow("b", "0.27", { dots: [1, 2] }), op("br", "\\to"), atom("bx", tagOf(2))]))
    look(S, ["eq"])
  }, 2.8),

  // ── 3. A shortcut ──
  watch("s-look", "Look at the two we found with one repeating digit.", S => {
    resetBeat(S)
    recBoard(S, Q7, { copy: 1, tags: true, links: true, minus: true, diff: "7", struck: Infinity, ansTag: `9${X}` })
    S.eqFn = () => stack("sk", shortLine("4", "a", { pulse: true }), shortLine("7", "b", { pulse: true }))
    look(S, ["eq"])
  }, 2.6),
  askFrac("s-2", "What do you think $0.\\dot{2}$ is as a fraction?", S => {
    resetBeat(S)
    recBoard(S, pure("2"), { tags: true })
  }, {
    answer: 2 / 9, lead: "0.\\dot{2}", typed: "2\n9",
    // side by side, so the working stays short on a short screen
    above: S => row([shortLine("4", "a", { pulse: !!S.vals.wa }), shortLine("7", "b")], 1.4),
    slips: [
      { v: "2/10", say: "That's $0.2$, which stops." },
      { v: "9/2", say: "That's upside down." },
    ],
    walk: [
      { say: "In $0.\\dot{4}$ the $4$ repeats, and $4$ went on top of $9$.", tex: "0.\\dot{4} = \\frac{4}{9}", show: S => { S.vals.wa = 1 } },
      { say: "In $0.\\dot{2}$ the $2$ repeats.", tex: "0.\\dot{2} = \\frac{?}{9}", show: S => { S.vals.wa = 0; recBoard(S, pure("2"), { tags: true, pulseFrom: 1 }) } },
    ],
  }),
  watch("s-all", "When one digit repeats, the fraction is that digit over $9$.", S => {
    resetBeat(S)
    cycle(S, ["1", "2", "3", "4", "5", "6", "7", "8"], 1)
  }, 4),
  askFrac("s-6", "Write $0.\\dot{6}$ as a fraction in its lowest terms.", S => {
    resetBeat(S)
    recBoard(S, pure("6"), { tags: true })
  }, {
    answer: 6 / 9, lead: "0.\\dot{6}", typed: "2\n3", lowest: true,
    slips: [
      { v: "6/10", say: "That's $0.6$, which stops." },
      { v: "3/5", say: "That's $0.6$, which stops. $0.\\dot{6}$ goes over $9$." },
    ],
    walk: [
      { say: "One digit repeats, so it goes over $9$.", tex: "0.\\dot{6} = \\frac{6}{9}", show: S => recBoard(S, pure("6"), { tags: true, pulseFrom: 1 }) },
      { say: "$6$ and $9$ are both in the $3$ times table. Divide the top and the bottom by $3$.", tex: "\\frac{6 \\div 3}{9 \\div 3}", show: S => { fbar(S, 9, 9, 6, { pulse: true }); later(S, 1.1, S2 => fbar(S2, 9, 3, 2, { pulse: true })) } },
    ],
  }),
  watch("s-look2", "With two repeating digits, we found $0.\\dot{2}\\dot{7} = \\frac{27}{99}$.", S => {
    resetBeat(S)
    recBoard(S, Q27, { copy: 2, tags: true, links: true, minus: true, diff: "27", struck: Infinity, ansTag: `99${X}` })
    S.eqFn = () => shortLine("27", "c", { pulse: true })
    look(S, ["eq"])
  }, 2.6),
  askFrac("s-14", "What do you think $0.\\dot{1}\\dot{4}$ is as a fraction?", S => {
    resetBeat(S)
    recBoard(S, pure("14"), { tags: true })
  }, {
    answer: 14 / 99, lead: "0.\\dot{1}\\dot{4}", typed: "14\n99",
    above: S => shortLine("27", "c", { pulse: !!S.vals.wa }),
    slips: [
      { v: "14/100", say: "That's $0.14$, which stops." },
      { v: "14/9", say: "Two digits repeat, so it goes over $99$." },
      { v: "99/14", say: "That's upside down." },
    ],
    walk: [
      { say: "In $0.\\dot{2}\\dot{7}$ the $27$ repeats, and $27$ went on top of $99$.", tex: "0.\\dot{2}\\dot{7} = \\frac{27}{99}", show: S => { S.vals.wa = 1 } },
      { say: "In $0.\\dot{1}\\dot{4}$ the $14$ repeats.", tex: "0.\\dot{1}\\dot{4} = \\frac{?}{99}", show: S => { S.vals.wa = 0; recBoard(S, pure("14"), { tags: true, pulseFrom: 1 }) } },
    ],
  }),
  watch("s-all2", "When two digits repeat, the fraction is those two digits over $99$.", S => {
    resetBeat(S)
    cycle(S, ["14", "67", "43", "65", "23", "17"], 2)
  }, 4),
  askFrac("r-36", "Write $0.\\dot{3}\\dot{6}$ as a fraction in its lowest terms.", S => {
    resetBeat(S)
    recBoard(S, Q36, { tags: true })
  }, {
    answer: 36 / 99, lead: "0.\\dot{3}\\dot{6}", typed: "4\n11", lowest: true,
    slips: [
      { v: "36/99", say: "That's the right size, but not in its lowest terms yet. What goes into both $36$ and $99$?" },
      { v: "12/33", say: "Smaller still. $3$ goes into both $12$ and $33$." },
      { v: "36/100", say: "That's $0.36$, which stops." },
    ],
    walk: [
      { say: "Two digits repeat, so they go over $99$.", tex: "0.\\dot{3}\\dot{6} = \\frac{36}{99}", show: S => recBoard(S, Q36, { tags: true, pulseFrom: 1 }) },
      { say: "$36$ and $99$ are both in the $9$ times table. Divide the top and the bottom by $9$.", tex: "\\frac{36 \\div 9}{99 \\div 9}", show: S => { fbar(S, 99, 99, 36, { pulse: true }); later(S, 1.1, S2 => fbar(S2, 99, 11, 4, { pulse: true })) } },
    ],
  }),

  // ── 4. When the repeat starts later ──
  watch("w25-q18", "Write $0.1\\dot{4}$ as a fraction.", S => {
    resetBeat(S)
    recBoard(S, Q14, { tags: true })
    S.eqFn = () => xIs(Q14)
    look(S, ["eq"])
  }),
  watch("r-not", "Here the $1$ does not repeat, so the shortcut doesn't work.", S => {
    resetBeat(S)
    const T = recBoard(S, Q14, { tags: true })
    T.pulse = ["a:1"]
    S.eqFn = () => row([numRow("n", "0.14", { dots: [2], pulse: k => k === 1 }), eqOp(), frac("f", atom("ft", "?", { col: PINK }), atom("fb", "?", { col: PINK }))])
    look(S, ["eq"])
  }, 2.6),
  slideBeat("r-slide14", "Only the $4$ repeats. Drag a copy left until the $4$s first line up.", Q14, { want: 1, max: 3, lift: true, tagCopy: true, links: true, sooner: true, rightNote: "The $4$s line up." }),
  subBeat("r-sub14", "Now take them away. What is left?", Q14, {
    shift: 1, diff: "1.3", top: "1.4444", bot: "0.1444",
    slips: [{ v: 1.4, say: "In the tenths it is $4 - 1$." }, { v: 13, say: "Keep the point lined up: it is $1$ and $3$ tenths." }, { v: 0.3, say: "The $1$ in front of the point stays." }, { v: 1.5, say: "Take away, don't add." }],
  }),
  lotsBeat("r-9x14", "What is $10x - x$?", Q14, { shift: 1, diff: "1.3" }),
  crossBeat("r-cross14", "Move the $9$ across. What does it become?", Q14, { shift: 1, diff: "1.3", n: "9", right: "1.3" }),
  askFrac("r-x10", "We want whole numbers. Multiply the top and the bottom by $10$.", S => {
    resetBeat(S)
    recBoard(S, Q14, { copy: 1, tags: true, links: true, minus: true, diff: "1.3", struck: Infinity, ansTag: `9${X}` })
  }, {
    answer: 13 / 90, lead: "", typed: "13\n90", lowest: true,
    leadNode: () => row([xAtom("lx"), op("le", "="), fr("lf", "1.3", "9")]),
    slips: [
      { v: "13/9", say: "Multiply the bottom by $10$ too, so the fraction stays the same." },
      { v: "130/90", say: "$1.3 \\times 10$ is $13$." },
      { v: "13/900", say: "$9 \\times 10$ is $90$." },
    ],
    walk: [
      { say: "Times $10$ moves the digits of $1.3$ one place to the left.", tex: "1.3 \\times 10", show: S => { if (S.table) S.table.tagPulse = ["ans"] } },
      { say: "Do the same to the bottom, so the fraction stays the same.", tex: "9 \\times 10", show: S => { if (S.table) S.table.tagPulse = ["ans"] } },
    ],
  }),
  watch("r-done14", "No number goes into both $13$ and $90$. So $0.1\\dot{4} = \\frac{13}{90}$.", S => {
    resetBeat(S)
    recBoard(S, Q14, { copy: 1, tags: true, links: true, minus: true, diff: "1.3", struck: Infinity, ansTag: `9${X}` })
    S.eqFn = () => row([numRow("n", "0.14", { dots: [2] }), eqOp(), fr("f", "13", "90")])
    look(S, ["eq"])
  }, 2.8),
  // ── the end ──
  watch("r-sum", "When every digit after the point repeats, use the shortcut.", S => {
    resetBeat(S)
    recBoard(S, pure("65"), { copy: 2, tags: true, links: true, minus: true, diff: "65", struck: Infinity, ansTag: `99${X}` })
    S.eqFn = () => stack("sk", shortLine("5", "a"), shortLine("65", "b"))
    look(S, ["eq"])
  }, 2.6),
  {
    id: "end", say: "When the repeat starts later, slide a copy and take away.",
    enter: S => {
      resetBeat(S)
      recBoard(S, Q14, { copy: 1, tags: true, links: true, minus: true, diff: "1.3", struck: Infinity, ansTag: `9${X}` })
      S.eqFn = () => row([numRow("n", "0.14", { dots: [2] }), eqOp(), fr("f", "13", "90")])
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const PARTS: [string, string][] = [
  ["r-start", "One repeating digit"],
  ["r-27", "Two repeating digits"],
  ["s-look", "A shortcut"],
  ["w25-q18", "When the repeat starts later"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = BEATS_LIST
