/**
 * Beat makers for the decimals lessons: watch beats, typed answers (a
 * number or a fraction's two boxes), word picks, tapping a digit in the
 * working, and numbers written digit by digit so each digit can glide.
 */

import type { BeatOf } from "../beat"
import type { WalkStep } from "../walk"
import { atom, row, op, frac, eqSlow, type ENode } from "../equation"
import {
  type Scene, type VisKey, type NLine, CHALK, PINK, GREEN, QUIET, show, say, startInput, choose, decTex, placeCol, focusBox, lineOf, blocksOf, addPt,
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
  const b = (id: string, v: string, focus: boolean): ENode => ({ k: "box", id, tex: v, state: st, wrongAt: inp.wrongAt, slot: !focus && !v && st !== "wrong" })
  return frac("fb", b("bt", inp.top, inp.focus === "top"), b("bb", inp.bot, inp.focus === "bot"))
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

/** A fraction to type, top then bottom: `lead = [ ]/[ ]`. Any fraction equal to `answer` is right. */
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
      startInput(S, { kind: "frac", answer: o.answer, typed: o.typed, slips: o.slips, lowest: o.lowest, onRight: S2 => o.then?.(S2) })
      S.atomTaps = ["bt", "bb"]
      S.onAtomTap = (S2, k) => focusBox(S2, k === "bb" ? "bot" : "top")
      S.eqFn = S2 => {
        const line = row([o.leadNode ? o.leadNode() : atom("ql", o.lead), op("eq", "="), fracBoxes(S2)])
        return o.above ? stack("work", o.above(S2), line) : line
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 1900,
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
