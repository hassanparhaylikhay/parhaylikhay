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
import { type Scene, type V3, BLUE, YELLOW, GREEN, PINK, CHALK, segKey, addSeg, say, choose, later } from "./scene"
import { type Beat, look, watch, lens, c, pyrBoard, boxBoard } from "./kit"
import { type Curved, place } from "./solids"
import { curvedBoard, curvedHit, coneParts, tag, ask, over, inTurn, ease } from "./curvekit"

// ── the cone and the cylinder ────────────────────────────────────────────

const R = 1.1, H = 2.4
const CONE_AT: V3 = [-1.9, 0, 0], LIFT: V3 = [-1.9, 0, 1.4], CYL_AT: V3 = [1.6, 0, 0]
/** how far the cone tips over to pour */
const TIP = 1.9

/** The cone (standing, or turned over and held up) and the cylinder, with water in each (the cylinder's in thirds). */
function pourBoard(S: Scene, o: { cone?: "up" | "over"; coneFull?: boolean; cyl?: number; cylOp?: number; thirds?: number } = {}) {
  const over0 = o.cone === "over"
  const cone: Curved = { kind: "cone", r: R, h: H, at: over0 ? LIFT : CONE_AT, turn: over0 ? Math.PI : 0, fill: { level: o.coneFull ? H : 0, col: BLUE } }
  const cyl: Curved = { kind: "cylinder", r: R, h: H, at: CYL_AT, fill: { level: (o.cyl ?? 0) * H, col: BLUE }, op: o.cylOp ?? 1 }
  curvedBoard(S, [cone, cyl], { extra: [[LIFT[0] - R, 0, LIFT[2] + H], [LIFT[0] + R, 0, LIFT[2] + H], [CYL_AT[0] + R + 0.7, 0, H]], view: [-6, 14], rect: true })
  for (let n = 1; n <= (o.thirds ?? 0); n++) thirdTag(S, n)
}
const thirdTag = (S: Scene, n: number) => tag(S, `third${n}`, [CYL_AT[0] + R + 0.4, 0, ((n - 0.5) * H) / 3], String(n), GREEN)
const coneOf = (S: Scene) => S.curveds[0]
const cylOf = (S: Scene) => S.curveds[1]

/** Pour the cone into the cylinder: it tips over, empties as the cylinder fills a third more, turns back, and (unless it was the last) fills again. */
function pour(S: Scene, n: number, last: boolean, then: (S: Scene) => void) {
  const L0 = ((n - 1) / 3) * H
  S.vals.busy = 1
  over(S, 0.6, (S2, t) => { coneOf(S2).turn = Math.PI + TIP * ease(t) }, 0.05)
  over(S, 1.4, (S2, t) => {
    const cn = coneOf(S2), cy = cylOf(S2)
    cn.fill = { level: H * (1 - t), col: BLUE }
    const lv = L0 + (H / 3) * ease(t)
    cy.fill = { level: lv, col: BLUE }
    // the stream from the cone's lip down into the cylinder
    const a = place(cn, [R, 0, 0]), b = place(cn, [-R, 0, 0])
    S2.stream = { from: a[0] > b[0] ? a : b, to: [CYL_AT[0] - R * 0.35, 0, Math.max(lv, 0.1)], op: Math.min(1, t * 8, (1 - t) * 8), col: BLUE }
  }, 0.05, S2 => { S2.stream = null; thirdTag(S2, n) })
  over(S, 0.5, (S2, t) => { coneOf(S2).turn = Math.PI + TIP * (1 - ease(t)) }, 0.05)
  if (!last) over(S, 0.6, (S2, t) => { coneOf(S2).fill = { level: H * t, col: BLUE } }, 0.1)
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
  coneBoard(S, { r: 1.8, h: 2.4, rLab: "9", hLab: "12", lLab: o.ab ?? "?", lCol: o.ab && o.ab !== "?" ? GREEN : PINK, letters: true, right: true, glow: o.glow, base: o.base, glowSeg: o.glowSeg })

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
function cubeSphere(S: Scene, o: { side?: boolean; r?: boolean } = {}) {
  boxBoard(S, { l: 3.6, w: 3.6, h: 3.6, letters: false })
  S.curveds = [{ kind: "sphere", h: 0, r: 1.8 }]
  S.P3.O = [0, 0, 1.8]
  S.P3.P = [1.8 * 0.94, -1.8 * 0.34, 1.8]
  S.dots = ["O"]
  tag(S, "v", [3.4, 0, 2.6], "343\\text{ cm}^3", CHALK)
  S.P3._v = [4.4, 0, 2.6]
  S.fitPts = [...(S.fitPts ?? []), "_v"]
  if (o.side) S.lens[segKey("E", "H")] = lens("7", GREEN)
  if (o.r) { addSeg(S, "O", "P", { col: BLUE, grown: true }); S.lens[segKey("O", "P")] = lens("3.5", BLUE) }
  look(S)
}

/** The cylinder 6 cm tall and the hemisphere with the same radius and volume (4024/12/O/N/25 Q18). */
function w25Board(S: Scene, o: { r?: string; glow?: string; flat?: boolean } = {}) {
  const r = 1.5
  const cyl: Curved = { kind: "cylinder", r, h: 1.0, at: [-2.1, 0, 0] }
  const bowl: Curved = { kind: "hemisphere", h: 0, r, flip: true, at: [2.1, 0, 0], glow: o.glow, ends: o.flat ? BLUE : undefined, pulse: o.flat }
  curvedBoard(S, [cyl, bowl], { pts: { CO: [-2.1, 0, 1], CR: [-2.1 + r, 0, 1], CB: [-2.1 + r, 0, 0], HO: [2.1, 0, r], HR: [2.1 + r * 0.94, -r * 0.34, r] }, view: [-12, 22] })
  addSeg(S, "CO", "CR", { col: BLUE, grown: true })
  addSeg(S, "HO", "HR", { col: BLUE, grown: true })
  S.lens[segKey("CO", "CR")] = lens(o.r ?? "r", BLUE)
  S.lens[segKey("HO", "HR")] = lens(o.r ?? "r", BLUE)
  S.lens[segKey("CR", "CB")] = lens("6", YELLOW)
  S.dots = ["CO", "HO"]
}

// ── the beats ────────────────────────────────────────────────────────────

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
  watch("cone-fill", "Let's fill the cone with water and turn it over.", S => {
    pourBoard(S, { cone: "up" })
    over(S, 1.4, (S2, t) => { coneOf(S2).fill = { level: H * t, col: BLUE } }, 0.6)
    over(S, 1.5, (S2, t) => { const cn = coneOf(S2), e = ease(t); cn.turn = Math.PI * e; cn.at = [CONE_AT[0], 0, LIFT[2] * e] }, 0.3)
    look(S)
  }, 4.4),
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
    S.eqFn = () => row([atom("cn", "\\text{cone}"), op("eq", "="), atom("t", "\\tfrac{1}{3}", { col: GREEN }), op("x", "\\times"), atom("cy", "\\text{cylinder}")])
    look(S, ["eq"])
  }, 2.6),
  watch("cone-formula", "The cylinder is $\\pi r^2 h$, so the cone is $\\frac{1}{3}\\pi r^2 h$.", S => {
    coneBoard(S, { r: 1.6, h: 2.8, rLab: "r", hLab: "h" })
    S.eqFn = () => vol([atom("t", "\\tfrac{1}{3}", { col: GREEN }), atom("p", "\\pi"), atom("r", "r^2", { col: BLUE }), atom("h", "h", { col: YELLOW })])
    look(S, ["eq"])
  }, 2.8),
  watch("pyr-third", "A pyramid is a third of its prism in the same way.", S => {
    pyrInBox(S, { box: true })
    S.eqFn = () => vol([atom("t", "\\tfrac{1}{3}", { col: GREEN }), op("x", "\\times"), atom("b", "\\text{base area}", { col: BLUE }), op("x2", "\\times"), atom("h", "\\text{height}", { col: YELLOW })])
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
    coneBoard(S, { rLab: "r", lLab: "l", glow: GREEN })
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
    then: S => { S.lens[segKey("T", "R")] = lens("15", GREEN) },
    walk: [
      { say: "$ABC$ is a right-angled triangle, so use Pythagoras.", tex: `AB^2 = ${c(BLUE, "9")}^2 + ${c(YELLOW, "12")}^2`, show: S => { S.tris = [{ id: "abc", pts: ["O", "T", "R"], col: PINK, pulse: true }] } },
      { say: "Add the squares, then take the square root.", tex: "81 + 144 = 225", show: S => { S.tris = [{ id: "abc", pts: ["O", "T", "R"], col: PINK, pulse: true }] } },
    ],
  }),
  ask("s10-curved", "Find its curved surface area, $\\pi r l$.", S => s10(S, { ab: "15", glow: GREEN }), {
    lead: "\\text{Curved}", unit: "cm2", answer: Math.PI * 9 * 15, sf: 3, typed: "p*9*15",
    slips: [{ v: Math.PI * 9 * 12, say: "That used the height. The curved surface uses the slant height, $15$." }],
    then: S => tag(S, "cs", [1.2, -1.6, 1.4], "424\\text{ cm}^2", GREEN),
    walk: [
      { say: "$r$ is $9$.", tex: `\\pi \\times ${c(BLUE, "9")}`, show: S => { S.edgeGlow = { [segKey("O", "R")]: BLUE } } },
      { say: "The slant height $l$ is $15$.", tex: `\\pi \\times ${c(BLUE, "9")} \\times ${c(GREEN, "15")}`, show: S => { S.edgeGlow = { [segKey("T", "R")]: GREEN } } },
      { say: "Press $\\pi$, times $9$, times $15$.", show: S => { if (S.curveds[0]) S.curveds[0].glow = GREEN } },
    ],
  }),
  ask("s10-total", "Add the base to find the total surface area.", S => { s10(S, { ab: "15", base: true }); tag(S, "cs", [1.2, -1.6, 1.4], "424\\text{ cm}^2", GREEN) }, {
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
      { say: "That would be the cylinder. The cone is a third of it.", tex: `\\pi \\times ${c(BLUE, "9")}^2 \\times ${c(YELLOW, "12")} \\div 3`, show: S => { if (S.curveds[0]) S.curveds[0].glow = GREEN } },
    ],
  }),

  // ── 4. Spheres ──
  watch("sphere", "A *sphere* is a ball. Every point on it is the same distance $r$ from its centre.", S => { sphereBoard(S, { rLab: "r" }); look(S) }, 2.6),
  watch("sph-vol", "Its volume is $\\frac{4}{3}\\pi r^3$.", S => {
    sphereBoard(S, { rLab: "r" })
    S.eqFn = () => vol([atom("f", "\\tfrac{4}{3}", { col: GREEN }), atom("p", "\\pi"), atom("r", "r^3", { col: BLUE })])
    later(S, 1.0, S2 => say(S2, "The paper gives you this.", "calm", 600))
    look(S, ["eq"])
  }, 2.4),
  watch("sph-area", "Its surface area is $4\\pi r^2$.", S => {
    sphereBoard(S, { rLab: "r", glow: GREEN })
    S.eqFn = () => row([atom("sa", "\\text{Surface area}"), op("eq", "="), atom("f", "4", { col: GREEN }), atom("p", "\\pi"), atom("r", "r^2", { col: BLUE })])
    look(S, ["eq"])
  }, 2.4),
  watch("hemi", "A *hemisphere* is half a sphere.", S => {
    const r = 1.8
    curvedBoard(S, [{ kind: "hemisphere", h: 0, r, flip: true }, { kind: "hemisphere", h: 0, r, at: [0, 0, r] }], { view: [-20, 22], extra: [[0, 0, 2 * r + 1.4]] })
    over(S, 1.4, (S2, t) => { const top = S2.curveds[1]; top.at = [0, 0, r + 1.2 * ease(t)]; top.op = 1 - 0.75 * ease(t) }, 0.8)
    look(S)
  }, 3),
  watch("hemi-curved", "Its curved part is half of $4\\pi r^2$, which is $2\\pi r^2$.", S => {
    bowlBoard(S, { glow: GREEN, rLab: "r" })
    S.eqFn = () => row([atom("cs", "\\text{Curved}"), op("eq", "="), atom("f", "2", { col: GREEN }), atom("p", "\\pi"), atom("r", "r^2", { col: BLUE })])
    look(S, ["eq"])
  }, 2.6),
  watch("hemi-flat", "Its flat face is a circle, $\\pi r^2$. So in all it has $3\\pi r^2$.", S => {
    bowlBoard(S, { flat: true, rLab: "r" })
    S.eqFn = () => row([atom("a", "2\\pi r^2"), op("pl", "+"), atom("b", "\\pi r^2", { col: BLUE }), op("eq", "="), atom("t", "3\\pi r^2", { col: GREEN })])
    look(S, ["eq"])
  }, 2.8),

  // ── 5. Sphere questions ──
  watch("w24-cube", "A sphere just fits inside a cube. The cube's volume is $343\\text{ cm}^3$.", S => cubeSphere(S), 2.6),
  ask("w24-side", "How long is one side of the cube?", S => cubeSphere(S), {
    lead: "\\text{Side}", unit: "cm", answer: 7, typed: "7",
    slips: [{ v: 343 / 3, say: "That divided by $3$. Which number times itself times itself is $343$?" }],
    then: S => { S.lens[segKey("E", "H")] = lens("7", GREEN) },
    walk: [
      { say: "A cube's volume is side $\\times$ side $\\times$ side.", tex: "? \\times ? \\times ? = 343", show: S => { S.edgeGlow = { [segKey("E", "H")]: YELLOW } } },
      { say: "Try $7$: $7 \\times 7 = 49$, and $49 \\times 7$ is ...", tex: "7 \\times 7 \\times 7", show: S => { S.tags = S.tags.map(t => ({ ...t, pulse: true })) } },
    ],
  }),
  ask("w24-r", "So what is the sphere's radius?", S => cubeSphere(S, { side: true }), {
    lead: "r", col: BLUE, unit: "cm", answer: 3.5, typed: "3.5",
    slips: [{ v: 7, say: "$7$ goes right across the sphere. That's its diameter." }],
    then: S => { addSeg(S, "O", "P", { col: BLUE, grown: true }); S.lens[segKey("O", "P")] = lens("3.5", BLUE) },
    walk: [
      { say: "The sphere touches two opposite faces, so it is $7$ across.", show: S => { S.edgeGlow = { [segKey("E", "H")]: YELLOW } } },
      { say: "The radius goes from the centre to the edge: half of that.", tex: "7 \\div 2", show: S => { S.dots = ["O"]; S.glowPts = ["O"] } },
    ],
  }),
  ask("w24-vol", "Calculate the volume of the sphere.", S => cubeSphere(S, { side: true, r: true }), {
    lead: "\\text{Volume}", unit: "cm3", answer: (4 / 3) * Math.PI * 3.5 ** 3, sf: 3, typed: "4/3*p*3.5*3.5*3.5",
    slips: [{ v: (4 / 3) * Math.PI * 343, say: "Use the radius, $3.5$, not the side." }, { v: 4 * Math.PI * 3.5 * 3.5, say: "That's the surface area. The volume is $\\frac{4}{3}\\pi r^3$." }],
    walk: [
      { say: "The volume is $\\frac{4}{3}\\pi r^3$, with $r = 3.5$.", tex: `\\tfrac{4}{3} \\times \\pi \\times ${c(BLUE, "3.5")}^3`, show: S => { S.edgeGlow = { [segKey("O", "P")]: BLUE } } },
      { say: "$3.5^3$ is $3.5 \\times 3.5 \\times 3.5$.", show: S => { if (S.curveds[0]) S.curveds[0].glow = GREEN } },
    ],
  }),
  watch("w25-q18", "A cylinder $6$ cm tall and a hemisphere have the same radius $r$, and the same volume.", S => { w25Board(S); look(S) }, 3),
  watch("w25-eq", "So $\\pi r^2 \\times 6 = \\frac{2}{3}\\pi r^3$.", S => {
    w25Board(S)
    S.eqFn = () => row([atom("l1", "\\pi r^2", { col: BLUE }), op("x", "\\times"), atom("l2", "6", { col: YELLOW }), op("eq", "="), atom("r1", "\\tfrac{2}{3}"), atom("r2", "\\pi r^3", { col: BLUE })])
    later(S, 1.2, S2 => say(S2, "A hemisphere is half of $\\frac{4}{3}\\pi r^3$.", "calm", 600))
    look(S, ["eq"])
  }, 2.8),
  watch("w25-div", "Divide both sides by $\\pi r^2$.", S => {
    w25Board(S)
    S.vals.m = 0
    S.vals.st = -1
    // πr³ is πr² × r; the two πr² strike out; what is left closes up
    inTurn(S, [[0.6, S2 => { S2.vals.m = 1; eqSlow(S2.eq, 1.0) }], [1.6, S2 => { S2.vals.st = S2.time }], [1.0, S2 => { S2.vals.m = 2; eqSlow(S2.eq, 1.2) }]])
    S.eqFn = S2 => {
      const m = S2.vals.m ?? 0, st = (S2.vals.st ?? -1) >= 0 ? S2.vals.st : undefined
      if (m === 0) return row([atom("l1", "\\pi r^2", { col: BLUE }), op("x", "\\times"), atom("l2", "6", { col: YELLOW }), op("eq", "="), atom("r1", "\\tfrac{2}{3}"), atom("r2", "\\pi r^3", { col: BLUE })])
      if (m === 1) return row([atom("l1", "\\pi r^2", { col: BLUE, strike: st }), op("x", "\\times"), atom("l2", "6", { col: YELLOW }), op("eq", "="), atom("r1", "\\tfrac{2}{3}"), op("x2", "\\times"), atom("r2", "\\pi r^2", { col: BLUE, strike: st }), op("x3", "\\times"), atom("r3", "r", { col: BLUE })])
      return row([atom("l2", "6", { col: YELLOW }), op("eq", "="), atom("r1", "\\tfrac{2}{3}"), op("x3", "\\times"), atom("r3", "r", { col: BLUE })])
    }
    look(S, ["eq"])
  }, 5),
  ask("w25-r", "So what is $r$?", S => w25Board(S), {
    lead: "r", col: BLUE, unit: "cm", answer: 9, typed: "9",
    above: () => row([atom("l2", "6", { col: YELLOW }), op("eq", "="), atom("r1", "\\tfrac{2}{3}"), op("x3", "\\times"), atom("r3", "r", { col: BLUE })]),
    slips: [{ v: 4, say: "That's two thirds of $6$. Here two thirds of $r$ is $6$." }],
    then: S => { S.lens[segKey("CO", "CR")] = lens("9", GREEN); S.lens[segKey("HO", "HR")] = lens("9", GREEN) },
    walk: [
      { say: "Two thirds of $r$ is $6$.", tex: "\\tfrac{2}{3} \\times r = 6", show: S => { S.edgeGlow = { [segKey("CO", "CR")]: BLUE, [segKey("HO", "HR")]: BLUE } } },
      { say: "So one third of $r$ is half of that, $3$.", tex: "\\tfrac{1}{3} \\times r = 3", show: S => { S.edgeGlow = { [segKey("CO", "CR")]: BLUE, [segKey("HO", "HR")]: BLUE } } },
      { say: "The whole of $r$ is three thirds.", tex: "3 \\times 3", show: S => { S.edgeGlow = { [segKey("CO", "CR")]: BLUE, [segKey("HO", "HR")]: BLUE } } },
    ],
  }),
  ask("w25-area", "Calculate the total surface area of the hemisphere, in terms of $\\pi$.", S => w25Board(S, { r: "9" }), {
    lead: "\\text{Total}", unit: "cm2", answer: 243 * Math.PI, shown: "243\\pi", typed: "243p", piForm: true,
    slips: [{ v: 162 * Math.PI, say: "That's the curved part. Add the flat circle too." }, { v: 324 * Math.PI, say: "That's a whole sphere. A hemisphere has half of it, plus its flat face." }],
    walk: [
      { say: "Its curved part is $2\\pi r^2 = 2\\pi \\times 9^2$.", tex: "2 \\times 81\\pi = 162\\pi", show: S => { const b = S.curveds[1]; if (b) b.glow = GREEN } },
      { say: "Its flat face is a circle, $\\pi \\times 9^2 = 81\\pi$.", tex: "81\\pi", show: S => { const b = S.curveds[1]; if (b) { b.glow = undefined; b.ends = BLUE; b.pulse = true } } },
      { say: "Add the two.", tex: "162\\pi + 81\\pi", show: S => { const b = S.curveds[1]; if (b) { b.glow = GREEN; b.ends = BLUE } } },
    ],
  }),

  // ── the end ──
  {
    id: "end", say: "A cone is a third of its cylinder. A hemisphere is half a sphere.",
    enter: S => {
      curvedBoard(S, [{ kind: "cone", r: 1.1, h: 2.2, at: [-2.6, 0, 0] }, { kind: "sphere", h: 0, r: 1.1, at: [0, 0, 0] }, { kind: "hemisphere", h: 0, r: 1.1, flip: true, at: [2.6, 0, 0] }], { view: [-8, 16] })
      const ln = (id: string, name: string, v: string, a: string) => row([atom(`${id}n`, `\\text{${name}}`), op(`${id}c`, "\\quad"), atom(`${id}v`, v, { col: GREEN }), op(`${id}q`, "\\quad"), atom(`${id}a`, a, { col: BLUE })])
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
