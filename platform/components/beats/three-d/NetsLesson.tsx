"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { solidEngine } from "./engine"
import { ALONE, CHECK, OWN } from "./more-nets"

const two = twoBoards(solidEngine)
/** Nets made, folded and drawn first, then exam questions alone, a check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.alone(ALONE), ...two.check("k", CHECK), ...two.own(OWN.slice(-1))]

/** Drawing nets: a cube's net made on squared paper and folded to check it, a cuboid's net drawn to size, and surface area from a net. */
export default function NetsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
