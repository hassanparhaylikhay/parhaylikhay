"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-hcf"
import { numberEngine } from "./engine"

/** HCF and LCM: lists and hops, the Venn diagram of primes, and the powers table. */
export default function HcfLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
