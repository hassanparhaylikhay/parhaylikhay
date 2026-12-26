"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { termsEngine } from "./engine"
import { ALONE, CHECK, OWN } from "./more-shapes"

const two = twoBoards(termsEngine)
/** Every shape made and named first, then exam questions alone, a check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.alone(ALONE), ...two.check("k", CHECK), ...two.own(OWN.slice(-1))]

/** Naming shapes: lines, triangles, quadrilaterals, polygons and the parts of a circle. */
export default function TermsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
