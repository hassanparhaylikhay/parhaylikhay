"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-speed"
import { numberEngine } from "./engine"

/** Speed-time graphs: what the graph shows, acceleration, distance as the area, finding an unknown, drawing one. */
export default function SpeedLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
