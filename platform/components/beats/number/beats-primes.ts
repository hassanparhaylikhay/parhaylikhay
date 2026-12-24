/**
 * Prime factors (1.1, lesson 2 of 3), on the number board.
 *
 * 12 is split into 3 × 4 on a factor tree, primes are ringed and 4 is split
 * again; a second tree from 2 × 6 ends in the same primes. The student makes
 * trees for 30 and 72 (any split). Powers, as steps: the 2s are counted one
 * at a time on the tree and in the working, gather slowly into one 2, and
 * the small 3 is written; the same for the 3s; then 72 is typed with the
 * power key and checked. Exam questions, each framed as a question and kept
 * on the board in a card: s21_11 Q6(a) 308, w22_12 Q10(a) 420, s20_12
 * Q13(a) 108, s25_12 Q10 228 and 228² = 51 984 (shown as 228 × 228),
 * w14_11 Q4(b) (a prime factor of 268 between 50 and 70). Square numbers:
 * 36 = 6 × 6 = (2 × 3) × (2 × 3), so its primes come in pairs, one from each
 * 6 (boxes round each pair); s10_12 Q9(c): the lonely primes get dashed
 * boxes, partners slide in, and the pairs split into two equal rows, 84 × 84;
 * w19_11 Q14(c). Cube numbers: 216 = 6 × 6 × 6, primes in threes; s17_12
 * Q20(a) and w24_11 Q14, each ending in three equal rows.
 *
 * Colours: the tree chalk, primes ringed yellow, pairs and threes in yellow
 * boxes, a prime still alone in a dashed pink box, partners added pink, the
 * squares and cubes blue, results white, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, paren, eqSlow, eqCentre, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, PINK, CHALK, YELLOW, ORANGE, GREEN, QUIET, resetBeat, trees, treeRoot, splitNode, restoreTrees, tiles, cubes, later, say, primesOf, powTex } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, askProduct, askValue, pickBeat, treeWork, leavesRow, stack, lit, inQuestion, qIntro, withSay } from "./kit"

// ── boards ───────────────────────────────────────────────────────────────

type Splits = [string, number, number][]
/** A tree for v, as the student made it (saved under `key`), or else split as `def` says. Every end that is prime is ringed. */
function treeBoard(S: Scene, key: string, v: number, def: Splits, o: { keys?: boolean } = {}) {
  resetBeat(S)
  room(S, o.keys ?? true, 2.4)
  if (!restoreTrees(S, key)) { trees(S); treeRoot(S, "t", v, def, "all") }
  return S.trees!
}
/** A tree that has not been split yet: just its number. */
function rootBoard(S: Scene, v: number) {
  resetBeat(S)
  room(S, true, 2.4)
  trees(S)
  treeRoot(S, "t", v)
}

/** Primes multiplied in a line: ids `${id}0`, `${id}1`, ... (ops `${id}x1` ...). */
function prodRow(id: string, ps: number[], o: { pulse?: (i: number) => boolean; col?: (i: number) => string | undefined } = {}): ENode {
  const items: ENode[] = []
  ps.forEach((p, i) => {
    if (i) items.push(op(`${id}x${i}`, "\\times"))
    items.push(atom(`${id}${i}`, String(p), { col: o.col?.(i), pulse: o.pulse?.(i) }))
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
      rootBoard(S, v)
      delete S.saved[key]
      treeWork(S, { save: key })
      look(S)
    },
    done: S => S.got.has("ringed"),
    advanceAfter: 3200,
  }
}
/** A prime factor product to type, with the tree (as the student made it) over it. */
function productAsk(id: string, text: string, n: number, key: string, def: Splits, typed: string, lead?: string): Beat {
  return askProduct(id, text, S => { treeBoard(S, key, n, def) }, {
    n, typed, lead,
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
    enter: S => { rootBoard(S, 12); later(S, 1.2, S2 => splitNode(S2, "t", 3, 4)); look(S) },
    cta: "", ctaAfter: 3.4,
  },
  {
    id: "ring3",
    say: "$3$ is prime, so we ring it.",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      trees(S)
      treeRoot(S, "t", 12, [["t", 3, 4]])
      later(S, 1.0, S2 => { const nd = S2.trees?.nodes.tl; if (nd) nd.ring = S2.time })
      look(S)
    },
    cta: "", ctaAfter: 3.4,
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
    advanceAfter: 2600,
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
    advanceAfter: 3000,
  },
  watch("stop12", "Every end is prime now, so we stop.", S => {
    const T = treeBoard(S, "t12", 12, T12)
    for (const nd of Object.values(T.nodes)) nd.pulse = !nd.kids
    look(S)
  }, 3.2),
  {
    id: "ends12",
    say: "The ends multiply to make $12$.",
    enter: S => {
      treeBoard(S, "t12", 12, T12)
      S.vals.k = 0
      // the ends come down one at a time, each from its place on the tree
      for (let i = 1; i <= 3; i++) later(S, 0.6 + i * 1.3, S2 => { S2.vals.k = i })
      S.eqFn = S2 => (S2.vals.k ? eqLine("12", leavesRow(S2, "t", { from: true, count: S2.vals.k })) : row([atom("ld", "12"), op("lde", "=")]))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.2,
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
      later(S, 1.0, S2 => splitNode(S2, "b", 2, 6))
      later(S, 2.4, S2 => { const nd = S2.trees?.nodes.bl; if (nd) nd.ring = S2.time })
      later(S, 3.4, S2 => splitNode(S2, "br", 2, 3))
      later(S, 4.8, S2 => { for (const id of ["brl", "brr"]) { const nd = S2.trees?.nodes[id]; if (nd) nd.ring = S2.time } })
      look(S)
    },
    cta: "", ctaAfter: 6.2,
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
  }, 3.6),
  treeTask("tree30", "Make a tree for $30$. Tap a number to split it or ring it.", 30, "t30"),
  {
    id: "ends30",
    say: "So $30 = 2 \\times 3 \\times 5$.",
    enter: S => {
      treeBoard(S, "t30", 30, [["t", 2, 15], ["tr", 3, 5]])
      S.vals.k = 0
      for (let i = 1; i <= 3; i++) later(S, 0.6 + i * 1.5, S2 => { S2.vals.k = i })
      S.eqFn = S2 => (S2.vals.k ? eqLine("30", leavesRow(S2, "t", { from: true, count: S2.vals.k })) : row([atom("ld", "30"), op("lde", "=")]))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 7.2,
  },
  treeTask("tree72", "Now make one for $72$. Any split works.", 72, "t72"),
  {
    id: "ends72",
    say: "So $72 = 2 \\times 2 \\times 2 \\times 3 \\times 3$.",
    enter: S => {
      treeBoard(S, "t72", 72, [["t", 8, 9], ["tl", 2, 4], ["tlr", 2, 2], ["tr", 3, 3]])
      S.vals.k = 0
      for (let i = 1; i <= 5; i++) later(S, 0.6 + i * 1.3, S2 => { S2.vals.k = i })
      S.eqFn = S2 => (S2.vals.k ? eqLine("72", leavesRow(S2, "t", { from: true, count: S2.vals.k })) : row([atom("ld", "72"), op("lde", "=")]))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 9.4,
  },
]

// ── 2. Writing it with powers ────────────────────────────────────────────

const T72: Splits = [["t", 8, 9], ["tl", 2, 4], ["tlr", 2, 2], ["tr", 3, 3]]
/**
 * 72's primes in the working. `st` says how far the powers have got: 0 all
 * five written out, 1 the 2s gathered into one 2, 2 that 2 written 2³, 3 the
 * 3s gathered, 4 the 3s written 3². `lit` pulses a piece; `e2`/`e3` light a power.
 */
function pow72(st: number, o: { lit?: string[]; e2?: boolean; e3?: boolean } = {}): ENode {
  const L = new Set(o.lit ?? [])
  const a = (id: string, tex: string, more = {}) => atom(id, tex, { pulse: L.has(id), ...more })
  const two = st >= 2 ? [a("p0", `2^{${o.e2 ? `\\textcolor{${YELLOW}}{3}` : "3"}}`)] : st >= 1 ? [a("p0", "2")] : [a("p0", "2"), op("px1", "\\times"), a("p1", "2"), op("px2", "\\times"), a("p2", "2")]
  const three = st >= 4 ? [a("p3", `3^{${o.e3 ? `\\textcolor{${YELLOW}}{2}` : "2"}}`)] : st >= 3 ? [a("p3", "3")] : [a("p3", "3"), op("px4", "\\times"), a("p4", "3")]
  return eqLine("72", row([...two, op("px3", "\\times"), ...three]))
}
/** Gather pieces of the working into one: each glides onto `into` as it fades, slowly. */
function gather(S: Scene, ids: string[], into: string) {
  const c = eqCentre(S.eq, into)
  if (!c) return
  const to: Record<string, Vec> = {}
  for (const id of ids) { to[id] = c; S.eq.goneFade[id] = 1.7 }
  S.eq.goneTo = to
  eqSlow(S.eq, 1.8, 0.3)
}
/** The ends of the 72 tree with value v, left to right (as the student made it). */
function endsWith(S: Scene, v: number) {
  const T = S.trees
  if (!T) return []
  return Object.values(T.nodes).filter(n => !n.kids && n.v === v).sort((a, b) => (S.labD[`n-${a.id}`]?.[0] ?? 0) - (S.labD[`n-${b.id}`]?.[0] ?? 0))
}
/** Count the ends of value v one at a time: each lights on the tree with its count beside it, and its piece of the working lights too. */
function countEnds(S: Scene, v: number, pieces: string[], st: number) {
  S.vals.k = 0
  pieces.forEach((_, i) => later(S, 0.9 + i * 1.3, S2 => { S2.vals.k = i + 1 }))
  S.tick = S2 => {
    const k = S2.vals.k ?? 0
    const ends = endsWith(S2, v)
    ends.forEach((nd, i) => { nd.pulse = i === k - 1 })
    S2.tags = ends.slice(0, k).map((nd, i) => {
      const p = S2.labD[`n-${nd.id}`] ?? [0, 0]
      return { key: `cnt${i}`, at: [p[0] + 26, p[1] - 24] as Vec, tex: String(i + 1), col: YELLOW, size: 18 }
    })
  }
  S.eqFn = S2 => pow72(st, { lit: (S2.vals.k ?? 0) ? [pieces[(S2.vals.k ?? 1) - 1]] : [] })
}

const POWERS: Beat[] = [
  watch("pow-long", "Writing $2 \\times 2 \\times 2 \\times 3 \\times 3$ is long. Powers make it shorter.", S => {
    treeBoard(S, "t72", 72, T72)
    S.eqFn = () => pow72(0)
    look(S, ["eq"])
  }, 3.6),
  {
    id: "pow-count2",
    say: "First, let's count the $2$s.",
    enter: S => { treeBoard(S, "t72", 72, T72); countEnds(S, 2, ["p0", "p1", "p2"], 0); look(S, ["eq"]) },
    cta: "", ctaAfter: 5.6,
  },
  {
    id: "pow-gather2",
    say: "Three $2$s multiplied together are written as one $2$ with a small $3$.",
    enter: S => {
      treeBoard(S, "t72", 72, T72)
      for (const nd of endsWith(S, 2)) nd.pulse = true
      S.vals.st = 0
      // the three 2s slide together into one, slowly; a moment later the small 3 is written on it
      later(S, 1.4, S2 => { gather(S2, ["p1", "p2", "px1", "px2"], "p0"); S2.vals.st = 1 })
      later(S, 4.0, S2 => { eqSlow(S2.eq, 1.2); S2.vals.st = 2 })
      S.eqFn = S2 => pow72(S2.vals.st, { e2: S2.vals.st >= 2, lit: S2.vals.st === 0 ? ["p0", "p1", "p2"] : [] })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.0,
  },
  watch("pow-small", "The small $3$ is a power. It counts how many $2$s are multiplied.", S => {
    treeBoard(S, "t72", 72, T72)
    for (const nd of endsWith(S, 2)) nd.pulse = true
    S.eqFn = () => pow72(2, { e2: true })
    look(S, ["eq"])
  }, 3.6),
  {
    id: "pow-count3",
    say: "Now count the $3$s.",
    enter: S => { treeBoard(S, "t72", 72, T72); countEnds(S, 3, ["p3", "p4"], 2); look(S, ["eq"]) },
    cta: "", ctaAfter: 4.4,
  },
  {
    id: "pow-gather3",
    say: "Two $3$s multiplied are written $3^2$.",
    enter: S => {
      treeBoard(S, "t72", 72, T72)
      for (const nd of endsWith(S, 3)) nd.pulse = true
      S.vals.st = 2
      later(S, 1.4, S2 => { gather(S2, ["p4", "px4"], "p3"); S2.vals.st = 3 })
      later(S, 4.0, S2 => { eqSlow(S2.eq, 1.2); S2.vals.st = 4 })
      S.eqFn = S2 => pow72(S2.vals.st, { e3: S2.vals.st >= 4, lit: S2.vals.st === 2 ? ["p3", "p4"] : [] })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.0,
  },
  watch("pow72", "So $72 = 2^3 \\times 3^2$. We write the primes smallest first.", S => {
    treeBoard(S, "t72", 72, T72)
    S.eqFn = () => pow72(4)
    look(S, ["eq"])
  }, 3.6),
  withPowerKey(productAsk("type72", "Type $72$ as a product of primes. The $x^n$ key makes a power.", 72, "t72", T72, "2^3*3^2")),
  watch("check2", "Let's check. $2^3 = 2 \\times 2 \\times 2 = 8$.", S => {
    treeBoard(S, "t72", 72, T72)
    S.eqFn = () => stack("w", pow72(4), row([atom("a", "2^3"), op("e", "="), atom("b", "8")]))
    look(S, ["eq"])
  }, 3.4),
  watch("check3", "$3^2 = 3 \\times 3 = 9$.", S => {
    treeBoard(S, "t72", 72, T72)
    S.eqFn = () => stack("w", pow72(4), row([atom("b", "8"), op("x", "\\times"), atom("c", "3^2"), op("e", "="), atom("b2", "8"), op("y", "\\times"), atom("d", "9")]))
    look(S, ["eq"])
  }, 3.4),
  watch("check72", "And $8 \\times 9 = 72$, so it is right.", S => {
    treeBoard(S, "t72", 72, T72)
    S.eqFn = () => stack("w", pow72(4), row([atom("b2", "8"), op("y", "\\times"), atom("d", "9"), op("e", "="), atom("f", "72", { col: GREEN })]))
    look(S, ["eq"])
  }, 3.4),
  watch("steps", "Here are the steps.", S => {
    resetBeat(S)
    room(S, false, 0)
    S.card = { numbered: true, lit: null, lines: ["Split the number into two numbers that multiply to make it.", "Ring the primes. Split the others again.", "Write the ringed primes, smallest first, with powers.", "Check by multiplying them back."] }
    look(S)
  }, 5),
]

// ── 3. Exam questions ────────────────────────────────────────────────────

const T308: Splits = [["t", 2, 154], ["tr", 2, 77], ["trr", 7, 11]]
const T420: Splits = [["t", 42, 10], ["tl", 6, 7], ["tll", 2, 3], ["tr", 2, 5]]
const T108: Splits = [["t", 4, 27], ["tl", 2, 2], ["tr", 3, 9], ["trr", 3, 3]]
const T228: Splits = [["t", 4, 57], ["tl", 2, 2], ["tr", 3, 19]]
const T268: Splits = [["t", 4, 67], ["tl", 2, 2]]

/** (2² × 3 × 19) × (2² × 3 × 19), the brackets drawn round each, one blue and one pink. */
const twice228 = (): ENode => row([paren("pa", atom("c", powTex(228), { col: BLUE }), BLUE), op("x", "\\times"), paren("pb", atom("d", powTex(228), { col: PINK }), PINK)])

/** A question that asks for one number as a product of primes: intro, tree, then the answer. */
function primeQuestion(key: string, n: number, def: Splits, typed: string): Beat[] {
  return inQuestion(`Write $${n}$ as a product of its prime factors.`, [
    qIntro(`${key}-intro`, S => rootBoard(S, n)),
    treeTask(`${key}-tree`, `Let's start with a factor tree for $${n}$.`, n, `t${n}`),
    productAsk(`${key}-q`, `Now write $${n}$ as a product of its primes, with powers.`, n, `t${n}`, def, typed),
  ])
}

const Q228 = "(a) Write $228$ as a product of its prime factors. (b) $228^2 = 51\\,984$. Write $51\\,984$ as a product of its prime factors."
const Q268 = "$x$ is an integer between $50$ and $70$. Write down the value of $x$ when $x$ is a prime factor of $268$."

const EXAM: Beat[] = [
  ...primeQuestion("s21", 308, T308, "2^2*7*11"),
  ...primeQuestion("w22", 420, T420, "2^2*3*5*7"),
  ...primeQuestion("s20", 108, T108, "2^2*3^3"),
  ...inQuestion(Q228, [
    qIntro("s25-intro", S => rootBoard(S, 228)),
    treeTask("s25-tree", "Part (a) first. Let's make a tree for $228$.", 228, "t228"),
    productAsk("s25-q10a", "Now write $228$ as a product of its primes.", 228, "t228", T228, "2^2*3*19"),
    watch("s25-b", "Part (b) tells us that $228^2 = 51\\,984$.", S => {
      treeBoard(S, "t228", 228, T228)
      S.eqFn = () => row([atom("n", "51\\,984", { pulse: true }), op("e", "="), atom("s", "228^2", { pulse: true })])
      look(S, ["eq"])
    }, 3.6),
    watch("s25-sq", "$228^2$ means $228 \\times 228$.", S => {
      treeBoard(S, "t228", 228, T228)
      S.eqFn = () => row([atom("n", "51\\,984"), op("e", "="), atom("s", "228^2"), op("e2", "="), atom("a1", "228", { col: BLUE }), op("ax", "\\times"), atom("a2", "228", { col: PINK })])
      look(S, ["eq"])
    }, 3.6),
    watch("s25-twice", "Each $228$ is $2^2 \\times 3 \\times 19$, so $51\\,984$ is those primes twice over.", S => {
      treeBoard(S, "t228", 228, T228)
      S.eqFn = () => stack("w", row([atom("n", "51\\,984"), op("e", "="), atom("a1", "228", { col: BLUE }), op("ax", "\\times"), atom("a2", "228", { col: PINK })]), row([atom("n2", "51\\,984"), op("e2", "="), twice228()]))
      look(S, ["eq"])
    }, 4.2),
    askProduct("s25-q10b", "So what is $51\\,984$ as a product of primes?", S => { treeBoard(S, "t228", 228, T228) }, {
      n: 51984, typed: "2^4*3^2*19^2", lead: "51\\,984",
      above: () => row([atom("n2", "51\\,984"), op("e2", "="), twice228()]),
      walk: [
        { say: "Count the $2$s: two in the blue bracket and two in the pink one.", tex: "2^2 \\times 2^2 = 2^{?}", show: lit("c", "d") },
        { say: "Each prime is there twice as many times as in $228$.", tex: "3 \\times 3 = 3^{?}", show: S => { const T = S.trees; if (T) for (const nd of Object.values(T.nodes)) nd.pulse = !nd.kids } },
      ],
    }),
  ]),
  ...inQuestion(Q268, [
    qIntro("w14-intro", S => rootBoard(S, 268)),
    treeTask("w14-tree", "To find $x$, we need the prime factors of $268$. Let's make its tree.", 268, "t268"),
    watch("w14-primes", "So the prime factors of $268$ are $2$ and $67$.", S => {
      const T = treeBoard(S, "t268", 268, T268)
      for (const nd of Object.values(T.nodes)) nd.pulse = !nd.kids
      look(S)
    }, 3.4),
    ask("w14-q4", "So what is $x$, the prime factor of $268$ between $50$ and $70$?", S => { treeBoard(S, "t268", 268, T268) }, {
      answer: 67, lead: "x",
      slips: [{ v: "2", say: "$2$ is a prime factor, but it is not between $50$ and $70$." }, { v: "134", say: "$134$ is not prime. It is $2 \\times 67$." }],
      walk: [
        { say: "The ringed ends are the prime factors of $268$.", show: S => { const T = S.trees; if (T) for (const nd of Object.values(T.nodes)) nd.pulse = !nd.kids } },
        { say: "Which of them is between $50$ and $70$?", tex: "50 < x < 70", show: lit("ql") },
      ],
    }),
  ]),
]

// ── groups of primes: pairs and threes in boxes ──────────────────────────

/** A prime in the working: its id (q given, n added, s a slot still to fill), what it shows, its colour. */
type GItem = { id: string; tex: string; col?: string }
/** Primes kept together: "full" a pair or three (yellow box), "open" still waiting for partners (dashed pink box), none no box. */
type Group = { items: GItem[]; box?: "full" | "open" }
const given = (id: string, p: number, col?: string): GItem => ({ id, tex: String(p), col })
const added = (id: string, p: number): GItem => ({ id, tex: String(p), col: PINK })
const slot = (id: string): GItem => ({ id, tex: "?", col: PINK })

/** The groups in a line, × between every prime, a little more room between groups. */
function groupLine(lead: string, groups: Group[], o: { bare?: boolean } = {}): ENode {
  const items: ENode[] = []
  groups.forEach((g, i) => {
    g.items.forEach((it, j) => {
      if (i || j) {
        if (j === 0) items.push(atom(`gs${it.id}a`, "\\,"))
        // bare: the × signs have gone, their room kept, so the primes stay put
        items.push(o.bare ? op(`gp${it.id}`, "\\phantom{\\times}") : op(`gx${it.id}`, "\\times"))
        if (j === 0) items.push(atom(`gs${it.id}b`, "\\,"))
      }
      items.push(atom(it.id, it.tex, { col: it.col }))
    })
  })
  return eqLine(lead, row(items))
}
/** Put the groups on the board: the working and the boxes round them (each box from `t0`). */
function groupBoard(S: Scene, lead: string, groups: Group[], t0 = -99) {
  S.eqFn = () => groupLine(lead, groups)
  S.boxes = groups.filter(g => g.box).map(g => ({ ids: g.items.map(it => it.id), col: g.box === "full" ? YELLOW : PINK, dashed: g.box === "open", t0 }))
}
/**
 * The primes shared out into equal rows (two for a square, three for a cube):
 * row r takes the r-th prime of every group. Each row then equals `each`.
 */
/** stage 1: the primes in their rows, the × signs not yet written; 2: with the × signs; 3: and each row's value. */
function rowsLine(lead: string, groups: Group[], k: number, each: number, stage: 1 | 2 | 3): ENode {
  const rows: ENode[] = []
  for (let r = 0; r < k; r++) {
    const items: ENode[] = []
    groups.forEach((g, i) => {
      const it = g.items[r]
      if (i) items.push(stage >= 2 ? op(`rx${it.id}`, "\\times") : op(`rp${it.id}`, "\\phantom{\\times}"))
      items.push(atom(it.id, it.tex, { col: it.col }))
    })
    // each row's "= value" keeps its room from the start, so nothing shifts when it is written
    if (stage >= 3) items.push(op(`re${r}`, "="), atom(`rv${r}`, String(each), { col: CHALK }))
    else items.push(op(`rq${r}`, "\\phantom{=}"), atom(`rw${r}`, `\\phantom{${each}}`))
    rows.push(row(items))
  }
  const body = rows.slice(1).reduce((acc, rw, i) => stack(`rs${i}`, acc, rw), rows[0])
  return row([atom("ld", lead), op("lde", "="), body])
}

/** A question's steps where primes are grouped: see each group, tap those that are short, partners slide in. */
function tapShort(id: string, text: string, lead: string, before: Group[], after: (tapped: Set<string>) => Group[], wantIds: string[], need: number, note: string): Beat {
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      const got = new Set<string>()
      groupBoard(S, lead, before)
      S.atomTaps = before.flatMap(g => g.items.map(it => it.id))
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("done") || got.has(aid)) return
        if (!wantIds.includes(aid)) { say(S2, note, "wrong", 3.4); return }
        got.add(aid)
        S2.note = null
        eqSlow(S2.eq, 1.2, 0.3)
        // boxes already shown keep their time, so only the new one grows in
        const had = new Map(S2.boxes.map(bx => [bx.ids.join(), bx.t0]))
        groupBoard(S2, lead, after(got), S2.time + 0.3)
        S2.boxes = S2.boxes.map(bx => (had.has(bx.ids.join()) ? { ...bx, t0: had.get(bx.ids.join())! } : bx))
        if (got.size >= need) { S2.got.add("done"); S2.flashGood = 1; S2.touched = "eq" }
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 3200,
  }
}

// ── 4. Square numbers ────────────────────────────────────────────────────

/** 36 as (2 × 3) × (2 × 3): ids a for the first 6 (blue), b for the second (pink). */
const sixes36 = (): ENode => eqLine("36", row([paren("p1", row([atom("a0", "2", { col: BLUE }), op("ax", "\\times"), atom("a1", "3", { col: BLUE })]), BLUE), op("x", "\\times"), paren("p2", row([atom("b0", "2", { col: PINK }), op("bx", "\\times"), atom("b1", "3", { col: PINK })]), PINK)]))
const PAIRS36: Group[] = [{ items: [given("a0", 2, BLUE), given("b0", 2, PINK)], box: "full" }, { items: [given("a1", 3, BLUE), given("b1", 3, PINK)], box: "full" }]

const Q168 = "Written as a product of prime factors, $168 = 2^3 \\times 3 \\times 7$. Find the smallest positive integer, $n$, such that $168n$ is a square number."
const G168 = {
  full: (): Group[] => [{ items: [given("q0", 2), given("q1", 2)], box: "full" }, { items: [given("q2", 2)] }, { items: [given("q3", 3)] }, { items: [given("q4", 7)] }],
  open: (t: Set<string>): Group[] => [
    { items: [given("q0", 2), given("q1", 2)], box: "full" },
    t.has("q2") ? { items: [given("q2", 2), slot("s0")], box: "open" } : { items: [given("q2", 2)] },
    t.has("q3") ? { items: [given("q3", 3), slot("s1")], box: "open" } : { items: [given("q3", 3)] },
    t.has("q4") ? { items: [given("q4", 7), slot("s2")], box: "open" } : { items: [given("q4", 7)] },
  ],
  done: (): Group[] => [{ items: [given("q0", 2), given("q1", 2)], box: "full" }, { items: [given("q2", 2), added("n0", 2)], box: "full" }, { items: [given("q3", 3), added("n1", 3)], box: "full" }, { items: [given("q4", 7), added("n2", 7)], box: "full" }],
}
const Qp = "$p = 2^3 \\times 3 \\times 5^2$. Find the smallest integer $N$, such that $pN$ is a square number."
const Gp = {
  full: (): Group[] => [{ items: [given("q0", 2), given("q1", 2)], box: "full" }, { items: [given("q2", 2)] }, { items: [given("q3", 3)] }, { items: [given("q4", 5), given("q5", 5)], box: "full" }],
  open: (t: Set<string>): Group[] => [
    { items: [given("q0", 2), given("q1", 2)], box: "full" },
    t.has("q2") ? { items: [given("q2", 2), slot("s0")], box: "open" } : { items: [given("q2", 2)] },
    t.has("q3") ? { items: [given("q3", 3), slot("s1")], box: "open" } : { items: [given("q3", 3)] },
    { items: [given("q4", 5), given("q5", 5)], box: "full" },
  ],
  done: (): Group[] => [{ items: [given("q0", 2), given("q1", 2)], box: "full" }, { items: [given("q2", 2), added("n0", 2)], box: "full" }, { items: [given("q3", 3), added("n1", 3)], box: "full" }, { items: [given("q4", 5), given("q5", 5)], box: "full" }],
}

/** Write a number's powers out in full: the power splits into its primes, which slide out of it; with `box`, the full groups are then boxed. */
function unfold(id: string, text: string, lead: string, powers: ENode, full: Group[], o: { box?: boolean } = {}): Beat {
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      S.eqFn = () => eqLine(lead, powers)
      later(S, 1.4, S2 => { eqSlow(S2.eq, 1.8, 0.3); groupBoard(S2, lead, full.map(g => ({ items: g.items }))) })
      if (o.box) later(S, 3.8, S2 => groupBoard(S2, lead, full, S2.time))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: o.box ? 5.6 : 4.2,
  }
}

const SQUARES: Beat[] = [
  watch("sq36", "$36$ squares make a square, $6$ rows of $6$.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    tiles(S, 36, 6, { maxRows: 6, minRows: 6, anchor: "mid", sides: true, appear: true })
    look(S)
  }, 4.6),
  {
    id: "sqnums",
    say: "$1$, $4$, $9$, $16$ and $25$ make squares too.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      const seq = [1, 4, 9, 16, 25]
      S.vals.i = 0
      tiles(S, 1, 1, { maxRows: 5, minRows: 5, anchor: "mid", appear: true })
      seq.forEach((n, i) => { if (i) later(S, i * 1.9, S2 => { S2.vals.i = i; tiles(S2, n, Math.sqrt(n), { maxRows: 5, minRows: 5, anchor: "mid", appear: true }) }) })
      S.eqFn = S2 => row(seq.slice(0, S2.vals.i + 1).flatMap((n, i): ENode[] => [...(i ? [atom(`sc${i}`, ",\\;", { col: QUIET })] : []), atom(`sn${n}`, String(n))]), 0.04)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 9.6,
  },
  watch("sq-name", "They are *square numbers*: a number times itself.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    tiles(S, 25, 5, { maxRows: 5, minRows: 5, anchor: "mid", sides: true })
    S.eqFn = () => row([atom("a", "5"), op("x", "\\times"), atom("b", "5"), op("e", "="), atom("c", "25")])
    look(S, ["eq"])
  }, 3.6),
  {
    id: "sq36-six",
    say: "$36$ is $6 \\times 6$, and each $6$ is $2 \\times 3$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      tiles(S, 36, 6, { maxRows: 6, minRows: 6, anchor: "mid", sides: true })
      S.vals.st = 0
      later(S, 1.8, S2 => { eqSlow(S2.eq, 1.8, 0.3); S2.vals.st = 1 })
      S.eqFn = S2 => (S2.vals.st ? sixes36() : eqLine("36", row([atom("s1", "6", { col: BLUE }), op("x", "\\times"), atom("s2", "6", { col: PINK })])))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.0,
  },
  {
    id: "sq36-pairs",
    say: "So each prime of $36$ comes twice: once from each $6$. They make pairs.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      tiles(S, 36, 6, { maxRows: 6, minRows: 6, anchor: "mid" })
      S.eqFn = () => sixes36()
      // the 2s come together, then the 3s, and a box closes round each pair
      later(S, 1.2, S2 => { eqSlow(S2.eq, 1.8, 0.3); S2.eqFn = () => groupLine("36", PAIRS36.map(g => ({ items: g.items }))) })
      later(S, 3.4, S2 => { S2.boxes = [{ ids: ["a0", "b0"], col: YELLOW, t0: S2.time }] })
      later(S, 4.4, S2 => { S2.boxes = [...S2.boxes, { ids: ["a1", "b1"], col: YELLOW, t0: S2.time }] })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.2,
  },
  watch("sq-rule", "In a square number, every prime has a partner.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    tiles(S, 36, 6, { maxRows: 6, minRows: 6, anchor: "mid" })
    groupBoard(S, "36", PAIRS36)
    look(S, ["eq"])
  }, 3.4),
  pickBeat("sq72", "Is $72$ a square number? Here are its primes.", S => {
    resetBeat(S)
    room(S, true, 2.4)
    groupBoard(S, "72", [{ items: [given("q0", 2), given("q1", 2), given("q2", 2)] }, { items: [given("q3", 3), given("q4", 3)] }])
  }, {
    options: ["Yes", "No"], answer: 1, guess: true,
    then: S => {
      later(S, 0.4, S2 => { eqSlow(S2.eq, 1.4, 0.3); groupBoard(S2, "72", [{ items: [given("q0", 2), given("q1", 2)], box: "full" }, { items: [given("q2", 2)], box: "open" }, { items: [given("q3", 3), given("q4", 3)], box: "full" }], S2.time + 0.6) })
      later(S, 2.4, S2 => say(S2, "One $2$ has no partner, so $72$ is not a square number.", "calm", 600))
    },
    after: 5200,
  }),
  // s10_12 Q9(c)
  ...inQuestion(Q168, [
    qIntro("s10-intro", S => { resetBeat(S); room(S, true, 2.4); S.eqFn = () => eqLine("168", atom("pw", "2^3 \\times 3 \\times 7")) }),
    unfold("s10-full", "First, let's write $168$ with every prime in full.", "168", atom("pw", "2^3 \\times 3 \\times 7"), G168.full()),
    {
      id: "s10-pair",
      say: "Two of the $2$s make a pair.",
      enter: S => { resetBeat(S); room(S, true, 2.4); groupBoard(S, "168", G168.full().map(g => ({ items: g.items }))); later(S, 0.9, S2 => groupBoard(S2, "168", G168.full(), S2.time)); look(S, ["eq"]) },
      cta: "", ctaAfter: 3.4,
    },
    tapShort("s10-tap", "Tap each prime that has no partner.", "168", G168.full(), G168.open, ["q2", "q3", "q4"], 3, "That $2$ is in a pair already."),
    {
      id: "s10-add",
      say: "Each needs a partner. Multiplying by $n$ must give them these partners.",
      enter: S => {
        resetBeat(S)
        room(S, true, 2.4)
        groupBoard(S, "168", G168.open(new Set(["q2", "q3", "q4"])))
        // one partner slides in at a time, and its box closes
        later(S, 1.2, S2 => { eqSlow(S2.eq, 1.4, 0.3); groupBoard(S2, "168n", G168.done()) })
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 4.4,
    },
    {
      id: "s10-rows",
      say: "Now share out every pair: one to the top row, one to the bottom row.",
      enter: S => {
        resetBeat(S)
        room(S, true, 2.4)
        groupBoard(S, "168n", G168.done())
        // the × signs and boxes go first; then each prime glides straight to its row; then the × signs are written back; then each row's value
        later(S, 1.2, S2 => { S2.boxes = []; S2.eqFn = () => groupLine("168n", G168.done(), { bare: true }) })
        later(S, 2.6, S2 => { eqSlow(S2.eq, 2.2, 0.3, true); S2.eqFn = () => rowsLine("168n", G168.done(), 2, 84, 1) })
        later(S, 5.6, S2 => { S2.eqFn = () => rowsLine("168n", G168.done(), 2, 84, 2) })
        later(S, 7.2, S2 => { eqSlow(S2.eq, 1.4, 0.3); S2.eqFn = () => rowsLine("168n", G168.done(), 2, 84, 3) })
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 9.6,
    },
    watch("s10-square", "Both rows are $84$, so $168n = 84 \\times 84$. It is a square number.", S => {
      resetBeat(S)
      room(S, true, 2.4)
      S.eqFn = () => stack("w", rowsLine("168n", G168.done(), 2, 84, 3), row([atom("l2", "168n"), op("e2", "="), atom("r2", "84 \\times 84")]))
      look(S, ["eq"])
    }, 4.0),
    askValue("s10-q9", "So what is the smallest $n$ that makes $168n$ a square number?", S => { resetBeat(S); room(S, true, 2.4); groupBoard(S, "168n", G168.done()) }, {
      answer: 42, lead: "n", typed: "2*3*7",
      slips: [{ v: "12", say: "Multiply all three pink primes: $2$, $3$ and $7$." }, { v: "21", say: "Don't forget the pink $2$." }],
      walk: [
        { say: "The pink primes are the partners we added.", show: lit("n0", "n1", "n2") },
        { say: "$n$ is the pink primes multiplied.", tex: "n = 2 \\times 3 \\times 7", show: lit("ql") },
      ],
    }),
  ]),
  // w19_11 Q14(c)
  ...inQuestion(Qp, [
    qIntro("w19-intro", S => { resetBeat(S); room(S, true, 2.4); S.eqFn = () => eqLine("p", atom("pw", "2^3 \\times 3 \\times 5^2")) }),
    unfold("w19-full", "Let's write $p$ with every prime in full, and box the pairs.", "p", atom("pw", "2^3 \\times 3 \\times 5^2"), Gp.full(), { box: true }),
    tapShort("w19-tap", "Tap each prime that has no partner.", "p", Gp.full(), Gp.open, ["q2", "q3"], 2, "That one is in a pair already."),
    {
      id: "w19-add",
      say: "Each needs a partner. Multiplying by $N$ must give them.",
      enter: S => {
        resetBeat(S)
        room(S, true, 2.4)
        groupBoard(S, "p", Gp.open(new Set(["q2", "q3"])))
        later(S, 1.2, S2 => { eqSlow(S2.eq, 1.4, 0.3); groupBoard(S2, "pN", Gp.done()) })
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 4.4,
    },
    askValue("w19-q14c", "So what is the smallest $N$ that makes $pN$ a square number?", S => { resetBeat(S); room(S, true, 2.4); groupBoard(S, "pN", Gp.done()) }, {
      answer: 6, lead: "N", typed: "2*3",
      walk: [
        { say: "The pink primes are the partners we added.", show: lit("n0", "n1") },
        { say: "$N$ is the pink primes multiplied.", tex: "N = 2 \\times 3", show: lit("ql") },
      ],
    }),
  ]),
]

// ── 5. Cube numbers ──────────────────────────────────────────────────────

/** 216 as (2 × 3) × (2 × 3) × (2 × 3): a blue, b pink, c orange. */
const sixes216 = (): ENode => eqLine("216", row(["a", "b", "c"].flatMap((k, i): ENode[] => {
  const col = [BLUE, PINK, ORANGE][i]
  return [...(i ? [op(`x${k}`, "\\times")] : []), paren(`p${k}`, row([atom(`${k}0`, "2", { col }), op(`${k}x`, "\\times"), atom(`${k}1`, "3", { col })]), col)]
})))
const THREES216: Group[] = [{ items: [given("a0", 2, BLUE), given("b0", 2, PINK), given("c0", 2, ORANGE)], box: "full" }, { items: [given("a1", 3, BLUE), given("b1", 3, PINK), given("c1", 3, ORANGE)], box: "full" }]

const Q54 = "(i) Write $54$ as the product of its prime factors. (ii) Find the smallest possible integer $m$ such that $54m$ is a cube number."
const G54 = {
  full: (): Group[] => [{ items: [given("q0", 2)] }, { items: [given("q1", 3), given("q2", 3), given("q3", 3)], box: "full" }],
  open: (t: Set<string>): Group[] => [t.has("q0") ? { items: [given("q0", 2), slot("s0"), slot("s1")], box: "open" } : { items: [given("q0", 2)] }, { items: [given("q1", 3), given("q2", 3), given("q3", 3)], box: "full" }],
  done: (): Group[] => [{ items: [given("q0", 2), added("n0", 2), added("n1", 2)], box: "full" }, { items: [given("q1", 3), given("q2", 3), given("q3", 3)], box: "full" }],
}
const Q360 = "(a) Write $360$ as a product of its prime factors. (b) Find the smallest positive integer $n$ such that $360n$ is a cube number."
const G360 = {
  full: (): Group[] => [{ items: [given("q0", 2), given("q1", 2), given("q2", 2)], box: "full" }, { items: [given("q3", 3), given("q4", 3)] }, { items: [given("q5", 5)] }],
  open: (t: Set<string>): Group[] => [
    { items: [given("q0", 2), given("q1", 2), given("q2", 2)], box: "full" },
    t.has("q3") || t.has("q4") ? { items: [given("q3", 3), given("q4", 3), slot("s0")], box: "open" } : { items: [given("q3", 3), given("q4", 3)] },
    t.has("q5") ? { items: [given("q5", 5), slot("s1"), slot("s2")], box: "open" } : { items: [given("q5", 5)] },
  ],
  done: (): Group[] => [{ items: [given("q0", 2), given("q1", 2), given("q2", 2)], box: "full" }, { items: [given("q3", 3), given("q4", 3), added("n0", 3)], box: "full" }, { items: [given("q5", 5), added("n1", 5), added("n2", 5)], box: "full" }],
}

/** Taps on the 3s count as one: tapping either 3 opens the group of 3s. */
function tapShort360(): Beat {
  const b = tapShort("w24-tap", "Tap the primes that are not in a full three.", "360", G360.full(), G360.open, ["q3", "q4", "q5"], 3, "The $2$s make a three already.")
  return {
    ...b,
    enter: S => {
      b.enter(S)
      const inner = S.onAtomTap!
      const opened = new Set<string>()
      S.onAtomTap = (S2, aid) => {
        // the two 3s are one group: a tap on either opens it, and counts both
        if (aid === "q3" || aid === "q4") { if (opened.has("3")) return; opened.add("3"); inner(S2, "q3"); inner(S2, "q4"); return }
        inner(S2, aid)
      }
    },
  }
}

const CUBES: Beat[] = [
  {
    id: "cube27",
    say: "$27$ small cubes stack into a big cube.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      const C = cubes(S, 3, 0)
      C.shownD = 0
      later(S, 0.6, S2 => { if (S2.cubes) S2.cubes.shown = 27 })
      look(S)
    },
    cta: "", ctaAfter: 6.2,
  },
  watch("cube-is", "$27 = 3 \\times 3 \\times 3$. It is a *cube number*.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    cubes(S, 3, 27)
    S.eqFn = () => eqLine("27", prodRow("q", [3, 3, 3]))
    look(S, ["eq"])
  }, 3.6),
  {
    id: "cube216",
    say: "$216$ is $6 \\times 6 \\times 6$, and each $6$ is $2 \\times 3$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      cubes(S, 3, 27)
      S.vals.st = 0
      later(S, 1.8, S2 => { eqSlow(S2.eq, 1.8, 0.3); S2.vals.st = 1 })
      S.eqFn = S2 => (S2.vals.st ? sixes216() : eqLine("216", row([atom("s1", "6", { col: BLUE }), op("x1", "\\times"), atom("s2", "6", { col: PINK }), op("x2", "\\times"), atom("s3", "6", { col: ORANGE })])))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.0,
  },
  {
    id: "cube-threes",
    say: "So each prime of $216$ comes three times, once from each $6$. They make threes.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      cubes(S, 3, 27)
      S.eqFn = () => sixes216()
      later(S, 1.2, S2 => { eqSlow(S2.eq, 1.8, 0.3); S2.eqFn = () => groupLine("216", THREES216.map(g => ({ items: g.items }))) })
      later(S, 3.4, S2 => { S2.boxes = [{ ids: ["a0", "b0", "c0"], col: YELLOW, t0: S2.time }] })
      later(S, 4.4, S2 => { S2.boxes = [...S2.boxes, { ids: ["a1", "b1", "c1"], col: YELLOW, t0: S2.time }] })
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.2,
  },
  watch("cube-rule", "In a cube number, every prime comes in threes.", S => {
    resetBeat(S)
    room(S, false, 2.4)
    cubes(S, 3, 27)
    groupBoard(S, "216", THREES216)
    look(S, ["eq"])
  }, 3.4),
  // s17_12 Q20(a)
  ...inQuestion(Q54, [
    qIntro("s17-intro", S => rootBoard(S, 54)),
    treeTask("s17-tree", "Part (i) first. Let's make a tree for $54$.", 54, "t54"),
    productAsk("s17-q20a", "Now write $54$ as a product of its primes.", 54, "t54", [["t", 6, 9], ["tl", 2, 3], ["tr", 3, 3]], "2*3^3"),
    unfold("s17-full", "For part (ii), let's write the primes in full. The three $3$s make a three.", "54", atom("pw", "2 \\times 3^3"), G54.full(), { box: true }),
    tapShort("s17-tap", "Tap the prime that is not in a three.", "54", G54.full(), G54.open, ["q0"], 1, "Those $3$s make a three already."),
    {
      id: "s17-add",
      say: "The $2$ needs two more $2$s to make a three. Multiplying by $m$ must give them.",
      enter: S => {
        resetBeat(S)
        room(S, true, 2.4)
        groupBoard(S, "54", G54.open(new Set(["q0"])))
        later(S, 1.2, S2 => { eqSlow(S2.eq, 1.4, 0.3); groupBoard(S2, "54m", G54.done()) })
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 4.4,
    },
    {
      id: "s17-rows",
      say: "Now share out every three: one to each of three rows.",
      enter: S => {
        resetBeat(S)
        room(S, true, 2.4)
        groupBoard(S, "54m", G54.done())
        // the × signs and boxes go first; then each prime glides straight to its row; then the × signs are written back; then each row's value
        later(S, 1.2, S2 => { S2.boxes = []; S2.eqFn = () => groupLine("54m", G54.done(), { bare: true }) })
        later(S, 2.6, S2 => { eqSlow(S2.eq, 2.2, 0.3, true); S2.eqFn = () => rowsLine("54m", G54.done(), 3, 6, 1) })
        later(S, 5.6, S2 => { S2.eqFn = () => rowsLine("54m", G54.done(), 3, 6, 2) })
        later(S, 7.2, S2 => { eqSlow(S2.eq, 1.4, 0.3); S2.eqFn = () => rowsLine("54m", G54.done(), 3, 6, 3) })
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 9.6,
    },
    watch("s17-cube", "All three rows are $6$, so $54m = 6 \\times 6 \\times 6$. It is a cube number.", S => {
      resetBeat(S)
      room(S, true, 2.4)
      S.eqFn = () => rowsLine("54m", G54.done(), 3, 6, 3)
      look(S, ["eq"])
    }, 4.0),
    askValue("s17-q20aii", "So what is the smallest $m$ that makes $54m$ a cube number?", S => { resetBeat(S); room(S, true, 2.4); groupBoard(S, "54m", G54.done()) }, {
      answer: 4, lead: "m", typed: "2*2",
      slips: [{ v: "2", say: "Two $2$s were added. Multiply both." }],
      walk: [
        { say: "The pink primes are the ones we added.", show: lit("n0", "n1") },
        { say: "$m$ is the pink primes multiplied.", tex: "m = 2 \\times 2", show: lit("ql") },
      ],
    }),
  ]),
  // w24_11 Q14
  ...inQuestion(Q360, [
    qIntro("w24-intro", S => rootBoard(S, 360)),
    treeTask("w24-tree", "Part (a) first. Let's make a tree for $360$.", 360, "t360"),
    productAsk("w24-q14a", "Now write $360$ as a product of its primes.", 360, "t360", [["t", 36, 10], ["tl", 6, 6], ["tll", 2, 3], ["tlr", 2, 3], ["tr", 2, 5]], "2^3*3^2*5"),
    unfold("w24-full", "For part (b), let's write the primes in full. The three $2$s make a three.", "360", atom("pw", "2^3 \\times 3^2 \\times 5"), G360.full(), { box: true }),
    tapShort360(),
    {
      id: "w24-add",
      say: "The $3$s need one more $3$, and the $5$ needs two more $5$s. Multiplying by $n$ must give them.",
      enter: S => {
        resetBeat(S)
        room(S, true, 2.4)
        groupBoard(S, "360", G360.open(new Set(["q3", "q4", "q5"])))
        later(S, 1.2, S2 => { eqSlow(S2.eq, 1.4, 0.3); groupBoard(S2, "360n", G360.done()) })
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 4.6,
    },
    {
      id: "w24-rows",
      say: "Now share out every three: one to each of three rows.",
      enter: S => {
        resetBeat(S)
        room(S, true, 2.4)
        groupBoard(S, "360n", G360.done())
        // the × signs and boxes go first; then each prime glides straight to its row; then the × signs are written back; then each row's value
        later(S, 1.2, S2 => { S2.boxes = []; S2.eqFn = () => groupLine("360n", G360.done(), { bare: true }) })
        later(S, 2.6, S2 => { eqSlow(S2.eq, 2.2, 0.3, true); S2.eqFn = () => rowsLine("360n", G360.done(), 3, 30, 1) })
        later(S, 5.6, S2 => { S2.eqFn = () => rowsLine("360n", G360.done(), 3, 30, 2) })
        later(S, 7.2, S2 => { eqSlow(S2.eq, 1.4, 0.3); S2.eqFn = () => rowsLine("360n", G360.done(), 3, 30, 3) })
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 9.6,
    },
    askValue("w24-q14b", "So what is the smallest $n$ that makes $360n$ a cube number?", S => { resetBeat(S); room(S, true, 2.4); groupBoard(S, "360n", G360.done()) }, {
      answer: 75, lead: "n", typed: "3*5*5",
      slips: [{ v: "15", say: "Two $5$s were added. Multiply all three pink primes." }, { v: "25", say: "Don't forget the pink $3$." }],
      walk: [
        { say: "The pink primes are the ones we added: a $3$ and two $5$s.", tex: "3,\\ 5,\\ 5", show: lit("n0", "n1", "n2") },
        { say: "$n$ is the pink primes multiplied.", tex: "n = 3 \\times 5 \\times 5", show: lit("ql") },
      ],
    }),
  ]),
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
void QUIET

const PARTS: [string, string][] = [
  ["split12", "Breaking a number into primes"],
  ["pow-long", "Writing it with powers"],
  ["s21-intro", "Exam questions"],
  ["sq36", "Square numbers"],
  ["cube27", "Cube numbers"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
