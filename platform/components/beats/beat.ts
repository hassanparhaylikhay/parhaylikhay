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
  /** Passed over, going on or back, while this holds: a question only some students need. ?beat=N still opens it. */
  skip?: (S: S) => boolean
}
