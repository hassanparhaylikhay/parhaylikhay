"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-fraceq"
import { algebraEngine } from "./engine"

/** Equations with fractions: a number on the bottom, two fractions, x on the bottom, x on two bottoms, when x² stays. */
export default function FracEqLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
