/**
 * A function machine that is worked, not watched: put a number in, run it
 * backwards from what came out, then undo it with letters. Each undo is drawn
 * under the step it undoes, and what is left so far is written out.
 */

import { atom, lines, op, row } from "../equation"
import { type FBox, type Scene, BLUE, CHALK, PINK, YELLOW, fmach, isCompact, later, resetBeat, say } from "./scene"
import { type Beat, ask, look, room, roomCol } from "./kit"
import { tint } from "./numline"
import { speak } from "./openboard"

export interface MStep {
  id: string
  /** what it does, and what undoes it: × 4 and ÷ 4 */
  tex: string
  undo: string
  /** what comes out of it, with letters (left out for the last step: that is the machine's own letter) */
  up?: string
  /** what is left once it is undone: m + 3 */
  back: string
}
export interface Machine { inn: string; out: string; steps: MStep[] }

const DIM = "#3b4247"
type Box = Omit<FBox, "t0">
const V = (id: string, tex: string, col = CHALK): Box => ({ id: `${id}:${tex}`, tex, kind: "val", col })
const O = (id: string, tex: string, col = YELLOW, lit = false): Box => ({ id, tex, kind: "op", col, lit })

/** What the machine shows: the numbers in it (null: a place still empty; left out: its letters), and how many steps are undone. */
interface Show { inn?: string; mids?: (string | null)[]; out?: string; undone?: number; backs?: string[]; lit?: string; step?: number }

/** The machine and its undo row. Between the steps is what each one makes, where there is room for it. */
function draw(S: Scene, M: Machine, o: Show = {}) {
  const n = M.steps.length, roomy = n < 3 || !isCompact(S), k = o.undone ?? 0
  const val = (id: string, t: string | null | undefined, col?: string) => (t === null || t === undefined ? V(id, "\\phantom{0}", DIM) : V(id, t, t === "?" ? PINK : col))
  // what is left once step i is undone sits to its left
  const under = (i: number): Box | null => (i >= n - k ? V(`b${i}`, o.backs ? o.backs[n - 1 - i] : M.steps[i].back, i === 0 ? BLUE : CHALK) : null)
  const top: Box[] = [val("in", o.inn ?? M.inn, BLUE)], bot: (Box | null)[] = [under(0)]
  M.steps.forEach((s, i) => {
    top.push(O(s.id, s.tex, YELLOW, o.lit === s.id))
    bot.push(i >= n - k ? O(`u-${s.id}`, s.undo, PINK) : null)
    if (i < n - 1 && roomy) { top.push(val(`m${i}`, o.mids ? o.mids[i] : s.up)); bot.push(under(i + 1)) }
  })
  top.push(val("out", o.out ?? M.out))
  bot.push(k ? V("bout", o.out ?? M.out) : null)
  return fmach(S, top, bot, { step: o.step })
}

const open = (S: Scene, keys: boolean, eq = 3) => { resetBeat(S); if (keys) roomCol(S); else room(S, false, eq) }
type Slips = { v: string; say: string; tol?: number }[]
type Hints = { say: string; lit: string }[]

/** A number goes in. What comes out? */
export function machineIn(id: string, text: string, M: Machine, o: { n: number; mids: number[]; out: number; slips?: Slips; end: string; walk: Hints }): Beat {
  const inn = String(o.n), blank = o.mids.map(() => null)
  return ask(id, text, S => { open(S, true); draw(S, M, { inn, mids: blank, out: "?", step: 0.35 }) }, {
    answer: o.out, neg: o.out < 0, calc: true, wait: 5200, slips: o.slips,
    form: (_S, box) => row([atom("mo", M.out), op("me", "="), box]),
    walk: o.walk.map(w => ({ say: w.say, show: (S: Scene) => { draw(S, M, { inn, mids: blank, out: "?", lit: w.lit }) } })),
    then: S => { draw(S, M, { inn, mids: o.mids.map(String), out: String(o.out) }); speak(S, o.end) },
  })
}

/** This number came out. What went in? The way back is drawn once it is found, from the right. */
export function machineOut(id: string, text: string, M: Machine, o: { out: number; mids: number[]; n: number; part?: { v: number; say: string }[]; slips?: Slips; end: string; walk: Hints }): Beat {
  const out = String(o.out), blank = o.mids.map(() => null)
  const here = (S: Scene, more: Show = {}) => draw(S, M, { inn: "?", mids: blank, out, ...more })
  return ask(id, text, S => { open(S, true); here(S) }, {
    answer: o.n, neg: o.n < 0, calc: true, wait: 7600, slips: o.slips,
    form: (_S, box) => row([atom("mi", M.inn, { col: BLUE }), op("me", "="), box]),
    check: (_S, v) => {
      if (Math.abs(v - o.n) < 1e-9) return { v: "right" }
      const p = o.part?.find(x => x.v === v)
      if (p) return { v: "notyet", say: p.say }
      return { v: "wrong", say: o.slips?.find(s => Math.abs(Number(s.v.replace("−", "-")) - v) <= (s.tol ?? 1e-9))?.say }
    },
    walk: o.walk.map(w => ({ say: w.say, show: (S: Scene) => { here(S, { lit: w.lit }) } })),
    then: S => {
      const n = M.steps.length, backs = [...[...o.mids].reverse(), o.n].map(String)
      const F = here(S, { undone: n, backs }), cols = F.bot.length
      // from the right: what came out, the undo of the last step, what that gives, and so on
      F.bot.forEach((b, i) => { if (b) b.t0 = S.time + 0.3 + (cols - 1 - i) * 0.62 })
      later(S, 0.5 + cols * 0.62, S2 => { draw(S2, M, { inn: String(o.n), mids: o.mids.map(String), out, undone: n, backs }) })
      speak(S, o.end)
    },
  })
}

/**
 * With letters: the student taps the steps in the order they are undone. Each
 * undo comes in under its step, and then the line it makes is written under
 * the formula as on paper, until the new subject is alone. `lines`: the two
 * sides of the formula, and of each line after it.
 */
export function undoBeat(id: string, text: string, M: Machine, o: { lines: [string, string][]; end: string; more?: string[] }): Beat {
  const n = M.steps.length
  let touched = 0
  const arm = (S: Scene) => { const F = S.fmach!, k = S.vals.un ?? 0; F.tap = k < n; F.want = k < n ? [M.steps[n - 1 - k].id] : [] }
  return {
    id, say: text,
    enter: S => {
      // beside the machine on a wide screen, under it on a phone; the lines still to come keep their room, so nothing moves for them
      if (S.w >= 960) open(S, true)
      else open(S, false, n < 3 ? 6.2 : 8.4)
      S.vals.un = 0
      S.vals.ln = 0
      touched = S.time
      S.eqFn = S2 => lines(o.lines.map(([l, r], i) => {
        const on = i <= (S2.vals.ln ?? 0), t = (x: string) => (on ? tint(x, M.inn) : `\\phantom{${x}}`), id = on ? "" : "g"
        return { l: atom(`${id}l${i}`, t(l)), eq: op(`${id}e${i}`, on ? "=" : "\\phantom{=}"), r: atom(`${id}r${i}`, t(r)) }
      }), 0, 0)
      draw(S, M, { step: 0.35 })
      arm(S)
      S.onFmTap = (S2, bid) => {
        const k = S2.vals.un ?? 0, due = n - 1 - k, at = M.steps.findIndex(s => s.id === bid)
        if (k >= n || at < 0) return
        touched = S2.time
        if (at > due) { say(S2, "That one is undone already.", "calm", 3); return }
        if (at < due) { say(S2, `The $${M.steps[due].tex}$ came after it, so undo that first.`, "wrong", 4.6); return }
        S2.vals.un = k + 1
        S2.note = null
        S2.flashGood = 0.6
        S2.touched = "fmach"
        const F = draw(S2, M, { undone: k + 1, lit: bid })
        // the undo first, then what it gives
        for (const b of F.bot) if (b && b.t0 > S2.time) b.t0 = S2.time + (b.kind === "op" ? 0.35 : b.id.startsWith("bout") ? 0.1 : 1)
        later(S2, 1.6, S3 => { S3.vals.ln = k + 1 })
        arm(S2)
        if (k + 1 < n) speak(S2, o.more?.[k] ?? `Yes, $${M.steps[due].undo}$ undoes it. What do you undo next?`)
        else { speak(S2, o.end); S2.got.add("undone") }
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("undone"),
    advanceAfter: 6200,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("undone") && S.time - touched >= 16,
      act: S => { touched = S.time; speak(S, "Go back from the right. Which step do you meet first?") },
    },
  }
}
