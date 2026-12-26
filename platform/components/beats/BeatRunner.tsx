"use client"

import "katex/dist/katex.min.css"
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from "react"
import styles from "./beats.module.css"
import Shell, { Choices, Keypad } from "./Shell"
import { choiceRows } from "./textsize"
import type { BeatOf } from "./beat"
import { offerShowMe, applyStep, endWalk, SHOW_ME_LABEL, TYPE_IT_IN, STEP_READ, type WalkScene } from "./walk"
import { cardFor, cardView, CARD_HOLD, CARD_OUT, type Card } from "./chapter"
import { keepPlace, lessonHere, placeIn } from "./place"

/** What the runner needs from a lesson's board. */
export interface RunnerScene extends WalkScene {
  flashGood: number
  drag: unknown
  note: { text: string; until: number; tone?: "wrong" | "calm" } | null
  /** a picture is still in the keypad's room: the keys come in once it has left */
  wait?: boolean
  /** what the teacher says now, in place of the beat's phrase (a new key brings it in as a new phrase) */
  voice?: { text: string; key: string } | null
  /** answers to choose from stand where the arrow would be: how much more room they take than one row of them (left out: none are there) */
  pickRoom?: number
}

type Point = [number, number]

/**
 * A lesson's board and how to drive it: the runner owns the beats, the
 * timing, the title cards, "Show me how", the keypad and the keyboard; the
 * engine owns everything on the board.
 */
export interface BeatEngine<S extends RunnerScene, L extends { keypadTop: number }> {
  createScene: () => S
  layout: (S: S) => L
  step: (S: S, dt: number) => void
  resize: (S: S, w: number, h: number) => void
  pointerDown: (S: S, p: Point, touch: boolean) => boolean
  pointerMove: (S: S, p: Point) => void
  pointerUp: (S: S) => void
  typeKey: (S: S, key: string) => void
  Stage: ComponentType<{ S: S; L: L }>
  /** the pointer over the board for the beat's task */
  cursor: (S: S) => string
  /** what `window.__beatApi` offers test scripts, beside the beat list (with ?debug) */
  debug?: Record<string, unknown>
  /** controls beside the keypad (a stepper, word choices); their handlers act on `S`, the live board */
  controls?: (S: S, L: L) => ReactNode
  /** a key the lesson handles before the runner does; true when it did */
  onKey?: (S: S, e: KeyboardEvent) => boolean
  /** what lights up when a doing beat is done (default: the board flashes green) */
  onDone?: (S: S) => void
  /** seconds past `minPlay` after which a playing beat offers the arrow anyway (null: never) */
  freeFallback?: number | null
  /** the keypad's keys, when not just digits (a calculator) */
  keypadKeys?: (S: S) => string[][] | undefined
  /** the green key is an arrow even on a calculator's pad */
  keypadArrow?: (S: S) => boolean
  /** the keypad key a keyboard key stands for (default: digits, Backspace, Enter) */
  keyOf?: (key: string, S: S) => string | null
  /** keys shown pressed down (SHIFT) */
  keypadLit?: (S: S) => string[]
  /** keys that look different just now (KaTeX): ÷ in a fraction shows where it takes the cursor */
  keypadFaces?: (S: S) => Record<string, "down" | "out">
  /** a lesson left halfway can be carried on with: what to keep of the board beside the beat, and how it is put back (left out: no place is kept) */
  place?: { keep: (S: S) => unknown; restore: (S: S, kept: unknown) => void }
}

/**
 * Runs a lesson's beats over one board. A doing beat finishes itself, a
 * playing beat offers the arrow once its goal is met, a watching beat waits
 * for the arrow. `?beat=N` opens beat N directly, for review; a new part of
 * the lesson shows its title first.
 *
 * The board is a mutable object owned by a ref. The animation loop and the
 * pointer handlers write to it; once a frame, React gets a fresh view of it.
 */
export default function BeatRunner<S extends RunnerScene, L extends { keypadTop: number }>({ engine, beats, closeHref }: {
  engine: BeatEngine<S, L>
  beats: BeatOf<S>[]
  closeHref: string
}) {
  const sceneRef = useRef<S | null>(null)
  if (sceneRef.current === null) sceneRef.current = engine.createScene()
  const [view, setView] = useState<{ pick: Picked; S: S; idx: number; frame: number; doneAt: number | null; walk: number; walkSince: number; card: ReturnType<typeof cardView>; fx: { p: Point; at: number; good: boolean; k: number }[]; furthest: number; walks: number } | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const idxRef = useRef(0)
  const doneFired = useRef(false)
  // When a playing beat's goal was first met (scene time), or null.
  const doneAt = useRef<number | null>(null)
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  /** what is said and shown a moment after a beat is done */
  const laterRef = useRef<{ at: number; t: number; run: () => void } | null>(null)
  // "Show me how": -1 before it starts, then the step on screen, then the number of steps once done
  const walkAt = useRef(-1)
  const walkSince = useRef(0)
  // the title of a new part of the lesson, while it is up (chapter.ts)
  const card = useRef<Card | null>(null)
  // a ring where the finger was, the moment a tap or a drop is right (green) or gets a note (soft grey)
  const tapFx = useRef<{ p: Point; at: number; good: boolean; k: number }[]>([])
  const lastP = useRef<Point>([0, 0])
  // the furthest beat reached: a student who steps back can step forward again up to here, never past it
  const furthest = useRef(0)
  // how many times "Show me how" was opened (or a hint asked for) on each beat: after two, the student may step past a question they are stuck on
  const walks = useRef<Record<number, number>>({})
  // the answer chosen on a beat that asks (beat.ts, pick)
  const picked = useRef<Picked>(NOT_PICKED)

  const frame = useRef(0)
  // What is on screen: the scene, and the beat it belongs to. It is taken again the moment the beat changes, so the words of the old beat never stand over the new one.
  const paint = useCallback(() => {
    const S = sceneRef.current!
    frame.current = (frame.current + 1) % 1_000_000
    setView({ S, idx: idxRef.current, frame: frame.current, doneAt: doneAt.current, walk: walkAt.current, walkSince: walkSince.current, card: cardView(card.current), fx: tapFx.current.filter(t => S.time - t.at < 1.1), pick: picked.current, furthest: furthest.current, walks: walks.current[idxRef.current] ?? 0 })
  }, [])

  const go = useCallback((n: number, titled = false) => {
    const S = sceneRef.current!
    if (advanceTimer.current) { clearTimeout(advanceTimer.current); advanceTimer.current = null }
    const next = Math.max(0, Math.min(beats.length - 1, n))
    idxRef.current = next
    furthest.current = Math.max(furthest.current, next)
    // for scripted play-throughs (with ?debug): which beat is on
    if (typeof window !== "undefined" && (window as unknown as { __beatApi?: unknown }).__beatApi) (window as unknown as { __beatIdx?: number }).__beatIdx = next
    doneFired.current = false
    doneAt.current = null
    walkAt.current = -1
    picked.current = NOT_PICKED
    laterRef.current = null
    // a new part of the lesson: its title first, and the beat starts as the title leaves
    card.current = titled ? cardFor(beats, next, S.time) : null
    S.voice = null
    S.walkSay = null
    S.pickRoom = roomFor(beats[next].pick?.options)
    if (card.current) S.note = null
    else { S.beatStart = S.time; beats[next].enter(S) }
    paint()
  }, [beats, paint])

  // Where the student is, kept on their device, so a lesson left halfway can be carried on with. (In a test's window only with &place.)
  const mark = useCallback(() => {
    const S = sceneRef.current!, n = idxRef.current
    const q = new URLSearchParams(window.location.search)
    if (!engine.place || card.current?.place || (q.has("debug") && !q.has("place"))) return
    if (n === beats.length - 1) keepPlace(lessonHere(), null)
    else if (n >= 2) keepPlace(lessonHere(), { beat: beats[n].id, part: beats.slice(0, n + 1).reverse().find(b => b.chapter)?.chapter ?? "", kept: engine.place.keep(S) })
  }, [beats, engine])
  useEffect(() => {
    const away = () => { if (document.visibilityState === "hidden") mark() }
    window.addEventListener("pagehide", mark)
    document.addEventListener("visibilitychange", away)
    return () => { window.removeEventListener("pagehide", mark); document.removeEventListener("visibilitychange", away) }
  }, [mark])

  // The beat one step on (or back) from `n`, over any this student does not need.
  const beside = useCallback((n: number, d: 1 | -1) => {
    const S = sceneRef.current!
    let k = n + d
    while (beats[k]?.skip?.(S)) k += d
    return beats[k] ? k : n
  }, [beats])

  // The title leaves (on its own, or because the student tapped): the beat starts.
  const liftCard = useCallback(() => {
    const S = sceneRef.current!
    const c = card.current
    if (!c || c.leaving !== null) return
    c.leaving = S.time
    c.place = undefined
    S.beatStart = S.time
    beats[idxRef.current].enter(S)
  }, [beats])
  // From where they left it: the title leaves, and that beat is there.
  const carryOn = useCallback(() => {
    const S = sceneRef.current!, c = card.current, p = c?.place
    if (!c || !p) return
    engine.place?.restore(S, p.kept)
    go(p.n)
    card.current = { ...c, place: undefined, leaving: S.time }
  }, [engine, go])
  // Or from the beginning, with the first part's title.
  const startOver = useCallback(() => go(0, true), [go])

  // Size the board to the screen, and keep it sized.
  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    const measure = () => { const S = sceneRef.current!; engine.resize(S, el.clientWidth, el.clientHeight); S.pickRoom = roomFor(beats[idxRef.current].pick?.options) }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [engine, beats])

  // The animation loop. Opens the first beat, and notices when a doing
  // beat is done.
  useEffect(() => {
    const S = sceneRef.current!
    // Handle for scripted play-throughs: always in development, and with
    // ?debug in production.
    if (process.env.NODE_ENV !== "production" || new URLSearchParams(window.location.search).has("debug")) {
      (window as unknown as { __beatScene?: S }).__beatScene = S;
      // what the test scripts need of each beat: an arrow beat (`cta`, no `done`) must show something (cold.cjs)
      (window as unknown as { __beatApi?: unknown }).__beatApi = { ...engine.debug, go: (n: number) => go(n), beats: beats.map(b => ({ id: b.id, say: b.say, walk: b.walk?.length ?? 0, steps: (b.walk ?? []).map(w => ({ say: w.say, tex: w.tex ?? null, show: !!w.show })), cta: b.cta, pick: b.pick?.answer ?? null, after: !!b.after, slips: b.slips ?? null, done: !!b.done || !!b.pick, skip: !!b.skip, open: !!b.open })) }
    }
    let raf = 0
    let last = performance.now()
    let started = false
    const loop = (t: number) => {
      if (!started) {
        started = true
        const q = new URLSearchParams(window.location.search), n = Number(q.get("beat"))
        const cold = Number.isFinite(n) && n >= 1
        // a lesson left halfway: a title that waits, and asks
        const p = engine.place && !cold && (!q.has("debug") || q.has("place")) ? placeIn(lessonHere()) : null
        const left = p ? beats.findIndex(b => b.id === p.beat) : -1
        go(cold ? n - 1 : 0, !cold)
        if (p && left >= 2 && left < beats.length - 1) card.current = { text: "Welcome back", key: "place", start: S.time, leaving: null, place: { n: left, part: p.part, kept: p.kept } }
      }
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      S.time += dt
      engine.step(S, dt)
      const c = card.current
      if (c && c.leaving === null && !c.place && S.time - c.start >= CARD_HOLD) liftCard()
      if (c && c.leaving !== null && S.time - c.leaving >= CARD_OUT) card.current = null
      const waiting = !!card.current && card.current.leaving === null
      const b = beats[idxRef.current]
      if (!waiting && !doneFired.current && (b.pick ? picked.current.state === "right" : b.done?.(S))) {
        doneFired.current = true
        doneAt.current = S.time
        // what the student has just found: it takes the place of the phrase, and stays long enough to read
        const found = b.pick ? { say: b.pick.yes, show: b.pick.show } : b.after
        if (found) { const at = idxRef.current; laterRef.current = { at, t: S.time + (b.pick ? 0.35 : 0.9), run: () => { S.note = null; found.show?.(S); S.voice = { text: found.say, key: `found-${b.id}` } } } }
        if (b.pick) { /* its button turns green: that is enough */ } else if (engine.onDone) engine.onDone(S)
        else S.flashGood = Math.max(S.flashGood, 0.8)
        // A playing beat stays put: the student keeps going and taps on
        // when ready. Every other doing beat moves on by itself.
        if (!b.free) {
          const from = idxRef.current
          advanceTimer.current = setTimeout(() => {
            advanceTimer.current = null
            if (idxRef.current === from) { go(beside(from, 1), true); mark() }
          }, b.advanceAfter ?? (found ? Math.min(6000, 2600 + 34 * plainLength(found.say)) + (b.pick ? 0 : 700) : 1800))
        }
      }
      const due = laterRef.current
      if (due && S.time >= due.t) { laterRef.current = null; if (due.at === idxRef.current) due.run() }
      paint()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      if (advanceTimer.current) clearTimeout(advanceTimer.current)
    }
  }, [go, beside, liftCard, mark, paint, beats, engine])

  const fallback = engine.freeFallback === undefined ? 14 : engine.freeFallback

  const ctaNow = useCallback(
    () => ctaFor(beats[idxRef.current], sceneRef.current!, doneAt.current, walkAt.current, walkSince.current, fallback),
    [beats, fallback],
  )

  const ctaReady = useCallback(() => ctaNow() !== null, [ctaNow])

  const onCta = useCallback(() => {
    const S = sceneRef.current!
    const b = beats[idxRef.current]
    const c = ctaNow()
    const steps = b.walk
    if (c?.act === "showMe" && steps) {
      walks.current[idxRef.current] = (walks.current[idxRef.current] ?? 0) + 1
      // start from the question as it was asked: hints from wrong answers go,
      // and each step then adds one thing
      b.enter(S)
      walkAt.current = 0
      walkSince.current = S.time
      applyStep(S, steps[0])
      return
    }
    if (c?.act === "step" && steps) {
      const nx = walkAt.current + 1
      walkAt.current = nx
      walkSince.current = S.time
      if (nx < steps.length) applyStep(S, steps[nx])
      else endWalk(S)
      return
    }
    // (a hint counts as "Show me how" does: after two of them the student may step past the question)
    if (c?.act === "help") { walks.current[idxRef.current] = (walks.current[idxRef.current] ?? 0) + 1; b.help?.act(S); return }
    if (b.close && c?.act === "next") { window.location.assign(closeHref); return }
    go(b.restart ? 0 : beside(idxRef.current, 1), true)
    mark()
  }, [go, beside, mark, ctaNow, beats, closeHref])

  const pickOne = useCallback((k: number) => {
    const S = sceneRef.current!, P = beats[idxRef.current].pick, was = picked.current
    if (!P || was.state === "right" || (card.current && card.current.leaving === null)) return
    if (k === P.answer) { picked.current = { k, state: "right", at: S.time }; S.note = null; return }
    picked.current = { k, state: "wrong", at: S.time }
    const no = typeof P.no === "string" ? P.no : P.no[k]
    if (no) S.note = { text: no, until: S.time + 6, tone: "wrong" }
  }, [beats])

  // Back one beat; forward one beat, only over ground already covered (or past a question after two walkthroughs).
  const canForward = useCallback(() => {
    const i = idxRef.current
    const st = beats[i]?.walk
    const midWalk = !!st && walkAt.current >= 0 && walkAt.current < st.length
    return i < beats.length - 1 && !beats[i].close && !midWalk && (i < furthest.current || (walks.current[i] ?? 0) >= 2)
  }, [beats])
  const goBack = useCallback(() => { if (idxRef.current > 0 && !(card.current && card.current.leaving === null)) go(beside(idxRef.current, -1)) }, [go, beside])
  const goForward = useCallback(() => {
    if (card.current && card.current.leaving === null) return
    if (!canForward()) return
    const n = beside(idxRef.current, 1)
    go(n, n > furthest.current)
  }, [go, beside, canForward])

  // Keyboard: digits for answers, Enter or the right arrow to continue,
  // the left arrow to step back.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const S = sceneRef.current!
      if (card.current && card.current.leaving === null) {
        // (on a button of the card, the key is the button's)
        if ((e.key === "Enter" || e.key === "ArrowRight" || e.key === " ") && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (card.current.place) carryOn(); else liftCard() }
        return
      }
      const P = beats[idxRef.current]?.pick
      if (P && /^[1-9]$/.test(e.key) && Number(e.key) <= P.options.length) { e.preventDefault(); pickOne(Number(e.key) - 1); return }
      const st = beats[idxRef.current]?.walk
      const stepping = !!st && walkAt.current >= 0 && walkAt.current < st.length
      if (S.input && S.vis.keypad.t > 0.5 && !stepping) {
        if (engine.keyOf) {
          const k = engine.keyOf(e.key, S)
          if (k) { e.preventDefault(); typeWith(engine, S, k, beats[idxRef.current].slips); return }
        } else {
          if (/^\d$/.test(e.key)) { typeWith(engine, S, e.key); return }
          if (e.key === "Backspace") { typeWith(engine, S, "back"); return }
          if (e.key === "Enter") { typeWith(engine, S, "go", beats[idxRef.current].slips); return }
        }
      }
      if (engine.onKey?.(S, e)) { S.typedAt = S.time; return }
      if ((e.key === "Enter" || e.key === "ArrowRight" || e.key === " ") && ctaReady()) { e.preventDefault(); onCta(); return }
      if (e.key === "ArrowRight" && canForward()) { e.preventDefault(); goForward() }
      if (e.key === "ArrowLeft") goBack()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onCta, ctaReady, liftCard, carryOn, engine, beats, canForward, goForward, goBack, pickOne])

  const local = (e: React.PointerEvent): Point => {
    const r = e.currentTarget.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }

  // Runs a pointer handler, then marks the moment: a tap or drop that finished
  // the beat gets a green ring at once; one that brought a note gets a soft one.
  const marked = (p: Point, run: () => void) => {
    const S = sceneRef.current!
    const b = beats[idxRef.current]
    const live = !card.current || card.current.leaving !== null
    const wasDone = !!b.done && b.done(S)
    const noteWas = S.note?.until ?? null
    run()
    if (!live) return
    const k = (tapFx.current.at(-1)?.k ?? 0) + 1
    if (b.done && !wasDone && b.done(S)) tapFx.current = [...tapFx.current.filter(t => S.time - t.at < 1.2), { p, at: S.time, good: true, k }]
    else if (S.note && S.note.until !== noteWas && (S.note.tone ?? "wrong") === "wrong") tapFx.current = [...tapFx.current.filter(t => S.time - t.at < 1.2), { p, at: S.time, good: false, k }]
  }

  const S = view?.S
  const beat = beats[view?.idx ?? 0]
  const L = S ? engine.layout(S) : null
  const w = view?.walk ?? -1
  // while a title is up, the board waits: no phrase, no button
  const waiting = !!view?.card && !view.card.leaving
  const cta = S && !waiting ? ctaFor(beat, S, view?.doneAt ?? null, w, view?.walkSince ?? 0, fallback) : null
  const steps = beat.walk
  const walking = !!steps && w >= 0
  // the box's cursor blinks only while something can be typed: the keypad is up and not held still by a Show me how step
  const typing = !!S && !!S.input && S.vis.keypad.t > 0.5 && !(walking && w < (steps?.length ?? 0))
  const phrase = !S || waiting ? "" : walking && w < steps.length ? steps[w].say : S.voice?.text ?? (walking ? TYPE_IT_IN : beat.say)
  const { Stage } = engine
  const idx = view?.idx ?? 0
  const midWalk = walking && w < (steps?.length ?? 0)
  const showBack = !!S && !waiting && idx > 0
  const showForward = !!S && !waiting && !midWalk && idx < beats.length - 1 && !beat.close && (idx < (view?.furthest ?? 0) || (view?.walks ?? 0) >= 2)

  return (
    <Shell
      progress={(view?.idx ?? 0) / (beats.length - 1)}
      phrase={phrase}
      phraseKey={!S ? "-" : waiting ? `card-${view?.card?.key}` : `${beat.id}${walking && (w < steps.length || !S.voice) ? `~${w}` : S.voice ? `~v${S.voice.key}` : ""}`}
      note={waiting ? null : S?.note?.text ?? null}
      noteKey={String(S?.note?.until ?? 0)}
      noteTone={S?.note?.tone ?? "wrong"}
      cta={cta ? cta.label : null}
      onCta={onCta}
      closeHref={closeHref}
      card={view?.card ?? null}
      onSkipCard={liftCard}
      onCarryOn={carryOn}
      onStartOver={startOver}
      onBack={showBack ? goBack : null}
      onForward={showForward ? goForward : null}
    >
      <div
        ref={rootRef}
        className={styles.stage}
        data-typing={typing ? "1" : "0"}
        style={{ cursor: S ? engine.cursor(S) : "default" }}
        onPointerDown={e => {
          const p = local(e)
          lastP.current = p
          let cap = false
          marked(p, () => { cap = engine.pointerDown(sceneRef.current!, p, e.pointerType !== "mouse") })
          if (cap) e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={e => { const p = local(e); lastP.current = p; engine.pointerMove(sceneRef.current!, p) }}
        onPointerUp={() => marked(lastP.current, () => engine.pointerUp(sceneRef.current!))}
        onPointerCancel={() => engine.pointerUp(sceneRef.current!)}
      >
        {S && L && <Stage S={S} L={L} />}
        {S && view?.fx.map(t => (
          <span key={`fx${t.k}`} className={`${styles.tapRing} ${t.good ? styles.tapGood : styles.tapSoft}`} style={{ left: t.p[0], top: t.p[1] }} aria-hidden />
        ))}
      </div>
      {S && L && S.input && S.vis.keypad.t > 0.5 && !(S.wait && (S.vis.keypad.v ?? 1) < 0.3) && (
        <Keypad top={L.keypadTop} cx={(L as { keypadCx?: number }).keypadCx} rows={engine.keypadKeys?.(S)} lit={engine.keypadLit?.(S)} faces={engine.keypadFaces?.(S)} still={walking && w < (steps?.length ?? 0)} arrow={engine.keypadArrow?.(S)} onKey={k => typeWith(engine, sceneRef.current!, k, beat.slips)} />
      )}
      {S && L && engine.controls?.(S, L)}
      {S && !waiting && beat.pick && S.time - S.beatStart > 0.7 && <PickRow key={beat.id} options={beat.pick.options} P={view!.pick} onPick={pickOne} />}
    </Shell>
  )
}

interface Picked { k: number | null; state: "idle" | "wrong" | "right"; at: number }
const NOT_PICKED: Picked = { k: null, state: "idle", at: -9 }
const plainLength = (t: string) => t.replace(/\$[^$]*\$/g, "xxxx").replace(/\*/g, "").length

/** How tall the rows of answers are, and how far they are lifted when the bottom one is wide enough to reach the arrows in the corners. */
function rowsOf(options: string[]) {
  const w = window.innerWidth, R = choiceRows(options, w - 24)
  return { h: Math.max(44, R?.h ?? 44), lift: R && (w - R.last) / 2 < 54 ? 38 : 0 }
}
const roomFor = (options?: string[]) => { if (!options) return undefined; const R = rowsOf(options); return R.h - 44 + R.lift }

/** The answers to choose from, where the arrow would be. */
function PickRow({ options, P, onPick }: { options: string[]; P: Picked; onPick: (k: number) => void }) {
  const w = window.innerWidth, h = window.innerHeight
  const R = rowsOf(options), top = h - (h < 700 || w < 560 ? 30 : 44) - R.lift - R.h
  return <Choices top={top} options={options} picked={P.k} state={P.state} wrongAt={P.at} onPick={onPick} />
}

/** A key pressed on the keypad or the keyboard: typed in, and when it was kept (Show me how waits while the student types). A wrong answer the beat knows gets its own words. */
function typeWith<S extends RunnerScene>(engine: { typeKey: (S: S, key: string) => void }, S: S, key: string, slips?: { v: number | string; say: string }[]) {
  S.typedAt = S.time
  engine.typeKey(S, key)
  const i = S.input
  if (key !== "go" && slips && (S.note as { tone?: string } | null)?.tone === "wrong") S.note = null
  if (key !== "go" || !slips || i?.state !== "wrong") return
  const hit = slips.find(s => String(s.v) === i.value || Number(s.v) === Number(i.value))
  if (hit) S.note = { text: hit.say, until: S.time + 6, tone: "wrong" }
}

/** What the button at the bottom does right now, if it is up. */
function ctaFor<S extends RunnerScene>(b: BeatOf<S>, S: S, doneAt: number | null, w: number, walkSince: number, fallback: number | null): { label: string; act: "next" | "showMe" | "step" | "help" } | null {
  const steps = b.walk
  if (steps && w >= 0 && w < steps.length) return S.time - walkSince >= STEP_READ ? { label: "", act: "step" } : null
  if (offerShowMe(S, steps, w, walkSince)) return { label: SHOW_ME_LABEL, act: "showMe" }
  if (b.help?.when(S)) return { label: typeof b.help.label === "function" ? b.help.label(S) : b.help.label, act: "help" }
  return showsCta(b, S, doneAt, fallback) ? { label: b.free ? "" : b.cta ?? "", act: "next" } : null
}

/**
 * Whether the continue button is up. A playing beat offers it once its goal
 * is met and the student has had at least `minPlay` seconds with the board;
 * a student who played a little and stopped is never left without a way on.
 */
function showsCta<S extends RunnerScene>(b: BeatOf<S>, S: S, doneAt: number | null, fallback: number | null) {
  const elapsed = S.time - S.beatStart
  if (b.free) return (doneAt !== null && elapsed >= (b.minPlay ?? 0) && S.time - doneAt >= 0.8) || (fallback !== null && !b.open && elapsed >= (b.minPlay ?? 0) + fallback)
  return b.cta !== undefined && elapsed >= (b.ctaAfter ?? 1)
}
