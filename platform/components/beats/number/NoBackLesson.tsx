"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-noback"
import { algebraEngine } from "./engine"

/** Without replacement: the counter stays out, so the second branches of the tree change (Unit 8.3). */
export default function NoBackLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
