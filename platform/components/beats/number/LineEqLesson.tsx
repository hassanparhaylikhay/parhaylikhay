"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-lineeq"
import { algebraEngine } from "./engine"

/** Equation of a line: the rule a line's points fit, y = mx + c, drawing a line, rearranging, x = k and y = k, and finding an equation. */
export default function LineEqLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
