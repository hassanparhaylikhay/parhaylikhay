"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-functions"
import { numberEngine } from "./engine"

/** Functions: the machine, f(a), working backwards, the inverse, composite functions, domain and range. */
export default function FunctionsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
