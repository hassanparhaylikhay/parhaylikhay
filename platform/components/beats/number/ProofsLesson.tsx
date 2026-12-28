"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-proofs"
import { algebraEngine } from "./engine"

/** The student pulls, slides and compares vectors to show that lines are parallel, or are one straight line. */
export default function ProofsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
