"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-seq"
import { algebraEngine } from "./engine"

/** Sequences: terms and rules, the nth term, finding it, powers, quadratic sequences. */
export default function SeqLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
