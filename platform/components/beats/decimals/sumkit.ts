/**
 * Beat makers for written column sums (colsum.ts), shared by the adding
 * and multiplying lessons: carry the second number into place, then work
 * the sum a column at a time, with a Show me how that lines it up, starts
 * on the right and says what to do with a carry or a borrow.
 */

import { row, op, type ENode } from "../equation"
import { resetBeat } from "./scene"
import { type Beat, type Walk, look, numRow, stack } from "./kit"
import { startSum, lineUp, placesIn, sumText, type SumOpts } from "./colsum"

/** A sum written across in the working: the question, and its answer once it is found. */
export const sumLine = (a: string, opTex: string, b: string, ans?: string): ENode =>
  row([numRow("x", a), op("o", opTex), numRow("y", b), ...(ans ? [op("eq", "="), numRow("z", ans)] : [])])
export const opTexOf = (opk: "+" | "−") => (opk === "+" ? "+" : "-")
export const answerOf = (opk: "+" | "−", a: string, b: string) => sumText(opk, a, b, Math.max(placesIn(a), placesIn(b)))

/**
 * The usual Show me how for a written sum: the points lined up and the gaps
 * filled, start on the right, then what to do when a column makes 10 or
 * more (or has too little). It never writes a digit of the answer.
 */
export function sumWalk(opk: "+" | "−", a: string, b: string, o: SumOpts): Walk {
  const p = Math.max(placesIn(a), placesIn(b))
  const steps: Walk = [
    {
      say: Math.abs(placesIn(a) - placesIn(b)) === 1 ? "Line up the points, and fill the gap with $0$." : placesIn(a) !== placesIn(b) ? "Line up the points, and fill the gaps with zeros." : "Line up the points, one under the other.",
      show: S => {
        lineUp(S, o, true)
        const sm = S.table?.sum
        if (sm) { sm.zeroT = null; S.table!.pulse = ["pt", ...sm.zeros] }
      },
    },
    { say: "Start with the column on the right.", show: S => { const sm = S.table?.sum; if (sm) { sm.at = p; S.table!.pulse = [`a:${p}`, `b:${p}`] } } },
  ]
  // the first column that carries, or that has too little
  const top = Object.fromEntries(Object.entries(startDigits(a, p)).map(([k, v]) => [Number(k), v]))
  const bot = Object.fromEntries(Object.entries(startDigits(b, p)).map(([k, v]) => [Number(k), v]))
  let carry = 0, first: number | null = null
  for (let k = p; k >= -3 && first === null; k--) {
    const t = top[k] ?? 0, d = bot[k] ?? 0
    if (opk === "+") { if (t + d + carry >= 10) first = k; carry = t + d + carry >= 10 ? 1 : 0 } else if (t < d) first = k
  }
  if (first !== null) {
    const k = first
    if (opk === "+") steps.push({ say: "When a column makes $10$ or more, write the last digit and carry the $1$ to the next column.", show: S => { if (S.table) S.table.pulse = [`a:${k}`, `b:${k}`] } })
    else steps.push({ say: "When the top digit is too small, borrow $1$ from the digit to its left.", show: S => { const sm = S.table?.sum; if (sm) { S.table!.pulse = [`a:${k}`, `b:${k}`]; let j = k - 1; while ((sm.top[j] ?? 0) === 0 && j > -4) j--; sm.lend = j } } })
  } else steps.push({ say: opk === "+" ? "Add each column, then move one column left." : "Take away in each column, then move one column left.", show: S => { if (S.table) S.table.pulse = [] } })
  return steps
}
const startDigits = (s: string, p: number): Record<number, number> => {
  const [w, f = ""] = s.split(".")
  const out: Record<number, number> = {}
  for (let i = 0; i < w.length; i++) out[-(w.length - 1 - i)] = Number(w[i])
  const ff = f.padEnd(p, "0")
  for (let i = 0; i < ff.length; i++) out[i + 1] = Number(ff[i])
  return out
}

/**
 * A written sum to work out. With `drag` the second number waits to be
 * carried under the first (the gaps get zeros once it is in place, then
 * the typing starts).
 */
export function sumBeat(id: string, text: string, opk: "+" | "−", a: string, b: string, o: { drag?: boolean; head?: boolean; above?: () => ENode; walk?: Walk } = {}): Beat {
  const so: SumOpts = { drag: o.drag, zeros: o.drag ? "later" : "show", head: o.head, type: o.drag ? "after" : true }
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      startSum(S, opk, a, b, so)
      S.eqFn = S2 => {
        const line = sumLine(a, opTexOf(opk), b, S2.input?.state === "right" ? answerOf(opk, a, b) : undefined)
        return o.above ? stack("ab", o.above(), line) : line
      }
      look(S, o.drag ? ["eq"] : ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 3400,
    walk: o.walk ?? sumWalk(opk, a, b, so),
  }
}

/** Carry the second number under the first, and nothing more in this beat. */
export function lineBeat(id: string, text: string, opk: "+" | "−", a: string, b: string, o: { head?: boolean } = {}): Beat {
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      startSum(S, opk, a, b, { drag: true, zeros: "hide", head: o.head, type: false })
      S.eqFn = () => sumLine(a, opTexOf(opk), b)
      look(S, ["eq"])
    },
    done: S => S.got.has("lined"),
    advanceAfter: 2800,
  }
}

