/**
 * What a student does on a number line: try numbers in an inequality, draw
 * one as on paper, tap its integers, and see its sign turn round.
 *
 * A number that does not fit is never just refused: the teacher compares it
 * with the end it is past.
 */

import { type ENode, atom, eqSlow, op, row } from "../equation"
import { type IRay, type Scene, BLUE, PINK, YELLOW, iline, later, resetBeat, say } from "./scene"
import { type Beat, look, room, stack } from "./kit"
import { speak } from "./openboard"

/** The numbers x can be: from lo to hi (null: no end that way), each end itself in or not. */
export interface Stretch { lo: number | null; hi: number | null; loIn?: boolean; hiIn?: boolean }
export const fitsIn = (R: Stretch, v: number) => (R.lo === null || (R.loIn ? v >= R.lo : v > R.lo)) && (R.hi === null || (R.hiIn ? v <= R.hi : v < R.hi))
/** The integers in it, from a to b. */
export const intsIn = (R: Stretch, a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i).filter(v => fitsIn(R, v))

export const num = (v: number) => (v < 0 ? `-${-v}` : String(v))
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
/** An inequality with its letter blue, as it is everywhere on the board. */
export const tint = (tex: string, u = "x") => tex.replace(new RegExp(`(^|[^a-zA-Z\\\\])${u}(?![a-zA-Z])`, "g"), `$1\\textcolor{${BLUE}}{${u}}`)
const written = (S: Scene, tex: string, u?: string) => { S.eqFn = () => row([atom("l0", tint(tex, u))]) }
/** A stretch as a line on the number line (`ends: false`: its ends not circled yet). */
export const rayOf = (R: Stretch, o: { ends?: boolean; id?: string; col?: string } = {}): Omit<IRay, "t0"> => ({ id: o.id ?? "r", lo: R.lo, hi: R.hi, loIn: o.ends === false ? null : !!R.loIn, hiIn: o.ends === false ? null : !!R.hiIn, col: o.col ?? BLUE })
/** The number line, −5 to 5 unless given. */
export const NL = (o: Partial<Parameters<typeof iline>[1]> = {}) => (S: Scene) => iline(S, { a: -5, b: 5, ...o })
const got = (S: Scene) => { S.got.add("lined"); S.flashGood = 0.6; S.touched = "iline"; S.note = null }

// ── trying numbers ───────────────────────────────────────────────────────

/** Why a number does not fit. */
function whyNot(R: Stretch, v: number, u: string): string {
  const [end, below] = R.lo !== null && (v < R.lo || (v === R.lo && !R.loIn)) ? [R.lo, true] : [R.hi ?? 0, false]
  if (v === end) return `$${num(v)}$ isn't ${below ? "more" : "less"} than $${num(end)}$. It's equal to it.`
  return `$${num(v)}$ is ${below ? "less" : "more"} than $${num(end)}$, so $${u}$ can't be $${num(v)}$.`
}
/** Why one fits. */
function whyYes(R: Stretch, v: number, u: string): string {
  if (v === R.lo || v === R.hi) return `Yes, $${u}$ can be $${num(v)}$ itself.`
  return R.lo !== null && R.hi !== null ? `Yes, $${num(v)}$ is between them.` : `Yes, $${num(v)}$ is ${R.lo !== null ? "more" : "less"} than $${num((R.lo ?? R.hi)!)}$.`
}
/** Tap numbers that x can be. Each one that fits lights up, and after a few of them the line draws itself through them all. */
export function tryBeat(id: string, text: string, o: { tex: string; R: Stretch; a?: number; b?: number; n?: number; u?: string; end: string }): Beat {
  const n = o.n ?? 3, a = o.a ?? -5, b = o.b ?? 5, u = o.u ?? "x"
  return {
    id, say: text,
    enter: S => {
      alone(S)
      const I = NL({ a, b, v: u })(S), all = intsIn(o.R, a, b)
      written(S, o.tex, u)
      I.tap = "ints"
      I.want = all.slice(0, n).map(v => `v:${v}`)
      S.onILineTap = (S2, t) => {
        const L = S2.iline
        if (!L || L.tap !== "ints" || L.picks.includes(t.v)) return
        if (!fitsIn(o.R, t.v)) { speak(S2, whyNot(o.R, t.v, u)); return }
        L.picks.push(t.v)
        L.pickT[t.v] = S2.time
        L.want = all.filter(v => !L.picks.includes(v)).slice(0, Math.max(0, n - L.picks.length)).map(v => `v:${v}`)
        if (L.picks.length < n) { speak(S2, `${whyYes(o.R, t.v, u)} ${L.picks.length === 1 ? "Tap another one." : "And one more."}`); return }
        L.tap = null
        speak(S2, whyYes(o.R, t.v, u))
        later(S2, 1.6, S3 => {
          NL({ a, b, v: u, picks: [...L.picks], rays: [rayOf(o.R, { ends: false })], at: 0 })(S3)
          speak(S3, o.end)
          got(S3)
        })
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("lined"),
    advanceAfter: 5200,
  }
}

// ── drawing one ──────────────────────────────────────────────────────────

/**
 * Draw an inequality as on paper: tap a number and a circle goes there (it can
 * be dragged), tap the circle to fill it in or open it, tap the side the
 * values are on. Nothing is said until the student asks for their line to be
 * checked, and then only the first thing that is wrong.
 */
export function drawBeat(id: string, text: string, o: { R: Stretch; /** the inequality, over the line (left out: the question's card has it) */ tex?: string; a?: number; b?: number; u?: string; board0?: (S: Scene) => void; end?: string }): Beat {
  const R = o.R, a = o.a ?? -5, b = o.b ?? 5, u = o.u ?? "x", ends = [R.lo, R.hi].filter((v): v is number => v !== null), n = ends.length as 1 | 2
  const isIn = (v: number) => (v === R.lo ? !!R.loIn : !!R.hiIn), dir = R.lo === null ? -1 : 1
  /** what a test does next */
  const want = (S: Scene) => {
    const I = S.iline!, miss = ends.filter(v => !I.ends.some(e => e.v === v))
    I.want = miss.length ? miss.map(v => `v:${v}`) : [...I.ends.filter(e => e.filled !== isIn(e.v)).map(e => `c:${e.v}`), ...(n === 1 && I.dir !== dir ? [`side:${dir}`] : [])]
  }
  const whole = (S: Scene) => { const I = S.iline; return !!I && I.ends.length === n && (n === 2 || I.dir !== 0) }
  let touched = 0
  const wrong = (S: Scene, words: string, at?: number) => { S.got.add("slipped"); touched = S.time; if (S.iline) S.iline.rings = at === undefined ? [] : [at]; speak(S, words) }
  const mark = (S: Scene) => {
    const I = S.iline!, off = I.ends.find(e => !ends.includes(e.v))
    if (off) return wrong(S, n === 1 ? `Your circle is at $${num(off.v)}$. Drag it to the number in the question.` : `One circle is at $${num(off.v)}$. Drag it to an end from the question.`, off.v)
    for (const e of I.ends) if (e.filled !== isIn(e.v)) {
      const v = num(e.v), below = e.v === R.lo
      return wrong(S, e.filled ? `$${u}$ is ${below ? "more" : "less"} than $${v}$, so it can't be $${v}$ itself. Tap that circle.` : `$${u}$ can be $${v}$ itself, so $${v}$ is included. Tap that circle.`, e.v)
    }
    if (n === 1 && I.dir !== dir) return wrong(S, `$${u}$ is ${dir > 0 ? "more" : "less"} than $${num(ends[0])}$. Tap the side with the ${dir > 0 ? "bigger" : "smaller"} numbers.`)
    I.tap = null
    I.rings = []
    speak(S, o.end ?? "Yes, that's it.")
    got(S)
  }
  return {
    id, say: text,
    enter: S => {
      alone(S)
      o.board0?.(S)
      const I = NL({ a, b, v: u })(S)
      if (o.tex) written(S, o.tex, u)
      I.tap = "draw"
      I.n = n
      touched = S.time
      want(S)
      S.onILineTap = (S2, t) => {
        const L = S2.iline
        if (!L || L.tap !== "draw") return
        const on = L.ends.find(e => e.v === t.v)
        touched = S2.time
        L.rings = []
        if (on) { on.filled = !on.filled; on.fillT = S2.time }
        else if (L.ends.length < n) L.ends.push({ v: t.v, filled: false, t0: S2.time })
        else if (n === 1) { const d = t.v > L.ends[0].v ? 1 : -1; if (d !== L.dir) { L.dir = d; L.dirT0 = S2.time } }
        else speak(S2, "Tap a circle to fill it in, or drag it to another number.")
        want(S2)
      }
      S.onILineDrag = S2 => { touched = S2.time; if (S2.iline) S2.iline.rings = []; want(S2) }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("lined"),
    advanceAfter: 3000,
    help: {
      label: S => (whole(S) ? "Check my line" : "Give me a hint"),
      when: S => S.iline?.tap === "draw" && !S.drag && (whole(S) ? S.time - touched >= 0.5 : S.time - touched >= 14),
      act: S => {
        const I = S.iline!
        touched = S.time
        if (whole(S)) return mark(S)
        if (!I.ends.length) return speak(S, n === 1 ? "Find the number in the question on the line, and tap it." : "Find the two numbers in the question on the line. Tap one of them.")
        if (I.ends.length < n) return speak(S, "That's one end. Tap the other one too.")
        speak(S, `Which side of $${num(I.ends[0].v)}$ can $${u}$ be on? Tap that side.`)
      },
    },
  }
}

// ── one thing at a time ──────────────────────────────────────────────────

/** Tap numbers on the line: a hollow circle goes on each (two make a stretch between them). */
export function tapEnds(id: string, text: string, board0: (S: Scene) => void, o: { vals: number[]; wrong?: string; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const I = S.iline!
      I.tap = "vals"
      I.want = o.vals.filter(v => !I.ends.some(e => e.v === v)).map(v => `v:${v}`)
      S.onILineTap = (S2, t) => {
        const I2 = S2.iline
        if (!I2 || I2.tap !== "vals" || I2.ends.some(e => e.v === t.v)) return
        if (!o.vals.includes(t.v)) { say(S2, o.wrong ?? `That's $${num(t.v)}$. Look for ${o.vals.map(v => `$${num(v)}$`).join(" and ")}.`, "wrong", 3.6); return }
        I2.ends.push({ v: t.v, filled: false, t0: S2.time })
        I2.want = (I2.want ?? []).filter(w => w !== `v:${t.v}`)
        if (o.vals.every(v => I2.ends.some(e => e.v === v))) { I2.tap = null; got(S2) }
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("lined"),
    advanceAfter: o.wait ?? 2600,
  }
}
/** Tap the circles that are included: they fill in. A circle that stays open says why. */
export function tapFill(id: string, text: string, board0: (S: Scene) => void, o: { fill: number[]; open?: Record<number, string>; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const I = S.iline!
      I.tap = "circles"
      I.want = o.fill.map(v => `c:${v}`)
      S.onILineTap = (S2, t) => {
        const I2 = S2.iline
        if (!I2 || I2.tap !== "circles") return
        const e = I2.ends.find(en => en.v === t.v)
        if (!e) { say(S2, "Tap one of the circles.", "calm", 2.6); return }
        if (!o.fill.includes(e.v)) { say(S2, o.open?.[e.v] ?? `$${num(e.v)}$ is not included, so its circle stays open.`, "wrong", 4.2); return }
        if (e.filled) return
        e.filled = true; e.fillT = S2.time
        I2.want = (I2.want ?? []).filter(w => w !== `c:${e.v}`)
        if (o.fill.every(v => I2.ends.find(en => en.v === v)?.filled)) { I2.tap = null; got(S2) }
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("lined"),
    advanceAfter: o.wait ?? 2600,
  }
}
/** Tap the side the values go: the line grows that way with an arrow. */
export function tapSide(id: string, text: string, board0: (S: Scene) => void, o: { dir: 1 | -1; wrong: string; end?: string; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const I = S.iline!
      I.tap = "side"
      I.want = [`side:${o.dir}`]
      S.onILineTap = (S2, t) => {
        const I2 = S2.iline
        if (!I2 || I2.tap !== "side" || !I2.ends[0]) return
        const side = Math.sign(t.v - I2.ends[0].v)
        if (!side) { say(S2, "Tap to one side of the circle.", "calm", 2.6); return }
        if (side !== o.dir) { say(S2, o.wrong, "wrong", 4); return }
        I2.dir = o.dir; I2.dirT0 = S2.time; I2.tap = null; I2.want = []
        got(S2)
        if (o.end) speak(S2, o.end)
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("lined"),
    advanceAfter: o.wait ?? 2800,
  }
}
/** Tap every integer that fits: each lights up. One that does not says why. */
export function tapInts(id: string, text: string, board0: (S: Scene) => void, o: { R: Stretch; notes?: (v: number) => string | undefined; wait?: number; then?: (S: Scene) => void; end?: string; u?: string }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const I = S.iline!, want = intsIn(o.R, I.a, I.b)
      I.tap = "ints"
      I.want = want.map(v => `v:${v}`)
      S.onILineTap = (S2, t) => {
        const I2 = S2.iline
        if (!I2 || I2.tap !== "ints" || I2.picks.includes(t.v)) return
        if (!want.includes(t.v)) { say(S2, o.notes?.(t.v) ?? whyNot(o.R, t.v, o.u ?? "x"), "wrong", 4); return }
        I2.picks.push(t.v); I2.pickT[t.v] = S2.time
        I2.want = (I2.want ?? []).filter(w => w !== `v:${t.v}`)
        if (want.every(v => I2.picks.includes(v))) { I2.tap = null; got(S2); o.then?.(S2); if (o.end) speak(S2, o.end) }
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("lined"),
    advanceAfter: o.wait ?? (o.end ? 4200 : 2800),
  }
}

// ── the sign turning round ───────────────────────────────────────────────

/**
 * p < q, both multiplied by −1: the student taps where each number goes, and
 * then the bigger of the two. It is the other one now, so the sign has turned
 * round.
 */
export function flipBeat(id: string, p: number, q: number, o: { a?: number; b?: number } = {}): Beat {
  const a = o.a ?? -6, b = o.b ?? 6
  const pts = (x: number, y: number, hide = false) => [{ id: "p", v: x, tex: hide && x !== p ? "" : num(x), col: YELLOW }, { id: "q", v: y, tex: hide && y !== q ? "" : num(y), col: PINK }]
  /** how far it has come: 0 nothing, 1 p is over, 2 q too, 3 the sign is in */
  let step = 0
  const lower = (): ENode => row([
    atom("m1", num(-p), step < 1 ? { dim: 0, col: YELLOW } : { col: YELLOW }),
    op("m=", step < 3 ? "\\;?\\;" : ">", step < 2 ? { dim: 0 } : step < 3 ? { pulse: true } : { col: YELLOW }),
    atom("m2", num(-q), step < 2 ? { dim: 0, col: PINK } : { col: PINK }),
  ])
  const upper = (): ENode => row([atom("u1", num(p), { col: YELLOW }), op("u=", "<"), atom("u2", num(q), { col: PINK })])
  return {
    id, say: `$${num(p)} < ${num(q)}$. Multiply both by $-1$. Tap where $${num(p)}$ goes.`,
    enter: S => {
      alone(S)
      step = 0
      const I = NL({ a, b, v: "", pts: pts(p, q) })(S)
      I.tap = "vals"
      I.want = [`v:${-p}`]
      S.eqFn = () => stack("w", upper(), lower())
      const wait = (S2: Scene, w: string, tap: "vals" | null, x: number, y: number, hide = false) => { const L = NL({ a, b, v: "", pts: pts(x, y, hide), at: 0 })(S2); L.tap = tap; L.want = tap ? [w] : [] }
      S.onILineTap = (S2, t) => {
        const L = S2.iline
        if (!L || L.tap !== "vals") return
        if (step < 2) {
          const from = step === 0 ? p : q
          if (t.v !== -from) { speak(S2, t.v === from ? `That's $${num(from)}$ itself. Multiply it by $-1$.` : `$${num(from)} \\times (-1)$ isn't $${num(t.v)}$. Only its sign changes.`); return }
          // the point travels with its number hidden, and gets its new number where it lands
          const was = step
          wait(S2, "", null, -p, was === 0 ? q : -q, true)
          later(S2, 1.5, S3 => {
            step = was + 1
            eqSlow(S3.eq, 0.6, 0.1, true)
            wait(S3, was === 0 ? `v:${-q}` : `v:${-p}`, "vals", -p, was === 0 ? q : -q)
            speak(S3, was === 0 ? `Now tap where $${num(q)}$ goes.` : "Now tap the bigger one.")
          })
          return
        }
        if (step > 2) return
        if (t.v === -q) { speak(S2, `$${num(-q)}$ is further to the left, so it's the smaller one.`); return }
        if (t.v !== -p) { speak(S2, `Tap $${num(-p)}$ or $${num(-q)}$.`); return }
        step = 3
        L.tap = null
        L.want = []
        L.rings = [-p]
        eqSlow(S2.eq, 0.6, 0.1, true)
        speak(S2, `$${num(-p)}$ is bigger now, so the sign has turned round.`)
        got(S2)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("lined"),
    advanceAfter: 5200,
  }
}
