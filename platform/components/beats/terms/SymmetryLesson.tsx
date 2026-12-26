"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { termsEngine } from "./engine"
import { ALONE, CHECK, OWN } from "./more-sym"

const two = twoBoards(termsEngine)
/** Folds and turns first, then exam questions alone, a check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.alone(ALONE), ...two.check("k", CHECK), ...two.own(OWN.slice(-1))]

/** Line and rotational symmetry: fold a shape, turn a line until the halves match, and turn a shape to count how often it fits. */
export default function SymmetryLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
