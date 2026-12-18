"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-simultaneous"
import { numberEngine } from "./engine"

/** Simultaneous equations: the balance, elimination, matching, words. */
export default function SimultaneousLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
