"use client"

/**
 * One lesson on two boards: its own (a triangle to pull about, a circle with
 * chords), and the number board, where questions are answered on the open
 * board and the check at the end is done. The runner sees one engine and one
 * list of beats; each beat says which board it is on, and the two fade into
 * one another.
 */

import type { ComponentType } from "react"
import type { BeatEngine, RunnerScene } from "./BeatRunner"
import type { BeatOf } from "./beat"
import type { Vec } from "./geometry"
import { algebraEngine } from "./number/engine"
import { marksOf } from "./number/open-kit"
import { keepRec, recOf, rewrite, written } from "./number/openboard"
import type { Scene } from "./number/scene"
import type { Beat } from "./number/kit"

type Any = Record<string, unknown>
const DUO = Symbol("two boards")
interface Two<A> { a: A; n: Scene; on: "a" | "n"; /** when the other board started to leave */ since: number }
/** The board that is up, as far as the runner (and a test) can tell; both of them behind it. */
export type Duo<A> = RunnerScene & { [DUO]: Two<A> }

const FADE = 0.4
const N = algebraEngine

const makeDuo = <A extends RunnerScene>(a: A): Duo<A> => {
  const two: Two<A> = { a, n: N.createScene(), on: "a", since: -9 }
  const now = () => two[two.on] as unknown as Any
  return new Proxy({} as Any, {
    get: (_t, k) => (k === DUO ? two : now()[k as string]),
    set: (_t, k, v) => { now()[k as string] = v; return true },
    has: (_t, k) => k === DUO || k in now(),
    ownKeys: () => Reflect.ownKeys(now()),
    getOwnPropertyDescriptor: (_t, k) => { const d = Object.getOwnPropertyDescriptor(now(), k); return d && { ...d, configurable: true } },
  }) as unknown as Duo<A>
}
/** Brings up one of the boards: what the runner had cleared on the other is cleared on this one too. */
function turnTo<A extends RunnerScene>(D: Duo<A>, on: "a" | "n") {
  const T = D[DUO]
  if (T.on === on) return
  const was = T[T.on] as RunnerScene & { w: number; h: number }
  if (on === "n") {
    // (a clean number board, with what the student has written)
    const n = N.createScene()
    n.saved = T.n.saved
    n.time = was.time
    N.resize(n, was.w, was.h)
    T.n = n
  }
  T.on = on
  T.since = was.time
  Object.assign(T[on], { time: was.time, beatStart: was.beatStart, voice: null, walkSay: null, note: null, drag: null, typedAt: undefined, pickRoom: was.pickRoom })
}

/** A question of a check that is done with the lesson's own tools: its steps, and those of one more like it for a student who slipped. */
export interface ToolQ<B> { what: string; beats: BeatOf<B>[]; like: BeatOf<B>[] }
/** What a board says of itself while a student works on it. */
type Going = { got?: Set<string>; note?: { tone?: string } | null; input?: { state?: string } | null; choice?: { state?: string } | null; walkSay?: unknown }
const slippedNow = (s: Going) => !!s.got?.has("slipped") || s.note?.tone === "wrong" || s.input?.state === "wrong" || s.choice?.state === "wrong" || !!s.walkSay

type Lay<LA> = { keypadTop: number; keypadCx?: number; a: LA; n: ReturnType<typeof N.layout> }

/** `own` puts this lesson's beats on its own board, `page` puts beats on the number board; `engine` runs them all. */
export function twoBoards<A extends RunnerScene, LA extends { keypadTop: number }>(E: BeatEngine<A, LA>) {
  type D = Duo<A>
  const cur = <T,>(S: D, a: (e: BeatEngine<A, LA>, s: A) => T, n: (e: typeof N, s: Scene) => T): T => { const t = S[DUO]; return t.on === "a" ? a(E, t.a) : n(N, t.n) }
  const wrap = <B,>(on: "a" | "n", beats: BeatOf<B>[]): BeatOf<D>[] => beats.map(b => {
    const of = (S: D) => S[DUO][on] as unknown as B
    return {
      ...b,
      enter: (S: D) => { turnTo(S, on); b.enter(of(S)) },
      done: b.done && ((S: D) => S[DUO].on === on && b.done!(of(S))),
      walk: b.walk?.map(w => ({ ...w, show: w.show && ((S: D) => w.show!(of(S))) })),
      help: b.help && { label: typeof b.help.label === "function" ? (S: D) => (b.help!.label as (s: B) => string)(of(S)) : b.help.label, when: (S: D) => S[DUO].on === on && b.help!.when(of(S)), act: (S: D) => b.help!.act(of(S)) },
      skip: b.skip && ((S: D) => b.skip!(of(S))),
      pick: b.pick && { ...b.pick, show: b.pick.show && ((S: D) => b.pick!.show!(of(S))) },
      after: b.after && { ...b.after, show: b.after.show && ((S: D) => b.after!.show!(of(S))) },
    } as BeatOf<D>
  })
  const NStage = N.Stage
  const AStage = E.Stage as ComponentType<{ S: A; L: LA }>
  const Stage = ({ S, L }: { S: D; L: Lay<LA> }) => {
    const T = S[DUO], e = Math.min(1, Math.max(0, (S.time - T.since) / FADE)), k = e * e * (3 - 2 * e)
    const at = (on: "a" | "n") => (T.on === on ? k : 1 - k)
    const box = (on: "a" | "n") => ({ position: "absolute" as const, inset: 0, opacity: at(on), pointerEvents: "none" as const })
    return (
      <>
        {at("a") > 0 && <div key="a" style={at("a") === 1 ? { display: "contents" } : box("a")}><AStage S={T.a} L={L.a} /></div>}
        {at("n") > 0 && <div key="n" style={at("n") === 1 ? { display: "contents" } : box("n")}><NStage S={T.n} L={L.n} /></div>}
      </>
    )
  }
  const debugs = [...new Set([...Object.keys(E.debug ?? {}), ...Object.keys(N.debug ?? {})])]
  type Fn = (s: unknown, ...a: unknown[]) => unknown
  const engine: BeatEngine<D, Lay<LA>> = {
    createScene: () => makeDuo(E.createScene()),
    layout: S => { const T = S[DUO], a = E.layout(T.a), n = N.layout(T.n), l = (T.on === "a" ? a : n) as { keypadTop: number; keypadCx?: number }; return { a, n, keypadTop: l.keypadTop, keypadCx: l.keypadCx } },
    step: (S, dt) => {
      const T = S[DUO]
      // (the runner has moved the clock of the board that is up; the other one keeps the same time)
      cur(S, (e, s) => e.step(s, dt), (e, s) => e.step(s, dt))
      ;(T.on === "a" ? (T.n as RunnerScene) : T.a).time = S.time
    },
    resize: (S, w, h) => { E.resize(S[DUO].a, w, h); N.resize(S[DUO].n, w, h) },
    pointerDown: (S, p, touch) => cur(S, (e, s) => e.pointerDown(s, p, touch), (e, s) => e.pointerDown(s, p, touch)),
    pointerMove: (S, p) => cur(S, (e, s) => e.pointerMove(s, p), (e, s) => e.pointerMove(s, p)),
    pointerUp: S => cur(S, (e, s) => e.pointerUp(s), (e, s) => e.pointerUp(s)),
    typeKey: (S, key) => cur(S, (e, s) => e.typeKey(s, key), (e, s) => e.typeKey(s, key)),
    Stage,
    cursor: S => cur(S, (e, s) => e.cursor(s), (e, s) => e.cursor(s)),
    controls: (S, L) => cur(S, (e, s) => e.controls?.(s, L.a) ?? null, (e, s) => e.controls?.(s, L.n) ?? null),
    onKey: (S, k) => cur(S, (e, s) => e.onKey?.(s, k) ?? false, (e, s) => e.onKey?.(s, k) ?? false),
    onDone: S => cur(S, (e, s) => { if (e.onDone) e.onDone(s); else s.flashGood = Math.max(s.flashGood, 0.8) }, (e, s) => e.onDone?.(s)),
    freeFallback: E.freeFallback,
    keypadKeys: S => cur(S, (e, s) => e.keypadKeys?.(s), (e, s) => e.keypadKeys?.(s)),
    keypadArrow: S => cur(S, (e, s) => e.keypadArrow?.(s) ?? false, (e, s) => e.keypadArrow?.(s) ?? false),
    keypadLit: S => cur(S, (e, s) => e.keypadLit?.(s) ?? [], (e, s) => e.keypadLit?.(s) ?? []),
    keypadFaces: S => cur(S, (e, s) => e.keypadFaces?.(s) ?? {}, (e, s) => e.keypadFaces?.(s) ?? {}),
    keyOf: (key, S) => cur(S, (e, s) => (e.keyOf ? e.keyOf(key, s) : /^\d$/.test(key) ? key : key === "Backspace" ? "back" : key === "Enter" ? "go" : null), (e, s) => e.keyOf?.(key, s) ?? null),
    // (a helper of a lesson's own that is not asked about the board is called as it is)
    debug: Object.fromEntries(debugs.map(k => [k, (S: D, ...a: unknown[]) => (S as Partial<D>)?.[DUO] === undefined ? ((E.debug?.[k] ?? N.debug?.[k]) as Fn)(S, ...a) : cur<unknown>(S, (e, s) => (e.debug?.[k] as Fn | undefined)?.(s, ...a), (e, s) => (e.debug?.[k] as Fn | undefined)?.(s, ...a))])),
    // the student's own lines, and how each question went, come back with them
    place: { keep: S => written(S[DUO].n), restore: (S, kept) => rewrite(S[DUO].n, kept) },
  }
  /** One step of the check, on the lesson's own board: right first time only if nothing went wrong on the way and Show me how was not asked for. How it went is kept with the student's other work. */
  const kept = (b: BeatOf<D>, what: string): BeatOf<D> => {
    let slipped = false
    return {
      ...b,
      enter: S => { slipped = false; b.enter(S) },
      done: S => {
        if (S[DUO].on !== "a") return false
        slipped ||= slippedNow(S[DUO].a as unknown as Going)
        const ok = b.done?.(S) ?? false, n = S[DUO].n
        if (ok && !recOf(n, b.id)) keepRec(n, b.id, { lines: [], slips: slipped ? [{ kind: "picture", tex: "", what }] : [], hints: 0, done: true, first: !slipped })
        return ok
      },
    }
  }
  /** One more like a question, for a student who slipped on it. */
  const more = (q: ToolQ<A>) => wrap("a", q.like).map(b => ({ ...b, skip: (S: D) => !q.beats.some(x => recOf(S[DUO].n, x.id)?.first === false) }))
  /** Questions done alone with the lesson's own tools, each with one more like it for a student who slipped (frames that are only read are not marked). */
  const alone = (qs: ToolQ<A>[]): BeatOf<D>[] => qs.flatMap(q => [...wrap("a", q.beats).map(b => (b.done ? kept(b, q.what) : b)), ...more(q)])
  /** The check of a lesson whose questions are done with its own tools: each done alone, then how many were right first time, and one more like each of the others. */
  const check = (id: string, qs: ToolQ<A>[]): BeatOf<D>[] => {
    const first = (n: Scene, q: ToolQ<A>) => q.beats.every(b => recOf(n, b.id)?.first === true)
    return [
      ...qs.flatMap((q, i) => wrap("a", q.beats).map((b, k) => kept({ ...b, say: k ? b.say : `Question $${i + 1}$ of $${qs.length}$. ${b.say}` }, q.what))),
      ...wrap("n", [marksOf(id, qs.map(q => q.what), n => qs.map(q => first(n, q)))]),
      ...qs.flatMap(more),
    ].map((b, i) => (i ? b : { ...b, chapter: "Check yourself" }))
  }
  return { engine, own: (beats: BeatOf<A>[]) => wrap("a", beats), page: (beats: Beat[]) => wrap("n", beats), alone, check }
}
export type { Vec }
