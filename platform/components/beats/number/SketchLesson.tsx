"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-sketch"
import { algebraEngine } from "./engine"

/** Sketching curves: the shapes, where a curve crosses the axes, turning points, asymptotes, and an equation from a sketch. */
export default function SketchLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
