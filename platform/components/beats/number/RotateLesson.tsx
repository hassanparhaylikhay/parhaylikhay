"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-rotate"
import { algebraEngine } from "./engine"

/** Rotations: tracing paper turned about a pin, a clock for the direction, and each corner turned by its steps from the centre. */
export default function RotateLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
