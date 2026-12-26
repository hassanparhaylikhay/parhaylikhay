"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-grouped"
import { algebraEngine } from "./engine"

/** Estimating the mean: ten walks counted into groups, each one put in the middle of its group, and the real mean to compare with. */
export default function GroupedLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
