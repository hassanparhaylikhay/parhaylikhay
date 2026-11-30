"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-div"
import { decimalsEngine } from "./engine"

/** Dividing decimals: digits sliding for ÷ 10, sharing strips, short division, and dividing by a decimal by making it whole. */
export default function DivDecimalsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={decimalsEngine} beats={BEATS} closeHref={closeHref} />
}
