"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-algfrac"
import { numberEngine } from "./engine"

/** Algebraic fractions: simplifying, multiplying and dividing, adding, brackets on the bottom. */
export default function AlgFracLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
