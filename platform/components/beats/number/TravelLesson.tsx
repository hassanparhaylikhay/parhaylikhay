"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-travel"
import { algebraEngine } from "./engine"

/** Travel and conversion graphs: reading a conversion graph, a journey as a graph, speed from it, average speed, drawing a journey. */
export default function TravelLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
