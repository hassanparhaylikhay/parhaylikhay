/**
 * Fractions and decimals (1.4). Lowest terms: 0.45 is 45 small squares, and
 * the square cut into 20 groups of 5 shows the same amount as 9 of 20
 * (s21_12 Q1(a)); a bar of 84 parts joins its parts as 48/84 is divided
 * down to 4/7 the student's own way (w11_11 Q2(b)); 0.06 on their own
 * (w12_12 Q1(b)). Fraction to decimal: 8 groups don't fit in 100 squares,
 * so the line means divide: 5 ÷ 8 stops; 2 ÷ 3 leaves 2 every time and the
 * 6s never stop (recurring, the dot); 7 ÷ 11 repeats a block (dots on its
 * first and last digit); 1 ÷ 6 repeats only the 6. Why it must repeat:
 * 1 ÷ 7 lights a box for each remainder until one comes back. Reading and
 * writing the dots.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, eqSlow, type ENode } from "../equation"
import { type Scene, CHALK, ORANGE, blocks, blocksOf, table, fbar, resetBeat, say, later, over, choose, startInput, gcd } from "./scene"
import { type Beat, type Walk, look, watch, numRow, stack, ask, askFrac, pickBeat, tapDigit, boxNode, decTex } from "./kit"
import { startDiv, runDiv, divShown } from "./divsum"

// ── helpers ──────────────────────────────────────────────────────────────

const fr = (id: string, top: string, bot: string, col = CHALK, o: { pulse?: boolean } = {}): ENode => frac(id, atom(`${id}t`, top, { col, pulse: o.pulse }), atom(`${id}b`, bot, { col, pulse: o.pulse }), col)
const eqOp = (id = "eq") => op(id, "=")

/** The hundred square, on its own. */
function sqBoard(S: Scene, o: { lit?: number; rows?: boolean; groups?: "fives" | "fours" | "twos" | null; groupsLit?: number; groupsPulse?: boolean; runs?: { size: number; shown: number; left: boolean } | null; pulse?: "strips" | "squares" | null } = {}) {
  resetBeat(S)
  return blocks(S, "b", 1, { square: true, rows: o.rows ?? true, lit: o.lit ?? 0, step: 1, groups: o.groups ?? null, groupsLit: o.groupsLit ?? 0, groupsPulse: o.groupsPulse, runs: o.runs ?? null, pulse: o.pulse ?? null })
}
const sq = (S: Scene) => blocksOf(S, "b")!

/** A division written in the working: `a ÷ b`, and `= ans` once known (`more`: it goes on). */
const divLine = (a: string, b: string, ans?: string, o: { more?: boolean; dots?: number[]; id?: string } = {}): ENode => {
  const id = o.id ?? "d"
  return row([numRow(`${id}x`, a), op(`${id}o`, "\\div"), numRow(`${id}y`, b), ...(ans ? [op(`${id}e`, "="), numRow(`${id}z`, ans, { more: o.more, dots: o.dots })] : [])])
}

/** A short division to work, one digit at a time from the left (only up to `stopAt`). */
function divBeat(id: string, text: string, num: string, d: number, o: { zeros?: number[]; stopAt?: number; shown: string; ans?: string; walk?: Walk } ): Beat {
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      startDiv(S, num, d, { zeros: o.zeros, stopAt: o.stopAt })
      if (S.table && o.stopAt !== undefined) S.table.fade = 2
      S.eqFn = S2 => divLine(o.shown, String(d), S2.input?.state === "right" ? o.ans : undefined)
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 2400,
    walk: o.walk ?? [
      { say: "Start with the column on the left.", show: S => { if (S.table) S.table.glow = 0 } },
      { say: `In each column, ask how many $${d}$s fit. What is left over goes in front of the next digit.`, show: S => { const dv = S.table?.div; if (dv) dv.rings = Object.keys(dv.rem).map(Number) } },
    ],
  }
}

// the 48/84 working, kept from beat to beat: each step's fraction (the student's own way down)
type Pair = [number, number]
const START: Pair = [48, 84]
const FULL: Pair[] = [START, [24, 42], [12, 21], [4, 7]]
function chainOf(S: Scene, fallback: Pair[]): Pair[] {
  const n = S.mem.ch ?? 0
  if (!n) return fallback
  return Array.from({ length: n }, (_, i) => [S.mem[`ct${i}`], S.mem[`cb${i}`]] as Pair)
}
function setChain(S: Scene, c: Pair[]) {
  S.mem.ch = c.length
  c.forEach(([t, b], i) => { S.mem[`ct${i}`] = t; S.mem[`cb${i}`] = b })
}
/** The fractions so far, each joined to the next by what both were divided by; boxes after the last to divide it again. */
function chainNode(c: Pair[], o: { boxes?: [ENode, ENode]; pulseLast?: boolean } = {}): ENode {
  const items: ENode[] = []
  c.forEach(([t, b], i) => {
    if (i) {
      const by = c[i - 1][0] / t
      items.push(stack(`dv${i}`, atom(`dvt${i}`, `\\div ${by}`, { col: ORANGE, scale: 0.72 }), atom(`dvb${i}`, `\\div ${by}`, { col: ORANGE, scale: 0.72 })))
      items.push(op(`e${i}`, "="))
    }
    items.push(fr(`c${i}`, String(t), String(b), CHALK, { pulse: o.pulseLast && i === c.length - 1 }))
  })
  if (o.boxes) items.push(stack("dvq", row([op("dqt", "\\div"), o.boxes[0]]), row([op("dqb", "\\div"), o.boxes[1]])))
  return row(items)
}
/** What to say about a number that does not go into both. */
function notBoth(v: number, t: number, b: number): string {
  if (!Number.isInteger(v)) return "Use a whole number."
  if (v === 1) return "$1$ goes into every number, so it changes nothing. Find a bigger one."
  if (v === 0) return "Nothing can be divided by $0$."
  if (t % v && b % v) return `$${v}$ doesn't go into $${t}$ or $${b}$.`
  if (t % v) return `$${v}$ goes into $${b}$, but not into $${t}$.`
  return `$${v}$ goes into $${t}$, but not into $${b}$.`
}
const smallestBoth = (t: number, b: number) => { for (let v = 2; v <= Math.min(t, b); v++) if (t % v === 0 && b % v === 0) return v; return 1 }

/**
 * Type a number that goes into both the top and the bottom of the last
 * fraction: both are divided by it (the two boxes fill together), the bar's
 * parts join, and the new fraction joins the working.
 */
function armDivide(S: Scene, then: (S: Scene) => void) {
  const c = chainOf(S, [START])
  const [t, b] = c[c.length - 1]
  S.vals.pushed = 0
  startInput(S, {
    // the biggest number that goes into both: the numbers just above it go into only one of them, so a test's wrong guesses are wrong
    answer: gcd(t, b), typed: String(smallestBoth(t, b)),
    accept: v => Number.isInteger(v) && v > 1 && t % v === 0 && b % v === 0,
    onWrong: (S2, v) => say(S2, notBoth(v, t, b), "wrong", 4.6),
    onRight: S2 => {
      const v = Number(S2.input!.value)
      later(S2, 0.6, S3 => {
        setChain(S3, [...chainOf(S3, [START]), [t / v, b / v]])
        fbar(S3, 84, b / v, t / v)
        S3.vals.pushed = 1
        S3.touched = "fbar"
        S3.flashGood = 1
        eqSlow(S3.eq, 1.0)
        then(S3)
      })
    },
  })
  S.eqFn = S2 => chainNode(chainOf(S2, [START]), { boxes: S2.vals.pushed ? undefined : [boxNode(S2, "box"), boxNode(S2, "box2")], pulseLast: !!S2.vals.pulse })
}

/** Does any number go into both? Yes: type it (and ask again); No: right only when nothing does. */
function askAgain(S: Scene) {
  const c = chainOf(S, [START])
  const [t, b] = c[c.length - 1]
  const lowest = gcd(t, b) === 1
  S.input = null
  S.eqFn = S2 => chainNode(chainOf(S2, [START]), { pulseLast: true })
  look(S, ["eq", "chips"])
  choose(S, ["Yes", "No"], lowest ? 1 : 0, (S2, k, right) => {
    if (!right) {
      if (k === 0) say(S2, t === 4 && b === 7 ? "Try $2$: it goes into $4$, but not into $7$." : `Nothing goes into both $${t}$ and $${b}$.`, "wrong", 4.6)
      else say(S2, t % 2 === 0 && b % 2 === 0 ? "Look again: both are even." : t % 3 === 0 && b % 3 === 0 ? "Look again: both are in the $3$ times table." : "Look again: something goes into both.", "wrong", 4.6)
      return
    }
    if (lowest) {
      S2.got.add("done")
      S2.flashGood = 1
      S2.touched = "fbar"
      say(S2, "Nothing else goes into both, so it is in its lowest terms.", "calm", 600)
      return
    }
    later(S2, 0.5, S3 => {
      S3.choice = null
      say(S3, "Which number? Type it in.", "calm", 600)
      armDivide(S3, S4 => later(S4, 1.1, S5 => askAgain(S5)))
      look(S3, ["eq", "keypad"])
    })
  })
}

/** A row of the table with a number's digits (any of them may carry a dot), from the ones on, no words over the columns. */
function digitsRow(S: Scene, digits: string[], o: { fade?: number; more?: boolean; pulse?: number[] } = {}) {
  const cols = [0, 1, 2, 3, 4, 5, 6, 7]
  const d: Record<number, string> = {}
  digits.forEach((x, i) => { d[i] = x })
  const T = table(S, cols, [{ id: "a", digits: d, keys: Object.fromEntries(digits.map((_, i) => [i, `p${i}`])) }], { pulse: (o.pulse ?? []).map(k => `a:${k}`) })
  T.head = false
  T.fade = o.fade ?? 0
  if (o.more) T.dots = ["a"]
  return T
}
/** "0.4181818" as cells, with dots on the places listed. */
const cellsOf = (s: string, dots: number[] = []) => {
  const [w, f] = s.split(".")
  return [w, ...f.split("").map((x, i) => (dots.includes(i + 1) ? `\\dot{${x}}` : x))]
}

// ── the beats ────────────────────────────────────────────────────────────

const BEATS_LIST: Beat[] = [
  // ── 1. Lowest terms ──
  watch("l-045", "Let's write $0.45$ as a fraction.", S => {
    sqBoard(S, { lit: 45 })
    S.eqFn = () => numRow("n", "0.45")
    look(S, ["eq"])
  }),
  askFrac("l-045-ask", "What is $0.45$ as a fraction?", S => { sqBoard(S, { lit: 45 }) }, {
    answer: 0.45, lead: decTex("0.45"), typed: "45\n100",
    slips: [
      { v: "45/10", say: "$0.45$ has $2$ digits after the point, so it is hundredths." },
      { v: "45/1000", say: "$2$ digits after the point means $100$ on the bottom." },
    ],
    walk: [
      { say: "$0.45$ is $45$ small squares.", show: S => { sq(S).pulse = "squares" } },
      { say: "The whole square has $100$ small squares, so $100$ goes on the bottom.", tex: "\\frac{?}{100}", show: S => { sq(S).pulse = "strips" } },
    ],
  }),
  watch("l-groups", "Let's cut the square into $20$ equal groups.", S => {
    sqBoard(S, { lit: 45 })
    later(S, 0.7, S2 => { sq(S2).groups = "fives" })
    S.eqFn = () => fr("f", "45", "100")
    look(S, ["eq"])
  }),
  ask("l-9", "How many groups are lit?", S => { sqBoard(S, { lit: 45, groups: "fives" }) }, {
    answer: 9,
    form: (_S, box) => row([fr("f", "45", "100"), eqOp(), frac("g", box, atom("gb", "20"))]),
    slips: [
      { v: 45, say: "That's the small squares. Count the groups." },
      { v: 5, say: "That's the small squares in one group. Count the lit groups." },
      { v: 4, say: "Each lit strip holds $2$ groups." },
      { v: 8, say: "Count the half strip at the end too." },
    ],
    walk: [
      { say: "A strip holds $2$ groups.", show: S => { const b = sq(S); b.groupsLit = 2; b.groupsPulse = true } },
      { say: "Count the lit groups, strip by strip.", tex: "2, 4, 6, 8, \\ldots", show: S => { const b = sq(S); b.groupsPulse = true; over(S, 2.2, (S2, e) => { sq(S2).groupsLit = Math.max(2, Math.round(e * 8)) }, 0.2) } },
    ],
  }),
  watch("l-same", "So $\\frac{45}{100}$ is the same as $\\frac{9}{20}$.", S => {
    sqBoard(S, { lit: 45, groups: "fives", groupsLit: 9, groupsPulse: true })
    S.eqFn = () => row([fr("f", "45", "100"), eqOp(), fr("g", "9", "20")])
    look(S, ["eq"])
  }),
  watch("l-lowest", "$\\frac{9}{20}$ uses the smallest numbers it can. It is in its *lowest terms*.", S => {
    sqBoard(S, { lit: 45, groups: "fives", groupsLit: 9 })
    S.eqFn = () => row([fr("f", "45", "100"), eqOp(), fr("g", "9", "20", CHALK, { pulse: true })])
    look(S, ["eq"])
  }, 2.6),
  watch("l-div5", "We divided the top and the bottom by $5$.", S => {
    sqBoard(S, { lit: 45, groups: "fives", groupsLit: 9, groupsPulse: true })
    S.eqFn = () => row([fr("f", "45", "100"), stack("d5", atom("d5t", "\\div 5", { col: ORANGE, scale: 0.72 }), atom("d5b", "\\div 5", { col: ORANGE, scale: 0.72 })), eqOp(), fr("g", "9", "20")])
    look(S, ["eq"])
  }),
  watch("l-bigger", "The lit part stays the same size. The pieces just get bigger.", S => {
    sqBoard(S, { lit: 45, groups: "fives", groupsLit: 9 })
    later(S, 0.9, S2 => { blocks(S2, "b", 1, { square: true, rows: false, lit: 45, step: 1, groups: "fives", groupsLit: 9 }) })
    S.eqFn = () => row([fr("f", "45", "100"), eqOp(), fr("g", "9", "20")])
    look(S, ["eq"])
  }, 2.8),
  watch("l-4884", "Now let's put $\\frac{48}{84}$ in its lowest terms.", S => {
    resetBeat(S)
    fbar(S, 84, 84, 48)
    S.eqFn = () => fr("c0", "48", "84")
    look(S, ["eq"])
  }),
  {
    id: "w11-q2", say: "What number goes into both $48$ and $84$?",
    enter: S => {
      resetBeat(S)
      setChain(S, [START])
      fbar(S, 84, 84, 48)
      armDivide(S, S2 => S2.got.add("done"))
      look(S, ["eq", "keypad"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 2000,
    walk: [
      { say: "$48$ and $84$ are both even.", show: S => { S.vals.pulse = 1 } },
      { say: "An even number can always be cut into $2$ equal halves.", tex: "\\frac{48 \\div ?}{84 \\div ?}", show: S => { S.vals.pulse = 1; if (S.fbar) S.fbar.pulse = true } },
    ],
  },
  {
    id: "w11-more", say: "Does any number go into both of these?",
    enter: S => {
      resetBeat(S)
      const c = chainOf(S, [START, [24, 42]])
      setChain(S, c)
      const [t, b] = c[c.length - 1]
      fbar(S, 84, b, t)
      askAgain(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: 2600,
  },
  watch("w11-end", "So $\\frac{48}{84}$ is $\\frac{4}{7}$ in its lowest terms.", S => {
    resetBeat(S)
    const c = chainOf(S, FULL)
    const [t, b] = c[c.length - 1]
    if (t !== 4 || b !== 7) setChain(S, FULL)
    fbar(S, 84, 7, 4, { pulse: true })
    S.eqFn = S2 => chainNode(chainOf(S2, FULL))
    look(S, ["eq"])
  }, 2.6),
  askFrac("w12-q1", "Write $0.06$ as a fraction in its lowest terms.", S => { sqBoard(S, { lit: 6 }) }, {
    answer: 0.06, lead: decTex("0.06"), typed: "3\n50", lowest: true,
    slips: [
      { v: "6/100", say: "That's the right size, but not in its lowest terms yet. What goes into both $6$ and $100$?" },
      { v: "6/10", say: "That's $0.6$. $0.06$ has $2$ digits after the point." },
      { v: "3/5", say: "That's $0.6$. Look at the bottom again." },
      { v: "3/100", say: "Divide the top and the bottom by the same number." },
    ],
    walk: [
      { say: "$0.06$ is $6$ small squares out of $100$.", tex: "\\frac{6}{100}", show: S => { sq(S).pulse = "squares" } },
      { say: "Both $6$ and $100$ are even. Let's put the small squares in pairs.", tex: "\\frac{6 \\div 2}{100 \\div 2}", show: S => { const b = sq(S); b.groups = "twos"; b.groupsLit = 3; b.groupsPulse = true; b.pulse = null } },
    ],
  }),

  // ── 2. Dividing ──
  watch("easy-1320", "$\\frac{13}{20}$ was easy, because $20$ goes into $100$.", S => {
    sqBoard(S, { groups: "fives", groupsLit: 13 })
    S.eqFn = () => row([fr("f", "13", "20"), eqOp(), fr("g", "65", "100")])
    look(S, ["eq"])
  }),
  watch("d-58", "What about $\\frac{5}{8}$? Let's cut the square into $8$ groups.", S => {
    sqBoard(S, { runs: { size: 12, shown: 0, left: false } })
    over(S, 3.2, (S2, e) => { const b = sq(S2); if (b.runs) b.runs = { ...b.runs, shown: e * 8 } }, 0.6)
    S.eqFn = () => fr("f", "5", "8")
    look(S, ["eq"])
  }, 4.2),
  watch("d-left", "$4$ small squares are left over, because $8$ doesn't go into $100$.", S => {
    sqBoard(S, { runs: { size: 12, shown: 8, left: true } })
    S.eqFn = () => fr("f", "5", "8")
    look(S, ["eq"])
  }, 2.6),
  watch("d-means", "The line in a fraction means divide.", S => {
    sqBoard(S, { runs: { size: 12, shown: 8, left: true } })
    S.vals.m = 0
    later(S, 1.0, S2 => { S2.vals.m = 1; eqSlow(S2.eq, 1.2) })
    S.eqFn = S2 => (S2.vals.m ? row([atom("ft", "5"), op("dv", "\\div"), atom("fb", "8")]) : frac("f", atom("ft", "5"), atom("fb", "8")))
    look(S, ["eq"])
  }, 2.8),
  divBeat("d-58-div", "Work out $5 \\div 8$.", "5.000", 8, { zeros: [1, 2, 3], shown: "5", ans: "0.625" }),
  watch("d-58-stops", "So $\\frac{5}{8} = 0.625$. This one stops.", S => {
    divShown(S, "5.000", 8, 3)
    S.eqFn = () => row([fr("f", "5", "8"), eqOp(), numRow("z", "0.625")])
    look(S, ["eq"])
  }),
  divBeat("d-23-div", "Now try $\\frac{2}{3}$. Work out $2 \\div 3$.", "2.000000", 3, { stopAt: 2, shown: "2" }),
  pickBeat("d-23-next", "The remainder is $2$ again. What comes next?", S => {
    const dv = divShown(S, "2.000000", 3, 2, { rings: [1, 2, 3], fade: true })
    dv.at = 3
    dv.last = 3
    S.eqFn = () => divLine("2", "3")
  }, {
    options: ["$6$", "$0$", "$2$"], answer: 0,
    notes: { 1: "$3$ goes into $20$ six times, with $2$ left over.", 2: "$2$ is what is left over. How many $3$s fit into $20$?" },
    then: S => {
      const dv = divShown(S, "2.000000", 3, 3, { rings: [1, 2, 3, 4], fade: true })
      S.eqFn = () => divLine("2", "3")
      runDiv(S, 4, 6, { per: 0.55, wait: 0.6, each: (S2, k) => { const d = S2.table?.div; if (d) d.rings = Array.from({ length: k + 1 }, (_, i) => i + 1) }, then: S2 => { if (S2.table) S2.table.dots = ["a", "ans"] } })
      void dv
    },
    after: 3600,
  }),
  watch("d-23-ever", "It is $2$ left over every time, so the $6$s never stop.", S => {
    divShown(S, "2.000000", 3, 6, { rings: [1, 2, 3, 4, 5, 6], more: true })
    S.eqFn = () => divLine("2", "3", "0.666", { more: true })
    look(S, ["eq"])
  }),
  watch("d-rec", "A decimal that goes on for ever is called *recurring*.", S => {
    divShown(S, "2.000000", 3, 6, { more: true })
    S.vals.m = 0
    later(S, 1.2, S2 => { S2.vals.m = 1 })
    S.eqFn = S2 => row([fr("f", "2", "3"), eqOp(), numRow("z", "0.666", { more: true }), ...(S2.vals.m ? [op("e2", "="), numRow("w", "0.6", { dots: [1] })] : [])])
    look(S, ["eq"])
  }, 2.8),
  divBeat("d-711-div", "Work out $7 \\div 11$.", "7.000000", 11, { stopAt: 4, shown: "7" }),
  watch("d-711-back", "The remainder $7$ is back, so $6$ and $3$ come round again.", S => {
    divShown(S, "7.000000", 11, 6, { rings: [1, 3, 5], more: true })
    // the blocks of 6 and 3 light one after another
    S.tick = S2 => { const d = S2.table?.div; if (d) { const i = Math.floor(S2.time / 0.9) % 3; d.lit = [2 * i + 1, 2 * i + 2] } }
    S.eqFn = () => divLine("7", "11", "0.636363", { more: true })
    look(S, ["eq"])
  }, 3),
  watch("d-711-dots", "When a block repeats, the dots go on its first and last digits.", S => {
    divShown(S, "7.000000", 11, 6, { more: true, lit: [1, 2] })
    S.vals.m = 0
    later(S, 1.2, S2 => { S2.vals.m = 1 })
    S.eqFn = S2 => row([fr("f", "7", "11"), eqOp(), numRow("z", "0.636363", { more: true }), ...(S2.vals.m ? [op("e2", "="), numRow("w", "0.63", { dots: [1, 2] })] : [])])
    look(S, ["eq"])
  }, 2.8),
  divBeat("d-16-div", "Work out $1 \\div 6$.", "1.000000", 6, { stopAt: 3, shown: "1" }),
  tapDigit("d-16-tap", "Which digit repeats? Tap it.", S => { divShown(S, "1.000000", 6, 6, { more: true }) }, {
    num: "0.166666", want: [2, 3, 4, 5, 6], more: true,
    notes: { 1: "The $1$ comes only once.", 0: "That's the $0$ in front of the point." },
    rightNote: "Spot on. Only the $6$ repeats.",
  }),
  watch("d-16-dot", "Only the $6$ repeats, so only the $6$ gets a dot.", S => {
    divShown(S, "1.000000", 6, 6, { more: true, lit: [2, 3, 4, 5, 6] })
    S.eqFn = () => row([fr("f", "1", "6"), eqOp(), numRow("w", "0.16", { dots: [2] })])
    look(S, ["eq"])
  }),

  // ── 3. Why it always repeats ──
  watch("w7-watch", "Let's watch $1 \\div 7$.", S => {
    const dv = divShown(S, "1.00000000", 7, -1, { fade: true })
    dv.ans = {}
    dv.rem = {}
    dv.boxes = { n: 6, lit: [], ring: null, zero: false, pulse: false }
    S.eqFn = () => divLine("1", "7")
    // each remainder lights its box; the one carried past the sixth step waits for later
    runDiv(S, 0, 6, { per: 0.95, wait: 0.8, each: (S2, k) => { const d = S2.table?.div; if (!d?.boxes) return; if (k === 6) { delete d.rem[7]; return } const r = d.rem[k + 1]; if (r && !d.boxes.lit.includes(r)) d.boxes = { ...d.boxes, lit: [...d.boxes.lit, r] } } })
    look(S, ["eq"])
  }, 8.2),
  watch("w7-less", "A remainder is always less than $7$. It can only be $1$ to $6$.", S => {
    const dv = sevenTo(S, 6)
    dv.boxes!.pulse = true
  }, 2.6),
  watch("w7-zero", "If $0$ comes up, the division stops, like $\\frac{5}{8}$.", S => {
    const dv = sevenTo(S, 6)
    later(S, 0.7, S2 => { const d = S2.table?.div; if (d?.boxes) d.boxes = { ...d.boxes, zero: true } })
    void dv
  }, 2.6),
  watch("w7-back", "If not, after six steps one must come back.", S => {
    const dv = sevenTo(S, 6)
    dv.boxes!.zero = true
    later(S, 1.0, S2 => { const d = S2.table?.div; if (!d?.boxes) return; d.rem = { ...d.rem, 7: 1 }; d.rings = [1, 7]; d.boxes = { ...d.boxes, ring: 1 } })
  }, 3),
  watch("w7-again", "Then the same digits come again. $\\frac{1}{7} = 0.\\dot{1}4285\\dot{7}$.", S => {
    const dv = sevenTo(S, 6)
    dv.boxes!.zero = true
    dv.boxes!.ring = 1
    dv.rem = { ...dv.rem, 7: 1 }
    dv.lit = [1, 2, 3, 4, 5, 6]
    runDiv(S, 7, 8, { per: 0.8, wait: 0.6, then: S2 => { if (S2.table) S2.table.dots = ["a", "ans"]; const d = S2.table?.div; if (d) d.lit = [1, 2, 3, 4, 5, 6] } })
    S.eqFn = () => row([fr("f", "1", "7"), eqOp(), numRow("w", "0.142857", { dots: [1, 6] })])
  }, 3.4),

  // ── 4. The dots ──
  pickBeat("dots-312", "What does $0.3\\dot{1}\\dot{2}$ mean?", S => {
    resetBeat(S)
    digitsRow(S, cellsOf("0.312", [2, 3]))
    S.eqFn = () => numRow("n", "0.312", { dots: [2, 3] })
  }, {
    options: ["$0.3121212\\ldots$", "$0.312312\\ldots$", "$0.31222\\ldots$"], answer: 0,
    notes: { 1: "The $3$ has no dot, so it doesn't repeat.", 2: "Both dotted digits repeat: the $1$ and the $2$." },
    then: S => {
      digitsRow(S, cellsOf("0.3121212", [2, 3]), { fade: 3, more: true, pulse: [2, 3, 4, 5, 6, 7] })
      S.eqFn = () => row([numRow("n", "0.312", { dots: [2, 3] }), eqOp(), numRow("z", "0.3121212", { more: true })])
    },
  }),
  pickBeat("dots-312b", "And $0.\\dot{3}1\\dot{2}$?", S => {
    resetBeat(S)
    digitsRow(S, cellsOf("0.312", [1, 3]))
    S.eqFn = () => numRow("n", "0.312", { dots: [1, 3] })
  }, {
    options: ["$0.3121212\\ldots$", "$0.312312\\ldots$", "$0.31222\\ldots$"], answer: 1,
    notes: { 0: "The dots are on the $3$ and the $2$, so the block is $312$.", 2: "The dots are on the $3$ and the $2$, so all three digits repeat." },
    then: S => {
      digitsRow(S, cellsOf("0.3123123", [1, 3]), { fade: 3, more: true, pulse: [1, 2, 3, 4, 5, 6, 7] })
      S.eqFn = () => row([numRow("n", "0.312", { dots: [1, 3] }), eqOp(), numRow("z", "0.3123123", { more: true })])
    },
  }),
  {
    id: "dots-418", say: "Here is $0.4181818\\ldots$ Tap the digits that get a dot.",
    enter: S => {
      resetBeat(S)
      digitsRow(S, cellsOf("0.4181818"), { fade: 3, more: true })
      const ids = [0, 1, 2, 3, 4, 5, 6, 7].map(k => `tdk${k}`)
      S.atomTaps = ids
      S.vals.d2 = 0
      S.vals.d3 = 0
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("done")) return
        const k = Number(aid.slice(3))
        if (k === 2 || k === 3) {
          if (S2.vals[`d${k}`]) return
          S2.vals[`d${k}`] = 1
          S2.touched = "eq"
          S2.note = null
          if (S2.vals.d2 && S2.vals.d3) {
            S2.got.add("done")
            S2.flashGood = 1
            digitsRow(S2, cellsOf("0.4181818", [2, 3]), { fade: 3, more: true, pulse: [2, 3] })
            say(S2, "So it's $0.4\\dot{1}\\dot{8}$.", "calm", 600)
          } else say(S2, "Now the other one.", "calm", 2.4)
          return
        }
        if (k === 1) say(S2, "The $4$ comes only once, so it gets no dot.", "wrong", 4.2)
        else if (k >= 4) say(S2, "Put the dots where the block first appears.", "wrong", 4.2)
        else say(S2, "That's in front of the point.", "wrong", 3.4)
      }
      S.eqFn = S2 => numRow("td", "0.4181818", { more: true, dots: [2, 3].filter(k => S2.vals[`d${k}`]), pulse: k => S2.got.has("done") && (k === 2 || k === 3) })
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 2800,
  },

  // ── the end ──
  {
    id: "end", say: "Every fraction is a decimal that stops or repeats.",
    enter: S => {
      resetBeat(S)
      const ln = (id: string, a: ENode, b: ENode) => row([a, op(`${id}e`, "="), b])
      S.eqFn = () => stack("s1", ln("p", fr("pa", "45", "100"), fr("pb", "9", "20")), stack("s2", ln("q", fr("qa", "5", "8"), numRow("qb", "0.625")), stack("s3", ln("r", fr("ra", "2", "3"), numRow("rb", "0.6", { dots: [1] })), ln("u", fr("ua", "1", "6"), numRow("ub", "0.16", { dots: [2] })))))
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

/** 1 ÷ 7 worked to place `upto`, every remainder up to it in its box. */
function sevenTo(S: Scene, upto: number) {
  const dv = divShown(S, "1.00000000", 7, upto, { fade: true })
  delete dv.rem[upto + 1]
  dv.boxes = { n: 6, lit: [1, 3, 2, 6, 4, 5], ring: null, zero: false, pulse: false }
  S.eqFn = () => divLine("1", "7")
  look(S, ["eq"])
  return dv
}

const PARTS: [string, string][] = [
  ["l-045", "Lowest terms"],
  ["easy-1320", "Fractions to decimals"],
  ["w7-watch", "Why it always repeats"],
  ["dots-312", "The dots"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = BEATS_LIST
