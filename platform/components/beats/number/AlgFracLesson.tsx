"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-algfrac"
import { algebraEngine } from "./engine"

/** Algebraic fractions: simplifying, multiplying and dividing, adding, brackets on the bottom. */
export default function AlgFracLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
