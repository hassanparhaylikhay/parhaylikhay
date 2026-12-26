"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-ptree"
import { algebraEngine } from "./engine"

/** Tree diagrams, on the shared lesson runner with the number board. */
export default function PTreeLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
