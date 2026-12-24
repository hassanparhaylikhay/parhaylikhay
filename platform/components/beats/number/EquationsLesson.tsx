"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-equations"
import { algebraEngine } from "./engine"

/** Solving linear equations: the balance, moving across, x on both sides and brackets. */
export default function EquationsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
