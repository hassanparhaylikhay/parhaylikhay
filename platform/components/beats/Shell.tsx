"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowRight, ChevronLeft, ChevronRight, Delete, Minus, Plus, X } from "lucide-react"
import styles from "./beats.module.css"
import { Phrase, Tex } from "./Tex"
import { endsApart } from "./textsize"

/**
 * Everything around the board: a hairline for progress, a quiet way out,
 * one phrase at a time, a short note under it when needed, and a continue
 * button only when the beat asks for one. Nothing else. When a new part
 * of the lesson starts, its title comes up over the board and leaves.
 */
export default function Shell({
  progress,
  phrase,
  phraseKey,
  note,
  noteKey,
  noteTone = "wrong",
  cta,
  onCta,
  closeHref,
  card = null,
  onSkipCard,
  onCarryOn,
  onStartOver,
  onBack = null,
  onForward = null,
  children,
}: {
  progress: number
  phrase: string
  phraseKey: string
  note: string | null
  noteKey: string
  /** "wrong" is a correction (pink); "calm" is a neutral remark. */
  noteTone?: "wrong" | "calm"
  cta: string | null
  onCta: () => void
  closeHref: string
  /** a section title over the board (see chapter.ts) */
  card?: { text: string; key: string; leaving: boolean; /** the lesson was left halfway, in this part of it: the title asks */ place?: { part: string } } | null
  onSkipCard?: () => void
  onCarryOn?: () => void
  onStartOver?: () => void
  /** back one frame (null: hidden) */
  onBack?: (() => void) | null
  /** forward one frame, over frames already seen (null: hidden) */
  onForward?: (() => void) | null
  children: React.ReactNode
}) {
  return (
    <div className={styles.root} data-beat-root="">
      <div className={styles.progress} style={{ width: `${Math.round(progress * 1000) / 10}%` }} />
      <a href={closeHref} className={styles.close} aria-label="Leave the lesson">
        <X size={18} strokeWidth={1.8} />
      </a>
      {children}
      <PhraseLine text={phrase} k={phraseKey} note={note ? (
        // the note sits right under the phrase, however many lines the phrase wraps to
        <div key={noteKey} className={styles.note} style={noteTone === "calm" ? { color: "#c8c6be" } : undefined}>
          <Phrase text={note} />
        </div>
      ) : null} />
      {cta !== null && (
        <div className={styles.ctaWrap}>
          <button key={phraseKey} type="button" onClick={onCta} className={`${styles.cta} ${cta ? styles.ctaWide : ""}`}
            aria-label={cta || "Continue"}>
            {cta ? <span>{cta}</span> : <ArrowRight size={20} strokeWidth={1.8} />}
          </button>
        </div>
      )}
      {onBack && (
        <button type="button" className={`${styles.nav} ${styles.navBack}`} onClick={onBack} aria-label="Back">
          <ChevronLeft size={20} strokeWidth={1.8} />
        </button>
      )}
      {onForward && (
        <button type="button" className={`${styles.nav} ${styles.navForward}`} onClick={onForward} aria-label="Forward">
          <ChevronRight size={20} strokeWidth={1.8} />
        </button>
      )}
      {card && (
        <div key={card.key} className={`${styles.card} ${card.leaving ? styles.cardLeaving : ""}`}
          style={card.place ? { cursor: "default" } : undefined}
          onPointerDown={card.leaving || card.place ? undefined : e => { e.preventDefault(); onSkipCard?.() }}>
          <div className={styles.cardInner}>
            <div className={styles.cardTitle}><Phrase text={card.text} /></div>
            {card.place && (
              <div className={styles.cardAsk}>
                {card.place.part && <p className={styles.cardPart}>You got to <span><Phrase text={card.place.part} /></span>.</p>}
                <div className={styles.cardButtons}>
                  <button type="button" className={`${styles.cta} ${styles.ctaWide}`} onClick={onCarryOn}>Carry on</button>
                  <button type="button" className={styles.cardAgain} onClick={onStartOver}>Start again</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/** The outgoing phrase lifts away while the next one settles in. */
function PhraseLine({ text, k, note }: { text: string; k: string; note: React.ReactNode }) {
  const [cur, setCur] = useState({ k, text, apart: false })
  const [old, setOld] = useState<typeof cur | null>(null)
  if (cur.k !== k) {
    setOld(cur)
    setCur({ k, text, apart: endsApart(text) })
  }
  useEffect(() => {
    if (!old) return
    const t = setTimeout(() => setOld(null), 420)
    return () => clearTimeout(t)
  }, [old])
  return (
    <div className={styles.phraseWrap}>
      {old && (
        <div key={`o-${old.k}`} className={`${styles.phrase} ${styles.phraseOut}`}>
          <Phrase text={old.text} apart={old.apart} />
        </div>
      )}
      <div key={`n-${cur.k}`} className={styles.phrase} style={{ animationDelay: old ? "200ms" : "0ms" }}>
        <Phrase text={cur.text} apart={cur.apart} />
        {note}
      </div>
    </div>
  )
}

export const DIGIT_KEYS: string[][] = [
  ["1", "2", "3", "4", "5", "back"],
  ["6", "7", "8", "9", "0", "go"],
]

/** A calculator's function keys, as maths (sin⁻¹ reads as it does on paper). */
const FN_KEY_TEX: Record<string, string> = { "π": "\\pi", sin: "\\sin", cos: "\\cos", tan: "\\tan", "sin⁻¹": "\\sin^{-1}", "cos⁻¹": "\\cos^{-1}", "tan⁻¹": "\\tan^{-1}", "x²": "x^{2}", "x³": "x^{3}", "xⁿ": "x^{n}", "√": "\\sqrt{\\phantom{x}}", sqrt: "\\sqrt{\\phantom{x}}", "∛": "\\sqrt[3]{\\phantom{x}}", cbrt: "\\sqrt[3]{\\phantom{x}}" }

/** The keypad: digits by default, or any rows of keys (a calculator: see calc.ts). Holding the delete key keeps deleting. */
/** The ÷ key while a fraction is being typed: where it takes the cursor, down under the line or out beside the fraction. */
function FracKey({ to }: { to: "down" | "out" }) {
  const box = (y: number) => <rect x={3.7} y={y} width={7.6} height={7.6} rx={1} fill="none" stroke="currentColor" strokeWidth={1.4} />
  const cursor = (x: number, y: number, h: number) => <line x1={x} x2={x} y1={y} y2={y + h} stroke="#ff4670" strokeWidth={2.2} strokeLinecap="round" />
  return (
    <svg width={to === "out" ? 21 : 15} height={27} viewBox={`0 0 ${to === "out" ? 21 : 15} 27`} aria-hidden="true">
      {box(1)}
      <line x1={0.5} x2={14.5} y1={13} y2={13} stroke="currentColor" strokeWidth={1.6} />
      {to === "down" ? cursor(7.5, 17, 8.5) : <>{box(17.4)}{cursor(19, 5.5, 15)}</>}
    </svg>
  )
}

export function Keypad({ top, cx, onKey, rows = DIGIT_KEYS, lit = [], faces = {}, still = false, arrow = false }: { top: number; cx?: number; onKey: (k: string) => void; rows?: string[][]; lit?: string[]; /** the ÷ key shows where it takes the cursor in a fraction */ faces?: Record<string, "down" | "out">; /** shown only to point at keys (a Show me how step): it takes no presses */ still?: boolean; /** the green key is an arrow even on a calculator's pad (it goes on to the next box) */ arrow?: boolean }) {
  const held = useRef<ReturnType<typeof setTimeout> | null>(null)
  const letGo = () => { if (held.current) { clearTimeout(held.current); held.current = null } }
  useEffect(() => letGo, [])
  const press = (k: string) => {
    letGo()
    onKey(k)
    if (k !== "back") return
    const again = () => { onKey(k); held.current = setTimeout(again, 60) }
    held.current = setTimeout(again, 420)
  }
  // a calculator's = (a pad for writing primes has × too, but it is not a calculator: its key is the arrow)
  // a calculator pad shows "=" (a product pad of primes, with its power key and no ÷, shows the arrow)
  const calc = rows.some(r => r.some(k => k.startsWith("sin") || k === "×")) && (!rows.some(r => r.includes("xⁿ")) || rows.some(r => r.includes("÷")))
  // a keypad with SHIFT sets its function keys as maths, so they look the same shifted or not
  const shiftPad = rows.some(r => r.includes("SHIFT"))
  // an algebra pad (it has letters): its square key squares what is before it, so it shows an empty box squared
  const algPad = rows.some(r => r.some(k => /^[a-z]$/.test(k)))
  const row = (keys: string[], i: number) => (
    <div key={i} className={styles.keyRow}>
      {keys.map((k, j) => (
        <button key={`${i}-${j}`} type="button" className={`${styles.key} ${k === "go" ? `${styles.keyGo} ${keys.includes("formula") ? styles.keyOne : ""}` : ""} ${k.length > 1 && k !== "go" && k !== "back" ? styles.keyFn : ""} ${k === "SHIFT" ? styles.keyShift : ""} ${k === "formula" ? styles.keyWord : ""} ${lit.includes(k) ? styles.keyLit : ""}`}
          onPointerDown={e => { e.preventDefault(); if (!still) press(k) }}
          onPointerUp={letGo} onPointerLeave={letGo} onPointerCancel={letGo}
          tabIndex={still ? -1 : undefined}
          aria-label={still ? undefined : k === "go" ? "Check" : k === "back" ? "Delete" : k === "∨" ? "or" : k}>
          {faces[k] ? <FracKey to={faces[k]} /> : k === "back" ? <Delete size={19} strokeWidth={1.7} /> : k === "go" ? (calc && !arrow ? "=" : <ArrowRight size={20} strokeWidth={2} />) : algPad && k === "x²" ? <Tex tex={"\\square^{2}"} /> : algPad && k === "xⁿ" ? <Tex tex={"\\square^{n}"} /> : (shiftPad || ["x²", "x³", "xⁿ", "√", "sqrt", "∛", "cbrt", "π"].includes(k)) && FN_KEY_TEX[k] ? <Tex tex={FN_KEY_TEX[k]} /> : /^[a-z]$/i.test(k) ? <Tex tex={k} /> : k === "∨" ? "or" : k}
        </button>
      ))}
    </div>
  )
  return (
    // centred under the board, or (beside the working on a wide screen) centred on `cx`
    // (a zero-width column centred on cx: its rows overflow it evenly both ways; transform is the entry animation's)
    <div className={`${styles.keypad} ${rows.some(r => r.length > 7) ? styles.keypadWide : ""}`} aria-hidden={still || undefined} style={{ ...(cx === undefined ? { top } : { top, left: cx, right: "auto", width: 0 }), ...(still ? { pointerEvents: "none" as const } : {}) }}>
      {rows.map(row)}
    </div>
  )
}

/** Fewer or more sides: the only controls that sit off the shape. */
export function Stepper({ top, n, onStep }: { top: number; n: number; onStep: (d: number) => void }) {
  return (
    <div className={styles.keypad} style={{ top, flexDirection: "row", justifyContent: "center", gap: 18 }}>
      <button type="button" className={styles.key} style={{ width: 52, height: 52, borderRadius: 26 }}
        onPointerDown={e => { e.preventDefault(); onStep(-1) }} aria-label="Fewer sides">
        <Minus size={20} strokeWidth={2} />
      </button>
      <span style={{ minWidth: 92, textAlign: "center", fontSize: 17, color: "#c8c6be", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
        <Phrase text={`$${n}$ sides`} />
      </span>
      <button type="button" className={styles.key} style={{ width: 52, height: 52, borderRadius: 26 }}
        onPointerDown={e => { e.preventDefault(); onStep(1) }} aria-label="More sides">
        <Plus size={20} strokeWidth={2} />
      </button>
    </div>
  )
}

/** A few words to pick from, for questions whose answer is a name. */
export function Choices({ top, options, picked, state, wrongAt, onPick, answer, span }: {
  top: number
  /** a column to sit in (its left and right), else the whole width */
  span?: [number, number]
  options: string[]
  picked: number | null
  /** "guessed": a guess that was not right. It is never marked wrong, and never green: the right one lights up instead. */
  state: "idle" | "wrong" | "right" | "guessed"
  wrongAt: number
  onPick: (k: number) => void
  /** the right option, shown green after a guess that missed it */
  answer?: number
}) {
  return (
    <div className={styles.choices} style={span ? { top, left: span[0], right: "auto", width: span[1] - span[0], flexWrap: "wrap" } : { top }}>
      {options.map((o, k) => {
        const mark = picked === k
          ? (state === "right" ? styles.choiceRight : state === "wrong" ? styles.choiceWrong : state === "guessed" ? styles.choiceGuess : "")
          : state === "guessed" && k === answer ? styles.choiceReveal : ""
        return (
          <button key={picked === k ? `${k}-${wrongAt}` : k} type="button" className={`${styles.choice} ${mark}`}
            onPointerDown={e => { e.preventDefault(); onPick(k) }}>
            <Phrase text={o} />
          </button>
        )
      })}
    </div>
  )
}
