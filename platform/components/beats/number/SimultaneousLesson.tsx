"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-simultaneous"
import { algebraEngine } from "./engine"

/** Simultaneous equations: the balance, elimination, matching, words. */
export default function SimultaneousLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
