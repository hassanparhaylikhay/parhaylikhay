/**
 * Vectors (7.2 and 7.3, the tenth lesson of Unit 7), on a plain grid.
 *
 * A vector is an arrow the student holds. They pull its tip and watch its two
 * numbers, slide it about and see that the numbers stay, and draw one of their
 * own. They stretch one to so many times as long and pull it back through its
 * start to turn it round, join two tip to start to add them, and turn one round
 * to take it away. The length comes from its run and rise by Pythagoras, and
 * the ends of all the arrows of one length make a circle.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * s22_11 Q16 → (2, 3), (−6, 4), (5, 1); s19_22 Q10(a) → (−7, 1), 25 < 26;
 * s18_11 Q21 → (13, 9), n = −2; s20_12 Q19 → (6, 3), (−1, −4); w20_22 Q8(a)(i)
 * → 11.7.
 *
 * Colours: an arrow's run is blue and its rise is pink. Where two vectors are
 * added, a is blue and b is pink, and what they make is chalk.
 */

import { applyParts } from "../chapter"
import { type ENode, atom, op, row } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, CHALK, PINK, YELLOW, resetBeat } from "./scene"
import { type Beat, ask, inQuestion, look, pickBeat, qIntro, room, stack, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { dot } from "./coord-kit"
import { type MovesSpec, also, askVec, beside, field, fits, goBack, hand, heldVec, landed, later, moves, on, perform, pickShape, playWith, putAway, speak, tapSpots, typing, vecNode } from "./moves-kit"
import { timesTex } from "./moves"
import { BLUE, arms, bold, colN, drawVec, ends, grid, pm, plusV, settle, sideOf, timesV, vec, withEq } from "./vec-kit"

const F = grid(-6, 6, -4, 4)
const A = bold("a"), B = bold("b"), P = bold("p"), Q = bold("q")
type Shape = MovesSpec["arrows"]
const t = (id: string, tex: string, col?: string): ENode => atom(id, tex, { col })

// ── 1. what a vector is ──────────────────────────────────────────────────

/** The numbers of the arrow in the hand, as it is pulled. */
const liveVec = (S: Scene) => heldVec(S)
const SAME: Vec = [3, 2], AT: Record<string, [Vec, Vec]> = { p: [[2, -4], [3, 2]], q: [[-5, -1], [3, -2]], r: [[1, 3], [-3, -2]], s: [[0, 0], [6, 4]] }
const WHAT: Beat[] = [
  playWith("v-tip", "This arrow is called a *vector*. Drag its tip and watch the two numbers.", withEq(beside(F({ tool: { k: "tip", pts: [[-2, -1], [1, 1]], arm: true } })), liveVec), {
    times: 3, next: { 1: "Now make it point to the left.", 2: "And now make it point down." }, says: "The top number is how far across it goes. The bottom number is how far up or down.",
  }),
  playWith("v-move", "Now slide the whole arrow somewhere else. Watch the numbers.", withEq(beside(F({ tool: { k: "slide", arrow: true, arm: true, pts: [[-5, 1], [-2, 3]] } })), () => vecNode("lv", 3, 2)), {
    times: 2, wants: [[4, -3], [6, 0]], next: { 1: "Move it once more." }, says: "The numbers didn't change. So it is still the same vector, wherever you draw it.",
  }),
  pickShape("v-same", `Which arrow is the same vector as $${A}$? Tap it.`, on(F({ arrows: [vec("a", [-6, 1], SAME, A, { at: 0.2 }), ...Object.entries(AT).map(([k, [from, v]], i) => vec(k, from, v, bold(k), { col: CHALK, at: 0.7 + i * 0.3, side: k === "r" ? -1 : sideOf(v) }))] })), {
    from: ["p", "q", "r", "s"], right: "p",
    why: { q: `$${bold("q")}$ goes down. $${A}$ goes up.`, r: `$${bold("r")}$ points the opposite way.`, s: `$${bold("s")}$ points the same way, but it is longer.` },
    show: (S, k) => { const from = AT[k][0]; moves(S, { ...keep(S), tool: { k: "slide", arrow: true, pts: [[-6, 1], plusV([-6, 1], SAME)], open: false, at: 0 } }); perform(S, { v: [from[0] + 6, from[1] - 1] }, 1.4, S2 => later(S2, 2, S3 => goBack(S3, 0.8, S4 => putAway(S4, "tool")))) },
    then: S => { moves(S, { ...keep(S), tool: { k: "slide", arrow: true, pts: [[-6, 1], plusV([-6, 1], SAME)], open: false, at: 0 } }); perform(S, { v: [8, -5] }, 1.8, S2 => { fits(S2, landed(S2)); speak(S2, `$${A}$ fits on $${P}$ just by sliding. They both go $3$ right and $2$ up.`) }) },
    wait: 6200,
  }),
  askVec("v-write", "Write this vector as a column vector.", typing(F({ arrows: [vec("a", [-1, 2], [-4, -3], A, { col: CHALK })] })), {
    v: [-4, -3], lead: [t("la", A), op("le", "=")], miss: "Begin where the arrow begins. Count across, then up or down, until you reach its tip.",
    walk: [{ say: "Begin where the arrow begins. How far across is the tip?", show: S => also(S, { arrows: arms("w", [-1, 2], [-4, 0]) }) }, { say: "And how far down is it from there?", show: S => also(S, { arrows: arms("w", [-1, 2], [-4, -3]).slice(1) }) }],
    then: S => { also(S, { arrows: arms("w", [-1, 2], [-4, -3]) }); later(S, 2, S2 => speak(S2, "It goes $4$ left and $3$ down, so both numbers are negative.")) }, wait: 6400,
  }),
  drawVec("v-draw", "Draw this vector. Put your finger down anywhere, and drag to where it ends.", tool => withEq(beside(F({ tool })), () => vecNode("dv", 3, -2)), {
    v: [3, -2], col: CHALK, hint: "Read the two numbers again. The top one is across, and the bottom one is up or down.",
    walk: [{ say: "The top number is $3$, so go $3$ to the right." }, { say: "The bottom number is $-2$, so go $2$ down." }],
    then: S => { const [a] = landed(S); later(S, 0.5, S2 => also(S2, { arrows: arms("w", a, [3, -2]) })); speak(S, "Yes. $3$ right and $2$ down.") }, wait: 5200,
  }),
  watch("v-bold", `We can call a vector by one letter. This one is $${A}$, and in print the letter is bold.`, S => {
    let hand2 = false
    withEq(beside(F({ arrows: [vec("a", [-3, -1], [4, 3], A)] })), () => row([atom("nm", hand2 ? "\\underline{\\mathrm{a}}" : A, { col: BLUE, pulse: hand2 }), op("ne", "="), vecNode("nv", 4, 3)]))(S)
    look(S, ["eq"])
    later(S, 4.6, S2 => { hand2 = true; speak(S2, "You can't write in bold with a pen. So write the letter and draw a line under it.") })
  }, 9.4),
  watch("v-pq", `Or we use its two ends. This is $${ends("PQ")}$, because it goes from $P$ to $Q$.`, S => {
    withEq(beside(F({ arrows: [vec("a", [-3, -2], [5, 3], undefined, { at: 0.8 })] }, { pts: [dot("P", -3, -2, { tex: "P", side: "sw", at: 0.2 }), dot("Q", 2, 1, { tex: "Q", side: "ne", at: 0.4 })] })), () => row([t("pq", ends("PQ"), BLUE), op("pe", "="), vecNode("pv", 5, 3)]))(S)
    look(S, ["eq"])
  }, 6.4),
  askVec("v-qp", `Now go the other way. What is $${ends("QP")}$?`, typing(F({ arrows: [vec("a", [-3, -2], [5, 3], undefined, { op: 0.35 })] }, { pts: [dot("P", -3, -2, { tex: "P", side: "sw", at: -9 }), dot("Q", 2, 1, { tex: "Q", side: "ne", at: -9 })] })), {
    v: [-5, -3], lead: [t("lq", ends("QP"), PINK), op("le", "=")], above: () => row([t("pq", ends("PQ"), BLUE), op("pe", "="), vecNode("pv", 5, 3)]),
    slips: [{ v: [5, 3], say: `That is $${ends("PQ")}$ again. $${ends("QP")}$ begins at $Q$ and goes back to $P$.` }], miss: "Begin at $Q$. Count across to $P$, then down.",
    walk: [{ say: "Begin at $Q$. Which way is $P$ from there, and how far?", show: S => also(S, { arrows: [vec("w", [2, 1], [-5, -3], undefined, { col: PINK })] }) }],
    then: S => { also(S, { arrows: [vec("w", [2, 1], [-5, -3], undefined, { col: PINK })] }); later(S, 1.6, S2 => speak(S2, "It goes the opposite way, so both signs change.")) }, wait: 5800,
  }),
]
/** What is drawn now, and what can be tapped, without the arrow in the hand. */
const keep = (S: Scene): MovesSpec => ({ arrows: S.moves?.arrows, tap: S.moves?.tap ?? undefined, tapWant: S.moves?.tapWant, onTap: S.moves?.onTap })

// ── 2. a number times a vector ───────────────────────────────────────────

const K1: Vec = [2, 1], K2: Vec = [2, -1], K3: Vec = [-1, 2]
const times = (v: Vec, name: string) => (S: Scene) => { const n = S.moves?.tool?.n ?? 1, q = timesV(n, v); return row([t("tn", timesTex(n, name), YELLOW), op("te", "="), vecNode("tv", q[0], q[1])]) }
const TIMES: Beat[] = [
  playWith("k-long", `This is $${A}$. Drag its tip to make it $2$ or $3$ times as long.`, withEq(beside(F({ arrows: [vec("a", [-5, 1], K1, A)], tool: { k: "grow", arrow: true, name: A, pts: [[-5, -3], plusV([-5, -3], K1)], lo: 1, hi: 5, snap: 1, at: 0.8 } })), times(K1, A)), {
    times: 2, wants: [2, 3], next: { 1: "Try another one. Watch both numbers." }, says: "Both numbers are multiplied. It is longer, but it points the same way.",
  }),
  askVec("k-three", `This is $${B}$. What is $3${B}$?`, typing(F({ tool: { k: "grow", arrow: true, name: B, col: BLUE, pts: [[-4, 2], plusV([-4, 2], K2)], open: false } })), {
    v: [6, -3], lead: [t("l3", "3"), colN("b", 2, -1, BLUE), op("le", "=")],
    slips: [{ v: [6, -1], say: "The top number is right. Multiply the bottom number by $3$ as well." }, { v: [2, -3], say: "The bottom number is right. Multiply the top number by $3$ as well." }, { v: [5, 2], say: `You added $3$. $3${B}$ means $3$ times $${B}$.` }],
    miss: "Multiply each number by $3$.", walk: [{ say: `$3${B}$ is three of these arrows in a line. Multiply each number by $3$.` }],
    then: S => perform(S, { n: 3 }, 1.8, S2 => { fits(S2, landed(S2)); speak(S2, `$3${B}$ is $3$ times as long, and it points the same way.`) }), wait: 6000,
  }),
  hand("k-back", `Now pull the tip of $${A}$ back past where it begins, to the other side.`, withEq(beside(F({ arrows: [vec("a", [0, 0], K1, A, { op: 0.4 })], tool: { k: "grow", arrow: true, name: A, side: -1, pts: [[0, 0], K1], lo: -2, hi: 2, snap: 1, want: -1, at: 0.4 } })), times(K1, A)), {
    check: (_S, m) => (m.k === "grow" && m.f < 0 ? true : "It still points the same way. Pull the tip through the start of the arrow, to the other side."),
    then: S => { const n = S.moves?.tool?.n ?? -1; speak(S, `This is $${timesTex(n, A)}$. The minus sign turns the arrow round, so it points the opposite way.`) }, wait: 5600,
    walk: [{ say: "Drag the tip along the arrow towards its start. Then keep going." }],
  }),
  askVec("k-minus", `This is $${bold("c")}$. What is $-2${bold("c")}$?`, typing(F({ tool: { k: "grow", arrow: true, name: bold("c"), col: BLUE, side: 1, pts: [[0, 1], plusV([0, 1], K3)], lo: -2, open: false } })), {
    v: [2, -4], lead: [t("l2", "-2"), colN("c", -1, 2, BLUE), op("le", "=")],
    slips: [{ v: [-2, 4], say: `That is $2${bold("c")}$. The minus sign turns it round.` }, { v: [-2, -4], say: "The bottom number is right. For the top one, $-2 \\times -1$ is positive." }, { v: [2, 4], say: "The top number is right. For the bottom one, $-2 \\times 2$ is negative." }],
    miss: "Multiply each number by $-2$.", walk: [{ say: "Multiply each number by $-2$. A minus times a minus makes a plus." }],
    then: S => perform(S, { n: -2 }, 2, S2 => { fits(S2, landed(S2)); speak(S2, "It is twice as long, and it points the opposite way.") }), wait: 6000,
  }),
]

// ── 3. adding ────────────────────────────────────────────────────────────

const S0: Vec = [-4, -3], VA: Vec = [4, 1], VB: Vec = [1, 3], AE = plusV(S0, VA), BE = plusV(S0, VB), END0 = plusV(AE, VB), B0: Vec = [3, -2]
const lo = (id: string, from: Vec, v: Vec, tex: string, side: 1 | -1, o: Partial<NonNullable<Shape>[number]> = {}) => vec(id, from, v, tex, { side, ...o })
const aRoad = () => lo("a", S0, VA, A, -1), sum = (at = 0) => lo("sum", S0, plusV(VA, VB), `${A}+${B}`, 1, { col: CHALK, at, dur: 1.5 })
const ADD: Beat[] = [
  hand("a-join", `Let's add two vectors. Drag $${B}$ so that it begins where $${A}$ ends.`, on(F({ arrows: [aRoad()], tool: { k: "slide", arrow: true, name: B, side: -1, col: PINK, pts: [B0, plusV(B0, VB)], want: [AE[0] - B0[0], AE[1] - B0[1]], at: 0.8 } })), {
    check: (_S, m) => {
      if (m.k !== "slide") return null
      const at = plusV(B0, m.v), tip = plusV(at, VB), eq = (p: Vec, q: Vec) => p[0] === q[0] && p[1] === q[1]
      return eq(at, AE) ? true : eq(tip, AE) ? `That is where $${B}$ ends. Put the start of $${B}$ at the tip of $${A}$.` : eq(at, S0) ? `Now they both begin at the same place. Put $${B}$ at the other end of $${A}$.` : `The start of $${B}$ should touch the tip of $${A}$.`
    },
    then: S => {
      settle(S, { id: "b", tex: B, side: -1 })
      speak(S, `Go along $${A}$, and then along $${B}$.`)
      later(S, 2.6, S2 => { also(S2, { arrows: [sum()] }); speak(S2, `The white arrow goes straight there. We call it $${A}+${B}$.`) })
    }, wait: 8600,
  }),
  askVec("a-num", `Now add the numbers. What is $${A}+${B}$?`, typing(F({ arrows: [aRoad(), lo("b", AE, VB, B, -1, { col: PINK }), sum()] })), {
    v: [5, 4], lead: [colN("a", 4, 1, BLUE), op("lp", "+"), colN("b", 1, 3, PINK), op("le", "=")], miss: "Add the two top numbers. Then add the two bottom numbers.",
    slips: [{ v: [4, 3], say: "You multiplied. Add the top numbers, and then add the bottom numbers." }, { v: [5, 3], say: "The top number is right. Now add the bottom numbers, $1$ and $3$." }],
    walk: [{ say: "Add the two top numbers.", show: S => { S.eqLit = ["ax", "bx"] } }, { say: "Then add the two bottom numbers.", show: S => { S.eqLit = ["ay", "by"] } }],
    then: S => { S.eqLit = []; also(S, { arrows: [{ ...aRoad(), op: 0.25 }, lo("b", AE, VB, B, -1, { col: PINK, op: 0.25 }), ...arms("w", S0, [5, 4], 0.5)] }); later(S, 2.4, S2 => speak(S2, "$5$ across and $4$ up. That is the white arrow.")) }, wait: 6800,
  }),
  pickBeat("a-guess", `What if you go along $${B}$ first, and then along $${A}$? Will you end in the same place?`, beside(F({ arrows: [aRoad(), lo("b", AE, VB, B, -1, { col: PINK }), sum()] })), { options: ["Yes", "No"], answer: 0, guess: true, after: 2600 }),
  hand("a-swap", `Try it. Drag $${A}$ so that it begins where this $${B}$ ends.`, on(F({
    arrows: [{ ...aRoad(), op: 0.4 }, lo("b", AE, VB, B, -1, { col: PINK, op: 0.4 }), { ...sum(), op: 0.4 }, lo("b2", S0, VB, B, 1, { col: PINK, at: 0.4 })], tool: { k: "slide", arrow: true, name: A, side: 1, col: BLUE, pts: [[1, -3], [5, -2]], want: [BE[0] - 1, BE[1] + 3], at: 1.4 },
  })), {
    check: (_S, m) => (m.k === "slide" ? (m.v[0] === BE[0] - 1 && m.v[1] === BE[1] + 3 ? true : `The start of $${A}$ should touch the tip of the $${B}$ on the left.`) : null),
    then: S => { settle(S, { id: "a2", tex: A, col: BLUE, side: 1 }); also(S, { arrows: [sum()] }); speak(S, `You end in the same place. So $${B}+${A}$ is the same as $${A}+${B}$.`) }, wait: 5800,
  }),
]

// ── 4. taking away ───────────────────────────────────────────────────────

const T0: Vec = [-4, 0], TE = plusV(T0, VA), N0: Vec = [3, -1], NB: Vec = [-1, -3], DIFF: Vec = [3, -2]
const aTop = () => lo("a", T0, VA, A, 1), diff = (at = 0) => lo("dif", T0, DIFF, `${A}-${B}`, -1, { col: CHALK, at, dur: 1.5 })
const TAKE: Beat[] = [
  hand("t-turn", `Now let's find $${A}-${B}$. First turn $${B}$ round. Pull its tip to the other side.`, on(F({ arrows: [aTop()], tool: { k: "grow", arrow: true, name: B, side: -1, col: PINK, pts: [N0, plusV(N0, VB)], lo: -1, hi: 1, snap: 1, want: -1, at: 0.6 } })), {
    check: (_S, m) => (m.k === "grow" && m.f < 0 ? true : "It still points up. Pull the tip down past the start of the arrow."),
    then: S => speak(S, `Now it is $-${B}$. Taking away $${B}$ is the same as adding $-${B}$.`), wait: 5200,
    walk: [{ say: "Drag the tip along the arrow towards its start. Then keep going." }],
  }),
  hand("t-join", `So drag $-${B}$ until it begins where $${A}$ ends.`, on(F({ arrows: [aTop()], tool: { k: "slide", arrow: true, name: `-${B}`, side: 1, col: PINK, pts: [N0, plusV(N0, NB)], want: [TE[0] - N0[0], TE[1] - N0[1]], at: 0 } })), {
    check: (_S, m) => (m.k === "slide" ? (m.v[0] === TE[0] - N0[0] && m.v[1] === TE[1] - N0[1] ? true : `The start of $-${B}$ should touch the tip of $${A}$.`) : null),
    then: S => { settle(S, { id: "nb", tex: `-${B}`, side: 1 }); later(S, 1.4, S2 => { also(S2, { arrows: [diff()] }); speak(S2, `The white arrow goes straight there. It is $${A}-${B}$.`) }) }, wait: 6800,
  }),
  askVec("t-num", `Now with the numbers. What is $${A}-${B}$?`, typing(F({ arrows: [aTop(), lo("nb", TE, NB, `-${B}`, 1, { col: PINK }), diff()] })), {
    v: DIFF, lead: [colN("a", 4, 1, BLUE), op("lp", "-"), colN("b", 1, 3, PINK), op("le", "=")], miss: "Take the top numbers away. Then take the bottom numbers away.",
    slips: [{ v: [3, 2], say: "The top number is right. For the bottom one, $1 - 3$ is less than $0$." }, { v: [5, 4], say: `That is $${A}+${B}$. This time, take away.` }, { v: [-3, 2], say: `That is $${B}-${A}$. Begin with the numbers of $${A}$.` }],
    walk: [{ say: "Take away the top numbers.", show: S => { S.eqLit = ["ax", "bx"] } }, { say: "Then take away the bottom numbers.", show: S => { S.eqLit = ["ay", "by"] } }],
    then: S => { S.eqLit = []; also(S, { arrows: [{ ...aTop(), op: 0.25 }, lo("nb", TE, NB, `-${B}`, 1, { col: PINK, op: 0.25 }), ...arms("w", T0, DIFF, 0.5)] }); later(S, 2.4, S2 => speak(S2, "$3$ right and $2$ down. That is the white arrow.")) }, wait: 6800,
  }),
  askVec("t-mix", `Here are two new vectors. What is $2${P}+${Q}$?`, typing(F({ arrows: [vec("p", [-5, 3], [1, -2], P), vec("q", [-1, 1], [3, 1], Q, { col: PINK, at: 0.7 })] })), {
    v: [5, -3], lead: [t("l2", "2"), colN("p", 1, -2, BLUE), op("lp", "+"), colN("q", 3, 1, PINK), op("le", "=")], miss: `Work out $2${P}$ first. Then add $${Q}$ to it.`,
    slips: [{ v: [4, -1], say: `That is $${P}+${Q}$. Multiply $${P}$ by $2$ first.` }, { v: [8, -2], say: `Only $${P}$ is multiplied by $2$. Leave $${Q}$ as it is.` }, { v: [5, -5], say: "The top number is right. For the bottom one, $-4 + 1$." }],
    walk: [{ say: `First do $2${P}$. Multiply both of its numbers by $2$.`, show: S => { S.eqLit = ["px", "py"] } }, { say: `Then add $${Q}$ to that.`, show: S => { S.eqLit = ["qx", "qy"] } }],
    then: S => { S.eqLit = []; moves(S, { arrows: [vec("p2", [-3, 2], [2, -4], `2${P}`, { side: -1 }), vec("q2", [-1, -2], [3, 1], Q, { col: PINK, at: 0.9, side: -1 }), vec("r", [-3, 2], [5, -3], `2${P}+${Q}`, { col: CHALK, at: 2.2, dur: 1.4, side: 1 })] }); later(S, 3.4, S2 => speak(S2, `Go along $2${P}$, then along $${Q}$. That is $5$ right and $3$ down.`)) }, wait: 8200,
  }),
]

// ── 5. how long it is ────────────────────────────────────────────────────

const L0: Vec = [-2, -2], LV: Vec = [4, 3], C5 = grid(-6, 6, -5, 5)
const corner = (p: Vec, sx: number, sy: number): NonNullable<MovesSpec["shapes"]>[number] => ({ id: "sq", pts: [[p[0] + sx * 0.4, p[1]], [p[0] + sx * 0.4, p[1] + sy * 0.4], [p[0], p[1] + sy * 0.4]], open: true, col: CHALK, dur: 0.6, at: 2.4 })
const long = (): MovesSpec => ({ arrows: [vec("a", L0, LV, A, { col: CHALK }), ...arms("w", L0, LV, 1)], shapes: [corner([2, -2], -1, 1)] })
const len = (v: Vec) => Math.hypot(v[0], v[1]), mag = (s: string) => `\\left|${s}\\right|`
const RING: Vec[] = [[5, 0], [4, 3], [3, 4], [0, 5], [-3, 4], [-4, 3], [-5, 0], [-4, -3], [-3, -4], [0, -5], [3, -4], [4, -3]]
const LONG: Beat[] = [
  watch("l-tri", `How long is $${A}$? Look at its run and its rise.`, S => {
    on(F(long()))(S)
    later(S, 4.4, S2 => speak(S2, "They make a right-angled triangle, and the arrow is its longest side. So use Pythagoras."))
  }, 9.4),
  ask("l-sq", "Square the two numbers and add them.", typing(F(long())), {
    lead: "4^2 + 3^2", answer: 25, calc: true, slips: [{ v: "7", say: "That is $4 + 3$. Square each number before you add." }, { v: "14", say: "$4^2$ means $4 \\times 4$, not $4 \\times 2$." }, { v: "49", say: "Square each number first. Then add them." }],
    walk: [{ say: "$4^2$ is $4 \\times 4$, and $3^2$ is $3 \\times 3$. Add the two answers." }], wait: 2600,
  }),
  ask("l-root", "Now take the square root. That is how long the arrow is.", typing(F(long())), {
    lead: "\\sqrt{25}", answer: 5, sq: true, calc: true, slips: [{ v: "12.5", say: "That is half of $25$. What number times itself makes $25$?" }, { v: "25", say: "Take the square root. What number times itself makes $25$?" }],
    walk: [{ say: "What number times itself makes $25$?" }], then: S => speak(S, `$${A}$ is $5$ squares long.`), wait: 3800,
  }),
  watch("l-name", "The length of a vector is called its *magnitude*.", S => {
    let on2 = false
    withEq(beside(F(long())), () => row([atom("mg", on2 ? mag(A) : "\\text{magnitude of }" + A, { pulse: on2 }), op("me", "="), t("m5", "5")]))(S)
    look(S, ["eq"])
    later(S, 3.8, S2 => { on2 = true; speak(S2, `In the exam you will see it written with two straight lines. $${mag(A)}$ is the magnitude of $${A}$.`) })
  }, 9),
  ask("l-neg", `Find $${mag(B)}$. Give your answer to $3$ significant figures.`, typing(F({ arrows: [vec("b", [3, -1], [-5, 2], B, { col: CHALK }), ...arms("w", [3, -1], [-5, 2], 0.9)] })), {
    lead: mag(B), above: () => row([t("lb", B), op("be", "="), vecNode("bv", -5, 2)]), answer: Math.sqrt(29), typed: "√29", dec: true, calc: true, sq: true, pow: true, dp: 2, accept: v => Math.abs(v - Math.sqrt(29)) < 0.0055,
    slips: [{ v: "29", say: "That is $(-5)^2 + 2^2$. Now take its square root." }, { v: "4.58", say: "$(-5)^2$ is $+25$. A square is never negative." }, { v: "5.4", say: "That is only $2$ significant figures. Give one more." }, { v: "7", say: "That is $5 + 2$. Square each number before you add." }, { v: "3", say: "Square each number first. Then add them and take the square root." }],
    other: "Square $-5$ and $2$, add them, and then take the square root.", walk: [{ say: "Square both numbers and add them. $(-5)^2$ is $25$." }, { say: "Then take the square root." }], wait: 3200,
  }),
  tapSpots("l-ring", "This arrow is $5$ long. Tap $3$ other places where its tip could be, so it is still $5$ long.", on(C5({ arrows: [vec("a", [0, 0], [4, 3], undefined, { col: CHALK })] }, { pts: [dot("o", 0, 0, { at: -9 })] })), {
    spots: RING.filter(p => !(p[0] === 4 && p[1] === 3)), need: 3, dot: PINK, rest: 1.4,
    why: (_S, p) => { const l = len(p); return l < 0.1 ? "That is where the arrow begins." : p[0] === 4 && p[1] === 3 ? "It is there already. Find another place." : `That arrow would be $${Number.isInteger(l) ? l : l.toFixed(2)}$ long.` },
    each: (S, i) => { const p = RING.filter(q => !(q[0] === 4 && q[1] === 3))[i]; also(S, { arrows: [vec(`r${i}`, [0, 0], p, undefined, { col: PINK, dur: 0.7 })] }) },
    then: S => { also(S, { arcs: [{ id: "ring", c: [0, 0], from: [4, 3], deg: 360, col: YELLOW, dur: 2.6 }] }); later(S, 2.8, S2 => speak(S2, "All of them end on a circle. The magnitude says how long an arrow is, not which way it points.")) }, wait: 9200,
    walk: [{ say: "Count from the dot. $4$ one way and $3$ the other way always makes $5$." }, { say: "Or go $5$ squares in a straight line." }],
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

const G8 = grid(0, 8, 0, 8), G12 = grid(0, 12, 0, 12), GF = grid(-8, 5, -7, 2), GR = field(-3, 12, -4, 8)
const X1 = `16 $${P} = ${pm(2, 3)}$ $\\quad ${Q} = ${pm(-3, 2)}$`, X1_A = `(a) On the unit grid below, draw and label vector $${P}$.`, X1_B = `(b) On the unit grid below, draw and label vector $2${Q}$.`, X1_C = `(c) On the unit grid below, draw and label vector $${P} - ${Q}$.`
const f = bold("f"), g = bold("g")
const X2 = `10 (a) $${f} = ${pm(4, -3)}$ $\\quad ${g} = ${pm(1, -5)}$`, X2_I = `(i) Find $${g} - 2${f}$.`, X2_II = `(ii) Petra writes $${mag(f)} > ${mag(g)}$.\nShow that Petra is wrong.`
const X3 = `21 $${P} = ${pm(3, 4)}$ $\\quad ${Q} = ${pm(-4, 3)}$`, X3_A = `(a) Write $3${P} - ${Q}$ as a column vector.`, X3_B = `(b) $R$ is the point $(11, -2)$ and $O$ is the point $(0, 0)$.\nThe vector $${ends("OR")}$ can be written in the form $${P} + n${Q}$, where $n$ is an integer.\nFind the value of $n$.`
const X4 = `19 Vectors $${P}$ and $${Q}$ are shown on the grid.\nOn the grid, draw the vector`, X4_A = `(a) $3${P}$,`, X4_B = `(b) $${Q} - ${P}$.`
const X5 = `8 (a) $H$ is the point $(-7, 4)$ and $${ends("HJ")} = ${pm(10, -6)}$.\n(i) Calculate the magnitude of $${ends("HJ")}$.`
const x4 = (o: Shape = []): MovesSpec => ({ arrows: [vec("p", [2, 9], [2, 1], P, { side: 1 }), vec("q", [7, 11], [1, -3], Q, { col: PINK, side: 1, at: 0.5 }), ...(o ?? [])] })
const X3P: Vec = [3, 4]
const EXAM: Beat[] = [
  // s22_11 Q16
  ...inQuestion(`${X1}\n${X1_A}`, [
    qIntro("x1-intro", on(G8({})), { say: "Here is a question from a past paper. We'll do it together.", after: 7 }),
    drawVec("x1-p", `First draw $${P}$. Drag from where it begins to where it ends.`, tool => on(G8({ tool })), {
      v: [2, 3], name: P, col: BLUE, hint: `$${P}$ is $2$ across and $3$ up.`, walk: [{ say: `Look at $${P}$ in the question. Go $2$ right and $3$ up.` }], then: S => speak(S, "Yes. $2$ right and $3$ up. It can begin anywhere on the grid."), wait: 4200,
    }),
    askVec("x1-2q", `Now part (b). First work out $2${Q}$.`, typing(G8({})), {
      v: [-6, 4], lead: [t("l2", "2"), colN("q", -3, 2, PINK), op("le", "=")], miss: "Multiply each number by $2$.", slips: [{ v: [-6, 2], say: "The top number is right. Multiply the bottom number by $2$ as well." }, { v: [6, 4], say: "$2 \\times -3$ is negative." }, { v: [-1, 4], say: "You added $2$ to the top number. Multiply it by $2$." }],
      walk: [{ say: "Multiply both numbers by $2$." }], wait: 2800,
    }),
    drawVec("x1-b", `Now draw $2${Q}$.`, tool => withEq(beside(G8({ tool })), () => row([t("l2", `2${Q}`), op("le", "="), vecNode("qv", -6, 4)])), {
      v: [-6, 4], name: `2${Q}`, hint: "It is $6$ to the left and $4$ up.", slips: [{ v: [-3, 2], say: `That is $${Q}$. $2${Q}$ is twice as long.` }], walk: [{ say: "Begin near the right side of the grid. Go $6$ left and $4$ up." }], wait: 3200,
    }),
    askVec("x1-pq", `Now part (c). First work out $${P} - ${Q}$.`, typing(G8({})), {
      v: [5, 1], lead: [colN("p", 2, 3, BLUE), op("lm", "-"), colN("q", -3, 2, PINK), op("le", "=")], miss: "Take the top numbers away. Then take the bottom numbers away.",
      slips: [{ v: [-1, 1], say: "The bottom number is right. For the top one, $2 - (-3)$ is $2 + 3$." }, { v: [-1, 5], say: `That is $${P}+${Q}$. This time, take away.` }, { v: [-5, -1], say: `That is $${Q}-${P}$. Begin with the numbers of $${P}$.` }],
      walk: [{ say: "Take away the top numbers. $2 - (-3)$ is $2 + 3$.", show: S => { S.eqLit = ["px", "qx"] } }, { say: "Then take away the bottom numbers.", show: S => { S.eqLit = ["py", "qy"] } }], then: S => { S.eqLit = [] }, wait: 2800,
    }),
    drawVec("x1-c", `Now draw $${P} - ${Q}$.`, tool => withEq(beside(G8({ tool })), () => row([t("lp", `${P}-${Q}`), op("le", "="), vecNode("pv", 5, 1)])), {
      v: [5, 1], name: `${P}-${Q}`, col: CHALK, hint: "It is $5$ to the right and $1$ up.", walk: [{ say: "Begin near the left side of the grid. Go $5$ right and $1$ up." }], wait: 3200,
    }),
  ], { parts: Object.fromEntries([["x1-2q", X1_B], ["x1-b", X1_B], ["x1-pq", X1_C], ["x1-c", X1_C]].map(([k, q]) => [k, `${X1}\n${q}`])) }),
  // s19_22 Q10(a)
  ...inQuestion(`${X2}\n${X2_I}`, [
    qIntro("x2-intro", on(GF({ arrows: [vec("g", [0, 0], [1, -5], g, { at: 0.3 }), vec("f", [-7, 1], [4, -3], f, { col: PINK, at: 0.9 })] })), { say: "We'll do this one together too.", after: 6 }),
    askVec("x2-2f", `First work out $2${f}$.`, typing(GF({ arrows: [vec("g", [0, 0], [1, -5], g), vec("f", [-7, 1], [4, -3], f, { col: PINK })] })), {
      v: [8, -6], lead: [t("l2", "2"), colN("f", 4, -3, PINK), op("le", "=")], miss: "Multiply each number by $2$.", walk: [{ say: "Multiply both numbers by $2$." }], wait: 2800,
    }),
    askVec("x2-i", `Now take that away from $${g}$.`, typing(GF({ arrows: [vec("g", [0, 0], [1, -5], g), vec("f", [-7, 1], [4, -3], f, { col: PINK })] })), {
      v: [-7, 1], lead: [colN("g", 1, -5, BLUE), op("lm", "-"), colN("f", 8, -6, PINK), op("le", "=")], miss: `Begin with the numbers of $${g}$. Take away $8$ on the top and $-6$ on the bottom.`,
      slips: [{ v: [-7, -11], say: "The top number is right. For the bottom one, $-5 - (-6)$ is $-5 + 6$." }, { v: [7, -1], say: `That is $2${f} - ${g}$. Begin with the numbers of $${g}$.` }, { v: [9, -11], say: `That is $${g} + 2${f}$. This time, take away.` }],
      walk: [{ say: "Take away the top numbers, $1 - 8$.", show: S => { S.eqLit = ["gx", "fx"] } }, { say: "Now the bottom numbers. $-5 - (-6)$ is $-5 + 6$.", show: S => { S.eqLit = ["gy", "fy"] } }],
      then: S => { S.eqLit = []; moves(S, { arrows: [vec("g", [0, 0], [1, -5], g, { side: 1 }), vec("n2", [1, -5], [-8, 6], `-2${f}`, { col: PINK, at: 0.6, dur: 1.4, side: 1 }), vec("r", [0, 0], [-7, 1], `${g}-2${f}`, { col: CHALK, at: 2.2, dur: 1.3, side: -1 })] }); later(S, 3.4, S2 => speak(S2, `Go along $${g}$, then back along $2${f}$. That is $7$ left and $1$ up.`)) }, wait: 7600,
    }),
    ask("x2-f", `Now part (ii). What is the magnitude of $${f}$?`, typing(GF({ arrows: [vec("f", [-7, 1], [4, -3], f, { col: PINK }), ...arms("w", [-7, 1], [4, -3], 0.4)] })), {
      form: (_S, box) => row([atom("mf", `${mag(f)}=\\sqrt{4^2+(-3)^2}`), op("eq", "="), box]), answer: 5, calc: true, sq: true, pow: true,
      slips: [{ v: "25", say: "That is $4^2 + (-3)^2$. Now take its square root." }, { v: "7", say: "That is $4 + 3$. Square each number before you add." }, { v: "2.65", say: "$(-3)^2$ is $+9$. A square is never negative." }], walk: [{ say: "$4^2$ is $16$, and $(-3)^2$ is $9$. Add them and take the square root." }], wait: 2800,
    }),
    ask("x2-g", `And what is the magnitude of $${g}$?`, typing(GF({ arrows: [vec("g", [0, 0], [1, -5], g), ...arms("w", [0, 0], [1, -5], 0.4)] })), {
      form: (_S, box) => row([atom("mg", `${mag(g)}=\\sqrt{1^2+(-5)^2}`), op("eq", "="), box]), answer: Math.sqrt(26), typed: "√26", dec: true, calc: true, sq: true, pow: true, dp: 2, accept: v => Math.abs(v - Math.sqrt(26)) < 0.0055 || Math.abs(v - 5.1) < 1e-9,
      slips: [{ v: "26", say: "That is $1^2 + (-5)^2$. Now take its square root." }, { v: "6", say: "That is $1 + 5$. Square each number before you add." }, { v: "4.9", say: "$(-5)^2$ is $+25$. A square is never negative." }], walk: [{ say: "$1^2$ is $1$, and $(-5)^2$ is $25$. Add them and take the square root." }], wait: 2800,
    }),
    pickBeat("x2-ii", "So which one is longer?", withEq(beside(GF({ arrows: [vec("g", [0, 0], [1, -5], g), vec("f", [-7, 1], [4, -3], f, { col: PINK, at: 0 })] })), () => stack("two", row([atom("mf", `${mag(f)}=\\sqrt{25}=5`)]), row([atom("mg", `${mag(g)}=\\sqrt{26}=5.10`)]))), {
      options: [`$${f}$`, `$${g}$`], answer: 1, notes: { 0: "Compare the two magnitudes. Which is more, $5$ or $5.10$?" }, rightNote: `Yes. $${mag(f)}$ is less than $${mag(g)}$, so Petra is wrong.`, after: 5000,
    }),
  ], { parts: Object.fromEntries(["x2-f", "x2-g", "x2-ii"].map(k => [k, `${X2}\n${X2_II}`])) }),
  // s18_11 Q21
  ...inQuestion(`${X3}\n${X3_A}`, [
    qIntro("x3-intro", on(GR({ arrows: [vec("p", [0, 0], X3P, P, { at: 0.3 }), vec("q", X3P, [-4, 3], Q, { col: PINK, at: 1 })] })), { say: "Do part (a) of this one on your own.", after: 6 }),
    ...tracked("working with column vectors", [
      askVec("x3-a", `What is $3${P} - ${Q}$?`, typing(GR({ arrows: [vec("p", [0, 0], X3P, P), vec("q", X3P, [-4, 3], Q, { col: PINK, at: 0.5 })] })), {
        v: [13, 9], lead: [t("lp", `3${P}-${Q}`), op("le", "=")], miss: `Work out $3${P}$ first. Then take away $${Q}$.`,
        slips: [{ v: [5, 15], say: `That is $3${P} + ${Q}$. This time, take away.` }, { v: [5, 9], say: "The bottom number is right. For the top one, $9 - (-4)$ is $9 + 4$." }, { v: [7, 1], say: `That is $${P} - ${Q}$. Multiply $${P}$ by $3$ first.` }, { v: [21, 3], say: `Only $${P}$ is multiplied by $3$. Leave $${Q}$ as it is.` }],
        walk: [{ say: `Work out $3${P}$ first. Multiply both numbers by $3$.` }, { say: `Then take away $${Q}$. Be careful, $9 - (-4)$ is $9 + 4$.` }], wait: 3200,
      }),
    ]),
    hand("x3-b", `We'll do part (b) together. Go along $${P}$. Now stretch $${Q}$ until its tip reaches $R$.`, on(GR({ arrows: [vec("p", [0, 0], X3P, P)], tool: { k: "grow", arrow: true, name: Q, col: PINK, side: "up", pts: [X3P, plusV(X3P, [-4, 3])], lo: -3, hi: 2, snap: 1, want: -2, at: 0.6 } }, { pts: [dot("R", 11, -2, { tex: "R", side: "e" }), dot("O", 0, 0, { tex: "O", side: "sw", at: -9 })] })), {
      check: (_S, m) => (m.k === "grow" && m.f === -2 ? true : m.k === "grow" && m.f > 0 ? "That goes away from $R$. Pull the tip the other way." : m.k === "grow" && m.f === -1 ? "It is on the way to $R$. Pull it further." : "That is too far. $R$ is the point at $(11, -2)$."),
      then: S => { also(S, { arrows: [vec("or", [0, 0], [11, -2], ends("OR"), { col: CHALK, at: 0.6, dur: 1.4, side: -1 })] }); speak(S, `Along $${P}$ and then $-2${Q}$ gets you to $R$. So $n$ is $-2$.`) }, wait: 6000,
      walk: [{ say: "$R$ is on the other side. Pull the tip back past the start of the arrow." }],
    }),
    ask("x3-n", "On paper you can use the top numbers. What is $n$?", typing(GR({ arrows: [vec("p", [0, 0], X3P, P), vec("q2", X3P, [8, -6], `-2${Q}`, { col: PINK, side: 1 }), vec("or", [0, 0], [11, -2], ends("OR"), { col: CHALK, side: -1 })] }, { pts: [dot("R", 11, -2, { tex: "R", side: "e", at: -9 }), dot("O", 0, 0, { tex: "O", side: "sw", at: -9 })] })), {
      above: () => row([atom("tn", "3 - 4n = 11")]), lead: "n", answer: -2, neg: true, calc: true, slips: [{ v: "2", say: "$3 - 4 \\times 2$ is $-5$. We want $11$." }, { v: "−3.5", say: "Move the $3$ across first. $-4n = 11 - 3$." }],
      other: "Move the $3$ across first. Then divide by $-4$.", walk: [{ say: `$${P}$ has $3$ on the top and $${Q}$ has $-4$. $R$ is $11$ across, so $3 - 4n = 11$.` }, { say: "Move the $3$ across, so $-4n = 8$." }], then: S => speak(S, "The top numbers give $n = -2$ as well."), wait: 4600,
    }),
  ], { parts: { "x3-b": `${X3}\n${X3_B}`, "x3-n": `${X3}\n${X3_B}` }, shorts: { "x3-b": X3_B, "x3-n": X3_B } }),
  // s20_12 Q19
  ...inQuestion(`${X4}\n${X4_A}\n${X4_B}`, [
    qIntro("x4-intro", on(G12(x4())), { say: "Do this one on your own.", after: 6 }),
    ...tracked("drawing vectors", [
      drawVec("x4-a", `Part (a). Draw $3${P}$.`, tool => on(G12({ ...x4(), tool })), {
        v: [6, 3], name: `3${P}`, col: BLUE, hint: `$${P}$ goes $2$ right and $1$ up. How far does $3${P}$ go?`, slips: [{ v: [2, 1], say: `That is $${P}$. $3${P}$ is three times as long.` }, { v: [4, 2], say: `That is $2${P}$. Make it longer.` }, { v: [6, 1], say: "It goes far enough across. Multiply how far it goes up by $3$ as well." }],
        walk: [{ say: `Read $${P}$ from the grid first. It goes $2$ right and $1$ up.` }, { say: "Multiply both by $3$." }], wait: 3200,
      }),
      drawVec("x4-b", `Part (b). Draw $${Q} - ${P}$.`, tool => on(G12({ ...x4(), tool })), {
        v: [-1, -4], name: `${Q}-${P}`, col: CHALK, side: -1, hint: `$${Q}$ goes $1$ right and $3$ down. $${P}$ goes $2$ right and $1$ up. Take those away.`,
        slips: [{ v: [3, -2], say: `That is $${Q} + ${P}$. This time, take $${P}$ away.` }, { v: [1, 4], say: `That is $${P} - ${Q}$. Begin with $${Q}$.` }, { v: [-1, -2], say: "Across is right. For down, $-3 - 1$ is $-4$." }],
        walk: [{ say: `Read $${Q}$ from the grid. It goes $1$ right and $3$ down.` }, { say: `$${P}$ goes $2$ right and $1$ up. Take those numbers away.` }],
        then: S => { const [a] = landed(S); later(S, 1, S2 => also(S2, { arrows: [vec("s1", a, [1, -3], Q, { col: PINK, side: 1 }), vec("s2", plusV(a, [1, -3]), [-2, -1], `-${P}`, { col: BLUE, at: 1.1, side: -1 })] })); speak(S, `Yes. It goes along $${Q}$, and then back along $${P}$.`) }, wait: 5600,
      }),
    ]),
  ], { shorts: { "x4-a": `On the grid, draw the vector\n${X4_A}`, "x4-b": `On the grid, draw the vector\n${X4_B}` } }),
  // w20_22 Q8(a)(i)
  ...inQuestion(X5, [
    qIntro("x5-intro", on(grid(-8, 4, -3, 5)({ arrows: [vec("h", [-7, 4], [10, -6], undefined, { at: 0.4 })] }, { pts: [dot("H", -7, 4, { tex: "H", side: "nw" }), dot("J", 3, -2, { tex: "J", side: "se", at: 0.9 })] })), { say: "Last one. Do it on your own.", after: 5 }),
    ...tracked("the magnitude of a vector", [
      ask("x5-a", `What is the magnitude of $${ends("HJ")}$? Three significant figures is fine.`, typing(grid(-8, 4, -3, 5)({ arrows: [vec("h", [-7, 4], [10, -6])] }, { pts: [dot("H", -7, 4, { tex: "H", side: "nw", at: -9 }), dot("J", 3, -2, { tex: "J", side: "se", at: -9 })] })), {
        lead: mag(ends("HJ")), answer: Math.sqrt(136), typed: "√136", dec: true, calc: true, sq: true, pow: true, dp: 1, accept: v => Math.abs(v - Math.sqrt(136)) < 0.055 && Math.abs(v - 12) > 0.2,
        slips: [{ v: "136", say: "That is $10^2 + (-6)^2$. Now take its square root." }, { v: "8", say: "$(-6)^2$ is $+36$. A square is never negative." }, { v: "16", say: "That is $10 + 6$. Square each number before you add." }, { v: "12", say: "Don't round that much. Give it to $3$ significant figures." }, { v: "4", say: "Square each number first. Then add them and take the square root." }],
        other: "Square $10$ and $-6$, add them, and then take the square root.", walk: [{ say: "The run is $10$ and the rise is $-6$.", show: S => also(S, { arrows: arms("w", [-7, 4], [10, -6]) }) }, { say: "Square both, add them, and take the square root." }], wait: 3200,
      }),
    ]),
  ]),
]

// ── the check ────────────────────────────────────────────────────────────

const work = (id: string, text: string, v: Vec, slips: { v: Vec; say: string }[], first: string, arrows: Shape): Beat => askVec(id, text, typing(F({ arrows })), { v, slips, miss: first, walk: [{ say: first }], wait: 2800 })
const magOf = (id: string, text: string, name: string, v: Vec, from: Vec): Beat => {
  const s = v[0] ** 2 + v[1] ** 2, l = Math.sqrt(s), bad = Math.sqrt(Math.abs(Math.max(Math.abs(v[0]), Math.abs(v[1])) ** 2 - Math.min(Math.abs(v[0]), Math.abs(v[1])) ** 2))
  return ask(id, text, typing(F({ arrows: [vec("m", from, v, name)] })), {
    lead: mag(name), answer: l, typed: `√${s}`, dec: true, calc: true, sq: true, pow: true, dp: 2, accept: q => Math.abs(q - l) < 0.0055,
    slips: [{ v: String(s), say: "Now take the square root of that." }, { v: bad.toFixed(2), say: "The square of a negative number is positive. Add the two squares." }, { v: String(Math.abs(v[0]) + Math.abs(v[1])), say: "Square each number before you add." }, { v: l.toFixed(1), say: "Give it to $3$ significant figures." }],
    other: "Square both numbers, add them, and then take the square root.", walk: [{ say: "Square both numbers and add them." }, { say: "Then take the square root." }], wait: 2600,
  })
}
const CHECK = checkUp("c", [
  pictured("working with column vectors", [`$${P} = ${pm(3, 1)}$ $\\quad ${Q} = ${pm(1, -2)}$`, work("c1", `Work out $2${P} - ${Q}$.`, [5, 4], [{ v: [5, 0], say: "The top number is right. For the bottom one, $2 - (-2)$ is $2 + 2$." }, { v: [7, 0], say: `That is $2${P} + ${Q}$. This time, take away.` }, { v: [2, 3], say: `That is $${P} - ${Q}$. Multiply $${P}$ by $2$ first.` }], `Work out $2${P}$ first. Then take away $${Q}$.`, [vec("p", [-4, 0], [3, 1], P), vec("q", [1, 2], [1, -2], Q, { col: PINK })])],
    [`$${P} = ${pm(-1, 2)}$ $\\quad ${Q} = ${pm(2, 3)}$`, work("c1-like", `One more. Work out $3${P} - ${Q}$.`, [-5, 3], [{ v: [-1, 3], say: "The bottom number is right. For the top one, $-3 - 2$ is $-5$." }, { v: [-1, 9], say: `That is $3${P} + ${Q}$. This time, take away.` }, { v: [-3, -1], say: `That is $${P} - ${Q}$. Multiply $${P}$ by $3$ first.` }], `Work out $3${P}$ first. Then take away $${Q}$.`, [vec("p", [-2, 0], [-1, 2], P), vec("q", [1, -1], [2, 3], Q, { col: PINK })])]),
  pictured("drawing vectors", [`$${A} = ${pm(-2, 1)}$`, drawVec("c2", `Draw $-2${A}$ on the grid.`, tool => on(F({ tool })), { v: [4, -2], name: `-2${A}`, hint: "Multiply both numbers by $-2$.", slips: [{ v: [-4, 2], say: `That is $2${A}$. The minus sign turns it round.` }, { v: [2, -1], say: `That is $-${A}$. Make it twice as long.` }], walk: [{ say: "Multiply both numbers by $-2$ first." }], wait: 2800 })],
    [`$${A} = ${pm(1, -1)}$`, drawVec("c2-like", `One more. Draw $-3${A}$ on the grid.`, tool => on(F({ tool })), { v: [-3, 3], name: `-3${A}`, hint: "Multiply both numbers by $-3$.", slips: [{ v: [3, -3], say: `That is $3${A}$. The minus sign turns it round.` }, { v: [-1, 1], say: `That is $-${A}$. Make it three times as long.` }], walk: [{ say: "Multiply both numbers by $-3$ first." }], wait: 2800 })]),
  pictured("the magnitude of a vector", [`$${ends("AB")} = ${pm(-6, 4)}$`, magOf("c3", `Find $${mag(ends("AB"))}$ to $3$ significant figures.`, ends("AB"), [-6, 4], [3, -2])],
    [`$${ends("CD")} = ${pm(5, -4)}$`, magOf("c3-like", `One more. Find $${mag(ends("CD"))}$ to $3$ significant figures.`, ends("CD"), [5, -4], [-3, 2])]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a vector says how far across and how far up or down.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "An arrow is the same vector wherever you draw it.",
          `$3${A}$ is $3$ times as long. $-${A}$ points the opposite way.`,
          `For $${A}+${B}$, begin $${B}$ where $${A}$ ends. For $${A}-${B}$, turn $${B}$ round first.`,
          "With numbers, do the top ones and the bottom ones separately.",
          `The magnitude $${mag(A)}$ is the length. Square both numbers, add, and take the square root.`,
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...WHAT, ...TIMES, ...ADD, ...TAKE, ...LONG, ...EXAM, ...CHECK, ...END]
const PARTS: [string, string][] = [
  ["v-tip", "What a vector is"],
  ["k-long", "A number times a vector"],
  ["a-join", "Adding vectors"],
  ["t-turn", "Taking a vector away"],
  ["l-tri", "How long it is"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
