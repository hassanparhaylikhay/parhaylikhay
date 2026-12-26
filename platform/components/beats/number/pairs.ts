/**
 * A possibility diagram (Unit 8): a grid with the first thing along the top
 * and the second down the side, so that every box is one pair, and all the
 * boxes are everything that can happen.
 *
 * It is made of the boxes of the people piece, so it glides, fades and takes
 * taps as they do, and the student types into its boxes. The boxes are
 * numbered along each line from the top left, after the letter of their grid:
 * g0, g1, ... (a grid with another letter is another picture, and fades in)
 */

import type { Vec } from "../geometry"
import { type Beat, type Walk, look } from "./kit"
import { type Scene, BLUE, CHALK, GREEN, PINK, YELLOW, boxVal, startInput } from "./scene"
import { type PBox, type PeopleSpec, people } from "./people"
import { inTable } from "./stat-kit"
import { tapAll } from "./chance"

type Head = number | string
export interface Pairs {
  /** its own letter: one grid keeps its place through the beats, a new one comes in afresh */
  id: string
  /** the first along the top, the second down the side */
  top: Head[]
  side: Head[]
  /** what each of them is ("First spin", "Second spin") */
  titles?: [string, string]
  /** what is done with the two numbers; `tens`: written next to each other as one number */
  op?: "+" | "×" | "tens"
  /** the headings are dice */
  dice?: boolean
  /** the headings are counters, each given by its colour */
  balls?: boolean
  /** nothing is paired with itself: those boxes are shaded */
  apart?: boolean
}
export interface PairsO {
  /** the boxes that have their number written in (left out: every one) */
  shown?: (k: number) => boolean
  /** the ones that are wanted */
  on?: number[]
  col?: string
  /** the shaded ones so far (left out: every one that can't happen) */
  off?: number[]
  tap?: boolean
  next?: number
  /** the student types in these */
  typed?: number[]
  /** what the student typed, and it was right */
  ok?: number[]
  /** a box looked at, with its two headings */
  at?: number
  /** headings that are lit: "t0", "s2" */
  lit?: string[]
  /** numbers that come up one after another: seconds until box k has its number */
  wait?: (k: number) => number
  /** more on the picture: things above the grid (this many units of room), or on its right */
  above?: number
  right?: number
  more?: Pick<PeopleSpec, "dots" | "boxes" | "labs" | "lines">
}

export const wide = (G: Pairs) => G.top.length
/** Which box is the pair (i-th of the first, j-th of the second), and back. */
export const boxOf = (G: Pairs, i: number, j: number) => j * wide(G) + i
export const pairOf = (G: Pairs, k: number): [Head, Head] => [G.top[k % wide(G)], G.side[Math.floor(k / wide(G))]]
export const all = (G: Pairs) => Array.from({ length: G.top.length * G.side.length }, (_, k) => k)
export const cant = (G: Pairs, k: number) => !!G.apart && k % wide(G) === Math.floor(k / wide(G))
/** What goes in a box. */
export function valueOf(G: Pairs, k: number): number {
  const [a, b] = pairOf(G, k).map(Number)
  return G.op === "×" ? a * b : G.op === "tens" ? 10 * a + b : a + b
}
/** The boxes whose number is wanted. */
export const where = (G: Pairs, f: (v: number, k: number) => boolean) => all(G).filter(k => !cant(G, k) && f(valueOf(G, k), k))
/** How the number in a box is worked out: "2 + 3". */
export const sumTex = (G: Pairs, k: number, op = G.op) => { const [a, b] = pairOf(G, k); return op === "tens" ? `${a}${b}` : `${a} ${op === "×" ? "\\times" : "+"} ${b}` }

const headTex = (h: Head) => (typeof h === "string" && /[A-Za-z]/.test(h) ? `\\text{${h}}` : String(h))
/** The grid. The top one's colour is yellow, the side one's pink, and the boxes that are wanted turn blue. */
export const grid = (G: Pairs, o: PairsO = {}) => (S: Scene) => {
  const n = G.top.length, m = G.side.length, ks = all(G)
  const shown = (k: number) => !!G.op && !cant(G, k) && !o.typed?.includes(k) && (o.shown?.(k) ?? true)
  const lit = new Set([...(o.lit ?? []), ...(o.at === undefined ? [] : [`t${o.at % n}`, `s${Math.floor(o.at / n)}`])])
  const cell = (k: number): PBox & { wait?: number } => {
    const i = k % n, j = Math.floor(k / n), on = o.on?.includes(k)
    return {
      id: `${G.id}${k}`, x0: i, x1: i + 1, y0: m - 1 - j, y1: m - j, cell: true, wait: 0.05,
      col: on ? o.col ?? BLUE : CHALK, fill: on ? 0.55 : o.at === k ? 0.22 : 0, lit: o.at === k,
      ...(shown(k) ? { tex: String(valueOf(G, k)), texWait: o.wait?.(k), texCol: o.ok?.includes(k) ? GREEN : CHALK } : {}),
      ...(G.apart ? { off: cant(G, k) && (o.off ? o.off.includes(k) : true) } : {}),
      ...(o.typed?.includes(k) ? { box: o.typed.indexOf(k), along: [`_${G.id}t${i}`, `_${G.id}s${j}`] } : {}),
    }
  }
  const head = (h: Head, id: string, at: Vec, col: string): PBox => {
    const hot = lit.has(id)
    return G.dice
      ? { id: `_${G.id}${id}`, x0: at[0] + 0.12, x1: at[0] + 0.88, y0: at[1] + 0.12, y1: at[1] + 0.88, die: Number(h), col, fill: hot ? 1 : 0.06 }
      : { id: `_${G.id}${id}`, x0: at[0], x1: at[0] + 1, y0: at[1], y1: at[1] + 1, cell: true, col, texCol: col, tex: headTex(h), fill: hot ? 0.34 : 0.1 }
  }
  const ball = (h: Head, id: string, at: Vec) => ({ id: `_${G.id}${id}`, at, col: String(h), r: 0.32, ring: lit.has(id) ? YELLOW : undefined, wait: 0.05 })
  people(S, {
    boxes: [
      ...ks.map(cell),
      ...(G.balls ? [] : [...G.top.map((h, i) => head(h, `t${i}`, [i, m], YELLOW)), ...G.side.map((h, j) => head(h, `s${j}`, [-1, m - 1 - j], PINK))]),
      ...(G.op && G.op !== "tens" && !G.dice ? [{ id: `_${G.id}op`, x0: -1, x1: 0, y0: m, y1: m + 1, cell: true, tex: G.op === "×" ? "\\times" : "+", col: CHALK, fill: 0.03 }] : []),
      ...(G.titles ? [
        { id: `_${G.id}first`, x0: 0, x1: n, y0: m, y1: m + 1, name: G.titles[0], nameAt: "top" as const, tag: YELLOW, edge: false, fill: 0 },
        { id: `_${G.id}second`, x0: -1, x1: 0, y0: 0, y1: m, name: G.titles[1], nameAt: "left" as const, tag: PINK, edge: false, fill: 0 },
      ] : []),
      ...(o.tap ? [{ id: `_${G.id}frame`, x0: 0, x1: n, y0: 0, y1: m, cell: true, edge: false, breathe: true, fill: 0 }] : []),
      ...(o.more?.boxes ?? []),
    ],
    dots: [...(G.balls ? [...G.top.map((h, i) => ball(h, `t${i}`, [i + 0.5, m + 0.5])), ...G.side.map((h, j) => ball(h, `s${j}`, [-0.5, m - 0.5 - j]))] : []), ...(o.more?.dots ?? [])], labs: o.more?.labs, lines: o.more?.lines,
    view: [-1.05, n + 0.05 + (o.right ?? 0), -0.05, m + 1.05 + (o.above ?? 0)],
    r: 0.4, tap: o.tap ? "box" : null, quiet: true, want: o.next === undefined ? undefined : `box:${G.id}${o.next}`,
  })
}

/** Tap every box that is wanted. A wrong one is answered by `why`. */
export function tapBoxes(id: string, text: string, G: Pairs, want: number[], o: { why: (k: number, v: number) => string; walk?: Walk; then?: (S: Scene) => void; wait?: number }): Beat {
  return tapAll(id, text, want, q => grid(G, { on: q.on, tap: q.tap, next: q.next }), { ...o, why: k => o.why(k, valueOf(G, k)) })
}

/** Type the numbers of these boxes. Once they are right the rest write themselves. */
export function fillGrid(id: string, text: string, G: Pairs, o: { at: number[]; has?: (k: number) => boolean; walk?: Walk; wait?: number; then?: (S: Scene) => void; /** said for a wrong one that nothing else explains */ other?: string }): Beat {
  const want = o.at.map(k => valueOf(G, k)), words = G.op === "×" ? "Multiply" : "Add"
  return {
    id, say: text,
    enter: S => {
      inTable(S)
      grid(G, { typed: o.at, shown: o.has ?? (() => false) })(S)
      startInput(S, {
        kind: "multi", boxes: o.at.map(() => ""), answer: want[0], typed: want.join("\n"),
        check: (_S, inp) => {
          const vals = inp.boxes.map(boxVal), bad = vals.findIndex((v, i) => v !== want[i])
          if (bad < 0) return { v: "right" }
          const k = o.at[bad], [a, b] = pairOf(G, k), v = vals[bad]
          const say = G.op === "tens"
            ? v === 10 * Number(b) + Number(a) ? `The first card is $${a}$, so the number starts with $${a}$.` : `The first card is $${a}$ and the second card is $${b}$. Put them next to each other.`
            : v === (G.op === "×" ? Number(a) + Number(b) : Number(a) * Number(b)) ? `$${v}$ is $${sumTex(G, k, G.op === "×" ? "+" : "×")}$. Here you ${G.op === "×" ? "multiply" : "add"} the two numbers.`
            : o.other ?? `Look up to the top and along to the side. ${words} $${a}$ and $${b}$.`
          return { v: "wrong", say, ok: vals.flatMap((w, i) => (w === want[i] ? [i] : [])) }
        },
        // (what they typed stays, and the rest come in from the top left)
        onRight: S2 => {
          S2.touched = "graph"
          const had = (k: number) => o.at.includes(k) || !!o.has?.(k)
          let c = 0
          const wait = new Map(all(G).filter(k => !had(k) && !cant(G, k)).map(k => [k, 0.5 + c++ * 0.07]))
          grid(G, { ok: o.at, wait: k => wait.get(k) ?? 0 })(S2)
          o.then?.(S2)
        },
      })
      look(S, ["keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: o.wait ?? 3600,
    walk: o.walk ?? [{ say: "Each box has a number above it at the top, and a number at the side." }, { say: `${words} the two numbers, and write the answer in the box.` }],
  }
}
