"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-sets"
import { numberEngine } from "./engine"

/** Sets and Venn diagrams: elements, the universal set, complements, intersection and union, shading, and counting. */
export default function SetsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
