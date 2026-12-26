"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { termsEngine } from "./engine"
import { OWN, PAGE } from "./more-circles"

const two = twoBoards(termsEngine)
/** Its own board to find things out on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

/** Circles: a circle rolled along a line for its circumference, and cut into slices for its area. */
export default function CirclesLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
