/**
 * A pair of simultaneous equations done together, one step at a time, for the
 * first exam question of each sort: add the lines or take one away, the number
 * that makes, the letter that's left, then its number put back in to find the
 * other one. Every step is the student's: a choice, or a number typed.
 */

import { type ENode, atom, op, row } from "../equation"
import { type Scene, type Slip, BLUE, PINK, resetBeat } from "./scene"
import { type Beat, ask, boxNode, room, stack } from "./kit"
import { type Eq3, type Two, block, goBeat, goneWell, madeOf } from "./pairs-byhand"
import { held, monoTex, near, numTex } from "./openmath"

const keys = (S: Scene, eq = 4.4) => { resetBeat(S); room(S, true, eq, 3, true) }
const XY: Two = ["x", "y"]
const T = (c: number, l: string) => monoTex({ c, e: { [l]: 1 } })
const typed = (v: number) => numTex(v).replace("-", "−")

export interface PairSteps {
  /** what the lines' pieces are called */
  p: string
  /** the lines as they stand once a letter matches */
  a: Eq3; b: Eq3
  /** the letter that goes: 0 the first, 1 the second */
  w: 0 | 1
  v?: Two
  /** the equation the first answer goes back into, and what to call it */
  back: Eq3; which: "first" | "second"
  /** that equation as it was written, when it isn't ax + by = c: the line with the first answer in it, its box taking the number that makes */
  put?: { ask: string; line: (n: ENode) => ENode; v: number; slips?: Slip[] }
  /** passed over (another way was taken in the beat before) */
  skip?: (S: Scene) => boolean
}

export function pairSteps(o: PairSteps): Beat[] {
  const v = o.v ?? XY, add = goneWell({ ...o, end: "" }), sum = madeOf(o.a, o.b, add), k = (1 - o.w) as 0 | 1
  const L = v[k], U = v[o.w], cL = k ? PINK : BLUE, cU = k ? BLUE : PINK
  const one = sum[2] / sum[k], within = o.back[k] * one, other = (o.back[2] - within) / o.back[o.w]
  const [n0, n1] = [o.a[2], o.b[2]], p = o.p
  /** Notes for wrong numbers, without any that would be right, or said twice. */
  const wrong = (list: Slip[], ans: number) => list.filter((m, i) => !near(Number(m.v.replace("−", "-")), ans) && list.findIndex(n => n.v === m.v) === i)
  const num = { calc: true, neg: true, dec: true }
  const beats: Beat[] = [
    goBeat(`${p}-go`, `How can you get rid of $${U}$?`, { p, a: o.a, b: o.b, v, w: o.w, end: `Only $${L}$ is left.`, blank: true }),
    ask(`${p}-col`, "What does the number side make?", S => { keys(S) }, {
      ...num, answer: sum[2],
      form: S => { const strike = { w: o.w, t: -9 }; return block(p, { id: `${p}a`, e: o.a, strike }, { id: `${p}b`, e: o.b, op: add ? "+" : "-", strike }, v, { id: `${p}g`, e: sum, box: boxNode(S) }) },
      slips: wrong([
        ...(n1 < 0 && !add ? [{ v: typed(n0 + n1), say: `Taking away $${numTex(n1)}$ is the same as adding $${numTex(-n1)}$.` }] : []),
        { v: typed(add ? n0 - n1 : n0 + n1), say: add ? "You're adding the lines, so add these too." : "You're taking a line away, so take this away too." },
        { v: typed(-sum[2]), say: add ? "Check the sign." : "It's the top one take away the bottom one." },
      ], sum[2]),
      walk: [
        { say: `The $${L}$ column makes $${T(sum[k], L)}$.`, show: S => { S.eqLit = [`${p}g${k ? "y" : "x"}`] } },
        { say: `Now ${add ? "add" : "take away"} the numbers. It's $${numTex(n0)} ${add ? "+" : "-"} ${held(numTex(n1))}$.`, show: S => { S.eqLit = [`${p}ak`, `${p}bk`] } },
      ],
    }),
  ]
  // (x = 4 says it already: only 3x = 12 or −x = 3 needs a divide)
  if (!near(sum[k], 1)) beats.push(ask(`${p}-one`, `So what is $${L}$?`, S => { keys(S, 3) }, {
    ...num, answer: one,
    form: (_S, box) => stack(`${p}w`, row([atom(`${p}sl`, T(sum[k], L), { col: cL }), op(`${p}se`, "="), atom(`${p}sk`, numTex(sum[2]))]), row([atom(`${p}fl`, L, { col: cL }), op(`${p}fe`, "="), box])),
    slips: wrong([
      { v: typed(-one), say: sum[2] < 0 && sum[k] < 0 ? "A negative divided by a negative is positive." : "Check the sign." },
      { v: typed(sum[2] - sum[k]), say: `$${T(sum[k], L)}$ means $${numTex(sum[k])}$ times $${L}$, so divide.` },
      ...(near(sum[2], 0) ? [] : [{ v: typed(sum[k] / sum[2]), say: `It's $${numTex(sum[2])}$ divided by $${numTex(sum[k])}$, not the other way round.` }]),
    ], one),
    walk: [{ say: `The $${numTex(sum[k])}$ multiplies $${L}$.`, show: S => { S.eqLit = [`${p}sl`] } }, { say: `So divide $${numTex(sum[2])}$ by it.`, show: S => { S.eqLit = [`${p}sk`] } }],
  }))
  // the first answer put back in: its term becomes one number, the other term stays
  const plain = () => row([atom(`${p}b0`, T(o.back[0], v[0]), { col: BLUE }), op(`${p}bs`, o.back[1] < 0 ? "-" : "+"), atom(`${p}b1`, T(Math.abs(o.back[1]), v[1]), { col: PINK }), op(`${p}be`, "="), atom(`${p}bk`, numTex(o.back[2]))])
  const placed = (n: ENode) => (k === 0
    ? row([n, op(`${p}cs`, o.back[1] < 0 ? "-" : "+"), atom(`${p}cu`, T(Math.abs(o.back[1]), U), { col: cU }), op(`${p}ce`, "="), atom(`${p}ck`, numTex(o.back[2]))])
    : row([atom(`${p}cu`, T(o.back[0], U), { col: cU }), op(`${p}cs`, "+"), n, op(`${p}ce`, "="), atom(`${p}ck`, numTex(o.back[2]))]))
  const line = o.put?.line ?? placed, inside = o.put?.v ?? within
  const lots = !!o.put || Math.abs(o.back[k]) !== 1
  if (lots) beats.push(ask(`${p}-in`, o.put?.ask ?? `Put $${L} = ${numTex(one)}$ into the ${o.which} equation. What does $${T(o.back[k], L)}$ make?`, S => { keys(S, 3) }, {
    ...num, answer: inside,
    form: (_S, box) => (o.put ? line(box) : stack(`${p}i`, plain(), placed(box))),
    slips: wrong([
      ...(o.put?.slips ?? []),
      { v: typed(-inside), say: "Check the sign." },
      { v: typed(o.back[k] + one), say: `$${T(o.back[k], L)}$ means $${numTex(o.back[k])}$ times $${L}$.` },
      { v: typed(one), say: `That's $${L}$. Here there are $${numTex(o.back[k])}$ of them.` },
    ], inside),
    walk: [{ say: `$${L}$ is $${numTex(one)}$ now.`, show: S => { S.eqLit = [`${p}b${k}`] } }, { say: `So work out $${numTex(Math.abs(o.back[k]))} \\times ${held(numTex(one))}$.`, show: S => { S.eqLit = [`${p}ce`] } }],
  }))
  beats.push(ask(`${p}-two`, lots ? `So what is $${U}$?` : `Put $${L} = ${numTex(one)}$ into the ${o.which} equation. What is $${U}$?`, S => { keys(S, 3) }, {
    ...num, answer: other,
    form: (_S, box) => stack(`${p}j`, line(atom(`${p}cn`, k === 1 && !o.put ? held(numTex(inside)) : numTex(inside))), row([atom(`${p}gu`, U, { col: cU }), op(`${p}ge`, "="), box])),
    slips: wrong([
      { v: typed(-other), say: "Check the sign." },
      { v: typed((o.back[2] + within) / o.back[o.w]), say: `The $${numTex(inside)}$ changes sign when it moves across.` },
      { v: typed(o.back[2] - within), say: `That's $${T(o.back[o.w], U)}$. Now divide by $${numTex(o.back[o.w])}$.` },
    ], other),
    walk: [
      { say: `Move the $${numTex(inside)}$ across. It does the opposite.`, show: S => { S.eqLit = [`${p}cn`, `${p}ck`] } },
      ...(Math.abs(o.back[o.w]) === 1 ? [] : [{ say: `Then divide by the number in front of $${U}$.`, show: (S: Scene) => { S.eqLit = [`${p}cu`] } }]),
    ],
  }))
  return o.skip ? beats.map(b => ({ ...b, skip: o.skip })) : beats
}
