"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-regions"
import { algebraEngine } from "./engine"

/** Regions and inequalities: one side of a line, solid and broken lines, testing a point, shading a region, and finding a region's inequalities. */
export default function RegionsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
