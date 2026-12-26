/**
 * What the statistics lessons (Unit 9) share: beats done on the pictures of
 * people, tables and pie charts. The student taps a person, a box or a line
 * of a table; sorts things in one at a time; types into the table itself;
 * pulls the bars of a chart up; or turns a line round a pie chart.
 */

import type { Vec } from "../geometry"
import type { ENode } from "../equation"
import { type Beat, type Walk, look, room } from "./kit"
import { type Scene, type VisKey, boxVal, later, layout, resetBeat, say, startInput, CHALK, YELLOW } from "./scene"
import { speak } from "./openboard"
import { type PDot, type PeopleSpec, people } from "./people"
import { type DCell, type DTableSpec, cells, dtable } from "./dtable"
import { proTol } from "./pie"

// ── the room ─────────────────────────────────────────────────────────────

/** Picture only. */
export const pic = (S: Scene) => { resetBeat(S); room(S, false, 0) }
/** A picture with a line to type under it (beside it, with the keys, on a wide screen). */
export const keys = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, true, eq, undefined, true) }
/** A table to type into: the keys, and no line of working. */
export const inTable = (S: Scene) => { resetBeat(S); room(S, true, 0, undefined, true) }

// ── taps ─────────────────────────────────────────────────────────────────

/** Nothing on the pictures is to be touched any more. */
export function still(S: Scene) {
  if (S.people) { S.people.tap = null; S.people.drag = []; S.people.grip = null; S.people.want = undefined }
  if (S.dtable) { S.dtable.tap = null; S.dtable.want = undefined }
  if (S.pie) { S.pie.tap = false; S.pie.hand = null; S.pie.want = undefined }
  if (S.graph) { S.graph.tap = null; S.graph.want = undefined }
}
/** Whatever is tapped on the pictures (a dot, a box, a row, "row:head", a sector) goes to `fn`; a dot let go over a box is that box. */
function hook(S: Scene, fn: (S: Scene, key: string) => void) {
  if (S.people?.tap) S.people.onTap = fn
  if (S.people?.drag.length) S.people.onDrop = (S2, _id, box) => { if (box) fn(S2, box) }
  const T = S.dtable
  if (T?.tap) T.onTap = (S2, r, h) => fn(S2, T.tap === "row" ? r : `${r}:${h}`)
  if (S.pie?.tap) S.pie.onTap = fn
  // (a graph: an area by its name, a part of a line "line:part", a place "x,y")
  if (S.graph?.tap) S.onGraph = (S2, h) => fn(S2, h.area ?? (h.line !== undefined ? `${h.line}:${h.seg}` : `${h.x},${h.y}`))
}
/** A slip on the picture: what is wrong, and from the third one the next hint. */
export const slipper = (walk?: Walk) => {
  let n = 0
  return (S: Scene, text: string) => {
    const hint = ++n >= 3 && walk?.length ? walk[Math.min(n - 3, walk.length - 1)] : null
    hint?.show?.(S)
    say(S, hint ? hint.say : text, hint ? "calm" : "wrong", hint ? 600 : 4.4)
    // (a hint is help too: the check counts it)
    S.got.add("slipped")
  }
}
const good = (S: Scene) => { S.note = null; S.flashGood = 1; S.touched = "graph" }

/** Tap the right thing on the picture: `check` says true, or what is wrong. `need`: that many of them, in any order. */
export function tapOn(id: string, text: string, board0: (S: Scene) => void, o: {
  check: (S: Scene, key: string) => true | string
  then?: (S: Scene, key: string) => void
  walk?: Walk
  wait?: number
  need?: number
  /** what counts as the same thing (two bars of one day) */
  as?: (key: string) => string
  /** marks what has been found so far */
  each?: (S: Scene, found: string[]) => void
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const slip = slipper(o.walk), found: string[] = []
      const on = (S2: Scene, key0: string) => {
        const key = o.as?.(key0) ?? key0
        if (S2.got.has("tapped") || found.includes(key)) return
        const r = o.check(S2, key)
        if (r !== true) { slip(S2, r); return }
        good(S2)
        found.push(key)
        o.each?.(S2, found)
        if (S2.graph?.want) S2.graph.want = S2.graph.want.filter(w => !found.includes(w))
        if (found.length < (o.need ?? 1)) { hook(S2, on); return }
        S2.got.add("tapped")
        o.then?.(S2, key)
        still(S2)
      }
      hook(S, on)
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 2600,
  }
}

/** One thing to put in its place. */
export interface Put { want: string; /** what to say for a wrong place */ slip: string | ((got: string) => string); /** said where the phrase is, once it is in */ says?: string }
/**
 * Things go to their places one at a time: item i is shown, and the student taps the box or the row it belongs to (or
 * carries it there). After the student's own ones the rest go in by themselves: `rest` starts that, and says how many
 * seconds it takes.
 */
export function oneByOne(id: string, text: string, board0: (S: Scene) => void, o: {
  puts: Put[]
  show: (S: Scene, i: number) => void
  rest?: (S: Scene) => number
  /** said as the rest go in */
  restSays?: string
  then?: (S: Scene) => void
  walk?: Walk
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const slip = slipper(o.walk)
      let i = 0
      const up = (S2: Scene) => {
        o.show(S2, i)
        const w = o.puts[i].want
        if (S2.people?.tap === "box") S2.people.want = `box:${w}`
        if (S2.dtable?.tap) S2.dtable.want = w
        hook(S2, on)
      }
      const on = (S2: Scene, key: string) => {
        if (S2.got.has("placed") || i >= o.puts.length) return
        const p = o.puts[i]
        if (key !== p.want) { slip(S2, typeof p.slip === "string" ? p.slip : p.slip(key)); return }
        good(S2)
        if (p.says) speak(S2, p.says)
        i++
        if (i < o.puts.length) { up(S2); return }
        o.show(S2, i)
        still(S2)
        later(S2, 0.7, S3 => {
          if (o.restSays) speak(S3, o.restSays)
          const secs = o.rest?.(S3) ?? 0
          still(S3)
          later(S3, secs, S4 => { o.then?.(S4); S4.got.add("placed") })
        })
      }
      up(S)
      look(S)
    },
    done: S => S.got.has("placed"),
    advanceAfter: o.wait ?? 1800,
  }
}

// ── typing into the table ────────────────────────────────────────────────

/** The student fills in cells of the table that is up, in this order. A wrong one is named by `why` (the first that is wrong). */
export function fillTable(id: string, text: string, board0: (S: Scene) => void, o: {
  /** the cells, "row:head" */
  at: string[]
  want: number[]
  why: (S: Scene, vals: number[], i: number) => string
  walk: Walk
  then?: (S: Scene) => void
  tol?: number
  wait?: number
  /** a line of working by the table */
  eq?: (S: Scene) => ENode
  /** the row and the column of the cell being typed in are lit */
  guide?: boolean
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      cells(S, Object.fromEntries(o.at.map((k, i) => [k, { box: i, tex: String(o.want[i]) }])))
      const near = (v: number, i: number) => Math.abs(v - o.want[i]) <= (o.tol ?? 0) + 1e-9
      startInput(S, {
        kind: "multi", boxes: o.at.map(() => ""), answer: o.want[0], typed: o.want.join("\n").replace(/-/g, "−"),
        boxDec: o.at.map(() => true), boxNeg: o.at.map(() => true),
        check: (S2, inp) => {
          const vals = inp.boxes.map(boxVal), bad = vals.findIndex((v, i) => !near(v, i))
          return bad < 0 ? { v: "right" } : { v: "wrong", say: o.why(S2, vals, bad), ok: vals.flatMap((v, i) => (near(v, i) ? [i] : [])) }
        },
        // (what they typed stays in the table as its own numbers)
        onRight: S2 => { S2.touched = "graph"; cells(S2, Object.fromEntries(o.at.map((k, i) => [k, { tex: String(boxVal(S2.input!.boxes[i])), state: "ok" }]))); o.then?.(S2) },
      })
      if (o.eq) S.eqFn = o.eq
      look(S, [...(o.eq ? (["eq"] as VisKey[]) : []), "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: o.wait ?? 2800,
    walk: o.walk,
  }
}

// ── pulling bars up ──────────────────────────────────────────────────────

/** Bars pulled to their heights one after another: `draw` puts the chart up with these heights (`k`: the one being pulled). */
export function pullBars(id: string, text: string, board0: (S: Scene) => void, o: {
  want: number[]
  draw: (S: Scene, hs: number[], k: number | null) => void
  /** the bars that are up already */
  from?: (number | null)[]
  why: (v: number, k: number) => string
  walk?: Walk
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const hs = o.want.map((_, i) => o.from?.[i] ?? 0), todo = o.want.flatMap((_, i) => (o.from?.[i] == null ? [i] : []))
      const slip = slipper(o.walk)
      // (the bar being pulled has the graph's handle, or, round a pile of people, their grip)
      const put = (S2: Scene, k: number | null) => {
        o.draw(S2, [...hs], k)
        if (S2.people?.grip && k !== null) { S2.people.onGrip = (S3, v, done) => pull(S3, v, done); S2.people.want = `grip:${o.want[k]}` }
      }
      const up = (S2: Scene) => { put(S2, todo[0] ?? null); S2.vals.handleWant = o.want[todo[0]] }
      S.onGraphDrag = (S2, what, v, done) => { if (what === "handle") pull(S2, v, done) }
      const pull = (S2: Scene, v: number, done: boolean) => {
        if (S2.got.has("dragged") || !todo.length) return
        const k = todo[0]
        hs[k] = v
        put(S2, k)
        if (!done) return
        if (Math.abs(v - o.want[k]) > 1e-9) { slip(S2, o.why(v, k)); return }
        good(S2)
        todo.shift()
        if (todo.length) { up(S2); return }
        S2.got.add("dragged")
        put(S2, null)
        o.then?.(S2)
      }
      up(S)
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("dragged"),
    advanceAfter: o.wait ?? 2400,
  }
}

// ── the line that turns round a pie chart ────────────────────────────────

/** The student turns the line on the pie chart that is up (its `hand`) to an angle: right to the nearest degree or two, as on paper. */
export function turnTo(id: string, text: string, board0: (S: Scene) => void, o: {
  /** where the line should stand, clockwise from the top */
  want: number
  /** it can stand here just as well (the sectors that are left, the other way round) */
  or?: number
  /** what to say, from how far it has been turned from the line it starts at */
  why: (S: Scene, turned: number) => string
  from: number
  then?: (S: Scene, other: boolean) => void
  walk?: Walk
  wait?: number
  live?: (S: Scene, turned: number) => void
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const slip = slipper(o.walk)
      if (S.pie) {
        S.pie.want = `h:${o.want}`
        S.pie.onHand = (S2, at, done) => {
          if (S2.got.has("dragged")) return
          o.live?.(S2, at - o.from)
          if (!done) return
          const tol = proTol(S2, layout(S2)), other = o.or !== undefined && Math.abs(at - o.or) <= tol
          if (Math.abs(at - o.want) > tol && !other) { slip(S2, o.why(S2, at - o.from)); return }
          good(S2)
          S2.got.add("dragged")
          still(S2)
          o.then?.(S2, other)
        }
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("dragged"),
    advanceAfter: o.wait ?? 2600,
  }
}

// ── pictures used again and again ────────────────────────────────────────

/** A printed list, `per` to a line from the top left: what is on each item, the ones crossed off, the one looked at. */
export function listed(items: (string | number)[], per: number, o: { wide?: number; words?: boolean; done?: number | ((i: number) => boolean); lit?: number; col?: (i: number) => string | undefined; op?: (i: number) => number | undefined; id?: string } = {}): { dots: PDot[]; view: PeopleSpec["view"] } {
  const wide = o.wide ?? (o.words ? 3 : 1.7), rows = Math.ceil(items.length / per)
  const off = (i: number) => (typeof o.done === "function" ? o.done(i) : i < (o.done ?? 0))
  return {
    dots: items.map((t, i) => ({
      id: `${o.id ?? "it"}${i}`, at: [(i % per + 0.5) * wide, rows - 0.5 - Math.floor(i / per)] as Vec, bare: true, wide: wide * 0.94, ...(o.words ? { word: String(t) } : { tex: String(t) }),
      cross: off(i), col: o.col?.(i) ?? CHALK, ring: o.lit === i ? YELLOW : undefined, op: o.op?.(i),
    })),
    view: [0, per * wide, 0, rows],
  }
}
/** Put a printed list up. */
export const list = (S: Scene, ...a: Parameters<typeof listed>) => { const { dots, view } = listed(...a); return people(S, { dots, view, r: 0.5 }) }

/** The rows of a table that go in one after another, a number of tally marks at a time: how many each has after the first `n` items. */
export const tallied = (rows: string[], n: number) => Object.fromEntries([...new Set(rows)].map(r => [r, rows.slice(0, n).filter(x => x === r).length]))

/** Say something a little later, unless the beat has moved on. */
export const sayLater = (S: Scene, secs: number, text: string) => later(S, secs, S2 => speak(S2, text))
export { speak, cells, dtable, people }
export type { DCell, DTableSpec, PDot, PeopleSpec }
