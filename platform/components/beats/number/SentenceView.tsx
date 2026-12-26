"use client"

import { type RefObject, useLayoutEffect, useRef } from "react"
import styles from "../beats.module.css"
import { Choices } from "../Shell"
import { Phrase } from "../Tex"
import { sentenceHeight, sentenceWide } from "../textsize"
import type { Layout, Scene } from "./scene"

/** A word in its gap: it comes from the button that was tapped. */
function Word({ text, fromRef }: { text: string; fromRef: RefObject<DOMRect | null> }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const a = fromRef.current, el = ref.current
    fromRef.current = null
    if (!a || !el) return
    const b = el.getBoundingClientRect()
    el.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px)` }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(0.22, 1, 0.36, 1)" })
  }, [fromRef])
  return <span ref={ref} className={styles.gapWord}><Phrase text={text} /></span>
}

/** The student's comment, with its gaps, and the words for the gap that is lit (sentence.ts). */
export default function SentenceView({ S, L }: { S: Scene; L: Layout }) {
  const fromRef = useRef<DOMRect | null>(null)
  const T = S.sent
  if (!T) return null
  const span = L.col ?? [0, S.w], W = sentenceWide(span[1] - span[0]), top = L.chipsY - 22
  const H = sentenceHeight(T, W) ?? 0
  const gap = (g: number) => {
    const k = T.got[g], cls = T.state === "right" ? styles.gapRight : T.state === "wrong" ? styles.gapWrong : g === T.at && T.state === "open" ? styles.gapOn : ""
    return (
      <button key={`g${g}${T.state === "wrong" ? T.wrongAt : ""}`} type="button" className={`${styles.gap} ${cls} ${g === T.at && T.state === "wrong" ? styles.gapOn : ""}`} disabled={T.state === "right"}
        aria-label={k === null ? "A gap to fill" : undefined} onPointerDown={e => { e.preventDefault(); T.onGap(S, g) }}>
        {T.gaps[g].map((o, i) => <span key={i} className={styles.gapOpt} aria-hidden><Phrase text={o} /></span>)}
        {k !== null && <Word key={k} text={T.gaps[g][k]} fromRef={fromRef} />}
      </button>
    )
  }
  return (
    <div>
      <div className={styles.said} style={{ top, left: (span[0] + span[1]) / 2 - W / 2, width: W }}>
        {T.above && <div className={styles.saidPast}><Phrase text={T.above} /></div>}
        <div>
          {T.parts.map((p, i) => {
            if (typeof p === "string") {
              // (what is joined to the gap before it, a full stop or 's, stays with it)
              const at = i && typeof T.parts[i - 1] === "number" ? p.search(/\s|$/) : 0
              return p.length > at ? <Phrase key={i} text={p.slice(at)} /> : null
            }
            const after = T.parts[i + 1], tail = typeof after === "string" ? after.slice(0, after.search(/\s|$/)) : ""
            return <span key={i} className={styles.together}>{gap(p)}{tail}</span>
          })}
        </div>
      </div>
      {T.state !== "right" && (
        <div style={{ opacity: T.state === "reading" ? 0.35 : 1, transition: "opacity 200ms", pointerEvents: T.state === "reading" ? "none" : undefined }}
          onPointerDownCapture={e => { const b = (e.target as HTMLElement).closest("button"); fromRef.current = b?.getBoundingClientRect() ?? null }}>
          <Choices key={T.at} top={top + H + 14} span={L.col} options={T.gaps[T.at]} picked={null} state="idle" wrongAt={0} onPick={k => T.onWord(S, k)} />
        </div>
      )}
    </div>
  )
}
