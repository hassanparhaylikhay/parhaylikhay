/**
 * Without replacement (8.3, the seventh lesson of Unit 8), on the number
 * board.
 *
 * The same bag as in the lesson on trees, and this time the counter stays
 * out. The student takes one, counts what is left, and says what the next
 * chance is; then what it would have been after the other colour. On the tree
 * the counters that are left stand under each first outcome, so the second
 * numbers can be counted, not remembered: the bottom is one less, and the top
 * is one less only for the colour that was taken.
 *
 * Then the words that say whether something goes back, because a question
 * often doesn't say it outright (she eats it, two students are chosen).
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * s25_22 Q13 → 6/11; s18_21 Q4(c) → 1/11, 16/33; w23_22 Q5(b) → 19/40;
 * s14_11 Q24 → 12/90, 48/90; w18_12 Q17 → 13/35; w14_12 Q21 → 1/10, 17/50;
 * w16_22 Q11(b)(i)-(iii) → 2/4, 2/20, 12/20.
 *
 * Colours: the counters are blue and pink, the path we are looking at yellow.
 */

import { applyParts } from "../chapter"
import type { Vec } from "../geometry"
import { type Scene, BLUE, CHALK, PINK, resetBeat } from "./scene"
import { type Beat, ask, inQuestion, look, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { keys, oneByOne, pic, speak } from "./stat-kit"
import { type PDot, people } from "./people"
import { type Bag, COLOUR, P, askP, bag, cards, tapAll, takeOne } from "./chance"
import { type Pairs, cant, grid, pairOf } from "./pairs"
import { type PTree, type Twig, askTree, fillTree, outWhy, tapPaths, tree } from "./ptree"

type Draw = (S: Scene) => void
const on = (f: Draw): Draw => S => { pic(S); f(S) }
const typing = (f: Draw): Draw => S => { keys(S); f(S) }
const show = (say: string, f?: Draw) => ({ say, ...(f ? { show: f } : {}) })
const parts = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).flatMap(([ids, t]) => ids.split(",").map(id => [id, t])))
const none = () => false
const only = (...ks: string[]) => (k: string) => ks.includes(k)
const SIX = ["0", "1", "00", "01", "10", "11"], SECOND = ["00", "01", "10", "11"]
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9
/** Two kinds of things, `n` of each, taken twice; `back`: the first one is put back. */
function twice(id: string, heads: [string, string], names: [Omit<Twig, "p">, Omit<Twig, "p">], n: [number, number], back = false): PTree {
  const N = n[0] + n[1]
  return { id, heads, twigs: names.map((t, i) => ({ ...t, p: `${n[i]}÷${N}`, then: names.map((q, j) => ({ ...q, left: undefined, p: back ? `${n[j]}÷${N}` : `${n[j] - (i === j ? 1 : 0)}÷${N - 1}` })) })) }
}

// ── 1. it stays out ──────────────────────────────────────────────────────

const BAG: Bag = { id: "noback", n: [[BLUE, 3], [PINK, 2]], per: 3 }
const colAt = (i: number) => (i < 3 ? "blue" : "pink")
/** The counter this student took (they keep it through the lesson), and one of the other colour. */
const mine = (S: Scene) => (S.saved.nobackTook as number | undefined) ?? 0
const other = (S: Scene) => (mine(S) < 3 ? 3 : 0)
const without = (which: (S: Scene) => number): Draw => S => bag(BAG, { aside: which(S) })(S)

const takeBeat: Beat = {
  id: "a-take",
  say: "Tap the bag to take one out. This time it stays out.",
  enter: S => {
    pic(S)
    bag(BAG, { tap: "bag", want: "box:bag", beside: true })(S)
    S.people!.onTap = S2 => {
      S2.touched = "graph"
      takeOne(S2, BAG, (S3, i) => {
        S3.saved.nobackTook = i
        bag(BAG, { aside: i, dur: 0.7 })(S3)
        speak(S3, `You got ${colAt(i)}, and it stays out of the bag.`)
        S3.got.add("tapped")
      }, true)
    }
    look(S)
  },
  done: S => S.got.has("tapped"),
  advanceAfter: 3600,
}
/** The next one is blue, after a first one of this colour. */
const nextBlue = (id: string, text: string, which: (S: Scene) => number, says: (left: number, was: string) => string): Beat => askP(id, text, typing(without(which)), {
  answer: S => [which(S) < 3 ? 2 : 3, 4], lead: P("blue"),
  slips: S => [{ v: "3÷5", say: "One counter is out now. Count only the ones in the bag." }, { v: `${which(S) < 3 ? 2 : 3}÷5`, say: "There are only $4$ counters in the bag now." }, ...(which(S) < 3 ? [{ v: "3÷4", say: "The one you took was blue, so there is one blue fewer in the bag." }] : [{ v: "2÷4", say: "The one you took was pink. Count the blue ones in the bag again." }])],
  other: "Count the blue ones in the bag, and put that over all the ones in the bag.", walk: [show("Look only at the counters that are still in the bag."), show("How many of those $4$ are blue?")],
  then: S => speak(S, says(which(S) < 3 ? 2 : 3, colAt(which(S)))), wait: 4400,
})

const OUT: Beat[] = [
  watch("a-intro", "Here is the bag again, with $3$ blue counters and $2$ pink ones.", on(bag(BAG, { beside: true })), 3.4),
  takeBeat,
  ask("a-n", "How many counters are in the bag now?", typing(without(mine)), {
    answer: 4, lead: "\\text{in the bag}", slips: [{ v: "5", say: "There were $5$, and one of them is out now." }], other: "Count the counters in the bag.", walk: [show("One of the $5$ is out."), show("Count the ones that are still in the bag.")],
  }),
  nextBlue("a-p", "You take another one. What is the probability that it is blue?", mine, (n, was) => `The first was ${was}, so $${n}$ of the $4$ that are left are blue.`),
  nextBlue("a-q", "What if the first one had been the other colour?", other, (n, was) => `After ${was}, $${n}$ of the $4$ are blue. So it *depends on the first one*.`),
]

// ── 2. the tree ──────────────────────────────────────────────────────────

const T1 = twice("na", ["First counter", "Second counter"], [{ name: "blue", col: BLUE, left: [BLUE, BLUE, PINK, PINK] }, { name: "pink", col: PINK, left: [BLUE, BLUE, BLUE, PINK] }], [3, 2])
const WHY1 = outWhy(T1, [3, 2], "counter")
const BALLS = [BLUE, BLUE, BLUE, PINK, PINK]
const G: Pairs = { id: "ng", top: BALLS, side: BALLS, balls: true, apart: true, titles: ["First counter", "Second counter"] }
const BB = Array.from({ length: 25 }, (_, k) => k).filter(k => !cant(G, k) && pairOf(G, k).every(c => COLOUR[c as string] === "blue"))
const LEFT = { left: [0, 1] }

const TREE: Beat[] = [
  fillTree("b-first", "Now draw it as a tree. Fill in the first two branches.", T1, ["0", "1"], {
    first: true, has: none, walk: [show("At the start there are $5$ counters in the bag."), show("$3$ are blue and $2$ are pink.")],
  }),
  fillTree("b-f1", "If the first is blue, these $4$ are left. Fill in the next two branches.", T1, ["00", "01"], {
    has: k => k.length === 1, left: [0], why: WHY1, walk: [show("Look at the small counters under blue."), show("How many of those $4$ are blue? How many are pink?")],
    says: "The bottom is one less, and there is one blue fewer.", wait: 4000,
  }),
  fillTree("b-f2", "If the first is pink, these $4$ are left. Fill in the last two branches.", T1, ["10", "11"], {
    has: k => k !== "10" && k !== "11", left: [0, 1], why: WHY1, walk: [show("Look at the small counters under pink."), show("How many of those $4$ are blue? How many are pink?")],
    says: "All $3$ blue ones are still there. This time one pink is gone.", wait: 4000,
  }),
  askTree("b-p", "What is the probability that both are blue?", T1, [0], {
    lead: P("both blue"), tree: LEFT, slips: [{ v: "9÷25", say: "That is with the first one put back. Here it stays out." }], says: "You still multiply along the path. Only the second number has changed.", wait: 4400,
  }),
  watch("b-grid", "On the grid, the same counter can't come twice. $6$ of the $20$ boxes are both blue.", on(grid(G, { on: BB, col: CHALK })), 6.4),
  askTree("b-one", "What is the probability of one of each colour?", T1, [1, 2], { lead: P("one of each"), tree: LEFT, had: [0], more: "Which other path gives one of each?" }),
  tapPaths("b-tap", "Now you want two of the *same colour*. Tap the paths that give that.", T1, [0, 3], { why: "Those are two different colours.", ends: [0, 1, 2], walk: [show("They can both be blue, or they can both be pink.")] }),
  askTree("b-same", "What is the probability that they are the same colour?", T1, [0, 3], {
    lead: P("same colour"), tree: LEFT, had: [0, 1, 2], more: "Which other path has two of the same colour?", says: "Same colour means both blue *or* both pink, so you add.", wait: 4000,
  }),
]

// ── 3. does it go back? ──────────────────────────────────────────────────

const SAID: { lines: string[]; to: "back" | "out"; slip: string; says: string }[] = [
  { lines: ["A bead is taken", "and then replaced."], to: "back", slip: "Replaced means it is put back.", says: "Replaced means it is put back." },
  { lines: ["Two cards are taken", "without replacement."], to: "out", slip: "Without replacement means it is *not* put back.", says: "*Without replacement* means it is not put back." },
  { lines: ["Sara eats a sweet,", "then she takes another one."], to: "out", slip: "She ate it, so it can't go back.", says: "She ate it, so it can't go back." },
  { lines: ["Ali notes the colour, puts it back,", "and takes another one."], to: "back", slip: "Look at what Ali does before he takes the next one.", says: "It goes back, so the bag is the same again." },
  { lines: ["Two students are chosen", "from a class."], to: "out", slip: "Can the same student be chosen twice?", says: "The same student can't be chosen twice, so there is one fewer to choose from." },
]
const PILES: Record<"back" | "out", number> = { back: 0, out: 7 }
const said = (i: number): Draw => S => {
  const spot = (k: number): Vec => { const to = SAID[k].to, n = SAID.slice(0, k).filter(q => q.to === to).length; return [PILES[to] + 1.4 + n * 1.6, 1.1] }
  const dots: PDot[] = SAID.slice(0, i).map((q, k) => ({ id: `s${k}`, at: spot(k), start: [6.5, 4.6], col: q.to === "back" ? BLUE : PINK, r: 0.5 }))
  people(S, {
    dots, r: 0.5, tap: i < SAID.length ? "box" : null, view: [-0.1, 13.1, -0.1, 5.7],
    boxes: [{ id: "back", x0: 0, x1: 6, y0: 0, y1: 2.2, name: "It goes back", col: BLUE }, { id: "out", x0: 7, x1: 13, y0: 0, y1: 2.2, name: "It stays out", col: PINK }],
    labs: i < SAID.length ? SAID[i].lines.map((t, k) => ({ id: `t${i}-${k}`, at: [6.5, 4.95 - k * 0.95] as Vec, tex: t, phrase: true, size: 1.15, wait: i ? 0.6 : 0.3 })) : [],
  })
}
const WORDS: Beat[] = [
  oneByOne("w-put", "A question can say this in different words. Tap what happens to the first one.", on(said(0)), {
    puts: SAID.map(q => ({ want: q.to, slip: q.slip, says: q.says })),
    show: (S, i) => said(i)(S),
    walk: [show("Think about the second one. Could it be the very same thing again?")],
    wait: 4200,
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

const X1 = twice("nb", ["First counter", "Second counter"], [{ name: "Red", word: "red" }, { name: "Green", word: "green" }], [9, 3])
const TILES = [..."TRIGONOMETRY"], VOWELS = TILES.flatMap((t, i) => (/[AEIOU]/.test(t) ? [i] : []))
const X2 = twice("nc", ["First tile", "Second tile"], [{ name: "vowel" }, { name: "consonant" }], [4, 8])
const X3 = twice("nd", ["First ball", "Second ball"], [{ name: "blue" }, { name: "yellow" }], [9, 7])
const X4 = twice("ne", ["First biscuit", "Second biscuit"], [{ name: "round" }, { name: "square" }], [4, 6])
const K = "#7d7b74", W = CHALK
const bw = (black: string, white: string): Twig[] => [{ name: "black", p: black }, { name: "white", p: white }]
const X5: PTree = { id: "nf", heads: ["Bag A", "Bag B"], twigs: [{ name: "black", p: "3÷5", left: [K, K, K, W, W, W, W], then: bw("3÷7", "4÷7") }, { name: "white", p: "2÷5", left: [K, K, W, W, W, W, W], then: bw("2÷7", "5÷7") }] }
const X6: PTree = { id: "ng6", heads: ["First ball", "Second ball"], twigs: [{ name: "blue", p: "2÷5", then: [{ name: "blue", p: "1÷4" }, { name: "red", p: "3÷4" }] }, { name: "red", p: "3÷5", then: [{ name: "blue", p: "2÷5" }, { name: "red", p: "3÷5" }] }] }
const ONE = "$\\text{\\textdollar}1$", X7 = twice("nh", ["First coin", "Second coin"], [{ name: ONE, word: ONE }, { name: "$20$c", word: "$20$c" }], [3, 2])

/** Bag A and Bag B; `moved`: a bead has gone from one to the other. */
const twoBags = (moved?: boolean): Draw => S => {
  const row = (id: string, x: number, y: number, cols: string[]): PDot[] => cols.map((col, i) => ({ id: `${id}${i}`, at: [x + (i - (cols.length - 1) / 2) * 1.05, y] as Vec, col, dur: 1.2 }))
  const top = row("a", 2.6, 1.05, [K, K, K]), low = row("al", 2.6, 0, [W, W])
  if (moved) top[1] = { ...top[1], at: [9.4, 2.1] }
  people(S, {
    boxes: [{ id: "_A", bag: true, x0: 0, x1: 5.2, y0: -0.85, y1: 3.6, fill: 0.07, name: "Bag A" }, { id: "_B", bag: true, x0: 6.6, x1: 12.2, y0: -0.85, y1: 3.8, fill: 0.07, name: "Bag B" }],
    dots: [...low, ...row("b", 9.4, 1.05, [K, K]), ...row("bl", 9.4, 0, [W, W, W, W]), ...top], r: 0.44, view: [-0.1, 12.3, -0.95, 3.9],
  })
}

const EXAM: Beat[] = [
  // s25_22 Q13
  ...inQuestion("13 A bag contains $9$ red counters and $3$ green counters.\nLee takes two counters from the bag at random without replacement.\n(a) Complete the tree diagram.\n(b) Work out the probability that both counters are red.", [
    qIntro("x1-intro", on(tree(X1, { has: only("0", "00") })), { say: "Here is a question from a past paper. We'll do it together.", after: 8 }),
    fillTree("x1-f1", "Part (a). Fill in the other branch for the first counter.", X1, ["1"], { has: only("0", "00"), walk: [show("There are $12$ counters at the start, and $3$ are green.")] }),
    fillTree("x1-f2", "The first one is not put back. Fill in the other three.", X1, ["01", "10", "11"], {
      has: only("0", "1", "00"), why: outWhy(X1, [9, 3], "counter"), walk: [show("After red, there are $8$ red and $3$ green left."), show("After green, there are $9$ red and $2$ green left.")],
    }),
    askTree("x1-p", "Part (b). What is the probability that both are red?", X1, [0], { lead: P("both red"), slips: [{ v: "81÷144", say: "That is with the first one put back. Here it stays out." }] }),
  ], { shorts: parts({ "x1-f1,x1-f2": "A bag contains $9$ red counters and $3$ green counters.\nLee takes two counters from the bag at random without replacement.\n(a) Complete the tree diagram.", "x1-p": "(b) Work out the probability that both counters are red." }) }),
  // s18_21 Q4(c)
  ...inQuestion("4 Twelve lettered tiles spelling the word TRIGONOMETRY are placed inside a bag.\n(c) Vowels are the letters A, E, I, O and U.\nAll other letters are consonants.\nAll the twelve tiles are placed back in the bag and two tiles are taken at random, without replacement.\n(i) Complete the tree diagram.\n(ii) Find the probability that the tiles both show vowels.\n(iii) Find the probability that one tile shows a vowel and one tile shows a consonant.", [
    qIntro("x2-intro", on(cards(TILES)), { say: "We'll do this one together too.", after: 9 }),
    tapAll("x2-tap", "First, tap all the vowels.", VOWELS, o => cards(TILES, { on: o.on, tap: o.tap, want: o.next === undefined ? undefined : `box:c${o.next}` }), {
      why: i => `${TILES[i]} is a consonant. The vowels are A, E, I, O and U.`, walk: [show("The vowels are A, E, I, O and U.")], then: S => speak(S, "There are $4$ vowels, so the other $8$ are consonants."), wait: 3600,
    }),
    fillTree("x2-fill", "Part (i). Fill in the empty branches.", X2, ["1", "01", "10", "11"], {
      has: only("0", "00"), why: outWhy(X2, [4, 8], "tile"), walk: [show("There are $8$ consonants out of $12$ at the start."), show("After the first tile there are $11$ left. Which kind has one fewer?")],
    }),
    askTree("x2-p", "Part (ii). What is the probability of two vowels?", X2, [0], { lead: P("both vowels") }),
    askTree("x2-q", "Part (iii). What is the probability of one vowel and one consonant?", X2, [1, 2], { lead: P("one of each"), had: [0], more: "The vowel can come second as well." }),
  ], { shorts: parts({ "x2-tap": "(c) Vowels are the letters A, E, I, O and U.\nAll other letters are consonants.", "x2-fill": "Two tiles are taken at random, without replacement.\n(i) Complete the tree diagram.", "x2-p": "(ii) Find the probability that the tiles both show vowels.", "x2-q": "(iii) Find the probability that one tile shows a vowel and one tile shows a consonant." }) }),
  // w23_22 Q5(b)
  ...inQuestion("5 (b) A bag contains $9$ blue balls and $7$ yellow balls.\nSergio takes two balls from the bag at random without replacement.\n(i) Complete the tree diagram.\n(ii) Find the probability that the two balls are the same colour.", [
    qIntro("x3-intro", on(tree(X3, { has: only("0", "00") })), { say: "Try this one on your own.", after: 8 }),
    ...tracked("the second branches", [fillTree("x3-fill", "Part (i). Complete the tree diagram.", X3, ["1", "01", "10", "11"], { has: only("0", "00"), why: outWhy(X3, [9, 7], "ball"), walk: [show("How many balls are left after the first one?"), show("Which colour has one fewer? Look at the first branch.")] })]),
    ...tracked("“the same colour”", [askTree("x3-p", "Part (ii). Find the probability they are the same colour.", X3, [0, 3], { lead: P("same colour"), more: "Which other path has two of the same colour?" })]),
  ], { shorts: parts({ "x3-fill": "A bag contains $9$ blue balls and $7$ yellow balls.\nSergio takes two balls from the bag at random without replacement.\n(i) Complete the tree diagram.", "x3-p": "(ii) Find the probability that the two balls are the same colour." }) }),
  // s14_11 Q24
  ...inQuestion("24 On a plate there are ten biscuits.\nFour of the biscuits are round and six of the biscuits are square.\nSabah chooses a biscuit at random from the plate and eats it.\nShe then chooses another biscuit at random from the plate.\nThe tree diagram shows the possible outcomes and some of their probabilities.\n(a) Complete the tree diagram.\n(b) Calculate the probability that Sabah chooses\n(i) two round biscuits,\n(ii) one round biscuit and one square biscuit.", [
    qIntro("x4-intro", on(tree(X4, { has: only("0", "1") })), { say: "Try this one on your own too.", after: 10 }),
    ...tracked("the second branches", [fillTree("x4-fill", "Part (a). Complete the tree diagram.", X4, SECOND, { has: only("0", "1"), why: outWhy(X4, [4, 6], "biscuit"), walk: [show("She eats the first biscuit. How many are left on the plate?"), show("Which shape has one fewer? Look at the first branch.")] })]),
    ...tracked("multiplying along a path", [askTree("x4-p", "Part (b)(i). Find the probability of two round biscuits.", X4, [0], { lead: P("two round") })]),
    ...tracked("adding the paths", [askTree("x4-q", "Part (b)(ii). Find the probability of one of each shape.", X4, [1, 2], { lead: P("one of each"), had: [0], more: "Which other path has one of each?" })]),
  ], { shorts: parts({ "x4-fill": "Four of the biscuits are round and six of the biscuits are square.\nSabah chooses a biscuit at random from the plate and eats it. She then chooses another biscuit at random from the plate.\n(a) Complete the tree diagram.", "x4-p": "(b) Calculate the probability that Sabah chooses\n(i) two round biscuits.", "x4-q": "(b) Calculate the probability that Sabah chooses\n(ii) one round biscuit and one square biscuit." }) }),
  // w18_12 Q17
  ...inQuestion("17 Bag A contains $3$ black and $2$ white beads.\nBag B contains $2$ black and $4$ white beads.\nA bead is chosen, at random, from Bag A and placed in Bag B.\nA bead is then chosen, at random, from Bag B.\n(a) Complete the tree diagram.\n(b) Find the probability that a black bead is taken from Bag B.", [
    qIntro("x5-intro", on(twoBags()), { say: "This one is different, so we'll do it together. It has two bags.", after: 9 }),
    ask("x5-n", "One bead goes from Bag\u00a0A into Bag\u00a0B. How many are in Bag\u00a0B then?", typing(twoBags()), {
      answer: 7, lead: "\\text{in Bag B}", slips: [{ v: "6", say: "That is before the bead from Bag A goes in." }, { v: "5", say: "That is how many are in Bag A at the start." }, { v: "4", say: "That is how many are left in Bag A." }], other: "Count the beads in Bag B, and add the new one.",
      walk: [show("There are $6$ beads in Bag B now."), show("One more comes in from Bag A.", twoBags(true))], then: S => { twoBags(true)(S); speak(S, "So now Bag\u00a0B has one *more*, not one fewer.") }, wait: 4400,
    }),
    fillTree("x5-f1", "Part (a). If a black one went in, these are in Bag\u00a0B. Fill in the empty branch.", X5, ["01"], { has: only("0", "1", "00"), left: [0], walk: [show("Count the white beads under black."), show("There are $7$ beads in Bag B.")] }),
    fillTree("x5-f2", "If a white one went in, these are in Bag\u00a0B. Fill in the last two.", X5, ["10", "11"], {
      has: only("0", "1", "00", "01"), left: [0, 1], why: (k, v) => (near(v, k === "10" ? 2 / 6 : 4 / 6) || near(v, k === "10" ? 2 / 6 : 5 / 6) ? "A bead has gone in, so there are $7$ in Bag B." : near(v, k === "10" ? 3 / 7 : 4 / 7) ? "That is for when a black one went in. This time it was white." : null),
      walk: [show("Count the black beads under white, then the white ones."), show("There are $7$ beads in Bag B.")],
    }),
    tapPaths("x5-tap", "Part (b). Tap the paths where the bead from Bag\u00a0B is black.", X5, [0, 2], { why: "The bead from Bag B is white there.", walk: [show("Look at the ends. They are the beads from Bag B.")] }),
    askTree("x5-p", "What is the probability that a black bead is taken from Bag\u00a0B?", X5, [0, 2], { lead: P("black from B"), more: "Which other path ends in black?", slips: [{ v: "5÷7", say: "Multiply along each path first. Then add." }] }),
  ], { shorts: parts({ "x5-n": "A bead is chosen, at random, from Bag A and placed in Bag B.\nA bead is then chosen, at random, from Bag B.", "x5-f1,x5-f2": "A bead is chosen, at random, from Bag A and placed in Bag B.\nA bead is then chosen, at random, from Bag B.\n(a) Complete the tree diagram.", "x5-tap,x5-p": "(b) Find the probability that a black bead is taken from Bag B." }) }),
  // w14_12 Q21
  ...inQuestion("21 A bag contains $5$ balls, $2$ of which are blue and $3$ are red.\nOne ball is taken, at random, from the bag.\nIf it is red it is put back into the bag.\nIf it is blue it is *not* put back into the bag.\nA second ball is taken, at random, from the bag.\nPart of the tree diagram that represents these outcomes is drawn below.\n(a) Complete the tree diagram.\n(b) Expressing each answer as a fraction in its simplest form, find the probability that\n(i) both balls taken are blue,\n(ii) the second ball taken is blue.", [
    qIntro("x6-intro", on(tree(X6, { has: only("0", "1", "00", "01") })), { say: "Try this one on your own. Read it slowly.", after: 11 }),
    ...tracked("whether it goes back", [fillTree("x6-fill", "Part (a). Complete the tree diagram.", X6, ["10", "11"], {
      has: only("0", "1", "00", "01"), why: (_k, v) => ([2 / 4, 1 / 4, 3 / 4].some(q => near(q, v)) ? "The first ball was red. What does the question say about a red ball?" : null),
      walk: [show("These two come after a red ball."), show("A red ball is put back, so the bag is the same as at the start.")],
    })]),
    ...tracked("multiplying along a path", [askTree("x6-p", "Part (b)(i). Find the probability that both are blue.", X6, [0], { lead: P("both blue"), lowest: true })]),
    ...tracked("adding the paths", [askTree("x6-q", "Part (b)(ii). Find the probability that the second is blue.", X6, [0, 2], { lead: P("second is blue"), lowest: true, had: [0], more: "The first one can be red as well." })]),
  ], { shorts: parts({ "x6-fill": "$2$ of the balls are blue and $3$ are red. One ball is taken, at random, from the bag.\nIf it is red it is put back into the bag. If it is blue it is *not* put back into the bag.\n(a) Complete the tree diagram.", "x6-p": "(b) Expressing each answer as a fraction in its simplest form, find the probability that\n(i) both balls taken are blue.", "x6-q": "(b) Expressing each answer as a fraction in its simplest form, find the probability that\n(ii) the second ball taken is blue." }) }),
  // w16_22 Q11(b)(i)-(iii)
  ...inQuestion("11 (b) Amira has three $\\text{\\textdollar}1$ coins and two $20$c coins in her purse.\nShe picks out coins at random, one after the other.\nThe coins are not replaced.\nThe tree diagram shows the possible outcomes and their probabilities when picking out two coins.\n(i) Find $x$.\n(ii) Find the probability that the total value of the two coins picked out is $40$ cents.\n(iii) Find the probability that the total value of the two coins picked out is $\\text{\\textdollar}1.20$.", [
    qIntro("x7-intro", on(tree(X7, { as: { "00": "x" } })), { say: "The last one. Do it on your own.", after: 10 }),
    ...tracked("the second branches", [askP("x7-x", "Part (i). Find $x$.", typing(tree(X7, { as: { "00": "x" } })), {
      answer: [2, 4], lead: "x", slips: [{ v: "3÷4", say: "The first coin was a $\\text{\\textdollar}1$ coin, so there is one of those fewer." }, { v: "3÷5", say: "The first coin is not replaced, so there are only $4$ left." }, { v: "2÷5", say: "There are fewer coins altogether as well. Only $4$ are left." }],
      other: "It adds up to $1$ with the branch under it.", walk: [show("The first coin was a $\\text{\\textdollar}1$ coin, and it is not replaced."), show("How many coins are left, and how many of them are $\\text{\\textdollar}1$ coins?")],
    })]),
    ...tracked("multiplying along a path", [askTree("x7-p", "Part (ii). Find the probability of $40$ cents in total.", X7, [3], { lead: P("40 cents"), other: "Which two coins make $40$ cents?", walk: [show("Two $20$c coins make $40$ cents."), show("So follow the path for $20$c, then $20$c.", tree(X7, { lit: [3], wide: true })), show("Multiply the two numbers on it.")] })]),
    ...tracked("adding the paths", [askTree("x7-q", "Part (iii). Find the probability of $\\text{\\textdollar}1.20$ in total.", X7, [1, 2], { lead: P("\\textdollar 1.20"), had: [3], more: "The coins can come in the other order too.", other: "Which two coins make $\\text{\\textdollar}1.20$?" })]),
  ], { shorts: parts({ "x7-x": "Amira has three $\\text{\\textdollar}1$ coins and two $20$c coins in her purse. She picks out coins at random, one after the other. The coins are not replaced.\n(i) Find $x$.", "x7-p": "(ii) Find the probability that the total value of the two coins picked out is $40$ cents.", "x7-q": "(iii) Find the probability that the total value of the two coins picked out is $\\text{\\textdollar}1.20$." }) }),
]

// ── check yourself ───────────────────────────────────────────────────────

const pair = (a: string, b: string): [Omit<Twig, "p">, Omit<Twig, "p">] => [{ name: a }, { name: b }]
const C1 = twice("nj", ["First", "Second"], pair("milk", "dark"), [5, 3]), C1B = twice("nk", ["First", "Second"], pair("boy", "girl"), [6, 4])
const C2 = twice("nl", ["First pen", "Second pen"], pair("red", "blue"), [4, 2]), C2B = twice("nm", ["First sock", "Second sock"], pair("black", "white"), [6, 3])
const C3 = twice("nn", ["First card", "Second card"], pair("even", "odd"), [3, 4]), C3B = twice("no", ["First sweet", "Second sweet"], pair("mint", "lemon"), [2, 5])
const C4 = twice("np", ["First", "Second"], pair("red", "blue"), [4, 2], true), C4B = twice("nq", ["First", "Second"], pair("win", "lose"), [3, 7], true)
const HINTS = [show("How many are there altogether, and how many of each kind?"), show("Take the first one away. Then count again.")]
const back = (T: PTree, n: [number, number], thing: string) => (k: string, v: number) => (k.length > 1 && !near(v, n[Number(k[1])] / (n[0] + n[1])) && [0, 1].some(d => near(v, (n[Number(k[1])] - d) / (n[0] + n[1] - 1))) ? `The first ${thing} goes back in, so there are $${n[0] + n[1]}$ again.` : null)

const CHECK: Beat[] = checkUp("c", [
  pictured("the second branches", ["A box has $5$ milk chocolates and $3$ dark ones. Hina eats one, chosen at random. Then she eats another.", fillTree("c1", "Fill in the tree diagram.", C1, SIX, { has: none, why: outWhy(C1, [5, 3], "chocolate"), walk: HINTS })],
    ["There are $6$ boys and $4$ girls in a team. Two of them are chosen at random.", fillTree("c1-like", "One more. Fill in the tree diagram.", C1B, SIX, { has: none, why: outWhy(C1B, [6, 4], "player"), walk: HINTS })]),
  pictured("“the same colour”", ["$2$ of the $6$ pens in a case are blue, and the others are red. Two pens are taken at random without replacement.", askTree("c2", "What is the probability that they are the same colour?", C2, [0, 3], { lead: P("same colour"), more: "Which other path has two of the same colour?" })],
    ["A drawer has $6$ black socks and $3$ white ones. Two socks are taken out at random.", askTree("c2-like", "One more. What is the probability that they are the same colour?", C2B, [0, 3], { lead: P("same colour"), more: "Which other path has two of the same colour?" })]),
  pictured("“one of each”", ["Cards are numbered $1$ to $7$. Two cards are taken at random without replacement.", askTree("c3", "What is the probability of one even number and one odd number?", C3, [1, 2], { lead: P("one of each"), more: "Which other path has one of each?" })],
    ["A bag has $2$ mints and $5$ lemon sweets. Omar eats two of them, chosen at random.", askTree("c3-like", "One more. What is the probability that he eats one of each?", C3B, [1, 2], { lead: P("one of each"), more: "Which other path has one of each?" })]),
  pictured("whether it goes back", ["A bag has $4$ red counters and $2$ blue ones. One is taken at random, its colour is noted, and it is replaced. Then another one is taken.", fillTree("c4", "Fill in the tree diagram.", C4, SIX, { has: none, why: back(C4, [4, 2], "counter"), walk: [show("What happens to the first counter?"), show("It is replaced, so the bag is the same again.")] })],
    ["$3$ of the $10$ tickets in a box win. Zain takes one at random, puts it back, and takes another.", fillTree("c4-like", "One more. Fill in the tree diagram.", C4B, SIX, { has: none, why: back(C4B, [3, 7], "ticket"), walk: [show("What happens to the first ticket?"), show("He puts it back, so the box is the same again.")] })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, if the first one stays out, count again for the second branches.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "If it is not put back, the bottom is one less for the second one.",
          "The top is one less only for the kind that was taken.",
          "Look for words like “without replacement”, “eats” or “two are chosen”.",
          "You still multiply along a path, and add the paths you want.",
          "“The same colour” means both of one colour, or both of the other.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...OUT, ...TREE, ...WORDS, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["a-intro", "It stays out"],
  ["b-first", "The second branches"],
  ["w-put", "Does it go back?"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
