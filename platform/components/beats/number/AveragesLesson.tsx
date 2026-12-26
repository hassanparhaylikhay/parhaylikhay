"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-averages"
import { algebraEngine } from "./engine"

/** Mean, median, mode and range: sweets shared out, students in order, the middle one, the most common, how spread out, and which average to use. */
export default function AveragesLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
