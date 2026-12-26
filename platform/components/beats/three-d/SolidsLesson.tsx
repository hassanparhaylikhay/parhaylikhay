"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { solidEngine } from "./engine"
import { ALONE, CHECK, OWN } from "./more-solids"

const two = twoBoards(solidEngine)
/** Every solid turned, counted and folded first, then exam questions alone, a check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.alone(ALONE), ...two.check("k", CHECK), ...two.own(OWN.slice(-1))]

/** Solids and nets: faces, edges and vertices counted by tapping, the solids by name, and nets folded up into them. */
export default function SolidsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
