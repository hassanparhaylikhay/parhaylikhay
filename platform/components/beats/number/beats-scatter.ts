/**
 * Scatter diagrams (9.5, the seventh lesson of Unit 9), on the number board
 * with the graph and the tables.
 *
 * Ten students, each with two numbers: the hours they revised and their mark.
 * Each student becomes one cross. The same ten students then slide along to
 * their hours on the phone, and to their number of cousins, so the student
 * sees the crosses go up, go down, and do neither. They draw the line of best
 * fit by its two ends, read an estimate from their own line, and then follow
 * it to 20 hours, where it gives more marks than the test has.
 *
 * Exam questions (read from the printed papers, answers from the mark
 * schemes): s22_11 Q10 → negative, a reading at 4 km [5]; w24_22 Q2(a) → a
 * reading at 7 years, outside the data [5]; s21_22 Q2 → hotter, fewer cups, a
 * whole number at 17 °C [5]; w25_21 Q4 → a reading from 75 physics marks [4];
 * w22_21 Q2(a) → a reading at 14 years, outside the data [5]; s20_12 Q8 →
 * negative, 136 to 140 steps [3].
 *
 * Colours: the crosses blue; the line of best fit pink; what is moved, and
 * where it is on both axes, yellow; crosses under a line being drawn orange.
 */

import { applyParts } from "../chapter"
import type { Vec } from "../geometry"
import { type Scene, CHALK, PINK, YELLOW, later, resetBeat } from "./scene"
import { type Beat, dragPt, inQuestion, look, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, onlyAfter, ownQ, pictured, tracked } from "./open-kit"
import { pic, speak, tapOn } from "./stat-kit"
import { type Plot, about, bestFit, chart, pairs, plotCrosses, readLine, reads, slideTo, tapCross, yTex } from "./scatter"

const D = "\\text{\\textdollar}"
const money = (t: string) => t.replace("$", `$${D}`)

// ── ten students ─────────────────────────────────────────────────────────

const MARKS = [30, 45, 40, 50, 50, 55, 70, 75, 70, 85]
const ten = (xs: number[]): Vec[] => xs.map((x, i) => [x, MARKS[i]])
const ST = { id: "st", x: [0, 10] as Vec, y: [0, 100] as Vec, xs: 1, ys: 10, xm: 0, ym: 5, yName: "Mark", step: [1, 1] as Vec, ySay: (t: string) => `${t} marks` }
const REV: Plot = { ...ST, key: "rev", xName: "Hours of revision", heads: ["Hours of\nrevision", "Mark"], pts: ten([1, 2, 3, 3, 4, 6, 6, 7, 8, 9]), given: 1, xSay: t => (t === "$1$" ? "$1$ hour" : `${t} hours`) }
const PHONE: Plot = { ...ST, key: "phone", xName: "Hours on the phone", pts: ten([8, 6, 7, 5, 6, 4, 3, 3, 4, 1]), xSay: t => `${t} hours` }
const COUS: Plot = { ...ST, key: "cous", xName: "Number of cousins", pts: ten([6, 2, 9, 4, 8, 1, 7, 3, 10, 5]) }
/** The revision again, with half hours to slide along, and then with the axes carried on past the test's 100 marks. */
const REVL: Plot = { ...REV, xm: 0.5, step: [0.1, 1] }
const FAR: Plot = { ...REV, id: "far", x: [0, 20], y: [0, 160], xs: 2, ys: 20, ym: 10, xm: 1 }

const TWO: Beat[] = [
  watch("p-table", "Ten students took a maths test. We know how many hours each one revised, and their mark.", S => { pic(S); pairs(REV, { all: true })(S) }, 6.5),
  watch("p-one", "This student revised for $1$ hour and got $30$ marks. We go along to $1$, then up to $30$.", S => {
    pic(S); S.beside = 0.27; pairs({ ...REV, given: 0 }, { lit: 0 })(S)
    chart(REV, { n: 0, still: true, reads: [{ id: "one", x: 1, y: 30, col: YELLOW, from: "x", at: 1.6 }] })(S)
    later(S, 3.4, S2 => chart(REV, { n: 1, still: true, reads: [{ id: "one", x: 1, y: 30, col: YELLOW, from: "x", at: 1.6 }] })(S2))
  }, 7.4),
  plotCrosses("p-put", "Now you do the next one. This student revised for $2$ hours and got $45$ marks.", REV, { from: 1, upTo: 3, next: (x, y) => `This one revised for ${x} and got ${y}.` }),
  watch("p-name", "The other students go on in the same way. This is called a *scatter diagram*.", S => { pic(S); chart(REV, { each: 0.5, still: true })(S) }, 7.6),
  tapCross("p-most", "Each cross is one student. Tap the student who revised the most.", REV, {
    want: 9, why: "The hours are along the bottom. Look for the cross that is furthest to the right.", then: "This student revised for $9$ hours and got $85$ marks.",
  }),
  tapCross("p-less", "Two students got $70$ marks. Tap the one who revised less.", REV, {
    want: 6, why: i => (i === 8 ? "This one got $70$, but the other one revised less." : "Find $70$ on the side first, and look across."), then: "This student revised for $6$ hours. The other one needed $8$.",
  }),
]

// ── which way they go ────────────────────────────────────────────────────

const WAYS = ["They go up", "They go down", "Neither"]
const FIVE: Plot = { id: "mk", x: [0, 10], y: [0, 10], xs: 1, ys: 1, xm: 0, ym: 0, xName: "", yName: "", pts: [[1, 2], [3, 3], [5, 6], [7, 7], [9, 9]], step: [1, 1] }
const FIVE_TO: Vec[] = [[1, 9], [3, 8], [5, 5], [7, 3], [9, 1]]
/** How closely the crosses follow a line: 1 all the way up, −1 all the way down. */
const strength = (ps: Vec[]) => {
  const n = ps.length, mx = ps.reduce((t, p) => t + p[0], 0) / n, my = ps.reduce((t, p) => t + p[1], 0) / n
  const xx = ps.reduce((t, p) => t + (p[0] - mx) ** 2, 0), yy = ps.reduce((t, p) => t + (p[1] - my) ** 2, 0), xy = ps.reduce((t, p) => t + (p[0] - mx) * (p[1] - my), 0)
  return xx < 1e-9 || yy < 1e-9 ? 0 : xy / Math.sqrt(xx * yy)
}
const KINDS = ["Positive", "Negative", "No correlation"]

const WHICH: Beat[] = [
  pickBeat("c-up", "Look at the crosses from left to right. What happens to the marks?", S => { pic(S); chart(REV)(S) }, {
    options: WAYS, answer: 0, notes: { 1: "Start at the left. Are the crosses on the right higher or lower?", 2: "Start at the left. Are the crosses on the right higher or lower?" },
    rightNote: "The crosses go up from left to right. This is called *positive correlation*.", after: 5400,
  }),
  watch("c-phone", "Here are the same ten students. Now the bottom shows their hours on the phone.", S => { pic(S); chart(REV)(S); later(S, 1.4, chart(PHONE)) }, 5.6),
  pickBeat("c-down", "As the hours on the phone go up, what happens to the marks?", S => { pic(S); chart(PHONE)(S) }, {
    options: WAYS, answer: 1, notes: { 0: "Start at the left. Are the crosses on the right higher or lower?", 2: "Start at the left. Are the crosses on the right higher or lower?" },
    rightNote: "The crosses go down from left to right. This is called *negative correlation*.", after: 5400,
  }),
  watch("c-cousins", "Now the bottom shows how many cousins each student has.", S => { pic(S); chart(PHONE)(S); later(S, 1.4, chart(COUS)) }, 5.6),
  pickBeat("c-none", "As the number of cousins goes up, what happens to the marks?", S => { pic(S); chart(COUS)(S) }, {
    options: WAYS, answer: 2, notes: { 0: "Some students with many cousins got low marks too.", 1: "Some students with many cousins got high marks too." },
    rightNote: "The crosses don't go up or down. This is called *no correlation*.", after: 5400,
  }),
  dragPt("c-make", "These crosses show positive correlation. Move them so that they show negative correlation.", S => {
    pic(S)
    chart(FIVE, { n: 0, still: true, pts: FIVE.pts.map((q, i) => ({ id: `mv${i}`, x: q[0], y: q[1], col: YELLOW, cross: true, drag: {}, at: 0.3 + i * 0.1 })), dragWant: Object.fromEntries(FIVE_TO.map((q, i) => [`mv${i}`, q.join(",")])) })(S)
  }, {
    check: (S, _x, _y, done) => {
      if (!done || !S.graph) return null
      const ps = S.graph.pts.map(q => [q.x, q.y] as Vec), xs = ps.map(q => q[0])
      if (strength(ps) <= -0.85 && Math.max(...xs) - Math.min(...xs) >= 4) return true
      return S.got.add(`m${S.got.size}`) && S.got.size > 5 ? "The crosses on the left should be high, and the ones on the right low." : null
    },
    then: S => speak(S, "Now they go down from left to right. That is negative correlation."), wait: 4600,
  }),
  pickBeat("c-say", "Some questions ask you to describe the relationship. Which sentence is right here?", S => { pic(S); chart(PHONE)(S) }, {
    options: ["More hours on the phone, higher marks", "More hours on the phone, lower marks"], answer: 1, notes: { 0: "Look at the students on the right. Are their marks high or low?" },
    rightNote: "Say what happens to one number as the other one goes up.", after: 4800,
  }),
]

// ── the line of best fit ─────────────────────────────────────────────────

const three = (lit?: boolean) => [
  { id: "la", pts: [[0, 50], [8.33, 100]] as Vec[], col: CHALK, dur: 0.9, at: 0.5 },
  { id: "lb", pts: [[0, 27], [10, 88]] as Vec[], col: lit ? PINK : CHALK, dur: 0.9, at: 0.9 },
  { id: "lc", pts: [[0, 0], [10, 80]] as Vec[], col: CHALK, dur: 0.9, at: 1.3 },
]
const LINE: Beat[] = [
  watch("l-way", "The crosses don't make a perfect line. But one straight line can still show the way they go.", S => { pic(S); chart(REV, { still: true })(S) }, 5.6),
  tapOn("l-three", "Which of these lines goes through the middle of the crosses? Tap it.", S => { pic(S); chart(REV, { lines: three(), tap: "line", want: ["lb:0"], still: true })(S) }, {
    check: (_S, k) => k.startsWith("lb") || (k.startsWith("la") ? "All the crosses are below this line." : "Most of the crosses are above this line. It doesn't have to start at $0$."),
    then: S => { chart(REV, { lines: [three(true)[1]], still: true })(S); speak(S, "This is called the *line of best fit*. It shows the way all the crosses go.") }, wait: 5400,
  }),
  bestFit("l-pull", "Now draw it yourself. Move the two ends until the line goes through the middle.", REV, {
    gaps: true, then: "It follows the crosses, with about as many above it as below it.", wait: 5200,
  }),
  watch("l-paper", "On paper, use a ruler. Draw one straight line that goes past all the crosses.", S => { pic(S); chart(REV, { fit: true, still: true })(S) }, 5.4),
  bestFit("l-phone", "Now draw the line of best fit for the hours on the phone.", PHONE),
]

// ── using it ─────────────────────────────────────────────────────────────

const USE: Beat[] = [
  slideTo("u-slide", "Zara revised for $5$ hours, but she missed the test. Slide the dot along your line to $5$ hours.", REVL, { x: 5 }),
  readLine("u-read", "Now look across to the side. What mark does your line give her?", REVL, {
    x: 5, there: true, form: about("mark"), then: S => speak(S, `So we estimate that Zara would get about $${yTex(REV, reads(S, REV).y(5))}$ marks.`), wait: 4800,
  }),
  readLine("u-back", "Omar got $65$ marks. Use your line to estimate how many hours he revised.", REVL, { y: 65, form: about("time", undefined, "hours") }),
  slideTo("u-far", "Sana revised for $20$ hours. Slide the dot along your line to $20$ hours.", FAR, {
    x: 20, then: S => speak(S, `Your line gives about $${yTex(FAR, reads(S, FAR).y(20))}$ marks. But the test only has $100$ marks!`), wait: 6200,
  }),
  pickBeat("u-why", "Why doesn't the line work for $20$ hours?", S => { pic(S); const y = reads(S, FAR).y(20); chart(FAR, { fit: true, reader: { at: [20, y] } })(S) }, {
    options: ["No one in our data revised that long", "The line isn't straight enough", "The test was too easy"], answer: 0,
    notes: { 1: "The line is straight. Look at where the crosses stop.", 2: "Look along the bottom. Where do the crosses stop?" },
    rightNote: "Our crosses stop at $9$ hours. Only use the line where there are crosses.", after: 5600,
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

const RENT: Plot = { id: "x1", x: [0, 5], y: [0, 600], xs: 1, ys: 100, xm: 0.1, ym: 10, xName: "Distance from the city centre (km)", yName: `Monthly rent ($${D}$)`, heads: ["Distance\n(km)", `Monthly\nrent ($${D}$)`], pts: [[0.8, 570], [1.5, 470], [2.7, 420], [3.6, 300], [2, 480], [4.3, 270], [2.3, 390], [3, 360], [1, 530]], given: 4, step: [0.1, 10], xSay: t => `${t} km`, ySay: money }
const CARS: Plot = { id: "x2", x: [0, 12], y: [0, 7000], xs: 1, ys: 1000, xm: 0.2, ym: 200, xName: "Age (years)", yName: `Value ($${D}$)`, pts: [[3, 5500], [3, 6200], [4, 4200], [4, 4000], [5, 4000], [5, 3700], [5, 4500], [6, 3000], [8, 1500], [8, 2000]], given: 6, step: [0.2, 100], xSay: t => `${t} years`, ySay: money }
const CUPS: Plot = { id: "x3", x: [0, 30], y: [0, 25], xs: 5, ys: 5, xm: 0.5, ym: 0.5, xName: "Midday temperature (°C)", yName: "Number of cups of hot chocolate", heads: ["Midday\ntemperature (°C)", "Number\nof cups"], pts: [[18, 7], [9, 15], [4, 22], [28, 2], [15, 12], [21, 8], [6, 17], [5, 21], [12, 16], [23, 6]], given: 5, step: [0.5, 0.5], xSay: t => `${t} °C`, ySay: t => `${t} cups` }
const EXAMS: Plot = { id: "x4", x: [20, 90], y: [20, 90], xs: 10, ys: 10, xm: 1, ym: 1, xName: "Mathematics mark", yName: "Physics mark", pts: [[56, 42], [39, 26], [83, 85], [49, 40], [50, 42], [74, 68], [60, 55], [45, 37], [78, 71]], given: 6, step: [1, 1], heads: ["Mathematics\nmark", "Physics\nmark"] }
const BOYS: Plot = { id: "x5", x: [6, 24], y: [100, 200], xs: 2, ys: 10, xm: 0.4, ym: 2, xName: "Age (years)", yName: "Height (cm)", pts: [[10, 138], [16, 168], [11, 135], [18, 174], [10, 145], [11, 148], [13, 158], [17, 175], [13, 150], [16, 160]], given: 6, step: [0.2, 1], xSay: t => `${t} years`, ySay: t => `${t} cm` }
const STEPS: Plot = { id: "x6", x: [120, 210], y: [100, 180], xs: 10, ys: 10, xm: 2, ym: 2, xName: "Height (cm)", yName: "Number of steps", pts: [[150, 159], [157, 152], [162, 149], [165, 143], [168, 141], [180, 139], [183, 130], [186, 133], [189, 123], [192, 123], [195, 127], [204, 116]], step: [1, 1], xSay: t => `${t} cm`, ySay: t => `${t} steps` }
// (ages and marks are whole numbers: their decimals are only for sliding)
const whole = (P: Plot): Plot => ({ ...P, step: [1, P.step[1]] })

const X1 = "10 The table below shows the monthly rent for nine apartments and the distance of these apartments from the city centre.\n(a) Complete the scatter diagram.\nThe first four points have been plotted for you.\n(b) What type of correlation is shown on the scatter diagram?\n(c) On the scatter diagram, draw a line of best fit.\n(d) Use your line of best fit to estimate the monthly rent for an apartment which is $4$ km from the city centre."
const X2 = "2 (a) The table shows the age and value of $10$ cars of the same model.\n(i) Complete the scatter diagram.\nThe first $6$ points have been plotted for you.\n(ii) Draw a line of best fit.\n(iii) Use your line of best fit to find an estimate for the value of a car of this model that is $7$ years old.\n(iv) Jay has a car of this model that is $12$ years old and he wants to find its value.\nExplain why Jay should not use this scatter diagram to find an estimate for the value of this car."
const X3 = "2 The table shows the midday temperature and the number of cups of hot chocolate Natcha sells on each of ten days.\n(a) Complete the scatter diagram.\nThe first $5$ points have been plotted for you.\n(b) Describe the relationship between the midday temperature and the number of cups of hot chocolate Natcha sells.\n(c) By drawing a line of best fit, estimate the number of cups of hot chocolate sold when the midday temperature is $17$ °C."
const X4 = "4 The table shows the examination marks for mathematics and physics for each of $9$ students.\n(a) Complete the scatter diagram.\nThe first $6$ points have been plotted for you.\n(b) On the grid, draw a line of best fit.\n(c) Xavier scored $75$ marks in the physics exam but was absent for the mathematics exam.\nUse your line of best fit to find an estimate of his mathematics mark."
const X5 = "2 (a) The table shows the ages and heights of $10$ boys.\n(i) Complete the scatter diagram.\nThe first six points have been plotted for you.\n(ii) Draw a line of best fit.\n(iii) Use your line of best fit to estimate the height of a $14$-year-old boy.\n(iv) Simon is $22$ years old.\nExplain why your line of best fit should not be used to estimate his height."
const X6 = "8 The number of steps taken by $12$ people to walk $100$ m was recorded.\nThe scatter diagram shows the heights of these people and the number of steps they took.\n(a) What type of correlation is shown in the scatter diagram?\n(b) Draw a line of best fit.\n(c) The height of another person is $175$ cm.\nUse your line of best fit to estimate the number of steps they would take to walk $100$ m."

/** The first frame of a question: its card, and its table as printed. */
const start = (P: Plot) => (S: Scene) => { pic(S); pairs(P, { all: true })(S) }

const EXAM: Beat[] = [
  // s22_11 Q10
  ...inQuestion(X1, [
    qIntro("x1-intro", start(RENT), { say: "Here is a question from a past paper. We'll do it together.", after: 8.5 }),
    plotCrosses("x1-a", `Add the last five crosses. The first one is $2.0$ km and $${D}480$.`, RENT, { next: (x, y) => `The next one is ${x} and ${y}.`, last: "All nine apartments are on." }),
    pickBeat("x1-b", "As the distance goes up, the rent goes down. What type of correlation is that?", S => { pic(S); chart(RENT)(S) }, {
      options: KINDS, answer: 1, notes: { 0: "Positive is when they go up from left to right.", 2: "There is a clear direction here. The crosses go down." }, after: 2600,
    }),
    bestFit("x1-c", "Now part (c). Move the two ends to draw the line of best fit.", RENT, { gaps: true, then: "That follows the crosses well." }),
    slideTo("x1-slide", "Now part (d). Slide the dot along your line to $4$ km.", RENT, { x: 4 }),
    readLine("x1-d", "What rent does your line give at $4$ km?", RENT, { x: 4, there: true, form: about("rent", D) }),
  ], { shorts: {
    "x1-a": "(a) Complete the scatter diagram.\nThe first four points have been plotted for you.", "x1-b": "(b) What type of correlation is shown on the scatter diagram?", "x1-c": "(c) On the scatter diagram, draw a line of best fit.",
    "x1-slide": "(d) Use your line of best fit to estimate the monthly rent for an apartment which is $4$ km from the city centre.", "x1-d": "(d) Use your line of best fit to estimate the monthly rent for an apartment which is $4$ km from the city centre.",
  } }),
  // w24_22 Q2(a)
  ...inQuestion(X2, [
    qIntro("x2-intro", start(whole(CARS)), { say: "This one has a new kind of last part. We'll do it together.", after: 9 }),
    plotCrosses("x2-i", `Add the last four crosses. The first one is $5$ years and $${D}4500$.`, { ...whole(CARS), step: [1, 100] }, { next: (x, y) => `The next one is ${x} and ${y}.` }),
    bestFit("x2-ii", "Now draw the line of best fit.", CARS, { gaps: true }),
    readLine("x2-iii", "Use your line to estimate the value of a car that is $7$ years old.", CARS, { x: 7, form: about("value", D) }),
    watch("x2-zero", "Now part (iv). Follow your line down to the bottom.", S => {
      pic(S); chart(CARS, { fit: true })(S)
      const z = reads(S, CARS).x(0)
      later(S, 1, S2 => chart(CARS, { fit: true, pts: [{ id: "zero", x: z, y: 0, col: YELLOW, ring: YELLOW, at: 0.2 }] })(S2))
      later(S, 2.6, S2 => speak(S2, `Your line says a car is worth $${D}0$ after about $${Math.round(z)}$ years. After that, it would be less than $0$!`))
    }, 9),
    pickBeat("x2-iv", "So why shouldn't Jay use it for a car that is $12$ years old?", S => { pic(S); chart(CARS, { fit: true })(S) }, {
      options: ["All the cars in the data are $8$ years old or less", "Old cars are hard to sell", "The line isn't steep enough"], answer: 0,
      notes: { 1: "The reason has to come from the diagram. Where do the crosses stop?", 2: "Look along the bottom. Where do the crosses stop?" },
      rightNote: "$12$ years is outside the data. We don't know what happens there.", after: 5200,
    }),
  ], { shorts: {
    "x2-i": "(i) Complete the scatter diagram.\nThe first $6$ points have been plotted for you.", "x2-ii": "(ii) Draw a line of best fit.", "x2-iii": "(iii) Use your line of best fit to find an estimate for the value of a car of this model that is $7$ years old.",
    "x2-zero": "(iv) Jay has a car of this model that is $12$ years old and he wants to find its value.", "x2-iv": "(iv) Explain why Jay should not use this scatter diagram to find an estimate for the value of this car.",
  } }),
  // s21_22 Q2
  ...inQuestion(X3, [
    qIntro("x3-intro", start({ ...CUPS, step: [1, 1] }), { say: "Do this one on your own.", after: 8 }),
    ...tracked("plotting the crosses", [plotCrosses("x3-a", "Add the last five crosses.", { ...CUPS, step: [1, 1] }, {})]),
    ...tracked("describing a relationship", [pickBeat("x3-b", "Now part (b). Which sentence describes the relationship?", S => { pic(S); chart(CUPS)(S) }, {
      options: ["The hotter it is, the more cups she sells", "The hotter it is, the fewer cups she sells", "The temperature makes no difference"], answer: 1,
      notes: { 0: "Look at the hottest days, on the right. Does she sell many cups?", 2: "Compare the cold days on the left with the hot days on the right." }, after: 2600,
    })]),
    ...tracked("the line of best fit", [bestFit("x3-line", "Now draw the line of best fit.", CUPS)]),
    ...tracked("an estimate from the line", [readLine("x3-c", "How many cups would she sell at $17$ °C?", CUPS, { x: 17, form: about("cups"), whole: "You can't sell part of a cup. Round it to a whole number." })]),
  ], { shorts: {
    "x3-a": "(a) Complete the scatter diagram.\nThe first $5$ points have been plotted for you.", "x3-b": "(b) Describe the relationship between the midday temperature and the number of cups of hot chocolate Natcha sells.",
    "x3-line": "(c) By drawing a line of best fit, estimate the number of cups of hot chocolate sold when the midday temperature is $17$ °C.", "x3-c": "(c) By drawing a line of best fit, estimate the number of cups of hot chocolate sold when the midday temperature is $17$ °C.",
  } }),
  // w25_21 Q4
  ...inQuestion(X4, [
    qIntro("x4-intro", start(EXAMS), { say: "Here is the next one.", after: 7 }),
    ...tracked("plotting the crosses", [plotCrosses("x4-a", "Add the last three crosses.", EXAMS, {})]),
    ...tracked("the line of best fit", [bestFit("x4-b", "Draw the line of best fit.", EXAMS)]),
    ...tracked("an estimate from the line", [readLine("x4-c", "Xavier got $75$ in physics. Use your line to estimate his mathematics mark.", { ...EXAMS, xSay: t => `${t} in mathematics`, ySay: t => `${t} in physics` }, { y: 75, form: about("mark") })]),
  ], { shorts: {
    "x4-a": "(a) Complete the scatter diagram.\nThe first $6$ points have been plotted for you.", "x4-b": "(b) On the grid, draw a line of best fit.",
    "x4-c": "(c) Xavier scored $75$ marks in the physics exam but was absent for the mathematics exam.\nUse your line of best fit to find an estimate of his mathematics mark.",
  } }),
  ...onlyAfter(["x3-c", "x4-c"], ownQ("The scatter diagram shows the hours that ten students revised and their marks.\nEstimate the mark of a student who revised for $8.5$ hours.", readLine("x4-like", "Here is one more like it.", REVL, { x: 8.5, form: about("mark") }))),
  // w22_21 Q2(a)
  ...inQuestion(X5, [
    qIntro("x5-intro", start(whole(BOYS)), { say: "Here is the next one.", after: 7 }),
    ...tracked("plotting the crosses", [plotCrosses("x5-i", "Add the last four crosses.", whole(BOYS), {})]),
    ...tracked("the line of best fit", [bestFit("x5-ii", "Draw the line of best fit.", BOYS)]),
    ...tracked("an estimate from the line", [readLine("x5-iii", "Estimate the height of a $14$-year-old boy.", BOYS, { x: 14, form: about("height", undefined, "cm") })]),
    ...tracked("where the line can be used", [pickBeat("x5-iv", "Why shouldn't you use your line for Simon?", S => { pic(S); chart(BOYS, { fit: true })(S) }, {
      options: ["Simon is too tall", "He is older than all the boys in the data", "The line isn't accurate"], answer: 1,
      notes: { 0: "We don't know his height. Look for $22$ along the bottom.", 2: "It is good enough for a $14$-year-old. Look for $22$ along the bottom." },
      rightNote: "The oldest boy in the data is $18$. So $22$ is outside the data.", after: 4800,
    })]),
  ], { shorts: {
    "x5-i": "(i) Complete the scatter diagram.\nThe first six points have been plotted for you.", "x5-ii": "(ii) Draw a line of best fit.", "x5-iii": "(iii) Use your line of best fit to estimate the height of a $14$-year-old boy.",
    "x5-iv": "(iv) Simon is $22$ years old.\nExplain why your line of best fit should not be used to estimate his height.",
  } }),
  // s20_12 Q8
  ...inQuestion(X6, [
    qIntro("x6-intro", S => { pic(S); chart(STEPS)(S) }, { say: "Last one. The crosses are all on already.", after: 7 }),
    ...tracked("the type of correlation", [pickBeat("x6-a", "What type of correlation is it?", S => { pic(S); chart(STEPS)(S) }, {
      options: KINDS, answer: 1, notes: { 0: "Look from left to right. Do the crosses go up or down?", 2: "Look from left to right. There is a clear direction." }, after: 2400,
    })]),
    ...tracked("the line of best fit", [bestFit("x6-b", "Draw the line of best fit.", STEPS)]),
    ...tracked("an estimate from the line", [readLine("x6-c", "About how many steps would a person who is $175$ cm tall take?", STEPS, { x: 175, form: about("steps"), whole: "You can't take part of a step. Round it to a whole number." })]),
  ], { shorts: {
    "x6-a": "(a) What type of correlation is shown in the scatter diagram?", "x6-b": "(b) Draw a line of best fit.", "x6-c": "(c) The height of another person is $175$ cm.\nUse your line of best fit to estimate the number of steps they would take to walk $100$ m.",
  } }),
]

// ── the check ────────────────────────────────────────────────────────────

const OLD: Plot = { id: "c1", x: [0, 5], y: [0, 500], xs: 1, ys: 100, xm: 0, ym: 0, xName: "Age (years)", yName: `Price ($${D}$)`, pts: [[0.5, 450], [1, 420], [1.5, 350], [2, 340], [2.5, 260], [3, 250], [4, 170], [4.5, 100]], step: [0.5, 10] }
const SHOE: Plot = { id: "c1l", x: [0, 10], y: [0, 50], xs: 1, ys: 10, xm: 0, ym: 0, xName: "Hours of sun", yName: "Bottles of water sold", pts: [[1, 8], [2, 15], [3, 14], [4, 22], [6, 30], [7, 28], [8, 41], [9, 44]], step: [1, 1] }
const ICE: Plot = { id: "c2", x: [15, 40], y: [0, 100], xs: 5, ys: 10, xm: 1, ym: 5, xName: "Temperature (°C)", yName: "Ice creams sold", heads: ["Temperature\n(°C)", "Ice creams\nsold"], pts: [[18, 25], [20, 35], [22, 30], [25, 50], [28, 55], [35, 90], [30, 70], [33, 75]], given: 6, step: [1, 1], xSay: t => `${t} °C`, ySay: t => `${t} ice creams` }
const TEA: Plot = { id: "c2l", x: [0, 10], y: [0, 60], xs: 1, ys: 10, xm: 0, ym: 5, xName: "Lessons missed", yName: "Mark", pts: [[1, 55], [2, 50], [3, 40], [4, 45], [6, 30], [9, 10], [5, 35], [8, 20]], given: 6, step: [1, 1], xSay: t => `${t} lessons`, ySay: t => `${t} marks` }

const CHECK = checkUp("c", [
  pictured("the type of correlation",
    ["The scatter diagram shows the age and the price of $8$ phones.", pickBeat("c1", "What type of correlation is this?", S => { pic(S); chart(OLD)(S) }, { options: KINDS, answer: 1, notes: { 0: "Look from left to right. Do the crosses go up or down?", 2: "Look from left to right. There is a clear direction." }, after: 2400 })],
    ["The scatter diagram shows the hours of sun and the bottles of water sold on $8$ days.", pickBeat("c1-like", "One more. What type of correlation is this?", S => { pic(S); chart(SHOE)(S) }, { options: KINDS, answer: 0, notes: { 1: "Look from left to right. Do the crosses go up or down?", 2: "Look from left to right. There is a clear direction." }, after: 2400 })]),
  pictured("plotting the crosses",
    ["The table shows the temperature and the number of ice creams sold on $8$ days.", plotCrosses("c2", "Add the last two crosses.", ICE, {})],
    ["The table shows the lessons that $8$ students missed and their marks.", plotCrosses("c2-like", "One more. Add the last two crosses.", TEA, {})]),
  pictured("the line of best fit",
    ["The scatter diagram shows the temperature and the number of ice creams sold on $8$ days.", bestFit("c3", "Draw the line of best fit.", ICE)],
    ["The scatter diagram shows the lessons that $8$ students missed and their marks.", bestFit("c3-like", "One more. Draw the line of best fit.", TEA)]),
  pictured("an estimate from the line",
    ["The temperature on another day is $26$ °C.", readLine("c4", "Use your line to estimate the number of ice creams sold.", ICE, { x: 26, form: about("ice creams"), whole: "You can't sell part of an ice cream. Round it to a whole number." })],
    ["Another student missed $7$ lessons.", readLine("c4-like", "One more. Use the line to estimate their mark.", TEA, { x: 7, form: about("mark") })]),
  pictured("where the line can be used",
    ["The line of best fit is for days between $18$ °C and $35$ °C.", pickBeat("c5", "Which temperature should you not use this line for?", S => { pic(S); chart(ICE, { fit: true })(S) }, { options: ["$21$ °C", "$32$ °C", "$39$ °C"], answer: 2, notes: { 0: "There are crosses on both sides of $21$. It is inside the data.", 1: "There are crosses on both sides of $32$. It is inside the data." }, after: 2600 })],
    ["The line of best fit is for students who missed between $1$ and $9$ lessons.", pickBeat("c5-like", "One more. Which number of lessons should you not use this line for?", S => { pic(S); chart(TEA, { fit: true })(S) }, { options: ["$4$", "$7$", "$15$"], answer: 2, notes: { 0: "There are crosses on both sides of $4$. It is inside the data.", 1: "There are crosses on both sides of $7$. It is inside the data." }, after: 2600 })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a scatter diagram shows how two numbers go together.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Go along the bottom to the first number, then up to the second. Mark it with a cross.",
          "If the crosses go up from left to right, the correlation is positive. If they go down, it is negative.",
          "The line of best fit is one ruled line through the middle of the crosses.",
          "To estimate, read from your line and not from the crosses.",
          "Only use the line where there are crosses. Outside the data, it may not work.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...TWO, ...WHICH, ...LINE, ...USE, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["p-table", "One cross for each student"],
  ["c-up", "Which way do they go?"],
  ["l-way", "The line of best fit"],
  ["u-slide", "Using the line"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
