/**
 * Algebraic fractions, by hand. What is on the top and on the bottom is tapped,
 * one after the other, and both are struck out. The fraction divided by is
 * tapped, and turns over. A bar is tapped until its parts are as small as the
 * other bar's. Each bottom is dragged onto the other fraction, so that both
 * have the same one. What is said follows what the student does.
 */

import type { Vec } from "../geometry"
import { type EAtom, type ENode, atom, eqCentre, eqSlow, frac, op, row } from "../equation"
import { type Scene, BLUE, PINK, YELLOW, barOf, bars, later, resetBeat, say } from "./scene"
import { type Beat, look, room, roomCol, tapAtoms } from "./kit"
import { speak } from "./openboard"
import { texOf } from "./algrow"

/** Seconds of quiet before a hint is offered. */
const QUIET = 14

// ── what is on the top and the bottom ────────────────────────────────────

/** Fractions with their tops and bottoms as factors: 2 × 3 × x over 3 × 3 × x × x (two of them multiply). `lead`: the fraction as it was given. */
export interface Factored { tops: string[][]; bottoms: string[][]; lead?: ENode[] }
const isBracket = (f: string) => f.startsWith("(")
const inMath = (f: string) => `$${texOf(f)}$`
/** Factors in a row, a × between them (a bracket stands next to what it multiplies). */
const factorRow = (p: string, fs: string[], how: (id: string) => Partial<EAtom>): ENode =>
  row(fs.flatMap((f, i) => [...(i && !isBracket(f) ? [op(`${p}x${i}`, "\\times")] : []), atom(`${p}${i}`, texOf(f), how(`${p}${i}`))]))
const factorsRow = (o: Factored, how: (id: string) => Partial<EAtom>): ENode =>
  row([...(o.lead ? [...o.lead, op("fe", "=")] : []), ...o.tops.flatMap((t, i) => [...(i ? [op(`fx${i}`, "\\times")] : []), frac(`ff${i}`, factorRow(`t${i}`, t, how), factorRow(`b${i}`, o.bottoms[i], how))])])
interface Piece { id: string; v: string; top: boolean }
const piecesOf = (o: Factored): Piece[] => [...o.tops.flatMap((t, i) => t.map((v, j) => ({ id: `t${i}${j}`, v, top: true }))), ...o.bottoms.flatMap((b, i) => b.map((v, j) => ({ id: `b${i}${j}`, v, top: false })))]
/** The pieces that cancel, in pairs. */
export function cancelled(o: Factored): Set<string> {
  const all = piecesOf(o), out = new Set<string>()
  for (const t of all.filter(p => p.top)) { const b = all.find(p => !p.top && p.v === t.v && !out.has(p.id)); if (b) { out.add(t.id); out.add(b.id) } }
  return out
}
/** The same fractions with what cancels struck out already. */
export const struck = (o: Factored): ENode => { const gone = cancelled(o); return factorsRow(o, id => (gone.has(id) ? { col: PINK, strike: -9 } : {})) }

/** Tap something on the top, then the same on the bottom (or the other way round): both are struck out. On until nothing is in both. */
export function strikeBeat(id: string, text: string, o: Factored, end: string): Beat {
  const all = piecesOf(o)
  let gone: Record<string, number> = {}, first: Piece | null = null, touched = 0
  const free = () => all.filter(p => gone[p.id] === undefined), mate = (p: Piece) => free().find(q => q.top !== p.top && q.v === p.v)
  const aim = (S: Scene) => { const go = first ? [mate(first)!] : free().filter(p => p.top && mate(p)).slice(0, 1); S.atomTaps = free().map(p => p.id); S.atomWant = go.map(p => p.id) }
  const at = (top: boolean) => (top ? "top" : "bottom")
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      gone = {}
      first = null
      touched = S.time
      S.eqFn = () => factorsRow(o, x => (gone[x] !== undefined ? { col: PINK, strike: gone[x] } : first?.id === x ? { col: YELLOW } : {}))
      aim(S)
      S.onAtomTap = (S2, aid) => {
        const p = all.find(q => q.id === aid)
        touched = S2.time
        if (!p || gone[aid] !== undefined || S2.got.has("struck")) return
        if (first && p.top !== first.top && p.v === first.v) {
          gone[first.id] = S2.time
          gone[p.id] = S2.time + 0.25
          S2.boxes = []
          first = null
          S2.note = null
          S2.flashGood = 1
          S2.touched = "eq"
          if (free().some(q => mate(q))) { aim(S2); speak(S2, `Yes, ${inMath(p.v)} goes. Something else is in both too.`); return }
          S2.atomTaps = null
          S2.atomWant = null
          S2.got.add("struck")
          speak(S2, end)
          return
        }
        // (another one first, or the wrong one on the other side)
        if (!mate(p)) { say(S2, first && p.top !== first.top ? `That's ${inMath(p.v)}. Tap ${inMath(first.v)} on the ${at(!first.top)}.` : `There's no ${inMath(p.v)} on the ${at(!p.top)}.`, "wrong", 4.2); return }
        if (first && p.top !== first.top) { say(S2, `That's ${inMath(p.v)}. Tap ${inMath(first.v)} on the ${at(!first.top)}.`, "wrong", 4.2); return }
        first = p
        S2.note = null
        S2.boxes = [{ ids: [p.id], col: YELLOW, t0: S2.time }]
        aim(S2)
        speak(S2, `Now tap ${inMath(p.v)} on the ${at(!p.top)}.`)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("struck"),
    advanceAfter: 3600,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("struck") && S.time - touched >= QUIET,
      act: S => { touched = S.time; const p = first ?? free().find(q => q.top && mate(q)); if (p) speak(S, first ? `Look for ${inMath(p.v)} on the ${at(!p.top)}.` : `Is there a ${inMath(p.v)} on the bottom too?`) },
    },
  }
}

// ── turning a fraction over ──────────────────────────────────────────────

/** Tap the fraction that turns over: its top and bottom change places, and the ÷ is a ×. */
export function flipBeat(id: string, text: string, o: { a: [string, string]; b: [string, string]; then: string }): Beat {
  const one = (k: string, [t, b]: [string, string], over = false, col?: string) => frac(k, atom(`${k}${over ? "b" : "t"}`, over ? b : t, { col }), atom(`${k}${over ? "t" : "b"}`, over ? t : b, { col }))
  const line = (over: boolean) => row([one("va", o.a), over ? op("vx", "\\times") : op("vd", "\\div"), one("vb", o.b, over, over ? PINK : undefined)])
  return tapAtoms(id, text, S => { resetBeat(S); room(S, false, 0); S.eqFn = () => line(false) }, {
    taps: ["vat", "vab", "vbt", "vbb"], right: ["vbt", "vbb"],
    notes: { vat: "The first one stays as it is.", vab: "The first one stays as it is." },
    then: S => { eqSlow(S.eq, 1.6, 0, true); S.eqFn = () => line(true); speak(S, o.then) },
    wait: 4200,
  })
}
/** The question, then the first fraction times the second turned over. */
export const flipped = (a: [string, string], b: [string, string]): ENode =>
  row([frac("va", atom("vat", a[0]), atom("vab", a[1])), op("vx", "\\times"), frac("vb", atom("vbb", b[1], { col: PINK }), atom("vbt", b[0], { col: PINK }))])

// ── bars with parts of the same size ─────────────────────────────────────

/** Two bars, both x long: one cut into `n` parts with `k` of them lit, one cut into `m` with one lit. `together`: the lit part of the second put beside the first's. */
export function xBars(S: Scene, o: { n: number; k: number; cut: number; m: number; together?: boolean; tap?: boolean }) {
  resetBeat(S)
  roomCol(S)
  const upTo = o.k / o.n
  return bars(S, [
    { id: "a", n: o.cut, wholes: 1, label: `\\dfrac{${o.k}x}{${o.n}}`, labelCol: BLUE, ...(o.tap ? { tap: "bar" as const, pulse: true } : {}) },
    { id: "b", n: o.m, wholes: 1, label: `\\dfrac{x}{${o.m}}`, labelCol: PINK },
  ], [{ id: "la", bar: "a", from: 0, to: upTo, col: BLUE }, { id: "lb", bar: o.together ? "a" : "b", from: o.together ? upTo : 0, to: (o.together ? upTo : 0) + 1 / o.m, col: PINK }])
}
/** Tap the first bar until its parts are as small as the second one's. */
export function cutBeat(id: string, text: string, o: { n: number; k: number; m: number; still: string; end: string }): Beat {
  let touched = 0
  return {
    id, say: text,
    enter: S => {
      touched = S.time
      xBars(S, { ...o, cut: o.n, tap: true })
      S.onBarTap = (S2, bar) => {
        touched = S2.time
        const a = barOf(S2, "a")
        if (!a || S2.got.has("cut")) return
        if (bar !== "a") return
        a.n += o.n
        a.pulse = false
        if (a.n < o.m) { speak(S2, o.still); return }
        a.tap = undefined
        S2.onBarTap = null
        S2.got.add("cut")
        S2.flashGood = 1
        S2.touched = "a"
        speak(S2, o.end)
      }
      look(S)
    },
    done: S => S.got.has("cut"),
    advanceAfter: 3400,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("cut") && S.time - touched >= QUIET,
      act: S => { touched = S.time; const a = barOf(S, "a"); if (a) a.pulse = true; speak(S, "Tap the top bar again to cut its parts smaller.") },
    },
  }
}

// ── the same bottom for both ─────────────────────────────────────────────

/** Two fractions with a sum on each bottom: 2/(x − 1) + 3/(x + 2). */
export interface Two { tops: [string, string]; bots: [string, string]; sign: "+" | "-" }
const bracket = (b: string) => `(${texOf(b)})`
/** The two fractions, those in `has` with the other one's bottom as well. `from`: where that bottom was let go. */
export function shareRow(o: Two, has: number[], from: Record<number, Vec> = {}): ENode {
  const one = (i: number): ENode => {
    const own = has.includes(i), k = 1 - i, b = bracket(o.bots[k]), fly = from[i] ? { from: from[i], fly: 1 } : {}
    const mine = row([...(own ? [atom(`l${i}`, "(")] : []), atom(`d${i}`, texOf(o.bots[i])), ...(own ? [atom(`r${i}`, ")")] : [])], 0)
    const top = row([atom(`n${i}`, o.tops[i]), ...(own ? [atom(`c${i}t`, b, { col: BLUE, ...fly })] : [])]), more = atom(`c${i}b`, b, { col: BLUE, ...fly })
    return frac(`s${i}`, top, row(!own ? [mine] : i ? [more, mine] : [mine, more]))
  }
  return row([one(0), op("sp", o.sign), one(1)])
}
/** Drag each bottom onto the other fraction: its top and its bottom are both multiplied by it. */
export function shareBeat(id: string, text: string, o: Two, end: string): Beat {
  let has: number[] = [], from: Record<number, Vec> = {}, touched = 0
  const grab = (S: Scene) => {
    S.dragAtoms = [0, 1].filter(i => !has.includes(1 - i)).map(i => `d${i}`)
    S.dropOn = { d0: "d1", d1: "d0" }
    for (const i of [0, 1]) S.dragTex[`d${i}`] = bracket(o.bots[i])
  }
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, true, 4, 3, true)
      has = []
      from = {}
      touched = S.time
      S.eqFn = () => shareRow(o, has, from)
      grab(S)
      S.onAtomDrop = (S2, aid, at) => {
        touched = S2.time
        const to = aid === "d1" ? 0 : 1, a = eqCentre(S2.eq, `n${to}`), b = eqCentre(S2.eq, `d${to}`), size = S2.eq.size
        if (!a || !b || has.includes(to)) return
        if (Math.abs(at[0] - b[0]) > size * 3 || at[1] < a[1] - size * 1.6 || at[1] > b[1] + size * 1.6) { say(S2, "Drop it on the other fraction.", "calm", 3); return }
        from[to] = at
        has = [...has, to]
        eqSlow(S2.eq, 1, 0, true)
        grab(S2)
        S2.flashGood = 1
        S2.touched = "eq"
        if (has.length < 2) { speak(S2, "It multiplies the top and the bottom. Now drag the other one."); return }
        S2.dragAtoms = []
        later(S2, 0.6, S3 => { S3.got.add("shared") })
        speak(S2, end)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("shared"),
    advanceAfter: 4200,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("shared") && S.time - touched >= QUIET,
      act: S => { touched = S.time; const i = has.includes(0) ? 0 : 1; speak(S, `Take $${texOf(o.bots[i])}$ over to the ${i ? "first" : "second"} fraction.`) },
    },
  }
}
