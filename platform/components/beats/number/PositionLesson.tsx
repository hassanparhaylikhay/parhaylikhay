"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-position"
import { algebraEngine } from "./engine"

/** Position vectors (7.4), on the number board. */
export default function PositionLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
