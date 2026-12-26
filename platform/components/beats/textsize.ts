import styles from "./beats.module.css"
import { phraseHtml, sentencesOf } from "./Tex"

/**
 * How big a piece of lesson text really draws (a phrase, a question card, a
 * choice). The board lays itself out around these, and a count of letters
 * cannot see a fraction inside brackets or a formula that will not wrap. Each
 * is measured once in the page, with the same styles it is drawn with, and
 * kept. Null where there is no page yet: the caller falls back to a guess.
 */

interface Size { w: number; h: number }
const kept = new Map<string, Size & { until: number }>()
let host: HTMLDivElement | null = null
let hooked = false

function sizeOf(key: string, make: () => HTMLElement): Size | null {
  const now = typeof performance === "undefined" ? 0 : performance.now()
  const hit = kept.get(key)
  if (hit && now < hit.until) return hit
  const root = typeof document === "undefined" ? null : document.querySelector<HTMLElement>("[data-beat-root]")
  if (!root) return null
  if (!hooked && document.fonts) {
    hooked = true
    // a font that arrives later changes every size
    document.fonts.addEventListener("loadingdone", () => kept.clear())
  }
  if (!host) {
    host = document.createElement("div")
    host.setAttribute("aria-hidden", "true")
    host.style.cssText = "position:absolute;left:-10000px;top:0;visibility:hidden;pointer-events:none"
    document.body.appendChild(host)
  }
  host.style.fontFamily = getComputedStyle(root).fontFamily
  const el = make()
  host.appendChild(el)
  const r = el.getBoundingClientRect()
  host.removeChild(el)
  if (kept.size > 1500) kept.clear()
  // while the fonts are still coming, a size is only good for a moment
  const size = { w: r.width, h: r.height, until: document.fonts?.status === "loading" ? now + 150 : Infinity }
  kept.set(key, size)
  return size
}

const block = (cls: string, css: string, html: string) => {
  const el = document.createElement("div")
  el.className = cls
  el.style.cssText = `position:static;animation:none;transform:none;box-sizing:border-box;margin:0;${css}`
  el.innerHTML = html
  return el
}

/** The height of a phrase wrapped to `width` (the room for its words, without the side padding). */
export const phraseHeight = (text: string, width: number): number | null =>
  sizeOf(`p|${Math.round(width)}|${typeof window === "undefined" ? 0 : window.innerWidth}|${text}`, () => block(styles.phrase, `width:${width}px;max-width:none;padding:0`, phraseHtml(text)))?.h ?? null

/** Can a phrase on this screen end its lines between its sentences without taking one line more? */
export function endsApart(text: string): boolean {
  // (not while the fonts are still coming: what is measured then is not what is drawn)
  if (typeof window === "undefined" || document.fonts?.status === "loading" || sentencesOf(text).length < 2) return false
  const width = Math.min(0.92 * window.innerWidth, 760) - 40, plain = phraseHeight(text, width)
  const apart = sizeOf(`a|${Math.round(width)}|${window.innerWidth}|${text}`, () => block(styles.phrase, `width:${width}px;max-width:none;padding:0`, phraseHtml(text, true)))?.h
  return plain !== null && apart !== undefined && apart <= plain + 1
}

/** The height of a note under a phrase, its words wrapped to `width`. */
export const noteHeight = (text: string, width: number): number | null =>
  sizeOf(`n|${Math.round(width)}|${text}`, () => block(styles.note, `width:${width}px;max-width:none;padding:0`, phraseHtml(text)))?.h ?? null

/** The height of a question card's words ("\n" starts a new line), without its label and padding. */
export const cardTextHeight = (text: string, width: number, size: number): number | null =>
  sizeOf(`c|${Math.round(width)}|${size}|${text}`, () => block(styles.qcard, `width:${width}px;font-size:${size}px;line-height:1.5`, text.split("\n").map(ln => `<div>${phraseHtml(ln)}</div>`).join("")))?.h ?? null

/**
 * The rows a set of choices takes in a column `width` wide: how tall they are
 * together, with the gaps between the rows.
 */
export const choicesHeight = (options: string[], width: number, gap = 8): number | null => choiceRows(options, width, gap)?.h ?? null
/** The same, and how wide the bottom row is. */
export function choiceRows(options: string[], width: number, gap = 8): { h: number; last: number } | null {
  let x = 0, row = 0, total = 0
  for (const o of options) {
    const s = sizeOf(`o|${Math.round(width)}|${typeof window === "undefined" ? 0 : window.innerWidth}|${o}`, () => block(styles.choice, `display:inline-block;max-width:${width}px`, phraseHtml(o)))
    if (!s) return null
    if (x > 0 && x + gap + s.w > width + 0.5) { total += row + gap; x = 0; row = 0 }
    x += (x > 0 ? gap : 0) + s.w
    row = Math.max(row, s.h)
  }
  return { h: total + row, last: x }
}

/** How wide a student's sentence (number/sentence.ts) is written in a column of this width. */
export const sentenceWide = (width: number) => Math.min(width - 28, 700)
/** How tall it is, each gap as wide as the longest word for it, with the sentence over it. */
export function sentenceHeight(T: { parts: (string | number)[]; gaps: string[][]; above?: string }, width: number): number | null {
  const gap = (g: number) => `<span class="${styles.gap}">${T.gaps[g].map(o => `<span class="${styles.gapOpt}">${phraseHtml(o)}</span>`).join("")}</span>`
  const html = T.parts.map((p, i) => {
    if (typeof p === "string") return phraseHtml(p.slice(i && typeof T.parts[i - 1] === "number" ? p.search(/\s|$/) : 0))
    const after = T.parts[i + 1]
    return `<span class="${styles.together}">${gap(p)}${typeof after === "string" ? after.slice(0, after.search(/\s|$/)) : ""}</span>`
  }).join("")
  const all = `${T.above ? `<div class="${styles.saidPast}">${phraseHtml(T.above)}</div>` : ""}<div>${html}</div>`
  return sizeOf(`s|${Math.round(width)}|${typeof window === "undefined" ? 0 : window.innerWidth}|${all}`, () => block(styles.said, `width:${width}px`, all))?.h ?? null
}
