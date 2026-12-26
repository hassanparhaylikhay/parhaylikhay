"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { mapEngine } from "./engine"
import { OWN, PAGE } from "./more-bearings"

const two = twoBoards(mapEngine)
/** Its own map to find things out on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -2)), ...two.page(PAGE), ...two.own(OWN.slice(-2))]

/** Bearings: measure a direction from North, clockwise, in three figures; find the bearing back; then exam questions, line by line. */
export default function BearingsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
