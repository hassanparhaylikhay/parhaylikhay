/**
 * Drawing nets: what the student works out for themselves where the lesson
 * used to say it, a cuboid's net drawn together, then exam questions and the
 * check done alone. A face is drawn on squared paper by pulling from one
 * corner to the opposite one; with all six there the net folds to check itself.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { atom } from "../equation"
import type { Vec } from "../geometry"
import type { ToolQ } from "../join"
import { BEATS, type Cell, SIDE, TOP, makeBeat, netBoard0 } from "./beats-nets"
import { type Beat, askBeat, look, watch } from "./kit"
import { fold, lettered, chooseAlone } from "./more-solids"
import { type NetLab, addLab, dropLab, netBoard, unfold } from "./netkit"
import { type Scene, type V3, BLUE, CHALK, GREEN, PINK, YELLOW, goodView, say } from "./scene"
import { type Net, type NetRect, clashes, foldNet, joins, netFromRects, openSides, prismNet, w25Net } from "./solids"

const NOW = "Now one like it. "
/** How long a net takes to fold after the answer, and to be looked at (ms). */
const FOLDED = 6600

// ── faces drawn on squared paper ─────────────────────────────────────────

type Face = [x: number, y: number, w: number, h: number]
const rects = (fs: Face[], key: string): NetRect[] => fs.map(([x, y, w, h], i) => ({ id: `${key}${i}`, at: [x, y] as Vec, w, h }))
const sizeKey = (w: number, h: number) => [w, h].sort((a, b) => a - b).join(" by ")
/** The six faces of a box, each as its size. */
const facesOf = ([a, b, c]: [number, number, number]) => [sizeKey(a, b), sizeKey(b, c), sizeKey(a, c)].flatMap(k => [k, k])

interface Paper {
  /** the box's three lengths */
  dims: [number, number, number]
  /** the faces already drawn, and what colour some of them are */
  given: Face[]
  cols?: Record<string, string>
  size: Vec
  /** what is known about the box, kept under the paper */
  known?: string
  /** done together: where each face goes, one after the other, and what is said with it */
  guide?: { at: Face; say: string }[]
  /** a face of a size this box does not have */
  noSize?: (w: number, h: number) => string
}
/** The paper with the faces already on it. */
function paperBoard(S: Scene, o: Paper) {
  netBoard0(S, netFromRects(rects(o.given, "g")), { k: 1, area: [0, 0, o.size[0] - 1, o.size[1] - 1], cols: o.cols })
  S.floorGrid = 0
  // (the paper as big as the board gives it: its squares are to be hit with a finger)
  S.fitRect = TOP
  ;([[0, -0.3], [o.size[0], -0.3], [0, o.size[1] + 0.7], [o.size[0], o.size[1] + 0.7]] as Vec[]).forEach((q, i) => { S.P3[`_a${i}`] = [q[0], q[1], 0] })
  delete S.P3._a4
  S.fitPts = ["_a0", "_a1", "_a2", "_a3"]
  S.netDraw = { size: o.size, from: null, guide: null, onRect: () => {}, onFace: () => false }
  if (o.known) S.eqFn = () => atom("known", o.known!, { col: CHALK })
}
/** The view closes in on the net folded up, with room round it to be turned. */
function fitSolid(S: Scene, net: Net) {
  const P = Object.values(foldNet(net, 1)).flat(), lo = [0, 1, 2].map(i => Math.min(...P.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...P.map(p => p[i]))), m = 0.22 * Math.max(...hi.map((h, i) => h - lo[i]))
  const box = [0, 1].flatMap(i => [0, 1].flatMap(j => [0, 1].map((k): V3 => [i ? hi[0] + m : lo[0] - m, j ? hi[1] + m : lo[1] - m, k ? hi[2] : 0])))
  box.forEach((p, i) => { S.P3[`_f${i}`] = p })
  S.fitPts = box.map((_, i) => `_f${i}`)
  S.fitRect = SIDE
}
const units = (w: number, h: number) => `$${w}$ cm by $${h}$ cm`

/**
 * Draw the faces that are missing. One that is the wrong size, joins nothing
 * or lands on another is not taken, and why is said; with six it folds up by
 * itself, and two that land in the same place turn pink as it opens out again.
 */
function drawBeat(id: string, say0: string, o: Paper, yes: string): Beat {
  const sizes = facesOf(o.dims)
  return {
    id, say: say0,
    enter: S => {
      paperBoard(S, o)
      const given = rects(o.given, "g")
      let mine: NetRect[] = [], made = 0, busy = false
      const all = () => [...given, ...mine]
      const guided = (S2: Scene) => {
        const g = o.guide?.[mine.length]
        S2.netDraw!.guide = g ? { at: [g.at[0], g.at[1]], w: g.at[2], h: g.at[3] } : null
        if (g) say(S2, g.say, "calm", 600)
      }
      const put = (S2: Scene) => { S2.net = { ...S2.net!, def: netFromRects(all()), t: 0, tD: 0, cols: o.cols, glow: undefined } }
      const N = S.netDraw!
      N.onRect = (S2, at, w, h) => {
        if (busy || S2.got.has("done")) return
        const r: NetRect = { id: `m${made++}`, at, w, h }, on = (a: NetRect) => at[0] < a.at[0] + a.w && a.at[0] < at[0] + w && at[1] < a.at[1] + a.h && a.at[1] < at[1] + h
        const no = (text: string) => say(S2, text, "wrong", 4.5)
        if (all().some(on)) { no("There is a face there already."); return }
        const key = sizeKey(w, h), can = sizes.filter(k => k === key).length, has = all().filter(a => sizeKey(a.w, a.h) === key).length
        if (!can) { no(o.noSize?.(w, h) ?? `This box has no face that is ${units(w, h)}.`); return }
        if (has >= can) { no(can === 2 ? "Both faces of that size are there already." : `All $${can}$ faces of that size are there already.`); return }
        if (!all().some(a => joins(a, r))) { no("A face has to share a whole side with another one."); return }
        mine = [...mine, r]
        S2.note = null
        put(S2)
        if (all().length < 6) { guided(S2); return }
        busy = true
        N.guide = null
        S2.mode = "none"
        S2.timers.push({ at: S2.time + 0.6, fn: foldUp })
      }
      // a tap in the middle of a face: one of the student's own comes off
      N.onFace = (S2, p) => {
        const inside = (a: NetRect) => p[0] > a.at[0] + 0.45 && p[0] < a.at[0] + a.w - 0.45 && p[1] > a.at[1] + 0.45 && p[1] < a.at[1] + a.h - 0.45
        if (busy || S2.got.has("done")) return true
        if (given.some(inside)) { say(S2, "That face was drawn for you.", "calm", 2.6); return true }
        const hit = mine.find(inside)
        if (!hit) return false
        mine = mine.filter(m => m !== hit)
        put(S2)
        return true
      }
      const foldUp = (S2: Scene) => {
        const room = [...(S2.fitPts ?? [])]
        goodView(S2, ...SIDE)
        fitSolid(S2, S2.net!.def)
        S2.acts.push({ dur: 0.6 }, { dur: 2.4, run: (S3, e) => { if (S3.net) S3.net.t = e } }, {
          dur: 0.4,
          end: S3 => {
            const twice = clashes(S3.net!.def), open = openSides(S3.net!.def)
            if (!twice.length && !Object.keys(open).length) { S3.net!.cols = o.cols ?? Object.fromEntries(S3.net!.def.faces.map(f => [f.id, GREEN])); S3.flashGood = 1; S3.got.add("done"); return }
            // (a face that does not fit has two sides or more that meet nothing; the ones round the gap have one)
            const misfit = mine.map(r => r.id).filter(f => (open[f] ?? 0) > 1), bad = twice.length ? twice : misfit.length ? misfit : mine.map(r => r.id).filter(f => open[f])
            S3.net!.cols = Object.fromEntries(bad.map(f => [f, PINK]))
            S3.net!.glow = bad
            say(S3, twice.length ? "Two faces land in the same place. Tap one of them to take it off." : bad.length === 1 ? "The pink face doesn't fit there. Tap it to take it off." : "The pink faces don't fit where they are. Tap one to take it off.", "wrong", 7)
            S3.acts.push({ dur: 1.6 }, { dur: 1.8, begin: S4 => { goodView(S4, ...TOP); S4.fitPts = room; S4.fitRect = TOP }, run: (S4, e) => { if (S4.net) S4.net.t = 1 - e } }, { dur: 0.1, end: S4 => { busy = false; S4.mode = "drawRect" } })
          },
        })
      }
      S.mode = "drawRect"
      // the size of a face shows as it is drawn
      S.tick = S2 => {
        const d = S2.drag?.kind === "rect" ? S2.drag : null, w = d ? Math.abs(d.to[0] - d.from[0]) : 0, h = d ? Math.abs(d.to[1] - d.from[1]) : 0
        S2.tags = d && w && h ? [{ key: "size", at: [(d.from[0] + d.to[0]) / 2, (d.from[1] + d.to[1]) / 2, 0], tex: `${w} \\times ${h}`, col: YELLOW }] : []
      }
      if (o.guide) guided(S)
      else say(S, "Pull from one corner of a face to the opposite one.", "calm", 600)
      look(S, o.known ? ["eq"] : [])
    },
    done: S => S.got.has("done"),
    after: { say: yes },
    advanceAfter: 4600,
  }
}

/** A box a wide, b tall and h deep, put together, with its three lengths on it. */
const boxShown = (a: number, b: number, h: number) => (S: Scene) => netBoard(S, w25Net(a, b, h), { t: 1, labs: [{ key: "la", face: "mid", i: 0, j: 1, tex: String(a) }, { key: "lh", face: "mid", i: 1, j: 2, tex: String(h) }, { key: "lb", face: "right", i: 1, j: 0, tex: String(b) }] })

// ── done together: a cuboid's net ────────────────────────────────────────

/** A box 2 by 3 by 4: four faces in a row, the front in blue. */
const TOGETHER: Paper = { dims: [2, 3, 4], given: [[4, 4, 2, 4], [1, 4, 3, 4], [6, 4, 3, 4], [9, 4, 2, 4]], cols: { g0: BLUE }, size: [12, 12], known: "2 \\times 3 \\times 4\\text{ cm}" }
/** Those four, still round the box, to be opened out into the row. */
const ROUND: Net = netFromRects(rects(TOGETHER.given, "g"))
const CUBOID: Beat[] = titled("A cuboid's net", [
  watch("box", "This box is $2$ cm by $3$ cm by $4$ cm.", S => { boxShown(2, 4, 3)(S); look(S) }, 2.8),
  {
    id: "box-row", say: "Four of its faces open out into a row.",
    enter: S => {
      netBoard(S, ROUND, { t: 1, cols: { g0: BLUE } })
      unfold(S, 0, 2.6, 0.9)
      look(S)
    },
    cta: "", ctaAfter: 4.2,
  },
  {
    ...chooseAlone("box-top", "The top still has to go on. How big is it?", S => { paperBoard(S, TOGETHER); S.mode = "none" }, ["$2$ by $3$", "$3$ by $4$", "$2$ by $4$"], 0, {
      1: "Those are the sides of the box. The top is as wide as the blue face.",
      2: "That's the size of the blue face. Which side of it does the top join?",
    }, "The top is as wide as the blue face, and as deep as the side."),
    advanceAfter: undefined,
  },
  drawBeat("box-draw", "Now draw the top and the bottom.", {
    ...TOGETHER,
    guide: [{ at: [4, 8, 2, 3], say: "Pull from one corner to the opposite one, over the dashed face." }, { at: [4, 1, 2, 3], say: "Now the bottom, under the blue face." }],
  }, "Six faces, and it folds into the box."),
])

/** The lesson with what is asked, and a cuboid's net drawn together before its surface area. */
export const OWN: Beat[] = (() => {
  const own = rework(BEATS, {
    asks: {
      "not-every": { say: "Do these six squares fold into a cube?", options: ["No", "Yes"], no: "Fold up the two at one end. What happens to the ones beside them?", after: 6600, hide: S => { S.acts = [] } },
      "w25-fold": { say: "How many different sizes of face does it have?", options: ["$3$", "$6$", "$2$"], no: "Each face has another just like it. Count the different ones.", after: 6000, hide: S => { S.acts = []; S.net!.cols = {} } },
    },
  }), at = own.findIndex(b => b.id === "w25")
  return [...own.slice(0, at), ...CUBOID, ...own.slice(at)]
})()

// ── done alone ───────────────────────────────────────────────────────────

/** 4024/11/O/N/18 Q10: a closed box, 2 by 4 by 3, with three of its faces drawn. */
const W18: Paper = { dims: [2, 4, 3], given: [[3, 4, 2, 4], [0, 4, 3, 4], [5, 4, 3, 4]], size: [12, 12], known: "2 \\times 4 \\times 3\\text{ cm}" }
const W18B: Paper = { dims: [4, 3, 2], given: [[2, 4, 4, 3], [0, 4, 2, 3], [6, 4, 2, 3]], size: [12, 12], known: "4 \\times 3 \\times 2\\text{ cm}" }
/** 4024/12/M/J/21 Q6: a square base 4 cm, volume 48 cm³, only the base drawn. */
const S21: Paper = { dims: [4, 4, 3], given: [[4, 5, 4, 4]], size: [16, 16], known: "\\text{Volume} = 48\\text{ cm}^3", noSize: (w, h) => (w === 4 || h === 4 ? "How tall is the box? Its base is $16$ cm$^2$ and its volume $48$ cm$^3$." : `This box has no face that is ${units(w, h)}.`) }
const S21B: Paper = { dims: [3, 3, 2], given: [[4, 4, 3, 3]], size: [12, 12], known: "\\text{Volume} = 18\\text{ cm}^3", noSize: (w, h) => (w === 3 || h === 3 ? "How tall is the box? Its base is $9$ cm$^2$ and its volume $18$ cm$^3$." : `This box has no face that is ${units(w, h)}.`) }

/** A total surface area from a net, typed; then it folds up. */
function areaAlone(id: string, say0: string, net: Net, labs: NetLab[], answer: number, typed: string, slips: { v: number; say: string }[], yes: string): Beat {
  return {
    ...askBeat(id, say0, S => { netBoard(S, net, { t: 0, labs, flat: TOP }); S.floorGrid = 0; S.keyRows = 3; look(S, ["eq", "keypad"]) }, { name: "\\text{Surface area}", col: CHALK, answer, shown: `${answer}\\text{ cm}^2`, typed, exact: true, after: "\\text{ cm}^2", slips, walk: [] }),
    walk: undefined,
    advanceAfter: FOLDED,
    after: { say: yes, show: fold() },
  }
}
/** A prism on a right-angled triangle (legs a and b), its net with the lengths needed on it. */
const prismLabs = (a: number, b: number, c: number, len: number): NetLab[] => [
  { key: "pa", face: "mid", i: 0, j: 1, tex: String(a), in: true }, { key: "pb", face: "top", i: 1, j: 2, tex: String(b) }, { key: "pc", face: "top", i: 2, j: 0, tex: String(c) }, { key: "pl", face: "right", i: 1, j: 2, tex: String(len) },
]
/** 4024/12/M/J/18 Q17: a square base with the point straight above one corner: two upright triangles, two leaning ones. */
function cornerPyramid(s: number, h: number): Net {
  const L = Math.hypot(s, h), lean = 180 - (Math.atan2(h, s) * 180) / Math.PI
  return { faces: [
    { id: "base", flat: [[0, 0], [s, 0], [s, s], [0, s]] },
    { id: "left", flat: [[0, 0], [0, s], [-h, s]], parent: "base", hinge: [0, 1], angle: 90 },
    { id: "back", flat: [[0, s], [s, s], [0, s + h]], parent: "base", hinge: [0, 1], angle: 90 },
    { id: "front", flat: [[0, 0], [s, 0], [0, -L]], parent: "base", hinge: [0, 1], angle: lean },
    { id: "right", flat: [[s, s], [s, 0], [s + L, s]], parent: "base", hinge: [0, 1], angle: lean },
  ] }
}
const pyrLabs = (s: number, h: number, L: number): NetLab[] => [
  { key: "ys", face: "base", i: 0, j: 1, tex: String(s), in: true }, { key: "yt", face: "base", i: 1, j: 2, tex: String(s), in: true }, { key: "yh", face: "left", i: 1, j: 2, tex: String(h) }, { key: "yl", face: "right", i: 0, j: 2, tex: String(L) },
]
/** The nets with an area or a volume to find (for the checks). */
export const NETS = { prism: prismNet(3, 4, 4), prismB: prismNet(6, 8, 3), pyr: cornerPyramid(3, 4), pyrB: cornerPyramid(4, 3) }

export const ALONE: ToolQ<Scene>[] = [
  {
    what: "completing a net",
    beats: titled("On your own", [
      watch("a1", "The diagram shows a closed box. The box is a cuboid.", S => { boxShown(2, 3, 4)(S); look(S) }, 3.0),
      drawBeat("a1-net", "Complete the drawing of the net of the box.", W18, "It folds into the box, $2$ by $4$ by $3$."),
    ]),
    like: [drawBeat("a1b", `${NOW}Complete the net of this box.`, W18B, "It folds into the box, $4$ by $3$ by $2$.")],
  },
  {
    what: "a net from a volume",
    beats: [
      watch("a2", "The base of a cuboid is a square with side length $4$ cm.", S => { paperBoard(S, { ...S21, known: undefined }); S.mode = "none"; look(S) }, 2.8),
      watch("a2-v", "The volume of the cuboid is $48$ cm$^3$.", S => { paperBoard(S, S21); S.mode = "none"; look(S, ["eq"]) }, 2.6),
      drawBeat("a2-net", "The base is drawn for you. Complete the net of the cuboid.", S21, "$48 \\div 16 = 3$, so it is $3$ cm tall."),
    ],
    like: [drawBeat("a2b", `${NOW}This is the square base. Complete the net.`, S21B, "$18 \\div 9 = 2$, so it is $2$ cm tall.")],
  },
  {
    // 4024/12/O/N/18 Q14(b)
    what: "surface area from a net",
    beats: [
      watch("a3", "This is the net of a triangular prism. The lengths are in cm.", S => { netBoard(S, NETS.prism, { t: 0, labs: prismLabs(3, 4, 5, 4), flat: TOP }); S.floorGrid = 0; look(S) }, 3.0),
      areaAlone("a3-area", "Find the total surface area of the prism.", NETS.prism, prismLabs(3, 4, 5, 4), 60, "3*4+3*4+4*4+5*4", [
        { v: 48, say: "That's the three rectangles. Add the two triangles." },
        { v: 54, say: "That has only one triangle in it. There are two." },
        { v: 72, say: "Each triangle is half of $3 \\times 4$." },
        { v: 24, say: "That's the volume. The surface area is all the faces added up." },
        { v: 12, say: "That's the two triangles. Add the three rectangles." },
      ], "Two triangles of $6$, and rectangles of $12$, $16$ and $20$."),
    ],
    like: [areaAlone("a3b", `${NOW}Find the total surface area of this prism.`, NETS.prismB, prismLabs(6, 8, 10, 3), 120, "6*8+6*3+8*3+10*3", [
      { v: 72, say: "That's the three rectangles. Add the two triangles." },
      { v: 96, say: "That has only one triangle in it. There are two." },
      { v: 168, say: "Each triangle is half of $6 \\times 8$." },
      { v: 48, say: "That's the two triangles. Add the three rectangles." },
    ], "Two triangles of $24$, and rectangles of $18$, $24$ and $30$.")],
  },
]

// ── the check ────────────────────────────────────────────────────────────

/** One more square makes it a net. */
const oneMore = (id: string, say0: string, given: Cell[]): Beat => ({ ...makeBeat(id, say0, { k: 1, area: [-1, -1, 4, 3], start: given[0], given }), advanceAfter: undefined, after: { say: "Its six faces close up into a cube." } })

/** The edge of a cube from the area of its net. */
function edgeAlone(id: string, say0: string, total: number, edge: number): Beat {
  const face = total / 6, cross = netFromRects(rects([[1, 1, 1, 1], [0, 1, 1, 1], [2, 1, 1, 1], [3, 1, 1, 1], [1, 0, 1, 1], [1, 2, 1, 1]], "c"))
  return {
    ...askBeat(id, say0, S => { netBoard(S, cross, { t: 0, flat: TOP, labs: [{ key: "e", face: "c3", i: 1, j: 2, tex: "?", col: PINK }] }); S.floorGrid = 0; S.keyRows = 3; look(S, ["eq", "keypad"]) }, {
      name: "\\text{Edge}", col: PINK, answer: edge, shown: `${edge}\\text{ cm}`, typed: String(edge), exact: true, after: "\\text{ cm}", walk: [],
      slips: [
        { v: face, say: `That's the area of one face. What length times itself makes $${face}$?` },
        { v: face / 2, say: `The area of one face is $${face}$. What length times itself makes that?` },
        { v: total / 4, say: "How many faces does a cube have?" },
      ],
    }),
    walk: undefined,
    advanceAfter: 5000,
    after: { say: `Each face is $${total} \\div 6 = ${face}$ cm$^2$, so each edge is $${edge}$ cm.`, show: S => { dropLab(S, "e"); addLab(S, { key: "e2", face: "c3", i: 1, j: 2, tex: `${edge}\\text{ cm}`, col: GREEN }) } },
  }
}

/** A net with one face missing. */
const K3: Paper = { dims: [4, 3, 2], given: [[2, 4, 4, 3], [0, 4, 2, 3], [6, 4, 2, 3], [2, 7, 4, 2], [2, 2, 4, 2]], size: [12, 12], noSize: () => "Each face has another just like it. Which one is on its own?" }
const K3B: Paper = { dims: [3, 4, 1], given: [[3, 4, 3, 4], [2, 4, 1, 4], [6, 4, 1, 4], [7, 4, 3, 4], [3, 8, 3, 1]], size: [12, 12], noSize: K3.noSize }

/** Every net that is drawn (for the checks). */
export const PAPERS = { TOGETHER, W18, W18B, S21, S21B, K3, K3B }

/** A prism's volume from its net, typed; then it folds up. */
function volumeAlone(id: string, say0: string, board: (S: Scene) => void, answer: number, typed: string, slips: { v: number; say: string }[], yes: string): Beat {
  return {
    ...askBeat(id, say0, S => { board(S); S.keyRows = 3; look(S, ["eq", "keypad"]) }, { name: "\\text{Volume}", col: CHALK, answer, shown: `${answer}\\text{ cm}^3`, typed, exact: true, after: "\\text{ cm}^3", slips, walk: [] }),
    walk: undefined,
    advanceAfter: FOLDED,
    // letters that meet would print over each other, so they go; the lengths stay
    after: { say: yes, show: S => { S.names = {}; fold([-38, 24])(S) } },
  }
}
/** 4024/12/O/N/20 Q14(c), its lengths on the net. */
const letteredWith = (S: Scene) => {
  lettered(S, [{ key: "lf", face: "top", i: 0, j: 1, tex: "2", in: true }, { key: "lg", face: "top", i: 1, j: 2, tex: "2" }, { key: "lj", face: "left", i: 0, j: 3, tex: "5" }])
  S.letterDir = { ...S.letterDir, G: [-1, 0.2] }
}

export const CHECK: ToolQ<Scene>[] = [
  {
    what: "Finishing a cube's net",
    beats: [oneMore("k1", "Tap one more square to make the net of a cube.", [[0, 1], [1, 1], [2, 1], [3, 1], [1, 2]])],
    like: [oneMore("k1b", `${NOW}Tap one more square to make the net of a cube.`, [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]])],
  },
  {
    what: "A net to size",
    beats: [edgeAlone("k2", "The area of this net of a cube is $54$ cm$^2$. How long is each edge?", 54, 3)],
    like: [edgeAlone("k2b", `${NOW}The net's area is $96$ cm$^2$. How long is each edge?`, 96, 4)],
  },
  {
    what: "A missing face",
    beats: [drawBeat("k3", "One face of this cuboid's net is missing. Draw it.", K3, "It is the partner of the big face, $4$ by $3$.")],
    like: [drawBeat("k3b", `${NOW}One face is missing. Draw it.`, K3B, "It is the partner of the top, $3$ by $1$.")],
  },
  {
    // 4024/12/M/J/18 Q17(b)
    what: "Surface area from a net",
    beats: [areaAlone("k4", "This is the net of a pyramid. Find its total surface area.", NETS.pyr, pyrLabs(3, 4, 5), 36, "3*3+3*4+3*5", [
      { v: 27, say: "That's the four triangles. Add the square base." },
      { v: 63, say: "Each triangle is half of its base times its height." },
      { v: 9, say: "That's the base. Add the four triangles." },
      { v: 22.5, say: "There are two of each triangle." },
      { v: 21, say: "There are two more triangles, with sides $3$ and $5$." },
    ], "The base is $9$, two triangles are $6$ and two are $7.5$.")],
    like: [areaAlone("k4b", `${NOW}Find the total surface area of this pyramid.`, NETS.pyrB, pyrLabs(4, 3, 5), 48, "4*4+4*3+4*5", [
      { v: 32, say: "That's the four triangles. Add the square base." },
      { v: 80, say: "Each triangle is half of its base times its height." },
      { v: 16, say: "That's the base. Add the four triangles." },
    ], "The base is $16$, two triangles are $6$ and two are $10$.")],
  },
  {
    what: "Volume from a net",
    beats: [volumeAlone("k5", "This net folds into a prism. Find its volume.", letteredWith, 10, "2*2/2*5", [
      { v: 20, say: "The end is a triangle. Its area is half of $2 \\times 2$." },
      { v: 2, say: "That's the area of the triangle. Multiply by the length." },
    ], "The triangle's area is $2$, and the prism is $5$ cm long.")],
    like: [volumeAlone("k5b", `${NOW}Find the volume of this triangular prism.`, S => { netBoard(S, prismNet(3, 4, 6), { t: 0, labs: prismLabs(3, 4, 5, 6), flat: TOP }); S.floorGrid = 0 }, 36, "3*4/2*6", [
      { v: 72, say: "The end is a triangle. Its area is half of $3 \\times 4$." },
      { v: 6, say: "That's the area of the triangle. Multiply by the length." },
      { v: 84, say: "That's the surface area. The volume is the triangle's area times the length." },
    ], "The triangle's area is $6$, and the prism is $6$ cm long.")],
  },
]
