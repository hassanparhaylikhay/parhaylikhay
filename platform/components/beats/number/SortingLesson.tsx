"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-sorting"
import { algebraEngine } from "./engine"

/** Sorting data: people into boxes, tally marks, groups, groups for measurements, two-way tables. */
export default function SortingLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
