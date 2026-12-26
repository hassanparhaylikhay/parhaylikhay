/**
 * What the probability lessons (Unit 8) share: a bag to take counters out of,
 * a spinner, a set of cards, and a line to type a probability on.
 *
 * Things really happen at random here, so what comes out is different for
 * every student, and the words follow what they got.
 *
 * A probability can be typed as a fraction, a decimal, a percentage or the
 * calculation that makes it. All of them are right.
 */

import { atom, op, row } from "../equation"
import type { Vec } from "../geometry"
import { type Beat, type Walk, boxNode, look, stack } from "./kit"
import { type Scene, BLUE, CHALK, PINK, YELLOW, ORANGE, GREEN, algTex, algValue, isCompact, later, startInput } from "./scene"
import { speak } from "./openboard"
import { type N, parse } from "./openmath"
import { type PDot, type PeopleSpec, people } from "./people"
import { type PieSector, pie, spinTo } from "./pie"
import { pic, tapOn } from "./stat-kit"

export const COLOUR: Record<string, string> = { [BLUE]: "blue", [PINK]: "pink", [YELLOW]: "yellow", [ORANGE]: "orange", [GREEN]: "green" }
/** "a blue", "an orange" */
export const withA = (w: string) => `${/^[aeiou]/.test(w) ? "an" : "a"} ${w}`

// ── a probability to type ────────────────────────────────────────────────

/** Its keys: a calculator's, with a % and brackets. */
const P_PAD = [["7", "8", "9", "(", ")", "%", "back"], ["4", "5", "6", "×", "÷", "."], ["1", "2", "3", "0", "+", "−", "go"]]
const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x)
const near = (x: number, y: number, tol = 1e-9) => Math.abs(x - y) <= tol
/** One fraction and nothing else: its top and its bottom. */
const oneFrac = (t: string): [number, number] | null => { const m = /^(\d+)÷(\d+)$/.exec(t); return m && Number(m[2]) ? [Number(m[1]), Number(m[2])] : null }
/** A single number, a decimal or a percentage. */
const oneNum = (t: string) => /^\d+(\.\d+)?%?$/.test(t)
const lowTex = (n: number, d: number) => { const g = gcd(n, d) || 1; return d / g === 1 ? String(n / g) : `\\dfrac{${n / g}}{${d / g}}` }
/** What a calculation with fractions comes to, worked out as on paper and left as it comes: 3/5 × 3/5 is 9/25, 24/100 + 24/100 is 48/100 (null: there is a decimal in it). */
export function fracOf(t: string): [number, number] | null {
  const go = (n: N): [number, number] | null => {
    if (n.k === "num") return Number.isInteger(n.v) ? [n.v, 1] : null
    if (n.k === "par") return go(n.n)
    if (n.k === "mul") return n.fs.map(go).reduce((a, b) => (a && b ? [a[0] * b[0], a[1] * b[1]] : null), [1, 1])
    if (n.k === "div") { const a = go(n.n), b = go(n.d); return a && b && b[0] ? [a[0] * b[1], a[1] * b[0]] : null }
    if (n.k === "sum") return n.ts.map(q => { const f = go(q.n); return f && ([f[0] * (q.sg || 1), f[1]] as [number, number]) }).reduce((a, b) => { if (!a || !b) return null; const d = (a[1] * b[1]) / gcd(a[1], b[1]); return [(a[0] * d) / a[1] + (b[0] * d) / b[1], d] })
    return null
  }
  const n = parse(t)
  return n && go(n)
}
/** P(blue), for the line. */
export const P = (what: string) => `P(\\text{${what}})`

export interface PAsk {
  /** how many are wanted, out of how many */
  answer: [number, number] | ((S: Scene) => [number, number])
  /** what stands before the = ("P(\\text{blue})") */
  lead?: string
  /** wrong answers a student gives, as they would type them ("7÷3"), each with its note */
  slips?: { v: string; say: string }[] | ((S: Scene) => { v: string; say: string }[])
  /** said for any other wrong answer */
  other: string
  walk: Walk
  /** the question asks for a fraction in its simplest form */
  lowest?: boolean
  /** a decimal, not a number out of a number: `answer` is [0.4, 1] */
  dec?: boolean
  then?: (S: Scene) => void
  wait?: number
  /** a value that is right as far as it goes: it is put on the picture, and this is what is said (null: it is not one) */
  carry?: (S: Scene, typed: string, v: number) => string | null
  /** what a calculation comes to is shown as it comes, not simplified */
  raw?: boolean
  /** what a test types (left out: the answer as a fraction) */
  typed?: string
}
/** A probability typed on one line. A right one that still has to be simplified stays, and the next line finishes it. */
export function askP(id: string, text: string, board0: (S: Scene) => void, o: PAsk): Beat {
  return {
    id, say: text,
    enter: S => {
      const [n, d] = typeof o.answer === "function" ? o.answer(S) : o.answer, want = Number((n / d).toFixed(9)), g = o.dec ? 1 : gcd(n, d) || 1
      const slips = typeof o.slips === "function" ? o.slips(S) : o.slips
      board0(S)
      startInput(S, {
        kind: "alg", vars: [], algOps: ["×", "÷", "%"], under: { number: true }, pad: P_PAD, max: 62, answer: want, typed: o.typed ?? (o.dec ? String(want) : n === 0 ? "0" : n === d ? "1" : o.lowest ? `${n / g}÷${d / g}` : `${n}÷${d}`),
        check: (S2, inp) => {
          const t = inp.value, v = algValue(t, {}), f = oneFrac(t), decimal = /[.%]/.test(t)
          if (v === null || !Number.isFinite(v)) return { v: "notyet", say: "That isn't finished yet." }
          if (near(v, want)) {
            if (!o.lowest) return { v: "right" }
            if (decimal) return { v: "notyet", say: "That is the right size. But the question asks for a fraction." }
            if (f && gcd(...f) === 1) return { v: "right" }
            if (S2.algLines.length) return { v: "notyet", say: "It can still get simpler. What divides into both numbers?" }
            S2.algLines.push(t)
            inp.value = ""
            return { v: "notyet", say: "That's right. Now write it in its simplest form.", hold: true }
          }
          // one part of the way there: it goes on the picture, and the line is free for the next
          const part = o.carry?.(S2, t, v)
          if (part) { inp.value = ""; inp.caret = undefined; return { v: "notyet", say: part, hold: true } }
          // a decimal that goes on: three figures are enough
          if (decimal && oneNum(t)) {
            const places = (t.replace("%", "").split(".")[1] ?? "").length + (t.endsWith("%") ? 2 : 0), figures = t.replace(/[.%]/g, "").replace(/^0+/, "").length
            const up = 10 ** places, rounded = near(v, Math.round(want * up) / up)
            if (v > 0 && (rounded || near(v, Math.floor(want * up) / up))) {
              if (o.lowest) return { v: "notyet", say: "That is about the right size. But the question asks for a fraction." }
              if (rounded && figures >= 3) return { v: "right" }
              return { v: "notyet", say: "That's close, but it is rounded. Write the fraction, because that is exact." }
            }
          }
          const hit = slips?.find(s => { const w = algValue(s.v, {}); return w !== null && near(v, w, decimal ? 0.005 : 1e-9) })
          if (hit) return { v: "wrong", say: hit.say }
          if (near(v, want * 100)) return { v: "wrong", say: "If you mean a percentage, put the $\\%$ sign after it." }
          if (!o.dec && near(v, n) && n > 0) return { v: "wrong", say: `There are $${n}$ of them. Now write that out of $${d}$.` }
          if (v > 1) return { v: "wrong", say: !o.dec && n && near(v, d / n) ? "That is upside down. How many there are altogether goes on the bottom." : "That is more than $1$, and a probability never is." }
          return { v: "wrong", say: o.other }
        },
        onRight: S2 => o.then?.(S2),
      })
      const lead = o.lead ?? P("it")
      const rawTex = (t: string) => { const f = fracOf(t); return f && f[1] !== 1 ? `\\dfrac{${f[0]}}{${f[1]}}` : lowTex(n, d) }, calcOut = (t: string) => (o.raw ? rawTex(t) : lowTex(n, d))
      S.eqFn = S2 => {
        const inp = S2.input!, calc = inp.state === "right" && !oneFrac(inp.value) && !oneNum(inp.value)
        const last = [op("pe", "="), boxNode(S2), ...(calc ? [op("pe2", "="), atom("pv", o.dec || /[.%]/.test(inp.value) ? String(Number(want.toFixed(4))) : calcOut(inp.value))] : [])]
        // (a long sum on a phone has a line of its own, and what it comes to is under it)
        if (!S2.algLines.length && S2.w < 560 && inp.value.length > 23) { const top = stack("pw", row([atom("pl", lead), op("pe", "=")]), row([boxNode(S2)])); return calc ? stack("pw2", top, row(last.slice(2))) : top }
        if (!S2.algLines.length) return row([atom("pl", lead), ...last])
        return stack("pw", row([atom("pl", lead), op("pe0", "="), atom("p0", algTex(S2.algLines[0], undefined, true)), ...(o.raw && !oneFrac(S2.algLines[0]) ? [op("pe3", "="), atom("p1", rawTex(S2.algLines[0]))] : [])]), row(last))
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: o.wait ?? 2800,
    walk: o.walk,
  }
}

// ── a bag ────────────────────────────────────────────────────────────────

/** Counters in a bag: how many of each colour, in order. */
export interface Bag { id: string; n: [col: string, many: number][]; per?: number }
const colsOf = (B: Bag) => B.n.flatMap(([c, k]) => Array.from({ length: k }, () => c))
const bagKey = (B: Bag) => `bag-${B.id}`
/** Which place each counter is in: mixed up from the start, and again each time the bag is shaken. */
function places(S: Scene, B: Bag): number[] {
  const n = colsOf(B).length, was = S.saved[bagKey(B)] as number[] | undefined
  if (was?.length === n) return was
  let k = Math.max(2, Math.round(n * 0.38))
  while (gcd(k, n) > 1) k++
  return (S.saved[bagKey(B)] = Array.from({ length: n }, (_, i) => (i * k) % n)) as number[]
}
const ROW = 1.04
const bagSize = (B: Bag) => { const n = colsOf(B).length, per = B.per ?? (n > 12 ? 5 : 4), rows = Math.ceil(n / per); return { n, per, rows, half: (per * ROW + 2.1) / 2, top: rows * ROW + 1.15 } }
/** The place of counter number k: rows filled from the bottom, each in the middle of the bag. */
const placeAt = (B: Bag, k: number): Vec => { const { n, per } = bagSize(B), r = Math.floor(k / per), m = Math.min(per, n - r * per); return [((k % per) - (m - 1) / 2) * ROW, r * ROW] }

export interface BagO {
  /** the counter that is out of the bag, or in its neck on the way */
  out?: { i: number; neck?: boolean }
  tap?: "bag" | "dot"
  want?: string
  /** counters with a ring round them; dimmed ones; ones that are not there yet */
  ring?: (i: number, col: string) => boolean
  dim?: (i: number, col: string) => boolean
  gone?: (i: number, col: string) => boolean
  dur?: number
  /** its middle, for a picture with more in it */
  cx?: number
  /** a counter that lies beside the bag, out of it; `beside`: the room for it is there already */
  aside?: number
  beside?: boolean
}
/** What the bag and its counters are made of, for a picture of their own or with more in it. */
export function bagSpec(S: Scene, B: Bag, o: BagO = {}): Pick<PeopleSpec, "dots" | "boxes" | "view"> {
  const cols = colsOf(B), at = places(S, B), { half, top } = bagSize(B), cx = o.cx ?? 0
  const dots: (PDot & { dur?: number })[] = cols.flatMap((col, i) => {
    if (o.gone?.(i, col)) return []
    const p = placeAt(B, at[i]), q: Vec = o.aside === i ? [half + 1.3, -0.4] : o.out?.i === i ? (o.out.neck ? [0, top - 0.75] : [0, top + 0.95]) : p
    return [{ id: `k${i}`, at: [q[0] + cx, q[1]] as Vec, col, ring: o.ring?.(i, col) ? YELLOW : undefined, op: o.dim?.(i, col) ? 0.3 : undefined, dur: o.dur }]
  })
  // (the one that comes out is drawn over the others)
  if (o.out) { const k = dots.findIndex(q => q.id === `k${o.out!.i}`); if (k >= 0) dots.push(...dots.splice(k, 1)) }
  return { dots, boxes: [{ id: "bag", bag: true, x0: cx - half, x1: cx + half, y0: -0.85, y1: top, fill: 0.07 }], view: [cx - half, cx + half + (o.beside || o.aside !== undefined ? 1.9 : 0), -0.95, top + 1.45] }
}
export const bag = (B: Bag, o: BagO = {}) => (S: Scene) => { people(S, { ...bagSpec(S, B, o), r: 0.44, tap: o.tap === "bag" ? "box" : o.tap ?? null, want: o.want }) }
/** Shake the bag and take one out at random; `then` gets which one. */
export function takeOne(S: Scene, B: Bag, then: (S: Scene, i: number) => void, beside = false) {
  const { n } = bagSize(B), mix = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [mix[i], mix[j]] = [mix[j], mix[i]] }
  S.saved[bagKey(B)] = mix
  bag(B, { dur: 0.7, beside })(S)
  const i = Math.floor(Math.random() * n)
  later(S, 0.8, S2 => {
    bag(B, { out: { i, neck: true }, dur: 0.5, beside })(S2)
    later(S2, 0.5, S3 => { bag(B, { out: { i }, dur: 0.5, beside })(S3); later(S3, 0.65, S4 => then(S4, i)) })
  })
}
/** Taps on the bag, each taking a counter out and putting it back. `says` gets the colours so far, and is what comes up in the phrase. */
export function takeOut(id: string, text: string, B: Bag, o: { times: number; says: (got: string[]) => string; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      pic(S)
      const got: string[] = []
      const ready = (S2: Scene) => { bag(B, { tap: "bag", want: "box:bag", dur: 0.5 })(S2); S2.people!.onTap = go }
      const go = (S2: Scene) => {
        S2.touched = "graph"
        takeOne(S2, B, (S3, i) => {
          got.push(COLOUR[colsOf(B)[i]])
          speak(S3, o.says(got))
          later(S3, 1.5, S4 => {
            bag(B, { out: { i, neck: true }, dur: 0.5 })(S4)
            later(S4, 0.5, S5 => { if (got.length < o.times) ready(S5); else { bag(B, { dur: 0.5 })(S5); S5.got.add("tapped") } })
          })
        })
      }
      ready(S)
      look(S)
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3400,
  }
}

// ── the scale from 0 to 1 ────────────────────────────────────────────────

const SCALE_Y = -2.5, WORDS: [number, string, string][] = [[0, "0", "impossible"], [5, "\\tfrac{1}{2}", "even chance"], [10, "1", "certain"]]
/** A bag of 10 counters over a scale: `v` of them are blue, and the mark stands at v tenths. `named`: the places whose words have come up. */
export const onScale = (v: number, o: { grip?: boolean; named?: number[]; /** the mark stays where it was pulled to */ mark?: boolean } = {}) => (S: Scene) => {
  const B: Bag = { id: "scale", n: [[BLUE, 10]] }, q = bagSpec(S, B, { cx: 5 })
  people(S, {
    dots: [...q.dots!.map((d, i) => ({ ...d, col: i < v ? BLUE : PINK })), ...(o.mark ? [{ id: "_mark", at: [v, SCALE_Y] as Vec, col: YELLOW, r: 0.24, wait: 0 }] : [])], boxes: q.boxes, r: 0.44,
    lines: [{ id: "sc", a: [0, SCALE_Y], b: [10, SCALE_Y], w: 2.4 }, ...Array.from({ length: 11 }, (_, i) => ({ id: `t${i}`, a: [i, SCALE_Y - (i % 5 ? 0.16 : 0.32)] as Vec, b: [i, SCALE_Y + (i % 5 ? 0.16 : 0.32)] as Vec, w: 2 }))],
    labs: WORDS.flatMap(([x, tex, word]) => [{ id: `n${x}`, at: [x, SCALE_Y - 1] as Vec, tex, size: x === 5 ? 1.3 : 1.1 }, ...(o.named?.includes(x) ? [{ id: `w${x}`, at: [x, SCALE_Y - 2] as Vec, tex: word, phrase: true, col: YELLOW }] : [])]),
    view: [-1.3, 11.3, SCALE_Y - 2.5, q.view![3] - 1.4],
    grip: { at: [v, SCALE_Y], axis: "x", lo: 0, hi: 10, snap: 1 },
  })
  if (!o.grip) S.people!.grip = null
}

// ── a spinner ────────────────────────────────────────────────────────────

/** A spinner's parts, clockwise: how wide each is in degrees (left out: all the same), its colour, and what is written on it. */
export interface Spinner { id: string; parts: { col?: string; tex?: string; w?: number }[]; poly?: boolean; /** where the first part starts */ from?: number; /** lines that cut a part up */ cuts?: number[] }
export interface SpinO { tap?: boolean | "spin"; want?: string; /** the part the arrow stopped on */ lit?: number; /** parts that have been picked */ on?: number[] }
export function spinner(Sp: Spinner, o: SpinO = {}) {
  return (S: Scene) => {
    const each = 360 / Sp.parts.length
    let at = Sp.from ?? 0
    const sectors: PieSector[] = Sp.parts.map((p, i) => {
      const from = at, on = o.on?.includes(i)
      at += p.w ?? each
      return { id: `p${i}`, from, to: at, col: on ? BLUE : p.col ?? CHALK, fill: on ? 0.55 : p.col ? 0.5 : 0.05, open: true, lit: o.lit === i, ...(p.tex ? { name: `$${p.tex}$` } : {}), wait: 0 }
    })
    pie(S, { sectors, rays: Sp.cuts?.map(c => ({ at: c })), arrow: true, poly: Sp.poly, tap: o.tap ?? false, want: o.want })
  }
}
/** Taps on the spinner, each spinning the arrow to a random place. `says` gets which parts it has stopped on so far. */
export function spinIt(id: string, text: string, Sp: Spinner, o: { times: number; says: (got: number[]) => string; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      pic(S)
      const got: number[] = [], ready = (S2: Scene, lit?: number) => { spinner(Sp, { tap: "spin", want: "spin", lit })(S2); S2.pie!.onTap = go }
      const go = (S2: Scene) => {
        S2.touched = "graph"
        spinner(Sp)(S2)
        // (never so near a line that it is hard to say which part it is on)
        const secs = S2.pie!.sectors
        let to = 0
        do to = Math.random() * 360 + (Sp.from ?? 0); while (secs.some(q => [q.from, q.to].some(e => Math.abs(((to - e + 540) % 360) - 180) < 5)))
        const k = secs.findIndex(q => to >= q.from && to < q.to)
        spinTo(S2, to)
        later(S2, 2.7, S3 => {
          got.push(k)
          speak(S3, o.says(got))
          if (got.length < o.times) ready(S3, k); else { spinner(Sp, { lit: k })(S3); S3.got.add("tapped") }
        })
      }
      ready(S)
      look(S)
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3000,
  }
}

// ── cards ────────────────────────────────────────────────────────────────

/** Cards on a table, in one line, or two on a phone. `on`: the ones that are wanted. */
export const cards = (list: (string | number)[], o: { on?: number[]; tap?: boolean; want?: string } = {}) => (S: Scene) => {
  const n = list.length, per = isCompact(S) && n > 7 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / per), w = 1.3, h = 1.66
  people(S, {
    boxes: list.map((t, i) => { const r = Math.floor(i / per), x = (i % per) * w, y = (rows - 1 - r) * h, on = o.on?.includes(i); return { id: `c${i}`, x0: x, x1: x + 1, y0: y, y1: y + 1.36, tex: /^[A-Z]$/.test(String(t)) ? `\\text{${t}}` : String(t), texAt: "in" as const, texCol: CHALK, col: on ? BLUE : CHALK, fill: on ? 0.5 : 0.06, wait: 0.1 + i * 0.05 } }),
    view: [-0.1, per * w - 0.2, -0.1, rows * h - 0.2], r: 0.4, tap: o.tap ? "box" : null, want: o.want,
  })
}

// ── tapping every one that is wanted ─────────────────────────────────────

/** Tap all the right things on a picture, in any order: `draw` puts it up with the ones found so far, and says which can be tapped next. */
export function tapAll(id: string, text: string, right: number[], draw: (o: { on: number[]; tap: boolean; next?: number }) => (S: Scene) => void, o: { why: (i: number) => string; walk?: Walk; then?: (S: Scene) => void; wait?: number }): Beat {
  const left = (on: number[]) => right.find(i => !on.includes(i)), num = (k: string) => Number(k.slice(1))
  return tapOn(id, text, S => { pic(S); draw({ on: [], tap: true, next: right[0] })(S) }, {
    need: right.length, walk: o.walk, wait: o.wait,
    check: (_S, k) => right.includes(num(k)) || o.why(num(k)),
    each: (S, found) => { const on = found.map(num), more = left(on); draw({ on, tap: more !== undefined, next: more })(S) },
    then: o.then,
  })
}

// ── the whole bar ────────────────────────────────────────────────────────

/** One part of a bar that is 1 long: how long it is, its colour, the name under it and what is written in it. */
export interface Part { id: string; v: number; col?: string; name?: string; tex?: string; fill?: number; lit?: boolean }
export interface WholeO {
  /** the whole of it is measured: 1, over the parts that are measured (from, to, what is written) */
  one?: boolean
  over?: { from: number; to: number; tex: string; col?: string }[]
  /** room is kept for this many measures, so that the bar stays where it is when they come */
  levels?: number
  /** cut into this many equal parts */
  cells?: number
  /** counters in it: `per` in each of the first `of` cells; or in one line, a counter for each cell */
  dots?: { id?: string; per?: number; cols: (string | undefined)[]; dur?: number }
  /** something to pull at this place (0 to 1), in steps */
  grip?: number
  snap?: number
  dur?: number
}
/** A bar that is 1 long, in parts that are as long as their probabilities. */
export const whole = (parts: Part[], o: WholeO = {}) => (S: Scene) => {
  const H = isCompact(S) ? 1.75 : 1.3, levels = Math.max(o.levels ?? 0, (o.over?.length ? 1 : 0) + (o.one ? 1 : 0)), per = o.dots?.per ?? 1, r = per > 1 ? Math.min(0.3, (H / per) * 0.36) : 0.4
  let x = 0
  const boxes = parts.map(p => { const x0 = x; x = Number((x + p.v * 10).toFixed(6)); return { id: `w-${p.id}`, x0, x1: x, y0: 0, y1: H, square: true, name: p.v > 0 ? p.name : undefined, tex: p.v > 0 ? p.tex : undefined, texAt: "in" as const, texCol: CHALK, ...(p.name && p.v > 0 && p.v < 0.14 && p.name.length < 6 ? { tag: CHALK } : {}), col: p.col ?? CHALK, fill: p.fill ?? (p.col ? 0.5 : 0.05), lit: p.lit, dur: o.dur ?? (o.grip === undefined ? 0.9 : 0.12) } })
  const rule = (id: string, from: number, to: number, y: number, tex: string, col?: string) => ({ line: { id, a: [from * 10 + 0.04, y] as Vec, b: [to * 10 - 0.04, y] as Vec, heads: "both" as const, col: col ?? CHALK, w: 1.8 }, lab: { id, at: [(from + to) * 5, y + (tex.includes("frac") ? 0.85 : 0.62)] as Vec, tex, col: col ?? CHALK, size: tex.includes("frac") ? 0.95 : 1.1 } })
  const rules = [...(o.over ?? []).map((q, i) => rule(`m${i}-${q.tex}`, q.from, q.to, H + 0.4, q.tex, q.col)), ...(o.one ? [rule("one", 0, 1, H + (o.over?.length ? 2 : 0.4), "1")] : [])]
  people(S, {
    boxes, r: 0.4,
    dots: o.dots?.cols.map((col, i) => ({ id: `${o.dots!.id ?? "k"}${i}`, at: [Math.floor(i / per) + 0.5, (H * ((i % per) + 0.5)) / per] as Vec, col: col ?? CHALK, op: col ? 1 : 0.3, r, dur: o.dots!.dur })),
    lines: [...rules.map(q => q.line), ...(o.cells ? Array.from({ length: o.cells - 1 }, (_, i) => ({ id: `cut${i}`, a: [((i + 1) * 10) / o.cells!, 0] as Vec, b: [((i + 1) * 10) / o.cells!, H] as Vec, w: 1.4, col: "#a8a59c" })) : [])],
    labs: rules.map(q => q.lab),
    view: [-0.15, 10.15, -0.1, H + 0.2 + levels * 1.35],
    ...(o.grip === undefined ? {} : { grip: { at: [o.grip * 10, H / 2] as Vec, axis: "x" as const, lo: 0, hi: 10, snap: (o.snap ?? 0.05) * 10 } }),
  })
}
/** The number a grip on that bar stands at. */
export const gripV = (x: number) => Number((x / 10).toFixed(4))

/** A crowd of counters (or people) in lines of `per`, from the top left: `col` says each one's colour, and the ones without a colour are dim. */
export const crowd = (n: number, per: number, col: (i: number) => string | undefined, o: { id?: string; dur?: number } = {}) => (S: Scene) => {
  const rows = Math.ceil(n / per)
  people(S, { dots: Array.from({ length: n }, (_, i) => ({ id: `${o.id ?? "k"}${i}`, at: [i % per, rows - 1 - Math.floor(i / per)] as Vec, col: col(i) ?? "#6f6d66", dur: o.dur })), view: [-0.6, per - 0.4, -0.6, rows - 0.4], r: 0.4 })
}
