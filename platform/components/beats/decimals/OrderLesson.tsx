"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-order"
import { decimalsEngine } from "./engine"

/** Comparing, ordering and rounding decimals: line up the points, the recurring dot, rounding on the line and by the next digit. */
export default function OrderLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={decimalsEngine} beats={BEATS} closeHref={closeHref} />
}
