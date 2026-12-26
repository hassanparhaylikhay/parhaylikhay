/**
 * Arcs and sectors: what the student works out for themselves where the
 * lesson used to say it, and exam questions and the check on the number
 * board, line by line, with π on the keypad.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { type GeoSpec, geoAng, geoLit } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { CM, CM2, ending, mens, on, partOf, roundOf, sector, sectorOf, sectorSlips, sectorWays } from "../number/mens-kit"
import { type CheckQ, checkUp, led, practise } from "../number/open-kit"
import type { Step, Work } from "../number/openwork"
import { ownWork, worked } from "../number/pyth-kit"
import { BLUE, GREEN, PINK } from "../number/scene"
import { BEATS, goRound, q20Board, sectorBoard, w24Board } from "./beats-sectors"

const still = (S: { acts: unknown[]; timers: unknown[] }) => { S.acts = []; S.timers = [] }

export const OWN = rework(BEATS, {
  asks: {
    radius: { say: "What is the line $OA$?", options: ["A radius", "A diameter"], no: "It goes from the centre to the edge, not right across.", yes: "$OA$ is a radius." },
    turn360: { say: "How big is a whole turn round $O$?", options: ["$360^\\circ$", "$180^\\circ$", "$100^\\circ$"], no: "Four of these square corners fit round $O$.", yes: "A whole turn round $O$ is $360^\\circ$.", hide: still, after: 4200 },
    frac90: { say: "What fraction of a whole turn is that?", options: ["$\\tfrac{90}{360}$", "$\\tfrac{360}{90}$", "$\\tfrac{90}{180}$"], no: "The part goes on top, and the whole turn goes under it.", then: "quarter-is", hide: S => { S.eqFn = null }, after: 6000 },
    rule: { say: "So what part of the circle is a sector with angle $\\theta$?", options: ["$\\tfrac{\\theta}{360}$", "$\\tfrac{360}{\\theta}$", "$\\tfrac{\\theta}{100}$"], no: "Do the same as before, with $\\theta$ in place of $90$.", yes: "A sector with angle $\\theta$ is $\\tfrac{\\theta}{360}$ of the circle.", hide: S => { still(S); S.eqFn = null }, after: 3800 },
    circum: { say: "What is all the way round the circle called?", options: ["The circumference", "The diameter", "The area"], no: "It's the length of the whole edge.", then: "c-2pir", yes: "The circumference, which is $2\\pi r$." },
    "six-arcs": { say: "How many arcs like this go all the way round?", options: ["$6$", "$4$", "$3$"], no: "Each one turns $60^\\circ$, and a whole turn is $360^\\circ$.", yes: "Six arcs like this go all the way round.", hide: S => sectorBoard(S, 60, { arc: true, round: 1, roundLab: "2\\pi r" }), lit: S => { const t = S.time + 0.3; sectorBoard(S, 60, { arc: true, round: 1, roundLab: "2\\pi r", more: S2 => goRound(S2, "arc", 0, 60, 6, t) }) }, after: 7000 },
    "arc-sixth": { say: "So what part of the circumference is this arc?", options: ["$\\tfrac{1}{6}$", "$\\tfrac{1}{60}$", "$\\tfrac{1}{4}$"], no: "Six of them made the whole way round.", yes: "This arc is $\\tfrac{1}{6}$ of $2\\pi r$.", hide: S => { S.eqFn = null } },
    "arc-rule": { say: "How long is the arc for any angle $\\theta$?", options: ["$\\tfrac{\\theta}{360} \\times 2\\pi r$", "$\\tfrac{\\theta}{360} \\times \\pi r^2$", "$\\theta \\times 2\\pi r$"], no: "Take $\\tfrac{\\theta}{360}$ of the circumference.", yes: "The arc is $\\tfrac{\\theta}{360}$ of $2\\pi r$.", hide: S => { still(S); S.eqFn = null }, after: 6400 },
    "area-circle": { say: "What is the area of the whole circle?", options: ["$\\pi r^2$", "$2\\pi r$"], no: "That's all the way round. The area is what's inside.", yes: "The whole circle's area is $\\pi r^2$.", hide: still, after: 3400 },
    "six-sectors": { say: "What part of the whole area is this sector?", options: ["$\\tfrac{1}{6}$", "$\\tfrac{1}{3}$", "$\\tfrac{1}{60}$"], no: "How many sectors like this fill the circle?", yes: "Six of them fill the circle, so it's $\\tfrac{1}{6}$.", hide: S => sectorBoard(S, 60, {}), lit: S => { const t = S.time + 0.3; sectorBoard(S, 60, { more: S2 => goRound(S2, "sec", 0, 60, 6, t) }) }, after: 7000 },
    "area-rule": { say: "So how do you find a sector's area?", options: ["$\\tfrac{\\theta}{360} \\times \\pi r^2$", "$\\tfrac{\\theta}{360} \\times 2\\pi r$"], no: "That's the arc. The area is a part of $\\pi r^2$.", yes: "Sector area $= \\tfrac{\\theta}{360} \\times \\pi r^2$.", hide: S => { still(S); S.eqFn = null }, after: 4600 },
    "two-angles": { say: "What do the two angles at $O$ add up to?", options: ["$360^\\circ$", "$180^\\circ$"], no: "Together they go all the way round $O$.", yes: "The two angles at $O$ make $360^\\circ$.", hide: S => { S.eqFn = null } },
    "q20-round": { say: "Look at arc $AB$. What is the radius of its circle?", options: ["$6$", "$9$", "$3$"], no: "Go from $O$ to $B$. How long is that?", yes: "Arc $AB$ is on the circle with radius $6$.", hide: S => { still(S); q20Board(S, { lit: ["ab"] }) }, after: 3400 },
    "q20-frac": { say: "What fraction of that circle is arc $AB$?", options: ["$\\tfrac{60}{360}$", "$\\tfrac{60}{180}$", "$\\tfrac{6}{9}$"], no: "Its angle is $60^\\circ$, out of a whole turn.", then: "q20-sixth", yes: "$\\tfrac{60}{360}$, which simplifies to $\\tfrac{1}{6}$.", hide: S => { S.eqFn = null }, after: 3600 },
    "q20-big": { say: "Now the shaded area. How do you get it?", options: ["Big sector take away small one", "Add the two sectors"], no: "The small sector isn't shaded.", then: "q20-take", yes: "Take the small sector away from the big one.", hide: S => { still(S); q20Board(S, {}) }, after: 5200 },
    "w24-six": { say: "We need the radius first. How many of these arcs go all the way round?", options: ["$6$", "$4$", "$3$"], no: "Each one turns $60^\\circ$, and a whole turn is $360^\\circ$.", yes: "Six, because $360 \\div 60 = 6$.", hide: S => w24Board(S), lit: S => { const t = S.time + 0.3; w24Board(S, { more: S2 => goRound(S2, "arc", 60, 60, 6, t, 4) }) }, after: 7000 },
    "w24-eq": { say: "So the circumference is $24\\pi$. What is $2\\pi r$ equal to?", options: ["$24\\pi$", "$4\\pi$", "$12\\pi$"], no: "$2\\pi r$ is the circumference.", yes: "The circumference is $2\\pi r$, so $2\\pi r = 24\\pi$.", hide: S => { still(S); S.eqFn = null } },
    "w24-cancel": { say: "There's a $\\pi$ on the top and on the bottom. What happens?", options: ["They cancel", "They add up"], no: "The same thing divided by itself is $1$.", yes: "The $\\pi$s cancel.", hide: still, after: 4400 },
  },
})

// ── exam questions ───────────────────────────────────────────────────────

const what = "the part of the circle", other = "which sector it is"
/** The angle on the other side: 360 − 80. */
const rest = (th: number, name: string, o: Partial<Step> = {}): Step => ({ v: 360 - th, unit: "^\\circ", name, as: `360−${th}`, start: "360−", ask: { say: `The other side is $${th}^\\circ$. How big is this one?`, right: `$360^\\circ - ${th}^\\circ$`, wrong: [{ t: `$180^\\circ - ${th}^\\circ$`, say: "They go all the way round $O$, and that's $360^\\circ$." }], yes: "Yes, the rest of the whole turn." }, ...o })
/** A major sector's area, from the angle of the piece that is not in it. */
const rested = (gap: number, r: number, named = "the sector's angle"): Work => {
  const th = 360 - gap, all = Math.PI * r * r, v = (th / 360) * all
  return mens({
    ways: [[rest(gap, named), ...sectorWays("area", th, r)[0]], [rest(gap, named), sectorWays("area", th, r)[2][0]], [{ v: all, name: "the whole circle", as: `π×${r}²` }, { v: all - v, name: "the missing piece", as: `${gap}÷360×π×${r}²` }, { v, as: `π×${r}²−${gap}÷360×π×${r}²` }]],
    also: [{ v: gap / 360, unit: "", name: "how much is missing" }], unit: CM2, pi: true, end: `Yes, the area is $${+((th / 360) * r * r).toFixed(2)}\\pi$ cm$^2$.`,
    slips: [{ v: 180 - gap, say: "The two angles go all the way round, and that's $360^\\circ$.", what: other }, ...sectorSlips("area", th, r).filter(s => s.what !== other)],
  })
}
/** 2022 June, Paper 12, question 23. */
const S22 = worked("ex-major", "This one is from a past paper. We'll do it together.", "The diagram shows the major sector of a circle with centre $O$ and radius $3$ cm. Calculate the area of this sector. Give your answer in the form $k\\pi$, where $k$ is an integer.", rested(80, 3), (() => {
  const G = sector(3, 65, 360, { names: "" })
  return { ...G, at: { O: [0, 0], A: on(3, 65), B: on(3, 0) }, segs: [{ a: "O", b: "A" }, { a: "O", b: "B" }], angs: [{ id: "BOA", tex: "80^\\circ" }] } as GeoSpec
})(), { guide: true })

/** 2020 June, Paper 21, question 8(a): a notice made from two sectors. */
const notice = (th: number, R: number, r: number): GeoSpec => {
  const a = 90 - th / 2, b = 90 + th / 2
  return {
    at: { O: [0, 0], p: on(R, b), q: on(R, a), s: on(r, b), t: on(r, a) }, names: {},
    segs: [{ a: "s", b: "p" }, { a: "t", b: "q" }, { a: "O", b: "s", dash: true }, { a: "O", b: "t", dash: true }, { id: "dr", a: "p", b: "O", tex: String(R), dim: 13 }, { id: "ds", a: "O", b: "t", tex: String(r), dim: 13 }],
    arcs: [{ id: "far", c: "O", r: R, from: a, to: b, tex: "L", col: PINK }, { id: "near", c: "O", r, from: a, to: b }],
    angs: [{ id: "tOs", tex: `${th}^\\circ` }],
    fills: [{ id: "big", sector: { c: "O", r: R, from: a, to: b }, col: BLUE, op: 0.3 }, { id: "hole", sector: { c: "O", r, from: a, to: b }, col: "#0d1216", op: 1, at: 0 }],
  }
}
const NOTICE = (th: number, R: number, r: number) => `A display notice is made by removing a sector of a circle from a larger sector. Both sectors have an angle of $${th}^\\circ$. The radii of the sectors are $${R}$ cm and $${r}$ cm.`
const along = (id: string, say: string, th: number, R: number, r: number) => {
  const v = (th / 360) * 2 * Math.PI * R
  return worked(id, say, `${NOTICE(th, R, r)} (i) Calculate arc length $L$.`, mens({
    ways: sectorWays("arc", th, R), also: [{ v: v * (r / R), name: "the small arc" }], tag: "L", end: ending(v, "$L$", " cm"),
    slips: sectorSlips("arc", th, R),
  }), notice(th, R, r))
}
const covered = (id: string, say: string, th: number, R: number, r: number) => {
  const k = (th / 360) * Math.PI, big = k * R * R, small = k * r * r, v = big - small, G = notice(th, R, r), L = (th / 360) * 2 * Math.PI * R
  G.arcs![0] = { ...G.arcs![0], tex: L.toPrecision(3), col: undefined }
  return worked(id, say, `${NOTICE(th, R, r)} (ii) Calculate the area of this display notice.`, mens({
    ways: [[
      { v: big, name: "the big sector", as: `${th}÷360×π×${R}²`, start: `${th}÷360×`, ask: { say: "How do you get the shaded area?", right: "Big sector take away small one", wrong: [{ t: "The two sectors added", say: "The small one was cut out, so it isn't there." }], yes: "Yes. Find the big sector's area first.", show: S => geoLit(S, ["big"]) } },
      { v: small, name: "the small sector", as: `${th}÷360×π×${r}²`, start: `${th}÷360×`, ask: { say: "That's the big one. What is the small one's radius?", right: `$${r}$ cm`, wrong: [{ t: `$${R - r}$ cm`, say: "That's between the arcs. Measure from the centre." }], yes: "Yes. Find its area the same way.", show: S => geoLit(S, ["ds"]) } },
      { v, as: `${big.toFixed(1)}−${small.toFixed(1)}`, start: `${big.toFixed(1)}−`, ask: { say: "You have both sectors. What now?", right: "Take the small one away", wrong: [{ t: "Add them", say: "The small one was cut out, so take it away." }], yes: "Yes, take it away." } },
    ], [{ v, as: `${th}÷360×π×(${R}²−${r}²)` }]],
    also: [{ v: th / 360, unit: "", name: "the fraction" }, { v: Math.PI * R * R, name: "the big circle" }, { v: Math.PI * r * r, name: "the small circle" }, { v: Math.PI * (R * R - r * r), name: "a whole ring" }], unit: CM2, end: ending(v, "the area", " cm$^2$"),
    slips: [{ v: big + small, say: "The small one was cut out, so take it away.", what: "taking the small one away" }, { v: k * (R - r) ** 2, say: "Square each radius by itself, then take away.", what: "squaring the radius" }, { v: L, say: "That's the arc. The area uses $\\pi r^2$.", what: "the arc or the area" }, ...sectorSlips("area", th, R), ...sectorSlips("area", th, r)],
  }), G)
}

/** The angle, from how much of the circle it is. */
const angleOf = (a: number, b: number, o: Partial<Step> = {}): Step => ({ v: (a / b) * 360, as: `${a}÷${b}×360`, start: `${a}÷${b}×`, ask: { say: "That's how much of the circle it is. How big is its angle?", right: "That much of $360^\\circ$", wrong: [{ t: "That much of $180^\\circ$", say: "A whole turn is $360^\\circ$." }], yes: "Yes, take that much of the whole turn." }, ...o })
/** 2023 June, Paper 11, question 16: the angle from the area. */
const S23: Work = mens({
  ways: [[
    { v: 400 * Math.PI, unit: CM2, name: "the whole circle", as: "π×20²", start: "π×", ask: { say: "The sector is part of a circle. How big is the whole circle?", right: "$\\pi \\times 20^2$", wrong: [{ t: "$2 \\times \\pi \\times 20$", say: "That's all the way round. We have an area here." }], yes: "Yes, so let's work that out." } },
    { v: 30 / 400, unit: "", name: "the fraction", as: "30π÷(400π)", start: "30π÷", ask: { say: "The sector is $30\\pi$. What part of the circle is that?", right: "$\\tfrac{30\\pi}{400\\pi}$", wrong: [{ t: "$\\tfrac{400\\pi}{30\\pi}$", say: "The part goes on top, and the whole goes under it." }], yes: "Yes, the part over the whole." } },
    angleOf(3, 40),
  ], [{ v: 400 * Math.PI, unit: CM2, as: "π×20²" }, { v: 27, as: "30π÷(400π)×360" }]],
  also: [], unit: "", tag: "x", pi: true, end: "Yes, $x = 27$.",
  slips: [{ v: 40 * Math.PI, say: "That's all the way round. The question gives an area.", what: "the arc or the area" }, { v: 400 / 30, say: "The part goes on top, and the whole goes under it.", what }, { v: 30 / 40, say: "$30\\pi$ is an area, so put it over $\\pi \\times 20^2$.", what: "the arc or the area" }, { v: 270, say: "$30\\pi$ is an area, so put it over $\\pi \\times 20^2$.", what: "the arc or the area" }, { v: 13.5, say: "A whole turn is $360^\\circ$, not $180^\\circ$.", what }, { v: 30 / 400 * 100, say: "That's a percentage. Take that much of $360^\\circ$.", what }],
})
const J23 = worked("ex-angle", "Now back to an angle. We'll do this one together.", "$OMN$ is a sector of a circle, centre $O$. $ON = 20$ cm and the area of the sector is $30\\pi$ cm$^2$. Find the value of $x$.", S23, sector(20, -20, 40, { names: "NM", ang: "x^\\circ", rad: "20", col: PINK, fill: undefined }), { guide: true })

/** 2025 June, Paper 12, question 23: a major sector, whose angle comes from the arc of a minor one. */
const pair = (id: string, say: string, R: number, r: number, n: number) => {
  const th = (n / (2 * R)) * 360, big = 360 - th, v = (big / 360) * r * r, from = -45, to = th - 45, T = Math.PI
  return worked(id, say, `$OAB$ is a minor sector of a circle, centre $O$. $OCD$ is a major sector of a different circle, centre $O$. $OCA$ and $ODB$ are straight lines. $OC = ${r}$ cm and $OA = ${R}$ cm. The length of the minor arc $AB$ is $${n}\\pi$ cm. Work out the area of the major sector $OCD$. Give your answer in terms of $\\pi$.`, mens({
    ways: [[
      roundOf(R, { name: "the circumference", ask: { say: "Start with arc $AB$. What is the whole way round its circle?", right: `$2 \\times \\pi \\times ${R}$`, wrong: [{ t: `$\\pi \\times ${R}^2$`, say: "That's an area. An arc is a part of the way round." }], yes: "Yes, so work that out." } }),
      { v: th, unit: "^\\circ", name: "angle $AOB$", as: `${n}π÷(${2 * R}π)×360`, start: `${n}π÷(${2 * R}π)×`, show: S => { geoAng(S, { id: "BOA", tex: `${th}^\\circ`, col: GREEN }) }, ask: { say: `The arc is $${n}\\pi$ out of $${2 * R}\\pi$. How do you get its angle?`, right: "That much of $360^\\circ$", wrong: [{ t: "That much of $180^\\circ$", say: "A whole turn is $360^\\circ$." }], yes: "Yes, take that much of the whole turn." } },
      rest(th, "the major angle", { show: S => { geoAng(S, { id: "DOC*", tex: `${big}^\\circ`, col: GREEN }) } }),
      sectorOf("area", big, r, { as: `${big}÷360×π×${r}²`, start: `${big}÷360×` }),
    ], [roundOf(R), { v: n / (2 * R), unit: "", as: `${n}π÷(${2 * R}π)` }, { v: 1 - n / (2 * R), unit: "", as: `1−${n}÷${2 * R}` }, sectorOf("area", big, r)]],
    also: [{ v: T * r * r, name: "the small circle" }, { v: n / (2 * R), unit: "", name: "the fraction" }, { v: 1 - n / (2 * R), unit: "", name: "the major fraction" }, { v: (th / 360) * r * r * T, name: "the missing piece" }], unit: CM2, pi: true, end: `Yes, the area is $${v}\\pi$ cm$^2$.`,
    slips: [{ v: (big / 360) * R * R * T, say: `That used $OA$. $OCD$ has a radius of $${r}$.`, what: "the radius" }, { v: 180 - th, say: "The two angles go all the way round, and that's $360^\\circ$.", what: other }, { v: R * R * T, say: "That's an area. Compare the arc with the way round.", what: "the arc or the area" }, { v: 2 * T * r, say: `Arc $AB$ is on the big circle, with radius $${R}$.`, what: "the radius" }, { v: (n / (2 * r)) * 360, say: `Arc $AB$ is on the big circle, with radius $${R}$.`, what: "the radius" }, { v: (n / (2 * R)) * 180, say: "A whole turn is $360^\\circ$, not $180^\\circ$.", what }, ...sectorSlips("area", big, r).filter(s => s.what !== other)],
  }), {
    at: { O: [0, 0], A: on(R, to), B: on(R, from), C: on(r, to), D: on(r, from) }, names: "OABCD",
    segs: [{ a: "O", b: "A" }, { a: "O", b: "B" }],
    arcs: [{ id: "ab", c: "O", r: R, from, to, tex: `${n}\\pi` }, { id: "cd", c: "O", r, from: to, to: from + 360 }],
    angs: [], fills: [{ id: "maj", sector: { c: "O", r, from: to, to: from + 360 }, col: BLUE, op: 0.14 }],
  })
}

// ── the check ────────────────────────────────────────────────────────────

const drawn = (th: number, r: number, o: Parameters<typeof sector>[3] = {}): GeoSpec => sector(r, 90 - th / 2, 90 + th / 2, { names: "", ang: `${th}^\\circ`, rad: String(r), ...o })
const SAY = (th: number, r: number) => `The diagram shows a sector of a circle with an angle of $${th}^\\circ$ and a radius of $${r}$ cm.`
const arcQ = (id: string, th: number, r: number) => ownWork(id, `${SAY(th, r)} Work out the length of the arc. Give your answer in terms of $\\pi$.`, mens({ ways: sectorWays("arc", th, r), pi: true, end: `Yes, the arc is $${(th / 360) * 2 * r}\\pi$ cm.`, slips: sectorSlips("arc", th, r) }), drawn(th, r))
const areaQ = (id: string, th: number, r: number) => ownWork(id, `${SAY(th, r)} Work out its area. Give your answer correct to $3$ significant figures.`, mens({ ways: sectorWays("area", th, r), unit: CM2, end: ending((th / 360) * Math.PI * r * r, "the area", " cm$^2$"), slips: sectorSlips("area", th, r) }), drawn(th, r))
const edgeQ = (id: string, th: number, r: number) => {
  const b = (th / 360) * 2 * r, arc = b * Math.PI, v = 2 * r + arc
  return ownWork(id, `${SAY(th, r)} Work out its perimeter. Give your answer in the form $a + b\\pi$.`, mens({
    ways: [[{ ...sectorOf("arc", th, r), name: "the arc", as: `${th}÷360×2×π×${r}`, start: `${th}÷360×`, ask: { say: "It is all the way round. Which edge is the hard one?", right: "The arc", wrong: [{ t: "The two radii", say: `Those are easy. They're both $${r}$ cm.` }], yes: `Yes. Find $\\tfrac{${th}}{360}$ of $2\\pi r$ first.`, show: S => geoLit(S, ["arc"]) } }, { v, as: `${2 * r}+${b}π`, start: `${2 * r}+`, ask: { say: "That's the arc. What else is on the way round?", right: "Two radii", wrong: [{ t: "One radius", say: "Go all the way round. You pass two of them." }], yes: "Yes, add both of them." } }], [{ v, as: `${r}+${r}+${th}÷360×2×π×${r}` }]],
    also: [{ v: th / 360, unit: "", name: "the fraction" }, { v: 2 * Math.PI * r, name: "all the way round" }, { v: 2 * r, name: "the two radii" }], pi: true, end: `Yes, the perimeter is $${2 * r} + ${b}\\pi$ cm.`,
    slips: [{ v: r + arc, say: "There are two straight edges. Add both radii.", what: "the two radii" }, { v: (2 * r + b) * Math.PI, say: `$${2 * r}$ has no $\\pi$ in it, so they can't go together.`, what: "keeping two terms" }, ...sectorSlips("arc", th, r, 2 * r), ...sectorSlips("arc", th, r)],
  }), drawn(th, r))
}
const thQ = (id: string, r: number, n: number) => {
  const v = (n / (2 * r)) * 360, G = drawn(v, r, { ang: "x^\\circ", col: PINK, arc: `${n}\\pi` })
  return ownWork(id, `The diagram shows a sector of a circle with a radius of $${r}$ cm. The arc is $${n}\\pi$ cm long. Work out the value of $x$.`, mens({
    ways: [[roundOf(r, { unit: CM, ask: { say: "The arc is part of it. How long is the whole way round?", right: `$2 \\times \\pi \\times ${r}$`, wrong: [{ t: `$\\pi \\times ${r}^2$`, say: "That's the area. An arc is a length." }], yes: "Yes, so work that out." } }), partOf(v, { as: `${n}π÷(${2 * r}π)`, start: `${n}π÷`, ask: { say: `The arc is $${n}\\pi$. What part of the way round is that?`, right: `$\\tfrac{${n}\\pi}{${2 * r}\\pi}$`, wrong: [{ t: `$\\tfrac{${2 * r}\\pi}{${n}\\pi}$`, say: "The part goes on top, and the whole goes under it." }], yes: "Yes, the part over the whole." } }), angleOf(n, 2 * r)], [roundOf(r, { unit: CM }), { v, as: `${n}π÷(${2 * r}π)×360` }]],
    unit: "", tag: "x", pi: true, end: `Yes, $x = ${v}$.`,
    slips: [{ v: Math.PI * r * r, say: "That's the area. An arc is part of the way round.", what: "the arc or the area" }, { v: (n / (r * r)) * 360, say: "That used the area. The arc is part of $2\\pi r$.", what: "the arc or the area" }, { v: (n / (2 * r)) * 180, say: "A whole turn is $360^\\circ$, not $180^\\circ$.", what }, { v: (n / r) * 360, say: "The whole way round is $2\\pi r$, not $\\pi r$.", what: "the 2 in 2πr" }, { v: (2 * r) / n, say: "The part goes on top, and the whole goes under it.", what }],
  }), G)
}
const majQ = (id: string, gap: number, r: number) => ownWork(id, `The diagram shows a circle, centre $O$, with a radius of $${r}$ cm. Work out the area of the shaded major sector. Give your answer in terms of $\\pi$.`, rested(gap, r, "the major angle"), {
  at: { O: [0, 0], a: on(r, 270 - gap / 2), b: on(r, 270 + gap / 2) }, names: "O", segs: [{ a: "O", b: "a" }, { a: "O", b: "b", tex: String(r), left: true }], arcs: [{ id: "rim", c: "O", r }], angs: [{ id: "aOb", tex: `${gap}^\\circ` }], fills: [{ id: "maj", sector: { c: "O", r, from: 270 + gap / 2, to: 630 - gap / 2 }, col: BLUE, op: 0.3 }],
})
const CHECK: CheckQ[] = [
  { ...arcQ("c-arc", 40, 9), what: "The length of an arc", like: arcQ("c-arc-2", 80, 9) },
  { ...areaQ("c-area", 130, 7), what: "The area of a sector", like: areaQ("c-area-2", 110, 5) },
  { ...edgeQ("c-edge", 72, 10), what: "The perimeter of a sector", like: edgeQ("c-edge-2", 45, 8) },
  { ...thQ("c-angle", 12, 5), what: "The angle from the arc", like: thQ("c-angle-2", 9, 4) },
  { ...majQ("c-major", 120, 6), what: "A major sector", like: majQ("c-major-2", 90, 8) },
]
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [
    ...practise(S22),
    ...led(along("ex-notice", "", 110, 80, 45), undefined, "Now this one, in two parts. The first part together."),
    ...practise(covered("ex-notice-b", "The second part is yours.", 110, 80, 45), covered("ex-notice-b2", "Now one like it.", 130, 60, 35)),
    ...practise(J23),
    ...practise(pair("ex-pair", "Now a longer one, on your own.", 9, 6, 5), pair("ex-pair-2", "Now one like it.", 12, 6, 4)),
  ]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
