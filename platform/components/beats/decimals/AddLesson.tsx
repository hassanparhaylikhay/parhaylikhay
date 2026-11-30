"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-add"
import { decimalsEngine } from "./engine"

/** Adding and taking away decimals: blocks joining and breaking, then column sums in the place value table. */
export default function AddDecimalsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={decimalsEngine} beats={BEATS} closeHref={closeHref} />
}
