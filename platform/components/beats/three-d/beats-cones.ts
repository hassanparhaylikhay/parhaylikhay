/**
 * Pyramids, cones and spheres (5.4, lesson 3 of 3), on the 3D board.
 *
 * A cone beside a cylinder with the same base and height: the student
 * guesses how many cones of water fill it, then pours them in, one tap a
 * cone, and three fill it exactly, so a cone is a third: ⅓πr²h. A pyramid
 * is a third of its prism in the same way (4024/21/M/J/23 Q1(d)(i): y =
 * 27x). The slant height l goes down the side; r, h and l make a right
 * angle; the curved surface is πrl and the base πr² (4024/22/M/J/10
 * Q12(a)). A sphere: (4/3)πr³ and 4πr²; a hemisphere is half, plus its flat
 * circle (4024/21/O/N/24 Q6(a), the sphere in a cube of 343 cm³;
 * 4024/12/O/N/25 Q18, the cylinder and hemisphere of equal volume).
 *
 * Colours: a radius or a base blue, a height yellow, a slant height pink
 * while it is unknown, results green, water blue.
 */

import { applyParts } from "../chapter"
import { atom, row, op, eqSlow, type ENode } from "../equation"
import { type Scene, type V3, BLUE, YELLOW, PINK, CHALK, segKey, addSeg, say, choose, later, goodView } from "./scene"
import { CUBE_ROOT_KEYS } from "../calc"
import { type Beat, look, watch, lens, c, pyrBoard, boxBoard } from "./kit"
import { type Curved, place, tippedVolume } from "./solids"
import { curvedBoard, curvedHit, coneParts, tag, ask, over, inTurn, ease } from "./curvekit"

// ── the cone and the cylinder ────────────────────────────────────────────

/** The part a phrase is about glows a soft white (a found value keeps its own colour; green is only for a right answer). */
const HERE = CHALK

const R = 1.1, H = 2.4
const CONE_AT: V3 = [-1.9, 0, 0], LIFT: V3 = [-1.9, 0, 1.4], CYL_AT: V3 = [1.6, 0, 0]
/**
 * Where the cup's brim rests while it pours: just inside the cylinder's rim,
 * high enough that the cup clears it. The cup tips about this point.
 */
const LIP: V3 = [CYL_AT[0] - R + 0.35, 0, H + 0.95]
/** the point of the brim the water runs over (in the cone's own frame, once it is turned over) */
const LIP_LOCAL: V3 = [-R, 0, 0]
/** how far past empty the cup tips (radians) */
const TIP_MAX = 1.42
const CUP = { kind: "cone" as const, r: R, h: H }

/** The cup turned over (point down) and tipped by phi toward the cylinder, its brim on LIP. */
function cupPose(phi: number): { at: V3; turn: number } {
  const turn = Math.PI + phi
  const q = place({ ...CUP, turn }, LIP_LOCAL)
  return { at: [LIP[0] - q[0], LIP[1] - q[1], LIP[2] - q[2]], turn }
}
/** How much water the cup holds when tipped by phi, as a fraction of full; and the tip for a fraction poured. */
const FULL = (Math.PI * R * R * H) / 3
const HELD: number[] = Array.from({ length: 241 }, (_, i) => {
  const phi = (TIP_MAX * i) / 240
  return i === 0 ? 1 : Math.min(1, tippedVolume({ ...CUP, ...cupPose(phi) }, LIP[2]) / FULL)
})
function tipFor(poured: number): number {
  const want = 1 - poured
  for (let i = 1; i < HELD.length; i++) {
    if (HELD[i] <= want) {
      const a = HELD[i - 1], b = HELD[i], f = a === b ? 1 : (a - want) / (a - b)
      return (TIP_MAX * (i - 1 + f)) / 240
    }
  }
  return TIP_MAX
}
/** The stream from the brim: it leaves sideways a little and falls onto the water below. */
function streamPath(flow: number, surface: number): V3[] {
  const v = 0.35 + 0.9 * flow, g = 9.8, drop = Math.max(0.05, LIP[2] - surface)
  const T = Math.sqrt((2 * drop) / g)
  return Array.from({ length: 16 }, (_, k) => { const t = (T * k) / 15; return [LIP[0] + v * t, 0, LIP[2] - 0.5 * g * t * t] as V3 })
}

/** The cone (standing, or turned over and held up) and the cylinder, with water in each (the cylinder's in thirds). */
function pourBoard(S: Scene, o: { cone?: "up" | "over"; coneFull?: boolean; cyl?: number; cylOp?: number; thirds?: number } = {}) {
  const over0 = o.cone === "over"
  const cone: Curved = { kind: "cone", r: R, h: H, at: over0 ? LIFT : CONE_AT, turn: over0 ? Math.PI : 0, fill: { level: o.coneFull ? H : 0, col: BLUE } }
  const cyl: Curved = { kind: "cylinder", r: R, h: H, at: CYL_AT, fill: { level: (o.cyl ?? 0) * H, col: BLUE }, op: o.cylOp ?? 1, levels: [] }
  // room for the cup where it pours, tipped up over the cylinder's rim
  const high = cupPose(TIP_MAX), apex = place({ ...CUP, ...high }, [0, 0, H]), back = place({ ...CUP, ...high }, [R, 0, 0])
  curvedBoard(S, [cone, cyl], { extra: [[LIFT[0] - R, 0, LIFT[2] + H], [LIFT[0] + R, 0, LIFT[2] + H], [CYL_AT[0] + R + 0.7, 0, H], apex, back], view: [-6, 14], rect: true })
  for (let n = 1; n <= (o.thirds ?? 0); n++) thirdTag(S, n)
}
/** A third of the cylinder filled: a dashed line at its top, and its number beside it. */
const thirdTag = (S: Scene, n: number) => {
  tag(S, `third${n}`, [CYL_AT[0] + R + 0.4, 0, ((n - 0.5) * H) / 3], String(n), CHALK)
  const cy = S.curveds[1]
  if (cy && n < 3 && !(cy.levels ?? []).includes((n * H) / 3)) cy.levels = [...(cy.levels ?? []), (n * H) / 3]
}
const coneOf = (S: Scene) => S.curveds[0]
const cylOf = (S: Scene) => S.curveds[1]

/**
 * Pour the cup into the cylinder: it glides over, its brim on the
 * cylinder's rim, and tips about its brim. Its water stays level and runs
 * over the brim, so what is left is the cup cut by a level line; the
 * cylinder rises by exactly what leaves it. Then it tips back, empty,
 * glides home, and (unless it was the last) fills again.
 */
function pour(S: Scene, n: number, last: boolean, then: (S: Scene) => void) {
  const L0 = ((n - 1) / 3) * H
  const home = LIFT, there = cupPose(0).at
  S.vals.busy = 1
  over(S, 1.0, (S2, t) => { const e = ease(t); coneOf(S2).at = [home[0] + (there[0] - home[0]) * e, 0, home[2] + (there[2] - home[2]) * e] }, 0.05)
  over(S, 3.0, (S2, t) => {
    const cn = cylOf(S2), cp = coneOf(S2)
    // poured at a steady rate, easing in and out at the ends
    const f = ease(t), phi = tipFor(f), pose = cupPose(phi)
    cp.at = pose.at
    cp.turn = pose.turn
    cp.fill = undefined
    cp.pour = { level: LIP[2], col: BLUE }
    const lv = L0 + (H / 3) * f
    cn.fill = { level: lv, col: BLUE }
    // how fast it pours (the rate of f, 0 to 1): the stream is that thick
    const flow = 4 * t * (1 - t)
    S2.stream = f < 0.999 && t > 0.01 ? { pts: streamPath(flow, CYL_AT[2] + lv), w: 2 + 7 * Math.sqrt(flow), op: 1, col: BLUE } : null
  }, 0.1, S2 => { S2.stream = null; thirdTag(S2, n) })
  over(S, 0.5, (S2, t) => { const p = cupPose(tipFor(1) + (TIP_MAX - tipFor(1)) * ease(t)); coneOf(S2).at = p.at; coneOf(S2).turn = p.turn }, 0.05)
  over(S, 0.9, (S2, t) => { const p = cupPose(TIP_MAX * (1 - ease(t))); const cp = coneOf(S2); cp.at = p.at; cp.turn = p.turn; cp.pour = undefined; cp.fill = { level: 0, col: BLUE } }, 0.3)
  over(S, 0.8, (S2, t) => { const e = ease(t); coneOf(S2).at = [there[0] + (home[0] - there[0]) * e, 0, there[2] + (home[2] - there[2]) * e]; coneOf(S2).turn = Math.PI }, 0.1)
  if (!last) over(S, 0.7, (S2, t) => { coneOf(S2).fill = { level: H * t, col: BLUE } }, 0.1)
  S.acts.push({ dur: 0.05, end: S2 => { S2.vals.busy = 0; then(S2) } })
}

/** One cone, with its parts drawn and labelled as asked (`letters`: A on the edge, B the point, C the middle, as the paper has them). */
function coneBoard(S: Scene, o: { r?: number; h?: number; rLab?: string; hLab?: string; lLab?: string; lCol?: string; letters?: boolean; glow?: string; base?: boolean; right?: boolean; tri?: boolean; glowSeg?: "r" | "h" | "l" } = {}) {
  const cone: Curved = { kind: "cone", r: o.r ?? 1.8, h: o.h ?? 2.4, ends: o.base ? BLUE : undefined, pulse: o.base, glow: o.glow }
  const { O, T, R: Rim } = coneParts(cone, [-1, -0.25, 0])
  curvedBoard(S, [cone], { pts: { O, T, R: Rim }, names: o.letters ? { R: "A", T: "B", O: "C" } : {}, view: [-20, 14] })
  const lCol = o.lCol ?? PINK
  if (o.rLab) { addSeg(S, "O", "R", { col: BLUE, grown: true, glow: o.glowSeg === "r" }); S.lens[segKey("O", "R")] = lens(o.rLab, BLUE) }
  if (o.hLab) { addSeg(S, "O", "T", { col: YELLOW, grown: true, glow: o.glowSeg === "h" }); S.lens[segKey("O", "T")] = lens(o.hLab, YELLOW) }
  if (o.lLab) { addSeg(S, "T", "R", { col: lCol, grown: true, glow: o.glowSeg === "l" }); S.lens[segKey("T", "R")] = lens(o.lLab, lCol) }
  if (o.right) S.rights = [{ at: "O", a: "T", b: "R" }]
  if (o.tri) S.tris = [{ id: "rhl", pts: ["O", "T", "R"], col: PINK, pulse: true }]
  S.dots = ["O"]
}

/** The paper's cone (4024/22/M/J/10 Q12): AC = 9, BC = 12, AB to find (or found). */
/** A cone's volume, for the first time it is worked out: r and h in the figure's colours. */
const coneVol = () => row([atom("cv", "V"), op("cve", "="), atom("cvf", "\\tfrac{1}{3}"), atom("cvp", "\\pi"), atom("cvr", "r^2", { col: BLUE }), atom("cvh", "h", { col: YELLOW })])

const s10 = (S: Scene, o: { ab?: string; glow?: string; base?: boolean; glowSeg?: "r" | "h" | "l" } = {}) =>
  coneBoard(S, { r: 1.8, h: 2.4, rLab: "9", hLab: "12", lLab: o.ab ?? "?", lCol: PINK, letters: true, right: true, glow: o.glow, base: o.base, glowSeg: o.glowSeg })

// ── pyramids ─────────────────────────────────────────────────────────────

/** A square-based pyramid, its base lit, inside the cuboid with the same base and height (faint). */
function pyrInBox(S: Scene, o: { box?: boolean; base?: string; h?: string } = {}) {
  pyrBoard(S, { l: 5, w: 5, h: 5, names: {}, height: true })
  S.faceLit = { 0: BLUE }
  if (o.box) {
    for (const n of ["A", "B", "C", "D"]) {
      const p = S.P3[n]
      S.P3[`${n}2`] = [p[0], p[1], 5]
      addSeg(S, n, `${n}2`, { faint: true, grown: true, col: CHALK })
    }
    for (const [a, b] of [["A2", "B2"], ["B2", "C2"], ["C2", "D2"], ["D2", "A2"]]) addSeg(S, a, b, { faint: true, grown: true, col: CHALK })
    S.fitPts = [...(S.fitPts ?? []), "A2", "B2", "C2", "D2"]
  }
  if (o.base) S.lens[segKey("A", "B")] = lens(o.base, BLUE)
  if (o.h) S.lens[segKey("X", "E")] = lens(o.h, YELLOW)
  S.edgeCol[segKey("X", "E")] = YELLOW
}

// ── spheres ──────────────────────────────────────────────────────────────

/** A sphere with its centre and a radius drawn. */
function sphereBoard(S: Scene, o: { glow?: string; rLab?: string } = {}) {
  const r = 1.8
  curvedBoard(S, [{ kind: "sphere", h: 0, r, glow: o.glow }], { pts: { O: [0, 0, r], P: [r * 0.94, -r * 0.34, r] }, view: [-20, 14] })
  S.dots = ["O"]
  if (o.rLab) { addSeg(S, "O", "P", { col: BLUE, grown: true }); S.lens[segKey("O", "P")] = lens(o.rLab, BLUE) }
}

/** A hemisphere as a bowl, its flat face on top (lit, if asked), and a radius across it. */
function bowlBoard(S: Scene, o: { glow?: string; flat?: boolean; rLab?: string; r?: number } = {}) {
  const r = o.r ?? 1.8
  curvedBoard(S, [{ kind: "hemisphere", h: 0, r, flip: true, glow: o.glow, ends: o.flat ? BLUE : undefined, pulse: o.flat }], { pts: { O: [0, 0, r], P: [r * 0.94, -r * 0.34, r] }, view: [-20, 22] })
  S.dots = ["O"]
  if (o.rLab) { addSeg(S, "O", "P", { col: BLUE, grown: true }); S.lens[segKey("O", "P")] = lens(o.rLab, BLUE) }
}

/** The sphere that just fits in a cube (4024/21/O/N/24 Q6(a)): the cube's volume on it, then its side, then the radius. */
function cubeSphere(S: Scene, o: { vol?: boolean; side?: boolean; touch?: boolean; across?: boolean; r?: boolean; glow?: boolean } = {}) {
  boxBoard(S, { l: 3.6, w: 3.6, h: 3.6, letters: false })
  // fitted to how it looks, so the cube fills its room
  goodView(S, -28, 16)
  S.fitRect = S.w >= 560 ? [-28, 16] : null
  S.curveds = [{ kind: "sphere", h: 0, r: 1.8, glow: o.glow ? HERE : undefined }]
  S.P3.O = [0, 0, 1.8]
  S.P3.P = [1.8 * 0.94, -1.8 * 0.34, 1.8]
  // where it touches the bottom and the top
  S.P3.Bt = [0, 0, 0]
  S.P3.Tp = [0, 0, 3.6]
  S.dots = ["O"]
  if (o.vol !== false) tag(S, "v", [3.4, 0, 2.6], "343\\text{ cm}^3", CHALK)
  S.P3._v = [4.4, 0, 2.6]
  S.fitPts = [...(S.fitPts ?? []), "_v"]
  if (o.side) S.lens[segKey("E", "H")] = lens("7", YELLOW)
  if (o.touch) S.glowPts = ["Bt", "Tp"]
  if (o.across) { addSeg(S, "Bt", "Tp", { col: YELLOW }); S.lens[segKey("Bt", "Tp")] = lens("7", YELLOW); S.dots = ["O", "Bt", "Tp"] }
  if (o.r) { addSeg(S, "O", "P", { col: BLUE, grown: true }); S.lens[segKey("O", "P")] = lens("3.5", BLUE) }
  look(S)
}

/** The cylinder 6 cm tall and the hemisphere with the same radius and volume (4024/12/O/N/25 Q18). */
function w25Board(S: Scene, o: { r?: string; glow?: string; flat?: boolean; only?: "cyl"; ghost?: boolean; thirds?: 2 | 3; tags?: boolean } = {}) {
  const r = 1.5
  const cyl: Curved = { kind: "cylinder", r, h: 1.0, at: [-2.1, 0, 0], glow: o.glow === "cyl" ? HERE : undefined }
  const bowl: Curved = { kind: "hemisphere", h: 0, r, flip: true, at: [2.1, 0, 0], glow: o.glow === "bowl" ? HERE : undefined, ends: o.flat ? BLUE : undefined, pulse: o.flat }
  // the other half of the sphere, faint: a whole sphere is two of them
  const top: Curved = { kind: "hemisphere", h: 0, r, at: [2.1, 0, r], op: 0.35 }
  const solids = o.only === "cyl" ? [cyl] : o.ghost ? [cyl, bowl, top] : [cyl, bowl]
  const k = (n: number): V3 => [-2.1 + (r * n) / 3, 0, 1]
  curvedBoard(S, solids, {
    pts: { CO: [-2.1, 0, 1], CR: [-2.1 + r, 0, 1], CB: [-2.1 + r, 0, 0], HO: [2.1, 0, r], HR: [2.1 + r * 0.94, -r * 0.34, r], T1: k(1), T2: k(2) },
    view: [-12, 22], extra: [[2.1, 0, 2 * r + 0.4], [2.1 + r, 0, 0], [2.1 - r, 0, 0]], rect: true,
  })
  addSeg(S, "CO", "CR", { col: BLUE, grown: true })
  S.lens[segKey("CO", "CR")] = lens(o.r ?? "r", BLUE)
  S.lens[segKey("CR", "CB")] = lens("6", YELLOW)
  addSeg(S, "CR", "CB", { col: YELLOW, grown: true })
  if (o.only !== "cyl") {
    addSeg(S, "HO", "HR", { col: BLUE, grown: true })
    S.lens[segKey("HO", "HR")] = lens(o.r ?? "r", BLUE)
  }
  S.dots = o.only === "cyl" ? ["CO"] : ["CO", "HO"]
  // r in thirds along the cylinder's radius: two of them are 6, or all three
  if (o.thirds) {
    // closed in on the cylinder's top, so its radius is big enough to split in three
    S.fitPts = ["CO", "CR", "CB", "T1", "T2", ...Object.keys(S.P3).filter(k => k.startsWith("_k0_"))]
    // the hemisphere is off to the side, out of the close-up
    S.curveds = S.curveds.slice(0, 1)
    delete S.segs[segKey("HO", "HR")]
    delete S.lens[segKey("HO", "HR")]
    S.dots = S.dots.filter(d => d !== "HO")
    delete S.lens[segKey("CO", "CR")]
    S.dots = [...S.dots, "T1", "T2"]
    if (o.thirds === 2) { addSeg(S, "CO", "T2", { col: PINK, grown: true }); S.lens[segKey("CO", "T2")] = lens("6", PINK) }
    else for (const [a, b] of [["CO", "T1"], ["T1", "T2"], ["T2", "CR"]]) { addSeg(S, a, b, { col: PINK, grown: true }); S.lens[segKey(a, b)] = lens("3", PINK) }
  }
  if (o.tags) { tag(S, "cv", [2.1, -2.2, 1.9], "162\\pi", CHALK); tag(S, "fv", [2.1, -2.2, 0.6], "81\\pi", BLUE) }
}

/** Two rows, one over the other (no bar between them). */
const stack2 = (id: string, a: ENode, b: ENode): ENode => ({ k: "frac", id, num: a, den: b, col: "rgba(0,0,0,0)" })
const cylVol = () => [atom("l1", "\\pi r^2", { col: BLUE }), op("x", "\\times"), atom("l2", "6", { col: YELLOW })]
const hemVol = () => [atom("r1", "\\tfrac{2}{3}", { col: PINK }), atom("r2", "\\pi r^3", { col: BLUE })]

const vol = (rest: ENode[]) => row([atom("vn", "\\text{Volume}"), op("eq", "="), ...rest])

const BEATS: Beat[] = [
  // ── 1. The volume of a cone ──
  watch("cone", "This is a *cone*. Its base is a circle, and it comes to a point.", S => {
    curvedBoard(S, [{ kind: "cone", r: 1.6, h: 2.8, ends: BLUE, tip: YELLOW }], { view: [-20, 16] })
    look(S)
  }, 2.4),
  watch("cone-cyl", "Here is a cylinder with the same base and the same height.", S => {
    pourBoard(S, { cone: "up", cylOp: 0 })
    over(S, 1.0, (S2, t) => { cylOf(S2).op = t }, 0.5)
    look(S)
  }, 2.4),
  watch("cone-fill", "Let's turn the cone over and fill it with water.", S => {
    pourBoard(S, { cone: "up" })
    // turned over, point down, it is a cup; then the water rises from its point to the brim
    over(S, 1.5, (S2, t) => { const cn = coneOf(S2), e = ease(t); cn.turn = Math.PI * e; cn.at = [CONE_AT[0], 0, LIFT[2] * e] }, 0.6)
    over(S, 1.6, (S2, t) => { coneOf(S2).fill = { level: H * t, col: BLUE } }, 0.3)
    look(S)
  }, 4.6),
  {
    id: "cone-guess", say: "How many cones of water will fill the cylinder?",
    enter: S => {
      pourBoard(S, { cone: "over", coneFull: true })
      choose(S, ["$2$", "$3$", "$4$"], 1, true, (S2, _k, right) => { if (right) say(S2, "Spot on.", "calm", 2.4); S2.got.add("picked") })
      look(S, ["chips"])
    },
    done: S => S.got.has("picked"),
    advanceAfter: 1800,
  },
  {
    id: "cone-pour", say: "Tap the cone to pour it in.",
    enter: S => {
      pourBoard(S, { cone: "over", coneFull: true })
      S.vals.n = 0
      S.onTapAny = (S2, p) => {
        if (S2.vals.busy || S2.got.has("done")) return
        if (curvedHit(S2, p) !== 0) { say(S2, "Tap the cone.", "calm", 2.2); return }
        const n = (S2.vals.n ?? 0) + 1
        S2.vals.n = n
        S2.note = null
        pour(S2, n, n === 3, S3 => {
          if (n < 3) { say(S3, n === 1 ? "That's one. Tap it again." : "That's two.", "calm", 2.6); return }
          S3.got.add("done")
          S3.flashGood = 1
          say(S3, "Three cones fill it exactly.", "calm", 600)
        })
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: 2600,
  },
  watch("cone-third", "So a cone holds a third of the cylinder.", S => {
    pourBoard(S, { cone: "over", cyl: 1, thirds: 3 })
    S.eqFn = () => row([atom("cn", "\\text{cone}"), op("eq", "="), atom("t", "\\tfrac{1}{3}", { col: PINK }), op("x", "\\times"), atom("cy", "\\text{cylinder}")])
    look(S, ["eq"])
  }, 2.6),
  watch("cone-formula", "The cylinder is $\\pi r^2 h$, so the cone is $\\frac{1}{3}\\pi r^2 h$.", S => {
    coneBoard(S, { r: 1.6, h: 2.8, rLab: "r", hLab: "h" })
    S.eqFn = () => vol([atom("t", "\\tfrac{1}{3}", { col: PINK }), atom("p", "\\pi"), atom("r", "r^2", { col: BLUE }), atom("h", "h", { col: YELLOW })])
    look(S, ["eq"])
  }, 2.8),
  watch("pyr-third", "A pyramid is a third of its prism in the same way.", S => {
    pyrInBox(S, { box: true })
    S.eqFn = () => vol([atom("t", "\\tfrac{1}{3}", { col: PINK }), op("x", "\\times"), atom("b", "\\text{base area}", { col: BLUE }), op("x2", "\\times"), atom("h", "\\text{height}", { col: YELLOW })])
    look(S, ["eq"])
  }, 2.8),
  watch("s23-pyr", "This pyramid has a square base of side $9$ cm. Its height is $x$ cm.", S => {
    pyrInBox(S, { base: "9", h: "x" })
    look(S)
  }, 2.2),
  ask("s23-27", "Show that its volume is $27x$. What is $\\frac{1}{3} \\times 9^2$?", S => { pyrInBox(S, { base: "9", h: "x" }) }, {
    lead: "\\tfrac{1}{3} \\times 9^2", answer: 27, typed: "27",
    slips: [{ v: 81, say: "That's the base, $9^2$. Now take a third of it." }, { v: 3, say: "Square the $9$ first: $9^2 = 81$." }],
    rightNote: "So the volume is $27 \\times x$, which is $27x$.",
    walk: [
      { say: "The base is a square, so its area is $9^2 = 81$.", tex: "9^2 = 81", show: S => { S.faceGlow = [0] } },
      { say: "The volume is a third of the base area times the height.", tex: "81 \\div 3", show: S => { S.edgeGlow = { [segKey("X", "E")]: YELLOW } } },
    ],
  }),

  // ── 2. Slant height ──
  watch("h", "A cone's height $h$ goes straight up the middle, from the base to the point.", S => { coneBoard(S, { hLab: "h", glowSeg: "h" }); look(S) }, 2.6),
  watch("l", "Its *slant height* $l$ goes down the side, from the point to the edge of the base.", S => { coneBoard(S, { hLab: "h", lLab: "l", glowSeg: "l" }); look(S) }, 2.6),
  {
    id: "tap-l", say: "Tap the slant height.",
    enter: S => {
      coneBoard(S, { rLab: "r", hLab: "h", lLab: "l" })
      S.mode = "tapSeg"
      S.tapSegs = [segKey("O", "R"), segKey("O", "T"), segKey("T", "R")]
      S.onSeg = (S2, key) => {
        if (S2.got.has("tap")) return
        if (key === segKey("O", "T")) { say(S2, "That's the height, straight up the middle.", "wrong", 3.6); return }
        if (key === segKey("O", "R")) { say(S2, "That's the radius, across the base.", "wrong", 3.6); return }
        S2.got.add("tap")
        S2.mode = "none"
        S2.segs[key].glow = true
        S2.touched = key
        S2.flashGood = 1
        S2.note = null
      }
      look(S)
    },
    done: S => S.got.has("tap"),
    advanceAfter: 1500,
  },
  watch("rhl", "$r$, $h$ and $l$ make a right-angled triangle, so $l^2 = r^2 + h^2$.", S => {
    coneBoard(S, { rLab: "r", hLab: "h", lLab: "l", right: true, tri: true })
    S.eqFn = () => row([atom("l", "l^2", { col: PINK }), op("eq", "="), atom("r", "r^2", { col: BLUE }), op("pl", "+"), atom("h", "h^2", { col: YELLOW })])
    look(S, ["eq"])
  }, 2.8),
  watch("pirl", "Its curved surface is $\\pi r l$. It uses the slant height.", S => {
    coneBoard(S, { rLab: "r", lLab: "l", glow: HERE })
    S.eqFn = () => row([atom("cs", "\\text{Curved surface}"), op("eq", "="), atom("p", "\\pi"), atom("r", "r", { col: BLUE }), atom("l", "l", { col: PINK })])
    look(S, ["eq"])
  }, 2.8),
  watch("base", "Its base is a circle, so the base's area is $\\pi r^2$.", S => {
    coneBoard(S, { rLab: "r", base: true })
    S.eqFn = () => row([atom("bs", "\\text{Base}"), op("eq", "="), atom("p", "\\pi"), atom("r", "r^2", { col: BLUE })])
    look(S, ["eq"])
  }, 2.4),

  // ── 3. An exam question ──
  watch("s10", "$AC = 9$ cm and $BC = 12$ cm.", S => {
    s10(S)
    later(S, 1.2, S2 => say(S2, "The paper gives you $\\frac{1}{3}\\pi r^2 h$ and $\\pi r l$.", "calm", 600))
    look(S)
  }, 2.4),
  ask("s10-ab", "Calculate $AB$, the slant height.", S => s10(S, { glowSeg: "l" }), {
    lead: "AB", col: PINK, unit: "cm", answer: 15, typed: "15",
    slips: [{ v: 21, say: "Square them first: $9^2 + 12^2$." }, { v: 225, say: "That's $AB^2$. Now take its square root." }],
    then: S => { S.lens[segKey("T", "R")] = lens("15", PINK) },
    walk: [
      { say: "$ABC$ is a right-angled triangle, so use Pythagoras.", tex: `AB^2 = ${c(BLUE, "9")}^2 + ${c(YELLOW, "12")}^2`, show: S => { S.tris = [{ id: "abc", pts: ["O", "T", "R"], col: PINK, pulse: true }] } },
      { say: "Square each one: $81$ and $144$.", tex: "AB^2 = 81 + 144", show: S => { S.edgeGlow = { [segKey("O", "R")]: BLUE, [segKey("O", "T")]: YELLOW } } },
      { say: "Add them.", tex: "AB^2 = 225", show: S => { S.edgeGlow = { [segKey("T", "R")]: PINK } } },
      { say: "$AB$ is the square root of $225$.", tex: "AB = \\sqrt{225}", show: S => { S.edgeGlow = { [segKey("T", "R")]: PINK } } },
    ],
  }),
  ask("s10-curved", "Find its curved surface area, $\\pi r l$.", S => s10(S, { ab: "15", glow: HERE }), {
    lead: "\\text{Curved}", unit: "cm2", answer: Math.PI * 9 * 15, sf: 3, typed: "p*9*15",
    slips: [{ v: Math.PI * 9 * 12, say: "That used the height. The curved surface uses the slant height, $15$." }],
    then: S => tag(S, "cs", [1.2, -1.6, 1.4], "424\\text{ cm}^2", CHALK),
    walk: [
      { say: "$r$ is $9$.", tex: `\\pi \\times ${c(BLUE, "9")}`, show: S => { S.edgeGlow = { [segKey("O", "R")]: BLUE } } },
      { say: "The slant height $l$ is $15$.", tex: `\\pi \\times ${c(BLUE, "9")} \\times ${c(PINK, "15")}`, show: S => { S.edgeGlow = { [segKey("T", "R")]: PINK } } },
      { say: "Press $\\pi$, times $9$, times $15$.", show: S => { if (S.curveds[0]) S.curveds[0].glow = HERE } },
    ],
  }),
  ask("s10-total", "Add the base to find the total surface area.", S => { s10(S, { ab: "15", base: true }); tag(S, "cs", [1.2, -1.6, 1.4], "424\\text{ cm}^2", CHALK) }, {
    lead: "\\text{Total}", unit: "cm2", answer: Math.PI * 9 * 15 + Math.PI * 81, sf: 3, typed: "p*9*15+p*9^",
    slips: [{ v: Math.PI * 9 * 15 + Math.PI * 18, say: "The base is a circle's area: $\\pi \\times 9^2$." }, { v: Math.PI * 81, say: "That's the base on its own. Add the curved surface." }],
    walk: [
      { say: "The base is a circle of radius $9$.", tex: `\\pi \\times ${c(BLUE, "9")}^2`, show: S => { if (S.curveds[0]) S.curveds[0].pulse = true } },
      { say: "Add it to the curved surface.", tex: "\\pi \\times 9 \\times 15 + \\pi \\times 9^2", show: S => { S.tags = S.tags.map(t => ({ ...t, pulse: true })) } },
    ],
  }),
  ask("s10-vol", "Calculate the volume of the cone.", S => s10(S, { ab: "15" }), {
    lead: "\\text{Volume}", unit: "cm3", answer: (Math.PI * 81 * 12) / 3, sf: 3, typed: "p*9^*12/3",
    // the first cone volume to work out: its formula stays on the board above the box
    above: () => coneVol(),
    slips: [{ v: Math.PI * 81 * 12, say: "That's the whole cylinder. A cone is a third of it." }, { v: (Math.PI * 81 * 15) / 3, say: "The volume uses the height, $12$, not the slant height." }],
    walk: [
      { say: "The base is a circle of radius $9$: $\\pi \\times 9^2$.", tex: `\\pi \\times ${c(BLUE, "9")}^2`, show: S => { S.edgeGlow = { [segKey("O", "R")]: BLUE } } },
      { say: "The height is $12$.", tex: `\\pi \\times ${c(BLUE, "9")}^2 \\times ${c(YELLOW, "12")}`, show: S => { S.edgeGlow = { [segKey("O", "T")]: YELLOW } } },
      { say: "That would be the cylinder. The cone is a third of it.", tex: `\\pi \\times ${c(BLUE, "9")}^2 \\times ${c(YELLOW, "12")} \\div 3`, show: S => { if (S.curveds[0]) S.curveds[0].glow = HERE } },
    ],
  }),

  // ── 4. Spheres ──
  watch("sphere", "A *sphere* is a ball. Every point on it is the same distance $r$ from its centre.", S => { sphereBoard(S, { rLab: "r" }); look(S) }, 2.6),
  watch("sph-vol", "Its volume is $\\frac{4}{3}\\pi r^3$.", S => {
    sphereBoard(S, { rLab: "r" })
    S.eqFn = () => vol([atom("f", "\\tfrac{4}{3}", { col: PINK }), atom("p", "\\pi"), atom("r", "r^3", { col: BLUE })])
    later(S, 1.0, S2 => say(S2, "The paper gives you this.", "calm", 600))
    look(S, ["eq"])
  }, 2.4),
  watch("sph-area", "Its surface area is $4\\pi r^2$.", S => {
    sphereBoard(S, { rLab: "r", glow: HERE })
    S.eqFn = () => row([atom("sa", "\\text{Surface area}"), op("eq", "="), atom("f", "4", { col: PINK }), atom("p", "\\pi"), atom("r", "r^2", { col: BLUE })])
    look(S, ["eq"])
  }, 2.4),
  watch("hemi", "A *hemisphere* is half a sphere.", S => {
    const r = 1.8
    curvedBoard(S, [{ kind: "hemisphere", h: 0, r, flip: true }, { kind: "hemisphere", h: 0, r, at: [0, 0, r] }], { view: [-20, 22], extra: [[0, 0, 2 * r + 1.4]] })
    over(S, 1.4, (S2, t) => { const top = S2.curveds[1]; top.at = [0, 0, r + 1.2 * ease(t)]; top.op = 1 - 0.75 * ease(t) }, 0.8)
    look(S)
  }, 3),
  watch("hemi-curved", "Its curved part is half of $4\\pi r^2$, which is $2\\pi r^2$.", S => {
    bowlBoard(S, { glow: HERE, rLab: "r" })
    S.eqFn = () => row([atom("cs", "\\text{Curved}"), op("eq", "="), atom("f", "2", { col: PINK }), atom("p", "\\pi"), atom("r", "r^2", { col: BLUE })])
    look(S, ["eq"])
  }, 2.6),
  watch("hemi-flat", "Its flat face is a circle, $\\pi r^2$. So in all it has $3\\pi r^2$.", S => {
    bowlBoard(S, { flat: true, rLab: "r" })
    S.eqFn = () => row([atom("a", "2\\pi r^2"), op("pl", "+"), atom("b", "\\pi r^2", { col: BLUE }), op("eq", "="), atom("t", "3\\pi r^2", { col: PINK })])
    look(S, ["eq"])
  }, 2.8),

  // ── 5. Sphere questions ──
  // 4024/21/O/N/24 Q6(a), a calculator paper
  watch("w24-cube", "A sphere just fits inside a cube.", S => cubeSphere(S, { vol: false }), 2.4),
  watch("w24-343", "The cube's volume is $343\\text{ cm}^3$.", S => cubeSphere(S), 2.4),
  ask("w24-side", "How long is one side of the cube?", S => cubeSphere(S), {
    lead: "\\text{Side}", col: YELLOW, unit: "cm", answer: 7, typed: "R343", keys: CUBE_ROOT_KEYS,
    above: () => row([atom("s3", "\\text{side}^3", { col: YELLOW }), op("se", "="), atom("sv", "343")]),
    slips: [
      { v: 343 / 3, say: "That divides by $3$. The side cubed is $343$, so use the cube root." },
      { v: Math.sqrt(343), say: "That's the square root. A cube needs the cube root, $\\sqrt[3]{\\;}$." },
    ],
    then: S => { S.lens[segKey("E", "H")] = lens("7", YELLOW) },
    walk: [
      { say: "A cube's volume is side $\\times$ side $\\times$ side.", tex: "\\text{side} \\times \\text{side} \\times \\text{side} = 343", show: S => { S.edgeGlow = { [segKey("E", "H")]: YELLOW } } },
      { say: "That is the side cubed.", tex: "\\text{side}^3 = 343", show: S => { S.edgeGlow = { [segKey("E", "H")]: YELLOW } } },
      { say: "The cube root undoes a cube. Press $\\sqrt[3]{\\;}$, then $343$.", tex: "\\text{side} = \\sqrt[3]{343}", show: S => { S.keyHint = ["∛"] } },
    ],
  }),
  watch("w24-touch", "The sphere touches the bottom and the top of the cube.", S => cubeSphere(S, { side: true, touch: true }), 2.6),
  ask("w24-r", "So what is the sphere's radius?", S => cubeSphere(S, { side: true, across: true }), {
    lead: "r", col: BLUE, unit: "cm", answer: 3.5, typed: "3.5",
    slips: [{ v: 7, say: "$7$ goes right across the sphere. That's its diameter." }],
    then: S => { addSeg(S, "O", "P", { col: BLUE, grown: true }); S.lens[segKey("O", "P")] = lens("3.5", BLUE) },
    walk: [
      { say: "From the bottom to the top is $7$. That goes right across the sphere.", tex: "7", show: S => { S.edgeGlow = { [segKey("Bt", "Tp")]: YELLOW } } },
      { say: "The radius goes from the centre to the edge: half of that.", tex: "7 \\div 2", show: S => { S.glowPts = ["O"] } },
    ],
  }),
  ask("w24-vol", "Calculate the volume of the sphere.", S => cubeSphere(S, { side: true, r: true }), {
    lead: "\\text{Volume}", unit: "cm3", answer: (4 / 3) * Math.PI * 3.5 ** 3, sf: 3, typed: "4/3*p*3.5#",
    // the first sphere volume to work out: its formula stays above the box
    above: () => vol([atom("f", "\\tfrac{4}{3}", { col: PINK }), atom("p", "\\pi"), atom("r", "r^3", { col: BLUE })]),
    slips: [{ v: (4 / 3) * Math.PI * 343, say: "Use the radius, $3.5$, not the side." }, { v: 4 * Math.PI * 3.5 * 3.5, say: "That's the surface area. The volume is $\\frac{4}{3}\\pi r^3$." }],
    walk: [
      { say: "The volume of a sphere is $\\frac{4}{3}\\pi r^3$.", tex: "\\tfrac{4}{3} \\pi r^3", show: S => { if (S.curveds[0]) S.curveds[0].glow = HERE } },
      { say: "Its radius is $3.5$.", tex: `\\tfrac{4}{3} \\times \\pi \\times ${c(BLUE, "3.5")}^3`, show: S => { if (S.curveds[0]) S.curveds[0].glow = undefined; S.edgeGlow = { [segKey("O", "P")]: BLUE } } },
      { say: "On the calculator, $3.5^3$ is $3.5$ then $x^3$.", show: S => { S.keyHint = ["x³"] } },
    ],
  }),

  // 4024/12/O/N/25 Q18, a non-calculator paper
  watch("w25-cyl", "This cylinder is $6$ cm tall. Its radius is $r$.", S => { w25Board(S, { only: "cyl" }); look(S) }, 2.6),
  watch("w25-hemi", "This hemisphere has the same radius, $r$.", S => {
    w25Board(S)
    const b = S.curveds[1]
    if (b) b.op = 0
    over(S, 1.0, (S2, t) => { const b2 = S2.curveds[1]; if (b2) b2.op = t }, 0.3)
    look(S)
  }, 2.6),
  watch("w25-same", "They hold the same volume.", S => {
    w25Board(S)
    inTurn(S, [[0.6, S2 => { S2.curveds[0].glow = HERE }], [1.4, S2 => { S2.curveds[0].glow = undefined; S2.curveds[1].glow = HERE }], [1.4, S2 => { S2.curveds[1].glow = undefined }]])
    look(S)
  }, 3.8),
  {
    id: "w25-cylv", say: "What is the cylinder's volume?",
    enter: S => {
      w25Board(S, { glow: "cyl" })
      choose(S, ["$\\pi r^2 \\times 6$", "$2\\pi r \\times 6$", "$\\pi r \\times 6$"], 0, false, (S2, k, right) => {
        if (right) { S2.got.add("cyl"); S2.flashGood = 1; S2.note = null; S2.eqFn = () => row([atom("cn", "\\text{Cylinder}"), op("ce", "="), ...cylVol()]); return }
        say(S2, k === 1 ? "$2\\pi r$ is the circumference. The volume uses the circle's area, $\\pi r^2$." : "The circle's area is $\\pi r^2$: $r$ is squared.", "wrong", 4)
      })
      look(S, ["chips", "eq"])
    },
    done: S => S.got.has("cyl"),
    advanceAfter: 2000,
  },
  watch("w25-sphere", "A whole sphere is $\\frac{4}{3}\\pi r^3$.", S => {
    w25Board(S, { ghost: true })
    S.eqFn = () => row([atom("sn", "\\text{Sphere}"), op("se", "="), atom("sf", "\\tfrac{4}{3}", { col: PINK }), atom("sp", "\\pi r^3", { col: BLUE })])
    later(S, 1.2, S2 => say(S2, "The paper gives you this.", "calm", 600))
    look(S, ["eq"])
  }, 2.6),
  {
    id: "w25-half", say: "The hemisphere is half of it. What is half of $\\frac{4}{3}$?",
    enter: S => {
      w25Board(S, { ghost: true })
      S.eqFn = () => row([atom("sn", "\\text{Sphere}"), op("se", "="), atom("sf", "\\tfrac{4}{3}", { col: PINK }), atom("sp", "\\pi r^3", { col: BLUE })])
      choose(S, ["$\\frac{2}{3}$", "$\\frac{8}{3}$", "$\\frac{1}{3}$"], 0, false, (S2, k, right) => {
        if (!right) { say(S2, k === 1 ? "That's double it. Half of $4$ thirds is $2$ thirds." : "That's a quarter of it. Half of $4$ thirds is $2$ thirds.", "wrong", 4); return }
        S2.got.add("half")
        S2.flashGood = 1
        S2.note = null
        S2.eqFn = () => row([atom("hn", "\\text{Hemisphere}"), op("he", "="), ...hemVol()])
        // the other half goes: what is left is the hemisphere
        over(S2, 0.9, (S3, t) => { const g = S3.curveds[2]; if (g) g.op = 0.35 * (1 - t) }, 0.2)
      })
      look(S, ["chips", "eq"])
    },
    done: S => S.got.has("half"),
    advanceAfter: 2200,
  },
  watch("w25-eq", "The volumes are equal.", S => {
    w25Board(S)
    S.vals.m = 0
    inTurn(S, [[1.4, S2 => { S2.vals.m = 1; eqSlow(S2.eq, 1.2) }]])
    S.eqFn = S2 => (S2.vals.m ?? 0) === 0
      ? stack2("st", row([atom("cn", "\\text{Cylinder}"), op("ce", "="), ...cylVol()]), row([atom("hn", "\\text{Hemisphere}"), op("he", "="), ...hemVol()]))
      : row([...cylVol(), op("eq", "="), ...hemVol()])
    look(S, ["eq"])
  }, 3.4),
  watch("w25-split", "$\\pi r^3$ is $\\pi r^2 \\times r$.", S => {
    w25Board(S)
    S.vals.m = 0
    inTurn(S, [[0.9, S2 => { S2.vals.m = 1; eqSlow(S2.eq, 1.0) }]])
    S.eqFn = S2 => (S2.vals.m ?? 0) === 0
      ? row([...cylVol(), op("eq", "="), ...hemVol()])
      : row([...cylVol(), op("eq", "="), atom("r1", "\\tfrac{2}{3}", { col: PINK }), op("x2", "\\times"), atom("r2", "\\pi r^2", { col: BLUE }), op("x3", "\\times"), atom("r3", "r", { col: BLUE })])
    look(S, ["eq"])
  }, 3),
  watch("w25-div", "$\\pi r^2$ is on both sides. Divide both sides by it.", S => {
    w25Board(S)
    S.vals.m = 1
    S.vals.st = -1
    // the two πr² light, strike out, and what is left closes up
    inTurn(S, [[1.4, S2 => { S2.vals.st = S2.time }], [1.0, S2 => { S2.vals.m = 2; eqSlow(S2.eq, 1.2) }]])
    S.eqFn = S2 => {
      const m = S2.vals.m ?? 1, st = (S2.vals.st ?? -1) >= 0 ? S2.vals.st : undefined
      if (m === 1) return row([atom("l1", "\\pi r^2", { col: BLUE, strike: st, pulse: st === undefined }), op("x", "\\times"), atom("l2", "6", { col: YELLOW }), op("eq", "="), atom("r1", "\\tfrac{2}{3}", { col: PINK }), op("x2", "\\times"), atom("r2", "\\pi r^2", { col: BLUE, strike: st, pulse: st === undefined }), op("x3", "\\times"), atom("r3", "r", { col: BLUE })])
      return row([atom("l2", "6", { col: YELLOW }), op("eq", "="), atom("r1", "\\tfrac{2}{3}", { col: PINK }), op("x3", "\\times"), atom("r3", "r", { col: BLUE })])
    }
    look(S, ["eq"])
  }, 4.4),
  ask("w25-third", "Two thirds of $r$ is $6$. What is one third of $r$?", S => w25Board(S, { thirds: 2 }), {
    lead: "\\tfrac{1}{3} \\text{ of } r", col: PINK, unit: "cm", answer: 3, typed: "3",
    above: () => row([atom("l2", "6", { col: YELLOW }), op("eq", "="), atom("r1", "\\tfrac{2}{3}", { col: PINK }), op("x3", "\\times"), atom("r3", "r", { col: BLUE })]),
    slips: [{ v: 4, say: "That's two thirds of $6$. Here two thirds of $r$ is $6$: the $6$ is two parts." }, { v: 2, say: "That splits $6$ into three. It is only two thirds: split it into two." }],
    walk: [
      { say: "The radius is split into three equal parts. Two of them make $6$.", tex: "2 \\text{ parts} = 6", show: S => { S.edgeGlow = { [segKey("CO", "T2")]: PINK } } },
      { say: "So one part is half of $6$.", tex: "6 \\div 2", show: S => { S.edgeGlow = { [segKey("CO", "T2")]: PINK } } },
    ],
  }),
  ask("w25-r", "So what is $r$?", S => w25Board(S, { thirds: 3 }), {
    lead: "r", col: BLUE, unit: "cm", answer: 9, typed: "9",
    above: () => row([atom("t", "\\tfrac{1}{3} \\text{ of } r", { col: PINK }), op("eq", "="), atom("v", "3")]),
    slips: [{ v: 6, say: "That's two of the thirds. $r$ is all three." }, { v: 1, say: "That divides. $r$ is three of the thirds: multiply." }],
    walk: [
      { say: "Each third of $r$ is $3$.", tex: "3", show: S => { S.edgeGlow = { [segKey("CO", "T1")]: PINK } } },
      { say: "$r$ is three of them.", tex: "3 \\times 3", show: S => { S.edgeGlow = { [segKey("CO", "T1")]: PINK, [segKey("T1", "T2")]: PINK, [segKey("T2", "CR")]: PINK } } },
    ],
  }),
  watch("w25-9", "So the radius is $9$ cm.", S => { w25Board(S, { r: "9" }); look(S) }, 2.2),
  ask("w25-curved", "The hemisphere's curved part is $2\\pi r^2$. What is it, in terms of $\\pi$?", S => w25Board(S, { r: "9", glow: "bowl" }), {
    lead: "\\text{Curved}", unit: "cm2", answer: 162 * Math.PI, shown: "162\\pi", typed: "162p", piForm: true,
    above: () => row([atom("cn", "\\text{Curved}"), op("ce", "="), atom("c2", "2", { col: PINK }), atom("cp", "\\pi r^2", { col: BLUE })]),
    slips: [{ v: 324 * Math.PI, say: "That's $4\\pi r^2$, a whole sphere. The curved part of a hemisphere is half: $2\\pi r^2$." }, { v: 36 * Math.PI, say: "That's $2 \\times 2 \\times 9$. Square the $9$ first: $9^2 = 81$." }],
    walk: [
      { say: "$r$ is $9$, so $r^2$ is $81$.", tex: `${c(BLUE, "9")}^2 = 81`, show: S => { S.edgeGlow = { [segKey("HO", "HR")]: BLUE } } },
      { say: "Two lots of $81\\pi$.", tex: "2 \\times 81\\pi", show: S => { const b = S.curveds[1]; if (b) b.glow = HERE } },
    ],
  }),
  ask("w25-flat", "Its flat face is a circle. What is its area, in terms of $\\pi$?", S => w25Board(S, { r: "9", flat: true }), {
    lead: "\\text{Flat}", unit: "cm2", answer: 81 * Math.PI, shown: "81\\pi", typed: "81p", piForm: true,
    above: () => row([atom("fn", "\\text{Flat}"), op("fe", "="), atom("fp", "\\pi r^2", { col: BLUE })]),
    slips: [{ v: 18 * Math.PI, say: "That's $2 \\times 9$. A circle's area is $\\pi r^2$: square the $9$." }],
    walk: [
      { say: "The flat face is a circle of radius $9$.", tex: `\\pi \\times ${c(BLUE, "9")}^2`, show: S => { S.edgeGlow = { [segKey("HO", "HR")]: BLUE } } },
      { say: "$9^2$ is $81$.", tex: "81\\pi", show: S => { const b = S.curveds[1]; if (b) b.pulse = true } },
    ],
  }),
  ask("w25-area", "So what is the hemisphere's total surface area?", S => w25Board(S, { r: "9", tags: true }), {
    lead: "\\text{Total}", unit: "cm2", answer: 243 * Math.PI, shown: "243\\pi", typed: "243p", piForm: true,
    slips: [{ v: 162 * Math.PI, say: "That's the curved part. Add the flat circle too." }, { v: 324 * Math.PI, say: "That's a whole sphere's surface. A hemisphere has half of it, plus its flat face." }],
    walk: [
      { say: "The curved part is $162\\pi$.", tex: "162\\pi", show: S => { const b = S.curveds[1]; if (b) b.glow = HERE } },
      { say: "The flat face is $81\\pi$.", tex: "162\\pi + 81\\pi", show: S => { const b = S.curveds[1]; if (b) { b.glow = undefined; b.ends = BLUE; b.pulse = true } } },
    ],
  }),

  // ── the end ──
  {
    id: "end", say: "A cone is a third of its cylinder. A hemisphere is half a sphere.",
    enter: S => {
      curvedBoard(S, [{ kind: "cone", r: 1.1, h: 2.2, at: [-2.6, 0, 0] }, { kind: "sphere", h: 0, r: 1.1, at: [0, 0, 0] }, { kind: "hemisphere", h: 0, r: 1.1, flip: true, at: [2.6, 0, 0] }], { view: [-8, 16] })
      const ln = (id: string, name: string, v: string, a: string) => row([atom(`${id}n`, `\\text{${name}}`), op(`${id}c`, "\\quad"), atom(`${id}v`, v, { col: YELLOW }), op(`${id}q`, "\\quad"), atom(`${id}a`, a, { col: BLUE })])
      const st = (id: string, top: ENode, under: ENode): ENode => ({ k: "frac", id, num: top, den: under, col: "rgba(0,0,0,0)" })
      S.eqFn = () => st("e1", ln("k", "Cone", "\\tfrac{1}{3}\\pi r^2 h", "\\pi r l + \\pi r^2"), st("e2", ln("s", "Sphere", "\\tfrac{4}{3}\\pi r^3", "4\\pi r^2"), ln("h", "Hemisphere", "\\tfrac{2}{3}\\pi r^3", "3\\pi r^2")))
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

applyParts(BEATS, [
  ["cone", "The volume of a cone"],
  ["h", "Slant height"],
  ["s10", "A cone question"],
  ["sphere", "Spheres"],
  ["w24-cube", "Sphere questions"],
])

export { BEATS }
