"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { cosEngine } from "./engine"
import { OWN, PAGE } from "./more-cos"

const two = twoBoards(cosEngine)
/** Its own board to find things out on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

/** The cosine rule: from Pythagoras to any angle, then finding a side and an angle with it. */
export default function CosRuleLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
