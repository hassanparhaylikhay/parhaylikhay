"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-mulfrac"
import { numberEngine } from "./engine"

/** Multiplying and dividing fractions: a fraction of an amount, the square cut two ways, cancelling, reciprocals, dividing. */
export default function MulFracLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
