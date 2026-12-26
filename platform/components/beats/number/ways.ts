/**
 * Picking two or three with no tree given (Unit 8): each way it can happen is
 * a line of its own, and what is written on it is the working. The student
 * takes the counters out of the bag one after another to make each way, so
 * "blue, then pink" and "pink, then blue" are two lines they made themselves.
 *
 *     (blue) 4/9  ×  (pink) 3/8  =  12/72
 *     (pink) 3/9  ×  (blue) 4/8  =  12/72
 *
 * Under the lines are the things that are picked from, sorted by kind, so that
 * how many there are of each can be counted.
 *
 * An order is a list of kinds by their numbers: [0, 1] is "the first kind,
 * then the second".
 */

import type { Vec } from "../geometry"
import { type Beat, type Walk, look, slipper } from "./kit"
import { type Scene, CHALK, YELLOW, algValue, boxVal, later, startInput } from "./scene"
import { type PBox, type PDot, type PLab, people } from "./people"
import { inTable, keys, pic, speak, still } from "./stat-kit"
import { type PAsk, askP, fracOf } from "./chance"

export interface Kind {
  /** how one of them is said: "blue", "a fiction book" */
  name: string
  n: number
  /** a counter of this colour, or one with this letter on it */
  col?: string
  letter?: string
}
export interface Ways {
  /** its own letters: the lines keep their place through the beats */
  id: string
  kinds: Kind[]
  /** the first one is put back before the next */
  back?: boolean
  /** they are in a bag */
  bag?: boolean
  /** they are printed in one line, in this order (their letters) */
  line?: string
}
export type Order = number[]

// (values are rounded to nine places, so a few of them together can be a little out)
const near = (a: number, b: number) => Math.abs(a - b) < 1e-8
const val = (p: string) => algValue(p, {}) ?? NaN
const all = (W: Ways) => W.kinds.reduce((s, k) => s + k.n, 0)
/** The probabilities along an order, as they are typed: ["4÷9", "3÷8"]. */
const along = (W: Ways, w: Order, back = W.back): string[] => w.map((k, i) => `${W.kinds[k].n - (back ? 0 : w.slice(0, i).filter(q => q === k).length)}÷${all(W) - (back ? 0 : i)}`)
const prod = (W: Ways, w: Order, back?: boolean) => along(W, w, back).join("×")
const small = (p: string) => { const m = /^(\d+)÷(\d+)$/.exec(p); return m ? `\\tfrac{${m[1]}}{${m[2]}}` : p }
/** What an order comes to, as it comes out of the multiplying: 12/72. */
const worth = (W: Ways, w: Order) => { const f = fracOf(prod(W, w))!; return `\\tfrac{${f[0]}}{${f[1]}}` }
/** "blue, then pink" */
export const orderName = (W: Ways, w: Order) => w.map(k => W.kinds[k].name).join(", then ")

// ── drawing it ───────────────────────────────────────────────────────────

export interface Line {
  w: Order
  /** how many places there are, when it isn't full yet */
  places?: number
  /** the probabilities that are written (left out: all of them) */
  has?: (i: number) => boolean
  /** the student types on these places */
  typed?: number[]
  /** what it comes to is written at its end */
  sum?: boolean
  lit?: boolean
}
export interface WaysO {
  lines?: Line[]
  /** room is kept for this many lines, so that nothing moves when they come */
  room?: number
  /** only the counters and what they come to (there are many lines) */
  short?: boolean
  /** picks that are out of the bag: their places are left empty */
  out?: Order
  tap?: boolean
  want?: number
  dur?: number
}
const R = 0.42, STEP = 0.98, CELL = 3.15, ROW = 1.62, BOX: Vec = [1.35, 1.3]
/** Which counter is in which place of the bag now, and the ones that lie on the lines (they keep their own ids when they move). */
interface Kept { bag: string[][]; on: Record<string, string>; next: number }
const kept = (S: Scene, W: Ways): Kept => (S.saved[`ways-${W.id}`] ??= { bag: W.kinds.map((k, i) => Array.from({ length: k.n }, (_, j) => `${W.id}k${i}-${j}`)), on: {}, next: 0 }) as Kept
/** These ways in the order the student made them (left out: they made none). */
const asMade = (S: Scene, W: Ways, orders: Order[]): Order[] => { const m = S.saved[`made-${W.id}`] as Order[] | undefined; return m?.length === orders.length ? m : orders }
const face = (k: Kind): Partial<PDot> => (k.col ? { col: k.col } : { empty: true, col: CHALK, tex: k.letter ? `\\text{${k.letter}}` : undefined })

/** Where each thing in the bag lies: sorted by kind, two or three lines of them; or all in one line, as printed. */
function lie(W: Ways): { at: Vec[][]; w: number; h: number } {
  if (W.line) {
    const seen = W.kinds.map(() => 0), at: Vec[][] = W.kinds.map(() => [])
    ;[...W.line].forEach((c, i) => { const k = W.kinds.findIndex(q => q.letter === c); at[k][seen[k]++] = [i * STEP + R, R] })
    return { at, w: W.line.length * STEP, h: 2 * R }
  }
  const N = all(W), deep = N > 18 ? 3 : N > 5 ? 2 : 1
  let x = R
  const at = W.kinds.map(k => {
    const per = Math.ceil(k.n / deep), mine = Array.from({ length: k.n }, (_, j): Vec => [x + (j % per) * STEP, (deep - 1 - Math.floor(j / per)) * STEP + R])
    x += per * STEP + 0.55
    return mine
  })
  return { at, w: x - 0.55 - R, h: deep * STEP }
}

export const ways = (W: Ways, o: WaysO = {}) => (S: Scene) => {
  const K = kept(S, W), lines = o.lines ?? [], k = Math.max(2, ...lines.map(l => l.places ?? l.w.length)), room = Math.max(o.room ?? 0, lines.length)
  // (many lines: two beside each other)
  const cols = o.short && room > 3 ? 2 : 1, rows = Math.ceil(room / cols), oneW = o.short ? k * 1.15 + 2.6 : (k - 1) * CELL + 2.4 + 2.6, wide = cols * oneW
  const L = lie(W), pad = W.bag ? 0.75 : 0.1, trayW = L.w + 2 * pad, full = Math.max(wide, trayW), top = L.h + (W.bag ? 1.6 : 0.75)
  const dots: (PDot & { wait?: number; dur?: number })[] = [], labs: (PLab & { wait?: number })[] = [], boxes: PBox[] = []
  const dx = (full - L.w) / 2, gone = W.kinds.map((_, i) => (o.out ?? []).filter(q => q === i).length)
  W.kinds.forEach((kind, i) => L.at[i].forEach((p, j) => {
    const id = K.bag[i][j], at: Vec = [p[0] + dx, p[1]]
    // (the last ones of a kind are the ones that are out)
    if (id === "") return
    if (j >= kind.n - gone[i]) { dots.push({ id: `_${W.id}e${i}-${j}`, at, r: R, empty: true, col: "#4a4d52", wait: 0.2 }); return }
    dots.push({ id, at, r: R, ...face(kind), dur: o.dur })
  }))
  if (W.bag) boxes.push({ id: `_${W.id}bag`, bag: true, x0: dx - pad, x1: dx + L.w + pad, y0: -0.45, y1: L.h + 0.95, fill: 0.07 })
  const x00 = (full - wide) / 2 + (o.short ? 0.3 : 0)
  lines.forEach((l, r) => {
    const x0 = x00 + (r % cols) * oneW, y = top + (rows - 1 - Math.floor(r / cols)) * ROW + ROW / 2, col = l.lit ? YELLOW : CHALK, places = l.places ?? l.w.length, step = o.short ? 1.15 : CELL
    for (let i = 0; i < places; i++) {
      const at: Vec = [x0 + 0.5 + i * step, y], kind = l.w[i] === undefined ? null : W.kinds[l.w[i]], key = `${r}.${i}`
      if (!kind) { dots.push({ id: `_${W.id}p${key}`, at, r: R, empty: true, col: "#6d6f73", wait: 0.15 }); continue }
      dots.push({ id: K.on[key] ?? `_${W.id}o${key}`, at, r: R, ...face(kind), dur: 0.8, ...(K.on[key] ? {} : { wait: 0.1 + i * 0.15 }) })
      if (o.short) continue
      const fx = at[0] + 1.32, typed = l.typed?.indexOf(i) ?? -1
      if (typed >= 0) boxes.push({ id: `${W.id}t${key}`, x0: fx - BOX[0] / 2, x1: fx + BOX[0] / 2, y0: y - BOX[1] / 2, y1: y + BOX[1] / 2, cell: true, edge: false, fill: 0, box: typed })
      else if (l.has?.(i) ?? true) labs.push({ id: `${W.id}f${key}`, at: [fx, y], tex: small(along(W, l.w)[i]), size: 1.8, fit: 1.12, col, wait: 0.3 + i * 0.25 })
      if (i < places - 1 && (l.typed || (l.has?.(i) ?? true))) labs.push({ id: `${W.id}x${key}`, at: [at[0] + 2.2, y], tex: "\\times", size: 1.1, fit: 0.6, col, wait: 0.4 + i * 0.25 })
    }
    if (l.sum) {
      const x = x0 + (places - 1) * step + (o.short ? 1.3 : 2.6)
      labs.push({ id: `${W.id}s${r}`, at: [x, y], tex: "=", size: 1.1, fit: 0.6, col, wait: 0.5 }, { id: `${W.id}v${r}`, at: [x + 1.05, y], tex: worth(W, l.w), size: 1.8, fit: 1.12, col, wait: 0.7 })
    }
  })
  const tapped = o.want === undefined ? undefined : `dot:${K.bag[o.want].filter(q => q).at(-1)}`
  people(S, { dots, labs, boxes, r: R, tap: o.tap ? "dot" : null, only: o.tap ? K.bag.flat().filter(q => q) : undefined, want: tapped, view: [-0.1, full + 0.1, W.bag ? -0.55 : -0.1, top + Math.max(rows, rows ? 1 : 0) * ROW] })
}

// ── making the orders ────────────────────────────────────────────────────

/** The student takes things out one after another until every way in `want` is there, in the order they like. */
export function makeWays(id: string, text: string, W: Ways, want: Order[], o: {
  /** what to say when the next one can't be this kind (the kinds so far, with it) */
  why: (w: Order) => string
  /** said after each way that is made, and at the end */
  next?: string
  says?: string
  walk: Walk
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  const starts = (w: Order, p: Order) => p.every((q, i) => w[i] === q)
  return {
    id, say: text,
    enter: S => {
      pic(S)
      delete S.saved[`ways-${W.id}`]
      delete S.saved[`made-${W.id}`]
      const slip = slipper(o.walk), done: Order[] = [], len = want[0].length
      let cur: Order = [], busy = false
      const left = () => want.filter(w => !done.includes(w)), can = (p: Order) => left().find(w => starts(w, p))
      const draw = (S2: Scene, tap: boolean) => {
        const next = can(cur)
        ways(W, { lines: [...done.map(w => ({ w, has: () => false })), ...(next ? [{ w: [...cur], places: len, has: () => false }] : [])], room: want.length, tap, want: tap ? next?.[cur.length] : undefined, dur: 0.6 })(S2)
        if (tap) S2.people!.onTap = on
      }
      const on = (S2: Scene, key: string) => {
        const K = kept(S2, W), k = K.bag.findIndex(b => b.includes(key))
        if (k < 0 || busy || S2.got.has("tapped")) return
        const p = [...cur, k]
        if (!can(p)) { slip(S2, want.some(w => starts(w, p)) ? "You have that one already. Start with a different one." : o.why(p)); return }
        S2.note = null
        S2.touched = "graph"
        const j = K.bag[k].indexOf(key)
        K.bag[k][j] = ""
        K.on[`${done.length}.${cur.length}`] = key
        cur = p
        if (cur.length < len) { draw(S2, true); return }
        // one way is there: it stays, and the bag fills up again
        busy = true
        S2.flashGood = 1
        const made = left().find(w => starts(w, cur))!
        ways(W, { lines: [...done, made].map(w => ({ w, has: () => false })), room: want.length, dur: 0.6 })(S2)
        done.push(made)
        cur = []
        later(S2, 1.1, S3 => {
          K.next++
          K.bag = W.kinds.map((q, i) => K.bag[i].map((d, m) => d || `${W.id}k${i}-${m}-${K.next}`))
          busy = false
          const more = left().length > 0
          draw(S3, more)
          if (!more) S3.saved[`made-${W.id}`] = [...done]
          if (more) { if (o.next) speak(S3, o.next) } else { still(S3); if (o.says) speak(S3, o.says); o.then?.(S3); S3.got.add("tapped") }
        })
      }
      draw(S, true)
      look(S)
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3200,
  }
}

// ── the numbers on them ──────────────────────────────────────────────────

/** Write the probabilities on the lines: `typed` is [line, place] for each box, in the order they are filled in. */
export function fillWays(id: string, text: string, W: Ways, orders0: Order[], typed: [number, number][], o: {
  /** the ones that are there already */
  has?: (r: number, i: number) => boolean
  /** this many of the first line are out of the bag */
  gone?: number
  walk: Walk
  /** what each line comes to is written once it is right */
  sums?: number[]
  /** lines whose sum is there already */
  had?: number[]
  says?: string
  wait?: number
}): Beat {
  let orders = orders0
  const out = () => orders[0].slice(0, o.gone ?? 0)
  const lines = (sums: number[], done: boolean): Line[] => orders.map((w, r) => { const mine = typed.filter(t => t[0] === r).map(t => t[1]); return { w, sum: sums.includes(r), has: i => (done && mine.includes(i)) || (o.has?.(r, i) ?? false), ...(done || !mine.length ? {} : { typed: w.map((_, i) => i).filter(i => mine.includes(i)) }) } })
  const shift = (all0: Line[]) => { let n = 0; for (const l of all0) if (l.typed) { const from = n; n += l.typed.length; l.typed = l.typed.flatMap((v, i) => (i ? [v] : [...Array.from({ length: from }, () => -1), v])) } return all0 }
  return {
    id, say: text,
    enter: S => {
      inTable(S)
      orders = asMade(S, W, orders0)
      ways(W, { lines: shift(lines(o.had ?? [], false)), out: out() })(S)
      const want = typed.map(([r, i]) => along(W, orders[r])[i])
      startInput(S, {
        kind: "multi", full: true, boxes: typed.map(() => ""), answer: val(want[0]), typed: want.join("\n"), boxDec: typed.map(() => true),
        check: (_S, inp) => {
          const vals = inp.boxes.map(boxVal), bad = vals.findIndex((v, i) => !near(v, val(want[i])))
          return bad < 0 ? { v: "right" } : { v: "wrong", say: why(W, orders[typed[bad][0]], typed[bad][1], vals[bad]), ok: vals.flatMap((v, i) => (near(v, val(want[i])) ? [i] : [])) }
        },
        onRight: S2 => {
          S2.touched = "graph"
          if (o.says) speak(S2, o.says)
          if (o.sums?.length) later(S2, 0.8, S3 => { const inp = S3.input; ways(W, { lines: lines([...(o.had ?? []), ...o.sums!], true), out: out() })(S3); S3.input = inp })
        },
      })
      look(S, ["keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: o.wait ?? 3000,
    walk: o.walk,
  }
}
/** What a wrong probability at place i of an order shows. */
function why(W: Ways, w: Order, i: number, v: number): string {
  const N = all(W), k = W.kinds[w[i]], used = w.slice(0, i).filter(q => q === w[i]).length, n = N - i
  if (v > 1) return "A probability is never more than $1$."
  if (!W.back && i) {
    if (near(v, (k.n - used) / N) || near(v, k.n / N)) return `${i === 1 ? "One is" : `$${i}$ are`} out by now, so there are $${n}$ left, not $${N}$.`
    if (used && near(v, k.n / n)) return `${used === 1 ? "One" : `$${used}$`} of them ${used === 1 ? "is" : "are"} out already. How many like that are left?`
    if (!used && near(v, (k.n - 1) / n)) return `The ones that are out are different. All $${k.n}$ of these are still there.`
    if (near(v, (k.n - used) / (N - i + 1))) return `Count what is left again. There are $${n}$ now.`
  }
  const other = W.kinds.find(q => q !== k && near(v, q.n / n))
  if (other) return `That is for “${other.name}”. This one is “${k.name}”.`
  return `How many are “${k.name}”, and how many are there altogether by then?`
}

// ── the answer ───────────────────────────────────────────────────────────

/**
 * The probability of what these ways give together. One way worked out on its own is right as far as it goes: it gets a
 * line of its own, and the student goes on. Taking the ways that are not wanted away from 1 is just as good (`rest`).
 */
export function askWays(id: string, text: string, W: Ways, want: Order[], o: Omit<PAsk, "answer" | "walk" | "other" | "slips" | "carry" | "raw"> & {
  /** the lines are there already, all worked out (`shown`: these) */
  shown?: boolean | number[]
  /** the ways that are not wanted, where taking them from 1 is a good way; and what they are called */
  rest?: { orders: Order[]; name: string }
  more?: string
  slips?: { v: string; say: string }[]
  other?: string
  walk?: Walk
  says?: string
  short?: boolean
  /** something else than the counters is on the board (a table), and no lines are written on it */
  board?: (S: Scene) => void
}): Beat {
  const v = (w: Order) => val(prod(W, w)), total = want.reduce((s, w) => s + v(w), 0), n = want[0].length
  // (which ways the student has: 0, 1, … of `want`; -1, -2, … of the rest)
  let got: number[] = [], mine = want
  const rest = o.rest?.orders ?? [], of = (g: number) => (g < 0 ? rest[-1 - g] : mine[g])
  const draw = (S: Scene, g: number[]) => {
    if (o.board) return
    const up = Array.isArray(o.shown) ? o.shown : o.shown ? want.map((_, i) => i) : [], show = [...new Set([...up, ...g])]
    ways(W, { lines: show.map(q => ({ w: of(q), sum: true })), room: Math.min(o.short ? 6 : 3, want.length), short: o.short })(S)
  }
  const slips = [...(o.slips ?? [])], slip = (x: number, say: string) => { if (x > 0 && !near(x, total) && !want.some(w => near(x, v(w)))) slips.push({ v: String(Number(x.toFixed(9))), say }) }
  if (!W.back) slip(want.reduce((s, w) => s + val(prod(W, w, true)), 0), "That is with each one put back. Here they stay out.")
  if (!W.back) for (const w of want) slip(val(prod(W, w, true)), "That is with the first one put back. Here it stays out.")
  for (const w of want) slip(along(W, w).reduce((s, p) => s + val(p), 0), `That adds them. For one *and then* another, you multiply.`)
  slip(want.reduce((s, w) => s * v(w), 1), "Each of these ways gives what you want, so add them.")
  if (!o.rest) slip(1 - total, "That is the probability that it does *not* happen.")
  const named = (gs: number[]) => (gs.length === 1 ? orderName(W, of(gs[0])) : gs.length === 2 ? gs.map(g => `“${orderName(W, of(g))}”`).join(" and ") : `${gs.length} of the ways`)
  const pick = (x: number, from: number[]): number[] | null => {
    // the fewest ways that come to this together
    for (let size = 1; size <= from.length; size++) {
      const go = (i: number, left: number, sum: number, on: number[]): number[] | null => { if (!left) return near(sum, x) ? on : null; for (let j = i; j <= from.length - left; j++) { const r = go(j + 1, left - 1, sum + v(of(from[j])), [...on, from[j]]); if (r) return r } return null }
      const r = go(0, size, 0, [])
      if (r) return r
    }
    return null
  }
  return askP(id, text, S => { got = []; mine = asMade(S, W, want); keys(S); if (o.board) o.board(S); else draw(S, []) }, {
    ...o, slips, raw: true, answer: fracOf(want.map(w => prod(W, w)).join("+"))!, typed: o.lowest ? undefined : want.map(w => prod(W, w)).join("+"),
    other: o.other ?? (want.length === 1 ? `What is the probability of the first one? Then of the next one, with one gone?` : `Work out one way first. What comes first, and what comes next?`),
    walk: o.walk ?? [
      { say: `Think of one way it can happen. What could the ${n === 2 ? "first one and the second one" : "three of them"} be?` },
      { say: want.length === 1 ? `It is ${orderName(W, want[0])}.` : `One way is ${orderName(W, want[0])}.`, show: S => draw(S, [0]) },
      { say: want.length === 1 ? "Multiply those numbers." : `There ${want.length === 2 ? "is one more way" : `are ${want.length - 1} more ways`}. Work out each one, then add.` },
    ],
    carry: (S, _t, x) => {
      // (all the ways that are not wanted, together: that is what it is, unless they are adding up the wanted ones already)
      const none = rest.length > 0 && !got.some(g => g >= 0) && near(x, rest.reduce((s, w) => s + v(w), 0))
      if (want.length > 1 && !none) {
        // a new way or two; or what they have with a new one added to it
        const have = got.filter(g => g >= 0), left = want.map((_, i) => i).filter(i => !have.includes(i)), alone = pick(x, left), on = have.length ? pick(x - have.reduce((s, g) => s + v(of(g)), 0), left) : null
        const hit = on && (!alone || on.length < alone.length) ? on : alone, told = hit === on && on ? [...have, ...on] : hit
        if (hit && told && hit.length < want.length) {
          got = [...have, ...hit]
          draw(S, got)
          return got.length < want.length ? `Yes, that is ${named(told)}. ${o.more ?? "What other way is there?"}` : "Now you have every way. Add them together."
        }
      }
      if (o.rest) {
        const left = rest.map((_, i) => -1 - i), hit = pick(x, left)
        if (hit) {
          got = [...got.filter(g => g < 0 && !hit.includes(g)), ...hit]
          draw(S, got)
          return got.length === rest.length ? `That is the probability of ${o.rest.name}. Now take it away from $1$.` : `That is only ${named(hit)}. What else gives ${o.rest.name}?`
        }
      }
      return null
    },
    then: S => {
      // (a line for every way, the ones they worked out first)
      if (!got.some(g => g < 0)) draw(S, [...got, ...want.map((_, i) => i).filter(i => !got.includes(i))])
      if (o.says) speak(S, o.says)
      o.then?.(S)
    },
  })
}
