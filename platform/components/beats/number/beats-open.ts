/**
 * A trial of the open board (23 Dec 2026): one kind of question, x on both
 * sides, solved in the student's own lines. Hassan is to decide from it
 * whether the board is used across the lessons, so it has a page of its own
 * and no lesson uses it yet.
 *
 * Which question comes next depends on the student. The past paper question
 * comes first, with nothing taught before it. A student who slipped or needed
 * a hint gets one like it with new numbers (and one more if they still need
 * it); a student who did not goes straight to a harder past paper question.
 *
 * Questions: 4024/11 October/November 2020 Q3(a), and 4024/22 May/June 2019,
 * in the papers' own words.
 */

import { type Beat, look, room, setQuestion, withSay } from "./kit"
import { type Scene, resetBeat } from "./scene"
import { type Rec, forget, hint, hintReady, needsMore, openPage, recOf, recs, speak } from "./openboard"
import type { SlipKind } from "./openline"

const ENDED = "openEnded"

/** One question on the open board. */
function solve(id: string, say: string, eq: string, o: { card?: string; ask?: string; hello?: (S: Scene) => string | null; skip?: (S: Scene) => boolean; first?: boolean }): Beat {
  return {
    id, say, free: true,
    enter: S => {
      resetBeat(S)
      // "Start again" clears the page; stepping back through the questions keeps every line
      if (o.first && S.saved[ENDED]) forget(S)
      S.saved[ENDED] = false
      if (o.card) setQuestion(S, o.card, undefined, undefined, true)
      const hello = o.hello?.(S)
      if (hello) speak(S, hello)
      openPage(S, { key: id, eq, card: !!o.card, ask: o.ask })
    },
    done: S => !!S.page?.finished,
    help: { label: "Give me a hint", when: hintReady, act: hint },
    skip: o.skip,
  }
}

/** The slip a record shows, in a few words: "You put the −12 right." */
const mended = (R: Rec | undefined) => {
  const s = R?.slips.find(x => x.kind === "sign" && x.tex)
  return s ? `You put the $${s.tex}$ right.` : R?.slips.length ? "You put your slip right." : null
}

const SLIP: Record<SlipKind, string> = {
  sign: "a sign when a term crossed",
  stay: "a sign when a term crossed",
  lost: "a term that got left out",
  twice: "a term that got left behind",
  bracket: "multiplying out the bracket",
  unlike: "keeping $x$ terms and numbers apart",
  copy: "copying a number",
  number: "adding up the numbers",
  xterms: "adding up the $x$ terms",
  divide: "the last division",
  oneside: "dividing both sides",
  other: "one of the lines",
}
/** What this student should remember about how it went: one line, at the end. */
function lookBack(S: Scene): string {
  const all = recs(S).filter(r => r.done)
  const slips = all.flatMap(r => r.slips), hints = all.reduce((n, r) => n + r.hints, 0)
  if (!slips.length) return hints ? `You needed ${hints === 1 ? "one hint" : `${hints} hints`} and no line of yours was wrong.` : all.length === 2 ? "You solved both without a slip." : all.length ? "You solved it without a slip." : ""
  // the kind of slip that came up most
  const n = new Map<string, number>()
  for (const s of slips) n.set(SLIP[s.kind], (n.get(SLIP[s.kind]) ?? 0) + 1)
  const [what, times] = [...n].sort((a, b) => b[1] - a[1])[0]
  return times > 1 ? `You slipped ${times === 2 ? "twice" : `${times} times`} on ${what}, so check that first in the exam.` : `You slipped once on ${what}, and you put it right.`
}

export const BEATS: Beat[] = withSay([
  solve("o-first", "Here is a question from a past paper.", "9−5x=2x−12", {
    first: true,
    card: "(a) Solve the equation $9 - 5x = 2x - 12$.",
    ask: "Solve it line by line, as you would on paper.",
  }),
  solve("o-like", "Here's one like it, with new numbers.", "10−3x=5x−6", {
    hello: S => { const m = mended(recOf(S, "o-first")); return m ? `${m} Now try one like it.` : recOf(S, "o-first")?.hints ? "You did that with a hint. Try one like it." : null },
    skip: S => !needsMore(recOf(S, "o-first")),
  }),
  solve("o-more", "One more like it.", "11−4x=2x−13", {
    hello: S => { const m = mended(recOf(S, "o-like")); return m ? `${m} One more like it.` : null },
    skip: S => !needsMore(recOf(S, "o-like")),
  }),
  solve("o-hard", "Here is a harder question from a past paper.", "3x=1−5(x+4)", {
    card: "(b) Solve $3x = 1 - 5(x + 4)$.",
    ask: "Solve it line by line again.",
  }),
  {
    id: "o-end",
    say: "In summary, a term that crosses the $=$ changes sign.",
    enter: S => {
      resetBeat(S)
      S.saved[ENDED] = true
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null, foot: lookBack(S) || undefined,
        lines: [
          "Multiply out any bracket first.",
          "Move the $x$ terms to one side and the numbers to the other.",
          "Put the like terms together.",
          "Divide by the number in front of $x$.",
        ],
      }
      look(S)
    },
    cta: "Start again",
    ctaAfter: 3,
    restart: true,
  },
])
