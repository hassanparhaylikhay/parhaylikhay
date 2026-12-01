"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-compound"
import { solidEngine } from "./engine"

/** Compound solids: a cone on a hemisphere, a cone on a cylinder, and a frustum, with only the outside counted. */
export default function CompoundLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={solidEngine} beats={BEATS} closeHref={closeHref} />
}
