"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-compare"
import { algebraEngine } from "./engine"

/** Comparing data: two cricketers as dots on one scale, comments the student finishes in words, and what a table or a chart cannot tell us. */
export default function CompareLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
