"use client"

import type { BeatEngine } from "../BeatRunner"
import { Choices } from "../Shell"
import { eqCentre } from "../equation"
import Stage from "./Stage"
import {
  type Scene, type Layout, createScene, layout, step, resize, pointerDown, pointerMove, pointerUp, typeKey, pick,
  DEC_KEYS, FRAC_KEYS, decKeyOf, drawn, xOf, lineOf, blocksOf, wholeRects, ptOf, cellCentre, rectCorner, sumRowBox,
} from "./scene"
import { wantAt } from "./colsum"
import { divWant } from "./divsum"

/** The decimals board (number lines, blocks, the place value table), for the shared runner (BeatRunner.tsx). */
export const decimalsEngine: BeatEngine<Scene, Layout> = {
  createScene, layout, step, resize, pointerDown, pointerMove, pointerUp, typeKey, Stage,
  cursor: S => (S.drag && S.drag.kind !== "pan" ? "grabbing" : S.onLineTap || S.atomTaps || S.dragAtoms.length || S.table?.slide || (S.table?.sum?.move && !S.table.sum.move.done && !S.table.sum.move.locked) || S.blocks.some(b => b.drag) || S.lines.some(l => l.pts.some(p => p.drag)) ? "pointer" : "default"),
  keypadKeys: S => (S.input?.kind === "frac" || S.input?.kind === "cols" ? FRAC_KEYS : DEC_KEYS),
  keypadLit: S => S.keyHint,
  keyOf: decKeyOf,
  debug: {
    layout,
    /** the screen point of a value on a line */
    lineAt: (S: Scene, id: string, v: number) => {
      const l = lineOf(S, id)
      if (!l) return null
      const D = drawn(S, layout(S))
      return D.lines[id] ? [xOf(S, D, l, v), D.lines[id].y] : null
    },
    /** where a draggable point is */
    ptAt: (S: Scene, id: string, pt: string) => {
      const l = lineOf(S, id), p = ptOf(S, id, pt)
      if (!l || !p) return null
      const D = drawn(S, layout(S))
      return [xOf(S, D, l, p.vD), D.lines[id].y]
    },
    /** the middle of the small square that lights `n` hundredths (or the strip, for strips) */
    blockAt: (S: Scene, id: string, n: number) => {
      const b = blocksOf(S, id)
      if (!b) return null
      const D = drawn(S, layout(S))
      const R = wholeRects(S, D, b)
      const i = Math.min(R.length - 1, Math.floor((n - 1) / 100)), r = R[i], m = n - 1 - i * 100
      const col = Math.floor(m / 10), rw = b.step >= 10 ? 4.5 : m % 10
      const cw = (r.x1 - r.x0) / 10, rh = (r.y1 - r.y0) / 10
      return [r.x0 + (col + 0.5) * cw, r.y1 - (rw + 0.5) * rh]
    },
    atomAt: (S: Scene, id: string) => eqCentre(S.eq, id),
    /** a table cell's middle (row index; the answer row is the number of rows) */
    cellAt: (S: Scene, i: number, k: number) => cellCentre(S, i, k),
    /** the digit a column sum wants now (null: it needs a swap first) */
    colWant: (S: Scene) => {
      if (S.table?.div) { const w = divWant(S); return w ? w.q : null }
      const sm = S.table?.sum
      if (!sm || sm.at === null) return null
      const w = wantAt(sm, sm.at)
      return w ? w.d : null
    },
    labAt: (S: Scene, key: string) => S.labD[key] ?? null,
    /** for the walk test: a sum waiting to be lined up is lined up, as if the student had carried it in */
    prepWalk: (S: Scene) => {
      const mv = S.table?.sum?.move
      if (!mv || mv.done || mv.locked) return
      mv.off = [0, 0]
      S.onSumDrop?.(S, true, 0, 0)
    },
    /** the middle of a column sum's second number now, or (with `cols`) where it would be that many columns from its place in its row */
    sumRowAt: (S: Scene, cols?: number) => {
      const T = S.table, tb = drawn(S, layout(S)).table
      if (!T || !tb) return null
      const r = cols === undefined ? sumRowBox(T, tb) : sumRowBox(T, tb, [cols * tb.colW, 0])
      return r ? [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2] : null
    },
    /** where a block set's rectangle corner would be for a w by h rectangle (tenths) */
    cornerAt: (S: Scene, id: string, w: number, h: number) => {
      const b = blocksOf(S, id)
      if (!b) return null
      const r = wholeRects(S, drawn(S, layout(S)), b)[0]
      return [r.x0 + (w / 10) * (r.x1 - r.x0), r.y1 - (h / 10) * (r.y1 - r.y0)]
    },
    /** where the corner is now */
    cornerNow: (S: Scene, id: string) => { const b = blocksOf(S, id); return b ? rectCorner(S, drawn(S, layout(S)), b) : null },
    /** every whole of every block set showing, on the screen */
    blockRects: (S: Scene) => { const D = drawn(S, layout(S)); return S.blocks.filter(b => b.vis.t > 0.5).flatMap(b => wholeRects(S, D, b)) },
  },
  onDone: S => { if (S.touched) S.flashGood = Math.max(S.flashGood, 0.8) },
  controls: (S, L) => (
    S.choice && S.vis.chips.t > 0.5 ? <Choices top={L.chipsY - 22} options={S.choice.options} picked={S.choice.picked} state={S.choice.state} wrongAt={S.choice.wrongAt} answer={S.choice.answer} onPick={k => pick(S, k)} /> : null
  ),
}
