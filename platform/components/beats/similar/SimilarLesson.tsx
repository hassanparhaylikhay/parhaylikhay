"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { simEngine } from "./engine"
import { OWN, PAGE } from "./more-similar"

const two = twoBoards(simEngine)
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

/** Similar shapes: the scale factor, a length from it, matching corners, and showing two triangles are similar. */
export default function SimilarLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
