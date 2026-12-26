"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { solidEngine } from "./engine"
import { OWN, PAGE } from "./more-angles3d"

const two = twoBoards(solidEngine)
/** The solids to find the shadows and angles on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -2)), ...two.page(PAGE), ...two.own(OWN.slice(-2))]

/** Angles in 3D: a stick and its shadow, the angle between a line and the floor, and heights above a point seen from two places. */
export default function Angles3dLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
