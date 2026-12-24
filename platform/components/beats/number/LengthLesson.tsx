"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-length"
import { algebraEngine } from "./engine"

/** Length and midpoint: the length of a line from its step by Pythagoras, negative steps, the midpoint as half the step, and the other end. */
export default function LengthLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
