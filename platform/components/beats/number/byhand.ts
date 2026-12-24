/**
 * Things a student does with their hands before anything is written on paper.
 * What is said follows what they do; the way there is theirs.
 */

import { type ENode, atom, eqSlow, op, row } from "../equation"
import { type ATile, type Scene, PINK, YELLOW, atiles, later, resetBeat } from "./scene"
import { type Beat, look, room, stack } from "./kit"
import { speak } from "./openboard"

const X = "\\textcolor{#00abfa}{x}"

/**
 * A balance: bars for x and blocks for 1. A tap takes one off its pan. The
 * heavier side goes down, the equation says ≠ until the pans are level again,
 * and it is done when one x is alone and level. The x bars weigh what they are
 * worth, so taking one off can be made up for with blocks.
 */
export function balanceBeat(id: string, text: string, o: {
  /** x bars and blocks on the left pan, blocks on the right one */
  x: number; l: number; r: number
  /** what one x is worth */
  val: number
  /** once one x is alone */
  end: string
  /** once only x bars are left on the left pan, and there is more than one */
  bars?: string
  /** a y bar on the left pan as well: what it is worth, and another equation that is known, shown under the balance's own */
  y?: { val: number; known: () => ENode; hint: string }
}): Beat {
  type Kind = "x" | "y" | "l" | "r"
  const run = (k: Kind, n: number) => Array.from({ length: n }, (_, i): Omit<ATile, "t0"> => ({ id: `${k}${i}`, k: k === "x" || k === "y" ? k : "1", side: k === "r" ? "R" : "L" }))
  const all = [...run("x", o.x), ...run("y", o.y ? 1 : 0), ...run("l", o.l), ...run("r", o.r)]
  // the room each pan needs at the start: an x bar is 3.6 units long, a y bar 2.4 and a block 1, with 0.32 between them
  const fit = { L: o.x * 3.92 + (o.y ? 2.72 : 0) + o.l * 1.32 - 0.32, R: o.r * 1.32 - 0.32 }
  let off = new Map<string, number>(), touched = 0, levelled = false
  const left = (k: Kind) => all.filter(t => t.id[0] === k && !off.has(t.id))
  /** how much heavier the right side is */
  const heavier = () => left("r").length - left("x").length * o.val - left("y").length * (o.y?.val ?? 0) - left("l").length
  /** what a good next tap is */
  const next = (): string[] => {
    const d = heavier(), last = (k: Kind) => left(k).slice(-1).map(t => t.id)
    return d > 0 ? last("r") : left("l").length ? last("l") : left("y").length ? last("y") : last("x")
  }
  const draw = (S: Scene, lit: string[] = []) => {
    const d = heavier(), even = S.got.has("alone")
    const T = atiles(S, all.filter(t => !(S.time - (off.get(t.id) ?? Infinity) > 0.95)).map(t => ({ ...t, off: off.get(t.id), lit: lit.includes(t.id) })), { balance: { tilt: d ? Math.sign(d) * Math.min(1, 0.4 + 0.15 * Math.abs(d)) : 0, fit } })
    T.tap = !even
    T.want = even ? [] : next()
  }
  const line = () => {
    const x = left("x").length, y = left("y").length, l = left("l").length, even = heavier() === 0
    return `${x === 1 ? "" : x}x${y ? " + y" : ""}${l ? ` + ${l}` : ""} ${even ? "=" : "\\ne"} ${left("r").length}`
  }

  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      off = new Map()
      touched = S.time
      levelled = false
      draw(S)
      S.eqFn = () => {
        const x = left("x").length, y = left("y").length, l = left("l").length, even = heavier() === 0
        const line = row([
          atom("bx", x === 1 ? X : `${x}${X}`),
          ...(y ? [op("bq", "+"), atom("by", "y", { col: PINK })] : []),
          ...(l ? [op("bp", "+"), atom("bl", String(l))] : []),
          op("eq", even ? "=" : "\\ne", even ? {} : { col: YELLOW }),
          atom("br", String(left("r").length)),
        ])
        return o.y ? stack("bk", line, o.y.known()) : line
      }
      S.onTileTap = (S2, tid) => {
        if (S2.got.has("alone") || off.has(tid)) return
        const k = tid[0] as Kind, was = heavier()
        touched = S2.time
        if (k === "x" && left("x").length === 1) { speak(S2, "Leave that $x$ on. We want to know what it balances."); return }
        // (one x has to stay on the left, so the right can't go below what it is worth)
        if (k === "r" && left("r").length - 1 < o.val) { speak(S2, "The other side has nothing left to match that one."); return }
        off.set(tid, S2.time)
        const d = heavier()
        if (d === 0 && left("x").length === 1 && !left("l").length && !left("y").length) {
          S2.got.add("alone")
          S2.flashGood = 1
          S2.touched = "atiles"
          speak(S2, o.end)
        } else if (d === 0) { speak(S2, !left("l").length && !left("y").length && o.bars ? o.bars : levelled ? `Level again. Now $${line()}$.` : `Level again, so the two sides are equal. $${line()}$.`); levelled = true }
        else if (was === 0) speak(S2, levelled ? "It tips. Make it level again." : "It tips. How can you make it level again?")
        else {
          const now = Math.abs(d) > Math.abs(was) ? "Now it tips even more." : "That's closer. Keep going until it's level."
          if (S2.voice?.text !== now) speak(S2, now)
        }
        draw(S2)
        eqSlow(S2.eq, 0.5, 0.05, true)
        // the block has gone by now: the others close up
        later(S2, 1, S3 => draw(S3))
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("alone"),
    advanceAfter: 4200,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("alone") && S.time - touched >= 14,
      act: S => {
        const d = heavier()
        touched = S.time
        speak(S, d ? `The ${d > 0 ? "right" : "left"} side is heavier. Take one off there.` : left("l").length ? "Take one block off each side." : o.y && left("y").length ? o.y.hint : "Take one $x$ off. Then make it level again.")
        draw(S, d || !left("l").length ? next() : [...next(), ...left("r").slice(-1).map(t => t.id)])
      },
    },
  }
}

/**
 * A balance that tips, for an inequality: x + 3 > 7, x too heavy for its side
 * to come level. A block off one side alone may tip it the other way; the same
 * off both sides and it tips as before. It is done when x is alone.
 */
export function tipBeat(id: string, text: string, o: {
  /** x and this many blocks on the left pan, this many on the right */
  l: number; r: number
  /** what x weighs, for the drawing: a half, so that the pans never come level */
  val: number
  end: string
}): Beat {
  type Kind = "l" | "r"
  const run = (k: Kind, n: number) => Array.from({ length: n }, (_, i): Omit<ATile, "t0"> => ({ id: `${k}${i}`, k: "1", side: k === "r" ? "R" : "L" }))
  const all: Omit<ATile, "t0">[] = [{ id: "x0", k: "x", side: "L" }, ...run("l", o.l), ...run("r", o.r)]
  const fit = { L: 3.92 + o.l * 1.32 - 0.32, R: o.r * 1.32 - 0.32 }
  let off = new Map<string, number>(), touched = 0
  const left = (k: Kind) => all.filter(t => t.id[0] === k && !off.has(t.id))
  /** how much heavier the right side is */
  const heavier = () => left("r").length - left("l").length - o.val
  const way = Math.sign(o.r - o.l - o.val)
  const even = () => left("l").length - left("r").length === o.l - o.r
  /** what a good next tap is */
  const next = (): string[] => { const k: Kind = o.r - left("r").length < o.l - left("l").length ? "r" : "l"; return left(k).slice(-1).map(t => t.id) }
  const draw = (S: Scene, lit: string[] = []) => {
    const d = heavier(), over = S.got.has("alone")
    const T = atiles(S, all.filter(t => !(S.time - (off.get(t.id) ?? Infinity) > 0.95)).map(t => ({ ...t, off: off.get(t.id), lit: lit.includes(t.id) })), { balance: { tilt: Math.sign(d) * Math.min(1, 0.4 + 0.15 * Math.abs(d)), fit } })
    T.tap = !over
    T.want = over ? [] : next()
  }
  const line = () => `x${left("l").length ? ` + ${left("l").length}` : ""} ${heavier() < 0 ? ">" : "<"} ${left("r").length}`
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      off = new Map()
      touched = S.time
      draw(S)
      S.eqFn = () => {
        const l = left("l").length, d = heavier()
        return row([atom("bx", X), ...(l ? [op("bp", "+"), atom("bl", String(l))] : []), op("eq", d < 0 ? ">" : "<", Math.sign(d) === way ? {} : { col: YELLOW }), atom("br", String(left("r").length))])
      }
      S.onTileTap = (S2, tid) => {
        if (S2.got.has("alone") || off.has(tid)) return
        touched = S2.time
        if (tid === "x0") { speak(S2, "Leave the $x$ on. Take blocks off."); return }
        const k = tid[0] as Kind
        if (k === "r" && left("r").length - 1 < o.r - o.l) { speak(S2, "The left side has no blocks left to match that one."); return }
        off.set(tid, S2.time)
        const same = Math.sign(heavier()) === way
        if (even() && !left("l").length) {
          S2.got.add("alone")
          S2.flashGood = 1
          S2.touched = "atiles"
          speak(S2, o.end)
        } else if (even()) speak(S2, `The same off both sides, and it tips as before. $${line()}$.`)
        else if (!same) speak(S2, `Now the ${way < 0 ? "right" : "left"} side is heavier. Take one off there too.`)
        else speak(S2, `You took more off the ${o.r - left("r").length > o.l - left("l").length ? "right" : "left"} side. Take the same off the other.`)
        draw(S2)
        eqSlow(S2.eq, 0.5, 0.05, true)
        later(S2, 1, S3 => draw(S3))
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("alone"),
    advanceAfter: 4600,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("alone") && S.time - touched >= 14,
      act: S => {
        touched = S.time
        speak(S, even() ? "Take one block off each side." : `Take one off the ${next()[0]?.[0] === "r" ? "right" : "left"} side too.`)
        draw(S, even() ? [...left("l").slice(-1), ...left("r").slice(-1)].map(t => t.id) : next())
      },
    },
  }
}
