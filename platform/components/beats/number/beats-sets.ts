/**
 * Sets and Venn diagrams (1.2), on the number board's Venn board.
 *
 * A set's elements sit in its circle; ℰ is the rectangle round everything;
 * a region is where an element lives (in A, in B, in both, in neither).
 * Elements are dragged into place, complements and overlaps shaded by
 * tapping, a shaded set built one part at a time (A lit, then B' lit, the
 * part lit by both kept), and people as dots that are counted twice when
 * two circles are added (the yellow ones).
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * w21_11 Q19 (a)(i) X ∩ Y = {2, 3, 5} (b) A ∩ (B ∪ C)'; s24_22 Q6 (a) P ∪ Q
 * (b) (X ∩ Y)' (c) complete, A' ∩ B = {3, 7, 9}; w22_11 Q9 (a) A ∩ B (b) 5
 * and 15; s25_22 Q9 (a) (A ∩ B)' (b) 5; s20_11 Q15(b) P ∩ Q ∩ R';
 * s23_12 Q19(b) 7.
 *
 * Colours: the first set blue, the second pink, the third yellow; shading
 * chalk, as on the paper; green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op } from "../equation"
import { type Scene, type SDef, type SItem, BLUE, PINK, YELLOW, resetBeat, vset } from "./scene"
import { type Beat, look, watch, room, ask, inQuestion, qIntro, withSay, pickBeat, sortSets, shadeSets, tapSetItems } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, true, eq, undefined, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const set = (id: string, col: string, tex = id): SDef => ({ id, tex, col })
const A = set("A", BLUE), B = set("B", PINK), C = set("C", YELLOW)
/** Numbers as elements, each in the region `at` gives it (null: in the tray). */
const nums = (list: number[], at: (v: number) => number | null, o: { pulse?: number[] } = {}): SItem[] =>
  list.map(v => ({ id: `n${v}`, tex: String(v), at: at(v), pulse: o.pulse?.includes(v) }))
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const setTex = (list: (number | string)[]) => `\\{${list.join(", ")}\\}`
const eqLine = (tex: string) => (S: Scene) => { S.eqFn = () => row([atom("s", tex)]); look(S, ["eq"]) }
const pulseItems = (ids: number[]) => (S: Scene) => { for (const it of S.sets?.items ?? []) it.pulse = ids.includes(Number(it.id.slice(1))) }
const litSets = (ids: string[]) => (S: Scene) => { if (S.sets) S.sets.lit = ids }

// ── 1. What a set is ─────────────────────────────────────────────────────

const A4 = [2, 4, 6, 8]
const one = (o: { five?: boolean; pulse?: number[] } = {}) => (S: Scene) =>
  vset(S, [A], { xi: false, items: [...nums(A4, () => 1, o), ...(o.five ? nums([5], () => 0, o) : [])] })

const WHAT: Beat[] = [
  watch("se-intro", "A *set* is a collection of things. We list them inside curly brackets.", S => { keys(S); one()(S); eqLine(`A = ${setTex(A4)}`)(S) }, 5),
  watch("se-elem", "Each thing in a set is an *element*. $6$ is an element of $A$, written $6 \\in A$.", S => { keys(S); one({ pulse: [6] })(S); eqLine("6 \\in A")(S) }, 5.4),
  watch("se-not", "$5$ is not in $A$. We write $5 \\notin A$.", S => { keys(S); one({ five: true, pulse: [5] })(S); eqLine("5 \\notin A")(S) }, 4.6),
  ask("se-n", "$n(A)$ means the number of elements in $A$. What is $n(A)$?", S => { keys(S); one({ five: true })(S) }, {
    answer: 4, form: (_S, box) => row([atom("ql", "n(A)"), op("qe", "="), box]),
    slips: [{ v: "5", say: "$5$ is outside $A$. Count only the elements inside." }, { v: "8", say: "That's the biggest element. $n(A)$ counts them." }],
    walk: [
      { say: "The elements of $A$ are inside its circle.", show: litSets(["A"]) },
      { say: "Count them.", show: pulseItems(A4) },
    ],
  }),
  pickBeat("se-pick", "Which of these is true?", S => { keys(S); one({ five: true })(S) }, {
    options: ["$8 \\notin A$", "$3 \\in A$", "$4 \\in A$"], answer: 2,
    notes: { 0: "$8$ is inside the circle, so $8 \\in A$.", 1: "$3$ is not in $A$ at all." },
  }),
]

// ── 2. The universal set ─────────────────────────────────────────────────

const ten = (o: { tray?: number[]; shade?: number[]; pulse?: number[] } = {}) => (S: Scene) =>
  vset(S, [A], { items: nums(range(1, 10), v => (o.tray?.includes(v) ? null : v % 2 === 0 ? 1 : 0), o), shade: o.shade })

const UNIVERSAL: Beat[] = [
  watch("xi-intro", "The *universal set*, $\\mathscr{E}$, holds everything we are talking about. Here it is the numbers $1$ to $10$.", S => { keys(S); ten()(S); eqLine(`\\mathscr{E} = ${setTex(range(1, 10))}`)(S) }, 5.6),
  watch("xi-a", "$A$ is the even numbers. The others are outside $A$, but still inside $\\mathscr{E}$.", S => { keys(S); ten({ pulse: [1, 3, 5, 7, 9] })(S) }, 5.2),
  sortSets("xi-sort", "Where do $7$ and $10$ go? Drag them in.", S => { keys(S); ten({ tray: [7, 10] })(S) }, {
    where: { n7: 0, n10: 1 },
    notes: id => (id === "n7" ? "$7$ is odd, so it is not in $A$." : "$10$ is even, so it is in $A$."),
  }),
  watch("xi-comp", "Everything in $\\mathscr{E}$ that is not in $A$ is the *complement* of $A$, written $A'$.", S => { keys(S); ten({ shade: [0] })(S) }, 5.4),
  ask("xi-n", "What is $n(A')$?", S => { keys(S); ten({ shade: [0] })(S) }, {
    answer: 5, form: (_S, box) => row([atom("ql", "n(A')"), op("qe", "="), box]),
    slips: [{ v: "10", say: "That's all of $\\mathscr{E}$. $A'$ is only the shaded part." }],
    walk: [
      { say: "$A'$ is the shaded part, outside $A$.", show: litSets(["A"]) },
      { say: "Count the elements there.", show: pulseItems([1, 3, 5, 7, 9]) },
    ],
  }),
  watch("xi-empty", "$B$ is the multiples of $11$ in $\\mathscr{E}$. There are none, so $B$ is the *empty set*, written $\\varnothing$.", S => {
    keys(S); vset(S, [A, B], { items: nums(range(1, 10), v => (v % 2 === 0 ? 1 : 0)) }); eqLine("B = \\varnothing")(S)
  }, 5.6),
  watch("xi-sub", "$C$ is the multiples of $4$. Each element of $C$ is in $A$, so $C$ is a *subset* of $A$, written $C \\subseteq A$.", S => {
    keys(S)
    vset(S, [A, set("C", YELLOW)], { shape: "inside", items: nums(range(1, 10), v => (v % 4 === 0 ? 3 : v % 2 === 0 ? 1 : 0)) })
    eqLine("C = \\{4, 8\\} \\subseteq A")(S)
  }, 6),
  pickBeat("xi-not", "$D$ is the multiples of $3$. Which is true?", S => {
    keys(S); vset(S, [A, set("D", YELLOW)], { items: nums(range(1, 10), v => (v % 6 === 0 ? 3 : v % 3 === 0 ? 2 : v % 2 === 0 ? 1 : 0)) })
  }, {
    options: ["$D \\subseteq A$", "$D \\nsubseteq A$"], answer: 1,
    notes: { 0: "$3$ and $9$ are in $D$ but not in $A$." },
    rightNote: "$3$ and $9$ are in $D$ but not in $A$, so $D \\nsubseteq A$.",
  }),
]

// ── 3. Two sets ──────────────────────────────────────────────────────────

/** ℰ = 1 to 12, A the even numbers, B the multiples of 3. */
const where12 = (v: number) => (v % 2 === 0 ? 1 : 0) | (v % 3 === 0 ? 2 : 0)
const twelve = (o: { tray?: number[]; shade?: number[]; pulse?: number[] } = {}) => (S: Scene) =>
  vset(S, [A, B], { items: nums(range(1, 12), v => (o.tray?.includes(v) ? null : where12(v)), o), shade: o.shade })

const TWO: Beat[] = [
  watch("tw-intro", "Now $\\mathscr{E}$ is $1$ to $12$. $A$ is the even numbers and $B$ is the multiples of $3$.", S => { keys(S); twelve({ tray: [6, 12] })(S) }, 5.4),
  sortSets("tw-sort", "$6$ and $12$ are even, and multiples of $3$. Drag them in.", S => { keys(S); twelve({ tray: [6, 12] })(S) }, {
    where: { n6: 3, n12: 3 },
    notes: (_id, to) => (to === 1 ? "It is a multiple of $3$ too, so it is in $B$ as well." : to === 2 ? "It is even too, so it is in $A$ as well." : "It belongs in both circles: where they overlap."),
  }),
  watch("tw-int", "The overlap is the *intersection*, $A \\cap B$. Its elements are in $A$ and in $B$.", S => { keys(S); twelve({ shade: [3] })(S); eqLine("A \\cap B = \\{6, 12\\}")(S) }, 5.4),
  watch("tw-uni", "Everything in $A$ or $B$, or both, is the *union*, $A \\cup B$.", S => { keys(S); twelve({ shade: [1, 2, 3] })(S); eqLine(`A \\cup B = ${setTex([2, 3, 4, 6, 8, 9, 10, 12])}`)(S) }, 5.4),
  ask("tw-n", "What is $n(A \\cup B)$?", S => { keys(S); twelve({ shade: [1, 2, 3] })(S) }, {
    answer: 8, form: (_S, box) => row([atom("ql", "n(A \\cup B)"), op("qe", "="), box]),
    slips: [{ v: "10", say: "$6$ and $12$ are in both circles, but each is one element. Count it once." }, { v: "2", say: "That's $A \\cap B$. The union is all of the shaded part." }],
    walk: [
      { say: "The union is the shaded part.", show: litSets(["A", "B"]) },
      { say: "Count each element once.", show: pulseItems([2, 3, 4, 6, 8, 9, 10, 12]) },
    ],
  }),
  tapSetItems("tw-out", "Tap the elements of $(A \\cup B)'$.", S => { keys(S); twelve()(S) }, {
    right: ["n1", "n5", "n7", "n11"],
    notes: Object.fromEntries([2, 3, 4, 6, 8, 9, 10, 12].map(v => [`n${v}`, "That's inside a circle. $(A \\cup B)'$ is outside both."])),
  }),
]

// ── 4. Rules and exam questions ──────────────────────────────────────────

const Q_W21A = `(a) $\\mathscr{E} = ${setTex(range(1, 12))}$, $X = \\{2, 3, 5, 7, 11\\}$, $Y = \\{1, 2, 3, 4, 5, 6\\}$. (i) Find $X \\cap Y$.`
const X = set("X", BLUE), Y = set("Y", PINK)
const xy = (S: Scene) => vset(S, [X, Y], { items: nums(range(1, 12), v => ([2, 3, 5, 7, 11].includes(v) ? 1 : 0) | (v <= 6 ? 2 : 0)) })
const Q_S24C = `(c) $\\mathscr{E} = ${setTex(range(1, 10))}$, $A = \\{x : x \\text{ is a factor of } 40\\}$, $B = \\{x : x \\text{ is an odd number}\\}$. (i) Complete the Venn diagram. (ii) List the elements of $A' \\cap B$.`
const where40 = (v: number) => ([1, 2, 4, 5, 8, 10].includes(v) ? 1 : 0) | (v % 2 ? 2 : 0)
const f40 = (o: { placed?: boolean } = {}) => (S: Scene) =>
  vset(S, [A, B], { items: nums([10, 1, 3, 2, 4, 5, 6, 7, 8, 9], v => (o.placed || [10, 1, 3].includes(v) ? where40(v) : null)) })

const RULES: Beat[] = [
  watch("sb-intro", "Sets are often given by a rule. $\\{x : x \\text{ is a factor of } 40\\}$ means every $x$ that is a factor of $40$.", S => {
    keys(S); vset(S, [A], { items: nums([1, 2, 4, 5, 8, 10, 20, 40], () => 1) })
    eqLine("\\{x : x \\text{ is a factor of } 40\\}")(S)
  }, 6),
  ...inQuestion(Q_W21A, [
    qIntro("x1-intro", S => { keys(S); vset(S, [X, Y], {}) }),
    watch("x1-fill", "A Venn diagram helps. Here are the elements in their places.", S => { keys(S); xy(S) }, 4.6),
    tapSetItems("x1-tap", "Tap the elements of $X \\cap Y$.", S => { keys(S); xy(S) }, {
      right: ["n2", "n3", "n5"],
      notes: { n7: "$7$ is in $X$ but not in $Y$.", n11: "$11$ is in $X$ but not in $Y$.", n1: "$1$ is in $Y$ but not in $X$.", n4: "$4$ is in $Y$ but not in $X$.", n6: "$6$ is in $Y$ but not in $X$." },
      then: eqLine("X \\cap Y = \\{2, 3, 5\\}"),
    }),
  ]),
  ...inQuestion(Q_S24C, [
    qIntro("x2-intro", S => { keys(S); f40()(S) }),
    watch("x2-list", "First, the factors of $40$ in $\\mathscr{E}$ are $1, 2, 4, 5, 8$ and $10$.", S => { keys(S); f40()(S); litSets(["A"])(S) }, 5),
    sortSets("x2-sort", "Drag each number to its place.", S => { keys(S); f40()(S) }, {
      where: Object.fromEntries([2, 4, 5, 6, 7, 8, 9].map(v => [`n${v}`, where40(v)])),
      notes: (id, to) => {
        const v = Number(id.slice(1)), m = where40(v)
        if (m === 3) return `$${v}$ is a factor of $40$ and odd, so it is in both.`
        if (m === 1) return to === 3 || to === 2 ? `$${v}$ is even, so it is not in $B$.` : `$${v}$ is a factor of $40$, so it is in $A$.`
        if (m === 2) return to === 3 || to === 1 ? `$${v}$ is not a factor of $40$.` : `$${v}$ is odd, so it is in $B$.`
        return `$${v}$ is even and not a factor of $40$: in neither circle.`
      },
    }),
    tapSetItems("x2-tap", "(ii) Tap the elements of $A' \\cap B$. They are not in $A$, but are in $B$.", S => { keys(S); f40({ placed: true })(S) }, {
      right: ["n3", "n7", "n9"],
      notes: { n1: "$1$ is in $A$ too. $A'$ means not in $A$.", n5: "$5$ is in $A$ too. $A'$ means not in $A$.", n6: "$6$ is not in $B$." },
      then: eqLine("A' \\cap B = \\{3, 7, 9\\}"),
    }),
  ]),
]

// ── 5. Shading ───────────────────────────────────────────────────────────

const plain = (defs: SDef[], o: { shade?: number[]; layers?: { masks: number[]; col: string }[] } = {}) => (S: Scene) => vset(S, defs, { shade: o.shade, layers: o.layers })
const Q_W22A = "(a) In the Venn diagram, shade the region represented by $A \\cap B$."
const Q_S24A = "(a) In the Venn diagram, shade the region represented by $P \\cup Q$."
const P = set("P", BLUE), Q = set("Q", PINK), R = set("R", YELLOW)
const Q_S25A = "(a) On the Venn diagram, shade the region represented by $(A \\cap B)'$."
const Q_S24B = "(b) Use set notation to describe the shaded region in the Venn diagram."
const Q_S20B = "(b) In the Venn diagram, shade the region represented by $P \\cap Q \\cap R'$."
const Q_W21B = "(b) On the Venn diagram, shade the set $A \\cap (B \\cup C)'$."

const SHADE: Beat[] = [
  watch("sh-intro", "To shade $A \\cap B'$, light each part of it in turn.", S => { keys(S); plain([A, B])(S) }, 4.4),
  watch("sh-a", "First light $A$.", S => { keys(S); plain([A, B], { layers: [{ masks: [1, 3], col: BLUE }] })(S) }, 4),
  watch("sh-b", "Then light $B'$, which is everything outside $B$.", S => { keys(S); plain([A, B], { layers: [{ masks: [1, 3], col: BLUE }, { masks: [0, 1], col: PINK }] })(S) }, 4.6),
  watch("sh-both", "$A \\cap B'$ is the part lit by both. That is the part to shade.", S => { keys(S); plain([A, B], { layers: [{ masks: [1, 3], col: BLUE }, { masks: [0, 1], col: PINK }], shade: [1] })(S) }, 5),
  ...inQuestion(Q_W22A, [
    qIntro("x3-intro", S => { keys(S); plain([A, B])(S) }),
    shadeSets("x3-tap", "Tap the region to shade.", S => { keys(S); plain([A, B])(S) }, {
      right: [3], notes: { 1: "That's in $A$ only. $A \\cap B$ is in both.", 2: "That's in $B$ only. $A \\cap B$ is in both.", 0: "That's outside both circles." },
    }),
  ]),
  ...inQuestion(Q_S24A, [
    qIntro("x4-intro", S => { keys(S); plain([P, Q])(S) }),
    shadeSets("x4-tap", "Tap every region of $P \\cup Q$.", S => { keys(S); plain([P, Q])(S) }, {
      right: [1, 2, 3], notes: { 0: "That's outside both. $P \\cup Q$ is in $P$, or $Q$, or both." },
    }),
  ]),
  ...inQuestion(Q_S25A, [
    qIntro("x5-intro", S => { keys(S); plain([A, B])(S) }),
    watch("x5-in", "First find $A \\cap B$. The dash means everything else.", S => { keys(S); plain([A, B], { layers: [{ masks: [3], col: BLUE }] })(S) }, 4.6),
    shadeSets("x5-tap", "Tap every region of $(A \\cap B)'$.", S => { keys(S); plain([A, B], { layers: [{ masks: [3], col: BLUE }] })(S) }, {
      right: [0, 1, 2], notes: { 3: "That's $A \\cap B$ itself. The dash means everything except it." },
    }),
  ]),
  ...inQuestion(Q_S24B, [
    qIntro("x6-intro", S => { keys(S); plain([X, Y], { shade: [0, 1, 2] })(S) }),
    pickBeat("x6-pick", "Which set is shaded?", S => { keys(S); plain([X, Y], { shade: [0, 1, 2] })(S) }, {
      options: ["$X \\cap Y$", "$(X \\cap Y)'$", "$X \\cup Y$", "$(X \\cup Y)'$"], answer: 1,
      notes: { 0: "$X \\cap Y$ is the overlap, and that is the part left white.", 2: "The part outside both circles is shaded too.", 3: "Parts inside the circles are shaded too." },
    }),
  ]),
  watch("sh3-intro", "With three sets there are eight regions, and the same rules work.", S => { keys(S); plain([A, B, C])(S) }, 4.6),
  ...inQuestion(Q_S20B, [
    qIntro("x7-intro", S => { keys(S); plain([P, Q, R])(S) }),
    watch("x7-pq", "$P \\cap Q$ is where $P$ and $Q$ overlap.", S => { keys(S); plain([P, Q, R], { layers: [{ masks: [3, 7], col: BLUE }] })(S) }, 4.4),
    shadeSets("x7-tap", "Now keep only the part not in $R$. Tap it.", S => { keys(S); plain([P, Q, R], { layers: [{ masks: [3, 7], col: BLUE }] })(S) }, {
      right: [3], notes: { 7: "That one is in $R$ too. $R'$ means not in $R$." },
    }),
  ]),
  ...inQuestion(Q_W21B, [
    qIntro("x8-intro", S => { keys(S); plain([A, B, C])(S) }),
    watch("x8-bc", "$(B \\cup C)'$ is everything outside $B$ and $C$.", S => { keys(S); plain([A, B, C], { layers: [{ masks: [0, 1], col: PINK }] })(S) }, 4.6),
    shadeSets("x8-tap", "Which part of that is in $A$? Tap it.", S => { keys(S); plain([A, B, C], { layers: [{ masks: [0, 1], col: PINK }] })(S) }, {
      right: [1], notes: { 0: "That's outside $A$.", 3: "That's in $B$.", 5: "That's in $C$.", 7: "That's in $B$ and $C$." },
    }),
  ]),
]

// ── 6. Counting ──────────────────────────────────────────────────────────

const T = set("T", BLUE), K = set("C", PINK, "C")
const drinks = (lit: string[]) => (S: Scene) => vset(S, [T, { ...K, id: "K" }], { dots: { 1: 3, 3: 3, 2: 4 }, lit })
const Q_S25B = "(b) In a class of $22$ students: $12$ play the piano, $9$ play the guitar, $6$ do not play the piano or the guitar. Find the number of students who play both the piano and the guitar. You may use the Venn diagram to help you."
const PI = set("P", BLUE), GU = set("G", PINK)
const Q_S23B = "(b) One morning $50$ people visit a library. $35$ of them borrow a book. $12$ of them use a computer. $8$ of them do not borrow a book and do not use a computer. Using a Venn diagram, or otherwise, find the number of people who use a computer but do not borrow a book."
const BK = set("B", BLUE), CO = set("C", PINK)
const Q_W22B = "(b) This Venn diagram shows information about the number of students who study English ($E$), Spanish ($S$) and German ($G$). (i) Find the number of students who study English and German but not Spanish. (ii) Find $n(G \\cup S)'$."
const E3 = set("E", BLUE), S3 = set("S", PINK), G3 = set("G", YELLOW)
const LANG: Record<number, string> = { 1: "11", 3: "3", 2: "7", 7: "2", 5: "5", 6: "10", 4: "8", 0: "4" }

const COUNT: Beat[] = [
  watch("ct-intro", "In a group of $10$ people, $6$ like tea and $7$ like coffee. Each likes at least one.", S => { keys(S); drinks([])(S) }, 5.4),
  watch("ct-tea", "Light the tea circle. It has $6$ people.", S => { keys(S); drinks(["T"])(S) }, 4),
  watch("ct-cof", "Now the coffee circle. It has $7$ people.", S => { keys(S); drinks(["T", "K"])(S) }, 4),
  watch("ct-twice", "$6 + 7 = 13$, but there are only $10$ people. The yellow ones were counted twice.", S => { keys(S); drinks(["T", "K"])(S) }, 5.6),
  ask("ct-ask", "How many people like both?", S => { keys(S); drinks(["T", "K"])(S) }, {
    answer: 3, form: (_S, box) => row([atom("ql", words("Both")), op("qe", "="), box]),
    slips: [{ v: "13", say: "That counts the middle twice. Take the $10$ real people away from it." }],
    walk: [
      { say: "$13$ counts the people in the middle twice.", show: litSets(["T", "K"]) },
      { say: "There are only $10$ people. The extra ones are the middle.", show: litSets(["T", "K"]) },
    ],
  }),
  ...inQuestion(Q_S25B, [
    qIntro("y1-intro", S => { keys(S); vset(S, [PI, GU], {}) }),
    ask("y1-in", "$6$ play neither. How many play the piano or the guitar?", S => { keys(S); vset(S, [PI, GU], { counts: { 0: "6" } }) }, {
      answer: 16, form: (_S, box) => row([atom("ql", "n(P \\cup G)"), op("qe", "="), box]),
      slips: [{ v: "28", say: "The $6$ are outside the circles. Take them away from $22$." }],
      walk: [
        { say: "There are $22$ students in the rectangle.", show: litSets([]) },
        { say: "$6$ of them are outside both circles.", show: litSets(["P", "G"]) },
      ],
    }),
    ask("y1-both", "$12 + 9 = 21$ counts the middle twice. How many play both?", S => { keys(S); vset(S, [PI, GU], { counts: { 0: "6", 3: "?" }, lit: ["P", "G"] }) }, {
      answer: 5, form: (_S, box) => row([atom("ql", words("Both")), op("qe", "="), box]),
      slips: [{ v: "21", say: "That counts the middle twice. Only $16$ students are in the circles." }, { v: "3", say: "Use the $16$ in the circles, not $22$ minus $6$ again." }],
      walk: [
        { say: "Only $16$ students are in the circles.", show: litSets(["P", "G"]) },
        { say: "$21$ is more than $16$ because the middle was counted twice.", show: litSets(["P", "G"]) },
      ],
      then: S => vset(S, [PI, GU], { counts: { 0: "6", 1: "7", 3: "5", 2: "4" } }),
    }),
  ]),
  ...inQuestion(Q_S23B, [
    qIntro("y2-intro", S => { keys(S); vset(S, [BK, CO], {}) }),
    watch("y2-book", "The book circle holds $35$ people. $8$ are outside both circles.", S => { keys(S); vset(S, [BK, CO], { counts: { 0: "8" }, layers: [{ masks: [1, 3], col: BLUE }] }) }, 5),
    ask("y2-ask", "Who is left? They use a computer but don't borrow a book. How many?", S => { keys(S); vset(S, [BK, CO], { counts: { 0: "8", 2: "?" }, layers: [{ masks: [1, 3], col: BLUE }] }) }, {
      answer: 7, form: (_S, box) => row([atom("ql", "n(C \\cap B')"), op("qe", "="), box]),
      slips: [{ v: "12", say: "Some computer users borrow a book too. They are in the book circle." }, { v: "15", say: "Take away the $8$ outside both as well." }],
      walk: [
        { say: "$50$ people altogether.", show: litSets([]) },
        { say: "Take away the $35$ in the book circle and the $8$ outside.", show: litSets(["B"]) },
      ],
      then: S => vset(S, [BK, CO], { counts: { 0: "8", 2: "7" }, layers: [{ masks: [1, 3], col: BLUE }] }),
    }),
  ]),
  ...inQuestion(Q_W22B, [
    qIntro("y3-intro", S => { keys(S); vset(S, [E3, S3, G3], { counts: LANG }) }),
    shadeSets("y3-tap", "(i) Tap the region for English and German but not Spanish.", S => { keys(S); vset(S, [E3, S3, G3], { counts: LANG }) }, {
      right: [5], notes: { 7: "Those students study Spanish too.", 1: "Those study English only.", 4: "Those study German only." },
    }),
    ask("y3-i", "So how many students is that?", S => { keys(S); vset(S, [E3, S3, G3], { counts: LANG, shade: [5] }) }, {
      answer: 5, form: (_S, box) => row([box, atom("qu", words(" students"))]),
      slips: [{ v: "7", say: "The $2$ in the middle study Spanish too." }],
      walk: [
        { say: "The shaded region is in $E$ and $G$, outside $S$.", show: litSets(["E", "G"]) },
        { say: "Read its number.", show: litSets([]) },
      ],
    }),
    shadeSets("y3-tap2", "(ii) Tap every region of $(G \\cup S)'$.", S => { keys(S); vset(S, [E3, S3, G3], { counts: LANG }) }, {
      right: [0, 1], notes: { 2: "That's in $S$.", 3: "That's in $S$.", 4: "That's in $G$.", 5: "That's in $G$.", 6: "That's in $G$ and $S$.", 7: "That's in $G$ and $S$." },
    }),
    ask("y3-ii", "What is $n(G \\cup S)'$?", S => { keys(S); vset(S, [E3, S3, G3], { counts: LANG, shade: [0, 1] }) }, {
      answer: 15, form: (_S, box) => row([atom("ql", "n(G \\cup S)'"), op("qe", "="), box]),
      slips: [{ v: "4", say: "English only is outside $G$ and $S$ too." }, { v: "11", say: "The $4$ outside all three circles count too." }],
      walk: [
        { say: "Two regions are shaded.", show: litSets(["G", "S"]) },
        { say: "Add their numbers.", show: litSets([]) },
      ],
    }),
  ]),
]

// ── summary ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how sets and Venn diagrams work.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "$x \\in A$ means $x$ is an element of $A$. $n(A)$ is how many elements $A$ has.",
          "$\\mathscr{E}$ holds everything. $A'$ is everything in $\\mathscr{E}$ that is not in $A$.",
          "$A \\cap B$ is in both. $A \\cup B$ is in $A$, or $B$, or both.",
          "To shade a set, light each part in turn and shade the part lit by all of them.",
          "Adding two circles counts the middle twice, so take the real total away.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

function words(t: string) { return `\\text{${t}}` }

const BEATS_LIST: Beat[] = [...WHAT, ...UNIVERSAL, ...TWO, ...RULES, ...SHADE, ...COUNT, ...END]

const PARTS: [string, string][] = [
  ["se-intro", "What a set is"],
  ["xi-intro", "The universal set"],
  ["tw-intro", "Two sets"],
  ["sb-intro", "Sets from a rule"],
  ["sh-intro", "Shading"],
  ["ct-intro", "Counting with a Venn diagram"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
