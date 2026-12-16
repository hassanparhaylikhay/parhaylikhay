"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-negative"
import { numberEngine } from "./engine"

/** Negative numbers: below zero on a thermometer, colder and warmer, going across zero, the difference, sums, multiplying and dividing. */
export default function NegativeLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
