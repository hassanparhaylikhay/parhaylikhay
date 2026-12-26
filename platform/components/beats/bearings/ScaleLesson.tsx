"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { mapEngine } from "./engine"
import { OWN, PAGE } from "./more-scale"

const two = twoBoards(mapEngine)
/** Its own map to find things out on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

/** Scale drawings: a ruler on a map, real distances from the scale, and the scale as a ratio 1 : n; then exam questions, line by line. */
export default function ScaleLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
