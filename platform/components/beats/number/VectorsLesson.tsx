"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-vectors"
import { algebraEngine } from "./engine"

/** Vectors on a plain grid (7.2 and 7.3, Unit 7). */
export default function VectorsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
