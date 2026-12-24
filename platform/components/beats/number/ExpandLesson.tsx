"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-expand"
import { algebraEngine } from "./engine"

/** Expanding and factorising: one bracket, two brackets on a grid, and factorising backwards. */
export default function ExpandLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
