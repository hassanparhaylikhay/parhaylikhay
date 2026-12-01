"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-frac"
import { decimalsEngine } from "./engine"

/** Fractions and decimals: lowest terms, fractions to decimals by dividing, recurring decimals and their dots. */
export default function FracDecimalsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={decimalsEngine} beats={BEATS} closeHref={closeHref} />
}
