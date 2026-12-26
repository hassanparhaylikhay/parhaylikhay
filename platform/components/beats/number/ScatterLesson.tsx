"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-scatter"
import { algebraEngine } from "./engine"

/** Scatter diagrams: ten students turned into crosses, the way they go, a line of best fit drawn by its ends, and what it can and can't tell us. */
export default function ScatterLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
