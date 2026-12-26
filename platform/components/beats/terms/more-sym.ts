/**
 * Line and rotational symmetry: what the student works out for themselves
 * where the lesson used to say it, then exam questions and the check done
 * alone. Every line and every order comes from the figures (sym.ts).
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { atom, op, row } from "../equation"
import { type Vec, add, dist, mul, sub } from "../geometry"
import type { ToolQ } from "../join"
import { type Beat, QN, hintAfter, look, quadBoard, watch } from "./beats"
import { BEATS, type Fig, axisLine, clearKey, drawFig, figBoard, moveFig, one, poly, reg, seg, shadeBeat } from "./beats-sym"
import { type Scene, GREEN, PINK, P, boxNode, inPoly, place, ptS, resetBeat, say, startInput } from "./scene"
import { axesOf, orderOf, reflect, rotate } from "./sym"

export const OWN = rework(BEATS, {
  asks: {
    regular: { say: "How many lines of symmetry does a regular polygon have?", options: ["As many as its sides", "Half as many as its sides"], no: "Count the lines on the triangle. Then count its sides." },
    "para-none": { say: "How many lines of symmetry does a parallelogram have?", options: ["None", "One", "Two"], no: "Fold it any way you like. Its slanting sides end up leaning the other way.", hide: S => clearKey(S, "flip") },
    "order-1": { say: "What is the order of rotational symmetry of this arrow?", options: ["$1$", "$0$"], no: "Count the fits in a full turn. It fits when it gets back to the start.", hide: S => { S.eqFn = null } },
  },
})

const NOW = "Now one like it. "

// ── the letters of a word ────────────────────────────────────────────────

/** Part of an oval, as points. */
const arc = (c: Vec, rx: number, ry: number, from: number, to: number, n = 12): Vec[] => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [c[0] + rx * Math.cos(a), c[1] + ry * Math.sin(a)] as Vec })
const BOWL: Vec[] = [[-0.7, 0], ...arc([0.1, 0.6], 0.6, 0.6, -90, 90), [-0.7, 1.2]]
/** Capital letters as they are printed, each a few strokes about its own middle. */
const LETTERS: Record<string, Vec[][]> = {
  A: [[[-0.85, -1.2], [0, 1.2], [0.85, -1.2]], [[-0.55, -0.35], [0.55, -0.35]]],
  E: [[[0.65, 1.2], [-0.65, 1.2], [-0.65, -1.2], [0.65, -1.2]], [[-0.65, 0], [0.5, 0]]],
  F: [[[0.65, 1.2], [-0.65, 1.2], [-0.65, -1.2]], [[-0.65, 0.1], [0.45, 0.1]]],
  G: [[...arc([0, 0], 0.85, 1.2, 48, 318, 24), [0.72, -0.1], [0.15, -0.1]]],
  H: [[[-0.75, -1.2], [-0.75, 1.2]], [[0.75, -1.2], [0.75, 1.2]], [[-0.75, 0], [0.75, 0]]],
  L: [[[-0.6, 1.2], [-0.6, -1.2], [0.7, -1.2]]],
  M: [[[-0.9, -1.2], [-0.9, 1.2], [0, -0.3], [0.9, 1.2], [0.9, -1.2]]],
  N: [[[-0.75, -1.2], [-0.75, 1.2], [0.75, -1.2], [0.75, 1.2]]],
  O: [arc([0, 0], 0.9, 1.2, 0, 360, 28)],
  P: [[[-0.7, -1.2], [-0.7, 1.2]], BOWL],
  R: [[[-0.7, -1.2], [-0.7, 1.2]], BOWL, [[0, 0], [0.75, -1.2]]],
  S: [[...arc([0, 0.6], 0.65, 0.6, 35, 270, 14), ...arc([0, -0.6], 0.65, 0.6, 90, -145, 14).slice(1)]],
  T: [[[-0.85, 1.2], [0.85, 1.2]], [[0, 1.2], [0, -1.2]]],
  U: [[[-0.75, 1.2], ...arc([0, -0.45], 0.75, 0.75, 180, 360, 14), [0.75, 1.2]]],
}
const letterFig = (l: string): Fig => ({ items: LETTERS[l].flatMap(st => st.slice(1).map((p, i) => seg(st[i], p))), c: [0, 0], R: 1.2 })
export const letterFacts = (l: string) => { const f = letterFig(l); return { lines: axesOf(f.items, f.c), order: orderOf(f.items, f.c) } }

/**
 * Tap the letters of a word with a line of symmetry (or with rotational
 * symmetry). A letter that has it folds over its lines (or turns half way
 * round) and lands on itself; one that has not shows where it lands.
 */
function wordBeat(id: string, say0: string, word: string, by: "fold" | "turn", yes: string): Beat {
  const ls = word.split(""), figs = ls.map(letterFig), gap = 2.6, at = (k: number): Vec => [(k - (ls.length - 1) / 2) * gap, 0]
  const lines = ls.map(l => letterFacts(l).lines), turns = ls.map(l => letterFacts(l).order > 1)
  const has = (k: number) => (by === "fold" ? lines[k].length > 0 : turns[k]), need = ls.filter((_, k) => has(k)).length
  return {
    id, say: say0,
    enter: S => {
      wordBoard(S, word)
      const found = new Set<number>(), tried: Record<number, number> = {}
      const corners = (k: number) => [0, 1, 2, 3].map(j => ptS(S, `box${k}_${j}`))
      ls.forEach((_, k) => { const [x, y] = at(k), w = gap / 2, h = 2; place(S, { [`box${k}_0`]: [x - w, y - h], [`box${k}_1`]: [x + w, y - h], [`box${k}_2`]: [x + w, y + h], [`box${k}_3`]: [x - w, y + h] }) })
      S.taps = ls.map((_, k) => ({ id: String(k), hit: (_S: Scene, p: Vec) => (inPoly(p, corners(k)) ? 0 : Infinity), spot: () => { const Q = corners(k); return mul(add(Q[0], Q[2]), 0.5) } }))
      /** A copy of the letter goes over a line, or half way round. */
      const copy = (S2: Scene, k: number, move: (p: Vec, e: number) => Vec, col: string) => {
        S2.acts = []; S2.act = null
        clearKey(S2, "copy")
        drawFig(S2, figs[k], "copy", { at: at(k) })
        S2.segs = S2.segs.map(sg => (sg.id.startsWith("copy") ? { ...sg, col, w: 3 } : sg))
        S2.acts.push({ dur: 1.2, run: (S3, e) => moveFig(S3, figs[k], "copy", p => move(p, e), at(k)) })
        // (one that lands on its letter has said what it had to; one that does not is left to be looked at)
        S2.acts.push({ dur: col === GREEN ? 0.3 : 2.4, end: S3 => clearKey(S3, "copy") })
      }
      const over = (deg: number) => (p: Vec, e: number) => add(p, mul(sub(reflect(p, [0, 0], deg), p), e))
      S.onTap = (S2, key) => {
        const k = Number(key), l = `$\\text{${ls[k]}}$`
        if (S2.got.has("done") || found.has(k)) return
        const move = by === "turn" ? (p: Vec, e: number) => rotate(p, [0, 0], 180 * e) : null
        if (has(k)) {
          found.add(k)
          S2.note = null
          S2.segs = S2.segs.map(sg => (sg.id.startsWith(`L${k}_`) ? { ...sg, col: GREEN } : sg))
          if (by === "fold") lines[k].forEach(d => axisLine(S2, `ax${k}_${d}`, at(k), d, d === 90 ? 1.1 : 0.5))
          copy(S2, k, move ?? over(lines[k].includes(90) ? 90 : lines[k][0]), GREEN)
          if (found.size === need) S2.got.add("done")
          else say(S2, "Yes. Find another one.", "calm", 2.4)
          return
        }
        const n = (tried[k] = (tried[k] ?? 0) + 1)
        // (each wrong tap tries the other fold)
        copy(S2, k, move ?? over(n % 2 ? 90 : 0), PINK)
        say(S2, by === "turn" ? (lines[k].includes(90) ? `Half way round, ${l} is upside down.` : `Turned half way round, ${l} does not fit.`)
          : turns[k] ? `${l} fits when it is turned. When it is folded, the halves don't match.`
            : n % 2 ? `Fold ${l} down the middle. The halves don't match.` : `Fold ${l} across the middle. They don't match either.`, "wrong", 4.5)
      }
      look(S)
    },
    done: S => S.got.has("done"),
    after: { say: yes },
  }
}
/** A word, its letters side by side as on the paper. */
function wordBoard(S: Scene, word: string) {
  const n = word.length, gap = 2.6
  resetBeat(S)
  // (on a wide screen the word keeps a margin; on a phone it has the whole width)
  const m = S.w > S.h ? 2 : 0
  S.frame = { x0: (-n * gap) / 2 - m, y0: -2.2, x1: (n * gap) / 2 + m, y1: 2.2 }
  word.split("").forEach((l, k) => drawFig(S, letterFig(l), `L${k}_`, { at: [(k - (n - 1) / 2) * gap, 0] }))
  S.segs = S.segs.map(sg => ({ ...sg, w: 3.4 }))
}

// ── a quadrilateral made to order ────────────────────────────────────────

/** The lines of symmetry of four corners (degrees, through their middle), and how often they fit in a full turn. */
export function quadSym(Q: Vec[]): { c: Vec; lines: number[]; order: number } {
  const c = mul(Q.reduce((s, q) => add(s, q), [0, 0] as Vec), 1 / 4)
  // (every corner lands on a corner, and neighbours stay neighbours)
  const ok = (f: (p: Vec) => Vec) => { const to = Q.map(p => Q.findIndex(q => dist(q, f(p)) < 1e-6)); return to.every((k, i) => k >= 0 && (to[(i + 1) % 4] - k + 4) % 2 === 1) }
  const lines: number[] = []
  for (const p of [...Q, ...Q.map((q, i) => mul(add(q, Q[(i + 1) % 4]), 0.5))]) {
    if (dist(p, c) < 1e-6) continue
    const deg = ((Math.atan2(p[1] - c[1], p[0] - c[0]) * 180) / Math.PI + 360) % 180
    if (!lines.some(a => Math.abs(((a - deg + 270) % 180) - 90) < 0.01) && ok(q => reflect(q, c, deg))) lines.push(deg)
  }
  return { c, lines, order: 1 + [90, 180, 270].filter(d => ok(q => rotate(q, c, d))).length }
}
const times = (n: number, what: string) => `$${n}$ ${what}${n === 1 ? "" : "s"}`

/** A quadrilateral made by dragging its corners until it has the symmetry asked for; a dashed one comes only after a long while, and counts as help. */
const symAlone = (id: string, say0: string, want: { lines: number; order: number }, from: Vec[], hint: Vec[], yes: string): Beat => ({
  id, say: say0,
  enter: S => {
    quadBoard(S, { drag: true, to: Object.fromEntries(from.map((p, i) => [QN[i], p])) })
    say(S, "Drag its corners.", "calm", 600)
    let last = ""
    S.tick = S2 => {
      if (S2.got.has("done") || S2.drag || S2.moved < 20) return
      const Q = QN.map(n => P(S2, n)), key = Q.map(p => p.map(v => v.toFixed(2)).join()).join(" ")
      if (key === last) return
      last = key
      const m = quadSym(Q)
      if (m.lines.length === want.lines && m.order === want.order) {
        S2.got.add("done"); S2.note = null; S2.flashGood = 1; S2.touched = "quad"
        for (const h of S2.handles) S2.locked.add(h.id)
      } else if (m.lines.length || m.order > 1) say(S2, `This one has ${m.lines.length ? times(m.lines.length, "line") : "no lines"} of symmetry and order $${m.order}$.`, "calm", 600)
      else S2.note = null
    }
    S.timers.push({ at: S.time + 45, fn: S2 => { if (!S2.got.has("done")) S2.got.add("slipped") } })
    hintAfter(S, 45, hint)
    look(S)
  },
  done: S => S.got.has("done"),
  after: {
    say: yes,
    show: S => {
      const Q = QN.map(n => P(S, n)), m = quadSym(Q), f: Fig = { items: [poly(Q)], c: m.c, R: Math.max(...Q.map(p => dist(p, m.c))) }
      S.handles = []
      m.lines.forEach((d, k) => axisLine(S, `ax${k}`, m.c, d, f.R))
      foldOver(S, f, m.lines)
    },
  },
  advanceAfter: 5200,
})
/** A copy of a figure folds over each of these lines in turn and lands on it. */
function foldOver(S: Scene, f: Fig, lines: number[]) {
  drawFig(S, f, "copy")
  S.polys = S.polys.map(pl => (pl.id.startsWith("copy") ? { ...pl, col: GREEN, fill: GREEN, fillOp: 0.18 } : pl))
  for (const d of lines) S.acts.push({ dur: 0.4 }, { dur: 1.2, run: (S2, e) => moveFig(S2, f, "copy", p => add(p, mul(sub(reflect(p, f.c, d), p), e))) })
}

// ── done alone ───────────────────────────────────────────────────────────

/** Shading a square, and then what it did in the phrase's place. */
const shadeAlone = (id: string, say0: string, grid: number[][], want: { lines?: number; order?: number }, yes: string): Beat => ({ ...shadeBeat(id, say0, grid, { add: 1, want }), advanceAfter: 5200, after: { say: yes } })

/** The quadrilateral to start from: no symmetry at all. */
const QUAD: Vec[] = [[-3, -2], [3, -3], [2, 2], [-1, 3]]
const W24 = [[0, 0, 0, 1, 0], [0, 1, 0, 0, 0], [0, 0, 0, 0, 1], [0, 0, 0, 0, 0], [0, 0, 1, 0, 0]]
const S24A = [[1, 0, 0, 0], [0, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 1]]
const S24B = [[0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 0], [1, 0, 0, 0]]
const LIKE_B = [[0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 0], [0, 0, 1, 0]]
/** The grids that are shaded alone, and what each must come to (for the checks). */
export const GRIDS = { W24, S24A, S24B, LIKE_B }

export const ALONE: ToolQ<Scene>[] = [
  // 4024/11/M/J/24 Q1; the one like it is 4024/11/M/J/20 Q2
  {
    what: "the symmetry of a letter",
    beats: titled("On your own", [
      watch("a1", "Here is a word in capital letters.", S => { wordBoard(S, "GRANT"); look(S) }, 2.2),
      wordBeat("a1-l", "Tap every letter that has a line of symmetry.", "GRANT", "fold", "$\\text{A}$ and $\\text{T}$ fold onto themselves down the middle."),
      wordBeat("a1-r", "Now tap every letter that has rotational symmetry.", "GRANT", "turn", "Turned half way round, $\\text{N}$ fits."),
    ]),
    like: [
      wordBeat("a1b-l", `${NOW}Tap every letter with a line of symmetry.`, "HANGER", "fold", "$\\text{H}$ folds two ways. $\\text{A}$ and $\\text{E}$ fold one way."),
      wordBeat("a1b-r", "Now tap every letter with rotational symmetry.", "HANGER", "turn", "Turned half way round, $\\text{H}$ and $\\text{N}$ fit."),
    ],
  },
  // 4024/11/O/N/24 Q4(a); the one like it is 4024/12/M/J/24 Q2(a)
  {
    what: "shading a pattern",
    beats: [shadeAlone("a2", "Shade one more square to make one line of symmetry.", W24, { lines: 1 }, "It folds onto itself along this diagonal.")],
    like: [shadeAlone("a2b", `${NOW}Shade one more to make one line of symmetry.`, S24A, { lines: 1 }, "It folds onto itself along this diagonal.")],
  },
  // 4024/12/M/J/12 Q3(a)
  {
    what: "drawing a shape to fit",
    beats: [
      watch("a3", "Here is a quadrilateral on a grid.", S => { quadBoard(S, { to: Object.fromEntries(QUAD.map((p, i) => [QN[i], p])) }); look(S) }, 2.0),
      symAlone("a3-q", "Give it just $1$ line of symmetry and no rotational symmetry.", { lines: 1, order: 1 }, QUAD, [[0, -3], [2, 1], [0, 3], [-2, 1]], "It folds onto itself one way, and it only fits once in a full turn."),
    ],
    like: [symAlone("a3b", `${NOW}Give it just $2$ lines of symmetry.`, { lines: 2, order: 2 }, [[-3, -1], [2, -3], [3, 2], [-1, 1]], [[-3, -2], [3, -2], [3, 2], [-3, 2]], "It folds onto itself two ways.")],
  },
]

// ── the check ────────────────────────────────────────────────────────────

/** How many, typed; then the figure shows it. */
const countAlone = (id: string, say0: string, f: Fig, lead: string, answer: number, slips: { v: number; say: string }[], yes: string, show: (S: Scene) => void): Beat => ({
  id, say: say0,
  enter: S => {
    figBoard(S, f)
    startInput(S, { answer, slips, typed: String(answer) })
    S.eqFn = S2 => row([atom("cl", `\\text{${lead}}`), op("ce", "="), S2.input?.state === "right" ? atom("cn", String(answer), { col: GREEN }) : boxNode(S2)])
    look(S, ["eq", "keypad"])
  },
  done: S => S.input?.state === "right",
  after: { say: yes, show },
  advanceAfter: 5200,
})
/** Its lines of symmetry drawn on it. */
const showLines = (f: Fig) => (S: Scene) => { axesOf(f.items, f.c).forEach((d, k) => axisLine(S, `ax${k}`, f.c, d, f.R)) }
/** It turns over its outline, to the next place it fits. */
const showTurn = (f: Fig) => (S: Scene) => {
  const by = 360 / orderOf(f.items, f.c)
  drawFig(S, f, "out", { ghost: true })
  S.acts.push({ dur: 0.4 }, { dur: 1.4, run: (S2, e) => moveFig(S2, f, "f", p => rotate(p, f.c, by * e)) })
}

/** An octagon stretched sideways, and a plus sign. */
const STRETCHED = one([[-1.5, -1.5], [1.5, -1.5], [2.8, -0.6], [2.8, 0.6], [1.5, 1.5], [-1.5, 1.5], [-2.8, 0.6], [-2.8, -0.6]])
const PLUS = one([[-0.7, -2.2], [0.7, -2.2], [0.7, -0.7], [2.2, -0.7], [2.2, 0.7], [0.7, 0.7], [0.7, 2.2], [-0.7, 2.2], [-0.7, 0.7], [-2.2, 0.7], [-2.2, -0.7], [-0.7, -0.7]])
/** A windmill of so many blades, all leaning the same way. */
const mill = (n: number): Fig => ({ items: reg(n, 1, 90).map((_, k) => poly(([[0, 0], [0, 2.6], [1.3, 1.5]] as Vec[]).map(p => rotate(p, [0, 0], (360 * k) / n)), true)), c: [0, 0], R: 2.6 })

/** Four shapes to choose from by tapping, side by side (two by two on a phone). */
interface Pick { id: string; f: Fig; no?: string }
const spotOfShape = (S: Scene, k: number): Vec => (S.h > S.w * 1.1 ? [(k % 2) * 5 - 2.5, k < 2 ? 2 : -2] : [k * 5 - 7.5, 0])
function shapesBoard(S: Scene, ps: Pick[]) {
  resetBeat(S)
  ps.forEach((p, k) => drawFig(S, p.f, p.id, { at: spotOfShape(S, k) }))
  S.frame = S.h > S.w * 1.1 ? { x0: -5, y0: -4.2, x1: 5, y1: 4.2 } : { x0: -10, y0: -2.6, x1: 10, y1: 2.6 }
}
const shapeAlone = (id: string, say0: string, ps: Pick[], by: "fold" | "turn", yes: string): Beat => {
  const want = ps.findIndex(p => !p.no)
  return {
    id, say: say0,
    enter: S => {
      shapesBoard(S, ps)
      const out = (S2: Scene, p: Pick) => S2.polys.find(pl => pl.id === `${p.id}0`)!.pts.map(n => ptS(S2, n))
      S.taps = ps.map(p => ({ id: p.id, hit: (S2: Scene, q: Vec) => (inPoly(q, out(S2, p)) ? 0 : Infinity), spot: (S2: Scene) => { const Q = out(S2, p); return mul(Q.reduce((s, q) => add(s, q), [0, 0] as Vec), 1 / Q.length) }, outline: (S2: Scene) => out(S2, p) }))
      S.onTap = (S2, key) => {
        if (S2.got.has("done")) return
        const p = ps.find(x => x.id === key)!
        if (p.no) { say(S2, p.no, "wrong", 4.5); return }
        S2.got.add("done"); S2.note = null; S2.flashGood = 1; S2.touched = `${p.id}0`
      }
      look(S)
    },
    done: S => S.got.has("done"),
    after: {
      say: yes,
      show: S => {
        const { f } = ps[want], at = spotOfShape(S, want)
        S.taps = null
        drawFig(S, f, "copy", { at })
        S.polys = S.polys.map(pl => (pl.id.startsWith("copy") ? { ...pl, col: GREEN, fill: GREEN, fillOp: 0.18 } : pl))
        const d = axesOf(f.items, f.c)[0]
        if (by === "fold") axisLine(S, "ax", at, d, f.R - 0.3)
        S.acts.push({ dur: 0.4 }, { dur: 1.4, run: (S2, e) => moveFig(S2, f, "copy", p => (by === "turn" ? rotate(p, f.c, 180 * e) : add(p, mul(sub(reflect(p, f.c, d), p), e))), at) })
      },
    },
    advanceAfter: 5200,
  }
}
const RECT: Fig = one([[-1.9, -1.1], [1.9, -1.1], [1.9, 1.1], [-1.9, 1.1]])
const PARA: Fig = one([[-2, -1.1], [1, -1.1], [2, 1.1], [-1, 1.1]])
const KITE: Fig = one([[0, -1.8], [1.4, 0.6], [0, 1.6], [-1.4, 0.6]])
const RHOM: Fig = one([[0, -1.8], [1.2, 0], [0, 1.8], [-1.2, 0]])
const ISO: Fig = one([[-2, -1.1], [2, -1.1], [1, 1.1], [-1, 1.1]])
const TRI: Fig = one(reg(3, 1.7, 90))
const SQ: Fig = one([[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]])
const K4: Pick[] = [{ id: "rect", f: RECT, no: "This one is a rectangle. It folds onto itself two ways." }, { id: "kite", f: KITE, no: "This one is a kite. It folds down the middle." }, { id: "para", f: PARA }, { id: "tri", f: TRI, no: "This triangle folds onto itself three ways." }]
const K4B: Pick[] = [{ id: "rhom", f: RHOM, no: "This one is a rhombus. It folds onto itself two ways." }, { id: "iso", f: ISO }, { id: "sq", f: SQ, no: "This one is a square. It folds onto itself four ways." }, { id: "para", f: PARA, no: "No fold works on a parallelogram." }]
/** The figures of the check, and what each must come to (for the checks). */
export const FIGS = { STRETCHED, PLUS, MILL4: mill(4), MILL3: mill(3), RECT, PARA, KITE, RHOM, ISO, TRI, SQ }

export const CHECK: ToolQ<Scene>[] = [
  {
    what: "Counting lines of symmetry",
    beats: [countAlone("k1", "How many lines of symmetry does this shape have?", STRETCHED, "Lines of symmetry", 2, [
      { v: 8, say: "A regular octagon has $8$. Are all the sides of this one equal?" },
      { v: 4, say: "Fold it from corner to corner. Do the halves match?" },
      { v: 1, say: "That's one. There is another." },
    ], "One goes down the middle, and one goes across.", showLines(STRETCHED))],
    like: [countAlone("k1b", `${NOW}How many lines of symmetry has it?`, PLUS, "Lines of symmetry", 4, [
      { v: 2, say: "Those are two of them. Try the diagonals too." },
      { v: 1, say: "That's one. There are more." },
    ], "Two go along the arms, and two go between them.", showLines(PLUS))],
  },
  {
    what: "The order of rotational symmetry",
    beats: [countAlone("k2", "What is the order of rotational symmetry of this shape?", mill(4), "Order", 4, [
      { v: 1, say: "Turn it a quarter of the way round. Does it fit?" },
      { v: 2, say: "It fits half way round. Does it fit before that?" },
      { v: 0, say: "It always fits once, when it gets back to the start. Does it fit before that?" },
    ], "It fits each time a blade reaches the next one.", showTurn(mill(4)))],
    like: [countAlone("k2b", `${NOW}What is its order of rotational symmetry?`, mill(3), "Order", 3, [
      { v: 1, say: "Turn one blade to where the next one is. Does it fit?" },
      { v: 2, say: "Count how many blades can reach the top." },
      { v: 0, say: "Turn one blade to where the next one is. Does it fit?" },
    ], "It fits each time a blade reaches the next one.", showTurn(mill(3)))],
  },
  // 4024/12/M/J/24 Q2(b)
  {
    what: "Shading for rotational symmetry",
    beats: [shadeAlone("k3", "Shade one more square so it has rotational symmetry of order $2$.", S24B, { order: 2 }, "Turned half way round, it fits.")],
    like: [shadeAlone("k3b", `${NOW}Shade one more to make the order $2$.`, LIKE_B, { order: 2 }, "Turned half way round, it fits.")],
  },
  {
    what: "Lines or turns",
    beats: [shapeAlone("k4", "Tap the shape that has order $2$ but no lines of symmetry.", K4, "turn", "A parallelogram fits half way round, but no fold works.")],
    like: [shapeAlone("k4b", `${NOW}Tap the shape with just $1$ line of symmetry.`, K4B, "fold", "It folds onto itself down the middle.")],
  },
  {
    what: "The letters of a word",
    beats: [wordBeat("k5", "Tap every letter that has a line of symmetry.", "PLANET", "fold", "$\\text{A}$ and $\\text{T}$ fold down the middle. $\\text{E}$ folds across.")],
    like: [wordBeat("k5b", `${NOW}Tap every letter with a line of symmetry.`, "FAMOUS", "fold", "$\\text{A}$, $\\text{M}$, $\\text{O}$ and $\\text{U}$ all fold down the middle.")],
  },
]
