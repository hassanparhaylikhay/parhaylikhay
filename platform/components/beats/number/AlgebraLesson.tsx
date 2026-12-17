"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-algebra"
import { numberEngine } from "./engine"

/** Algebra basics: letters for numbers, substitution and like terms. */
export default function AlgebraLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
