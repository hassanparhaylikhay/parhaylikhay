/**
 * Powers and roots (1.3), on the number board.
 *
 * Squares: 5² is two 5s multiplied, written one 5 at a time, and 25 tiles
 * make a 5 by 5 square; 4² and 7² typed (8 and 14 get their own notes); the
 * squares up to 15² in three rows of five; 13² split into 10 and 3, the
 * tiles lit in four blocks (100, 30, 30, 9); 12² and 15² typed. Square
 * roots: the student pulls 49 tiles into rows until they make a square, and
 * its side is the root; √81, √169; squaring and rooting undo each other;
 * w21_12 Q1(a) √4900 and w20_11 Q4(b) √160 000, each split into a square
 * number times a square of ten. Cubes: 2³ as eight small cubes stacking,
 * 3³ typed, 4³, 5³ and 10³; cube roots, ∛64 and w22_12 Q1(b) ∛1000. Other
 * powers: 3⁴ worked along a row, 2⁵ typed, ⁴√16; w22_11 Q6 (4 × 4 × 4 × 4
 * × 4 as a power of 4, then (√5)²). Exam questions: s19_12 Q1(b), w23_11
 * Q11(a), s22_12 Q13(a), s23_11 Q2(b) (0.5² on a square cut into
 * hundredths). Each exam question is framed and kept on the board in a card.
 *
 * Colours: tiles and cubes blue; a split square blue, pink and yellow; the
 * unknown pink; yellow for rings and what to touch; green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, paren, eqSlow, eqCentre, type ENode } from "../equation"
import { type Scene, type TBlock, BLUE, PINK, CHALK, YELLOW, QUIET, resetBeat, tiles, cubes, ladder, area, later, say } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, stack, lit, inQuestion, qIntro, pw, pwAsk, times, timesOn, withSay } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

/** Working on its own. */
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
/** Things that happen at set times in a beat. */
const at = (S: Scene, list: [number, (S: Scene) => void][]) => list.forEach(([t, f]) => later(S, t, f))
const eq = (id = "e") => op(id, "=")
/** n by n tiles in a square, its sides counted. */
const sq = (S: Scene, n: number, o: Parameters<typeof tiles>[3] = {}) => tiles(S, n * n, n, { maxRows: n, minRows: n, anchor: "mid", sides: true, ...o })
/** The squares of a number split into a and the rest: a colour for each block. */
function splitTint(n: number, a: number): (string | null)[] {
  return Array.from({ length: n * n }, (_, i) => { const c = i % n, r = Math.floor(i / n); return c < a && r < a ? BLUE : c >= a && r >= a ? YELLOW : PINK })
}
function splitBlocks(n: number, a: number, k: number, t0?: number): TBlock[] {
  const b = n - a
  const all: TBlock[] = [
    { c0: 0, c1: a, r0: 0, r1: a, col: BLUE, label: String(a * a) },
    { c0: a, c1: n, r0: 0, r1: a, col: PINK, label: String(a * b) },
    { c0: 0, c1: a, r0: a, r1: n, col: PINK, label: String(a * b) },
    { c0: a, c1: n, r0: a, r1: n, col: YELLOW, label: String(b * b) },
  ]
  return all.slice(0, k).map((bl, i) => (i >= k - (k === 3 ? 2 : 1) && t0 !== undefined ? { ...bl, t0 } : bl))
}
const splitSq = (S: Scene, n: number, a: number, k: number, t0?: number) => tiles(S, n * n, n, { maxRows: n, minRows: n, anchor: "mid", tint: splitTint(n, a), split: [a, n - a], blocks: splitBlocks(n, a, k, t0) })

// ── 1. Squares ───────────────────────────────────────────────────────────

const fiveSq = (k: number): ENode => row([pw("p", 5, 2), ...(k >= 1 ? [eq(), timesOn("f", 2, 5, k - 1)] : [])])

/** A square to type: n² = [ ]. The tiles build once it is right. */
function sqAsk(id: string, n: number, slips: { v: string; say: string }[]): Beat {
  return ask(id, `What is $${n}^2$?`, S => { alone(S); room(S, true, 2.4) }, {
    answer: n * n,
    form: (_S, box) => row([pw("q", n, 2), eq(), box]),
    slips,
    walk: [
      { say: `The small $2$ says two $${n}$s are multiplied.`, tex: `${n}^2 = ${n} \\times ${n}`, show: lit("qe") },
      { say: `That makes ${n} rows of ${n} squares.`, show: S => { sq(S, n, { appear: true }) } },
    ],
    then: S => { sq(S, n, { appear: true }) },
  })
}

/** A square split into 10 and the rest, the four blocks added: n² = [ ]. */
function splitAsk(id: string, n: number): Beat {
  const b = n - 10
  return ask(id, `What is $${n}^2$?`, S => { alone(S); room(S, true, 2.4) }, {
    answer: n * n,
    form: (_S, box) => row([pw("q", n, 2), eq(), box]),
    slips: [{ v: String(2 * n), say: `That's $${n} \\times 2$. $${n}^2$ is $${n} \\times ${n}$.` }, { v: String(100 + b * b), say: `That leaves out the two strips of $10 \\times ${b}$.` }],
    walk: [
      { say: `Split each $${n}$ into $10$ and $${b}$.`, show: S => { splitSq(S, n, 10, 0) } },
      { say: `The big block is $10 \\times 10$, and the corner is $${b} \\times ${b}$.`, tex: `100 + \\ldots + ${b * b}`, show: S => { splitSq(S, n, 10, 4); const T = S.tiles; if (T) { T.blocks[1].label = undefined; T.blocks[2].label = undefined } } },
      { say: `The two strips are $10 \\times ${b}$ each. Add all four blocks.`, tex: `100 + ${10 * b} + ${10 * b} + ${b * b}`, show: S => { splitSq(S, n, 10, 4) } },
    ],
    then: S => { splitSq(S, n, 10, 4) },
  })
}

const SQUARES: Beat[] = [
  watch("sq-intro", "This is $5^2$. We say $5$ *squared*.", S => { alone(S); S.eqFn = () => fiveSq(0); look(S, ["eq"]) }, 3.4),
  {
    id: "sq-means",
    say: "The small $2$ says how many $5$s are multiplied.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      S.eqLit = ["pe"]
      at(S, [[1.8, S2 => { S2.vals.k = 1; S2.eqLit = [] }], [2.6, S2 => { S2.vals.k = 2 }], [3.6, S2 => { S2.vals.k = 3 }], [4.4, S2 => { S2.vals.k = 4 }]])
      S.eqFn = S2 => fiveSq(S2.vals.k)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.2,
  },
  watch("sq-tiles", "$5 \\times 5$ squares make a square, $5$ rows of $5$.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    sq(S, 5, { appear: true })
    S.eqFn = () => fiveSq(4)
    look(S, ["eq"])
  }, 4.6),
  {
    id: "sq-25",
    say: "So $5^2 = 25$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      sq(S, 5)
      S.vals.k = 0
      later(S, 1.0, S2 => { S2.vals.k = 1 })
      S.eqFn = S2 => row([fiveSq(4), ...(S2.vals.k ? [eq("e2"), atom("r", "25")] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3.6,
  },
  sqAsk("sq-4", 4, [{ v: "8", say: "That's $4 \\times 2$. The small $2$ says two $4$s are multiplied: $4 \\times 4$." }]),
  sqAsk("sq-7", 7, [{ v: "14", say: "That's $7 \\times 2$. $7^2$ is $7 \\times 7$." }]),
  ...[[1, 5], [6, 10], [11, 15]].map(([a, b], j): Beat => ({
    id: `sq-list${j + 1}`,
    say: j === 0 ? "Here are the squares from $1^2$ to $15^2$. You know these first ones." : j === 1 ? "These are the next five." : "These five are worth learning by heart.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      const cols = Array.from({ length: b - a + 1 }, (_, i) => ({ id: `c${a + i}`, top: `${a + i}^2`, bot: String((a + i) ** 2) }))
      ladder(S, cols, { shown: 0, arrow: "" })
      later(S, 0.6, S2 => { if (S2.ladder) S2.ladder.shown = cols.length })
      look(S)
    },
    cta: "", ctaAfter: j === 2 ? 6.4 : 5.2,
  })),
  {
    id: "sq13",
    say: "What about $13^2$? Let's split each $13$ into $10$ and $3$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      tiles(S, 169, 13, { maxRows: 13, minRows: 13, anchor: "mid", appear: true })
      later(S, 3.0, S2 => { splitSq(S2, 13, 10, 0) })
      S.eqFn = () => pw("q", 13, 2)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.6,
  },
  {
    id: "sq13-100",
    say: "The big block is $10 \\times 10$. That makes $100$ squares.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      splitSq(S, 13, 10, 1, S.time + 0.5)
      S.vals.k = 0
      later(S, 1.6, S2 => { S2.vals.k = 1 })
      S.eqFn = S2 => row([pw("q", 13, 2), ...(S2.vals.k ? [eq(), atom("a", "100", { col: BLUE })] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.0,
  },
  {
    id: "sq13-30",
    say: "Two strips are $10 \\times 3$. Each makes $30$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      splitSq(S, 13, 10, 3, S.time + 0.5)
      S.vals.k = 0
      at(S, [[1.6, S2 => { S2.vals.k = 1 }], [2.6, S2 => { S2.vals.k = 2 }]])
      S.eqFn = S2 => row([pw("q", 13, 2), eq(), atom("a", "100", { col: BLUE }), ...(S2.vals.k >= 1 ? [op("p1", "+"), atom("b", "30", { col: PINK })] : []), ...(S2.vals.k >= 2 ? [op("p2", "+"), atom("c", "30", { col: PINK })] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.6,
  },
  {
    id: "sq13-9",
    say: "The corner is $3 \\times 3$, which makes $9$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      splitSq(S, 13, 10, 4, S.time + 0.5)
      S.vals.k = 0
      later(S, 1.6, S2 => { S2.vals.k = 1 })
      S.eqFn = S2 => row([pw("q", 13, 2), eq(), atom("a", "100", { col: BLUE }), op("p1", "+"), atom("b", "30", { col: PINK }), op("p2", "+"), atom("c", "30", { col: PINK }), ...(S2.vals.k ? [op("p3", "+"), atom("d", "9", { col: YELLOW })] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.0,
  },
  ask("sq13-sum", "Add the four blocks. What is $13^2$?", S => { resetBeat(S); room(S, true, 2.4); splitSq(S, 13, 10, 4) }, {
    answer: 169,
    form: (_S, box) => row([pw("q", 13, 2), eq(), atom("a", "100", { col: BLUE }), op("p1", "+"), atom("b", "30", { col: PINK }), op("p2", "+"), atom("c", "30", { col: PINK }), op("p3", "+"), atom("d", "9", { col: YELLOW }), eq("e2"), box]),
    slips: [{ v: "139", say: "That has only one strip of $30$. There are two." }, { v: "109", say: "The two strips of $30$ are missing." }],
    walk: [
      { say: "Start with the big block, $100$.", show: S => { const T = S.tiles; if (T) T.blocks[0].pulse = true; S.eqLit = ["a"] } },
      { say: "Add the two strips of $30$.", tex: "100 + 30 + 30 = 160", show: S => { const T = S.tiles; if (T) { T.blocks[0].pulse = false; T.blocks[1].pulse = T.blocks[2].pulse = true } S.eqLit = ["b", "c"] } },
      { say: "Then add the corner.", tex: "160 + 9", show: S => { const T = S.tiles; if (T) { T.blocks[1].pulse = T.blocks[2].pulse = false; T.blocks[3].pulse = true } S.eqLit = ["d"] } },
    ],
  }),
  splitAsk("sq12", 12),
  splitAsk("sq15", 15),
]

// ── 2. Square roots ──────────────────────────────────────────────────────

/** A square root to type: √n = [ ], with the tiles of n as a square once it is right. */
function rootAsk(id: string, text: string, n: number, o: { slips?: { v: string; say: string }[]; walk: Walk; board?: (S: Scene) => void; then?: (S: Scene) => void } ): Beat {
  return ask(id, text, S => { alone(S); room(S, true, 2.4); o.board?.(S) }, {
    answer: Math.sqrt(n),
    form: (_S, box) => row([atom("q", `\\sqrt{${n}}`), eq(), box]),
    slips: o.slips,
    walk: o.walk,
    then: o.then ?? (S => { sq(S, Math.sqrt(n), { appear: true }) }),
  })
}

const Q_W21 = "Evaluate $\\sqrt{4900}$."
const Q_W20 = "(b) Evaluate $\\sqrt{160\\,000}$."

/** √(big) = √(a × b): the root of each part, then their product. */
function bigRoot(key: string, Q: string, n: number, a: number, b: number, nTex: string, bTex: string, part?: string): Beat[] {
  const ra = Math.sqrt(a), rb = Math.sqrt(b)
  const head = () => atom("q", `\\sqrt{${nTex}}`)
  const tilesA = (S: Scene, sideTex?: string) => { sq(S, ra, { sideTex: sideTex ?? null }) }
  return inQuestion(Q, [
    qIntro(`${key}-intro`, S => { alone(S); S.eqFn = () => head() }, part ? { say: part } : {}),
    watch(`${key}-split`, `$${nTex}$ is $${a} \\times ${bTex}$. Both are square numbers.`, S => {
      resetBeat(S)
      room(S, false, 2.4)
      S.vals.k = 0
      later(S, 1.2, S2 => { eqSlow(S2.eq, 1.4); S2.vals.k = 1 })
      S.eqFn = S2 => row([head(), ...(S2.vals.k ? [eq(), atom("q2", `\\sqrt{${a} \\times ${bTex}}`)] : [])])
      look(S, ["eq"])
    }, 4.2),
    ask(`${key}-a`, `What number times itself makes $${a}$?`, S => { resetBeat(S); room(S, true, 2.4) }, {
      answer: ra,
      form: (_S, box) => row([atom("qa", `\\sqrt{${a}}`), eq(), box]),
      above: () => row([head(), eq("ea"), atom("q2", `\\sqrt{${a} \\times ${bTex}}`)]),
      walk: [
        { say: `Which number, times itself, makes $${a}$?`, show: lit("qa") },
        { say: `$${a}$ squares make a square. Count along its side.`, show: S => { sq(S, ra, { sides: false }) } },
      ],
      then: S => { tilesA(S) },
    }),
    ask(`${key}-b`, `And what number times itself makes $${bTex}$?`, S => { resetBeat(S); room(S, true, 2.4); sq(S, ra, { sides: "rows" }) }, {
      answer: rb,
      form: (_S, box) => row([atom("qb", `\\sqrt{${bTex}}`), eq(), box]),
      above: () => row([atom("qa", `\\sqrt{${a}}`), eq("ea"), atom("ra", String(ra))]),
      slips: [{ v: String(b / 2), say: `That's half of $${bTex}$. Find the number that times itself makes $${bTex}$.` }],
      walk: [
        { say: `$${rb} \\times ${rb}$ has as many zeros as both $${rb}$s together.`, show: lit("qb") },
        { say: `So the number has half as many zeros as $${bTex}$.`, tex: `${bTex} = \\square \\times \\square`, show: lit("qb") },
      ],
      max: 7,
    }),
    ask(`${key}-q`, `So what is $\\sqrt{${nTex}}$?`, S => { resetBeat(S); room(S, true, 2.4); tilesA(S, `${ra} \\times ${rb}`) }, {
      answer: Math.sqrt(n),
      form: (_S, box) => row([head(), eq(), atom("ra", String(ra)), op("x", "\\times"), atom("rb", String(rb)), eq("e2"), box]),
      walk: [
        { say: `Each side of the square is $${ra}$ lots of $${rb}$.`, show: S => { tilesA(S, `${ra} \\times ${rb}`); S.eqLit = ["ra", "rb"] } },
        { say: `Multiply them.`, tex: `${ra} \\times ${rb}`, show: lit("ra", "rb") },
      ],
      max: 7,
    }),
  ])
}

const ROOTS: Beat[] = [
  {
    id: "rt-pull",
    say: "Here are $49$ squares. Pull them into rows until they make a square.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      tiles(S, 49, 2, { maxRows: 9, minRows: 2, anchor: "top", drag: true })
      S.onTiles = (S2, r, ended) => {
        if (!ended) return
        if (r === 7) { S2.got.add("square"); S2.flashGood = 1; S2.touched = "tiles"; say(S2, "That's a square: $7$ rows of $7$.", "calm", 600); const T = S2.tiles; if (T) { T.drag = false; T.sides = true } return }
        const per = Math.floor(49 / r), left = 49 - per * r
        say(S2, left ? `$${r}$ rows of $${per}$, with $${left}$ left over.` : `$${r}$ rows of $${per}$.`, "calm", 3.4)
      }
      look(S)
    },
    done: S => S.got.has("square"),
    advanceAfter: 3600,
  },
  {
    id: "rt-name",
    say: "Its side is $7$. So $7$ is the *square root* of $49$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      sq(S, 7, { pulse: "per" })
      S.vals.k = 0
      later(S, 1.6, S2 => { S2.vals.k = 1 })
      S.eqFn = S2 => (S2.vals.k ? row([atom("q", "\\sqrt{49}"), eq(), atom("r", "7")]) : null)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.6,
  },
  watch("rt-sign", "$\\sqrt{49}$ means the number that, times itself, makes $49$.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    sq(S, 7)
    S.eqFn = () => stack("w", row([atom("q", "\\sqrt{49}", { pulse: true }), eq(), atom("r", "7")]), row([atom("a", "7"), op("x", "\\times"), atom("b", "7"), eq("e2"), atom("c", "49")]))
    look(S, ["eq"])
  }, 4.4),
  rootAsk("rt-81", "What is $\\sqrt{81}$?", 81, {
    slips: [{ v: "3", say: "$3 \\times 3$ is $9$. Find the number that times itself makes $81$." }],
    walk: [
      { say: "Which number, times itself, makes $81$?", show: lit("q") },
      { say: "Try $8$: $8 \\times 8 = 64$. That is too small. Go up one.", tex: "8 \\times 8 = 64", show: lit("q") },
    ],
  }),
  rootAsk("rt-169", "What is $\\sqrt{169}$?", 169, {
    walk: [
      { say: "We split $13 \\times 13$ a moment ago. What did it make?", show: S => { splitSq(S, 13, 10, 4) } },
      { say: "So which number, times itself, makes $169$?", show: lit("q") },
    ],
  }),
  {
    id: "rt-undo",
    say: "Squaring and finding the square root undo each other.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      at(S, [[0.8, S2 => { S2.vals.k = 1 }], [2.4, S2 => { S2.vals.k = 2 }]])
      S.eqFn = S2 => row([atom("a", "7"), ...(S2.vals.k >= 1 ? [atom("s", "\\xrightarrow{\\;\\text{square}\\;}", { col: BLUE }), atom("b", "49")] : []), ...(S2.vals.k >= 2 ? [atom("r", "\\xrightarrow{\\;\\text{square root}\\;}", { col: PINK }), atom("c", "7")] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.0,
  },
  ...bigRoot("w21", Q_W21, 4900, 49, 100, "4900", "100"),
  ...bigRoot("w20", Q_W20, 160000, 16, 10000, "160\\,000", "10\\,000"),
]

// ── 3. Cubes and cube roots ──────────────────────────────────────────────

const twoCubed = (k: number): ENode => row([pw("p", 2, 3), ...(k >= 1 ? [eq(), timesOn("f", 3, 2, k - 1)] : [])])

const Q_W22B = "(b) Evaluate $\\sqrt[3]{1000}$."

const CUBES: Beat[] = [
  {
    id: "cu-intro",
    say: "This is $2^3$. We say $2$ *cubed*. It is three $2$s multiplied.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      S.eqLit = ["pe"]
      at(S, [[1.8, S2 => { S2.vals.k = 1; S2.eqLit = [] }], [2.6, S2 => { S2.vals.k = 2 }], [3.4, S2 => { S2.vals.k = 3 }], [4.2, S2 => { S2.vals.k = 4 }], [5.0, S2 => { S2.vals.k = 6 }]])
      S.eqFn = S2 => twoCubed(Math.min(S2.vals.k, 6))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.6,
  },
  {
    id: "cu-stack",
    say: "$2 \\times 2 \\times 2$ small cubes stack into a cube.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      const C = cubes(S, 2, 0, { big: true, labs: true, rate: 2.2 })
      C.shownD = 0
      later(S, 0.6, S2 => { if (S2.cubes) S2.cubes.shown = 8 })
      S.eqFn = () => twoCubed(6)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.0,
  },
  {
    id: "cu-8",
    say: "So $2^3 = 8$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      cubes(S, 2, 8, { big: true, labs: true })
      S.vals.k = 0
      later(S, 1.0, S2 => { S2.vals.k = 1 })
      S.eqFn = S2 => row([twoCubed(6), ...(S2.vals.k ? [eq("e2"), atom("r", "8")] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3.6,
  },
  ask("cu-3", "What is $3^3$?", S => { alone(S); room(S, true, 2.4) }, {
    answer: 27,
    form: (_S, box) => row([pw("q", 3, 3), eq(), box]),
    slips: [{ v: "9", say: "$3 \\times 3$ is $9$. Now multiply by one more $3$." }, { v: "6", say: "That's $3 \\times 2$. $3^3$ is three $3$s multiplied." }],
    walk: [
      { say: "The small $3$ says three $3$s are multiplied.", tex: "3^3 = 3 \\times 3 \\times 3", show: lit("qe") },
      { say: "$3 \\times 3$ first, then times $3$ again.", tex: "3 \\times 3 = 9", show: S => { cubes(S, 3, 27, { big: true, labs: true }) } },
    ],
    then: S => { const C = cubes(S, 3, 27, { big: true, labs: true, rate: 9 }); C.shownD = 0 },
    // 27 cubes at 9 a second, then a moment to see the whole cube
    wait: 5200,
  }),
  {
    id: "cu-64",
    say: "$4^3 = 4 \\times 4 \\times 4$, which is $64$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      const C = cubes(S, 4, 0, { big: true, labs: true, rate: 11 })
      C.shownD = 0
      later(S, 0.5, S2 => { if (S2.cubes) S2.cubes.shown = 64 })
      S.eqFn = () => row([pw("p", 4, 3), eq(), ...times("f", 3, 4), eq("e2"), atom("r", "64")])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 7.0,
  },
  {
    id: "cu-125",
    say: "$5^3$ is $125$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      const C = cubes(S, 5, 0, { big: true, labs: true, rate: 19 })
      C.shownD = 0
      later(S, 0.5, S2 => { if (S2.cubes) S2.cubes.shown = 125 })
      S.eqFn = () => row([pw("p", 5, 3), eq(), ...times("f", 3, 5), eq("e2"), atom("r", "125")])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 7.4,
  },
  {
    id: "cu-1000",
    say: "And $10^3 = 1000$. Three tens multiplied give three zeros.",
    enter: S => {
      alone(S)
      S.vals.k = 0
      later(S, 1.4, S2 => { S2.vals.k = 1 })
      S.eqFn = S2 => row([pw("t", 10, 3), eq("teq"), ...times("tf", 3, 10), ...(S2.vals.k ? [eq("teq2"), atom("tr", "1000")] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.4,
  },
  watch("cu-root", "The *cube root* goes back. $\\sqrt[3]{8} = 2$, because $2 \\times 2 \\times 2 = 8$.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    cubes(S, 2, 8, { big: true, labs: true })
    S.eqFn = () => row([atom("q", "\\sqrt[3]{8}"), eq(), atom("r", "2")])
    look(S, ["eq"])
  }, 4.8),
  ask("cu-64r", "What is $\\sqrt[3]{64}$?", S => { alone(S); room(S, true, 2.4) }, {
    answer: 4,
    form: (_S, box) => row([atom("q", "\\sqrt[3]{64}"), eq(), box]),
    slips: [{ v: "8", say: "$8 \\times 8 = 64$, but that is two numbers. A cube root needs three the same: $\\square \\times \\square \\times \\square = 64$." }],
    walk: [
      { say: "Which number, three times multiplied, makes $64$?", tex: "\\square \\times \\square \\times \\square = 64", show: lit("q") },
      { say: "Try $3$: $3 \\times 3 \\times 3 = 27$. That is too small.", tex: "3 \\times 3 \\times 3 = 27", show: S => { cubes(S, 3, 27, { big: true, labs: true }) } },
    ],
    then: S => { cubes(S, 4, 64, { big: true, labs: true }) },
  }),
  ...inQuestion(Q_W22B, [
    qIntro("w22b-intro", S => { alone(S); S.eqFn = () => atom("q", "\\sqrt[3]{1000}") }),
    ask("w22b-q1b", "Which number, three times multiplied, makes $1000$?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 10,
      form: (_S, box) => row([atom("q", "\\sqrt[3]{1000}"), eq(), box]),
      slips: [{ v: "100", say: "$100 \\times 100 \\times 100$ is $1\\,000\\,000$. Too big." }],
      walk: [
        { say: "$1000$ has three zeros.", show: lit("q") },
        { say: "Three of the same number, multiplied, give those three zeros.", tex: "\\square \\times \\square \\times \\square = 1000", show: lit("q") },
      ],
    }),
  ]),
]

// ── 4. Other powers ──────────────────────────────────────────────────────

const Q_W22 = "(a) Write $4 \\times 4 \\times 4 \\times 4 \\times 4$ as a power of $4$. (b) Simplify $(\\sqrt{5})^2$."
const fours = (S: Scene, o: { tap?: boolean } = {}): ENode[] => times("f", 5, 4).map(n => (n.k === "a" && !n.op && S.mem[`t-${n.id}`] ? { ...n, col: BLUE } : o.tap && n.k === "a" && !n.op ? { ...n, pulse: true } : n))

const OTHERS: Beat[] = [
  {
    id: "op-34",
    say: "$3^4$ means four $3$s multiplied. Let's work along them.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      const cols = [1, 2, 3, 4].map(k => ({ id: `t${k}`, top: `3^{${k}}`, bot: String(3 ** k) }))
      ladder(S, cols, { shown: 1, arrow: "\\times 3" })
      at(S, [[1.8, S2 => { if (S2.ladder) S2.ladder.shown = 2 }], [3.6, S2 => { if (S2.ladder) S2.ladder.shown = 3 }], [5.4, S2 => { if (S2.ladder) S2.ladder.shown = 4 }]])
      S.eqFn = () => row([pw("p", 3, 4), eq(), ...times("f", 4, 3)])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 7.4,
  },
  ask("op-25", "What is $2^5$?", S => {
    resetBeat(S)
    room(S, true, 2.4)
    ladder(S, [1, 2, 3, 4, 5].map(k => ({ id: `t${k}`, top: `2^{${k}}`, bot: k < 5 ? String(2 ** k) : "?" })), { arrow: "\\times 2" })
  }, {
    answer: 32,
    form: (_S, box) => row([pw("q", 2, 5), eq(), box]),
    slips: [{ v: "10", say: "That's $2 \\times 5$. $2^5$ is five $2$s multiplied." }, { v: "16", say: "That's $2^4$. One more $2$." }],
    walk: [
      { say: "Each step along multiplies by $2$ again.", show: S => { if (S.ladder) S.ladder.lit = 3 } },
      { say: "$2^4$ is $16$. What is $16 \\times 2$?", tex: "2^5 = 16 \\times 2", show: S => { if (S.ladder) S.ladder.lit = 4 } },
    ],
    then: S => { if (S.ladder) S.ladder.cols[4].bot = "32" },
  }),
  ask("op-r4", "$\\sqrt[4]{16}$ means the number that makes $16$ when four of it are multiplied. What is it?", S => {
    resetBeat(S)
    room(S, true, 2.4)
    ladder(S, [1, 2, 3, 4].map(k => ({ id: `t${k}`, top: `2^{${k}}`, bot: String(2 ** k) })), { arrow: "\\times 2" })
  }, {
    answer: 2,
    form: (_S, box) => row([atom("q", "\\sqrt[4]{16}"), eq(), box]),
    slips: [{ v: "4", say: "$4 \\times 4 = 16$, but that is only two $4$s. Four of the same number must make $16$." }],
    walk: [
      { say: "Look along the row for $16$.", show: S => { if (S.ladder) S.ladder.lit = 3 } },
      { say: "Its power says how many of which number make it.", show: S => { if (S.ladder) S.ladder.lit = 3; S.eqLit = ["q"] } },
    ],
  }),
  ...inQuestion(Q_W22, [
    qIntro("w22-intro", S => { alone(S); S.eqFn = S2 => row(fours(S2)) }),
    {
      id: "w22-count",
      say: "How many $4$s are multiplied? Tap each one to count it.",
      enter: S => {
        alone(S)
        for (let i = 0; i < 5; i++) delete S.mem[`t-f${i}`]
        S.vals.n = 0
        S.atomTaps = [0, 1, 2, 3, 4].map(i => `f${i}`)
        S.onAtomTap = (S2, id) => {
          if (S2.mem[`t-${id}`]) return
          S2.mem[`t-${id}`] = 1
          S2.vals.n = (S2.vals.n ?? 0) + 1
          const c = eqCentre(S2.eq, id)
          if (c) S2.tags.push({ key: `n${id}`, at: [c[0], c[1] + S2.eq.drawn * 1.1], tex: String(S2.vals.n), col: BLUE, size: S2.eq.drawn * 0.6 })
          if (S2.vals.n === 5) { S2.got.add("counted"); S2.flashGood = 1; S2.touched = "eq"; S2.atomTaps = null; say(S2, "Five $4$s.", "calm", 600) }
        }
        S.eqFn = S2 => row(fours(S2, { tap: !S2.got.has("counted") }))
        look(S, ["eq"])
      },
      done: S => S.got.has("counted"),
      advanceAfter: 2600,
    },
    ask("w22-q6a", "So write it as a power of $4$.", S => { alone(S); room(S, true, 2.4); for (let i = 0; i < 5; i++) S.mem[`t-f${i}`] = 1 }, {
      answer: 5,
      form: S2 => row([...fours(S2), eq(), pwAsk(S2, "q", 4)]),
      slips: [{ v: "4", say: "Count the $4$s again. There are five." }, { v: "20", say: "That's $4 \\times 5$. The small number counts the $4$s." }],
      walk: [
        { say: "The small number counts how many $4$s are multiplied.", show: lit("f0", "f1", "f2", "f3", "f4") },
        { say: "Count them.", show: lit("qb") },
      ],
    }),
    watch("w22-b", "Here is part (b). $(\\sqrt{5})^2$ means $\\sqrt{5} \\times \\sqrt{5}$.", S => {
      alone(S)
      S.vals.k = 0
      later(S, 1.4, S2 => { eqSlow(S2.eq, 1.4); S2.vals.k = 1 })
      S.eqFn = S2 => row([paren("pp", atom("r", "\\sqrt{5}")), atom("two", "2", { scale: 0.6, raise: 0.75 }), ...(S2.vals.k ? [eq(), atom("a", "\\sqrt{5}"), op("x", "\\times"), atom("b", "\\sqrt{5}")] : [])])
      look(S, ["eq"])
    }, 4.4),
    ask("w22-q6b", "$\\sqrt{5}$ is the number that times itself makes $5$. So what is $\\sqrt{5} \\times \\sqrt{5}$?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 5,
      form: (_S, box) => row([paren("pp", atom("r", "\\sqrt{5}")), atom("two", "2", { scale: 0.6, raise: 0.75 }), eq(), atom("a", "\\sqrt{5}"), op("x", "\\times"), atom("b", "\\sqrt{5}"), eq("e2"), box]),
      slips: [{ v: "25", say: "$25$ is $5^2$. Here it is $\\sqrt{5}$ that is squared." }, { v: "10", say: "That's $5 \\times 2$. Squaring $\\sqrt{5}$ is $\\sqrt{5} \\times \\sqrt{5}$." }],
      walk: [
        { say: "Squaring and finding the square root undo each other.", show: lit("r", "two") },
        { say: "$\\sqrt{5}$ times itself gives back the number under the root.", show: lit("a", "b") },
      ],
    }),
  ]),
]

// ── 5. Exam questions ────────────────────────────────────────────────────

const Q_S19 = "(b) Evaluate $\\sqrt{64} - \\sqrt[3]{125}$."
const Q_W23 = "(a) Evaluate $4^2 + \\sqrt[3]{27}$."
const Q_S22 = "(a) Evaluate $(\\sqrt{9} \\times \\sqrt[3]{64})^2$."
const Q_S23 = "(b) Evaluate $0.5^2$."

/** Two parts worked one at a time, then put together: a op b = [ ]. */
function twoPart(key: string, Q: string, o: {
  head: () => ENode
  a: { tex: string; v: number; ask: string; walk: Walk; slips?: { v: string; say: string }[] }
  b: { tex: string; v: number; ask: string; walk: Walk; slips?: { v: string; say: string }[] }
  sign: "+" | "-"
  last: string
}): Beat[] {
  const total = o.sign === "+" ? o.a.v + o.b.v : o.a.v - o.b.v
  return inQuestion(Q, [
    qIntro(`${key}-intro`, S => { alone(S); S.eqFn = () => o.head() }),
    ask(`${key}-a`, o.a.ask, S => { alone(S); room(S, true, 2.4) }, {
      answer: o.a.v,
      form: (_S, box) => row([atom("pa", o.a.tex), eq(), box]),
      above: () => o.head(),
      slips: o.a.slips,
      walk: o.a.walk,
    }),
    ask(`${key}-b`, o.b.ask, S => { alone(S); room(S, true, 2.4) }, {
      answer: o.b.v,
      form: (_S, box) => row([atom("pb", o.b.tex), eq(), box]),
      above: () => row([atom("pa", o.a.tex), eq("ea"), atom("va", String(o.a.v))]),
      slips: o.b.slips,
      walk: o.b.walk,
    }),
    ask(`${key}-q`, o.last, S => { alone(S); room(S, true, 2.4) }, {
      answer: total,
      form: (_S, box) => row([o.head(), eq(), atom("va", String(o.a.v)), op("s", o.sign === "+" ? "+" : "-"), atom("vb", String(o.b.v)), eq("e2"), box]),
      walk: [
        { say: `Put each part back in its place.`, show: lit("va", "vb") },
        { say: o.sign === "+" ? "Then add them." : "Then take the second away from the first.", tex: `${o.a.v} ${o.sign} ${o.b.v}`, show: lit("s") },
      ],
    }),
  ])
}

const EXAM: Beat[] = [
  ...twoPart("s19", Q_S19, {
    head: () => row([atom("ha", "\\sqrt{64}"), op("hs", "-"), atom("hb", "\\sqrt[3]{125}")]),
    a: { tex: "\\sqrt{64}", v: 8, ask: "Let's take one part at a time. What number times itself makes $64$?", slips: [{ v: "4", say: "$4 \\times 4 \\times 4$ is $64$, but this is a square root: two numbers the same." }], walk: [{ say: "Which number, times itself, makes $64$?", show: lit("pa") }, { say: "Try $7$: $7 \\times 7 = 49$. Too small.", tex: "7 \\times 7 = 49", show: lit("pa") }] },
    b: { tex: "\\sqrt[3]{125}", v: 5, ask: "Which number, three times multiplied, makes $125$?", walk: [{ say: "Three of the same number multiply to $125$.", tex: "\\square \\times \\square \\times \\square = 125", show: lit("pb") }, { say: "Think of the cube numbers: $1$, $8$, $27$, $64$, $125$.", show: S => { cubes(S, 5, 125, { big: true }) } }] },
    sign: "-",
    last: "So what is $\\sqrt{64} - \\sqrt[3]{125}$?",
  }),
  ...twoPart("w23", Q_W23, {
    head: () => row([pw("ha", 4, 2), op("hs", "+"), atom("hb", "\\sqrt[3]{27}")]),
    a: { tex: "4^2", v: 16, ask: "Let's take one part at a time. What is $4^2$?", slips: [{ v: "8", say: "That's $4 \\times 2$. $4^2$ is $4 \\times 4$." }], walk: [{ say: "The small $2$ says two $4$s are multiplied.", tex: "4^2 = 4 \\times 4", show: lit("pa") }, { say: "That makes $4$ rows of $4$.", show: S => { sq(S, 4) } }] },
    b: { tex: "\\sqrt[3]{27}", v: 3, ask: "Which number, three times multiplied, makes $27$?", slips: [{ v: "9", say: "$9 \\times 9 \\times 9$ is far bigger. Three numbers the same must make $27$." }], walk: [{ say: "Three of the same number multiply to $27$.", tex: "\\square \\times \\square \\times \\square = 27", show: lit("pb") }, { say: "$27$ small cubes stack into this cube. Count along one edge.", show: S => { cubes(S, 3, 27, { big: true }) } }] },
    sign: "+",
    last: "So what is $4^2 + \\sqrt[3]{27}$?",
  }),
  ...inQuestion(Q_S22, [
    qIntro("s22-intro", S => { alone(S); S.eqFn = () => s22Head() }),
    ask("s22-9", "Let's work inside the brackets first. What is $\\sqrt{9}$?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 3,
      form: (_S, box) => row([atom("pa", "\\sqrt{9}"), eq(), box]),
      above: () => s22Head(),
      walk: [{ say: "Which number, times itself, makes $9$?", show: lit("pa") }, { say: "$9$ squares make a square. Count along its side.", show: S => { sq(S, 3, { sides: false }) } }],
    }),
    ask("s22-64", "And what is $\\sqrt[3]{64}$?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 4,
      form: (_S, box) => row([atom("pb", "\\sqrt[3]{64}"), eq(), box]),
      above: () => row([atom("pa", "\\sqrt{9}"), eq("ea"), atom("va", "3")]),
      slips: [{ v: "8", say: "$8 \\times 8$ is $64$, but a cube root needs three numbers the same." }],
      walk: [{ say: "Which number, three times multiplied, makes $64$?", tex: "\\square \\times \\square \\times \\square = 64", show: lit("pb") }, { say: "We stacked $64$ cubes earlier. Count along one edge.", show: S => { cubes(S, 4, 64, { big: true }) } }],
    }),
    ask("s22-in", "Now the brackets hold $3 \\times 4$. What is that?", S => { alone(S); room(S, true, 2.4) }, {
      answer: 12,
      form: (_S, box) => row([atom("va", "3"), op("x2", "\\times"), atom("vb", "4"), eq(), box]),
      above: () => row([s22Head(), eq("ea"), paren("p2", row([atom("ua", "3"), op("ux", "\\times"), atom("ub", "4")])), atom("t2", "2", { scale: 0.6, raise: 0.75 })]),
      walk: [{ say: "Each root is replaced by its value.", show: lit("ua", "ub") }, { say: "Multiply what is inside the brackets.", tex: "3 \\times 4", show: lit("va", "vb") }],
    }),
    ask("s22-q13a", "So what is $12^2$?", S => { alone(S); room(S, true, 2.4); splitSq(S, 12, 10, 4) }, {
      answer: 144,
      form: (_S, box) => row([s22Head(), eq(), pw("pc", 12, 2), eq("e2"), box]),
      slips: [{ v: "24", say: "That's $12 \\times 2$. $12^2$ is $12 \\times 12$." }],
      walk: [{ say: "We split $12^2$ into four blocks earlier.", show: S => { splitSq(S, 12, 10, 4) } }, { say: "Add the four blocks.", tex: "100 + 20 + 20 + 4", show: S => { const T = S.tiles; if (T) for (const b of T.blocks) b.pulse = true } }],
    }),
  ]),
  ...inQuestion(Q_S23, [
    qIntro("s23-intro", S => { alone(S); S.eqFn = () => pw("h", "0.5", 2) }),
    {
      id: "s23-half",
      say: "$0.5^2$ is $0.5 \\times 0.5$. This square is one whole, cut into hundredths.",
      enter: S => {
        resetBeat(S)
        room(S, false, 2.4)
        area(S, 10, 10, { blue: 5, pink: 5, cut: true, on: false })
        later(S, 1.6, S2 => { if (S2.area) S2.area.blueOn.t = 1 })
        later(S, 3.2, S2 => { if (S2.area) S2.area.pinkOn.t = 1 })
        later(S, 4.6, S2 => { if (S2.area) S2.area.over.t = 1 })
        S.eqFn = () => row([pw("h", "0.5", 2), eq(), atom("a", "0.5", { col: BLUE }), op("x", "\\times"), atom("b", "0.5", { col: PINK })])
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 6.4,
    },
    ask("s23-q2b", "Half of the columns, and half of those. How many hundredths is that?", S => {
      resetBeat(S)
      room(S, true, 2.4)
      area(S, 10, 10, { blue: 5, pink: 5, cut: true, on: true, over: true, pulse: "over" })
    }, {
      answer: 0.25,
      dec: true,
      form: (_S, box) => row([pw("h", "0.5", 2), eq(), atom("a", "0.5", { col: BLUE }), op("x", "\\times"), atom("b", "0.5", { col: PINK }), eq("e2"), box]),
      slips: [{ v: "1", say: "That's $0.5 + 0.5$, or $0.5 \\times 2$. Squaring is $0.5 \\times 0.5$." }, { v: "2.5", say: "Half of a half is smaller than a half." }, { v: "0.025", say: "Count the white squares again. Each one is a hundredth." }, { v: "25", say: "There are $25$ small squares, but each is a hundredth of the whole." }],
      walk: [
        { say: "The white part is where both halves cross.", show: S => { if (S.area) S.area.pulse = "over" } },
        { say: "It is $5$ by $5$ small squares, and each one is a hundredth.", tex: "5 \\times 5 = 25 \\text{ hundredths}", show: lit("a", "b") },
      ],
    }),
  ]),
]
function s22Head(): ENode {
  return row([paren("hp", row([atom("ha", "\\sqrt{9}"), op("hx", "\\times"), atom("hb", "\\sqrt[3]{64}")])), atom("ht", "2", { scale: 0.6, raise: 0.78 })])
}

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a power says how many of a number are multiplied. A root goes back the other way.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = { numbered: false, lit: null, lines: ["$5^2 = 5 \\times 5 = 25$", "$\\sqrt{25} = 5$", "$2^3 = 2 \\times 2 \\times 2 = 8$", "$\\sqrt[3]{8} = 2$"] }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...SQUARES, ...ROOTS, ...CUBES, ...OTHERS, ...EXAM, ...END]
void CHALK
void QUIET

const PARTS: [string, string][] = [
  ["sq-intro", "Squares"],
  ["rt-pull", "Square roots"],
  ["cu-intro", "Cubes and cube roots"],
  ["op-34", "Other powers"],
  ["s19-intro", "Exam questions"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
