/**
 * Units of measure: what the student works out for themselves where the
 * lesson used to say it, and exam questions and the check on the number
 * board, line by line.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { GeoSpec } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { CM2, M2, mens } from "../number/mens-kit"
import { type CheckQ, checkUp, led, practise } from "../number/open-kit"
import type { Work } from "../number/openwork"
import { ownWork, worked } from "../number/pyth-kit"
import { BLUE } from "../number/scene"
import { CM3 } from "../number/solid-kit"
import { BEATS } from "./beats-units"
import type { Scene } from "./scene"

/** (nothing on the ladder is lit until it is answered) */
const unlit = (S: Scene) => { if (S.ladder) S.ladder = { ...S.ladder, lit: undefined } }
const still = (S: Scene) => { S.acts = []; S.timers = []; S.eqFn = null }

export const OWN = rework(BEATS, {
  asks: {
    down: { say: "$1$ m is $100$ cm. How do you change metres to cm?", options: ["Multiply by $100$", "Divide by $100$"], no: "Every metre makes $100$ cm. Is the number bigger or smaller?", yes: "Going down to a smaller unit, we *multiply*.", hide: unlit },
    up: { say: "Now go back up, from mm to cm. What do you do?", options: ["Divide by $10$", "Multiply by $10$"], no: "It takes $10$ mm to make one cm. Are there more cm, or fewer?", yes: "Going up to a bigger unit, we *divide*.", hide: unlit },
    m2: { say: "This is a square metre. How many cm$^2$ fit inside it?", options: ["$10\\,000$", "$100$", "$1000$"], no: "Each row has $100$. How many rows are there?", yes: "It's $100$ rows of $100$, so $10\\,000$ cm$^2$.", hide: still, after: 6800 },
    thousand: { say: "This cube is $10$ cm each way. How many $1$ cm cubes fill it?", options: ["$1000$", "$100$", "$30$"], no: "One layer is $10$ by $10$. How many layers are there?", yes: "It's $10 \\times 10 \\times 10$, so it holds $1000$ of them.", hide: still, after: 7800 },
    m3: { say: "A cubic metre is $100$ cm each way. How many litre cubes fill it?", options: ["$1000$", "$100$", "$10$"], no: "Ten of them fit along each edge. So how many in all?", yes: "$10 \\times 10 \\times 10$ again. It holds $1000$ litres.", hide: still, after: 7800 },
  },
})

// ── exam questions ───────────────────────────────────────────────────────

const MM2 = "\\text{ mm}^2", KG = "\\text{ kg}", G = "\\text{ g}", M = "\\text{ m}", ML = "\\text{ ml}", L = "\\text{ litres}"
const WAY = "multiplying or dividing", MANY = "how many fit in one"
const num = (v: number) => String(Number(v.toPrecision(10)))
const said = (v: number) => (v >= 10000 ? num(v).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,") : num(v))

/** One conversion: `by` is what one of the bigger unit holds, `down` to the smaller unit. `wrong`: the numbers it is mixed up with, and what is said. */
const convert = (v: number, by: number, down: boolean, unit: string, names: [from: string, to: string], fact: string, wrong: number[]): Work => {
  const at = (k: number) => (down ? v * k : v / k), all = at(by), o = down ? "×" : "÷", Name = names[1][0].toUpperCase() + names[1].slice(1)
  return mens({
    ways: [[{ v: all, as: `${v}${o}${by}`, start: `${v}${o}`, ask: { say: `${Name} ${down ? "are smaller" : "are bigger"} than ${names[0]}. So what do you do?`, right: down ? "Multiply" : "Divide", wrong: [{ t: down ? "Divide" : "Multiply", say: down ? "It takes more of a smaller unit, so the number gets bigger." : "It takes fewer of a bigger unit, so the number gets smaller." }], yes: `Yes. ${fact}` } }]],
    ops: undefined, parts: false, unit, dp: 4, end: `Yes, it's $${said(all)}${unit}$.`,
    slips: [{ v: down ? v / by : v * by, say: down ? `${Name} are smaller, so there are more of them. Multiply.` : `${Name} are bigger, so there are fewer of them. Divide.`, what: WAY }, ...wrong.flatMap(k => [{ v: at(k), say: fact, what: MANY }, { v: down ? v / k : v * k, say: fact, what: MANY }])],
  })
}
const SQ = "A cm$^2$ is $10$ by $10$ mm, which is $100$ mm$^2$."
const KM = worked("ex-km", "This one is yours.", "Write $0.06$ km in metres.", convert(0.06, 1000, true, M, ["km", "metres"], "There are $1000$ m in a km.", [100, 10]))
const KM2 = worked("ex-km-2", "Now one like it.", "Write $0.45$ km in metres.", convert(0.45, 1000, true, M, ["km", "metres"], "There are $1000$ m in a km.", [100, 10]))
const SQUARE = worked("ex-sq", "Now one with areas.", "Convert $41.6$ cm$^2$ to mm$^2$.", convert(41.6, 100, true, MM2, ["cm$^2$", "mm$^2$"], SQ, [10, 1000]))
const SQUARE2 = worked("ex-sq-2", "Now one like it.", "Convert $7.25$ cm$^2$ to mm$^2$.", convert(7.25, 100, true, MM2, ["cm$^2$", "mm$^2$"], SQ, [10, 1000]))

/** 2022 June, Paper 12, question 7: a triangle cut from a rectangle, one in cm² and the other in mm². */
const shaded = (A: number, t: number): Work => {
  const T = t / 100, all = A - T
  return mens({
    ways: [[
      { v: T, name: "the triangle in cm$^2$", as: `${t}÷100`, start: `${t}÷`, ask: { say: "One area is in cm$^2$, the other in mm$^2$. What comes first?", right: "Put both in the same unit", wrong: [{ t: `Take $${t}$ from $${A}$`, say: `$${t}$ mm$^2$ is a small area. It isn't $${t}$ cm$^2$.` }], yes: "Yes. $100$ mm$^2$ make one cm$^2$, so divide by $100$." } },
      { v: all, as: `${A}−${num(T)}`, start: `${A}−`, ask: { say: "The triangle isn't shaded. What do you do with its area?", right: "Take it from the rectangle", wrong: [{ t: "Add it to the rectangle", say: "The shaded part is smaller than the rectangle." }], yes: "Yes, take it away." } },
    ], [{ v: A * 100, unit: MM2, name: "the rectangle in mm$^2$", as: `${A}×100` }, { v: A * 100 - t, unit: MM2, name: "the shaded part in mm$^2$", as: `${A * 100}−${t}` }, { v: all, as: `${A * 100 - t}÷100` }]],
    ops: undefined, parts: false, unit: CM2, dp: 4, end: `Yes, the shaded area is $${num(all)}$ cm$^2$.`,
    slips: [{ v: t / 10, say: SQ, what: MANY }, { v: A - t / 10, say: SQ, what: MANY }, { v: t / 1000, say: SQ, what: MANY }, { v: A - t / 1000, say: SQ, what: MANY }, { v: A * 10, say: SQ, what: MANY }, { v: t * 100, say: "Cm$^2$ are bigger, so there are fewer of them. Divide.", what: WAY }, { v: A + T, say: "The triangle isn't shaded, so take it away.", what: "adding or taking away" }, { v: A + t, say: "They aren't in the same unit yet.", what: "the units" }],
  })
}
const shadeFig = (): GeoSpec => ({
  at: { a: [0, 0], b: [5, 0], c: [5, 2.1], d: [0, 2.1], p: [0, 0.84], q: [1.8, 0] }, names: {},
  segs: [{ a: "a", b: "b" }, { a: "b", b: "c" }, { a: "c", b: "d" }, { a: "d", b: "a" }, { a: "p", b: "q" }],
  fills: [{ id: "part", pts: ["q", "b", "c", "d", "p"], col: BLUE, op: 0.2 }],
})
const SHADE = worked("ex-shade", "", "The area of the rectangle is $9$ cm$^2$. The area of the triangle is $85$ mm$^2$. Calculate the shaded area. Give your answer in cm$^2$.", shaded(9, 85), shadeFig())
const SHADE2 = worked("ex-shade-2", "Now one like it.", "The area of the rectangle is $14$ cm$^2$. The area of the triangle is $260$ mm$^2$. Calculate the shaded area. Give your answer in cm$^2$.", shaded(14, 260), shadeFig())

/** 2013 June, Paper 11, question 3(a): kilograms take away grams. */
const fruit = (k: number, g: number, bag = "bag", inside = "fruit"): Work => {
  const b = g / 1000, all = k - b, KGS = "There are $1000$ g in a kg."
  return mens({
    ways: [[
      { v: b, name: `the ${bag} in kg`, as: `${g}÷1000`, start: `${g}÷`, ask: { say: "The answer is in kilograms. What do you change first?", right: `The $${g}$ grams`, wrong: [{ t: "Nothing, just subtract", say: "One is in kg and the other in g. Make them the same." }], yes: `Yes. ${KGS}` } },
      { v: all, as: `${k}−${num(b)}`, start: `${k}−`, ask: { say: `Now both are in kg. How do you get the ${inside} alone?`, right: `Take away the empty ${bag}`, wrong: [{ t: `Add the empty ${bag}`, say: `The $${k}$ kg has the ${bag} in it already.` }], yes: `Yes, take the ${bag} off.` } },
    ], [{ v: k * 1000, unit: G, name: "all of it in grams", as: `${k}×1000` }, { v: k * 1000 - g, unit: G, name: `the ${inside} in grams`, as: `${num(k * 1000)}−${g}` }, { v: all, as: `${num(k * 1000 - g)}÷1000` }]],
    ops: undefined, parts: false, unit: KG, dp: 4, end: `Yes, the mass of the ${inside} is $${num(all)}$ kg.`,
    slips: [{ v: g / 100, say: KGS, what: MANY }, { v: k - g / 100, say: KGS, what: MANY }, { v: g / 10, say: KGS, what: MANY }, { v: k + b, say: `The ${bag} is in there too, so take it away.`, what: "adding or taking away" }, { v: g * 1000, say: "Kilograms are bigger, so there are fewer of them. Divide.", what: WAY }],
  })
}
const FRUIT = worked("ex-fruit", "Now one with masses.", "A bag containing fruit has mass $3.813$ kilograms. When the bag is empty its mass is $257$ grams. (a) Find, in kilograms, the mass of the fruit.", fruit(3.813, 257))
const FRUIT2 = worked("ex-fruit-2", "Now one like it.", "A box of books has a mass of $6.45$ kilograms. When it is empty its mass is $380$ grams. Find, in kilograms, the mass of the books.", fruit(6.45, 380, "box", "books"))

/** 2019 June, Paper 11, question 5(b): how many glasses, from litres and millilitres. */
const glasses = (l: number, m: number, one = "glass", many = "glasses", juice = "juice"): Work => {
  const ml = l * 1000, all = ml / m, LT = "There are $1000$ ml in a litre."
  return mens({
    ways: [[
      { v: ml, unit: ML, name: `the ${juice} in ml`, as: `${l}×1000`, start: `${l}×`, ask: { say: `The bottle is in litres, not ml. What comes first?`, right: "Change the litres to ml", wrong: [{ t: `Divide $${l}$ by $${m}$`, say: "They aren't in the same unit yet." }], yes: `Yes. ${LT}` } },
      { v: all, unit: "", as: `${ml}÷${m}`, start: `${ml}÷`, ask: { say: `Each ${one} is $${m}$ ml. How do you count them?`, right: `Divide by $${m}$`, wrong: [{ t: `Multiply by $${m}$`, say: `How many lots of $${m}$ are there in $${ml}$?` }], yes: `Yes, see how many $${m}$s there are.` } },
    ], [{ v: m / 1000, unit: L, name: `one ${one} in litres`, as: `${m}÷1000` }, { v: all, unit: "", as: `${l}÷${m / 1000}` }]],
    also: [{ v: 1000 / m, unit: "", name: `${many} from one litre` }], ops: undefined, parts: false, unit: "", dp: 4, bare: true, end: `Yes, that makes $${all}$ ${many}.`,
    slips: [{ v: l * 100, say: LT, what: MANY }, { v: (l * 100) / m, say: LT, what: MANY }, { v: l / m, say: "Change the litres to ml first.", what: "the units" }, { v: l * m, say: `Change the litres to ml, then see how many ${many} it fills.`, what: "the units" }, { v: ml * m, say: `Divide, to see how many lots of $${m}$ there are.`, what: WAY }],
  })
}
const GLASS = worked("ex-glass", "Now one with litres.", "A glass of drink is made by adding water to $20$ millilitres of orange juice. (b) Tariq has a bottle containing $2$ litres of orange juice. He uses all of the orange juice to make glasses of this drink. Work out the number of glasses that he makes.", glasses(2, 20))
const GLASS2 = worked("ex-glass-2", "Now one like it.", "A spoon holds $15$ millilitres of medicine. A bottle holds $0.6$ litres. Work out the number of spoonfuls in the bottle.", glasses(0.6, 15, "spoonful", "spoonfuls", "medicine"))

// ── the check ────────────────────────────────────────────────────────────

const LEN = "There are $1000$ m in a km.", MASS = "There are $1000$ g in a kg.", SQM = "A square metre is $100$ by $100$ cm, which is $10\\,000$ cm$^2$.", CUBE = "A litre is $1000$ cm$^3$.", CUBIC = "A cubic metre holds $1000$ litres."
const CHECK: CheckQ[] = [
  { ...ownWork("c-len", "Convert $3.4$ km to metres.", convert(3.4, 1000, true, M, ["km", "metres"], LEN, [100, 10])), what: "Converting a length", like: ownWork("c-len-2", "Convert $0.72$ km to metres.", convert(0.72, 1000, true, M, ["km", "metres"], LEN, [100, 10])) },
  { ...ownWork("c-mass", "Convert $850$ g to kilograms.", convert(850, 1000, false, KG, ["grams", "kilograms"], MASS, [100, 10])), what: "Converting a mass", like: ownWork("c-mass-2", "Convert $2300$ g to kilograms.", convert(2300, 1000, false, KG, ["grams", "kilograms"], MASS, [100, 10])) },
  { ...ownWork("c-area", "Convert $52\\,000$ cm$^2$ to m$^2$.", convert(52000, 10000, false, M2, ["cm$^2$", "m$^2$"], SQM, [100, 1000])), what: "Converting an area", like: ownWork("c-area-2", "Convert $8.3$ m$^2$ to cm$^2$.", convert(8.3, 10000, true, CM2, ["m$^2$", "cm$^2$"], SQM, [100, 1000])) },
  { ...ownWork("c-cap", "Convert $0.75$ litres to cm$^3$.", convert(0.75, 1000, true, CM3, ["litres", "cm$^3$"], CUBE, [100, 10])), what: "Litres and cm³", like: ownWork("c-cap-2", "Convert $620$ cm$^3$ to litres.", convert(620, 1000, false, L, ["cm$^3$", "litres"], CUBE, [100, 10])) },
  { ...ownWork("c-tank", "A tank holds $2.4$ m$^3$ of water. How many litres is that?", convert(2.4, 1000, true, L, ["m$^3$", "litres"], CUBIC, [100, 10])), what: "Litres and m³", like: ownWork("c-tank-2", "A pool holds $36\\,000$ litres of water. How many m$^3$ is that?", convert(36000, 1000, false, "\\text{ m}^3", ["litres", "m$^3$"], CUBIC, [100, 10])) },
]
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [...practise(KM, KM2), ...practise(SQUARE, SQUARE2), ...led(SHADE, SHADE2, "This one takes two steps. We'll do it together."), ...practise(FRUIT, FRUIT2), ...practise(GLASS, GLASS2)]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
