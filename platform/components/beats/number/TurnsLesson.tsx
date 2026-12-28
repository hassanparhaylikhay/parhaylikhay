"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-turns"
import { algebraEngine } from "./engine"

/** Describing rotations: the angle from one side, the centre by dragging the pin, and why only one place works. */
export default function TurnsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
