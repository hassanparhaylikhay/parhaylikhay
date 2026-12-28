"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-slant"
import { algebraEngine } from "./engine"

/** Slanted mirror lines: y = x and y = −x, found by tapping, folded over, and seen in the numbers of a point the student drags. */
export default function SlantLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
