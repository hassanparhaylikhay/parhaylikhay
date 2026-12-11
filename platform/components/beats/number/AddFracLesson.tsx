"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-addfrac"
import { numberEngine } from "./engine"

/** Adding and subtracting fractions: the same bottom, a common bottom from the LCM, the written method, mixed numbers. */
export default function AddFracLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
