"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-pairs"
import { algebraEngine } from "./engine"

/** Possibility diagrams (8.3): everything two things can do, one box for each. */
export default function PairsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
