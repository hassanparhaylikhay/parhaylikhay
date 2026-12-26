"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-tables"
import { algebraEngine } from "./engine"

/** Averages from a table: ten students counted into a table, their brothers added up for the mean, and a count along the table to the one in the middle. */
export default function TablesLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
