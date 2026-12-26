"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { trigEngine } from "./engine"
import { OWN, PAGE } from "./more-side"

const two = twoBoards(trigEngine)
/** Its own board to find things out on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

/** Trigonometry: from Pythagoras to finding any side (the main lesson). */
export default function TrigLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
