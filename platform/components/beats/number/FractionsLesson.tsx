"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-fractions"
import { numberEngine } from "./engine"

/** Fractions: what a fraction is, equivalent fractions and simplest form, mixed numbers, comparing. */
export default function FractionsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
