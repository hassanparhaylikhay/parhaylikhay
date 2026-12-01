"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-cones"
import { solidEngine } from "./engine"

/** Pyramids, cones and spheres: three cones of water fill a cylinder, the slant height, a sphere and a hemisphere. */
export default function ConesLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={solidEngine} beats={BEATS} closeHref={closeHref} />
}
