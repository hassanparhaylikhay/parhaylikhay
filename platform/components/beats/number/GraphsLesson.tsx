"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-graphs"
import { numberEngine } from "./engine"

/** Graphs of functions: tables of values, smooth curves, reading and solving with a graph, the gradient from a tangent. */
export default function GraphsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
