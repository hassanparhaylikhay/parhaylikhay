"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-factors"
import { numberEngine } from "./engine"

/** Factors, multiples and primes: squares in equal rows, factors in pairs, multiples as hops, primes and the number square. */
export default function FactorsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
