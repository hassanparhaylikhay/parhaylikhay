"use client"

import BeatRunner from "../BeatRunner"
import { BEATS } from "./beats-translate"
import { algebraEngine } from "./engine"

/** Translations: tracing paper that slides, the column vector that writes itself as it goes, and images drawn corner by corner. */
export default function TranslateLesson({ closeHref }: { closeHref: string }) {
  return <BeatRunner engine={algebraEngine} beats={BEATS} closeHref={closeHref} />
}
