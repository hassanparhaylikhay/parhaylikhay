/**
 * One beat of a lesson: one phrase, one idea, one thing to do or watch.
 * Every lesson's beats have this shape; only the board (`S`) differs.
 */

import type { WalkStep } from "./walk"

export interface BeatOf<S> {
  id: string
  /** This beat starts a new part of the lesson: its title comes up first (chapter.ts). */
  chapter?: string
  /** The one phrase on screen. $...$ is KaTeX; *word* is a word to learn, in yellow. */
  say: string
  /** Set the whole board for this beat, so any beat can be opened cold (?beat=N). */
  enter: (S: S) => void
  /** A doing beat finishes itself when this turns true. */
  done?: (S: S) => boolean
  /** Continue button: "" is a plain arrow; a word is a word button; undefined means none. */
  cta?: string
  /** Seconds before the button appears. */
  ctaAfter?: number
  /** A playing beat: when done, the arrow appears and the student chooses when to go on. */
  free?: boolean
  /** Seconds of play before a playing beat offers to move on. */
  minPlay?: number
  /** Milliseconds a finished doing beat waits before moving on (default 1800). */
  advanceAfter?: number
  /** The continue button goes back to the first beat. */
  restart?: boolean
  /** The continue button ends the lesson (back to where it was opened from). */
  close?: boolean
  /** "Show me how": the worked solution, one step at a time, for a student who is stuck. */
  walk?: WalkStep<S>[]
  /** A button for a stuck student that the lesson answers itself (a hint that fits the line they are on). */
  help?: { label: string | ((S: S) => string); when: (S: S) => boolean; act: (S: S) => void }
  /** A question on the open board (number/open-kit.ts): the way on is through it, so a playing beat's early arrow never shows. The tests read the question from here. */
  open?: { id: string; kind: unknown }
  /**
   * The student works out what this beat says instead of reading it: `say` is the question, these are the answers to
   * choose from, and `yes` (the beat's idea, in the main phrase) is said once it is right. It works on any board.
   */
  pick?: Pick<S>
  /** Said, and shown, once a doing beat is done: what the student has just found out. */
  after?: { say: string; show?: (S: S) => void }
  /** Wrong typed answers students make, each with what went wrong. */
  slips?: { v: number | string; say: string }[]
  /** Passed over, going on or back, while this holds: a question only some students need. ?beat=N still opens it. */
  skip?: (S: S) => boolean
}

export interface Pick<S> {
  options: string[]
  answer: number
  /** what is said about each wrong one (by its place), or about any of them */
  no: (string | null)[] | string
  yes: string
  /** what comes up on the board once it is right */
  show?: (S: S) => void
}

/** How a "watch" beat is turned into a question: the right answer first (it finds its own place among the others). */
export interface Ask<S> {
  say: string
  options: string[]
  /** about each wrong option in order, or about any of them */
  no: string | string[]
  /** said once it is right (left out: what the beat said before) */
  yes?: string
  /** takes the answer off the board until it has been given */
  hide?: (S: S) => void
  /** the beat after it that only said the answer: its board (and its words, unless `yes`) comes up once it is right, and it goes */
  then?: string
  /** anything else on the board once it is right (or off it: a small note that `yes` now says) */
  lit?: (S: S) => void
  after?: number
}
/** What a lesson's older beats are given: questions for what was only read, what is said after a task, words for wrong answers, and beats that go. */
export interface Rework<S> {
  asks?: Record<string, Ask<S>>
  /** a task, and the beat after it that only said what was found: they become one */
  joins?: Record<string, string>
  /** (its words, where they are not those of the beat that went) */
  words?: Record<string, string>
  slips?: Record<string, { v: number | string; say: string }[]>
  /** something only read becomes something to move about */
  plays?: Record<string, { say?: string; done: (S: S) => boolean; minPlay?: number }>
  /** (a phrase put better) */
  says?: Record<string, string>
  drop?: string[]
  /** beats whose small note goes, because their phrase says it now */
  clean?: string[]
}
const spotOf = (id: string, n: number) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) % n
export function rework<S>(beats: BeatOf<S>[], R: Rework<S>): BeatOf<S>[] {
  const of = (id: string) => { const b = beats.find(x => x.id === id); if (!b) throw new Error(`no beat called ${id}`); return b }
  for (const id of [...Object.keys(R.asks ?? {}), ...Object.keys(R.slips ?? {}), ...Object.keys(R.joins ?? {}), ...Object.values(R.joins ?? {}), ...Object.keys(R.plays ?? {}), ...Object.keys(R.says ?? {}), ...R.drop ?? [], ...R.clean ?? []]) of(id)
  const gone = new Set([...R.drop ?? [], ...Object.values(R.joins ?? {}), ...Object.values(R.asks ?? {}).flatMap(a => a.then ?? [])])
  // (a part's title goes to its next beat when its first one goes)
  const title = new Map<string, string>()
  let held: string | undefined
  for (const b of beats) { const t = b.chapter ?? (b.close ? undefined : held); held = gone.has(b.id) ? t : undefined; if (t && !gone.has(b.id)) title.set(b.id, t) }
  return beats.filter(b => !gone.has(b.id)).map(b => {
    const out = { ...b, chapter: title.get(b.id) }, a = R.asks?.[b.id], j = R.joins?.[b.id]
    if (R.slips?.[b.id]) out.slips = R.slips[b.id]
    if (j) { const w = of(j); out.after = { say: R.words?.[b.id] ?? w.say, show: w.enter } }
    // Show me how stops before the answer: the student works that out and types it in
    if (out.walk && out.walk.length > 1) out.walk = withoutAnswer(out.walk)
    if (R.says?.[b.id]) out.say = R.says[b.id]
    if (R.clean?.includes(b.id)) out.enter = S => { b.enter(S); (S as { note?: unknown }).note = null }
    const p = R.plays?.[b.id]
    if (p) Object.assign(out, { say: p.say ?? b.say, done: p.done, free: true, minPlay: p.minPlay ?? 6, cta: undefined, ctaAfter: undefined })
    if (a) {
      const next = a.then ? of(a.then) : null
      const at = spotOf(b.id, a.options.length), rest = a.options.slice(1), options = [...rest]
      options.splice(at, 0, a.options[0])
      const no = typeof a.no === "string" ? a.no : (() => { const q: (string | null)[] = [...a.no]; q.splice(at, 0, null); return q })()
      Object.assign(out, { say: a.say, cta: undefined, ctaAfter: undefined, done: undefined, free: undefined, advanceAfter: a.after, enter: (S: S) => { b.enter(S); a.hide?.(S) }, pick: { options, answer: at, no, yes: a.yes ?? (next ?? b).say, show: up(next ? next.enter : a.hide ? b.enter : undefined, a.lit) } })
    }
    return out
  })
}
const up = <S>(enter: ((S: S) => void) | undefined, lit: ((S: S) => void) | undefined) => (lit ? (S: S) => { enter?.(S); lit(S) } : enter)
/** A walkthrough's last step used to say the answer itself. */
const withoutAnswer = <W extends { say: string; tex?: string }>(w: W[]): W[] => {
  const last = w[w.length - 1]
  return /^So /.test(last.say) && /#0fee89/i.test(last.tex ?? "") ? w.slice(0, -1) : w
}
