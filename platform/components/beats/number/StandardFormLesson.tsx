"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-stdform"
import { numberEngine } from "./engine"

/** Standard form. */
export default function StandardFormLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
