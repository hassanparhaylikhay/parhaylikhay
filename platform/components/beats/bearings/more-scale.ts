/**
 * Scale drawings: what the student works out for themselves where the lesson
 * used to say it, and exam questions and the check on the number board, line
 * by line. The lesson's own exam questions, with the ruler on the map, come
 * first.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Beat as NumberBeat } from "../number/kit"
import { mens } from "../number/mens-kit"
import { type CheckQ, type Q, checkUp, led, practise } from "../number/open-kit"
import type { Part } from "../number/openwords"
import type { Work } from "../number/openwork"
import { ownWork, worked } from "../number/pyth-kit"
import type { Scene as MapScene } from "./scene"
import { BEATS } from "./beats-scale"

const noLine = (S: MapScene) => { S.eqFn = null }

export const OWN = rework(BEATS, {
  asks: {
    times: { say: "So how do you get from the map to the real length?", options: ["Multiply by $5$", "Divide by $5$"], no: "Each cm on the map is $5$ km. Is the real number bigger, or smaller?", hide: noLine },
    "path-div": { say: "So how do you get from the real length to the map?", options: ["Divide by $5$", "Multiply by $5$"], no: "$15$ km became $3$ cm. What did you do to the $15$?", hide: noLine },
    "ratio-means": { say: "So how far is $1$ cm on this map, really?", options: ["$50\\,000$ cm", "$50\\,000$ m", "$50\\,000$ km"], no: "A ratio has the same units on both sides.", hide: S => { if (S.along) S.along = { ...S.along, tex: "?" } } },
    "lm-same": { say: "$1$ cm is $2$ km. So is the ratio $1 : 2$?", options: ["No, the units are different", "Yes"], no: "$1 : 2$ says that $1$ cm is really $2$ cm." },
  },
})

const CM = "\\text{ cm}", M = "\\text{ m}", KM = "\\text{ km}"
const num = (v: number) => String(Number(v.toPrecision(10)))
const said = (v: number) => (v >= 10000 ? num(v).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,") : num(v))
const WAY = "multiplying or dividing", KMS = "$1$ km is $1000$ m, and each metre is $100$ cm.", HOW = "how many cm are in a km", ONE = "finding what $1$ cm stands for"
const scale = (W: Work) => mens({ ops: undefined, parts: false, dp: 5, ...W })

const each = (c: number, k: number): Part => ({ say: `$${c}$ cm on the map ${c === 1 ? "is" : "are"} $${k}$ km. What helps first?`, right: "What $1$ cm stands for", wrong: [{ t: "What the map is made of", say: "Go down to one centimetre first." }], yes: `Yes, share the $${k}$ km between the $${c}$ cm.` })
const TO_CM: Part = { say: "A ratio needs the same units on both sides. Which one?", right: "Centimetres", wrong: [{ t: "Kilometres", say: "The map side is in cm already, so change the other one." }], yes: `Yes. ${KMS}` }

/** From a real distance to the map, when `c` cm stand for `k` km. */
const toMap = (c: number, k: number, d: number): Work => {
  const one = k / c, v = d / one
  return scale({
    ways: [
      [{ v: one, unit: KM, name: "what $1$ cm stands for", as: `${k}÷${c}`, start: `${k}÷`, ask: { ...each(c, k), wrong: [{ t: `Multiply $${d}$ by $${k}$`, say: `The map is much smaller. How far is just $1$ cm of it?` }] } }, { v, as: `${d}÷${num(one)}`, start: `${d}÷`, ask: { say: `Each cm stands for $${num(one)}$ km. So how do you get the cm?`, right: `Divide $${d}$ by $${num(one)}$`, wrong: [{ t: `Multiply $${d}$ by $${num(one)}$`, say: `How many lots of $${num(one)}$ km are there in $${d}$ km?` }], yes: `Yes, see how many $${num(one)}$s there are in $${d}$.` } }],
      [{ v: d / k, unit: "", name: `how many lots of $${k}$ km there are`, as: `${d}÷${k}` }, { v, as: `${num(d / k)}×${c}` }],
      [{ v: c / k, unit: CM, name: "the map length of $1$ km", as: `${c}÷${k}` }, { v, as: `${d}×${num(c / k)}` }],
    ],
    unit: CM, end: `Yes, they are $${num(v)}$ cm apart on the map.`,
    slips: [{ v: d * one, say: `The map length is the small one. Divide by the $${num(one)}$ km.`, what: WAY }, { v: d / c, say: `$${c}$ cm stand for $${k}$ km, not for $1$ km.`, what: ONE }, { v: d * c, say: `$${c}$ cm stand for $${k}$ km, not for $1$ km.`, what: ONE }, { v: d * k, say: "The map length is the small one, so don't multiply.", what: WAY }],
  })
}
/** From the map to a real distance. */
const toReal = (k: number, m: number): Work => {
  const v = m * k
  return scale({
    ways: [[{ v, as: `${m}×${k}`, start: `${m}×`, ask: { say: `Each cm stands for $${k}$ km. How do you get the real distance?`, right: `Multiply by $${k}$`, wrong: [{ t: `Divide by $${k}$`, say: "Real life is bigger than the map." }], yes: `Yes, every one of the $${m}$ cm is $${k}$ km.` } }]],
    unit: KM, end: `Yes, the real distance is $${num(v)}$ km.`, slips: [{ v: m / k, say: "Real life is bigger than the map, so multiply.", what: WAY }, { v: m + k, say: `Each cm stands for $${k}$ km, so multiply.`, what: WAY }],
  })
}
/** The scale as 1 : n, when `c` cm stand for `k` km. */
const asRatio = (c: number, k: number): Work => {
  const one = k / c, n = one * 100000
  return scale({
    ways: [
      [{ v: one, unit: KM, name: "what $1$ cm stands for", as: `${k}÷${c}`, start: `${k}÷`, ask: each(c, k) }, { v: one * 1000, unit: M, name: "that in metres", as: `${num(one)}×1000`, start: `${num(one)}×`, ask: TO_CM }, { v: n, as: `${num(one * 1000)}×100`, start: `${num(one * 1000)}×`, ask: { say: "Now it's in metres. How many cm are in each metre?", right: "$100$", wrong: [{ t: "$1000$", say: "That's the mm in a metre." }], yes: "Yes, so multiply by $100$." } }],
      [{ v: k * 1000, unit: M, name: `$${k}$ km in metres`, as: `${k}×1000` }, { v: k * 100000, unit: CM, name: `$${k}$ km in cm`, as: `${num(k * 1000)}×100` }, { v: n, as: `${num(k * 100000)}÷${c}` }],
      [{ v: one, unit: KM, name: "what $1$ cm stands for", as: `${k}÷${c}` }, { v: n, as: `${num(one)}×100000` }],
    ],
    tag: "n", unit: "", bare: true, end: `Yes, the scale is $1 : ${said(n)}$.`,
    slips: [{ v: c / k, say: `Share the $${k}$ km between the $${c}$ cm, not the other way round.`, what: ONE }, { v: n / 10, say: KMS, what: HOW }, { v: n * 10, say: KMS, what: HOW }, { v: k * 10000, say: KMS, what: HOW }],
  })
}
/** A distance on a map with its scale given as 1 : n, in km. */
const fromRatio = (n: number, m: number, name = "the actual distance"): Work => {
  const v = (m * n) / 100000
  return scale({
    ways: [
      [{ v: m * n, unit: CM, name: "the real distance in cm", as: `${m}×${n}`, start: `${m}×`, ask: { say: `What does $1 : ${said(n)}$ tell you about each cm?`, right: `It's really $${said(n)}$ cm`, wrong: [{ t: `It's really $${said(n)}$ km`, say: "A ratio has the same units on both sides." }], yes: `Yes, so multiply the $${m}$ cm by that.` } }, { v: (m * n) / 100, unit: M, name: "the real distance in metres", as: `${num(m * n)}÷100`, start: `${num(m * n)}÷`, ask: { say: "That's in cm, and the answer is in km. What comes first?", right: "Change the cm to metres", wrong: [{ t: "Change the cm to mm", say: "Those are even smaller. You're going up to km." }], yes: "Yes, $100$ cm make $1$ m, so divide by $100$." } }, { v, as: `${num((m * n) / 100)}÷1000`, start: `${num((m * n) / 100)}÷`, ask: { say: "Now from metres to km. What do you do?", right: "Divide by $1000$", wrong: [{ t: "Multiply by $1000$", say: "Km are bigger, so there are fewer of them." }], yes: "Yes, $1000$ m make $1$ km." } }],
      [{ v: m * n, unit: CM, name: "the real distance in cm", as: `${m}×${n}` }, { v, as: `${num(m * n)}÷100000` }],
      [{ v: n / 100, unit: M, name: "what $1$ cm stands for, in metres", as: `${n}÷100` }, { v: n / 100000, unit: KM, name: "what $1$ cm stands for", as: `${num(n / 100)}÷1000` }, { v, as: `${num(n / 100000)}×${m}` }],
    ],
    unit: KM, end: `Yes, ${name} is $${num(v)}$ km.`,
    slips: [{ v: v * 10, say: KMS, what: HOW }, { v: v / 10, say: KMS, what: HOW }, { v: v * 100, say: KMS, what: HOW }, { v: n / m, say: "Real life is bigger than the map, so multiply.", what: WAY }],
  })
}
/** The model is smaller: from metres to its cm. */
const model = (k: number, h: number, name: string): Work => {
  const v = (h * 100) / k
  return scale({
    ways: [[{ v: h * 100, unit: CM, name: "the real height in cm", as: `${h}×100`, start: `${h}×`, ask: { say: "The answer is in centimetres. What do you change first?", right: `The $${h}$ metres`, wrong: [{ t: `The $${k}$`, say: `That only says how many times smaller the model is.` }], yes: "Yes. There are $100$ cm in a metre." } }, { v, as: `${num(h * 100)}÷${k}`, start: `${num(h * 100)}÷`, ask: { say: `The model is $\\frac{1}{${k}}$ of the real size. So what do you do?`, right: `Divide by $${k}$`, wrong: [{ t: `Multiply by $${k}$`, say: "That makes it bigger. A model is smaller." }], yes: "Yes, the model is smaller." } }], [{ v: h / k, unit: M, name: "the model's height in metres", as: `${h}÷${k}` }, { v, as: `${num(h / k)}×100` }]],
    unit: CM, end: `Yes, ${name} is $${num(v)}$ cm.`, slips: [{ v: h * 100 * k, say: "That's bigger than the real one. A model is smaller, so divide.", what: WAY }, { v: h * k, say: "A model is smaller than the real one, so divide.", what: WAY }, { v: (h * 1000) / k, say: "There are $100$ cm in a metre.", what: "how many cm are in a metre" }, { v: (h * 10) / k, say: "There are $100$ cm in a metre.", what: "how many cm are in a metre" }],
  })
}

// ── exam questions ───────────────────────────────────────────────────────

/** 2016 June, Paper 11, question 12, parts (a) and (c). */
const TOWERS = worked("ex-towers", "This one is yours.", "A map is drawn to a scale of $2$ cm to $5$ km. (a) Two towers are $9$ km apart. Calculate the distance between them on the map.", toMap(2, 5, 9))
const TOWERS2 = worked("ex-towers-2", "Now one like it.", "A map is drawn to a scale of $2$ cm to $3$ km. Two farms are $10.5$ km apart. Calculate the distance between them on the map.", toMap(2, 3, 10.5))
const RATIO = worked("ex-ratio", "", "A map is drawn to a scale of $2$ cm to $5$ km. (c) Express the scale of the map in the form $1 : n$.", asRatio(2, 5))
const RATIO2 = worked("ex-ratio-2", "", "A map is drawn to a scale of $2$ cm to $3$ km. Express the scale of the map in the form $1 : n$.", asRatio(2, 3))
/** 2010 June, Paper 12, question 10(b). */
const VILLAGES = worked("ex-villages", "", "The scale of a map is $1 : 25\\,000$. The distance between two villages is $10$ cm on the map. Find the actual distance, in kilometres, between the villages.", fromRatio(25000, 10))
const VILLAGES2 = worked("ex-villages-2", "", "The scale of a map is $1 : 40\\,000$. The distance between two schools is $8$ cm on the map. Find the actual distance, in kilometres, between the schools.", fromRatio(40000, 8))
/** 2013 June, Paper 11, question 7. */
const lake = (id: string, say: string, c: number, k: number, it = "a lake"): Q => worked(id, say, `On a map the length of ${it} is $${c}$ centimetres. The actual length of the ${it.slice(2)} is $${k}$ kilometres. Write the scale of the map as a ratio in the form $1 : n$.`, asRatio(c, k))
/** 2013 November, Paper 11, question 11(a). */
const CAR = worked("ex-car", "Now a model, with its scale as a fraction.", "A model of a car is made to a scale of $\\frac{1}{40}$. (a) The height of the actual car is $1.5$ m. Find the height, in centimetres, of the model.", model(40, 1.5, "the height of the model"))
const CAR2 = worked("ex-car-2", "Now one like it.", "A model of a bus is made to a scale of $\\frac{1}{50}$. The height of the actual bus is $3.2$ m. Find the height, in centimetres, of the model.", model(50, 3.2, "the height of the model"))

// ── the check ────────────────────────────────────────────────────────────

const real = (id: string, k: number, m: number) => ownWork(id, `A map has a scale of $1$ cm to $${k}$ km. Two towns are $${m}$ cm apart on the map. Work out the real distance between them.`, toReal(k, m))
const map1 = (id: string, k: number, d: number) => ownWork(id, `A map has a scale of $1$ cm to $${k}$ km. Two ports are really $${d}$ km apart. Work out how far apart they are on the map.`, scale({
  ways: [[{ v: d / k, as: `${d}÷${k}`, start: `${d}÷`, ask: { say: `Each $${k}$ km becomes $1$ cm. So what do you do?`, right: `Divide by $${k}$`, wrong: [{ t: `Multiply by $${k}$`, say: "The map is smaller than real life." }], yes: `Yes, see how many $${k}$s there are in $${d}$.` } }]],
  unit: CM, end: `Yes, they are $${num(d / k)}$ cm apart on the map.`, slips: [{ v: d * k, say: "The map is smaller than real life, so divide.", what: WAY }, { v: k / d, say: `See how many lots of $${k}$ km there are in $${d}$ km.`, what: WAY }],
}))
const map2 = (id: string, c: number, k: number, d: number) => ownWork(id, `A map has a scale of $${c}$ cm to $${k}$ km. Two hills are really $${d}$ km apart. Work out how far apart they are on the map.`, toMap(c, k, d))
const far = (id: string, n: number, m: number) => ownWork(id, `A map has a scale of $1 : ${said(n)}$. A path is $${m}$ cm long on the map. Work out its real length in km.`, fromRatio(n, m, "the real length"))
const find = (id: string, c: number, k: number) => ownWork(id, `A road is $${c}$ cm long on a map. It is really $${k}$ km long. Work out the scale of the map in the form $1 : n$.`, asRatio(c, k))
const CHECK: CheckQ[] = [
  { ...real("c-real", 4, 6.5), what: "From the map to real life", like: real("c-real-2", 3, 7.2) },
  { ...map1("c-map", 4, 18), what: "From real life to the map", like: map1("c-map-2", 5, 32) },
  { ...far("c-far", 50000, 7), what: "Using a scale like $1 : 50\\,000$", like: far("c-far-2", 20000, 6) },
  { ...find("c-find", 5, 2), what: "Writing a scale as $1 : n$", like: find("c-find-2", 4, 6) },
  { ...map2("c-two", 2, 7, 21), what: "A scale that isn't for $1$ cm", like: map2("c-two-2", 4, 5, 15) },
]

export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [
    ...practise(TOWERS, TOWERS2),
    ...led(RATIO, RATIO2, "Now part (c). We'll do this one together."),
    ...led(VILLAGES, VILLAGES2),
    ...practise(lake("ex-lake", "Now this one.", 4.5, 2.7), lake("ex-lake-2", "Now one like it.", 3.5, 2.8, "a wood")),
    ...practise(CAR, CAR2),
  ]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
