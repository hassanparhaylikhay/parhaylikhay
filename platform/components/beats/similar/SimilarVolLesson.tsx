"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { simEngine } from "./engine"
import { OWN, PAGE } from "./more-similar-vol"

const two = twoBoards(simEngine)
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

/** Areas and volumes of similar shapes: the area factor, the volume factor, and going back to a length. */
export default function SimilarVolLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
