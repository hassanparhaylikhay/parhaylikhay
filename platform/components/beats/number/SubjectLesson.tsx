"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-subject"
import { numberEngine } from "./engine"

/** Changing the subject: undo in reverse order, fractions, roots, subject twice. */
export default function SubjectLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
