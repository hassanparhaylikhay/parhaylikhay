"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-bounds"
import { numberEngine } from "./engine"

/** Limits of accuracy: upper and lower bounds, and the bounds of totals, differences, areas and speeds. */
export default function BoundsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
