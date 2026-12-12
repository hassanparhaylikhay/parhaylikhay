"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-types"
import { numberEngine } from "./engine"

/** Types of number: natural numbers, integers, rational and irrational numbers, reciprocals. */
export default function TypesLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
