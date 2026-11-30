"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-what"
import { decimalsEngine } from "./engine"

/** What a decimal is: tenths, hundredths and thousandths on a zooming number line, as blocks, in the place value table, and as fractions. */
export default function DecimalsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={decimalsEngine} beats={BEATS} closeHref={closeHref} />
}
