"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-indices"
import { numberEngine } from "./engine"

/** Indices: the rules, the zero index, negative and fractional indices. */
export default function IndicesLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
