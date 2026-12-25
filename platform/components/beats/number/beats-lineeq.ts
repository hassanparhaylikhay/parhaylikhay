/**
 * Equation of a line (3.2, 3.5), on the number board's coordinate plane.
 *
 * The points of a straight line follow one rule: its equation. A point is
 * on the line exactly when its coordinates fit (put the point in, and both
 * sides agree). In y = mx + c, m is the gradient (the rise for 1 across)
 * and c is where the line crosses the y-axis: the student slides c with
 * one point and turns m with another, one job a frame, and builds lines
 * to order. Drawing a line: start at c, step the gradient, rule through.
 * Rearranging to y = ... (moving terms across) before reading m and c.
 * Upright lines are x = k and flat lines y = k. Finding an equation: the
 * gradient from two points, then c by putting a point in.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s25_12 Q17(a) 5y + 3x = 10, y = 2 − 3x/5 [2] (M1 5y = 10 − 3x); w23_21
 * Q3(a) 4y = x − 5: (i) 1/4 [1], (ii) (0, −5/4) [1]; s14_11 Q21(a)
 * 2y = 6 − 3x: A (0, 3), B (2, 0) [2], −3/2 [1]; s12_11 Q20 (b) Lines 1
 * and 4 [1], (c) Line 2 [1]; s20_12 Q24(a) P (h, 7) on 3y + 2x = 5:
 * h = −8 [2] (M1 3 × 7 + 2h = 5); s25_13 Q6(b) (i) BC: x = 0 [1], (ii) AB:
 * y = 3 − 2x [2] (M1 (−3 − 3)/(3 − 0), or B1 −2x + c or mx + 3); w25_21
 * Q16(a) A (3, −2), B (5, 4): y = 3x − 11 [3] (M1 gradient, M1 putting
 * a point in, A1); s17_12 Q16(a) A (0, 3), B (1, 5): y = 2x + 3 [2];
 * w23_21 Q3(b)(ii) A (4, 5), B (−2, 8): y = −x/2 + 7 [3]; s11_21 Q2(b)
 * C (10, 15), D (−8, −21): (i) y = 2x − 5 [2], (ii) (−2, −9) is on CD [1].
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, BLUE, YELLOW, PINK, GREEN, algValue } from "./scene"
import { type Beat, type Walk, look, watch, ask, askAlg, pickBeat, tapGraph, dragPt, crossBeat, inQuestion, qIntro, withSay, stack } from "./kit"
import { X, Y, nm, coord, named, plane, keys, open, glowEq, dot, grab, along, upDown, thru, lineAB, lineMC, lineX, seg, stepPts, stepAB, askCoord, askGrad, gradRule, type Pt, type Line, type Tri } from "./coord-kit"

const W = (t: string) => `\\text{${t}}`
const C = (t: string | number) => `{\\color{${YELLOW}}${t}}`
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = () => f(); look(S, ["eq"]) }

/** y = mx + c written out, m pink and c yellow (1x is x, a negative c gets a minus) */
const yEq = (m: number | string, c: number | string, o: { id?: string; lit?: "m" | "c" } = {}): ENode => {
  const p = o.id ?? "y"
  const mt = typeof m === "string" ? m : m === 1 ? "" : m === -1 ? "-" : nm(m)
  const parts: ENode[] = [atom(`${p}y`, "y"), op(`${p}e`, "=")]
  if (m !== 0) parts.push(atom(`${p}m`, `${Y(mt)}x`, { pulse: o.lit === "m" }))
  if (typeof c === "string") { parts.push(op(`${p}s`, "+")); parts.push(atom(`${p}c`, C(c), { pulse: o.lit === "c" })) }
  else if (c !== 0 || m === 0) {
    if (m !== 0) parts.push(op(`${p}s`, c < 0 ? "-" : "+"))
    parts.push(atom(`${p}c`, C(m === 0 ? nm(c) : nm(Math.abs(c))), { pulse: o.lit === "c" }))
  }
  return row(parts)
}
/** the same equation, does a typed y = ... give it? */
const sameAs = (t: string, f: (x: number) => number) => [0.5, 1.7, -2.3].every(x => { const v = algValue(t, { x }); return v !== null && Math.abs(v - f(x)) < 1e-6 })
const lineNotes = (m: number, c: number) => (t: string): string | undefined => {
  if (sameAs(t, x => m * x - c)) return "Check the sign of $c$, where the line crosses the $y$-axis."
  if (sameAs(t, x => -m * x + c)) return "Check the sign of the gradient."
  if (m !== 0 && sameAs(t, x => x / m + c)) return "That gradient is upside down. It is the rise divided by the run."
  if (sameAs(t, x => m * x)) return "You still need $c$, where the line crosses the $y$-axis."
  if (sameAs(t, x => c * x + m)) return "The gradient goes with $x$, and $c$ is on its own."
  return undefined
}

// ── 1. Points on a line ──────────────────────────────────────────────────

const E1 = plane(-2, 6, -2, 11)
const PX = [0, 1, 2, 3, 4]
const f1 = (x: number) => 2 * x + 1
const l1 = (o: { at?: number; glow?: boolean } = {}): Line => lineMC("l", 2, 1, { at: o.at ?? -9, glow: o.glow })
const e1Pts = (n: number, at = -9, step = 0): Pt[] => PX.slice(0, n).map((x, i) => dot(`p${x}`, x, f1(x), { col: YELLOW, at: at + i * step }))
const table = (n: number, lit?: number[]): { xs: string[]; ys: (string | null)[]; lit?: number[] } => ({ xs: PX.map(String), ys: PX.map((x, i) => (i < n ? String(f1(x)) : null)), lit })

const POINTS: Beat[] = [
  watch("e-line", "Here is a straight line.", S => { keys(S); E1({ lines: [l1({ at: 0.4 })] })(S) }, 3.4),
  watch("e-pts", "Here are some points on it, with their coordinates in a table.", S => {
    keys(S); E1({ lines: [l1()], pts: e1Pts(4, 0.4, 0.6) })(S); S.graph!.table = { ...table(4), t0: S.time + 0.3 }
  }, 5.6),
  ask("e-4", "Look at the pattern. When $x = 4$, what is $y$?", S => { keys(S); E1({ lines: [l1()], pts: e1Pts(4) })(S); S.graph!.table = { ...table(4, [4]), t0: -9 } }, {
    answer: 9, calc: true,
    form: (_S, box) => row([atom("ql", "y"), op("qe", "="), box]),
    slips: [{ v: "8", say: "$y$ goes up by $2$ each time. From $7$, add $2$." }, { v: "5", say: "That is $4 + 1$. Look at how $y$ grows, $1, 3, 5, 7$." }],
    then: S => { E1({ lines: [l1()], pts: e1Pts(5) })(S); S.graph!.table = { ...table(5), ok: [4], t0: -9 } },
    walk: [{ say: "Each time $x$ goes up by $1$, $y$ goes up by $2$." }, { say: "From $7$, add $2$." }],
  }),
  pickBeat("e-rule", "Which rule gives $y$ from $x$ for every point?", S => { keys(S); E1({ lines: [l1()], pts: e1Pts(5) })(S); S.graph!.table = { ...table(5), t0: -9 } }, {
    options: ["$y = x + 1$", "$y = 2x + 1$", "$y = 3x$"], answer: 1,
    notes: { 0: "Try it on $(3, 7)$. $3 + 1 = 4$, not $7$.", 2: "Try it on $(0, 1)$. $3 \\times 0 = 0$, not $1$." },
  }),
  watch("e-name", "So every point on this line fits $y = 2x + 1$. This is the line's *equation*.", S => {
    keys(S); E1({ lines: [l1({ glow: true })], pts: e1Pts(5) })(S); S.graph!.table = { ...table(5), t0: -9 }; show(() => yEq(2, 1))(S)
  }, 5.4),
  dragPt("e-drag", "Drag $P$ along the line, and check it fits each time.", S => {
    keys(S); E1({ lines: [l1()], pts: [grab("P", 2, 5, along([0, 1], [1, 2], -1, 4), { tex: coord(2, 5), side: "nw" })], dragWant: { P: "4,9" } })(S)
    S.eqFn = S2 => {
      const p = S2.graph?.pts.find(q => q.id === "P")
      const top = yEq(2, 1)
      // while P moves the check line keeps its place, empty (the picture never resizes under a finger)
      if (!p || S2.drag) return stack("dk", top, row([atom("dy", Y("y")), op("de", "="), atom("dm", `2 \\times ${X("x")} + 1`)]))
      return stack("dk", top, row([atom("dy", Y(nm(p.y))), op("de", "="), atom("dm", `2 \\times ${X(p.x < 0 ? `(${nm(p.x)})` : nm(p.x))} + 1`), atom("dc", `\\;{\\color{${GREEN}}\\checkmark}`)]))
    }
    look(S, ["eq"])
  }, {
    live: (S, _id, x, y) => { const q = S.graph?.pts.find(p => p.id === "P"); if (q) q.tex = coord(x, y) },
    free: true, minPlay: 7,
  }),
  watch("e-off", `A point off the line does not fit. For $${coord(4, 6)}$, $2 \\times 4 + 1 = 9$, not $6$.`, S => {
    keys(S); E1({ lines: [l1()], pts: [dot("Q", 4, 6, { tex: coord(4, 6), side: "nw", col: PINK, ring: PINK })] })(S)
    show(() => stack("ok", yEq(2, 1), row([atom("oy", Y(6)), op("oe", "\\neq"), atom("om", `2 \\times ${X(4)} + 1`)])))(S)
  }, 5.6),
  pickBeat("e-test", "Is the point $(5, 11)$ on the line?", S => { keys(S); E1({ lines: [l1()], pts: [dot("Q", 5, 11, { tex: coord(5, 11), side: "w", col: YELLOW })] })(S); show(() => yEq(2, 1))(S) }, {
    options: ["Yes", "No"], answer: 0,
    notes: { 1: "Put it in. $2 \\times 5 + 1 = 11$, so it fits." },
    then: S => show(() => stack("ok", yEq(2, 1), row([atom("oy", Y(11)), op("oe", "="), atom("om", `2 \\times ${X(5)} + 1`), atom("dc", `\\;{\\color{${GREEN}}\\checkmark}`)])))(S),
  }),
]

// ── 2. y = mx + c ────────────────────────────────────────────────────────

const K = plane(-5, 6, -4, 7)
/** the line through C on the y-axis and S one across: the rise from C to S is the gradient */
const kBoard = (c: number, m: number, o: { drag?: "C" | "S"; lit?: "m" | "c"; ring?: boolean; eq?: boolean; want?: Record<string, string> } = {}) => (S: Scene) => {
  const Cp = o.drag === "C" ? grab("C", 0, c, upDown(0, -4, 6), { side: "nw" }) : dot("C", 0, c, { col: YELLOW, ring: o.ring ? YELLOW : undefined })
  const Sp = o.drag === "S" ? grab("S", 1, c + m, upDown(1, -4, 7), { side: "e" }) : dot("S", 1, c + m, { col: PINK })
  K({ pts: [Cp, Sp], lines: [thru("l", "C", "S", { at: -9 })], tris: [stepPts("t", "C", "S", { auto: true, at: -9, lit: o.lit === "m" ? "rise" : undefined })], dragWant: o.want })(S)
  S.vals.km = m; S.vals.kc = c
  if (o.eq !== false) {
    S.eqFn = S2 => {
      const G = S2.graph
      const cc = G?.pts.find(p => p.id === "C")?.y ?? c, ss = G?.pts.find(p => p.id === "S")?.y ?? c + m
      return S2.drag ? row([atom("yy", "y"), op("ye", "="), atom("ym", `${Y("m")}x`), op("ys", "+"), atom("yc", C("c"))]) : yEq(ss - cc, cc, { lit: o.lit })
    }
    look(S, ["eq"])
  }
}
/** dragging C takes S with it (the gradient stays); dragging S changes only the gradient */
const kLive = (S: Scene, id: string, _x: number, y: number) => {
  const G = S.graph
  if (!G) return
  if (id === "C") { const sp = G.pts.find(p => p.id === "S"); if (sp) sp.y = y + (S.vals.km ?? 2) }
  if (id === "S") { const cp = G.pts.find(p => p.id === "C"); if (cp) S.vals.km = y - cp.y }
}

const MC: Beat[] = [
  watch("k-m", `For every $${X(1)}$ across, this line rises $${Y(2)}$.`, S => { keys(S); kBoard(1, 2, { lit: "m" })(S) }, 4.6),
  watch("k-mname", "So its gradient is $2$, the number in front of $x$.", S => { keys(S); kBoard(1, 2, { lit: "m" })(S) }, 4.6),
  watch("k-c", "It crosses the $y$-axis at $1$, the number on its own.", S => { keys(S); kBoard(1, 2, { lit: "c", ring: true })(S) }, 4.6),
  watch("k-form", `Every straight line can be written as $y = ${Y("m")}x + ${C("c")}$.`, S => {
    keys(S); kBoard(1, 2, { eq: false })(S)
    show(() => stack("f", row([atom("fy", "y"), op("fe", "="), atom("fm", `${Y("m")}x`), op("fs", "+"), atom("fc", C("c"))]), stack("g", row([atom("gm", Y("m")), op("ge", "="), atom("gt", W("the gradient"))]), row([atom("hc", C("c")), op("he", "="), atom("ht", W("where it crosses the }y\\text{-axis"))]))))(S)
  }, 5.6),
  dragPt("k-slide", "Drag the yellow point up and down the $y$-axis.", S => { keys(S); kBoard(1, 2, { drag: "C" })(S) }, { live: kLive, free: true, minPlay: 6 }),
  watch("k-slid", "Sliding it changes $c$. The gradient stays $2$.", S => { const c = S.graph?.pts.find(p => p.id === "C")?.y ?? 1; keys(S); kBoard(c, 2, { lit: "c" })(S) }, 4.4),
  dragPt("k-turn", "Now drag the point that is $1$ across, up and down.", S => { const c = S.graph?.pts.find(p => p.id === "C")?.y ?? 1; keys(S); kBoard(c, 2, { drag: "S" })(S) }, { live: kLive, free: true, minPlay: 6 }),
  watch("k-turned", "That changes the gradient. The line still crosses at $c$.", S => {
    const G = S.graph, c = G?.pts.find(p => p.id === "C")?.y ?? 1, s = G?.pts.find(p => p.id === "S")?.y ?? c + 2
    keys(S); kBoard(c, s - c, { lit: "m" })(S)
  }, 4.4),
  dragPt("k-b1", "Let's make $y = 3x - 2$. First drag the yellow point to $-2$ on the $y$-axis.", S => { keys(S); kBoard(1, 1, { drag: "C", want: { C: "0,-2" } })(S) }, {
    live: kLive,
    check: (_S, _x, y, done) => (y === -2 ? true : !done ? null : y === 2 ? "That is $+2$. We want $-2$, below the $x$-axis." : "Keep going, to $-2$ on the $y$-axis."),
    walk: [{ say: "$c$ is $-2$, two below the origin." }],
  }),
  dragPt("k-b2", "Now make the gradient $3$.", S => { keys(S); kBoard(-2, 1, { drag: "S", want: { S: "1,1" } })(S) }, {
    live: kLive,
    check: (_S, _x, y, done) => (y === 1 ? true : !done ? null : y === -5 ? "That goes down. A gradient of $3$ goes up." : `That rises $${y + 2}$ for $1$ across. We want $3$.`),
    walk: [{ say: "A gradient of $3$ rises $3$ for every $1$ across." }, { say: "From $-2$, go up $3$." }],
  }),
  watch("k-built", "This is the line $y = 3x - 2$.", S => { keys(S); kBoard(-2, 3, {})(S) }, 4),
  dragPt("k-b3", "Make $y = -x + 4$. First the yellow point.", S => { keys(S); kBoard(-2, 3, { drag: "C", want: { C: "0,4" } })(S) }, {
    live: kLive,
    check: (_S, _x, y, done) => (y === 4 ? true : !done ? null : "Where does $y = -x + 4$ cross the $y$-axis?"),
    walk: [{ say: "$c$ is the number on its own, $4$." }],
  }),
  dragPt("k-b4", "Now the gradient. $-x$ means a gradient of $-1$.", S => { keys(S); kBoard(4, 3, { drag: "S", want: { S: "1,3" } })(S) }, {
    live: kLive,
    check: (_S, _x, y, done) => (y === 3 ? true : !done ? null : y === 5 ? "That goes up. A gradient of $-1$ goes down $1$ for every $1$ across." : "We want $1$ down for $1$ across."),
    walk: [{ say: "$-1$ means $1$ down for every $1$ across." }],
  }),
  ask("k-read", "What is the gradient of $y = 5x - 3$?", S => { keys(S); K({ lines: [lineMC("l", 5, -3, { at: 0.3 })] })(S) }, {
    answer: 5, calc: true, neg: true, dec: true,
    above: () => yEq(5, -3),
    form: (_S, box) => row([atom("gl", Y("m")), op("ge", "="), box]),
    slips: [{ v: "−3", say: "That is $c$, the number on its own. The gradient goes with $x$." }, { v: "3", say: "That is $c$, and it is $-3$. The gradient goes with $x$." }],
    walk: [{ say: "The gradient is the number in front of $x$.", show: glowEq("ym") }, { say: "Read it off." }],
  }),
  ask("k-readc", "And where does it cross the $y$-axis?", S => { keys(S); K({ lines: [lineMC("l", 5, -3, { at: -9 })] })(S) }, {
    answer: -3, calc: true, neg: true, dec: true,
    above: () => yEq(5, -3),
    form: (_S, box) => row([atom("cl", C("c")), op("ce", "="), box]),
    slips: [{ v: "3", say: "Check the sign. It is $-3$." }, { v: "5", say: "That is the gradient, in front of $x$." }],
    walk: [{ say: "$c$ is the number on its own.", show: glowEq("yc", "ys") }, { say: "Keep its sign." }],
  }),
  watch("k-order", "$y = 7 - 4x$ is the same as $y = -4x + 7$. Only the order is different.", S => {
    keys(S); K({ lines: [lineMC("l", -4, 7, { at: 0.3 })] })(S)
    show(() => stack("o", row([atom("oy", "y"), op("oe", "="), atom("oc", C(7)), op("os", "-"), atom("om", `${Y(4)}x`)]), yEq(-4, 7, { id: "z" })))(S)
  }, 5.6),
  ask("k-ask7", "So what is the gradient of $y = 7 - 4x$?", S => { keys(S); K({ lines: [lineMC("l", -4, 7, { at: -9 })] })(S) }, {
    answer: -4, calc: true, neg: true, dec: true,
    above: () => row([atom("oy", "y"), op("oe", "="), atom("oc", C(7)), op("os", "-"), atom("om", `${Y(4)}x`)]),
    form: (_S, box) => row([atom("gl", Y("m")), op("ge", "="), box]),
    slips: [{ v: "4", say: "The $x$ term is $-4x$. Its minus sign comes too." }, { v: "7", say: "That is $c$, the number on its own." }],
    walk: [{ say: "The gradient goes with $x$.", show: glowEq("om", "os") }, { say: "Keep the sign in front of it." }],
  }),
]

// ── 3. Drawing a line ────────────────────────────────────────────────────

const D = plane(-4, 5, -5, 6)
const DRAW: Beat[] = [
  watch("d-intro", "To draw $y = 2x - 3$, start where it crosses the $y$-axis.", S => { keys(S); D()(S); show(() => yEq(2, -3, { lit: "c" }))(S) }, 4.4),
  tapGraph("d-c", "Tap where $y = 2x - 3$ crosses the $y$-axis.", S => { keys(S); D({ tap: "grid", want: ["0,-3"] })(S); show(() => yEq(2, -3))(S) }, {
    check: (_S, h) => (h.x === 0 && h.y === -3 ? true : h.x === 0 && h.y === 3 ? "That is $+3$. Here $c$ is $-3$." : h.y === 0 ? "That is on the $x$-axis. The $y$-axis is the upright one." : "On the $y$-axis $x$ is $0$. Go to $-3$ on it."),
    then: S => { D({ pts: [dot("d0", 0, -3, { col: YELLOW })] })(S) },
    walk: [{ say: "$c$ is $-3$." }, { say: "Find $-3$ on the $y$-axis." }],
  }),
  tapGraph("d-s1", "Its gradient is $2$. Tap where one step, $1$ across and $2$ up, lands.", S => { keys(S); D({ pts: [dot("d0", 0, -3, { col: YELLOW })], tap: "grid", want: ["1,-1"] })(S); show(() => yEq(2, -3, { lit: "m" }))(S) }, {
    check: (_S, h) => (h.x === 1 && h.y === -1 ? true : h.x === 2 && h.y === -2 ? "That is $2$ across and $1$ up. We want $1$ across and $2$ up." : "From the yellow point, $1$ across and $2$ up."),
    then: S => { D({ pts: [dot("d0", 0, -3, { col: YELLOW }), dot("d1", 1, -1, { col: YELLOW })], tris: [stepAB("s1", [0, -3], [1, -1], { runTex: "1", riseTex: "2", at: 0 })] })(S) },
    walk: [{ say: "From the yellow point, go $1$ across." }, { say: "Then $2$ up." }],
  }),
  tapGraph("d-s2", "And one more step.", S => { keys(S); D({ pts: [dot("d0", 0, -3, { col: YELLOW }), dot("d1", 1, -1, { col: YELLOW })], tris: [stepAB("s1", [0, -3], [1, -1], { runTex: "1", riseTex: "2", at: -9 })], tap: "grid", want: ["2,1"] })(S) }, {
    check: (_S, h) => (h.x === 2 && h.y === 1 ? true : "From the last point, $1$ across and $2$ up again."),
    then: S => { D({ pts: [dot("d0", 0, -3, { col: YELLOW }), dot("d1", 1, -1, { col: YELLOW }), dot("d2", 2, 1, { col: YELLOW })], tris: [stepAB("s1", [0, -3], [1, -1], { at: -9 }), stepAB("s2", [1, -1], [2, 1], { at: 0 })] })(S) },
    walk: [{ say: "$1$ across and $2$ up from the last point." }],
  }),
  watch("d-rule", "Rule a straight line through the points.", S => { keys(S); D({ pts: [dot("d0", 0, -3, { col: YELLOW }), dot("d1", 1, -1, { col: YELLOW }), dot("d2", 2, 1, { col: YELLOW })], lines: [lineMC("l", 2, -3, { at: 0.4, dur: 1.6 })] })(S); show(() => yEq(2, -3))(S) }, 4.4),
  watch("d-check", `Check a point. For $${coord(2, 1)}$, $2 \\times 2 - 3 = 1$. It fits.`, S => {
    keys(S); D({ pts: [dot("d2", 2, 1, { tex: coord(2, 1), side: "nw", col: YELLOW, ring: YELLOW })], lines: [lineMC("l", 2, -3, { at: -9 })] })(S)
    show(() => stack("ck", yEq(2, -3), row([atom("cy", Y(1)), op("ce", "="), atom("cm", `2 \\times ${X(2)} - 3`), atom("dc", `\\;{\\color{${GREEN}}\\checkmark}`)])))(S)
  }, 5),
  tapGraph("d-n1", "Now $y = 4 - x$. Tap where it crosses the $y$-axis.", S => { keys(S); D({ tap: "grid", want: ["0,4"] })(S); show(() => row([atom("ny", "y"), op("ne", "="), atom("nc", C(4)), op("ns", "-"), atom("nm", `${Y("")}x`)]))(S) }, {
    check: (_S, h) => (h.x === 0 && h.y === 4 ? true : h.x === 0 && h.y === -4 ? "Here $c$ is $+4$, above the origin." : "The number on its own is $4$. Find it on the $y$-axis."),
    then: S => { D({ pts: [dot("d0", 0, 4, { col: YELLOW })] })(S) },
    walk: [{ say: "$c$ is the number on its own, $4$." }, { say: "Find $4$ on the $y$-axis." }],
  }),
  tapGraph("d-n2", "Its gradient is $-1$. Tap where one step lands.", S => { keys(S); D({ pts: [dot("d0", 0, 4, { col: YELLOW })], tap: "grid", want: ["1,3"] })(S); show(() => row([atom("ny", "y"), op("ne", "="), atom("nc", C(4)), op("ns", "-"), atom("nm", `${Y("")}x`, { pulse: true })]))(S) }, {
    check: (_S, h) => (h.x === 1 && h.y === 3 ? true : h.x === 1 && h.y === 5 ? "That goes up. $-1$ goes $1$ down for $1$ across." : "From the yellow point, $1$ across and $1$ down."),
    then: S => { D({ pts: [dot("d0", 0, 4, { col: YELLOW }), dot("d1", 1, 3, { col: YELLOW })], tris: [stepAB("s1", [0, 4], [1, 3], { runTex: "1", riseTex: "-1", at: 0 })] })(S) },
    walk: [{ say: "$-1$ means $1$ down for every $1$ across." }],
  }),
  watch("d-n3", "A few more steps, then rule the line.", S => {
    keys(S); D({ pts: [0, 1, 2, 3].map(x => dot(`d${x}`, x, 4 - x, { col: YELLOW, at: x * 0.4 })), lines: [lineMC("l", -1, 4, { at: 1.8, dur: 1.4 })] })(S)
  }, 5),
]

// ── 4. Rearranging ───────────────────────────────────────────────────────

const R = plane(-3, 4, -3, 5)
const rLine = (): Line => lineMC("l", -1.5, 2.5, { at: -9 })
const R0 = () => row([atom("a3", "3x"), op("p1", "+"), atom("k2", "2"), atom("yy", "y", { glue: true }), op("eq", "="), atom("r5", "5")])
const R1 = () => row([atom("k2", "2"), atom("yy", "y", { glue: true }), op("eq", "="), atom("r5", "5"), op("m1", "-"), atom("a3", "3x")])
const R2 = () => row([atom("yy", "y"), op("eq", "="), frac("fr", row([atom("r5", "5"), op("m1", "-"), atom("a3", "3x")]), atom("k2", "2"))])
const R3 = () => stack("r3", R2(), row([op("eq2", "="), atom("q1", "2.5"), op("m2", "-"), atom("q2", `${Y("1.5")}x`)]))

// s25_12 Q17(a)
const L17 = plane(-2, 6, -3, 4)
const l17 = (): Line => lineMC("L", -0.6, 2, { at: -9, name: "L" })
const P0 = () => row([atom("a5", "5"), atom("ay", "y", { glue: true }), op("p1", "+"), atom("b3", "3x"), op("eq", "="), atom("c10", "10")])
const P1 = () => row([atom("a5", "5"), atom("ay", "y", { glue: true }), op("eq", "="), atom("c10", "10"), op("m1", "-"), atom("b3", "3x")])
const P2 = () => row([atom("ay", "y"), op("eq", "="), frac("fr", row([atom("c10", "10"), op("m1", "-"), atom("b3", "3x")]), atom("a5", "5"))])
const Q17A = "The equation of line $L$ is $5y + 3x = 10$.\n(a) Rearrange $5y + 3x = 10$ to make $y$ the subject."
// w23_21 Q3(a)
const L3 = plane(-3, 7, -3, 3)
const l3 = (): Line => lineMC("L", 0.25, -1.25, { at: -9, name: "L" })
const T0 = () => row([atom("a4", "4"), atom("ay", "y", { glue: true }), op("eq", "="), atom("bx", "x"), op("m1", "-"), atom("c5", "5")])
const T1 = () => row([atom("ay", "y"), op("eq", "="), frac("fr", row([atom("bx", "x"), op("m1", "-"), atom("c5", "5")]), atom("a4", "4"))])
const W3A = "(a) The equation of line $L$ is $4y = x - 5$.\n(i) Find the gradient of line $L$.\n(ii) Find the coordinates of the point where line $L$ crosses the $y$-axis."
// s14_11 Q21(a)
const L21 = plane(-2, 4, -2, 5)
const l21 = (o: { pts?: Pt[] } = {}) => L21({ lines: [lineMC("l", -1.5, 3, { at: -9 })], pts: o.pts })
const S21A = "(a) The line $2y = 6 - 3x$ meets the $y$-axis at $A$ and the $x$-axis at $B$.\nWrite down\n(i) the coordinates of $A$ and $B$,\n(ii) the gradient of the line."
// s12_11 Q20
const L20 = plane(-4, 4, -3, 9)
const l20 = (o: { lit?: string[]; at?: number } = {}): Line[] => [
  lineMC("L1", 2, 4, { at: o.at ?? -9, name: "1", glow: o.lit?.includes("L1") }),
  lineMC("L2", -1, 2, { at: o.at ?? -9, name: "2", glow: o.lit?.includes("L2") }),
  lineMC("L3", 2, -1, { at: o.at ?? -9, name: "3", glow: o.lit?.includes("L3") }),
  lineMC("L4", 1.5, 4, { at: o.at ?? -9, name: "4", glow: o.lit?.includes("L4") }),
]
const S20 = "Here are the equations of four straight lines.\nLine 1: $y = 2x + 4$\nLine 2: $y = 2 - x$\nLine 3: $y = 2x - 1$\nLine 4: $2y - 8 = 3x$\n(b) Which two lines intersect the $y$-axis at the same point?"
const S20c = "Here are the equations of four straight lines.\nLine 1: $y = 2x + 4$\nLine 2: $y = 2 - x$\nLine 3: $y = 2x - 1$\nLine 4: $2y - 8 = 3x$\n(c) Which line passes through the points $(1, 1)$ and $(-3, 5)$?"
// s20_12 Q24(a)
const L24 = plane(-9, 3, -2, 8)
const l24 = (o: { pts?: Pt[] } = {}) => L24({ lines: [lineAB("l", [2.5, 0], [-2.5, 10 / 3], { at: -9 })], pts: o.pts })
const S24A = "$P$ is the point $(h, 7)$.\n$P$ lies on the line $3y + 2x = 5$.\n(a) Find the value of $h$."

const MOVE = "Moving across does the opposite."
const REARR: Beat[] = [
  watch("r-not", "The line $3x + 2y = 5$ is not written as $y = \\ldots$", S => { keys(S); R({ lines: [rLine()] })(S); show(R0)(S) }, 4.4),
  pickBeat("r-guess", "Is its gradient $3$? Have a guess.", S => { keys(S); R({ lines: [rLine()] })(S); show(R0)(S) }, {
    options: ["Yes", "No"], answer: 1, guess: true,
  }),
  watch("r-why", "No. We can only read the gradient once $y$ is on its own.", S => { keys(S); R({ lines: [rLine()], tris: [stepAB("t", [-1, 4], [1, 1], { runTex: "2", riseTex: "-3", at: 0.3 })] })(S); show(R0)(S) }, 4.8),
  crossBeat("r-move1", "Move the $3x$ over to the other side.", S => { keys(S); R({ lines: [rLine()] })(S); show(R0)(S) }, {
    ids: ["a3"], label: "3x", options: ["$-3x$", "$+3x$", "$\\div 3x$"], answer: 0, notes: { 1: MOVE, 2: "It is added on this side, so it is taken away over there." },
    then: S => { S.eqFn = R1 },
  }),
  crossBeat("r-move2", "Now the $2$ that multiplies $y$.", S => { keys(S); R({ lines: [rLine()] })(S); show(R1)(S) }, {
    ids: ["k2"], label: "2", options: ["$\\div 2$", "$\\times 2$", "$-2$"], answer: 0, notes: { 1: MOVE, 2: "The $2$ multiplies $y$, so it divides." },
    then: S => { S.eqFn = R2 },
  }),
  watch("r-split", "Dividing each part by $2$ gives $y = 2.5 - 1.5x$.", S => { keys(S); R({ lines: [rLine()] })(S); show(R3)(S) }, 5),
  ask("r-m", "So what is the gradient of this line?", S => { keys(S); R({ lines: [rLine()] })(S); show(R3)(S) }, {
    answer: -1.5, calc: true, neg: true, dec: true,
    form: (S2, box) => stack("rr", S2.h < 700 ? row([atom("yy", "y"), op("eq", "="), atom("q1", "2.5"), op("m2", "-"), atom("q2", `${Y("1.5")}x`)]) : R3(), row([atom("gl", Y("m")), op("ge", "="), box])),
    slips: [{ v: "1.5", say: "Keep the minus sign. It is $-1.5x$." }, { v: "3", say: "That is the $3$ from before. Read it from $y = 2.5 - 1.5x$." }, { v: "2.5", say: "That is $c$, the number on its own." }],
    walk: [{ say: "Now $y$ is on its own.", show: glowEq("q2", "m2") }, { say: "The gradient is the number with $x$, with its sign." }],
  }),
  ...inQuestion(Q17A, [
    qIntro("x1-intro", S => { keys(S); L17({ lines: [l17()] })(S); show(P0)(S) }),
    crossBeat("x1-a", "Move the $3x$ across.", S => { keys(S); L17({ lines: [l17()] })(S); show(P0)(S) }, {
      ids: ["b3", "p1"], label: "+3x", options: ["$-3x$", "$+3x$", "$\\div 3x$"], answer: 0, notes: { 1: MOVE, 2: "It is added, so over there it is taken away." },
      then: S => { S.eqFn = P1 },
    }),
    watch("x1-m1", "$5y = 10 - 3x$ on its own earns the first mark.", S => { keys(S); L17({ lines: [l17()] })(S); show(P1)(S) }, 4.2),
    crossBeat("x1-b", "Now the $5$ that multiplies $y$.", S => { keys(S); L17({ lines: [l17()] })(S); show(P1)(S) }, {
      ids: ["a5"], label: "5", options: ["$\\div 5$", "$\\times 5$", "$-5$"], answer: 0, notes: { 1: MOVE, 2: "The $5$ multiplies $y$, so it divides." },
      then: S => { S.eqFn = P2 },
    }),
    watch("x1-done", "So $y = \\frac{10 - 3x}{5}$, which is also $2 - \\frac{3}{5}x$.", S => { keys(S); L17({ lines: [l17()] })(S); show(() => stack("d", P2(), row([op("e2", "="), atom("q1", "2"), op("m2", "-"), atom("q2", "\\frac{3}{5}x")])))(S) }, 5.4),
  ]),
  ...inQuestion(W3A, [
    qIntro("x2-intro", S => { keys(S); L3({ lines: [l3()] })(S); show(T0)(S) }),
    crossBeat("x2-a", "Make $y$ the subject. Move the $4$ across.", S => { keys(S); L3({ lines: [l3()] })(S); show(T0)(S) }, {
      ids: ["a4"], label: "4", options: ["$\\div 4$", "$\\times 4$", "$-4$"], answer: 0, notes: { 1: MOVE, 2: "The $4$ multiplies $y$, so it divides." },
      then: S => { S.eqFn = T1 },
    }),
    ask("x2-m", "(i) What is the gradient of line $L$?", S => { keys(S); L3({ lines: [l3()] })(S); show(T1)(S) }, {
      answer: 0.25, calc: true, neg: true, dec: true, typed: "1÷4",
      form: (_S, box) => stack("w", T1(), row([atom("gl", Y("m")), op("ge", "="), box])),
      slips: [{ v: "1", say: "Each part is divided by $4$, so the $x$ is $\\frac{1}{4}x$." }, { v: "4", say: "That is upside down. $\\frac{x}{4}$ is $\\frac{1}{4}x$." }],
      walk: [{ say: "$\\frac{x - 5}{4}$ is $\\frac{x}{4} - \\frac{5}{4}$.", show: glowEq("fr") }, { say: "The gradient is what multiplies $x$." }],
    }),
    askCoord("x2-c", "(ii) Where does $L$ cross the $y$-axis?", S => { keys(S); L3({ lines: [l3()] })(S); show(T1)(S) }, {
      x: 0, y: -1.25, dec: true,
      above: () => T1(),
      slip: (a, b) => (a === 0 && b === -5 ? "That is $-5$ before dividing. Divide it by $4$ too." : a === 0 && b === 1.25 ? "Check the sign. It is $-\\frac{5}{4}$." : a === -1.25 ? "On the $y$-axis $x = 0$. Swap them round." : undefined),
      walk: [{ say: "On the $y$-axis, $x = 0$." }, { say: "Put $x = 0$ in, so $y = \\frac{0 - 5}{4}$." }],
    }),
  ]),
  ...inQuestion(S21A, [
    qIntro("x3-intro", S => { keys(S); l21()(S); show(() => row([atom("a2", "2y"), op("eq", "="), atom("b6", "6"), op("m", "-"), atom("c3", "3x")]))(S) }),
    askCoord("x3-a", "On the $y$-axis $x = 0$. What are the coordinates of $A$?", S => { keys(S); l21()(S) }, {
      x: 0, y: 3, lead: "A",
      above: () => row([atom("a2", "2y"), op("eq", "="), atom("b6", "6"), op("m", "-"), atom("c3", "3 \\times 0")]),
      slip: (a, b) => (a === 0 && b === 6 ? "That is $2y$. Divide by $2$ to get $y$." : a === 3 && b === 0 ? "That is the wrong way round. $x$ comes first." : undefined),
      walk: [{ say: "Put $x = 0$ in, so $2y = 6$.", show: glowEq("c3") }, { say: "Then $y = 6 \\div 2$." }],
      then: S => { l21({ pts: [dot("A", 0, 3, { tex: named("A", 0, 3), side: "e", col: YELLOW })] })(S) },
    }),
    askCoord("x3-b", "On the $x$-axis $y = 0$. What are the coordinates of $B$?", S => { keys(S); l21({ pts: [dot("A", 0, 3, { tex: named("A", 0, 3), side: "e" })] })(S) }, {
      x: 2, y: 0, lead: "B",
      above: () => row([atom("a2", "2 \\times 0"), op("eq", "="), atom("b6", "6"), op("m", "-"), atom("c3", "3x")]),
      slip: (a, b) => (a === 0 && b === 2 ? "That is the wrong way round. $x$ comes first." : a === 6 && b === 0 ? "$3x = 6$, so $x = 2$." : undefined),
      walk: [{ say: "Put $y = 0$ in, so $0 = 6 - 3x$ and $3x = 6$.", show: glowEq("a2") }, { say: "Then $x = 6 \\div 3$." }],
      then: S => { l21({ pts: [dot("A", 0, 3, { tex: named("A", 0, 3), side: "e" }), dot("B", 2, 0, { tex: named("B", 2, 0), side: "ne", col: YELLOW })] })(S) },
    }),
    askGrad("x3-g", "(ii) Use $A$ and $B$ to find the gradient.", S => { keys(S); l21({ pts: [dot("A", 0, 3, { tex: named("A", 0, 3), side: "e" }), dot("B", 2, 0, { tex: named("B", 2, 0), side: "ne" })] })(S); S.graph!.tris = [{ id: "t", a: [0, 0], b: [0, 0], from: "A", to: "B", runCol: BLUE, riseCol: PINK, arrows: true, auto: true, t0: S.time + 0.2 }] }, {
      rise: -3, run: 2, above: () => gradRule(),
      walk: [{ say: `From $A$ to $B$ the rise is $${Y(-3)}$.` }, { say: `The run is $${X(2)}$. Divide the rise by the run.` }],
    }),
  ]),
  ...inQuestion(S20, [
    qIntro("x4-intro", S => { keys(S); L20({ lines: l20({ at: 0.4 }) })(S) }),
    watch("x4-l4", "Line 4 needs $y$ on its own first. $2y = 3x + 8$, so $y = 1.5x + 4$.", S => {
      keys(S); L20({ lines: l20({ lit: ["L4"] }) })(S)
      S.eqFn = S2 => (S2.h < 700 ? yEq(1.5, 4, { id: "z" }) : stack("l5", row([atom("c", "2y"), op("e2", "="), atom("d", "3x + 8")]), yEq(1.5, 4, { id: "z" }))); look(S, ["eq"])
    }, 6),
    pickBeat("x4-b", "Which two lines cross the $y$-axis at the same point?", S => { keys(S); L20({ lines: l20() })(S); show(() => yEq(1.5, 4, { id: "z" }))(S) }, {
      options: ["Lines 1 and 3", "Lines 1 and 4", "Lines 2 and 4"], answer: 1,
      notes: { 0: "Lines 1 and 3 have the same gradient, $2$. Look at the numbers on their own: $4$ and $-1$.", 2: "Line 2 crosses at $2$, and Line 4 at $4$." },
      then: S => { L20({ lines: l20({ lit: ["L1", "L4"] }), pts: [dot("c4", 0, 4, { col: YELLOW, ring: YELLOW })] })(S) },
    }),
  ]),
  ...inQuestion(S20c, [
    qIntro("x5-intro", S => { keys(S); L20({ lines: l20(), pts: [dot("u", 1, 1, { tex: coord(1, 1), side: "e", col: YELLOW }), dot("v", -3, 5, { tex: coord(-3, 5), side: "e", col: YELLOW })] })(S) }),
    pickBeat("x5-c", "Put the points in. Which line do they both fit?", S => { keys(S); L20({ lines: l20(), pts: [dot("u", 1, 1, { tex: coord(1, 1), side: "e", col: YELLOW }), dot("v", -3, 5, { tex: coord(-3, 5), side: "e", col: YELLOW })] })(S) }, {
      options: ["Line 1", "Line 2", "Line 3", "Line 4"], answer: 1,
      notes: { 0: "For $(1, 1)$, $2 \\times 1 + 4 = 6$, not $1$.", 2: "For $(-3, 5)$, $2 \\times (-3) - 1 = -7$, not $5$.", 3: "For $(1, 1)$, $1.5 \\times 1 + 4 = 5.5$, not $1$." },
      then: S => { L20({ lines: l20({ lit: ["L2"] }), pts: [dot("u", 1, 1, { tex: coord(1, 1), side: "e", col: YELLOW }), dot("v", -3, 5, { tex: coord(-3, 5), side: "e", col: YELLOW })] })(S); show(() => stack("t", row([atom("a", Y(1)), op("e", "="), atom("b", `2 - ${X(1)}`)]), row([atom("c", Y(5)), op("e2", "="), atom("d", `2 - (${X(-3)})`)])))(S) },
    }),
  ]),
  ...inQuestion(S24A, [
    qIntro("x6-intro", S => { keys(S); l24()(S) }),
    watch("x6-in", "$P$ is on the line, so its coordinates fit. Put in $y = 7$.", S => {
      keys(S); l24({ pts: [dot("P", -8, 7, { tex: "P", side: "ne", col: PINK, ring: PINK })] })(S)
      show(() => row([atom("a", `3 \\times ${Y(7)}`), op("p", "+"), atom("b", `2${X("h")}`), op("e", "="), atom("c", "5")]))(S)
    }, 5),
    ask("x6-2h", "So what is $2h$?", S => { keys(S); l24({ pts: [dot("P", -8, 7, { tex: "P", side: "ne", col: PINK })] })(S) }, {
      answer: -16, calc: true, neg: true,
      above: () => row([atom("a", "21"), op("p", "+"), atom("b", `2${X("h")}`), op("e", "="), atom("c", "5")]),
      form: (_S, box) => row([atom("ql", `2${X("h")}`), op("qe", "="), box]),
      slips: [{ v: "16", say: "$5 - 21$ is negative." }, { v: "26", say: "Moving $21$ across takes it away, so it is $5 - 21$." }],
      walk: [{ say: "Move the $21$ across.", show: glowEq("a") }, { say: "It becomes $-21$, so it is $5 - 21$." }],
    }),
    ask("x6-h", "And so what is $h$?", S => { keys(S); l24({ pts: [dot("P", -8, 7, { tex: "P", side: "ne", col: PINK })] })(S) }, {
      answer: -8, calc: true, neg: true,
      above: () => row([atom("ql", `2${X("h")}`), op("qe", "="), atom("qv", "-16")]),
      form: (_S, box) => row([atom("hl", X("h")), op("he", "="), box]),
      slips: [{ v: "8", say: "Keep the minus sign. It is $-16 \\div 2$." }, { v: "−32", say: "The $2$ multiplies $h$, so it divides." }],
      walk: [{ say: "The $2$ multiplies $h$.", show: glowEq("ql") }, { say: "So divide $-16$ by $2$." }],
      then: S => { l24({ pts: [dot("P", -8, 7, { tex: named("P", -8, 7), side: "ne", col: YELLOW })] })(S) },
    }),
    watch("x6-mark", "Writing $3 \\times 7 + 2h = 5$ earns the first mark.", S => { keys(S); l24({ pts: [dot("P", -8, 7, { tex: named("P", -8, 7), side: "ne" })] })(S); show(() => row([atom("a", `3 \\times ${Y(7)}`), op("p", "+"), atom("b", `2${X("h")}`), op("e", "="), atom("c", "5")]))(S) }, 4.4),
  ]),
]

// ── 5. Lines like x = 3 ──────────────────────────────────────────────────

const V = plane(-4, 5, -4, 5)
const FOUR = (o: { lit?: string; at?: number } = {}): Line[] => [
  lineX("x2", 2, { at: o.at ?? -9, glow: o.lit === "x2" }), lineX("xm2", -2, { at: o.at ?? -9, glow: o.lit === "xm2" }),
  lineAB("y2", [0, 2], [1, 2], { at: o.at ?? -9, glow: o.lit === "y2" }), lineAB("ym1", [0, -1], [1, -1], { at: o.at ?? -9, glow: o.lit === "ym1" }),
]
// s25_13 Q6(b): the paper's grid, A (3, −3), B (0, 3), C (0, 5), AB drawn, D (3, 6) plotted in part (a)
const Q6 = plane(-4, 6, -4, 8)
const q6Pts = (): Pt[] => [dot("A", 3, -3, { tex: "A", side: "se", cross: true }), dot("B", 0, 3, { tex: "B", side: "ne", cross: true }), dot("C", 0, 5, { tex: "C", side: "ne", cross: true }), dot("D", 3, 6, { tex: "D", side: "ne", cross: true })]
const q6 = (o: { lines?: Line[]; tris?: Tri[]; ring?: boolean } = {}) => Q6({ pts: q6Pts(), lines: [seg("ab", [0, 3], [3, -3], { at: -9 }), ...(o.lines ?? [])], tris: o.tris })
const Q6B = "Point $A$, point $B$ and point $C$ are plotted on the grid.\n(b) Find the equation of the line\n(i) $BC$\n(ii) $AB$."

const UPRIGHT: Beat[] = [
  watch("v-x", `Every point on this upright line has $x = ${X(3)}$.`, S => { keys(S); V({ lines: [lineX("l", 3, { at: 0.2 })], pts: [-2, 0, 4].map((y, i) => dot(`v${i}`, 3, y, { tex: coord(3, y), side: "e", col: YELLOW, at: 0.6 + i * 0.5 })) })(S) }, 5),
  watch("v-xname", "So its equation is $x = 3$.", S => { keys(S); V({ lines: [lineX("l", 3, { at: -9, glow: true })] })(S); show(() => row([atom("xl", X("x")), op("xe", "="), atom("xv", "3")]))(S) }, 3.6),
  watch("v-y", `Every point on this flat line has $y = ${Y(2)}$, so its equation is $y = 2$.`, S => { keys(S); V({ lines: [lineAB("l", [0, 2], [1, 2], { at: 0.2 })], pts: [-3, 1, 4].map((x, i) => dot(`v${i}`, x, 2, { tex: coord(x, 2), side: "n", col: YELLOW, at: 0.6 + i * 0.5 })) })(S); show(() => row([atom("yl", Y("y")), op("ye", "="), atom("yv", "2")]))(S) }, 5.4),
  tapGraph("v-t1", "Tap the line $x = -2$.", S => { keys(S); V({ lines: FOUR({ at: 0.2 }), tap: "line", want: ["xm2:0"] })(S) }, {
    check: (_S, h) => (h.line === "xm2" ? true : h.line === "x2" ? "That is $x = 2$. Negative $x$ is to the left." : "That line is flat, so it is $y = \\ldots$ An $x = \\ldots$ line is upright."),
    then: S => { V({ lines: FOUR({ lit: "xm2" }) })(S) },
    walk: [{ say: "$x = -2$ is upright, and every point on it has $x = -2$." }],
  }),
  tapGraph("v-t2", "Tap the line $y = -1$.", S => { keys(S); V({ lines: FOUR(), tap: "line", want: ["ym1:0"] })(S) }, {
    check: (_S, h) => (h.line === "ym1" ? true : h.line === "y2" ? "That is $y = 2$. Negative $y$ is below the $x$-axis." : "That line is upright, so it is $x = \\ldots$ A $y = \\ldots$ line is flat."),
    then: S => { V({ lines: FOUR({ lit: "ym1" }) })(S) },
    walk: [{ say: "$y = -1$ is flat, and every point on it has $y = -1$." }],
  }),
  watch("v-axis", "The $y$-axis itself is the line $x = 0$, and the $x$-axis is $y = 0$.", S => { keys(S); V({ lines: [lineX("ya", 0, { col: BLUE, glow: true, at: 0.2 }), lineAB("xa", [0, 0], [1, 0], { col: PINK, glow: true, at: 0.8 })] })(S) }, 5),
  ...inQuestion(Q6B, [
    qIntro("x7-intro", S => { keys(S); q6()(S) }),
    pickBeat("x7-bc", "(i) What is the equation of the line $BC$?", S => { keys(S); q6({ lines: [seg("bc", [0, 3], [0, 5], { at: 0.2, glow: true, w: 3.4 })] })(S) }, {
      options: ["$x = 0$", "$y = 0$", "$y = 3$", "$x = 3$"], answer: 0,
      notes: { 1: "$y = 0$ is the $x$-axis, which is flat. $BC$ is upright.", 2: "$B$ is at $y = 3$, but $C$ is at $y = 5$. What is the same for both?", 3: "$BC$ is on the $y$-axis, where $x$ is $0$." },
    }),
  ]),
]

// ── 6. Finding the equation ──────────────────────────────────────────────

// w25_21 Q16(a): A (3, −2), B (5, 4)
const W16 = plane(-1, 7, -3, 6)
const w16Pts = (): Pt[] => [dot("A", 3, -2, { tex: named("A", 3, -2), side: "e" }), dot("B", 5, 4, { tex: named("B", 5, 4), side: "nw" })]
const w16 = (o: { tris?: Tri[]; ring?: boolean } = {}) => W16({ pts: w16Pts().map(p => (o.ring && p.id === "B" ? { ...p, ring: YELLOW } : p)), lines: [lineAB("l", [3, -2], [5, 4], { at: -9 })], tris: o.tris })
const W16A = "$A$ is the point $(3, -2)$ and $B$ is the point $(5, 4)$.\n(a) Find the equation of the line $AB$.\nGive your answer in the form $y = mx + c$."
// s17_12 Q16(a): A (0, 3), B (1, 5)
const S17 = plane(-2, 4, -1, 8)
const s17 = () => S17({ pts: [dot("A", 0, 3, { tex: named("A", 0, 3), side: "nw" }), dot("B", 1, 5, { tex: named("B", 1, 5), side: "e" })], lines: [lineAB("l", [0, 3], [1, 5], { at: -9 })] })
const S17A = "$A$ is the point $(0, 3)$, $B$ is the point $(1, 5)$ and $C$ is the point $(p, -1)$.\n(a) Find the equation of the line $AB$."
// w23_21 Q3(b)(ii): A (4, 5), B (−2, 8)
const W23 = plane(-3, 6, -1, 9)
const w23 = (o: { tris?: Tri[] } = {}) => W23({ pts: [dot("A", 4, 5, { tex: named("A", 4, 5), side: "ne" }), dot("B", -2, 8, { tex: named("B", -2, 8), side: "ne" })], lines: [lineAB("l", [4, 5], [-2, 8], { at: -9 })], tris: o.tris })
const W23B = "(b) $A$ is the point $(4, 5)$ and $B$ is the point $(-2, 8)$.\n(ii) Find the equation of line $AB$.\nGive your answer in the form $y = mx + c$."
// s11_21 Q2(b): C (10, 15), D (−8, −21), a grid every 5
const S11 = plane(-10, 15, -25, 20, 5)
const s11Pts = (more: Pt[] = []): Pt[] => [dot("C", 10, 15, { tex: named("C", 10, 15), side: "e" }), dot("D", -8, -21, { tex: named("D", -8, -21), side: "s" }), ...more]
const s11 = (o: { pts?: Pt[]; tris?: Tri[] } = {}) => S11({ pts: s11Pts(o.pts), lines: [lineAB("l", [10, 15], [-8, -21], { at: -9 })], tris: o.tris })
const S11B = "(b) $C$ and $D$ have coordinates $(10, 15)$ and $(-8, -21)$.\n(i) Find the equation of the line $CD$ in the form $y = mx + c$.\n(ii) Does the point $(-2, -9)$ lie on the line $CD$?\nShow your working to justify your answer."

const lineWalk = (m: string, c: string): Walk => [{ say: `The gradient is $${Y(m)}$.`, show: glowEq("gv") }, { say: `It crosses the $y$-axis at $${C(c)}$.`, show: glowEq("hv") }, { say: `Write $y = ${Y("m")}x + ${C("c")}$ with those in.` }]

const FIND: Beat[] = [
  watch("f-two", "To write a line's equation, we need its gradient and where it crosses the $y$-axis.", S => { keys(S); q6()(S); show(() => row([atom("fy", "y"), op("fe", "="), atom("fm", `${Y("m")}x`), op("fs", "+"), atom("fc", C("c"))]))(S) }, 5),
  ...inQuestion(Q6B, [
    qIntro("x8-intro", S => { keys(S); q6()(S) }),
    watch("x8-c", `$AB$ crosses the $y$-axis at $B$, where $y = 3$. So $c = ${C(3)}$.`, S => { keys(S); Q6({ pts: q6Pts().map(p => (p.id === "B" ? { ...p, ring: YELLOW } : p)), lines: [seg("ab", [0, 3], [3, -3], { at: -9 })] })(S); show(() => row([atom("fy", "y"), op("fe", "="), atom("fm", `${Y("m")}x`), op("fs", "+"), atom("fc", C(3))]))(S) }, 5),
    askGrad("x8-m", "Now work out the gradient of $AB$.", S => { keys(S); q6({ tris: [{ id: "t", a: [0, 3], b: [3, -3], runCol: BLUE, riseCol: PINK, arrows: true, at: 0.2 }] })(S) }, {
      rise: -6, run: 3, above: () => row([atom("fy", "y"), op("fe", "="), atom("fm", `${Y("m")}x`), op("fs", "+"), atom("fc", C(3))]),
      walk: [{ say: `From $B$ to $A$ the rise is $${Y(-6)}$.` }, { say: `The run is $${X(3)}$. Divide the rise by the run.` }],
    }),
    askAlg("x8-eq", "So what is the equation of $AB$?", S => { keys(S); q6({ tris: [{ id: "t", a: [0, 3], b: [3, -3], runCol: BLUE, riseCol: PINK, arrows: true, runTex: "3", riseTex: "-6", at: -9 }] })(S) }, {
      target: "−2x+3", vars: ["x"], form: "any", lead: "y",
      above: () => row([atom("gm", Y("m")), op("ge", "="), atom("gv", "-2"), atom("gs", "\\quad"), atom("hc", C("c")), op("he", "="), atom("hv", "3")]),
      notes: lineNotes(-2, 3),
      walk: lineWalk("-2", "3"),
    }),
    watch("x8-mark", "The gradient on its own, or $y = mx + 3$, earns one mark.", S => { keys(S); q6()(S); show(() => yEq(-2, 3))(S) }, 4.4),
  ]),
  ...inQuestion(W16A, [
    qIntro("x9-intro", S => { keys(S); w16()(S) }),
    askGrad("x9-m", "First, the gradient of $AB$.", S => { keys(S); w16({ tris: [stepPts("t", "A", "B", { at: 0.2 })] })(S) }, {
      rise: 6, run: 2,
      walk: [{ say: `The rise is $${Y("4 - (-2)")}$.` }, { say: `The run is $${X("5 - 3")}$. Divide the rise by the run.` }],
    }),
    watch("x9-cin", "So $y = 3x + c$. The line crosses the $y$-axis off this grid, so we put in a point to find $c$.", S => { keys(S); w16({ ring: true })(S); show(() => row([atom("ly", "y"), op("le", "="), atom("lm", `${Y(3)}x`), op("ls", "+"), atom("lc", C("c"))]))(S) }, 6),
    ask("x9-c", `$B$ is $(5, 4)$, so $${Y(4)} = 3 \\times ${X(5)} + c$. What is $c$?`, S => { keys(S); w16({ ring: true })(S) }, {
      answer: -11, calc: true, neg: true,
      above: () => row([atom("a", Y(4)), op("e", "="), atom("b", "15"), op("p", "+"), atom("c", C("c"))]),
      form: (_S, box) => row([atom("cl", C("c")), op("ce", "="), box]),
      slips: [{ v: "11", say: "$4 - 15$ is negative." }, { v: "19", say: "Moving $15$ across takes it away, so it is $4 - 15$." }],
      walk: [{ say: "Move the $15$ across.", show: glowEq("b") }, { say: "It becomes $-15$, so it is $4 - 15$." }],
    }),
    askAlg("x9-eq", "So what is the equation of $AB$?", S => { keys(S); w16()(S) }, {
      target: "3x−11", vars: ["x"], form: "any", lead: "y",
      above: () => row([atom("gm", Y("m")), op("ge", "="), atom("gv", "3"), atom("gs", "\\quad"), atom("hc", C("c")), op("he", "="), atom("hv", "-11")]),
      notes: lineNotes(3, -11),
      walk: lineWalk("3", "-11"),
    }),
    watch("x9-mark", "The gradient earns one mark, putting in a point another, and $y = 3x - 11$ the third.", S => { keys(S); w16()(S); show(() => yEq(3, -11))(S) }, 5),
  ]),
  ...inQuestion(S17A, [
    qIntro("x10-intro", S => { keys(S); s17()(S) }),
    askAlg("x10-eq", "Find the equation of the line $AB$.", S => { keys(S); s17()(S) }, {
      target: "2x+3", vars: ["x"], form: "any", lead: "y",
      notes: lineNotes(2, 3),
      walk: [{ say: `$A$ is on the $y$-axis, so $c = ${C(3)}$.`, show: S => { S17({ pts: [dot("A", 0, 3, { tex: named("A", 0, 3), side: "nw", ring: YELLOW }), dot("B", 1, 5, { tex: named("B", 1, 5), side: "e" })], lines: [lineAB("l", [0, 3], [1, 5], { at: -9 })] })(S) } },
        { say: `From $A$ to $B$ is $${X(1)}$ across and $${Y(2)}$ up, so the gradient is $${Y(2)}$.`, show: S => { S17({ pts: [dot("A", 0, 3, { tex: named("A", 0, 3), side: "nw" }), dot("B", 1, 5, { tex: named("B", 1, 5), side: "e" })], lines: [lineAB("l", [0, 3], [1, 5], { at: -9 })], tris: [stepPts("t", "A", "B", { auto: true, at: 0 })] })(S) } },
        { say: `Write $y = ${Y("m")}x + ${C("c")}$ with those in.` }],
    }),
  ]),
  ...inQuestion(W23B, [
    qIntro("x11-intro", S => { keys(S); w23()(S) }),
    askGrad("x11-m", "First, the gradient of $AB$.", S => { keys(S); w23({ tris: [{ id: "t", a: [4, 5], b: [-2, 8], runCol: BLUE, riseCol: PINK, arrows: true, at: 0.2 }] })(S) }, {
      rise: 3, run: -6,
      walk: [{ say: `From $A$ to $B$ the rise is $${Y("8 - 5")}$.` }, { say: `The run is $${X("-2 - 4")}$. Divide the rise by the run.` }],
    }),
    ask("x11-c", `Put in $A(4, 5)$, so $${Y(5)} = -\\frac{1}{2} \\times ${X(4)} + c$. What is $c$?`, S => { keys(S); w23()(S) }, {
      answer: 7, calc: true, neg: true,
      above: () => row([atom("a", Y(5)), op("e", "="), atom("b", "-2"), op("p", "+"), atom("c", C("c"))]),
      form: (_S, box) => row([atom("cl", C("c")), op("ce", "="), box]),
      slips: [{ v: "3", say: "Moving $-2$ across adds $2$, so it is $5 + 2$." }],
      walk: [{ say: "Move the $-2$ across.", show: glowEq("b") }, { say: "It becomes $+2$, so it is $5 + 2$." }],
    }),
    askAlg("x11-eq", "So what is the equation of $AB$?", S => { keys(S); w23()(S) }, {
      target: "−0.5x+7", vars: ["x"], form: "any", lead: "y", algOps: ["÷", "."], under: { number: true },
      above: () => row([atom("gm", Y("m")), op("ge", "="), atom("gv", "-\\frac{1}{2}"), atom("gs", "\\quad"), atom("hc", C("c")), op("he", "="), atom("hv", "7")]),
      notes: lineNotes(-0.5, 7),
      walk: lineWalk("-\\frac{1}{2}", "7"),
    }),
  ]),
  ...inQuestion(S11B, [
    qIntro("x12-intro", S => { keys(S); s11()(S) }),
    askGrad("x12-m", "First, the gradient of $CD$.", S => { keys(S); s11({ tris: [{ id: "t", a: [-8, -21], b: [10, 15], runCol: BLUE, riseCol: PINK, arrows: true, at: 0.2 }] })(S) }, {
      rise: 36, run: 18,
      walk: [{ say: `From $D$ to $C$ the rise is $${Y("15 - (-21)")}$.` }, { say: `The run is $${X("10 - (-8)")}$. Divide the rise by the run.` }],
    }),
    ask("x12-c", `Put in $C(10, 15)$, so $${Y(15)} = 2 \\times ${X(10)} + c$. What is $c$?`, S => { keys(S); s11()(S) }, {
      answer: -5, calc: true, neg: true,
      above: () => row([atom("a", Y(15)), op("e", "="), atom("b", "20"), op("p", "+"), atom("c", C("c"))]),
      form: (_S, box) => row([atom("cl", C("c")), op("ce", "="), box]),
      slips: [{ v: "5", say: "$15 - 20$ is negative." }],
      walk: [{ say: "Move the $20$ across.", show: glowEq("b") }, { say: "It becomes $-20$, so it is $15 - 20$." }],
    }),
    askAlg("x12-eq", "(i) So what is the equation of $CD$?", S => { keys(S); s11()(S) }, {
      target: "2x−5", vars: ["x"], form: "any", lead: "y",
      above: () => row([atom("gm", Y("m")), op("ge", "="), atom("gv", "2"), atom("gs", "\\quad"), atom("hc", C("c")), op("he", "="), atom("hv", "-5")]),
      notes: lineNotes(2, -5),
      walk: lineWalk("2", "-5"),
    }),
    pickBeat("x12-on", "(ii) Put $(-2, -9)$ in. Does it lie on the line?", S => {
      keys(S); s11({ pts: [dot("Q", -2, -9, { tex: coord(-2, -9), side: "e", col: YELLOW })] })(S)
      show(() => stack("q", yEq(2, -5), row([atom("qa", `2 \\times (${X(-2)}) - 5`), op("qe", "="), atom("qb", "?")])))(S)
    }, {
      options: ["Yes", "No"], answer: 0,
      notes: { 1: "$2 \\times (-2) - 5 = -9$, which is its $y$. It fits." },
      then: S => show(() => stack("q", yEq(2, -5), row([atom("qa", `2 \\times (${X(-2)}) - 5`), op("qe", "="), atom("qb", Y(-9)), atom("dc", `\\;{\\color{${GREEN}}\\checkmark}`)])))(S),
    }),
    watch("x12-mark", "The mark needs the working too. $2 \\times (-2) - 5 = -9$, so yes.", S => { keys(S); s11({ pts: [dot("Q", -2, -9, { tex: coord(-2, -9), side: "e", col: YELLOW, ring: YELLOW })] })(S); show(() => row([atom("qa", `2 \\times (${X(-2)}) - 5`), op("qe", "="), atom("qb", Y(-9))]))(S) }, 4.6),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a line's equation is the rule its points fit.",
    enter: S => {
      open(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "A point is on a line when its coordinates fit the equation.",
          `In $y = ${Y("m")}x + ${C("c")}$, $${Y("m")}$ is the gradient and $${C("c")}$ is where the line crosses the $y$-axis.`,
          "Rearrange to $y = \\ldots$ before reading $m$ and $c$.",
          "Upright lines are $x = k$, and flat lines are $y = k$.",
          "To find an equation, find the gradient, then put in a point to find $c$.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...POINTS, ...MC, ...DRAW, ...REARR, ...UPRIGHT, ...FIND, ...END]

const PARTS: [string, string][] = [
  ["e-line", "Points on a line"],
  ["k-m", "The equation $y = mx + c$"],
  ["d-intro", "Drawing a line"],
  ["r-not", "Rearranging"],
  ["v-x", "Lines like $x = 3$"],
  ["f-two", "Finding the equation"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
