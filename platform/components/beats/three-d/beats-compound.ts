/**
 * Compound solids (5.5), on the 3D board.
 *
 * A cone on a hemisphere (4024/22/M/J/25 Q21(a) and (b)): its volume is the
 * two volumes added; the hemisphere's height is its radius, so the cone is
 * 24 − 7 = 17 tall. Its surface: the cone lifts off to show the two flat
 * circles that meet inside, which are not on the outside, so only the two
 * curved surfaces count. A cone on a cylinder (4024/21/O/N/24 Q6(c)): the
 * cone's height from its slant height (Pythagoras), the cylinder's from the
 * ratio 2 : 3, then the three outside parts. A frustum (4024/22/M/J/10
 * Q12(b)): the small cone lifts off the top; it is the same shape, a third
 * the size, and the frustum is the big cone take away the small one.
 *
 * Colours: a radius or a flat circle blue, a height yellow, a slant height
 * pink, the part a phrase is about glowing white, results worked out
 * white (green is only for a right answer).
 */

import { applyParts } from "../chapter"
import { atom, row, op } from "../equation"
import { type Scene, type V3, BLUE, YELLOW, PINK, CHALK, segKey, addSeg, say, later } from "./scene"
import { type Beat, look, watch, lens, c } from "./kit"
import type { Curved } from "./solids"
import { curvedBoard, tag, ask, over, inTurn, ease } from "./curvekit"

/** The part a phrase is about glows a soft white (a found value keeps its own colour; green is only for a right answer). */
const HERE = CHALK

// ── a cone on a hemisphere (s25_22 Q21): 1 world unit is 5 cm ────────────

const HR = 1.4, HC = 3.4

/** The solid, its parts labelled as asked; the cone can be lifted off (`lift`) to show the circles where they join. */
function s25(S: Scene, o: { lift?: number; dia?: boolean; total?: boolean; r?: boolean; hemiH?: boolean; coneH?: boolean; slant?: string; glowCone?: boolean; glowBowl?: boolean; join?: boolean } = {}) {
  const lift = o.lift ?? 0
  const bowl: Curved = { kind: "hemisphere", h: 0, r: HR, flip: true, glow: o.glowBowl ? HERE : undefined, ends: o.join ? BLUE : undefined, pulse: o.join }
  const cone: Curved = { kind: "cone", r: HR, h: HC, at: [0, 0, HR + lift], glow: o.glowCone ? HERE : undefined, ends: o.join ? BLUE : undefined, pulse: o.join }
  const top = HR + HC
  curvedBoard(S, [bowl, cone], {
    pts: { O: [0, 0, HR], Rl: [-HR, 0, HR], Rr: [HR, 0, HR], T: [0, 0, top + lift], K: [-HR, 0, HR + lift], Bt: [0, 0, 0], Z0: [HR + 0.9, 0, 0], Z1: [HR + 0.9, 0, top] },
    // fitted to how it looks (bigger), with room on the left for the results written there
    view: [-10, 14], extra: [[0, 0, top + 1.2], [-3.4, 0, 3.2], [-3.4, 0, 0.5]], rect: true,
  })
  if (o.dia) { addSeg(S, "Rl", "Rr", { col: BLUE, grown: true }); S.lens[segKey("Rl", "Rr")] = lens("14", BLUE) }
  if (o.r) { addSeg(S, "O", "Rr", { col: BLUE, grown: true }); S.lens[segKey("O", "Rr")] = lens("7", BLUE) }
  if (o.total) { addSeg(S, "Z0", "Z1", { col: YELLOW, grown: true }); S.lens[segKey("Z0", "Z1")] = lens("24", YELLOW) }
  if (o.hemiH) { addSeg(S, "O", "Bt", { col: YELLOW, grown: true }); S.lens[segKey("O", "Bt")] = lens("7", YELLOW) }
  if (o.coneH) { addSeg(S, "O", "T", { col: YELLOW, grown: true }); S.lens[segKey("O", "T")] = lens("17", YELLOW) }
  if (o.slant) { addSeg(S, "T", "K", { col: PINK, grown: true }); S.lens[segKey("T", "K")] = lens(o.slant, PINK) }
  S.dots = ["O"]
}
/** Results carried on the solid. */
const s25Tags = (S: Scene, which: ("vc" | "vh" | "ac" | "ah")[]) => {
  if (which.includes("vc")) tag(S, "vc", [-2.4, 0, 3.2], "872.3\\text{ cm}^3", CHALK)
  if (which.includes("vh")) tag(S, "vh", [-2.4, 0, 0.5], "718.4\\text{ cm}^3", CHALK)
  if (which.includes("ac")) tag(S, "ac", [-2.4, 0, 3.2], "404.3\\text{ cm}^2", CHALK)
  if (which.includes("ah")) tag(S, "ah", [-2.4, 0, 0.5], "307.9\\text{ cm}^2", CHALK)
}

// ── a cone on a cylinder (w24_21 Q6(c)): 1 world unit is 5 cm ────────────

const CR = 1.26, CY = 1.8, CC = 1.2

function w24(S: Scene, o: { hc?: string; hy?: string; glow?: "cone" | "cyl" | "base" | null; tri?: boolean } = {}) {
  const cyl: Curved = { kind: "cylinder", r: CR, h: CY, glow: o.glow === "cyl" ? HERE : undefined, ends: o.glow === "base" ? BLUE : undefined, endsAt: [0], pulse: o.glow === "base" }
  const cone: Curved = { kind: "cone", r: CR, h: CC, at: [0, 0, CY], glow: o.glow === "cone" ? HERE : undefined }
  curvedBoard(S, [cyl, cone], {
    pts: { O: [0, 0, CY], Rr: [CR, 0, CY], Rl: [-CR, 0, CY], T: [0, 0, CY + CC], B0: [CR, 0, 0] },
    // fitted to how it looks (bigger), with room for the results written beside it
    view: [-14, 16], extra: [[-3.4, 0, 2.4], [-3.4, 0, 1.0], [3.3, 0, -0.2]], rect: true,
  })
  addSeg(S, "O", "Rr", { col: BLUE, grown: true })
  S.lens[segKey("O", "Rr")] = lens("6.3", BLUE)
  addSeg(S, "T", "Rl", { col: CHALK, grown: true })
  S.lens[segKey("T", "Rl")] = lens("8.7", CHALK)
  if (o.hc) { addSeg(S, "O", "T", { col: YELLOW, grown: true }); S.lens[segKey("O", "T")] = lens(o.hc, o.hc === "?" ? PINK : YELLOW) }
  if (o.hy) S.lens[segKey("Rr", "B0")] = lens(o.hy, o.hy === "?" ? PINK : YELLOW)
  if (o.hy) addSeg(S, "Rr", "B0", { col: YELLOW, grown: true })
  if (o.tri) { S.tris = [{ id: "c", pts: ["O", "T", "Rl"], col: PINK, pulse: true }]; S.rights = [{ at: "O", a: "T", b: "Rl" }] }
  S.dots = ["O"]
}
const w24Tags = (S: Scene, n: number) => {
  const T: [string, V3, string][] = [["a1", [-2.4, 0, 2.4], "172.2"], ["a2", [-2.4, 0, 1.0], "356.3"], ["a3", [2.3, 0, -0.2], "124.7"]]
  T.slice(0, n).forEach(([k, at, v]) => tag(S, k, at, `${v}\\text{ cm}^2`, CHALK))
}

// ── a frustum (s10_22 Q12(b)): AC = 9 is 1.8, so 1 world unit is 5 cm ───

const FR = 1.8, FH = 2.4, CUT = 1.6

function frustum(S: Scene, o: { whole?: boolean; lift?: number; xy?: boolean; by?: string; glowSmall?: boolean; glowFrus?: boolean } = {}) {
  const lift = o.lift ?? 0
  const solids: Curved[] = o.whole
    ? [{ kind: "cone", r: FR, h: FH }]
    : [{ kind: "frustum", r: FR, r2: FR / 3, h: CUT, glow: o.glowFrus ? HERE : undefined }, { kind: "cone", r: FR / 3, h: FH - CUT, at: [0, 0, CUT + lift], glow: o.glowSmall ? HERE : undefined }]
  curvedBoard(S, solids, {
    pts: { C: [0, 0, 0], A: [-FR, 0, 0], B: [0, 0, FH + lift], Y: [0, 0, CUT + lift], X: [-FR / 3, 0, CUT + lift] },
    names: o.whole ? { A: "A", B: "B", C: "C" } : { A: "A", B: "B", C: "C", X: "X", Y: "Y" },
    // fitted to how it looks (bigger), with room for the small cone's volume written beside it
    view: [-18, 16], extra: [[0, 0, FH + 1.2], [2.5, 0, FH + 1.2]], rect: true,
  })
  addSeg(S, "C", "A", { col: BLUE, grown: true })
  S.lens[segKey("C", "A")] = lens("9", BLUE)
  if (o.whole || !lift) { addSeg(S, "C", "B", { col: YELLOW, grown: true }); S.lens[segKey("C", "B")] = lens("12", YELLOW) }
  if (o.xy) { addSeg(S, "Y", "X", { col: BLUE, grown: true }); S.lens[segKey("Y", "X")] = lens("3", BLUE) }
  if (o.by) { addSeg(S, "Y", "B", { col: o.by === "?" ? PINK : YELLOW, grown: true }); S.lens[segKey("Y", "B")] = lens(o.by, o.by === "?" ? PINK : YELLOW) }
  S.dots = o.whole ? ["C"] : ["C", "Y"]
}

// ── the beats ────────────────────────────────────────────────────────────

const BEATS: Beat[] = [
  // ── 1. A cone on a hemisphere ──
  watch("s25", "This solid is a cone joined to a hemisphere.", S => { s25(S, { dia: true, total: true }); look(S) }, 2.4),
  watch("s25-parts", "Its volume is the cone's volume plus the hemisphere's.", S => {
    s25(S, { dia: true, total: true })
    inTurn(S, [[0.6, S2 => { S2.curveds[1].glow = HERE }], [1.4, S2 => { S2.curveds[1].glow = undefined; S2.curveds[0].glow = HERE }], [1.4, S2 => { S2.curveds[0].glow = undefined }]])
    look(S)
  }, 3.6),
  ask("s25-r", "The diameter is $14$ cm. What is the radius?", S => s25(S, { dia: true, total: true }), {
    lead: "r", col: BLUE, unit: "cm", answer: 7, typed: "7",
    slips: [{ v: 28, say: "The radius is half the diameter." }],
    walk: [
      { say: "The diameter goes right across the circle.", show: S => { S.edgeGlow = { [segKey("Rl", "Rr")]: BLUE } } },
      { say: "The radius goes from the middle to the edge: half of it.", tex: "14 \\div 2", show: S => { S.glowPts = ["O"] } },
    ],
  }),
  ask("s25-h", "The whole solid is $24$ cm tall. How tall is the cone?", S => s25(S, { r: true, total: true }), {
    lead: "\\text{cone's height}", col: YELLOW, unit: "cm", answer: 17, typed: "17",
    slips: [
      { v: 24, say: "That's the whole solid. Take away the hemisphere's height." },
      { v: 10, say: "The hemisphere is $7$ tall, not $14$: its height is its radius." },
    ],
    then: S => { addSeg(S, "O", "T", { col: YELLOW, grown: true }); S.lens[segKey("O", "T")] = lens("17", YELLOW) },
    walk: [
      { say: "The hemisphere's height is its radius, $7$.", show: S => { addSeg(S, "O", "Bt", { col: YELLOW, grown: true }); S.lens[segKey("O", "Bt")] = lens("7", YELLOW); S.curveds[0].glow = HERE } },
      { say: "The cone is the rest of the $24$.", tex: "24 - 7", show: S => { S.curveds[0].glow = undefined; S.curveds[1].glow = HERE } },
    ],
  }),
  ask("s25-vc", "Calculate the volume of the cone.", S => s25(S, { r: true, coneH: true, glowCone: true }), {
    lead: "\\text{Cone}", unit: "cm3", answer: (Math.PI * 49 * 17) / 3, sf: 3, typed: "p*7^*17/3",
    // a reminder of the cone's volume, kept above the box
    above: () => row([atom("cv", "V"), op("cve", "="), atom("cvf", "\\tfrac{1}{3}"), atom("cvp", "\\pi"), atom("cvr", "r^2", { col: BLUE }), atom("cvh", "h", { col: YELLOW })]),
    slips: [{ v: Math.PI * 49 * 17, say: "That's a cylinder. A cone is a third of it." }],
    then: S => s25Tags(S, ["vc"]),
    walk: [
      { say: "Its base has radius $7$.", tex: `\\tfrac{1}{3} \\times \\pi \\times ${c(BLUE, "7")}^2`, show: S => { S.edgeGlow = { [segKey("O", "Rr")]: BLUE } } },
      { say: "Its height is $17$.", tex: `\\tfrac{1}{3} \\times \\pi \\times ${c(BLUE, "7")}^2 \\times ${c(YELLOW, "17")}`, show: S => { S.edgeGlow = { [segKey("O", "T")]: YELLOW } } },
      { say: "On the calculator, that's $\\pi \\times 7^2 \\times 17 \\div 3$.", show: S => { S.curveds[1].glow = HERE } },
    ],
  }),
  ask("s25-vh", "Calculate the volume of the hemisphere.", S => { s25(S, { r: true, coneH: true, glowBowl: true }); s25Tags(S, ["vc"]) }, {
    lead: "\\text{Hemisphere}", unit: "cm3", answer: (2 / 3) * Math.PI * 343, sf: 3, typed: "2/3*p*7#",
    // the first hemisphere volume here: its formula stays above the box
    above: () => row([atom("hv", "V"), op("hve", "="), atom("hvf", "\\tfrac{2}{3}", { col: PINK }), atom("hvp", "\\pi"), atom("hvr", "r^3", { col: BLUE })]),
    slips: [{ v: (4 / 3) * Math.PI * 343, say: "That's a whole sphere. A hemisphere is half of it." }],
    then: S => s25Tags(S, ["vc", "vh"]),
    walk: [
      { say: "A whole sphere is $\\frac{4}{3}\\pi r^3$.", tex: "\\tfrac{4}{3}\\pi r^3", show: S => { S.curveds[0].glow = HERE } },
      { say: "A hemisphere is half of that.", tex: "\\tfrac{1}{2} \\times \\tfrac{4}{3}\\pi r^3 = \\tfrac{2}{3}\\pi r^3", show: S => { S.curveds[0].glow = HERE } },
      { say: "Its radius is $7$.", tex: `\\tfrac{2}{3} \\times \\pi \\times ${c(BLUE, "7")}^3`, show: S => { S.edgeGlow = { [segKey("O", "Rr")]: BLUE } } },
      { say: "On the calculator, $7^3$ is $7$ then $x^3$.", show: S => { S.keyHint = ["x³"] } },
    ],
  }),
  ask("s25-v", "So what is the volume of the solid?", S => { s25(S, { r: true, coneH: true }); s25Tags(S, ["vc", "vh"]) }, {
    lead: "\\text{Volume}", unit: "cm3", answer: (Math.PI * 49 * 17) / 3 + (2 / 3) * Math.PI * 343, sf: 3, typed: "872.3+718.4",
    slips: [{ v: (Math.PI * 49 * 17) / 3 - (2 / 3) * Math.PI * 343, say: "The solid is both parts together: add them." }],
    walk: [
      { say: "The solid is the cone and the hemisphere together.", show: S => { S.tags = S.tags.map(t => ({ ...t, pulse: true })) } },
      { say: "Add the two volumes.", tex: "872.3 + 718.4", show: S => { S.curveds.forEach(cv => { cv.glow = HERE }) } },
    ],
  }),

  // ── 2. Only the outside ──
  watch("s25-join", "Where they join, the two flat circles meet inside the solid.", S => {
    s25(S, { join: true })
    over(S, 1.2, (S2, t) => { S2.curveds[1].at = [0, 0, HR + 1.0 * ease(t)] }, 0.6)
    over(S, 1.2, (S2, t) => { S2.curveds[1].at = [0, 0, HR + 1.0 * (1 - ease(t))] }, 1.4)
    look(S)
  }, 5),
  watch("s25-out", "So the outside is just the two curved surfaces.", S => {
    s25(S)
    inTurn(S, [[0.6, S2 => { S2.curveds[1].glow = HERE }], [1.4, S2 => { S2.curveds[1].glow = undefined; S2.curveds[0].glow = HERE }], [1.4, S2 => { S2.curveds.forEach(cv => { cv.glow = HERE }) }]])
    look(S)
  }, 4.2),
  ask("s25-l", "Find the cone's slant height.", S => s25(S, { r: true, coneH: true, slant: "?" }), {
    lead: "l", col: PINK, unit: "cm", answer: Math.sqrt(338), sf: 3, typed: "r7^+17^",
    slips: [{ v: 24, say: "Square them first: $7^2 + 17^2$." }, { v: 338, say: "That's $l^2$. Now take its square root." }, { v: Math.sqrt(240), say: "The slant height is the longest side. Add the squares." }],
    then: S => { S.lens[segKey("T", "K")] = lens("18.4", PINK) },
    walk: [
      { say: "The radius, the height and the slant height make a right-angled triangle.", tex: `l^2 = ${c(BLUE, "7")}^2 + ${c(YELLOW, "17")}^2`, show: S => { S.tris = [{ id: "l", pts: ["O", "T", "Rl"], col: PINK, pulse: true }] } },
      { say: "Square each one: $49$ and $289$.", tex: "l^2 = 49 + 289", show: S => { S.edgeGlow = { [segKey("O", "Rl")]: BLUE, [segKey("O", "T")]: YELLOW } } },
      { say: "Add them.", tex: "l^2 = 338", show: S => { S.edgeGlow = { [segKey("T", "K")]: PINK } } },
      { say: "$l$ is the square root of $338$.", tex: "l = \\sqrt{338}", show: S => { S.edgeGlow = { [segKey("T", "K")]: PINK } } },
    ],
  }),
  ask("s25-ac", "Find the curved surface area of the cone.", S => s25(S, { r: true, slant: "18.4", glowCone: true }), {
    lead: "\\text{Cone}", unit: "cm2", answer: Math.PI * 7 * Math.sqrt(338), sf: 3, typed: "p*7*r338",
    // the first curved surface of a cone here: its formula stays above the box
    above: () => row([atom("cs", "\\text{Curved}"), op("cse", "="), atom("csp", "\\pi"), atom("csr", "r", { col: BLUE }), atom("csl", "l", { col: PINK })]),
    slips: [{ v: Math.PI * 7 * 17, say: "Use the slant height, not the height." }, { v: Math.PI * 7 * 18.4 + Math.PI * 49, say: "Its base is inside the solid. Only the curved part counts." }],
    then: S => s25Tags(S, ["ac"]),
    walk: [
      { say: "The curved surface is $\\pi r l$. Its radius is $7$.", tex: `\\pi \\times ${c(BLUE, "7")}`, show: S => { S.edgeGlow = { [segKey("O", "Rr")]: BLUE } } },
      { say: "$l$ is the slant height you found, $18.38\\ldots$", tex: `\\pi \\times ${c(BLUE, "7")} \\times ${c(PINK, "18.38\\ldots")}`, show: S => { S.edgeGlow = { [segKey("T", "K")]: PINK } } },
      { say: "Use the slant height as your calculator has it, not rounded.", show: S => { S.curveds[1].glow = HERE } },
    ],
  }),
  ask("s25-ah", "Find the curved surface area of the hemisphere.", S => { s25(S, { r: true, slant: "18.4", glowBowl: true }); s25Tags(S, ["ac"]) }, {
    lead: "\\text{Hemisphere}", unit: "cm2", answer: 2 * Math.PI * 49, sf: 3, typed: "2*p*7^",
    slips: [{ v: 4 * Math.PI * 49, say: "That's a whole sphere. A hemisphere's curved part is half of it." }, { v: 3 * Math.PI * 49, say: "Only the curved part: its flat face is inside the solid." }],
    then: S => s25Tags(S, ["ac", "ah"]),
    walk: [
      { say: "A whole sphere's surface is $4\\pi r^2$.", tex: "4\\pi r^2", show: S => { S.curveds[0].glow = HERE } },
      { say: "The curved part of a hemisphere is half of it.", tex: "\\tfrac{1}{2} \\times 4\\pi r^2 = 2\\pi r^2", show: S => { S.curveds[0].glow = HERE } },
      { say: "Its radius is $7$.", tex: `2 \\times \\pi \\times ${c(BLUE, "7")}^2`, show: S => { S.edgeGlow = { [segKey("O", "Rr")]: BLUE } } },
    ],
  }),
  ask("s25-sa", "Add them. What is the total, to the nearest whole number?", S => { s25(S, { r: true, slant: "18.4" }); s25Tags(S, ["ac", "ah"]) }, {
    lead: "\\text{Total}", unit: "cm2", answer: Math.PI * 7 * Math.sqrt(338) + 2 * Math.PI * 49, dp: 0, typed: "712",
    slips: [{ v: Math.PI * 7 * Math.sqrt(338) + 2 * Math.PI * 49 + 2 * Math.PI * 49, say: "Count each part once: the cone's curved surface and the hemisphere's." }],
    rightNote: "That's the $712\\text{ cm}^2$ the question asks you to show.",
    walk: [
      { say: "The outside is the two curved surfaces.", show: S => { S.tags = S.tags.map(t => ({ ...t, pulse: true })) } },
      { say: "Add them.", tex: "404.3 + 307.9", show: S => { S.curveds.forEach(cv => { cv.glow = HERE }) } },
      { say: "Then round to the nearest whole number.", show: S => { S.tags = S.tags.map(t => ({ ...t, pulse: false })) } },
    ],
  }),

  // ── 3. A cone on a cylinder ──
  watch("w24c", "This solid is a cone joined to a cylinder. Both have radius $6.3$ cm.", S => { w24(S); look(S) }, 2.6),
  watch("w24c-ratio", "The cone's height and the cylinder's height are in the ratio $2 : 3$.", S => {
    w24(S, { hc: "?", hy: "?" })
    look(S)
  }, 2.6),
  ask("w24c-h", "How tall is the cone?", S => w24(S, { hc: "?", hy: "?", tri: true }), {
    lead: "\\text{cone's height}", col: YELLOW, unit: "cm", answer: 6, typed: "6",
    slips: [
      { v: Math.sqrt(8.7 ** 2 + 6.3 ** 2), say: "The slant height is the longest side. Take away: $8.7^2 - 6.3^2$." },
      { v: 36, say: "That's the height squared. Take its square root." },
      { v: 2.4, say: "Use Pythagoras: square them first." },
    ],
    then: S => { S.lens[segKey("O", "T")] = lens("6", YELLOW) },
    walk: [
      { say: "The radius, the height and the slant height make a right-angled triangle.", tex: `${c(CHALK, "8.7")}^2 = h^2 + ${c(BLUE, "6.3")}^2`, show: S => { S.edgeGlow = { [segKey("T", "Rl")]: CHALK } } },
      { say: "Move $6.3^2$ across. It takes away.", tex: `h^2 = ${c(CHALK, "8.7")}^2 - ${c(BLUE, "6.3")}^2`, show: S => { S.edgeGlow = { [segKey("O", "Rr")]: BLUE } } },
      { say: "Square each one.", tex: "h^2 = 75.69 - 39.69", show: S => { S.edgeGlow = { [segKey("T", "Rl")]: CHALK, [segKey("O", "Rr")]: BLUE } } },
      { say: "That leaves $36$.", tex: "h^2 = 36", show: S => { S.edgeGlow = { [segKey("O", "T")]: YELLOW } } },
      { say: "$h$ is the square root of $36$.", tex: "h = \\sqrt{36}", show: S => { S.edgeGlow = { [segKey("O", "T")]: YELLOW } } },
    ],
  }),
  ask("w24c-y", "So how tall is the cylinder?", S => w24(S, { hc: "6", hy: "?" }), {
    lead: "\\text{cylinder's height}", col: YELLOW, unit: "cm", answer: 9, typed: "9",
    slips: [{ v: 4, say: "The cylinder is the bigger part, the $3$ in $2 : 3$." }, { v: 6, say: "That's the cone." }],
    then: S => { S.lens[segKey("Rr", "B0")] = lens("9", YELLOW) },
    walk: [
      { say: "The cone is $2$ parts, and it is $6$ cm.", tex: "2 \\text{ parts} = 6", show: S => { S.edgeGlow = { [segKey("O", "T")]: YELLOW } } },
      { say: "So $1$ part is $3$ cm.", tex: "6 \\div 2 = 3", show: S => { S.edgeGlow = { [segKey("O", "T")]: YELLOW } } },
      { say: "The cylinder is $3$ parts.", tex: "3 \\times 3", show: S => { S.edgeGlow = { [segKey("Rr", "B0")]: YELLOW } } },
    ],
  }),
  watch("w24c-out", "The outside is the cone's curved surface, the cylinder's curved surface, and the base.", S => {
    w24(S, { hc: "6", hy: "9" })
    inTurn(S, [[0.5, S2 => { S2.curveds[1].glow = HERE }], [1.3, S2 => { S2.curveds[1].glow = undefined; S2.curveds[0].glow = HERE }], [1.3, S2 => { S2.curveds[0].glow = undefined; S2.curveds[0].ends = BLUE; S2.curveds[0].pulse = true }]])
    look(S)
  }, 4.2),
  ask("w24c-a1", "Find the cone's curved surface area.", S => w24(S, { hc: "6", hy: "9", glow: "cone" }), {
    lead: "\\text{Cone}", unit: "cm2", answer: Math.PI * 6.3 * 8.7, sf: 3, typed: "p*6.3*8.7",
    slips: [{ v: Math.PI * 6.3 * 6, say: "Use the slant height, $8.7$, not the height." }],
    then: S => w24Tags(S, 1),
    walk: [
      { say: "The curved surface of a cone is $\\pi r l$. Its radius is $6.3$.", tex: `\\pi \\times ${c(BLUE, "6.3")}`, show: S => { S.edgeGlow = { [segKey("O", "Rr")]: BLUE } } },
      { say: "$l$ is the slant height, $8.7$.", tex: `\\pi \\times ${c(BLUE, "6.3")} \\times 8.7`, show: S => { S.edgeGlow = { [segKey("T", "Rl")]: CHALK } } },
    ],
  }),
  ask("w24c-a2", "Find the cylinder's curved surface area.", S => { w24(S, { hc: "6", hy: "9", glow: "cyl" }); w24Tags(S, 1) }, {
    lead: "\\text{Cylinder}", unit: "cm2", answer: 2 * Math.PI * 6.3 * 9, sf: 3, typed: "2*p*6.3*9",
    // the first curved surface of a cylinder here: its formula stays above the box
    above: () => row([atom("ys", "\\text{Curved}"), op("yse", "="), atom("ys2", "2\\pi"), atom("ysr", "r", { col: BLUE }), atom("ysh", "h", { col: YELLOW })]),
    slips: [{ v: Math.PI * 6.3 * 6.3 * 9, say: "That's its volume. The curved surface is $2\\pi r h$." }, { v: Math.PI * 6.3 * 9, say: "Unrolled, it is the circle's circumference, $2\\pi r$, times the height." }],
    then: S => w24Tags(S, 2),
    walk: [
      { say: "Unrolled, the curved surface is a rectangle.", show: S => { S.curveds[0].glow = HERE } },
      { say: "Its width is the circle's circumference, $2\\pi r$.", tex: `2 \\times \\pi \\times ${c(BLUE, "6.3")}`, show: S => { S.curveds[0].glow = undefined; S.edgeGlow = { [segKey("O", "Rr")]: BLUE } } },
      { say: "Its height is $9$.", tex: `2 \\times \\pi \\times ${c(BLUE, "6.3")} \\times ${c(YELLOW, "9")}`, show: S => { S.edgeGlow = { [segKey("Rr", "B0")]: YELLOW } } },
    ],
  }),
  ask("w24c-a3", "Find the area of the base.", S => { w24(S, { hc: "6", hy: "9", glow: "base" }); w24Tags(S, 2) }, {
    lead: "\\text{Base}", unit: "cm2", answer: Math.PI * 6.3 * 6.3, sf: 3, typed: "p*6.3^",
    slips: [{ v: 2 * Math.PI * 6.3, say: "That's the circle's circumference. Its area is $\\pi r^2$." }],
    then: S => w24Tags(S, 3),
    walk: [
      { say: "The base is a circle of radius $6.3$.", tex: `\\pi \\times ${c(BLUE, "6.3")}^2`, show: S => { S.edgeGlow = { [segKey("O", "Rr")]: BLUE } } },
      { say: "A circle's area is $\\pi r^2$.", show: S => { S.curveds[0].pulse = true } },
    ],
  }),
  ask("w24c-tot", "Add them for the total surface area.", S => { w24(S, { hc: "6", hy: "9" }); w24Tags(S, 3) }, {
    lead: "\\text{Total}", unit: "cm2", answer: Math.PI * 6.3 * 8.7 + 2 * Math.PI * 6.3 * 9 + Math.PI * 6.3 * 6.3, sf: 3, typed: "172.19+356.26+124.69",
    slips: [{ v: Math.PI * 6.3 * 8.7 + 2 * Math.PI * 6.3 * 9 + 2 * Math.PI * 6.3 * 6.3, say: "The top of the cylinder is inside the solid. Count the base once." }],
    walk: [
      { say: "The outside is three parts.", show: S => { S.tags = S.tags.map(t => ({ ...t, pulse: true })) } },
      { say: "Add all three.", tex: "172.2 + 356.3 + 124.7", show: S => { S.curveds.forEach(cv => { cv.glow = HERE }) } },
    ],
  }),

  // ── 4. A frustum ──
  watch("frus", "Cut the top off a cone, and what is left is a *frustum*.", S => {
    frustum(S, {})
    over(S, 1.4, (S2, t) => { const sm = S2.curveds[1]; sm.at = [0, 0, CUT + 1.0 * ease(t)]; S2.P3.B = [0, 0, FH + 1.0 * ease(t)]; S2.P3.Y = [0, 0, CUT + 1.0 * ease(t)]; S2.P3.X = [-FR / 3, 0, CUT + 1.0 * ease(t)] }, 0.9)
    later(S, 1.0, S2 => { delete S2.segs[segKey("C", "B")]; delete S2.lens[segKey("C", "B")] })
    look(S)
  }, 3.4),
  watch("frus-xy", "The small cone has radius $XY = 3$ cm. It is the same shape as the big one.", S => { frustum(S, { lift: 1.0, xy: true, by: "?" }); look(S) }, 2.6),
  ask("frus-by", "Calculate $BY$, the small cone's height.", S => frustum(S, { lift: 1.0, xy: true, by: "?" }), {
    lead: "BY", col: YELLOW, unit: "cm", answer: 4, typed: "4",
    slips: [{ v: 9, say: "The small cone is the same shape: $3$ is a third of $9$." }, { v: 6, say: "Use the same fraction: $XY$ is a third of $AC$." }],
    then: S => { S.lens[segKey("Y", "B")] = lens("4", YELLOW) },
    walk: [
      { say: "$XY$ is $3$.", tex: "3", show: S => { S.edgeGlow = { [segKey("Y", "X")]: BLUE } } },
      { say: "That is a third of $AC$, which is $9$.", tex: "3 \\div 9 = \\tfrac{1}{3}", show: S => { S.edgeGlow = { [segKey("C", "A")]: BLUE } } },
      { say: "So $BY$ is a third of the big cone's height, $12$.", tex: "12 \\div 3", show: S => { S.edgeGlow = { [segKey("Y", "B")]: YELLOW } } },
    ],
  }),
  ask("frus-vs", "Calculate the volume of the small cone, in terms of $\\pi$.", S => frustum(S, { lift: 1.0, xy: true, by: "4", glowSmall: true }), {
    lead: "\\text{Small cone}", unit: "cm3", answer: 12 * Math.PI, shown: "12\\pi", typed: "12p", piForm: true,
    slips: [{ v: 36 * Math.PI, say: "A cone is a third of its cylinder: divide by $3$." }],
    then: S => tag(S, "vs", [1.6, 0, FH + 1.2], "12\\pi\\text{ cm}^3", CHALK),
    walk: [
      { say: "Its radius is $3$.", tex: `\\tfrac{1}{3} \\times \\pi \\times ${c(BLUE, "3")}^2`, show: S => { S.edgeGlow = { [segKey("Y", "X")]: BLUE } } },
      { say: "Its height is $4$.", tex: `\\tfrac{1}{3} \\times \\pi \\times ${c(BLUE, "3")}^2 \\times ${c(YELLOW, "4")}`, show: S => { S.edgeGlow = { [segKey("Y", "B")]: YELLOW } } },
      { say: "$\\pi \\times 9 \\times 4$ is $36\\pi$.", tex: "36\\pi", show: S => { S.curveds[1].glow = HERE } },
      { say: "Now take a third.", tex: "36\\pi \\div 3", show: S => { S.curveds[1].glow = HERE } },
    ],
  }),
  ask("frus-v", "The whole cone was $324\\pi\\text{ cm}^3$. Find the volume of the frustum, in terms of $\\pi$.", S => { frustum(S, { lift: 1.0, xy: true, by: "4", glowFrus: true }); tag(S, "vs", [1.6, 0, FH + 1.2], "12\\pi\\text{ cm}^3", CHALK) }, {
    lead: "\\text{Frustum}", unit: "cm3", answer: 312 * Math.PI, shown: "312\\pi", typed: "312p", piForm: true,
    slips: [{ v: 336 * Math.PI, say: "The frustum is what is left: take the small cone away." }],
    walk: [
      { say: "The frustum is the whole cone with the small cone taken off.", show: S => { S.curveds[0].glow = HERE } },
      { say: "Take the small cone's volume away.", tex: "324\\pi - 12\\pi", show: S => { S.tags = S.tags.map(t => ({ ...t, pulse: true })) } },
    ],
  }),

  // ── the end ──
  {
    id: "end", say: "In summary, a compound solid's volume is its parts added together. A part that is cut off is taken away.",
    enter: S => {
      s25(S, {})
      S.eqFn = () => row([atom("v", "\\text{Volume}"), op("e", "="), atom("a", "\\text{cone}"), op("p", "+"), atom("b", "\\text{hemisphere}")])
      later(S, 1.0, S2 => say(S2, "Its surface area is only the outside.", "calm", 600))
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

applyParts(BEATS, [
  ["s25", "A cone on a hemisphere"],
  ["s25-join", "Only the outside"],
  ["w24c", "A cone on a cylinder"],
  ["frus", "A frustum"],
])

export { BEATS }
