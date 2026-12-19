"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-seq"
import { numberEngine } from "./engine"

/** Sequences: terms and rules, the nth term, finding it, powers, quadratic sequences. */
export default function SeqLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
