/**
 * Solids and nets: what the student works out for themselves where the
 * lesson used to say it, then exam questions and the check done alone.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { atom, op, row } from "../equation"
import type { Vec } from "../geometry"
import type { ToolQ } from "../join"
import { BEATS, type Def, board, curvedBoard, lightEdges } from "./beats-solids"
import { type Beat, look, watch } from "./kit"
import { type NetLab, netBoard, fitNet } from "./netkit"
import { type Scene, type V3, BLUE, CHALK, GREEN, PINK, YELLOW, boxNode, choose, goodView, say, segKey, startInput } from "./scene"
import { type Curved, type Net, clashes, foldNet, netFromCells, prismNet, pyramidNet, stripNet, w25Net } from "./solids"

export const OWN = rework(BEATS, {
  asks: {
    "edges-12": { say: "$6$ faces with $4$ edges each make $24$. Why are there only $12$?", options: ["Two faces share each edge", "Some faces have fewer edges"], no: "Every face is a square, with $4$ edges. Look at where two of them meet." },
    "cuboid-same": { say: "Has it as many faces and edges as a cube?", options: ["Yes, the same", "No, fewer", "No, more"], no: "Turn it. Count the faces first, then the edges." },
  },
})

const NOW = "Now one like it. "
const TOP: [number, number] = [0, 89]
/** How long a net takes to fold after the answer, and to be looked at (ms). */
const FOLDED = 6600
const DOWN: [number, number] = [-14, 44]

// ── done alone ───────────────────────────────────────────────────────────

/** One of a few words, on a figure. Once it is right, why it is takes the phrase's place. */
export const chooseAlone = (id: string, say0: string, enter: (S: Scene) => void, options: string[], answer: number, no: Record<number, string>, yes: string, show?: (S: Scene) => void): Beat => ({
  id, say: say0,
  enter: S => {
    enter(S)
    choose(S, options, answer, false, (S2, k, right) => { if (right) { S2.note = null; S2.got.add("done") } else say(S2, no[k], "wrong", 4.5) })
    look(S, ["chips"])
  },
  done: S => S.got.has("done"),
  after: { say: yes, show },
  advanceAfter: show ? FOLDED : undefined,
})
/** How many, typed. */
const countAlone = (id: string, say0: string, enter: (S: Scene) => void, name: string, answer: number, slips: { v: number; say: string }[], yes: string, show?: (S: Scene) => void): Beat => ({
  id, say: say0,
  enter: S => {
    enter(S)
    S.keyRows = 2
    startInput(S, { answer, dp: 0, slips, typed: String(answer), max: 3 })
    S.eqFn = S2 => row([atom("cl", `\\text{${name}}`), op("ce", "="), S2.input?.state === "right" ? atom("cn", String(answer), { col: GREEN }) : boxNode(S2)])
    look(S, ["eq", "keypad"])
  },
  done: S => S.input?.state === "right",
  after: { say: yes, show },
  advanceAfter: show ? FOLDED : undefined,
})

/** The net on the board folds up, seen from the side, the view easing in on the solid. */
export const fold = (view: [number, number] = [-32, 26], fit = true) => (S: Scene) => {
  const net = S.net!.def
  S.acts.push({ dur: 0.5, begin: S2 => goodView(S2, ...view) }, { dur: 2.4, run: (S2, e) => { if (S2.net) S2.net.t = e }, end: S2 => { if (fit) { fitNet(S2, net, 1); if (S2.fitRect) S2.fitRect = view } } })
}
/** A net lying flat, to be looked at from above. */
const flat = (net: Net, cols?: Record<string, string>) => (S: Scene) => netBoard(S, net, { t: 0, cols, flat: [-12, 62] })

// ── six drawings, and which are nets of a cube ───────────────────────────

interface Drawing { letter: string; cells: [number, number][]; no?: string }
/** 4024/11/O/N/20 Q12. */
const W20: Drawing[] = [
  { letter: "A", cells: [[1, 1], [0, 1], [2, 1], [3, 1], [1, 2], [1, 0]] },
  { letter: "B", cells: [[1, 1], [0, 1], [2, 1], [0, 0], [1, 0], [2, 0]], no: "In $B$, four squares meet at a point. That can't fold up." },
  { letter: "C", cells: [[1, 1], [2, 1], [3, 1], [1, 2], [0, 2], [2, 0]] },
  { letter: "D", cells: [[1, 2], [0, 2], [2, 2], [1, 1], [1, 0]], no: "How many faces does a cube have? Count the squares in $D$." },
  { letter: "E", cells: [[2, 0], [1, 0], [0, 0], [2, 1], [3, 1], [4, 1]] },
  { letter: "F", cells: [[1, 1], [0, 1], [2, 1], [3, 1], [1, 0], [3, 0]], no: "In $F$, the two bottom squares land on the same face." },
]
const LIKE: Drawing[] = [
  { letter: "A", cells: [[1, 0], [0, 0], [2, 0], [3, 0], [0, 1], [2, 1]], no: "In $A$, the two top squares land on the same face." },
  { letter: "B", cells: [[1, 1], [2, 1], [1, 2], [0, 2], [2, 0], [3, 0]] },
  { letter: "C", cells: [[1, 1], [0, 1], [2, 1], [3, 1], [0, 2], [3, 0]] },
  { letter: "D", cells: [[2, 0], [1, 0], [0, 0], [3, 0], [4, 0], [2, 1]], no: "In $D$, a row of $4$ goes all the way round, so the fifth lands on the first." },
]
export const isNet = (d: Drawing) => d.cells.length === 6 && !clashes(netFromCells(d.cells, 1)).length

/** All the drawings as one net in several pieces, `cols` to a row, each with its letter over it. */
function sheetOf(ds: Drawing[], cols: number) {
  const faces: Net["faces"] = [], letters: { letter: string; at: V3 }[] = []
  ds.forEach((d, k) => {
    const c = k % cols, r = Math.floor(k / cols), w = Math.max(...d.cells.map(q => q[0])) + 1, h = Math.max(...d.cells.map(q => q[1])) + 1
    const at: Vec = [c * 6 + (5 - w) / 2, -r * 5 - h]
    for (const f of netFromCells(d.cells, 1).faces) faces.push({ ...f, id: `${d.letter}:${f.id}`, parent: f.parent && `${d.letter}:${f.parent}`, flat: f.flat.map(p => [p[0] + at[0], p[1] + at[1]] as Vec) })
    letters.push({ letter: d.letter, at: [c * 6 + 2.5, -r * 5 + 0.7, 0] })
  })
  return { net: { faces } as Net, letters }
}
/** Tap every drawing that folds into a cube. Each right one goes green as it is tapped; then they all fold. */
function netsBeat(id: string, say0: string, ds: Drawing[], yes: string): Beat {
  const want = ds.filter(isNet).map(d => d.letter), paint = (S: Scene, l: string, col: string) => { S.net!.cols = { ...S.net!.cols, ...Object.fromEntries(S.net!.def.faces.filter(f => f.id.startsWith(`${l}:`)).map(f => [f.id, col])) } }
  return {
    id, say: say0,
    enter: S => {
      const { net, letters } = sheetOf(ds, S.h > S.w * 1.1 ? 2 : ds.length > 4 ? 3 : 4)
      netBoard(S, net, { t: 0, flat: TOP })
      S.tick = null
      S.floorGrid = 0
      S.tags = letters.map(l => ({ key: l.letter, at: l.at, tex: l.letter, col: CHALK }))
      const found = new Set<string>()
      S.mode = "tapFloor"
      S.onFloor = (S2, w) => {
        if (S2.got.has("done")) return
        // the drawing whose nearest square is under the finger, or just beside it
        let best = "", bd = 0.9
        for (const f of net.faces) { const m: Vec = [(f.flat[0][0] + f.flat[2][0]) / 2, (f.flat[0][1] + f.flat[2][1]) / 2], q = Math.max(Math.abs(w[0] - m[0]), Math.abs(w[1] - m[1])); if (q < bd) { bd = q; best = f.id.split(":")[0] } }
        for (const l of letters) if (Math.hypot(w[0] - l.at[0], w[1] - l.at[1]) < 0.8) best = l.letter
        const d = ds.find(x => x.letter === best)
        if (!d || found.has(best)) return
        if (!want.includes(best)) { say(S2, d.no!, "wrong", 5); return }
        found.add(best); paint(S2, best, GREEN); S2.note = null; S2.flashGood = 1
        if (found.size === want.length) { S2.got.add("done"); S2.mode = "none" }
      }
      S.eqFn = () => row([atom("cl", "\\text{Nets of a cube:}"), atom("cn", [...found].sort().join(",\\ ") || "\\ ", { col: GREEN })])
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: FOLDED,
    after: {
      say: yes,
      // the ones that do not close show why: faces on top of each other go pink
      show: S => {
        for (const l of want) paint(S, l, GREEN)
        const bad = ds.filter(d => !want.includes(d.letter)).flatMap(d => clashes(netFromCells(d.cells, 1)).map(f => `${d.letter}:${f}`))
        S.net!.cols = { ...S.net!.cols, ...Object.fromEntries(bad.map(f => [f, PINK])) }
        fold(DOWN, false)(S)
      },
    },
  }
}

// ── a lettered net ───────────────────────────────────────────────────────

/** 4024/12/O/N/20 Q14: a triangular prism's net, its corners lettered. FH = 2 cm, GH = 2 cm and JH = 5 cm. */
const w = 2, L = 5, slope = Math.hypot(w, w)
const LETTERED: Net = {
  faces: [
    { id: "mid", flat: [[0, 0], [w, 0], [w, L], [0, L]] },
    { id: "left", flat: [[-slope, 0], [0, 0], [0, L], [-slope, L]], parent: "mid", hinge: [1, 2], angle: 135 },
    { id: "top", flat: [[0, L], [w, L], [w, L + w]], parent: "mid", hinge: [0, 1], angle: 90 },
    { id: "under", flat: [[0, 0], [w, 0], [w, -w]], parent: "mid", hinge: [0, 1], angle: 90 },
    { id: "strip", flat: [[w, 0], [w + L, 0], [w + L, -w], [w, -w]], parent: "under", hinge: [0, 3], angle: 90 },
  ],
}
const AT: Record<string, [string, number]> = { A: ["strip", 2], B: ["under", 2], C: ["mid", 0], D: ["left", 0], E: ["left", 3], F: ["mid", 3], G: ["top", 2], H: ["mid", 2], J: ["mid", 1], K: ["strip", 1] }
const FROM: Record<string, V3> = Object.fromEntries(Object.entries(AT).map(([n, [f, i]]) => [n, foldNet(LETTERED, 1)[f][i]]))
/** The letters that land on the same corner as this one once it is folded. */
export const meets = (n: string) => Object.keys(AT).filter(m => m !== n && Math.hypot(...FROM[n].map((x, i) => x - FROM[m][i])) < 1e-6)
export const lettered = (S: Scene, labs?: NetLab[]) => { netBoard(S, LETTERED, { t: 0, names: AT, flat: TOP, labs }); S.floorGrid = 0; S.letterDir = { H: [1, 0], J: [0.8, -1] } }
/** It folds up, and only the letters it is about stay: those that meet are written together. */
const foldLetters = (keep: string[], joined: Record<string, string>) => (S: Scene) => {
  fold([-38, 24])(S)
  S.names = Object.fromEntries(keep.map(n => [n, n]))
  S.acts.push({ dur: 0.1, end: S2 => { S2.names = joined } })
}
const EDGES = ["AB", "KA", "JK", "HJ", "GH", "FG", "EF", "CD", "BC"]
const LETTER_BEATS: Beat[] = [
  watch("a2", "This net is folded to make a triangular prism.", S => { lettered(S); look(S) }, 2.4),
  {
    id: "a2-a", say: "Which vertices join with $A$? Tap both.",
    enter: S => {
      lettered(S)
      S.glowPts = ["A"]
      S.mode = "tapPoint"
      S.tapPoints = Object.keys(AT).filter(n => n !== "A")
      S.onPoint = (S2, n) => {
        if (S2.got.has("done") || S2.glowPts.includes(n)) return
        if (!meets("A").includes(n)) { say(S2, n === "K" || n === "B" || n === "J" ? `$${n}$ and $A$ are corners of the same face, so they can't meet.` : `Think of strip $JKAB$ standing up. $A$ doesn't end at $${n}$.`, "wrong", 5); return }
        S2.glowPts = [...S2.glowPts, n]; S2.flashGood = 1; S2.note = null
        if (S2.glowPts.length === 3) { S2.got.add("done"); S2.mode = "none" }
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: FOLDED,
    after: { say: "$G$ and $E$ join with $A$.", show: S => { S.glowPts = ["A"]; foldLetters(["A", "G", "E"], { A: "A,\\,G,\\,E" })(S) } },
  },
  {
    id: "a2-b", say: "Which edge joins with $DE$? Tap it.",
    enter: S => {
      lettered(S)
      S.edgeGlow = { [segKey("D", "E")]: BLUE }
      S.mode = "tapSeg"
      S.tapSegs = EDGES.map(e => segKey(e[0], e[1]))
      S.onSeg = (S2, k) => {
        if (S2.got.has("done")) return
        const e = k.replace("-", "")
        if (k !== segKey("A", "B")) { say(S2, meets("E").includes(e[0]) || meets("E").includes(e[1]) || meets("D").includes(e[0]) || meets("D").includes(e[1]) ? `Only one end of $${e}$ meets an end of $DE$. Look for both.` : `$${e}$ joins another edge. Where do $D$ and $E$ land?`, "wrong", 5); return }
        S2.got.add("done"); S2.flashGood = 1; S2.note = null; S2.mode = "none"
        S2.edgeGlow = { ...S2.edgeGlow, [k]: GREEN }
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: FOLDED,
    after: { say: "$AB$ joins with $DE$.", show: S => { S.edgeGlow = { [segKey("D", "E")]: BLUE, [segKey("A", "B")]: GREEN }; foldLetters(["A", "B", "D", "E"], { A: "A,\\,E", B: "B,\\,D" })(S) } },
  },
]

/** A net of cubes' faces with one in blue: tap the face opposite it. */
const oppositeOf = (net: Net, id: string) => {
  const F = foldNet(net, 1), mid = (P: V3[]) => [0, 1, 2].map(i => P.reduce((s, p) => s + p[i], 0) / P.length)
  const m = mid(F[id]), far = (f: string) => Math.hypot(...mid(F[f]).map((x, i) => x - m[i]))
  return net.faces.map(f => f.id).filter(f => f !== id).sort((a, b) => far(b) - far(a))[0]
}
function oppositeAlone(id: string, say0: string, cells: [number, number][], blue: string, yes: string): Beat {
  const net = netFromCells(cells, 1), want = oppositeOf(net, blue)
  return {
    id, say: say0,
    enter: S => {
      netBoard(S, net, { t: 0, cols: { [blue]: BLUE }, flat: TOP })
      S.floorGrid = 0
      S.mode = "tapFloor"
      S.onFloor = (S2, p) => {
        const f = `c${Math.floor(p[0])}_${Math.floor(p[1])}`
        if (S2.got.has("done") || f === blue || !net.faces.some(x => x.id === f)) return
        if (f !== want) { say(S2, "That one shares an edge with the blue one once it folds.", "wrong", 5); return }
        S2.got.add("done"); S2.flashGood = 1; S2.note = null; S2.mode = "none"
        S2.net!.cols = { ...S2.net!.cols, [f]: GREEN }
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: FOLDED,
    after: { say: yes, show: S => { S.net!.cols = { [blue]: BLUE, [want]: GREEN }; fold([-34, 18])(S) } },
  }
}

// ── prisms on any end ────────────────────────────────────────────────────

/** A prism whose ends have n equal sides. */
function prismOn(n: number, r: number, half: number): Def {
  const turn = Math.PI / n - Math.PI / 2, end = Array.from({ length: n }, (_, i): Vec => [r * Math.cos(turn + (2 * Math.PI * i) / n), r * Math.sin(turn + (2 * Math.PI * i) / n)]), low = Math.min(...end.map(p => p[1]))
  const P = (i: number) => `P${(i % n) + 1}`, Q = (i: number) => `Q${(i % n) + 1}`, all = Array.from({ length: n }, (_, i) => i)
  return {
    pts: Object.fromEntries(all.flatMap((i): [string, V3][] => [[P(i), [-half, end[i][0], end[i][1] - low]], [Q(i), [half, end[i][0], end[i][1] - low]]])),
    faces: [all.map(P), [Q(0), ...all.slice(1).reverse().map(Q)], ...all.map(i => [P(i), Q(i), Q(i + 1), P(i + 1)])],
  }
}
const ends = (n: number) => Array.from({ length: n }, (_, i): [string, string][] => { const j = ((i + 1) % n) + 1; return [[`P${i + 1}`, `P${j}`], [`Q${i + 1}`, `Q${j}`]] }).flat()
const alongIt = (n: number) => Array.from({ length: n }, (_, i): [string, string] => [`P${i + 1}`, `Q${i + 1}`])
const edgesAlone = (id: string, say0: string, n: number, shape: string): Beat => countAlone(id, say0, S => board(S, prismOn(n, 1.3, 1.7)), "Edges", 3 * n, [
  { v: 2 * n, say: `That's the edges round the two ends. Add the ones that run along it.` },
  { v: n, say: `That's one ${shape}. Turn it to see the other end, and the edges along it.` },
  { v: n + 2, say: "That's the faces. An edge is where two faces meet." },
], `$${n}$ round each end and $${n}$ along it make $${3 * n}$.`, S => { lightEdges(ends(n), BLUE)(S); lightEdges(alongIt(n), YELLOW)(S) })

const HEMI: Curved = { kind: "hemisphere", r: 1.6, h: 1.6 }
const COIN: Curved = { kind: "cylinder", r: 1.6, h: 0.7 }
const curved = (c: Curved) => (S: Scene) => { curvedBoard(S, c); S.spin = 14 }
/** A prism on an equilateral triangle, as a strip. */
const TRI = stripNet([[0, 0], [1.8, 0], [0.9, 1.8 * Math.sin(Math.PI / 3)]], 3)

export const ALONE: ToolQ<Scene>[] = [
  {
    what: "nets of a cube",
    beats: titled("On your own", [netsBeat("a1", "Tap each drawing that is the net of a cube.", W20, "$A$, $C$ and $E$ fold into a cube.")]),
    like: [netsBeat("a1b", `${NOW}Tap each drawing that is the net of a cube.`, LIKE, "$B$ and $C$ fold into a cube.")],
  },
  {
    what: "folding a net",
    beats: LETTER_BEATS,
    like: [oppositeAlone("a2c", `${NOW}This net folds into a cube. Tap the face opposite the blue one.`, [[1, 1], [0, 1], [2, 1], [3, 1], [1, 2], [2, 0]], "c0_1", "In a row of squares, faces two apart end up opposite.")],
  },
]

export const CHECK: ToolQ<Scene>[] = [
  {
    what: "Counting edges",
    beats: [edgesAlone("k1", "The ends of this prism are hexagons. How many edges does it have?", 6, "hexagon")],
    like: [edgesAlone("k1b", `${NOW}The ends of this prism are pentagons. How many edges?`, 5, "pentagon")],
  },
  {
    what: "Naming a solid",
    beats: [chooseAlone("k2", "What is this solid called?", curved(HEMI), ["Sphere", "Cone", "Hemisphere", "Frustum"], 2, { 0: "A sphere is round all over. This one has a flat face.", 1: "A cone comes to a point.", 3: "A frustum has two flat ends." }, "It is half a sphere, so it is a hemisphere.")],
    like: [chooseAlone("k2b", `${NOW}What is this solid called?`, curved(COIN), ["Cylinder", "Frustum", "Cone", "Hemisphere"], 0, { 1: "A frustum's two ends are different sizes.", 2: "A cone comes to a point.", 3: "A hemisphere has only one flat face." }, "It is short, but its two ends are the same circle.")],
  },
  {
    what: "The solid a net makes",
    beats: [chooseAlone("k3", "Which solid does this net fold into?", flat(TRI), ["Cuboid", "Square-based pyramid", "Triangular prism", "Cube"], 2, { 0: "A cuboid's faces are all rectangles. Two of these are triangles.", 1: "A pyramid on a square has $4$ triangles. Count them here.", 3: "A cube's faces are all squares." }, "Its two ends are the same triangle.", fold())],
    like: [chooseAlone("k3b", `${NOW}Which solid does this net fold into?`, flat(pyramidNet(2, 3.2)), ["Triangular prism", "Square-based pyramid", "Cuboid"], 1, { 0: "A triangular prism has $2$ triangles. Count them here.", 2: "A cuboid has no triangles." }, "Its $4$ triangles meet at a point at the top.", fold())],
  },
  {
    what: "Opposite faces",
    beats: [oppositeAlone("k4", "This net folds into a cube. Tap the face opposite the blue one.", [[1, 1], [2, 1], [3, 1], [1, 2], [0, 2], [2, 0]], "c3_1", "In a row of squares, faces two apart end up opposite.")],
    like: [oppositeAlone("k4b", `${NOW}Tap the face opposite the blue one.`, [[2, 0], [1, 0], [0, 0], [2, 1], [3, 1], [4, 1]], "c2_1", "In a row of squares, faces two apart end up opposite.")],
  },
  {
    what: "Vertices from a net",
    beats: [countAlone("k5", "This net is folded up. How many vertices does the solid have?", flat(w25Net(1.4, 2.4, 2)), "Vertices", 8, [
      { v: 14, say: "Those are the corners of the net. Some of them join when it folds." }, { v: 6, say: "That's the faces. Vertices are the corners." }, { v: 12, say: "That's the edges. Vertices are the corners." }, { v: 4, say: "That's one end. Count the other end too." },
    ], "It folds into a cuboid, so it has $8$.", fold())],
    like: [countAlone("k5b", `${NOW}How many vertices will this solid have?`, flat(prismNet()), "Vertices", 6, [
      { v: 10, say: "Those are the corners of the net. Some of them join when it folds." }, { v: 5, say: "That's the faces. Vertices are the corners." }, { v: 9, say: "That's the edges. Vertices are the corners." }, { v: 3, say: "That's one end. Count the other end too." },
    ], "It folds into a triangular prism, so it has $6$.", fold([-56, 24]))],
  },
]
