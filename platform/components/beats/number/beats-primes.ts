/**
 * Prime factors (1.1, lesson 2 of 3), on the number board.
 *
 * 12 is split into 3 × 4 on a factor tree, primes are ringed and 4 is split
 * again; a second tree from 2 × 6 ends in the same primes. The student makes
 * trees for 30 and 72 (any split), then writes repeated primes as powers
 * (2 × 2 × 2 is 2³) and types 72 with the power key, and checks it by
 * multiplying back. Exam questions: s21_11 Q6(a) 308, w22_12 Q10(a) 420,
 * s20_12 Q13(a) 108, s25_12 Q10 228 and 228², w14_11 Q4(b) (a prime factor
 * of 268 between 50 and 70). Square numbers: 36 squares make a square; in a
 * square number every prime has a partner; s10_12 Q9(c) (the smallest n for
 * 168n square) and w19_11 Q14(c). Cube numbers: 27 small cubes stack into a
 * cube; primes come in threes; s17_12 Q20(a) (54m a cube) and w24_11 Q14
 * (360n a cube).
 *
 * Colours: the tree chalk, primes ringed yellow, partners added pink, the
 * squares and cubes blue, results white, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, paren, eqSlow, eqCentre, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, PINK, CHALK, YELLOW, GREEN, QUIET, resetBeat, trees, treeRoot, splitNode, restoreTrees, tiles, cubes, later, say, isPrime, primesOf, powTex } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, askProduct, pickBeat, treeWork, leavesRow, stack, lit } from "./kit"

// ── boards ───────────────────────────────────────────────────────────────

type Splits = [string, number, number][]
/** A tree for v, as the student made it (saved under `key`), or else split as `def` says. Every end that is prime is ringed. */
function treeBoard(S: Scene, key: string, v: number, def: Splits, o: { keys?: boolean } = {}) {
  resetBeat(S)
  room(S, o.keys ?? true, 2.4)
  if (!restoreTrees(S, key)) { trees(S); treeRoot(S, "t", v, def, "all") }
  return S.trees!
}
/** The primes of a tree's ends, smallest first. */
const endsOf = (S: Scene) => (S.trees ? Object.values(S.trees.nodes).filter(n => !n.kids).map(n => n.v).sort((a, b) => a - b) : [])

/** Primes multiplied in a line: ids `${id}0`, `${id}1`, ... (ops `${id}x1` ...). */
function prodRow(id: string, ps: number[], o: { pulse?: (i: number) => boolean; col?: (i: number) => string | undefined; from?: (i: number) => Vec | undefined; fly?: number } = {}): ENode {
  const items: ENode[] = []
  ps.forEach((p, i) => {
    if (i) items.push(op(`${id}x${i}`, "\\times"))
    const from = o.from?.(i)
    items.push(atom(`${id}${i}`, String(p), { col: o.col?.(i), pulse: o.pulse?.(i), ...(from ? { from, fly: o.fly ?? 1.0 } : {}) }))
  })
  return row(items)
}
const eqLine = (lead: string, rest: ENode, id = "ld") => row([atom(id, lead), op(`${id}e`, "="), rest])

/** The walk for a product of primes: each prime's ends light up in turn, to count. */
function countWalk(n: number): Walk {
  const ps = [...new Set(primesOf(n))]
  return [
    ...ps.map(p => ({
      say: `Count the $${p}$s at the ends of the tree.`,
      show: (S: Scene) => { const T = S.trees; if (T) for (const nd of Object.values(T.nodes)) nd.pulse = !nd.kids && nd.v === p },
    })),
    { say: "Write each prime once, with how many there are as its power.", tex: "2 \\times 2 \\times 2 = 2^3", show: (S: Scene) => { const T = S.trees; if (T) for (const nd of Object.values(T.nodes)) nd.pulse = !nd.kids } },
  ]
}
/** Make a tree for v: tap a number to split it or ring it, until every end is ringed. */
function treeTask(id: string, text: string, v: number, key: string): Beat {
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      delete S.saved[key]
      trees(S)
      treeRoot(S, "t", v)
      treeWork(S, { save: key })
      look(S)
    },
    done: S => S.got.has("ringed"),
    advanceAfter: 2400,
  }
}

/** A prime factor product to type, with the tree (as the student made it) over it. */
function productAsk(id: string, text: string, n: number, key: string, def: Splits, typed: string): Beat {
  return askProduct(id, text, S => { treeBoard(S, key, n, def) }, {
    n, typed,
    walk: countWalk(n),
    then: S => { if (S.trees) for (const nd of Object.values(S.trees.nodes)) nd.pulse = false },
  })
}

/** The power key glows until it is first pressed. */
function withPowerKey(b: Beat): Beat {
  return {
    ...b,
    enter: S => {
      b.enter(S)
      S.keyHint = ["xⁿ"]
      S.tick = S2 => { if (S2.input?.value.includes("^")) S2.keyHint = [] }
    },
  }
}

// ── 1. Breaking a number into primes ─────────────────────────────────────

const T12: Splits = [["t", 3, 4], ["tr", 2, 2]]

const TREES: Beat[] = [
  {
    id: "split12",
    say: "Let's split $12$ into $3 \\times 4$.",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      trees(S)
      treeRoot(S, "t", 12)
      later(S, 0.9, S2 => splitNode(S2, "t", 3, 4))
      look(S)
    },
    cta: "", ctaAfter: 2.6,
  },
  {
    id: "ring3",
    say: "$3$ is prime, so we ring it.",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      trees(S)
      treeRoot(S, "t", 12, [["t", 3, 4]])
      later(S, 0.8, S2 => { const nd = S2.trees?.nodes.tl; if (nd) nd.ring = S2.time })
      look(S)
    },
    cta: "", ctaAfter: 2.4,
  },
  {
    id: "split4",
    say: "$4$ is not prime. Tap it, then split it.",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      trees(S)
      treeRoot(S, "t", 12, [["t", 3, 4]], ["tl"])
      treeWork(S, { save: "t12" })
      look(S)
    },
    done: S => S.got.has("split-tr"),
    advanceAfter: 1800,
  },
  {
    id: "ring2s",
    say: "Both $2$s are prime. Tap them to ring them.",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      if (!restoreTrees(S, "t12")) { trees(S); treeRoot(S, "t", 12, T12, ["tl"]) }
      treeWork(S, { save: "t12" })
      look(S)
    },
    done: S => S.got.has("ringed"),
    advanceAfter: 2000,
  },
  watch("stop12", "Every end is prime now, so we stop.", S => {
    const T = treeBoard(S, "t12", 12, T12)
    for (const nd of Object.values(T.nodes)) nd.pulse = !nd.kids
    look(S)
  }, 2.6),
  {
    id: "ends12",
    say: "The ends multiply to make $12$.",
    enter: S => {
      treeBoard(S, "t12", 12, T12)
      S.vals.k = 0
      for (let i = 1; i <= 3; i++) later(S, 0.4 + i * 0.7, S2 => { S2.vals.k = i })
      // the ends come down one at a time
      S.eqFn = S2 => (S2.vals.k ? eqLine("12", leavesRow(S2, "t", { from: true, count: S2.vals.k })) : row([atom("ld", "12"), op("lde", "=")]))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3.4,
  },
  {
    id: "other12",
    say: "What if we start with $2 \\times 6$?",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      trees(S)
      treeRoot(S, "a", 12, [["a", 3, 4], ["ar", 2, 2]], "all")
      treeRoot(S, "b", 12)
      later(S, 0.9, S2 => splitNode(S2, "b", 2, 6))
      later(S, 1.9, S2 => { const nd = S2.trees?.nodes.bl; if (nd) nd.ring = S2.time })
      later(S, 2.6, S2 => splitNode(S2, "br", 2, 3))
      later(S, 3.6, S2 => { for (const id of ["brl", "brr"]) { const nd = S2.trees?.nodes[id]; if (nd) nd.ring = S2.time } })
      look(S)
    },
    cta: "", ctaAfter: 4.6,
  },
  watch("same12", "Both trees end in the same primes: $2$, $2$ and $3$.", S => {
    resetBeat(S)
    room(S, true, 2.4)
    trees(S)
    treeRoot(S, "a", 12, [["a", 3, 4], ["ar", 2, 2]], "all")
    treeRoot(S, "b", 12, [["b", 2, 6], ["br", 2, 3]], "all")
    for (const nd of Object.values(S.trees!.nodes)) nd.pulse = !nd.kids
    S.eqFn = () => eqLine("12", prodRow("p", [2, 2, 3]))
    look(S, ["eq"])
  }, 3),
  treeTask("tree30", "Make a tree for $30$. Tap a number to split it or ring it.", 30, "t30"),
  {
    id: "ends30",
    say: "So $30 = 2 \\times 3 \\times 5$.",
    enter: S => {
      treeBoard(S, "t30", 30, [["t", 2, 15], ["tr", 3, 5]])
      S.eqFn = S2 => eqLine("30", leavesRow(S2, "t", { from: true }))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 2.8,
  },
  treeTask("tree72", "Now make one for $72$. Any split works.", 72, "t72"),
  {
    id: "ends72",
    say: "So $72 = 2 \\times 2 \\times 2 \\times 3 \\times 3$.",
    enter: S => {
      treeBoard(S, "t72", 72, [["t", 8, 9], ["tl", 2, 4], ["tlr", 2, 2], ["tr", 3, 3]])
      S.eqFn = S2 => eqLine("72", leavesRow(S2, "t", { from: true }))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3,
  },
]

// ── 2. Writing it with powers ────────────────────────────────────────────

const T72: Splits = [["t", 8, 9], ["tl", 2, 4], ["tlr", 2, 2], ["tr", 3, 3]]
/** 72's primes: in full, then the 2s, then the 3s, folded into powers (stage 0, 1, 2). */
function pow72(S: Scene, stage: number, o: { lit?: "e2" | "e3" | "all" } = {}): ENode {
  const two = stage >= 1 ? [atom("p0", `2^{${o.lit === "e2" ? `\\textcolor{${YELLOW}}{3}` : "3"}}`)] : [atom("p0", "2"), op("px1", "\\times"), atom("p1", "2"), op("px2", "\\times"), atom("p2", "2")]
  const three = stage >= 2 ? [atom("p3", `3^{${o.lit === "e3" ? `\\textcolor{${YELLOW}}{2}` : "2"}}`)] : [atom("p3", "3"), op("px4", "\\times"), atom("p4", "3")]
  return eqLine("72", row([...two, op("px3", "\\times"), ...three]))
}
/** Fold pieces into one: they glide onto `into` as they fade. */
function fold(S: Scene, ids: string[], into: string) {
  const c = eqCentre(S.eq, into)
  if (!c) return
  const to: Record<string, Vec> = {}
  for (const id of ids) to[id] = c
  S.eq.goneTo = to
  eqSlow(S.eq, 1.2)
}

const POWERS: Beat[] = [
  {
    id: "pow2",
    say: "Three $2$s multiplied are written $2^3$.",
    enter: S => {
      treeBoard(S, "t72", 72, T72)
      S.vals.st = 0
      later(S, 1.2, S2 => { fold(S2, ["p1", "p2", "px1", "px2"], "p0"); S2.vals.st = 1 })
      S.eqFn = S2 => pow72(S2, S2.vals.st)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3,
  },
  watch("pow-count", "The small $3$ counts how many $2$s there are.", S => {
    treeBoard(S, "t72", 72, T72)
    for (const nd of Object.values(S.trees!.nodes)) nd.pulse = !nd.kids && nd.v === 2
    S.eqFn = () => pow72(S, 1, { lit: "e2" })
    look(S, ["eq"])
  }, 2.8),
  {
    id: "pow3",
    say: "Two $3$s multiplied are written $3^2$.",
    enter: S => {
      treeBoard(S, "t72", 72, T72)
      S.vals.st = 1
      later(S, 1.2, S2 => { fold(S2, ["p4", "px4"], "p3"); S2.vals.st = 2 })
      S.eqFn = S2 => pow72(S2, S2.vals.st, { lit: S2.vals.st === 2 ? "e3" : undefined })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3,
  },
  watch("pow72", "So $72 = 2^3 \\times 3^2$. We write the primes smallest first.", S => {
    treeBoard(S, "t72", 72, T72)
    S.eqFn = () => pow72(S, 2)
    look(S, ["eq"])
  }, 3),
  withPowerKey(productAsk("type72", "Type $72$ as a product of primes. The $x^n$ key makes a power.", 72, "t72", T72, "2^3*3^2")),
  watch("check2", "Let's check. $2^3 = 2 \\times 2 \\times 2 = 8$.", S => {
    treeBoard(S, "t72", 72, T72)
    S.eqFn = () => stack("w", pow72(S, 2), row([atom("a", "2^3"), op("e", "="), atom("b", "8")]))
    look(S, ["eq"])
  }, 2.6),
  watch("check3", "$3^2 = 3 \\times 3 = 9$.", S => {
    treeBoard(S, "t72", 72, T72)
    S.eqFn = () => stack("w", pow72(S, 2), row([atom("a", "8"), op("x", "\\times"), atom("c", "3^2"), op("e", "="), atom("b", "8"), op("y", "\\times"), atom("d", "9")]))
    look(S, ["eq"])
  }, 2.6),
  watch("check72", "And $8 \\times 9 = 72$, so it is right.", S => {
    treeBoard(S, "t72", 72, T72)
    S.eqFn = () => stack("w", pow72(S, 2), row([atom("b", "8"), op("y", "\\times"), atom("d", "9"), op("e", "="), atom("f", "72", { col: GREEN })]))
    look(S, ["eq"])
  }, 2.6),
  watch("steps", "Here are the steps.", S => {
    resetBeat(S)
    room(S, false, 0)
    S.card = { numbered: true, lit: null, lines: ["Split the number into two numbers that multiply to make it.", "Ring the primes. Split the others again.", "Write the ringed primes, smallest first, with powers.", "Check by multiplying them back."] }
    look(S)
  }, 4),
]

// ── 3. Exam questions ────────────────────────────────────────────────────

const T308: Splits = [["t", 2, 154], ["tr", 2, 77], ["trr", 7, 11]]
const T420: Splits = [["t", 42, 10], ["tl", 6, 7], ["tll", 2, 3], ["tr", 2, 5]]
const T108: Splits = [["t", 4, 27], ["tl", 2, 2], ["tr", 3, 9], ["trr", 3, 3]]
const T228: Splits = [["t", 4, 57], ["tl", 2, 2], ["tr", 3, 19]]
const T268: Splits = [["t", 4, 67], ["tl", 2, 2]]

/** (2² × 3 × 19) × (2² × 3 × 19), the brackets drawn round each, one blue and one pink. */
const twice228 = (): ENode => row([paren("pa", atom("c", powTex(228), { col: BLUE }), BLUE), op("x", "\\times"), paren("pb", atom("d", powTex(228), { col: PINK }), PINK)])

const EXAM: Beat[] = [
  treeTask("s21-tree", "Write $308$ as a product of its prime factors. Start with a tree.", 308, "t308"),
  productAsk("s21-q6", "Now write $308$ as a product of primes.", 308, "t308", T308, "2^2*7*11"),
  treeTask("w22-tree", "Write $420$ as a product of its prime factors.", 420, "t420"),
  productAsk("w22-q10", "Now write $420$ as a product of primes.", 420, "t420", T420, "2^2*3*5*7"),
  treeTask("s20-tree", "Write $108$ as a product of its prime factors.", 108, "t108"),
  productAsk("s20-q13", "Now write $108$ as a product of primes.", 108, "t108", T108, "2^2*3^3"),
  treeTask("s25-tree", "Write $228$ as a product of its prime factors.", 228, "t228"),
  productAsk("s25-q10a", "Now write $228$ as a product of primes.", 228, "t228", T228, "2^2*3*19"),
  watch("s25-sq", "$228^2$ means $228 \\times 228$.", S => {
    treeBoard(S, "t228", 228, T228)
    S.eqFn = () => stack("w", eqLine("228", row([atom("a", powTex(228))]), "l1"), row([atom("b", "228^2"), op("e", "="), twice228()]))
    look(S, ["eq"])
  }, 3),
  askProduct("s25-q10b", "Write $51\\,984$ as a product of primes.", S => { treeBoard(S, "t228", 228, T228) }, {
    n: 51984, typed: "2^4*3^2*19^2",
    form: (_S, box) => row([atom("b", "228^2"), op("e", "="), box]),
    above: () => twice228(),
    walk: [
      { say: "Count the $2$s: two in the blue bracket and two in the pink one.", tex: "2^2 \\times 2^2 = 2^{?}", show: lit("c", "d") },
      { say: "Each prime is there twice as many times as in $228$.", tex: "3 \\times 3 = 3^{?}", show: S => { const T = S.trees; if (T) for (const nd of Object.values(T.nodes)) nd.pulse = !nd.kids } },
    ],
  }),
  watch("w14", "$x$ is between $50$ and $70$, and is a prime factor of $268$.", S => {
    resetBeat(S)
    room(S, true, 2.4)
    trees(S)
    treeRoot(S, "t", 268)
    look(S)
  }, 3),
  treeTask("w14-tree", "Make a tree for $268$.", 268, "t268"),
  ask("w14-q4", "So what is $x$?", S => { treeBoard(S, "t268", 268, T268) }, {
    answer: 67, lead: "x",
    slips: [{ v: "2", say: "$2$ is a prime factor, but it is not between $50$ and $70$." }, { v: "134", say: "$134$ is not prime. It is $2 \\times 67$." }],
    walk: [
      { say: "The ringed ends are the prime factors of $268$.", show: S => { const T = S.trees; if (T) for (const nd of Object.values(T.nodes)) nd.pulse = !nd.kids } },
      { say: "Which of them is between $50$ and $70$?", tex: "50 < x < 70", show: lit("ql") },
    ],
  }),
]

// ── 4. Square numbers ────────────────────────────────────────────────────

/**
 * Primes written in full: the ones given are q0, q1, ...; primes added (pink)
 * are n0, n1, ... and each goes right after the last of its own value, so a
 * prime and its new partner sit side by side and the links never cross.
 */
function pairsRow(lead: string, ps: number[], o: { add?: number[]; lonely?: string[] } = {}): ENode {
  const items: { id: string; p: number; pink: boolean }[] = ps.map((p, i) => ({ id: `q${i}`, p, pink: false }))
  ;(o.add ?? []).forEach((p, i) => {
    let at = -1
    items.forEach((it, j) => { if (it.p === p) at = j })
    items.splice(at + 1, 0, { id: `n${i}`, p, pink: true })
  })
  const row0: ENode[] = []
  items.forEach((it, i) => {
    if (i) row0.push(op(`qx${it.id}`, "\\times"))
    row0.push(atom(it.id, String(it.p), { col: it.pink ? PINK : undefined, pulse: !!o.lonely?.includes(it.id) }))
  })
  return eqLine(lead, row(row0))
}
/** The working is primes in full; `pairs` (ids) are joined underneath (from `at`). */
function pairsBoard(S: Scene, lead: string, ps: number[], o: { pairs?: string[][]; lonely?: string[]; add?: number[]; at?: number } = {}) {
  S.eqFn = () => pairsRow(lead, ps, o)
  S.links = (o.pairs ?? []).map(ids => ({ ids, t0: o.at ?? -99, col: YELLOW }))
}

const SQUARES: Beat[] = [
  watch("sq36", "$36$ squares make a square, $6$ rows of $6$.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    tiles(S, 36, 6, { maxRows: 6, minRows: 6, anchor: "mid", sides: true, appear: true })
    look(S)
  }, 3.6),
  {
    id: "sqnums",
    say: "$1$, $4$, $9$, $16$ and $25$ make squares too.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      const seq = [1, 4, 9, 16, 25]
      S.vals.i = 0
      tiles(S, 1, 1, { maxRows: 5, minRows: 5, anchor: "mid", appear: true })
      seq.forEach((n, i) => { if (i) later(S, i * 1.3, S2 => { S2.vals.i = i; tiles(S2, n, Math.sqrt(n), { maxRows: 5, minRows: 5, anchor: "mid", appear: true }) }) })
      S.eqFn = S2 => row(seq.slice(0, S2.vals.i + 1).flatMap((n, i): ENode[] => [...(i ? [atom(`sc${i}`, ",\\;", { col: QUIET })] : []), atom(`sn${n}`, String(n))]), 0.04)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.4,
  },
  watch("sq-name", "They are *square numbers*: a number times itself.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    tiles(S, 25, 5, { maxRows: 5, minRows: 5, anchor: "mid", sides: true })
    S.eqFn = () => row([atom("a", "5"), op("x", "\\times"), atom("b", "5"), op("e", "="), atom("c", "25")])
    look(S, ["eq"])
  }, 3),
  watch("sq36p", "Here is $36$ as primes.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    tiles(S, 36, 6, { maxRows: 6, minRows: 6, anchor: "mid" })
    pairsBoard(S, "36", [2, 2, 3, 3])
    look(S, ["eq"])
  }, 2.6),
  {
    id: "sq-pairs",
    say: "In a square number, every prime has a partner.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      tiles(S, 36, 6, { maxRows: 6, minRows: 6, anchor: "mid" })
      pairsBoard(S, "36", [2, 2, 3, 3])
      later(S, 0.8, S2 => { S2.links = [{ ids: ["q0", "q1"], t0: S2.time, col: YELLOW }] })
      later(S, 2.0, S2 => { S2.links = [...S2.links, { ids: ["q2", "q3"], t0: S2.time, col: YELLOW }] })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3.4,
  },
  pickBeat("sq72", "Is $72$ a square number?", S => {
    resetBeat(S)
    room(S, true, 2.4)
    pairsBoard(S, "72", [2, 2, 2, 3, 3])
  }, {
    options: ["Yes", "No"], answer: 1, guess: true,
    then: S => {
      later(S, 0.4, S2 => pairsBoard(S2, "72", [2, 2, 2, 3, 3], { pairs: [["q0", "q1"], ["q3", "q4"]], at: S2.time }))
      later(S, 1.6, S2 => { pairsBoard(S2, "72", [2, 2, 2, 3, 3], { pairs: [["q0", "q1"], ["q3", "q4"]], lonely: ["q2"] }); say(S2, "One $2$ has no partner, so $72$ is not a square number.", "calm", 600) })
    },
    after: 4200,
  }),
  watch("s10", "$168 = 2^3 \\times 3 \\times 7$. Let's make $168n$ a square number.", S => {
    resetBeat(S)
    room(S, true, 2.4)
    pairsBoard(S, "168", [2, 2, 2, 3, 7])
    look(S, ["eq"])
  }, 3.2),
  {
    id: "s10-tap",
    say: "Two of the $2$s are partners. Tap each prime that has no partner.",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      pairsBoard(S, "168", [2, 2, 2, 3, 7], { pairs: [["q0", "q1"]] })
      const want = [2, 3, 4]
      const got = new Set<number>()
      S.atomTaps = ["q0", "q1", "q2", "q3", "q4"]
      S.onAtomTap = (S2, id) => {
        const i = Number(id.slice(1))
        if (got.has(i)) return
        if (!want.includes(i)) { say(S2, "That $2$ has a partner already.", "wrong", 3.2); return }
        got.add(i)
        S2.note = null
        pairsBoard(S2, "168", [2, 2, 2, 3, 7], { pairs: [["q0", "q1"]], lonely: [...got].map(i => `q${i}`) })
        if (got.size === want.length) { S2.got.add("done"); S2.flashGood = 1; S2.touched = "eq" }
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 2200,
  },
  {
    id: "s10-add",
    say: "Each one needs a partner of its own.",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      pairsBoard(S, "168n", [2, 2, 2, 3, 7], { pairs: [["q0", "q1"]], lonely: ["q2", "q3", "q4"] })
      later(S, 0.9, S2 => { eqSlow(S2.eq, 1.2); pairsBoard(S2, "168n", [2, 2, 2, 3, 7], { pairs: [["q0", "q1"]], add: [2, 3, 7] }) })
      later(S, 2.4, S2 => pairsBoard(S2, "168n", [2, 2, 2, 3, 7], { pairs: [["q0", "q1"], ["q2", "n0"], ["q3", "n1"], ["q4", "n2"]], add: [2, 3, 7], at: S2.time }))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4,
  },
  ask("s10-q9", "So what is the smallest $n$?", S => {
    resetBeat(S)
    room(S, true, 2.4)
  }, {
    answer: 42, lead: "n",
    above: () => pairsRow("168n", [2, 2, 2, 3, 7], { add: [2, 3, 7] }),
    slips: [{ v: "12", say: "Multiply all three pink primes: $2$, $3$ and $7$." }, { v: "21", say: "Don't forget the pink $2$." }],
    walk: [
      { say: "The pink primes are the ones we added.", show: S => { S.links = [] } },
      { say: "$n$ is the pink primes multiplied.", tex: "n = 2 \\times 3 \\times 7", show: lit("n0", "n1", "n2") },
    ],
  }),
  watch("w19", "$p = 2^3 \\times 3 \\times 5^2$. Find the smallest $N$ that makes $pN$ a square number.", S => {
    resetBeat(S)
    room(S, true, 2.4)
    pairsBoard(S, "p", [2, 2, 2, 3, 5, 5])
    look(S, ["eq"])
  }, 3.4),
  {
    id: "w19-tap",
    say: "Tap each prime that has no partner.",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      pairsBoard(S, "p", [2, 2, 2, 3, 5, 5], { pairs: [["q0", "q1"], ["q4", "q5"]] })
      const want = [2, 3]
      const got = new Set<number>()
      S.atomTaps = ["q0", "q1", "q2", "q3", "q4", "q5"]
      S.onAtomTap = (S2, id) => {
        const i = Number(id.slice(1))
        if (got.has(i)) return
        if (!want.includes(i)) { say(S2, `That $${[2, 2, 2, 3, 5, 5][i]}$ has a partner already.`, "wrong", 3.2); return }
        got.add(i)
        S2.note = null
        pairsBoard(S2, "p", [2, 2, 2, 3, 5, 5], { pairs: [["q0", "q1"], ["q4", "q5"]], lonely: [...got].map(i => `q${i}`) })
        if (got.size === want.length) { S2.got.add("done"); S2.flashGood = 1; S2.touched = "eq" }
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 2200,
  },
  ask("w19-q14c", "So what is the smallest $N$?", S => {
    resetBeat(S)
    room(S, true, 2.4)
  }, {
    answer: 6, lead: "N",
    above: () => pairsRow("pN", [2, 2, 2, 3, 5, 5], { add: [2, 3] }),
    walk: [
      { say: "The pink primes are the partners we added.", show: S => { S.links = [] } },
      { say: "$N$ is the pink primes multiplied.", tex: "N = 2 \\times 3", show: lit("n0", "n1") },
    ],
  }),
]

// ── 5. Cube numbers ──────────────────────────────────────────────────────

const CUBES: Beat[] = [
  {
    id: "cube27",
    say: "$27$ small cubes stack into a big cube.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      const C = cubes(S, 3, 0)
      C.shownD = 0
      later(S, 0.5, S2 => { if (S2.cubes) S2.cubes.shown = 27 })
      look(S)
    },
    cta: "", ctaAfter: 4.4,
  },
  watch("cube-is", "$27 = 3 \\times 3 \\times 3$. It is a *cube number*.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    cubes(S, 3, 27)
    S.eqFn = () => eqLine("27", prodRow("q", [3, 3, 3]))
    look(S, ["eq"])
  }, 3),
  {
    id: "cube-threes",
    say: "In a cube number, the primes come in threes.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      cubes(S, 3, 27)
      S.eqFn = () => eqLine("216", prodRow("q", [2, 2, 2, 3, 3, 3]))
      later(S, 0.9, S2 => { S2.links = [{ ids: ["q0", "q1", "q2"], t0: S2.time, col: YELLOW }] })
      later(S, 2.0, S2 => { S2.links = [...S2.links, { ids: ["q3", "q4", "q5"], t0: S2.time, col: YELLOW }] })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3.4,
  },
  treeTask("s17-tree", "Write $54$ as a product of its prime factors.", 54, "t54"),
  productAsk("s17-q20a", "Now write $54$ as a product of primes.", 54, "t54", [["t", 6, 9], ["tl", 2, 3], ["tr", 3, 3]], "2*3^3"),
  watch("s17-three", "The $3$s make a three already. The $2$ is on its own.", S => {
    resetBeat(S)
    room(S, true, 2.4)
    pairsBoard(S, "54", [2, 3, 3, 3], { pairs: [["q1", "q2", "q3"]], lonely: ["q0"] })
    look(S, ["eq"])
  }, 3),
  {
    id: "s17-add",
    say: "It needs two more $2$s to make a three.",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      pairsBoard(S, "54m", [2, 3, 3, 3], { pairs: [["q1", "q2", "q3"]], lonely: ["q0"] })
      later(S, 0.9, S2 => { eqSlow(S2.eq, 1.2); pairsBoard(S2, "54m", [2, 3, 3, 3], { pairs: [["q1", "q2", "q3"]], add: [2, 2] }) })
      later(S, 2.4, S2 => { S2.links = [...S2.links, { ids: ["q0", "n0", "n1"], t0: S2.time, col: YELLOW }] })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4,
  },
  ask("s17-q20aii", "So what is the smallest $m$?", S => { resetBeat(S); room(S, true, 2.4) }, {
    answer: 4, lead: "m",
    above: () => pairsRow("54m", [2, 3, 3, 3], { add: [2, 2] }),
    slips: [{ v: "2", say: "Two $2$s were added. Multiply both." }],
    walk: [
      { say: "The pink primes are the ones we added.", tex: "2 \\times 2", show: lit("n0", "n1") },
      { say: "$m$ is the pink primes multiplied.", tex: "m = 2 \\times 2", show: lit("ql") },
    ],
  }),
  treeTask("w24-tree", "Write $360$ as a product of its prime factors.", 360, "t360"),
  productAsk("w24-q14a", "Now write $360$ as a product of primes.", 360, "t360", [["t", 36, 10], ["tl", 6, 6], ["tll", 2, 3], ["tlr", 2, 3], ["tr", 2, 5]], "2^3*3^2*5"),
  {
    id: "w24-tap",
    say: "Now make $360n$ a cube number. Tap the primes that are not in a three.",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      pairsBoard(S, "360", [2, 2, 2, 3, 3, 5], { pairs: [["q0", "q1", "q2"]] })
      const want = [3, 4, 5]
      const got = new Set<number>()
      S.atomTaps = ["q0", "q1", "q2", "q3", "q4", "q5"]
      S.onAtomTap = (S2, id) => {
        const i = Number(id.slice(1))
        if (got.has(i)) return
        if (!want.includes(i)) { say(S2, "The $2$s make a three already.", "wrong", 3.2); return }
        got.add(i)
        S2.note = null
        pairsBoard(S2, "360", [2, 2, 2, 3, 3, 5], { pairs: [["q0", "q1", "q2"]], lonely: [...got].map(i => `q${i}`) })
        if (got.size === want.length) { S2.got.add("done"); S2.flashGood = 1; S2.touched = "eq" }
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 2200,
  },
  {
    id: "w24-add",
    say: "The $3$s need one more $3$. The $5$ needs two more $5$s.",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      pairsBoard(S, "360n", [2, 2, 2, 3, 3, 5], { pairs: [["q0", "q1", "q2"]], lonely: ["q3", "q4", "q5"] })
      later(S, 1.0, S2 => { eqSlow(S2.eq, 1.2); pairsBoard(S2, "360n", [2, 2, 2, 3, 3, 5], { pairs: [["q0", "q1", "q2"]], add: [3, 5, 5] }) })
      later(S, 2.5, S2 => { S2.links = [...S2.links, { ids: ["q3", "q4", "n0"], t0: S2.time, col: YELLOW }, { ids: ["q5", "n1", "n2"], t0: S2.time + 0.5, col: YELLOW }] })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.2,
  },
  ask("w24-q14b", "So what is the smallest $n$?", S => { resetBeat(S); room(S, true, 2.4) }, {
    answer: 75, lead: "n",
    above: () => pairsRow("360n", [2, 2, 2, 3, 3, 5], { add: [3, 5, 5] }),
    slips: [{ v: "15", say: "Two $5$s were added. Multiply all three pink primes." }, { v: "25", say: "Don't forget the pink $3$." }],
    walk: [
      { say: "The pink primes are the ones we added: a $3$ and two $5$s.", tex: "3,\\ 5,\\ 5", show: lit("n0", "n1", "n2") },
      { say: "$n$ is the pink primes multiplied.", tex: "n = 3 \\times 5 \\times 5", show: lit("ql") },
    ],
  }),
]

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, every whole number is a product of primes. In a square number they pair up, and in a cube number they come in threes.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.eqFn = () => stack("w", stack("w1", eqLine("72", atom("a", powTex(72)), "l1"), eqLine("36", atom("b", powTex(36)), "l2")), eqLine("27", atom("c", powTex(27)), "l3"))
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...TREES, ...POWERS, ...EXAM, ...SQUARES, ...CUBES, ...END]
void CHALK
void isPrime
void endsOf

const PARTS: [string, string][] = [
  ["split12", "Breaking a number into primes"],
  ["pow2", "Writing it with powers"],
  ["s21-tree", "Exam questions"],
  ["sq36", "Square numbers"],
  ["cube27", "Cube numbers"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = BEATS_LIST
