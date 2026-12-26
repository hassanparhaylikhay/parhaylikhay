/**
 * Symmetry of solids: what the student works out for themselves where the
 * lesson used to say it, then exam questions and the check done alone, with
 * the sheet there to turn and tip while they look.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { atom, op, row } from "../equation"
import type { Vec } from "../geometry"
import type { ToolQ } from "../join"
import { BEATS, CUBE, CUBOID, type Def, FACING, curvedPlaneBoard, diagsOf, planeBoard, showPlanes } from "./beats-planes"
import { type Beat, look, watch } from "./kit"
import { type Scene, type V3, BOX_FACES, GREEN, PYRAMID_FACES, boxNode, boxPts, choose, goodView, pyramidPts, say, startInput } from "./scene"
import { planesOf, samePlane, sheetHandles } from "./sheet"
import type { Curved } from "./solids"

export const OWN = rework(BEATS, {
  asks: {
    mirror: { say: "Look at the two halves. How do they compare?", options: ["Each mirrors the other", "One is bigger"], no: "The sheet is right in the middle. Look at them again.", hide: S => { S.sheet!.snaps = [] } },
    "cube-why": { say: "Why does corner to corner work on a cube?", options: ["Its top is a square", "It has $8$ corners"], no: "A cuboid has $8$ corners too, and it didn't work there.", hide: S => { S.faceLit = {}; S.segs = {}; S.edgeGlow = {} } },
    "cube-9": { say: "How many planes does the cube have altogether?", options: ["$9$", "$7$", "$5$"], no: "It has $3$ like a cuboid, $2$ corner to corner and $4$ tipped over.", hide: S => { S.eqFn = null } },
    "cyl-inf": { say: "How many of the upright cuts through the middle match?", options: ["All of them", "Only $2$", "Only $4$"], no: "Watch the sheet go round. Does it ever stop matching?" },
  },
})

const NOW = "Now one like it. "

// ── done alone ───────────────────────────────────────────────────────────

/** The sheet goes through every plane of the solid on the board, each staying as it is found; `count` is what is worked out under it. */
const allPlanes = (planes: V3[], each: number) => (S: Scene) => {
  const sh = S.sheet!
  S.tick = null
  S.handles = []
  sh.knobs = []
  sh.found = []
  showPlanes(S, planes, each)
  S.acts.push({ dur: 0.1, end: S2 => { S2.sheet!.hidden = true } })
}
/**
 * How many planes, typed. The sheet is there to try: it can be turned and
 * tipped, it clicks into each plane, and the ones found stay on the solid.
 */
function countAlone(id: string, say0: string, d: Def, slips: { v: number; say: string }[], yes: string): Beat {
  const planes = planesOf(Object.values(d.pts)), answer = planes.length, each = Math.max(0.75, Math.min(1.2, 4.5 / answer))
  return {
    id, say: say0,
    enter: S => {
      planeBoard(S, d, { phi: FACING + 25 })
      const sh = S.sheet!
      sh.snaps = planes
      sh.knobs = ["turn", "tip"]
      S.handles = sheetHandles(S)
      goodView(S)
      S.tick = S2 => { const s = S2.sheet!; if (s.at && s.e >= 1 && s.fits(s.at) && !s.found.some(m => samePlane(m, s.at!))) s.found.push(s.at) }
      S.keyRows = 2
      startInput(S, { answer, dp: 0, slips, typed: String(answer), max: 2 })
      S.eqFn = S2 => row([atom("cl", "\\text{Planes of symmetry}"), op("ce", "="), S2.input?.state === "right" ? atom("cn", String(answer), { col: GREEN }) : boxNode(S2)])
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    after: { say: yes, show: allPlanes(planes, each) },
    advanceAfter: 900 + each * 1000 * answer + 2600,
  }
}
/** Whether a sheet through a solid is one of its planes; then the mirror copy goes through to show it. */
const isPlane = (id: string, say0: string, d: Def, n: V3, phi: number, answer: number, no: string, yes: string): Beat => ({
  id, say: say0,
  enter: S => {
    planeBoard(S, d, { phi })
    goodView(S, -58, 26)
    choose(S, ["Yes", "No"], answer, false, (S2, k, right) => { if (right) { S2.note = null; S2.got.add("done") } else say(S2, no, "wrong", 5) })
    look(S, ["chips"])
  },
  done: S => S.got.has("done"),
  after: { say: yes, show: S => { S.sheet!.snaps = [n] } },
  advanceAfter: 5600,
})
/** A round solid: the sheet goes all the way round it once the answer is in. */
const roundAlone = (id: string, say0: string, c: Curved, options: string[], answer: number, no: Record<number, string>, yes: string): Beat => ({
  id, say: say0,
  enter: S => {
    curvedPlaneBoard(S, c, FACING + 16)
    S.sheet!.knobs = ["turn"]
    S.handles = sheetHandles(S)
    goodView(S)
    choose(S, options, answer, false, (S2, k, right) => { if (right) { S2.note = null; S2.got.add("done") } else say(S2, no[k], "wrong", 5) })
    look(S, ["chips"])
  },
  done: S => S.got.has("done"),
  after: { say: yes, show: S => { S.handles = []; S.sheet!.knobs = []; const from = S.sheet!.phi; S.acts.push({ dur: 5, run: (S2, _e, t) => { S2.sheet!.phi = from + 180 * t } }) } },
  advanceAfter: 6400,
})

// ── the solids ───────────────────────────────────────────────────────────

/** A prism standing on its end: its cross-section (seen from above), and how tall it is. */
function standing(end: Vec[], h: number): Def {
  const n = end.length, all = Array.from({ length: n }, (_, i) => i), m: Vec = [end.reduce((s, p) => s + p[0], 0) / n, end.reduce((s, p) => s + p[1], 0) / n]
  const P = (i: number) => `P${(i % n) + 1}`, Q = (i: number) => `Q${(i % n) + 1}`
  return {
    pts: Object.fromEntries(all.flatMap((i): [string, V3][] => [[P(i), [end[i][0] - m[0], end[i][1] - m[1], 0]], [Q(i), [end[i][0] - m[0], end[i][1] - m[1], h]]])),
    faces: [[P(0), ...all.slice(1).reverse().map(P)], all.map(Q), ...all.map(i => [P(i), P(i + 1), Q(i + 1), Q(i)])],
  }
}
const regular = (n: number, r: number, from = 0): Vec[] => Array.from({ length: n }, (_, i) => { const a = ((from + (360 * i) / n) * Math.PI) / 180; return [r * Math.cos(a), r * Math.sin(a)] })
/** A pyramid on a rectangle. */
const pyramid = (l: number, w: number, h: number): Def => { const p = pyramidPts(l, w, h) as Record<string, V3>; delete p.X; return { pts: p, faces: PYRAMID_FACES } }
/** A pyramid on a regular shape. */
const pyramidOn = (n: number, r: number, h: number): Def => {
  const all = Array.from({ length: n }, (_, i) => i), P = (i: number) => `P${(i % n) + 1}`
  return { pts: { ...Object.fromEntries(regular(n, r).map((p, i): [string, V3] => [P(i), [p[0], p[1], 0]])), V: [0, 0, h] }, faces: [[P(0), ...all.slice(1).reverse().map(P)], ...all.map(i => ["V", P(i), P(i + 1)])] }
}
const TALL: Def = { pts: boxPts(2, 2, 3.4), faces: BOX_FACES }
const CONE: Curved = { kind: "cone", r: 1.5, h: 3.2 }
const FRUSTUM: Curved = { kind: "frustum", r: 1.7, r2: 0.9, h: 2.2 }

const HEXAGON = standing(regular(6, 1.6), 2.6)
/** Turned so that a corner is towards the student: no face is seen edge on from the usual view. */
const TRIANGLE = standing(regular(3, 1.7, 72), 2.8)
const ISOSCELES = standing(([[-1, 0], [1, 0], [0, 2.8]] as Vec[]).map(([x, y]): Vec => [0.766 * x + 0.643 * y, -0.643 * x + 0.766 * y]), 2.4)
const ACROSS = "One more cuts straight across it, halfway up."

export const ALONE: ToolQ<Scene>[] = [
  {
    what: "a prism's planes",
    beats: titled("On your own", [
      watch("a1", "A prism has a cross-section which is a regular hexagon.", S => { planeBoard(S, HEXAGON, { hidden: true }); goodView(S); look(S) }, 2.8),
      countAlone("a1-n", "How many planes of symmetry does this prism have?", HEXAGON, [
        { v: 6, say: `Those go through both ends. ${ACROSS}` }, { v: 3, say: "Try the sheet through its corners, and through the middles of its sides." }, { v: 4, say: "Try the sheet through its corners, and through the middles of its sides." }, { v: 8, say: "Those are its faces. Turn the sheet to find the planes." },
      ], "$6$ go through both ends, and $1$ cuts across the middle."),
    ]),
    like: [countAlone("a1b", `${NOW}Its ends are regular pentagons. How many planes?`, standing(regular(5, 1.6, 90), 2.6), [
      { v: 5, say: `Those go through both ends. ${ACROSS}` }, { v: 1, say: "Turn the sheet too. A regular pentagon has $5$ lines of symmetry." }, { v: 10, say: "A pentagon has $5$ lines of symmetry, not $10$." }, { v: 7, say: "Those are its faces. Turn the sheet to find the planes." },
    ], "$5$ go through both ends, and $1$ cuts across the middle.")],
  },
  {
    what: "a prism's planes",
    beats: [
      watch("a2", "The cross-section of a prism is an equilateral triangle.", S => { planeBoard(S, TRIANGLE, { hidden: true }); goodView(S); look(S) }, 2.8),
      countAlone("a2-n", "State the number of planes of symmetry of the prism.", TRIANGLE, [
        { v: 3, say: `Those go through both ends. ${ACROSS}` }, { v: 1, say: "Turn the sheet too. The triangle has $3$ lines of symmetry." }, { v: 2, say: "Turn the sheet all the way round. Each corner has one." }, { v: 5, say: "Those are its faces. Turn the sheet to find the planes." },
      ], "$3$ go through both ends, and $1$ cuts across the middle."),
    ],
    like: [countAlone("a2b", `${NOW}Its ends are isosceles triangles. How many planes?`, ISOSCELES, [
      { v: 1, say: ACROSS }, { v: 4, say: "That's for an equilateral triangle. Two sides are equal here." }, { v: 3, say: "An isosceles triangle has only $1$ line of symmetry." },
    ], "$1$ goes through both ends, and $1$ cuts across the middle.")],
  },
]

export const CHECK: ToolQ<Scene>[] = [
  {
    what: "What a plane of symmetry is",
    beats: [isPlane("k1", "Is this sheet a plane of symmetry of the cuboid?", CUBOID, diagsOf(3.4, 2.2)[1], phiOf(diagsOf(3.4, 2.2)[1]), 1, "It cuts it into equal halves. But are they mirror images?", "The mirror image doesn't land on the cuboid.")],
    like: [isPlane("k1b", `${NOW}Is this sheet a plane of symmetry of the cube?`, CUBE, diagsOf(2.4, 2.4)[1], phiOf(diagsOf(2.4, 2.4)[1]), 0, "The top of a cube is a square. Look at the sheet across it.", "The mirror image lands exactly on the cube.")],
  },
  {
    what: "Cuboids",
    beats: [countAlone("k2", "This cuboid has a square base. How many planes of symmetry?", TALL, [
      { v: 3, say: "Its base is a square, so corner to corner works too." }, { v: 9, say: "That's for a cube. This one is taller than it is wide." }, { v: 4, say: "One more cuts straight across it, halfway up." }, { v: 2, say: "Turn the sheet, and tip it flat too." },
    ], "$4$ are upright, as its base is a square, and $1$ is level.")],
    like: [countAlone("k2b", `${NOW}This cuboid's edges are all different. How many planes?`, CUBOID, [
      { v: 5, say: "Its faces aren't squares, so corner to corner doesn't work." }, { v: 9, say: "That's for a cube. These edges are all different." }, { v: 2, say: "One more cuts it halfway up." },
    ], "One is halfway along, one halfway across and one halfway up.")],
  },
  {
    what: "Pyramids",
    beats: [countAlone("k3", "This pyramid has a square base. How many planes of symmetry?", pyramid(2.6, 2.6, 3), [
      { v: 5, say: "A level cut doesn't match. The top part comes to a point." }, { v: 2, say: "Its base is a square, so corner to corner works too." }, { v: 8, say: "Those are its edges. Turn the sheet to find the planes." }, { v: 1, say: "Keep turning the sheet. There are more." },
    ], "A square has $4$ lines of symmetry, and a level cut doesn't match.")],
    like: [countAlone("k3b", `${NOW}Its base is a regular pentagon. How many planes?`, pyramidOn(5, 1.6, 3), [
      { v: 6, say: "A level cut doesn't match. The top part comes to a point." }, { v: 10, say: "A pentagon has $5$ lines of symmetry, not $10$." }, { v: 1, say: "Keep turning the sheet. There are more." },
    ], "A pentagon has $5$ lines of symmetry, and a level cut doesn't match.")],
  },
  {
    what: "Round solids",
    beats: [roundAlone("k4", "How many planes of symmetry does a cone have?", CONE, ["$1$", "$2$", "$4$", "An infinite number"], 3, { 0: "Turn the sheet. Does it still match?", 1: "Turn the sheet a little. Does it still match?", 2: "Turn the sheet a little. Does it still match?" }, "Every upright cut through its tip matches.")],
    like: [roundAlone("k4b", `${NOW}How many planes of symmetry does this frustum have?`, FRUSTUM, ["An infinite number", "$2$", "$1$", "$0$"], 0, { 1: "Turn the sheet a little. Does it still match?", 2: "Turn the sheet. Does it still match?", 3: "Look at the sheet on it now. Do the halves match?" }, "Every upright cut through its middle matches.")],
  },
  {
    what: "Other prisms",
    beats: [countAlone("k5", "The ends of this prism are parallelograms. How many planes?", standing([[-1.6, -0.9], [0.9, -0.9], [1.6, 0.9], [-0.9, 0.9]], 2.6), [
      { v: 3, say: "A parallelogram has no lines of symmetry. So which cut is left?" }, { v: 2, say: "A parallelogram has no lines of symmetry. So which cut is left?" }, { v: 0, say: "Tip the sheet until it lies flat." }, { v: 6, say: "Those are its faces. Try the sheet instead." },
    ], "A parallelogram has no lines of symmetry, so only the level cut matches.")],
    like: [countAlone("k5b", `${NOW}The ends of this prism are kites. How many planes?`, standing([[0, -2], [1.2, 0.4], [0, 1.4], [-1.2, 0.4]], 2.4), [
      { v: 1, say: ACROSS }, { v: 3, say: "A kite has only $1$ line of symmetry. Which cuts does that leave?" }, { v: 0, say: "A kite has $1$ line of symmetry. Turn the sheet to it." },
    ], "$1$ goes through both ends, and $1$ cuts across the middle.")],
  },
]
/** The turn at which an upright sheet stands in a plane. */
function phiOf(n: V3) { return (((Math.atan2(n[1], n[0]) * 180) / Math.PI) + 360) % 360 }
