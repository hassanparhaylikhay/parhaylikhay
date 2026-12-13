"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-rounding"
import { numberEngine } from "./engine"

/** Rounding and estimating: rounding on a number line and with the digits, significant figures, and estimates. */
export default function RoundingLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
