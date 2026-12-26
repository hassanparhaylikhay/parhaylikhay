"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-trials"
import { algebraEngine } from "./engine"

/** Relative frequency: a drawing pin dropped again and again, how many to expect, and fair or biased. */
export default function TrialsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
