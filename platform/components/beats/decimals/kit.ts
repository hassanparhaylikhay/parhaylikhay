/**
 * Beat makers for the decimals lessons: watch beats, typed answers (a
 * number or a fraction's two boxes), word picks, tapping a digit in the
 * working, and numbers written digit by digit so each digit can glide.
 */

import type { BeatOf } from "../beat"
import type { WalkStep } from "../walk"
import { atom, row, op, frac, eqSlow, type ENode } from "../equation"
import {
  type Scene, type VisKey, type NLine, CHALK, PINK, GREEN, QUIET, ORANGE, show, say, later, gcd, startInput, choose, decTex, placeCol, focusBox, lineOf, blocksOf, addPt,
} from "./scene"

export type Beat = BeatOf<Scene>
export type Walk = WalkStep<Scene>[]

export const look = (S: Scene, more: VisKey[] = []) => show(S, ["board", ...more])
export const watch = (id: string, say0: string, enter: (S: Scene) => void, after = 2.2): Beat => ({ id, say: say0, enter: S => { enter(S); if (S.vis.board.t === 0) look(S, S.eqFn ? ["eq"] : []) }, cta: "", ctaAfter: after })

/**
 * A number written digit by digit, each in its place's colour, with ids by
 * place (`${id}k0` the ones, `${id}k1` the tenths, `${id}pt` the point), so
 * the same place glides when the number changes.
 */
export function numRow(id: string, s: string, o: { pulse?: (k: number | "pt") => boolean; col?: string; grab?: boolean; dots?: number[]; more?: boolean } = {}): ENode {
  const [w, f = ""] = s.split(".")
  const items: ENode[] = []
  for (let i = 0; i < w.length; i++) {
    const k = -(w.length - 1 - i)
    items.push(atom(`${id}k${k}`, w[i], { col: o.col ?? placeCol(k), pulse: o.pulse?.(k) }))
  }
  // the point is tiny, so it glows brighter when it is the thing to look at
  if (s.includes(".")) items.push(atom(`${id}pt`, ".", { col: o.col ?? CHALK, pulse: o.pulse?.("pt") ? "bright" : false }))
  // a digit with a dot over it repeats for ever
  for (let i = 0; i < f.length; i++) items.push(atom(`${id}k${i + 1}`, o.dots?.includes(i + 1) ? `\\dot{${f[i]}}` : f[i], { col: o.col ?? placeCol(i + 1), pulse: o.pulse?.(i + 1) }))
  // it goes on: "…"
  if (o.more) items.push(atom(`${id}more`, "\\ldots", { col: QUIET }))
  return row(items, 0.02)
}

/** Lines stacked one under another (the working so far over the line asked about). */
export const stack = (id: string, top: ENode, bottom: ENode): ENode => frac(id, top, bottom, "rgba(0,0,0,0)")

/** The answer box, for an equation's tail. */
export const boxNode = (S: Scene, id = "box"): ENode => ({ k: "box", id, tex: S.input ? decTex(S.input.value) : "", state: S.input?.state ?? "idle", wrongAt: S.input?.wrongAt ?? -9 })

/** A fraction's two boxes: the one being typed in shows its caret; the other breathes until it is reached. */
export function fracBoxes(S: Scene): ENode {
  const inp = S.input!
  const st = inp.state
  const b = (id: string, h: "top" | "bot"): ENode => ({ k: "box", id, tex: inp[h], state: inp.done === h && inp[h] ? "right" : st, wrongAt: inp.done === h ? -9 : inp.wrongAt, slot: inp.focus !== h && !inp[h] && st !== "wrong" })
  return frac("fb", b("bt", "top"), b("bb", "bot"))
}

/**
 * A number to type: `lead = [box]`, or a box on its own under `above`. Right
 * exactly (0.50 counts as 0.5). `shown` is the answer as it is written
 * when right.
 */
export function ask(id: string, text: string, board0: (S: Scene) => void, o: {
  answer: number
  shown?: string
  lead?: string
  /** a number in front of = written digit by digit */
  leadNum?: string
  slips?: { v: number | string; say: string }[]
  walk: Walk
  then?: (S: Scene) => void
  above?: (S: Scene) => ENode
  after?: string
  guess?: boolean
  /** the whole line, built round the box (20 × [ ] = 100) */
  form?: (S: Scene, box: ENode) => ENode
  /** digits after the point the answer must have (8.0, not 8) */
  places?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      startInput(S, { answer: o.answer, slips: o.slips, guess: o.guess, places: o.places, typed: o.shown, onRight: S2 => o.then?.(S2) })
      S.eqFn = S2 => {
        // the box stays, green once right, with the digits as the student typed them
        const lead: ENode[] = o.leadNum ? [numRow("ql", o.leadNum), op("eq", "=")] : o.lead ? [atom("ql", o.lead), op("eq", "=")] : []
        const tail = o.after ? [atom("qt", o.after)] : []
        const line = o.form ? o.form(S2, boxNode(S2)) : row([...lead, boxNode(S2), ...tail])
        return o.above ? stack("work", o.above(S2), line) : line
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right" || (!!o.guess && S.input?.state === "guessed"),
    advanceAfter: 1900,
    walk: o.walk,
  }
}

// ── making a fraction smaller, one step at a time ────────────────────────

type Pair = [number, number]
/** The fractions so far in a beat (the first is the one the student typed), kept in `S.vals`. */
export function chainPairs(S: Scene): Pair[] {
  return Array.from({ length: S.vals.cn ?? 0 }, (_, i) => [S.vals[`ct${i}`], S.vals[`cb${i}`]] as Pair)
}
function pushPair(S: Scene, [t, b]: Pair) {
  const n = S.vals.cn ?? 0
  S.vals[`ct${n}`] = t
  S.vals[`cb${n}`] = b
  S.vals.cn = n + 1
}
/**
 * A fraction divided down: each one joined to the next by what both were
 * divided by (orange), and two boxes after the last for the next number.
 * Only the last `keep` fractions show, so it fits a phone.
 */
export function chainRow(pairs: Pair[], o: { boxes?: [ENode, ENode]; keep?: number; pulseLast?: boolean } = {}): ENode {
  const items: ENode[] = []
  const from = Math.max(0, pairs.length - (o.keep ?? 3))
  pairs.forEach(([t, b], i) => {
    if (i < from) return
    if (i > from) {
      const by = pairs[i - 1][0] / t
      items.push(stack(`cdv${i}`, atom(`cdvt${i}`, `\\div ${by}`, { col: ORANGE, scale: 0.72 }), atom(`cdvb${i}`, `\\div ${by}`, { col: ORANGE, scale: 0.72 })))
      items.push(op(`ce${i}`, "="))
    }
    const last = i === pairs.length - 1 && !!o.pulseLast
    items.push(frac(`cf${i}`, atom(`cft${i}`, String(t), { pulse: last }), atom(`cfb${i}`, String(b), { pulse: last })))
  })
  if (o.boxes) items.push(stack("cdq", row([op("cdqt", "\\div"), o.boxes[0]]), row([op("cdqb", "\\div"), o.boxes[1]])))
  return row(items)
}
/** What to say about a number that does not go into both. */
export function notBoth(v: number, t: number, b: number): string {
  if (!Number.isInteger(v)) return "Use a whole number."
  if (v === 1) return "$1$ goes into every number, so it changes nothing. Find a bigger one."
  if (v === 0) return "Nothing can be divided by $0$."
  if (t % v && b % v) return `$${v}$ doesn't go into $${t}$ or $${b}$.`
  if (t % v) return `$${v}$ goes into $${b}$, but not into $${t}$.`
  return `$${v}$ goes into $${t}$, but not into $${b}$.`
}
export const smallestBoth = (t: number, b: number) => { for (let v = 2; v <= Math.min(t, b); v++) if (t % v === 0 && b % v === 0) return v; return 1 }

/**
 * The next step down: type a number that goes into both the top and the
 * bottom of the last fraction (both boxes fill together); both are divided
 * by it and the new fraction joins the working. When nothing else goes into
 * both, it is in its lowest terms and the beat is done.
 */
function divideStep(S: Scene, then?: (S: Scene) => void) {
  const pairs = chainPairs(S)
  const [t, b] = pairs[pairs.length - 1]
  if (gcd(t, b) === 1) {
    S.got.add("fracDone")
    S.input = null
    S.flashGood = 1
    S.touched = "eq"
    S.vals.cpulse = 1
    say(S, `Nothing else goes into both $${t}$ and $${b}$, so it is in its lowest terms.`, "calm", 600)
    look(S, ["eq"])
    then?.(S)
    return
  }
  S.vals.cpush = 0
  startInput(S, {
    // the biggest number that goes into both: the numbers just above it go into only one of them, so a test's wrong guesses are wrong
    answer: gcd(t, b), typed: String(smallestBoth(t, b)),
    accept: v => Number.isInteger(v) && v > 1 && t % v === 0 && b % v === 0,
    onWrong: (S2, v) => say(S2, notBoth(v, t, b), "wrong", 4.6),
    onRight: S2 => {
      const v = Number(S2.input!.value)
      S2.note = null
      later(S2, 0.7, S3 => {
        pushPair(S3, [t / v, b / v])
        S3.vals.cpush = 1
        eqSlow(S3.eq, 1.3)
        later(S3, 1.6, S4 => divideStep(S4, then))
      })
    },
  })
  say(S, pairs.length === 1 ? `That's the right size. Now make it smaller: what number goes into both $${t}$ and $${b}$?` : `Something still goes into both $${t}$ and $${b}$. Which number?`, "calm", 600)
  look(S, ["eq", "keypad"])
}

/**
 * A fraction to type, top then bottom: `lead = [ ]/[ ]`. Any fraction equal
 * to `answer` is right. With `lowest`, one that is the right size but can go
 * lower is a good first step, never wrong: the student then divides it down,
 * a number that goes into both at a time, until it is in its lowest terms.
 */
export function askFrac(id: string, text: string, board0: (S: Scene) => void, o: {
  answer: number
  lead: string
  /** the answer as typed: "7\n100" */
  typed: string
  slips?: { v: string; say: string }[]
  walk: Walk
  then?: (S: Scene) => void
  /** it must be in its lowest terms */
  lowest?: boolean
  /** the working so far, kept over the line asked about */
  above?: (S: Scene) => ENode
  /** the lead as a piece of working of its own (a fraction) instead of `lead` */
  leadNode?: () => ENode
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      S.vals.cn = 0
      startInput(S, {
        kind: "frac", answer: o.answer, typed: o.typed, slips: o.slips, lowest: o.lowest,
        onRight: S2 => { S2.got.add("fracDone"); o.then?.(S2) },
        onNotLowest: (S2, t, b) => later(S2, 0.9, S3 => { S3.vals.cn = 0; pushPair(S3, [t, b]); eqSlow(S3.eq, 1.1); divideStep(S3, o.then) }),
      })
      S.atomTaps = ["bt", "bb"]
      S.onAtomTap = (S2, k) => focusBox(S2, k === "bb" ? "bot" : "top")
      S.eqFn = S2 => {
        const lead = [o.leadNode ? o.leadNode() : atom("ql", o.lead), op("eq", "=")]
        const pairs = chainPairs(S2)
        const tail = pairs.length
          ? chainRow(pairs, { boxes: S2.vals.cpush || S2.got.has("fracDone") ? undefined : [boxNode(S2, "box"), boxNode(S2, "box2")], pulseLast: !!S2.vals.cpulse })
          : fracBoxes(S2)
        const line = row([...lead, tail])
        return o.above ? stack("work", o.above(S2), line) : line
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.got.has("fracDone"),
    advanceAfter: 2600,
    walk: o.walk,
  }
}

/**
 * Pick one of a few words. `notes` say why a wrong one is wrong; with
 * `guess` any pick is taken ("Spot on." or "Let's see.") and `then` shows.
 */
export function pickBeat(id: string, text: string, board0: (S: Scene) => void, o: {
  options: string[]
  answer: number
  notes?: Record<number, string>
  guess?: boolean
  then?: (S: Scene, k: number) => void
  rightNote?: string
  after?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      // `then` may redraw the whole board (which clears what the beat has noted), so it goes first
      choose(S, o.options, o.answer, (S2, k, right) => {
        const ch = S2.choice, before = S2.note
        if (o.guess) {
          o.then?.(S2, k)
          S2.choice = ch
          // a note of its own from `then` wins over the plain one
          if (S2.note === before || !S2.note) say(S2, k === o.answer ? "Spot on." : "Let's see.", "calm", 2.6)
          S2.got.add("picked")
          return
        }
        if (!right) { say(S2, o.notes?.[k] ?? "Not that one.", "wrong", 4.2); return }
        o.then?.(S2, k)
        S2.choice = ch
        if (o.rightNote) say(S2, o.rightNote, "calm", 600)
        else if (S2.note === before) S2.note = null
        S2.got.add("picked")
        S2.touched = "eq"
      }, !!o.guess)
      look(S, ["chips", ...(S.eqFn ? (["eq"] as VisKey[]) : [])])
    },
    done: S => S.got.has("picked"),
    advanceAfter: o.after ?? 2600,
  }
}

/** Tap one digit of a number written in the working (any of `want`, if it is a list). */
export function tapDigit(id: string, text: string, board0: (S: Scene) => void, o: {
  num: string
  want: number | number[]
  notes: Record<number, string>
  then?: (S: Scene) => void
  /** the number goes on ("…" after it) */
  more?: boolean
  rightNote?: string
}): Beat {
  const wants = Array.isArray(o.want) ? o.want : [o.want]
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const ids: string[] = []
      const [w, f = ""] = o.num.split(".")
      for (let i = 0; i < w.length; i++) ids.push(`tdk${-(w.length - 1 - i)}`)
      for (let i = 0; i < f.length; i++) ids.push(`tdk${i + 1}`)
      S.atomTaps = ids
      S.vals.tapped = 99
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("done")) return
        const k = Number(aid.slice(3))
        if (wants.includes(k)) {
          S2.got.add("done"); S2.vals.tapped = k; S2.note = null; S2.flashGood = 1; S2.touched = "eq"
          o.then?.(S2)
          if (o.rightNote) say(S2, o.rightNote, "calm", 600)
          return
        }
        S2.vals.wrong = k
        say(S2, o.notes[k] ?? "Not that one.", "wrong", 4.2)
      }
      S.eqFn = S2 => numRow("td", o.num, { more: o.more, pulse: k => (S2.got.has("done") && (k === S2.vals.tapped || (typeof k === "number" && wants.includes(k)))) })
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 2000,
  }
}

// ── small board pieces ───────────────────────────────────────────────────

/** Put a band on a line (replacing one with the same id): it grows from where it was drawn, or from `from`. */
export function band(l: NLine, b: { id: string; from: number; to: number; col: string; count?: number; countCol?: string; op?: number; pulse?: boolean }, from?: number) {
  const had = l.bands.find(x => x.id === b.id)
  l.bands = [...l.bands.filter(x => x.id !== b.id), { ...b, toD: from ?? had?.toD ?? l.mem[`band:${b.id}`] ?? b.to }]
}
/** Light a block set to `lit` hundredths (it grows to it). */
export const light = (S: Scene, id: string, lit: number) => { const b = blocksOf(S, id); if (b) b.lit = lit }
/** A pink "?" point to find on a line. */
export const qPt = (S: Scene, lineId: string, v: number) => {
  const l = lineOf(S, lineId)
  if (l) addPt(l, { id: "q", v, col: PINK, tex: "?" })
}
export { decTex }

/** A few numbers in a row, any of which can be tapped (the first is written with ids n0k0, n0pt, n0k1, ...). */
export function numsRow(nums: string[], o: { pulse?: (i: number) => boolean } = {}): ENode {
  const items: ENode[] = []
  nums.forEach((n, i) => {
    if (i) items.push(atom(`sp${i}`, "\\qquad"))
    items.push(numRow(`n${i}`, n, { pulse: () => !!o.pulse?.(i) }))
  })
  return row(items, 0.02)
}
/** Which number of a numsRow a piece belongs to. */
export const numOfAtom = (id: string) => Number(/^n(\d+)/.exec(id)?.[1] ?? -1)
/** The pieces of a numsRow (all of them can be tapped). */
function numsIds(nums: string[]): string[] {
  const ids: string[] = []
  nums.forEach((n, i) => {
    const [w, f = ""] = n.split(".")
    for (let k = 0; k < w.length; k++) ids.push(`n${i}k${-(w.length - 1 - k)}`)
    if (n.includes(".")) ids.push(`n${i}pt`)
    for (let k = 0; k < f.length; k++) ids.push(`n${i}k${k + 1}`)
  })
  return ids
}

/**
 * Tap one of a few numbers (the bigger one, say). A wrong tap gets its note
 * and `help` puts a picture up; the right one is lit, and the picture shows
 * then too, so the student sees why.
 */
export function tapNumber(id: string, text: string, board0: (S: Scene) => void, o: {
  nums: string[]
  want: number
  wrong: string
  help?: (S: Scene) => void
  rightNote?: string
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      S.atomTaps = numsIds(o.nums)
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("done")) return
        const i = numOfAtom(aid)
        if (i === o.want) {
          S2.got.add("done")
          S2.touched = "eq"
          S2.flashGood = 1
          say(S2, o.rightNote ?? "Spot on.", "calm", 600)
          o.help?.(S2)
          return
        }
        say(S2, o.wrong, "wrong", 4.6)
        o.help?.(S2)
      }
      S.eqFn = S2 => numsRow(o.nums, { pulse: i => S2.got.has("done") && i === o.want })
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 2800,
  }
}

/**
 * Put cards in order by tapping them, smallest first: each one tapped flies
 * down into the next place in the row. A card that is not the smallest left
 * gets a note.
 */
export function orderBeat(id: string, text: string, board0: (S: Scene) => void, o: {
  cards: { key: string; tex: string; v: number }[]
  wrong: string
  help?: (S: Scene) => void
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const placed: string[] = []
      S.vals.placed = 0
      S.atomTaps = o.cards.map(cd => `c-${cd.key}`)
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("done")) return
        const key = aid.slice(2)
        if (placed.includes(key)) return
        const left = o.cards.filter(cd => !placed.includes(cd.key))
        const min = Math.min(...left.map(cd => cd.v))
        const card = o.cards.find(cd => cd.key === key)
        if (!card) return
        if (card.v > min + 1e-12) { say(S2, o.wrong, "wrong", 4.2); o.help?.(S2); return }
        placed.push(key)
        S2.vals.placed = placed.length
        S2.note = null
        S2.touched = "eq"
        eqSlow(S2.eq, 0.9)
        if (placed.length === o.cards.length) { S2.got.add("done"); S2.flashGood = 1; say(S2, "Smallest to biggest.", "calm", 600) }
      }
      S.eqFn = () => {
        const slots: ENode[] = []
        o.cards.forEach((_, i) => {
          if (i) slots.push(atom(`cm${i}`, ",", { col: QUIET }))
          const k = placed[i]
          const cd = k ? o.cards.find(x => x.key === k) : undefined
          slots.push(cd ? atom(`c-${cd.key}`, cd.tex, { col: GREEN }) : { k: "box", id: `slot${i}`, tex: "", state: "idle", wrongAt: -9, slot: true })
        })
        const pool: ENode[] = []
        o.cards.forEach((cd, i) => {
          if (placed.includes(cd.key)) return
          if (pool.length) pool.push(atom(`pg${i}`, "\\qquad"))
          pool.push(atom(`c-${cd.key}`, cd.tex))
        })
        return stack("ord", pool.length ? row(pool) : atom("pool0", "\\phantom{0}"), row(slots, 0.3))
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 2600,
  }
}
