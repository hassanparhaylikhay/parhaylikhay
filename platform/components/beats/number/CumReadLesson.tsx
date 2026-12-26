"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-cumread"
import { algebraEngine } from "./engine"

/** Reading a cumulative frequency curve: a dot slid along the heights of eighty students, for a count, the median, the quartiles and any part of the way up. */
export default function CumReadLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
