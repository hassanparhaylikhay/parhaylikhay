"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-enlarge"
import { algebraEngine } from "./engine"

/** Enlargements (7.1): light from the centre, the scale factor, and the area. */
export default function EnlargeLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
