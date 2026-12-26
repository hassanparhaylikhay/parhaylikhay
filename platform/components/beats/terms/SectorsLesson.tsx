"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { termsEngine } from "./engine"
import { OWN, PAGE } from "./more-sectors"

const two = twoBoards(termsEngine)
/** Its own board to find things out on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

/** Arcs and sectors: a sector as a part of its circle, its arc and its area. */
export default function SectorsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
