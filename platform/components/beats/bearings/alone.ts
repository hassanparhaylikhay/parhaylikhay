/**
 * Questions done alone with the real tools. Nothing is set up: the protractor
 * (or the ruler) lies off the figure and the answer box is already open. The
 * student carries it, turns it, decides which row to read, and types what
 * they find, or slides its pencil and rules the line. Show me how lays the
 * tool down for them, one step at a time, and never says the answer.
 */

import { op, atom, row } from "../equation"
import type { WalkStep } from "../walk"
import type { Vec } from "../geometry"
import { type Scene, BLUE, YELLOW, addSeg, along, brgText, diff, norm, protGeom, say, later, toWorld } from "./scene"
import { type Beat, type MapSpec, askNum, brgArc, leftArc, look, mapBoard, pulseArcs, withProt, withRuler } from "./scale-kit"
import { type Fig, angArc, angArcTo, armBrg, protRoom, protWays } from "./angle-kit"

/** Its 0 goes on North, and its half circle over the side the line is on. */
const sideOf = (brg: number): 0 | 180 => (brg <= 180 ? 0 : 180)

/** Lay the protractor on a place for the student (Show me how), the row to read lit or not. */
function layProt(S: Scene, at: string, rot: number, lit = false, spot?: number) {
  const P = S.prot
  if (!P) return
  Object.assign(P, { c: [...S.P[at]] as Vec, on: at, rot, lit: lit ? (rot === 0 ? "outer" : "inner") : null, find: undefined, spot })
}

/** It lies off the drawing, ready to be picked up. */
function restProt(S: Scene, M: MapSpec) { const rot = M.rest ?? 40; withProt(S, M, { rot }); S.protRestRot = rot }

/** Once it lies on North but over the wrong side, a quiet word about which way round it goes. */
function wrongSide(S: Scene, at: string, rot: 0 | 180, it: string) {
  const P = S.prot
  if (!P || S.drag || S.got.has("side") || P.on !== at || P.rot !== 180 - rot) return
  S.got.add("side")
  say(S, `${it} on the ${rot ? "left" : "right"} of North. Turn the protractor round to that side.`, "calm", 4)
  later(S, 7, S2 => S2.got.delete("side"))
}

const near = (v: number) => [v, v - 1, v + 1]
const slip = (v: number, text: string) => near(v).map(x => ({ v: x, say: text }))

/** Measure the bearing of a place from `on`. `line`: the line that is read, "AB". */
export function bearingAlone(id: string, say0: string, M: MapSpec, on: string, brg: number, line: string): Beat {
  const rot = sideOf(brg), left = 360 - brg
  const row0 = "Use the row that starts at $0$ on the North line."
  const steps: WalkStep<Scene>[] = [
    { say: `Put the protractor's centre on $${on}$, with its $0$ on the North line.`, show: S => layProt(S, on, rot) },
    { say: "Find the row of numbers that starts at $0$ on the North line.", show: S => { layProt(S, on, rot, true); S.prot!.find = 0 } },
    { say: `Follow that row round to where $${line}$ crosses the edge.`, show: S => layProt(S, on, rot, true, brg) },
  ]
  if (rot) steps.push({ say: "That's the angle on the left. The two angles make $360^\\circ$, so take it away.", tex: "360 - \\;?", show: S => { S.arcs = S.arcs.filter(a => !a.id.startsWith("l-")); leftArc(S, on, brg, ""); pulseArcs(S, `b-${on}`, `l-${on}`) } })
  return askNum(id, say0, S => {
    mapBoard(S, M, { prot: on })
    brgArc(S, on, brg, "?")
    restProt(S, M)
    S.tick = S2 => {
      const P = S2.prot
      if (!P || S2.input?.state === "right") return
      const laid = P.on === on && P.rot === rot && !S2.drag
      // the place to read glows once it is laid; which row to read is for the student to say
      P.spot = laid ? brg : undefined
      wrongSide(S2, on, rot, "The line is")
    }
  }, {
    name: "\\text{Bearing}", answer: brg, three: true, tol: 1, near: 4, nearSay: `Close. Look again where $${line}$ crosses the edge.`,
    slips: rot
      ? [...slip(left, "That's the angle on the left of North. A bearing goes clockwise, the long way round."), ...slip(180 - left, `That's the other row. ${row0}`), ...slip(180 + left, "Start at $0$ on the North line, then take that angle from $360^\\circ$.")]
      : [...slip(180 - brg, `That's the other row. ${row0}`), ...slip(360 - brg, "That's the way round to the left. A bearing goes clockwise.")],
    walk: steps,
    then: S => { S.arcs = S.arcs.map(a => (a.id === `b-${on}` ? { ...a, tex: `${brgText(Number(S.input!.value))}^\\circ`, pulse: false } : a)) },
  })
}

/** Draw the line from a place on a bearing: the protractor laid, its pencil slid to the number, the line ruled through the mark. */
export function lineAlone(id: string, say0: string, M: MapSpec, at: string, target: number, far: number, extra: (S: Scene) => void = () => {}): Beat {
  const rot = sideOf(target), end = `${at}${target}`, start = rot + 15
  // the same number on the other row (or, past 180°, the bearing less 180° on this one)
  const other = norm(rot ? 540 - target : 180 - target)
  const read = rot ? 360 - target : target
  return {
    id, say: say0,
    enter: S => {
      mapBoard(S, M, { prot: at })
      extra(S)
      restProt(S, M)
      let said = start
      S.tick = S2 => {
        const P = S2.prot
        if (!P || S2.got.has("marked")) return
        if (P.on !== at || P.rot !== rot) {
          P.pen = null
          said = start
          wrongSide(S2, at, rot, "This line goes")
          return
        }
        // it lies on North the right way round: out comes its pencil
        if (P.pen === null) { P.pen = start; P.penAt = target; return }
        if (S2.drag) return
        if (P.pen !== target) {
          if (P.pen === said) return
          said = P.pen
          const off = Math.abs(diff(P.pen, other)) <= 2
          say(S2, off ? `That's $${brgText(other)}^\\circ$ from North, not $${brgText(target)}^\\circ$. Count from $0$ on the North line.` : `That mark is $${brgText(Math.round(norm(P.pen)))}^\\circ$ from North. Slide it on.`, off ? "wrong" : "calm", 4.5)
          return
        }
        S2.got.add("marked")
        S2.note = null
        const mark = `m${at}${target}`
        S2.P[mark] = toWorld(S2, protGeom(S2).penAt!)
        S2.dots = [...S2.dots, mark]
        S2.P[end] = along(S2.P[at], target, far)
        later(S2, 0.5, S3 => { S3.prot = null; addSeg(S3, at, end, { col: BLUE, grown: false }) })
      }
      look(S)
    },
    done: S => S.got.has("marked") && S.segs.some(sg => sg.b === end && sg.grow.v > 0.97),
    advanceAfter: 1400,
    walk: [
      { say: `Put the protractor's centre on $${at}$, with its $0$ on the North line.`, show: S => { if (S.prot) layProt(S, at, rot) } },
      ...(rot ? [{ say: "It's more than $180^\\circ$, so find the angle on the left of North first.", tex: `360 - ${target}` }] : []),
      { say: "Slide the pencil to that number, on the row that starts at $0$.", show: (S: Scene) => { if (S.prot) { layProt(S, at, rot, true); S.prot.find = Math.round(read / 10) * 10 } } },
    ],
  }
}

/** How far it really is: the ruler lies off the map, and each cm stands for `per`. */
export function farAlone(id: string, say0: string, M: MapSpec, a: string, b: string, o: { cm: number; real: number; unit: string; per: string; work: string; slips?: { v: number; say: string }[] }): Beat {
  const laid = (S: Scene) => !!S.ruler && ((S.ruler.on === a && S.ruler.along === b) || (S.ruler.on === b && S.ruler.along === a))
  return askNum(id, say0, S => { mapBoard(S, M); withRuler(S, M) }, {
    name: "\\text{Real}", answer: o.real, unit: o.unit, dec: true, tol: o.real * 0.012, near: o.real * 0.04, nearSay: "Close. Look again where the ruler meets the other end.",
    slips: [...[0, 0.1, -0.1].map(d => ({ v: Number((o.cm + d).toFixed(1)), say: `That's the length on the map. ${o.per}` })), ...(o.slips ?? [])],
    walk: [
      { say: `Lay the ruler from $${a}$ to $${b}$, with its $0$ on $${a}$.`, show: S => { if (!laid(S)) withRuler(S, M, { on: a, along: b }) } },
      { say: "Read the number at the other end, in the lens.", tex: "\\;?\\text{ cm}", show: S => { S.walkLit = "lens" } },
      { say: o.per, tex: o.work, show: S => { S.walkLit = null } },
    ],
  })
}

// ── angles on a figure ───────────────────────────────────────────────────

/**
 * Measure the angle at `at` between the lines to `a` and `b`. Either line can be the one its 0 lies along.
 * `named`: it is only named, not marked, and the figure's other angles are there to be measured by mistake.
 */
export function angleAlone(id: string, say0: string, fig0: Fig | ((S: Scene) => Fig), at: string, a: string, b: string, name: string, answer: number, o: { named?: { name: string; v: number }[]; more?: (S: Scene) => void } = {}): Beat {
  const back = 180 - answer
  const other = answer < 90 ? "That's the other row. This angle is less than $90^\\circ$." : "That's the other row. This angle is more than $90^\\circ$."
  const laid = (S: Scene) => { const P = S.prot, W = protWays(armBrg(S, at, a), armBrg(S, at, b)); return P && P.on === at && !S.drag ? W.ways.find(w => w.rot === P.rot) : undefined }
  const lay = (S: Scene, lit: boolean, read = false) => {
    const W = protWays(armBrg(S, at, a), armBrg(S, at, b)), w = laid(S) ?? W.ways.find(x => Math.abs(diff(x.arm, armBrg(S, at, a))) < 0.01) ?? W.ways[0]
    if (!S.prot) return
    Object.assign(S.prot, { c: [...S.P[at]] as Vec, on: at, rot: w.rot, lit: lit ? w.row : null, find: lit && !read ? 0 : undefined })
  }
  return askNum(id, say0, S => {
    const M = typeof fig0 === "function" ? fig0(S) : fig0
    mapBoard(S, M, { prot: at })
    o.more?.(S)
    protRoom(S, at)
    if (!o.named) angArc(S, at, a, b, BLUE, { tex: "?", id: "ask" })
    const W = protWays(armBrg(S, at, a), armBrg(S, at, b))
    S.protRest = [...M.prot] as Vec
    S.protRestRot = M.rest ?? 40
    S.prot = { c: [...M.prot] as Vec, rot: M.rest ?? 40, on: null, pen: null, lit: null, turn: true, move: true, magnets: [...W.ways.map(w => w.rot), ...W.wrong], lens: true }
    S.tick = S2 => {
      const P = S2.prot
      if (!P || S2.input?.state === "right") return
      const w = laid(S2)
      P.spot = w ? (w === W.ways[0] || w.rot === W.ways[0].rot ? W.second : W.first) : undefined
      if (o.named && P.on && P.on !== at && !S2.drag && !S2.got.has("corner")) { S2.got.add("corner"); say(S2, `The middle letter of $${name}$ is its corner.`, "wrong", 4); return }
      if (S2.drag || S2.got.has("side") || P.on !== at || !W.wrong.some(x => Math.abs(diff(x, P.rot)) < 0.01)) return
      S2.got.add("side")
      say(S2, "Turn it round, so it covers the angle.", "calm", 4)
      later(S2, 7, S3 => S3.got.delete("side"))
    }
  }, {
    name: `\\text{Angle } ${name}`, answer, deg: true, tol: 1, near: 4, max: 3, nearSay: "Close. Look again where the line crosses the row.",
    slips: [...slip(back, other), ...(o.named ?? []).flatMap(x => slip(x.v, `That's angle $${x.name}$. The middle letter of $${name}$ is its corner.`))],
    walk: [
      ...(o.named ? [{ say: `The middle letter of $${name}$ is the corner to measure.`, show: (S: Scene) => { if (!S.arcs.some(x => x.id === "ask")) angArc(S, at, a, b, BLUE, { tex: "?", id: "ask" }) } }] : []),
      { say: `Put the protractor's centre on $${at}$, with its $0$ along one of the lines.`, show: S => lay(S, false) },
      { say: "Find the row that starts at $0$ on that line.", show: S => lay(S, true) },
      { say: "Follow that row round to where the other line crosses it.", show: S => lay(S, true, true) },
    ],
    then: S => { const tex = `${S.input!.value}^\\circ`; if (S.arcs.some(x => x.id === "ask")) S.arcs = S.arcs.map(x => (x.id === "ask" ? { ...x, tex } : x)); else angArc(S, at, a, b, BLUE, { tex, id: "ask", grow: true }) },
  })
}

/** Draw an angle of `value` at `at` from the line to `arm`, on the side `target` (a bearing) is on. */
export function drawAlone(id: string, say0: string, M: Fig, at: string, arm: string, target: number, value: number, far: number, o: { side: string; more?: (S: Scene) => void }): Beat {
  const end = `${at}${Math.round(target)}`
  const wayOf = (S: Scene) => { const W = protWays(armBrg(S, at, arm), target); return { W, way: W.ways.find(w => Math.abs(diff(w.arm, armBrg(S, at, arm))) < 0.01)! } }
  const lay = (S: Scene, find: boolean) => { const { way } = wayOf(S); if (S.prot) Object.assign(S.prot, { c: [...S.P[at]] as Vec, on: at, rot: way.rot, lit: find ? way.row : null, find: find ? Math.round(value / 10) * 10 : undefined }) }
  return {
    id, say: say0,
    enter: S => {
      mapBoard(S, M, { prot: at })
      o.more?.(S)
      protRoom(S, at)
      const { way } = wayOf(S)
      // the same number on the other row, and where its pencil starts
      const wrongAt = way.row === "outer" ? norm(way.rot + 180 - value) : norm(way.rot + value)
      const start = Math.round(norm(way.row === "outer" ? way.rot + 4 : way.rot + 176))
      const over = [norm(way.rot + 180)]
      let said = start
      S.protRest = [...M.prot] as Vec
      S.protRestRot = M.rest ?? 40
      S.prot = { c: [...M.prot] as Vec, rot: M.rest ?? 40, on: null, pen: null, lit: null, turn: true, move: true, magnets: [way.rot, ...over] }
      S.tick = S2 => {
        const P = S2.prot
        if (!P || S2.got.has("marked")) return
        if (P.on !== at || Math.abs(diff(P.rot, way.rot)) > 0.01) {
          P.pen = null
          said = start
          if (S2.drag || S2.got.has("side") || P.on !== at || Math.abs(diff(P.rot, over[0])) > 0.01) return
          S2.got.add("side")
          say(S2, o.side, "calm", 4)
          later(S2, 7, S3 => S3.got.delete("side"))
          return
        }
        if (P.pen === null) { P.pen = start; P.penAt = target; return }
        if (S2.drag) return
        if (Math.abs(diff(P.pen, target)) > 0.01) {
          if (P.pen === said) return
          said = P.pen
          const got = Math.round(Math.abs(diff(P.pen, armBrg(S2, at, arm)))), off = Math.abs(diff(P.pen, wrongAt)) <= 2
          say(S2, off ? `That makes an angle of $${180 - value}^\\circ$. Use the row that starts at $0$ on $${at}${arm}$.` : `That makes an angle of $${got}^\\circ$. Slide it on.`, off ? "wrong" : "calm", 4.5)
          return
        }
        S2.got.add("marked")
        S2.note = null
        const mark = `mk${end}`
        S2.P[mark] = toWorld(S2, protGeom(S2).penAt!)
        S2.dots = [...S2.dots, mark]
        S2.P[end] = along(S2.P[at], target, far)
        later(S2, 0.5, S3 => { S3.prot = null; addSeg(S3, at, end, { col: BLUE, grown: false }); angArcTo(S3, at, arm, target, BLUE, { tex: `${value}^\\circ`, id: "drawn" }) })
      }
      look(S)
    },
    done: S => S.got.has("marked") && S.segs.some(sg => sg.b === end && sg.grow.v > 0.97),
    advanceAfter: 1600,
    walk: [
      { say: `Put the protractor's centre on $${at}$, with its $0$ along $${at}${arm}$.`, show: S => lay(S, false) },
      { say: "Slide the pencil to that number, on the row that starts at $0$.", show: S => lay(S, true) },
    ],
  }
}

/** The two parts of the full turn round North, in their colours: the bearing and the angle on the left. */
export const turnSum = (blue: string, yellow: string) => row([atom("fb", blue, { col: BLUE }), op("fp", "+"), atom("fo", yellow, { col: YELLOW }), op("fe", "="), atom("f360", "360^\\circ")])
/** A bearing past 180°: how big is the angle on the left of North? No figure is drawn to scale here, only the two parts of the turn. */
export function leftAlone(id: string, say0: string, M: MapSpec, on: string, brg: number): Beat {
  return askNum(id, say0, S => { mapBoard(S, M); brgArc(S, on, brg, `${brg}^\\circ`); leftArc(S, on, brg, "?") }, {
    name: "\\text{Angle}", answer: 360 - brg, deg: true,
    slips: [{ v: brg - 180, say: `That's $${brg}^\\circ - 180^\\circ$. The two angles make a full turn.` }, { v: brg, say: "That's the bearing. The angle on the left is the rest of the full turn." }],
    walk: [
      { say: "The blue part and the yellow part make a full turn, $360^\\circ$.", show: S => pulseArcs(S, `b-${on}`, `l-${on}`) },
      { say: "So take the blue part from $360^\\circ$.", tex: `360 - ${brg}`, show: S => pulseArcs(S, `b-${on}`) },
    ],
    then: S => { S.arcs = S.arcs.map(a => (a.id === `l-${on}` ? { ...a, tex: `${360 - brg}^\\circ` } : a)) },
  })
}
