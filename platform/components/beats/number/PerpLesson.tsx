"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-perp"
import { algebraEngine } from "./engine"

/** Parallel and perpendicular lines: the same step, the step turned a quarter turn, finding their equations, and the perpendicular bisector. */
export default function PerpLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
