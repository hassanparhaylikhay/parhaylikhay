"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-gradient"
import { algebraEngine } from "./engine"

/** Coordinates and gradient: points on a grid, the run and the rise, gradient as rise over run, and finding a missing coordinate. */
export default function GradientLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
