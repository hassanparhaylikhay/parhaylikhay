/**
 * Vectors on diagrams (7.4, the twelfth lesson of Unit 7).
 *
 * The lines of a diagram are roads with vectors on them, and the student goes
 * along them with a finger. The working is written as they go: a vector they
 * pass along its arrow, minus the vector when they pass against it. So "PQ in
 * terms of p and q" is always the same job. Find a way there along lines we
 * know, and add up what you pass. Any way will do, and they check that for
 * themselves on a net of equal steps. When a line isn't known yet, the finger
 * is stopped, and that is why it has to be found first.
 *
 * Exam questions (read from the printed papers, answers from the mark
 * schemes): s20_11 Q25 → 3a + 6b; s21_21 Q10(b) → q − p, ½p + ½q, ⅙q − ½p;
 * s22_12 Q25 → 5/2 c, 4a + 3/2 c, 1 : 10; w23_11 Q23 → c − a, ½a + ½c,
 * −½a − ⅙c; w20_22 Q8(b) → 4p + q, 3p + ⅗q, 4p − ⅖q; s24_12 Q25 → 2a + ½b.
 *
 * Colours: the first letter is blue and the second is pink, in the diagram and
 * in the working. The way in the hand is yellow. What it comes to is chalk.
 */

import { applyParts } from "../chapter"
import { type ENode, atom, op, row } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, CHALK, PINK, resetBeat } from "./scene"
import { type Beat, askBoxes, askFrac, inQuestion, look, multiBox, pickBeat, qIntro, room, slipper, watch, withSay, working } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { also, beside, drop, fits, hand, landed, later, on, putAway, speak, typing } from "./moves-kit"
import { BLUE, bold, ends, settle } from "./vec-kit"
import { type Fig, type Known, type Lin, type Line, askLin, chart, colsOf, edgesOf, go, layWay, legsOf, lineOf, linNode, linTex, mark, sameL, sumOf, termNode, trace, wayNode, wayOf } from "./route-kit"

const A = bold("a"), B = bold("b"), P = bold("p"), Q = bold("q"), C = bold("c")
const mid = (a: Vec, b: Vec, t = 0.5): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
/** Light the roads of a way, one after another (Show me how). */
const light = (F: Fig, way: string) => (S: Scene) => { drop(S, "lt*"); also(S, { arrows: [...way].slice(1).map((b, i) => ({ id: `lt${i}`, a: F.at[way[i]], b: F.at[b], col: "#fff067", w: 3.4, lit: true, at: i * 0.9, dur: 0.8 })) }) }
/** What a right answer is worth on the diagram: one arrow, straight from start to end. */
const drawn = (F: Fig, name: string) => (S: Scene) => { drop(S, "lt*"); if (S.moves?.road) putAway(S, "road"); also(S, { arrows: [go(F, name[0], name[1], { dur: 1.3 })] }) }

// ── 1. along the roads ───────────────────────────────────────────────────

const F1: Fig = {
  box: [-1, 9, -1, 6], at: { O: [0, 0], A: [2, 4.6], B: [8, 5] }, side: { O: "sw", A: "nw", B: "ne" }, cols: colsOf("ab"),
  lines: [{ a: "O", b: "A", v: { a: 1 }, name: A }, { a: "A", b: "B", v: { b: 1 }, name: B }],
}
const F2: Fig = {
  box: [-1, 9, -1, 6], at: { O: [0, 0], A: [2, 5], B: [8, 2] }, side: { O: "sw", A: "nw", B: "e" }, cols: colsOf("ab"),
  lines: [{ a: "O", b: "A", v: { a: 1 }, name: A }, { a: "O", b: "B", v: { b: 1 }, name: B }, { a: "A", b: "B" }],
}
const BA_: Lin = { b: 1, a: -1 }, AB_: Lin = { a: 1, b: -1 }
const ROADS: Beat[] = [
  trace("r-go", "Two lines on this diagram have a vector. Drag the yellow dot along them from $O$ to $B$.", F1, {
    name: "OB", want: ["O", "A", "B"], map: { draw: true }, wait: 6000,
    then: (S, path) => { layWay(S, F1, path); later(S, 1.2, S2 => speak(S2, `You went along $${A}$, and then along $${B}$. So $${ends("OB")}=${A}+${B}$.`)) },
    walk: [{ say: "Put your finger on the yellow dot at $O$. Go along $" + A + "$ to $A$ first." }],
  }),
  trace("r-against", "Here is another diagram. This time go from $A$ to $B$.", F2, {
    name: "AB", want: ["A", "O", "B"], map: { draw: true }, wait: 7000,
    shut: { AB: `We don't know the vector for this line. It is the one we want to find. Go round by $O$.` },
    then: (S, path) => {
      layWay(S, F2, path)
      later(S, 1.2, S2 => speak(S2, `The arrow on $${A}$ goes from $O$ to $A$. You went against it, so that step is $-${A}$.`))
    },
    walk: [{ say: `The two lines with a vector meet at $O$. So go from $A$ to $O$ first.`, show: light(F2, "AO") }, { say: `Then go along $${B}$ to $B$.`, show: light(F2, "AOB") }],
  }),
  askLin("r-ab", `So what is $${ends("AB")}$?`, {
    F: F2, name: "AB", v: BA_, vars: ["a", "b"], path: ["A", "O", "B"], wait: 5000,
    walk: [{ say: `The first step was $-${A}$. Then you went along $${B}$. Write both of them.` }],
    then: S => {
      const minus = /^[−-]/.test(S.input?.value ?? "")
      drawn(F2, "AB")(S)
      later(S, 1.4, S2 => speak(S2, minus ? `That is right. We usually write it as $${B}-${A}$, so it doesn't begin with a minus.` : `That is right. $-${A}+${B}$ is the same thing, but this way it doesn't begin with a minus.`))
    },
  }),
  trace("r-ba", "Now go back the other way, from $B$ to $A$.", F2, {
    name: "BA", want: ["B", "O", "A"], wait: 6400, shut: { AB: "Go round by $O$, along the lines with a vector." },
    then: (S, path) => { layWay(S, F2, path); later(S, 1.2, S2 => speak(S2, `$${ends("BA")}=${A}-${B}$. It is $${ends("AB")}$ with both signs changed, because it goes the opposite way.`)) },
    walk: [{ say: `Go from $B$ to $O$ first. Then go along $${A}$.`, show: light(F2, "BOA") }],
  }),
]

// ── 2. the same vector in another place ──────────────────────────────────

const F3: Fig = {
  box: [-1, 9, -1, 5], at: { O: [0, 0], A: [6, 0], B: [2, 4], C: [8, 4] }, side: { O: "sw", A: "se", B: "nw", C: "ne" }, cols: colsOf("ab"),
  lines: [{ a: "O", b: "A", v: { a: 1 }, name: A }, { a: "O", b: "B", v: { b: 1 }, name: B }, { a: "B", b: "C" }, { a: "A", b: "C" }],
}
/** (once both pairs of opposite sides have been matched) */
const F3k: Fig = { ...F3, lines: [F3.lines[0], F3.lines[1], { a: "B", b: "C", v: { a: 1 }, name: A }, { a: "A", b: "C", v: { b: 1 }, name: B }] }
const F4: Fig = {
  box: [-1, 9, -1, 5], at: { O: [0, 0], A: [3, 0], B: [2, 4], C: [8, 4] }, side: { O: "sw", A: "se", B: "nw", C: "ne" }, cols: colsOf("ab"),
  lines: [{ a: "O", b: "A", v: { a: 1 }, name: A }, { a: "O", b: "B", v: { b: 1 }, name: B }, { a: "B", b: "C" }, { a: "A", b: "C" }],
}
const F4k: Fig = { ...F4, lines: [F4.lines[0], F4.lines[1], { a: "B", b: "C", v: { a: 2 }, name: `2${A}` }, F4.lines[3]] }
const SAME: Beat[] = [
  hand("s-slide", `$OACB$ is a parallelogram. Slide $${A}$ onto the side that is the same vector.`, on(chart(F3)({ draw: true, more: { tool: { k: "slide", arrow: true, name: A, side: -1, pts: [F3.at.O, F3.at.A], want: [2, 4], at: 1.8 } } })), {
    check: (S, m) => { if (m.k !== "slide" || (!m.v[0] && !m.v[1])) return null; const [p] = landed(S); return p[0] === 2 && p[1] === 4 ? true : "It has to lie along a whole side. Look for the side that goes the same way and is just as long." },
    then: S => { settle(S, { id: "BC", tex: A, col: BLUE, mid: true, w: 3, side: 1 }); fits(S, landed(S)); speak(S, `$BC$ goes the same way as $OA$ and is just as long. So $${ends("BC")}$ is $${A}$ too.`) }, wait: 6200,
    walk: [{ say: `$${A}$ goes straight across. Slide it up to the side at the top.` }],
  }),
  pickBeat("s-other", `And which vector is $${ends("AC")}$?`, beside(chart({ ...F3, lines: [F3.lines[0], F3.lines[1], F3k.lines[2], F3.lines[3]] })({})), {
    options: [`$${A}$`, `$${B}$`, `$-${B}$`], answer: 1, after: 5200, notes: { 0: `$AC$ is opposite $OB$. So look at the vector on $OB$.`, 2: `$A$ to $C$ goes the same way as $O$ to $B$, so there is no minus.` },
    then: S => also(S, { arrows: [{ ...lineOf(F3k, F3k.lines[3]), id: "ACb", at: 0.1, dur: 1.2 }] }), rightNote: `Yes. Opposite sides of a parallelogram are the same vector.`,
  }),
  trace("s-way", "So now you can go anywhere. Go from $O$ to $C$, whichever way you like.", F3k, {
    name: "OC", want: ["O", "A", "C"], key: "s1", wait: 3600,
    then: (S, path) => { layWay(S, F3k, path) }, walk: [{ say: "Go along two sides. You can pass through $A$, or through $B$.", show: light(F3k, "OAC") }],
  }),
  {
    ...trace("s-again", "Now find a different way from $O$ to $C$.", F3k, {
      name: "OC", want: ["O", "B", "C"], key: "s2", wait: 6400,
      check: (S, path) => (path.join() === wayOf(S, "s1", ["O", "A", "C"]).join() ? `You went that way before. This time go through $${path[1] === "A" ? "B" : "A"}$.` : null),
      then: (S, path) => { layWay(S, F3k, path); later(S, 1.2, S2 => speak(S2, `$${A}+${B}$ and $${B}+${A}$ are the same. It doesn't matter which way you go.`)) },
      walk: [{ say: "Go through the corner that you didn't pass last time." }],
    }),
  },
  hand("s-long", `Now $BC$ is parallel to $OA$, and twice as long. Pull $${A}$ until it is as long as $BC$.`, on(chart(F4)({ draw: true, more: { tool: { k: "grow", arrow: true, name: A, side: "up", pts: [F4.at.B, [5, 4]], c: F4.at.B, lo: 1, hi: 3, snap: 1, want: 2, at: 1.8 } } })), {
    check: S => { const n = S.moves?.tool?.n ?? 1; return n === 1 ? null : n === 2 ? true : "That is too long now. Stop when the tip is on $C$." },
    then: S => { fits(S, [F4.at.B, F4.at.C]); speak(S, `It goes the same way as $${A}$ and is twice as long. So $${ends("BC")}=2${A}$.`) }, wait: 5800,
    walk: [{ say: "Pull the tip of the yellow arrow along to $C$." }],
  }),
  trace("s-ac", "Go from $A$ to $C$ on this one.", F4k, {
    name: "AC", want: ["A", "O", "B", "C"], wait: 3600, shut: { AC: "This is the line we want to find. Go round the other way." },
    walk: [{ say: "Begin at $A$ and go back to $O$. Then go up to $B$, and along to $C$.", show: light(F4k, "AOBC") }],
  }),
  askLin("s-sum", `Now put the like terms together. What is $${ends("AC")}$?`, {
    F: F4k, name: "AC", v: { a: 1, b: 1 }, vars: ["a", "b"], path: ["A", "O", "B", "C"], wait: 3800, slips: [{ v: { a: 3, b: 1 }, say: `The first step was against the arrow, so it is $-${A}$ and not $+${A}$.` }, { v: { a: 2, b: 1 }, say: `Don't forget the $-${A}$ at the start.` }],
    walk: [{ say: `There are two parts with $${A}$ in them. Work out $-1+2$.` }], then: drawn(F4k, "AC"),
  }),
]

// ── a net: any way will do ───────────────────────────────────────────────

/** A net of equal steps: p goes up to the right, q goes down to the right. */
const NP: Vec = [2, 1.4], NQ: Vec = [2, -1.4], N = 3
const at = (i: number, j: number): Vec => [i * NP[0] + j * NQ[0], i * NP[1] + j * NQ[1]], nn = (i: number, j: number) => (i === 0 && j === 0 ? "O" : i === 3 && j === 1 ? "C" : `n${i}${j}`)
const NET: Fig = {
  box: [-1, 13, -5, 5],
  at: Object.fromEntries(Array.from({ length: (N + 1) ** 2 }, (_, k) => { const i = Math.floor(k / (N + 1)), j = k % (N + 1); return [nn(i, j), at(i, j)] })),
  side: { O: "w", C: "n" }, cols: colsOf("pq"), net: true,
  lines: Array.from({ length: (N + 1) ** 2 }, (_, k): Line[] => {
    const i = Math.floor(k / (N + 1)), j = k % (N + 1), one = i === 0 && j === 0
    return [...(i < N ? [{ a: nn(i, j), b: nn(i + 1, j), v: { p: 1 }, name: one ? P : undefined, side: 1 as const }] : []), ...(j < N ? [{ a: nn(i, j), b: nn(i, j + 1), v: { q: 1 }, name: one ? Q : undefined, side: -1 as const }] : [])]
  }).flat(),
}
const netWork = (S: Scene): ENode => {
  const legs = legsOf({ edges: edgesOf(NET) }, S.moves?.road?.path ?? (S.saved["way:now"] as string[] | undefined) ?? []), lead = atom("wl", ends("OC"))
  if (!legs.length) return row([atom("wl", "\\phantom{\\mathbf{p}}")])
  const all = sumOf({ edges: edgesOf(NET) }, ["O", ...legs.map(l => l.b)])
  void lead
  return working([termNode(legs, NET.cols), Object.keys(all).length ? linNode("ws", all, NET.cols) : atom("ws0", "0")])
}
const NETS: Beat[] = [
  {
    ...trace("n-way", `Every line that goes up is $${P}$, and every line that goes down is $${Q}$. Find any way from $O$ to $C$.`, NET, {
      name: "OC", want: [nn(0, 0), nn(1, 0), nn(2, 0), nn(3, 0), nn(3, 1)], key: "n1", wait: 5400, eq: 3, map: { draw: true },
      then: (S, path) => { putAway(S, "road"); also(S, { arrows: [go(NET, "O", "C", { at: 0.4, dur: 1.4 })] }); void path; later(S, 1, S2 => speak(S2, `Put together, that is $${linTex({ p: 3, q: 1 })}$.`)) },
      walk: [{ say: "Start at $O$. Take one line at a time until you get to $C$." }],
    }),
  },
  {
    ...trace("n-again", "Now take another way. Make it as long as you like.", NET, {
      name: "OC", want: [nn(0, 0), nn(0, 1), nn(1, 1), nn(2, 1), nn(3, 1)], key: "n2", wait: 7000, eq: 3,
      check: (S, path) => (path.join() === wayOf(S, "n1", []).join() ? "That is the way you went before. Try another one." : null),
      then: S => { putAway(S, "road"); also(S, { arrows: [go(NET, "O", "C", { at: 0.4, dur: 1.4 })] }); later(S, 1, S2 => speak(S2, `It is $${linTex({ p: 3, q: 1 })}$ again. Every way from $O$ to $C$ gives the same vector.`)) },
      walk: [{ say: "Leave $O$ along the other line this time." }],
    }),
  },
].map(b => ({ ...b, enter: (S: Scene) => { b.enter(S); S.eqFn = netWork } }))

// ── 3. part of a line ────────────────────────────────────────────────────

const LINE = (n: string, t: number): Fig => ({
  box: [-1, 10, -1, 4], at: { A: [0, 0], [n]: mid([0, 0], [9, 3], t), B: [9, 3] }, side: { A: "sw", [n]: "nw", B: "ne" }, cols: colsOf("b"),
  lines: [{ a: "A", b: "B", v: { b: 1 }, name: B, head: 1, nameAt: t === 0.5 ? 0.75 : 0.5, side: -1, on: [n] }],
})
const FM = LINE("M", 0.5), FP = LINE("P", 2 / 3)
const cutLine = (F: Fig, o: Partial<ReturnType<typeof lineOf>> = {}) => lineOf(F, F.lines[0], { parts: 3, at: -9, dur: 0.01, ...o })
const PART: Beat[] = [
  pickBeat("h-mid", `$${ends("AB")}=${B}$, and $M$ is the midpoint of $AB$. What is $${ends("AM")}$?`, beside(chart(FM)({ draw: true })), {
    options: [`$${B}$`, `$2${B}$`, `$\\tfrac{1}{2}${B}$`], answer: 2, after: 4400, notes: { 0: `$${B}$ goes all the way to $B$. $M$ is only halfway.`, 1: `That is twice as long as $AB$. $M$ is halfway along it.` },
    then: S => also(S, { arrows: [go(FM, "A", "M", { tex: `\\tfrac{1}{2}${B}`, col: "#fff067", side: 1, dur: 1.2 })] }), rightNote: "Yes. It goes the same way and is half as long.",
  }),
  watch("h-cut", "$P$ is somewhere on this line, and $AP : PB = 2 : 1$.", S => {
    on(chart(FP)({ draw: true, hide: ["AB"], pts: ["A", "B"], arrows: [lineOf(FP, FP.lines[0], { at: 0.6, dur: 1.4 })] }))(S)
    later(S, 4.2, S2 => {
      speak(S2, "$2+1=3$. So we cut the line into $3$ equal parts.")
      also(S2, { arrows: [{ id: "cut", a: FP.at.A, b: FP.at.B, plain: true, parts: 3, col: "transparent", w: 0.01, at: 0.9, dur: 0.01 }] })
      ;["1", "2", "3"].forEach((k, i) => also(S2, { tags: [{ id: `n${k}`, p: mid(FP.at.A, FP.at.B, (i + 0.5) / 3), tex: k, by: [-0.35, 1], at: 1.9 + i * 0.6 }] }))
    })
  }, 10.4),
  hand("h-pull", "$AP$ is $2$ of the parts. Pull the arrow from $A$ to the place where $P$ is.", on(chart(FP)({ hide: ["AB"], pts: ["A", "B"], arrows: [cutLine(FP)], more: { tool: { k: "grow", arrow: true, pts: [FP.at.A, mid(FP.at.A, FP.at.B, 1 / 3)], c: FP.at.A, lo: 1, hi: 3, snap: 1, want: 2, at: 0.6 } } })), {
    check: S => { const n = S.moves?.tool?.n ?? 1; return n === 2 ? true : n === 1 ? null : "That is all $3$ parts, so it ends at $B$. $AP$ is $2$ of them." },
    then: S => { fits(S, [FP.at.A, FP.at.P]); S.graph?.pts.push({ id: "P", x: FP.at.P[0], y: FP.at.P[1], col: CHALK, tex: "P", side: "nw", t0: S.time, glide: true }); speak(S, "So $P$ is here, with $2$ parts before it and $1$ part after it.") }, wait: 4800,
    walk: [{ say: "The two small marks cut the line into $3$ parts. Pull the tip past the first mark, to the second one." }],
  }),
  askFrac("h-frac", "What fraction of $AB$ is $AP$?", typing(chart(FP)({ hide: ["AB"], arrows: [cutLine(FP), go(FP, "A", "P", { col: "#fff067", at: -9, dur: 0.01 })] })), {
    top: 2, bot: 3, form: (_S, boxes) => row([atom("fl", "AP"), op("fe", "="), boxes, atom("fr", "AB", { glue: true })]),
    walk: [{ say: "The line is cut into $3$ equal parts. $AP$ is $2$ of them." }],
    slips: [{ v: "2/1", say: "That compares $AP$ with $PB$. We want it out of the whole line, which is $3$ parts." }, { v: "1/3", say: "That is $PB$. $AP$ is the longer piece." }, { v: "1/2", say: "That compares $PB$ with $AP$. Count all the parts in $AB$. There are $3$." }],
  }),
  askLin("h-ap", `$${ends("AB")}=${B}$. So what is $${ends("AP")}$?`, {
    F: FP, name: "AP", v: { b: 2 / 3 }, vars: ["b"], work: () => [], wait: 3200, slips: [{ v: { b: 1 / 3 }, say: `That is one part. $AP$ is $2$ parts out of $3$.` }, { v: { b: 2 }, say: "$AP$ is shorter than $AB$, so the number must be less than $1$." }],
    walk: [{ say: `$AP$ is $\\tfrac{2}{3}$ of $AB$. Write that fraction in front of $${B}$.` }], then: S => also(S, { arrows: [go(FP, "A", "P", { tex: `\\tfrac{2}{3}${B}`, side: 1, dur: 1.2 })] }),
  }),
  askLin("h-bp", `And what is $${ends("BP")}$? Look at which way it goes.`, {
    F: FP, name: "BP", v: { b: -1 / 3 }, vars: ["b"], work: () => [], wait: 4600, slips: [{ v: { b: 1 / 3 }, say: `That goes from $P$ to $B$. $${ends("BP")}$ goes against the arrow.` }, { v: { b: -2 / 3 }, say: `The sign is right. But $BP$ is only $1$ part out of $3$.` }, { v: { b: 2 / 3 }, say: "That is $AP$. $BP$ is the shorter piece, and it goes the other way." }],
    walk: [{ say: "It is $1$ part out of $3$, and it goes from $B$ back to $P$.", show: light(FP, "BP") }], then: S => { drop(S, "lt*"); also(S, { arrows: [go(FP, "B", "P", { tex: `-\\tfrac{1}{3}${B}`, col: PINK, side: 1, dur: 1.2 })] }); later(S, 1.4, S2 => speak(S2, "It is one third of the line, and it goes against the arrow. So it needs a minus.")) },
  }),
]

// ── 4. when a line isn't known yet ───────────────────────────────────────

const F5: Fig = { ...F2, at: { ...F2.at, M: mid(F2.at.A, F2.at.B) }, side: { ...F2.side, M: "ne" }, lines: [F2.lines[0], F2.lines[1], { a: "A", b: "B", on: ["M"] }] }
const K5: Known = { AB: BA_ }
/** The finger is stopped at a line whose vector isn't known: that is the point of the beat. */
const stuck: Beat = (() => {
  const b = trace("l-stop", "$M$ is the midpoint of $AB$. Try to go from $O$ to $M$.", F5, { name: "OM", want: ["O", "A", "M"], one: true, map: { draw: true }, wait: 6400, walk: [{ say: "Go to $A$ first, and then try to go on to $M$." }] })
  return {
    ...b,
    enter: (S: Scene) => {
      b.enter(S)
      const R = S.moves!.road!
      R.onShut = S2 => {
        if (S2.got.has("moved")) return
        S2.got.add("moved"); S2.got.add("traced"); R.open = false; S2.note = null
        speak(S2, `We can't go on, because nobody has told us $${ends("AB")}$. So we find that first.`)
        also(S2, { arrows: [{ id: "need", a: F5.at.A, b: F5.at.B, col: PINK, plain: true, dash: true, w: 3.4, at: 0.3, dur: 1.2 }] })
      }
    },
  }
})()
const LONG: Beat[] = [
  stuck,
  askLin("l-ab", `What is $${ends("AB")}$?`, {
    F: F5, name: "AB", v: BA_, vars: ["a", "b"], scratch: true, wait: 3200, slips: [{ v: { a: 1, b: 1 }, say: `You go from $A$ back to $O$ first. That is against the arrow on $${A}$.` }],
    walk: [{ say: `Go from $A$ to $O$, and then from $O$ to $B$.`, show: light(F5, "AOB") }], then: drawn(F5, "AB"),
  }),
  askLin("l-am", `$${ends("AB")}=${B}-${A}$. So what is $${ends("AM")}$?`, {
    F: F5, name: "AM", v: { b: 0.5, a: -0.5 }, vars: ["a", "b"], know: K5, map: { tell: true }, work: () => [], wait: 4400, slips: [{ v: { b: 0.5, a: -1 }, say: `Halve both parts. Half of $-${A}$ is $-\\tfrac{1}{2}${A}$.` }, { v: { b: 1, a: -0.5 }, say: `Halve both parts, the $${B}$ as well.` }, { v: BA_, say: "That goes all the way to $B$. $M$ is only halfway." }],
    walk: [{ say: `$AM$ is half of $AB$. So halve $${B}-${A}$.`, show: light(F5, "AM") }], then: S => { drop(S, "lt*"); also(S, { arrows: [go(F5, "A", "M", { dur: 1.2 })] }); later(S, 1.3, S2 => speak(S2, `It is half of $${ends("AB")}$. You can write it with a bracket or without one.`)) },
  }),
  trace("l-go", "Now the way is open. Go from $O$ to $M$.", F5, {
    name: "OM", want: ["O", "A", "M"], know: K5, map: { tell: true }, wait: 3400, walk: [{ say: "Go from $O$ to $A$, and then on to $M$.", show: light(F5, "OAM") }],
  }),
  askLin("l-om", `Multiply out the bracket and put the like terms together. What is $${ends("OM")}$?`, {
    F: F5, name: "OM", v: { a: 0.5, b: 0.5 }, vars: ["a", "b"], know: K5, map: { tell: true }, path: ["O", "A", "M"], wait: 3800,
    slips: [{ v: { b: 0.5 }, say: `Halve both parts of the bracket. $${A}$ take away $\\tfrac{1}{2}${A}$ leaves some $${A}$.` }, { v: { a: 1.5, b: 0.5 }, say: `The bracket has $-${A}$ in it. So it is $1$ take away $\\tfrac{1}{2}$.` }, { v: { a: 1, b: 0.5 }, say: `There is a $-\\tfrac{1}{2}${A}$ in the bracket as well.` }],
    walk: [{ say: `Half of $${B}$ is $\\tfrac{1}{2}${B}$, and half of $-${A}$ is $-\\tfrac{1}{2}${A}$.` }, { say: `Then put the parts with $${A}$ together. Work out $1-\\tfrac{1}{2}$.` }], then: drawn(F5, "OM"),
  }),
  watch("l-see", `Does $\\tfrac{1}{2}${A}+\\tfrac{1}{2}${B}$ look right? Let's finish the parallelogram.`, S => {
    const D: Vec = [10, 7]
    on(chart({ ...F5, box: [-1, 11, -1, 8] })({ arrows: [go(F5, "O", "M", { at: -9, dur: 0.01 })] }))(S)
    also(S, { arrows: [{ id: "p1", a: F5.at.A, b: D, mid: true, tex: B, col: PINK, w: 3, side: 1, at: 2.4, dur: 1.4 }, { id: "p2", a: F5.at.B, b: D, mid: true, tex: A, col: BLUE, w: 3, side: -1, at: 3.4, dur: 1.4 }] })
    later(S, 6, S2 => { also(S2, { arrows: [{ id: "diag", a: F5.at.M, b: D, col: CHALK, w: 3.6, dur: 1.4 }] }); speak(S2, `$${A}+${B}$ goes all the way to the far corner. $M$ is halfway there, so it is half of $${A}+${B}$.`) })
  }, 11.4),
]

// ── exam questions ───────────────────────────────────────────────────────

const V = (s: string) => ends(s)
// s20_11 Q25
const X1 = `25 $O$, $P$ and $Q$ are points as shown in the diagram.\n$${V("OP")}=${A}-2${B}$ and $${V("OQ")}=4${A}+4${B}$.\nExpress $${V("PQ")}$, as simply as possible, in terms of $${A}$ and $${B}$.`
const G1: Fig = {
  box: [-2, 7, -1, 9], at: { O: [0, 8], P: [5.7, 5.1], Q: [4.9, 0] }, side: { O: "nw", P: "e", Q: "s" }, cols: colsOf("ab"),
  lines: [{ a: "O", b: "P", v: { a: 1, b: -2 }, name: `${A}-2${B}`, side: 1 }, { a: "O", b: "Q", v: { a: 4, b: 4 }, name: `4${A}+4${B}`, side: -1 }],
}
// s21_21 Q10(b)
const X2 = `10 (b) The diagram shows triangle $OPQ$.\n$${V("OP")}=${P}$ and $${V("OQ")}=${Q}$.\n$R$ is the point on $OQ$ such that $OR = 2RQ$.\n$S$ is the midpoint of $PQ$.\nExpress, as simply as possible, in terms of $${P}$ and/or $${Q}$`
const x2 = (k: string, n: string) => `${X2}\n(${k}) $${V(n)}$`
const G2: Fig = {
  box: [-1, 9.4, -1, 6.6], at: { O: [0, 0], P: [1.3, 5.6], Q: [8.4, 2.9], S: mid([1.3, 5.6], [8.4, 2.9]), R: mid([0, 0], [8.4, 2.9], 2 / 3) }, side: { O: "sw", P: "n", Q: "e", S: "ne", R: "se" }, cols: colsOf("pq"),
  lines: [{ a: "O", b: "P", v: { p: 1 }, name: P }, { a: "O", b: "Q", v: { q: 1 }, name: Q, on: ["R"] }, { a: "P", b: "Q", on: ["S"] }],
}
/** The same, with S named on its other side: the half after it is written where the name was. */
const G2r: Fig = { ...G2, side: { ...G2.side, S: "sw" } }
const K2: Known = { PQ: { q: 1, p: -1 } }
// s22_12 Q25
const X3 = `25 $OABC$ and $OPQR$ are parallelograms.\n$A$ is a point on $OP$ and $C$ is a point on $OR$.\n$${V("OA")}=${A}$ and $${V("OC")}=${C}$.\n$OA : OP = 1 : 4$ and $OC : CR = 2 : 3$.`
const X3_A = `(a) Find $${V("OR")}$ in terms of $${C}$.`, X3_B = `(b) Find $${V("CQ")}$, as simply as possible, in terms of $${A}$ and $${C}$.`, X3_C = "(c) Find the ratio $\\;$area $OABC$ : area $OPQR$."
const O3: Vec = [0, 0], R3: Vec = [1.25, 5], P3: Vec = [8, 0]
const G3: Fig = {
  box: [-1, 10.4, -1, 6], at: { O: O3, A: [2, 0], P: P3, C: mid(O3, R3, 0.4), B: [2.5, 2], R: R3, Q: [9.25, 5] }, side: { O: "sw", A: "s", P: "se", C: "w", B: "ne", R: "nw", Q: "ne" }, cols: colsOf("ac"),
  lines: [{ a: "O", b: "A", v: { a: 1 }, name: A, side: -1 }, { a: "A", b: "P" }, { a: "O", b: "C", v: { c: 1 }, name: C, side: 1 }, { a: "C", b: "R" }, { a: "C", b: "B" }, { a: "A", b: "B" }, { a: "R", b: "Q" }, { a: "P", b: "Q" }],
}
const K3: Known = { AP: { a: 3 }, CR: { c: 1.5 }, CB: { a: 1 }, AB: { c: 1 }, RQ: { a: 4 }, PQ: { c: 2.5 } }
// w23_11 Q23
const X4 = `23 In the diagram, $OABC$ is a parallelogram.\n$${V("OA")}=${A}$ and $${V("OC")}=${C}$.\n$X$ is the midpoint of $AC$.\n$Y$ is the point on $AB$ where $AY : YB = 2 : 1$.\nExpress, as simply as possible, in terms of $${A}$ and $${C}$`
const X4_A = `(a) $${V("AC")}$`, X4_B = "(b) the position vector of $X$", X4_C = `(c) $${V("YX")}$.`
const G4: Fig = {
  box: [-1, 11, -1, 6], at: { O: [0, 0], A: [2, 5], B: [10, 5], C: [8, 0] }, side: { O: "sw", A: "nw", B: "ne", C: "se" }, cols: colsOf("ac"),
  lines: [{ a: "O", b: "A", v: { a: 1 }, name: A }, { a: "O", b: "C", v: { c: 1 }, name: C }, { a: "A", b: "B" }, { a: "C", b: "B" }, { a: "A", b: "C" }],
}
const G4x: Fig = { ...G4, at: { ...G4.at, X: [5, 2.5], Y: mid([2, 5], [10, 5], 2 / 3) }, side: { ...G4.side, X: "ne", Y: "n" }, lines: [G4.lines[0], G4.lines[1], { a: "A", b: "B", on: ["Y"] }, G4.lines[3], { a: "A", b: "C", on: ["X"] }] }
// w20_22 Q8(b)
const X5 = `8 (b) The diagram shows a parallelogram $OBCE$.\n$${V("OA")}=${P}$ and $${V("OE")}=${Q}$.\n$AD$ is parallel to $OE$ and $OA : AB = 1 : 3$.\n$X$ is a point on $BC$ such that $BX : XC = 3 : 2$.\nExpress, as simply as possible, in terms of $${P}$ and/or $${Q}$`
const x5 = (k: string, n: string) => `${X5}\n(${k}) $${V(n)}$`
const G5: Fig = {
  box: [-1, 11.2, -1, 6], at: { O: [0, 0], A: [2.2, 0], B: [8.8, 0], E: [1.3, 5], D: [3.5, 5], C: [10.1, 5], X: [9.58, 3] }, side: { O: "sw", A: "s", B: "se", E: "nw", D: "n", C: "ne", X: "e" }, cols: colsOf("pq"),
  lines: [{ a: "O", b: "A", v: { p: 1 }, name: P }, { a: "A", b: "B" }, { a: "O", b: "E", v: { q: 1 }, name: Q }, { a: "A", b: "D" }, { a: "E", b: "D" }, { a: "D", b: "C" }, { a: "B", b: "C", on: ["X"] }],
}
// s24_12 Q25
const X6 = `25 $OCB$ is a triangle.\n$A$ is a point on $OC$ such that $OA : AC = 1 : 3$.\n$X$ is the midpoint of $BC$.\n$${V("OA")}=${A}$ and $${V("OB")}=${B}$.\nFind the position vector of $X$.\nGive your answer as simply as possible in terms of $${A}$ and $${B}$.`
const G6: Fig = {
  box: [-1, 11, -1, 6], at: { O: [0, 0], A: [2.5, 1.25], C: [10, 5], B: [6.5, 0], X: mid([6.5, 0], [10, 5]) }, side: { O: "sw", A: "nw", C: "ne", B: "se", X: "e" }, cols: colsOf("ab"),
  lines: [{ a: "O", b: "A", v: { a: 1 }, name: A }, { a: "A", b: "C" }, { a: "O", b: "B", v: { b: 1 }, name: B }, { a: "B", b: "C", on: ["X"] }],
}
/** Everything on the diagram may be gone along when the student works on their own: only the letters are written. */
const alone = (id: string, text: string, F: Fig, name: string, v: Lin, vars: string[], o: Pick<Parameters<typeof askLin>[2], "slips" | "walk" | "then" | "wait" | "miss" | "map">): Beat =>
  askLin(id, text, { F, name, v, vars, scratch: true, wait: 3600, then: drawn(F, name), ...o })

const EXAM: Beat[] = [
  ...inQuestion(X1, [
    qIntro("x1-intro", on(chart(G1)({ draw: true })), { say: "Here is a question from a past paper. We'll do it together.", after: 6.5 }),
    trace("x1-way", "Go from $P$ to $Q$, along the two lines we know.", G1, {
      name: "PQ", want: ["P", "O", "Q"], wait: 4600, walk: [{ say: "Go from $P$ back to $O$, and then on to $Q$.", show: light(G1, "POQ") }],
      then: (S, path) => { layWay(S, G1, path); later(S, 1, S2 => speak(S2, `The first step is against the arrow, so the minus goes in front of all of $${A}-2${B}$.`)) },
    }),
    askLin("x1-pq", `Take off the bracket. What is $${V("PQ")}$?`, {
      F: G1, name: "PQ", v: { a: 3, b: 6 }, vars: ["a", "b"], path: ["P", "O", "Q"], wait: 4000,
      slips: [{ v: { a: 3, b: 2 }, say: `The minus changes both signs in the bracket. Taking away $-2${B}$ is the same as adding $2${B}$.` }, { v: { a: 5, b: 2 }, say: `You added the two vectors. The first one needs a minus.` }],
      walk: [{ say: `The minus in front changes both signs. So $-(${A}-2${B})$ is $-${A}+2${B}$.` }, { say: `Now put the parts with $${A}$ together, and then the parts with $${B}$.` }], then: drawn(G1, "PQ"),
    }),
  ], { short: `Express $${V("PQ")}$, as simply as possible, in terms of $${A}$ and $${B}$.` }),
  ...inQuestion(x2("i", "PQ"), [
    qIntro("x2-intro", on(chart(G2)({ draw: true })), { say: "This one has three parts. We'll do it together too.", after: 7.5 }),
    trace("x2-way", "Part (i). Go from $P$ to $Q$ along the lines we know.", G2, { name: "PQ", want: ["P", "O", "R", "Q"], wait: 3600, one: true, shut: { PS: "This is the line we want to find. Go round by $O$." }, walk: [{ say: "Go from $P$ back to $O$, and then along to $Q$.", show: light(G2, "POQ") }] }),
    askLin("x2-pq", `So what is $${V("PQ")}$?`, {
      F: G2, name: "PQ", v: { q: 1, p: -1 }, vars: ["p", "q"], work: S => [wayNode(legsOf({ edges: edgesOf(G2) }, wayOf(S, "now", ["P", "O", "R", "Q"])), G2.cols)], wait: 3000,
      slips: [{ v: { p: 1, q: 1 }, say: `$P$ to $O$ is against the arrow on $${P}$. So it needs a minus.` }], walk: [{ say: `$P$ to $O$ is $-${P}$. $O$ to $Q$ is $${Q}$.` }], then: drawn(G2, "PQ"),
    }),
    trace("x2-os-way", `Part (ii). We know $${V("PQ")}$ now. Go from $O$ to $S$.`, G2, { name: "OS", want: ["O", "P", "S"], know: K2, map: { tell: true }, wait: 3600, walk: [{ say: "Go up to $P$ first. $S$ is halfway along $PQ$.", show: light(G2, "OPS") }] }),
    askLin("x2-os", `So what is $${V("OS")}$, as simply as possible?`, {
      F: G2, name: "OS", v: { p: 0.5, q: 0.5 }, vars: ["p", "q"], know: K2, map: { tell: true }, path: ["O", "P", "S"], wait: 3200,
      slips: [{ v: { q: 0.5 }, say: `Half of $-${P}$ is $-\\tfrac{1}{2}${P}$. So there is some $${P}$ left.` }, { v: { p: 1.5, q: 0.5 }, say: `The $${P}$ in the bracket has a minus.` }],
      walk: [{ say: "Halve both parts of the bracket first." }, { say: `Then put the parts with $${P}$ together.` }], then: drawn(G2, "OS"),
    }),
    trace("x2-sr-way", `Part (iii). Go from $S$ to $R$, whichever way you like.`, G2r, { name: "SR", want: ["S", "Q", "R"], know: K2, map: { tell: true }, wait: 4200, walk: [{ say: "You can go through $Q$. It is only two steps.", show: light(G2r, "SQR") }] }),
    askLin("x2-sr", `$OR = 2RQ$, so $R$ is $2$ parts out of $3$ along $OQ$. What is $${V("SR")}$?`, {
      F: G2r, name: "SR", v: { q: 1 / 6, p: -0.5 }, vars: ["p", "q"], know: K2, map: { tell: true }, path: ["S", "Q", "R"], wait: 4200,
      slips: [{ v: { q: -1 / 6, p: -0.5 }, say: `Look at the parts with $${Q}$ again. $\\tfrac{1}{2}$ is more than $\\tfrac{1}{3}$, so what is left is positive.` }, { v: { q: 5 / 6, p: -0.5 }, say: `$Q$ to $R$ goes against the arrow on $${Q}$. So take that part away.` }],
      walk: [{ say: `Take off the bracket first. Halve both $${Q}$ and $-${P}$.` }, { say: `Then put the parts with $${Q}$ together. Change the fractions into sixths.` }], then: drawn(G2r, "SR"),
    }),
  ], { parts: { "x2-os-way": x2("ii", "OS"), "x2-os": x2("ii", "OS"), "x2-sr-way": x2("iii", "SR"), "x2-sr": x2("iii", "SR") }, shorts: { "x2-way": `(i) $${V("PQ")}$`, "x2-pq": `(i) $${V("PQ")}$`, "x2-os-way": `$S$ is the midpoint of $PQ$.\n(ii) $${V("OS")}$`, "x2-os": `$S$ is the midpoint of $PQ$.\n(ii) $${V("OS")}$`, "x2-sr-way": `$OR = 2RQ$, and $S$ is the midpoint of $PQ$.\n(iii) $${V("SR")}$`, "x2-sr": `$OR = 2RQ$, and $S$ is the midpoint of $PQ$.\n(iii) $${V("SR")}$` } }),
  ...inQuestion(`${X3}\n${X3_A}`, [
    qIntro("x3-intro", on(chart(G3)({ draw: true })), { say: "There are ratios in this one. Let's do it together.", after: 7.5 }),
    pickBeat("x3-parts", `Part (a). $OC : CR = 2 : 3$. If $${C}$ is $2$ parts, how many parts is $OR$?`, beside(chart(G3)({ lit: ["OC", "CR"] })), {
      options: ["$3$", "$5$", "$6$"], answer: 1, after: 3600, notes: { 0: "$CR$ is $3$ parts. $OR$ is $OC$ and $CR$ together.", 2: "Add the two numbers in the ratio." }, rightNote: "Yes. $2$ parts and $3$ parts make $5$ parts.",
      then: S => also(S, { arrows: [{ id: "or", a: O3, b: R3, plain: true, parts: 5, col: "#fff067", w: 3, dur: 1.2 }] }),
    }),
    askLin("x3-or", `$${C}$ is $2$ of the $5$ parts. So what is $${V("OR")}$?`, {
      F: G3, name: "OR", v: { c: 2.5 }, vars: ["a", "c"], work: () => [], map: { arrows: [{ id: "or", a: O3, b: R3, plain: true, parts: 5, col: "#fff067", w: 3, at: -9, dur: 0.01 }] }, wait: 3000,
      slips: [{ v: { c: 1.5 }, say: "That is $CR$. $OR$ starts at $O$, so it is longer." }, { v: { c: 0.4 }, say: `$OR$ is longer than $${C}$, so the number must be more than $1$.` }, { v: { c: 5 }, say: `$${C}$ is $2$ parts and not $1$. So divide $5$ by $2$.` }],
      walk: [{ say: `$2$ parts make $${C}$, so $1$ part is $\\tfrac{1}{2}${C}$. $OR$ is $5$ of them.` }],
    }),
    trace("x3-way", "Part (b). Go from $C$ to $Q$. The long sides are parallel, so you know them all.", G3, { name: "CQ", want: ["C", "R", "Q"], know: K3, wait: 4600, one: true, walk: [{ say: "Go up to $R$, and then across to $Q$.", show: light(G3, "CRQ") }] }),
    askLin("x3-cq", `So what is $${V("CQ")}$, as simply as possible?`, {
      F: G3, name: "CQ", v: { a: 4, c: 1.5 }, vars: ["a", "c"], know: K3, work: S => [wayNode(legsOf({ edges: edgesOf(G3, K3) }, wayOf(S, "now", ["C", "R", "Q"])), G3.cols)], wait: 3400,
      slips: [{ v: { a: 3, c: 1.5 }, say: "$OA : OP = 1 : 4$, so all of $OP$ is $4$ parts. $RQ$ is as long as $OP$." }, { v: { a: 4, c: 2.5 }, say: "You went all the way from $O$ to $R$. Begin at $C$." }],
      walk: [{ say: `$C$ to $R$ is $3$ parts, and each part is $\\tfrac{1}{2}${C}$.`, show: light(G3, "CR") }, { say: `$R$ to $Q$ is the same as $O$ to $P$. That is $4${A}$.`, show: light(G3, "RQ") }], then: drawn(G3, "CQ"),
    }),
    (() => {
      const b = askBoxes("x3-area", `Part (c). $${V("OP")}$ is $4${A}$ and $${V("OR")}$ is $\\tfrac{5}{2}${C}$. What is the ratio of the areas?`, typing(chart(G3)({ more: { shapes: [{ id: "small", pts: [G3.at.O, G3.at.A, G3.at.B, G3.at.C], col: BLUE, at: 0.2, dur: 1 }, { id: "big", pts: [G3.at.O, G3.at.P, G3.at.Q, G3.at.R], col: PINK, fill: 0.08, at: 1, dur: 1.4 }] } })), {
        n: 2, shape: "split", typed: "1\n10", answer: 1,
        check: (_S, [p, q]) => (p > 0 && Math.abs(q / p - 10) < 1e-9 ? { v: "right" } : Math.abs(p / q - 10) < 1e-9 ? { v: "wrong", say: "The small one comes first in the question." } : Math.abs(q / p - 6.5) < 1e-9 ? { v: "wrong", say: "For an area, multiply the two numbers. Don't add them." } : q / p === 4 || q / p === 2.5 ? { v: "wrong", say: "That is only one of them. The area uses the base and the height." } : { v: "wrong", say: "Work out $4\\times\\tfrac{5}{2}$. That is how many times as big the large area is." }),
        form: S => row([multiBox(S, 0), op("rc", ":"), multiBox(S, 1)]),
        walk: [{ say: "The area of a parallelogram is base times height. So the area is $4\\times\\tfrac{5}{2}$ times as big." }], wait: 3600,
      })
      return b
    })(),
  ], { parts: { "x3-way": `${X3}\n${X3_B}`, "x3-cq": `${X3}\n${X3_B}`, "x3-area": `${X3}\n${X3_C}` }, shorts: { "x3-parts": `$OC : CR = 2 : 3$\n${X3_A}`, "x3-or": `$OC : CR = 2 : 3$\n${X3_A}`, "x3-way": `$OA : OP = 1 : 4$ and $OC : CR = 2 : 3$.\n${X3_B}`, "x3-cq": `$OA : OP = 1 : 4$ and $OC : CR = 2 : 3$.\n${X3_B}`, "x3-area": `$OA : OP = 1 : 4$ and $OC : CR = 2 : 3$.\n${X3_C}` } }),
  ...inQuestion(`${X4}\n${X4_A}`, [
    qIntro("x4-intro", on(chart(G4)({ draw: true })), { say: "Do this one on your own. You can still go along the lines with your finger.", after: 7.5 }),
    ...tracked("finding a vector between two points", [
      alone("x4-ac", `Part (a). What is $${V("AC")}$?`, G4, "AC", { c: 1, a: -1 }, ["a", "c"], { slips: [{ v: { a: 1, c: 1 }, say: `$A$ to $O$ is against the arrow on $${A}$. So it needs a minus.` }], walk: [{ say: "Go from $A$ back to $O$, and then along to $C$.", show: light(G4, "AOC") }] }),
    ]),
    mark("x4-mark", "The diagram doesn't show $X$. It is the midpoint of $AC$. Tap where it goes.", G4x, {
      n: "X", on: ["A", "C"], map: { pts: ["O", "A", "B", "C"] }, wait: 2200, early: "That is too near $A$. The midpoint is halfway.", late: "That is too near $C$. The midpoint is halfway.",
      walk: [{ say: "The midpoint has the same length on each side of it." }],
    }),
    mark("x4-mark2", "$Y$ is on $AB$, and $AY : YB = 2 : 1$. Tap where $Y$ goes.", G4x, {
      n: "Y", on: ["A", "B"], map: { pts: ["O", "A", "B", "C", "X"] }, wait: 4200, early: "That is too near $A$. $AY$ is the longer part, $2$ parts out of $3$.", late: "That is too near $B$. $YB$ is $1$ part out of $3$.",
      then: S => also(S, { arrows: [{ id: "cut", a: G4x.at.A, b: G4x.at.B, plain: true, parts: 3, col: "#888780", w: 2.2, dur: 0.01 }] }),
      walk: [{ say: "Cut $AB$ into $3$ equal parts. $Y$ is $2$ parts from $A$.", show: S => also(S, { arrows: [{ id: "cut", a: G4x.at.A, b: G4x.at.B, plain: true, parts: 3, col: "#888780", w: 2.2, dur: 0.01 }] }) }],
    }),
    ...tracked("going to a point partway along a line", [
      alone("x4-x", "Part (b). What is the position vector of $X$?", G4x, "OX", { a: 0.5, c: 0.5 }, ["a", "c"], {
        slips: [{ v: { a: -0.5, c: 0.5 }, say: `That is $${V("AX")}$. Begin at $O$, so go along $${A}$ first.` }, { v: { c: 0.5 }, say: `Half of $-${A}$ is $-\\tfrac{1}{2}${A}$. So there is some $${A}$ left.` }, { v: { a: 1, c: 0.5 }, say: `$AX$ is half of $${C}-${A}$. Halve both parts of it.` }],
        walk: [{ say: "The position vector of $X$ goes from $O$ to $X$.", show: light(G4x, "OAX") }, { say: `$${V("AX")}$ is half of $${V("AC")}$, so halve $${C}-${A}$.` }],
      }),
      alone("x4-yx", `Part (c). What is $${V("YX")}$?`, G4x, "YX", { a: -0.5, c: -1 / 6 }, ["a", "c"], {
        slips: [{ v: { a: 0.5, c: 1 / 6 }, say: "That goes from $X$ to $Y$. We want to go from $Y$ to $X$." }, { v: { a: -0.5, c: 7 / 6 }, say: `$Y$ to $A$ goes against $${C}$. So it is $-\\tfrac{2}{3}${C}$.` }, { v: { a: -0.5, c: 1 / 6 }, say: `$Y$ to $A$ is $-\\tfrac{2}{3}${C}$, and that is $2$ parts out of $3$.` }],
        walk: [{ say: "Go from $Y$ back to $A$, and then on to $X$.", show: light(G4x, "YAX") }, { say: `$AB$ is the same as $OC$, so it is $${C}$. $AY$ is $2$ parts out of $3$.` }, { say: `$${V("AX")}$ is $\\tfrac{1}{2}(${C}-${A})$. Add the two steps.` }],
      }),
    ]),
  ], { parts: { "x4-mark": `${X4}\n${X4_B}`, "x4-mark2": `${X4}\n${X4_B}`, "x4-x": `${X4}\n${X4_B}`, "x4-yx": `${X4}\n${X4_C}` }, shorts: { "x4-ac": `$OABC$ is a parallelogram.\n${X4_A}`, "x4-mark": `$X$ is the midpoint of $AC$.\n${X4_B}`, "x4-mark2": `$AY : YB = 2 : 1$\n${X4_B}`, "x4-x": `$X$ is the midpoint of $AC$.\n${X4_B}`, "x4-yx": `$X$ is the midpoint of $AC$, and $AY : YB = 2 : 1$.\n${X4_C}` } }),
  ...inQuestion(x5("i", "OC"), [
    qIntro("x5-intro", on(chart(G5)({ draw: true })), { say: "Here is another one for you to do on your own.", after: 7.5 }),
    ...tracked("using ratios on parallel sides", [
      alone("x5-oc", `Part (i). What is $${V("OC")}$?`, G5, "OC", { p: 4, q: 1 }, ["p", "q"], { slips: [{ v: { p: 3, q: 1 }, say: "$AB$ is $3$ parts. $OB$ is $1+3$ parts." }, { v: { p: 1, q: 1 }, say: `$OA$ is only the first part of $OB$. All of $OB$ is longer than $${P}$.` }], walk: [{ say: `$OA : AB = 1 : 3$, so $OB$ is $4$ parts. Each part is $${P}$.`, show: light(G5, "OAB") }, { say: `$${V("BC")}$ is the same as $${V("OE")}$.`, show: light(G5, "BXC") }] }),
      alone("x5-ax", `Part (ii). What is $${V("AX")}$?`, G5, "AX", { p: 3, q: 3 / 5 }, ["p", "q"], { slips: [{ v: { p: 4, q: 3 / 5 }, say: "Begin at $A$ and not at $O$. $AB$ is $3$ parts." }, { v: { p: 3, q: 1 }, say: "$X$ is only part of the way up $BC$. $BX : XC = 3 : 2$." }, { v: { p: 3, q: 3 / 2 }, say: "$BX$ is $3$ parts out of $5$, because $3+2=5$." }, { v: { p: 3, q: 2 / 5 }, say: "That is $XC$. $BX$ is the longer part." }], walk: [{ say: "Go from $A$ to $B$, and then up to $X$.", show: light(G5, "ABX") }, { say: "$BX : XC = 3 : 2$. So $BX$ is $3$ parts out of $5$." }] }),
      alone("x5-ex", `Part (iii). What is $${V("EX")}$?`, G5, "EX", { p: 4, q: -2 / 5 }, ["p", "q"], { slips: [{ v: { p: 4, q: 2 / 5 }, say: `$C$ to $X$ goes down, against $${Q}$. So it needs a minus.` }, { v: { p: 4, q: -3 / 5 }, say: "$CX$ is $2$ parts out of $5$. $BX$ is the one with $3$ parts." }], walk: [{ say: "Go along the top from $E$ to $C$, and then down to $X$.", show: light(G5, "EDCX") }, { say: `$${V("EC")}$ is the same as $${V("OB")}$. $CX$ is $2$ parts out of $5$.` }] }),
    ]),
  ], { parts: { "x5-ax": x5("ii", "AX"), "x5-ex": x5("iii", "EX") }, shorts: { "x5-oc": `$OA : AB = 1 : 3$\n(i) $${V("OC")}$`, "x5-ax": `$OA : AB = 1 : 3$ and $BX : XC = 3 : 2$.\n(ii) $${V("AX")}$`, "x5-ex": `$OA : AB = 1 : 3$ and $BX : XC = 3 : 2$.\n(iii) $${V("EX")}$` } }),
  ...inQuestion(X6, [
    qIntro("x6-intro", on(chart(G6)({ draw: true })), { say: "Last one. The question doesn't split it into steps for you.", after: 7.5 }),
    ...tracked("planning a longer way", [
      alone("x6-ox", "What is the position vector of $X$?", G6, "OX", { a: 2, b: 0.5 }, ["a", "b"], {
        wait: 4200,
        slips: [{ v: { a: 2, b: -0.5 }, say: `That is $${V("BX")}$. Begin at $O$, so go along $${B}$ first.` }, { v: { a: 1.5, b: 0.5 }, say: "$OA : AC = 1 : 3$, so all of $OC$ is $4$ parts." }, { v: { a: 4, b: 0.5 }, say: `Halve all of $${V("BC")}$, the $4${A}$ as well.` }, { v: { a: 2, b: 1.5 }, say: `$B$ to $O$ is against the arrow. So $${V("BC")}$ is $-${B}+4${A}$.` }, { v: { a: 2 }, say: `Half of $-${B}$ is $-\\tfrac{1}{2}${B}$. So there is some $${B}$ left.` }],
        walk: [{ say: "Go from $O$ to $B$, and then on to $X$.", show: light(G6, "OBX") }, { say: `We need $${V("BC")}$ first. Go from $B$ to $O$, and then to $C$.`, show: light(G6, "BOAC") }, { say: `$OC$ is $4${A}$. $BX$ is half of $BC$.` }],
      }),
    ]),
  ], { short: "$OA : AC = 1 : 3$, and $X$ is the midpoint of $BC$.\nFind the position vector of $X$." }),
]

// ── the check ────────────────────────────────────────────────────────────

const tri = (o: { p: string; q: string; v: Lin; w: Lin; cols: string; on?: [string, number] }): Fig => {
  const p: Vec = [2, 5], q: Vec = [8.5, 1.6]
  return {
    box: [-1.4, 9.6, -1, 6.2], at: { O: [0, 0], [o.p]: p, [o.q]: q, ...(o.on ? { [o.on[0]]: mid(p, q, o.on[1]) } : {}) }, side: { O: "sw", [o.p]: "nw", [o.q]: "e", ...(o.on ? { [o.on[0]]: "ne" } : {}) }, cols: colsOf(o.cols),
    lines: [{ a: "O", b: o.p, v: o.v, name: linTex(o.v), side: 1 }, { a: "O", b: o.q, v: o.w, name: linTex(o.w), side: -1 }, { a: o.p, b: o.q, ...(o.on ? { on: [o.on[0]] } : {}) }],
  }
}
const par = (m: string, on: "AB" | "BC"): Fig => {
  const at: Record<string, Vec> = { O: [0, 0], A: [2, 4.6], B: [9, 4.6], C: [7, 0] }, [x, y] = on === "AB" ? ["A", "B"] : ["C", "B"]
  return { box: [-1, 10, -1, 5.8], at: { ...at, [m]: mid(at[x], at[y]) }, side: { O: "sw", A: "nw", B: "ne", C: "se", [m]: on === "AB" ? "n" : "e" }, cols: colsOf("ac"), lines: [{ a: "O", b: "A", v: { a: 1 }, name: A }, { a: "O", b: "C", v: { c: 1 }, name: C }, { a: "A", b: "B", ...(on === "AB" ? { on: [m] } : {}) }, { a: "C", b: "B", ...(on === "BC" ? { on: [m] } : {}) }] }
}
const T1 = tri({ p: "A", q: "B", v: { a: 2, b: 1 }, w: { a: 5, b: -3 }, cols: "ab" }), T1b = tri({ p: "C", q: "D", v: { a: 4, b: -1 }, w: { a: 1, b: 2 }, cols: "ab" })
const T3 = tri({ p: "P", q: "Q", v: { p: 1 }, w: { q: 1 }, cols: "pq", on: ["T", 1 / 4] }), T3b = tri({ p: "P", q: "Q", v: { p: 1 }, w: { q: 1 }, cols: "pq", on: ["T", 2 / 5] })
const M2 = par("M", "AB"), M2b = par("N", "BC")
const CHECK = checkUp("c", [
  pictured("finding a vector between two points", [`$${V("OA")}=2${A}+${B}$ and $${V("OB")}=5${A}-3${B}$.`, alone("c1", `Find $${V("AB")}$, as simply as possible.`, T1, "AB", { a: 3, b: -4 }, ["a", "b"], { slips: [{ v: { a: 3, b: -2 }, say: `The minus changes both signs in $2${A}+${B}$. So there is $-${B}$ as well.` }, { v: { a: 7, b: -2 }, say: "You added them. $A$ to $O$ is against the arrow, so it needs a minus." }], walk: [{ say: `Go from $A$ to $O$, and then to $B$. The first step is $-(2${A}+${B})$.`, show: light(T1, "AOB") }] })],
    [`$${V("OC")}=4${A}-${B}$ and $${V("OD")}=${A}+2${B}$.`, alone("c1-like", `One more. Find $${V("CD")}$, as simply as possible.`, T1b, "CD", { b: 3, a: -3 }, ["a", "b"], { slips: [{ v: { a: -3, b: 1 }, say: `Taking away $-${B}$ is the same as adding $${B}$.` }, { v: { a: 5, b: 1 }, say: "You added them. $C$ to $O$ is against the arrow, so it needs a minus." }], walk: [{ say: `Go from $C$ to $O$, and then to $D$. The first step is $-(4${A}-${B})$.`, show: light(T1b, "COD") }] })]),
  pictured("using opposite sides and midpoints", [`$OABC$ is a parallelogram. $${V("OA")}=${A}$ and $${V("OC")}=${C}$.\n$M$ is the midpoint of $AB$.`, alone("c2", `Find $${V("CM")}$.`, M2, "CM", { a: 1, c: -0.5 }, ["a", "c"], { slips: [{ v: { a: 1, c: 0.5 }, say: `$B$ to $M$ goes back, against $${C}$. So it needs a minus.` }, { v: { a: 1, c: -1.5 }, say: "You go back to $O$, up to $A$, and then forward to $M$." }], walk: [{ say: "Go up from $C$ to $B$, and then back to $M$.", show: light(M2, "CBM") }, { say: `$${V("CB")}$ is $${A}$, because it is opposite $OA$.` }] })],
    [`$OABC$ is a parallelogram. $${V("OA")}=${A}$ and $${V("OC")}=${C}$.\n$N$ is the midpoint of $BC$.`, alone("c2-like", `One more. Find $${V("AN")}$.`, M2b, "AN", { c: 1, a: -0.5 }, ["a", "c"], { slips: [{ v: { c: 1, a: 0.5 }, say: `$B$ to $N$ goes down, against $${A}$. So it needs a minus.` }], walk: [{ say: "Go across from $A$ to $B$, and then down to $N$.", show: light(M2b, "ABN") }, { say: `$${V("AB")}$ is $${C}$, because it is opposite $OC$.` }] })]),
  pictured("going to a point partway along a line", [`$${V("OP")}=${P}$ and $${V("OQ")}=${Q}$.\n$T$ is on $PQ$ and $PT : TQ = 1 : 3$.`, alone("c3", `Find $${V("OT")}$, as simply as possible.`, T3, "OT", { p: 3 / 4, q: 1 / 4 }, ["p", "q"], { slips: [{ v: { p: 2 / 3, q: 1 / 3 }, say: "Count all the parts. $1$ and $3$ make $4$." }, { v: { p: 1 / 4, q: 3 / 4 }, say: "$PT$ is the short part, only $1$ out of $4$." }, { v: { p: -1 / 4, q: 1 / 4 }, say: `That is $${V("PT")}$. Begin at $O$.` }], walk: [{ say: `Go from $O$ to $P$, and then to $T$. $${V("PQ")}$ is $${Q}-${P}$.`, show: light(T3, "OPT") }, { say: "$PT$ is $1$ part out of $4$." }] })],
    [`$${V("OP")}=${P}$ and $${V("OQ")}=${Q}$.\n$T$ is on $PQ$ and $PT : TQ = 2 : 3$.`, alone("c3-like", `One more. Find $${V("OT")}$, as simply as possible.`, T3b, "OT", { p: 3 / 5, q: 2 / 5 }, ["p", "q"], { slips: [{ v: { p: 1 / 3, q: 2 / 3 }, say: "Count all the parts. $2$ and $3$ make $5$." }, { v: { p: 2 / 5, q: 3 / 5 }, say: "$PT$ is $2$ parts out of $5$, and not $3$." }, { v: { p: -2 / 5, q: 2 / 5 }, say: `That is $${V("PT")}$. Begin at $O$.` }], walk: [{ say: `Go from $O$ to $P$, and then to $T$. $${V("PQ")}$ is $${Q}-${P}$.`, show: light(T3b, "OPT") }, { say: "$PT$ is $2$ parts out of $5$." }] })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, to find a vector, go there along lines you know.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Add up every vector that you pass. Any way will do.",
          "Going against an arrow gives a minus.",
          "Sides that are parallel and the same length are the same vector.",
          "For a ratio, count all the parts. $2 : 1$ is $3$ parts, so the first piece is $\\tfrac{2}{3}$.",
          "If you don't know a line yet, find it first.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...ROADS, ...SAME, ...NETS, ...PART, ...LONG, ...EXAM, ...CHECK, ...END]
const PARTS: [string, string][] = [
  ["r-go", "Going along the lines"],
  ["s-slide", "The same vector again"],
  ["n-way", "Any way will do"],
  ["h-mid", "Part of a line"],
  ["l-stop", "A line we don't know yet"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)
void sameL; void slipper; void AB_

export const BEATS = withSay(BEATS_LIST)
