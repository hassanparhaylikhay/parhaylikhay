"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-picks"
import { algebraEngine } from "./engine"

/** Picking two or three with no tree given: every way that is wanted is a line of its own (Unit 8.3). */
export default function PicksLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
