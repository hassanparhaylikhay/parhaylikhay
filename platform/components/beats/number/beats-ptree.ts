/**
 * Tree diagrams (8.3, the sixth lesson of Unit 8), on the number board.
 *
 * It starts from a grid the student knows. A counter is taken from a bag of
 * 3 blue and 2 pink, put back, and another is taken: 25 pairs, and the ones
 * that are both blue make a block 3 wide and 3 tall. That is why the two
 * probabilities are multiplied. The grid of a bigger bag would be huge, so
 * the same thing is drawn as a tree, branch by branch, and the student writes
 * on it: along a path you multiply, and paths that both do are added.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * w17_12 Q19 → 0.49, 0.42; w21_21 Q5(a) → 6/10, 48/100; s25_23 Q8 → 36/100;
 * s24_21 Q11(a) → 10 or 11, 0.1225, 0.455; s19_11 Q18 → 0.74; s11_11 Q21 →
 * 4/15, 1/15; w20_12 Q15 → 6/35, 0, 17/35.
 *
 * Colours: the counters are blue and pink, the boxes of the grid we want are
 * shaded chalk, and the path we are looking at is yellow.
 */

import { applyParts } from "../chapter"
import { type Scene, BLUE, CHALK, PINK, resetBeat } from "./scene"
import { type Beat, ask, inQuestion, look, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { keys, pic, speak, tapOn } from "./stat-kit"
import { type Bag, COLOUR, P, askP, bag, cards, takeOut } from "./chance"
import { type Pairs, type PairsO, all, grid, pairOf } from "./pairs"
import { type PTree, type Twig, askTree, endTex, fillEnds, fillTree, tapPaths, tree, treeSecs } from "./ptree"

type Draw = (S: Scene) => void
const on = (f: Draw): Draw => S => { pic(S); f(S) }
const typing = (f: Draw): Draw => S => { keys(S); f(S) }
const show = (say: string, f?: Draw) => ({ say, ...(f ? { show: f } : {}) })
/** The card keeps only the part that is asked: steps (by their ids) and the words for them. */
const parts = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).flatMap(([ids, t]) => ids.split(",").map(id => [id, t])))
/** The same second branches after each first one. */
const both = (id: string, heads: [string, string] | undefined, twigs: Twig[], then: Twig[] = twigs): PTree => ({ id, heads, twigs: twigs.map(t => ({ ...t, then: then.map(q => ({ ...q })) })) })

// ── 1. from the grid to the tree ─────────────────────────────────────────

const BAG: Bag = { id: "ptree", n: [[BLUE, 3], [PINK, 2]], per: 3 }
const BALLS = [BLUE, BLUE, BLUE, PINK, PINK]
const G: Pairs = { id: "tg", top: BALLS, side: BALLS, balls: true, titles: ["First counter", "Second counter"] }
const pairs = (o: PairsO = {}) => grid(G, { col: CHALK, ...o })
const block = (a: string, b: string) => all(G).filter(k => { const [x, y] = pairOf(G, k); return x === a && y === b })
const BB = block(BLUE, BLUE), BP = block(BLUE, PINK)
const nameAt = (k: number) => pairOf(G, k).map(c => COLOUR[c as string]).join(", then ")
const HEADS_BLUE = ["t0", "t1", "t2", "s0", "s1", "s2"]

const T1 = both("ta", ["First counter", "Second counter"], [{ name: "blue", p: "3÷5", col: BLUE }, { name: "pink", p: "2÷5", col: PINK }])
const none = () => false

const GRID: Beat[] = [
  watch("g-intro", "This bag has $3$ blue counters and $2$ pink ones.", on(bag(BAG)), 3.4),
  takeOut("g-take", "Tap the bag to take a counter out. It goes back in, then you take another.", BAG, {
    times: 2, says: got => (got.length === 1 ? `It's ${got[0]}. It goes back in, so there are $5$ again.` : `You got ${got[0]}, then ${got[1]}.`),
  }),
  watch("g-grid", "The first counter goes along the top, and the second goes down the side.", on(pairs()), 5),
  ask("g-n", "Every box is one pair. How many pairs are there?", typing(pairs()), {
    answer: 25, lead: "\\text{pairs}", slips: [{ v: "10", say: "That adds them. Each of the $5$ can go with any of the $5$." }, { v: "5", say: "That is one line of the grid. Count all the lines." }, { v: "20", say: "The first one goes back in, so the same counter can come twice." }],
    other: "Count the boxes. How many lines, and how many in each?", walk: [show("There are $5$ boxes in each line."), show("There are $5$ lines like that.")],
  }),
  tapOn("g-tap", "Tap a box where both counters are blue.", S => { pic(S); pairs({ tap: true, next: BB[0] })(S) }, {
    check: (_S, k) => BB.includes(Number(k.slice(2))) || `That box is ${nameAt(Number(k.slice(2)))}.`,
    walk: [show("Find a blue counter along the top, and one down the side."), show("The box is where the two lines meet.", pairs({ at: BB[0], tap: true, next: BB[0] }))],
    then: S => { pairs({ on: BB })(S); speak(S, "All of these boxes are blue, then blue.") }, wait: 3600,
  }),
  askP("g-p", "What is the probability that both are blue?", typing(pairs({ on: BB })), {
    answer: [9, 25], lead: P("both blue"), slips: [{ v: "3÷5", say: "That is for one counter. Here both of them have to be blue." }, { v: "6÷25", say: "Count the shaded boxes again. There are $3$ lines of $3$." }, { v: "9÷10", say: "Any of the pairs can come up. How many pairs are there?" }, { v: "9÷16", say: "Any of the pairs can come up. Count the shaded ones too." }],
    other: "Count the shaded boxes, and put that over all the boxes.", walk: [show("The shaded boxes are the pairs you want."), show("There are $25$ boxes altogether.")],
  }),
  watch("m-why", "The block is $3$ wide and $3$ tall, because $3$ of the $5$ are blue each time.", on(pairs({ on: BB, lit: HEADS_BLUE })), 5.6),
  askP("m-mul", "Now multiply $\\frac{3}{5}$ by $\\frac{3}{5}$. What do you get?", typing(pairs({ on: BB, lit: HEADS_BLUE })), {
    answer: [9, 25], lead: "\\dfrac{3}{5} \\times \\dfrac{3}{5}", raw: true, slips: [{ v: "6÷10", say: "That adds the tops and the bottoms. Multiply them." }, { v: "6÷25", say: "$3 \\times 3$ is not $6$." }, { v: "9÷5", say: "Multiply the bottoms as well." }, { v: "6÷5", say: "That adds the two fractions. Multiply them." }, { v: "1", say: "That divides them. Multiply the tops, then the bottoms." }],
    other: "Multiply the tops, then multiply the bottoms.", walk: [show("Multiply the two tops."), show("Then multiply the two bottoms.")],
    then: S => speak(S, "It is the same as counting. So for one thing *and then* another, you multiply."), wait: 5200,
  }),
  askP("m-bp", "What is the probability of blue first, then pink?", typing(pairs()), {
    answer: [6, 25], lead: P("blue, then pink"), raw: true, typed: "3÷5×2÷5", slips: [{ v: "1", say: "That adds them. For one *and then* the other, multiply." }, { v: "9÷25", say: "That is blue, then blue. The second one has to be pink." }, { v: "12÷25", say: "That counts pink first as well. Here blue comes first." }, { v: "5÷25", say: "Multiply the tops. Don't add them." }, { v: "2÷5", say: "That is only the second counter. The first has to be blue." }, { v: "3÷5", say: "That is only the first counter. The second has to be pink." }],
    other: "What is the chance of blue? And then of pink?", walk: [show("The chance of blue first is $\\frac{3}{5}$."), show("The chance of pink next is $\\frac{2}{5}$."), show("Multiply the two.")],
    then: S => { pairs({ on: BP })(S); speak(S, "The grid says the same. $6$ of the $25$ boxes are blue, then pink.") }, wait: 4800,
  }),
  watch("m-big", "A bag of $50$ counters would need $2500$ boxes. So we draw a *tree diagram* instead.", on(tree(T1, { has: none })), treeSecs(T1) + 2),
]

// ── 2. drawing the tree ──────────────────────────────────────────────────

const TREE: Beat[] = [
  watch("t-first", "The first counter is blue or pink, so the tree starts with two branches.", on(tree(T1, { first: true, has: none })), 4.6),
  fillTree("t-p1", "Write the probability on each branch.", T1, ["0", "1"], {
    first: true, has: none,
    why: (k, v) => (v === (k === "0" ? 3 : 2) ? `There are $${v}$ of them. Write that out of $5$.` : v === 0.5 ? "There are more blue ones than pink ones, so it isn't half." : null),
    walk: [show("There are $5$ counters in the bag, and $3$ are blue."), show("The other $2$ are pink.")],
    says: "They add up to $1$, because it has to be one or the other.", wait: 4400,
  }),
  watch("t-second", "Next comes the second counter, so each branch splits into two again.", on(tree(T1, { has: k => k.length === 1 })), 4.8),
  fillTree("t-p2", "The first counter went back in the bag. Fill in the new branches.", T1, ["00", "01", "10", "11"], {
    has: k => k.length === 1,
    why: (k, v) => (Math.abs(v - (k[1] === "0" ? 2 / 4 : 1 / 4)) < 1e-9 || Math.abs(v - (k[1] === "0" ? 3 / 4 : 2 / 4)) < 1e-9 ? "The first counter went back in, so there are $5$ in the bag again." : null),
    walk: [show("The first counter is back, so it is the same bag as before."), show("So $3$ of the $5$ are blue, whatever came first.")],
    says: "It is the same bag again, so the numbers are the same.", wait: 4200,
  }),
  tapPaths("t-tap", "Every path is one result. Tap the end of the path for blue, then blue.", T1, [0], { why: "Both of them have to be blue." }),
  askTree("t-mul", "What is the probability of blue, then blue?", T1, [0], {
    lead: P("blue, blue"), says: "So you *multiply along the path*. The answer goes at the end of it.", wait: 5000,
  }),
  fillEnds("t-ends", "Now do the same for the other three ends.", T1, [1, 2, 3], {
    got: [0], walk: [show("Take one end, and go back along its path."), show("Multiply the two numbers on the way.")],
  }),
  askP("t-sum", "What do the four ends add up to?", S => { keys(S); tree(T1, { ends: Object.fromEntries([0, 1, 2, 3].map(e => [e, endTex(S, T1, e)])) })(S) }, {
    answer: [25, 25], lead: "\\dfrac{9}{25} + \\dfrac{6}{25} + \\dfrac{6}{25} + \\dfrac{4}{25}", slips: [{ v: "25÷100", say: "The bottoms are the same, so add only the tops." }],
    other: "The bottoms are the same, so add the tops.", walk: [show("The bottoms are all $25$, so add the tops."), show("$9 + 6 + 6 + 4$ out of $25$.")],
    then: S => speak(S, "The ends always add up to $1$, so you can check your tree with them."), wait: 4600,
  }),
]

// ── 3. more than one path ────────────────────────────────────────────────

const MORE: Beat[] = [
  tapPaths("o-tap", "You want one counter of each colour. Tap the two paths that give that.", T1, [1, 2], {
    why: "Those two are the same colour.", ends: [0, 1, 2, 3], walk: [show("Blue can come first, or pink can come first.")],
  }),
  askTree("o-p", "What is the probability of one of each colour?", T1, [1, 2], {
    lead: P("one of each"), had: [0, 1, 2, 3], more: "Which other path gives one of each?", says: "Both paths give what you want, so *add them*.", wait: 4200,
  }),
  tapPaths("a-tap", "Now you want *at least one* blue. Tap every path that gives that.", T1, [0, 1, 2], {
    why: "There is no blue on it.", ends: [0, 1, 2, 3], says: "At least one means one or more, so two blues count as well.", wait: 4200,
    walk: [show("At least one blue means one blue, or two."), show("So look for every path with blue on it.")],
  }),
  askTree("a-p", "What is the probability of at least one blue?", T1, [0, 1, 2], {
    lead: P("at least one blue"), had: [0, 1, 2, 3], more: "Which other paths have a blue on them?",
    says: "Only one path has no blue. So $1 - \\frac{4}{25}$ is a quicker way.", wait: 5000,
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

const X1 = both("xa", ["First arrow", "Second arrow"], [{ name: "hit", p: "0.7" }, { name: "miss", p: "0.3" }])
const CARDS = [2, 2, 2, 3, 4, 5, 5, 6, 8, 9], EVENS = CARDS.flatMap((v, i) => (v % 2 ? [] : [i]))
const X2 = both("xb", ["First card", "Second card"], [{ name: "even\nnumber", word: "even", p: "6÷10" }, { name: "odd\nnumber", word: "odd", p: "4÷10" }])
const X3 = both("xc", ["First tile", "Second tile"], [{ name: "Black", word: "black", p: "4÷10" }, { name: "White", word: "white", p: "6÷10" }])
const X4 = both("xd", ["First day", "Second day"], [{ name: "Above\n$14^\\circ\\text{C}$", word: "above", p: "0.35" }, { name: "$14^\\circ\\text{C}$\nor below", word: "below", p: "0.65" }])
const wins = (p: string, q: string): Twig[] => [{ name: "Team\nwins", word: "the team wins", p }, { name: "Team does\nnot win", word: "the team does not win", p: q }]
const X5: PTree = { id: "xe", twigs: [{ name: "Jim\nplays", word: "Jim plays", p: "0.7", then: wins("0.8", "0.2") }, { name: "Jim does\nnot play", word: "Jim does not play", p: "0.3", then: wins("0.6", "0.4") }] }
const X6 = both("xf", ["Trousers", "Shirt"], [{ name: "Grey", word: "grey", p: "1÷3" }, { name: "Black", word: "black", p: "2÷3" }], [{ name: "Red", word: "red", p: "4÷5" }, { name: "Yellow", word: "yellow", p: "1÷5" }])
const X7 = both("xg", ["First bag", "Second bag"], [{ name: "Red", word: "red", p: "3÷7" }, { name: "White", word: "white", p: "4÷7" }], [{ name: "Red", word: "red", p: "2÷5" }, { name: "Blue", word: "blue", p: "3÷5" }])
const only = (...ks: string[]) => (k: string) => ks.includes(k)
const SIX = ["0", "1", "00", "01", "10", "11"]
const BACK = "It goes back in, so there are $10$ again."

const EXAM: Beat[] = [
  // w17_12 Q19
  ...inQuestion("19 Each time an archer fires an arrow, the probability that she hits the target is $0.7$.\nShe fires two arrows.\n(a) Complete the tree diagram.\n(b) Find the probability that\n(i) she hits the target twice,\n(ii) she hits the target exactly once.", [
    qIntro("x1-intro", on(tree(X1, { has: only("0", "00") })), { say: "Here is a question from a past paper. We'll do it together.", after: 8 }),
    fillTree("x1-fill", "Part (a). Fill in the empty branches.", X1, ["1", "01", "10", "11"], {
      has: only("0", "00"), walk: [show("She hits or she misses, so the two add up to $1$."), show("The second arrow has the same chances as the first.")],
    }),
    tapPaths("x1-tap", "Part (b)(i). Tap the path where she hits the target twice.", X1, [0], { why: "She has to hit it both times." }),
    askTree("x1-p", "What is the probability that she hits it twice?", X1, [0], { lead: P("twice") }),
    tapPaths("x1-tap2", "Part (b)(ii). Tap the paths with exactly one hit.", X1, [1, 2], { why: "It doesn't have exactly one hit.", walk: [show("She can hit first, then miss."), show("Or she can miss first, then hit.")] }),
    askTree("x1-q", "What is the probability of exactly one hit?", X1, [1, 2], { lead: P("exactly once"), more: "Which other path has one hit?" }),
  ], { shorts: parts({ "x1-fill": "The probability that she hits the target is $0.7$. She fires two arrows.\n(a) Complete the tree diagram.", "x1-tap,x1-p": "(b) Find the probability that\n(i) she hits the target twice.", "x1-tap2,x1-q": "(b) Find the probability that\n(ii) she hits the target exactly once." }) }),
  // w21_21 Q5(a)
  ...inQuestion("5 (a) Khalid has these $10$ number cards.\nHe takes a card at random, notes the number and replaces it.\nHe then takes a second card.\n(i) Find the probability that the first card Khalid takes shows an even number.\n(ii) Complete the tree diagram.\n(iii) Work out the probability that Khalid takes one odd number and one even number.", [
    qIntro("x2-intro", on(cards(CARDS)), { say: "We'll do this one together too.", after: 9 }),
    askP("x2-e", "Part (i). What is the probability of an even number?", typing(cards(CARDS)), {
      answer: [6, 10], lead: P("even"), slips: [{ v: "4÷10", say: "Each $2$ is a card of its own, so count all three of them." }, { v: "6÷4", say: "All the cards go on the bottom, not only the odd ones." }],
      other: "Count the cards with an even number.", walk: [show("These cards have an even number.", cards(CARDS, { on: EVENS })), show("Put how many there are over all $10$ cards.")], then: cards(CARDS, { on: EVENS }),
    }),
    fillTree("x2-fill", "Part (ii). The card goes back in. Fill in the tree diagram.", X2, SIX, {
      has: none, why: (k, v) => (k.length > 1 && [5 / 9, 6 / 9, 3 / 9, 4 / 9].some(q => Math.abs(q - v) < 1e-9) ? "The card is replaced, so there are $10$ cards again." : null),
      walk: [show("$6$ of the $10$ cards are even, so the other $4$ are odd."), show("The card goes back, so the second branches are the same.")],
    }),
    tapPaths("x2-tap", "Part (iii). Tap the paths with one odd number and one even number.", X2, [1, 2], { why: "It needs one of each.", walk: [show("The even number can come first, or the odd one can.")] }),
    askTree("x2-p", "What is the probability of one of each?", X2, [1, 2], { lead: P("one of each"), more: "Which other path has one of each?" }),
  ], { shorts: parts({ "x2-e": "(i) Find the probability that the first card Khalid takes shows an even number.", "x2-fill": "He takes a card at random, notes the number and replaces it. He then takes a second card.\n(ii) Complete the tree diagram.", "x2-tap,x2-p": "(iii) Work out the probability that Khalid takes one odd number and one even number." }) }),
  // s25_23 Q8
  ...inQuestion("8 A bag contains $4$ black tiles and $6$ white tiles.\nA tile is chosen at random from the bag and is then replaced.\nA second tile is then chosen at random.\n(a) Complete the tree diagram.\n(b) Work out the probability that both tiles are white.", [
    qIntro("x3-intro", on(tree(X3, { has: none })), { say: "Try this one on your own.", after: 8 }),
    ...tracked("filling in a tree", [fillTree("x3-fill", "Part (a). Complete the tree diagram.", X3, SIX, {
      has: none, why: (k, v) => (k.length > 1 && [3 / 9, 4 / 9, 5 / 9, 6 / 9].some(q => Math.abs(q - v) < 1e-9) ? BACK : null),
      walk: [show("How many tiles are in the bag altogether?"), show("The first tile is replaced, so the bag is the same again.")],
    })]),
    ...tracked("multiplying along a path", [askTree("x3-p", "Part (b). Find the probability that both are white.", X3, [3], { lead: P("both white") })]),
  ], { shorts: parts({ "x3-fill": "$4$ black tiles and $6$ white tiles.\nA tile is chosen at random from the bag and is then replaced. A second tile is then chosen at random.\n(a) Complete the tree diagram.", "x3-p": "(b) Work out the probability that both tiles are white." }) }),
  // s24_21 Q11(a)
  ...inQuestion("11 (a) On any day in January, the probability the temperature at a weather station is above $14^\\circ\\text{C}$ is $0.35$.\n(i) There are $31$ days in January.\nFind the number of days in January when you would expect the temperature to be above $14^\\circ\\text{C}$.\n(ii) The temperature on two consecutive days in January is recorded.\n(a) Complete the tree diagram.\n(b) Find the probability that the temperature is above $14^\\circ\\text{C}$ on both days.\n(c) Find the probability that the temperature is above $14^\\circ\\text{C}$ on only one of the two days.", [
    qIntro("x4-intro", on(tree(X4, { has: only("0", "00") })), { say: "Try this one on your own too.", after: 10 }),
    ...tracked("an expected number", [ask("x4-n", "Part (i). How many days above $14^\\circ\\text{C}$ do you expect?", typing(tree(X4, { has: only("0", "00") })), {
      answer: 11, lead: "\\text{days}", calc: true, dec: true, dp: 2,
      check: (_S, v) => (v === 10 || v === 11 ? { v: "right" } : Math.abs(v - 10.85) < 0.051 ? { v: "notyet", say: "That's right. Now, how many whole days is that?" } : { v: "wrong", say: Math.abs(v - 20.15) < 0.2 || v === 20 ? "That is how many days are $14^\\circ\\text{C}$ or below." : "Multiply the number of days by the probability." }),
      walk: [show("There are $31$ days, and the probability is $0.35$ for each."), show("Multiply the two numbers.")],
    })]),
    ...tracked("filling in a tree", [fillTree("x4-fill", "Part (ii)(a). Complete the tree diagram.", X4, ["1", "01", "10", "11"], { has: only("0", "00"), walk: [show("It is above $14^\\circ\\text{C}$ or it isn't, so the two add up to $1$.")] })]),
    ...tracked("multiplying along a path", [askTree("x4-p", "Part (ii)(b). Find the probability of two days above $14^\\circ\\text{C}$.", X4, [0], { lead: P("both days") })]),
    ...tracked("adding the paths", [askTree("x4-q", "Part (ii)(c). Find the probability of only one day above $14^\\circ\\text{C}$.", X4, [1, 2], { lead: P("only one day"), more: "Which other path has only one day above $14^\\circ\\text{C}$?" })]),
  ], { shorts: parts({ "x4-n": "The probability the temperature is above $14^\\circ\\text{C}$ is $0.35$.\n(i) There are $31$ days in January. Find the number of days in January when you would expect the temperature to be above $14^\\circ\\text{C}$.", "x4-fill": "(ii) The temperature on two consecutive days in January is recorded.\n(a) Complete the tree diagram.", "x4-p": "(b) Find the probability that the temperature is above $14^\\circ\\text{C}$ on both days.", "x4-q": "(c) Find the probability that the temperature is above $14^\\circ\\text{C}$ on only one of the two days." }) }),
  // s19_11 Q18
  ...inQuestion("18 Jim plays for his local football team.\nThe probability that Jim plays in the next match is $0.7$.\nIf Jim plays in the match, the probability of his team winning is $0.8$.\nIf Jim does not play in the match, the probability of his team winning is $0.6$.\n(a) Complete the tree diagram.\n(b) Calculate the probability that Jim's team wins their next match.", [
    qIntro("x5-intro", on(tree(X5, { has: only("00", "10") })), { say: "We'll do this one together. The second branches are *not* the same here.", after: 9 }),
    fillTree("x5-f1", "Part (a). Start with the first two branches. Does Jim play?", X5, ["0", "1"], { has: only("00", "10"), walk: [show("The question says the probability that Jim plays."), show("The two branches add up to $1$.")] }),
    fillTree("x5-f2", "Now fill in the branches where the team does not win.", X5, ["01", "11"], {
      has: only("0", "1", "00", "10"), why: (k, v) => (near(v, 0.3) ? "$0.3$ is for Jim not playing. Look at the other branch from the same point." : near(v, k === "01" ? 0.4 : 0.2) ? `Look at the branch above it, which is $${k === "01" ? "0.8" : "0.6"}$.` : null),
      walk: [show("The team wins or it doesn't, so those two add up to $1$."), show("Do that for each pair on its own.")],
    }),
    tapPaths("x5-tap", "Part (b). Tap the paths where the team wins.", X5, [0, 2], { why: "The team does not win there.", walk: [show("The team can win with Jim, or without him.")] }),
    askTree("x5-p", "What is the probability that the team wins?", X5, [0, 2], {
      lead: P("wins"), more: "In which other path does the team win?", slips: [{ v: "1.4", say: "Those are for two different matches. Multiply along each path first." }, { v: "0.48", say: "Jim can't play and not play in one match. Follow one path at a time." }],
    }),
  ], { shorts: parts({ "x5-f1": "The probability that Jim plays in the next match is $0.7$.\n(a) Complete the tree diagram.", "x5-f2": "If Jim plays in the match, the probability of his team winning is $0.8$.\nIf Jim does not play in the match, the probability of his team winning is $0.6$.\n(a) Complete the tree diagram.", "x5-tap,x5-p": "(b) Calculate the probability that Jim's team wins their next match." }) }),
  // s11_11 Q21
  ...inQuestion("21 Kelvin chooses a pair of trousers and a shirt to wear for college.\nHe chooses grey trousers or black trousers.\nHe chooses a red shirt or a yellow shirt.\nThe probability that he chooses grey trousers is $\\frac{1}{3}$.\nThe probability that he chooses a red shirt is $\\frac{4}{5}$.\nHis choice of shirt is independent of his choice of trousers.\n(a) Complete the tree diagram.\n(b) What is the probability that Kelvin chooses grey trousers and a red shirt?\n(c) What is the probability that Kelvin does *not* choose either black trousers or a red shirt?", [
    qIntro("x6-intro", on(tree(X6, { has: none })), { say: "Try this one on your own.", after: 11 }),
    ...tracked("filling in a tree", [fillTree("x6-fill", "Part (a). Complete the tree diagram.", X6, SIX, { has: none, walk: [show("The first branches are for the trousers."), show("The second branches are for the shirt, whatever the trousers are.")] })]),
    ...tracked("multiplying along a path", [askTree("x6-p", "Part (b). Find the probability of grey, then red.", X6, [0], { lead: P("grey and red") })]),
    ...tracked("reading what a question asks", [askTree("x6-q", "Part (c). Read it slowly, then find the probability.", X6, [1], {
      lead: P("not black, not red"), slips: [{ v: "14÷15", say: "That is when he *does* choose one of them." }, { v: "11÷15", say: "That only leaves out grey with red. Which path has no black and no red?" }],
      other: "Which path has no black trousers and no red shirt?", walk: [show("He doesn't choose black trousers, so they are grey."), show("He doesn't choose a red shirt, so it is yellow.", tree(X6, { lit: [1], wide: true })), show("Multiply the two numbers on that path.")],
    })]),
  ], { shorts: parts({ "x6-fill": "The probability that he chooses grey trousers is $\\frac{1}{3}$.\nThe probability that he chooses a red shirt is $\\frac{4}{5}$.\nHis choice of shirt is independent of his choice of trousers.\n(a) Complete the tree diagram.", "x6-p": "(b) What is the probability that Kelvin chooses grey trousers and a red shirt?", "x6-q": "(c) What is the probability that Kelvin does *not* choose either black trousers or a red shirt?" }) }),
  // w20_12 Q15
  ...inQuestion("15 Two bags contain beads.\nThe first bag contains $7$ beads, of which $3$ are red and $4$ are white.\nThe second bag contains $5$ beads, of which $2$ are red and $3$ are blue.\nOne bead is taken, at random, from each bag.\nThe tree diagram is shown below.\nFind the probability that\n(a) both beads are red,\n(b) both beads are white,\n(c) *exactly* one bead is red.", [
    qIntro("x7-intro", on(tree(X7)), { say: "The last one. Do it on your own.", after: 9 }),
    ...tracked("multiplying along a path", [askTree("x7-p", "Part (a). Find the probability that both are red.", X7, [0], { lead: P("both red") })]),
    ...tracked("something that can't happen", [askP("x7-z", "Part (b). Find the probability that both are white.", typing(tree(X7, { wide: true })), {
      answer: [0, 1], lead: P("both white"), slips: [{ v: "16÷49", say: "The second bead comes from the other bag. Are there white ones in it?" }, { v: "4÷7", say: "That is only the first bead. Can the second one be white?" }],
      other: "Look for a path with white, then white.", walk: [show("The first bead can be white."), show("Are there any white beads in the second bag?")],
      then: S => speak(S, "There are no white beads in the second bag."),
    })]),
    ...tracked("adding the paths", [askTree("x7-q", "Part (c). Find the probability that exactly one is red.", X7, [1, 2], { lead: P("exactly one red"), more: "Which other path has exactly one red?", slips: [{ v: "23÷35", say: "Red, then red has two red beads. Leave that path out." }] })]),
  ], { shorts: parts({ "x7-p": "One bead is taken, at random, from each bag.\nFind the probability that\n(a) both beads are red.", "x7-z": "One bead is taken, at random, from each bag.\nFind the probability that\n(b) both beads are white.", "x7-q": "One bead is taken, at random, from each bag.\nFind the probability that\n(c) *exactly* one bead is red." }) }),
]
function near(a: number, b: number) { return Math.abs(a - b) < 1e-9 }

// ── check yourself ───────────────────────────────────────────────────────

const two = (id: string, heads: [string, string], a: string, b: string, p: string, q: string) => both(id, heads, [{ name: a, p }, { name: b, p: q }])
const C1 = two("ca", ["First", "Second"], "red", "green", "7÷10", "3÷10"), C1B = two("cb", ["First", "Second"], "black", "white", "2÷8", "6÷8")
const C2 = two("cc", ["First day", "Second day"], "rain", "dry", "0.2", "0.8"), C2B = two("cd", ["First shot", "Second shot"], "goal", "no goal", "0.6", "0.4")
const C3 = two("ce", ["First spin", "Second spin"], "win", "lose", "1÷4", "3÷4"), C3B = two("cf", ["First throw", "Second throw"], "six", "not six", "1÷6", "5÷6")
const uneven = (id: string, heads: [string, string], a: [string, string], b: [string, string], p: [string, string], q: [string, string], r: [string, string]): PTree => ({ id, heads, twigs: [{ name: a[0], p: p[0], then: [{ name: b[0], p: q[0] }, { name: b[1], p: q[1] }] }, { name: a[1], p: p[1], then: [{ name: b[0], p: r[0] }, { name: b[1], p: r[1] }] }] })
const C4 = uneven("cg", ["Weather", "Bus"], ["rain", "dry"], ["late", "on time"], ["0.4", "0.6"], ["0.5", "0.5"], ["0.1", "0.9"]), C4B = uneven("ch", ["Alarm", "School"], ["rings", "silent"], ["late", "on time"], ["0.9", "0.1"], ["0.1", "0.9"], ["0.6", "0.4"])
const fillAll = (id: string, T: PTree, say: string, of: number): Beat => fillTree(id, say, T, SIX, {
  has: none, why: (k, v) => (k.length > 1 && Array.from({ length: of - 1 }, (_, i) => (i + 1) / (of - 1)).some(q => near(q, v)) ? `The first one goes back in, so there are $${of}$ again.` : null),
  walk: [show("Put how many of each colour there are over all of them."), show("The first one goes back in, so the bag is the same again.")],
})

const CHECK: Beat[] = checkUp("c", [
  pictured("filling in a tree", ["A bag has $7$ red counters and $3$ green ones. One is taken at random and put back. Then another is taken.", fillAll("c1", C1, "Fill in the tree diagram.", 10)],
    ["A box has $2$ black pens and $6$ white ones. One is taken at random and put back. Then another is taken.", fillAll("c1-like", C1B, "One more. Fill in the tree diagram.", 8)]),
  pictured("“exactly one”", ["The probability that it rains on any day is $0.2$.", askTree("c2", "What is the probability that it rains on exactly one of the two days?", C2, [1, 2], { lead: P("exactly one"), more: "Which other path has one day of rain?" })],
    ["The probability that Sana scores a goal with any shot is $0.6$.", askTree("c2-like", "One more. What is the probability of exactly one goal?", C2B, [1, 2], { lead: P("exactly one"), more: "Which other path has one goal?" })]),
  pictured("“at least one”", ["The probability of winning on each spin is $\\frac{1}{4}$.", askTree("c3", "What is the probability of at least one win?", C3, [0, 1, 2], { lead: P("at least one"), more: "Which other paths have a win on them?" })],
    ["A fair dice is thrown twice.", askTree("c3-like", "One more. What is the probability of at least one six?", C3B, [0, 1, 2], { lead: P("at least one"), more: "Which other paths have a six on them?" })]),
  pictured("second branches that are different", ["Ali's bus is late more often when it rains.", askTree("c4", "What is the probability that the bus is late?", C4, [0, 2], { lead: P("late"), more: "In which other path is the bus late?" })],
    ["Zara is late more often when the alarm does not ring.", askTree("c4-like", "One more. What is the probability that Zara is late?", C4B, [0, 2], { lead: P("late"), more: "In which other path is Zara late?" })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, multiply along a path, and add the paths you want.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "The branches from one point add up to $1$.",
          "If the first one is put back, the second branches have the same numbers.",
          "Multiply along a path to get the probability at its end.",
          "If more than one path gives what you want, add them.",
          "All the ends add up to $1$, so you can check your tree with them.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...GRID, ...TREE, ...MORE, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["g-intro", "Two counters from a bag"],
  ["t-first", "Drawing the tree"],
  ["o-tap", "More than one path"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
