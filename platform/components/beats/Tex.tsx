"use client"

import katex, { type KatexOptions } from "katex"
import styles from "./beats.module.css"

/**
 * KaTeX for beat lessons. Every number, unit and symbol a student reads goes
 * through here. Rendered strings are cached because the stage re-renders on
 * every animation frame and labels rarely change between frames.
 */
const cache = new Map<string, string>()

/** The answer box marks each typed character (where a tap lands, where the cursor sits): the only HTML KaTeX may write. */
const OPTIONS: KatexOptions = {
  throwOnError: false,
  output: "html",
  trust: c => c.command === "\\htmlData" || c.command === "\\htmlClass",
  strict: (code: string) => (code === "htmlExtension" ? "ignore" : "warn"),
}

export function texHtml(tex: string): string {
  let html = cache.get(tex)
  if (html === undefined) {
    html = katex.renderToString(tex, OPTIONS)
    if (cache.size > 2000) cache.clear()
    cache.set(tex, html)
  }
  return html
}

export function Tex({ tex, className, style }: { tex: string; className?: string; style?: React.CSSProperties }) {
  return <span className={className} style={style} dangerouslySetInnerHTML={{ __html: texHtml(tex) }} />
}

// ── words with maths in them ─────────────────────────────────────────────

type Bit = { tex: string } | { words: string }
/** What is written touching a formula and must not be left alone on the next line: a full stop or question mark, "-axis", the s of "xs". */
const TAIL = /^(?:[.,;:?!%)\]’”]+|-[a-z]+[.,;:?!)]*|(?:s|st|nd|rd|th)(?![a-z])[.,;:?!)]*)/
const HEAD = /[([“‘]$/

/** A wide gap (an em space), where a line may end. */
const GAP = "\u2003"
/** Items written in one formula with wide gaps between them (a list of equations, the terms of a sequence), each on its own, so a line may end between two of them. */
function items(tex: string): string[] {
  const out = [""]
  let depth = 0
  for (let i = 0; i < tex.length; i++) {
    const gap = depth === 0 ? /^\\q?quad(?![a-zA-Z])/.exec(tex.slice(i)) : null
    if (gap) { i += gap[0].length - 1; out.push(""); continue }
    if (tex[i] === "{") depth++
    else if (tex[i] === "}") depth--
    out[out.length - 1] += tex[i]
  }
  return out.map(t => t.trim())
}

/** A phrase in the pieces that stay together: a formula keeps the bracket before it and the punctuation after it on its own line. */
export function phrasePieces(text: string): Bit[][] {
  const isTex = (p: string | undefined) => !!p && p.length > 1 && p.startsWith("$") && p.endsWith("$")
  const parts = text.split(/(\$[^$]+\$)/g).filter(Boolean).flatMap(p => (isTex(p) && p.includes("quad")
    ? items(p.slice(1, -1)).flatMap((t, i) => [...(i ? [GAP] : []), ...(t ? [`$${t}$`] : [])])
    : [p]))
  const out: Bit[][] = []
  parts.forEach((p, i) => {
    if (!isTex(p)) { if (p) out.push([{ words: p }]); return }
    const piece: Bit[] = [{ tex: p.slice(1, -1) }]
    const before = out.at(-1)?.[0]
    // (a bracket before it, or the unit it is a power of: m²)
    const h = before && out.at(-1)!.length === 1 && "words" in before ? (p[1] === "^" ? /\S+$/ : HEAD).exec(before.words) : null
    if (h && before && "words" in before) {
      piece.unshift({ words: h[0] })
      before.words = before.words.slice(0, h.index)
      if (!before.words) out.pop()
    }
    const after = parts[i + 1]
    const m = after && !isTex(after) ? TAIL.exec(after) : null
    if (m) { piece.push({ words: m[0] }); parts[i + 1] = after.slice(m[0].length) }
    out.push(piece)
  })
  return out
}

/** A phrase cut into its sentences (a formula is never cut). */
export function sentencesOf(text: string): string[] {
  const out = [""]
  for (const p of text.split(/(\$[^$]+\$)/g)) {
    if (p.length > 1 && p.startsWith("$") && p.endsWith("$")) { out[out.length - 1] += p; continue }
    let at = 0
    for (const m of p.matchAll(/[.?!][”’)]?\s+/g)) { out[out.length - 1] += p.slice(at, m.index + m[0].length); out.push(""); at = m.index + m[0].length }
    out[out.length - 1] += p.slice(at)
  }
  return out.map(s => s.trim()).filter(Boolean)
}

/**
 * A phrase of plain words with $...$ maths inside it. A word the student
 * should learn is written *like this*: it shows in yellow. One in the colour of
 * its part of the picture is written *b:boys* (blue) or *p:girls* (pink). With `apart`, a
 * line ends between two sentences rather than inside one.
 */
export function Phrase({ text, apart = false }: { text: string; apart?: boolean }) {
  if (apart) return <>{sentencesOf(text).map((s, i) => <span key={i}>{i ? " " : ""}<span className={styles.sentence}><Phrase text={s} /></span></span>)}</>
  const bit = (b: Bit, i: number) => ("tex" in b ? <Tex key={i} tex={b.tex} /> : <Words key={i} text={b.words} />)
  return (
    <>
      {phrasePieces(text).map((p, i) => (p.length > 1 ? <span key={i} className={styles.together}>{p.map(bit)}</span> : bit(p[0], i)))}
    </>
  )
}

/** *b:boys*: the word, and its colour when it has one of its own. */
const toned = (b: string): { t: string; col?: string } => { const m = /^\*([bp]):(.+)\*$/.exec(b); return m ? { t: m[2], col: m[1] === "b" ? "#00abfa" : "#ff4670" } : { t: b.slice(1, -1) } }

function Words({ text }: { text: string }) {
  const bits = text.split(/(\*[^*]+\*)/g).filter(Boolean)
  return (
    <>
      {bits.map((b, i) =>
        b.length > 2 && b.startsWith("*") && b.endsWith("*")
          ? <span key={i} className={styles.keyword} style={toned(b).col ? { color: toned(b).col } : undefined}>{toned(b).t}</span>
          : <span key={i}>{b}</span>,
      )}
    </>
  )
}

/** The same phrase as HTML, for measuring how it will draw (textsize.ts). */
export function phraseHtml(text: string, apart = false): string {
  if (apart) return sentencesOf(text).map(s => `<span class="${styles.sentence}">${phraseHtml(s)}</span>`).join(" ")
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  const words = (t: string) => t.split(/(\*[^*]+\*)/g).filter(Boolean).map(b => (b.length > 2 && b.startsWith("*") && b.endsWith("*") ? `<span class="${styles.keyword}">${esc(toned(b).t)}</span>` : `<span>${esc(b)}</span>`)).join("")
  const bit = (b: Bit) => ("tex" in b ? `<span>${texHtml(b.tex)}</span>` : words(b.words))
  return phrasePieces(text).map(p => (p.length > 1 ? `<span class="${styles.together}">${p.map(bit).join("")}</span>` : bit(p[0]))).join("")
}
