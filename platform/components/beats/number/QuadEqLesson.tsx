"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-quadeq"
import { numberEngine } from "./engine"

/** Quadratic equations: two answers, factorising, completing the square, the formula. */
export default function QuadEqLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
