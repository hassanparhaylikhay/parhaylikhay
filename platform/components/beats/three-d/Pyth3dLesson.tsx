"use client"

import BeatRunner from "../BeatRunner"
import { twoBoards } from "../join"
import { solidEngine } from "./engine"
import { OWN, PAGE } from "./more-pyth"

const two = twoBoards(solidEngine)
/** The solids to find the triangles in, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -2)), ...two.page(PAGE), ...two.own(OWN.slice(-2))]

/** Pythagoras in 3D: build a box, lift the hidden right-angled triangles out of it, and find any length inside a cuboid or a pyramid. */
export default function Pyth3dLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
