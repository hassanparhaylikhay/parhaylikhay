"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-vennp"
import { algebraEngine } from "./engine"

/** Probability from Venn diagrams, on the shared lesson runner with the number board. */
export default function VennPLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
