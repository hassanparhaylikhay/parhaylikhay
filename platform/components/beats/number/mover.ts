/**
 * The student makes the graph: they move someone along a road (or set a car's
 * speed) while time runs, and the line draws itself from what they do.
 *
 * `moveIt` is the beat. Time starts when they take hold, and a graph's width
 * takes `dur` seconds. Left alone, the walker stays where it is, so the line
 * goes flat by itself. At the end `judge` looks at the line they made: it says
 * what they did, or what to change for another go. `target` is a line for them
 * to match; stuck, they can watch it done.
 */

import { type Vec, clamp } from "../geometry"
import { type Beat, look } from "./kit"
import type { GMove, GraphSpec } from "./graph"
import { graph } from "./graph"
import { type Scene, QUIET, YELLOW, say } from "./scene"
import { speak } from "./openboard"

export interface Judged { ok: boolean; say: string }
export interface MoveBeat {
  /** the empty graph: its road's line is the student's own, "you" */
  board: Omit<GraphSpec, "road">
  mode: "dist" | "speed"
  names: [string, string]
  dur?: number
  /** a line to match */
  target?: Vec[]
  judge: (pts: Vec[]) => Judged
  wait?: number
}
const heightAt = (pts: Vec[], x: number) => {
  const i = pts.findIndex(p => p[0] >= x)
  if (i < 0) return pts[pts.length - 1][1]
  if (i === 0) return pts[0][1]
  const [a, b] = [pts[i - 1], pts[i]]
  return b[0] - a[0] < 1e-9 ? b[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
}

/** Where the student's line leaves the one to match, said for the first part that goes wrong (or null). */
export function offTarget(pts: Vec[], T: Vec[], H: number, W: { still: string; more: string; less: string; back: string }): string | null {
  for (let i = 0; i + 1 < T.length; i++) {
    const [xa, ya] = T[i], [xb, yb] = T[i + 1], rise = yb - ya, pad = (xb - xa) * 0.18
    const mine = heightAt(pts, xb - pad * 0.3) - heightAt(pts, xa + pad), want = rise * 0.85
    if (Math.abs(rise) < 1e-9) { if (Math.abs(mine) > 0.16 * H) return W.still }
    else if (rise > 0) { if (mine < 0.45 * want) return W.more; if (heightAt(pts, xb) > yb + 0.22 * H) return W.less }
    else if (mine > 0.45 * want) return W.back
  }
  return null
}

export function moveIt(id: string, text: string, room0: (S: Scene) => void, o: MoveBeat): Beat {
  const B = o.board, dur = o.dur ?? 10, H = B.y1 - B.y0
  const aim = (x: number) => (o.target ? (heightAt(o.target, x) - B.y0) / H : o.mode === "dist" ? (x < B.x0 + (B.x1 - B.x0) * 0.4 ? (1.8 * (x - B.x0)) / (B.x1 - B.x0) : x < B.x0 + (B.x1 - B.x0) * 0.65 ? 0.72 : 0.72 - (1.6 * (x - B.x0 - (B.x1 - B.x0) * 0.65)) / (B.x1 - B.x0)) : x < B.x0 + (B.x1 - B.x0) * 0.35 ? (1.8 * (x - B.x0)) / (B.x1 - B.x0) : 0.63)
  let M: GMove, shown = 0, overAt = 0
  const start = (): Vec[] => [[B.x0, B.y0], [B.x0, B.y0]]
  const line = (S: Scene) => S.graph?.lines.find(l => l.id === "you")
  const again = (S: Scene, auto: boolean) => { Object.assign(M, { to: 0, now: 0, t0: auto ? S.time : null, pts: start(), over: false, auto, last: S.time }); const l = line(S); if (l) { l.pts = M.pts; l.col = auto ? QUIET : YELLOW } }
  return {
    id, say: text,
    enter: S => {
      room0(S)
      graph(S, { ...B, lines: [...(B.lines ?? []), ...(o.target ? [{ id: "goal", pts: o.target, col: "#7a7875", dash: true, dur: 1.6, at: 0.3 }] : []), { id: "you", pts: start(), col: YELLOW, at: -99, dur: 0.01 }], road: { line: "you", mode: o.mode, names: o.names, col: YELLOW } })
      M = { to: 0, now: 0, t0: null, dur, pts: start(), over: false, auto: false, open: true, last: S.time, aim }
      shown = 0
      S.graph!.move = M
      S.graph!.lines.find(l => l.id === "you")!.pts = M.pts
      S.onGraphDrag = (S2, what, _v, done) => {
        if (what !== "move" || done || M.auto) return
        if (M.over) again(S2, false)
        if (M.t0 === null) { M.t0 = S2.time; M.last = S2.time; S2.note = null }
      }
      S.tick = S2 => {
        if (S2.graph) S2.graph.move = M
        const dt = Math.min(0.1, S2.time - M.last), l = line(S2)
        M.last = S2.time
        if (M.over || M.t0 === null) {
          // after a wrong go the walker goes back to the start by itself
          if (M.over && M.open && S2.time - overAt > 1.4 && S2.drag === null) { M.to = 0; M.now += (0 - M.now) * (1 - Math.exp(-3 * dt)) }
          return
        }
        const x = Math.min(B.x1, B.x0 + ((S2.time - M.t0) / dur) * (B.x1 - B.x0))
        if (M.auto) M.to = clamp(aim(x), 0, 1)
        M.now += (M.to - M.now) * (1 - Math.exp(-14 * dt))
        M.pts.push([x, B.y0 + M.now * H])
        if (l) { l.pts = M.pts; l.t0 = -99 }
        if (x < B.x1) return
        M.over = true
        overAt = S2.time
        if (M.auto) { again(S2, false); say(S2, "Now you try.", "calm", 600); return }
        const J = o.judge(M.pts)
        if (J.ok) { M.open = false; speak(S2, J.say); S2.got.add("played"); S2.flashGood = 1 }
        else { S2.got.add("slipped"); if (l) l.col = QUIET; say(S2, J.say, "wrong", 600) }
      }
      look(S)
    },
    done: S => S.got.has("played"),
    advanceAfter: o.wait ?? 5600,
    help: {
      label: "Show me how",
      when: S => M.open && !M.auto && (M.over ? S.time - overAt > 3 && S.got.has("slipped") : M.t0 === null && S.time - S.beatStart > 16 + shown * 20),
      act: S => { shown++; S.got.add("slipped"); again(S, true); say(S, "Watch it, then try it yourself.", "calm", 600) },
    },
  }
}
