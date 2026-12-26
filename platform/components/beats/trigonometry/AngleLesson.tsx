"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { angleEngine } from "./engine"
import { OWN, PAGE } from "./more-angle"

const two = twoBoards(angleEngine)
/** Its own board to find things out on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

/** Trigonometry: finding an angle, with sin⁻¹, cos⁻¹ and tan⁻¹, and angles of elevation and depression. */
export default function AngleLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
