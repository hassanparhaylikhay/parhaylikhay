/**
 * What the open board (openboard.ts) needs to know about a kind of question.
 *
 * The board draws lines, takes keys, ticks, points and marks; it knows no
 * maths. A kind reads the student's lines: which are right, which slip made a
 * wrong one, what to ask a student who is stuck, and how the answer is
 * checked. A kind is made for one question, so it can hold that question's
 * own hints and usual mistakes.
 *
 *   openlinear.ts   equations with one x
 *   openexpr.ts     every line equals the question (expand, factorise, simplify, fractions, indices)
 *   opensolve.ts    any other equation, and formulas (fractions, quadratics, powers)
 *   openpair.ts     two equations with two letters
 *   openineq.ts     inequalities
 *   openwords.ts    a question in words: the equation first
 */

import type { Scene } from "./scene"

/** A part of a line: from this character up to (not with) that one. */
export type Span = [number, number]
export interface Link {
  /** a part of a line above (`k`: which line, the last one if left out) */
  from?: { k?: number; at: Span }
  /** the part of the student's line it turned into */
  to?: Span
  /** only its sign is wrong: the arrow points at the sign */
  sign?: boolean
}
export interface Slip {
  /** what kind of slip it was, for the line about this student at the end */
  kind: string
  say: string
  /** where the cursor goes, so one or two keys mend it */
  caret?: number
  /** the next key starts again: the whole line, or this part of it */
  fresh?: "line" | Span
  links?: Link[]
  /** the term it happened to, as KaTeX */
  tex?: string
  /** what to check next time, for a line at the end: "a sign when a term crossed" */
  what?: string
}
export type Judged =
  /** cannot be read yet, or nothing new: a calm word */
  | { k: "calm"; say: string }
  /** follows; `v` is the line as it is kept, `done`: nothing is left to do */
  | { k: "right"; v: string; say: string; done: boolean }
  /** `show`: something to see before the slip is said (a wrong x put back into the question) */
  | { k: "wrong"; slip: Slip; show?: (S: Scene, then: (S: Scene) => void) => void }

/**
 * A smaller question for a student who is stuck, about the last line on the page. Its places are in that line.
 * `pick`: choose one of a few; `tap`: touch a part of the line; `tell`: something to look at, when there is nothing to ask.
 * `on`: it is about this line instead. `start`: put in the student's line afterwards, for them to finish.
 */
export type Hint = { on?: number; start?: string } & (
  | { k: "pick"; say: string; ring?: Span[]; right: string; wrong: { t: string; say: string }[]; yes: string; /** what to do with it */ end?: string; /** drawn under the line once it is answered */ arrows?: { from: Span; to: Span }[]; next?: Hint; /** lights a part of a picture while it is asked */ show?: (S: Scene) => void }
  | { k: "tap"; say: string; taps: { at: Span; /** what a tap here gets: words (try again), or null for the right one */ say: string | null; /** asked about this part next */ next?: Hint }[]; yes: string; end?: string; arrows?: { from: Span; to: Span }[]; next?: Hint }
  | { k: "tell"; say: string; ring?: Span[]; end?: string; arrows?: { from: Span; to: Span }[] })

/** A line started for the student: its text, and where their part goes (left out: the end). */
export interface Begun { v: string; at?: number }

export interface Kind {
  /** the question's own lines, as they would be typed */
  first: string[]
  /** how they are drawn, where that is not as typed */
  tex?: (string | undefined)[]
  /** a small name after a line: (1), (2) and (3), for equations that are put together */
  nameOf?: (lines: string[], k: number) => string | null
  /** this many lines at the top always stay in view (left out: the question's own, unless its card says them too) */
  hold?: number
  /** the lines the next step is made from: these stay in view instead, wherever they are (left out: the first `hold`) */
  uses?: (lines: string[], chose: string | null) => number[]
  /** which lines are the answer, once it is done (left out: the last one) */
  answers?: (lines: string[]) => number[]
  /** every line goes on from the one above: its = is there already, and the student writes what comes after it */
  lead?: boolean
  /** what stands left of the first = then: r, in r = 4p − 3t */
  left?: string
  /** what stands left of the = on the next line, when only its right side is written: f^{-1}(x) (null: nothing does; `line`: what was written there) */
  tag?: (lines: string[], line?: string) => string | null
  /** the signs that may join a line's two sides (default "=") */
  rels?: string
  /** a line may have two of them: −3 ≤ 3x − 2 < 7 */
  two?: boolean
  vars: string[]
  /** what else may be typed: "x²", "xⁿ", "sqrt", "×", "±", "∨" (or) */
  ops?: string[]
  keys: string[][]
  /** keys that write a whole line for the student to fill in (the quadratic formula), and the letters in it that wait for a number, each in its own brackets */
  snips?: Record<string, string>
  gaps?: string
  /** each letter's colour (x is blue) */
  cols?: Record<string, string>
  /** the least room either side of the =, in em (on a phone, and on a wide screen) */
  half?: [number, number]
  /** beside a picture on a phone: how many lines have room under it (default 3) */
  rows?: number
  /** as tall as anything said here: the board keeps room for these, and so stays still */
  longest: string[]
  judge: (typed: string, lines: string[]) => Judged
  /** the first hint on a line: a smaller question about it (`was`: the wrong line that is waiting to be mended) */
  hintOf?: (lines: string[], was: string | null) => Hint | null
  /** the same for a kind that asks on the board itself (false: nothing to ask, so `hintOf` does) */
  hint?: (S: Scene) => boolean
  /** the next line, started (null: nothing can be started) */
  begin: (lines: string[], chose: string | null) => Begun | null
  /** are the student's lines only the answer, with no working? (left out: when there is only one of them) */
  noWork?: (mine: string[]) => boolean
  /** a right line has taken its place (or the page is opened again with these lines on it): what that changes in the picture beside them */
  kept?: (S: Scene, lines: string[]) => void
  /** once the answer is right: how to check it (then `end`) */
  prove?: (S: Scene, end: (S: Scene) => void) => void
  /** one good way to do it, line by line (the tests play these) */
  model: string[]
  /** how a line of the student's is drawn after its =, as KaTeX, where that is not as typed (a line kept with its reason) */
  face?: (line: string) => string
  /** the student writes a calculation and the board works it out: what stands after its = once it is right (and before it, where only a value was written), as KaTeX */
  calc?: (line: string) => { l?: string; r: string }
  /** a line opens only once something on the picture is chosen: this asks for it (openLine opens the line) */
  wait?: (S: Scene) => void
  /** what the line being written is about: the angle that was tapped */
  aim?: string | null
  /** asked about a right line before it takes its place (its reason); `go` puts it in, as it is kept */
  why?: (S: Scene, v: string, go: (v: string) => void) => void
}

/** Where a line differs from the one it should have been: the cursor goes there, and a short wrong part is typed over. */
export function mendAt(v: string, right: string | undefined): Pick<Slip, "caret" | "fresh"> {
  if (!right) return {}
  let a = 0, b = 0
  while (a < v.length && a < right.length && v[a] === right[a]) a++
  while (b < v.length - a && b < right.length - a && v[v.length - 1 - b] === right[right.length - 1 - b]) b++
  const end = v.length - b
  return (!a && !b) || end - a > 3 ? {} : end > a ? { caret: end, fresh: [a, end] } : { caret: a }
}

/** The rows of a pad with these letters and extra keys (always every digit and a point). No row is wider than nine keys, and none is wider than seven where that can be helped. */
export function padFor(vars: string[], ops: string[] = [], rels = "", lead = false): string[][] {
  const r1 = ["7", "8", "9"], r2 = ["4", "5", "6", "+", "−"], r3 = ["1", "2", "3", "0", "."], extra = [...ops, ...rels]
  r1.push(...vars.slice(0, 2), "(", ")")
  // (a pad whose = is there already has no key for it)
  const more = [...vars.slice(2), ...extra.filter(x => x.length < 6), ...(lead || rels ? [] : ["="])], word = extra.filter(x => x.length >= 6)
  if (word.length) {
    // a word on a key is two keys wide, so it goes in the last row, and the other keys share the two rows over it
    const per = Math.ceil((r1.length + r2.length + more.length) / 2)
    for (const k of more) (r1.length < per ? r1 : r2).push(k)
    return [r1, r2, [...r3, ...word, "back", "go"]]
  }
  for (const k of more) (r1.length < 7 ? r1 : r2.length < 7 ? r2 : r2.length < 8 ? r2 : r1.length < 8 ? r1 : r3).push(k)
  if (r1.length < 7) { r1.push("back"); return [r1, r2, [...r3, "go"]] }
  return [r1, r2, [...r3, "back", "go"]]
}

/** A model line with the part the student is left to write in [ ]: 6x−9[+5x+10]. As it is typed in full, and as it is started for them. */
export function modelLine(m: string): { full: string; begun: Begun } {
  const a = m.indexOf("["), b = m.indexOf("]")
  if (a < 0) return { full: m, begun: { v: "" } }
  const head = m.slice(0, a), tail = m.slice(b + 1)
  return { full: head + m.slice(a + 1, b) + tail, begun: { v: head + tail, at: tail ? a : undefined } }
}
