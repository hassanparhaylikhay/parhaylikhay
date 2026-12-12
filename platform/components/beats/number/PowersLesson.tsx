"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-powers"
import { numberEngine } from "./engine"

/** Powers and roots: squares, cubes, other powers and their roots. */
export default function PowersLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
