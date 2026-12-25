/**
 * Travel and conversion graphs (2.9, the first of two lessons), on the
 * number board with the graph piece.
 *
 * Reading a graph first, on a conversion graph (kilometres into miles: up
 * from the value to the line, then across; and back the other way), then
 * drawing one from one fact (it is a straight line through 0: direct
 * proportion). Then a journey as a graph: a dot on a road over the graph
 * moves as the line is drawn, so up is going away, flat is stopped, down is
 * coming back, and steeper is faster. Speed from a part of the line (an hour
 * is so many lots of the minutes it took), average speed for a whole
 * journey, and drawing a journey: a second person setting out, where two
 * lines cross, and the rest of a journey from its speed.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s16_12 Q3 $100 = £56 conversion graph [1] ruled line through (0, 0) and
 * (100, 56), $64 → £35 to 37 [1]; s21_12 Q12(a) Lara 24 km from 10 00 to
 * 11 30 → 16 km/h [3] (B1 24 or 1.5 h, M1 24 ÷ time); s24_11 Q9(a) stage
 * BC 6 km in 30 min → 12 km/h [2] (B1 6 km or 30 min); w20_12 Q18 Safira
 * (a) 5 minutes, (b)(i) line (08 30, 0) to (08 45, 1200), (ii) 400 m,
 * (c) 4.8 km/h [2]; s23_21 Q8(a) Maya (i) (11 00, 42) to (12 30, 42), then
 * to (13 42, 0) [2], (ii) 13 42 [1].
 *
 * Colours: the journey line chalk (the paper's line), a second journey
 * orange, readings yellow, time blue, distance pink, results green.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, YELLOW, PINK, GREEN, CHALK, ORANGE, resetBeat, c } from "./scene"
import { type Beat, look, lit, watch, room, ask, askBoxes, tapGraph, inQuestion, qIntro, withSay, multiBox } from "./kit"
import { graph, clockTex, type GraphSpec, type GLine, type GPt, type GRead, type GTri, type GSpan, type GHit } from "./graph"
import { checkUp, lookBack, pictured } from "./open-kit"
import { moveIt, offTarget } from "./mover"

// ── helpers ──────────────────────────────────────────────────────────────

// the keypad beside the working on a wide screen, so the graph keeps its height
const keys = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, true, eq, undefined, true) }
const pic = (S: Scene, eq = 0) => { resetBeat(S); room(S, false, eq) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = () => f(); look(S, ["eq"]) }
const words = (t: string) => `\\text{${t}}`
const T = (t: string | number) => c(BLUE, String(t))
const D = (t: string | number) => c(PINK, String(t))
const G = (t: string | number) => c(GREEN, String(t))
const hm = (h: number, m: number) => h * 60 + m

type Lines = (Omit<GLine, "t0" | "dur"> & { at?: number; dur?: number })[]
type Extra = { lines?: Lines; pts?: (Omit<GPt, "t0"> & { at?: number })[]; reads?: (Omit<GRead, "t0"> & { at?: number })[]; tris?: (Omit<GTri, "t0"> & { at?: number })[]; spans?: (Omit<GSpan, "t0"> & { at?: number })[]; tap?: GraphSpec["tap"]; snap?: Vec; want?: string[] }
/** A graph made of a base (axes and its own lines) and what this beat adds. */
const board = (base: GraphSpec) => (x: Extra = {}) => (S: Scene) => {
  graph(S, { ...base, lines: [...(base.lines ?? []), ...(x.lines ?? [])], pts: [...(base.pts ?? []), ...(x.pts ?? [])], reads: x.reads, tris: x.tris, spans: x.spans, tap: x.tap, snap: x.snap ?? base.snap, want: x.want })
}
/** A dashed leg of a reading. */
const leg = (id: string, a: Vec, b: Vec, at = 0.3, col = YELLOW) => ({ id, pts: [a, b], col, dash: true, dur: 1, at })
/** "That is 40 km and 25 miles." */
const where = (h: GHit, xs: string, ys: string, clock = false) => `That is $${clock ? clockTex(h.x ?? 0) : h.x}$ ${xs} and $${h.y}$ ${ys}.`

// ── 1. Conversion graphs ─────────────────────────────────────────────────

const KM_LINE = { id: "cv", pts: [[0, 0], [80, 50]] as Vec[], col: CHALK, dur: 1.6 }
const KM = board({ x0: 0, x1: 80, y0: 0, y1: 50, xs: 10, ys: 10, xm: 2, ym: 2, xName: "Kilometres", yName: "Miles", lines: [KM_LINE] })
const DOL = (line: boolean) => board({ x0: 0, x1: 200, y0: 0, y1: 100, xs: 20, ys: 20, xm: 4, ym: 2, xName: "Dollars ($\\text{\\textdollar}$)", yName: "Pounds (£)", lines: line ? [{ id: "dl", pts: [[0, 0], [1000 / 5.6, 100]], col: CHALK, dur: 1.8 }] : [], snap: [4, 2] })
const onLine = (h: GHit, f: (x: number) => number, tol: number) => h.x !== undefined && h.y !== undefined && Math.abs(h.y - f(h.x)) <= tol

const CONVERT: Beat[] = [
  watch("cv-intro", "This graph changes kilometres into miles.", S => { pic(S); KM()(S) }, 4.4),
  watch("cv-up", "To change $40$ km into miles, go up from $40$ to the line.", S => {
    pic(S); KM({ lines: [leg("u", [40, 0], [40, 25], 0.6)], pts: [{ id: "p", x: 40, y: 25, col: YELLOW, at: 1.6 }] })(S)
  }, 5),
  watch("cv-across", "Then go across and read the miles. $40$ km is $25$ miles.", S => {
    pic(S); KM({ lines: [leg("u", [40, 0], [40, 25], 0), leg("a", [40, 25], [0, 25], 0.6)], pts: [{ id: "p", x: 40, y: 25, col: YELLOW, at: 0 }, { id: "m", x: 0, y: 25, col: GREEN, tex: G(25), side: "w", at: 1.6 }] })(S)
  }, 5.4),
  tapGraph("cv-tap", "Now change $64$ km into miles. Tap the line at $64$ km.", S => { pic(S); KM({ tap: "grid", snap: [2, 2], want: ["64,40"] })(S) }, {
    check: (_S, h) => (h.x !== undefined && Math.abs(h.x - 64) <= 2 && onLine(h, x => x * 0.625, 2.5) ? true : h.x !== undefined && Math.abs(h.x - 64) <= 2 ? "Go up from $64$ until you reach the line." : onLine(h, x => x * 0.625, 2.5) ? `That is $${h.x}$ km. Find $64$ on the bottom first.` : where(h, "km", "miles")),
    then: S => { KM({ lines: [leg("u", [64, 0], [64, 40], 0.1), leg("a", [64, 40], [0, 40], 1.1)], pts: [{ id: "p", x: 64, y: 40, col: YELLOW, at: 0 }] })(S) },
    walk: [{ say: "Find $64$ on the bottom. It is between $60$ and $70$." }, { say: "Go straight up from there to the line." }],
    wait: 3400,
  }),
  ask("cv-read", "How many miles is $64$ km?", S => {
    keys(S); KM({ lines: [leg("u", [64, 0], [64, 40], 0), leg("a", [64, 40], [0, 40], 0)], pts: [{ id: "p", x: 64, y: 40, col: YELLOW, at: 0 }] })(S)
  }, {
    answer: 40, calc: true,
    form: (_S, box) => row([atom("ql", `${words("64 km")}`), op("qe", "="), box, atom("qu", words(" miles"))]),
    slips: [{ v: "64", say: "Read the miles, where the dashed line meets the side." }, { v: "38", say: "Each small square up is $2$ miles. Count again from $30$." }, { v: "42", say: "Each small square up is $2$ miles. Count again from $40$." }],
    walk: [{ say: "Follow the dashed line across to the miles.", show: S => { if (S.graph) S.graph.lines = S.graph.lines.map(l => (l.id === "a" ? { ...l, lit: [0] } : l)) } }, { say: "Each small square up is $2$ miles." }],
  }),
  tapGraph("cv-back-tap", "Now the other way. Change $15$ miles into km. Tap the line at $15$ miles.", S => { pic(S); KM({ tap: "grid", snap: [2, 1], want: ["24,15"] })(S) }, {
    check: (_S, h) => (h.y !== undefined && Math.abs(h.y - 15) <= 1 && onLine(h, x => x * 0.625, 1.6) ? true : h.y !== undefined && Math.abs(h.y - 15) <= 1 ? "Go across from $15$ until you reach the line." : onLine(h, x => x * 0.625, 2.5) ? `That is $${h.y}$ miles. Find $15$ on the side first.` : where(h, "km", "miles")),
    then: S => { KM({ lines: [leg("a", [0, 15], [24, 15], 0.1), leg("d", [24, 15], [24, 0], 1.1)], pts: [{ id: "p", x: 24, y: 15, col: YELLOW, at: 0 }] })(S) },
    walk: [{ say: "Find $15$ up the side. It is halfway between $10$ and $20$." }, { say: "Go straight across from there to the line." }],
    wait: 3400,
  }),
  ask("cv-back", "How many km is $15$ miles?", S => {
    keys(S); KM({ lines: [leg("a", [0, 15], [24, 15], 0), leg("d", [24, 15], [24, 0], 0)], pts: [{ id: "p", x: 24, y: 15, col: YELLOW, at: 0 }] })(S)
  }, {
    answer: 24, calc: true,
    form: (_S, box) => row([atom("ql", words("15 miles")), op("qe", "="), box, atom("qu", words(" km"))]),
    slips: [{ v: "15", say: "Read the km, where the dashed line meets the bottom." }, { v: "22", say: "Each small square along is $2$ km. Count again from $20$." }, { v: "26", say: "Each small square along is $2$ km. Count again from $20$." }],
    walk: [{ say: "Follow the dashed line down to the km." }, { say: "Each small square along is $2$ km." }],
  }),
  watch("cv-prop", "The line is straight and starts at $0$. Miles are directly proportional to kilometres.", S => { pic(S); KM()(S) }, 5.6),
  // s16_12 Q3
  ...inQuestion("3 It is given that $100$ dollars ($\\text{\\textdollar}$) is equivalent to $56$ pounds (£).\n(a) Use this information to draw a conversion graph between pounds and dollars on the grid below.", [
    qIntro("x1-intro", S => { pic(S); DOL(false)()(S) }),
    watch("x1-zero", "$0$ dollars is $0$ pounds, so the line starts at $0$.", S => { pic(S); DOL(false)({ pts: [{ id: "o", x: 0, y: 0, col: YELLOW, cross: true }] })(S) }, 4.8),
    tapGraph("x1-tap", "Tap the point for $100$ dollars and $56$ pounds.", S => { pic(S); DOL(false)({ pts: [{ id: "o", x: 0, y: 0, col: YELLOW, cross: true, at: 0 }], tap: "grid", want: ["100,56"] })(S) }, {
      check: (_S, h) => (h.x === 100 && h.y === 56 ? true : h.x === 56 && h.y === 100 ? "Dollars go along the bottom, and pounds go up." : h.x === 100 ? `That is $100$ dollars, but $${h.y}$ pounds. Go up to $56$.` : h.y === 56 ? `That is $56$ pounds, but $${h.x}$ dollars. Go along to $100$.` : where(h, "dollars", "pounds")),
      then: S => { DOL(false)({ pts: [{ id: "o", x: 0, y: 0, col: YELLOW, cross: true, at: 0 }, { id: "q", x: 100, y: 56, col: YELLOW, cross: true, at: 0 }] })(S) },
      walk: [{ say: "Find $100$ dollars along the bottom." }, { say: "Go up to $56$ pounds. Each small square up is $2$." }],
    }),
    watch("x1-line", "A ruled line through both points is the graph.", S => {
      pic(S); DOL(true)({ pts: [{ id: "o", x: 0, y: 0, col: YELLOW, cross: true, at: 0 }, { id: "q", x: 100, y: 56, col: YELLOW, cross: true, at: 0 }] })(S)
    }, 4.8),
    watch("x1-mark", "The ruled line through $(0, 0)$ and $(100, 56)$ earns the mark.", S => {
      pic(S); DOL(true)({ pts: [{ id: "o", x: 0, y: 0, col: GREEN, cross: true, at: 0 }, { id: "q", x: 100, y: 56, col: GREEN, cross: true, at: 0 }] })(S)
    }, 4.8),
  ]),
  ...inQuestion("(b) Use your graph to convert $\\text{\\textdollar}64$ to pounds.", [
    qIntro("x2-intro", S => { pic(S); DOL(true)()(S) }, { say: "Here is part (b) of the same question." }),
    tapGraph("x2-tap", "Tap the line at $64$ dollars.", S => { pic(S); DOL(true)({ tap: "grid", want: ["64,36"] })(S) }, {
      check: (_S, h) => (h.x === 64 && onLine(h, x => x * 0.56, 2.2) ? true : h.x === 64 ? "Go up from $64$ until you reach the line." : onLine(h, x => x * 0.56, 2.2) ? `That is $${h.x}$ dollars. Find $64$ on the bottom first.` : where(h, "dollars", "pounds")),
      then: S => { DOL(true)({ lines: [leg("u", [64, 0], [64, 35.84], 0.1), leg("a", [64, 35.84], [0, 35.84], 1.1)], pts: [{ id: "p", x: 64, y: 35.84, col: YELLOW, at: 0 }] })(S) },
      walk: [{ say: "Find $64$ along the bottom. Each small square is $4$ dollars." }, { say: "Go straight up from there to the line." }],
      wait: 3400,
    }),
    ask("x2-read", "How many pounds is $\\text{\\textdollar}64$?", S => {
      keys(S); DOL(true)({ lines: [leg("u", [64, 0], [64, 35.84], 0), leg("a", [64, 35.84], [0, 35.84], 0)], pts: [{ id: "p", x: 64, y: 35.84, col: YELLOW, at: 0 }] })(S)
    }, {
      answer: 36, calc: true, dec: true, tol: 1,
      form: (_S, box) => row([atom("ql", "\\pounds"), box]),
      slips: [{ v: "64", say: "Read the pounds, where the dashed line meets the side." }, { v: "46", say: "Each small square up is $2$ pounds. Count up from $20$." }],
      walk: [{ say: "Follow the dashed line across to the pounds." }, { say: "Each small square up is $2$ pounds." }],
    }),
    watch("x2-mark", "The mark scheme takes anything from $35$ to $37$, since a reading can be a little out.", S => { pic(S); DOL(true)({ lines: [leg("u", [64, 0], [64, 35.84], 0), leg("a", [64, 35.84], [0, 35.84], 0)] })(S) }, 5.4),
  ]),
]

// ── 2. A journey as a graph ──────────────────────────────────────────────

const RIDE: Vec[] = [[0, 0], [20, 6], [35, 6], [45, 8], [75, 0]]
const ride = (o: { draw?: number; at?: number; lit?: number[] } = {}) => board({
  x0: 0, x1: 80, y0: 0, y1: 8, xs: 10, ys: 2, xm: 2, ym: 0.4, xName: "Time (minutes)", yName: "Distance from home (km)",
  lines: [{ id: "j", pts: RIDE, col: CHALK, dur: o.draw ?? 1.8, at: o.at ?? 0.3, lit: o.lit }],
  road: { line: "j", mode: "dist", names: ["home", "park"], col: CHALK },
})

const JOURNEY: Beat[] = [
  watch("jg-road", "Ali cycles from home to a park and back.", S => { pic(S); ride({ at: 99 })()(S) }, 4.4),
  watch("jg-axes", "Time goes along the bottom. His distance from home goes up the side.", S => { pic(S); ride({ at: 99 })()(S) }, 5),
  watch("jg-draw", "Watch the dot on the road and the line together.", S => { pic(S); ride({ draw: 9, at: 0.8 })()(S) }, 11.4),
  watch("jg-up", "Going away from home, the line goes up.", S => { pic(S); ride({ at: 0, draw: 0.01, lit: [0] })()(S) }, 4.4),
  tapGraph("jg-stop", "He stops to rest on the way. Tap the part of the line where he stops.", S => { pic(S); ride({ at: 0, draw: 0.01 })({ tap: "line", want: ["j:1"] })(S) }, {
    check: (_S, h) => (h.seg === 1 ? true : h.seg === 3 ? "There the distance from home is going down. He is coming back." : "There the distance from home is going up, so he is moving."),
    then: S => { ride({ at: 0, draw: 0.01, lit: [1] })()(S) },
    walk: [{ say: "When he stops, his distance from home does not change." }, { say: "Look for the part where the line does not go up or down." }],
  }),
  watch("jg-flat", "The line is flat. Time goes on, but his distance from home stays the same.", S => { pic(S); ride({ at: 0, draw: 0.01, lit: [1] })()(S) }, 5.6),
  ask("jg-long", "How long does he stop for?", S => { keys(S); ride({ at: 0, draw: 0.01, lit: [1] })()(S) }, {
    answer: 15, calc: true,
    form: (_S, box) => row([atom("ql", words("stopped for")), box, atom("qu", words(" minutes"))]),
    slips: [
      { v: "35", say: "$35$ minutes is when he sets off again. How long is it from $20$ to $35$?" },
      { v: "20", say: "$20$ minutes is when he stops. How long is it from $20$ to $35$?" },
    ],
    walk: [{ say: "He stops at $20$ minutes.", show: S => { ride({ at: 0, draw: 0.01, lit: [1] })({ lines: [leg("s0", [20, 6], [20, 0], 0, BLUE)] })(S) } }, { say: "He sets off again at $35$ minutes.", show: S => { ride({ at: 0, draw: 0.01, lit: [1] })({ lines: [leg("s0", [20, 6], [20, 0], 0, BLUE), leg("s1", [35, 6], [35, 0], 0, BLUE)] })(S) } }],
    then: S => { ride({ at: 0, draw: 0.01, lit: [1] })({ spans: [{ id: "st", x0: 20, x1: 35, y: 6, col: BLUE, tex: T("15\\text{ min}") }] })(S) },
  }),
  tapGraph("jg-back", "Which part shows Ali coming back home? Tap it.", S => { pic(S); ride({ at: 0, draw: 0.01 })({ tap: "line", want: ["j:3"] })(S) }, {
    check: (_S, h) => (h.seg === 3 ? true : h.seg === 1 ? "There he has stopped. The distance does not change." : "There the distance from home is going up. He is going away."),
    then: S => { ride({ at: 0, draw: 0.01, lit: [3] })()(S) },
    walk: [{ say: "Coming back, his distance from home gets smaller." }, { say: "Look for the part where the line goes down." }],
  }),
  watch("jg-down", "Coming back, the line goes down to $0$. He is home.", S => { pic(S); ride({ at: 0, draw: 0.01, lit: [3] })()(S) }, 5),
  watch("jg-steep", "A steeper line means more distance in the same time. So it is faster.", S => { pic(S); ride({ at: 0, draw: 0.01, lit: [0, 2] })()(S) }, 5.6),
  tapGraph("jg-fast", "Which is faster, the first part or the third? Tap it.", S => { pic(S); ride({ at: 0, draw: 0.01, lit: [0, 2] })({ tap: "line", want: ["j:0"] })(S) }, {
    check: (_S, h) => (h.seg === 0 ? true : h.seg === 2 ? "That part is less steep. Look at the other one." : "Compare the first part with the third part."),
    then: S => { ride({ at: 0, draw: 0.01, lit: [0] })()(S) },
    walk: [{ say: "The first part goes up $6$ km in $20$ minutes." }, { say: "The third part goes up $2$ km in $10$ minutes. Which is steeper?" }],
  }),
]

/** What the student had Ali do, said back to them. */
function aliDid(pts: Vec[]): string {
  const at = (x: number) => pts.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a))[1], top = Math.max(...pts.map(p => p[1])), end = at(80)
  let rest = 0
  for (let x = 0; x + 8 <= 80; x += 2) if (at(x) > 0.8 && Math.abs(at(x + 8) - at(x)) < 0.25) rest++
  const back = top - end > 1.2
  return rest > 1 && back ? "You drew that line. It's flat where he stopped, and it comes down where he came back."
    : rest > 1 ? "You drew that line. It goes up as he rides away, and it's flat where he stopped."
    : back ? "You drew that line. It goes up as he rides away, and comes down as he comes back."
    : "You drew that line. The faster you moved him, the steeper it is."
}
const MINE = { x0: 0, x1: 80, y0: 0, y1: 8, xs: 10, ys: 2, xm: 2, ym: 0.4, xName: "Time (minutes)", yName: "Distance from home (km)" }
const MATCH: Vec[] = [[0, 0], [30, 6], [50, 6], [80, 0]]
const YOU: Beat[] = [
  moveIt("jg-you", "Now you move Ali. Drag him along the road.", pic, {
    board: MINE, mode: "dist", names: ["home", "park"], dur: 11, judge: pts => ({ ok: true, say: aliDid(pts) }),
  }),
  moveIt("jg-match", "Now move him so that his line follows the grey one.", pic, {
    board: MINE, mode: "dist", names: ["home", "park"], dur: 12, target: MATCH,
    judge: pts => {
      const say = offTarget(pts, MATCH, 8, { still: "The grey line is flat there, so keep him still.", more: "The grey line goes up at the start, so move him away from home.", less: "He went too far. Stop him when the grey line goes flat.", back: "The grey line comes down at the end, so bring him back home." })
      return say ? { ok: false, say } : { ok: true, say: "That's it. Away for the first part, still for the flat part, then back home." }
    },
  }),
]

// ── 3. Speed from the graph ──────────────────────────────────────────────

const tri1 = { id: "t1", a: [0, 0] as Vec, b: [20, 6] as Vec, runCol: BLUE, riseCol: PINK, runTex: T("20\\text{ min}"), riseTex: D("6\\text{ km}") }
const tri3 = { id: "t3", a: [35, 6] as Vec, b: [45, 8] as Vec, runCol: BLUE, riseCol: PINK, runTex: T("10\\text{ min}"), riseTex: D("2\\text{ km}") }
const speedLine = (r: string) => row([atom("sa", words("speed")), op("se", "="), atom("sb", `${D(words("distance"))} \\div ${T(words("time"))}`), ...(r ? [op("sf", "="), atom("sr", r)] : [])])

const SPEED: Beat[] = [
  watch("sp-rule", "Speed is the distance $\\div$ the time.", S => { alone(S); show(() => speedLine(""))(S) }, 4.4),
  watch("sp-tri", "In the first part, Ali goes $6$ km in $20$ minutes.", S => { pic(S); ride({ at: 0, draw: 0.01, lit: [0] })({ tris: [tri1] })(S) }, 5.4),
  watch("sp-hour", "For km/h, we want how far he goes in one hour.", S => { pic(S); ride({ at: 0, draw: 0.01, lit: [0] })({ tris: [{ ...tri1, at: 0 }] })(S) }, 4.8),
  ask("sp-lots", "How many lots of $20$ minutes make an hour?", S => { keys(S); ride({ at: 0, draw: 0.01, lit: [0] })({ tris: [{ ...tri1, at: 0 }] })(S) }, {
    answer: 3, calc: true,
    form: (_S, box) => row([atom("ql", `${T("60")} \\div ${T("20")}`), op("qe", "="), box]),
    slips: [{ v: "40", say: "How many $20$s make $60$? Divide, don't take away." }, { v: "1200", say: "How many $20$s make $60$? Divide." }],
    walk: [{ say: "An hour is $60$ minutes." }, { say: "How many $20$s make $60$?" }],
  }),
  ask("sp-km", "So how far would he go in an hour?", S => { keys(S); ride({ at: 0, draw: 0.01, lit: [0] })({ tris: [{ ...tri1, at: 0 }] })(S) }, {
    answer: 18, calc: true,
    form: (_S, box) => row([atom("ql", `${c(GREEN, "3")} \\times ${D("6")}`), op("qe", "="), box, atom("qu", words(" km"))]),
    slips: [{ v: "9", say: "Three lots of $6$ km is $3 \\times 6$." }, { v: "2", say: "In an hour he goes further, not less. Three lots of $6$ km." }],
    walk: [{ say: "Every $20$ minutes he goes $6$ km." }, { say: "An hour is three lots of that." }],
  }),
  watch("sp-name", "So his speed is $18$ km/h, $18$ km in each hour.", S => { alone(S); show(() => speedLine(`${G(18)}\\text{ km/h}`))(S) }, 4.8),
  ask("sp-3", "The third part is $2$ km in $10$ minutes. What is his speed, in km/h?", S => { keys(S); ride({ at: 0, draw: 0.01, lit: [2] })({ tris: [tri3] })(S) }, {
    answer: 12, calc: true, dec: true,
    form: (_S, box) => row([atom("ql", words("speed")), op("qe", "="), box, atom("qu", words(" km/h"))]),
    slips: [
      { v: "0.2", say: "That is the km in each minute. An hour has $60$ minutes." },
      { v: "5", say: "That is $10 \\div 2$. How far does he go in an hour?" },
      { v: "20", say: "An hour is $6$ lots of $10$ minutes, so $6$ lots of $2$ km." },
    ],
    walk: [{ say: "An hour is $6$ lots of $10$ minutes.", show: lit("ql") }, { say: "So he goes $6$ lots of $2$ km." }],
  }),
  watch("sp-check", "$12$ km/h is slower than $18$ km/h, and the third part is less steep.", S => { pic(S); ride({ at: 0, draw: 0.01, lit: [0, 2] })({ tris: [{ ...tri1, at: 0 }, { ...tri3, at: 0 }] })(S) }, 5.4),
]

// ── 4. Average speed ─────────────────────────────────────────────────────

const LARA: Vec[] = [[hm(10, 0), 0], [hm(10, 30), 8], [hm(10, 50), 16], [hm(11, 30), 24]]
const lara = board({ x0: hm(10, 0), x1: hm(11, 30), y0: 0, y1: 25, xs: 30, ys: 5, xm: 2, ym: 1, clock: true, xName: "Time of day", yName: "Distance (km)", lines: [{ id: "l", pts: LARA, col: CHALK, dur: 1.6 }] })
const RACE: Vec[] = [[hm(8, 0), 0], [hm(9, 0), 21], [hm(9, 30), 27]]
const race = (o: { lit?: number[] } = {}) => board({
  x0: hm(8, 0), x1: hm(9, 30), y0: 0, y1: 30, xs: 30, ys: 10, xm: 2, ym: 1, clock: true, xName: "Time of day", yName: "Distance (km)",
  lines: [{ id: "r", pts: RACE, col: CHALK, dur: 1.4, lit: o.lit }],
  pts: [{ id: "A", x: hm(8, 0), y: 0, col: CHALK, tex: "A", side: "ne" }, { id: "B", x: hm(9, 0), y: 21, col: CHALK, tex: "B", side: "nw" }, { id: "C", x: hm(9, 30), y: 27, col: CHALK, tex: "C", side: "e" }],
})

const AVERAGE: Beat[] = [
  watch("av-rule", "For a whole journey, the average speed is the total distance $\\div$ the total time.", S => { alone(S); show(() => row([atom("a", words("average speed")), op("e", "="), atom("b", `${D(words("total distance"))} \\div ${T(words("total time"))}`)]))(S) }, 5.6),
  // s21_12 Q12(a)
  ...inQuestion("12 (a) Lara goes for a cycle ride.\nThe distance–time graph shows her journey.\nCalculate Lara's average speed, in kilometres per hour, for the whole journey.", [
    qIntro("x3-intro", S => { pic(S); lara()(S) }),
    ask("x3-dist", "How far does she ride in total?", S => { keys(S); lara({ pts: [{ id: "e", x: hm(11, 30), y: 24, col: YELLOW, pulse: true }] })(S) }, {
      answer: 24, calc: true,
      form: (_S, box) => row([atom("ql", words("total distance")), op("qe", "="), box, atom("qu", words(" km"))]),
      slips: [{ v: "25", say: "The line ends a little below $25$. Each small square up is $1$ km." }, { v: "16", say: "That is where the line bends. Read where it ends." }],
      walk: [{ say: "Find where the line ends.", show: S => { lara({ reads: [{ id: "e", x: hm(11, 30), y: 24, col: YELLOW, from: "x" }] })(S) } }, { say: "Read across to the distance. Each small square up is $1$ km." }],
    }),
    ask("x3-time", "How long is the ride, in hours?", S => { keys(S); lara({ spans: [{ id: "t", x0: hm(10, 0), x1: hm(11, 30), y: 0, col: BLUE, tex: "", below: true }] })(S) }, {
      answer: 1.5, calc: true, dec: true,
      form: (_S, box) => row([atom("ql", words("total time")), op("qe", "="), box, atom("qu", words(" hours"))]),
      slips: [
        { v: "1.3", say: "$30$ minutes is half an hour, so $1$ hour $30$ minutes is $1.5$ hours." },
        { v: "90", say: "That is in minutes. How many hours is $90$ minutes?" },
      ],
      walk: [{ say: "She starts at $10\\,00$ and ends at $11\\,30$." }, { say: "That is $1$ hour and $30$ minutes. $30$ minutes is half an hour." }],
    }),
    ask("x3-speed", "So what is her average speed?", S => { keys(S) }, {
      answer: 16, calc: true, dec: true,
      above: () => row([atom("a", words("average speed")), op("e", "="), atom("b", `${D(24)} \\div ${T("1.5")}`)]),
      form: (_S, box) => row([atom("ql", words("average speed")), op("qe", "="), box, atom("qu", words(" km/h"))]),
      slips: [{ v: "36", say: "Divide the distance by the time, $24 \\div 1.5$." }, { v: "0.0625", say: "Divide the distance by the time, not the time by the distance." }],
      walk: [{ say: "Total distance $\\div$ total time.", show: lit("b") }, { say: "$1.5$ hours: how many $1.5$s make $24$?" }],
    }),
    watch("x3-mark", "Using $24$ km or $1.5$ hours earns one mark, and $24 \\div 1.5$ earns another.", S => { alone(S); show(() => row([atom("a", `${D(24)} \\div ${T("1.5")}`), op("e", "="), atom("b", `${G(16)}\\text{ km/h}`)]))(S) }, 5.6),
  ]),
  // s24_11 Q9(a)
  ...inQuestion("9 (a) The diagram shows the distance–time graph of a cyclist for the first two stages of a race, $AB$ and $BC$.\nWork out the average speed of the cyclist for the second stage, $BC$.", [
    qIntro("x4-intro", S => { pic(S); race()()(S) }),
    tapGraph("x4-bc", "Tap stage $BC$ on the graph.", S => { pic(S); race()({ tap: "line", want: ["r:1"] })(S) }, {
      check: (_S, h) => (h.seg === 1 ? true : "That is stage $AB$, from $A$ to $B$."),
      then: S => { race({ lit: [1] })()(S) },
      walk: [{ say: "Stage $BC$ goes from $B$ to $C$." }],
    }),
    ask("x4-s", "This one on your own. What is the average speed for $BC$?", S => { keys(S); race({ lit: [1] })()(S) }, {
      answer: 12, calc: true, dec: true,
      form: (_S, box) => row([atom("ql", words("speed")), op("qe", "="), box, atom("qu", words(" km/h"))]),
      slips: [
        { v: "54", say: "At $C$ the cyclist is $27$ km from the start. How far is it from $B$ to $C$?" },
        { v: "18", say: "That is the whole race. How far is it from $B$ to $C$, and how long?" },
        { v: "21", say: "That is stage $AB$. Look at $B$ to $C$." },
        { v: "3", say: "Divide by $0.5$, don't multiply. In a whole hour it goes twice as far." },
        { v: "0.2", say: "That is the km in each minute. An hour has $60$ minutes." },
        { v: "20", say: "$30$ minutes is $0.5$ of an hour, not $0.3$. $6 \\div 0.5$." },
        { v: "6", say: "That is how far. It took only half an hour, so how far in a whole hour?" },
        { v: "5", say: "Speed is the distance $\\div$ the time. Which one is the distance?" },
      ],
      walk: [
        { say: "$B$ is at $21$ km and $C$ is at $27$ km. How far is that?", show: S => { race({ lit: [1] })({ reads: [{ id: "b", x: hm(9, 0), y: 21, col: YELLOW, from: "x" }, { id: "c", x: hm(9, 30), y: 27, col: YELLOW, from: "x", at: 0.9 }] })(S) } },
        { say: "$B$ is at $09\\,00$ and $C$ is at $09\\,30$. What part of an hour is that?", show: S => { race({ lit: [1] })({ spans: [{ id: "t", x0: hm(9, 0), x1: hm(9, 30), y: 0, col: BLUE, tex: "", below: true }] })(S) } },
        { say: "Then divide the distance by the time." },
      ],
    }),
    watch("x4-mark", "Finding $6$ km or $30$ minutes earns one of the two marks.", S => { alone(S); show(() => row([atom("a", `${D(6)} \\div ${T("0.5")}`), op("e", "="), atom("b", `${G(12)}\\text{ km/h}`)]))(S) }, 5),
  ]),
]

// ── 5. Drawing a journey ─────────────────────────────────────────────────

const SAF: Vec[] = [[hm(8, 15), 0], [hm(8, 30), 1200], [hm(8, 35), 1200], [hm(8, 50), 0]]
const BRO: Vec[] = [[hm(8, 30), 0], [hm(8, 45), 1200]]
const saf = (o: { lit?: number[]; bro?: boolean } = {}) => board({
  x0: hm(8, 15), x1: hm(8, 50), y0: 0, y1: 1200, xs: 5, ys: 200, clock: true, xName: "Time of day", yName: "Distance from home (metres)",
  lines: [{ id: "s", pts: SAF, col: CHALK, dur: 1.6, lit: o.lit }, ...(o.bro ? [{ id: "b", pts: BRO, col: ORANGE, dur: 1.4 }] : [])],
  snap: [5, 200],
})
const MAYA0: Vec[] = [[hm(10, 0), 0], [hm(11, 0), 42]]
const maya = (k: 0 | 1 | 2) => board({
  x0: hm(10, 0), x1: hm(14, 0), y0: 0, y1: 50, xs: 60, ys: 10, xm: 6, ym: 1, clock: true, xName: "Time of day", yName: "Distance from office (km)",
  lines: [{ id: "m", pts: MAYA0, col: CHALK, dur: 1.2 }, ...(k >= 1 ? [{ id: "f", pts: [[hm(11, 0), 42], [hm(12, 30), 42]] as Vec[], col: ORANGE, dur: 1.2 }] : []), ...(k >= 2 ? [{ id: "r", pts: [[hm(12, 30), 42], [hm(13, 42), 0]] as Vec[], col: ORANGE, dur: 1.4 }] : [])],
  snap: [6, 1],
})
const clockBoxes = (S: Scene): ENode => row([multiBox(S, 0), atom("tc", "\\,"), multiBox(S, 1)], 0.1)

const DRAWING: Beat[] = [
  // w20_12 Q18
  ...inQuestion("18 The diagram is the distance–time graph of Safira's journey from home to a shop and back again.\nShe leaves home at $08\\,15$ and returns at $08\\,50$.\n(a) How many minutes does she stay in the shop?", [
    qIntro("x5-intro", S => { pic(S); saf()()(S) }, { after: 5.4 }),
    tapGraph("x5-tap", "Tap the part of the graph where she is in the shop.", S => { pic(S); saf()({ tap: "line", want: ["s:1"] })(S) }, {
      check: (_S, h) => (h.seg === 1 ? true : h.seg === 0 ? "There she is walking to the shop. The distance is going up." : "There she is walking home. The distance is going down."),
      then: S => { saf({ lit: [1] })()(S) },
      walk: [{ say: "In the shop, her distance from home does not change." }, { say: "Look for the flat part." }],
    }),
    ask("x5-min", "How many minutes does she stay in the shop?", S => { keys(S); saf({ lit: [1] })()(S) }, {
      answer: 5, calc: true,
      form: (_S, box) => row([box, atom("qu", words(" minutes"))]),
      slips: [{ v: "35", say: "$08\\,35$ is when she leaves. How long is it from $08\\,30$ to $08\\,35$?" }, { v: "15", say: "That is the walk there. Read the flat part, from $08\\,30$ to $08\\,35$." }],
      walk: [{ say: "The flat part starts at $08\\,30$." }, { say: "It ends at $08\\,35$." }],
      then: S => { saf({ lit: [1] })({ spans: [{ id: "st", x0: hm(8, 30), x1: hm(8, 35), y: 1200, col: BLUE, tex: T("5\\text{ min}") }] })(S) },
    }),
  ]),
  ...inQuestion("(b) At $08\\,30$, her brother leaves home and goes to the shop.\nHe walks at the same speed as Safira.\n(i) On the grid, draw the graph of his journey to the shop.", [
    qIntro("x6-intro", S => { pic(S); saf()()(S) }, { say: "Here is part (b) of the same question.", after: 5.4 }),
    tapGraph("x6-start", "Tap where his line starts.", S => { pic(S); saf()({ tap: "grid", want: [`${hm(8, 30)},0`] })(S) }, {
      check: (_S, h) => (h.x === hm(8, 30) && h.y === 0 ? true : h.y === 0 ? `He leaves at $08\\,30$, not $${clockTex(h.x ?? 0)}$.` : "He starts at home, so his distance from home is $0$."),
      then: S => { saf()({ pts: [{ id: "b0", x: hm(8, 30), y: 0, col: ORANGE }] })(S) },
      walk: [{ say: "He leaves home at $08\\,30$." }, { say: "At home, the distance is $0$." }],
    }),
    watch("x6-same", "Safira takes $15$ minutes to walk to the shop. At the same speed, he takes $15$ minutes too.", S => {
      pic(S); saf({ lit: [0] })({ pts: [{ id: "b0", x: hm(8, 30), y: 0, col: ORANGE, at: 0 }], spans: [{ id: "w", x0: hm(8, 15), x1: hm(8, 30), y: 0, col: BLUE, tex: T("15\\text{ min}"), below: true }] })(S)
    }, 6),
    tapGraph("x6-end", "Tap where he reaches the shop.", S => { pic(S); saf()({ pts: [{ id: "b0", x: hm(8, 30), y: 0, col: ORANGE, at: 0 }], tap: "grid", want: [`${hm(8, 45)},1200`] })(S) }, {
      check: (_S, h) => (h.x === hm(8, 45) && h.y === 1200 ? true : h.y !== 1200 ? "The shop is $1200$ m from home." : `That is $${clockTex(h.x ?? 0)}$. $15$ minutes after $08\\,30$ is when?`),
      then: S => { saf({ bro: true })({ pts: [{ id: "b0", x: hm(8, 30), y: 0, col: ORANGE, at: 0 }, { id: "b1", x: hm(8, 45), y: 1200, col: ORANGE, at: 0 }] })(S) },
      walk: [{ say: "The shop is $1200$ m from home." }, { say: "He gets there $15$ minutes after $08\\,30$." }],
      wait: 3600,
    }),
  ]),
  ...inQuestion("(ii) How far is he from the shop when he meets Safira?", [
    tapGraph("x7-meet", "They meet where the two lines cross. Tap it.", S => { pic(S); saf({ bro: true })({ tap: "grid", want: [`${hm(8, 40)},800`] })(S) }, {
      check: (_S, h) => (h.x === hm(8, 40) && h.y === 800 ? true : "Look for the place where the orange line crosses Safira's line."),
      then: S => { saf({ bro: true })({ pts: [{ id: "mt", x: hm(8, 40), y: 800, col: YELLOW }], reads: [{ id: "mt", x: hm(8, 40), y: 800, col: YELLOW, from: "x", yTex: "800" }] })(S) },
      walk: [{ say: "His line goes up from $08\\,30$. Hers comes down from $08\\,35$." }, { say: "Find where they cross." }],
      wait: 3600,
    }),
    ask("x7-far", "He is $800$ m from home there. How far is he from the shop?", S => { keys(S); saf({ bro: true })({ pts: [{ id: "mt", x: hm(8, 40), y: 800, col: YELLOW, at: 0 }], reads: [{ id: "mt", x: hm(8, 40), y: 800, col: YELLOW, from: "x", yTex: "800", at: 0 }] })(S) }, {
      answer: 400, calc: true,
      form: (_S, box) => row([box, atom("qu", words(" m"))]),
      slips: [{ v: "800", say: "$800$ m is how far from home. The question asks how far from the shop." }, { v: "2000", say: "The shop is $1200$ m from home. He is $800$ m from home. Take away." }],
      walk: [{ say: "The shop is $1200$ m from home." }, { say: "He is $800$ m from home. How much further to the shop?" }],
    }),
  ]),
  ...inQuestion("(c) Calculate the speed Safira walks to the shop.\nGive your answer in km/h.", [
    ask("x8-lots", "She walks $1200$ m in $15$ minutes. How far would she walk in an hour, in metres?", S => {
      keys(S); saf({ lit: [0] })({ tris: [{ id: "t", a: [hm(8, 15), 0], b: [hm(8, 30), 1200], runCol: BLUE, riseCol: PINK, runTex: T("15\\text{ min}"), riseTex: D("1200\\text{ m}") }] })(S)
    }, {
      answer: 4800, calc: true,
      form: (_S, box) => row([box, atom("qu", words(" m in an hour"))]),
      slips: [{ v: "80", say: "That is the metres in one minute. An hour is $60$ minutes." }, { v: "300", say: "An hour is $4$ lots of $15$ minutes. Multiply, don't divide." }, { v: "18000", say: "An hour is $4$ lots of $15$ minutes, so $4$ lots of $1200$ m." }],
      walk: [{ say: "An hour is $4$ lots of $15$ minutes." }, { say: "So she walks $4$ lots of $1200$ m." }],
    }),
    ask("x8-kmh", "She walks $4800$ m in an hour. What is that in km/h?", S => { keys(S) }, {
      answer: 4.8, calc: true, dec: true,
      form: (_S, box) => row([box, atom("qu", words(" km/h"))]),
      slips: [{ v: "4800", say: "That is in metres. $1000$ m make $1$ km." }, { v: "48", say: "$1000$ m make $1$ km. Divide by $1000$." }],
      walk: [{ say: "$1000$ m make $1$ km." }, { say: "Divide $4800$ by $1000$." }],
    }),
  ]),
  // s23_21 Q8(a)
  ...inQuestion("8 (a) Maya leaves the office for a factory visit.\n(i) Maya stays at the factory for $1\\frac{1}{2}$ hours.\nShe then returns to the office at an average speed of $35$ km/h.\nComplete the distance–time graph to show this information.", [
    qIntro("x9-intro", S => { pic(S); maya(0)()(S) }, { after: 5.4 }),
    tapGraph("x9-stay", "She gets to the factory at $11\\,00$ and stays $1\\frac{1}{2}$ hours. Tap where she leaves it.", S => { pic(S); maya(0)({ tap: "grid", want: [`${hm(12, 30)},42`] })(S) }, {
      check: (_S, h) => (h.x === hm(12, 30) && h.y === 42 ? true : h.y !== 42 ? "While she is at the factory, she stays $42$ km from the office." : `That is $${clockTex(h.x ?? 0)}$. $1\\frac{1}{2}$ hours after $11\\,00$ is when?`),
      then: S => { maya(1)()(S) },
      walk: [{ say: "At the factory she stays $42$ km from the office, so the line is flat." }, { say: "$1\\frac{1}{2}$ hours after $11\\,00$." }],
      wait: 3400,
    }),
    ask("x9-time", "She drives $42$ km back at $35$ km/h. How long does that take, in hours?", S => { keys(S) }, {
      answer: 1.2, calc: true, dec: true,
      form: (_S, box) => row([atom("ql", words("time")), op("qe", "="), box, atom("qu", words(" hours"))]),
      slips: [{ v: "0.8333333333333334", say: "Time is the distance $\\div$ the speed, $42 \\div 35$." }, { v: "1470", say: "Time is the distance $\\div$ the speed. Divide." }],
      walk: [{ say: "Time is the distance $\\div$ the speed." }, { say: "That is $42 \\div 35$." }],
    }),
    ask("x9-min", "$1.2$ hours is $1$ hour and $0.2$ of an hour. How many minutes is $0.2$ of an hour?", S => { keys(S) }, {
      answer: 12, calc: true,
      form: (_S, box) => row([atom("ql", `0.2 \\times 60`), op("qe", "="), box, atom("qu", words(" minutes"))]),
      slips: [{ v: "20", say: "$0.2$ of an hour is $0.2 \\times 60$ minutes, not $20$." }, { v: "2", say: "$0.2$ of an hour is $0.2 \\times 60$ minutes." }],
      walk: [{ say: "An hour is $60$ minutes." }, { say: "$0.2$ of it is $0.2 \\times 60$." }],
    }),
    tapGraph("x9-home", "So the drive takes $1$ hour $12$ minutes. Tap where she arrives back at the office.", S => { pic(S); maya(1)({ tap: "grid", want: [`${hm(13, 42)},0`] })(S) }, {
      check: (_S, h) => (h.x === hm(13, 42) && h.y === 0 ? true : h.y !== 0 ? "At the office, her distance from the office is $0$." : `That is $${clockTex(h.x ?? 0)}$. $1$ hour $12$ minutes after $12\\,30$ is when?`),
      then: S => { maya(2)()(S) },
      walk: [{ say: "At the office, the distance is $0$." }, { say: "$1$ hour $12$ minutes after $12\\,30$. Each small square is $6$ minutes." }],
      wait: 3600,
    }),
    watch("x9-mark", "The flat line earns one mark, and the line back to $0$ earns the other.", S => { pic(S); maya(2)()(S) }, 5),
  ]),
  ...inQuestion("(ii) Use your graph to find the time Maya arrives back at the office.", [
    askBoxes("x10-ask", "What time does she arrive back?", S => { keys(S); maya(2)({ pts: [{ id: "a", x: hm(13, 42), y: 0, col: YELLOW, pulse: true }] })(S) }, {
      n: 2, shape: "time", typed: "13\n42", answer: 1342,
      check: (_S, [h, m]) => (h === 13 && m === 42 ? { v: "right" } : h === 1 && m === 12 ? { v: "wrong", say: "That is how long the drive takes. Add it to $12\\,30$." } : { v: "wrong" }),
      form: clockBoxes,
      walk: [{ say: "Read the time where her line meets $0$." }, { say: "It is $1$ hour $12$ minutes after $12\\,30$." }],
    }),
  ]),
]

// ── check yourself ───────────────────────────────────────────────────────

const kph = (id: string, lead: string, unit: string) => (_S: Scene, box: ENode) => row([atom(`${id}l`, words(lead)), op("qe", "="), box, atom("qu", words(` ${unit}`))])
/** A short ride out, a rest, and back. */
const trip = (pts: Vec[], x1 = 60) => board({ x0: 0, x1, y0: 0, y1: 6, xs: 10, ys: 1, xm: 5, ym: 0.5, xName: "Time (minutes)", yName: "Distance from home (km)", lines: [{ id: "k", pts, col: CHALK, dur: 1.4 }] })
const OUT1: Vec[] = [[0, 0], [15, 5], [40, 5], [60, 0]], OUT2: Vec[] = [[0, 0], [20, 4], [50, 4], [60, 0]]
const whole = (a: number, b: number, y1: number, ys: number, ym: number, pts: Vec[]) => board({ x0: a, x1: b, y0: 0, y1, xs: 30, ys, xm: 5, ym, clock: true, xName: "Time of day", yName: "Distance (km)", lines: [{ id: "w", pts, col: CHALK, dur: 1.4 }] })
const home = (y: number, y1: number, k: 0 | 1, end: number) => board({ x0: hm(10, 0), x1: hm(14, 0), y0: 0, y1, xs: 60, ys: 5, xm: 10, ym: 1, clock: true, xName: "Time of day", yName: "Distance from home (km)", lines: [{ id: "h", pts: [[hm(10, 0), 0], [hm(11, 0), y]], col: CHALK, dur: 1.2 }, ...(k ? [{ id: "r", pts: [[hm(11, 0), y], [end, 0]] as Vec[], col: ORANGE, dur: 1.4 }] : [])], snap: [10, 1] })
const goHome = (id: string, text: string, y: number, y1: number, end: number, hours: string, sum: string): Beat => tapGraph(id, text, S => { pic(S); home(y, y1, 0, end)({ tap: "grid", want: [`${end},0`] })(S) }, {
  check: (_S, h) => (h.x === end && h.y === 0 ? true : h.y !== 0 ? "At home, the distance from home is $0$." : `That is $${clockTex(h.x ?? 0)}$. The ride home takes ${sum}, from $11\\,00$.`),
  then: S => { home(y, y1, 1, end)()(S) },
  walk: [{ say: `The time is the distance $\\div$ the speed, ${sum}.` }, { say: `That is ${hours}, starting at $11\\,00$.` }, { say: "At home, the distance is $0$." }],
})
const CHECK = checkUp("c", [
  pictured("reading a conversion graph",
    ["Use the graph to change 48 km to miles.", ask("c1", "How many miles?", S => { keys(S); KM()(S) }, { answer: 30, calc: true, tol: 1, form: kph("q", "48 km", "miles"), slips: [{ v: "77", say: "You went up from the wrong side. $48$ km is on the bottom." }, { v: "48", say: "Read the miles, up the side." }], walk: [{ say: "Find $48$ on the bottom. Each small square is $2$ km." }, { say: "Go up to the line, then across to the miles." }] })],
    ["Use the graph to change 35 miles to km.", ask("c1-like", "One more. How many km?", S => { keys(S); KM()(S) }, { answer: 56, calc: true, tol: 1, form: kph("q", "35 miles", "km"), slips: [{ v: "22", say: "$35$ miles is up the side. Go across from there." }, { v: "35", say: "Read the km, along the bottom." }], walk: [{ say: "Find $35$ up the side." }, { say: "Go across to the line, then down to the km." }] })]),
  pictured("reading when someone stops",
    ["The graph shows Hina's ride from home to a shop and back.\nHow many minutes does she stay at the shop?", ask("c2", "How long does she stay?", S => { keys(S); trip(OUT1)()(S) }, { answer: 25, calc: true, form: kph("q", "stays for", "minutes"), slips: [{ v: "40", say: "$40$ minutes is when she leaves. When did she get there?" }, { v: "15", say: "$15$ minutes is when she gets there. When does she leave?" }, { v: "20", say: "That is the ride home. Look at the flat part." }], walk: [{ say: "At the shop her distance doesn't change, so look for the flat part." }, { say: "When does it start, and when does it end?" }] })],
    ["The graph shows Omar's ride from home to a shop and back.\nHow many minutes does he stay at the shop?", ask("c2-like", "One more. How long does he stay?", S => { keys(S); trip(OUT2)()(S) }, { answer: 30, calc: true, form: kph("q", "stays for", "minutes"), slips: [{ v: "50", say: "$50$ minutes is when he leaves. When did he get there?" }, { v: "20", say: "$20$ minutes is when he gets there. When does he leave?" }, { v: "10", say: "That is the ride home. Look at the flat part." }], walk: [{ say: "At the shop his distance doesn't change, so look for the flat part." }, { say: "When does it start, and when does it end?" }] })]),
  pictured("a speed in km/h",
    ["The graph shows Hina's ride from home to a shop and back.\nFind her speed on the way to the shop, in km/h.", ask("c3", "What is her speed?", S => { keys(S); trip(OUT1)()(S) }, { answer: 20, calc: true, dec: true, tol: 0.05, form: kph("q", "speed", "km/h"), slips: [{ v: "0.333", tol: 0.004, say: "That is the km in each minute. An hour has $60$ minutes." }, { v: "3", say: "That is $15 \\div 5$. How far would she go in an hour?" }, { v: "75", say: "$5$ km in $15$ minutes. How many lots of $15$ minutes make an hour?" }, { v: "15", say: "That is how she rides home. Look at the way there." }], walk: [{ say: "She goes $5$ km in $15$ minutes." }, { say: "How many lots of $15$ minutes make an hour?" }] })],
    ["The graph shows Omar's ride from home to a shop and back.\nFind his speed on the way to the shop, in km/h.", ask("c3-like", "One more. What is his speed?", S => { keys(S); trip(OUT2)()(S) }, { answer: 12, calc: true, dec: true, form: kph("q", "speed", "km/h"), slips: [{ v: "0.2", say: "That is the km in each minute. An hour has $60$ minutes." }, { v: "5", say: "That is $20 \\div 4$. How far would he go in an hour?" }, { v: "80", say: "$4$ km in $20$ minutes. How many lots of $20$ minutes make an hour?" }, { v: "24", say: "That is how he rides home. Look at the way there." }], walk: [{ say: "He goes $4$ km in $20$ minutes." }, { say: "How many lots of $20$ minutes make an hour?" }] })]),
  pictured("average speed for a whole journey",
    ["The graph shows a bus journey.\nCalculate its average speed for the whole journey, in km/h.", ask("c4", "What is its average speed?", S => { keys(S); whole(hm(9, 0), hm(10, 30), 30, 10, 2, [[hm(9, 0), 0], [hm(9, 30), 18], [hm(9, 45), 18], [hm(10, 15), 30]])()(S) }, { answer: 24, calc: true, dec: true, form: kph("q", "average speed", "km/h"), slips: [{ v: "26", tol: 0.2, say: "$1$ hour $15$ minutes is $1.25$ hours, not $1.15$." }, { v: "30", say: "Count the stop too. The whole journey takes $1$ hour $15$ minutes." }, { v: "36", say: "That is the first part only. Use the whole distance and the whole time." }, { v: "0.4", say: "That is the km in each minute. Use the time in hours." }], walk: [{ say: "The line ends at $30$ km." }, { say: "It takes from $09\\,00$ to $10\\,15$. How many hours is that?" }, { say: "Total distance $\\div$ total time." }] })],
    ["The graph shows a bus journey.\nCalculate its average speed for the whole journey, in km/h.", ask("c4-like", "One more. What is its average speed?", S => { keys(S); whole(hm(14, 0), hm(15, 30), 30, 10, 1, [[hm(14, 0), 0], [hm(14, 30), 12], [hm(14, 45), 12], [hm(15, 30), 27]])()(S) }, { answer: 18, calc: true, dec: true, form: kph("q", "average speed", "km/h"), slips: [{ v: "20.8", tol: 0.1, say: "$1$ hour $30$ minutes is $1.5$ hours, not $1.3$." }, { v: "24", say: "That is the first part only. Use the whole distance and the whole time." }, { v: "21.6", say: "Count the stop too. The whole journey takes $1$ hour $30$ minutes." }, { v: "0.3", say: "That is the km in each minute. Use the time in hours." }], walk: [{ say: "The line ends at $27$ km." }, { say: "It takes from $14\\,00$ to $15\\,30$. How many hours is that?" }, { say: "Total distance $\\div$ total time." }] })]),
  pictured("finishing a graph",
    ["Bilal is 20 km from home at $11\\,00$.\nHe rides straight home at 10 km/h.\nComplete the graph.", goHome("c5", "Tap where he gets home.", 20, 25, hm(13, 0), "$2$ hours", "$20 \\div 10$ hours")],
    ["Bilal is 24 km from home at $11\\,00$.\nHe rides straight home at 16 km/h.\nComplete the graph.", goHome("c5-like", "One more. Tap where he gets home.", 24, 25, hm(12, 30), "$1.5$ hours", "$24 \\div 16$ hours")]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a distance-time graph shows how far away you are at each time.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Up means going away, flat means stopped, and down means coming back.",
          "Steeper means faster. Speed is the distance $\\div$ the time; for km/h, find how far in one hour.",
          "Average speed for a whole journey is the total distance $\\div$ the total time.",
          "On a conversion graph, go up to the line, then across. Or across, then down.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...CONVERT, ...JOURNEY, ...YOU, ...SPEED, ...AVERAGE, ...DRAWING, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["cv-intro", "Conversion graphs"],
  ["jg-road", "A journey as a graph"],
  ["sp-rule", "Speed from the graph"],
  ["av-rule", "Average speed"],
  ["x5-intro", "Drawing a journey"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)

