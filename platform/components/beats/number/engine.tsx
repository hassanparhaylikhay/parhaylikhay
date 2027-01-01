"use client"

import type { BeatEngine } from "../BeatRunner"
import { graphGeom, graphPoint, moveAim } from "./graph"
import { figDrag } from "./fig"
import { geoAt } from "./geo"
import { movesGeom } from "./moves"
import { statHeld, statPlace, statWant } from "./stats"
import { Choices } from "../Shell"
import { eqCentre } from "../equation"
import { phraseHeight } from "../textsize"
import SentenceView from "./SentenceView"
import Stage from "./Stage"
import { piecesBox, rewrite, written } from "./openboard"
import { keysOf } from "./fracline"
import {
  type Scene, type Layout, createScene, layout, step, resize, pointerDown, pointerMove, pointerUp, typeKey, pick,
  whereTyping, editing, keyRowsOf, FULL_KEYS, DIG_KEYS, PROD_KEYS, DEC_KEYS, CALC_KEYS, CALC_DEC_KEYS, CALC_POW_KEYS, CALC_ROOT_KEYS, CALC_NEG_KEYS, CALC_BR_KEYS, CALC_SQ_KEYS, algKeys, calcOneKeys, ROOT_KEYS, SF_KEYS, SURD_KEYS, numKeyOf, xgridGeom, mbarGeom, mrowDrawn, drawnBox, tilesGeom, tilesHandle, gridGeom, treesGeom, vennGeom, hopsGeom, barsGeom, listsGeom, ptableGeom, stripGeom, nestGeom, ladderGeom, squaresGeom, yearsGeom, yColDrawn, setsGeom, setItemPlaces, scaleGeom, dcolGeom, atilesGeom, tileSize, pullTo, ilineGeom, fmachGeom, curveGeom, seqGeom,
} from "./scene"

/** Is there something typed that the cursor can move in? */
const canMove = (S: Scene) => {
  const i = S.input
  if (!i || i.state === "right" || i.state === "guessed") return false
  return i.kind === "multi" ? i.boxes.some(Boolean) : (i.kind === "num" || i.kind === "alg") && !!i.value
}

/** The keypad key a keyboard key stands for while a line is written on the open board: its letters are themselves, and * is ×. */
const lineKeyOf = (key: string, i: NonNullable<Scene["input"]>): string | null => {
  const vars = i.vars ?? ["x"], ops = i.algOps ?? [], low = key.toLowerCase()
  if (key.length === 1 && vars.includes(key)) return key
  if (low.length === 1 && vars.includes(low)) return low
  if (/^[=<>]$/.test(key)) return key
  if (key === "*") return "×"
  if (key === "^") return ops.includes("xⁿ") ? "xⁿ" : "x²"
  if (key === "#" && ops.includes("x³")) return "x³"
  if (low === "o" && ops.includes("∨")) return "∨"
  if (low === "f" && ops.includes("formula")) return "formula"
  // (typed out as "or", its r is not a root)
  if (low === "r" && i.value.endsWith("∨")) return null
  if (low === "r" && ops.includes("sqrt")) return "sqrt"
  // (s, c, t and p on a keyboard: sin, cos, tan and π)
  const word = { s: "sin", c: "cos", t: "tan", p: "π" }[low]
  if (word && ops.includes(word)) return word
  return /^[a-z]$/i.test(key) ? null : numKeyOf(key)
}

/** The number board (squares in rows, the number square, factor trees, the Venn diagram, number lines, fraction bars), for the shared runner. */
export const numberEngine: BeatEngine<Scene, Layout> = {
  createScene, layout, step, resize, pointerDown, pointerMove, pointerUp, typeKey, Stage,
  cursor: S => (S.drag && S.drag.kind !== "none" ? "grabbing" : statHeld(S) || S.dtable?.tap || S.tiles?.drag || S.venn?.drag || S.nest?.drag || (S.strip?.tap && S.onStripTap) || S.grid?.tap || S.trees?.tap || S.lists?.tap || S.onPCellTap || S.atomTaps || (S.xgrid?.tap && S.onXCellTap) || S.dragAtoms.length || S.hops?.lines.some(l => l.tap || l.probe?.drag) || S.bars?.bars.some(b => b.tap) || (S.mbar?.tap && S.onBlockTap) || (S.years?.tap && S.onYearTap) || S.sets?.drag || (S.sets?.tapRegions && S.onRegionTap) || (S.sets?.tapItems && S.onSetItemTap) || S.scale?.drag || (S.scale?.tap && S.onScalePt) || (S.dcol?.tap && S.onDRowTap) || (S.atiles?.tap && S.onTileTap) || (S.atiles?.pull && S.onPull) || (S.iline?.tap && S.onILineTap) || (S.fmach?.tap && S.onFmTap) || (S.geo?.onTap && S.geo.tap.length) || S.page?.taps.length || (S.graph?.tap && S.onGraph && (S.graph.tap !== "line" || S.lineHover)) ? "pointer" : S.geo?.turn && S.geo.vis.t > 0.5 ? "grab" : "default"),
  keypadKeys: S => (S.input?.pad ? S.input.pad : S.input?.line && S.page ? S.page.kind.keys : S.input?.full && !(S.input.sq || S.input.br || S.input.root || S.input.pow) ? (keyRowsOf(S) >= 3 ? CALC_DEC_KEYS : FULL_KEYS) : S.input?.kind === "alg" ? algKeys(S.input.vars ?? ["x"], S.input.algOps) : S.input?.calc ? (S.input.sq ? CALC_SQ_KEYS : S.input.br ? CALC_BR_KEYS : S.input.root ? CALC_ROOT_KEYS : S.input.pow ? CALC_POW_KEYS : S.input.dec ? (S.input.ops ? calcOneKeys(S.input.ops) : CALC_DEC_KEYS) : S.input.neg ? CALC_NEG_KEYS : CALC_KEYS) : S.input?.kind === "product" ? PROD_KEYS : S.input?.kind === "expr" ? ROOT_KEYS : S.input?.kind === "surd" ? SURD_KEYS : S.input?.boxNeg?.some(Boolean) || S.input?.neg ? SF_KEYS : S.input?.dec || S.input?.boxDec?.some(Boolean) ? DEC_KEYS : DIG_KEYS),
  // in a power, or in a fraction, the key that comes out of it is lit
  keypadLit: S => { if (S.input?.state === "right") return []; const w = whereTyping(S.input); return [...(S.keyHint ?? []), ...(w.power ? ["xⁿ"] : w.frac && w.frac !== "empty" ? ["÷"] : [])] },
  // and ÷ shows where it takes the cursor: down under the line, or out of the fraction
  keypadFaces: S => {
    if (S.input?.state === "right") return {}
    const w = whereTyping(S.input), at = w.power || w.frac === "empty" ? null : w.frac, f: Record<string, "down" | "out"> = {}
    if (at) f["÷"] = at === "top" ? "down" : "out"
    return f
  },
  // (on the open board the green key sends the line: it is never a calculator's =)
  keypadArrow: S => S.input?.kind === "multi" || !!S.input?.line || !!S.input?.pad,
  // the arrow keys move the cursor in what is typed (or between boxes); with nothing typed they step through the lesson
  // (up and down go between the top and the bottom of a fraction)
  keyOf: (key, S) => (key === "ArrowLeft" || key === "ArrowRight" ? (canMove(S) ? (key === "ArrowLeft" ? "left" : "right") : null) : key === "ArrowUp" || key === "ArrowDown" ? (canMove(S) && S.input!.kind === "alg" && S.input!.value.includes("÷") ? (key === "ArrowUp" ? "up" : "down") : null) : S.input?.line ? lineKeyOf(key, S.input) : key === "=" ? null : S.input?.kind === "alg" && S.input.vars?.some(v => v !== v.toLowerCase() && v.toLowerCase() === key.toLowerCase()) ? key.toUpperCase() : numKeyOf(key)),
  debug: {
    layout,
    /** the line as it is being typed, its fractions between their marks, with the cursor as | */
    typing: (S: Scene) => { if (S.input?.kind !== "alg") return null; const { v, at } = editing(S.input); return `${v.slice(0, at)}|${v.slice(at)}` },
    /** the keys that type a line */
    keysOf: (_S: Scene, line: string) => keysOf(line),
    atomAt: (S: Scene, id: string) => eqCentre(S.eq, id),
    labAt: (S: Scene, key: string) => S.labD[key] ?? null,
    /** the open board: the middle of a piece (or pieces) of a line, by the start of its id ("o1R0.") */
    pageAt: (S: Scene, key: string) => { const b = piecesBox(S, key); return b ? [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2] : null },
    /** the tiles' handle, and where it would be for r rows */
    tilesHandle: (S: Scene, r?: number) => {
      const T = S.tiles
      if (!T) return null
      const g = tilesGeom(S, T, drawnBox(S, layout(S), "tiles"))
      const h = tilesHandle(T, g)
      return r === undefined ? h : [h[0], g.top + r * g.s + 16]
    },
    /** a number square's cell */
    cellAt: (S: Scene, v: number) => (S.grid ? gridGeom(S, S.grid, drawnBox(S, layout(S), "grid")).at(v) : null),
    /** how tall a phrase is on this screen */
    phraseH: (S: Scene, text: string) => phraseHeight(text, Math.min(0.92 * S.w, 760) - 40),
    /** a tree's number */
    nodeAt: (S: Scene, id: string) => (S.trees ? S.labD[`n-${id}`] ?? treesGeom(S, S.trees, drawnBox(S, layout(S), "trees")).pos[id] ?? null : null),
    /** the leaf nodes of the trees, with their values */
    leaves: (S: Scene) => (S.trees ? Object.values(S.trees.nodes).filter(n => !n.kids).map(n => ({ id: n.id, v: n.v, ring: n.ring !== undefined })) : []),
    /** a Venn item, and the middle of a region */
    vennItem: (S: Scene, id: string) => S.labD[`vi-${id}`] ?? null,
    vennRegion: (S: Scene, r: "A" | "B" | "M") => {
      if (!S.venn) return null
      const g = vennGeom(S, S.venn, drawnBox(S, layout(S), "venn"))
      return r === "M" ? [g.cx, g.cy] : r === "A" ? [g.A[0] - g.R * 0.45, g.cy] : [g.B[0] + g.R * 0.45, g.cy]
    },
    vennItems: (S: Scene) => S.venn?.items.filter(i => i.gone === undefined).map(i => ({ id: i.id, tex: i.tex, at: i.at })) ?? [],
    /** a number in a list */
    listAt: (S: Scene, row: string, n: number) => {
      const Ls = S.lists
      if (!Ls) return null
      const i = Ls.rows.findIndex(r => r.id === row)
      const j = i < 0 ? -1 : Ls.rows[i].nums.indexOf(n)
      return j < 0 ? null : listsGeom(S, Ls, drawnBox(S, layout(S), "lists")).at(i, j)
    },
    /** a cell of the powers table */
    pcellAt: (S: Scene, r: number, k: number) => {
      const P = S.ptable
      if (!P) return null
      const g = ptableGeom(S, P, drawnBox(S, layout(S), "ptable"))
      return [g.colX(k), g.rowY(r)]
    },
    /** for the walk test: a tree beat's question comes once a number is tapped, so tap the first one that splits */
    prepWalk: (S: Scene) => {
      const T = S.trees
      if (!T?.tap || S.input || !S.onNodeTap) return
      const nd = Object.values(T.nodes).find(n => !n.kids && n.ring === undefined && n.v > 3 && [2, 3, 5, 7].some(p => n.v % p === 0 && n.v !== p))
      if (nd) S.onNodeTap(S, nd.id)
    },
    /** an item of an exam list */
    stripAt: (S: Scene, id: string) => {
      const St = S.strip
      if (!St) return null
      const i = St.items.findIndex(it => it.id === id)
      return i < 0 ? null : stripGeom(S, St, drawnBox(S, layout(S), "strip")).at(i)
    },
    stripItems: (S: Scene) => S.strip?.items.map(it => ({ id: it.id, tex: it.tex })) ?? [],
    /** a number in the families picture, and the middle of a family's own room */
    nestItem: (S: Scene, id: string) => S.labD[`ni-${id}`] ?? null,
    nestRegion: (S: Scene, r: "N" | "Z" | "Q" | "I") => {
      if (!S.nest) return null
      const f = nestGeom(S, S.nest, drawnBox(S, layout(S), "nest")).free[r]
      return [(f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2]
    },
    nestItems: (S: Scene) => S.nest?.items.map(it => ({ id: it.id, tex: it.tex, at: it.at })) ?? [],
    /** a ladder column's value */
    ladderAt: (S: Scene, i: number) => {
      if (!S.ladder) return null
      const g = ladderGeom(S, S.ladder, drawnBox(S, layout(S), "ladder"))
      return [g.x(i), g.botY]
    },
    /** a square of the squares picture */
    squareAt: (S: Scene, id: string) => {
      if (!S.squares) return null
      const p = squaresGeom(S, S.squares, drawnBox(S, layout(S), "squares")).at[id]
      return p ? [p.x + p.s / 2, p.y + p.s / 2] : null
    },
    /** the middle of a cell of the bracket grid ("r-c") */
    xCellAt: (S: Scene, id: string) => {
      const X = S.xgrid
      if (!X) return null
      const g = xgridGeom(S, X, drawnBox(S, layout(S), "xgrid"))
      const [r, c] = id.split("-").map(Number)
      return g.cell(r, c)
    },
    /** a value on a number line */
    lineAt: (S: Scene, id: string, v: number) => {
      const H = S.hops
      if (!H) return null
      const g = hopsGeom(S, H, drawnBox(S, layout(S), "hops"))
      const i = H.lines.findIndex(l => l.id === id)
      return i < 0 ? null : [g.X(H.lines[i], v), g.y(i)]
    },
    /** the middle of an algebra tile */
    tileAt: (S: Scene, id: string) => {
      const x = S.dl[`ta:${id}x`], y = S.dl[`ta:${id}y`]
      const t = S.atiles?.tiles.find(q => q.id === id)
      if (x === undefined || !t || !S.atiles) return null
      const g = atilesGeom(S, S.atiles, drawnBox(S, layout(S), "atiles"))
      const [l, h] = tileSize(S, t)
      return [x + (l * g.u) / 2, y + (h * g.u) / 2]
    },
    /** a point on the inequality line: "v:-3" (a number), "c:2" (a circle), "side:1" (that side of the only circle) */
    /** the middle of a sequence's cell: "row:i" */
    seqAt: (S: Scene, key: string) => {
      if (!S.seq) return null
      const [r, i] = key.split(":")
      const L = layout(S)
      const g = seqGeom(S, S.seq, drawnBox(S, L, "seq"), L)
      return g.rowY[r] === undefined ? null : [g.x(Number(i)), g.rowY[r]]
    },
    /** a world point of the graph on the screen */
    graphAt: (S: Scene, x: number | string, y: number | string) => graphPoint(S, layout(S), Number(x), Number(y)),
    /** how big the graph is drawn, the room it has, and what holds it back: the room's width or height, or the biggest a square may be */
    graphBox: (S: Scene) => {
      if (!S.graph) return null
      const b = drawnBox(S, layout(S), "graph"), G = S.graph, g = graphGeom(S, G, b), out = G.bare === "figure" ? 0 : 1, w = g.W + g.ux * G.xs * out, h = g.H + g.uy * G.ys * out
      return { u: g.ux, w, h, x0: g.X0 - (g.ux * G.xs * out) / 2, y0: g.Y0 - (g.uy * G.ys * out) / 2, box: [b.x0, b.y0, b.x1, b.y1], by: w > b.x1 - b.x0 - 90 ? "width" : h > b.y1 - b.y0 - 90 ? "height" : "cap" }
    },
    /** where a test's finger should be now, on a road the student moves along */
    moveAim: (S: Scene) => moveAim(S, layout(S)),
    /** a part of the figure to drag: where its middle is, and where it goes */
    figDrag: (S: Scene) => figDrag(S, layout(S)),
    /** where to tap for an angle, a line or a point of the geometry figure */
    geoAt: (S: Scene, id: string) => geoAt(S, layout(S), id),
    /** what the people, the table or the pie chart ask a finger to do next */
    statWant: (S: Scene) => statWant(S, layout(S)),
    /** a place of the coordinate plane on the screen, and a word chip picked by its number */
    planeAt: (S: Scene, x: number, y: number) => { const g = movesGeom(S, layout(S)); return g ? g.P(x, y) : null },
    pickAt: (S: Scene, k: number) => pick(S, k),
    statPlace: (S: Scene, id: string) => statPlace(S, layout(S), id),
    /** the end of a tile to drag, and where to */
    pullTo: (S: Scene) => pullTo(S),
    curveAt: (S: Scene, x: string) => {
      if (!S.curve) return null
      return curveGeom(S, S.curve, drawnBox(S, layout(S), "curve")).P(Number(x), 0)
    },
    ilineAt: (S: Scene, hint: string) => {
      if (!S.iline) return null
      const g = ilineGeom(S, S.iline, drawnBox(S, layout(S), "iline"))
      const [k, n] = hint.split(":")
      if (k === "side") { const c = S.iline.ends[0]; return c ? [g.P(c.v)[0] + Number(n) * 53, g.y - 24] : null }
      return g.P(Number(n))
    },
    /** the middle of a function machine box */
    fmAt: (S: Scene, id: string) => {
      if (!S.fmach) return null
      const g = fmachGeom(S, S.fmach, drawnBox(S, layout(S), "fmach"))
      const i = S.fmach.top.findIndex(b => b.id === id)
      return i < 0 ? null : [g.x(i), g.yTop]
    },
    /** where to carry a piece of the working over the = (from the piece, to past the =) */
    crossDrop: (S: Scene) => {
      const id = S.dragAtoms[0]
      const a = id ? eqCentre(S.eq, id) : null, e = eqCentre(S.eq, S.crossEq)
      const on = id && S.dropOn[id] ? eqCentre(S.eq, S.dropOn[id]) : null
      if (a && on) return [a, on]
      if (!a || !e) return null
      const dir = a[0] < e[0] ? 1 : -1
      return [a, [e[0] + dir * S.eq.size * 2.2, e[1]]]
    },
    /** a value on the upright scale, and a point on it */
    scaleAt: (S: Scene, v: number) => (S.scale ? scaleGeom(S, S.scale, drawnBox(S, layout(S), "scale")).P(v) : null),
    scalePt: (S: Scene, id: string) => {
      const q = S.scale?.pts.find(x => x.id === id)
      return S.scale && q ? scaleGeom(S, S.scale, drawnBox(S, layout(S), "scale")).P(q.v) : null
    },
    /** a row of the decimal column */
    drowAt: (S: Scene, id: string) => {
      const D = S.dcol
      const i = D ? D.rows.findIndex(r => r.id === id) : -1
      if (!D || i < 0) return null
      const g = dcolGeom(S, D, drawnBox(S, layout(S), "dcol"))
      return [g.ptX, S.dl[`dr:${id}`] ?? g.y(i)]
    },
    /** the middle of block `i` of a row of the block bars */
    /** the best place inside a region of the Venn board */
    regionAt: (S: Scene, m: number) => {
      const V = S.sets
      if (!V) return null
      return setsGeom(S, V, drawnBox(S, layout(S), "sets")).slots(m, 1, 1)[0] ?? null
    },
    /** where an element of the Venn board is drawn */
    setItemAt: (S: Scene, id: string) => {
      const V = S.sets
      if (!V) return null
      return S.labD[`vs-${id}`] ?? setItemPlaces(V, setsGeom(S, V, drawnBox(S, layout(S), "sets")))[id] ?? null
    },
    /** the middle of a piece of the year chart */
    yearAt: (S: Scene, col: string, j: number) => {
      const Y = S.years
      const c = Y?.cols.find(x => x.id === col)
      if (!Y || !c) return null
      const d = yColDrawn(S, yearsGeom(S, Y, drawnBox(S, layout(S), "years")), c)
      const sg = d?.segs[j]
      return d && sg ? [d.x, (sg.y0 + sg.y1) / 2] : null
    },
    blockAt: (S: Scene, row: string, i: number) => {
      const M = S.mbar
      const r = M?.rows.find(x => x.id === row)
      const d = r ? mrowDrawn(S, row) : null
      if (!M || !r || !d) return null
      const g = mbarGeom(S, M, drawnBox(S, layout(S), "mbar"))
      return [d.x0 + ((i + 0.5) / r.n) * (d.x1 - d.x0), d.y + g.bh / 2]
    },
    /** the probe on a number line: where it is, its range, and the screen place of a value */
    probe: (S: Scene, id: string) => {
      const H = S.hops
      const i = H ? H.lines.findIndex(l => l.id === id) : -1
      if (!H || i < 0 || !H.lines[i].probe) return null
      const g = hopsGeom(S, H, drawnBox(S, layout(S), "hops"))
      const l = H.lines[i], P = l.probe!
      return { v: P.v, lo: P.lo, hi: P.hi, y: g.y(i), xLo: g.X(l, P.lo), xHi: g.X(l, P.hi), x: g.X(l, P.v) }
    },
    /** the middle of part `k` of a bar (counting along its wholes), or of the bar */
    partAt: (S: Scene, id: string, k?: number) => {
      const B = S.bars
      const b = B?.bars.find(x => x.id === id)
      if (!B || !b) return null
      const g = barsGeom(S, B, drawnBox(S, layout(S), "bars"))
      const ys = g.rowsOf[b.id]
      if (k === undefined) return [g.x0 + g.W / 2, ys[0] + g.h / 2]
      const w = Math.floor(k / b.n), j = k % b.n
      return [g.x0 + ((j + 0.5) / b.n) * g.W, ys[Math.min(w, ys.length - 1)] + g.h / 2]
    },
  },
  onDone: S => { if (S.touched) S.flashGood = Math.max(S.flashGood, 0.8) },
  controls: (S, L) => (
    S.sent ? (S.vis.chips.t > 0.5 && !(S.wait && S.vis.chips.v < 0.3) ? <SentenceView key={S.beatStart} S={S} L={L} /> : null) : S.choice && S.vis.chips.t > 0.5 && !(S.wait && S.vis.chips.v < 0.3) ? <Choices top={L.chipsY - 22} span={L.col} options={S.choice.options} picked={S.choice.picked} state={S.choice.state} wrongAt={S.choice.wrongAt} answer={S.choice.answer} onPick={k => pick(S, k)} /> : null
  ),
}

/** The same board for the algebra and graph lessons: every number pad is the full one (digits, a point, + − × ÷), so a pad never says what the answer is made of. */
export const algebraEngine: typeof numberEngine = {
  ...numberEngine,
  createScene: () => { const S = createScene(); S.fullPad = true; return S },
  // a lesson left halfway: the student's own lines on the open board come back with them
  place: { keep: written, restore: rewrite },
}

/** The open board, where the student writes lines of their own: there is always a hint for a stuck student, so the arrow never comes up just because time has passed. */
export const openEngine: typeof numberEngine = { ...algebraEngine, freeFallback: null }
