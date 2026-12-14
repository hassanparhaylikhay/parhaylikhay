"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-percent"
import { numberEngine } from "./engine"

/** Percentages: out of 100, a percent of an amount, increases and decreases, percentage change and finding the original. */
export default function PercentLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
