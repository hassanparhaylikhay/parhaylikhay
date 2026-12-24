"use client"

import { useSyncExternalStore } from "react"
import { placeIn, resultOf } from "@/components/beats/place"
import styles from "./learn.module.css"

/** Something kept on this device, as text (empty while the page is built, and where nothing is kept). It is read again when the student comes back to the page. */
const watch = (again: () => void) => {
  window.addEventListener("pageshow", again)
  window.addEventListener("storage", again)
  return () => { window.removeEventListener("pageshow", again); window.removeEventListener("storage", again) }
}
const useKept = (get: () => string) => useSyncExternalStore(watch, get, () => "")

/** How this student's best check on a lesson went: "4 of 5". */
export function Score({ slug }: { slug: string }) {
  const r = useKept(() => { const x = resultOf(slug); return x ? `${x.best} of ${x.of}` : "" })
  if (!r) return null
  const [best, of] = r.split(" of ")
  return <span className={styles.score} style={best === of ? { color: "#0fee89" } : undefined} aria-label={`Your best check: ${r}`}>{r}</span>
}

/** The way into a lesson: "Carry on" where it was left halfway. */
export function Go({ slug }: { slug: string }) {
  const left = useKept(() => (placeIn(slug) ? "1" : ""))
  return (
    <p className={`mt-auto pt-2 sm:pt-4 text-[13px] sm:text-[14px] font-medium ${left ? styles.carry : styles.start}`}>
      {left ? "Carry on" : "Start"} <span className={styles.arrow} aria-hidden>→</span>
    </p>
  )
}
