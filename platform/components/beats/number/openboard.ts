/**
 * The open board: a question, and the student's own lines under it, as on
 * paper.
 *
 * Nothing here is a slide. The student writes whichever line they would write
 * next, one step or four at once, and the board reads it (openkind.ts):
 *
 * - a line that follows gets a tick and stays, and the next one opens under it;
 * - a line that does not follow stays too. An arrow joins the term that went
 *   wrong to where it came from, the teacher says what happened to it, and the
 *   cursor waits at the place to mend;
 * - a wrong answer is tried in the question, so the student sees that it does
 *   not fit;
 * - a student with nothing to write gets a smaller question about the line they
 *   are on, never the answer;
 * - the right answer is checked, as a student can do in the exam.
 *
 * In a check at the end of a lesson (`mark`) nothing is said while the student
 * writes. They hand it in, and their lines are marked one by one; the first
 * wrong line is then put right with all the help above.
 *
 * What happened (slips, hints) is kept for each question, so the next one can
 * be picked to suit the student (open-kit.ts). The board knows no maths: that
 * is in the question's kind.
 */

import type { Rect, Vec } from "../geometry"
import { type EAtom, type ELine, type ENode, atom, op, row, lines as block, extent, eqSlow } from "../equation"
import {
  type Cursor, type NumInput, type Scene, type TypedMark, GREEN, YELLOW,
  algTex, choose, cursorIn, cutLine, editing, isCompact, later, markWith, nextGap, pictured, show, startInput, toHole, typeKey,
} from "./scene"
import { FC, FO, tighten, underOf } from "./fracline"
import { figLit } from "./fig"
import { geoLit } from "./geo"
import type { Begun, Hint, Judged, Kind, Link, Slip, Span } from "./openkind"
import { numTex, raised } from "./openmath"

/** What a question showed about the student. */
export interface Rec {
  /** the student's own lines, every one of them right */
  lines: string[]
  /** each wrong line: what kind of slip it was, and the term it happened to */
  slips: { kind: string; tex: string; what?: string }[]
  hints: number
  done: boolean
  /** a question of the check: was the working handed in all right? (undefined until it is marked) */
  first?: boolean
}

/** An arrow from pieces of a line (their ids) to what they became on the next; `under`: under one line, from a piece of it to another; `sign`: it points at a sign, which is low. */
export interface PageArrow { from: string[]; to: string[]; t0: number; under?: boolean; sign?: boolean; /** when it started to fade */ out?: number }

/** A letter's value going into a line for a check: as it is written, and the ids of the pieces it comes from. */
export interface PutIn { tex: string; src: string[] }
/** What a line comes to with the numbers in: either side of its sign, and (−3 ≤ 3x − 2 < 7) what is after a second one. `signs`: an inequality's, and whether each holds. */
export interface Sides { l: number; r: number; signs?: { rel: string; ok: boolean }[]; end?: number }

export interface Page {
  key: string
  kind: Kind
  /** the question's own lines, then every line of the student's that was right */
  lines: string[]
  /** how many of them are the question's */
  own: number
  /** when each line was ticked (the question's own never is) */
  ticks: (number | null)[]
  /** when the question's line is written */
  from: number
  /** a line is being written under the last one */
  open: boolean
  /** when it opened: its outline comes down first, then its cursor shows */
  opened: number
  /** a right line, ticked, about to make way for the next one */
  settle: { v: string; done: boolean } | null
  /** a wrong answer is being tried in the question: this is said after it */
  slip: Slip | null
  /**
   * Numbers put into one of the question's lines for its letters, and what the two sides make. The line is written
   * again from `t0`, the numbers go in `put` seconds later, and `sums` is when the two sides were worked out.
   */
  check: (Sides & { line: string; vals: Record<string, PutIn>; ok: boolean; t0: number; put: number; sums: number | null }) | null
  /** pieces that breathe (their ids) */
  lit: string[]
  arrows: PageArrow[]
  /** parts of the last line to tap, while a hint asks for one */
  taps: { key: string; ids: string[] }[]
  got: ((S: Scene, key: string) => void) | null
  onTap: (S: Scene, p: Vec) => boolean
  /** what the layout gives the lines: their height, and the size they are written in */
  space: { h: number; size: number; w: number }
  /** the height, in ems, of the fewest lines there have to be: the ones that always stay (`held` of them), the last one and the one being written */
  least: number
  held: number
  /** the height all of its lines take, in px */
  tall: number
  /** beside a picture on a phone: how many lines have room under it */
  rows: number
  /** as tall as anything the teacher says here: the board keeps room for these, and so stays still */
  longest: string[]
  /** goes up when what is being shown is stopped: anything still waiting to happen then does not */
  turn: number
  /** the last line sent back, and its slip: sent again unchanged (a double tap), it is not a new mistake */
  sent: { v: string; slip: Slip } | null
  /** wrong lines since the last right one */
  misses: number
  /** hints on this line, and whether one is on now */
  asked: number
  hinting: boolean
  /** what the student chose in a hint (the side for the x terms) */
  chose: string | null
  /** Enter on an empty line: there is nothing to write yet */
  stuck: boolean
  /** a line the last hint started for the student */
  begun: string
  /** the last time anything happened on the page */
  quiet: number
  done: boolean
  finished: boolean
  /** done together: the board asks about each line as it opens (its hint, which is not counted as one) */
  guide: boolean
  /** a question of the check: nothing is said until it is handed in; `marking` while the lines are marked one by one */
  mark: boolean
  marking: boolean
  /** the reason for a right line is being asked for */
  asking?: boolean
  /** a question of the check that is answered on its picture: a hint only comes late */
  late?: boolean
}

// ── what is kept ─────────────────────────────────────────────────────────

const SAVED = "open:"
export const recOf = (S: Scene, key: string) => S.saved[SAVED + key] as Rec | undefined
export const keepRec = (S: Scene, key: string, r: Rec) => { S.saved[SAVED + key] = r }
/** Did this question go wrong anywhere, or need a hint? */
export const needsMore = (R: Rec | undefined) => !!R && (R.slips.length > 0 || R.hints > 0)
export const recs = (S: Scene): Rec[] => Object.entries(S.saved).filter(([k]) => k.startsWith(SAVED)).map(([, r]) => r as Rec)
/** Every question's lines, as they are kept on the student's device between visits, and put back. */
export const written = (S: Scene): Record<string, Rec> => Object.fromEntries(Object.entries(S.saved).filter(([k]) => k.startsWith(SAVED)).map(([k, r]) => [k.slice(SAVED.length), r as Rec]))
export function rewrite(S: Scene, kept: unknown) {
  if (!kept || typeof kept !== "object") return
  for (const [k, r] of Object.entries(kept as Record<string, Rec>)) if (Array.isArray(r?.lines) && Array.isArray(r?.slips)) S.saved[SAVED + k] = r
}
/** Forget the lines written on these questions (all of them, if none are named). */
export const forget = (S: Scene, keys?: string[]) => { for (const k of Object.keys(S.saved)) if (k.startsWith(SAVED) && (!keys || keys.includes(k.slice(SAVED.length)))) delete S.saved[k] }

// ── what the teacher says ────────────────────────────────────────────────

let said = 0
/** The teacher says this now, where the phrase is. */
export function speak(S: Scene, text: string) { S.voice = { text, key: String(++said) }; if (S.sayNow && !S.page) S.sayPast = [...(S.sayPast ?? []), S.sayNow]; S.sayNow = text }

/** Something to happen in a while, unless what is being shown has been stopped by then. */
export function after(S: Scene, seconds: number, fn: (S: Scene) => void) {
  const P = S.page!, turn = P.turn
  later(S, seconds, S2 => { if (S2.page === P && P.turn === turn) fn(S2) })
}
/** Stop whatever is being shown: a number put back, arrows, a hint. */
export function hush(S: Scene) {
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
  if (S.geo) geoLit(S)
  if (P.open || P.kind.wait) show(S, ["board", "eq", ...(P.open ? ["keypad" as const] : []), ...S.keepUp ?? []])
}

// ── drawing a line ───────────────────────────────────────────────────────
// Every piece of line k has an id that starts "o{k}L" or "o{k}R" with the
// term's place on that side: "o1R0.s" its sign, "o1R0.t" the rest of it. A
// typed line has the ids it will have once it is right, so nothing is swapped
// when it settles.

const plain: TypedMark = (_i, tex) => tex
type Look = (id: string, from: number, to: number) => Partial<EAtom>
/** How a letter is drawn, by whether a number is written before it, and whether it starts its side. */
type LetterTex = (ch: string, after: boolean, first: boolean) => string
const BLUE = "#00abfa"
const inkOf = (K: Kind): LetterTex => ch => { const c = K.cols?.[ch] ?? (ch === "x" ? BLUE : null); return c ? `\\textcolor{${c}}{${ch}}` : ch }
/** A letter as a piece of its own, so that a number can take its place. */
type LetterPiece = (ch: string, id: string, after: boolean, first: boolean) => EAtom

const REL = /[=<>≤≥]/
const NOT: Record<string, string> = { "=": "\\ne", "<": "\\nless", ">": "\\ngtr", "≤": "\\nleq", "≥": "\\ngeq" }
const relTex = (c: string) => (c === "≤" ? "\\le" : c === "≥" ? "\\ge" : c === "∨" ? "\\text{or}" : c)

/** A line's text cut where its terms begin: at each + − ± outside brackets and powers, and at each = < > or "or". */
export function pieces(u: string): string[] {
  const out: string[] = []
  let depth = 0, cur = ""
  for (const ch of u) {
    if (REL.test(ch) || ch === "∨") { if (cur) out.push(cur); out.push(ch); cur = ""; depth = 0; continue }
    if (ch === "(" || ch === "{" || ch === FO) depth++
    if (ch === ")" || ch === "}" || ch === FC) depth--
    if (/[+−±]/.test(ch) && depth === 0 && /[^+−±÷×]$/.test(cur)) { out.push(cur); cur = ch; continue }
    cur += ch
  }
  if (cur) out.push(cur)
  return out
}

/** Letters and digits, or anything that has to be drawn as a formula (a fraction, a root, a power). */
const SIMPLE = /^[\d.a-zA-Z²³]*$/
function sideNode(text: string, id: string, at0: number, tag: TypedMark, look: Look, ink: LetterTex, own?: LetterPiece, swapped = false): ENode | null {
  if (!text) return null
  const out: ENode[] = []
  const put = (pid: string, tex: string, from: number, to: number, more: Partial<EAtom>) => { out.push(atom(pid, tex, { ...more, ...look(pid, from, to) })) }
  const isLetter = (t: string) => /^[a-zA-Z]$/.test(t)
  /** What is before a small 2 or 3, with it: one piece, so that the cursor stands after all of it. */
  const raise = (base: string, at: number, ch: string) => tag(at, `${base}^{${ch === "²" ? "2" : "3"}}`, "close")
  const chars = (t: string, from: number, first: boolean) => {
    const cells: string[] = []
    ;[...t].forEach((ch, i) => { if (ch === "²" || ch === "³") cells.push(raise(cells.pop() ?? tag(from + i, "\\square", "hole"), from + i, ch)); else cells.push(tag(from + i, isLetter(ch) ? ink(ch, i > 0, first && i === 0) : ch)) })
    return cells.join("")
  }
  const body = (t: string, from: number, first: boolean) => (SIMPLE.test(t) ? chars(t, from, first)
    : algTex(t, (i, tex, kind) => tag(from + i, !kind && isLetter(tex) ? ink(tex, /[\d)]/.test(t[i - 1] ?? ""), false) : tex, kind)))
  const run = (ps: string[], name: (i: number) => string, from0: number, hug: boolean) => {
    let at = from0, n = 0, lead = true
    for (const t of ps) {
      if (REL.test(t) || t === "∨") {
        put(`${name(n)}r`, tag(at, relTex(t)), at, at + 1, { op: true })
        at += 1; lead = true
        continue
      }
      const pid = name(n++), sign = /^[+−±]/.test(t) ? t[0] : "", b = t.slice(sign.length), b0 = at + sign.length
      // a minus in front touches its term; a sign between two terms has room either side
      if (sign) put(`${pid}s`, tag(at, sign === "−" ? "-" : sign === "±" ? "\\pm" : "+"), at, at + 1, lead && sign !== "±" ? { glue: hug } : { op: true })
      const tight = lead && (hug || (!!sign && sign !== "±"))
      const br = /^([\d.a-zA-Z²³]*)((?:\([^()÷√^×]*\)[²³]?)*)(\([^()÷√^×]*)?$/.exec(b)
      if (br && (br[2] || br[3])) {
        // a term with brackets: its number, then each bracket and what is in it
        if (br[1]) put(`${pid}t`, chars(br[1], b0, false), b0, b0 + br[1].length, { glue: tight })
        let g = 0, p = b0 + br[1].length
        for (const m of `${br[2]}${br[3] ?? ""}`.matchAll(/\(([^()]*)(\)?)([²³]?)/g)) {
          const k = g ? String(g + 1) : "", o = p, c = o + 1 + m[1].length
          put(`${pid}o${k}`, tag(o, "("), o, o + 1, { glue: tight || !!br[1] || g > 0 })
          if (m[1]) run(pieces(m[1]), j => `${pid}i${k ? `${k}-` : ""}${j}`, o + 1, true)
          if (m[2]) put(`${pid}c${k}`, m[3] ? raise(tag(c, ")"), c + 1, m[3]) : tag(c, ")"), c, c + 1 + m[3].length, { glue: true })
          p += m[0].length
          g++
        }
      } else if (own && /^[\d.]*[a-zA-Z]$/.test(b)) {
        const c = b0 + b.length - 1
        if (c > b0) put(`${pid}t`, chars(b.slice(0, -1), b0, false), b0, c, { glue: tight })
        const X = own(b.slice(-1), pid, c > b0, lead && !sign)
        out.push({ ...X, glue: tight || c > b0, ...look(X.id, c, c + 1) })
      } else if (b) put(`${pid}t${swapped && /[a-zA-Z]/.test(b) ? "n" : ""}`, body(b, b0, lead && !sign), b0, b0 + b.length, { glue: tight })
      at += t.length
      lead = false
    }
  }
  run(pieces(text), i => `${id}${i}.`, at0, false)
  return row(out)
}
/** Line k as it is written: one with a name of its own on the left has only its right side typed. */
function lineAs(P: Page, k: number): { K: Kind; tag: string | null } {
  const tag = k < P.own ? null : P.kind.tag?.(P.lines.slice(0, k), P.lines[k]) ?? null
  return { K: tag === null || P.kind.lead ? P.kind : { ...P.kind, lead: true, left: undefined }, tag }
}
/** Where a line's first = or < is (−1: it has none). */
export const relAt = (v: string) => v.search(REL)
function lineNode(K: Kind, v: string, k: string, tag: TypedMark, look: Look, ink: LetterTex, own?: LetterPiece, swapped = false): ELine {
  if (K.lead) return { l: null, eq: op(`${k}=`, "="), r: sideNode(v, `${k}R`, 0, tag, look, ink, own, swapped) }
  const e = relAt(v)
  return {
    l: sideNode(e < 0 ? v : v.slice(0, e), `${k}L`, 0, tag, look, ink, own, swapped),
    eq: op(`${k}=`, tag(e, e < 0 ? "=" : relTex(v[e])), look(`${k}=`, e, e + 1)),
    r: e < 0 ? null : sideNode(v.slice(e + 1), `${k}R`, e + 1, tag, look, ink, own, swapped),
    loose: /^[a-zA-Z]=/.test(v),
  }
}

/** The ids of the pieces a part of line k is drawn with (the one it is inside, if it is smaller than a piece). */
export function idsAt(S: Scene, k: number, at: Span, signOnly = false): string[] {
  const P = S.page!, v = k < P.lines.length ? P.lines[k] : S.input?.value ?? "", all: { id: string; from: number; to: number }[] = []
  // (a question drawn in its own way is one piece)
  if (k < P.lines.length && P.kind.tex?.[k]) return [`o${k}Rq`]
  lineNode(lineAs(P, k).K, v, `o${k}`, plain, (id, from, to) => { all.push({ id, from, to }); return {} }, inkOf(P.kind))
  const inside = all.filter(p => p.from >= at[0] && p.to <= at[1])
  if (signOnly) { const s = inside.find(p => /s$/.test(p.id) && p.from === at[0]); if (s) return [s.id] }
  return (inside.length ? inside : all.filter(p => p.from < at[1] && p.to > at[0])).map(p => p.id)
}

const tickAt = (k: number, t: number | null | undefined) => (t === null || t === undefined ? undefined : atom(`o${k}tick`, "\\phantom{0}", { tick: t }))

/** The question's own fractions, as big as the paper prints them, with brackets to match (one in a power stays small). */
const printed = (n: ENode): ENode => (n.k === "a" ? { ...n, tex: n.tex.replace(/(\^\{-?)?\\frac/g, (m, up) => (up ? m : "\\dfrac")).replace(/\\big([lr])/g, "\\bigg$1") } : n.k === "row" ? { ...n, items: n.items.map(printed) } : n)

/** A line that is in: the question's own, or one of the student's with its tick. The answer is green. */
function inLine(P: Page, k: number): ELine {
  const { K, tag } = lineAs(P, k), answer = P.done && (K.answers?.(P.lines) ?? [P.lines.length - 1]).includes(k), name = K.nameOf?.(P.lines, k)
  // (names stand in a column of their own, after the ticks)
  const tick = name ? row([tickAt(k, P.ticks[k]) ?? atom(`o${k}tk`, "\\phantom{0}"), atom(`o${k}name`, `\\text{${name}}`, { col: "#888780", scale: 0.72 })], 0.45) : tickAt(k, P.ticks[k])
  const tex = K.tex?.[k]
  const look: Look = id => ({ pulse: P.lit.includes(id), ...(answer ? { col: GREEN } : {}) })
  if (tex) return { l: K.left && k === 0 ? atom("o0Lf", K.left) : null, eq: K.left && k === 0 ? op("o0=", "=") : atom(`o${k}=`, "\\phantom{=}"), r: atom(`o${k}Rq`, tex, { pulse: P.lit.includes(`o${k}Rq`) }), tick }
  if (K.face && k >= P.own) { const id = `o${k}R0.t`; return { l: tag === null ? null : atom(`o${k}Lf`, tag, answer ? { col: GREEN } : {}), eq: op(`o${k}=`, "="), r: atom(id, K.face(P.lines[k]), look(id, 0, 1)), tick } }
  if (K.calc && k >= P.own) {
    const c = K.calc(P.lines[k]), green = answer ? { col: GREEN } : {}
    return { l: c.l === undefined ? sideNode(P.lines[k], `o${k}L`, 0, plain, look, answer ? ch => ch : inkOf(K)) : c.l ? atom(`o${k}Lf`, c.l, green) : null, // (a value written by itself equals nothing: no = in front of it)
      eq: c.l === "" ? atom(`o${k}=`, "\\phantom{=}") : op(`o${k}=`, "=", green), r: atom(`o${k}Rv`, c.r, look(`o${k}Rv`, 0, 0)), tick }
  }
  const m = lineNode(K, P.lines[k], `o${k}`, plain, look, answer ? ch => ch : inkOf(K)), n = k < P.own ? { l: m.l && printed(m.l), eq: m.eq, r: m.r && printed(m.r) } : m
  // (the question's own expression is what every line after it equals: no = in front of it)
  if (K.lead && k < P.own) return { ...n, ...(K.left && k === 0 ? { l: atom("o0Lf", K.left) } : { eq: atom(`o${k}=`, "\\phantom{=}") }), tick }
  return { ...n, ...(tag === null ? firstOf(K, P.own, k) : {}), ...(tag !== null ? { l: atom(`o${k}Lf`, tag, answer ? { col: GREEN } : {}) } : {}), tick }
}
/** What the student's own first line starts with, when the question has no line of its own: width =, or nothing at all. */
const firstOf = (K: Kind, own: number, k: number, live?: { live: true; dim: number }): Partial<ELine> => (!K.lead || k || own ? {} : K.left ? { l: atom("o0Lf", K.left, live) } : { eq: atom("o0=", "\\phantom{=}") })

/** The line being written, in its outline, with the cursor where the next key goes. */
function writing(P: Page, inp: NumInput, now: number): ELine {
  // (as it is being typed: each fraction between marks of its own)
  const k = P.lines.length, { K, tag } = lineAs(P, k), { v, at } = editing(inp), e = K.lead ? 0 : relAt(v)
  const live = inp.state !== "right"
  const sway = inp.state === "wrong" ? inp.wrongAt : undefined
  // the part the next key takes the place of is a part of the line as it is written
  const sel = inp.sel, was = sel ? tighten(v).map : []
  const look: Look = (id, from, to) => ({ live: true, sway, pulse: P.lit.includes(id), dim: sel && was[from] >= sel[0] && was[to] <= sel[1] ? 0.42 : undefined })
  const make = (t: TypedMark) => lineNode(K, v, `o${k}`, t, look, inkOf(K))
  let cur: Cursor | null = null, hole: "L" | "R" | null = null
  if (live) {
    if (!v) hole = K.lead ? "R" : "L"
    else if (!K.lead && e === 0 && at === 0) hole = "L"
    // (right after the =: before what comes next, not beside the =, which stands in a column of its own)
    else if (!K.lead && e >= 0 && at === e + 1) { if (at === v.length) hole = "R"; else cur = cursorIn(at, t => make((i, tex, kind) => (i >= at ? t(i, tex, kind) : tex))) }
    else cur = cursorIn(at, make)
    // (a letter that waits for a number is marked itself)
    if (cur && inp.gaps && sel) cur = { ...cur, gap: was.lastIndexOf(sel[0]) }
  }
  const n = make(live ? markWith(cur) : plain)
  // a side with nothing in it yet has only the cursor (not while the outline is still on its way down, over the line above)
  const here = v ? 1 : Math.min(1, Math.max(0, (now - P.opened - 0.5) / 0.2))
  if (hole === "L") n.l = atom(`o${k}Lp`, "\\htmlClass{pl-cr}{\\phantom{0}}", { live: true, dim: here })
  if (hole === "R") n.r = atom(`o${k}Rp`, "\\htmlClass{pl-cl}{\\phantom{0}}", { live: true, dim: K.lead ? here : undefined })
  // the = waits, faint, until it is typed (an inequality's sign is the student's to choose, so its place is empty)
  if (K.lead) n.eq = op(`o${k}=`, "=", { live: true, dim: here })
  else if (e < 0) n.eq = op(`o${k}=`, /[<>≤≥]/.test(K.rels ?? "") ? "\\phantom{=}" : "=", { live: true, dim: 0.28 * here })
  return { ...n, ...(tag === null ? firstOf(K, P.own, k, { live: true, dim: here }) : {}), ...(tag !== null ? { l: atom(`o${k}Lf`, tag, { live: true, dim: here }) } : {}), frame: { k: "box", id: "box", tex: "", state: inp.state, wrongAt: inp.wrongAt, keep: true, frame: true }, tick: live ? undefined : tickAt(k, P.ticks[k]) }
}

/**
 * One of the question's lines again, under the student's: written on from the
 * left, then the numbers come down from where they were written into every
 * letter, and then what each side makes.
 */
function putRows(S: Scene, C: NonNullable<Page["check"]>): ELine[] {
  const P = S.page!, K: Kind = { ...P.kind, lead: false }, small = { scale: 0.86 }, since = S.time - C.t0, ink = inkOf(P.kind), isIn = since >= C.put
  const from = (ids: string[]): Vec | undefined => { const b = piecesBox(S, ids); return b ? [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2] : undefined }
  // in brackets after the number that multiplies it, and where a minus would touch a sign
  const asPut: LetterTex = (ch, after0, first) => {
    const V = C.vals[ch]
    if (!V) return ink(ch, after0, first)
    const h = after0 || (!first && V.tex.startsWith("-")), col = P.kind.cols?.[ch] ?? BLUE
    return `\\textcolor{${col}}{${!h ? V.tex : V.tex.includes("frac") ? `\\left(${V.tex}\\right)` : `(${V.tex})`}}`
  }
  const own: LetterPiece = (ch, id, after0, first) => (isIn && C.vals[ch] ? atom(`${id}n`, asPut(ch, after0, first), { from: from(C.vals[ch].src), fly: 1.1, straight: true }) : atom(`${id}v`, ink(ch, after0, first)))
  // (a letter inside a power or a fraction: its number goes in with the whole term; a minus inside is held by brackets)
  const inside: LetterTex = (ch, after0, first) => asPut(ch, after0 || !!C.vals[ch]?.tex.startsWith("-"), first)
  const first = lineNode(K, C.line, "k1", plain, (_id, at) => ({ ...small, dim: Math.min(1, Math.max(0, (since - at * 0.07) / 0.3)) }), isIn ? inside : ink, own, isIn)
  if (C.sums === null) return [first]
  const col = C.ok ? { col: GREEN } : {}, [s1, s2] = C.signs ?? [{ rel: "=", ok: C.ok }]
  // (a sign that does not hold is struck out)
  const sign = (id: string, s: { rel: string; ok: boolean }) => op(id, s.ok ? relTex(s.rel) : NOT[s.rel], { ...small, ...(C.ok ? { col: GREEN } : s.ok ? {} : { col: YELLOW }) })
  const r = atom("k2R", numTex(C.r), { ...small, ...col })
  return [first, {
    l: atom("k2L", numTex(C.l), { ...small, ...col }),
    eq: sign("k2=", s1),
    r: s2 && C.end !== undefined ? row([r, sign("k2r", s2), atom("k2E", numTex(C.end), { ...small, ...col })]) : r,
    tick: C.ok ? atom("k2tick", "\\phantom{0}", { tick: C.sums + 0.35 }) : undefined,
  }]
}

/** Everything written on the page, as one block of lines with their equals signs in a column. */
export function pageNode(S: Scene): ENode | null {
  const P = S.page
  if (!P || S.time < P.from) return null
  const rows = P.lines.map((_, k) => inLine(P, k))
  if (P.open && S.input) rows.push(writing(P, S.input, S.time))
  const puts = P.check ? putRows(S, P.check) : []
  rows.push(...puts)
  const [phone, wide] = P.kind.half ?? [3.3, 4]
  const make = (ks: number[]) => block(ks.map(k => rows[k]), isCompact(S) ? phone : wide, P.space.w, P.kind.lead)
  // (in the size they are drawn in: one long line makes them all smaller)
  const height = (n: ENode) => { let z = P.space.size, e = extent(n, z); while (z > 11 && e.w > P.space.w) e = extent(n, --z); return e.up + e.down + z * 0.1 }
  const tall = () => height(make(shown)) > P.space.h
  // no room for all of them: the oldest line goes, but not one the next step uses (or one of the question's own, unless its card says them too)
  const shown = rows.map((_, k) => k), first = P.kind.hold ?? (S.question ? 0 : P.own), last = Math.max(0, P.lines.length - 1)
  const stay = P.kind.uses?.(P.lines, P.chose) ?? shown.slice(0, first), must = (k: number) => k >= last || stay.includes(k)
  const need = extent(make(shown.filter(must)), P.space.size)
  P.least = (need.up + need.down) / P.space.size
  P.held = first
  P.tall = height(make(shown))
  while (shown.some(k => !must(k)) && tall()) shown.splice(shown.findIndex(k => !must(k)), 1)
  // (on the smallest screen a wrong x is put back with only the line it is on above it)
  if (P.open && puts.length && shown.every(must) && !stay.includes(last) && tall()) shown.splice(shown.indexOf(last), 1)
  return make(shown)
}

/** The pieces with these ids (or whose ids start this way), and the room they take on the screen (`base`: the line they are written on). */
const piecesOf = (S: Scene, p: string | string[]) => Object.entries(S.eq.atoms).filter(([id, d]) => (typeof p === "string" ? id.startsWith(p) : p.includes(id)) && d.node.k === "a" && d.node.tick === undefined)
export function piecesBox(S: Scene, p: string | string[]): (Rect & { base: number }) | null {
  const ds = piecesOf(S, p).map(([, d]) => d)
  if (!ds.length) return null
  return { base: ds[0].y, x0: Math.min(...ds.map(d => d.x)), x1: Math.max(...ds.map(d => d.x + d.w)), y0: Math.min(...ds.map(d => d.y - d.base)), y1: Math.max(...ds.map(d => d.y - d.base + d.h)) }
}
/** The ids of the drawn pieces that start this way. */
export const drawnIds = (S: Scene, p: string) => piecesOf(S, p).map(([id]) => id)

// ── the student writes ───────────────────────────────────────────────────

/** A key, before it is typed. True when it is dealt with here. */
function keyed(S: Scene, key: string): boolean {
  const P = S.page!, inp = S.input!
  if (P.done || P.marking || P.asking) return true
  if (P.settle) {
    // a right line waits a moment with its tick; the student who types on goes straight to the next one
    if (key === "go" || P.settle.done) return true
    settle(S)
    return false
  }
  if (/^(go|left|right|up|down)$/.test(key)) return false
  if (P.slip) {
    // they have seen enough of a wrong x put back: straight to what to mend
    const slip = P.slip
    hush(S)
    speak(S, slip.say)
    mark(inp, slip)
  } else if (P.hinting) { hush(S); speak(S, "Go on, write your line.") }
  else if (P.lit.length || P.check) hush(S)
  const text = P.kind.snips?.[key]
  if (text) { putText(S, text); P.quiet = S.time; speak(S, FILL) }
  return !!text
}
const FILL = "Type each number, then press the arrow."
/** Text put in the student's line for them to finish: the cursor goes to `at`, or to the first letter that waits for a number. */
function putText(S: Scene, v: string, at?: number) {
  const inp = S.input!
  Object.assign(inp, { value: v, caret: at === undefined || at >= v.length ? undefined : at, sel: undefined, state: "idle", keep: false, fresh: false })
  nextGap(inp, 0)
}

/** Where a wrong line is mended: the cursor at the slip, or the part the next key takes the place of. */
function mark(inp: NumInput, slip: Slip) {
  const v = inp.value
  inp.caret = slip.caret === undefined || slip.caret >= v.length ? undefined : slip.caret
  inp.sel = slip.fresh === "line" ? [0, v.length] : slip.fresh
}

/** Enter: the line is read. */
function send(S: Scene, inp: NumInput) {
  const P = S.page!
  P.quiet = S.time
  if (!inp.value) {
    if (!P.hinting) { speak(S, P.mark ? "Write your next line, or hand it in." : "Write your next line first."); P.stuck = true }
    return
  }
  hush(S)
  // a fraction with nothing under its line, an empty power: the cursor goes to it
  if (toHole(inp)) { speak(S, "That line isn't finished yet."); return }
  // (x² is x² whichever key it was typed with, and is drawn in the same pieces)
  const v = raised(inp.value).replace(/^\+/, "")
  if (v !== inp.value) Object.assign(inp, { value: v, caret: undefined, sel: undefined })
  if (P.sent?.v === inp.value) { sendBack(S, inp); point(S, P.sent.slip); return }
  const J = P.kind.judge(inp.value, P.lines)
  if (J.k === "calm") speak(S, J.say)
  // nothing is said about a line of the check until it is handed in
  else if (P.mark) keep(S, inp, J.k === "right" ? J.v : inp.value)
  else if (J.k === "right") take(S, inp, J)
  else refuse(S, inp, J)
}

function take(S: Scene, inp: NumInput, J: Extract<Judged, { k: "right" }>) {
  const P = S.page!
  inp.value = J.v
  inp.caret = inp.sel = undefined
  inp.state = "right"
  P.ticks[P.lines.length] = S.time + 0.15
  P.settle = { v: J.v, done: J.done }
  speak(S, J.say)
  const why = P.kind.why
  if (why) after(S, 0.7, S2 => { P.asking = true; why(S2, J.v, v => { P.asking = false; P.settle = { v, done: J.done }; settle(S2) }) })
  else after(S, J.done ? 1.6 : 0.9, settle)
}

/** The line being written takes its place among the others. */
function push(S: Scene, v: string) {
  const P = S.page!, inp = S.input!
  P.turn++
  P.lines.push(v)
  Object.assign(inp, { value: "", caret: undefined, sel: undefined, state: "idle", keep: false, fresh: false, ...ends(S.page!) })
  P.misses = P.asked = 0
  P.chose = P.sent = null
  P.stuck = false
  P.begun = ""
  P.quiet = P.opened = S.time
  // (what a question lit on a picture was for this line)
  figLit(S, null)
  if (S.geo) geoLit(S)
}
/** The right line takes its place among the others, and the outline goes down to the next one. */
function settle(S: Scene) {
  const P = S.page!, { v, done } = P.settle!
  P.settle = null
  push(S, v)
  recOf(S, P.key)!.lines.push(v)
  P.kind.kept?.(S, P.lines)
  if (done) finish(S)
  else if (P.kind.wait) { P.open = false; S.input = null; show(S, ["board", "eq", ...S.keepUp ?? []]); eqSlow(S.eq, 0.55, 0.1, true); after(S, 0.6, P.kind.wait); if (P.guide) after(S, 1.8, together) }
  else { eqSlow(S.eq, 0.55, 0.1, true); if (P.guide) after(S, 1, together) }
}
/** A line of the check goes in as it is, with no word about it. */
function keep(S: Scene, inp: NumInput, v: string) {
  const P = S.page!
  P.ticks[P.lines.length] = null
  push(S, v)
  recOf(S, P.key)!.lines.push(v)
  if (S.voice) { S.voice = null; S.sayNow = "" }
  eqSlow(S.eq, 0.55, 0.1, true)
  inp.tries = 0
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
  P.sent = { v: inp.value, slip: J.slip }
  recOf(S, P.key)!.slips.push(noted(J.slip))
  if (J.show) { P.slip = J.slip; J.show(S, S2 => point(S2, J.slip)) }
  else point(S, J.slip)
}

const noted = (s: Slip): Rec["slips"][number] => ({ kind: s.kind, tex: s.tex ?? "", ...(s.what ? { what: s.what } : {}) })
const linked = (S: Scene, l: Link) => {
  const P = S.page!, n = P.lines.length
  return { from: l.from ? idsAt(S, l.from.k ?? n - 1, l.from.at) : [], to: l.to ? idsAt(S, n, l.to) : [], tip: l.to ? idsAt(S, n, l.to, l.sign) : [] }
}
/** What went wrong: said, its terms breathing, an arrow from where each came from to what it became. */
export function point(S: Scene, slip: Slip) {
  const P = S.page!, links = (slip.links ?? []).map(l => ({ ...linked(S, l), l }))
  P.slip = null
  speak(S, slip.say)
  if (S.input?.state === "wrong") mark(S.input, slip)
  P.lit = links.flatMap(l => [...l.from, ...l.to])
  // (a wrong sign is pointed at itself, not the whole of its term)
  P.arrows = links.filter(l => l.from.length && l.tip.length).map((l, i) => ({ from: l.from, to: l.tip, t0: S.time + 0.5 + i * 0.35, sign: !!l.l.sign && l.tip.length === 1 && /s$/.test(l.tip[0]) }))
}

/** A number as the student's line draws it: a minus stays in front of its fraction, never on top of it. */
export const asWritten = (u: string) => { const t = u.replace(/^\+/, ""); return t.startsWith("−") ? `-${algTex(t.slice(1))}` : algTex(t) }
/** The same small, so it fits in a line of working and in a phrase. */
export const inPhrase = (u: string) => asWritten(u).replace(/\\d?frac/g, "\\tfrac")

/** Put numbers into a line of the question for its letters: it is written again under the lines, they go in, and `then` runs once both sides are worked out. */
export function putIn(S: Scene, line: string, vals: Record<string, PutIn>, sides: Sides, then: (S: Scene, C: NonNullable<Page["check"]>) => void) {
  const P = S.page!
  const C: NonNullable<Page["check"]> = { line, vals, ...sides, ok: sides.signs ? sides.signs.every(s => s.ok) : Math.abs(sides.l - sides.r) < 1e-7, t0: S.time, put: 1.3, sums: null }
  P.check = C
  after(S, 3.2, S2 => { C.sums = S2.time; then(S2, C) })
}
/** A wrong answer goes back into the question: its two sides come out different. Then what may have happened. */
export function putBack(S: Scene, line: string, vals: Record<string, PutIn>, sides: { l: number; r: number }, then: (S: Scene) => void, words?: string) {
  const v = Object.values(vals).map(x => `$${x.tex}$`).join(" and ")
  speak(S, words ?? `Let's put ${v} back into the question.`)
  after(S, 0.8, S2 => putIn(S2, line, vals, sides, (S3, C) => {
    speak(S3, `The left is $${numTex(C.l)}$ but the right is $${numTex(C.r)}$.`)
    after(S3, 3.6, then)
  }))
}

/** Nothing is left to do: the answer is green, and it is checked, as a student can do in the exam. */
function finish(S: Scene) {
  const P = S.page!, R = recOf(S, P.key)!
  P.done = R.done = true
  P.open = false
  S.input = null
  // (a picture beside the lines stays where it is, and so does the room of the keypad)
  S.room = { ...S.room, keys: pictured(S), eq: S.room.col ? S.room.eq : 0 }
  show(S, ["board", "eq", ...S.keepUp ?? []])
  eqSlow(S.eq, 0.8, 0.2, true)
  const end = (S2: Scene) => { P.finished = true; P.quiet = S2.time }
  // the answer alone gets the same tick, and a word about the exam
  const working = (S2: Scene) => { if (P.kind.noWork ? !P.kind.noWork(R.lines) : R.lines.length > 1 || P.kind.model.length < 2) { end(S2); return } after(S2, 2.6, S3 => { speak(S3, "In the exam, write your working too."); after(S3, 1.4, end) }) }
  if (P.kind.prove && !P.mark) P.kind.prove(S, working)
  else after(S, 1.2, working)
}

// ── a hint ───────────────────────────────────────────────────────────────

/** Is a hint worth offering now? Never in the middle of a line, and never over something being shown. */
export function hintReady(S: Scene): boolean {
  const P = S.page, inp = S.input
  if (!P || P.done || P.settle || P.hinting || P.slip || P.marking || P.asking) return false
  if (P.kind.wait && !P.open) return S.time - P.quiet >= (P.late ? 40 : 14) && S.time >= P.from + 1
  if (!inp || !P.open) return false
  if (P.mark) return !inp.value && P.lines.length === P.own && S.time - Math.max(P.quiet, S.typedAt ?? -1) >= 45
  if (inp.value && inp.value !== P.begun && inp.state !== "wrong") return false
  if (P.stuck) return true
  if (P.misses >= 2 && S.time - inp.wrongAt > 2.6) return true
  return S.time - Math.max(P.quiet, S.typedAt ?? -1) >= 20
}

/** Tap a part of the last line: each has a dashed outline. */
export function askTap(S: Scene, text: string, taps: Page["taps"], got: Page["got"]) {
  const P = S.page!
  speak(S, text)
  P.taps = taps
  P.got = got
  S.boxes = taps.map((t, i) => ({ ids: t.ids, col: YELLOW, dashed: true, pulse: true, pad: 0.12, t0: S.time + i * 0.12 }))
}
/** No more tapping: what is said next is about something else. */
export const untap = (S: Scene) => { S.page!.taps = []; S.page!.got = null }
/** The part a hint's question is about, outlined; or a few parts, each on its own. */
export const ring = (S: Scene, ids: string[]) => rings(S, [ids])
export const rings = (S: Scene, parts: string[][]) => { S.boxes = parts.filter((ids, i) => ids.length && parts.findIndex(p => p.join() === ids.join()) === i).map((ids, i) => ({ ids, col: YELLOW, pad: 0.12, t0: S.time + i * 0.25 })) }

/** The parts of a line to ring: parts that touch share a ring. */
const ringed = (parts: Span[]) => [...parts].sort((a, b) => a[0] - b[0]).reduce<Span[][]>((all, p) => { const last = all[all.length - 1]; if (last && last[last.length - 1][1] >= p[0]) last.push(p); else all.push([p]); return all }, [])

/** The hint is over: the line is the student's again. What it drew stays while they write. */
export function handBack(S: Scene, end: string) {
  const P = S.page!, arrows = P.arrows, on = S.geo && { lit: S.geo.lit, trace: S.geo.trace }
  hush(S)
  if (S.geo && on) Object.assign(S.geo, on)
  for (const a of arrows) a.out = undefined
  P.quiet = S.time
  speak(S, S.input?.value ? "Now put your line right." : end)
}
/**
 * Pick one of a few. The right one's place among them changes, so it is never
 * simply the first. It is answered at once (`yes`, and what `then` draws),
 * and then `end` hands the line back to the student (or `next` goes on).
 */
export function askPick(S: Scene, text: string, right: string, wrong: { t: string; say: string }[], yes: string, end: string, then?: (S: Scene) => void, next?: (S: Scene) => void) {
  const P = S.page!, at = (P.lines.length - P.own + 1 + P.asked) % (wrong.length + 1)
  const all = wrong.map(w => w.t)
  all.splice(at, 0, right)
  speak(S, text)
  show(S, ["board", "eq", "chips", ...S.keepUp ?? []])
  choose(S, all, at, (S2, i, ok) => {
    P.quiet = S2.time
    if (!ok) { speak(S2, wrong[i < at ? i : i - 1].say); return }
    speak(S2, yes)
    then?.(S2)
    after(S2, 2, S3 => (next ? next(S3) : handBack(S3, end)))
  })
}
/** The teacher says something about a part of the line, and hands it back. */
export function tell(S: Scene, text: string, end = "Now write your line.", seconds = 4.2) {
  speak(S, text)
  after(S, seconds, S2 => handBack(S2, end))
}

/**
 * "Give me a hint": a smaller question, about the term that went wrong if a wrong line is waiting (it stays, to be put
 * right after it), else about the last line. A second one does a part of the line for the student.
 */
export function hint(S: Scene) {
  const P = S.page!, inp = S.input, was = P.sent && inp?.value === P.sent.v ? P.sent : null, R = recOf(S, P.key)!
  hush(S)
  // a question of the check that cannot be started: from here on it is done together
  if (P.mark) { P.mark = false; R.first = false }
  R.hints++
  P.asked++
  P.misses = 0
  P.stuck = false
  P.quiet = S.time
  if (P.kind.wait ? P.asked > 1 && P.kind.hint?.(S) : P.asked > 1 && ((was && rubOut(S, was)) || begin(S))) return
  // nothing smaller to ask: the line is started for them, or they are told to take it in smaller steps
  if (!askAbout(S) && (P.kind.wait || !begin(S))) tell(S, "Do one small thing to the last line.", "Now write your line.", 2.6)
}
/** A smaller question about the last line, if there is one. */
function askAbout(S: Scene): boolean {
  const P = S.page!
  P.hinting = true
  if (P.kind.hint?.(S)) return true
  const h = P.kind.hintOf?.(P.lines, wrongNow(S)?.v ?? null)
  if (h) runHint(S, h, h.on)
  else P.hinting = false
  return !!h
}
/** A question done together: a line has opened, and the student is asked about it before they write it (not if they are writing already). */
function together(S: Scene) {
  const P = S.page!
  if (P.done || P.hinting || P.asking || (P.kind.wait ? P.open : !S.input) || S.input?.value) return
  P.asked = 1
  askAbout(S)
}
/** Asks a hint that is written down as data (openkind.ts): its places are in line k, the last one if it is left out. */
export function runHint(S: Scene, h: Hint, k = S.page!.lines.length - 1) {
  const P = S.page!, at = (s: Span) => idsAt(S, k, s), end = h.end ?? "Now write your line."
  const draw = (S2: Scene) => { if (h.arrows) P.arrows = h.arrows.map((a, i) => ({ from: at(a.from), to: at(a.to), t0: S2.time + 0.2 + i * 0.5, under: true })) }
  const more = h.k !== "tell" && h.next ? (S2: Scene) => { S2.choice = null; S2.boxes = []; P.arrows = []; runHint(S2, h.next!, k) } : undefined
  // (what it leaves in the line is the student's to finish)
  const start = h.start
  const begun = start ? (S2: Scene) => { handBack(S2, end); if (!S2.input?.value) { putText(S2, start); P.begun = start } } : undefined
  if (h.k === "tell") { if (h.ring) rings(S, ringed(h.ring).map(g => g.flatMap(at))); draw(S); if (begun) { speak(S, h.say); after(S, 3.2, begun) } else tell(S, h.say, end); return }
  if (h.k === "pick") { h.show?.(S); if (h.ring) rings(S, ringed(h.ring).map(g => g.flatMap(at))); askPick(S, h.say, h.right, h.wrong, h.yes, end, draw, more ?? begun); return }
  askTap(S, h.say, h.taps.map((t, i) => ({ key: String(i), ids: at(t.at) })), (S2, key) => {
    const t = h.taps[Number(key)], on = t.next ? (S3: Scene) => { S3.choice = null; S3.boxes = []; P.arrows = []; runHint(S3, t.next!, k) } : more
    if (t.say !== null) { speak(S2, t.say); return }
    untap(S2)
    ring(S2, at(t.at))
    speak(S2, h.yes)
    draw(S2)
    after(S2, on ? 1.1 : 2, S3 => (on ?? begun ?? (S4 => handBack(S4, end)))(S3))
  })
}
/** The wrong line that is still on the page as it was sent, if there is one. */
export const wrongNow = (S: Scene) => { const P = S.page!; return P.sent && S.input?.value === P.sent.v ? P.sent : null }

/** The part of a wrong line that went wrong, rubbed out: the rest of the student's line stays, and the cursor is where that part was. */
function rubOut(S: Scene, was: NonNullable<Page["sent"]>): boolean {
  const P = S.page!, inp = S.input!, bad = [...new Map((was.slip.links ?? []).flatMap(l => (l.to ? [[l.to.join(), l.to] as const] : []))).values()].sort((a, b) => b[0] - a[0])
  if (!bad.length) return false
  cutLine(inp, bad)
  P.begun = inp.value
  speak(S, "I've rubbed out the wrong part. Write it again.")
  return true
}
/** The next line, started for the student: what does not change is written, and the cursor is where their part goes. */
function begin(S: Scene): boolean {
  const P = S.page!, b: Begun | null = P.kind.begin(P.lines, P.chose)
  if (!b || !b.v) return false
  putText(S, b.v, b.at)
  P.begun = b.v
  speak(S, S.input!.sel ? FILL : "I've started the line for you. Now finish it.")
  return true
}

// ── marking the check ────────────────────────────────────────────────────

/** Can the working be handed in? Something is written, and nothing is being marked. */
export const markReady = (S: Scene): boolean => { const P = S.page; return !!P && P.mark && !P.marking && !P.done && P.open && (P.lines.length > P.own || !!S.input?.value) }

/** The student hands their working in: each line is marked in turn, and the first one that is wrong is put right together. */
export function handIn(S: Scene) {
  const P = S.page!, inp = S.input!, R = recOf(S, P.key)!
  if (inp.value) {
    send(S, inp)
    // (a line that cannot be read yet is the student's to finish first)
    if (inp.value) return
  }
  hush(S)
  P.marking = true
  show(S, ["board", "eq", ...S.keepUp ?? []])
  speak(S, "Let's mark it.")
  const next = (k: number, done: boolean) => (S2: Scene) => {
    if (k >= P.lines.length) {
      P.marking = false
      if (done) { R.first ??= true; S.flashGood = 1; S.touched = "eq"; finish(S2); speak(S2, P.lines.length > P.own + 1 ? "Every line is right." : "Right."); return }
      show(S2, ["board", "eq", "keypad", ...S2.keepUp ?? []])
      speak(S2, "All right so far. It isn't finished yet.")
      return
    }
    const J = P.kind.judge(P.lines[k], P.lines.slice(0, k))
    if (J.k !== "wrong") { P.ticks[k] = S2.time; P.kind.kept?.(S2, P.lines.slice(0, k + 1)); after(S2, 0.75, next(k + 1, J.k === "right" && J.done)); return }
    // the first wrong line comes back to be mended, and what was built on it goes
    R.first = false
    P.marking = P.mark = false
    const v = P.lines[k]
    P.lines = P.lines.slice(0, k)
    P.ticks = P.ticks.slice(0, k)
    R.lines = P.lines.slice(P.own)
    Object.assign(inp, { value: v, caret: undefined, sel: undefined })
    eqSlow(S2.eq, 0.6, 0.1, true)
    show(S2, ["board", "eq", "keypad", ...S2.keepUp ?? []])
    speak(S2, k > P.own ? "It's right down to here. Look at this line." : "Look at this line.")
    sendBack(S2, inp)
    P.misses = 1
    P.sent = { v, slip: J.slip }
    R.slips.push(noted(J.slip))
    after(S2, 2.2, S3 => { if (J.show) { P.slip = J.slip; J.show(S3, S4 => point(S4, J.slip)) } else point(S3, J.slip) })
  }
  after(S, 1.1, next(P.own, false))
}

/** A tap on the page: a part a hint asks for, or the empty right side of a line whose = is not there yet. */
function tapped(S: Scene, p: Vec): boolean {
  const P = S.page!, inp = S.input
  if (P.taps.length) {
    const pad = S.touch ? 18 : 10
    let best: string | null = null, near = Infinity
    for (const t of P.taps) {
      const b = piecesBox(S, t.ids)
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
  if (lineAs(P, P.lines.length).K.lead || !(P.kind.rels ?? "=").includes("=")) return false
  const f = S.eq.atoms.box, e = S.eq.atoms[`o${P.lines.length}=`]
  if (!f || !e || !inp?.value || relAt(inp.value) >= 0 || inp.state !== "idle") return false
  if (p[0] < e.x - 6 || p[0] > f.x + f.w || p[1] < f.y - f.base || p[1] > f.y - f.base + f.h) return false
  S.typedAt = S.time
  typeKey(S, "=")
  return true
}

/** Which signs the next line may have in it. */
const ends = (P: Page) => { const { K } = lineAs(P, P.lines.length); return { lead: K.lead, rels: K.lead ? "" : K.rels ?? "=" } }

// ── opening a page ───────────────────────────────────────────────────────

/**
 * A question on the open board. Its line is written (after the student has
 * had time to read the card, if it has one), then a line opens under it. A
 * student who comes back to it finds the lines they wrote.
 */
export function openPage(S: Scene, o: { key: string; kind: Kind; card?: boolean; /** said as the line opens (else what is said already stays up) */ ask?: string; /** a question of the check: marked when it is handed in */ mark?: boolean; /** done together, one question about each line */ guide?: boolean; late?: boolean }) {
  const R: Rec = recOf(S, o.key) ?? { lines: [], slips: [], hints: 0, done: false }, K = o.kind
  S.saved[SAVED + o.key] = R
  const mine = R.lines.length, marked = o.mark && R.first === undefined
  const from = S.time + (mine ? 0.3 : o.card ? 1.5 : 1)
  const P: Page = {
    key: o.key, kind: K, lines: [...K.first, ...R.lines], own: K.first.length, ticks: [...K.first.map(() => null), ...R.lines.map(() => (marked ? null : -9))], from, open: false, opened: 0, settle: null, slip: null, check: null, lit: [], arrows: [],
    taps: [], got: null, onTap: tapped, space: { h: Infinity, size: 28, w: S.w - 40 }, least: 0, held: 0, tall: 0, longest: K.longest, rows: K.rows ?? 3,
    turn: 0, sent: null, misses: 0, asked: 0, hinting: false, chose: null, stuck: false, begun: "", quiet: S.time, done: R.done, finished: false, guide: !!o.guide, late: o.late, mark: !!marked, marking: false,
  }
  S.page = P
  S.eqFn = pageNode
  // (on a wide screen the keypad has one place, whatever came before: on the right, clear of the lines)
  // (and beside a graph they have the column over it, so the plane keeps the whole height)
  const beside = pictured(S) && (!!S.room.col || (!!S.graph && S.graph.vis.t > 0.5))
  S.room = { keys: true, eq: S.room.col && beside ? S.room.eq : 0, keyRows: Math.max(3, K.keys.length), side: true, ...(beside ? { col: true } : {}) }
  show(S, ["board", "eq", ...S.keepUp ?? []])
  if (mine && !marked) K.kept?.(S, P.lines)
  if (R.done) {
    // looking back at one that is finished
    S.room = { ...S.room, keys: pictured(S) }
    speak(S, "This is your working.")
    after(S, 0.9, () => { P.finished = true })
    return
  }
  after(S, from - S.time + 1.1, S2 => {
    if (K.wait) { P.quiet = S2.time; K.wait(S2) } else openLine(S2)
    if (mine) speak(S2, "Carry on from your last line.")
    else if (o.ask) speak(S2, o.ask)
    if (o.guide) after(S2, mine ? 1.6 : o.ask ? 2.6 : 1.2, together)
  })
}
/** The next line opens for the student to write (`text`: started for them). */
export function openLine(S: Scene, text = "") {
  const P = S.page!, K = P.kind
  P.open = true
  P.quiet = P.opened = S.time
  startInput(S, { kind: "alg", line: true, ...ends(P), two: K.two, vars: K.vars, algOps: K.ops, gaps: K.gaps, under: underOf([...K.first, ...K.model]), answer: 0, onGo: send, onKey: keyed, tell: speak })
  if (text) { putText(S, text); P.begun = text }
  show(S, ["board", "eq", "keypad", ...S.keepUp ?? []])
}
