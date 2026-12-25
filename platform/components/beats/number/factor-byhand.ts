/**
 * Factorising further, by hand. Four pieces are dragged into one rectangle, so
 * 3x + 3y + ax + ay is (x + y)(3 + a). A square with a corner cut off has its
 * lower piece carried round, so x² − 25 is (x + 5)(x − 5). The strips of
 * x² + 5x + 6 are dragged from beside the square to under it until the small
 * tiles fill the corner, so the two numbers add to 5 and multiply to 6. A box
 * that is filled already has its corners multiplied.
 */

import type { Vec } from "../geometry"
import { type ENode, atom, eqSlow, op, row } from "../equation"
import { type Scene, BLUE, CHALK, PINK, YELLOW, abox, isCompact, resetBeat } from "./scene"
import { type Beat, look, roomCol } from "./kit"
import { type FMove, fig } from "./fig"
import { speak } from "./openboard"
import { side } from "./expand-byhand"

const box = (x0: number, x1: number, y0: number, y1: number): Vec[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
/** Seconds of quiet before a hint is offered. */
const QUIET = 14
const GREY = "#888780"
/** The picture over the line, with the keypad's room kept beside it (or under it), so nothing moves when it comes. */
const over = (S: Scene) => { resetBeat(S); roomCol(S) }

// ── four pieces, one rectangle ───────────────────────────────────────────

/** x and y along the bottom, 3 and a up the side, drawn this long. */
const X = 3.6, Y = 2.4, THREE = 2, A = 1.4, W = X + Y, H = THREE + A
interface Part { id: string; tex: string; col: string; x: number; y: number; w: number; h: number; /** its sides, as they are called */ along: string; up: string; /** where it waits: on a wide screen, on a phone */ wide: Vec; tall: Vec }
const FOUR: Part[] = [
  { id: "f3x", tex: "3x", col: BLUE, x: 0, y: 0, w: X, h: THREE, along: "x", up: "3", wide: [0, 0], tall: [0, 0] },
  { id: "f3y", tex: "3y", col: PINK, x: X, y: 0, w: Y, h: THREE, along: "y", up: "3", wide: [8.4, -0.9], tall: [0.2, 7.4] },
  { id: "fax", tex: "ax", col: BLUE, x: 0, y: THREE, w: X, h: A, along: "x", up: "a", wide: [8.4, 2.6], tall: [0.2, 4.7] },
  { id: "fay", tex: "ay", col: PINK, x: X, y: THREE, w: Y, h: A, along: "y", up: "a", wide: [12.4, 0.8], tall: [4.4, 6.2] },
]
type Row = "low" | "top" | null
/** The four pieces, those in `there` where they fit. `lit`: a yellow outline round a row of the rectangle. */
export function fourPieces(S: Scene, there: string[], o: { lit?: Row; sides?: boolean } = {}) {
  // (they stay where they were cut out, however the screen is turned)
  const tall = (S.vals.f4 ??= isCompact(S) ? 1 : 0) === 1, all = there.length === FOUR.length
  const at = (p: Part): Vec => (p.id === "f3x" ? [0, 0] : tall ? p.tall : p.wide), home = (p: Part): FMove => ({ by: [p.x - at(p)[0], p.y - at(p)[1]], turn: 0 })
  fig(S, {
    view: all ? [0, W, 0, H] : tall ? [0, 7, 0, 9.4] : [0, 14.8, -0.9, 4],
    shapes: [
      ...FOUR.map(p => {
        const [x, y] = at(p), on = there.includes(p.id)
        return { id: p.id, pts: box(x, x + p.w, y, y + p.h), fill: p.col, tex: p.tex, ...(p.id === "f3x" ? {} : on ? { move: home(p) } : { drag: home(p) }) }
      }),
      ...(o.lit ? [{ id: `r${o.lit}`, pts: o.lit === "low" ? box(0, W, 0, THREE) : box(0, W, THREE, H), col: YELLOW, at: 0.4 }] : []),
    ],
    sides: all ? (o.sides ? [
      { id: "sx", a: [0, 0], b: [X, 0], tex: "x", col: BLUE, at: 0.5 }, { id: "sy", a: [X, 0], b: [W, 0], tex: "y", col: PINK, at: 0.8 },
      { id: "s3", a: [0, THREE], b: [0, 0], tex: "3", col: YELLOW, at: 1.4 }, { id: "sa", a: [0, H], b: [0, THREE], tex: "a", col: YELLOW, at: 1.7 },
    ] : []) : FOUR.flatMap(p => {
      const [x, y] = at(p)
      if (there.includes(p.id) && p.id !== "f3x") return []
      return [
        { id: `${p.id}w`, a: [x, y] as Vec, b: [x + p.w, y] as Vec, tex: p.along, col: p.col, at: 1.2, of: p.id },
        { id: `${p.id}h`, a: [x, y + p.h] as Vec, b: [x, y] as Vec, tex: p.up, col: YELLOW, at: 1.2, of: p.id },
      ]
    }),
  })
}
/** Every piece in its place. */
export const ALL_FOUR = FOUR.map(p => p.id)
/** 3x + 3y + ax + ay, each term in its piece's colour once that piece is in the rectangle. */
export const fourSum = (there: string[]): ENode[] => FOUR.flatMap((p, i) => [...(i ? [op(`ps${i}`, "+")] : []), atom(`pt${i}`, p.tex, { col: there.includes(p.id) ? p.col : GREY })])

/** Drag the pieces together, in any order the corner piece allows. */
export function fitBeat(id: string, text: string, end: string): Beat {
  let there: string[] = [], touched = 0
  const says: Record<string, string> = { f3y: "Both are $3$ high, so they fit side by side.", fax: "Both are $x$ wide, so it fits on top." }
  return {
    id, say: text,
    enter: S => {
      over(S)
      there = ["f3x"]
      touched = S.time
      delete S.vals.f4
      fourPieces(S, there)
      S.eqFn = () => row(fourSum(there))
      S.onFigDrop = (S2, p, fits) => {
        touched = S2.time
        const corner = p === "fay" && there.length < 3
        if (!fits || corner) {
          speak(S2, corner && fits ? "That one goes in the corner. Fit the other two first." : "Sides that touch have to be the same length.")
          fourPieces(S2, there)
          return
        }
        there = [...there, p]
        fourPieces(S2, there)
        if (there.length < 4) { speak(S2, says[p] ?? ""); return }
        S2.got.add("fitted")
        S2.flashGood = 1
        S2.touched = "fig"
        speak(S2, end)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("fitted"),
    advanceAfter: 4200,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("fitted") && S.time - touched >= QUIET,
      act: S => { touched = S.time; speak(S, there.length === 3 ? "The last one goes in the corner." : there.includes("f3y") ? "Which piece is as wide as $3x$? It goes on top." : "Which piece is as high as $3x$? Put it beside it.") },
    },
  }
}
/** Typing beside the finished rectangle: a row of it lit, or its sides named. */
export const besideFour = (o: { lit?: Row; sides?: boolean }) => (S: Scene) => { over(S); fourPieces(S, ALL_FOUR, o) }

// ── a square with a corner cut off ───────────────────────────────────────

/** x, and the corner's side, drawn this long. */
const BIG = 6, CUT = 2
/** x² with a corner cut off it: cut (`cut`), its lower piece to be carried round (`loose`), or carried (`there`). */
export function cutSquare(S: Scene, n: number, at: "cut" | "loose" | "there") {
  const r = BIG - CUT, turn: FMove = { by: [BIG + CUT / 2 - r / 2, CUT + r / 2 - CUT / 2], turn: 90 }, t = String(n), gone = at === "there"
  fig(S, {
    view: at === "cut" ? [0, BIG, 0, BIG] : [0, BIG + CUT, 0, BIG],
    shapes: [
      { id: "top", pts: box(0, BIG, CUT, BIG), fill: BLUE, col: BLUE, at: -9 },
      { id: "low", pts: box(0, r, 0, CUT), fill: YELLOW, col: YELLOW, at: -9, ...(at === "loose" ? { drag: turn } : gone ? { move: turn } : {}) },
      { id: "gone", pts: box(r, BIG, 0, CUT), dash: true, col: GREY, at: at === "cut" ? 0.4 : -9 },
    ],
    sides: gone ? [
      { id: "tx", a: [BIG, BIG], b: [0, BIG], tex: "x", col: BLUE, at: 0.4 },
      { id: "tn", a: [BIG + CUT, BIG], b: [BIG, BIG], tex: t, col: YELLOW, at: 0.9 },
      { id: "lh", a: [0, BIG], b: [0, CUT], tex: `x - ${t}`, col: BLUE, at: 1.6 },
    ] : [
      { id: "tx", a: [BIG, BIG], b: [0, BIG], tex: "x", col: BLUE, at: 1 },
      { id: "lx", a: [0, BIG], b: [0, 0], tex: "x", col: BLUE, at: 1 },
      { id: "gw", a: [r, 0], b: [BIG, 0], tex: t, col: GREY, at: 1.4 },
      { id: "gh", a: [BIG, 0], b: [BIG, CUT], tex: t, col: GREY, at: 1.4 },
    ],
  })
}
/** The lower piece is carried round to the side: it turns on the way. */
export function roundBeat(id: string, text: string, o: { n: number; end: string }): Beat {
  let touched = 0
  return {
    id, say: text,
    enter: S => {
      over(S)
      touched = S.time
      cutSquare(S, o.n, "loose")
      S.eqFn = () => row([atom("cq", `x^2 - ${o.n * o.n}`)])
      S.onFigDrop = (S2, _id, fits) => {
        touched = S2.time
        if (!fits) { speak(S2, "It fits against the right side of the blue piece. It turns as you drag it."); return }
        S2.got.add("carried")
        S2.flashGood = 1
        S2.touched = "fig"
        cutSquare(S2, o.n, "there")
        speak(S2, o.end)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("carried"),
    advanceAfter: 5000,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("carried") && S.time - touched >= QUIET,
      act: S => { touched = S.time; speak(S, "Take the yellow piece up to the right side of the blue one.") },
    },
  }
}
/** Typing beside the square with a corner cut off, or the rectangle made from it. */
export const besideCut = (n: number, at: "cut" | "there") => (S: Scene) => { over(S); cutSquare(S, n, at) }

// ── x² + 5x + 6 as tiles ─────────────────────────────────────────────────

/** x drawn this long, and the small tiles' place while they wait. */
const LONG = 3.6
/** The square, `u` of the `b` strips under it, and the small tiles: waiting at the side, or filling the corner. */
export function strips(S: Scene, b: number, n: number, u: number, o: { free?: boolean; full?: boolean } = {}) {
  const left = b - u, under = (j: number, i: number): FMove => ({ by: [LONG / 2 - (LONG + i + 0.5), -(j + 0.5) - LONG / 2], turn: -90 }), high = 3
  // (the small tiles stand in columns of 3, right of the strips)
  const spot = (k: number): Vec => [LONG + b + 0.7 + Math.floor(k / high), LONG - 1 - (k % high) * 1.0]
  fig(S, {
    view: o.full ? [0, LONG + left, -u, LONG] : [0, LONG + b + 0.7 + Math.ceil(n / high), -2.2, LONG],
    shapes: [
      { id: "sq", pts: box(0, LONG, 0, LONG), fill: BLUE, tex: "x^2" },
      ...Array.from({ length: b }, (_, i) => {
        // (the one furthest out goes first, and lies next to the square)
        const j = b - 1 - i, down = j < u
        return { id: `st${i}`, pts: box(LONG + i, LONG + i + 1, 0, LONG), fill: YELLOW, tex: "x", ...(down ? { move: under(j, i) } : j === u && o.free ? { drag: under(j, i) } : {}) }
      }),
      ...(u ? [{ id: `cn${u}`, pts: box(LONG, LONG + left, -u, 0), dash: true, col: PINK, at: 0.7 }] : []),
      ...Array.from({ length: n }, (_, k) => {
        const [x, y] = spot(k), to: Vec = [LONG + (k % left), -1 - Math.floor(k / left)]
        return { id: `u${k}`, pts: box(x, x + 1, y, y + 1), fill: PINK, tex: "1", ...(o.full ? { move: { by: [to[0] - x, to[1] - y] as Vec, turn: 0 } } : {}) }
      }),
    ],
    sides: u ? [
      { id: "sx", a: [LONG, LONG], b: [0, LONG], tex: "x", col: BLUE, at: 0.4 }, { id: `sb${left}`, a: [LONG + left, LONG], b: [LONG, LONG], tex: String(left), col: YELLOW, at: 0.6 },
      { id: "sl", a: [0, LONG], b: [0, 0], tex: "x", col: BLUE, at: 0.4 }, { id: `su${u}`, a: [0, 0], b: [0, -u], tex: String(u), col: YELLOW, at: 0.6 },
    ] : [],
  })
}
/** Drag strips from beside the square to under it until the small tiles fill the corner. */
export function cornerBeat(id: string, text: string, o: { b: number; n: number; end: string }): Beat {
  let u = 0, touched = 0
  return {
    id, say: text,
    enter: S => {
      over(S)
      u = 0
      touched = S.time
      strips(S, o.b, o.n, 0, { free: true })
      S.eqFn = () => {
        const l = o.b - u, k = u ? `${u}` : "h", hide = (t: string) => (u ? t : `\\phantom{${t}}`)
        return row([atom(`na${k}`, hide(`${l || 3} + ${u || 2} = ${o.b}`), { col: YELLOW }), atom("nsp", "\\quad"), atom(`nb${k}`, hide(`${l || 3} \\times ${u || 2} = ${(l || 3) * (u || 2)}`), { col: PINK })])
      }
      S.onFigDrop = (S2, _id, fits) => {
        touched = S2.time
        if (!fits) { speak(S2, "It goes under the $x^2$ square. It turns as you drag it."); return }
        u++
        const l = o.b - u, full = l * u === o.n
        eqSlow(S2.eq, 0.8, 0.1, true)
        strips(S2, o.b, o.n, u, full ? { full: true } : { free: true })
        if (!full) { speak(S2, `The corner is $${l} \\times ${u}$, so it holds $${l * u}$ tiles, not $${o.n}$. Drag another.`); return }
        S2.got.add("filled")
        S2.flashGood = 1
        S2.touched = "fig"
        speak(S2, o.end)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("filled"),
    advanceAfter: 5200,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("filled") && S.time - touched >= QUIET,
      act: S => { touched = S.time; speak(S, "Drag the yellow strip at the end down, under the $x^2$ square.") },
    },
  }
}
/** Typing beside the finished rectangle. */
export const besideStrips = (b: number, n: number, u: number) => (S: Scene) => { over(S); strips(S, b, n, u, { full: true }) }

// ── a box, corner to corner ──────────────────────────────────────────────

/** A box with its parts filled in, and some of them lit ("0-1": first row, second column). */
export const besideBox = (cols: string[], rows: string[], parts: string[][], lit: string[]) => (S: Scene) => { over(S); abox(S, cols.map(c => side(c)), rows.map(r => side(r)), parts, { lit, even: false }) }

/** A plain line of terms in chalk. */
export const plain = (id: string, tex: string): ENode => row([atom(id, tex, { col: CHALK })])
