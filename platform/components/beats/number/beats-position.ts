/**
 * Position vectors (7.4, the eleventh lesson of Unit 7), on the plane.
 *
 * A point's position vector is the arrow from O to it, and the student draws
 * it by pulling a dot out of O. To go from A to B they go back along one arrow
 * to O and out along the other, so AB = b − a is a journey they have made with
 * a finger before it is a rule. Then they find where a vector ends and where
 * it began, stop halfway along one and go on past its end, and slide one side
 * of a parallelogram across to find the corner that is missing.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes;
 * s25_12 worked out): s25_12 Q14 → (10, −4), C (3, −3); w22_21 Q6(a) →
 * (5, −5), 7.07, C (5, 3), D (0, 8); w20_21 Q9(a) → (−8, 4), 8.94, (1, 4);
 * w18_21 Q7(a) to (c) → (2, 4), 6.71, C (0, 5); s21_21 Q10(a) → 5.83,
 * A (4, −3), D (−2, 7).
 *
 * Colours: the way to A is blue and the way to B is pink, in the picture and in
 * the working. The way from one to the other is chalk. A run is blue and a rise
 * is pink where the numbers of one arrow are counted.
 */

import { applyParts } from "../chapter"
import { type ENode, atom, op, row } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, CHALK, PINK, YELLOW, resetBeat } from "./scene"
import { type Beat, ask, inQuestion, look, pickBeat, qIntro, room, stack, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { askCoord, coord, dot, nm } from "./coord-kit"
import { type MovesSpec, also, askVec, beside, drop, field, fits, hand, heldVec, landed, later, on, pickShape, speak, tapSpots, typing, vecNode } from "./moves-kit"
import { BLUE, arms, bold, colN, ends, plusV, pm, settle, sideOf, timesV, vec, withEq } from "./vec-kit"

const A = bold("a"), B = bold("b")
type Arrows = NonNullable<MovesSpec["arrows"]>
type Tool = NonNullable<MovesSpec["tool"]>
type Pts = NonNullable<Parameters<ReturnType<typeof field>>[1]>["pts"]
const t = (id: string, tex: string, col?: string): ENode => atom(id, tex, { col })
const mag = (s: string) => `\\left|${s}\\right|`
const O: Vec = [0, 0]
const from = (a: Vec, b: Vec): Vec => [b[0] - a[0], b[1] - a[1]]

/** A point with its letter. */
const pt = (id: string, p: Vec, side: "ne" | "nw" | "se" | "sw" | "e" | "w" = "ne", at = -9, cross = false) => dot(id, p[0], p[1], { tex: id, side, at, cross })
/** The same point, put on the plane while the beat runs. */
const mark = (S: Scene, id: string, p: Vec, side: Parameters<typeof pt>[2] = "ne", wait = 0) => { S.graph?.pts.push({ ...pt(id, p, side), t0: S.time + wait }) }
/** A dot that is pulled out into an arrow, from here to there. */
const pull = (a: Vec, b: Vec, o: Partial<Tool> = {}): Tool => ({ k: "tip", pts: [a, a], want: from(a, b), at: 0.7, ...o })
const isAt = (S: Scene, p: Vec) => { const [, q] = landed(S); return q[0] === p[0] && q[1] === p[1] }

// ── 1. the vector from O to a point ──────────────────────────────────────

const F = field(-6, 6, -4, 5), A1: Vec = [4, 3], B1: Vec = [-3, 2], C1: Vec = [2, -3]
const liveVec = (S: Scene) => heldVec(S)
const FROM_O: Beat[] = [
  hand("p-go", "Here is a point $A$. Drag the yellow dot from $O$ to $A$.", withEq(beside(F({ tool: pull(O, A1, { arm: true }) }, { pts: [pt("A", A1, "ne", 0.2)] })), liveVec), {
    check: S => (isAt(S, A1) ? true : "Keep going until the tip is on $A$."),
    then: S => { settle(S, { id: "a", col: BLUE, side: 1 }); speak(S, "This arrow is the *position vector* of $A$. It goes from $O$ to $A$.") }, wait: 6200,
    walk: [{ say: "The yellow dot is at $O$, where the two axes cross. Drag it onto $A$." }],
  }),
  watch("p-same", `$A$ is the point $${coord(4, 3)}$. Its position vector has the same two numbers.`, S => {
    let two = false
    withEq(beside(F({ arrows: [vec("a", O, A1, undefined, { side: 1 })] }, { pts: [pt("A", A1)] })), () => row([t("oa", ends("OA"), two ? BLUE : "rgba(0,0,0,0)"), op("oe", "=", { col: two ? undefined : "rgba(0,0,0,0)" }), vecNode("ov", 4, 3)]))(S)
    look(S, ["eq"])
    later(S, 4.8, S2 => { two = true; speak(S2, `We write it $${ends("OA")}$, because it goes from $O$ to $A$.`) })
  }, 9.4),
  askVec("p-write", "What is the position vector of $B$?", typing(F({}, { pts: [pt("B", B1, "nw", 0.2)] })), {
    v: B1, lead: [t("lb", ends("OB"), BLUE), op("le", "=")], miss: "Begin at $O$. Count across to $B$, and then up.",
    walk: [{ say: "Begin at $O$. How far across is $B$, and which way?", show: S => also(S, { arrows: arms("w", O, [-3, 0]) }) }, { say: "And how far up is it?", show: S => also(S, { arrows: arms("w", O, B1).slice(1) }) }],
    then: S => { also(S, { arrows: [vec("b", O, B1, undefined, {})] }); later(S, 1.4, S2 => speak(S2, "It goes $3$ left and $2$ up, just like the coordinates of $B$.")) }, wait: 5400,
  }),
  tapSpots("p-tap", `The position vector of $C$ is $${pm(2, -3)}$. Tap where $C$ is.`, on(F({})), {
    spots: [C1], why: (_S, p) => (p[0] === -3 && p[1] === 2 ? "That is the wrong way round. The top number is how far across." : p[0] === 2 && p[1] === 3 ? "The bottom number is negative, so go down from $O$." : p[0] === -2 && p[1] === -3 ? "The top number is positive, so go to the right." : "Begin at $O$. Go $2$ to the right, and then $3$ down."),
    dot: PINK, rest: 1.6, each: S => also(S, { arrows: [vec("c", O, C1, undefined, { col: PINK, at: 0.2, dur: 1.2 })] }),
    then: S => { mark(S, "C", C1, "se"); speak(S, "Begin at $O$ and follow the vector. Where it ends is the point $C$.") }, wait: 5200,
    walk: [{ say: "Begin at $O$. The top number says how far across, and the bottom number says how far down." }],
  }),
  pickShape("p-which", "All three arrows are the same vector. Which one is a position vector? Tap it.", on(F({ arrows: [vec("u", [-5, 1], [3, 2], undefined, { col: CHALK, at: 0.2 }), vec("v", O, [3, 2], undefined, { col: CHALK, at: 0.6 }), vec("w", [1, -4], [3, 2], undefined, { col: CHALK, at: 1 })] })), {
    from: ["u", "v", "w"], right: "v", why: { u: "This one doesn't begin at $O$. Look for the one that does.", w: "This one doesn't begin at $O$. Look for the one that does." },
    then: S => { fits(S, [O, [3, 2]]); also(S, { arrows: [vec("v", O, [3, 2], undefined, { col: BLUE })] }); speak(S, "Yes. A position vector always begins at $O$, so its tip shows where the point is.") }, wait: 5600,
  }),
]

// ── 2. from one point to another ─────────────────────────────────────────

const R = field(-1, 7, -1, 5), PA: Vec = [2, 4], PB: Vec = [5, 2], AB: Vec = [3, -2]
const two = (at = -9) => ({ pts: [pt("A", PA, "nw", at), pt("B", PB, "e", at)] })
const wayA = (o: Partial<Arrows[number]> = {}) => vec("a", O, PA, A, { side: 1, ...o }), wayB = (o: Partial<Arrows[number]> = {}) => vec("b", O, PB, B, { side: -1, col: PINK, ...o })
const wayAB = (o: Partial<Arrows[number]> = {}) => vec("ab", PA, AB, ends("AB"), { side: 1, col: CHALK, ...o })
const ruleOf = (S: Scene, k: number) => { void S; const l = row([t("rl", ends("AB")), op("re", "="), op("r1", "-", { col: BLUE }), t("ra", A, BLUE), op("r2", "+"), t("rb", B, PINK)]); return k < 2 ? l : stack("rs", l, row([t("rl2", ends("AB")), op("re2", "="), t("rb2", B, PINK), op("r3", "-"), t("ra2", A, BLUE)])) }
const BETWEEN: Beat[] = [
  watch("r-see", `$${A}$ and $${B}$ are the position vectors of $A$ and $B$. How do we get from $A$ to $B$?`, S => {
    on(R({ arrows: [wayA({ at: 0.3 }), wayB({ at: 1 })] }, two(0.1)))(S)
    later(S, 4.6, S2 => { also(S2, { arrows: [wayAB({ dash: true, op: 0.7, tex: "?", dur: 1.4 })] }); speak(S2, "Nobody has told us this arrow. But we can get to $B$ along the two arrows that we know.") })
  }, 9.6),
  hand("r-back", `Start at $A$. Go back to $O$ first. Drag the yellow dot along $${A}$.`, on(R({ arrows: [wayA(), wayB(), wayAB({ dash: true, op: 0.35, tex: undefined })], tool: pull(PA, O) }, two())), {
    check: S => (isAt(S, O) ? true : isAt(S, PB) ? "We don't know that arrow yet. Go back along the blue one, to $O$." : "Follow the blue arrow all the way back to $O$."),
    then: S => { drop(S, "a"); settle(S, { id: "na", tex: `-${A}`, col: BLUE, side: -1 }); speak(S, `You went the opposite way to $${A}$. So this step is $-${A}$.`) }, wait: 5400,
    walk: [{ say: "$O$ is where the axes cross. The blue arrow goes from there to $A$, so follow it back." }],
  }),
  hand("r-on", `Now go from $O$ to $B$. Drag the yellow dot along $${B}$.`, withEq(beside(R({ arrows: [vec("na", PA, timesV(-1, PA), `-${A}`, { side: -1 }), wayB(), wayAB({ dash: true, op: 0.35, tex: undefined })], tool: pull(O, PB) }, two())), S => (S.vals.rule ? ruleOf(S, S.vals.rule) : row([t("rl", ends("AB")), op("re", "="), op("r1", "-", { col: BLUE }), t("ra", A, BLUE)]))), {
    check: S => (isAt(S, PB) ? true : "Follow the pink arrow until you reach $B$."),
    then: S => {
      settle(S, { id: "b", tex: B, col: PINK, side: -1 })
      S.vals.rule = 1
      also(S, { arrows: [wayAB({ dash: false, op: 1, tex: ends("AB") })] })
      speak(S, `Back along $${A}$, then along $${B}$. That takes you from $A$ to $B$.`)
      later(S, 4.4, S2 => { S2.vals.rule = 2; speak(S2, `It is easier to write $${B}$ first. So $${ends("AB")}=${B}-${A}$.`) })
    }, wait: 10400,
    walk: [{ say: "The yellow dot is at $O$. Drag it to $B$." }],
  }),
  askVec("r-num", `Now with the numbers. What is $${ends("AB")}$?`, typing(R({ arrows: [wayA(), wayB(), wayAB()] }, two())), {
    v: AB, lead: [colN("b", 5, 2, PINK), op("lm", "-"), colN("a", 2, 4, BLUE), op("le", "=")], miss: "Take the top numbers away. Then take the bottom numbers away.",
    slips: [{ v: [-3, 2], say: `That is from $B$ to $A$. Begin with the numbers of $${B}$.` }, { v: [7, 6], say: "You added. This time, take away." }, { v: [3, 2], say: "The top number is right. For the bottom one, $2 - 4$ is less than $0$." }],
    walk: [{ say: "Take away the top numbers.", show: S => { S.eqLit = ["bx", "ax"] } }, { say: "Then take away the bottom numbers.", show: S => { S.eqLit = ["by", "ay"] } }],
    then: S => { S.eqLit = []; also(S, { arrows: [wayA({ op: 0.25 }), wayB({ op: 0.25 }), ...arms("w", PA, AB, 0.5)] }); later(S, 2.6, S2 => speak(S2, "Count it from $A$. It goes $3$ right and $2$ down.")) }, wait: 7000,
  }),
  pickBeat("r-ba", "And which one takes you from $B$ to $A$?", beside(R({ arrows: [wayA(), wayB()] }, two())), {
    options: [`$${B}-${A}$`, `$${A}-${B}$`, `$${A}+${B}$`], answer: 1, after: 6400,
    notes: { 0: `That one takes you from $A$ to $B$. Now you begin at $B$.`, 2: `From $B$ you go back to $O$ first. So it has $-${B}$ in it.` },
    then: S => { drop(S, "b"); also(S, { arrows: [vec("nb", PB, timesV(-1, PB), `-${B}`, { col: PINK, side: 1, dur: 1.4 }), wayA({ lit: true }), vec("ba", PB, timesV(-1, AB), ends("BA"), { col: CHALK, side: -1, at: 1.8, dur: 1.4 })] }) },
    rightNote: `Yes. You go back along $${B}$, and then along $${A}$.`,
  }),
  askVec("r-new", `$P$ is $${coord(-3, 2)}$ and $Q$ is $${coord(1, -1)}$. What is $${ends("PQ")}$?`, typing(F({}, { pts: [pt("P", [-3, 2], "nw", 0.2), pt("Q", [1, -1], "se", 0.6)] })), {
    v: [4, -3], lead: [t("lp", ends("PQ")), op("le", "=")], miss: "Begin with the numbers of $Q$, where it ends. Take away the numbers of $P$.",
    slips: [{ v: [-4, 3], say: "That is from $Q$ to $P$. Begin with the numbers of $Q$." }, { v: [-2, 1], say: "You added the numbers. Take the numbers of $P$ away from the numbers of $Q$." }, { v: [-2, -3], say: "The bottom number is right. For the top one, $1 - (-3)$ is $1 + 3$." }],
    walk: [{ say: "Go back from $P$ to $O$, and then out to $Q$. So it is $Q$ take away $P$.", show: S => also(S, { arrows: [vec("n1", [-3, 2], [3, -2], undefined, {}), vec("n2", O, [1, -1], undefined, { col: PINK, at: 1 })] }) }, { say: "For the top number, work out $1 - (-3)$." }],
    then: S => { drop(S, "n1", "n2"); also(S, { arrows: [vec("pq", [-3, 2], [4, -3], ends("PQ"), { col: CHALK, side: 1 })] }); later(S, 1.6, S2 => speak(S2, "Where it ends, take away where it begins.")) }, wait: 5600,
  }),
]

// ── 3. finding a point ───────────────────────────────────────────────────

const E1: Vec = [-4, 1], EV: Vec = [6, 2], E2: Vec = [2, 3]
const FIND: Beat[] = [
  tapSpots("f-tap", `$A$ is the point $${coord(-4, 1)}$, and $${ends("AB")} = ${pm(6, 2)}$. Tap where $B$ is.`, on(F({}, { pts: [pt("A", E1, "nw", 0.2)] })), {
    spots: [E2], dot: PINK, rest: 1.8, why: (_S, p) => (p[0] === 6 && p[1] === 2 ? "That is $6$ right and $2$ up from $O$. Begin at $A$ this time." : p[0] === -2 && p[1] === 7 ? "The top number is how far across. The bottom one is how far up." : "Put your finger on $A$. Go $6$ to the right, and then $2$ up."),
    each: S => also(S, { arrows: [vec("ab", E1, EV, undefined, { col: CHALK, at: 0.2, dur: 1.4 })] }),
    then: S => { mark(S, "B", E2, "ne"); speak(S, `$${ends("AB")}$ begins at $A$, so you counted from $A$ and not from $O$.`) }, wait: 5400,
    walk: [{ say: `$${ends("AB")}$ goes from $A$ to $B$. So begin at $A$, and count $6$ right and $2$ up.`, show: S => also(S, { arrows: arms("w", E1, EV) }) }],
  }),
  watch("f-sum", `With arrows, you go from $O$ to $A$, and then from $A$ to $B$.`, S => {
    let k = 0
    withEq(beside(F({ arrows: [vec("oa", O, E1, undefined, { at: 0.4 }), vec("ab", E1, EV, undefined, { col: PINK, at: 1.6 }), vec("ob", O, E2, undefined, { col: CHALK, at: 3, dur: 1.4 })] }, { pts: [pt("A", E1, "nw"), pt("B", E2, "ne")] })), () => (k ? row([colN("a", -4, 1, BLUE), op("lp", "+"), colN("v", 6, 2, PINK), op("le", "="), colN("b", 2, 3)]) : row([t("s1", ends("OA"), BLUE), op("sp", "+"), t("s2", ends("AB"), PINK), op("se", "="), t("s3", ends("OB"))])))(S)
    look(S, ["eq"])
    later(S, 5.4, S2 => { k = 1; speak(S2, "So add the vector to the numbers of $A$. That gives you the numbers of $B$.") })
  }, 10.4),
  askCoord("f-add", `$C$ is $${coord(3, -2)}$ and $${ends("CD")} = ${pm(-5, 6)}$. What are the coordinates of $D$?`, typing(F({}, { pts: [pt("C", [3, -2], "se", 0.2)] })), {
    x: -2, y: 4, lead: "D", walk: [{ say: "Begin with the numbers of $C$. Add the vector to them." }, { say: "$3 + (-5)$ is the first number." }],
    slip: (x, y) => (x === 8 && y === -8 ? "You took the vector away. $D$ is where it ends, so add it." : x === -5 && y === 6 ? "That is the vector. Begin at $C$ and add it." : x === 8 ? "$3 + (-5)$ is the same as $3 - 5$." : undefined),
    then: S => { also(S, { arrows: [vec("cd", [3, -2], [-5, 6], ends("CD"), { col: CHALK, side: 1, dur: 1.4 })] }); mark(S, "D", [-2, 4], "nw", 1.3) }, wait: 4200,
  }),
  tapSpots("f-back", `This time we know the end. $${ends("EF")} = ${pm(4, 3)}$ and $F$ is $${coord(2, 1)}$. Tap where $E$ is.`, on(F({}, { pts: [pt("F", [2, 1], "ne", 0.2)] })), {
    spots: [[-2, -2]], dot: PINK, rest: 1.8, why: (_S, p) => (p[0] === 6 && p[1] === 4 ? `You went on from $F$. But $F$ is where $${ends("EF")}$ ends, so go back.` : p[0] === 4 && p[1] === 3 ? "That is $4$ right and $3$ up from $O$. Begin at $F$, and go back." : "Begin at $F$ and go back. That is $4$ left, and then $3$ down."),
    each: S => also(S, { arrows: [vec("ef", [-2, -2], [4, 3], undefined, { col: CHALK, at: 0.2, dur: 1.4 })] }),
    then: S => { mark(S, "E", [-2, -2], "sw"); speak(S, `$${ends("EF")}$ ends at $F$. To find where it began, you went back.`) }, wait: 5200,
    walk: [{ say: "The vector ends at $F$. Go back from $F$, so everything is the opposite way." }, { say: "Go $4$ left and $3$ down from $F$.", show: S => also(S, { arrows: arms("w", [2, 1], [-4, -3]) }) }],
  }),
  askCoord("f-sub", `$${ends("GH")} = ${pm(5, -3)}$ and $H$ is $${coord(1, 2)}$. What are the coordinates of $G$?`, typing(F({}, { pts: [pt("H", [1, 2], "ne", 0.2)] })), {
    x: -4, y: 5, lead: "G", walk: [{ say: "$H$ is where the vector ends. We want where it begins." }, { say: "So take the vector away from the numbers of $H$." }],
    slip: (x, y) => (x === 6 && y === -1 ? "You added the vector. $H$ is where it ends, so take it away to go back." : y === -1 && x === -4 ? "The first number is right. $2 - (-3)$ is $2 + 3$." : x === 4 && y === -5 ? "That is the vector take away $H$. Begin with the numbers of $H$." : undefined),
    then: S => { also(S, { arrows: [vec("gh", [-4, 5], [5, -3], ends("GH"), { col: CHALK, side: 1, dur: 1.4 })] }); mark(S, "G", [-4, 5], "sw", 0.2); later(S, 1.8, S2 => speak(S2, "To find where a vector begins, take it away from where it ends.")) }, wait: 6200,
  }),
]

// ── 4. part of the way, and further ──────────────────────────────────────

const HH: Vec = [-5, -1], HV: Vec = [8, 4], JJ: Vec = [3, 3], MM: Vec = [-1, 1], K0: Vec = [-4, -2], KV: Vec = [2, 1]
const ALONG: Beat[] = [
  hand("m-half", `$M$ is the midpoint of $HJ$. Pull the tip back until it is at $M$.`, withEq(beside(F({ tool: { k: "grow", arrow: true, name: ends("HJ"), side: "up", pts: [HH, JJ], lo: 0.25, hi: 1, snap: 0.25, want: 0.5, at: 0.8 } }, { pts: [pt("H", HH, "sw", 0.1), pt("J", JJ, "e", 0.1)], lines: [{ id: "hj", pts: [HH, JJ], col: "#888780", at: 0.2, dur: 0.8, w: 1.6 }] })), S => { const n = S.moves?.tool?.n ?? 1, v = timesV(n, HV); return vecNode("hv", v[0], v[1]) }), {
    check: (_S, m) => (m.k !== "grow" ? null : m.f === 0.5 ? true : m.f < 0.5 ? "That is too close to $H$. The midpoint is just as far from $J$." : "That is too close to $J$. The midpoint is just as far from $H$."),
    then: S => { mark(S, "M", MM, "se"); speak(S, `$M$ is halfway, so $${ends("HM")}=\\tfrac{1}{2}${ends("HJ")}$. Both numbers are halved.`) }, wait: 5600,
    walk: [{ say: "The midpoint is the same distance from $H$ and from $J$." }],
  }),
  askCoord("m-mid", `$H$ is $${coord(-5, -1)}$. What are the coordinates of $M$?`, typing(F({ arrows: [vec("hm", HH, [4, 2], `\\tfrac{1}{2}${ends("HJ")}`, { col: CHALK, side: 1 })] }, { pts: [pt("H", HH, "sw"), pt("J", JJ, "e"), dot("M", MM[0], MM[1], { tex: "M", side: "se", at: -9 })], lines: [{ id: "hj", pts: [HH, JJ], col: "#888780", at: -9, dur: 0.1, w: 1.6 }] })), {
    x: -1, y: 1, lead: "M", above: () => row([t("ha", `\\tfrac{1}{2}${ends("HJ")}`), op("he", "="), vecNode("hw", 4, 2)]), walk: [{ say: "Begin with the numbers of $H$. Add the half vector to them." }],
    slip: (x, y) => (x === 4 && y === 2 ? "That is how far $M$ is from $H$. Begin at $H$ and add it." : x === 3 && y === 3 ? "That is $J$. Only go half of the way." : x === -9 ? "You took it away. Add it to the numbers of $H$." : undefined), wait: 3000,
  }),
  hand("m-three", `$${ends("HK")}=3${ends("HJ")}$. Pull the tip until it is at $K$.`, withEq(beside(F({ tool: { k: "grow", arrow: true, name: ends("HJ"), side: "up", pts: [K0, plusV(K0, KV)], lo: 1, hi: 4, snap: 1, want: 3, at: 0.6 } }, { pts: [pt("H", K0, "sw", 0.1), pt("J", plusV(K0, KV), "se", 0.1)] })), S => { const n = S.moves?.tool?.n ?? 1, v = timesV(n, KV); return vecNode("hv", v[0], v[1]) }), {
    check: (_S, m) => (m.k !== "grow" || m.f === 1 ? null : m.f === 3 ? true : m.f < 3 ? "That is $2$ times as long. $K$ is further." : "That is too far. It should be $3$ times as long."),
    then: S => { mark(S, "K", [2, 1], "ne"); speak(S, "$K$ is $3$ times as far from $H$ as $J$ is, in the same direction.") }, wait: 5200,
    walk: [{ say: `$3${ends("HJ")}$ is three of these arrows, one after the other.` }],
  }),
  askCoord("m-num", `$P$ is $${coord(5, -2)}$, $${ends("PQ")} = ${pm(-3, 2)}$ and $${ends("PR")}=2${ends("PQ")}$. What are the coordinates of $R$?`, typing(F({ arrows: [vec("pq", [5, -2], [-3, 2], ends("PQ"), { at: 0.6 })] }, { pts: [pt("P", [5, -2], "se", 0.2)] })), {
    x: -1, y: 2, lead: "R", walk: [{ say: `First work out $${ends("PR")}$. Multiply both numbers of $${ends("PQ")}$ by $2$.` }, { say: "Then begin at $P$ and add it." }],
    slip: (x, y) => (x === -6 && y === 4 ? `That is $${ends("PR")}$. Begin at $P$ and add it.` : x === 2 && y === 0 ? "That is $Q$. $R$ is twice as far from $P$." : x === 11 ? "You took it away. Add it to the numbers of $P$." : undefined),
    then: S => { also(S, { arrows: [vec("pr", [2, 0], [-3, 2], undefined, { at: 0, dur: 1.2 })] }); mark(S, "R", [-1, 2], "nw", 1.1) }, wait: 3800,
  }),
]

// ── 5. a parallelogram ───────────────────────────────────────────────────

const GA: Vec = [-4, -2], GV: Vec = [5, -1], GB = plusV(GA, GV), GC: Vec = [3, 1], GD: Vec = [-2, 2]
const SHAPE: Beat[] = [
  hand("g-same", `$ABCD$ is a parallelogram. Slide the arrow $${ends("AB")}$ up until it ends at $C$.`, on(F({
    arrows: [vec("ab", GA, GV, undefined, { side: -1 }), vec("bc", GB, from(GB, GC), undefined, { col: "#888780", w: 2.2, plain: true })], tool: { k: "slide", arrow: true, pts: [GA, GB], want: from(GB, GC), at: 0.8 },
  }, { pts: [pt("A", GA, "sw", 0.1), pt("B", GB, "se", 0.1), pt("C", GC, "ne", 0.1)] })), {
    check: S => { const [p, q] = landed(S); return q[0] === GC[0] && q[1] === GC[1] ? true : p[0] === GC[0] && p[1] === GC[1] ? "Now it begins at $C$. Put its other end there." : "Its tip should be on $C$." },
    then: S => {
      settle(S, { id: "dc", col: PINK })
      also(S, { arrows: [vec("ad", GA, from(GA, GD), undefined, { col: "#888780", w: 2.2, plain: true, at: 0.8 })] })
      mark(S, "D", GD, "nw", 0.4)
      speak(S, `Where it begins is $D$. Opposite sides are the same vector, so $${ends("DC")}=${ends("AB")}$.`)
    }, wait: 6200, walk: [{ say: "Drag the yellow arrow by its middle. Stop when its tip is on $C$." }],
  }),
  pickBeat("g-which", `Look at the letters in order. Which side is the same vector as $${ends("AD")}$?`, beside(F({ arrows: [vec("ab", GA, GV, undefined, { col: "#888780", w: 2.2, plain: true }), vec("dc", GD, GV, undefined, { col: "#888780", w: 2.2, plain: true }), vec("bc", GB, from(GB, GC), undefined, { col: "#888780", w: 2.2, plain: true }), vec("ad", GA, from(GA, GD), undefined, {})] }, { pts: [pt("A", GA, "sw"), pt("B", GB, "se"), pt("C", GC, "ne"), pt("D", GD, "nw")] })), {
    options: [`$${ends("CB")}$`, `$${ends("BC")}$`, `$${ends("DC")}$`], answer: 1, after: 5200,
    notes: { 0: `That is the right side, but it goes down. $${ends("AD")}$ goes up.`, 2: `$${ends("DC")}$ goes across. $${ends("AD")}$ goes up.` },
    then: S => also(S, { arrows: [vec("bc2", GB, from(GB, GC), undefined, { col: PINK, dur: 1.4 })] }), rightNote: `Yes. $${ends("BC")}$ is opposite $${ends("AD")}$, and it goes the same way.`,
  }),
  askCoord("g-num", `$PQRS$ is a parallelogram. $P$ is $${coord(1, 4)}$ and $${ends("QR")} = ${pm(-5, -3)}$. What are the coordinates of $S$?`, typing(F({ arrows: [vec("qr", [4, 2], [-5, -3], ends("QR"), { at: 0.8, side: 1 }), vec("pq", [1, 4], [3, -2], undefined, { col: "#888780", w: 2.2, plain: true, at: 0.4 })] }, { pts: [pt("P", [1, 4], "ne", 0.1), pt("Q", [4, 2], "e", 0.3), pt("R", [-1, -1], "se", 1.6)] })), {
    x: -4, y: 1, lead: "S", walk: [{ say: `The letters go round in order, so $${ends("PS")}$ is opposite $${ends("QR")}$. They are the same vector.` }, { say: "Begin at $P$ and add it." }],
    slip: (x, y) => (x === -5 && y === -3 ? "That is the vector. Begin at $P$ and add it." : x === 6 ? "You took it away. Add it to the numbers of $P$." : x === -1 && y === -1 ? "That is $R$. $S$ is next to $P$." : undefined),
    then: S => { const g = { col: "#888780", w: 2.2, plain: true }; also(S, { arrows: [vec("ps", [1, 4], [-5, -3], ends("PS"), { col: PINK, side: -1, dur: 1.4 }), vec("sr", [-4, 1], [3, -2], undefined, { ...g, at: 1.4 })] }); mark(S, "S", [-4, 1], "nw", 1.2); later(S, 2.2, S2 => speak(S2, `$${ends("PS")}$ is the same vector as $${ends("QR")}$. So you add it to $P$.`)) }, wait: 6800,
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

const N = (a: Vec) => `(${nm(a[0])}, ${nm(a[1])})`
const root = (id: string, text: string, board: (S: Scene) => void, name: string, v: Vec, dp: number, near: number, walk: string): Beat => {
  const s = v[0] ** 2 + v[1] ** 2, l = Math.sqrt(s), whole = Number.isInteger(l), bad = Math.sqrt(Math.abs(v[0] ** 2 - v[1] ** 2))
  return ask(id, text, board, {
    lead: mag(ends(name)), answer: l, typed: whole ? undefined : `√${s}`, dec: true, calc: true, sq: true, pow: true, dp, accept: q => Math.abs(q - l) < near,
    slips: [{ v: String(s), say: `That is $${v[0] < 0 ? `(${nm(v[0])})` : nm(v[0])}^2 + ${v[1] < 0 ? `(${nm(v[1])})` : nm(v[1])}^2$. Now take its square root.` }, { v: String(Math.abs(v[0]) + Math.abs(v[1])), say: "Square each number before you add." }, ...(bad > 0.1 ? [{ v: bad.toFixed(2), say: "The square of a negative number is positive. Add the two squares." }] : []), ...(whole ? [] : [{ v: l.toFixed(1), say: "Give it to $3$ significant figures." }])],
    other: "Square both numbers, add them, and then take the square root.", walk: [{ say: walk }, { say: "Square both, add them, and take the square root." }], wait: 2800,
  })
}

const X1 = `14 $A$ is the point $(-4, 5)$ and $B$ is the point $(6, 1)$.\n$${ends("BC")} = ${pm(-3, -4)}$`, X1_A = `(a) Find the column vector $${ends("AB")}$.`, X1_B = "(b) Find the coordinates of point $C$."
const G1 = field(-6, 8, -4, 6), x1 = (at = -9) => ({ pts: [pt("A", [-4, 5], "nw", at, true), pt("B", [6, 1], "e", at, true)] })
const X2 = `6 (a) The position vector of point $A$ is $${pm(4, 7)}$ and the position vector of point $B$ is $${pm(9, 2)}$.`, X2_1 = `(i) Find the column vector $${ends("AB")}$.`, X2_2 = `(ii) Find $${mag(ends("AB"))}$.`
const X2_3 = `(iii) $ABCD$ is a parallelogram with sides $AB$, $BC$, $CD$ and $DA$.\n$${ends("BC")} = ${pm(-4, 1)}$.\nFind the coordinates of point $C$ and point $D$.`
const G2 = field(-1, 10, -1, 9), P2A: Vec = [4, 7], P2B: Vec = [9, 2], P2C: Vec = [5, 3], P2D: Vec = [0, 8]
const x2 = (at = -9): Pts => [pt("A", P2A, "ne", at), pt("B", P2B, "e", at)]
const X3 = `9 (a) $H$ is the point $(5, 2)$ and $J$ is the point $(-3, 6)$.`, X3_1 = `(i) Find $${ends("HJ")}$.`, X3_2 = `(ii) Calculate the magnitude of $${ends("HJ")}$.`, X3_3 = "(iii) $M$ is the midpoint of $HJ$.\nFind the position vector of $M$."
const G3 = field(-5, 7, -1, 7), x3 = (at = -9): Pts => [pt("H", [5, 2], "se", at), pt("J", [-3, 6], "nw", at)], hj = (o: Partial<Arrows[number]> = {}) => vec("hj", [5, 2], [-8, 4], undefined, { col: CHALK, ...o })
const X4 = `7 The position vector, $${ends("OA")}$, of point $A$ is $${pm(-4, 7)}$ and $${ends("AB")} = ${pm(6, -3)}$.`, X4_A = `(a) Find the position vector, $${ends("OB")}$, of point $B$.`, X4_B = `(b) Find $${mag(ends("AB"))}$.`, X4_C = `(c) Given that $${ends("AB")} = 3${ends("CB")}$, find the coordinates of point $C$.`
const G4 = field(-6, 6, -1, 8), P4A: Vec = [-4, 7], P4B: Vec = [2, 4]
const X5 = `10 (a) $${ends("AB")} = ${pm(-3, 5)}$`, X5_1 = `(i) Calculate $${mag(ends("AB"))}$.`, X5_2 = `(ii) $${ends("AC")} = ${pm(6, 2)}$ and $C$ is the point $(10, -1)$.`, X5_2A = "(a) Find the coordinates of the point $A$.", X5_2B = "(b) $B$ is the midpoint of $AD$.\nFind the coordinates of the point $D$."
const G5 = field(-3, 11, -4, 8), P5A: Vec = [4, -3], P5C: Vec = [10, -1]
const EXAM: Beat[] = [
  // s25_12 Q14
  ...inQuestion(`${X1}\n${X1_A}`, [
    qIntro("x1-intro", on(G1({}, x1(0.4))), { say: "Here is a question from a past paper. We'll do it together.", after: 7 }),
    pickBeat("x1-way", `Which one gives $${ends("AB")}$?`, beside(G1({}, x1())), {
      options: ["$B$ take away $A$", "$A$ take away $B$"], answer: 0, notes: { 1: `That goes from $B$ to $A$. $${ends("AB")}$ ends at $B$, so begin with $B$.` }, after: 3600,
      then: S => also(S, { arrows: [vec("ab", [-4, 5], [10, -4], undefined, { col: CHALK, dur: 1.4 })] }), rightNote: "Yes. Where it ends, take away where it begins.",
    }),
    askVec("x1-ab", `So what is $${ends("AB")}$?`, typing(G1({ arrows: [vec("ab", [-4, 5], [10, -4], undefined, { col: CHALK })] }, x1())), {
      v: [10, -4], lead: [colN("b", 6, 1, PINK), op("lm", "-"), colN("a", -4, 5, BLUE), op("le", "=")], miss: "Take the top numbers away. Then take the bottom numbers away.",
      slips: [{ v: [2, -4], say: "The bottom number is right. For the top one, $6 - (-4)$ is $6 + 4$." }, { v: [10, 4], say: "The top number is right. For the bottom one, $1 - 5$ is less than $0$." }, { v: [2, 6], say: "You added. This time, take away." }],
      walk: [{ say: "Work out $6 - (-4)$. That is $6 + 4$.", show: S => { S.eqLit = ["bx", "ax"] } }, { say: "Then work out $1 - 5$.", show: S => { S.eqLit = ["by", "ay"] } }], then: S => { S.eqLit = [] }, wait: 2800,
    }),
    pickBeat("x1-from", `Now part (b). $${ends("BC")}$ takes you to $C$. Where does it begin?`, beside(G1({}, x1())), {
      options: ["$A$", "$B$", "$O$"], answer: 1, notes: { 0: `Look at the letters. $${ends("BC")}$ goes from $B$ to $C$.`, 2: `Look at the letters. $${ends("BC")}$ goes from $B$ to $C$.` }, rightNote: "Yes. So begin at $B$ and add the vector.", after: 3000,
    }),
    askCoord("x1-c", "What are the coordinates of $C$?", typing(G1({}, x1())), {
      x: 3, y: -3, lead: "C", above: () => row([colN("b", 6, 1, PINK), op("lp", "+"), colN("v", -3, -4)]), walk: [{ say: "Add the top numbers. $6 + (-3)$ is the same as $6 - 3$.", show: S => { S.eqLit = ["bx", "vx"] } }, { say: "Then add the bottom numbers.", show: S => { S.eqLit = ["by", "vy"] } }],
      slip: (x, y) => (x === 9 ? "$6 + (-3)$ is the same as $6 - 3$." : y === 5 ? "$1 + (-4)$ is the same as $1 - 4$." : undefined),
      then: S => { S.eqLit = []; also(S, { arrows: [vec("bc", [6, 1], [-3, -4], undefined, { dur: 1.3 })] }); mark(S, "C", [3, -3], "sw", 1.2) }, wait: 4000,
    }),
  ], { parts: { "x1-from": `${X1}\n${X1_B}`, "x1-c": `${X1}\n${X1_B}` } }),
  // w22_21 Q6(a)
  ...inQuestion(`${X2}\n${X2_1}`, [
    qIntro("x2-intro", on(G2({}, { pts: x2(0.4) })), { say: "We'll do this one together too.", after: 6 }),
    askVec("x2-ab", `First find $${ends("AB")}$.`, typing(G2({}, { pts: x2() })), {
      v: [5, -5], lead: [t("lx", ends("AB")), op("le", "=")], miss: "Begin with the numbers of $B$. Take away the numbers of $A$.",
      slips: [{ v: [-5, 5], say: "That is from $B$ to $A$. Begin with the numbers of $B$." }, { v: [13, 9], say: "You added. Take the numbers of $A$ away from the numbers of $B$." }, { v: [5, 5], say: "The top number is right. For the bottom one, $2 - 7$ is less than $0$." }],
      walk: [{ say: "It ends at $B$, so begin with the numbers of $B$. Take away the numbers of $A$." }], then: S => also(S, { arrows: [vec("ab", P2A, [5, -5], undefined, { col: CHALK, dur: 1.3 })] }), wait: 3400,
    }),
    root("x2-m", "Part (ii). How long is it?", typing(G2({ arrows: [vec("ab", P2A, [5, -5], undefined, { col: CHALK }), ...arms("w", P2A, [5, -5], 0.4)] }, { pts: x2() })), "AB", [5, -5], 2, 0.0055, "The run is $5$ and the rise is $-5$."),
    askCoord("x2-c", `Part (iii). Begin at $B$ and add $${ends("BC")}$. What are the coordinates of $C$?`, typing(G2({ arrows: [vec("ab", P2A, [5, -5], undefined, { col: "#888780", w: 2.2, plain: true })] }, { pts: x2() })), {
      x: 5, y: 3, lead: "C", walk: [{ say: "The numbers of $B$ are $9$ and $2$. Add $-4$ and $1$ to them." }], slip: (x, y) => (x === 0 && y === 8 ? "You added it to $A$. $" + ends("BC") + "$ begins at $B$." : x === 13 ? "$9 + (-4)$ is the same as $9 - 4$." : undefined),
      then: S => { also(S, { arrows: [vec("bc", P2B, [-4, 1], undefined, { dur: 1.2 })] }); mark(S, "C", P2C, "sw", 1.1) }, wait: 3400,
    }),
    pickBeat("x2-way", `Now $D$. Which side is the same vector as $${ends("BC")}$?`, beside(G2({ arrows: [vec("ab", P2A, [5, -5], undefined, { col: "#888780", w: 2.2, plain: true }), vec("bc", P2B, [-4, 1], undefined, {})] }, { pts: [...x2()!, pt("C", P2C, "sw")] })), {
      options: [`$${ends("AD")}$`, `$${ends("DA")}$`, `$${ends("CD")}$`], answer: 0, notes: { 1: `That is the right side, but it goes the opposite way.`, 2: `$CD$ is next to $BC$. Look for the side opposite it.` }, after: 4200,
      then: S => { also(S, { arrows: [vec("ad", P2A, [-4, 1], undefined, { col: PINK, dur: 1.2 })] }) }, rightNote: "Yes. They are opposite sides, and they go the same way.",
    }),
    askCoord("x2-d", "So what are the coordinates of $D$?", typing(G2({ arrows: [vec("ab", P2A, [5, -5], undefined, { col: "#888780", w: 2.2, plain: true }), vec("bc", P2B, [-4, 1], undefined, {}), vec("ad", P2A, [-4, 1], undefined, { col: PINK })] }, { pts: [...x2()!, pt("C", P2C, "sw")] })), {
      x: 0, y: 8, lead: "D", walk: [{ say: `Begin at $A$, and add $${ends("BC")}$ to its numbers.` }], slip: (x, y) => (x === 8 && y === 6 ? "You took it away. Add it to the numbers of $A$." : x === 1 && y === 4 ? "You added it to $C$. Begin at $A$." : undefined),
      then: S => { also(S, { arrows: [vec("dc", P2D, [5, -5], undefined, { col: "#888780", w: 2.2, plain: true, dur: 1.3 })] }); mark(S, "D", P2D, "ne") }, wait: 3800,
    }),
  ], { parts: { "x2-m": `${X2}\n${X2_2}`, ...Object.fromEntries(["x2-c", "x2-way", "x2-d"].map(k => [k, `${X2}\n${X2_3}`])) }, shorts: Object.fromEntries(["x2-c", "x2-way", "x2-d"].map(k => [k, `$A$ is $${pm(4, 7)}$ and $B$ is $${pm(9, 2)}$.\n${X2_3}`])) }),
  // w20_21 Q9(a)
  ...inQuestion(`${X3}\n${X3_1}`, [
    qIntro("x3-intro", on(G3({}, { pts: x3(0.4) })), { say: "Do this one on your own.", after: 5 }),
    ...tracked("finding the vector between two points", [
      askVec("x3-hj", `Part (i). Find $${ends("HJ")}$.`, typing(G3({}, { pts: x3() })), {
        v: [-8, 4], lead: [t("lx", ends("HJ")), op("le", "=")], miss: "Begin with the numbers of $J$. Take away the numbers of $H$.", slips: [{ v: [8, -4], say: "That is from $J$ to $H$. Begin with the numbers of $J$." }, { v: [2, 8], say: "You added. Take the numbers of $H$ away from the numbers of $J$." }, { v: [-2, 4], say: "The bottom number is right. For the top one, $-3 - 5$ is $-8$." }],
        walk: [{ say: "It ends at $J$, so begin with the numbers of $J$. Take away the numbers of $H$." }], then: S => also(S, { arrows: [hj({ dur: 1.3 })] }), wait: 3400,
      }),
    ]),
    root("x3-m", "Part (ii). What is its magnitude?", typing(G3({ arrows: [hj()] }, { pts: x3() })), "HJ", [-8, 4], 2, 0.0055, "The run is $-8$ and the rise is $4$."),
    ...tracked("finding a midpoint with vectors", [
      askVec("x3-mid", "Part (iii). What is the position vector of $M$?", typing(G3({ arrows: [hj()] }, { pts: x3() })), {
        v: [1, 4], lead: [t("lx", ends("OM")), op("le", "=")], miss: `Go half of the way along $${ends("HJ")}$, starting from $H$.`, slips: [{ v: [-4, 2], say: `That is half of $${ends("HJ")}$. Begin at $H$ and add it.` }, { v: [9, 0], say: `You took half of $${ends("HJ")}$ away. Add it to the numbers of $H$.` }, { v: [2, 8], say: "You added $H$ and $J$. Now halve both numbers." }],
        walk: [{ say: `Halve both numbers of $${ends("HJ")}$. That is how far $M$ is from $H$.` }, { say: "Begin at $H$ and add it." }],
        then: S => { mark(S, "M", [1, 4], "ne"); also(S, { arrows: [vec("om", O, [1, 4], undefined, { col: PINK, at: 0.4, dur: 1.2 })] }) }, wait: 3800,
      }),
    ]),
  ], { parts: { "x3-m": `${X3}\n${X3_2}`, "x3-mid": `${X3}\n${X3_3}` } }),
  // w18_21 Q7(a) to (c)
  ...inQuestion(`${X4}\n${X4_A}`, [
    qIntro("x4-intro", on(G4({ arrows: [vec("oa", O, P4A, undefined, { at: 0.8 })] }, { pts: [pt("A", P4A, "nw", 0.3)] })), { say: "Do parts (a) and (b) of this one on your own.", after: 6 }),
    ...tracked("finding a point from a vector", [
      askVec("x4-ob", `Part (a). Find $${ends("OB")}$.`, typing(G4({ arrows: [vec("oa", O, P4A)] }, { pts: [pt("A", P4A, "nw")] })), {
        v: P4B, lead: [t("lx", ends("OB")), op("le", "=")], miss: `Go from $O$ to $A$, and then from $A$ to $B$. So add $${ends("AB")}$.`, slips: [{ v: [10, -10], say: `You took $${ends("OA")}$ away. $${ends("OB")}$ is $${ends("OA")}+${ends("AB")}$.` }, { v: [-10, 10], say: `You took $${ends("AB")}$ away. Add it to $${ends("OA")}$.` }],
        walk: [{ say: `Go from $O$ to $A$ first, and then along $${ends("AB")}$.` }], then: S => { also(S, { arrows: [vec("ab", P4A, [6, -3], undefined, { col: PINK, dur: 1.2 }), vec("ob", O, P4B, undefined, { col: CHALK, at: 1.3, dur: 1.2 })] }); mark(S, "B", P4B, "ne", 1.1) }, wait: 4600,
      }),
    ]),
    root("x4-m", `Part (b). Find $${mag(ends("AB"))}$.`, typing(G4({ arrows: [vec("ab", P4A, [6, -3], undefined, { col: PINK })] }, { pts: [pt("A", P4A, "nw"), pt("B", P4B, "ne")] })), "AB", [6, -3], 2, 0.0055, "The run is $6$ and the rise is $-3$."),
    askVec("x4-cb", `We'll do part (c) together. $${ends("AB")}$ is $3$ times $${ends("CB")}$. So what is $${ends("CB")}$?`, typing(G4({ arrows: [vec("ab", P4A, [6, -3], undefined, { col: PINK })] }, { pts: [pt("A", P4A, "nw"), pt("B", P4B, "ne")] })), {
      v: [2, -1], lead: [t("lx", ends("CB")), op("le", "=")], miss: `Divide both numbers of $${ends("AB")}$ by $3$.`, slips: [{ v: [18, -9], say: `That is longer than $${ends("AB")}$. $${ends("CB")}$ is shorter, so divide by $3$.` }],
      walk: [{ say: `$${ends("AB")}$ is three times as long as $${ends("CB")}$. So divide both of its numbers by $3$.` }], wait: 2800,
    }),
    tapSpots("x4-c", `$${ends("CB")} = ${pm(2, -1)}$, and it ends at $B$. Tap where it begins.`, on(G4({ arrows: [vec("ab", P4A, [6, -3], undefined, { col: PINK, op: 0.5 })] }, { pts: [pt("A", P4A, "nw"), pt("B", P4B, "ne")] })), {
      spots: [[0, 5]], dot: YELLOW, rest: 1.4, why: (_S, p) => (p[0] === 4 && p[1] === 3 ? "You went on from $B$. It ends at $B$, so go back from there." : p[0] === -2 && p[1] === 6 ? `That is $${pm(2, -1)}$ from $A$. $C$ is the start of the last part, the one that ends at $B$.` : "Begin at $B$ and go back. That is $2$ left and $1$ up."),
      each: S => also(S, { arrows: [vec("cb", [0, 5], [2, -1], undefined, { col: CHALK, dur: 1.1 })] }),
      then: S => { mark(S, "C", [0, 5], "ne"); speak(S, "Yes. $C$ is $(0, 5)$, and that is the answer.") }, wait: 4200,
      walk: [{ say: "It ends at $B$. Go back from $B$, so $2$ left and $1$ up." }],
    }),
  ], { parts: { "x4-m": `${X4}\n${X4_B}`, "x4-cb": `${X4}\n${X4_C}`, "x4-c": `${X4}\n${X4_C}` } }),
  // s21_21 Q10(a)
  ...inQuestion(`${X5}\n${X5_1}`, [
    qIntro("x5-intro", on(G5({ arrows: [vec("ab", P5A, [-3, 5], undefined, { col: CHALK, at: 0.5 })] }, { pts: [] })), { say: "Last one. Do it on your own.", after: 5 }),
    root("x5-m", `Part (i). Calculate $${mag(ends("AB"))}$.`, typing(G5({ arrows: [vec("ab", P5A, [-3, 5], undefined, { col: CHALK })] })), "AB", [-3, 5], 2, 0.0055, "The run is $-3$ and the rise is $5$."),
    ...tracked("finding a point from a vector", [
      askCoord("x5-a", "Part (ii)(a). What are the coordinates of $A$?", typing(G5({}, { pts: [pt("C", P5C, "e", 0.2)] })), {
        x: 4, y: -3, lead: "A", walk: [{ say: `$${ends("AC")}$ ends at $C$. $A$ is where it begins, so go back.` }, { say: `Take $${ends("AC")}$ away from the numbers of $C$.` }],
        slip: (x, y) => (x === 16 && y === 1 ? "You added the vector. $C$ is where it ends, so take it away." : x === -4 && y === 3 ? "That is the vector take away $C$. Begin with the numbers of $C$." : y === 1 && x === 4 ? "The first number is right. $-1 - 2$ is $-3$." : undefined),
        then: S => { also(S, { arrows: [vec("ac", P5A, [6, 2], undefined, { col: CHALK, dur: 1.2 })] }); mark(S, "A", P5A, "sw") }, wait: 3600,
      }),
    ]),
    ...tracked("going further along a vector", [
      askCoord("x5-d", "Part (ii)(b). What are the coordinates of $D$?", typing(G5({ arrows: [vec("ab", P5A, [-3, 5], undefined, { col: CHALK, at: 0.4 })] }, { pts: [pt("A", P5A, "sw"), pt("B", [1, 2], "ne", 1.3)] })), {
        x: -2, y: 7, lead: "D", walk: [{ say: "$B$ is halfway from $A$ to $D$. So $" + ends("AD") + "$ is $2$ times $" + ends("AB") + "$." }, { say: "Begin at $A$ and add it." }],
        slip: (x, y) => (x === -6 && y === 10 ? `That is $${ends("AD")}$. Begin at $A$ and add it.` : x === 1 && y === 2 ? "That is $B$. $D$ is twice as far from $A$." : x === 2.5 ? "That is halfway to $B$. $B$ is the midpoint, so $D$ is past it." : x === 10 && y === -13 ? "You went the opposite way. Add it to the numbers of $A$." : undefined),
        then: S => { also(S, { arrows: [vec("bd", [1, 2], [-3, 5], undefined, { col: PINK, dur: 1.3 })] }); mark(S, "D", [-2, 7], "ne", 1.2) }, wait: 4200,
      }),
    ]),
  ], { parts: { "x5-a": `${X5}\n${X5_2}\n${X5_2A}`, "x5-d": `${X5}\n${X5_2}\n${X5_2B}` } }),
]

// ── the check ────────────────────────────────────────────────────────────

const btw = (id: string, text: string, p: Vec, q: Vec, name: string): Beat => {
  const v = from(p, q), [a, b] = [name[0], name[1]]
  return askVec(id, text, typing(F({}, { pts: [pt(a, p, p[0] < 0 ? "nw" : "se", 0.2), pt(b, q, q[0] < 0 ? "nw" : "ne", 0.4)] })), {
    v, lead: [t("lx", ends(name)), op("le", "=")], miss: `Begin with the numbers of $${b}$. Take away the numbers of $${a}$.`, slips: [{ v: [-v[0], -v[1]], say: `That is from $${b}$ to $${a}$. Begin with the numbers of $${b}$.` }, { v: plusV(p, q), say: `You added. Take the numbers of $${a}$ away.` }],
    walk: [{ say: `It ends at $${b}$, so begin with the numbers of $${b}$. Take away the numbers of $${a}$.` }], then: S => also(S, { arrows: [vec("pq", p, v, undefined, { col: CHALK, side: sideOf(v), dur: 1.3 })] }), wait: 3200,
  })
}
const start = (id: string, text: string, q: Vec, v: Vec, name: string): Beat => {
  const p: Vec = from(v, q), [a, b] = [name[0], name[1]]
  return askCoord(id, text, typing(F({}, { pts: [pt(b, q, "ne", 0.2)] })), {
    x: p[0], y: p[1], lead: a, walk: [{ say: `The vector ends at $${b}$. We want where it begins, so take it away.` }], slip: (x, y) => (x === q[0] + v[0] && y === q[1] + v[1] ? `You added the vector. $${b}$ is where it ends, so take it away.` : x === -p[0] && y === -p[1] ? `Begin with the numbers of $${b}$. Take the vector away from them.` : undefined),
    then: S => { also(S, { arrows: [vec("v", p, v, undefined, { col: CHALK, dur: 1.3 })] }); mark(S, a, p, "sw") }, wait: 3200,
  })
}
const part = (id: string, text: string, p: Vec, v: Vec, k: number, name: string): Beat => {
  const q = plusV(p, timesV(k, v)), [a, b, c] = [name[0], name[1], name[2]], half = k === 0.5
  return askCoord(id, text, typing(F({ arrows: [vec("v", p, v, undefined, { at: 0.5 })] }, { pts: [pt(a, p, "sw", 0.2), pt(b, plusV(p, v), "ne", 1.4)] })), {
    x: q[0], y: q[1], lead: c, walk: [{ say: half ? `Halve both numbers of $${ends(a + b)}$. That is how far $${c}$ is from $${a}$.` : `Multiply both numbers of $${ends(a + b)}$ by $${k}$. That is how far $${c}$ is from $${a}$.` }, { say: `Begin at $${a}$ and add it.` }],
    slip: (x, y) => (x === k * v[0] && y === k * v[1] ? `That is $${ends(a + c)}$. Begin at $${a}$ and add it.` : x === p[0] + v[0] && y === p[1] + v[1] ? `That is $${b}$. ${half ? "Only go half of the way." : `$${c}$ is further from $${a}$.`}` : undefined),
    then: S => { also(S, { arrows: [vec("w", p, timesV(k, v), undefined, { col: PINK, dur: 1.3 })] }); mark(S, c, q, "se", 1.1) }, wait: 3400,
  })
}
const CHECK = checkUp("c", [
  pictured("finding the vector between two points", [`$A$ is the point $${N([2, -3])}$ and $B$ is the point $${N([-4, 1])}$.`, btw("c1", `Find $${ends("AB")}$.`, [2, -3], [-4, 1], "AB")],
    [`$C$ is the point $${N([-1, 4])}$ and $D$ is the point $${N([3, -2])}$.`, btw("c1-like", `One more. Find $${ends("CD")}$.`, [-1, 4], [3, -2], "CD")]),
  pictured("finding a point from a vector", [`$${ends("PQ")} = ${pm(-3, 5)}$ and $Q$ is the point $${N([1, 3])}$.`, start("c2", "Find the coordinates of $P$.", [1, 3], [-3, 5], "PQ")],
    [`$${ends("RS")} = ${pm(4, -2)}$ and $S$ is the point $${N([-1, 1])}$.`, start("c2-like", "One more. Find the coordinates of $R$.", [-1, 1], [4, -2], "RS")]),
  pictured("going part of the way, or further, along a vector", [`$H$ is the point $${N([-4, 3])}$ and $${ends("HJ")} = ${pm(3, -2)}$.\n$${ends("HK")} = 3${ends("HJ")}$`, part("c3", "Find the coordinates of $K$.", [-4, 3], [3, -2], 3, "HJK")],
    [`$H$ is the point $${N([5, 4])}$ and $${ends("HJ")} = ${pm(-8, -6)}$.\n$M$ is the midpoint of $HJ$.`, part("c3-like", "One more. Find the coordinates of $M$.", [5, 4], [-8, -6], 0.5, "HJM")]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a position vector takes you from $O$ to a point.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "It has the same two numbers as the coordinates of the point.",
          `From $A$ to $B$, go back to $O$ first. So $${ends("AB")}=${B}-${A}$.`,
          "To find where a vector ends, add it to where it begins.",
          "To find where it begins, take it away from where it ends.",
          "Opposite sides of a parallelogram are the same vector.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...FROM_O, ...BETWEEN, ...FIND, ...ALONG, ...SHAPE, ...EXAM, ...CHECK, ...END]
const PARTS: [string, string][] = [
  ["p-go", "From O to a point"],
  ["r-see", "From one point to another"],
  ["f-tap", "Finding a point"],
  ["m-half", "Halfway, and further"],
  ["g-same", "Parallelograms"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
