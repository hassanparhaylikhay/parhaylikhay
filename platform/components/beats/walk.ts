/**
 * "Show me how": for a student who is stuck on a question. After 30 seconds
 * (or three wrong answers) a button offers the worked solution. Each step
 * says one thing, lights up one thing on the figure, and writes one line of
 * working under it; the arrow moves to the next step. At the end the
 * keypad comes back and the student types the answer in themselves.
 *
 * Shared by every beat lesson. A lesson's scene only needs the fields in
 * `WalkScene`, and its Stage draws `walkTex` on the bottom line.
 */

export interface WalkStep<S> {
  /** what the teacher says at this step */
  say: string
  /** the line of working under the figure (kept until a later step replaces it) */
  tex?: string
  /** what lights up or appears on the figure */
  show?: (S: S) => void
}

export const SHOW_ME_AFTER = 30
export const SHOW_ME_TRIES = 3
/** after a walkthrough, wrong answers before it is offered again (Hassan: a student must never be left stuck) */
export const SHOW_AGAIN_TRIES = 2
export const SHOW_ME_LABEL = "Show me how"
export const TYPE_IT_IN = "Now you type it in."
/** seconds a step stays before its arrow appears */
export const STEP_READ = 1.2

export interface WalkScene {
  time: number
  beatStart: number
  input: { state: string; tries: number; value: string; fresh?: boolean } | null
  walkTex: string | null
  /** what the step on the board says (a board that lays itself out round the phrase needs it) */
  walkSay?: string | null
  vis: { keypad: { t: number; /** how far it has come in */ v?: number }; hint: { t: number }; line: { t: number } }
  note: unknown
  /** calculator keys a step lights (what to press); the keypad stays up to show them */
  keyHint?: string[]
  /** when the student last pressed a key (set by the runner): the wait for Show me how counts from here */
  typedAt?: number
  /** what the teacher is saying in place of the beat's own phrase */
  voice?: { text: string; key: string } | null
}

/**
 * Whether to offer the walkthrough now. `at` is the step the student is on
 * (-1 before it starts, the number of steps once it is over) and `since`
 * when it ended. After a walkthrough it is offered again if the answer still
 * does not come: two more wrong answers, or 30 seconds. It never comes up
 * while the student is typing.
 */
export function offerShowMe(S: WalkScene, steps: unknown[] | undefined, at: number, since = 0): boolean {
  if (!steps?.length || !S.input) return false
  if (S.input.state === "right" || S.input.state === "guessed") return false
  // never while the student is typing (Hassan, 10 Dec 2026): not while the box holds an answer they have
  // not checked yet, and the 30 seconds count from their last key press. A checked answer the lesson sent back
  // ("Type it as a calculation", "Nearly") is marked fresh: the next key starts again, so it is not held.
  if (S.input.value && S.input.state !== "wrong" && !S.input.fresh) return false
  const quiet = (from: number) => S.time - Math.max(from, S.typedAt ?? -Infinity) >= SHOW_ME_AFTER
  if (at < 0) return quiet(S.beatStart) || S.input.tries >= SHOW_ME_TRIES
  if (at < steps.length) return false
  return quiet(since) || S.input.tries >= SHOW_AGAIN_TRIES
}

/** Put one step on the board: its picture, its line of working; keypad away. */
export function applyStep<S extends WalkScene>(S: S, step: WalkStep<S>) {
  S.note = null
  // (what was said before the walkthrough is over; what is said after it takes the place of "Now you type it in.")
  S.voice = null
  step.show?.(S)
  // a step with no working of its own keeps the line before it; the
  // student's wrong answer never shows during the walkthrough
  S.walkTex = step.tex ?? S.walkTex ?? ""
  S.walkSay = step.say
  S.vis.keypad.t = S.keyHint?.length ? 1 : 0
  S.vis.hint.t = 0
  S.vis.line.t = 1
}

/** Walkthrough over: the keypad comes back with an empty box. */
export function endWalk(S: WalkScene) {
  S.walkTex = null
  S.walkSay = null
  S.vis.keypad.t = 1
  if (S.input) {
    S.input.value = ""
    S.input.state = "idle"
    // wrong answers count again from here, toward offering it once more
    S.input.tries = 0
  }
}
