/**
 * Powers, by hand. A power is tapped and writes itself out in full, so the
 * student counts what is there. The small power on a bracket is dragged onto
 * each part inside it, and the line under it is written a part at a time. The
 * minus in a power is tapped, and the fraction turns over. A number is
 * multiplied up, one tap at a time, until it reaches another.
 */

import type { Vec } from "../geometry"
import { type ENode, atom, eqCentre, eqSlow, frac, op, paren, row } from "../equation"
import { type Scene, BLUE, PINK, YELLOW, ladder, later, resetBeat, say } from "./scene"
import { type Beat, look, room, stack, tapAtoms } from "./kit"
import { speak } from "./openboard"

/** Seconds of quiet before a hint is offered. */
const QUIET = 14
const UP = { scale: 0.62, raise: 0.4 }

// ── a power written out in full ──────────────────────────────────────────

/** x³ (base x, 3 times), or (x³)² (base x³ in a bracket, 2 times). */
export interface Power { base: string; n: number; col?: string; bracket?: boolean }
const shut = (i: number, p: Power): ENode => {
  const b = atom(`u${i}0`, p.base, { col: p.col })
  return row([p.bracket ? paren(`up${i}`, b) : b, atom(`w${i}`, String(p.n), { col: p.col ?? YELLOW, ...UP, raise: p.bracket ? 0.7 : 0.4 })], 0.02)
}
const wide = (i: number, p: Power, from?: Vec): ENode[] =>
  Array.from({ length: p.n }, (_, j) => [...(j ? [op(`u${i}x${j}`, "\\times", { col: p.col })] : []), atom(`u${i}${j}`, p.base, { col: p.col, ...(j && from ? { from, fly: 0.7 + j * 0.15 } : {}) })]).flat()
/** Powers multiplied together, those in `open` written out in full. */
export const unfolded = (ps: Power[], open: number[] = ps.map((_, i) => i), from: Record<number, Vec> = {}): ENode =>
  row(ps.flatMap((p, i) => [...(i ? [op(`um${i}`, "\\times")] : []), !open.includes(i) ? shut(i, p) : ps.length > 1 ? row([atom(`ul${i}`, "("), ...wide(i, p, from[i]), atom(`ur${i}`, ")")]) : row(wide(i, p, from[i]))]))
/** Everything written out: the ids of what is there to count. */
export const outIds = (ps: Power[]) => ps.flatMap((p, i) => Array.from({ length: p.n }, (_, j) => `u${i}${j}`))

/** Tap each power, and it is written out in full. */
export function unfoldBeat(id: string, text: string, ps: Power[], end: string): Beat {
  let open: number[] = [], from: Record<number, Vec> = {}, touched = 0
  const left = () => ps.map((_, i) => i).filter(i => !open.includes(i))
  const aim = (S: Scene) => { S.atomTaps = left().flatMap(i => [`u${i}0`, `w${i}`]); S.atomWant = left().slice(0, 1).map(i => `w${i}`) }
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      open = []
      from = {}
      touched = S.time
      S.eqFn = () => unfolded(ps, open, from)
      aim(S)
      S.onAtomTap = (S2, aid) => {
        const i = Number(aid[1])
        touched = S2.time
        if (open.includes(i) || S2.got.has("open")) return
        const at = eqCentre(S2.eq, `u${i}0`)
        if (at) from[i] = at
        eqSlow(S2.eq, 1.2, 0, true)
        open = [...open, i]
        S2.flashGood = 1
        S2.touched = "eq"
        aim(S2)
        if (left().length) { speak(S2, `$${ps[i].base}^${ps[i].n}$ is ${["", "", "two", "three", "four", "five"][ps[i].n]} $${ps[i].base}$s multiplied. Now the other one.`); return }
        S2.atomTaps = null
        S2.atomWant = null
        later(S2, 0.8, S3 => { S3.got.add("open") })
        speak(S2, end)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("open"),
    advanceAfter: 3200,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("open") && S.time - touched >= QUIET,
      act: S => { touched = S.time; const i = left()[0]; speak(S, `Tap $${ps[i].bracket ? `(${ps[i].base})` : ps[i].base}^${ps[i].n}$.`) },
    },
  }
}

// ── a power taken to each part of a bracket ──────────────────────────────

/** What is in the bracket (two things multiplied, or a top over a bottom), and the power on it. `lone`: a part that needs no bracket of its own (a number, a single letter). */
export interface Bracket { parts: [string, string]; over?: boolean; power: string; cols?: [string, string] }
const lone = (t: string) => /^(\d+|[a-z])$/.test(t)
const colOf = (o: Bracket, i: number) => (o.cols ?? [BLUE, PINK])[i]
/** The bracket as it is given: (2y⁴)³, or (x³/8) to the power ⅓. `minus`: a minus still in front of the power. `turned`: its top and bottom have changed places. */
export function bracketed(o: Bracket, more: { minus?: boolean; turned?: boolean } = {}): ENode {
  const p = [0, 1].map(i => atom(`p${i}`, o.parts[i], { col: colOf(o, i) })), [a, b] = more.turned ? [p[1], p[0]] : p, raise = o.over ? 1.05 : 0.7
  return row([paren("bp", o.over ? frac("bf", a, b) : row([a, b], 0.04)), ...(more.minus ? [atom("bm", "-", { scale: 0.62, raise, col: YELLOW })] : []), atom("be", o.power, { scale: 0.62, raise, col: YELLOW })], 0.03)
}
/** The line under it: each part with the power of its own, those in `has` written so far. */
export function shared(o: Bracket, has: number[] = [0, 1], more: { turned?: boolean; from?: Record<number, Vec> } = {}): ENode {
  const one = (i: number): ENode => {
    const own = lone(o.parts[i]) ? o.parts[i] : `(${o.parts[i]})`
    if (!has.includes(i)) return atom(`g${i}`, `\\phantom{${own}^{${o.power}}}`)
    const from = more.from?.[i]
    return row([atom(`s${i}`, own, { col: colOf(o, i) }), atom(`q${i}`, o.power, { col: YELLOW, ...UP, raise: o.over ? 0.5 : 0.42, ...(from ? { from, fly: 0.8 } : {}) })], 0.02)
  }
  const [a, b] = more.turned ? [1, 0] : [0, 1]
  return row([op("se", has.length ? "=" : "\\phantom{=}"), o.over ? (has.length ? frac("sf", one(a), one(b)) : stack("sf", one(a), one(b))) : row([one(a), op("sx", has.length > 1 ? "\\times" : "\\phantom{\\times}"), one(b)])])
}
/** Drag the power onto each part of the bracket: the line under it is written as they get it. */
export function spreadBeat(id: string, text: string, o: Bracket, end: string, more: { turned?: boolean } = {}): Beat {
  let has: number[] = [], from: Record<number, Vec> = {}, touched = 0
  const order = more.turned ? [1, 0] : [0, 1], next = () => order.find(i => !has.includes(i))
  const grab = (S: Scene) => { const n = next(); S.dragAtoms = n === undefined ? [] : ["be"]; if (n !== undefined) S.dropOn = { be: `p${n}` }; S.dragTex.be = o.power }
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, true, 4, 3, true)
      has = []
      from = {}
      touched = S.time
      S.eqFn = () => stack("w0", bracketed(o, more), shared(o, has, { ...more, from }))
      grab(S)
      S.onAtomDrop = (S2, _aid, at) => {
        touched = S2.time
        const far = (i: number) => { const p = eqCentre(S2.eq, `p${i}`); return p ? Math.hypot(at[0] - p[0], at[1] - p[1]) : Infinity }
        const i = far(0) <= far(1) ? 0 : 1
        if (far(i) > S2.eq.size * 1.7) { say(S2, "Drop it on a part of the bracket.", "calm", 3); return }
        if (has.includes(i)) { say(S2, `$${o.parts[i]}$ has it already. Take it to $${o.parts[1 - i]}$.`, "calm", 3.4); return }
        from[i] = at
        has = [...has, i]
        eqSlow(S2.eq, 1, 0, true)
        grab(S2)
        S2.flashGood = 1
        S2.touched = "eq"
        if (has.length < 2) { speak(S2, `It goes to $${o.parts[1 - i]}$ as well.`); return }
        later(S2, 0.6, S3 => { S3.got.add("shared") })
        speak(S2, end)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("shared"),
    advanceAfter: 3800,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("shared") && S.time - touched >= QUIET,
      act: S => { touched = S.time; const n = next(); if (n !== undefined) speak(S, `Drag the small $${o.power}$ onto $${o.parts[n]}$.`) },
    },
  }
}
/** Tap the minus in the power: the fraction turns over, and the minus is gone. */
export function turnBeat(id: string, text: string, o: Bracket, end: string): Beat {
  return tapAtoms(id, text, S => { resetBeat(S); room(S, false, 0); S.eqFn = () => bracketed(o, { minus: true }) }, {
    taps: ["bm", "be", "p0", "p1"], right: ["bm"],
    notes: { be: `The $${o.power}$ doesn't turn it over. What is in front of it?`, p0: "Look at the power, at the top right.", p1: "Look at the power, at the top right." },
    then: S => { eqSlow(S.eq, 1.8, 0, true); S.eqFn = () => bracketed(o, { turned: true }); speak(S, end) },
    wait: 4200,
  })
}

// ── multiplying up to a number ───────────────────────────────────────────

/** 2¹ = 2, 2² = 4 … up to 2ⁿ, for the ladder. */
export const powersOf = (b: number, n: number) => Array.from({ length: n }, (_, k) => ({ id: `p${k + 1}`, top: `${b}^{${k + 1}}`, bot: String(b ** (k + 1)) }))
/** Tap × 2, and the powers of 2 are written one at a time, until they reach the number. */
export function climbBeat(id: string, text: string, o: { base: number; n: number; eq?: () => ENode; end: string }): Beat {
  let up = 1, touched = 0
  const target = o.base ** o.n
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      up = 1
      touched = S.time
      ladder(S, powersOf(o.base, o.n), { shown: 1, arrow: `\\times ${o.base}`, topArrow: "+1" })
      S.eqFn = () => row([...(o.eq ? [o.eq(), atom("cg", "\\quad")] : []), ...(up < o.n ? [atom("cx", `\\times ${o.base}`, { col: YELLOW, pulse: true })] : [])])
      S.atomTaps = ["cx"]
      S.atomWant = ["cx"]
      S.onAtomTap = S2 => {
        touched = S2.time
        if (up >= o.n || !S2.ladder) return
        up++
        S2.ladder.shown = up
        if (up < o.n) { speak(S2, `That's $${o.base ** up}$. Not $${target}$ yet.`); return }
        S2.ladder.lit = o.n - 1
        S2.atomTaps = null
        S2.atomWant = null
        S2.flashGood = 1
        S2.touched = "eq"
        later(S2, 0.8, S3 => { S3.got.add("up") })
        speak(S2, o.end)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("up"),
    advanceAfter: 3600,
    help: { label: "Give me a hint", when: S => !S.got.has("up") && S.time - touched >= QUIET, act: S => { touched = S.time; speak(S, `Tap $\\times ${o.base}$ again.`) } },
  }
}
