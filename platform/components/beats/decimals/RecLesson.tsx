"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-rec"
import { decimalsEngine } from "./engine"

/** Recurring decimals to fractions: call it x, slide a copy until the repeating digits line up, take away. */
export default function RecurringDecimalsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={decimalsEngine} beats={BEATS} closeHref={closeHref} />
}
