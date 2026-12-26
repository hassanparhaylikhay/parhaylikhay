"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { solidEngine } from "./engine"
import { OWN, PAGE } from "./more-compound"

const two = twoBoards(solidEngine)
/** Its own board to find things out on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

/** Compound solids: a cone on a hemisphere, a cone on a cylinder, and a frustum, with only the outside counted. */
export default function CompoundLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
