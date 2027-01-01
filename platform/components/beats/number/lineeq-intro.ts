/**
 * Equation of a line, the first half: what an equation is, and what the
 * numbers in y = mx + c do.
 *
 * It builds the idea up. A rule for finding y gives points one at a time
 * (the student works them out, and they fly from the table to the grid),
 * then the points in between, and they make a line. The student drags a
 * point about: the line lights up in green exactly when the point's numbers
 * fit. They type points of their own, one of them off the grid. Then one
 * number is changed at a time: the number in front of x turns the line, the
 * number on its own slides it, and the equation follows every move. Last
 * they build lines to order, the equation they want always on the board.
 */

import { atom, row, op, type ENode } from "../equation"
import { type Scene, type Verdict, YELLOW, PINK, GREEN, later, isCompact } from "./scene"
import type { Vec } from "../geometry"
import { type Beat, look, watch, ask, askBoxes, multiBox, pickBeat, tapGraph, dragPt, stack } from "./kit"
import { speak } from "./openboard"
import { X, Y, nm, br, coord, plane, keys, pickRoom, glowEq, dot, grab, lattice, along, upDown, thru, lineMC, stepPts, paired, type Pt, type Line } from "./coord-kit"

export const W = (t: string) => `\\text{${t}}`
export const C = (t: string | number) => `{\\color{${YELLOW}}${t}}`
export const show = (f: () => ENode) => (S: Scene) => { S.eqFn = () => f(); look(S, ["eq"]) }

interface MCo { id?: string; lit?: "m" | "c"; /** the 1 of 1x and a + 0 are written too, while the student watches the numbers change */ full?: boolean; /** no number on its own yet */ noC?: boolean }
/** mx + c written out, m pink and c yellow (1x is x, a negative c gets a minus) */
const mcParts = (m: number | string, c: number | string, o: MCo = {}): ENode[] => {
  const p = o.id ?? "y", out: ENode[] = []
  const mt = typeof m === "string" ? m : !o.full && m === 1 ? "" : !o.full && m === -1 ? "-" : nm(m)
  if (m !== 0 || o.full) out.push(atom(`${p}m`, `${Y(mt)}x`, { pulse: o.lit === "m" }))
  if (o.noC) return out
  if (typeof c === "string") { out.push(op(`${p}s`, "+")); out.push(atom(`${p}c`, C(c), { pulse: o.lit === "c" })) }
  else if (c !== 0 || !out.length || o.full) {
    const bare = !out.length
    if (!bare) out.push(op(`${p}s`, c < 0 ? "-" : "+"))
    out.push(atom(`${p}c`, C(bare ? nm(c) : nm(Math.abs(c))), { pulse: o.lit === "c" }))
  }
  return out
}
/** y = mx + c */
export const yEq = (m: number | string, c: number | string, o: MCo = {}): ENode => row([atom(`${o.id ?? "y"}y`, "y"), op(`${o.id ?? "y"}e`, "="), ...mcParts(m, c, o)])

// ── 1. A rule makes a line ───────────────────────────────────────────────

const E1 = plane(-2, 6, -2, 11)
/** with a table over it the grid is shorter, so its squares stay big */
const E0 = plane(-1, 5, -2, 8)
const f1 = (x: number) => 2 * x + 1
/** y = 2x + 1, its x blue and its y pink, as the coordinates are */
const rule = (o: { y?: string; x?: string; eq?: string; lit?: boolean } = {}) => ({
  l: atom("ry", Y(o.y ?? "y"), { pulse: o.lit }), eq: op("re", o.eq ?? "=", { pulse: o.lit }),
  r: [...(o.x === undefined ? [atom("r2", "2", { pulse: o.lit }), atom("rx", X("x"), { glue: true, pulse: o.lit })] : [atom("r2", "2"), op("rt", "\\times"), atom("rx", X(o.x))]), op("rp", "+", { pulse: o.lit }), atom("r1", "1", { pulse: o.lit })] as ENode[],
})
const WIDE = 5.4
/** a tick just after what is right */
const TICK = (id: string): ENode => atom(id, "\\;\\checkmark", { col: GREEN })
const ruleEq = (lit = false): ENode => paired([rule({ lit })], WIDE)
/** Under the rule, the point's numbers put into it, and what the two sides come to. */
const fitRows = (x: number, y: number): ENode => {
  const on = Math.abs(y - f1(x)) < 1e-9, g = on ? { col: GREEN } : {}, eq = on ? "=" : "\\neq"
  return paired([
    rule(),
    { l: atom("fy", Y(nm(y))), eq: op("fe", eq), r: [atom("f2", "2"), op("ft", "\\times"), atom("fx", X(br(x))), op("fp", "+"), atom("f1", "1")] },
    { l: atom("gy", nm(y), g), eq: op("ge", eq, g), r: [atom("gv", nm(f1(x)), g), ...(on ? [TICK("gk")] : [])] },
  ], WIDE)
}
const l1 = (o: { at?: number; dur?: number; glow?: boolean | string } = {}): Line => ({ ...lineMC("l", 2, 1, { at: o.at ?? -9, dur: o.dur }), glow: o.glow })
const COLS = [0, 1, 2, 3]
const tab = (n: number, o: { lit?: number[]; ok?: number[] } = {}) => ({ xs: COLS.map(String), ys: COLS.map((x, i) => (i < n ? String(f1(x)) : null)), ...o, at: -9 })
/** The first `n` points of the rule on the grid, each from its column of the table. */
const pts1 = (n: number): Pt[] => COLS.slice(0, n).map(x => ({ ...dot(`p${x}`, x, f1(x), { col: YELLOW }), from: x }))
const grid1 = (S: Scene, n: number, o: { lit?: number[]; ok?: number[]; pts?: Pt[]; lines?: Line[]; tap?: string; typing?: boolean } = {}) => {
  E0({ pts: [...pts1(n), ...(o.pts ?? [])], lines: o.lines, tap: o.tap ? "grid" : undefined, want: o.tap ? [o.tap] : undefined })(S)
  const t = tab(n, { lit: o.lit, ok: o.ok })
  // (on a phone there is no room for the table over the keypad)
  if (!(isCompact(S) && o.typing)) S.graph!.table = { ...t, t0: -9 }
}
/** Put this x in, and type what y comes to. */
const askY = (i: number, text: string, slips: { v: string; say: string }[], after: string): Beat =>
  ask(`i-${i}`, text, S => { keys(S); grid1(S, i, { lit: [i], typing: true }) }, {
    answer: f1(i), calc: true,
    form: (S, box) => paired([...(isCompact(S) ? [] : [rule()]), { l: atom("py", Y("y")), eq: op("pe", "="), r: [atom("p2", "2"), op("pt", "\\times"), atom("px", X(i)), op("pp", "+"), atom("p1", "1")] }, { l: atom("qy", Y("y")), eq: op("qe", "="), r: [box] }], WIDE),
    slips,
    walk: [{ say: `Put $${X(i)}$ in place of $x$. First work out $2 \\times ${X(i)}$.`, show: glowEq("p2", "pt", "px") }, { say: "Then add $1$.", show: glowEq("pp", "p1") }],
    then: S => { grid1(S, i + 1, { ok: [i], typing: true }); speak(S, after) },
    wait: 4200,
  })

const onLine = (S: Scene, x: number, y: number) => { const l = S.graph?.lines.find(q => q.id === "l"); if (l) l.glow = Math.abs(y - f1(x)) < 1e-9 ? GREEN : undefined }
/** the places where the student has made the line light up */
const lit1 = (S: Scene) => (S.saved.lit1 as string[] | undefined) ?? []

/** What is in the boxes so far, put into the rule as it is typed. */
const typedFit = (S: Scene): ENode => {
  const inp = S.input, [a, b] = (inp?.boxes ?? ["", ""]).map(t => t.replace(/−/g, "-").replace(/-$/, "")), was = S.saved.tried as { x: number; y: number } | undefined
  const same = !!was && Number(a) === was.x && Number(b) === was.y && a !== "" && b !== ""
  const on = same && Math.abs(was.y - f1(was.x)) < 1e-9
  const top = rule()
  const boxes = row([atom("cb0", "("), multiBox(S, 0), atom("cc", ",\\,"), multiBox(S, 1), atom("cb1", ")")], 0.06)
  const put = paired([
    ...(isCompact(S) ? [] : [top]),
    {
      l: atom("fy", Y(b || "y")), eq: op("fe", same ? (on ? "=" : "\\neq") : "=", same ? {} : { col: a && b ? "#888780" : undefined }),
      r: [atom("f2", "2"), op("ft", "\\times"), atom("fx", X(a ? (a.startsWith("-") ? `(${a})` : a) : "x")), op("fp", "+"), atom("f1", "1"), ...(on ? [TICK("gk")] : [])],
    },
  ], WIDE)
  return stack("tf", put, boxes)
}
const typePoint = (id: string, text: string, typed: string, o: { far?: boolean; then: (S: Scene, x: number, y: number) => void }): Beat =>
  askBoxes(id, text, S => { keys(S); S.saved.tried = undefined; E1({ lines: [l1()] })(S) }, {
    n: 2, shape: "split", typed, answer: 99, together: true, boxNeg: [true, true], boxDec: [true, true],
    form: S => typedFit(S),
    check: (S, [x, y]): Verdict => {
      if (Number.isNaN(x) || Number.isNaN(y)) return { v: "wrong", say: "Type a number in both boxes." }
      const want = f1(x), on = Math.abs(y - want) < 1e-9, seen = x >= -2 && x <= 6 && y >= -2 && y <= 11
      S.saved.tried = { x, y }
      E1({ lines: [l1({ glow: on ? GREEN : undefined })], pts: seen ? [dot("T", x, y, { tex: coord(x, y), side: "se", col: YELLOW })] : [] })(S)
      if (!on) return { v: "wrong", say: Math.abs(x - f1(y)) < 1e-9 ? `That is the wrong way round. The $${X("x")}$ value comes first.` : `$${coord(x, y)}$ doesn't fit. When $x$ is $${X(nm(x))}$, $y$ is $${Y(nm(want))}$, not $${Y(nm(y))}$.` }
      if (o.far && seen) return { v: "notyet", say: `$${coord(x, y)}$ is on the line, but we can still see it on this grid. Try a much bigger $x$.` }
      return { v: "right" }
    },
    walk: o.far
      ? [{ say: "Choose a big number for $x$, like $50$." }, { say: "Put it in the equation to find its $y$." }]
      : [{ say: "Choose any number for $x$." }, { say: "Put it in the equation to find its $y$.", show: glowEq("f2", "ft", "fx", "fp", "f1") }],
    then: (S, [x, y]) => o.then(S, x, y), wait: 4600,
  })

// a second line, met the other way round: from its points to its equation
const f2 = (x: number) => 3 * x - 1
const COLS2 = [0, 1, 2, 3]
const l2 = (o: { at?: number; glow?: boolean | string } = {}): Line => ({ ...lineMC("l2", 3, -1, { at: o.at ?? -9 }), glow: o.glow })
const pts2 = (n: number, at = -9, step = 0): Pt[] => COLS2.slice(0, n).map((x, i) => dot(`s${x}`, x, f2(x), { col: YELLOW, at: at + i * step }))
const tab2 = (n: number, o: { lit?: number[]; ok?: number[] } = {}) => ({ xs: COLS2.map(String), ys: COLS2.map((x, i) => (i < n ? nm(f2(x)) : null)), ...o, t0: -9 })

export const RULE: Beat[] = [
  watch("i-rule", "Here is a rule for finding $y$. Double $x$, then add $1$.", S => {
    keys(S); E0()(S); S.graph!.table = { ...tab(0), t0: S.time + 0.4 }
    show(() => ruleEq())(S)
    later(S, 2, S2 => { S2.eqLit = ["r2", "rx"] }); later(S, 3.8, S2 => { S2.eqLit = ["rp", "r1"] }); later(S, 5.6, S2 => { S2.eqLit = [] })
  }, 5.6),
  askY(0, "When $x$ is $0$, what is $y$?", [{ v: "2", say: "$2 \\times 0$ is $0$, not $2$. Then add $1$." }, { v: "3", say: "$2 \\times 0$ is $0$, not $2$. Then add $1$." }, { v: "0", say: "That is $2 \\times 0$. Now add $1$." }], "So the point $(0, 1)$ goes on the grid."),
  askY(1, "Now $x$ is $1$. What is $y$?", [{ v: "2", say: "That is $2 \\times 1$. Now add $1$." }, { v: "4", say: "Double $x$ first, then add $1$." }], "The point $(1, 3)$ goes on the grid too."),
  askY(2, "Now $x$ is $2$. What is $y$?", [{ v: "4", say: "That is $2 \\times 2$. Now add $1$." }, { v: "6", say: "Double $x$ first, then add $1$." }], "And so does the point $(2, 5)$."),
  tapGraph("i-3", "Now $x$ is $3$. Tap where you think its point will go.", S => { keys(S); grid1(S, 3, { lit: [3], tap: "3,7" }); show(() => ruleEq())(S) }, {
    check: (_S, h) => (h.x === 3 && h.y === 7 ? true : h.x === 7 && h.y === 3 ? "That is the wrong way round. Go $3$ across first." : h.x !== 3 ? `There, $x$ is $${nm(h.x ?? 0)}$. Go to $3$ on the $x$-axis first.` : h.y === 6 ? "$2 \\times 3$ is $6$. Then add $1$." : "Work out $2 \\times 3 + 1$ to see how high it goes."),
    walk: [{ say: "Find $3$ on the $x$-axis." }, { say: "Then work out $2 \\times 3 + 1$ to see how high the point goes." }],
    then: S => { grid1(S, 4, { ok: [3] }); speak(S, "Yes, it goes at $(3, 7)$. The points are in a straight line.") },
    wait: 4200,
  }),
  ask("i-half", "Let's try a number in between. When $x$ is $1.5$, what is $y$?", S => { keys(S); grid1(S, 4, { typing: true }) }, {
    answer: 4, calc: true, dec: true,
    form: (S, box) => paired([...(isCompact(S) ? [] : [rule()]), { l: atom("py", Y("y")), eq: op("pe", "="), r: [atom("p2", "2"), op("pt", "\\times"), atom("px", X("1.5")), op("pp", "+"), atom("p1", "1")] }, { l: atom("qy", Y("y")), eq: op("qe", "="), r: [box] }], WIDE),
    slips: [{ v: "3", say: "That is $2 \\times 1.5$. Now add $1$." }, { v: "5", say: "Double $x$ first, then add $1$." }],
    walk: [{ say: "First work out $2 \\times 1.5$.", show: glowEq("p2", "pt", "px") }, { say: "Then add $1$.", show: glowEq("pp", "p1") }],
    then: S => { grid1(S, 4, { typing: true, pts: [dot("ph", 1.5, 4, { tex: coord(1.5, 4), side: "se", col: YELLOW, ring: YELLOW })] }); speak(S, "The point $(1.5, 4)$ is in line with the others.") },
    wait: 4200,
  }),
  watch("i-many", "Do this for every $x$, and the points make a straight line.", S => {
    keys(S)
    const more: Pt[] = []
    for (let k = -6; k <= 14; k++) { const x = k / 4; if (!COLS.includes(x)) more.push(dot(`m${k}`, x, f1(x), { col: YELLOW, at: 0.5 + (k + 6) * 0.15 })) }
    grid1(S, 4, { pts: more, lines: [l1({ at: 4, dur: 1.8 })] })
    show(() => ruleEq())(S)
  }, 6.4),
  watch("i-name", "$y = 2x + 1$ is called the *equation* of this line.", S => { keys(S); E1({ lines: [l1({ glow: true })], pts: pts1(4).map(p => ({ ...p, from: undefined })) })(S); show(() => ruleEq(true))(S) }, 4.6),
  dragPt("e-drag", "Drag $P$ along the line. Watch the numbers change.", S => {
    keys(S); E1({ lines: [l1({ glow: GREEN })], pts: [grab("P", 2, 5, along([0, 1], [1, 2], -1, 5), { tex: coord(2, 5), side: "nw" })], dragWant: { P: "4,9" } })(S)
    S.eqFn = S2 => { const p = S2.graph?.pts.find(q => q.id === "P"); return fitRows(p?.x ?? 2, p?.y ?? 5) }
    look(S, ["eq"])
  }, {
    live: (S, _id, x, y) => { const q = S.graph?.pts.find(p => p.id === "P"); if (q) q.tex = coord(x, y) },
    free: true, minPlay: 7,
  }),
  dragPt("i-free", "Drag $P$ to $3$ places where the line lights up.", S => {
    keys(S); S.saved.lit1 = []
    E1({ lines: [l1()], pts: [grab("P", 4, 6, lattice(-2, 6, -2, 11), { tex: coord(4, 6), side: "se" })], dragWant: { P: "3,7" } })(S)
    S.eqFn = S2 => { const p = S2.graph?.pts.find(q => q.id === "P"); return fitRows(p?.x ?? 4, p?.y ?? 6) }
    look(S, ["eq"])
  }, {
    live: (S, _id, x, y) => {
      const G = S.graph, q = G?.pts.find(p => p.id === "P"), was = lit1(S), key = `${x},${y}`
      if (!G || !q) return
      q.tex = coord(x, y)
      onLine(S, x, y)
      if (y !== f1(x) || was.includes(key)) return
      S.saved.lit1 = [...was, key]
      // it leaves a mark there, under the finger
      G.pts.unshift({ id: `f${key}`, x, y, col: GREEN, t0: S.time })
      const next = [[3, 7], [1, 3], [5, 11], [0, 1]].map(p => p.join()).find(k => !lit1(S).includes(k))
      if (next) G.dragWant = { P: next }
    },
    check: (S, _x, _y, done) => (done && lit1(S).length >= 3 ? true : null),
    then: S => speak(S, "The line only lights up when $P$ is on it."),
    wait: 3600,
  }),
  pickBeat("i-when", "When does the line light up?", S => {
    pickRoom(S); E1({ lines: [l1()], pts: [dot("P", 3, 6, { tex: coord(3, 6), side: "se", col: YELLOW, ring: YELLOW })] })(S)
    S.eqFn = S2 => { const p = S2.graph?.pts.find(q => q.id === "P"); return fitRows(p?.x ?? 3, p?.y ?? 6) }
    look(S, ["eq"])
  }, {
    options: ["When $P$ is close to the line", "When both sides of the equation are equal"], answer: 1,
    notes: { 0: "$(3, 6)$ is close to the line, but the line isn't lit. Look at the two sides of the equation." },
    then: S => E1({ lines: [l1({ glow: GREEN })], pts: [dot("P", 3, 7, { tex: coord(3, 7), side: "se", col: YELLOW })] })(S),
    rightNote: "A point is on the line if its coordinates fit the equation.", after: 5200,
  }),
  pickBeat("e-off", "Does the point $(4, 6)$ fit the equation $y = 2x + 1$?", S => {
    pickRoom(S); E1({ lines: [l1()], pts: [dot("Q", 4, 6, { tex: coord(4, 6), side: "se", col: PINK, ring: PINK })] })(S); show(() => ruleEq())(S)
  }, {
    options: ["Yes", "No"], answer: 1, notes: { 0: "Put in $x = 4$. $2 \\times 4 + 1$ is $9$, not $6$." },
    then: S => show(() => fitRows(4, 6))(S),
    rightNote: "It doesn't fit, so it isn't on the line.", after: 4200,
  }),
  pickBeat("e-test", "Is $(20, 41)$ on the line? Our grid doesn't go that far.", S => { pickRoom(S); E1({ lines: [l1()] })(S); show(() => ruleEq())(S) }, {
    options: ["Yes", "No"], answer: 0,
    notes: { 1: "Put it in. $2 \\times 20 + 1 = 41$, so it fits." },
    then: S => { E1({ lines: [l1({ glow: GREEN })] })(S); show(() => fitRows(20, 41))(S) },
    rightNote: "It fits the equation, so it is on the line.", after: 4200,
  }),
  typePoint("i-type", "Now type a point that you think is on the line.", "5\n11", { then: (S, x, y) => speak(S, `$${coord(x, y)}$ fits the equation, so the line lights up.`) }),
  typePoint("i-far", "Now type a point on the line that is off our grid.", "10\n21", { far: true, then: (S, x, y) => speak(S, `$${coord(x, y)}$ fits too. The line goes on for ever.`) }),
  watch("e-pts", "Now the other way round. Here are some points on a line.", S => {
    keys(S); E0({ lines: [l2({ at: 0.2 })], pts: pts2(3, 1.2, 0.5) })(S); S.graph!.table = { ...tab2(3), t0: S.time + 1 }
  }, 5.6),
  ask("e-4", "Look at the pattern. When $x$ is $3$, what is $y$?", S => { keys(S); E0({ lines: [l2()], pts: pts2(3) })(S); S.graph!.table = tab2(3, { lit: [3] }) }, {
    answer: 8, calc: true,
    form: (_S, box) => row([atom("ql", Y("y")), op("qe", "="), box]),
    slips: [{ v: "6", say: "$y$ goes up by $3$ each time, not by $1$." }, { v: "7", say: "$y$ goes up by $3$ each time. From $5$, add $3$." }, { v: "9", say: "$y$ goes up by $3$ each time. From $5$, add $3$." }],
    then: S => { E0({ lines: [l2()], pts: pts2(4) })(S); S.graph!.table = tab2(4, { ok: [3] }) },
    walk: [{ say: "Each time $x$ goes up by $1$, $y$ goes up by $3$." }, { say: "From $5$, add $3$." }],
  }),
  pickBeat("e-rule", "Which equation do all of these points fit?", S => { pickRoom(S); E0({ lines: [l2()], pts: pts2(4) })(S); S.graph!.table = tab2(4) }, {
    options: ["$y = x - 1$", "$y = 2x + 2$", "$y = 3x - 1$"], answer: 2,
    notes: { 0: "It fits $(0, -1)$. Now try $(3, 8)$. $3 - 1$ is $2$, not $8$.", 1: "It fits $(3, 8)$. Now try $(1, 2)$. $2 \\times 1 + 2$ is $4$, not $2$." },
    then: S => { E0({ lines: [l2({ glow: GREEN })], pts: pts2(4) })(S); S.graph!.table = tab2(4); show(() => yEq(3, -1))(S) },
    rightNote: "Every point fits $y = 3x - 1$, so it is this line's equation.", after: 4800,
  }),
]

// ── 2. What each number does ─────────────────────────────────────────────

const K = plane(-5, 6, -4, 7)
interface KB {
  /** the points the student drags: C slides the line, S turns it */
  drag?: "C" | "S" | "both"
  lit?: "m" | "c"; ring?: boolean; eq?: boolean; want?: Record<string, string>; full?: boolean
  /** the line goes through the origin and has no number on its own: only its slope is there to change */
  noC?: boolean
  /** the equation asked for, kept on the board over the student's own */
  goal?: [number, number]
  lines?: Line[]; step?: boolean
}
const YW = 4.4
/** the line through C on the y-axis and S one across: the rise from C to S is the gradient */
export const kBoard = (c: number, m: number, o: KB = {}) => (S: Scene) => {
  const dc = o.drag === "C" || o.drag === "both", ds = o.drag === "S" || o.drag === "both"
  const Cp: Pt = o.noC ? { ...dot("C", 0, c), unseen: true } : dc ? grab("C", 0, c, upDown(0, -4, 6), { side: "nw" }) : dot("C", 0, c, { col: o.drag ? undefined : YELLOW, ring: o.ring ? YELLOW : undefined })
  const Sp = ds ? grab("S", 1, c + m, upDown(1, -4, 7), { side: "e" }) : dot("S", 1, c + m, { col: PINK })
  K({ pts: [Cp, Sp], lines: [...(o.lines ?? []), thru("l", "C", "S", { at: -9 })], tris: o.step === false ? [] : [stepPts("t", "C", "S", { auto: true, at: -9, lit: o.lit === "m" ? "rise" : undefined })], dragWant: o.want })(S)
  S.vals.km = m; S.vals.kc = c
  if (o.eq === false) return
  S.eqFn = S2 => {
    const [cc, mm] = nowMC(S2, c, m), q: MCo = { full: o.full, noC: o.noC }
    if (!o.goal) return paired([{ l: atom("yy", "y"), eq: op("ye", "="), r: mcParts(mm, cc, { ...q, lit: o.lit }) }], YW)
    const [gc, gm] = [o.goal[1], o.goal[0]], same = gc === cc && gm === mm
    return paired([
      { l: row([atom("tw", W("we want"), { col: "#b8b5ad", scale: 0.8 }), atom("ty", "y")], 0.4), eq: op("te", "="), r: mcParts(gm, gc, { id: "t", lit: same ? undefined : o.lit, noC: o.noC }) },
      { l: row([atom("yw", W("your line"), { col: "#b8b5ad", scale: 0.8 }), atom("yy", "y")], 0.4), eq: op("ye", "="), r: [...mcParts(mm, cc, q), ...(same ? [TICK("yk")] : [])] },
    ], YW)
  }
  look(S, ["eq"])
}
/** dragging C takes S with it (the gradient stays); dragging S changes only the gradient */
const kLive = (S: Scene, id: string, _x: number, y: number) => {
  const G = S.graph
  if (!G) return
  if (id === "C") { const sp = G.pts.find(p => p.id === "S"); if (sp) sp.y = y + (S.vals.km ?? 2) }
  if (id === "S") { const cp = G.pts.find(p => p.id === "C"); if (cp) S.vals.km = y - cp.y }
}
/** c and m of the line as it is now (as it was left) */
const nowMC = (S: Scene, c0 = 1, m0 = 2): [number, number] => { const G = S.graph, c = G?.pts.find(p => p.id === "C")?.y ?? c0; return [c, (G?.pts.find(p => p.id === "S")?.y ?? c + m0) - c] }
/** the line is the one asked for: it lights up */
const made = (text: string) => (S: Scene) => { const l = S.graph?.lines.find(q => q.id === "l"); if (l) l.glow = GREEN; speak(S, text) }

const from0 = (id: string, m: number, o: { at?: number; name?: string; dash?: boolean } = {}): Line => lineMC(id, m, 0, { at: o.at ?? 0.3, name: o.name, dash: o.dash, col: o.dash ? "#888780" : undefined })

export const MC: Beat[] = [
  watch("g-one", "On this line, $y$ is the same as $x$ at every point.", S => {
    keys(S); K({ lines: [from0("g1", 1)], pts: [-2, 1, 3, 5].map((v, i) => dot(`g${v}`, v, v, { tex: coord(v, v), side: "se", col: YELLOW, at: 1.2 + i * 0.5 })) })(S)
    show(() => paired([{ l: atom("yy", "y"), eq: op("ye", "="), r: mcParts(1, 0, { noC: true }) }], YW))(S)
  }, 5),
  watch("g-1x", "$y = x$ is the same as $y = 1x$. Let's change that $1$.", S => { keys(S); kBoard(0, 1, { noC: true, full: true, lit: "m", step: false })(S) }, 4.8),
  dragPt("g-pull", "Drag the yellow point. Watch the number in front of $x$.", S => { keys(S); kBoard(0, 1, { drag: "S", noC: true, full: true, step: false })(S) }, { live: kLive, free: true, minPlay: 6 }),
  pickBeat("g-steep", "What does a bigger number in front of $x$ do to the line?", S => { const [, m] = nowMC(S, 0, 1); pickRoom(S); kBoard(0, m, { noC: true, full: true, step: false })(S) }, {
    options: ["It gets steeper", "It moves up"], answer: 0,
    notes: { 1: "It still goes through the same point on the $y$-axis. Look at how it slopes." },
    then: S => { S.eqFn = null; K({ lines: [from0("h1", 1, { name: "$y = x$" }), from0("h2", 2, { at: 0.9, name: "$y = 2x$" }), from0("h4", 4, { at: 1.5, name: "$y = 4x$" })] })(S) },
    rightNote: "The bigger the number in front of $x$, the steeper the line.", after: 5200,
  }),
  dragPt("g-neg", "Now make the number in front of $x$ negative.", S => { const m = nowMC(S, 0, 2)[1]; keys(S); kBoard(0, m > 0 && S.graph?.pts.some(p => p.id === "S") ? m : 2, { drag: "S", noC: true, full: true, step: false, want: { S: "1,-2" } })(S) }, {
    live: kLive,
    check: (_S, _x, y, done) => (!done ? null : y < 0 ? true : y === 0 ? "Now it is $0$, and the line is flat. Go a little lower." : `That is $${nm(y)}$, which is positive. Go below the $x$-axis.`),
    walk: [{ say: "Take the yellow point below the $x$-axis." }],
    then: S => speak(S, "When it is negative, the line goes down from left to right."), wait: 4400,
  }),
  ask("g-rise", "For every $1$ to the right, how far up does $y = 3x$ go?", S => { keys(S); kBoard(0, 3, { eq: false })(S); S.graph!.tris = [] }, {
    answer: 3, calc: true,
    above: () => yEq(3, 0),
    form: (_S, box) => row([atom("rl", W("rise")), op("re", "="), box]),
    slips: [{ v: "1", say: "That is how far to the right. How far up is the pink point?" }],
    walk: [{ say: "Start at the origin and go $1$ to the right." }, { say: "Count the squares up to the pink point.", show: S => kBoard(0, 3, { eq: false })(S) }],
    then: S => { kBoard(0, 3, { noC: true, lit: "m" })(S); speak(S, "So its gradient is $3$. That is the number in front of $x$.") },
    wait: 4800,
  }),
  dragPt("g-make", "Turn the line until its equation is $y = -2x$.", S => { keys(S); kBoard(0, 3, { drag: "S", noC: true, lit: "m", goal: [-2, 0], want: { S: "1,-2" } })(S) }, {
    live: kLive,
    check: (_S, _x, y, done) => (!done ? null : y === -2 ? true : y === 2 ? "That is $y = 2x$, which goes up. We want it to go down." : "Look at the number in front of $x$. We want $-2$."),
    walk: [{ say: "A gradient of $-2$ goes down $2$ for every $1$ to the right." }],
    then: made("That is $y = -2x$. It goes down $2$ for every $1$ to the right."), wait: 4400,
  }),
  tapGraph("g-still", "Tap the point that is on all three of these lines.", S => {
    keys(S); K({ tap: "grid", want: ["0,0"], lines: [from0("h1", 1, { name: "$y = x$" }), from0("h3", 3, { at: 0.8, name: "$y = 3x$" }), from0("hm", -2, { at: 1.3, name: "$y = -2x$" })] })(S)
  }, {
    check: (_S, h) => (h.x === 0 && h.y === 0 ? true : "Not every line goes through there. Look for where they all cross."),
    walk: [{ say: "Look for where the lines cross each other." }],
    then: S => { S.graph!.pts = [{ ...dot("o", 0, 0, { col: YELLOW, ring: YELLOW }), t0: S.time }]; speak(S, "They all go through the origin, however steep they are.") },
    wait: 4800,
  }),
  watch("g-lift", "Now let's take $y = 2x$, and add $3$ to every $y$.", S => {
    keys(S)
    const at: Vec[] = [[-1, -2], [0, 0], [1, 2]]
    const put = (up: number) => K({ lines: [from0("old", 2, { at: -9, dash: true }), thru("new", "u0", "u2", { at: -9 })], pts: at.map(([x, y], i) => dot(`u${i}`, x, y + up, { col: YELLOW })) })
    put(0)(S)
    show(() => paired([{ l: atom("yy", "y"), eq: op("ye", "="), r: mcParts(2, 0, { noC: true }) }], YW))(S)
    later(S, 2.4, S2 => { put(3)(S2); S2.eqFn = () => paired([{ l: atom("yy", "y"), eq: op("ye", "="), r: mcParts(2, 3, { lit: "c" }) }], YW) })
  }, 5.6),
  tapGraph("g-lifted", "Tap where the new line crosses the $y$-axis.", S => {
    keys(S); K({ tap: "grid", want: ["0,3"], lines: [from0("old", 2, { at: -9, dash: true }), lineMC("new", 2, 3, { at: -9 })] })(S)
    show(() => paired([{ l: atom("yy", "y"), eq: op("ye", "="), r: mcParts(2, 3) }], YW))(S)
  }, {
    check: (_S, h) => (h.x === 0 && h.y === 3 ? true : h.x === 0 && h.y === 0 ? "That is where the old line crossed. Look at the new one." : h.y === 0 ? "That is on the $x$-axis. The $y$-axis is the upright one." : "Find where the new line meets the upright axis."),
    walk: [{ say: "The $y$-axis is the upright one." }],
    then: S => { K({ lines: [from0("old", 2, { at: -9, dash: true }), lineMC("new", 2, 3, { at: -9 })], pts: [dot("o", 0, 3, { tex: coord(0, 3), side: "e", col: YELLOW, ring: YELLOW })] })(S); show(() => paired([{ l: atom("yy", "y"), eq: op("ye", "="), r: mcParts(2, 3, { lit: "c" }) }], YW))(S); speak(S, "It crosses at $3$, the number we added.") },
    wait: 4400,
  }),
  dragPt("k-slide", "Drag the yellow point up and down. Watch the equation.", S => { keys(S); kBoard(3, 2, { drag: "C", full: true })(S) }, { live: kLive, free: true, minPlay: 6 }),
  pickBeat("k-slid", "Which number in the equation changed?", S => { const [c] = nowMC(S); pickRoom(S); kBoard(c, 2, { full: true })(S) }, {
    options: ["The number in front of $x$", "The number on its own"], answer: 1,
    notes: { 0: "That stayed at $2$. The line is just as steep as before." },
    then: S => { const [c] = nowMC(S); kBoard(c, 2, { lit: "c", full: true })(S) },
    rightNote: "Sliding the line only changes the number on its own.", after: 4600,
  }),
  dragPt("k-turn", "Now drag the yellow point to turn the line.", S => { const [c] = nowMC(S); keys(S); kBoard(c, 2, { drag: "S", full: true })(S) }, { live: kLive, free: true, minPlay: 6 }),
  pickBeat("k-turned", "Which number in the equation changed this time?", S => { const [c, m] = nowMC(S); pickRoom(S); kBoard(c, m, { full: true })(S) }, {
    options: ["The number in front of $x$", "The number on its own"], answer: 0,
    notes: { 1: "It still crosses the $y$-axis at the same place, so that number stayed the same." },
    then: S => { const [c, m] = nowMC(S); kBoard(c, m, { lit: "m", full: true })(S) },
    rightNote: "Turning the line only changes the number in front of $x$.", after: 4600,
  }),
  watch("k-form", `The equation of a sloping line can be written as $y = ${Y("m")}x + ${C("c")}$.`, S => {
    keys(S); kBoard(1, 2, { eq: false })(S)
    show(() => stack("f", row([atom("fy", "y"), op("fe", "="), atom("fm", `${Y("m")}x`), op("fs", "+"), atom("fc", C("c"))]), stack("g", row([atom("gm", Y("m")), op("ge", "="), atom("gt", W("the gradient"))]), row([atom("hc", C("c")), op("he", "="), atom("ht", W("where it crosses the }y\\text{-axis"))]))))(S)
  }, 6),
  ask("k-m", "This line is $y = 2x + 1$. What is its gradient?", S => { keys(S); kBoard(1, 2, { eq: false })(S) }, {
    answer: 2, calc: true, neg: true, dec: true,
    above: () => yEq(2, 1),
    form: (_S, box) => row([atom("gl", W("gradient")), op("ge", "="), box]),
    slips: [{ v: "1", say: "That is where it crosses the $y$-axis. Look at the number in front of $x$." }, { v: "0.5", say: "That is the run over the rise. The rise goes on top." }],
    walk: [{ say: `For $${X(1)}$ across, how far up does it go?`, show: S => kBoard(1, 2, { eq: false, lit: "m" })(S) }],
    then: S => { kBoard(1, 2, { lit: "m" })(S); speak(S, "The gradient is $2$, the number in front of $x$.") },
    wait: 4200,
  }),
  ask("k-c", "Where does $y = 2x + 1$ cross the $y$-axis?", S => { keys(S); kBoard(1, 2, { eq: false })(S) }, {
    answer: 1, calc: true, neg: true, dec: true,
    above: () => yEq(2, 1),
    form: (_S, box) => row([atom("cl", W("crosses at")), op("ce", "="), box]),
    slips: [{ v: "−0.5", say: "That is on the $x$-axis. The $y$-axis is the upright one." }, { v: "2", say: "That is the gradient. Look at the upright axis." }],
    walk: [{ say: "Look at the yellow point.", show: S => kBoard(1, 2, { eq: false, ring: true })(S) }],
    then: S => { kBoard(1, 2, { lit: "c", ring: true })(S); speak(S, "It crosses at $1$, the number on its own.") },
    wait: 4200,
  }),
  dragPt("k-both", "Now move both points, and make any line you like.", S => { keys(S); kBoard(1, 2, { drag: "both" })(S) }, { live: kLive, free: true, minPlay: 8 }),
  watch("k-b0", "Let's make the line $y = 3x - 2$. We'll do it in two steps.", S => { keys(S); kBoard(1, 1, { goal: [3, -2] })(S) }, 4),
  dragPt("k-b1", "Drag the yellow point to where $y = 3x - 2$ crosses the $y$-axis.", S => { keys(S); kBoard(1, 1, { drag: "C", lit: "c", goal: [3, -2], want: { C: "0,-2" } })(S) }, {
    live: kLive,
    check: (_S, _x, y, done) => (!done ? null : y === -2 ? true : y === 2 ? "That is $+2$. We want $-2$, below the $x$-axis." : y === 3 ? "$3$ is the gradient. Look at the number on its own." : `The line you have crosses at $${nm(y)}$. We want $-2$.`),
    walk: [{ say: "The number on its own is $-2$. That is two below the origin." }],
    then: S => speak(S, "Now it crosses at $-2$, as we want."), wait: 3000,
  }),
  dragPt("k-b2", "Now turn the line until its gradient is $3$.", S => { keys(S); kBoard(-2, 1, { drag: "S", lit: "m", goal: [3, -2], want: { S: "1,1" } })(S) }, {
    live: kLive,
    check: (_S, _x, y, done) => (!done ? null : y === 1 ? true : y === -5 ? "That goes down. A gradient of $3$ goes up." : `Your line has gradient $${nm(y + 2)}$. We want $3$.`),
    walk: [{ say: "A gradient of $3$ goes up $3$ for every $1$ to the right." }, { say: "From $-2$, go up $3$." }],
    then: made("That is the line $y = 3x - 2$."),
  }),
  dragPt("k-b3", "Drag the yellow point to where $y = -x + 4$ crosses the $y$-axis.", S => { keys(S); kBoard(-2, 3, { drag: "C", lit: "c", goal: [-1, 4], want: { C: "0,4" } })(S) }, {
    live: kLive,
    check: (_S, _x, y, done) => (!done ? null : y === 4 ? true : y === -4 ? "That is $-4$. We want $+4$, above the $x$-axis." : `The line you have crosses at $${nm(y)}$. Look at the number on its own in $y = -x + 4$.`),
    walk: [{ say: "The number on its own is $4$." }],
    then: S => speak(S, "Now it crosses at $4$, as we want."), wait: 3000,
  }),
  dragPt("k-b4", "Now turn the line until it is $y = -x + 4$.", S => { keys(S); kBoard(4, 3, { drag: "S", lit: "m", goal: [-1, 4], want: { S: "1,3" } })(S) }, {
    live: kLive,
    check: (_S, _x, y, done) => (!done ? null : y === 3 ? true : y === 5 ? "That goes up. $-x$ means a gradient of $-1$, which goes down." : `Your line has gradient $${nm(y - 4)}$. $-x$ is $-1x$, so we want $-1$.`),
    walk: [{ say: "$-x$ is the same as $-1x$, so the gradient is $-1$." }, { say: "It goes down $1$ for every $1$ to the right." }],
    then: made("That is the line $y = -x + 4$."),
  }),
  ask("k-read", "What is the gradient of $y = 5x - 3$?", S => { keys(S); K({ lines: [lineMC("l", 5, -3, { at: 0.3 })] })(S) }, {
    answer: 5, calc: true, neg: true, dec: true,
    above: () => yEq(5, -3),
    form: (_S, box) => row([atom("gl", Y("m")), op("ge", "="), box]),
    slips: [{ v: "−3", say: "That is $c$, the number on its own. The gradient goes with $x$." }, { v: "3", say: "That is $c$, and it is $-3$. The gradient goes with $x$." }],
    walk: [{ say: "The gradient is the number in front of $x$.", show: glowEq("ym") }, { say: "Read it off." }],
  }),
  ask("k-readc", "Where does $y = 5x - 3$ cross the $y$-axis?", S => { keys(S); K({ lines: [lineMC("l", 5, -3, { at: -9 })] })(S) }, {
    answer: -3, calc: true, neg: true, dec: true,
    above: () => yEq(5, -3),
    form: (_S, box) => row([atom("cl", C("c")), op("ce", "="), box]),
    slips: [{ v: "3", say: "Check the sign. It is $-3$." }, { v: "5", say: "That is the gradient, in front of $x$." }],
    walk: [{ say: "$c$ is the number on its own.", show: glowEq("yc", "ys") }, { say: "Keep its sign." }],
  }),
  ask("k-ask7", "What is the gradient of $y = 7 - 4x$?", S => { keys(S); K({ lines: [lineMC("l", -4, 7, { at: -9 })] })(S) }, {
    answer: -4, calc: true, neg: true, dec: true,
    above: () => row([atom("oy", "y"), op("oe", "="), atom("oc", C(7)), op("os", "-"), atom("om", `${Y(4)}x`)]),
    form: (_S, box) => row([atom("gl", Y("m")), op("ge", "="), box]),
    slips: [{ v: "4", say: "The $x$ term is $-4x$. Its minus sign comes too." }, { v: "7", say: "That is $c$, the number on its own." }],
    walk: [{ say: "The gradient goes with $x$.", show: glowEq("om", "os") }, { say: "Keep the sign in front of it." }],
    then: S => speak(S, "It is the same as $y = -4x + 7$. Only the order is different."), wait: 4200,
  }),
]
