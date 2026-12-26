"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { solidEngine } from "./engine"
import { ALONE, CHECK, OWN } from "./more-planes"

const two = twoBoards(solidEngine)
/** The sheet through every solid first, then exam questions alone, a check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.alone(ALONE), ...two.check("k", CHECK), ...two.own(OWN.slice(-1))]

/** Symmetry of solids: a sheet turned and tipped through a solid until its mirror image lands on it. */
export default function PlanesLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
