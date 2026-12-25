"use client"

import BeatRunner, { type BeatEngine } from "../BeatRunner"
import Stage from "./Stage"
import { twoBoards } from "../join"
import { OWN, PAGE } from "./more"
import {
  type Scene, type Layout, createScene, layout, step, resize, pointerDown, pointerMove, pointerUp, typeKey,
  angleList, posOf, angOf, chordCm, distCm, sliderAngle,
} from "./scene"

/** Circle theorems III: its board, for the shared runner (BeatRunner.tsx). */
const engine: BeatEngine<Scene, Layout> = {
  createScene, layout, step, resize, pointerDown, pointerMove, pointerUp, typeKey, Stage,
  cursor: S => (S.drag ? "grabbing"
    : ["join", "drawChord", "drawPerp", "drawSym", "compass"].includes(S.mode) ? "crosshair"
    : ["tapMid", "place"].includes(S.mode) ? "pointer" : "default"),
  debug: { layout, angleList, posOf, angOf, chordCm, distCm, sliderAngle },
  // only what the student just drew or moved lights up
  onDone: S => { if (S.touched) S.flashGood = Math.max(S.flashGood, 0.8) },
}

const two = twoBoards(engine)
/** Its own board to find things out on, the number board for the exam questions and the check, and the summary last. */
const BEATS = [...two.own(OWN.slice(0, -1)), ...two.page(PAGE), ...two.own(OWN.slice(-1))]

export default function CircleTheorems3Lesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={two.engine} beats={BEATS} closeHref={closeHref} />
}
