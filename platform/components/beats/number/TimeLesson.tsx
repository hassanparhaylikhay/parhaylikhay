"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-time"
import { numberEngine } from "./engine"

/** Time, speed and rates: the 24-hour clock, how long, hours as decimals, rates and money on a double number line, speed. */
export default function TimeLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
