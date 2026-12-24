"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-factor2"
import { algebraEngine } from "./engine"

/** Factorising further: in pairs, a square take away a square, quadratics. */
export default function FactorFurtherLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
