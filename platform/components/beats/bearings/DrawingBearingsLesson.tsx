"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { mapEngine } from "./engine"
import { ALONE, CHECK, OWN } from "./more-drawing"

const two = twoBoards(mapEngine)
/** Each job shown and done together first, then the same tools with nothing set up, a check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.alone(ALONE), ...two.check("k", CHECK), ...two.own(OWN.slice(-1))]

/** Measuring and drawing bearings: a protractor on a map, bearings past 180°, and a place found from two bearings. */
export default function DrawingBearingsLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
