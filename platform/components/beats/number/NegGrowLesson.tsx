"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-neggrow"
import { algebraEngine } from "./engine"

/** Unit 7: enlargements with a negative scale factor, through the light to the other side. */
export default function NegGrowLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
