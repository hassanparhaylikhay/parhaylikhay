"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-prop"
import { algebraEngine } from "./engine"

/** Proportion: directly and inversely proportional, squares, cubes and roots, writing the formula, brackets and letters. */
export default function PropLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
