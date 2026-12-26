"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-probalg"
import { algebraEngine } from "./engine"

/** Probability with algebra: a letter on the branches of a tree, an equation from a probability, and which of its two answers fits. */
export default function ProbAlgLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
