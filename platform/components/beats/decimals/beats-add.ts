/**
 * Adding and taking away decimals (1.6), the way it is written in the
 * exam. No blocks: the student already knows tenths and hundredths. The
 * second number is carried under the first until the points line up (a
 * note if the ends are lined up instead), a gap is filled with 0, and each
 * column is worked from the right, the digit typed dropping into place.
 * Carrying: the 1 of 12 lifts from the answer row to the top of the next
 * column. Taking away: a column without enough borrows from the digit to
 * its left, which is crossed out and written one less, and a small 1 slides
 * across in front (0 reads 10). Exam questions: w10_11 Q1(a) 35 − 27.3 and
 * w16_12 Q1(a) 9.03 − (4.273 + 2.3).
 */

import { applyParts } from "../chapter"
import { atom, row, op } from "../equation"
import { type Scene, resetBeat, say, later, CARRY_DUR } from "./scene"
import { type Beat, look, watch, numRow } from "./kit"
import { startSum, sumShown } from "./colsum"
import { sumLine, sumBeat, lineBeat } from "./sumkit"

// ── the beats ────────────────────────────────────────────────────────────

const BEATS_LIST: Beat[] = [
  // ── 1. Line up the points ──
  watch("l-q", "Let's work out $0.5 + 0.25$.", S => {
    resetBeat(S)
    startSum(S, "+", "0.5", "0.25", { drag: true, locked: true, zeros: "hide", head: true, type: false })
    S.eqFn = () => sumLine("0.5", "+", "0.25")
    look(S, ["eq"])
  }, 2.2),
  lineBeat("l-drag", "Write it in columns. Drag $0.25$ under $0.5$.", "+", "0.5", "0.25", { head: true }),
  {
    id: "l-zero", say: "$0.5$ has no hundredths. Tap the gap to fill it with a $0$.",
    enter: S => {
      resetBeat(S)
      startSum(S, "+", "0.5", "0.25", { zeros: "tap", head: true, type: false })
      S.eqFn = () => sumLine("0.5", "+", "0.25")
      look(S, ["eq"])
    },
    done: S => S.got.has("zero"),
    advanceAfter: 2600,
  },
  sumBeat("l-add", "Add each column, starting on the right.", "+", "0.5", "0.25", { head: true }),

  // ── 2. Carrying ──
  lineBeat("c-q", "Now let's work out $2.47 + 1.85$. Line them up.", "+", "2.47", "1.85"),
  watch("c-7", "$7 + 5 = 12$. Write the $2$, and carry the $1$.", S => {
    resetBeat(S)
    startSum(S, "+", "2.47", "1.85", { type: false })
    const sm = S.table!.sum!
    sm.at = 2
    S.table!.pulse = ["a:2", "b:2"]
    later(S, 1.6, S2 => {
      const s2 = S2.table?.sum
      if (!s2) return
      S2.table!.pulse = []
      s2.ans[2] = "2"
      s2.carry[1] = 1
      s2.fx = { from: 2, to: 1, t0: S2.time + 0.5, kind: "carry" }
    })
    later(S, 2.3 + CARRY_DUR + 0.3, S2 => { const s2 = S2.table?.sum; if (s2) s2.at = 1 })
    S.eqFn = () => sumLine("2.47", "+", "1.85")
    look(S, ["eq"])
  }, 4.6),
  {
    id: "c-rest", say: "Now finish it. Add the carried $1$ too.",
    enter: S => {
      resetBeat(S)
      startSum(S, "+", "2.47", "1.85")
      const sm = S.table!.sum!
      sm.ans[2] = "2"
      sm.carry[1] = 1
      sm.at = 1
      if (S.input) S.input.typed = "3 4"
      S.eqFn = S2 => sumLine("2.47", "+", "1.85", S2.input?.state === "right" ? "4.32" : undefined)
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 3400,
    walk: [
      { say: "This column is $4 + 8$, and the carried $1$.", show: S => { if (S.table) S.table.pulse = ["a:1", "b:1"] } },
      { say: "It makes $10$ or more, so write the last digit and carry the $1$ again.", show: S => { if (S.table) S.table.pulse = [] } },
    ],
  },
  sumBeat("c-36", "Work out $3.6 + 4.75$.", "+", "3.6", "4.75", { drag: true }),
  watch("c-12pt", "$12$ has its point at the end, so it is $12.00$.", S => {
    resetBeat(S)
    startSum(S, "+", "12", "3.45", { zeros: "later", type: false })
    S.eqFn = () => sumLine("12", "+", "3.45")
    look(S, ["eq"])
  }, 3.0),
  sumBeat("c-12", "Work out $12 + 3.45$.", "+", "12", "3.45", { drag: true }),

  // ── 3. Taking away ──
  sumBeat("t-83", "Let's work out $0.8 - 0.3$. Take away in each column.", "−", "0.8", "0.3"),
  lineBeat("t-527", "Now let's work out $0.5 - 0.27$. Line them up.", "−", "0.5", "0.27"),
  {
    id: "t-borrow", say: "We can't take $7$ from $0$. Tap the $5$ to borrow $1$ from it.",
    enter: S => {
      resetBeat(S)
      startSum(S, "−", "0.5", "0.27", { type: false })
      const sm = S.table!.sum!
      // the column waits, and the 5 breathes; nothing to type yet
      sm.at = 2
      sm.lend = 1
      S.onCellTap = (S2, rowId, k) => {
        const s2 = S2.table?.sum
        if (!s2 || rowId !== "a" || S2.got.has("borrowed")) return
        if (k !== 1) { say(S2, "Tap the $5$, just to the left.", "wrong", 3); return }
        borrowNow(S2, 1)
        S2.got.add("borrowed")
        say(S2, "The $5$ becomes $4$, and the $0$ becomes $10$.", "calm", 600)
      }
      S.eqFn = () => sumLine("0.5", "-", "0.27")
      look(S, ["eq"])
    },
    done: S => S.got.has("borrowed"),
    advanceAfter: 3600,
  },
  {
    id: "t-finish", say: "Now finish it.",
    enter: S => {
      resetBeat(S)
      startSum(S, "−", "0.5", "0.27")
      const sm = S.table!.sum!
      sm.top[1] = 4; sm.top[2] = 10
      sm.swapped[1] = "4"
      sm.got1[2] = "base"
      if (S.input) S.input.typed = "3 2 0"
      S.eqFn = S2 => sumLine("0.5", "-", "0.27", S2.input?.state === "right" ? "0.23" : undefined)
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 3400,
    walk: [
      { say: "The right-hand column is now $10 - 7$.", show: S => { if (S.table) S.table.pulse = ["a:2", "b:2"] } },
      { say: "Then take away in each column, moving left.", show: S => { if (S.table) S.table.pulse = [] } },
    ],
  },
  sumBeat("t-62", "Work out $6.2 - 2.75$.", "−", "6.2", "2.75", { drag: true }),

  // ── 4. Exam questions ──
  sumBeat("w10-q1", "Work out $35 - 27.3$.", "−", "35", "27.3", { drag: true }),
  sumBeat("w16-a", "Work out $9.03 - (4.273 + 2.3)$. Do the bracket first.", "+", "4.273", "2.3", {
    drag: true,
    above: () => row([numRow("p", "9.03"), op("m", "-"), atom("lb", "("), numRow("q", "4.273"), op("pl", "+"), numRow("r", "2.3"), atom("rb", ")")]),
  }),
  sumBeat("w16-b", "Now take $6.573$ away from $9.03$.", "−", "9.03", "6.573", {
    drag: true,
    above: () => row([atom("lb", "("), numRow("q", "4.273"), op("pl", "+"), numRow("r", "2.3"), atom("rb", ")"), op("e0", "="), numRow("s", "6.573")]),
  }),
  {
    id: "end", say: "In summary, we line up the points, fill any gaps with $0$, and work from the right.",
    enter: S => {
      resetBeat(S)
      sumShown(S, "+", "2.47", "1.85")
      S.eqFn = () => sumLine("2.47", "+", "1.85", "4.32")
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

/** Borrow 1 from top digit j for the column to its right: the same as the student's tap in a worked sum. */
function borrowNow(S: Scene, j: number) {
  const sm = S.table?.sum
  if (!sm) return
  sm.top[j] -= 1
  sm.top[j + 1] += 10
  sm.swapped[j] = String(sm.top[j])
  sm.got1[j + 1] = sm.swapped[j + 1] !== undefined ? "above" : "base"
  sm.fx = { from: j, to: j + 1, t0: S.time, kind: "swap" }
  sm.lend = null
  S.touched = "table"
}

const PARTS: [string, string][] = [
  ["l-q", "Line up the points"],
  ["c-q", "Carrying"],
  ["t-83", "Taking away"],
  ["w10-q1", "Exam questions"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = BEATS_LIST
