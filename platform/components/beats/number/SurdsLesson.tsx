"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-surds"
import { numberEngine } from "./engine"

/** Surds. */
export default function SurdsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
