"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-algindices"
import { numberEngine } from "./engine"

/** Indices in algebra: multiplying, dividing, powers of brackets, fractions in brackets, unknown indices. */
export default function AlgIndicesLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
