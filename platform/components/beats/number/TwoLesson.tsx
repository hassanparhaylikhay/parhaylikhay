"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-two"
import { algebraEngine } from "./engine"

/** Two transformations, one after the other (7.1, Unit 7). */
export default function TwoLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
