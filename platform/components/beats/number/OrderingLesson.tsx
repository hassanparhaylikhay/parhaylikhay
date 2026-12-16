"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-ordering"
import { numberEngine } from "./engine"

/** Ordering numbers: the signs < and >, decimals lined up, fractions, percentages, powers, roots, standard form and lengths put in order. */
export default function OrderingLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
