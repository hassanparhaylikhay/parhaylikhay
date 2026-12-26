/**
 * A comment the student writes (Unit 9). The sentence stands under the picture
 * with gaps in it, and the words for the gap that is lit stand under that. A
 * word that is tapped goes into its gap; a gap that is tapped can be filled
 * again. When every gap is full the sentence is read as a whole: any sentence
 * that is true is right, and one that isn't is answered from its own words.
 *
 * A sentence is written "On average, {Ali|Umar} scored {more|fewer} runs."
 */

import { type Scene, choose, later, say } from "./scene"
import { type Beat, type Walk, look } from "./kit"

export interface Sent {
  /** its words, and its gaps by their number */
  parts: (string | number)[]
  gaps: string[][]
  /** which word is in each gap */
  got: (number | null)[]
  /** the gap that is lit */
  at: number
  state: "open" | "reading" | "wrong" | "right"
  wrongAt: number
  /** a sentence they have written already, over this one */
  above?: string
  onWord: (S: Scene, k: number) => void
  onGap: (S: Scene, g: number) => void
}

/** A sentence cut at its gaps. */
export function cut(text: string): Pick<Sent, "parts" | "gaps"> {
  const parts: (string | number)[] = [], gaps: string[][] = []
  for (const p of text.split(/(\{[^}]*\})/g).filter(Boolean)) {
    if (p.startsWith("{")) { parts.push(gaps.length); gaps.push(p.slice(1, -1).split("|")) } else parts.push(p)
  }
  return { parts, gaps }
}
/** The sentence as they have written it. */
export const written = (T: Sent) => T.parts.map(p => (typeof p === "string" ? p : T.gaps[p][T.got[p] ?? 0])).join("")
/** The words a student put in the gaps of an earlier sentence, and all of it. */
export const wordsOf = (S: Scene, id: string) => S.saved[`said:${id}`] as string[] | undefined
export const saidIn = (S: Scene, id: string) => S.saved[`says:${id}`] as string | undefined

type Truth = true | string
/** The student finishes a sentence about what is on the board. */
export function finish(id: string, text: string, board0: (S: Scene) => void, o: {
  sentence: string
  /** a right way to fill the gaps (for the tests) */
  want: string[] | ((S: Scene) => string[])
  /** true, or what is wrong with it */
  check: (w: string[], S: Scene) => Truth
  /** hints, one at a time; each can light what it talks about */
  hints: Walk
  /** the sentence another beat wrote stays over this one */
  above?: string
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  let hinted = 0, slips = 0, since = 0
  const open = (S: Scene) => !!S.sent && S.sent.state !== "right" && S.sent.state !== "reading"
  return {
    id, say: text,
    enter: S => {
      board0(S)
      hinted = 0; slips = 0; since = S.time
      const { parts, gaps } = cut(o.sentence), want = typeof o.want === "function" ? o.want(S) : o.want
      const T: Sent = { parts, gaps, got: gaps.map(() => null), at: 0, state: "open", wrongAt: -9, above: o.above ? saidIn(S, o.above) : undefined, onWord: () => {}, onGap: () => {} }
      const light = (S2: Scene, g: number) => {
        T.at = g
        // (the words under the sentence are the engine's own choices, so a test finds the right one as it does anywhere)
        choose(S2, gaps[g], gaps[g].indexOf(want[g]), (S3, k) => word(S3, k))
      }
      const word = (S2: Scene, k: number) => {
        if (!open(S2)) return
        T.got[T.at] = k
        T.state = "open"
        since = S2.time
        if (S2.note?.tone === "wrong") S2.note = null
        const next = T.got.findIndex(v => v === null)
        if (next >= 0) { light(S2, next); return }
        // every gap is full: it is read once the word is in
        T.state = "reading"
        S2.choice = null
        later(S2, 0.55, read)
      }
      const read = (S2: Scene) => {
        const w = T.got.map((v, g) => gaps[g][v ?? 0]), r = o.check(w, S2)
        if (r === true) {
          T.state = "right"
          S2.note = null; S2.flashGood = 1; S2.touched = "graph"
          S2.saved[`said:${id}`] = w; S2.saved[`says:${id}`] = written(T)
          S2.got.add("said")
          o.then?.(S2)
          return
        }
        T.state = "wrong"; T.wrongAt = S2.time
        slips++; since = S2.time
        S2.got.add("slipped")
        say(S2, r, "wrong", 600)
        // (the first gap that could be put right is the one that is lit; any other can be tapped)
        light(S2, Math.max(0, w.findIndex((v, g) => v !== want[g])))
      }
      T.onWord = word
      T.onGap = (S2, g) => { if (open(S2)) { light(S2, g); since = S2.time } }
      S.sent = T
      light(S, 0)
      look(S, ["chips"])
    },
    done: S => S.got.has("said"),
    advanceAfter: o.wait ?? 3000,
    // a hint for a student who has slipped twice, or who has stopped
    help: {
      label: "Give me a hint",
      when: S => open(S) && hinted < o.hints.length && S.time - since > (slips >= 2 || hinted ? 3 : 14),
      act: S => { const h = o.hints[hinted++]; since = S.time; S.got.add("slipped"); h.show?.(S); say(S, h.say, "calm", 600) },
    },
  }
}
