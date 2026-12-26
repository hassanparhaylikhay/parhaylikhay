"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { solidEngine } from "./engine"
import { OWN, PAGE } from "./more-units"

const two = twoBoards(solidEngine)
/** Its own board to find things out on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

/** Units of measure: a metre stick, a ladder of units, a square cm split into mm squares, and a litre filled with cm cubes. */
export default function UnitsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
