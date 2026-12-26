"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-bars"
import { algebraEngine } from "./engine"

/** Bar charts and pictograms: stacks of people into bars, the scale, drawing one, two bars a day, pictures with a key. */
export default function BarsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
