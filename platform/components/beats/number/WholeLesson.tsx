"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-whole"
import { algebraEngine } from "./engine"

/** Probabilities add up to 1: a bag of counters becomes a bar that is 1 long, and the bar finds what is missing. */
export default function WholeLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
