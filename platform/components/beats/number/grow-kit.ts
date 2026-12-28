/**
 * What the two enlargement lessons share: a shape and its enlargement, the
 * light from the centre through each corner, the steps from the centre to a
 * corner and the same steps multiplied, what students do in place of the right
 * enlargement, and the check at the end of every drawing (the light takes the
 * shape out along its rays).
 */

import type { Vec } from "../geometry"
import { type Scene, BLUE, CHALK, PINK } from "./scene"
import { type Beat, look, slipper } from "./kit"
import { type PlaneX, askCoord, dot, nm } from "./coord-kit"
import { type MRay, factorTex, heart } from "./moves"
import { type Board, type MovesSpec, type Motion, allGo, also, drop, fits, goes, landed, later, on, plot, putAway, speak, tapSpots, typing } from "./moves-kit"
import { act } from "./describe"
import { at, pinDown, stepWords, steps, wayPts, waySay } from "./turn-kit"

export const grow = (c: Vec, f: number) => ({ k: "grow" as const, c, f })
export const grown = (c: Vec, f: number, A: Vec[]) => allGo(grow(c, f), A)
export const goesTo = (c: Vec, f: number, p: Vec) => goes(grow(c, f), p)
type Shapes = NonNullable<MovesSpec["shapes"]>
type Arrow = NonNullable<MovesSpec["arrows"]>[number]
/** A shape and its image. */
export const pair = (A: Vec[], c: Vec, f: number, o: { at?: number; ring?: number; b?: string } = {}): Shapes => {
  const ring = o.ring === undefined ? undefined : [o.ring]
  return [{ id: "a", pts: A, name: "A", ring }, { id: "b", pts: grown(c, f, A), col: PINK, name: o.b ?? "B", at: o.at ?? 0.9, ring }]
}
/** A lamp is lit here. */
export const lampAt = (S: Scene, p: Vec) => pinDown(S, p, "lamp")
/** The light through a corner, as far as its image and a little on. */
export const ray = (id: string, c: Vec, p: Vec, f: number, o: Partial<MRay> & { at?: number } = {}): MRay & { at?: number } => ({ id, c, thru: p, to: f < 0 ? f : Math.max(f, 1) + 0.12, ...o })
/** The line through an image and its corner, carried on past the centre, as it is drawn with a ruler (a centre between the two is on it already). */
export const joined = (id: string, c: Vec, p: Vec, f: number, t = 0): MRay & { at: number } => { const q = goes(grow(c, f), p), look = { id, col: CHALK, dash: true, at: t }; return f > 1 ? { ...look, c: q, thru: p, to: (f / (f - 1)) * 1.16 } : { ...look, c: p, thru: q, to: f < 0 ? 1 : 1.16 / (1 - f) } }

/** A side of a shape with its length, written outside it. */
export const side = (id: string, pts: Vec[], i: number, o: Partial<Arrow> = {}): Arrow => {
  const a = pts[i], b = pts[(i + 1) % pts.length], h = heart(pts), out: Vec = [(a[0] + b[0]) / 2 - h[0], (a[1] + b[1]) / 2 - h[1]]
  return { id, a, b, plain: true, tex: nm(Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 10) / 10), col: BLUE, side: -(b[1] - a[1]) * out[0] + (b[0] - a[0]) * out[1] >= 0 ? 1 : -1, dur: 0.8, ...o }
}

// ── one point ────────────────────────────────────────────────────────────

/** The way from the centre to a point, pulled out (or in) along its ray: both steps grow together. */
export const stretch = (S: Scene, c: Vec, p: Vec, f: number, then: (S: Scene) => void, wait = 1.3) => act(S, grow(c, f), wayPts(c, p), S2 => later(S2, 0.5, then), { way: true, wait, dur: 2 })
/** "$4$ right and $2$ up" once it is enlarged. */
export const afterSay = (c: Vec, p: Vec, f: number) => waySay(c, goes(grow(c, f), p))

// ── right and wrong ──────────────────────────────────────────────────────

const O: Vec = [0, 0], isO = (c: Vec) => !c[0] && !c[1], half = (f: number) => Math.abs(f) < 1
const times = (f: number) => (half(f) ? `$${factorTex(Math.abs(f))}$ of the way` : `$${nm(Math.abs(f))}$ times as far`)
/** What students do in place of this enlargement, and what to say. */
export const wrongGrows = (c: Vec, f: number): { m: Motion; say: string }[] => [
  ...(isO(c) ? [] : [{ m: grow(O, f), say: `You counted from the origin. The centre is $${at(c)}$.` }]),
  ...(f > 1 ? [{ m: grow(c, f + 1), say: "You counted on from the corner. Count the whole way from the centre." }, ...(f > 2 ? [{ m: grow(c, f - 1), say: `That is $${nm(f - 1)}$ times as far from the centre. The scale factor is $${nm(f)}$.` }] : []), { m: grow(c, -f), say: "That is on the other side of the centre. Go the same way as the corner." }] : []),
  ...(f > 0 && f < 1 ? [{ m: grow(c, 1 / f), say: `That is further away. A scale factor of $${factorTex(f)}$ brings it closer to the centre.` }] : []),
  ...(f < 0 ? [{ m: grow(c, -f), say: "The scale factor is negative, so go to the other side of the centre." }, { m: grow(c, -1), say: `You are on the right side of the centre. Now go ${times(f)}.` }, ...(half(f) ? [{ m: grow(c, 1 / f), say: `That is too far. Go ${times(f)}.` }] : [])] : []),
]
/** The same for one point that is tapped. */
export const whyFar = (c: Vec, p: Vec, f: number, name = "P") => (_S: Scene, q: Vec): string => {
  const same = (a: Vec) => a[0] === q[0] && a[1] === q[1]
  if (same(p)) return `That is where $${name}$ is now.`
  const w = wrongGrows(c, f).find(x => same(goes(x.m, p)))
  if (w) return w.say
  const cross = (q[0] - c[0]) * (p[1] - c[1]) - (q[1] - c[1]) * (p[0] - c[0])
  const back = (q[0] - c[0]) * (p[0] - c[0]) + (q[1] - c[1]) * (p[1] - c[1]) < 0
  if (!cross && back !== f < 0) return f < 0 ? "The scale factor is negative, so go to the other side of the centre." : `That is on the other side of the centre. Go the same way as $${name}$.`
  return cross ? `That is not on the line from the centre through $${name}$. Count from the centre to $${name}$ first.` : `It is on the right line. Now go ${times(f)}.`
}
/** "Multiply both by 3", as a hint. */
export const byBoth = (f: number) => (f < 0 ? `Now multiply both by $${half(f) ? factorTex(-f) : nm(-f)}$, and go the opposite way.` : half(f) ? "Now halve both, and count that from the centre." : `Now multiply both by $${nm(f)}$, and count that from the centre.`)
/** Hints for a drawing: the way to one corner, then its first step multiplied. */
export const growWalk = (A: Vec[], c: Vec, f: number, i = 0) => {
  const p = A[i], q = goes(grow(c, f), p), X = p[0] !== c[0]
  return [
    { say: `Start at the centre and count to this corner. It is ${waySay(c, p)}.`, show: (S: Scene) => { if (!S.moves!.pin) lampAt(S, c); also(S, { arrows: steps("w", c, p) }) } },
    { say: byBoth(f), show: (S: Scene) => { drop(S, "w*"); also(S, { arrows: steps("wt", c, q, { only: X ? "x" : "y" }) }) } },
  ]
}
/** Drawing an image a corner at a time: once a corner is right, its way from the centre is pulled out to its image. */
export const eachGrows = (A: Vec[], c: Vec, f: number, tell: (S: Scene, i: number) => void) => (S: Scene, i: number) => {
  S.vals.cornerNow = i
  tell(S, i)
  if (i === A.length - 1 || (A[i][0] === c[0] && A[i][1] === c[1])) return
  stretch(S, c, A[i], f, () => {}, 1)
}
/** "2 right and 1 up became 4 right and 2 up". */
export const became = (c: Vec, p: Vec, f: number) => `${waySay(c, p)} became ${afterSay(c, p, f)}`

/** Once it is drawn, the light takes the shape out onto it. */
export const lightChecks = (A: Vec[], c: Vec, f: number, text: string) => (S: Scene) => {
  drop(S, "w*", "o*")
  putAway(S, "tool")
  speak(S, "Let's check it with light from the centre.")
  act(S, grow(c, f), A, S2 => { fits(S2, landed(S2)); speak(S2, text) }, { wait: 1.1, dur: 2.2 })
}

// ── the centre, with a ruler ─────────────────────────────────────────────

/**
 * The student matches corners: one corner of the shape has a ring, and they tap
 * the same corner of the image. A line is drawn through the two, on past the
 * centre. After `n` of them the lines cross.
 */
export const joinUp = (id: string, text: string, board: Board, o: { A: Vec[]; c: Vec; f: number; n?: number; b?: string; next: string; end: string; order?: number[]; wait?: number }): Beat => {
  const B = grown(o.c, o.f, o.A), n = o.n ?? 2, order = o.order ?? o.A.map((_, i) => i), b = o.b ?? "B"
  const walk = [{ say: `Look at the shape round the ring. Which corner of $${b}$ has the same shape?` }]
  return {
    id, say: text,
    enter: S => {
      board(S)
      const G = S.graph!, slip = slipper(walk)
      let k = 0
      const ring = (S2: Scene) => { const s = S2.moves!.shapes.find(q => q.id === "a"); if (s) s.ring = k < n ? [order[k]] : undefined; G.want = k < n ? [`${B[order[k]][0]},${B[order[k]][1]}`] : undefined }
      G.tap = "grid"; G.snap = [1, 1]
      ring(S)
      S.onGraph = (S2, h) => {
        if (h.x === undefined || h.y === undefined || k >= n) return
        const i = order[k], q = B[i]
        if (h.x !== q[0] || h.y !== q[1]) { slip(S2, B.some(p => p[0] === h.x && p[1] === h.y) ? "That is a different corner. Look at the shape round the ring." : `Tap a corner of $${b}$.`); return }
        S2.note = null; S2.flashGood = 0.7; S2.touched = "graph"
        also(S2, { rays: [joined(`j${i}`, o.c, o.A[i], o.f, 0.2)], shapes: [{ id: `jd${i}`, pts: [q], open: true, dots: true, col: PINK, at: 0, dur: 0.01 }] })
        k++
        ring(S2)
        if (k < n) { speak(S2, o.next); return }
        G.tap = null
        S2.got.add("moved")
        later(S2, 1.6, S3 => { speak(S3, o.end); S3.got.add("joined") })
      }
      look(S)
    },
    done: S => S.got.has("joined"),
    advanceAfter: o.wait ?? 3600,
    walk,
  }
}

// ── beats on one plane ───────────────────────────────────────────────────

export const WRONG_PLACE = "It is the right size, but it is in the wrong place. Count from the centre again."
type Side = "ne" | "nw" | "se" | "sw"
type Field = (m?: MovesSpec, p?: PlaneX) => Board
/** What to do to both numbers, as part of a hint for a drawing. */
const doBoth = (f: number) => (f < 0 ? `multiply both numbers by $${half(f) ? factorTex(-f) : nm(-f)}$, and go to the other side of the centre` : half(f) ? "halve both numbers" : `multiply both numbers by $${nm(f)}$`)
export const growOn = (F: Field) => {
  const pt = (p: Vec, s: Side = "ne") => ({ pts: [dot("p", p[0], p[1], { tex: "P", side: s, at: 0.4 })] })
  /** Tap where P goes; when it is right, P is pulled out along its ray. */
  const growPoint = (id: string, text: string, p: Vec, f: number, c: Vec, says: string, o: { more?: string; wait?: number; side?: Side } = {}): Beat => {
    const q = goesTo(c, f, p)
    return tapSpots(id, text, on(F({ pin: { at: c, kind: "lamp" } }, pt(p, o.side))), {
      spots: [q], dot: PINK, why: whyFar(c, p, f),
      walk: [
        { say: `Start at the centre and count to $P$. It is ${waySay(c, p)}.`, show: S => also(S, { arrows: steps("w", c, p) }) },
        { say: byBoth(f), show: S => { drop(S, "w*"); also(S, { arrows: steps("wt", c, q, { only: "x" }) }) } },
      ],
      then: S => { drop(S, "w*"); stretch(S, c, p, f, S2 => { speak(S2, says); if (o.more) later(S2, 3.6, S3 => speak(S3, o.more!)) }) }, rest: 0.1, wait: o.wait ?? 7600,
    })
  }
  /** Draw the image, with the centre only written in the question. */
  const drawIt = (id: string, text: string, A: Vec[], c: Vec, f: number): Beat => plot(id, text, on(F({ shapes: [{ id: "a", pts: A, name: "A" }] })), {
    from: A, to: grown(c, f, A), name: "B", other: `Count from the centre to a corner. Then ${doBoth(f)}.`, moved: WRONG_PLACE,
    slips: wrongGrows(c, f), walk: growWalk(A, c, f), then: lightChecks(A, c, f, "It lands on your drawing."), wait: 5800,
  })
  /** The coordinates of a point's image. */
  const pointAt = (id: string, text: string, p: Vec, c: Vec, f: number): Beat => {
    const q = goesTo(c, f, p), sl = wrongGrows(c, f).map(w => ({ q: goes(w.m, p), say: w.say }))
    return askCoord(id, text, typing(F({}, { pts: [dot("p", p[0], p[1], { tex: at(p), side: p[0] >= c[0] ? "ne" : "nw", at: 0.3 }), dot("c", c[0], c[1], { tex: at(c), side: "se", at: 0.6 })] })), {
      x: q[0], y: q[1], slip: (x, y) => sl.find(s => s.q[0] === x && s.q[1] === y)?.say,
      walk: [{ say: `From the centre it is ${waySay(c, p)}.`, show: S => { lampAt(S, c); also(S, { arrows: steps("w", c, p) }) } }, { say: byBoth(f), show: S => { drop(S, "w*"); also(S, { arrows: steps("wt", c, q, { only: "x" }) }) } }],
      then: S => { drop(S, "w*"); stretch(S, c, p, f, S2 => { S2.graph!.pts.push({ ...dot("q", q[0], q[1], { tex: at(q), side: q[0] >= c[0] ? "ne" : "nw", col: PINK }), t0: S2.time }); speak(S2, `Yes. It lands at $${at(q)}$.`) }) }, wait: 7200,
    })
  }
  return { pt, growPoint, drawIt, pointAt }
}

export { at, stepWords, steps, waySay }
