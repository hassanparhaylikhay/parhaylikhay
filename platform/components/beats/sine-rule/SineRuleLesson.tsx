"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { sineEngine } from "./engine"
import { OWN, PAGE } from "./more-sine"

const two = twoBoards(sineEngine)
/** Its own board to find things out on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

/** The sine rule: bigger angle, longer side; the rule found, shown why, and used for sides and angles. */
export default function SineRuleLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
