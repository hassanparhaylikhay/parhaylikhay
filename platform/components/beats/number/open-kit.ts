/**
 * What lessons share when their questions are done on the open board: one
 * question, one more like it for a student who slipped or needed a hint, and
 * the check at the end of the lesson.
 */

import { type Beat, inQuestion, look, room, setQuestion, watch } from "./kit"
import { type Scene, resetBeat } from "./scene"
import type { Kind } from "./openkind"
import { keepResult, lessonHere } from "../place"
import { type Rec, forget, handIn, hint, hintReady, keepRec, markReady, needsMore, openPage, recOf, recs, speak } from "./openboard"

/** A question for the open board. */
export interface Q {
  id: string
  /** the phrase as it comes up */
  say: string
  kind: Kind
  /** the question's words, on a card over the lines (a printed question keeps the paper's own) */
  card?: string
  /** it is ours, not a printed one, and its card says so (left out: a question of the lesson is printed, and one "like it" is ours unless its phrase says it is from a past paper) */
  made?: boolean
  /** said as the first line opens */
  ask?: string
  /** pictures (and anything else) set up beside the lines */
  scene?: (S: Scene) => void
  /** done together: the board asks about each line as it opens */
  guide?: boolean
  /** a long question with a picture is read first, on a frame of its own: what is said there */
  read?: string
  /** what its card keeps on a phone once it has been read, so that the picture has the room */
  short?: string
}
const cardOf = (S: Scene, q: Q, first: boolean) => { if (q.card) { setQuestion(S, q.card, q.read ? [q.read, ...q.kind.longest] : undefined, q.short, first); S.question!.made = !!q.made } }
/** One like another: ours, with new numbers, unless it says it is from a past paper. */
const ours = (q: Q): Q => ({ ...q, made: q.made ?? !/past paper/i.test(q.say) })
type How = { hello?: (S: Scene) => string | null; skip?: (S: Scene) => boolean }

/** The first frame of a long question: the student reads all of it and takes the picture in, and goes on when they are ready. */
const readFirst = (q: Q, o: How = {}): Beat => ({
  ...watch(`${q.id}-read`, q.read ?? "", S => {
    resetBeat(S)
    q.scene?.(S)
    cardOf(S, q, true)
    const hello = o.hello?.(S)
    if (hello) speak(S, hello)
    look(S)
  }, 5),
  skip: o.skip,
})
/** All the frames of a question: read first if it is a long one, then done on the open board. */
export const asked = (q: Q, o: How = {}): Beat[] => (q.read ? [readFirst(q, o), solve(q, { skip: o.skip })] : [solve(q, o)])

/** One question on the open board. `hello`: what to say first to this student. */
export function solve(q: Q, o: How = {}): Beat {
  return {
    id: q.id, say: q.say, free: true, open: q,
    enter: S => {
      resetBeat(S)
      q.scene?.(S)
      cardOf(S, q, !q.read)
      const hello = o.hello?.(S)
      if (hello) speak(S, hello)
      openPage(S, { key: q.id, kind: q.kind, card: !!q.card && !q.read, ask: q.ask, guide: q.guide })
    },
    done: S => !!S.page?.finished,
    help: { label: "Give me a hint", when: hintReady, act: hint },
    skip: o.skip,
  }
}

/** The slip a question showed, in a few words: "You put the −12 right." */
export const mended = (R: Rec | undefined) => {
  const s = R?.slips.find(x => x.kind === "sign" && x.tex)
  return s ? `You put the $${s.tex}$ right.` : R?.slips.length ? "You put your slip right." : null
}
/** How one more like the last question is brought in, for this student. */
const again = (R: Rec | undefined, one: string) => { const m = mended(R); return m ? `${m} ${one}` : R?.hints ? `You did that with a hint. ${one.replace("Now try", "Try")}` : null }

/** A question, and then one like it with new numbers for a student who slipped or needed a hint (and the next one, if that one went wrong too). */
export function practise(q: Q, ...like: Q[]): Beat[] {
  const all = [q, ...like.map(ours)]
  return all.flatMap((x, i) => (i === 0 ? asked(x) : asked(x, moreOf(all[i - 1].id, i === 1 ? undefined : "One more like it."))))
}
/** A question of a new kind: done together (the board asks about each line before it is written), and then, where there is one like it, that one alone. */
export const led = (q: Q, like?: Q, say = "We'll do this one together too."): Beat[] => [...asked({ ...q, say, guide: true }), ...(like ? asked(ours({ ...like, say: "Now one like it, on your own." })) : [])]
const moreOf = (of: string, one = "Now try one like it."): How => ({ hello: S => again(recOf(S, of), one), skip: S => !needsMore(recOf(S, of)) })
/** One more like the question `of`, for a student who slipped on it or needed a hint. */
export const oneMore = (q: Q, of: string, one?: string): Beat => solve(ours(q), moreOf(of, one))

/** What this student should remember about how it went: one line, at the end. */
export function lookBack(S: Scene): string {
  const all = recs(S).filter(r => r.done)
  const slips = all.flatMap(r => r.slips), hints = all.reduce((n, r) => n + r.hints, 0)
  if (!slips.length) return hints ? `You needed ${hints === 1 ? "one hint" : `${hints} hints`} and no line of yours was wrong.` : all.length === 2 ? "You solved both without a slip." : all.length ? "You solved it without a slip." : ""
  // the kind of slip that came up most
  const n = new Map<string, number>()
  for (const s of slips) n.set(s.what ?? "one of the lines", (n.get(s.what ?? "one of the lines") ?? 0) + 1)
  const [what, times] = [...n].sort((a, b) => b[1] - a[1])[0]
  return times > 1 ? `You slipped ${times === 2 ? "twice" : `${times} times`} on ${what}, so check that first in the exam.` : `You slipped once on ${what}, and you put it right.`
}

// ── the check ────────────────────────────────────────────────────────────

/** A question of the check: `what` it was on, in a few words, and another like it for a student who did not get it right first time (its parts, if it has more than one). `then`: its second part, done on a picture. */
export interface CheckQ extends Q { what: string; like: Q | (Q | Beat)[]; then?: Beat }
/** A question of the check that is all done on a picture. */
export interface CheckPic { what: string; beat: Beat; like: Beat }

/** A beat on a picture as a part of the check: right first time only if nothing went wrong on the way, and Show me how was not asked for. */
export function asCheck(b: Beat, what: string): Beat {
  let slipped = false
  return {
    ...b,
    enter: S => { slipped = false; b.enter(S) },
    done: S => {
      slipped ||= S.got.has("slipped") || S.note?.tone === "wrong" || S.input?.state === "wrong" || S.choice?.state === "wrong" || !!S.walkSay
      const ok = b.done?.(S) ?? false
      if (ok && !recOf(S, b.id)) keepRec(S, b.id, { lines: [], slips: slipped ? [{ kind: "picture", tex: "", what }] : [], hints: 0, done: true, first: !slipped })
      return ok
    },
  }
}
/** Said with its number in the check: the question's card makes room for the whole of it. */
const counted = (b: Beat, say: string): Beat => ({ ...b, say, enter: S => { b.enter(S); if (S.question) { S.question.say = say; if (S.question.own) S.question.own = [say, ...S.question.own.slice(1)] } } })
/** Steps on a picture of a question of ours, on its card. */
export const ownQ = (text: string, ...beats: Beat[]): Beat[] => inQuestion(text, beats).map(b => ({ ...b, enter: (S: Scene) => { b.enter(S); if (S.question) S.question.made = true } }))
/** How those steps went is kept, as it is for a question on the open board. */
export const tracked = (what: string, beats: Beat[]): Beat[] => beats.map(b => asCheck(b, what))
/** Beats only for a student who slipped on one of the steps `ids`, or needed help with it. */
export const onlyAfter = (ids: string[], beats: Beat[]): Beat[] => beats.map(b => ({ ...b, skip: (S: Scene) => !ids.some(id => recOf(S, id)?.first === false) }))
/** A question of the check done on a picture, on a card of our own. */
export const pictured = (what: string, a: [string, Beat], b: [string, Beat]): CheckPic => ({ what, beat: ownQ(a[0], a[1])[0], like: ownQ(b[0], b[1])[0] })
const isPic = (q: CheckQ | CheckPic): q is CheckPic => "beat" in q
const partsOf = (q: CheckQ | CheckPic) => (isPic(q) ? [q.beat.id] : [q.id, ...(q.then ? [q.then.id] : [])])
const asBeats = (like: Q | Beat | (Q | Beat)[], skip: (S: Scene) => boolean): Beat[] => (Array.isArray(like) ? like : [like]).flatMap(x => ("kind" in x ? asked(ours(x), { skip }) : [{ ...x, skip }]))

/** The frame after a check: how many were right first time, and which. */
export const marksOf = (id: string, whats: string[], firsts: (S: Scene) => boolean[]): Beat => ({
  id: `${id}-marks`,
  say: "How you did.",
  enter: S => {
    resetBeat(S)
    room(S, false, 0)
    const ok = firsts(S), of = whats.length, n = ok.filter(Boolean).length
    speak(S, n === of ? `All $${of}$ right first time.` : n === 0 ? `You put all $${of}$ right in the end.` : `You got $${n}$ of $${of}$ right first time.`)
    S.card = { numbered: true, lit: null, marks: ok, lines: whats, foot: n === of ? undefined : of - n === 1 ? "Next, one more like the one you missed." : "Next, one more like each of the others." }
    look(S)
    keepResult(lessonHere(), n, of)
  },
  cta: "",
  ctaAfter: 2.4,
})

/**
 * The check at the end of a lesson: a few mixed questions, done alone. The
 * student writes their lines and hands them in; each line is marked, and a
 * wrong one is put right with help. Then how many were right first time, and
 * one more on each of the others.
 */
export function checkUp(id: string, qs: (CheckQ | CheckPic)[]): Beat[] {
  const of = qs.length, firsts = (S: Scene) => qs.map(q => partsOf(q).every(p => recOf(S, p)?.first === true))
  const count = (i: number, say: string) => `Question $${i + 1}$ of $${of}$. ${say}`.trim()
  const asks: Beat[] = qs.flatMap((q, i): Beat[] => (isPic(q) ? [counted(asCheck(q.beat, q.what), count(i, q.beat.say))] : [...(q.read ? [{ ...readFirst(q), say: count(i, q.read) }] : []), {
    ...solve(q),
    enter: S => {
      resetBeat(S)
      q.scene?.(S)
      cardOf(S, q, !q.read)
      openPage(S, { key: q.id, kind: q.kind, card: !!q.card && !q.read, mark: !q.kind.wait, late: !!q.kind.wait })
    },
    // (one answered on its picture is not handed in: it was right first time if nothing went wrong on the way)
    done: S => { const R = recOf(S, q.id); if (!S.page?.finished) return false; if (q.kind.wait && R) R.first ??= !R.slips.length && !R.hints; return true },
    say: q.kind.wait ? (q.read ? q.say : count(i, q.say)) : q.read ? (i === 0 ? "Write your working, then I'll mark it." : "Now write your working.") : count(i, i === 0 ? "Write your working, then I'll mark it." : q.say),
    help: {
      label: S => (markReady(S) ? "Mark my working" : "Give me a hint"),
      when: S => markReady(S) || hintReady(S),
      act: S => (markReady(S) ? handIn(S) : hint(S)),
    },
  }, ...(q.then ? [asCheck(q.then, q.what)] : [])]))
  const marks = marksOf(id, qs.map(q => q.what), firsts)
  // (one more like it only for a student who has done the question and got something in it wrong)
  const more: Beat[] = qs.flatMap(q => asBeats(q.like, S => !partsOf(q).some(p => recOf(S, p)?.first === false)))
  return [...asks, marks, ...more]
}

const ENDED = "openEnded"
/** The first beat after "Start again" has clean pages; stepping back through a lesson keeps every line. */
export const startsClean = (b: Beat): Beat => ({ ...b, enter: S => { if (S.saved[ENDED]) forget(S); S.saved[ENDED] = false; b.enter(S) } })
export const ends = (S: Scene) => { S.saved[ENDED] = true }
