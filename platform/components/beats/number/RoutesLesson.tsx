"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-routes"
import { algebraEngine } from "./engine"

/** The student goes along the lines of a diagram with a finger, and the working writes itself as they go. */
export default function RoutesLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
