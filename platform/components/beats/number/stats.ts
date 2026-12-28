/**
 * The pictures of Unit 9 (people, tables of data, pie charts), as the board
 * meets them: one call each for drawing their words, moving them on, and what
 * a finger does to them.
 */

import type { Vec } from "../geometry"
import type { Lab, Layout, Scene } from "./scene"
import { dtableBox, dtableLabels, dtableNeed, dtableStep, dtableTap, dtableWant } from "./dtable"
import { movesDown, movesHeld, movesLabels, movesMove, movesStep, movesTap, movesUp, movesWant } from "./moves"
import { peopleBox, peopleDown, peopleHeld, peopleLabels, peopleMove, peopleNeed, peopleStep, peopleTap, peopleUp, peopleWant } from "./people"
import { pieDown, pieHeld, pieLabels, pieMove, pieNeed, pieStep, pieTap, pieUp, pieWant } from "./pie"

const up = (p: { vis: { t: number } } | null) => !!p && p.vis.t > 0.5

export function statLabels(S: Scene, L: Layout, out: Lab[]) { movesLabels(S, L, out); peopleLabels(S, L, out); dtableLabels(S, L, out); pieLabels(S, L, out) }
export function statStep(S: Scene, ez: (key: string, to: number, f?: number) => void) { movesStep(S, ez); peopleStep(S, ez); dtableStep(S, ez); pieStep(S, ez) }
/** (a Venn diagram with people or numbers all over it needs room too) */
const setsNeed = (S: Scene) => { const V = S.sets; return V?.steady && V.vis.t > 0.5 ? (V.shape === "three" ? (S.w < 700 ? 172 : 190) : S.w < 700 ? 135 : 165) + (V.drag ? 40 : 0) : 0 }
/** The height a phone needs for them (0: none is up). */
export const statNeed = (S: Scene) => setsNeed(S) + (up(S.people) ? peopleNeed(S) : 0) + (up(S.dtable) ? dtableNeed(S) : 0) + (up(S.pie) ? pieNeed(S) : 0)
export const statHeld = (S: Scene) => movesHeld(S) || peopleHeld(S) || pieHeld(S)

export function statDown(S: Scene, p: Vec, L: Layout, touch: boolean): Scene["drag"] {
  const what = movesDown(S, p, L, touch)
  if (what) return { kind: "moves", what, moved: 0 }
  const id = peopleDown(S, p, L, touch)
  if (id) return { kind: "people", what: id, p, start: p, moved: 0 }
  return pieDown(S, p, L, touch) ? { kind: "pie", moved: 0 } : null
}
export function statMove(S: Scene, p: Vec, L: Layout): boolean {
  const d = S.drag
  if (d?.kind === "moves") { d.moved += 1; movesMove(S, d.what, p, L); return true }
  if (d?.kind === "people") { d.p = p; d.moved = Math.max(d.moved, Math.hypot(p[0] - d.start[0], p[1] - d.start[1])); peopleMove(S, d.what, p, L); return true }
  if (d?.kind === "pie") { d.moved += 1; pieMove(S, p); return true }
  return false
}
/** (called when the drag is over: `d` is what it was) */
export function statUp(S: Scene, d: NonNullable<Scene["drag"]>, L: Layout): boolean {
  if (d.kind === "moves") { movesUp(S, d.what); return true }
  if (d.kind === "people") { peopleUp(S, d.what, d.p, d.moved, L); return true }
  if (d.kind === "pie") { pieUp(S); return true }
  return false
}
export const statTap = (S: Scene, p: Vec, L: Layout, touch: boolean) => movesTap(S, p, L) || peopleTap(S, p, L, touch) || dtableTap(S, p, L) || pieTap(S, p, L)
/** For the tests: where a thing on the pictures is (a dot, a box, a row, "row:head", a sector). */
export function statPlace(S: Scene, L: Layout, id: string): Vec | null {
  const at = (P: { want?: string } | null, w: string, f: () => { tap?: Vec } | null) => { if (!P) return null; const was = P.want; P.want = w; const r = f(); P.want = was; return r?.tap ?? null }
  return at(S.people, `dot:${id}`, () => peopleWant(S, L)) ?? at(S.people, `box:${id}`, () => peopleWant(S, L)) ?? at(S.dtable, id, () => dtableWant(S, L)) ?? at(S.pie, `s:${id}`, () => pieWant(S, L))
}
/** Which answer box of the table (or of a grid) a finger is on (-1: none). */
export const statBox = (S: Scene, p: Vec, L: Layout) => { const i = dtableBox(S, p, L); return i >= 0 ? i : peopleBox(S, p, L) }
/** For the tests: what the pictures ask a finger to do next. */
export const statWant = (S: Scene, L: Layout): { tap?: Vec; from?: Vec; to?: Vec; path?: Vec[] } | null => movesWant(S, L) ?? peopleWant(S, L) ?? dtableWant(S, L) ?? pieWant(S, L)
