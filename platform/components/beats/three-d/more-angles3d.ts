/**
 * Angles in 3D: what the student works out for themselves where the lesson
 * used to say it, and exam questions and the check on the number board, line
 * by line. The lesson's own five exam questions, one step at a time on its
 * solids, come first.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { type GeoSpec, geoLit, geoSeg } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { type CheckQ, type Q, checkUp, led, practise } from "../number/open-kit"
import type { Part } from "../number/openwords"
import type { Step, Work } from "../number/openwork"
import { lone, ownWork, worked } from "../number/pyth-kit"
import { type Scene, BLUE, PINK, YELLOW } from "../number/scene"
import { crate, prism } from "../number/solid-figs"
import { pyramid } from "../number/solid-kit"
import { type V3, between3, solid } from "../number/turn"
import { type AngleQ, type SideQ, CM, angleSlips, angleStep, cosAngleLine, cosAngleSlips, cosAngleSteps, endAngle, endSide, fn, inv, sideSlips, sideStep, trig } from "../number/trig-kit"
import { BEATS } from "./beats-angles"
import { type Tent, mark, tentFig, tentText, trFig, trText } from "./more-pyth"

export const OWN = rework(BEATS, {
  says: {
    plane: "A *plane* is a flat surface, like this floor.",
    "end-shadow": "In summary, a line's angle with the floor is its angle with its shadow.",
  },
  asks: {
    zero: { say: "What angle does the stick make with the floor now?", options: ["$0^\\circ$", "$90^\\circ$"], no: "It's lying flat on the floor. Is there any gap?", hide: S => { S.eqFn = null } },
    ninety: { say: "Now it is standing straight up. What angle does it make?", options: ["$90^\\circ$", "$0^\\circ$"], no: "Look at the corner where it meets the floor.", hide: S => { S.eqFn = null; S.rights = [] } },
    "box-shadow-line": { say: "So which line is the shadow of $EC$?", options: ["$EG$", "$EH$"], no: "$C$'s shadow is at $G$, and $E$ is on the floor already." },
    "box-turn": { say: "Now we turn the box. Does the angle change?", options: ["No, it stays the same", "Yes"], no: "The box hasn't changed. Only our view of it has." },
    "hall-plan": { say: "What should we find first?", options: ["The light's height, $LB$", "The length of $LA$"], no: "Which line do both triangles have in common?" },
    "x3-em": { say: "The line $EM$ goes straight down the face. What does it make?", options: ["Two right-angled triangles", "Two triangles with no right angle"], no: "Look at the corners where $EM$ meets $BC$." },
  },
})

/** A line and its shadow: the triangle lit on the figure. */
const lift = (tri: string[], shadow?: [string, string]) => (S: Scene) => { if (shadow) geoSeg(S, { a: shadow[0], b: shadow[1], dash: true, col: YELLOW }); geoLit(S, [], [tri], true) }

// ── a triangle with everything in it already ─────────────────────────────

/** 2020 November, Paper 22, question 9(b)(ii): D straight above A. */
const base = (ac: number, bc: number, bd: number, cd: number): GeoSpec => {
  const up = Math.sqrt(cd * cd - ac * ac), ab = Math.sqrt(bd * bd - up * up), turn = Math.acos((ac * ac + ab * ab - bc * bc) / (2 * ac * ab)), c = (-50 * Math.PI) / 180, to = (r: number, t: number): V3 => [r * Math.cos(t), r * Math.sin(t), 0]
  return solid({ A: [0, 0, 0], C: to(ac, c), B: to(ab, c - turn), D: [0, 0, up] }, [["A", "B", "C"], ["A", "B", "D"], ["A", "C", "D"], ["B", "C", "D"]], {
    names: { A: "A", B: "B", C: "C", D: "D" }, segs: [{ a: "B", b: "C", tex: String(bc) }, { a: "B", b: "D" }, { a: "D", b: "C", tex: String(cd), left: true }, { a: "A", b: "B" }, { a: "A", b: "C", tex: String(ac) }, { a: "D", b: "A" }],
    angs: [{ id: "BAD", right: true }, { id: "CAD", right: true }],
  }, { yaw: 0, pitch: 24 })
}
const UP = (id: string, say: string, ac: number, bc: number, bd: number, cd: number): Q => {
  const q: AngleQ = { f: "cos", n: ac, d: cd, x: "ACD", from: "$C$", on: ["AC", "DC"] }, s = angleStep(q), v = s.v
  return worked(id, say, `Triangle $ABC$ forms the horizontal base of a pyramid $ABCD$. $AC = ${ac}$ cm, $BC = ${bc}$ cm, $BD = ${bd}$ cm and $CD = ${cd}$ cm. $B\\hat{A}D = C\\hat{A}D = 90^\\circ$. (ii) Calculate the angle of elevation of $D$ from $C$.`, trig({
    ways: [[{ ...s, ask: [{ say: "From $C$ you look up at $D$. Which line is under $CD$?", right: "$CA$", wrong: [{ t: "$CB$", say: "Look straight down from $D$. Where do you land?" }], yes: "Yes, so the angle is $ACD$.", show: lift(["A", "C", "D"]) }, ...[s.ask!].flat()] }]],
    also: [{ v: ac / cd, name: "the $\\cos$ of the angle", unit: "" }, { v: Math.sqrt(cd * cd - ac * ac), name: "$AD$", unit: CM }, ...lone(ac, cd)], tag: "", unit: "^\\circ", end: `Yes, the angle of elevation is $${v.toFixed(1)}^\\circ$.`,
    slips: [{ v: 90 - v, say: "That's the angle at $D$. You stand at $C$.", what: "which angle it is" }, ...angleSlips(q)],
  }), base(ac, bc, bd, cd))
}

// ── the cosine rule in a sloping face ────────────────────────────────────

/** 2020 June, Paper 22, question 10(c): an isosceles face of a pyramid. */
const faceWork = (e: number, b: number, x: string, on: string[]): Work => {
  const q = { a: e, b: e, c: b, x }, steps = cosAngleSteps(q), half = 2 * inv("sin", b / 2 / e)
  const own: Part = { say: `Which sides does triangle $${x}$ have?`, right: `$${e}$, $${e}$ and $${b}$`, wrong: [{ t: `$${e}$, $${b}$ and the height`, say: "The height is inside the pyramid, not on this face." }], yes: "Yes, all the sloping edges are equal here.", show: S => geoLit(S, on) }
  return trig({
    ways: [[{ ...steps[0], ask: [own, ...[steps[0].ask!].flat()] }, steps[1]], [cosAngleLine(q)], [{ v: half / 2, unit: "^\\circ", name: "half of the angle", as: `sin⁻¹(${b / 2}÷${e})` }, { v: half, unit: "^\\circ", as: `2×${(half / 2).toFixed(2)}` }]],
    also: lone(e, b), tag: `\\text{angle } ${x}`, unit: "^\\circ", end: endAngle(half, x),
    slips: [{ v: inv("sin", b / e), say: "This triangle has no right angle. Use the cosine rule.", what: "which rule to use" }, { v: 90 - half / 2, say: `That's one of the other two angles. You want the one at $${x[1]}$.`, what: "which angle it is" }, ...cosAngleSlips(q)],
  })
}
const DEC = (id: string, say: string, o: Tent) => {
  const f = tentFig(o)
  return worked(id, say, `${tentText(o)} (c) Calculate $D\\hat{E}C$.`, faceWork(o.ec, o.dc, "DEC", ["EC", "DC"].flatMap(k => f.segs!.filter(s => [...k].sort().join("") === [f.names![s.a as never] ?? "", f.names![s.b as never] ?? ""].sort().join("")).map(s => s.id ?? s.a + s.b))), f)
}

// ── a line drawn on the surface of a prism ───────────────────────────────

/** 2018 November, Paper 21, question 10(d): BF across the sloping face, AF across the base. */
const AFB = (id: string, say: string, len: number, x: number, h: number): Q => {
  const af = Math.hypot(len, x), r = Number(af.toFixed(2)), sq = Number((len * len + x * x).toFixed(4)), q: AngleQ = { f: "tan", n: h, d: r, x: "AFB", from: "$F$", on: ["f2", "AF"] }, v = inv("tan", h / af), turn: Step = { ...angleStep(q), v }
  const bf = Math.hypot(len, x, h)
  const fig: GeoSpec = (() => { const p = prism([[0, 0], [x, 0], [0, h]], len, { names: "ACB", front: { 0: String(x), 2: String(h) }, deep: [1, String(len)], segs: [{ a: "a", b: "q", id: "AF", dash: true, col: BLUE }, { a: "c", b: "q", id: "BF", col: PINK }] }); return { ...p, names: { ...(p.names as Record<string, string>), p: "D", q: "F", r: "E" } } })()
  const all: Step[] = [
    { v: sq, unit: "", name: "$AF^2$", as: `${len}²+${x}²`, start: `${len}²+`, ask: [
      { say: "$BA$ goes straight up. Where is the right angle in $AFB$?", right: "At $A$", wrong: [{ t: "At $F$", say: "$F$ is where the two lines come to a point. Look under $B$." }], yes: "Yes. So you need $BA$ and one more side.", show: lift(["a", "q", "c"]) },
      { say: `$BA$ is $${h}$. Which side can you find next?`, right: "$AF$, across the base", wrong: [{ t: "$FC$", say: `You know that one already. It's $${len}$.` }], yes: "Yes, the base is a rectangle.", show: lift(["a", "b", "q"]) },
      { say: "How do you find $AF$?", right: "Pythagoras on the base", wrong: [{ t: "Add the two sides", say: "The line straight across is shorter than that." }], yes: "Yes, there's a right angle at $C$." },
    ] },
    { v: af, name: "$AF$", as: `√(${sq})`, start: "√(|)", ask: { say: "That's $AF^2$. How do you get $AF$?", right: "Take the square root", wrong: [{ t: "Halve it", say: "Halving doesn't undo a square." }], yes: "Yes, the square root undoes the square." }, unit: CM },
    { ...turn, ask: [...[turn.ask!].flat()], show: undefined },
  ]
  return worked(id, say, `The diagram shows a prism with a rectangular base of length $${len}$ cm and width $${x}$ cm. The cross section of the prism is a right-angled triangle. The height of the prism is $${h}$ cm. (d) A line is drawn on the surface of the prism from $B$ to $F$. Another line is drawn on the surface of the prism from $A$ to $F$. Calculate angle $AFB$.`, trig({
    ways: [all, [{ v: af, name: "$AF$", as: `√(${len}²+${x}²)`, unit: CM }, turn], [{ v: bf, name: "$BF$", as: `√(${len}²+${x}²+${h}²)`, unit: CM }, { ...turn, as: `sin⁻¹(${h}÷${bf.toFixed(2)})` }]],
    also: [...lone(len, x, h), { v: bf * bf, name: "$BF^2$", unit: "" }, { v: h / af, name: "the $\\tan$ of the angle", unit: "" }, { v: x * x + h * h, name: "$BC^2$", unit: "" }, { v: Math.hypot(x, h), name: "$BC$", unit: CM }],
    tag: "\\text{angle } AFB", unit: "^\\circ", end: endAngle(v, "AFB"),
    slips: [
      { v: inv("tan", h / len), say: `$AF$ slants across the base, so it's longer than $${len}$.`, what: "the line across the base" }, { v: inv("sin", h / len), say: `$AF$ slants across the base, so it's longer than $${len}$.`, what: "the line across the base" },
      { v: inv("tan", h / x), say: "That's angle $ACB$, on the front. You want the one at $F$.", what: "which angle it is" }, { v: 90 - v, say: "That's the angle at $B$. You want the one at $F$.", what: "which angle it is" }, { v: len + x, say: "Square the two sides first, then add.", what: "the squares" }, ...angleSlips(q),
    ],
  }), fig, { read: "Read the question first.", short: "Calculate angle $AFB$." })
}

// ── a triangle through the inside of a cuboid ────────────────────────────

/** 2021 June, Paper 21, part (b)(ii) of a question on a cuboid: X is half way along the top edge PQ. */
const TRX = (id: string, say: string, l: number, w: number, h: number): Q => {
  const m = w / 2, tr = Math.hypot(l, w, h), xr = Math.hypot(l, m), tx = Math.hypot(m, h), two = (n: number) => Number(n.toFixed(2)), q = { a: two(tr), b: two(xr), c: two(tx), x: "TRX" }, [c1, c2] = cosAngleSteps(q), cos = (tr * tr + xr * xr - tx * tx) / (2 * tr * xr), v = inv("cos", cos)
  const f = trFig({ l, w, h }, { more: P => ({ X: between3(P.P, P.Q) }), segs: [{ a: "X", b: "R", dash: false }, { a: "T", b: "X" }] })
  return worked(id, say, `${trText({ l, w, h })} (i) showed that $TR = ${tr.toFixed(1)}$ cm. (ii) $X$ is the midpoint of $PQ$. Calculate $T\\hat{R}X$.`, trig({
    ways: [
      [
        { v: xr, unit: CM, name: "$XR$", as: `√(${l}²+${m}²)`, start: `√(${l}²+`, ask: [
          { say: "There's no right angle. What does the cosine rule need?", right: "All three sides", wrong: [{ t: "Only $TR$", say: "One side says nothing about its angles." }], yes: "Yes, and you have $TR$ already.", show: lift(["T", "R", "X"]) },
          { say: "Start with $XR$. Which face of the box is it on?", right: "The top", wrong: [{ t: "The front", say: "$X$ and $R$ are both high up. Find them on the figure." }], yes: "Yes, triangle $XQR$ has a right angle at $Q$.", show: lift(["X", "Q", "R"]) },
          { say: "$X$ is the midpoint of $PQ$. So how long is $XQ$?", right: `$${m}$ cm`, wrong: [{ t: `$${w}$ cm`, say: "That's all of $PQ$. $X$ is half way along it." }], yes: `Yes, half of $${w}$. Now use Pythagoras.` },
        ] },
        { v: tx, unit: CM, name: "$TX$", as: `√(${m}²+${h}²)`, start: `√(${m}²+`, ask: { say: "Now $TX$. Which triangle is it in?", right: "$TPX$, on the left face", wrong: [{ t: "$TWR$", say: "$X$ isn't in that one." }], yes: "Yes, it has a right angle at $P$. Use Pythagoras again.", show: lift(["T", "P", "X"]) } },
        { ...c1, v: cos, ask: [c1.ask!].flat().slice(1), show: lift(["T", "R", "X"]) }, { ...c2, v },
      ],
      [{ v: l * l + m * m, unit: "", name: "$XR^2$", as: `${l}²+${m}²` }, { v: m * m + h * h, unit: "", name: "$TX^2$", as: `${m}²+${h}²` }, { v: cos, unit: "", name: "the $\\cos$ of the angle", as: `(${l * l + w * w + h * h}+${l * l + m * m}−${m * m + h * h})÷(2×${q.a}×${q.b})` }, { ...c2, v }],
    ],
    also: [{ v: m, unit: CM, name: "half of $PQ$" }, { v: l * l + w * w + h * h, unit: "", name: "$TR^2$" }, { v: tr, unit: CM, name: "$TR$" }, ...lone(l, w, h, m)], tag: "\\text{angle } TRX", unit: "^\\circ", end: endAngle(v, "TRX"),
    slips: [
      { v: Math.hypot(l, w), say: `$X$ is half way along $PQ$, so use $${m}$, not $${w}$.`, what: "half of the edge" }, { v: Math.hypot(w, h), say: `$X$ is half way along $PQ$, so use $${m}$, not $${w}$.`, what: "half of the edge" },
      { v: inv("sin", tx / tr), say: "Triangle $TRX$ has no right angle. Use the cosine rule.", what: "which rule to use" }, { v: inv("tan", tx / xr), say: "Triangle $TRX$ has no right angle. Use the cosine rule.", what: "which rule to use" }, ...cosAngleSlips(q),
    ],
  }), f, { read: "Read the question first.", short: `$TW = ${l}$, $WV = ${w}$, $RV = ${h}$ and $TR = ${tr.toFixed(1)}$ cm. $X$ is the midpoint of $PQ$. Calculate $T\\hat{R}X$.` })
}

// ── the check ────────────────────────────────────────────────────────────

/** A cuboid's long diagonal AG and its base ABCD. */
const diag = (id: string, l: number, w: number, h: number): Q => {
  const ac = Math.hypot(l, w), sq = l * l + w * w, q: AngleQ = { f: "tan", n: h, d: Number(ac.toFixed(2)), x: "GAC", from: "$A$", on: ["CG", "AC"] }, v = inv("tan", h / ac), turn = { ...angleStep(q), v }
  return ownWork(id, `The diagram shows a cuboid. $AB = ${l}$ cm, $BC = ${w}$ cm and $CG = ${h}$ cm. Work out the angle between $AG$ and the base $ABCD$.`, trig({
    ways: [
      [{ v: sq, unit: "", name: "$AC^2$", as: `${l}²+${w}²`, start: `${l}²+`, ask: [{ say: "Which line is the shadow of $AG$ on the base?", right: "$AC$", wrong: [{ t: "$AB$", say: "Look straight down from $G$. Where do you land?" }], yes: "Yes, so the angle is $GAC$.", show: lift(["G", "A", "C"], ["A", "C"]) }, { say: "You know $CG$. How do you find $AC$?", right: "Pythagoras on the base", wrong: [{ t: "Add the two sides", say: "The line straight across is shorter than that." }], yes: "Yes, there's a right angle at $B$." }] }, { v: ac, unit: CM, name: "$AC$", as: `√(${sq})`, start: "√(|)", show: S => geoSeg(S, { a: "A", b: "C", dash: true }) }, turn],
      [{ v: ac, unit: CM, name: "$AC$", as: `√(${l}²+${w}²)` }, turn],
      [{ v: Math.hypot(l, w, h), unit: CM, name: "$AG$", as: `√(${l}²+${w}²+${h}²)` }, { ...turn, as: `sin⁻¹(${h}÷${Math.hypot(l, w, h).toFixed(2)})` }],
    ],
    also: [...lone(l, w, h), { v: h / ac, name: "the $\\tan$ of the angle", unit: "" }, { v: sq + h * h, name: "$AG^2$", unit: "" }], tag: "", unit: "^\\circ", end: `Yes, the angle with the base is $${v.toFixed(1)}^\\circ$.`,
    slips: [...[l, w].flatMap(s => [{ v: inv("tan", h / s), say: "That's the angle with an edge. Use the shadow, $AC$.", what: "which angle it is" }]), { v: 90 - v, say: "That's the angle at $G$. The angle with the base is at $A$.", what: "which angle it is" }, { v: l + w, say: "Square the two sides first, then add.", what: "the squares" }, ...angleSlips(q)],
  }), crate(l, w, h, "ABCDEFGH", { l: String(l), w: String(w), h: String(h), segs: [{ a: "A", b: "G", dash: true, col: PINK }] }))
}
/** A pyramid's sloping edge and its base, from the edge and the height. */
const edgeUp = (id: string, s: number, e: number, h: number): Q => {
  const q: AngleQ = { f: "sin", n: h, d: e, x: "FCE", from: "$C$", on: ["EF", "FC"] }, W = angleStep(q), v = W.v
  return ownWork(id, `A pyramid has a square base, $ABCD$. Its top, $F$, is vertically above $E$, the centre of the base. $EF = ${h}$ cm and $FC = ${e}$ cm. Work out the angle between $FC$ and the base.`, trig({
    ways: [[{ ...W, ask: [{ say: "Which line is the shadow of $FC$ on the base?", right: "$EC$", wrong: [{ t: "$BC$", say: "Look straight down from $F$. You land in the middle." }], yes: "Yes, so the angle is $FCE$.", show: lift(["F", "E", "C"]) }, ...[W.ask!].flat()] }]],
    also: [{ v: h / e, name: "the $\\sin$ of the angle", unit: "" }, { v: Math.sqrt(e * e - h * h), name: "$EC$", unit: CM }, ...lone(h, e)], tag: "", unit: "^\\circ", end: `Yes, the angle with the base is $${v.toFixed(1)}^\\circ$.`,
    slips: [{ v: 90 - v, say: "That's the angle at $F$. The angle with the base is at $C$.", what: "which angle it is" }, ...angleSlips(q)],
  }), mark(pyramid(s, s, h, { h: String(h), edge: String(e) }), "FC", { col: PINK }))
}
/** The angle at the top of a square pyramid's face. */
const topOf = (id: string, s: number, e: number): Q => ownWork(id, `A pyramid has a square base, $ABCD$, with sides of $${s}$ cm. All its sloping edges are $${e}$ cm long. Work out angle $BFC$.`, faceWork(e, s, "BFC", ["BF", "FC", "BC"]), pyramid(s, s, Math.sqrt(e * e - (s * s) / 2), { l: String(s), w: String(s), edge: String(e) }))
/** A tower seen from two places on flat ground. */
const mast = (id: string, near: number, far: number, up: number): Q => {
  const hq: SideQ = { f: "tan", th: up, k: near, x: "AT", over: true, from: "$B$", on: ["AB", "TA"] }, h = near * fn("tan", up), aq: AngleQ = { f: "tan", n: Number(h.toFixed(2)), d: far, x: "TCA", from: "$C$", on: ["AC", "TA"] }, v = inv("tan", h / far)
  const tall = sideStep(hq, { unit: "\\text{ m}", name: "the height of the mast" }), turn: Step = { ...angleStep(aq), v }
  return ownWork(id, `$A$, $B$ and $C$ are points on flat ground. $AB = ${near}$ m and $AC = ${far}$ m. A vertical mast, $AT$, stands at $A$. The angle of elevation of $T$ from $B$ is $${up}^\\circ$. Work out the angle of elevation of $T$ from $C$.`, trig({
    ways: [[{ ...tall, ask: [{ say: "What do triangles $TAB$ and $TAC$ have in common?", right: "The mast, $AT$", wrong: [{ t: "Nothing", say: "Look at the line straight up from $A$." }], yes: "Yes, so find its height first.", show: lift(["T", "A", "B"]) }, ...[tall.ask!].flat()] }, { ...turn, show: lift(["T", "A", "C"]) }], [{ ...turn, as: `tan⁻¹(${near}×tan(${up})÷${far})` }]],
    also: [{ v: fn("tan", up), name: `$\\tan ${up}^\\circ$`, unit: "" }, { v: h / far, name: "the $\\tan$ of the angle", unit: "" }], tag: "", unit: "^\\circ", end: `Yes, the angle of elevation from $C$ is $${v.toFixed(1)}^\\circ$.`,
    slips: [{ v: inv("tan", h / near), say: `From $C$, the mast is $${far}$ m away, not $${near}$.`, what: "which triangle it is in" }, { v: (up * near) / far, say: "The angle doesn't shrink in step with the distance. Find the height first.", what: "the height first" }, ...angleSlips(aq), ...sideSlips(hq)],
  }), solid({ A: [0, 0, 0], T: [0, 0, 23], B: [-33, -13, 0], C: [39, -17, 0] }, [], { segs: [{ a: "A", b: "T", w: 3 }, { a: "B", b: "A", tex: String(near) }, { a: "A", b: "C", tex: String(far), left: true }, { a: "B", b: "T" }, { a: "C", b: "T" }, { a: "B", b: "C", dash: true }], angs: [{ id: "ABT", tex: `${up}^\\circ` }, { id: "TCA", tex: "?", col: PINK }] }, { yaw: 0, pitch: 20 }))
}
/** The height of a cuboid from the angle its long diagonal makes with the base. */
const rise = (id: string, l: number, w: number, th: number): Q => {
  const sq = l * l + w * w, ac = Math.sqrt(sq), hq: SideQ = { f: "tan", th, k: Number(ac.toFixed(2)), x: "CG", over: true, from: "$A$", on: ["AC", "CG"] }, h = ac * fn("tan", th), last: Step = { ...sideStep(hq), v: h }
  return ownWork(id, `The diagram shows a cuboid. $AB = ${l}$ cm and $BC = ${w}$ cm. The angle between $AG$ and the base $ABCD$ is $${th}^\\circ$. Work out the height, $CG$.`, trig({
    ways: [
      [{ v: sq, unit: "", name: "$AC^2$", as: `${l}²+${w}²`, start: `${l}²+`, ask: [{ say: `Which angle is the $${th}^\\circ$?`, right: "Angle $GAC$", wrong: [{ t: "Angle $GAB$", say: "The angle with the base is the one with the shadow of $AG$." }], yes: "Yes, $AC$ is the shadow of $AG$.", show: lift(["G", "A", "C"], ["A", "C"]) }, { say: "So which side do you need before $CG$?", right: "$AC$, across the base", wrong: [{ t: "$AG$", say: "Not yet. Which one can you find from the base?" }], yes: "Yes. The base has a right angle at $B$, so use Pythagoras." }] }, { v: ac, name: "$AC$", as: `√(${sq})`, start: "√(|)", show: S => geoSeg(S, { a: "A", b: "C", dash: true }) }, last],
      [{ v: ac, name: "$AC$", as: `√(${l}²+${w}²)` }, last],
      [{ ...last, as: `√(${sq})×tan(${th})` }],
    ],
    also: [...lone(l, w), { v: fn("tan", th), name: `$\\tan ${th}^\\circ$`, unit: "" }], tag: "CG", unit: CM, end: endSide(h, "$CG$"),
    slips: [...[l, w].map(s => ({ v: s * fn("tan", th), say: "That uses an edge. The angle is with $AC$, the shadow of $AG$.", what: "which angle it is" })), { v: l + w, say: "Square the two sides first, then add.", what: "the squares" }, ...sideSlips(hq)],
  }), crate(l, w, h, "ABCDEFGH", { l: String(l), w: String(w), h: "?", segs: [{ a: "A", b: "G", dash: true, col: PINK }] }))
}
const CHECK: CheckQ[] = [
  { ...diag("c-diag", 9, 5, 6), what: "A cuboid's diagonal and its base", like: diag("c-diag-2", 11, 7, 8) },
  { ...edgeUp("c-up", 9, 13, 11), what: "A pyramid's edge and its base", like: edgeUp("c-up-2", 8, 12, 10) },
  { ...topOf("c-top", 8, 11), what: "An angle inside a sloping face", like: topOf("c-top-2", 9, 14) },
  { ...mast("c-mast", 40, 65, 32), what: "A mast seen from two places", like: mast("c-mast-2", 35, 58, 28) },
  { ...rise("c-rise", 8, 6, 35), what: "A height from an angle", like: rise("c-rise-2", 12, 5, 28) },
]

export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [
    ...practise(UP("ex-up", "This one is yours. Drag the pyramid to turn it.", 6.4, 9.5, 9.8, 8.2), UP("ex-up-2", "Now one like it.", 5.8, 8.6, 9.4, 7.9)),
    ...practise(DEC("ex-dec", "Now a sloping face.", { ad: 10, dc: 6, ec: 12 }), DEC("ex-dec-2", "Now one like it.", { ad: 9, dc: 7, ec: 13 })),
    ...led(AFB("ex-afb", "", 15, 9.92, 5.92), AFB("ex-afb-2", "", 14, 8.5, 6.2), "We'll do this one together."),
    ...led(TRX("ex-trx", "", 15, 10, 8), TRX("ex-trx-2", "", 14, 8, 9)),
  ]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
