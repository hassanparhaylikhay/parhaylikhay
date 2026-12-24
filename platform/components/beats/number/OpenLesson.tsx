"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-open"
import { openEngine } from "./engine"

/** A trial of the open board: the student solves equations in lines of their own, and every line gets an answer. */
export default function OpenLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={openEngine} beats={BEATS} closeHref={closeHref} />
}
