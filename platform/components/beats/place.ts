/**
 * What is kept on the student's own device: how far they got in a lesson, so
 * they can carry on from there, and how they did in its check. Nothing is
 * sent anywhere. A browser that keeps nothing (a private window) still runs
 * every lesson.
 */

/** Where a lesson was left: the beat, the part of the lesson it is in, and what its board asked to keep. */
export interface Place { beat: string; part: string; kept: unknown; at: string }
/** How a lesson's check went: right first time, out of how many, and the best so far. */
export interface Result { right: number; of: number; best: number; at: string }

const PLACE = (slug: string) => `pl:place:${slug}`
const RESULT = (slug: string) => `pl:check:${slug}`

/** The lesson on this page, by its address. */
export const lessonHere = () => (typeof window === "undefined" ? "" : window.location.pathname.split("/").filter(Boolean).pop() ?? "")

function read<T>(key: string): T | null {
  try { return JSON.parse(window.localStorage.getItem(key) ?? "null") as T | null } catch { return null }
}
function write(key: string, value: unknown) {
  try { if (value === null) window.localStorage.removeItem(key); else window.localStorage.setItem(key, JSON.stringify(value)) } catch { /* nothing is kept here */ }
}

export const placeIn = (slug: string) => read<Place>(PLACE(slug))
export const keepPlace = (slug: string, p: Omit<Place, "at"> | null) => write(PLACE(slug), p && { ...p, at: new Date().toISOString() })

export const resultOf = (slug: string) => read<Result>(RESULT(slug))
export const keepResult = (slug: string, right: number, of: number) => write(RESULT(slug), { right, of, best: Math.max(right, resultOf(slug)?.best ?? 0), at: new Date().toISOString() })
