"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-describe"
import { algebraEngine } from "./engine"

/** Unit 7: all four transformations together, which one it is and everything a full answer needs. */
export default function DescribeLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
