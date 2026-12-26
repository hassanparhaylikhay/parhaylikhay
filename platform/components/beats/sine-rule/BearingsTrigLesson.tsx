"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { cosEngine } from "./engine"
import { OWN, PAGE } from "./more-brg"

const two = twoBoards(cosEngine)
/** Its own board to find things out on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

/** Bearings in triangles: the angle between two bearings, and a bearing from an angle, with the sine and cosine rules. */
export default function BearingsTrigLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
