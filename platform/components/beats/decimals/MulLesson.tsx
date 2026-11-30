"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-mul"
import { decimalsEngine } from "./engine"

/** Multiplying decimals: digits sliding for × 10, hops for × a whole number, the area of a rectangle for × a decimal, and the quick way. */
export default function MulDecimalsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={decimalsEngine} beats={BEATS} closeHref={closeHref} />
}
