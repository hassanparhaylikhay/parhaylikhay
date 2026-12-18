"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-inequalities"
import { numberEngine } from "./engine"

/** Inequalities: number lines, solving, dividing by a negative, three parts. */
export default function InequalitiesLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
