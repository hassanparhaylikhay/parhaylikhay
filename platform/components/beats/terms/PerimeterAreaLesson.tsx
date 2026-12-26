"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { termsEngine } from "./engine"
import { OWN, PAGE } from "./more-area"

const two = twoBoards(termsEngine)
/** Its own board to find things out on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

/** Perimeter and area: walking round a shape, counting squares, and the area formulas built by cutting and turning shapes. */
export default function PerimeterAreaLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
