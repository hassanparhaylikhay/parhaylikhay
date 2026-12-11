"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-primes"
import { numberEngine } from "./engine"

/** Prime factors: factor trees, powers, exam questions, square and cube numbers from their primes. */
export default function PrimesLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
