"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-interest"
import { numberEngine } from "./engine"

/** Interest, growth and decay: simple and compound interest on a year chart, the multiplier, depreciation, and how many years. */
export default function InterestLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
