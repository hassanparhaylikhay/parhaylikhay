/**
 * Probability with algebra (8.3, the last lesson of Unit 8), on the number
 * board and the open board.
 *
 * The last part of a long question: n of the counters are blue and nobody
 * says how many, but one probability is given, and that is enough to find n.
 * It is the same bag and the same tree as before. First the letter goes on
 * the branches, one at a time; then a path that is known makes an equation;
 * then the equation is solved and the answer that fits is picked. The student
 * has a bag of their own at the start, so 10 − n comes from 10 − 4.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * s17_12 Q24 → n = 10; w20_21 Q8 → 6, 30, 29/42; s21_22 Q11 → x(12 − x)/66, 8;
 * s13_22 Q10(a) → p = 4, 10 or 15, 3/20; s20_21 Q9 → 12/90, 1 or 5, 5/10;
 * s23_21 Q10(b) → r = 11.
 *
 * Colours: counters blue and pink; what is asked for is a pink question mark;
 * the path looked at is yellow.
 */

import type { Vec } from "../geometry"
import { applyParts } from "../chapter"
import { type Scene, BLUE, CHALK, PINK, resetBeat } from "./scene"
import { type Beat, ask, askAlg, inQuestion, look, pickBeat, qIntro, room, roomCol, watch, withSay } from "./kit"
import { type Q, asked, checkUp, lookBack, pictured, tracked } from "./open-kit"
import { type PDot, people } from "./people"
import { keys, pic, speak, still, tapOn } from "./stat-kit"
import { type Bag, P, askP, bagSpec } from "./chance"
import { dtable } from "./dtable"
import { type PTree, type Twig, askTree, endsOf, pTex, tapPaths, tree } from "./ptree"
import { type LTreeO, askBranch, ltree } from "./ltree"
import { type Words, saysKind, wordsKind } from "./openwords"

type Draw = (S: Scene) => void
const on = (f: Draw): Draw => S => { pic(S); f(S) }
const typing = (f: Draw): Draw => S => { keys(S); f(S) }
/** A picture beside the lines of the open board. */
const beside = (f: Draw): Draw => S => { roomCol(S); f(S) }
const show = (say: string, f?: Draw) => ({ say, ...(f ? { show: f } : {}) })

const words = (W: Words) => wordsKind({ ops: ["x²", "∨"], ...W })
const count = { ok: (x: number) => x > 0, say: "The number can't be negative." }

/** Two kinds of things, taken twice and not put back: their names, and the probabilities on the six branches from the top. */
function twice(id: string, heads: [string, string], names: [Omit<Twig, "p">, Omit<Twig, "p">], p: [string, string, string, string, string, string]): PTree {
  return { id, heads, twigs: names.map((t, i) => ({ ...t, p: p[i], then: names.map((q, j) => ({ ...q, p: p[2 + 2 * i + j] })) })) }
}
/** A path worked out, with the letter in it. */
function askPath(id: string, text: string, T: PTree, e: number, o: { target: string; lead: string; vars?: string[]; single?: boolean; says?: string; wait?: number }): Beat {
  const ps = endsOf(T)[e].twigs.map(t => t.p)
  return askAlg(id, text, S => { keys(S); ltree(T, { lit: [e], wide: true })(S) }, {
    target: o.target, vars: o.vars ?? ["n"], form: o.single ? "fraction" : "any", algOps: ["÷", "×"], lead: o.lead, wait: o.wait ?? (o.says ? 4200 : 3200),
    slips: [
      { v: ps.map(p => `(${p})`).join("+"), say: "That adds the two branches. Along a path you multiply." }, ...ps.map(p => ({ v: p, say: "That is only one of the two branches on the path." })),
      ...endsOf(T).filter(d => d.e !== e).map(d => ({ v: d.twigs.map(t => `(${t.p})`).join("×"), say: "That is another path. Follow the yellow one." })),
    ],
    walk: [show("Follow the yellow path. It has two branches."), show(`They say $${pTex(ps[0])}$ and $${pTex(ps[1])}$.`), show("Multiply the tops, and multiply the bottoms.")],
    then: S => { const inp = S.input; ltree(T, { lit: [e], ends: { [e]: pTex(o.target) } })(S); S.input = inp; if (o.says) speak(S, o.says) },
  })
}

// ── 1. a letter for how many ─────────────────────────────────────────────

const BAG: Bag = { id: "probalg", n: [[BLUE, 10]] }
/** The bag with ten counters: which are blue (null: nobody can see), and what is written under it. */
const ten = (blue: number[] | null, o: { under?: [string, string?]; tap?: boolean; want?: string; aside?: boolean } = {}): Draw => S => {
  const q = bagSpec(S, BAG, { aside: o.aside ? 0 : undefined })
  const dots: PDot[] = q.dots!.map((d, i) => ({ ...d, ...(blue ? { col: blue.includes(i) ? BLUE : PINK } : o.aside && i === 0 ? { col: BLUE } : { col: CHALK, empty: true }) }))
  const x = q.view!
  people(S, {
    dots, boxes: q.boxes, r: 0.44, tap: o.tap ? "dot" : null, want: o.want, view: [x[0] - 0.6, x[1] + 0.6, o.under ? -2.5 : x[2], x[3]],
    labs: (o.under ?? []).flatMap((t, i) => (t ? [{ id: `u${i}`, at: [o.under!.length > 1 ? (i ? 1.75 : -2.1) : 0, -1.8] as Vec, tex: t, size: 1.15, col: i ? PINK : BLUE, wait: 0 }] : [])),
  })
}
const counts = (k: number): [string, string] => [`\\text{blue} = ${k}`, `\\text{pink} = 10 - ${k} = ${10 - k}`]
/** The counters this student made blue (they keep them through the lesson). */
const mine = (S: Scene) => (S.saved.probalgOn as number[] | undefined) ?? [0, 3, 5, 8]
const FOUR = [0, 1, 2, 3]
const TWO_KINDS: [Omit<Twig, "p">, Omit<Twig, "p">] = [{ name: "blue", col: BLUE }, { name: "pink", col: PINK }]
const T1 = twice("la", ["First", "Second"], TWO_KINDS, ["n÷10", "(10−n)÷10", "(n−1)÷9", "(10−n)÷9", "n÷9", "(9−n)÷9"])
const T1N = twice("la", ["First", "Second"], TWO_KINDS, ["4÷10", "6÷10", "3÷9", "6÷9", "4÷9", "5÷9"])

const paint: Beat = {
  id: "a-tap",
  say: "This bag has $10$ counters. Tap some of them to make them blue.",
  enter: S => {
    pic(S)
    let blue: number[] = []
    const draw = (S2: Scene) => { const next = [0, 3, 5, 8].find(i => !blue.includes(i)); ten(blue, { tap: true, want: next === undefined ? undefined : `dot:k${next}`, under: blue.length ? counts(blue.length) : undefined })(S2); S2.people!.onTap = go }
    const go = (S2: Scene, key: string) => {
      const i = Number(key.replace(/\D/g, ""))
      blue = blue.includes(i) ? blue.filter(k => k !== i) : [...blue, i]
      S2.saved.probalgOn = blue
      S2.touched = "graph"
      if (blue.length) S2.got.add("tapped")
      else S2.got.delete("tapped")
      draw(S2)
    }
    draw(S)
    look(S)
  },
  done: S => S.got.has("tapped"),
  free: true, minPlay: 4,
}

const LETTER: Beat[] = [
  paint,
  watch("a-see", "The rest are pink. That is always $10$ take away the blue ones.", on(S => ten(mine(S), { under: counts(mine(S).length) })(S)), 4.4),
  askAlg("a-n", "Now you can't see the colours. $n$ of the counters are blue. How many are pink?", typing(ten(null, { under: ["\\text{blue} = n"] })), {
    target: "10−n", vars: ["n"], lead: "\\text{pink}",
    slips: [{ v: "n−10", say: "That takes $10$ away from the blue ones. Start with all $10$." }, { v: "n", say: "$n$ of them are blue. The pink ones are the rest." }, { v: "10n", say: "Take the blue ones away from $10$." }, { v: "10+n", say: "The blue ones are some of the $10$, so take them away." }],
    notes: t => (/n/.test(t) ? undefined : "You don't know how many are blue, so use the letter $n$."),
    walk: [show("If $4$ were blue, there would be $10 - 4$ pink ones."), show("Now $n$ of them are blue. Write $n$ where the $4$ was.")],
    then: S => { const inp = S.input; ten(null, { under: ["\\text{blue} = n", "\\text{pink} = 10 - n"] })(S); S.input = inp },
  }),
  askBranch("a-b0", "You take one out. What is the probability that it is blue?", T1, "0", {
    empty: ["0", "1"], first: true, slips: [{ v: "1÷n", say: "$n$ is how many are blue, so it goes on the top." }, { v: "10÷n", say: "That is upside down. All the counters go on the bottom." }, { v: "n", say: "That is how many are blue. Now write it out of $10$." }],
    walk: [show("How many counters are blue? How many are there altogether?"), show("There are $n$ blue ones, out of $10$.")],
  }),
  askBranch("a-b1", "What is the probability that it is pink?", T1, "1", {
    empty: ["1"], first: true, slips: [{ v: "10−n", say: "That is how many are pink. Now write it out of $10$." }, { v: "n÷10", say: "That one is for blue." }, { v: "(n−10)÷10", say: "Start with all $10$, then take the blue ones away." }],
    walk: [show("There are $10 - n$ pink ones."), show("Write that out of $10$.")],
  }),
  askAlg("a-left", "The first one was blue, and it stays out. How many blue ones are left in the bag?", typing(ten(null, { aside: true })), {
    target: "n−1", vars: ["n"], lead: "\\text{blue ones left}",
    slips: [{ v: "n", say: "There were $n$, and one of them is out now." }, { v: "9", say: "That is how many counters are left. How many of them are blue?" }, { v: "1−n", say: "Start with $n$, then take one away." }],
    walk: [show("There were $n$ blue ones at the start."), show("One of them is out, so take $1$ away.")],
  }),
  askBranch("a-b00", "So what is the probability that the next one is blue too?", T1, "00", {
    empty: ["00", "01", "10", "11"], slips: [{ v: "(n−1)÷10", say: "One counter is out, so there are only $9$ left." }, { v: "n÷9", say: "One of the blue ones is out already." }, { v: "n÷10", say: "One blue counter is out. Both numbers change." }],
    walk: [show("There are $n - 1$ blue ones left."), show("How many counters are left altogether?")],
  }),
  askBranch("a-b01", "What is the probability that the next one is pink?", T1, "01", {
    empty: ["01", "10", "11"], slips: [{ v: "(9−n)÷9", say: "The one that is out is blue. All the pink ones are still there." }, { v: "(10−n)÷10", say: "One counter is out, so there are only $9$ left." }],
    walk: [show("There were $10 - n$ pink ones. Are any of them out?"), show("No, so there are still $10 - n$, out of $9$.")], says: "The first one was blue, so *all* the pink ones are still there.",
  }),
  askBranch("a-b10", "What if the first one was pink? What is the probability of blue then?", T1, "10", {
    empty: ["10", "11"], slips: [{ v: "(n−1)÷9", say: "The one that is out is pink. All the blue ones are still there." }, { v: "n÷10", say: "One counter is out, so there are only $9$ left." }],
    walk: [show("A pink one is out. All $n$ blue ones are still in the bag."), show("How many counters are left altogether?")],
  }),
  askBranch("a-b11", "One pink one is out. What is the probability of another pink one?", T1, "11", {
    empty: ["11"], slips: [{ v: "(10−n)÷9", say: "One of the pink ones is out already." }, { v: "(11−n)÷9", say: "$10 - n - 1$ is one less, not one more." }, { v: "(9−n)÷10", say: "One counter is out, so there are only $9$ left." }],
    walk: [show("There were $10 - n$ pink ones, and one is out."), show("$10 - n - 1$ is the same as $9 - n$.")], says: "$10 - n$ take away $1$ is $9 - n$.",
  }),
  watch("a-check", "If $n$ is $4$, each branch turns into a number that you know.", on(tree(T1N)), 5.4),
]

// ── 2. an equation for n ─────────────────────────────────────────────────

const Q15 = "The probability that both counters are blue is $\\frac{2}{15}$.\nFind $n$, the number of blue counters."
const Q30 = "The probability of blue, then pink is $\\frac{7}{30}$.\nFind two answers for $n$."
/** Two bags of ten: 3 blue and 7 pink, 7 blue and 3 pink. */
const bags = (o: { tap?: boolean; lit?: "A" | "B" } = {}): Draw => S => {
  const two = (["A", "B"] as const).map((n, i) => ({ n, blue: i ? 7 : 3, q: bagSpec(S, BAG, { cx: i ? 3.7 : -3.7 }) })), v = two[0].q.view!
  people(S, {
    dots: two.flatMap(({ n, blue, q }) => q.dots!.map((d, i) => ({ ...d, id: `${n}${d.id}`, col: i < blue ? BLUE : PINK, op: o.lit && o.lit !== n ? 0.3 : undefined }))),
    boxes: two.map(({ n, q }) => ({ ...q.boxes![0], id: `bag${n}` })), r: 0.44, tap: o.tap ? "box" : null, want: "box:bagA",
    labs: two.map(({ n, blue }, i) => ({ id: `n${n}`, at: [i ? 3.7 : -3.7, -1.8] as Vec, tex: `n = ${blue}`, size: 1.2, col: o.lit && o.lit !== n ? "#6d6f73" : CHALK })),
    view: [v[0] - 0.2, -v[0] + 0.2, -2.5, v[3]],
  })
}

const EQUATION: Beat[] = [
  watch("e-intro", "Now you are told one more thing. The probability that both are blue is $\\tfrac{2}{15}$.", on(ltree(T1, { lit: [0], ends: { 0: "\\tfrac{2}{15}" } })), 6),
  askPath("e-mul", "What does that path come to, with $n$ in it? Write it as one fraction.", T1, 0, { target: "n(n−1)÷90", lead: P("both blue"), single: true, says: "So $\\tfrac{n(n-1)}{90}$ and $\\tfrac{2}{15}$ are the *same probability*.", wait: 4600 }),
  ...asked({
    id: "e-solve", say: "They are equal, so you can find $n$. Let's do it together.", guide: true, card: Q15, made: true, scene: beside(ltree(T1, { lit: [0] })),
    kind: words({
      u: "n", only: count, model: ["n(n−1)÷90=[2÷15]", "n(n−1)=[12]", "n²−n=12", "n²−n−12=0", "(n−4)(n+3)=0", "n=4∨n=−3", "n=4"],
      parts: [
        { say: "What did the path for two blues come to?", right: "$\\tfrac{n(n-1)}{90}$", wrong: [{ t: "$\\tfrac{2n-1}{19}$", say: "That adds the branches. Along a path you multiply." }], yes: "Yes, the two branches multiplied." },
        { say: "And what does the question say it is?", right: "$\\tfrac{2}{15}$", wrong: [{ t: "$1$", say: "All the paths together make $1$. This is only one of them." }], yes: "Yes, so the two are equal." },
      ],
      wrong: [{ v: "n÷10+(n−1)÷9=2÷15", say: "Along a path you multiply the branches." }, { v: "n÷10=2÷15", say: "That is only the first branch. Both of them are blue." }],
    }),
  }),
  watch("e-see", "So $4$ of the counters are blue. And $\\tfrac{4}{10} \\times \\tfrac{3}{9}$ does make $\\tfrac{2}{15}$.", on(ten(FOUR, { under: ["\\text{blue} = 4", "\\text{pink} = 6"] })), 5.4),
]

// ── 3. two answers ───────────────────────────────────────────────────────

const TWO: Beat[] = [
  watch("t-intro", "Here is another bag of $10$. This time you know the probability of blue, then pink.", on(ltree(T1, { lit: [1], ends: { 1: "\\tfrac{7}{30}" } })), 6),
  ...asked({
    id: "t-solve", say: "Make an equation, and solve it.", guide: true, card: Q30, made: true, scene: beside(ltree(T1, { lit: [1] })),
    kind: words({
      u: "n", model: ["n(10−n)÷90=[7÷30]", "n(10−n)=[21]", "10n−n²=21", "n²−10n+21=0", "(n−3)(n−7)=0", "n=3∨n=7"],
      parts: [
        { say: "What does the yellow path come to?", right: "$\\tfrac{n(10-n)}{90}$", wrong: [{ t: "$\\tfrac{n(n-1)}{90}$", say: "That is blue, then blue. The second one is pink here." }], yes: "Yes, the two branches multiplied." },
        { say: "What is it equal to?", right: "$\\tfrac{7}{30}$", wrong: [{ t: "$\\tfrac{2}{15}$", say: "That was for the last question. Read this one again." }], yes: "Yes, that is what the question says." },
      ],
      wrong: [{ v: "n(n−1)÷90=7÷30", say: "The second one is pink. Look at its branch." }],
    }),
  }),
  tapOn("t-which", "Both answers fit, but there are *more pink than blue*. Which bag is it?", S => { pic(S); bags({ tap: true })(S) }, {
    check: (_S, k) => /A$/.test(k) || "That bag has more blue ones than pink ones.",
    then: S => { bags({ lit: "A" })(S); still(S); speak(S, "There are more pink ones here, so $n$ is $3$.") },
    walk: [show("Count the pink ones and the blue ones in each bag.")], wait: 3800,
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

const WN: [Omit<Twig, "p">, Omit<Twig, "p">] = [{ name: "White", word: "white" }, { name: "Not white", word: "not white" }]
const X1 = twice("lb", ["First ball", "Second ball"], WN, ["3÷n", "(n−3)÷n", "2÷(n−1)", "(n−3)÷(n−1)", "3÷(n−1)", "(n−4)÷(n−1)"])
const RG: [Omit<Twig, "p">, Omit<Twig, "p">] = [{ name: "Red", word: "red" }, { name: "Green", word: "green" }]
const X2 = twice("lc", ["First ball", "Second ball"], RG, ["n÷36", "(36−n)÷36", "(n−1)÷35", "(36−n)÷35", "n÷35", "(35−n)÷35"])
const X2N = twice("lc", ["First ball", "Second ball"], RG, ["6÷36", "30÷36", "5÷35", "30÷35", "6÷35", "29÷35"])
const BW: [Omit<Twig, "p">, Omit<Twig, "p">] = [{ name: "black" }, { name: "white" }]
const X3 = twice("ld", ["First ball", "Second ball"], BW, ["x÷12", "(12−x)÷12", "(x−1)÷11", "(12−x)÷11", "x÷11", "(11−x)÷11"])
const RB: [Omit<Twig, "p">, Omit<Twig, "p">] = [{ name: "red" }, { name: "blue" }]
const X4 = twice("le", ["First peg", "Second peg"], RB, ["n÷25", "(25−n)÷25", "(n−1)÷24", "(25−n)÷24", "n÷24", "(24−n)÷24"])
const X4N = twice("le", ["First peg", "Second peg"], RB, ["10÷25", "15÷25", "9÷24", "15÷24", "10÷24", "14÷24"])
const RWB = ["Red", "White", "Blue"].map(name => ({ name, word: name.toLowerCase() }))
const X5: PTree = { id: "lf", heads: ["First tile", "Second tile"], twigs: RWB.map((t, i) => ({ ...t, p: ["4÷10", "x÷10", "(6−x)÷10"][i], then: RWB.map((q, j) => ({ ...q, p: [["3÷9", "x÷9", "(6−x)÷9"], ["4÷9", "(x−1)÷9", "(6−x)÷9"], ["4÷9", "x÷9", "(5−x)÷9"]][i][j] })) })) }
/** Only what comes after blue, or after red (nine small branches are hard to read); and, for a phone, only the three paths with one colour twice. */
const X5A: PTree = { ...X5, twigs: X5.twigs.map((t, i) => (i < 2 ? { ...t, then: undefined } : t)) }
const X5R: PTree = { ...X5, twigs: X5.twigs.map((t, i) => (i > 0 ? { ...t, then: undefined } : t)) }
const X5S: PTree = { ...X5, id: "lfs", twigs: X5.twigs.map((t, i) => ({ ...t, then: [t.then![i]] })) }

const S17 = "24 A bag contains $n$ balls.\n$3$ of the balls are white.\nTwo balls are taken from the bag, at random, without replacement.\n"
const W20 = "8 A bag contains $36$ balls.\nThere are $n$ red balls in the bag.\nThe rest of the balls are green.\nEsther takes two balls from the bag, at random, without replacement.\n"
const S21 = "11 A bag contains $12$ balls.\nThere are $x$ black balls in the bag and the other balls are white.\nTwo balls are taken at random from the bag without replacement.\n"
const S13 = "10 (a) A bag contains red and blue pegs.\nAltogether there are $25$ pegs of which $n$ are red.\nRashid picks two pegs without replacement.\n"
const S20 = "9 A bag contains $10$ tiles.\nThere are $4$ red tiles, $x$ white tiles and the rest are blue.\nTwo tiles are taken at random, without replacement, from the bag.\n"
const S23 = "10 (b) Another box is opened and the number of sweets in each bag is counted.\nThe results are shown in the table.\nA bag of sweets is chosen at random from this box and not replaced.\nA second bag of sweets is then chosen at random from the same box.\nThe probability that both bags contain $15$ sweets is $\\frac{4}{539}$.\n"
const A = "(a) Complete the tree diagram."
/** The bags of sweets, by how many sweets are in them. */
const sweets = (lit?: number[]): Draw => S => dtable(S, {
  heads: [{ id: "k", head: "Number of sweets" }, ...[11, 12, 13, 14, 15].map(n => ({ id: `c${n}`, head: `$${n}$` }))], lit: [],
  rows: [{ id: "f", cells: [{ tex: "Frequency", phrase: true }, ...["12", "28", "39", "r", "9"].map((t, i) => ({ tex: t, ...(lit?.includes(i) ? { col: "#fff067" } : {}) }))] }],
})
const blank = (T: PTree, o: LTreeO = {}, ...empty: string[]) => ltree(T, { has: k => !empty.includes(k), ...o })
/** The whole question on a card, for the parts done on the open board. */
const part = (q: Omit<Q, "say"> & { say: string }): Beat[] => asked(q)

const EXAM: Beat[] = [
  // s17_12 Q24
  ...inQuestion(S17 + A, [
    qIntro("x1-intro", on(blank(X1, {}, "1", "01", "11")), { say: "Here is a question from a past paper. We'll do it together.", after: 9 }),
    askBranch("x1-a1", "$3$ of the $n$ balls are white. What is the probability of “not white”?", X1, "1", {
      empty: ["1", "01", "11"], slips: [{ v: "3÷n", say: "That is for white." }, { v: "n−3", say: "That is how many are not white. Now write it out of $n$." }, { v: "(3−n)÷n", say: "Start with all $n$ balls, then take the $3$ white ones away." }, { v: "(n−3)÷(n−1)", say: "Nothing is out yet, so there are still $n$ balls." }],
      walk: [show("How many of the $n$ balls are not white?"), show("Take the $3$ white ones away from $n$. Then write that out of $n$.")],
    }),
    askBranch("x1-a2", "A white one is out now. What is the probability of “not white” next?", X1, "01", {
      empty: ["01", "11"], slips: [{ v: "(n−3)÷n", say: "One ball is out, so there are only $n - 1$ left." }, { v: "(n−4)÷(n−1)", say: "The one that is out is white. All the others are still there." }, { v: "2÷(n−1)", say: "That is for white." }],
      walk: [show("There are $n - 1$ balls left in the bag."), show("The one that is out is white, so there are still $n - 3$ that are not.")],
    }),
    askBranch("x1-a3", "Now say the first one was *not* white. What is the probability of another one?", X1, "11", {
      empty: ["11"], slips: [{ v: "(n−3)÷(n−1)", say: "One that is not white is out already." }, { v: "(n−4)÷n", say: "One ball is out, so there are only $n - 1$ left." }, { v: "(n−2)÷(n−1)", say: "$n - 3 - 1$ is one less, not one more." }],
      walk: [show("There were $n - 3$ that are not white. One of them is out."), show("$n - 3 - 1$ is the same as $n - 4$.")],
    }),
  ], { short: "$3$ of the $n$ balls are white.\nTwo balls are taken from the bag, at random, without replacement.\n" + A }),
  ...part({
    id: "x1-b", say: "Now part (b). Show that $n^2 - n - 90 = 0$.", guide: true, scene: beside(ltree(X1, { lit: [0] })), card: "(b) The probability that both balls are white is $\\frac{1}{15}$.\nShow that $n^2 - n - 90 = 0$.",
    kind: words({
      u: "n", goal: "n²−n−90=0", model: ["3÷n×2÷(n−1)=[1÷15]", "6÷(n(n−1))=1÷15", "90=[n(n−1)]", "90=n²−n", "n²−n−90=0"],
      parts: [
        { say: "What do you multiply for two white balls?", right: "$\\tfrac{3}{n} \\times \\tfrac{2}{n-1}$", wrong: [{ t: "$\\tfrac{3}{n} \\times \\tfrac{3}{n-1}$", say: "One white ball is out, so only $2$ are left." }], yes: "Yes, the two branches on that path." },
        { say: "What is it equal to?", right: "$\\tfrac{1}{15}$", wrong: [{ t: "$0$", say: "That $0$ comes later. Use the probability in the question." }], yes: "Yes, the question gives you that." },
      ],
      wrong: [{ v: "3÷n×3÷(n−1)=1÷15", say: "One white ball is out, so only $2$ are left." }, { v: "3÷n+2÷(n−1)=1÷15", say: "Along a path you multiply." }],
    }),
  }),
  ...part({
    id: "x1-c", say: "Now part (c). Find the value of $n$.", guide: true, card: "(c) Find the value of $n$.",
    kind: words({ u: "n", given: true, only: count, parts: [], model: ["n²−n−90=0", "(n−10)(n+9)=0", "n=10∨n=−9", "n=10"], more: { formula: true } }),
  }),
  // w20_21 Q8
  ...inQuestion(W20 + A, [
    qIntro("x2-intro", on(blank(X2, {}, "10", "11")), { say: "We'll do this one together too.", after: 9 }),
    askBranch("x2-a1", "A green ball is out. What is the probability of red next?", X2, "10", {
      empty: ["10", "11"], slips: [{ v: "(n−1)÷35", say: "The one that is out is green. All $n$ red ones are still there." }, { v: "n÷36", say: "One ball is out, so there are $35$ left." }],
      walk: [show("The one that is out is green. How many red ones are there?"), show("There are still $n$, out of $35$.")],
    }),
    askBranch("x2-a2", "What is the probability of green again?", X2, "11", {
      empty: ["11"], slips: [{ v: "(36−n)÷35", say: "One green ball is out already." }, { v: "(35−n)÷36", say: "One ball is out, so there are $35$ left." }, { v: "(37−n)÷35", say: "$36 - n - 1$ is one less, not one more." }],
      walk: [show("There were $36 - n$ green ones, and one of them is out."), show("$36 - n - 1$ is the same as $35 - n$.")],
    }),
  ], { short: "There are $n$ red balls in the bag of $36$.\nThe rest of the balls are green.\n" + A }),
  ...inQuestion("(b) Write an expression, in terms of $n$, for the probability that Esther's first ball is red and her second ball is green.", [
    askPath("x2-b", "Now part (b). Follow red, then green.", X2, 1, { target: "n(36−n)÷1260", lead: P("red, then green") }),
  ]),
  ...part({
    id: "x2-c", say: "Now part (c). Show that $n^2 - 36n + 180 = 0$.", guide: true, scene: beside(ltree(X2, { lit: [1] })), card: "(c) The probability that Esther's first ball is red and her second ball is green is $\\frac{1}{7}$.\nShow that $n^2 - 36n + 180 = 0$.",
    kind: words({
      u: "n", goal: "n²−36n+180=0", model: ["n(36−n)÷1260=[1÷7]", "n(36−n)=[180]", "36n−n²=180", "n²−36n+180=0"],
      parts: [
        { say: "What did that path come to?", right: "$\\tfrac{n(36-n)}{1260}$", wrong: [{ t: "$\\tfrac{n(n-1)}{1260}$", say: "That is red, then red. The second one is green." }], yes: "Yes, from part (b)." },
        { say: "What is it equal to?", right: "$\\tfrac{1}{7}$", wrong: [{ t: "$180$", say: "$180$ comes later. Use the probability in the question." }], yes: "Yes, the question gives you that." },
      ],
      wrong: [{ v: "n(n−1)÷1260=1÷7", say: "That is red, then red. The second ball is green." }],
    }),
  }),
  ...part({
    id: "x2-d", say: "Now part (d). Solve $n^2 - 36n + 180 = 0$.", guide: true, card: "(d) Solve the equation $n^2 - 36n + 180 = 0$.\nShow your working.",
    kind: words({ u: "n", given: true, parts: [], model: ["n²−36n+180=0", "(n−6)(n−30)=0", "n=6∨n=30"], more: { formula: true } }),
  }),
  ...inQuestion("(e) There are more green balls than red balls in the bag.\nFind the probability that Esther takes two green balls.\nGive your answer as a fraction in its lowest terms.", [
    pickBeat("x2-e1", "Part (e). $n$ is how many are red. Which one fits?", on(ltree(X2)), { options: ["$n = 6$", "$n = 30$"], answer: 0, notes: { 1: "Then $30$ are red and only $6$ are green." }, then: S => tree(X2N)(S), rightNote: "Then $30$ of the $36$ are green, so there are more green ones.", after: 4.4 }),
    askTree("x2-e2", "Now every branch has numbers. What is the probability of two greens?", X2N, [3], { lowest: true, lead: P("two green") }),
  ]),
  // s21_22 Q11
  ...inQuestion(S21 + A, [
    qIntro("x3-intro", on(blank(X3, {}, "01", "10", "11")), { say: "Try this one on your own.", after: 9 }),
    ...tracked("a letter on a tree", [
      askBranch("x3-a1", "Part (a). What goes where the question mark is?", X3, "01", {
        empty: ["01", "10", "11"], vars: ["x"], slips: [{ v: "(11−x)÷11", say: "The one that is out is black. All the white ones are still there." }, { v: "(12−x)÷12", say: "One ball is out, so there are $11$ left." }],
        walk: [show("A black ball is out, so there are $11$ left."), show("How many of them are white?")],
      }),
      askBranch("x3-a2", "What goes where this question mark is?", X3, "10", {
        empty: ["10", "11"], vars: ["x"], slips: [{ v: "(x−1)÷11", say: "The one that is out is white. All the black ones are still there." }, { v: "x÷12", say: "One ball is out, so there are $11$ left." }],
        walk: [show("A white ball is out this time."), show("How many of the $11$ that are left are black?")],
      }),
      askBranch("x3-a3", "What goes where the last question mark is?", X3, "11", {
        empty: ["11"], vars: ["x"], slips: [{ v: "(12−x)÷11", say: "One white ball is out already." }, { v: "(13−x)÷11", say: "$12 - x - 1$ is one less, not one more." }],
        walk: [show("There were $12 - x$ white ones, and one of them is out."), show("Take $1$ away from $12 - x$.")],
      }),
    ]),
  ], { short: "There are $x$ black balls in the bag of $12$, and the other balls are white.\n" + A }),
  ...part({
    id: "x3-b", say: "Part (b). Find an expression for one of each colour.", scene: beside(ltree(X3)), card: "(b) Find an expression for the probability of taking one ball of each colour.\nWrite your answer as a single fraction in terms of $x$.",
    kind: saysKind({
      left: "P", form: "fraction", ops: ["÷", "×", "x²"], vars: ["x"], model: ["x(12−x)÷132+x(12−x)÷132", "2x(12−x)÷132", "x(12−x)÷66"],
      parts: [
        { say: "Which paths give one of each colour?", right: "Black, white and white, black", wrong: [{ t: "Only black, white", say: "The white one can come first too." }], yes: "Yes, there are two of them." },
        { say: "What does black, then white come to?", right: "$\\tfrac{x(12-x)}{132}$", wrong: [{ t: "$\\tfrac{x(x-1)}{132}$", say: "That is black, then black." }], yes: "Yes. Now do the other path too, and add them." },
      ],
      wrong: [{ v: "x(12−x)÷132", say: "That is only one of the two paths. The other colour can come first." }, { v: "x(x−1)÷132", say: "That is two black ones. You want one of each." }],
      put: { at: { x: 5 }, say: (m, r) => `With $5$ black balls, yours gives $${m}$, not $${r}$.` },
    }),
  }),
  ...part({
    id: "x3-c", say: "Now part (c). Form an equation in $x$ and solve it.", scene: beside(ltree(X3)), card: "(c) The probability that both balls are black is $\\frac{14}{33}$.\nForm an equation in $x$ and solve it to find the number of black balls in the bag.\nShow your working.",
    kind: words({
      u: "x", only: count, model: ["x(x−1)÷132=[14÷33]", "x(x−1)=[56]", "x²−x−56=0", "(x−8)(x+7)=0", "x=8∨x=−7", "x=8"],
      parts: [
        { say: "Which path gives two black balls?", right: "The top one", wrong: [{ t: "The bottom one", say: "That is two white ones." }], yes: "Yes. Multiply along it." },
        { say: "What is it equal to?", right: "$\\tfrac{14}{33}$", wrong: [{ t: "$1$", say: "That is all four paths together." }], yes: "Yes, that is what the question says." },
      ],
      wrong: [{ v: "x(12−x)÷66=14÷33", say: "That is one of each colour. Here both are black." }, { v: "x×x÷144=14÷33", say: "The first ball is not put back." }],
      more: { formula: true },
    }),
  }),
  // s13_22 Q10(a)
  ...inQuestion(S13 + "The tree diagram shows the possible outcomes and their probabilities.\n(i) Complete the tree diagram.", [
    qIntro("x4-intro", on(blank(X4, {}, "10", "11")), { say: "Now a longer one on your own.", after: 9 }),
    ...tracked("a letter on a tree", [
      askBranch("x4-a1", "Part (i). What goes where the question mark is?", X4, "10", {
        empty: ["10", "11"], slips: [{ v: "(n−1)÷24", say: "The one that is out is blue. All the red ones are still there." }, { v: "n÷25", say: "One peg is out, so there are $24$ left." }],
        walk: [show("A blue peg is out, so there are $24$ left."), show("How many of them are red?")],
      }),
      askBranch("x4-a2", "What goes where the last question mark is?", X4, "11", {
        empty: ["11"], slips: [{ v: "(25−n)÷24", say: "One blue peg is out already." }, { v: "(26−n)÷24", say: "$25 - n - 1$ is one less, not one more." }],
        walk: [show("There were $25 - n$ blue ones, and one of them is out."), show("Take $1$ away from $25 - n$.")],
      }),
    ]),
  ], { short: "There are $25$ pegs of which $n$ are red.\n(i) Complete the tree diagram." }),
  ...inQuestion("(ii) (a) Write an expression, as a single fraction in terms of $n$, for the probability that Rashid picks a red peg then a blue peg in that order.", [
    ...tracked("a path with a letter in it", [askPath("x4-b", "Part (ii)(a). Write an expression for red, then blue.", X4, 1, { target: "n(25−n)÷600", lead: P("red, then blue"), single: true })]),
  ]),
  ...inQuestion("(b) The probability that Rashid picks a red peg then a blue peg in that order is $\\frac{1}{p}$.\nGiven that the number of red pegs, $n$, satisfies the equation $n^2 - 25n + 150 = 0$, find $p$.", [
    ...tracked("using an equation", [ask("x4-p", "Part (ii)(b). You don't need $n$ yet.", typing(ltree(X4, { lit: [1], ends: { 1: pTex("n(25−n)÷600") } })), {
      answer: 4, lead: "p", slips: [{ v: "150", say: "That is the top of the fraction. Now simplify $\\tfrac{150}{600}$." }, { v: "0.25", say: "That is the probability, $\\tfrac{1}{4}$. What is $p$?" }, { v: "600", say: "The top of the fraction is not $1$ yet." }],
      other: "The path is $\\tfrac{25n - n^2}{600}$. What does the equation say $25n - n^2$ is?",
      walk: [show("The path is $\\tfrac{n(25 - n)}{600}$, and the top is $25n - n^2$."), show("Move $n^2$ and $-25n$ across in $n^2 - 25n + 150 = 0$."), show("That gives $25n - n^2 = 150$. So what is $\\tfrac{150}{600}$ in its simplest form?")],
    })]),
  ]),
  ...part({
    id: "x4-c", say: "Now part (iii). Solve $n^2 - 25n + 150 = 0$.", card: "(iii) Solve $n^2 - 25n + 150 = 0$ to find the possible values of $n$.",
    kind: words({ u: "n", given: true, parts: [], model: ["n²−25n+150=0", "(n−10)(n−15)=0", "n=10∨n=15"], more: { formula: true } }),
  }),
  ...inQuestion("(iv) Given that at the start there are more blue pegs than red pegs in the bag, find the probability that Rashid picks two red pegs.", [
    ...tracked("which answer fits", [pickBeat("x4-d1", "Part (iv). First, which $n$ fits?", on(ltree(X4)), { options: ["$n = 10$", "$n = 15$"], answer: 0, notes: { 1: "Then $15$ are red and only $10$ are blue." }, then: S => tree(X4N)(S), rightNote: "Then $15$ of the $25$ are blue, so there are more blue ones.", after: 4.2 })]),
    ...tracked("a path on a tree", [askTree("x4-d2", "Now find the probability.", X4N, [0], { lead: P("two red") })]),
  ]),
  // s20_21 Q9
  ...inQuestion(S20 + A, [
    qIntro("x5-intro", on(blank(X5, {}, "20", "21")), { say: "This one has three colours, so we'll do it together.", after: 10 }),
    askBranch("x5-a1", "A blue one is out. What is the probability of red next?", X5A, "20", {
      empty: ["20", "21"], vars: ["x"], slips: [{ v: "3÷9", say: "The one that is out is blue. All $4$ red ones are still there." }, { v: "4÷10", say: "One tile is out, so there are $9$ left." }], walk: [show("There are $4$ red tiles, and none of them is out."), show("How many tiles are left?")],
    }),
    askBranch("x5-a2", "What is the probability of white next?", X5A, "21", {
      empty: ["21"], vars: ["x"], slips: [{ v: "(x−1)÷9", say: "The one that is out is blue. All the white ones are still there." }, { v: "x÷10", say: "One tile is out, so there are $9$ left." }], walk: [show("There are $x$ white tiles, and none of them is out."), show("How many tiles are left?")],
    }),
  ], { short: "There are $4$ red tiles, $x$ white tiles and the rest are blue. There are $10$ tiles.\n" + A }),
  ...inQuestion("(b) Calculate the probability that both the tiles are red.", [
    askP("x5-b", "Now part (b). Find the probability that both are red.", S => { keys(S); ltree(X5R, { lit: [0] })(S) }, { answer: [12, 90], typed: "4÷10×3÷9", raw: true, lead: P("both red"), slips: [{ v: "4÷10+3÷9", say: "Along a path you multiply." }, { v: "16÷100", say: "The first tile is not put back." }], other: "Follow red, then red. Which two numbers are on it?", walk: [show("The path for two reds is the top one."), show("Multiply the two numbers on it.")] }),
  ]),
  ...inQuestion("(c) (i) Show that the probability that the tiles are both the same colour is $\\frac{x^2 - 6x + 21}{45}$.", [
    { ...tapPaths("x5-tap", "Now part (c). Tap every path with the same colour twice.", X5, [0, 4, 8], { why: "Those are two different colours.", says: "Work out these three paths, then add them.", walk: [show("The same colour can be red, white or blue.")], wait: 3600 }) },
  ]),
  ...part({
    id: "x5-c", say: "Write the three paths, then make it simpler.", guide: true, scene: beside(ltree(X5S)), card: "(c) (i) Show that the probability that the tiles are both the same colour is $\\frac{x^2 - 6x + 21}{45}$.",
    kind: saysKind({
      left: "P", form: "fraction", ops: ["÷", "×", "x²"], vars: ["x"], model: ["12÷90+x(x−1)÷90+(6−x)(5−x)÷90", "(12+x²−x+30−11x+x²)÷90", "(2x²−12x+42)÷90", "(x²−6x+21)÷45"],
      parts: [
        { say: "Two reds come to $\\tfrac{12}{90}$. What do two whites come to?", right: "$\\tfrac{x(x-1)}{90}$", wrong: [{ t: "$\\tfrac{x^2}{90}$", say: "One white tile is out, so $x - 1$ are left." }], yes: "Yes, $\\tfrac{x}{10} \\times \\tfrac{x-1}{9}$." },
        { say: "What do two blues come to?", right: "$\\tfrac{(6-x)(5-x)}{90}$", wrong: [{ t: "$\\tfrac{(6-x)^2}{90}$", say: "One blue tile is out, so $5 - x$ are left." }], yes: "Yes. Now add the three of them." },
      ],
      wrong: [{ v: "12÷90+x(x−1)÷90", say: "Two blues are the same colour too." }, { v: "12÷90", say: "That is only for two reds." }],
      put: { at: { x: 2 }, say: (m, r) => `With $2$ white tiles, yours gives $${m}$, not $${r}$.` }, now: "Now write all three, added together.",
    }),
  }),
  ...part({
    id: "x5-d", say: "Now part (ii). Show that $x^2 - 6x + 5 = 0$.", guide: true, card: "(ii) The probability the tiles are both the same colour is $\\frac{16}{45}$.\nShow that $x^2 - 6x + 5 = 0$.",
    kind: words({
      u: "x", goal: "x²−6x+5=0", model: ["(x²−6x+21)÷45=[16÷45]", "x²−6x+21=16", "x²−6x+5=0"],
      parts: [{ say: "What did part (i) say this probability is?", right: "$\\tfrac{x^2 - 6x + 21}{45}$", wrong: [{ t: "$\\tfrac{12}{90}$", say: "That is only for two reds." }], yes: "Yes. And now you know it is $\\tfrac{16}{45}$." }],
    }),
  }),
  ...part({
    id: "x5-e", say: "Now part (iii). Solve $x^2 - 6x + 5 = 0$.", guide: true, card: "(iii) Solve $x^2 - 6x + 5 = 0$.",
    kind: words({ u: "x", given: true, parts: [], model: ["x²−6x+5=0", "(x−1)(x−5)=0", "x=1∨x=5"], more: { formula: true } }),
  }),
  ...inQuestion("(iv) There are more red tiles than white tiles in the bag.\nFind the probability that the first tile taken from the bag is blue.", [
    pickBeat("x5-f1", "Part (iv). There are $4$ red tiles. Which $x$ fits?", on(ltree(X5)), { options: ["$x = 1$", "$x = 5$"], answer: 0, notes: { 1: "Then there are $5$ white tiles and only $4$ red ones." }, rightNote: "One white tile is fewer than $4$ red ones.", after: 3.6 }),
    askP("x5-f2", "So what is the probability that the first tile is blue?", S => { keys(S); ltree(X5, { first: true })(S) }, {
      answer: [5, 10], lead: P("blue"), slips: [{ v: "1÷10", say: "That is for white." }, { v: "6÷10", say: "$6$ of them are not red. One of those is white." }], other: "The blue branch says $\\tfrac{6 - x}{10}$, and $x$ is $1$.", walk: [show("The blue branch says $\\tfrac{6 - x}{10}$."), show("Put $1$ in the place of $x$.")],
    }),
  ]),
  // s23_21 Q10(b)
  ...part({
    id: "x6-a", read: "The last one. Do it on your own.", say: "Write your working for part (i).", scene: beside(sweets()), card: S23 + "(i) Show that $r^2 + 175r - 2046 = 0$.",
    short: "(b) The probability that both bags contain $15$ sweets is $\\frac{4}{539}$.\n(i) Show that $r^2 + 175r - 2046 = 0$.",
    kind: words({
      u: "r", goal: "r²+175r−2046=0", model: ["9÷(88+r)×8÷(87+r)=[4÷539]", "72÷((88+r)(87+r))=4÷539", "38808=[4(88+r)(87+r)]", "9702=(88+r)(87+r)", "9702=7656+175r+r²", "r²+175r−2046=0"],
      parts: [
        { say: "How many bags are there altogether?", right: "$88 + r$", wrong: [{ t: "$88$", say: "There are $r$ more bags, the ones with $14$ sweets." }], yes: "Yes, $12 + 28 + 39 + 9$ and $r$ more.", show: sweets([0, 1, 2, 3, 4]) },
        { say: "What is the probability that the first bag has $15$ sweets?", right: "$\\tfrac{9}{88 + r}$", wrong: [{ t: "$\\tfrac{15}{88 + r}$", say: "$15$ is how many sweets are in it. How many bags have $15$?" }], yes: "Yes, $9$ of the bags have $15$ sweets.", show: sweets([4]) },
        { say: "That bag is gone. What is the probability for the next one?", right: "$\\tfrac{8}{87 + r}$", wrong: [{ t: "$\\tfrac{9}{88 + r}$", say: "The first bag is not replaced." }], yes: "Yes. Multiply them, and it comes to $\\tfrac{4}{539}$.", show: sweets([4]) },
      ],
      wrong: [{ v: "9÷(88+r)×9÷(88+r)=4÷539", say: "The first bag is not replaced, so there is one fewer." }, { v: "9÷88×8÷87=4÷539", say: "There are $r$ more bags, the ones with $14$ sweets." }],
    }),
  }),
  ...part({
    id: "x6-b", say: "Now part (ii). Solve it to find the value of $r$.", card: "(ii) Solve $r^2 + 175r - 2046 = 0$ to find the value of $r$.\nShow your working.",
    kind: words({ u: "r", given: true, only: count, parts: [], model: ["r²+175r−2046=0", "(r−11)(r+186)=0", "r=11∨r=−186", "r=11"], more: { formula: true } }),
  }),
]

// ── check yourself ───────────────────────────────────────────────────────

const C1 = twice("lg", ["First", "Second"], [{ name: "red" }, { name: "green" }], ["n÷9", "(9−n)÷9", "(n−1)÷8", "(9−n)÷8", "n÷8", "(8−n)÷8"])
const C1B = twice("lh", ["First", "Second"], [{ name: "red" }, { name: "black" }], ["x÷7", "(7−x)÷7", "(x−1)÷6", "(7−x)÷6", "x÷6", "(6−x)÷6"])
const bothOf = (id: string, u: string, N: number, blue: boolean) => {
  const D = N * (N - 1), target = blue ? `${u}(${u}−1)÷${D}` : `${u}(${N}−${u})÷${D}`
  return saysKind({
    left: "P", form: "any", ops: ["÷", "×", "x²"], vars: [u], model: [target],
    parts: [
      { say: "What is the probability that the first one is blue?", right: `$\\tfrac{${u}}{${N}}$`, wrong: [{ t: `$\\tfrac{1}{${N}}$`, say: `$${u}$ of them are blue, not just one.` }], yes: `Yes, $${u}$ out of $${N}$.` },
      blue ? { say: "A blue one is out. What is the probability of blue again?", right: `$\\tfrac{${u}-1}{${N - 1}}$`, wrong: [{ t: `$\\tfrac{${u}}{${N - 1}}$`, say: "One of the blue ones is out." }], yes: "Yes. Now multiply the two." }
        : { say: "What is the probability that the second one is pink?", right: `$\\tfrac{${N}-${u}}{${N - 1}}$`, wrong: [{ t: `$\\tfrac{${u}-1}{${N - 1}}$`, say: "That is for another blue one." }], yes: "Yes. Now multiply the two." },
    ],
    wrong: [{ v: `${u}×${u}÷${N * N}`, say: "The first one is not put back." }],
    put: { at: { [u]: 3 }, say: (m, r) => `With $3$ blue ones, yours gives $${m}$, not $${r}$.` },
  })
}
const findN = (u: string, model: string[], good: string, is: string) => words({
  u, only: count, model, more: { formula: true },
  parts: [{ say: "What do you multiply for two reds?", right: `$${good}$`, wrong: [{ t: `$${is}$`, say: "That is what it comes to. What are the two branches?" }], yes: "Yes, with one red one out for the second." }, { say: "What is it equal to?", right: `$${is}$`, wrong: [{ t: "$1$", say: "That is all the paths together." }], yes: "Yes, that is what the question says." }],
})
/** Bags that go with an answer: how many are red (none to see yet: the question's own words). */
const shut = (n: number): Draw => S => { const q = bagSpec(S, { id: `pc${n}`, n: [[BLUE, n]] }); people(S, { dots: q.dots!.map(d => ({ ...d, col: CHALK, empty: true })), boxes: q.boxes, view: q.view, r: 0.44 }) }
const openBag = (n: number, blue: number): Draw => S => { const q = bagSpec(S, { id: `pc${n}`, n: [[BLUE, n]] }); people(S, { dots: q.dots!.map((d, i) => ({ ...d, col: i < blue ? BLUE : PINK })), boxes: q.boxes, view: q.view, r: 0.44 }) }

const CHECK: Beat[] = checkUp("c", [
  pictured("a letter on a tree", ["There are $9$ sweets in a bag. $n$ of them are red, and the others are green. Sara eats one, and then another one.", askBranch("c1", "What goes where the question mark is?", C1, "11", { empty: ["11"], slips: [{ v: "(9−n)÷8", say: "One green sweet is eaten already." }, { v: "(10−n)÷8", say: "$9 - n - 1$ is one less, not one more." }], walk: [show("There were $9 - n$ green ones, and one of them is eaten."), show("Write what is left out of $8$.")] })],
    ["There are $7$ cards. $x$ of them are red, and the others are black. Two are taken at random without replacement.", askBranch("c1-like", "One more. What goes where the question mark is?", C1B, "11", { empty: ["11"], vars: ["x"], slips: [{ v: "(7−x)÷6", say: "One black card is out already." }, { v: "(8−x)÷6", say: "$7 - x - 1$ is one less, not one more." }], walk: [show("There were $7 - x$ black ones, and one of them is out."), show("Write what is left out of $6$.")] })]),
  {
    id: "c2", what: "a path with a letter in it", say: "", made: true, card: "$n$ of the $8$ counters in a bag are blue. The others are pink.\nTwo are taken out without replacement.\nWrite an expression, in terms of $n$, for the probability that both are blue.", kind: bothOf("c2", "n", 8, true),
    like: { id: "c2-like", say: "One more like it.", card: "$x$ of the $11$ counters in a bag are blue. The others are pink.\nTwo are taken out without replacement.\nWrite an expression, in terms of $x$, for the probability of blue, then pink.", kind: bothOf("c2-like", "x", 11, false) },
  },
  {
    id: "c3", what: "an equation from a probability", say: "", made: true, card: "$n$ of the $9$ counters in a bag are red.\nTwo are taken out without replacement.\nThe probability that both are red is $\\frac{5}{18}$.\nForm an equation in $n$ and solve it to find $n$.",
    kind: findN("n", ["n(n−1)÷72=[5÷18]", "n(n−1)=[20]", "n²−n−20=0", "(n−5)(n+4)=0", "n=5∨n=−4", "n=5"], "\\tfrac{n}{9} \\times \\tfrac{n-1}{8}", "\\tfrac{5}{18}"),
    like: { id: "c3-like", say: "One more like it.", card: "$x$ of the $8$ cards in a box are red.\nTwo are taken out without replacement.\nThe probability that both are red is $\\frac{3}{28}$.\nForm an equation in $x$ and solve it to find $x$.", kind: findN("x", ["x(x−1)÷56=[3÷28]", "x(x−1)=[6]", "x²−x−6=0", "(x−3)(x+2)=0", "x=3∨x=−2", "x=3"], "\\tfrac{x}{8} \\times \\tfrac{x-1}{7}", "\\tfrac{3}{28}") },
  },
  pictured("which answer fits", ["$n$ of the $12$ counters in a bag are blue, and the others are pink. The equation for $n$ gives $n = 4$ or $n = 8$. There are more blue counters than pink ones.", pickBeat("c4", "What is $n$?", on(shut(12)), { options: ["$4$", "$8$"], answer: 1, notes: { 0: "Then $4$ are blue and $8$ are pink." }, then: openBag(12, 8), rightNote: "Then $8$ are blue and only $4$ are pink.", after: 3 })],
    ["$n$ of the $9$ counters in a bag are blue, and the others are pink. The equation for $n$ gives $n = 2$ or $n = 7$. There are fewer blue counters than pink ones.", pickBeat("c4-like", "One more. What is $n$?", on(shut(9)), { options: ["$2$", "$7$"], answer: 0, notes: { 1: "Then $7$ are blue and only $2$ are pink." }, then: openBag(9, 2), rightNote: "Then $2$ are blue and $7$ are pink.", after: 3 })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, the tree works in the same way when there is a letter on it.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "If $n$ of the $10$ are blue, then $10 - n$ are not.",
          "When a blue one is out, $n - 1$ blue ones are left. The others are all still there.",
          "Multiply along the path. Put it equal to the probability in the question.",
          "Get $0$ on one side, and solve the equation.",
          "Check which answer fits. A number of things can't be negative.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...LETTER, ...EQUATION, ...TWO, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["a-tap", "A letter for how many"],
  ["e-intro", "An equation for n"],
  ["t-intro", "Two answers"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
