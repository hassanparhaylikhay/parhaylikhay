/**
 * Slanted mirror lines (7.1, the third lesson of Unit 7): reflections in
 * y = x and y = −x, on the coordinate plane with tracing paper that folds.
 *
 * The student finds each line first, by tapping points where x and y match (or
 * are opposites). The paper folds over it as before, and the corners go
 * straight across it along the diagonals of the squares. Then they drag a point
 * about and see what its image's numbers do: they swap places (and in y = −x
 * the signs change too), which is the quick way in the exam.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * w14_21 Q9(b) → (0,4), (2,4), (2,6); s24_22 Q5(a) → reflection in y = −x;
 * w20_11 Q20(b) → (−2,−1), (−3,−1), (−3,−3); s17_12 Q15(a) → reflection in
 * y = −x; s11_21 Q6(a)(ii)(a) → (−1, −2).
 *
 * Colours: the shape we start from is blue, its image is pink, what is in the
 * hand is yellow. In a pair of coordinates x is blue and y is pink, and each
 * number keeps its colour when it swaps.
 */

import { applyParts } from "../chapter"
import type { Vec } from "../geometry"
import { type Scene, BLUE, CHALK, PINK, YELLOW, resetBeat } from "./scene"
import { type Beat, ask, dragPt, inQuestion, look, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { X, Y, askCoord, dot, grab, lattice, nm } from "./coord-kit"
import { type MovesSpec, also, beside, drop, field, goes, hand, later, leave, moves, on, pickShape, plot, speak, tapSpots, typing } from "./moves-kit"
import type { Line2, MShape } from "./moves"
import { ANTI, DIAG, describe } from "./describe"
import { flip, foldChecks, img, pair, tie } from "./mirror-kit"

const F = field(-6, 6, -5, 5)
const at = (p: Vec) => `(${nm(p[0])}, ${nm(p[1])})`

/** Straight across the squares to a slanted line and on (what students do in place of going square to it), or straight up and down. */
const across = (m: Line2, A: Vec[]): Vec[] => A.map(([x, y]) => (m === DIAG ? [2 * y - x, y] : [-2 * y - x, y]))
const upDown = (m: Line2, A: Vec[]): Vec[] => A.map(([x, y]) => (m === DIAG ? [x, 2 * x - y] : [x, -2 * x - y]))
const slantSlips = (m: Line2, A: Vec[]) => [
  { m: across(m, A), say: "You went straight across the squares. This mirror line is slanted, so go along the diagonals." },
  { m: upDown(m, A), say: "You went straight up or down. This mirror line is slanted, so go along the diagonals." },
  { m: flip(m === DIAG ? ANTI : DIAG), say: m === DIAG ? "That is a reflection in $y = -x$. The mirror line is $y = x$." : "That is a reflection in $y = x$. The mirror line is $y = -x$." },
]

// ── 1. the line y = x ────────────────────────────────────────────────────

const DIAGS: Vec[] = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map(k => [k, k])
const ANTIS: Vec[] = [-5, -4, -3, -1, 1, 3, 4, 5].map(k => [k, -k])
/** Each place that is found gets its coordinates beside it. */
const tagAt = (S: Scene, p: Vec, right: boolean) => also(S, { tags: [{ id: `tg${p[0]}`, p, tex: `(${X(nm(p[0]))}, ${Y(nm(p[1]))})`, by: right ? [2, -0.75] : [-2, -0.75] }] })
const A1: Vec[] = [[-1, 3], [-3, 3], [-3, 5]], A2: Vec[] = [[-4, 0], [-2, 0], [-2, 4]], A3: Vec[] = [[1, -3], [4, -2], [4, -4]]
const LINE: Beat[] = [
  tapSpots("l-find", "Find three points on the grid where $x$ and $y$ are the same number. Tap them.", on(F({}, { pts: [] })), {
    spots: DIAGS, need: 3, dot: YELLOW, why: (_S, p) => `At $${at(p)}$, $x$ is $${nm(p[0])}$ and $y$ is $${nm(p[1])}$. We want them to be the same.`,
    each: (S, i) => tagAt(S, DIAGS[i], true),
    then: S => { const M = S.moves!; moves(S, { shapes: M.shapes, tags: M.tags, mirror: { m: DIAG, name: "y = x", dur: 1.8, wait: 0.3 } }); speak(S, "They are all on one line. $y$ is the same as $x$ on it, so it is the line $y = x$.") }, rest: 1, wait: 6000,
  }),
  hand("l-fold", "It can be a mirror line too. Fold the paper over it.", on(F({ shapes: [{ id: "a", pts: A1, name: "A" }], mirror: { m: DIAG, name: "y = x" }, tool: { k: "fold", pts: A1, m: DIAG, want: 1, at: 1.4 } })), {
    check: (S, m) => (m.k === "flip" && S.moves!.tool!.n > 0.5 ? true : null),
    then: S => { later(S, 0.8, S2 => leave(S2, { id: "b", name: "B" }, 0.8)); speak(S, "It lands on the other side of the line, just like before.") }, wait: 5200,
  }),
  watch("l-across", "Each corner still goes straight across the mirror line, at $90^{\\circ}$ to it.", S => {
    on(F({ shapes: pair(A1, DIAG, { at: 0.2 }), mirror: { m: DIAG, name: "y = x" }, ties: [0, 1, 2].map(i => ({ ...tie(`t${i}`, A1[i], DIAG, 0.8 + i * 1.2), tex: undefined })) }))(S)
    later(S, 6, S2 => speak(S2, "Here that means along the diagonals of the squares."))
  }, 9.4),
  ask("l-count", "How many diagonals is this corner from the mirror line?", typing(F({ shapes: pair(A1, DIAG, { ring: 1, at: 0.2 }), mirror: { m: DIAG, name: "y = x" } })), {
    answer: 3, slips: [{ v: "6", say: "That is all the way from ring to ring. Count to the mirror line." }], other: "Go from the ring straight to the line, from corner to corner of the squares. Count the squares you cut.",
    walk: [{ say: "Go from the ring towards the line, corner to corner through each square. Count the squares.", show: S => also(S, { arrows: [{ id: "w0", a: A1[1], b: [0, 0], plain: true }] }) }],
    then: S => { also(S, { ties: [tie("t1", A1[1], DIAG)] }); speak(S, "$3$ diagonals to the line, and $3$ more to its image.") }, wait: 5000,
  }),
  plot("l-one", "Now you draw one. Tap where the image of the corner with the ring goes.", on(F({ shapes: [{ id: "a", pts: A2, name: "A" }], mirror: { m: DIAG, name: "y = x" } })), {
    from: A2, to: img(DIAG, A2), name: "B", guide: true, other: "Count the diagonals from the ring to the mirror line. Go the same number past it.", slips: slantSlips(DIAG, A2),
    each: (S, i) => { also(S, { ties: [tie(`t${i}`, A2[i], DIAG)] }); if (i) drop(S, `t${i - 1}`); if (i < 2) speak(S, i ? "Now tap where the last corner goes." : "Yes, $2$ diagonals on each side. Now tap where the next corner goes.") },
    then: foldChecks(A2, DIAG, "It lands on your drawing. So every corner is right.", "y = x"), wait: 6000,
  }),
  plot("l-own", "Now reflect this one in $y = x$. Tap where its three corners go.", on(F({ shapes: [{ id: "a", pts: A3, name: "A" }], mirror: { m: DIAG, name: "y = x" } })), {
    from: A3, to: img(DIAG, A3), name: "B", other: "Count the diagonals from each corner to the mirror line. Go the same number past it.", slips: slantSlips(DIAG, A3),
    walk: [{ say: "Start at this corner. Count the diagonals to the mirror line.", show: S => also(S, { arrows: [{ id: "w0", a: A3[0], b: [-1, -1], plain: true }] }) }, { say: "Go the same number of diagonals past the line, and tap there.", show: S => also(S, { arrows: [{ id: "w1", a: [-1, -1], b: [-3, 1], plain: true, col: PINK }] }) }],
    then: foldChecks(A3, DIAG, "It lands on your drawing.", "y = x"), wait: 5000,
  }),
]

// ── 2. the numbers swap ──────────────────────────────────────────────────

/** (4, 1) with the x blue and the y pink; its image's numbers keep the colour they had. */
const P2 = (p: Vec) => `(${X(nm(p[0]))},\\,${Y(nm(p[1]))})`
const Q2 = (p: Vec, m: Line2) => (m === DIAG ? `(${Y(nm(p[1]))},\\,${X(nm(p[0]))})` : `(${Y(nm(-p[1]))},\\,${X(nm(-p[0]))})`)
const sideOf = (p: Vec): "e" | "w" => (p[0] >= 0 ? "e" : "w")
/** The side of a point that looks away from its image: its numbers never lie on the line between them. */
const awayFrom = (p: Vec, q: Vec): "ne" | "nw" | "se" | "sw" => `${p[1] >= q[1] ? "n" : "s"}${p[0] >= q[0] ? "e" : "w"}` as "ne" | "nw" | "se" | "sw"
/** A point to drag about, with its image: the two pairs of numbers are written when it rests. */
const swapPlay = (id: string, text: string, m: Line2, p0: Vec, wants: Vec[], next: string, says: string): Beat => {
  let n = 0
  return dragPt(id, text, S => {
    n = 0
    const q = goes(flip(m), p0)
    on(F({ ties: [{ id: "f", a: p0, b: q, by: "p", flip: true, marks: true, tex: "", at: 0.8 }], mirror: { m, name: m === DIAG ? "y = x" : "y = -x" } }, {
      pts: [grab("p", p0[0], p0[1], lattice(-5, 5, -5, 5), { tex: P2(p0), side: awayFrom(p0, q) }), dot("q", q[0], q[1], { tex: Q2(p0, m), side: awayFrom(q, p0), col: PINK, at: 1.6 })], dragWant: { p: `${wants[0][0]},${wants[0][1]}` },
    }))(S)
  }, {
    free: true, minPlay: 4,
    live: (S, _p, x, y) => {
      const p = S.graph!.pts.find(k => k.id === "p")!, q = S.graph!.pts.find(k => k.id === "q")!, to = goes(flip(m), [x, y])
      q.x = to[0]; q.y = to[1]; p.tex = undefined; q.tex = undefined
    },
    check: (S, x, y, done) => {
      if (n < 3) S.got.delete("played")
      if (!done) return null
      const G = S.graph!, p = G.pts.find(k => k.id === "p")!, q = G.pts.find(k => k.id === "q")!
      // (a point on the mirror line is its own image: one pair of numbers is enough)
      const on1 = p.x === q.x && p.y === q.y
      p.tex = P2([x, y]); p.side = on1 ? (m === DIAG ? "se" : "ne") : awayFrom([x, y], [q.x, q.y]); q.tex = on1 ? undefined : Q2([x, y], m); q.side = awayFrom([q.x, q.y], [x, y])
      n++
      if (n < 3) { G.dragWant = { p: `${wants[n][0]},${wants[n][1]}` }; if (n === 1) speak(S, next) }
      else { S.got.add("played"); G.dragWant = undefined; if (n === 3) speak(S, says) }
      return null
    },
  })
}
/** The way to a point, across then up, and the same after the fold: up then across. */
const wayTo = (p: Vec, o: { folded?: boolean; at?: number } = {}): NonNullable<MovesSpec["arrows"]> => {
  const [x, y] = p, t = o.at ?? 0.4
  return o.folded
    ? [{ id: "fx", a: [0, 0], b: [0, x], col: BLUE, tex: String(x), side: -1, at: t, dur: 1.2 }, { id: "fy", a: [0, x], b: [y, x], col: PINK, tex: String(y), side: 1, at: t + 1.1, dur: 1 }]
    : [{ id: "ox", a: [0, 0], b: [x, 0], col: BLUE, tex: String(x), side: 1, at: t, dur: 1.2 }, { id: "oy", a: [x, 0], b: [x, y], col: PINK, tex: String(y), side: -1, at: t + 1.1, dur: 1 }]
}
const SWAP: Beat[] = [
  swapPlay("s-play", "Drag the yellow point. Look at its two numbers, and at the numbers of its image.", DIAG, [4, 1], [[5, 2], [3, -2], [-4, 1]], "Drag it again. What happens to the two numbers?", "The two numbers swap places."),
  hand("s-why", "Here is why. To get to $P$ you go $4$ across and $1$ up. Fold that over.", on(F({ arrows: wayTo([4, 1]), mirror: { m: DIAG, name: "y = x" }, tool: { k: "fold", pts: [[0, 0], [4, 0], [4, 1]], m: DIAG, want: 1, at: 2.8 } }, { pts: [dot("p", 4, 1, { tex: `P\\,${P2([4, 1])}`, side: "ne", at: 2.4 })] })), {
    check: (S, m) => (m.k === "flip" && S.moves!.tool!.n > 0.5 ? true : null),
    then: S => {
      later(S, 0.9, S2 => { F({ arrows: [...wayTo([4, 1], { at: 0 }), ...wayTo([4, 1], { folded: true, at: 0.2 })], mirror: { m: DIAG, name: "y = x" }, tool: undefined }, { pts: [dot("p", 4, 1, { tex: `P\\,${P2([4, 1])}`, side: "ne" }), dot("q", 1, 4, { tex: Q2([4, 1], DIAG), side: "ne", col: PINK, at: 2.2 })] })(S2) })
      speak(S, "Now it is $4$ up and $1$ across. So the two numbers have swapped.")
    }, wait: 6600,
  }),
  askCoord("s-ask", "Reflect the point $(-3, 5)$ in $y = x$. Where does it go?", typing(F({ mirror: { m: DIAG, name: "y = x" } }, { pts: [dot("p", -3, 5, { tex: "(-3, 5)", side: "w", at: 0.3 })] })), {
    x: 5, y: -3, slip: (x, y) => (x === -3 && y === 5 ? "That is where it is now. Swap the two numbers." : x === -5 && y === 3 ? "You changed the signs too. In $y = x$ the numbers only swap." : x === 3 && y === 5 ? "That is a reflection in the $y$-axis. The mirror line is $y = x$." : undefined),
    walk: [{ say: "Swap the two numbers. The $5$ goes first." }],
    then: S => { F({ mirror: { m: DIAG, name: "y = x" }, ties: [{ ...tie("t0", [-3, 5], DIAG, 0.2), tex: undefined }] }, { pts: [dot("p", -3, 5, { tex: "(-3, 5)", side: "w" }), dot("q", 5, -3, { tex: "(5, -3)", side: "e", col: PINK, at: 1.4 })] })(S); speak(S, "Yes. The two numbers swap, so it goes to $(5, -3)$.") }, wait: 4600,
  }),
]

// ── 3. the line y = −x ───────────────────────────────────────────────────

const A4: Vec[] = [[1, 1], [1, 4], [3, 4]]
const line = (id: string, m: Line2, t: number): NonNullable<MovesSpec["arrows"]>[number] => { const k = m === DIAG ? 1 : -1; return { id, a: [-5, -5 * k], b: [5, 5 * k], plain: true, dash: true, at: t, dur: 1 } }
const ANTI1: Beat[] = [
  tapSpots("n-find", "Now find three points like $(2, -2)$, where $y$ is $x$ with the other sign. Tap them.", on(F({ shapes: [{ id: "eg", pts: [[2, -2]], open: true, dots: true, col: CHALK, at: 0.4, dur: 0.01 }], tags: [{ id: "eg", p: [2, -2], tex: "(2, -2)", by: [2, 0.7], at: 0.4 }] })), {
    spots: ANTIS, need: 3, dot: YELLOW, why: (_S, p) => (p[0] === p[1] && p[0] ? `At $${at(p)}$ both numbers have the same sign. We want $${nm(p[0])}$ and $${nm(-p[0])}$.` : p[0] === 0 && p[1] === 0 ? "Zero has no sign. Find another point." : p[0] === 2 && p[1] === -2 ? "That is the one we have already. Find another one." : `At $${at(p)}$, $x$ is $${nm(p[0])}$. So $y$ should be $${nm(-p[0])}$.`),
    each: (S, i) => tagAt(S, ANTIS[i], ANTIS[i][0] < 0 ? false : true),
    then: S => { const M = S.moves!; moves(S, { shapes: M.shapes, tags: M.tags, mirror: { m: ANTI, name: "y = -x", dur: 1.8, wait: 0.3 } }); speak(S, "These are on one line too. It is the line $y = -x$.") }, rest: 1, wait: 5400,
  }),
  pickShape("n-which", "Here are both lines. Which one is $y = -x$? Tap it.", on(F({ arrows: [line("la", DIAG, 0.4), line("lb", ANTI, 0.8)] })), {
    from: ["la", "lb"], right: "lb", why: { la: "Look at a point on that one, like $(3, 3)$. Both numbers are the same, so it is $y = x$." },
    then: S => { const a = S.moves!.arrows.find(q => q.id === "lb")!; a.lit = true; for (const q of S.moves!.arrows) if (q !== a) q.op = 0.35; also(S, { tags: [{ id: "eg", p: [3, -3], tex: "(3, -3)", by: [2, 0.8], at: 0.4 }], shapes: [{ id: "eg", pts: [[3, -3]], open: true, dots: true, col: YELLOW, at: 0.4, dur: 0.01 }] }); speak(S, "Yes. $y = x$ goes up to the right, and $y = -x$ goes down to the right.") }, wait: 5400,
  }),
  swapPlay("n-play", "Drag the yellow point again. This time the mirror line is $y = -x$.", ANTI, [4, 1], [[3, 2], [-2, 5], [1, -4]], "Drag it again. Look at the numbers and at their signs.", "The two numbers swap places, and both signs change."),
  askCoord("n-ask", "Reflect the point $(3, -1)$ in $y = -x$. Where does it go?", typing(F({ mirror: { m: ANTI, name: "y = -x" } }, { pts: [dot("p", 3, -1, { tex: "(3, -1)", side: "e", at: 0.3 })] })), {
    x: 1, y: -3, slip: (x, y) => (x === -1 && y === 3 ? "You swapped the numbers. Now change both signs too." : x === -3 && y === 1 ? "You changed the signs. The two numbers swap places too." : undefined),
    walk: [{ say: "First swap the two numbers. That gives $(-1, 3)$." }, { say: "Now change both signs." }],
    then: S => { F({ mirror: { m: ANTI, name: "y = -x" }, ties: [{ ...tie("t0", [3, -1], ANTI, 0.2), tex: undefined }] }, { pts: [dot("p", 3, -1, { tex: "(3, -1)", side: "e" }), dot("q", 1, -3, { tex: "(1, -3)", side: "sw", col: PINK, at: 1.4 })] })(S); speak(S, "Yes. The numbers swap and both signs change, so it goes to $(1, -3)$.") }, wait: 4600,
  }),
  plot("n-own", "Now reflect $A$ in $y = -x$. Count the diagonals, or use the numbers.", on(F({ shapes: [{ id: "a", pts: A4, name: "A" }], mirror: { m: ANTI, name: "y = -x" } })), {
    from: A4, to: img(ANTI, A4), name: "B", other: "Swap the two numbers of a corner and change both signs. That is where it goes.", slips: slantSlips(ANTI, A4),
    walk: [{ say: "This corner is $(1, 4)$. Swap the numbers and change both signs. That gives $(-4, -1)$.", show: S => also(S, { tags: [{ id: "w0", p: [1, 4], tex: "(1, 4)", by: [-1.9, 0.5] }] }) }, { say: "Do the same for the corners $(1, 1)$ and $(3, 4)$." }],
    then: foldChecks(A4, ANTI, "It lands on your drawing.", "y = -x"), wait: 5000,
  }),
]

// ── 4. describing them ───────────────────────────────────────────────────

const A5: Vec[] = [[-5, 1], [-3, 1], [-3, 3]], A6: Vec[] = [[1, 2], [1, 5], [3, 5]]
const TELL: Beat[] = [
  describe("t-one", "What takes $A$ to $B$?", beside(F({ shapes: pair(A5, DIAG) })), { from: A5, m: flip(DIAG), end: "It lands on $B$. So it is a reflection in the line $y = x$." }),
  describe("t-two", "Here is another one. What takes $A$ to $B$?", beside(F({ shapes: pair(A6, ANTI) })), { from: A6, m: flip(ANTI), end: "It lands on $B$. So it is a reflection in the line $y = -x$." }),
]

// ── exam questions ───────────────────────────────────────────────────────

const G1 = field(-6, 6, -6, 6), G2 = field(-7, 6, -3, 8), G3 = field(-5, 5, -4, 6), G5 = field(-7, 7, -6, 6)
const quiet = (s: MShape & { at?: number }): MShape & { at?: number } => ({ ...s, col: CHALK, op: 0.55 })
const E1: Vec[] = [[4, 0], [4, 2], [6, 2]], E1S: MovesSpec["shapes"] = [{ id: "a", pts: E1, name: "A" }, quiet({ id: "b", pts: [[-4, -3], [-4, -2], [-3, -1], [-2, -1], [-1, -2], [-1, -3], [-2, -4], [-3, -4]], name: "B", at: 0.6 })]
const E2: Vec[] = [[-2, 6], [-1, 6], [-1, 4], [-2, 5]]
const E3: Vec[] = [[1, 2], [1, 3], [3, 3]], E3S: MovesSpec["shapes"] = [{ id: "a", pts: E3, name: "A" }, quiet({ id: "b", pts: [[-5, 2], [-5, 5], [1, 5]], name: "B", at: 0.6 })]
const E4: Vec[] = [[2, 1], [4, 2], [5, 1]]
const E5: Vec[] = [[2, 1], [3, 1], [4, 3]], E5S: MovesSpec["shapes"] = [{ id: "a", pts: E5, name: "A" }, quiet({ id: "b", pts: [[3, -4], [4, -4], [5, -2]], name: "B", at: 0.5 }), quiet({ id: "c", pts: [[-6, -5], [-3, -5], [0, 1]], name: "C", at: 0.8 })]
/** Show me how in a question: the line itself first. */
const showLine = (m: Line2, name: string) => (S: Scene) => { moves(S, { shapes: S.moves!.shapes, mirror: { m, name } }) }

const EXAM: Beat[] = [
  // w14_21 Q9(b)
  ...inQuestion("9 The diagram shows triangle $A$ and octagon $B$.\n(b) Triangle $A$ is mapped onto triangle $C$ by a reflection in the line $y = x$.\nDraw and label triangle $C$.", [
    qIntro("x1-intro", on(G1({ shapes: E1S })), { say: "Here is a question from a past paper. We'll do it together.", after: 7 }),
    pickShape("x1-line", "First we need the mirror line. Which one is $y = x$? Tap it.", on(G1({ shapes: E1S, arrows: [{ ...line("la", DIAG, 0.3), a: [-6, -6], b: [6, 6] }, { ...line("lb", ANTI, 0.6), a: [-6, 6], b: [6, -6] }] })), {
      from: ["la", "lb"], right: "la", why: { lb: "Look at a point on that one, like $(3, -3)$. The signs are different, so it is $y = -x$." },
      then: S => { S.moves!.arrows.find(q => q.id === "la")!.lit = true; drop(S, "lb"); speak(S, "Yes. $x$ and $y$ are the same at every point on it.") }, wait: 3800,
    }),
    plot("x1-b", "Now tap where the corner with the ring goes.", on(G1({ shapes: E1S, mirror: { m: DIAG, name: "y = x", wait: 0 } })), {
      from: E1, to: img(DIAG, E1), name: "C", guide: true, other: "The ring is at $(4, 0)$. In $y = x$ the two numbers swap.", slips: slantSlips(DIAG, E1),
      each: (S, i) => { if (i < 2) speak(S, i ? "The last corner is $(6, 2)$." : "Yes. $(4, 0)$ goes to $(0, 4)$. The next corner is $(4, 2)$.") },
      then: foldChecks(E1, DIAG, "It lands on your drawing. You can check like this in the exam too.", "y = x"), wait: 6000,
    }),
  ], { short: "(b) Triangle $A$ is mapped onto triangle $C$ by a reflection in the line $y = x$.\nDraw and label triangle $C$." }),
  // s24_22 Q5(a)
  ...inQuestion("5 (a) Describe fully the single transformation that maps shape $A$ onto shape $B$.", [
    qIntro("x2-intro", on(G2({ shapes: pair(E2, ANTI, { at: 0.6 }) })), { say: "We'll do this one together too.", after: 5 }),
    describe("x2-a", "First, what kind of transformation takes $A$ to $B$?", beside(G2({ shapes: pair(E2, ANTI, { at: 0.6 }) })), { from: E2, m: flip(ANTI), end: "So the answer is a reflection in the line $y = -x$." }),
  ]),
  // w20_11 Q20(b)
  ...inQuestion("20 Triangle $A$ and triangle $B$ are drawn on the grid.\n(b) Triangle $A$ is mapped onto triangle $C$ by a reflection in the line $y = -x$.\nOn the grid, draw and label triangle $C$.", [
    qIntro("x3-intro", on(G3({ shapes: E3S })), { say: "Now do this one on your own.", after: 7 }),
    ...tracked("drawing a reflection in a slanted line", [plot("x3-b", "Tap where the three corners of $C$ go.", on(G3({ shapes: E3S })), {
      from: E3, to: img(ANTI, E3), name: "C", other: "In $y = -x$ the two numbers of a corner swap, and both signs change.", slips: slantSlips(ANTI, E3),
      walk: [{ say: "First find the mirror line. $y = -x$ goes through points like $(1, -1)$ and $(-3, 3)$.", show: showLine(ANTI, "y = -x") }, { say: "The first corner is $(1, 2)$. Swap the numbers and change both signs." }],
      then: foldChecks(E3, ANTI, "It lands on your drawing.", "y = -x"), wait: 5000,
    })]),
  ], { short: "(b) Triangle $A$ is mapped onto triangle $C$ by a reflection in the line $y = -x$.\nOn the grid, draw and label triangle $C$." }),
  // s17_12 Q15(a)
  ...inQuestion("15 The diagram shows triangles $A$ and $B$.\n(a) Describe fully the single transformation that maps triangle $A$ onto triangle $B$.", [
    qIntro("x4-intro", on(G1({ shapes: pair(E4, ANTI, { at: 0.6 }) })), { say: "Do this one on your own too.", after: 5 }),
    ...tracked("describing a reflection in a slanted line", [describe("x4-a", "What takes $A$ to $B$?", beside(G1({ shapes: pair(E4, ANTI, { at: 0.6 }) })), { from: E4, m: flip(ANTI), end: "Yes. A reflection in the line $y = -x$." })]),
  ], { short: "(a) Describe fully the single transformation that maps triangle $A$ onto triangle $B$." }),
  // s11_21 Q6(a)(ii)(a)
  ...inQuestion("6 (a) The diagram shows triangles $A$, $B$ and $C$.\n(ii) One vertex of triangle $A$ is $(2, 1)$.\nFind the coordinates of this point when it is\n(a) reflected in the line $y = -x$.", [
    qIntro("x5-intro", on(G5({ shapes: E5S })), { say: "Last one. Do it on your own.", after: 7 }),
    ...tracked("reflecting a point in a slanted line", [askCoord("x5-a", "Where does $(2, 1)$ go?", typing(G5({ shapes: E5S }, { pts: [dot("p", 2, 1, { at: 0.2 })] })), {
      x: -1, y: -2, slip: (x, y) => (x === 1 && y === 2 ? "You swapped the numbers. In $y = -x$ both signs change too." : x === -2 && y === -1 ? "You changed the signs. The two numbers swap places too." : undefined),
      walk: [{ say: "Swap the two numbers. That gives $(1, 2)$." }, { say: "The line is $y = -x$, so both signs change too." }],
      then: S => { G5({ shapes: E5S, mirror: { m: ANTI, name: "y = -x", wait: 0 }, ties: [{ ...tie("t0", [2, 1], ANTI, 1), tex: undefined }] }, { pts: [dot("p", 2, 1), dot("q", -1, -2, { tex: "(-1, -2)", side: "w", col: PINK, at: 2.2 })] })(S); speak(S, "Yes. It goes straight across the line to $(-1, -2)$.") }, wait: 5000,
    })]),
  ], { short: "(ii) One vertex of triangle $A$ is $(2, 1)$. Find the coordinates of this point when it is\n(a) reflected in the line $y = -x$." }),
]

// ── the check ────────────────────────────────────────────────────────────

const C1: Vec[] = [[-4, 1], [-2, 1], [-2, 5]], C1L: Vec[] = [[1, -2], [4, -2], [4, -5]], C2: Vec[] = [[2, -4], [5, -4], [5, -3]], C2L: Vec[] = [[-1, 4], [2, 4], [2, 5]]
const swapped = (id: string, text: string, p: Vec, m: Line2) => {
  const q = goes(flip(m), p), name = m === DIAG ? "y = x" : "y = -x"
  return askCoord(id, text, typing(F({}, { pts: [dot("p", p[0], p[1], { tex: at(p), side: awayFrom(p, q), at: 0.3 })] })), {
    x: q[0], y: q[1], slip: (x, y) => (m === DIAG ? (x === -p[1] && y === -p[0] ? "You changed the signs too. In $y = x$ the numbers only swap." : undefined) : x === p[1] && y === p[0] ? "You swapped the numbers. In $y = -x$ both signs change too." : x === -p[0] && y === -p[1] ? "You changed the signs. The two numbers swap places too." : undefined),
    walk: [{ say: m === DIAG ? "In $y = x$ the two numbers swap places." : "In $y = -x$ the two numbers swap places, and both signs change." }],
    then: S => { F({ mirror: { m, name, wait: 0 }, ties: [{ ...tie("t0", p, m, 1), tex: undefined }] }, { pts: [dot("p", p[0], p[1], { tex: at(p), side: awayFrom(p, q) }), dot("q", q[0], q[1], { tex: at(q), side: awayFrom(q, p), col: PINK, at: 2.2 })] })(S); speak(S, `Yes. It goes to $${at(q)}$.`) }, wait: 4600,
  })
}
const CHECK = checkUp("c", [
  pictured("drawing a reflection in a slanted line", ["Triangle $A$ is reflected in the line $y = x$.", plot("c1", "Tap the three corners of the image.", on(F({ shapes: [{ id: "a", pts: C1, name: "A" }] })), {
    from: C1, to: img(DIAG, C1), name: "B", other: "In $y = x$ the two numbers of a corner swap places.", slips: slantSlips(DIAG, C1), walk: [{ say: "First find the mirror line. On $y = x$ the two numbers are the same.", show: showLine(DIAG, "y = x") }], then: foldChecks(C1, DIAG, "It lands on your drawing.", "y = x"), wait: 4600,
  })], ["Triangle $A$ is reflected in the line $y = x$.", plot("c1-like", "One more. Tap the three corners of the image.", on(F({ shapes: [{ id: "a", pts: C1L, name: "A" }] })), {
    from: C1L, to: img(DIAG, C1L), name: "B", other: "In $y = x$ the two numbers of a corner swap places.", slips: slantSlips(DIAG, C1L), walk: [{ say: "First find the mirror line. On $y = x$ the two numbers are the same.", show: showLine(DIAG, "y = x") }], then: foldChecks(C1L, DIAG, "It lands on your drawing.", "y = x"), wait: 4600,
  })]),
  pictured("describing a reflection in a slanted line", ["Triangle $A$ is mapped onto triangle $B$.", describe("c2", "Describe the transformation.", beside(F({ shapes: pair(C2, DIAG) })), { from: C2, m: flip(DIAG), wait: 3400, end: "Yes. A reflection in the line $y = x$." })],
    ["Triangle $A$ is mapped onto triangle $B$.", describe("c2-like", "One more. Describe the transformation.", beside(F({ shapes: pair(C2L, ANTI) })), { from: C2L, m: flip(ANTI), wait: 3400, end: "Yes. A reflection in the line $y = -x$." })]),
  pictured("reflecting a point in a slanted line", ["The point $(5, 2)$ is reflected in the line $y = -x$.", swapped("c3", "Find the coordinates of its image.", [5, 2], ANTI)], ["The point $(-1, 4)$ is reflected in the line $y = -x$.", swapped("c3-like", "One more. Find the coordinates of its image.", [-1, 4], ANTI)]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a slanted mirror line works like any other. It just looks different on the grid.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "On $y = x$ the two numbers are the same, like $(3, 3)$.",
          "On $y = -x$ they have different signs, like $(3, -3)$.",
          "Corners go straight across the line, along the diagonals of the squares.",
          "In $y = x$, $(4, 1)$ goes to $(1, 4)$. The numbers swap.",
          "In $y = -x$, $(4, 1)$ goes to $(-1, -4)$. They swap and both signs change.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...LINE, ...SWAP, ...ANTI1, ...TELL, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["l-find", "The line $y = x$"],
  ["s-play", "What happens to the numbers"],
  ["n-find", "The line $y = -x$"],
  ["t-one", "Describing it"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
