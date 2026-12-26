"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-cumfreq"
import { algebraEngine } from "./engine"

/** Drawing a cumulative frequency curve: a line slid along twenty students, the running total, its crosses at the end of each group, and the curve through them. */
export default function CumFreqLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
