/**
 * Section titles. A beat that starts a new part of the lesson carries a
 * `chapter`. Before that beat, the part's name comes up alone on a plain board,
 * stays a moment, and leaves on its own; a tap sends it away sooner. The
 * beat itself starts as the title leaves, so its timers start then too.
 *
 * Shown when the student arrives by going forward. Going back, or opening a
 * beat directly with ?beat=N, skips it.
 */

/** seconds the title stays before it starts to leave */
export const CARD_HOLD = 1.9
/** seconds it takes to leave */
export const CARD_OUT = 0.45

export interface Card {
  text: string
  key: string
  /** scene time it came up */
  start: number
  /** scene time it started to leave, or null while it stays */
  leaving: number | null
  /** a lesson left halfway: the title stays, and asks whether to carry on from there or start again */
  place?: { n: number; part: string; kept: unknown }
}

/** The title card for beat `n`, or null when that beat starts no new part. */
export function cardFor(beats: { chapter?: string }[], n: number, now: number): Card | null {
  const text = beats[n]?.chapter
  if (!text) return null
  return { text, key: `${n}-${now.toFixed(3)}`, start: now, leaving: null }
}

/** What Shell needs to draw the card. */
export function cardView(c: Card | null) {
  return c ? { text: c.text, key: c.key, leaving: c.leaving !== null, place: c.place && { part: c.place.part } } : null
}

/** Mark where each part of a lesson starts. A title on a beat that does not exist throws, so a typo never ships. */
/** The same, for beats made in one go: the title comes before the first of them. */
export const titled = <B extends { chapter?: string }>(title: string, beats: B[]): B[] => beats.map((b, i) => (i ? b : { ...b, chapter: title }))

export function applyParts(beats: { id: string; chapter?: string }[], parts: [string, string][]) {
  for (const [id, title] of parts) {
    const b = beats.find(x => x.id === id)
    if (!b) throw new Error(`no beat called ${id}`)
    b.chapter = title
  }
}
