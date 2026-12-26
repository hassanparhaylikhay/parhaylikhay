"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-pie"
import { algebraEngine } from "./engine"

/** Pie charts: a slice for each person, bigger groups, drawing with a protractor, back from angles to people, two pies. */
export default function PieLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
