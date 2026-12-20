"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-sketch"
import { numberEngine } from "./engine"

/** Sketching curves: the shapes, where a curve crosses the axes, turning points, asymptotes, and an equation from a sketch. */
export default function SketchLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
