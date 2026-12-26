"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-hist"
import { algebraEngine } from "./engine"

/** Histograms: the same eight students spread over a wider group, frequency densities, bars pulled out by their corners, and bars read back by their area. */
export default function HistLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
