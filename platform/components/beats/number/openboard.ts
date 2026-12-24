/**
 * The open board: a question, and the student's own lines under it, as on
 * paper.
 *
 * Nothing here is a slide. The student writes whichever line they would write
 * next, one step or four at once, and the board reads it (openline.ts):
 *
 * - a line that follows gets a tick and stays, and the next one opens under it;
 * - a line that does not follow stays too. An arrow joins the term that went
 *   wrong to where it came from, the teacher says what happened to it, and the
 *   cursor waits at the place to mend;
 * - a wrong x is put back into the question, so the student sees that its two
 *   sides differ;
 * - a student with nothing to write gets a smaller question about the line they
 *   are on, never the answer;
 * - the right x is checked in the question, as a student can do in the exam.
 *
 * What happened (slips, hints) is kept for each question, so the next one can
 * be picked to suit the student (beats-open.ts).
 */

import type { Rect, Vec } from "../geometry"
import { type EAtom, type ELine, type ENode, atom, op, row, lines as block, extent, eqSlow } from "../equation"
import {
  type Cursor, type NumInput, type Scene, type TypedMark, GREEN, YELLOW,
  algTex, choose, cursorIn, isCompact, later, markWith, show, startInput, typeKey,
} from "./scene"
import {
  type Judged, type Line, type SideId, type Slip, type SlipKind, type Term,
  crossedTex, isNum, isX, judge, lineOf, numTex, other, sidesAt, solutionOf, split, stageOf, sumTex, termTex, terms,
} from "./openline"
import { P as poly, polyTex, scale } from "./poly"

/** What a question showed about the student. */
export interface Rec {
  /** the student's own lines, every one of them right */
  lines: string[]
  /** each wrong line: what kind of slip it was, and the term it happened to */
  slips: { kind: SlipKind; tex: string }[]
  hints: number
  done: boolean
}

/** An arrow from a term to what it became on the next line; `under`: under one line, from a piece of it to another. */
export interface PageArrow { from: string; to: string; t0: number; under?: boolean; /** when it started to fade */ out?: number }

export interface Page {
  key: string
  /** the question's own line, then every line of the student's that was right */
  lines: Line[]
  /** when each line was ticked (the question's own never is) */
  ticks: (number | null)[]
  /** when the question's line is written */
  from: number
  /** a line is being written under the last one */
  open: boolean
  /** when it opened: its outline comes down first, then its cursor shows */
  opened: number
  /** a right line, ticked, about to make way for the next one */
  settle: { line: Line; done: boolean } | null
  /** a wrong x is being put back into the question: this is said after it */
  slip: Slip | null
  /**
   * A number put into the question for x: as it is written, where that is (the start of its ids), and what the two
   * sides make. The question is written again from `t0`, the number goes in `put` seconds later, and `sums` is when
   * the two sides were worked out.
   */
  check: { tex: string; src: string; l: number; r: number; ok: boolean; t0: number; put: number; sums: number | null } | null
  /** pieces that breathe (the start of their ids) */
  lit: string[]
  arrows: PageArrow[]
  /** parts of the last line to tap, while a hint asks for one */
  taps: { key: string; pre: string }[]
  got: ((S: Scene, key: string) => void) | null
  onTap: (S: Scene, p: Vec) => boolean
  /** what the layout gives the lines: their height, and the size they are written in */
  space: { h: number; size: number }
  /** as tall as anything the teacher says here, on a phone and on a laptop: the board keeps room for these, and so stays still */
  longest: string[]
  /** goes up when what is being shown is stopped: anything still waiting to happen then does not */
  turn: number
  /** the last line sent back, and its slip: sent again unchanged (a double tap), it is not a new mistake */
  sent: { v: string; line: Line; slip: Slip } | null
  /** wrong lines since the last right one */
  misses: number
  /** hints on this line, and whether one is on now */
  asked: number
  hinting: boolean
  /** the side the student chose for the x terms */
  side: SideId | null
  /** Enter on an empty line: there is nothing to write yet */
  stuck: boolean
  /** a line the last hint started for the student */
  begun: string
  /** the last time anything happened on the page */
  quiet: number
  done: boolean
  finished: boolean
}

// ── what is kept ─────────────────────────────────────────────────────────

const SAVED = "open:"
export const recOf = (S: Scene, key: string) => S.saved[SAVED + key] as Rec | undefined
/** Did this question go wrong anywhere, or need a hint? */
export const needsMore = (R: Rec | undefined) => !!R && (R.slips.length > 0 || R.hints > 0)
export const recs = (S: Scene): Rec[] => Object.entries(S.saved).filter(([k]) => k.startsWith(SAVED)).map(([, r]) => r as Rec)
export const forget = (S: Scene) => { for (const k of Object.keys(S.saved)) if (k.startsWith(SAVED)) delete S.saved[k] }

// ── what the teacher says ────────────────────────────────────────────────

let said = 0
/** The teacher says this now, where the phrase is. */
export function speak(S: Scene, text: string) { S.voice = { text, key: String(++said) }; S.sayNow = text }

/** Something to happen in a while, unless what is being shown has been stopped by then. */
function after(S: Scene, seconds: number, fn: (S: Scene) => void) {
  const P = S.page!, turn = P.turn
  later(S, seconds, S2 => { if (S2.page === P && P.turn === turn) fn(S2) })
}
/** Stop whatever is being shown: a number put back, arrows, a hint. */
function hush(S: Scene) {
  const P = S.page!
  P.turn++
  P.slip = null
  P.check = null
  P.lit = []
  for (const a of P.arrows) a.out ??= S.time
  P.taps = []
  P.got = null
  P.hinting = false
  S.boxes = []
  S.choice = null
  if (P.open) show(S, ["board", "eq", "keypad"])
}

// ── drawing a line ───────────────────────────────────────────────────────
// Every piece of line k has an id that starts "o{k}L" or "o{k}R" with the
// term's place on that side: "o1R0.s" its sign, "o1R0.t" the rest of it. A
// typed line has the ids it will have once it is right, so nothing is swapped
// when it settles.

const pre = (k: number, t: Term) => `o${k}${t.side}${t.i}.`
const bare: TypedMark = (_i, tex) => tex
type Look = (id: string, from: number, to: number) => Partial<EAtom>
/** How x is drawn, by whether a number is written before it, and whether it starts its side. */
type XTex = (after: boolean, first: boolean) => string
const blueX: XTex = () => "\\textcolor{#00abfa}{x}"
/** x as a piece of its own, so that a number can take its place. */
type XPiece = (id: string, after: boolean, first: boolean) => EAtom

function sideNode(text: string, id: string, at0: number, tag: TypedMark, look: Look, x: XTex, own?: XPiece): ENode | null {
  if (!text) return null
  const out: ENode[] = []
  const put = (pid: string, tex: string, from: number, to: number, more: Partial<EAtom>) => { out.push(atom(pid, tex, { ...more, ...look(pid, from, to) })) }
  const chars = (t: string, from: number, first: boolean) => [...t].map((ch, i) => tag(from + i, ch === "x" ? x(i > 0, first && i === 0) : ch)).join("")
  // a number, x, or a number of x; anything else (a division, brackets in brackets) is drawn as it is written
  const body = (t: string, from: number, first: boolean) => (/^[\d.x]*$/.test(t) ? chars(t, from, first)
    : algTex(t, (i, tex, whole) => tag(from + i, tex === "x" ? x(/[\d)]/.test(t[i - 1] ?? ""), false) : tex, whole)))
  const run = (u: string, name: (i: number) => string, from0: number, hug: boolean) => {
    let at = from0
    split(u).forEach((t, i) => {
      const n = name(i), sign = /^[+−]/.test(t) ? t[0] : "", b = t.slice(sign.length), b0 = at + sign.length, lead = i === 0
      // a minus in front touches its term; a sign between two terms has room either side
      if (sign) put(`${n}s`, tag(at, sign === "−" ? "-" : "+"), at, at + 1, lead ? { glue: hug } : { op: true })
      const tight = lead && (hug || !!sign)
      const br = /^([\d.]*)\(([^()÷]*)(\)?)$/.exec(b)
      if (br) {
        const o = b0 + br[1].length, c = o + 1 + br[2].length
        if (br[1]) put(`${n}t`, chars(br[1], b0, false), b0, o, { glue: tight })
        put(`${n}o`, tag(o, "("), o, o + 1, { glue: tight || !!br[1] })
        if (br[2]) run(br[2], j => `${n}i${j}`, o + 1, true)
        if (br[3]) put(`${n}c`, tag(c, ")"), c, c + 1, { glue: true })
      } else if (own && /^[\d.]*x$/.test(b)) {
        const c = b0 + b.length - 1
        if (c > b0) put(`${n}t`, chars(b.slice(0, -1), b0, false), b0, c, { glue: tight })
        const X = own(n, c > b0, lead && !sign)
        out.push({ ...X, glue: tight || c > b0, ...look(X.id, c, c + 1) })
      } else if (b) put(`${n}t`, body(b, b0, lead && !sign), b0, b0 + b.length, { glue: tight })
      at += t.length
    })
  }
  run(text, i => `${id}${i}.`, at0, false)
  return row(out)
}
function lineNode(v: string, k: string, tag: TypedMark, look: Look, x: XTex, own?: XPiece): ELine {
  const e = v.indexOf("=")
  return {
    l: sideNode(e < 0 ? v : v.slice(0, e), `${k}L`, 0, tag, look, x, own),
    eq: op(`${k}=`, tag(e, "="), look(`${k}=`, e, e + 1)),
    r: e < 0 ? null : sideNode(v.slice(e + 1), `${k}R`, e + 1, tag, look, x, own),
  }
}

const breathes = (P: Page, id: string) => P.lit.some(p => id.startsWith(p))
const tickAt = (k: number, t: number | null | undefined) => (t === null || t === undefined ? undefined : atom(`o${k}tick`, "\\phantom{0}", { tick: t }))

/** A line that is in: the question's own, or one of the student's with its tick. The answer is green. */
function written(P: Page, k: number): ELine {
  const answer = P.done && k === P.lines.length - 1
  const n = lineNode(P.lines[k].v, `o${k}`, bare, id => ({ pulse: breathes(P, id), ...(answer ? { col: GREEN } : {}) }), answer ? () => "x" : blueX)
  return { ...n, tick: tickAt(k, P.ticks[k]) }
}

/** The line being written, in its outline, with the cursor where the next key goes. */
function writing(P: Page, inp: NumInput, now: number): ELine {
  const k = P.lines.length, v = inp.value, e = v.indexOf("="), at = Math.min(inp.caret ?? v.length, v.length)
  const live = inp.state !== "right"
  const sway = inp.state === "wrong" ? inp.wrongAt : undefined
  const look: Look = (id, from, to) => ({ live: true, sway, pulse: breathes(P, id), dim: inp.sel && from >= inp.sel[0] && to <= inp.sel[1] ? 0.42 : undefined })
  const make = (t: TypedMark) => lineNode(v, `o${k}`, t, look, blueX)
  let cur: Cursor | null = null, hole: SideId | null = null
  if (live) {
    if (!v || (e === 0 && at === 0)) hole = "L"
    else if (e >= 0 && at === e + 1) { if (at === v.length) hole = "R"; else cur = { i: at, cls: "pl-cl", whole: false } }
    else cur = cursorIn(v, at, make)
  }
  const n = make(live ? markWith(cur) : bare)
  // a side with nothing in it yet has only the cursor (not while the outline is still on its way down, over the line above)
  const here = v ? 1 : Math.min(1, Math.max(0, (now - P.opened - 0.5) / 0.2))
  if (hole === "L") n.l = atom(`o${k}Lp`, "\\htmlClass{pl-cr}{\\phantom{0}}", { live: true, dim: here })
  if (hole === "R") n.r = atom(`o${k}Rp`, "\\htmlClass{pl-cl}{\\phantom{0}}", { live: true })
  // the = waits, faint, until it is typed
  if (e < 0) n.eq = op(`o${k}=`, "=", { live: true, dim: 0.28 * here })
  return { ...n, frame: { k: "box", id: "box", tex: "", state: inp.state, wrongAt: inp.wrongAt, keep: true, frame: true }, tick: live ? undefined : tickAt(k, P.ticks[k]) }
}

/**
 * The question again, under the lines: written on from the left, then the
 * student's own number comes down from their line into every x, and then
 * what each side makes.
 */
function putRows(S: Scene, C: NonNullable<Page["check"]>): ELine[] {
  const small = { scale: 0.86 }, since = S.time - C.t0
  const src = piecesBox(S, C.src), from: Vec | undefined = src ? [(src.x0 + src.x1) / 2, (src.y0 + src.y1) / 2] : undefined
  const own: XPiece = (id, after0, first) => {
    if (since < C.put) return atom(`${id}v`, blueX(after0, first))
    // in brackets after the number that multiplies it, and where a minus would touch a sign
    const held = after0 || (!first && C.tex.startsWith("-"))
    return atom(`${id}n`, `\\textcolor{#00abfa}{${!held ? C.tex : C.tex.includes("frac") ? `\\left(${C.tex}\\right)` : `(${C.tex})`}}`, { from, fly: 1.1, straight: true })
  }
  const first = lineNode(S.page!.lines[0].v, "k1", bare, (_id, at) => ({ ...small, dim: Math.min(1, Math.max(0, (since - at * 0.07) / 0.3)) }), blueX, own)
  if (C.sums === null) return [first]
  const col = C.ok ? { col: GREEN } : {}
  return [first, {
    l: atom("k2L", numTex(C.l), { ...small, ...col }),
    eq: op("k2=", C.ok ? "=" : "\\ne", { ...small, col: C.ok ? GREEN : YELLOW }),
    r: atom("k2R", numTex(C.r), { ...small, ...col }),
    tick: C.ok ? atom("k2tick", "\\phantom{0}", { tick: C.sums + 0.35 }) : undefined,
  }]
}

/** Everything written on the page, as one block of lines with their equals signs in a column. */
export function pageNode(S: Scene): ENode | null {
  const P = S.page
  if (!P || S.time < P.from) return null
  const rows = P.lines.map((_, k) => written(P, k))
  if (P.open && S.input) rows.push(writing(P, S.input, S.time))
  const puts = P.check ? putRows(S, P.check) : []
  rows.push(...puts)
  const make = () => block(rows, isCompact(S) ? 3.3 : 4, S.w - 40)
  const tall = () => { const e = extent(make(), P.space.size); return e.up + e.down + P.space.size * 0.1 > P.space.h }
  // no room for all of them: the oldest line goes (the question's own stays, unless its card says it too)
  const first = S.question ? 0 : 1, least = first + 1 + (P.open ? 1 : 0) + puts.length
  while (rows.length > least && tall()) rows.splice(first, 1)
  // (on the smallest screen a wrong x is put back with only the line it is on above it)
  if (P.open && puts.length && rows.length === least && tall()) rows.splice(first, 1)
  return make()
}

/** The pieces whose ids start this way, and the room they take on the screen (`base`: the line they are written on). */
const piecesOf = (S: Scene, p: string) => Object.entries(S.eq.atoms).filter(([id, d]) => id.startsWith(p) && d.node.k === "a" && d.node.tick === undefined)
export function piecesBox(S: Scene, p: string): (Rect & { base: number }) | null {
  const ds = piecesOf(S, p).map(([, d]) => d)
  if (!ds.length) return null
  return { base: ds[0].y, x0: Math.min(...ds.map(d => d.x)), x1: Math.max(...ds.map(d => d.x + d.w)), y0: Math.min(...ds.map(d => d.y - d.base)), y1: Math.max(...ds.map(d => d.y - d.base + d.h)) }
}

// ── the student writes ───────────────────────────────────────────────────

/** A key, before it is typed. True when it is dealt with here. */
function keyed(S: Scene, key: string): boolean {
  const P = S.page!, inp = S.input!
  if (P.done) return true
  if (P.settle) {
    // a right line waits a moment with its tick; the student who types on goes straight to the next one
    if (key === "go" || P.settle.done) return true
    settle(S)
    return false
  }
  if (key === "go" || key === "left" || key === "right") return false
  if (P.slip) {
    // they have seen enough of a wrong x put back: straight to what to mend
    const slip = P.slip
    hush(S)
    speak(S, slip.say)
    mark(inp, slip)
  } else if (P.hinting) { hush(S); speak(S, "Go on, write your line.") }
  else if (P.lit.length || P.check) hush(S)
  return false
}

/** Where a wrong line is mended: the cursor at the slip, or the part the next key takes the place of. */
function mark(inp: NumInput, slip: Slip) {
  const v = inp.value, e = v.indexOf("=")
  inp.caret = slip.caret === undefined || slip.caret >= v.length ? undefined : slip.caret
  inp.sel = slip.fresh === "line" ? [0, v.length] : slip.fresh === "value" ? (v.startsWith("x") ? [e + 1, v.length] : [0, e]) : undefined
}

/** Enter: the line is read. */
function send(S: Scene, inp: NumInput) {
  const P = S.page!
  P.quiet = S.time
  if (!inp.value) {
    if (!P.hinting) { speak(S, "Write your next line first."); P.stuck = true }
    return
  }
  hush(S)
  if (P.sent?.v === inp.value) { sendBack(S, inp); point(S, P.sent.slip); return }
  const J = judge(inp.value, P.lines)
  if (J.k === "calm") speak(S, J.say)
  else if (J.k === "right") take(S, inp, J)
  else refuse(S, inp, J)
}

function take(S: Scene, inp: NumInput, J: Extract<Judged, { k: "right" }>) {
  const P = S.page!
  inp.value = J.line.v
  inp.caret = inp.sel = undefined
  inp.state = "right"
  P.ticks[P.lines.length] = S.time + 0.15
  P.settle = { line: J.line, done: J.done }
  if (J.done) {
    const [a, b] = J.line.v.split("="), u = a === "x" ? b : a
    const v = a === "x" ? J.line.r[""] ?? 0 : J.line.l[""] ?? 0, exact = Math.abs(v - solutionOf(P.lines[0])!) < 1e-9
    speak(S, `Yes, $x = ${asWritten(u)}$${exact ? "" : " to $3$ figures"}.`)
  } else speak(S, J.say)
  after(S, J.done ? 1.6 : 0.9, settle)
}

/** The right line takes its place among the others, and the outline goes down to the next one. */
function settle(S: Scene) {
  const P = S.page!, inp = S.input!, { line, done } = P.settle!
  P.settle = null
  P.turn++
  P.lines.push(line)
  recOf(S, P.key)!.lines.push(line.v)
  Object.assign(inp, { value: "", caret: undefined, sel: undefined, state: "idle", keep: false, fresh: false })
  P.misses = P.asked = 0
  P.side = P.sent = null
  P.stuck = false
  P.begun = ""
  P.quiet = P.opened = S.time
  if (done) finish(S)
  else eqSlow(S.eq, 0.55, 0.1, true)
}

/** A line that is not right sways once and stays, to be mended. */
function sendBack(S: Scene, inp: NumInput) {
  inp.state = "wrong"
  inp.wrongAt = S.time
  inp.keep = true
}

function refuse(S: Scene, inp: NumInput, J: Extract<Judged, { k: "wrong" }>) {
  const P = S.page!
  sendBack(S, inp)
  inp.tries++
  P.misses++
  P.sent = { v: inp.value, line: J.line, slip: J.slip }
  const from = J.slip.links?.[0]?.from
  recOf(S, P.key)!.slips.push({ kind: J.slip.kind, tex: from ? termTex(from.p) : "" })
  // x wrong by a slip in the last division is said straight away; any other wrong x goes back into the question
  if (J.put !== undefined && J.slip.kind !== "divide") putBack(S, J.put, J.slip)
  else point(S, J.slip)
}

/** What went wrong: said, its terms breathing, an arrow from where each came from to what it became. */
function point(S: Scene, slip: Slip) {
  const P = S.page!, k = P.lines.length - 1, links = slip.links ?? []
  P.slip = null
  speak(S, slip.say)
  if (S.input?.state === "wrong") mark(S.input, slip)
  P.lit = links.flatMap(l => [pre(k, l.from), ...(l.to ? [pre(k + 1, l.to)] : [])])
  // (a wrong sign is pointed at itself, not the whole of its term)
  const sign = slip.kind === "sign" || slip.kind === "stay"
  P.arrows = links.flatMap((l, i) => (l.to ? [{ from: pre(k, l.from), to: `${pre(k + 1, l.to)}${sign && l.to.sign !== null ? "s" : ""}`, t0: S.time + 0.5 + i * 0.35 }] : []))
}

/** A number as the student's line draws it: a minus stays in front of its fraction, never on top of it. */
const asWritten = (u: string) => { const t = u.replace(/^\+/, ""); return t.startsWith("−") ? `-${algTex(t.slice(1))}` : algTex(t) }
/** The number in an "x = ..." line: where it is written (the start of its ids), and how. */
function numberOf(k: number, v: string) {
  const [a, b] = v.split("="), right = a === "x"
  // (a fraction is written small, so it fits in a line of working and in a phrase)
  return { src: `o${k}${right ? "R" : "L"}`, tex: asWritten(right ? b : a).replace(/\\d?frac/g, "\\tfrac") }
}
/** Put a number into the question for x: the question is written again under the lines, the number goes in, and `then` runs once both sides are worked out. */
function putIn(S: Scene, x: number, from: { src: string; tex: string }, then: (S: Scene, C: NonNullable<Page["check"]>) => void) {
  const P = S.page!, s = sidesAt(P.lines[0], x)
  const C: NonNullable<Page["check"]> = { ...from, ...s, ok: Math.abs(s.l - s.r) < 1e-7, t0: S.time, put: 1.3, sums: null }
  P.check = C
  after(S, 3.2, S2 => { C.sums = S2.time; then(S2, C) })
}

/** A wrong x goes back into the question: its two sides come out different. Then what may have happened. */
function putBack(S: Scene, v: number, slip: Slip) {
  const P = S.page!, n = numberOf(P.lines.length, S.input!.value)
  P.slip = slip
  speak(S, `Let's put $${n.tex}$ back into the question.`)
  after(S, 0.8, S2 => putIn(S2, v, n, (S3, C) => {
    speak(S3, `The left is $${numTex(C.l)}$ but the right is $${numTex(C.r)}$.`)
    after(S3, 3.6, S4 => point(S4, slip))
  }))
}

/** x is found: it is checked in the question, as a student can do in the exam. */
function finish(S: Scene) {
  const P = S.page!, R = recOf(S, P.key)!, sol = solutionOf(P.lines[0])!, last = P.lines[P.lines.length - 1]
  const x = Math.abs(last.r.x ?? 0) > 0 ? last.l[""] ?? 0 : last.r[""] ?? 0
  P.done = R.done = true
  P.open = false
  S.input = null
  S.room = { keys: false, eq: 0 }
  show(S, ["board", "eq"])
  eqSlow(S.eq, 0.8, 0.2, true)
  const end = (S2: Scene) => { P.finished = true; P.quiet = S2.time }
  // the answer alone gets the same tick, and a word about the exam
  const working = (S2: Scene) => { if (R.lines.length > 1) { end(S2); return } after(S2, 2.6, S3 => { speak(S3, "In the exam, write your working too."); after(S3, 1.4, end) }) }
  if (Math.abs(x - sol) > 1e-9) { after(S, 1.2, working); return }
  const n = numberOf(P.lines.length - 1, last.v)
  after(S, 0.3, S2 => speak(S2, `Check it by putting $${n.tex}$ back into the question.`))
  after(S, 1.3, S2 => putIn(S2, x, n, (S3, C) => {
    speak(S3, `Both sides are $${numTex(C.l)}$, so $x = ${n.tex}$ is right.`)
    after(S3, 1.2, working)
  }))
}

// ── a hint ───────────────────────────────────────────────────────────────

/** Is a hint worth offering now? Never in the middle of a line, and never over something being shown. */
export function hintReady(S: Scene): boolean {
  const P = S.page, inp = S.input
  if (!P || !inp || !P.open || P.done || P.settle || P.hinting || P.slip) return false
  if (inp.value && inp.value !== P.begun && inp.state !== "wrong") return false
  if (P.stuck) return true
  if (P.misses >= 2 && S.time - inp.wrongAt > 2.6) return true
  return S.time - Math.max(P.quiet, S.typedAt ?? -1) >= 20
}

const ids = (S: Scene, p: string) => piecesOf(S, p).map(([id]) => id)

/** Tap a part of the last line: each has a dashed outline. */
function askTap(S: Scene, text: string, taps: Page["taps"], got: Page["got"]) {
  const P = S.page!
  speak(S, text)
  P.taps = taps
  P.got = got
  S.boxes = taps.map((t, i) => ({ ids: ids(S, t.pre), col: YELLOW, dashed: true, pulse: true, pad: 0.12, t0: S.time + i * 0.12 }))
}
/** The part a hint's question is about, outlined. */
const ring = (S: Scene, ...pres: string[]) => { S.boxes = [{ ids: pres.flatMap(p => ids(S, p)), col: YELLOW, pad: 0.12, t0: S.time }] }

/**
 * Pick one of a few. The right one's place among them changes, so it is never
 * simply the first. It is answered at once (`yes`, and what `then` draws),
 * and then `end` hands the line back to the student.
 */
function askPick(S: Scene, text: string, right: string, wrong: { t: string; say: string }[], yes: string, end: string, then?: (S: Scene) => void) {
  const P = S.page!, at = (P.lines.length + P.asked) % (wrong.length + 1)
  const all = wrong.map(w => w.t)
  all.splice(at, 0, right)
  speak(S, text)
  show(S, ["board", "eq", "chips"])
  choose(S, all, at, (S2, i, ok) => {
    P.quiet = S2.time
    if (!ok) { speak(S2, wrong[i < at ? i : i - 1].say); return }
    speak(S2, yes)
    then?.(S2)
    after(S2, 2, S3 => {
      const arrows = P.arrows
      hush(S3)
      // (what the right pick drew stays while the line is written)
      for (const a of arrows) a.out = undefined
      P.quiet = S3.time
      speak(S3, S3.input?.value ? "Now put your line right." : end)
    })
  })
}

/** What a term becomes on the other side. Once it is picked, an arrow takes the term over the =. */
function askCross(S: Scene, t: Term) {
  const P = S.page!, k = P.lines.length - 1, tex = termTex(t.p)
  P.taps = []
  P.got = null
  ring(S, pre(k, t))
  askPick(S, `What does $${tex}$ become when it crosses?`, `$${crossedTex(t.p)}$`, [
    { t: `$${tex.startsWith("-") ? tex : `+${tex}`}$`, say: "It changes its sign when it crosses the $=$." },
    { t: `$\\div ${tex.replace("-", "")}$`, say: "Only a number multiplying $x$ turns into a divide." },
  ], `Yes, it becomes $${crossedTex(t.p)}$.`, "Now write your line.", S2 => {
    const to = P.lines[k][other(t.side)]
    P.arrows = [{ from: pre(k, t), to: pre(k, to[to.length - 1]), t0: S2.time + 0.2, under: true }]
  })
}

/** The wrong line that is still on the page as it was sent, if there is one. */
const wrongNow = (S: Scene) => { const P = S.page!; return P.sent && S.input?.value === P.sent.v ? P.sent : null }
/** The term a wrong line should be asked about: the one that kept its sign, or (a sum that came out wrong in one go) the one that had to cross for it. */
function crossed(q: Line, was: NonNullable<Page["sent"]>): Term | null {
  const { slip, line } = was, links = slip.links ?? []
  if (slip.kind === "sign") return ([...links].filter(l => l.to).sort((a, b) => a.to!.from - b.to!.from)[0] ?? links[0])?.from ?? null
  if (slip.kind !== "number" && slip.kind !== "xterms") return null
  // (the side the student has the x terms on)
  const l = line.L.some(isX), r = line.R.some(isX), x = slip.kind === "xterms"
  if (l === r) return null
  return q[l === x ? "R" : "L"].find(t => (x ? isX(t) : isNum(t) && t.p[""])) ?? null
}

/**
 * "Give me a hint": a smaller question, about the term that went wrong if a wrong line is waiting (it stays, to be put
 * right after it), else about the last line. A second one does a part of the line for the student.
 */
export function hint(S: Scene) {
  const P = S.page!, k = P.lines.length - 1, q = P.lines[k], st = stageOf(q), was = wrongNow(S)
  hush(S)
  recOf(S, P.key)!.hints++
  P.asked++
  P.misses = 0
  P.stuck = false
  P.quiet = S.time
  if (P.asked > 1) { if (!was || !rubOut(S, was)) begin(S, q); return }
  P.hinting = true
  const t0 = was && crossed(q, was)
  if (t0) { askCross(S, t0); return }
  const all = terms(q), xAt = (q.L.some(isX) ? "L" : "R") as SideId
  if (st === "both") {
    askTap(S, "Which side do you want the $x$ terms on?", [{ key: "L", pre: `o${k}L` }, { key: "R", pre: `o${k}R` }], (S2, side) => {
      P.side = side as SideId
      askTap(S2, "Good. Which $x$ term has to cross over?", all.map(t => ({ key: `${t.side}${t.i}`, pre: pre(k, t) })), (S3, key) => {
        const t = all.find(u => `${u.side}${u.i}` === key)!
        if (!isX(t)) speak(S3, "That's a number. Look for an $x$ term.")
        else if (t.side === side) speak(S3, `The $${termTex(t.p)}$ is already on that side.`)
        else askCross(S3, t)
      })
    })
  } else if (st === "apart") {
    const ax = q[xAt].find(isX)!
    askTap(S, `What has to cross over to leave $${termTex(ax.p)}$ alone?`, all.map(t => ({ key: `${t.side}${t.i}`, pre: pre(k, t) })), (S2, key) => {
      const t = all.find(u => `${u.side}${u.i}` === key)!
      if (isX(t)) speak(S2, `The $${termTex(t.p)}$ can stay. Look at what is with it.`)
      else if (t.side !== xAt) speak(S2, `The $${termTex(t.p)}$ is on the other side already.`)
      else askCross(S2, t)
    })
  } else if (st === "collect") {
    // the x terms first, if there are two of them on a side (or the numbers, if those are what came out wrong)
    const xl = [q.L.filter(isX), q.R.filter(isX)], nl = [q.L.filter(isNum), q.R.filter(isNum)]
    const list = (was?.slip.kind === "number" ? [...nl, ...xl] : [...xl, ...nl]).find(l => l.length > 1)!
    const [a, b] = list.map(t => (isX(t) ? t.p.x : t.p[""]) ?? 0), sum = list.reduce((n, t) => n + ((isX(t) ? t.p.x : t.p[""]) ?? 0), 0)
    const tex = (n: number) => `$${isX(list[0]) ? polyTex({ x: n }) : numTex(n)}$`
    ring(S, ...list.map(t => pre(k, t)))
    const again = `Work out $${sumTex(list)}$ again.`
    askPick(S, `What is $${sumTex(list)}$?`, tex(sum), [...new Set([a - b, -sum, a * b].filter(n => Math.abs(n - sum) > 1e-9 && n !== 0))].slice(0, 2).map(n => ({ t: tex(n), say: again })), `Yes, it's ${tex(sum)}.`, "Now write the whole line.")
  } else if (st === "divide" && workOut(q)) {
    const { n, d, v, tex: sumOf } = workOut(q)!
    ring(S, `o${k}${other(xAt)}`)
    const again = `How many times does $${numTex(Math.abs(d))}$ go into $${numTex(Math.abs(n))}$?`
    askPick(S, `What is $${sumOf}$?`, `$${numTex(v)}$`, [...new Set([v < 0 ? -v : v + 1, n - d].filter(w => w !== v))].map(w => ({ t: `$${numTex(w)}$`, say: again })), `Yes, it's $${numTex(v)}$.`, "Now write your line.")
  } else if (st === "divide") {
    const ax = q[xAt].find(isX)!, c = ax.p.x, A = numTex(c), p = c < 0 ? `(${A})` : A
    ring(S, pre(k, ax))
    askPick(S, `The $${A}$ multiplies $x$. What does it do when it crosses?`, `$\\div ${p}$`, [
      { t: `$${c < 0 ? "+" : "-"}${numTex(Math.abs(c))}$`, say: `The $${A}$ isn't added to $x$. It multiplies it.` },
      { t: `$\\times ${p}$`, say: "It does the opposite when it crosses." },
    ], "Yes, it turns into a divide.", "Now write your line.")
  } else {
    const b = all.find(t => t.bracket)!, { out, inside } = b.bracket!, [u, v] = inside.map(s => termTex(poly(s)))
    // (only the number in front, with its sign: that is what is asked about)
    ring(S, `${pre(k, b)}s`, `${pre(k, b)}t`)
    askPick(S, `What does the $${out.replace("−", "-")}$ multiply?`, `The $${u}$ and the $${v}$`, [{ t: `Only the $${u}$`, say: "It multiplies everything in the bracket." }], "Yes, it multiplies both.", "Multiply both, then write your line.", S2 => {
      const p = pre(k, b)
      P.arrows = inside.map((_, i) => ({ from: `${p}t`, to: `${p}i${i}`, t0: S2.time + 0.2 + i * 0.5, under: true }))
    })
  }
}

/** x = 21 ÷ 7: a division that comes out whole, still to be worked out. */
function workOut(q: Line): { n: number; d: number; v: number; tex: string } | null {
  const [a, b] = q.v.split("="), u = a === "x" ? b : b === "x" ? a : ""
  const m = /^(−?\d+)÷\(?(−?\d+)\)?$/.exec(u)
  if (!m) return null
  const n = Number(m[1].replace("−", "-")), d = Number(m[2].replace("−", "-"))
  return Number.isInteger(n / d) ? { n, d, v: n / d, tex: `${n} \\div ${d < 0 ? `(${d})` : d}` } : null
}

/** The part of a wrong line that went wrong, rubbed out: the rest of the student's line stays, and the cursor is where that part was. */
function rubOut(S: Scene, was: NonNullable<Page["sent"]>): boolean {
  const P = S.page!, inp = S.input!, bad = [...new Set((was.slip.links ?? []).flatMap(l => (l.to ? [l.to] : [])))].sort((a, b) => b.from - a.from)
  if (!bad.length) return false
  let v = was.line.v
  for (const t of bad) v = v.slice(0, t.sign ?? t.from) + v.slice(t.to)
  const at = bad[bad.length - 1].sign ?? bad[bad.length - 1].from
  Object.assign(inp, { value: v, caret: at < v.length ? at : undefined, sel: undefined, state: "idle", keep: false })
  P.begun = v
  speak(S, "I've rubbed out the wrong part. Write it again.")
  return true
}

/** The next line, started for the student: what does not change is written, and the cursor is where their part goes. */
function begin(S: Scene, q: Line) {
  const P = S.page!, inp = S.input!, st = stageOf(q)
  Object.assign(inp, { value: "", caret: undefined, sel: undefined, state: "idle", keep: false })
  const X = (q.L.some(isX) ? "L" : "R") as SideId
  const text = (t: Term) => q.v.slice(t.sign ?? t.from, t.to)
  const join = (ts: string[]) => ts.map((t, i) => (i === 0 ? t.replace(/^\+/, "") : /^[+−]/.test(t) ? t : `+${t}`)).join("")
  const some = (t: Term) => isNum(t) && Math.abs(t.p[""] ?? 0) > 1e-9
  const u = (p: { x: number }) => polyTex(p).replace(/-/g, "−").replace(/ /g, "")
  /** The line, with the cursor at the end of this side. */
  const set = (at: SideId, mine: string, its: string) => {
    inp.value = at === "L" ? `${mine}=${its}` : `${its}=${mine}`
    inp.caret = at === "L" ? mine.length : undefined
  }
  const cross = (t: Term) => {
    const to = other(t.side), rest = q[to].filter(v => some(v) || isX(v)).map(text)
    set(to, join(rest), join(q[t.side].filter(v => v !== t).map(text)) || "0")
  }
  if (st === "both") {
    const to = P.side ?? ((q.r.x ?? 0) > (q.l.x ?? 0) ? "R" : "L")
    cross(q[other(to)].find(isX)!)
  } else if (st === "apart") cross(q[X].find(some)!)
  else if (st === "collect") {
    const nx = q[X].filter(isX), over = q[other(X)].filter(some), sum = u({ x: nx.reduce((n, t) => n + (t.p.x ?? 0), 0) })
    if (q[X].some(some)) set(X, sum, "0")
    else if (over.length > 1) set(other(X), "", sum)
    else set(X, "", join(over.map(text)) || "0")
  } else if (st === "divide") {
    const n = q[other(X)].find(isNum)
    inp.value = workOut(q) ? "x=" : `x=${n ? text(n).replace(/^\+/, "") : "0"}÷`
    inp.caret = undefined
  } else {
    // up to the first product of the bracket
    const b = terms(q).find(t => t.bracket)!, product = u({ x: 0, ...scale(poly(b.bracket!.inside[0]), poly(b.bracket!.out)[""] ?? 0) } as { x: number })
    const sides = (["L", "R"] as const).map(s => {
      const before = q[s].slice(0, b.i).map(text), rest = q[s].slice(b.i + 1).map(text)
      if (s !== b.side) return { head: join(q[s].map(text)), tail: "" }
      const head = join([...before, product])
      return { head, tail: rest.map(t => (/^[+−]/.test(t) ? t : `+${t}`)).join("") }
    })
    inp.value = `${sides[0].head}${sides[0].tail}=${sides[1].head}${sides[1].tail}`
    const at = b.side === "L" ? sides[0].head.length : sides[0].head.length + sides[0].tail.length + 1 + sides[1].head.length
    inp.caret = at >= inp.value.length ? undefined : at
  }
  P.begun = inp.value
  speak(S, "I've started the line for you. Now finish it.")
}

/** A tap on the page: a part a hint asks for, or the empty right side of a line whose = is not there yet. */
function tapped(S: Scene, p: Vec): boolean {
  const P = S.page!, inp = S.input
  if (P.taps.length) {
    const pad = S.touch ? 18 : 10
    let best: string | null = null, near = Infinity
    for (const t of P.taps) {
      const b = piecesBox(S, t.pre)
      if (!b) continue
      const dx = Math.max(b.x0 - p[0], 0, p[0] - b.x1), dy = Math.max(b.y0 - p[1], 0, p[1] - b.y1)
      if (dx > pad || dy > pad) continue
      const d = Math.hypot(dx, dy) + Math.abs(p[0] - (b.x0 + b.x1) / 2) * 0.01
      if (d < near) { near = d; best = t.key }
    }
    if (best === null) return false
    P.quiet = S.time
    P.got?.(S, best)
    return true
  }
  const f = S.eq.atoms.box, e = S.eq.atoms[`o${P.lines.length}=`]
  if (!f || !e || !inp?.value || inp.value.includes("=") || inp.state !== "idle") return false
  if (p[0] < e.x - 6 || p[0] > f.x + f.w || p[1] < f.y - f.base || p[1] > f.y - f.base + f.h) return false
  S.typedAt = S.time
  typeKey(S, "=")
  return true
}

// ── opening a page ───────────────────────────────────────────────────────

/**
 * A question on the open board. Its line is written (after the student has
 * had time to read the card, if it has one), then a line opens under it. A
 * student who comes back to it finds the lines they wrote.
 */
export function openPage(S: Scene, o: { key: string; eq: string; card?: boolean; /** said as the line opens (else what is said already stays up) */ ask?: string }) {
  const R: Rec = recOf(S, o.key) ?? { lines: [], slips: [], hints: 0, done: false }
  S.saved[SAVED + o.key] = R
  const own = R.lines.length
  const from = S.time + (own ? 0.3 : o.card ? 1.5 : 1)
  const P: Page = {
    key: o.key, lines: [o.eq, ...R.lines].map(lineOf), ticks: [null, ...R.lines.map(() => -9)], from, open: false, opened: 0, settle: null, slip: null, check: null, lit: [], arrows: [],
    taps: [], got: null, onTap: tapped, space: { h: Infinity, size: 28 }, longest: ["The $-5x$ crossed over, so it becomes $+5x$.", "Both sides are $-7.125$, so $x = -\\tfrac{19}{8}$ is right."],
    turn: 0, sent: null, misses: 0, asked: 0, hinting: false, side: null, stuck: false, begun: "", quiet: S.time, done: R.done, finished: false,
  }
  S.page = P
  S.eqFn = pageNode
  show(S, ["board", "eq"])
  if (R.done) {
    // looking back at one that is finished
    S.room = { keys: false, eq: 0 }
    speak(S, "This is your working.")
    after(S, 0.9, () => { P.finished = true })
    return
  }
  S.room = { keys: true, eq: 0, keyRows: 3 }
  after(S, from - S.time + 1.1, S2 => {
    P.open = true
    P.quiet = P.opened = S2.time
    startInput(S2, { kind: "alg", line: true, vars: ["x"], answer: 0, onGo: send, onKey: keyed })
    show(S2, ["board", "eq", "keypad"])
    if (own) speak(S2, "Carry on from your last line.")
    else if (o.ask) speak(S2, o.ask)
  })
}
