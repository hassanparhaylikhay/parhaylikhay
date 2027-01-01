/**
 * Picking two or three (8.3, the eighth lesson of Unit 8), on the number
 * board.
 *
 * The exam often gives no tree. A bag with three colours has a tree with nine
 * paths, and only two of them matter, so the student writes just those: they
 * take the counters out to make each way, and each way becomes a line of
 * working. Then two things that come up again and again: "at least one" is
 * everything except none, so it is quicker from 1; and with three picks the
 * one that is wanted can come first, second or third.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * w21_21 Q5(b) → 5/22; w22_21 Q5(b)(ii) → 5/8; s25_23 Q23 → 100/156;
 * s22_12 Q22(b) → 8/72; w23_21 Q8(b)(ii) → 7/40; w24_21 Q11(c) → 42/115;
 * s18_21 Q4(b) → 1/660; w25_22 Q19 → 5, 7, 3/55.
 *
 * Colours: the counters are blue, pink and yellow; letters where the colours
 * in the question are not the board's.
 */

import { applyParts } from "../chapter"
import { type Scene, BLUE, PINK, YELLOW, resetBeat, vset } from "./scene"
import { type Beat, ask, inQuestion, look, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { keys, pic, speak } from "./stat-kit"
import { P, askP, cards } from "./chance"
import { dtable } from "./dtable"
import { type PTree, type Twig, askTree, endTex, fillTree, tapPaths, tree, treeSecs } from "./ptree"
import { type Order, type Ways, askWays, fillWays, makeWays, ways } from "./ways"

type Draw = (S: Scene) => void
const on = (f: Draw): Draw => S => { pic(S); f(S) }
const typing = (f: Draw): Draw => S => { keys(S); f(S) }
const show = (say: string, f?: Draw) => ({ say, ...(f ? { show: f } : {}) })
const parts = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).flatMap(([ids, t]) => ids.split(",").map(id => [id, t])))
const none = () => false
const GREY = "#7d7b74"

// ── 1. only the ways you want ────────────────────────────────────────────

const W1: Ways = { id: "wa", bag: true, kinds: [{ name: "blue", n: 4, col: BLUE }, { name: "pink", n: 3, col: PINK }, { name: "yellow", n: 2, col: YELLOW }] }
const three: Omit<Twig, "p">[] = [{ name: "blue", col: BLUE }, { name: "pink", col: PINK }, { name: "yellow", col: YELLOW }]
const T9: PTree = { id: "wt", heads: ["First", "Second"], twigs: three.map((t, i) => ({ ...t, p: `${[4, 3, 2][i]}÷9`, then: three.map((q, j) => ({ ...q, p: `${[4, 3, 2][j] - (i === j ? 1 : 0)}÷8` })) })) }
const ONE_EACH: Order[] = [[0, 1], [1, 0]]

const TWO: Beat[] = [
  watch("a-intro", "This bag has $4$ blue, $3$ pink and $2$ yellow counters. You take out two, and they stay out.", on(ways(W1)), 5.4),
  watch("a-tree", "The tree for this has $9$ paths. That is a lot to draw.", on(tree(T9, { has: none })), treeSecs(T9) + 1.6),
  tapPaths("a-tap", "You want one blue and one pink. Tap the paths that give that.", T9, [1, 3], { why: "You want one blue and one pink.", says: "Only two of the nine paths give that, so you don't need the others.", walk: [show("The blue one can come first, or the pink one can.")], wait: 4200 }),
  makeWays("a-make", "Take counters out of the bag to make one of those paths. Then make the other one.", W1, ONE_EACH, {
    why: w => (w.includes(2) ? "You want one blue and one pink, so not a yellow one." : `That is two ${w[0] ? "pink" : "blue"} ones. You want one of each.`),
    walk: [show("Tap a blue counter, then a pink one."), show("For the other one, tap the pink one first.")],
    next: "Now make the other one.", says: "These two lines are the only paths you need.", wait: 3800,
  }),
  fillWays("a-p1", "Look at the top line. What is the probability of its first counter?", W1, ONE_EACH, [[0, 0]], { has: none, walk: [show("The bag is full at the start, with $9$ counters."), show("How many of them are that colour?")] }),
  fillWays("a-p2", "That one is out now. What is the probability of the next one?", W1, ONE_EACH, [[0, 1]], { has: (r, i) => r === 0 && i === 0, gone: 1, walk: [show("Count the counters that are still in the bag."), show("How many of them are the second colour?")] }),
  fillWays("a-p3", "Now fill in the other line.", W1, ONE_EACH, [[1, 0], [1, 1]], { has: r => r === 0, sums: [0, 1], says: "The tops are the same two numbers, so both lines come to the same.", walk: [show("Start with a full bag again."), show("Then one is out, so there are $8$ left.")], wait: 5000 }),
  askWays("a-sum", "What is the probability of one blue and one pink?", W1, ONE_EACH, { shown: true, lead: P("one of each"), says: "They are equal, so $2 \\times \\tfrac{12}{72}$ is a quicker way to write it.", walk: [show("The top line gives what you want, and so does the other one."), show("It can be one *or* the other, so add them.")], wait: 4400 }),
]

// ── 2. at least one ──────────────────────────────────────────────────────

const yesNo = (id: string, heads: [string, string], a: string, b: string, n: number, N: number, col?: [string, string]): PTree => {
  const m = N - n, two = (p: number, q: number, D: number): Twig[] => [{ name: a, p: `${p}÷${D}`, col: col?.[0] }, { name: b, p: `${q}÷${D}`, col: col?.[1] }]
  const [x, y] = two(n, m, N)
  return { id, heads, twigs: [{ ...x, then: two(n - 1, m, N - 1) }, { ...y, then: two(n, m - 1, N - 1) }] }
}
const T2 = yesNo("wn", ["First", "Second"], "blue", "not blue", 4, 9, [BLUE, GREY])

const LEAST: Beat[] = [
  fillTree("n-fill", "Now you only care about blue. Fill in the branch for “not blue”.", T2, ["1"], { first: true, has: k => k === "0", says: "Pink and yellow are both “not blue”, so $5$ of the $9$ are.", walk: [show("$4$ of the $9$ counters are blue."), show("How many are left for “not blue”?")], wait: 4000 }),
  tapPaths("n-tap", "You want *at least one* blue. Tap the paths that give that.", T2, [0, 1, 2], { why: "There is no blue on that path.", says: "At least one means one or more. That is three paths to work out.", walk: [show("One blue is enough. Two blues count as well.")], wait: 4200 }),
  tapPaths("n-left", "Which path is left over? Tap it.", T2, [3], { why: "That path has a blue on it.", says: "It is the only path with *no* blue.", walk: [show("Look for the path with no blue on it.")], wait: 3400 }),
  askTree("n-none", "What is the probability of no blue at all?", T2, [3], { lead: P("no blue") }),
  askP("n-one", "All four paths add up to $1$. What is the probability of at least one blue?", S => { keys(S); tree(T2, { lit: [0, 1, 2], ends: { 3: endTex(S, T2, 3) }, wide: true })(S) }, {
    answer: [52, 72], typed: "1−20÷72", raw: true, lead: P("at least one"), slips: [{ v: "20÷72", say: "That is the path with no blue. You want the other three." }],
    other: "The four paths make $1$. Take away the one you don't want.", walk: [show("The other three paths are everything except “no blue”."), show("So take $\\tfrac{20}{72}$ away from $1$.")],
    then: S => speak(S, "For *at least one*, work out $1 - P(\\text{none})$. It is one path, not three."), wait: 5000,
  }),
]

// ── 3. three picks ───────────────────────────────────────────────────────

const W3: Ways = { id: "wc", bag: true, kinds: [{ name: "blue", n: 4, col: BLUE }, { name: "not blue", n: 5, col: GREY }] }
const ONE_OF_3: Order[] = [[0, 1, 1], [1, 0, 1], [1, 1, 0]]

const THREE: Beat[] = [
  watch("t-intro", "Now you take out *three*. You want exactly one blue, so the others are just “not blue”.", on(ways(W3)), 5.6),
  makeWays("t-make", "Take out three counters to make one way. Then make all the other ways.", W3, ONE_OF_3, {
    why: w => (w.filter(k => !k).length > 1 ? "That is two blue ones. You want exactly one." : "Then there is no blue one at all. You want exactly one."),
    walk: [show("Take the blue one first, then two that are not blue."), show("The blue one can also be second, or third.")],
    next: "Could the blue one come in another place?", says: "The blue one can be first, second or third, so there are $3$ ways.", wait: 4200,
  }),
  fillWays("t-f1", "Fill in the top line. Every counter that comes out stays out.", W3, ONE_OF_3, [[0, 0], [0, 1], [0, 2]], { has: none, walk: [show("There are $9$ counters, then $8$, then $7$."), show("Each time, count how many of that colour are left.")] }),
  fillWays("t-f2", "Now fill in the second line.", W3, ONE_OF_3, [[1, 0], [1, 1], [1, 2]], { has: r => r === 0, sums: [0, 1], says: "The tops are $4$, $5$ and $4$ again, so it comes to the same.", walk: [show("There are $9$ counters, then $8$, then $7$."), show("Each time, count how many of that colour are left.")], wait: 4800 }),
  askWays("t-sum", "The third line is the same again. What is the probability of exactly one blue?", W3, ONE_OF_3, { shown: true, lead: P("exactly one"), says: "All three ways are equal, so $3 \\times \\tfrac{80}{504}$ gives it too.", walk: [show("Each line is one way to get exactly one blue."), show("Add the three lines.")], wait: 4400 }),
]

// ── exam questions ───────────────────────────────────────────────────────

const X1: Ways = { id: "wd", bag: true, kinds: [{ name: "yellow", n: 5, col: YELLOW }, { name: "pink", n: 3, col: PINK }, { name: "black", n: 4, col: GREY }] }
const X2: Ways = { id: "we", bag: true, kinds: [{ name: "red", n: 6, letter: "R" }, { name: "not red", n: 10 }] }
const X2ALL: Ways = { id: "wf", bag: true, kinds: [{ name: "blue", n: 7, letter: "B" }, { name: "red", n: 6, letter: "R" }, { name: "green", n: 3, letter: "G" }] }
const X3: Ways = { id: "wg", kinds: [{ name: "red", n: 4, letter: "R" }, { name: "green", n: 7, letter: "G" }, { name: "yellow", n: 2, letter: "Y" }] }
const X4: Ways = { id: "wh", line: "ISOSCELES", kinds: [["I", 1], ["S", 3], ["O", 1], ["C", 1], ["E", 2], ["L", 1]].map(([t, n]) => ({ name: String(t), letter: String(t), n: Number(n) })) }
const X5: Ways = { id: "wi", kinds: [{ name: "fiction", n: 7, letter: "F" }, { name: "non-fiction", n: 3, letter: "N" }] }
const X6: Ways = { id: "wj", kinds: [{ name: "a triangle with line symmetry", n: 4 }, { name: "another shape", n: 21 }] }
const X7: Ways = { id: "wk", line: "TRIGONOMETRY", kinds: [["T", 2], ["R", 2], ["I", 1], ["G", 1], ["O", 2], ["N", 1], ["M", 1], ["E", 1], ["Y", 1]].map(([t, n]) => ({ name: String(t), letter: String(t), n: Number(n) })) }
const X8: Ways = { id: "wl", kinds: [{ name: "History", n: 9 }, { name: "not History", n: 13 }] }
const DIFF: Order[] = [[0, 1], [1, 0], [0, 2], [2, 0], [1, 2], [2, 1]], SAME: Order[] = [[0, 0], [1, 1], [2, 2]]

/** Mia's shapes (`lit`: the ones that are asked about). */
const shapes = (lit?: boolean): Draw => S => dtable(S, {
  heads: [{ id: "k", head: "" }, { id: "t", head: "Triangle" }, { id: "q", head: "Quadrilateral" }], lit: lit ? ["y"] : [],
  rows: [{ id: "y", cells: [{ tex: "Line symmetry", phrase: true }, 4, 9] }, { id: "n", cells: [{ tex: "No line symmetry", phrase: true }, 5, 7] }],
})
/** Who studies Economics and who studies History. */
const study = (shade?: number[]): Draw => S => vset(S, [{ id: "E", tex: "E", col: BLUE }, { id: "H", tex: "H", col: PINK }], { steady: true, shade, items: [["7", 1], ["5", 3], ["4", 2], ["6", 0]].map(([t, at]) => ({ id: `n${t}`, tex: String(t), at: Number(at) })) })

const EXAM: Beat[] = [
  // w21_21 Q5(b)
  ...inQuestion("5 (b) Basma has a bag containing $5$ yellow counters, $3$ pink counters and $4$ black counters.\nShe takes two counters from the bag at random, without replacement.\nFind the probability that she takes one yellow counter and one pink counter.\nGive your answer as a fraction in its simplest form.", [
    qIntro("x1-intro", on(ways(X1)), { say: "Here is a question from a past paper. We'll do it together.", after: 9 }),
    makeWays("x1-make", "First, make every way to get one yellow and one pink.", X1, ONE_EACH, {
      why: w => (w.includes(2) ? "You want one yellow and one pink, so not a black one." : `That is two ${w[0] ? "pink" : "yellow"} ones. You want one of each.`),
      walk: [show("Tap a yellow counter, then a pink one."), show("Then make it the other way round.")], next: "Is there another way?",
    }),
    fillWays("x1-fill", "Now write the probabilities on both lines.", X1, ONE_EACH, [[0, 0], [0, 1], [1, 0], [1, 1]], { has: none, sums: [0, 1], walk: [show("There are $12$ counters at the start, and then $11$."), show("Each time, count how many of that colour there are.")], wait: 4200 }),
    askWays("x1-p", "What is the probability of one yellow and one pink?", X1, ONE_EACH, { shown: true, lowest: true, lead: P("one of each") }),
  ], { shorts: parts({ "x1-make,x1-fill,x1-p": "She takes two counters from the bag at random, without replacement.\nFind the probability that she takes one yellow counter and one pink counter.\nGive your answer as a fraction in its simplest form." }) }),
  // w22_21 Q5(b)(ii)
  ...inQuestion("5 (b) A bag contains $7$ blue counters, $6$ red counters and $3$ green counters.\nYasmin takes two counters from the bag at random without replacement.\n(ii) Find the probability that at least one of the counters is red.", [
    qIntro("x2-intro", on(ways(X2ALL)), { say: "We'll do this one together too. Look for “at least one”.", after: 9 }),
    ask("x2-n", "At least one red means everything except *no red*. How many counters are not red?", typing(ways(X2ALL)), {
      answer: 10, lead: "\\text{not red}", slips: [{ v: "6", say: "That is how many *are* red." }, { v: "16", say: "That is all of them. Leave out the red ones." }], other: "Count the blue ones and the green ones.", walk: [show("There are $7$ blue ones and $3$ green ones.")],
      then: ways(X2),
    }),
    askWays("x2-none", "She takes two. What is the probability that neither of them is red?", X2, [[1, 1]], { lead: P("no red") }),
    askWays("x2-p", "So what is the probability that at least one is red?", X2, [[0, 0], [0, 1], [1, 0]], {
      lead: P("at least one"), rest: { orders: [[1, 1]], name: "no red" }, typed: "1−90÷240", says: "Taking “no red” away from $1$ is quicker than adding three ways.",
      walk: [show("It is certain that she gets some red or no red. Together they make $1$."), show("So take the probability of no red away from $1$.")], wait: 4200,
    }),
  ], { shorts: parts({ "x2-n,x2-none,x2-p": "Yasmin takes two counters from the bag at random without replacement.\n(ii) Find the probability that at least one of the counters is red." }) }),
  // s25_23 Q23
  ...inQuestion("23 A box contains $13$ pencils.\nThere are $4$ red pencils, $7$ green pencils and $2$ yellow pencils in the box.\nTwo pencils are chosen at random from the box without replacement.\nWork out the probability that the two pencils are different colours.", [
    qIntro("x3-intro", on(ways(X3)), { say: "Try this one on your own.", after: 9 }),
    ...tracked("“different colours”", [askWays("x3-p", "What is the probability?", X3, DIFF, {
      short: true, lead: P("different"), rest: { orders: SAME, name: "the same colour" }, typed: "1−(4÷13×3÷12+7÷13×6÷12+2÷13×1÷12)", more: "Which other colours could they be?", other: "Work out one way first, like red, then green.",
      walk: [show("They are different, or they are the same colour. Those two make $1$."), show("There are only three ways to get the same colour."), show("Work out red, red. Then green, green. Then yellow, yellow."), show("Add those three, and take them away from $1$.")],
    })]),
  ], { shorts: parts({ "x3-p": "There are $4$ red pencils, $7$ green pencils and $2$ yellow pencils in the box.\nTwo pencils are chosen at random from the box without replacement.\nWork out the probability that the two pencils are different colours." }) }),
  // s22_12 Q22(b)
  ...inQuestion("22 A bag contains these $9$ letter tiles.\n(b) Nur now takes two of the $9$ letter tiles at random without replacement.\nFind the probability that both tiles show the same letter.", [
    qIntro("x4-intro", on(cards([..."ISOSCELES"])), { say: "Try this one on your own too.", after: 8 }),
    ...tracked("“the same letter”", [askWays("x4-p", "Part (b). Find the probability of the same letter twice.", X4, [[1, 1], [4, 4]], {
      lead: P("same letter"), more: "Which other letter is there more than once?", other: "Which letters are there more than once? Work out one of them first.",
      walk: [show("Only a letter that is there more than once can come twice."), show("One way is S, then S. The other one is E, then E."), show("Work out each one, then add.")],
    })]),
  ]),
  // w23_21 Q8(b)(ii)
  ...inQuestion("8 (b) There are $10$ books on a shelf.\n$7$ of the books are fiction and $3$ are non-fiction.\n(ii) Mona takes $3$ books from the $10$ books on the shelf at random without replacement.\nFind the probability that only one of the books she takes is fiction.", [
    qIntro("x5-intro", on(ways(X5)), { say: "This one has three picks, so we'll do it together.", after: 9 }),
    makeWays("x5-make", "Only one is fiction. Make every way that can happen.", X5, ONE_OF_3, {
      why: w => (w.filter(k => !k).length > 1 ? "That is two fiction books. She takes only one." : "Then none of them is fiction. One of them has to be."),
      walk: [show("Take a fiction book first, then two that are non-fiction."), show("The fiction book can also be second, or third.")], next: "Could the fiction book come in another place?",
    }),
    fillWays("x5-fill", "Write the probabilities on the top line.", X5, ONE_OF_3, [[0, 0], [0, 1], [0, 2]], { has: none, sums: [0], walk: [show("There are $10$ books, then $9$, then $8$."), show("Each time, count how many of that kind are left.")], says: "The other two lines come to the same.", wait: 4200 }),
    askWays("x5-p", "What is the probability that only one is fiction?", X5, ONE_OF_3, { shown: true, lead: P("only one") }),
  ], { shorts: parts({ "x5-make,x5-fill,x5-p": "$7$ of the books are fiction and $3$ are non-fiction.\n(ii) Mona takes $3$ books from the $10$ books on the shelf at random without replacement.\nFind the probability that only one of the books she takes is fiction." }) }),
  // w24_21 Q11(c)
  ...inQuestion("11 Mia has $25$ shapes.\nShe uses their properties to sort them into groups.\nThe table shows the number of shapes in each group.\n(c) Mia takes three of the $25$ shapes at random without replacement.\nFind the probability that only one of the shapes is a triangle with line symmetry.", [
    qIntro("x6-intro", on(shapes()), { say: "Now one like it, on your own.", after: 10 }),
    ...tracked("three picks", [askWays("x6-p", "Part (c). Read it slowly, then find the probability.", X6, ONE_OF_3, {
      board: shapes(), lead: P("only one"), more: "Could that shape come in another place?", slips: [{ v: "4÷25", say: "That is for one shape. She takes three." }],
      other: "How many are triangles with line symmetry, and how many are not? Work out one way first.",
      walk: [show("$4$ of the $25$ shapes are triangles with line symmetry.", shapes(true)), show("So the other $21$ are not."), show("Work out one of those, then two of the others."), show("It can come first, second or third, so there are $3$ ways.")],
    })]),
  ], { shorts: parts({ "x6-p": "(c) Mia takes three of the $25$ shapes at random without replacement.\nFind the probability that only one of the shapes is a triangle with line symmetry." }) }),
  // s18_21 Q4(b)
  ...inQuestion("4 Twelve lettered tiles spelling the word TRIGONOMETRY are placed inside a bag.\n(b) All the tiles are placed back in the bag, a tile is then taken at random and placed on the table.\nA second tile is taken at random and placed to the right of the first tile.\nA third tile is taken at random and placed to the right of the second tile.\nFind the probability that, in the order the tiles were placed on the table, they spell GET.", [
    qIntro("x7-intro", on(cards([..."TRIGONOMETRY"])), { say: "Try this one on your own. Think about the order.", after: 11 }),
    ...tracked("when the order matters", [askWays("x7-p", "Part (b). Find the probability that they spell GET.", X7, [[3, 7, 0]], {
      lead: P("\\text{GET}"), slips: [{ v: "1÷1320", say: "Look at the tiles again. There are two T's." }, { v: "12÷1320", say: "They have to come in this order, so there is only one way." }, { v: "6÷1320", say: "They have to come in this order, so there is only one way." }],
      other: "First comes G, then E, then T. How many tiles are left each time?", walk: [show("The first tile has to be G. There is one G."), show("Then E, with $11$ tiles left. Then T, with $10$ left."), show("There are two T's. Multiply the three probabilities.")],
      says: "The order is fixed, so there is only one way.", wait: 3800,
    })]),
  ], { shorts: parts({ "x7-p": "A tile is taken at random and placed on the table. A second one is placed to the right of it, and a third one to the right of that.\nFind the probability that, in the order the tiles were placed on the table, they spell GET." }) }),
  // w25_22 Q19
  ...inQuestion("19 A group of $22$ students are asked if they study Economics $(E)$ or History $(H)$.\nThe Venn diagram shows the results.\n(a) Write down the number of students who study both Economics and History.\n(b) Find $n(E \\cap H')$.\n(c) Three of the students from the group are selected at random.\nFind the probability that they all study History.", [
    qIntro("x8-intro", on(study()), { say: "The last one. Do it on your own.", after: 11 }),
    ...tracked("reading a Venn diagram", [
      ask("x8-a", "Part (a). How many students study both subjects?", typing(study()), { answer: 5, lead: "\\text{both}", slips: [{ v: "16", say: "That is everyone who studies at least one. Look only where the circles overlap." }], other: "Look at the part that is inside both circles.", walk: [show("It is the part in the middle.", study([3]))], then: study([3]) }),
      ask("x8-b", "Part (b). Find $n(E \\cap H')$.", typing(study()), { answer: 7, lead: "n(E \\cap H')", slips: [{ v: "12", say: "$5$ of those study History as well. $H'$ means not in $H$." }, { v: "13", say: "That counts everyone who is not in $H$. They have to be in $E$ too." }], other: "They are in $E$, but not in $H$.", walk: [show("$H'$ is everyone who is not in $H$."), show("So it is inside $E$, but outside $H$.", study([1]))], then: study([1]) }),
    ]),
    ...tracked("three picks", [askWays("x8-c", "Part (c). Find the probability that all $3$ study History.", X8, [[0, 0, 0]], {
      board: study(), lead: P("all History"), slips: [{ v: "24÷9240", say: "Some of them study both. They count for History too." }, { v: "9÷22", say: "That is for one student. Three are selected." }],
      other: "How many students are in $H$ altogether? Then there is one fewer each time.", walk: [show("Everyone inside $H$ studies History. That is $5 + 4 = 9$.", study([3, 2])), show("The same student can't be selected twice, so there is one fewer each time."), show("Multiply the three probabilities.")],
      then: study([3, 2]),
    })]),
  ], { shorts: parts({ "x8-a": "(a) Write down the number of students who study both Economics and History.", "x8-b": "(b) Find $n(E \\cap H')$.", "x8-c": "(c) Three of the students from the group are selected at random.\nFind the probability that they all study History." }) }),
]

// ── check yourself ───────────────────────────────────────────────────────

const lettered = (id: string, ...ks: [string, string, number][]): Ways => ({ id, kinds: ks.map(([name, letter, n]) => ({ name, letter, n })) })
const C1 = lettered("wp", ["milk", "M", 4], ["dark", "D", 2], ["white", "W", 3]), C1B = lettered("wq", ["black", "B", 3], ["white", "W", 4], ["grey", "G", 1])
const C2 = lettered("wr", ["broken", "B", 3], ["working", "W", 5]), C2B = lettered("ws", ["winning", "W", 4], ["losing", "L", 6])
const C3 = lettered("wu", ["a girl", "G", 6], ["a boy", "B", 3]), C3B = lettered("wv", ["brown", "B", 5], ["white", "W", 3])
const C4 = lettered("ww", ["bad", "B", 2], ["good", "G", 5]), C4B = lettered("wx", ["red", "R", 3], ["blue", "B", 5])
const LEAST2: Order[] = [[0, 0], [0, 1], [1, 0]]

const CHECK: Beat[] = checkUp("c", [
  pictured("both orders", ["A box has $4$ milk chocolates, $2$ dark ones and $3$ white ones. Sana eats two, chosen at random.", askWays("c1", "What is the probability that she eats one milk and one white?", C1, [[0, 2], [2, 0]], { lead: P("milk and white"), more: "Can they come in the other order?" })],
    ["A drawer has $3$ black socks, $4$ white ones and $1$ grey one. Two socks are taken out at random.", askWays("c1-like", "One more. What is the probability of one black and one white?", C1B, ONE_EACH, { lead: P("black and white"), more: "Can they come in the other order?" })]),
  pictured("“at least one”", ["$3$ of the $8$ pens in a box are broken. Two pens are taken at random without replacement.", askWays("c2", "What is the probability that at least one is broken?", C2, LEAST2, { lead: P("at least one"), rest: { orders: [[1, 1]], name: "no broken pen" }, typed: "1−20÷56" })],
    ["$4$ of the $10$ tickets in a box win. Hamza takes two at random without replacement.", askWays("c2-like", "One more. What is the probability that at least one wins?", C2B, LEAST2, { lead: P("at least one"), rest: { orders: [[1, 1]], name: "no win" }, typed: "1−30÷90" })]),
  pictured("three picks", ["There are $6$ girls and $3$ boys in a club. Three of them are chosen at random.", askWays("c3", "What is the probability that all three are girls?", C3, [[0, 0, 0]], { lead: P("all girls") })],
    ["$5$ of the $8$ eggs in a box are brown, and the others are white. Three eggs are taken at random.", askWays("c3-like", "One more. What is the probability that all three are brown?", C3B, [[0, 0, 0]], { lead: P("all brown") })]),
  pictured("“exactly one” of three", ["$2$ of the $7$ apples in a bag are bad. Three apples are taken at random.", askWays("c4", "What is the probability that exactly one of them is bad?", C4, ONE_OF_3, { lead: P("exactly one"), more: "Can the bad one come in another place?" })],
    ["A pack has $3$ red cards and $5$ blue ones. Three cards are taken at random without replacement.", askWays("c4-like", "One more. What is the probability that exactly one of them is red?", C4B, ONE_OF_3, { lead: P("exactly one"), more: "Can the red one come in another place?" })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, you don't need the whole tree. Write only the ways that give what you want.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Write every way it can happen. The same two in the other order is another way.",
          "Multiply along each way, then add the ways.",
          "For “at least one”, work out $1 - P(\\text{none})$.",
          "With three picks, the one you want can come first, second or third.",
          "If the order is fixed, there is only one way.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...TWO, ...LEAST, ...THREE, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["a-intro", "Only the ways you want"],
  ["n-fill", "At least one"],
  ["t-intro", "Three picks"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
