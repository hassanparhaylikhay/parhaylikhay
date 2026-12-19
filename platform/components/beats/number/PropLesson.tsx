"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-prop"
import { numberEngine } from "./engine"

/** Proportion: directly and inversely proportional, squares, cubes and roots, writing the formula, brackets and letters. */
export default function PropLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
