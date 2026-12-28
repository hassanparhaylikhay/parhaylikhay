"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-reflect"
import { algebraEngine } from "./engine"

/** Reflections: tracing paper folded over a mirror line, and a mirror line the student drags. */
export default function ReflectLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
