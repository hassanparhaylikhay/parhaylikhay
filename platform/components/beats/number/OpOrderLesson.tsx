"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-oporder"
import { numberEngine } from "./engine"

/** Order of operations: which part comes first, the written method line by line, brackets, powers, putting brackets in, and typing a fraction on a calculator. */
export default function OpOrderLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={numberEngine} beats={BEATS} closeHref={closeHref} />
}
