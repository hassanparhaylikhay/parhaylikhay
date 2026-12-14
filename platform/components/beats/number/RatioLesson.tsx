"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-ratio"
import { numberEngine } from "./engine"

/** Ratio and proportion: what a ratio is, simplifying, sharing, one share or the difference known, mixing and best value. */
export default function RatioLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
