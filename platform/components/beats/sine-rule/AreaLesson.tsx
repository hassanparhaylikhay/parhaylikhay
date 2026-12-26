"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { cosEngine } from "./engine"
import { OWN, PAGE } from "./more-tri-area"

const two = twoBoards(cosEngine)
/** Its own board to find things out on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

/** The area of a triangle: ½ab sin C found from the height, used, worked backwards, and the shortest distance. */
export default function AreaLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
