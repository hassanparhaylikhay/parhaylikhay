/**
 * Similar shapes: what the student works out for themselves where the lesson
 * used to say it, and exam questions and the check on the number board, line
 * by line. The lesson's own exam questions, one step at a time on its
 * triangles, come first.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Vec } from "../geometry"
import type { GeoSpec } from "../number/geo"
import { geoLit } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { ending } from "../number/mens-kit"
import { type CheckQ, type Q, checkUp, led, practise } from "../number/open-kit"
import type { Step, Work } from "../number/openwork"
import { CM, ownWork, worked } from "../number/pyth-kit"
import { PINK } from "../number/scene"
import { ADDED, DIVIDE, SF, factor, lit, other, plain, sideSlips, sim } from "../number/sim-kit"
import { go } from "../number/trig-kit"
import { BEATS } from "./beats"

export const OWN = rework(BEATS, {
  asks: {
    times: { say: "What happened to every side?", options: ["It was multiplied by $2$", "It got $2$ longer"], no: "Look at a side before and after. Did it only get $2$ longer?", hide: S => { S.vals.tags = 0 } },
    "w25-rule": { say: "How do you find the scale factor from two matching sides?", options: ["Big side $\\div$ small side", "Big side $-$ small side"], no: "The sides are multiplied, not added to. So undo a multiplication.", hide: S => { S.eqFn = null } },
    "w22-letters": { say: "Read the letters in order. Which corner matches $A$?", options: ["$D$", "$E$"], no: "$A$ is the first letter of $ABC$. What's the first letter of $DEC$?" },
    "w24-c2": { say: "So what kind of angles are these two?", options: ["Corresponding angles", "Alternate angles"], no: "Alternate angles make a Z. Look at the shape here." },
    "x1-bd": { say: "How much of $AD$ is the extra piece, $BD$?", options: ["$0.75$ of it", "$1.75$ of it"], no: "All of $AB$ is $1.75$ of $AD$. How much more than $AD$ is that?" },
    "x2-letters": { say: "Read the letters in order. Which corner of $CBD$ matches $A$?", options: ["$C$", "$D$"], no: "$A$ is the first letter of $ABC$. What's the first letter of $CBD$?" },
  },
})

// ── exam questions ───────────────────────────────────────────────────────

/** 2011 June, Paper 11, question 15: two triangles with their equal angles marked. */
interface Two { small: [side: number, base: number]; big: [base: number, long: number] }
const twoFig = (o: Two): GeoSpec => {
  const [s, p] = o.small, [q, h] = o.big, S: Vec = [0, 0], B: Vec = [p + 2 + q + 1.6, 0]
  return {
    at: { a: go(S, s, 90.8), b: S, c: go(S, p, 8), d: go(B, (s * q) / p, 89.2), e: B, f: go(B, q, 172) }, names: {},
    segs: [{ a: "a", b: "b", tex: String(s) }, { a: "b", b: "c", tex: String(p) }, { a: "c", b: "a", tex: "b", col: PINK }, { a: "e", b: "d", tex: "a", col: PINK }, { a: "f", b: "e", tex: String(q) }, { a: "d", b: "f", tex: String(h) }],
    angs: [{ id: "abc", twice: true }, { id: "bca" }, { id: "def", twice: true }, { id: "efd" }],
  }
}
const twoText = "The two triangles below are similar. The lengths are in centimetres. Calculate $a$ and $b$."
const twoQ = (id: string, say: string, o: Two, tag: "a" | "b"): Q => {
  const [s, p] = o.small, [q, h] = o.big, k = q / p, up = tag === "a", x = up ? s : h, v = up ? x * k : x / k
  return worked(id, say, twoText, sim({
    ways: [[factor(q, p, `$${p}$ and $${q}$`, `$${s}$ and $${q}$`, "The angles at each end have to have the same marks."), other(x, k, up, `$${tag}$`, `$${x}$`)], [{ v, as: up ? `${x}×${q}÷${p}` : `${x}×${p}÷${q}` }]],
    tag, unit: "", end: `Yes, $${tag} = ${plain(v)}$.`, slips: sideSlips(q, p, x, up),
  }), twoFig(o))
}

/** 2016 November, Paper 11, question 14(a): one triangle inside the other, with a side in two pieces. */
interface In { ap: number; pb: number; pq: number }
/** (`n`: the letters on the paper, for A, P, B, Q and C) */
const inFig = (o: In, n = "APBQC"): GeoSpec => {
  const ab = o.ap + o.pb, [a, p, b, q, c] = n, B: Vec = [ab, 0], P: Vec = [o.ap, 0]
  return {
    at: { [a]: [0, 0], [b]: B, [p]: P, [q]: go(P, o.pq, 118), [c]: go(B, (o.pq * ab) / o.ap, 118) },
    segs: [{ a, b: p, tex: String(o.ap) }, { a: p, b, tex: String(o.pb) }, { a: p, b: q, tex: String(o.pq), par: 1, mid: 0.24 }, { a: b, b: c, tex: "?", col: PINK, par: 1, mid: 0.24 }, { a, b: q }, { a: q, b: c }],
  }
}
const inWork = (o: In, n = "APBQC"): Work => {
  const [a, p, b, q, c] = n, big = a + b + c, small = a + p + q, whole = a + b, part = a + p, ans = b + c, match = p + q, ab = o.ap + o.pb, k = ab / o.ap, piece = `$${o.pb}$ is only a piece of the side. Use all of $${whole}$.`
  const own: Step = { v: ab, name: `$${whole}$`, as: `${o.ap}+${o.pb}`, start: `${o.ap}+`, ask: [
    { say: `$${part}$ is a side of $${small}$. Which side of $${big}$ matches it?`, right: `$${whole}$, all the way along`, wrong: [{ t: `Only the $${o.pb}$ cm piece`, say: `That's only a piece of the side. Triangle $${big}$ has all of it.` }], yes: `Yes, all of $${whole}$.`, show: lit(small, big) },
    { say: `How do you get the length of $${whole}$?`, right: "Add the two pieces", wrong: [{ t: "Multiply them", say: "They lie end to end. How long are they together?" }], yes: "Yes, the two pieces make the whole side." },
  ] }
  return sim({
    ways: [[own, { ...factor(ab, o.ap, "", "", ""), ask: DIVIDE }, other(o.pq, k, true, `$${ans}$`, `$${match}$`)], [own, { v: o.pq * k, as: `${o.pq}×${ab}÷${o.ap}` }]],
    tag: ans, unit: CM, end: ending(o.pq * k, `$${ans}$`, " cm"),
    slips: [{ v: o.pb / o.ap, say: piece, what: "the whole side" }, { v: (o.pq * o.pb) / o.ap, say: piece, what: "the whole side" }, { v: o.ap / o.pb, say: piece, what: "the whole side" }, { v: o.pq + o.pb, say: "The sides are multiplied by the scale factor. Nothing is added.", what: ADDED }, ...sideSlips(ab, o.ap, o.pq, true)],
  })
}
const inQ = (id: string, o: In): Q => worked(id, "", `In the diagram, triangles $APQ$ and $ABC$ are similar. $BC$ is parallel to $PQ$ and $AP = ${o.ap}$ cm, $PB = ${o.pb}$ cm and $PQ = ${o.pq}$ cm. (a) Find $BC$.`, inWork(o), inFig(o))

/** 2010 November, Paper 11, question 26(b): one side belongs to both triangles. */
const cutWork = (bd: number, bc: number): Work => {
  const k = bc / bd, ab = bc * k, ad = ab - bd, all = plain(ab)
  return sim({
    ways: [
      [
        { v: k, unit: "", name: SF, as: `${bc}÷${bd}`, start: `${bc}÷`, ask: [
          { say: "In order, which side of $CBD$ matches $BC$?", right: "$BD$", wrong: [{ t: "$CD$", say: "$B$ and $C$ come second and third. So do $B$ and $D$." }], yes: "Yes, $BC$ in the big one matches $BD$ in the small one.", show: lit("CBD", "ABC") }, DIVIDE,
        ] },
        { v: ab, name: "$AB$", as: `${bc}×${plain(k)}`, start: `${bc}×`, ask: [
          { say: "Now $AB$. Which side of $CBD$ matches it?", right: "$CB$", wrong: [{ t: "$CD$", say: "$A$ and $B$ come first and second. So do $C$ and $B$." }], yes: `Yes, and $CB$ is $${bc}$ too. It's in both triangles.` },
          { say: "$AB$ is on the big triangle. So what do you do?", right: `Multiply $${bc}$ by the scale factor`, wrong: [{ t: `Divide $${bc}$ by it`, say: "That would make it smaller." }], yes: "Yes, going up means multiplying." },
        ] },
        { v: ad, as: `${all}−${bd}`, start: `${all}−`, ask: { say: "That's all of $AB$. How do you get $AD$?", right: "Take $BD$ away", wrong: [{ t: "Halve it", say: "$D$ isn't half way along $AB$." }], yes: "Yes, what's left is $AD$.", show: S => geoLit(S, ["AD"]) } },
      ],
      [{ v: ab, name: "$AB$", as: `${bc}×${bc}÷${bd}` }, { v: ad, as: `${all}−${bd}` }],
    ],
    tag: "AD", unit: CM, end: ending(ad, "$AD$", " cm"),
    slips: [{ v: bc / k, say: "$AB$ is on the big triangle, so multiply.", what: "multiplying or dividing" }, { v: bc - bd, say: "$BC$ and $BD$ match. Find the scale factor from them.", what: SF }, { v: bd / bc, say: "Put the big side on top, so the scale factor is more than $1$.", what: SF }, { v: ab + bd, say: "$BD$ is a piece of $AB$, so take it away.", what: "the last step" }],
  })
}
const cutFig = (bd: number, bc: number): GeoSpec => ({ at: { A: go([0, 0], (bc * bc) / bd, 64), B: [0, 0], C: [bc, 0], D: go([0, 0], bd, 64) }, segs: [{ a: "A", b: "D", tex: "?", col: PINK, id: "AD" }, { a: "D", b: "B", tex: String(bd) }, { a: "B", b: "C", tex: String(bc) }, { a: "C", b: "A" }, { a: "D", b: "C" }], angs: [{ id: "BCD" }, { id: "BAC" }] })
const cutQ = (id: string, bd: number, bc: number): Q => worked(id, "", `The diagram shows triangle $ABC$. $D$ is the point on $AB$ such that $B\\hat{C}D = B\\hat{A}C$. Triangle $ABC$ is similar to triangle $CBD$. (b) Given that $BD = ${bd}$ cm and $BC = ${bc}$ cm, calculate $AD$.`, cutWork(bd, bc), cutFig(bd, bc))

// ── the check ────────────────────────────────────────────────────────────

/** Triangles ABC and PQR, one after the other, with some of their sides written. */
const pair = (ab: number, bc: number, ca: number, k: number, t: Record<string, string>): GeoSpec => {
  const x = (ab * ab + bc * bc - ca * ca) / (2 * bc), A: Vec = [x, Math.sqrt(ab * ab - x * x)], o = bc + 0.36 * bc * k, side = (a: string, b: string) => ({ a, b, tex: t[a + b], ...(t[a + b] === "?" ? { col: PINK } : {}) })
  return { at: { A, B: [0, 0], C: [bc, 0], P: [o + A[0] * k, A[1] * k], Q: [o, 0], R: [o + bc * k, 0] }, segs: [side("A", "B"), side("B", "C"), side("C", "A"), side("P", "Q"), side("Q", "R"), side("R", "P")] }
}
const upQ = (id: string, ab: number, pq: number, bc: number): Q => {
  const k = pq / ab
  return ownWork(id, `Triangle $ABC$ is similar to triangle $PQR$. $AB = ${ab}$ cm, $BC = ${bc}$ cm and $PQ = ${pq}$ cm. Work out the length of $QR$.`, sim({ ways: [[factor(pq, ab, "$AB$ and $PQ$", "$BC$ and $PQ$", "Read the letters in order. $B$ and $C$ match $Q$ and $R$."), other(bc, k, true, "$QR$", "$BC$")], [{ v: bc * k, as: `${bc}×${pq}÷${ab}` }]], tag: "QR", unit: CM, end: ending(bc * k, "$QR$", " cm"), slips: sideSlips(pq, ab, bc, true) }), pair(ab, bc, ab * 1.2, k, { AB: String(ab), BC: String(bc), PQ: String(pq), QR: "?" }))
}
const downQ = (id: string, bc: number, qr: number, pr: number): Q => {
  const k = qr / bc, ac = pr / k
  return ownWork(id, `Triangle $ABC$ is similar to triangle $PQR$. $BC = ${bc}$ cm, $QR = ${qr}$ cm and $PR = ${pr}$ cm. Work out the length of $AC$.`, sim({ ways: [[factor(qr, bc, "$BC$ and $QR$", "$BC$ and $PR$", "Read the letters in order. $B$ and $C$ match $Q$ and $R$."), other(pr, k, false, "$AC$", "$PR$")], [{ v: ac, as: `${pr}×${bc}÷${qr}` }]], tag: "AC", unit: CM, end: ending(ac, "$AC$", " cm"), slips: sideSlips(qr, bc, pr, false) }), pair(bc * 0.8, bc, ac, k, { BC: String(bc), CA: "?", QR: String(qr), RP: String(pr) }))
}
const parQ = (id: string, o: In): Q => ownWork(id, `In triangle $ABC$, $DE$ is parallel to $BC$. $AD = ${o.ap}$ cm, $DB = ${o.pb}$ cm and $DE = ${o.pq}$ cm. Work out the length of $BC$.`, inWork(o, "ADBEC"), inFig(o, "ADBEC"))
const bowQ = (id: string, ae: number, ec: number, ab: number): Q => {
  const k = ec / ae, A = go([0, 0], ae, 128), B: Vec = [A[0] + ab, A[1]]
  return ownWork(id, `$AC$ and $BD$ cross at $E$. $AB$ is parallel to $DC$. $AE = ${ae}$ cm, $EC = ${ec}$ cm and $AB = ${ab}$ cm. Work out the length of $DC$.`, sim({
    ways: [[factor(ec, ae, "$AE$ and $EC$", "$AB$ and $EC$", "$AB$ matches $DC$. Which side matches $AE$?", lit("ABE", "CDE")), other(ab, k, true, "$DC$", "$AB$")], [{ v: ab * k, as: `${ab}×${ec}÷${ae}` }]],
    tag: "DC", unit: CM, end: ending(ab * k, "$DC$", " cm"), slips: sideSlips(ec, ae, ab, true),
  }), { at: { A, B, E: [0, 0], C: [-A[0] * k, -A[1] * k], D: [-B[0] * k, -B[1] * k] }, segs: [{ a: "A", b: "B", tex: String(ab), left: true, par: 1, mid: 0.3 }, { a: "A", b: "E", tex: String(ae) }, { a: "E", b: "C", tex: String(ec), left: true }, { a: "B", b: "E" }, { a: "E", b: "D" }, { a: "D", b: "C", tex: "?", col: PINK, par: 1, mid: 0.3 }] })
}
const ownCut = (id: string, bd: number, bc: number): Q => ownWork(id, `$D$ is a point on $AB$. Triangle $ABC$ is similar to triangle $CBD$. $BD = ${bd}$ cm and $BC = ${bc}$ cm. Work out the length of $AD$.`, cutWork(bd, bc), cutFig(bd, bc))
const CHECK: CheckQ[] = [
  { ...upQ("c-up", 4, 10, 6), what: "A side of the bigger shape", like: upQ("c-up-2", 5, 8, 7) },
  { ...downQ("c-down", 5, 8, 10), what: "A side of the smaller shape", like: downQ("c-down-2", 6, 9, 12) },
  { ...parQ("c-par", { ap: 5, pb: 3, pq: 4 }), what: "One triangle inside another", like: parQ("c-par-2", { ap: 8, pb: 4, pq: 5 }) },
  { ...bowQ("c-bow", 4, 6, 5), what: "Triangles joined at a corner", like: bowQ("c-bow-2", 5, 8, 6) },
  { ...ownCut("c-cut", 5, 7), what: "A side in both triangles", like: ownCut("c-cut-2", 5, 8) },
]

const T1: Two = { small: [5, 4], big: [7, 10.5] }, T2: Two = { small: [6, 5], big: [8, 11.2] }
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [
    ...practise(twoQ("ex-a", "This one is yours. Find $a$ first.", T1, "a"), twoQ("ex-a-2", "Now one like it. Find $a$.", T2, "a")),
    ...practise(twoQ("ex-b", "The same triangles. Now find $b$.", T1, "b"), twoQ("ex-b-2", "Now one like it. Find $b$.", T2, "b")),
    ...led(inQ("ex-in", { ap: 4, pb: 2, pq: 1.8 }), inQ("ex-in-2", { ap: 5, pb: 3, pq: 2.5 }), "We'll do this one together."),
    ...led(cutQ("ex-cut", 4, 6), cutQ("ex-cut-2", 5, 6)),
  ]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
