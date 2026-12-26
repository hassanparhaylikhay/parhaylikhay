"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-chance"
import { algebraEngine } from "./engine"

/** Probability: counters taken out of a bag at random, a scale from impossible to certain, a spinner whose parts have to be equal, and cards to pick out. */
export default function ChanceLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
