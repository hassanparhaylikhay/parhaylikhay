/**
 * "Describe fully the single transformation" (Unit 7): the student says what
 * happened, a part at a time, and the board does exactly what they say.
 *
 * First the kind of transformation, then what that kind needs: a vector for a
 * translation, the mirror line for a reflection, the angle, the direction and
 * the centre for a rotation, the scale factor and the centre for an
 * enlargement. A part that is wrong is acted out with the tracing paper (or
 * the light), so the student sees it land in the wrong place; the parts that
 * are right stay written down.
 */

import { atom, frac, op, row, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type NumInput, type Scene, BLUE, CHALK, GREEN, PINK, YELLOW, choose, later, say, show, startInput } from "./scene"
import { type Beat, boxNode, look } from "./kit"
import { nm } from "./coord-kit"
import { speak } from "./openboard"
import { type Line2, type Motion, type MPin, type MovesSpec, allGo, also, axisOf, drop, factorTex, goBack, goes, heart, landed, moves, perform, putAway, samePlace } from "./moves"
import { type Board, colV, fits, rest, vecBoxes, vecNode } from "./moves-kit"

/** Put another tool, pin or mirror on the plane, keeping the shapes and everything else. */
export function retool(S: Scene, o: Pick<MovesSpec, "tool" | "pin" | "mirror">) {
  const M = S.moves
  if (M) moves(S, { shapes: M.shapes, arrows: M.arrows, arcs: M.arcs, rays: M.rays, ties: M.ties, tags: M.tags, tap: M.tap ?? undefined, tapWant: M.tapWant, onTap: M.onTap, ...o })
}
/** The paper is laid on a shape and does this by itself, slowly; then what comes next. */
export function act(S: Scene, m: Motion, pts: Vec[], then?: (S: Scene) => void, o: { dur?: number; trail?: boolean | number; tell?: boolean; wait?: number; mirrorName?: string; /** the mirror that is on the board stays there while it slides or turns */ keep?: boolean; /** what holds the paper */ kind?: MPin["kind"]; way?: boolean; hand?: number } = {}) {
  const was = S.moves?.mirror, k = m.k === "flip" ? "fold" : m.k
  retool(S, {
    tool: { k, pts, open: false, c: m.k === "turn" || m.k === "grow" ? m.c : undefined, m: m.k === "flip" ? m.m : undefined, v: [0, 0], n: k === "grow" ? 1 : 0, trail: o.trail ?? (k === "turn" || k === "slide"), tell: o.tell, way: o.way, hand: o.hand, at: 0, lo: k === "grow" ? -6 : -360, hi: k === "grow" ? 6 : 360 },
    pin: m.k === "turn" || m.k === "grow" ? { at: m.c, kind: m.k === "grow" ? "lamp" : o.kind ?? "pin", wait: 0, clock: S.moves?.pin?.clock && { r: S.moves.pin.clock.r } } : undefined,
    mirror: m.k === "flip" ? { m: m.m, wait: 0, ...(was && mirrorTex(was.m) === mirrorTex(m.m) ? { dash: was.dash, col: was.col } : {}), name: o.mirrorName ?? (S.moves?.mirror && mirrorTex(S.moves.mirror.m) === mirrorTex(m.m) ? S.moves.mirror.name : undefined) } : o.keep && was ? { m: was.m, name: was.name, col: was.col, dash: was.dash, glow: was.glow } : undefined,
  })
  perform(S, m.k === "slide" ? { v: m.v } : { n: m.k === "turn" ? m.deg : m.k === "grow" ? m.f : 1 }, o.dur ?? (k === "fold" ? 2.2 : 1.9), then, o.wait ?? 0.7)
}

export type Kind4 = "slide" | "flip" | "turn" | "grow"
export const KIND: Record<Kind4, string> = { slide: "Translation", flip: "Reflection", turn: "Rotation", grow: "Enlargement" }
/** What tells the student it is not that kind: first what it really is, then what they said. `a`, `b`: the two shapes' letters. */
export const notKind = (is: Kind4, said: Kind4, a: string, b: string): string => {
  if (is === "grow") return `$${b}$ is not the same size as $${a}$. Only one of these can change the size.`
  if (said === "grow") return `$${b}$ is the same size as $${a}$. An enlargement would change the size.`
  if (is === "slide") return said === "flip" ? `$${b}$ faces the same way as $${a}$. A reflection would flip it over.` : `$${b}$ is the same way up as $${a}$. A rotation would turn it.`
  if (is === "flip") return said === "slide" ? `$${b}$ faces the other way. Sliding can't do that.` : `You can turn $${a}$ any way you like and it won't fit on $${b}$. What else can you do with the paper?`
  return said === "slide" ? `$${b}$ points a different way. Sliding never turns a shape.` : `$${a}$ fits on $${b}$ without flipping the paper over. Try turning it.`
}
/** 90° clockwise, 90° anticlockwise, 180°. */
export const degTex = (deg: number) => (Math.abs(deg) === 180 ? "180^{\\circ}" : `${Math.abs(deg)}^{\\circ}\\text{ ${deg < 0 ? "clockwise" : "anticlockwise"}}`)
export const degSay = (deg: number) => (Math.abs(deg) === 180 ? "$180^{\\circ}$" : `$${Math.abs(deg)}^{\\circ}$ ${deg < 0 ? "clockwise" : "anticlockwise"}`)
/** The mirror's equation, for the lines the exam uses. */
export function mirrorTex(m: Line2): string {
  const { a, u } = axisOf(m)
  if (Math.abs(u[0]) < 1e-9) return `x = ${nm(a[0])}`
  if (Math.abs(u[1]) < 1e-9) return `y = ${nm(a[1])}`
  const g = u[1] / u[0], c = a[1] - g * a[0]
  return `y = ${g < 0 ? "-" : ""}x${c ? (c < 0 ? ` - ${nm(-c)}` : ` + ${nm(c)}`) : ""}`
}
export const upright = (x: number): Line2 => [[x, 0], [x, 1]]
export const level = (y: number): Line2 => [[0, y], [1, y]]
export const DIAG: Line2 = [[0, 0], [1, 1]], ANTI: Line2 = [[0, 0], [1, -1]]
/** The whole description in words, as a phrase. */
export const inWords = (m: Motion): string => (m.k === "slide" ? `Translation by $${colV(m.v[0], m.v[1])}$` : m.k === "flip" ? `Reflection in the line $${mirrorTex(m.m)}$` : m.k === "turn" ? `Rotation, ${degSay(m.deg)}, centre $(${nm(m.c[0])}, ${nm(m.c[1])})$` : `Enlargement, scale factor $${factorTex(m.f)}$, centre $(${nm(m.c[0])}, ${nm(m.c[1])})$`)

const under = (id: string, a: ENode, b: ENode) => frac(id, a, b, "rgba(0,0,0,0)", true)
/** The description as it is being written, a line for each part. */
export const written = (parts: ENode[]): ENode => parts.slice(1).reduce((top, p, i) => under(`dw${i}`, top, p), parts[0])
export const word = (id: string, t: string, col = CHALK) => atom(id, `\\text{${t}}`, { col })

type Stage = "kind" | "vector" | "side" | "number" | "angle" | "centre" | "factor" | "done"
type Pose = { m: Motion; from: Vec[]; to: Vec[] }
/** The corner of the image that each corner goes to is known, so each hint can point at both. */
const pairs = (P: Pose) => P.from.map((p): [Vec, Vec] => [p, goes(P.m, p)])

export function describe(id: string, text: string, board: Board, o: {
  from: Vec[]
  m: Motion
  /** the two shapes' letters */
  a?: string; b?: string
  kinds?: Kind4[]
  /** the kind has been named already (the question gives it) */
  known?: boolean
  then?: (S: Scene) => void
  wait?: number
  /** said at the end, in place of the usual words */
  end?: string
}): Beat {
  const to = allGo(o.m, o.from), P: Pose = { m: o.m, from: o.from, to }, a = o.a ?? "A", b = o.b ?? "B", kinds = o.kinds ?? (["slide", "flip", "turn", "grow"] as Kind4[]), is = o.m.k
  let at: Stage = "kind", hinted = 0, since = 0, slips = 0, quiet = false
  /** The next part's question (the beat's own words ask the first one, when the kind is known). */
  const tell = (S: Scene, t: string) => { if (quiet) { quiet = false; return } speak(S, t) }
  const parts: ENode[] = []
  const line = (S: Scene, live?: (S: Scene) => ENode) => { if (S.w < 760 && at !== "centre" && at !== "done" && (parts.length || live)) S.room.aside = 112; S.eqFn = S2 => written([...parts, ...(live ? [live(S2)] : [])]) }
  const slip = (S: Scene, t: string) => { slips++; since = S.time; S.got.add("slipped"); say(S, t, "wrong", 5) }
  const good = (S: Scene) => { S.note = null; S.flashGood = 0.7; S.touched = "graph"; slips = 0; hinted = 0; since = S.time; drop(S, "h*"); for (const s of S.moves?.shapes ?? []) { s.ring = undefined; s.edges = undefined } }
  const away = (S: Scene, secs = 1.9, keep = false) => later(S, secs, S2 => { if (at === "done") return; goBack(S2, 0.8, S3 => { if (at !== "done" && !keep) putAway(S3, "tool", "pin", "mirror") }) })
  const chips = (S: Scene) => { S.input = null; show(S, ["board", ...(S.eqFn ? (["eq"] as const) : []), "chips"]) }
  const pad = (S: Scene) => { S.choice = null; look(S, ["eq", "keypad"]) }
  const only = (S: Scene) => { S.choice = null; S.input = null; show(S, ["board", "eq"]) }

  const finish = (S: Scene) => {
    at = "done"
    S.choice = null; S.input = null
    rest(S)
    drop(S, "t*", "h*")
    // (on a phone the plane is as wide as it can be for what it shows now, with the words under it)
    if (S.w < 760) S.room = { keys: false, eq: parts.length > 2 ? 3.6 : 2.6 }
    line(S)
    show(S, ["board", "eq"])
    speak(S, `Let's see if that takes $${a}$ to $${b}$.`)
    act(S, o.m, o.from, S2 => {
      fits(S2, landed(S2))
      later(S2, 0.7, S3 => { putAway(S3, "tool"); speak(S3, o.end ?? END[is]); S3.got.add("described"); o.then?.(S3) })
    }, { mirrorName: o.m.k === "flip" ? mirrorTex(o.m.m) : undefined })
  }
  const END: Record<Kind4, string> = {
    slide: "It lands on it exactly. The word and the vector are all you need.",
    flip: "It lands on it exactly. The word and the mirror line are all you need.",
    turn: "It lands on it exactly. A rotation needs its angle, its direction and its centre.",
    grow: "It lands on it exactly. An enlargement needs its scale factor and its centre.",
  }
  const askKind = (S: Scene) => {
    at = "kind"
    choose(S, kinds.map(k => KIND[k]), kinds.indexOf(is), (S2, k, ok) => {
      if (!ok) {
        const said = kinds[k]
        slip(S2, notKind(is, said, a, b))
        // the paper tries it: it is slid over, turned or folded as they said, and it doesn't fit
        const h = heart(o.from), g = heart(to), v: Vec = [Math.round(g[0] - h[0]), Math.round(g[1] - h[1])]
        if (said === "slide" && is !== "grow") { act(S2, { k: "slide", v }, o.from, undefined, { trail: false }); away(S2, 4.4) }
        return
      }
      good(S2)
      parts.push(word("d0", KIND[is]))
      later(S2, 0.5, next)
    })
    line(S)
    if (!parts.length) S.eqFn = null
    chips(S)
  }
  const next = (S: Scene) => (is === "slide" ? askVector(S) : is === "flip" ? askSide(S) : is === "turn" ? askAngle(S) : askFactor(S))

  // ── a translation ──
  const askVector = (S: Scene) => {
    const v = (o.m as Extract<Motion, { k: "slide" }>).v, box = (i: NumInput, k: number) => Number(i.boxes[k].replace(/−/g, "-"))
    at = "vector"
    tell(S, `Now write the vector that takes $${a}$ to $${b}$.`)
    startInput(S, {
      kind: "multi", shape: "split", boxes: ["", ""], boxNeg: [true, true], answer: v[0], typed: `${nm(v[0])}\n${nm(v[1])}`,
      check: (_S, i) => {
        const [x, y] = [box(i, 0), box(i, 1)], ok = [...(x === v[0] ? [0] : []), ...(y === v[1] ? [1] : [])]
        if (ok.length === 2) return { v: "right" }
        if (x === v[1] && y === v[0]) return { v: "wrong", say: "The numbers are the wrong way round. How far across goes on the top." }
        if (x === -v[0] && y === -v[1]) return { v: "wrong", say: `That takes $${b}$ to $${a}$. We start from $${a}$.` }
        if (Math.abs(x) === Math.abs(v[0]) && Math.abs(y) === Math.abs(v[1])) return { v: "wrong", ok, say: "The numbers are right. Check the signs. Left and down are negative." }
        return { v: "wrong", ok, say: ok.length ? (ok[0] ? "The bottom number is right. Count the other one again." : "The top number is right. Count the other one again.") : `Count from a corner of $${a}$ to the same corner of $${b}$.` }
      },
      onWrong: S2 => { slips++; since = S2.time; S2.got.add("slipped"); const i = S2.input!, w: Vec = [box(i, 0), box(i, 1)]; if (w.every(Number.isFinite) && Math.abs(w[0]) < 14 && Math.abs(w[1]) < 14) { act(S2, { k: "slide", v: w }, o.from, undefined, { dur: 1.5 }); away(S2, 4) } },
      onRight: S2 => { good(S2); later(S2, 0.8, S3 => { parts.push(row([word("d1", "vector"), vecNode("dv", v[0], v[1])])); finish(S3) }) },
    })
    line(S, S2 => row([word("d1", "vector"), vecBoxes(S2)]))
    pad(S)
  }

  // ── a reflection ──
  const askSide = (S: Scene) => {
    const m = (o.m as Extract<Motion, { k: "flip" }>).m, { a: p, u } = axisOf(m), kind = Math.abs(u[0]) < 1e-9 ? 0 : Math.abs(u[1]) < 1e-9 ? 1 : u[1] / u[0] > 0 ? 2 : 3
    at = "side"
    tell(S, "Now the mirror line. Which of these does its equation look like?")
    const mid = goes({ k: "slide", v: [(to[0][0] - o.from[0][0]) / 2, (to[0][1] - o.from[0][1]) / 2] }, o.from[0])
    choose(S, ["$x = $ a number", "$y = $ a number", "$y = x$", "$y = -x$"], kind, (S2, k, ok) => {
      if (!ok) {
        const wrong: Line2 = k === 0 ? upright(Math.round(mid[0])) : k === 1 ? level(Math.round(mid[1])) : k === 2 ? DIAG : ANTI
        slip(S2, k === 0 ? "A line $x = $ a number goes straight up. Folded along a line like that, it doesn't land on it." : k === 1 ? "A line $y = $ a number goes straight across. Folded along a line like that, it doesn't land on it." : k === 2 ? "Folded along $y = x$, it lands here." : "Folded along $y = -x$, it lands here.")
        act(S2, { k: "flip", m: wrong }, o.from, undefined, { mirrorName: k > 1 ? mirrorTex(wrong) : undefined })
        away(S2, 5)
        return
      }
      good(S2)
      if (kind > 1) { parts.push(row([word("d1", "in the line"), atom("dm", mirrorTex(m))])); later(S2, 0.5, finish); return }
      later(S2, 0.5, S3 => askNumber(S3, kind === 0 ? "x" : "y", kind === 0 ? p[0] : p[1]))
    })
    line(S)
    chips(S)
  }
  const askNumber = (S: Scene, l: "x" | "y", v: number) => {
    at = "number"
    speak(S, l === "x" ? "It goes straight up. Which number on the $x$-axis does it go through?" : "It goes straight across. Which number on the $y$-axis does it go through?")
    startInput(S, {
      answer: v, typed: nm(v).replace("-", "−"), neg: true, dec: true, calc: true,
      onWrong: (S2, as) => { slips++; since = S2.time; S2.got.add("slipped"); const w = Number(as.replace(/−/g, "-")); if (Number.isFinite(w) && Math.abs(w) < 9) { act(S2, { k: "flip", m: l === "x" ? upright(w) : level(w) }, o.from, undefined, { mirrorName: `${l} = ${nm(w)}` }); away(S2, 5) } },
      other: "Fold along that line and it lands here. The mirror is halfway between the two shapes.",
      onRight: S2 => { good(S2); later(S2, 0.8, S3 => { parts.push(row([word("d1", "in the line"), atom("dm", `${l} = ${nm(v)}`)])); finish(S3) }) },
    })
    line(S, S2 => row([word("d1", "in the line"), atom("dl", l), op("de", "="), boxNode(S2)]))
    pad(S)
  }

  // ── a rotation ──
  const askAngle = (S: Scene) => {
    const deg = (o.m as Extract<Motion, { k: "turn" }>).deg, all = [-90, 90, 180], h = heart(o.from), c0: Vec = [Math.round(h[0]), Math.round(h[1])]
    at = "angle"
    tell(S, "How far has it turned, and which way?")
    choose(S, all.map(degSay), all.findIndex(d => d === deg || (d === 180 && Math.abs(deg) === 180)), (S2, k, ok) => {
      if (!ok) { slip(S2, `Turned ${degSay(all[k])}, $${a}$ points this way. Look at which way $${b}$ points.`); act(S2, { k: "turn", c: c0, deg: all[k] }, o.from, undefined, { trail: false }); away(S2, 4.6); return }
      good(S2)
      parts.push(atom("d1", degTex(deg)))
      later(S2, 0.5, S3 => askCentre(S3))
    })
    line(S)
    chips(S)
  }

  // ── an enlargement ──
  const askFactor = (S: Scene) => {
    const f = (o.m as Extract<Motion, { k: "grow" }>).f
    at = "factor"
    tell(S, "What is the scale factor?")
    startInput(S, {
      answer: f, typed: Math.abs(f % 1) > 1e-9 ? factorTex(f).replace(/-?\\tfrac\{(\d+)\}\{(\d+)\}/, (_t, n, d) => `${f < 0 ? "−" : ""}${n}÷${d}`) : nm(f).replace("-", "−"), neg: true, dec: true, calc: true,
      slips: [
        ...(Math.abs(f) !== 1 ? [{ v: String(1 / f), say: `That takes $${b}$ to $${a}$. We start from $${a}$.` }] : []),
        { v: String(-f), say: f < 0 ? `$${b}$ is upside down, on the other side of the centre. So the scale factor is negative.` : `$${b}$ is the same way up as $${a}$, so the scale factor is positive.` },
        ...(Math.abs(f) !== 1 ? [{ v: String(f * f), say: "That is how many times the area it is. Compare two sides." }] : []),
      ],
      other: `Divide a side of $${b}$ by the same side of $${a}$.`,
      onWrong: S2 => { slips++; since = S2.time; S2.got.add("slipped") },
      onRight: S2 => { good(S2); later(S2, 0.8, S3 => { parts.push(row([word("d1", "scale factor"), atom("df", factorTex(f))])); askCentre(S3) }) },
    })
    line(S, S2 => row([word("d1", "scale factor"), boxNode(S2)]))
    pad(S)
  }

  // ── the centre of a rotation or an enlargement ──
  const askCentre = (S: Scene) => {
    const m = o.m as Extract<Motion, { k: "turn" | "grow" }>
    at = "centre"
    speak(S, `Now tap the centre of the ${is === "turn" ? "rotation" : "enlargement"}.`)
    only(S)
    // (on a phone the plane is as big as it can be: its squares are tapped)
    if (S.w < 760) S.room = { keys: false, eq: 2.4 }
    line(S, () => row([word("d2", "centre"), atom("dc", "(\\;\\;,\\;\\;)", { pulse: true })]))
    const G = S.graph!
    G.tap = "grid"; G.snap = [1, 1]; G.want = [`${m.c[0]},${m.c[1]}`]
    let busy = false
    S.onGraph = (S2, h) => {
      if (busy || at !== "centre" || h.x === undefined || h.y === undefined) return
      const c: Vec = [h.x, h.y], own = { ...m, c }
      if (c[0] === m.c[0] && c[1] === m.c[1]) { good(S2); S2.graph!.tap = null; parts.push(row([word("d2", "centre"), atom("dc", `(${nm(c[0])}, ${nm(c[1])})`)])); line(S2); finish(S2); return }
      busy = true
      slip(S2, is === "turn" ? `Turned about $(${nm(c[0])}, ${nm(c[1])})$, it lands in the wrong place.` : `From $(${nm(c[0])}, ${nm(c[1])})$, it lands in the wrong place.`)
      act(S2, own, o.from, undefined, { dur: 1.7 })
      later(S2, 4.2, S3 => goBack(S3, 0.7, S4 => { putAway(S4, "tool", "pin"); busy = false }))
    }
  }

  // ── hints ──
  const hint = (S: Scene) => {
    const n = hinted++, [p, q] = pairs(P)[0], M = S.moves!, A = M.shapes.find(s => samePlace(s.pts, o.from)), B = M.shapes.find(s => samePlace(s.pts, to))
    since = S.time
    S.got.add("slipped")
    const ring = () => { if (A) { A.ring = [A.pts.findIndex(x => x[0] === p[0] && x[1] === p[1])]; A.ringCol = YELLOW } if (B) { B.ring = [B.pts.findIndex(x => Math.abs(x[0] - q[0]) < 1e-6 && Math.abs(x[1] - q[1]) < 1e-6)]; B.ringCol = YELLOW } }
    const ties = () => also(S, { ties: pairs(P).map(([x, y], i) => ({ id: `ht${i}`, a: x, b: y, marks: is === "flip", at: i * 0.5 })) })
    const says = (t: string) => say(S, t, "calm", 8)
    if (at === "kind") { if (!n) says(`Compare $${a}$ and $${b}$. Are they the same size? Is $${b}$ turned, or flipped over, or only moved?`); else says(is === "grow" ? "Only an enlargement changes the size." : is === "slide" ? "It faces the same way and it is the same size. So it only moved." : is === "flip" ? "It faces the other way, like a picture in a mirror." : "It is the same shape, turned round."); return }
    if (at === "vector") { ring(); if (!n) says("These two are the same corner. Count from one to the other."); else { also(S, { arrows: [{ id: "hx", a: p, b: [q[0], p[1]], col: BLUE }, { id: "hy", a: [q[0], p[1]], b: q, col: PINK, at: 1.1 }] }); says("Count the blue squares across, then the pink squares up or down.") } return }
    if (at === "side" || at === "number") { if (!n) { ring(); says("These two are the same corner. The mirror goes through the point halfway between them.") } else { ties(); says("Each line goes from a corner to its image. The mirror crosses every one of them in the middle.") } return }
    if (at === "angle") { const side = (s: typeof A, x: Vec, y: Vec) => { if (!s) return; const i = s.pts.findIndex(z => Math.abs(z[0] - x[0]) < 1e-6 && Math.abs(z[1] - x[1]) < 1e-6), nx = s.pts[(i + 1) % s.pts.length]; s.edges = [Math.abs(nx[0] - y[0]) < 1e-6 && Math.abs(nx[1] - y[1]) < 1e-6 ? i : (i + s.pts.length - 1) % s.pts.length] }; side(A, o.from[0], o.from[1]); side(B, to[0], to[1]); says("These two are the same side. Which way did it turn, and how far?"); return }
    if (at === "factor") { const i = 0; if (A) A.edges = [i]; if (B) B.edges = [B.pts.findIndex(z => Math.abs(z[0] - goes(o.m, A?.pts[0] ?? p)[0]) < 1e-6 && Math.abs(z[1] - goes(o.m, A?.pts[0] ?? p)[1]) < 1e-6)]; says("These two are the same side. How many times as long is the second one?"); return }
    if (at === "centre") {
      if (is === "grow") { const m = o.m as Extract<Motion, { k: "grow" }>; also(S, { rays: o.from.slice(0, 2).map((x, i) => ({ id: `hr${i}`, c: goes(o.m, x), thru: x, to: rayTo(goes(o.m, x), x, m.c), at: i * 0.7 })) }); says("Draw a line through each corner and its image. They all meet at the centre."); return }
      if (Math.abs((o.m as Extract<Motion, { k: "turn" }>).deg) === 180) { ties(); says("After $180^{\\circ}$, the centre is halfway between each corner and its image."); return }
      ring()
      says(n ? "Try a point that is the same distance from both corners." : "Use the paper. Put the pencil on a point, turn, and see where it lands. The centre stays the same distance from a corner and its image.")
    }
  }
  void GREEN
  return {
    id, say: text,
    enter: S => {
      parts.length = 0; at = "kind"; hinted = 0; slips = 0; since = S.time
      S.eqFn = null
      board(S)
      quiet = !!o.known
      if (o.known) { parts.push(word("d0", KIND[is])); next(S) } else askKind(S)
      if (!S.eqFn) look(S, ["chips"])
    },
    done: S => S.got.has("described"),
    advanceAfter: o.wait ?? 4600,
    help: { label: "Give me a hint", when: S => at !== "done" && hinted < 2 && S.time - since > (slips >= 2 || hinted ? 4 : 16) && (S.input?.state ?? "idle") !== "right", act: hint },
  }
}
/** How many times as far as the corner a ray from the image has to go to reach the centre (and a little past it). */
const rayTo = (from: Vec, thru: Vec, c: Vec) => { const d: Vec = [thru[0] - from[0], thru[1] - from[1]], l = d[0] ** 2 + d[1] ** 2; return l ? ((c[0] - from[0]) * d[0] + (c[1] - from[1]) * d[1]) / l : 1 }
