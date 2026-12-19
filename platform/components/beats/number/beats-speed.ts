/**
 * Speed-time graphs (2.9, the second of two lessons), on the number board
 * with the graph piece.
 *
 * A new graph: speed goes up the side. A car on a road over it moves as the
 * line is drawn (further each second the higher the line is), so up is
 * speeding up, flat is a steady speed (still moving: the opposite of a flat
 * distance-time line), down is slowing down, and 0 is stopped. Acceleration
 * is the speed gained each second (the gradient, m/s²), deceleration the
 * speed lost. Distance is the area under the line: a steady speed makes a
 * rectangle (speed × time), speeding up from 0 makes a triangle (half, as
 * the average speed is half the top speed), and a trapezium. Then an
 * unknown speed or time found from the total distance, and a graph drawn
 * from words.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * w21_12 Q14 (a) 15/20 = 0.75 m/s² [1], (b) constant speed [1], (c) 500 m
 * [3]; w22_11 Q17 (a) 20/120 = 1/6 m/s² [1], (b) 9600 ÷ 600 = 16 m/s [3]
 * (B2 9600); s23_12 Q16 2400 m [2]; w23_12 Q18 (a) 6/20 [1], (b) B by 20 m
 * [3]; s25_12 Q18 (a) constant speed [1], (b) 0.25 × 40 = 10 [1], (c)
 * T = 220 [3]; s20_12 Q18 (a) v = 12 [2], (b) T = 40 [3]; s21_12 Q12(b)
 * line (0, 10) to (80, 10), then gradient −0.5 to (100, 0) [2].
 *
 * Colours: the line chalk, time blue, speed pink, areas yellow (each shape
 * its own), results green.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, YELLOW, PINK, GREEN, CHALK, ORANGE, resetBeat, c } from "./scene"
import { type Beat, type Walk, look, lit, watch, room, ask, pickBeat, tapGraph, inQuestion, qIntro, withSay, stack } from "./kit"
import { graph, type GraphSpec, type GLine, type GPt, type GRead, type GTri, type GArea, type GSpan, type GTick } from "./graph"

// ── helpers ──────────────────────────────────────────────────────────────

// the keypad beside the working on a wide screen, so the graph keeps its height
const keys = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, true, eq, undefined, true) }
const pic = (S: Scene, eq = 0) => { resetBeat(S); room(S, false, eq) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = () => f(); look(S, ["eq"]) }
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
const words = (t: string) => `\\text{${t}}`
const T = (t: string | number) => c(BLUE, String(t))
const V = (t: string | number) => c(PINK, String(t))
const G = (t: string | number) => c(GREEN, String(t))
const MS = "\\text{ m/s}", MS2 = "\\text{ m/s}^2"
const F = (id: string, t: string, b: string): ENode => frac(id, atom(`${id}t`, t), atom(`${id}b`, b))

type Extra = { lines?: (Omit<GLine, "t0" | "dur"> & { at?: number; dur?: number })[]; pts?: (Omit<GPt, "t0"> & { at?: number })[]; reads?: (Omit<GRead, "t0"> & { at?: number })[]; tris?: (Omit<GTri, "t0"> & { at?: number })[]; areas?: (Omit<GArea, "t0"> & { at?: number })[]; spans?: (Omit<GSpan, "t0"> & { at?: number })[]; tap?: GraphSpec["tap"]; snap?: Vec; want?: string[] }
const board = (base: GraphSpec) => (x: Extra = {}) => (S: Scene) => {
  graph(S, { ...base, lines: [...(base.lines ?? []), ...(x.lines ?? [])], pts: [...(base.pts ?? []), ...(x.pts ?? [])], reads: x.reads, tris: x.tris, areas: x.areas, spans: x.spans, tap: x.tap, snap: x.snap ?? base.snap, want: x.want })
}
const dash = (id: string, a: Vec, b: Vec): Omit<GLine, "t0" | "dur"> & { dur: number; at: number } => ({ id, pts: [a, b], col: "#7a7875", dash: true, dur: 0.01, at: 0 })
const tick = (v: number, tex?: string): GTick => ({ v, tex: tex ?? String(v) })
const area = (id: string, pts: Vec[], col: string, tex?: string, o: { at?: number; lit?: boolean } = {}) => ({ id, pts, col, tex, at: o.at ?? 0.2, lit: o.lit })

// ── 1. A new graph ───────────────────────────────────────────────────────

const CAR: Vec[] = [[0, 0], [20, 10], [50, 10], [60, 0]]
const car = (o: { draw?: number; at?: number; lit?: number[]; road?: boolean } = {}) => board({
  x0: 0, x1: 60, y0: 0, y1: 15, xs: 10, ys: 5, xm: 2, ym: 1, xName: "Time (seconds)", yName: "Speed (m/s)",
  lines: [{ id: "c", pts: CAR, col: CHALK, dur: o.draw ?? 1.6, at: o.at ?? 0.3, lit: o.lit }],
  road: o.road === false ? undefined : { line: "c", mode: "speed", names: ["start", ""], col: CHALK },
})
const still = (lit?: number[]) => car({ at: 0, draw: 0.01, lit, road: false })
const A1: Vec[] = [[0, 0], [20, 0], [20, 10]], A2: Vec[] = [[20, 0], [50, 0], [50, 10], [20, 10]], A3: Vec[] = [[50, 0], [60, 0], [50, 10]]

const NEWG: Beat[] = [
  watch("ng-axes", "This graph is different. Speed goes up the side, and time along the bottom.", S => { pic(S); car({ at: 99 })()(S) }, 5.4),
  watch("ng-draw", "Watch the car on the road and the line together.", S => { pic(S); car({ draw: 9, at: 0.8 })()(S) }, 11.4),
  tapGraph("ng-up", "Tap the part where the car is speeding up.", S => { pic(S); still()({ tap: "line", want: ["c:0"] })(S) }, {
    check: (_S, h) => (h.seg === 0 ? true : h.seg === 2 ? "There the speed is going down. It is slowing down." : "There the speed stays at $10$ m/s."),
    then: S => { still([0])()(S) },
    walk: [{ say: "Speeding up means the speed is going up." }, { say: "Find the part where the line goes up." }],
  }),
  pickBeat("ng-flat", "In the flat part, has the car stopped?", S => { pic(S); still([1])()(S) }, {
    options: ["Yes, it has stopped", "No, it keeps going at $10$ m/s"], answer: 1, guess: true,
  }),
  watch("ng-steady", "It keeps going at a steady $10$ m/s. On a speed-time graph, flat means a steady speed.", S => { pic(S); car({ at: 0, draw: 0.01, lit: [1] })()(S) }, 6),
  watch("ng-not", "Careful. On a distance-time graph, flat means stopped. Here it does not.", S => { pic(S); still([1])()(S) }, 5.4),
  tapGraph("ng-down", "Tap the part where the car is slowing down.", S => { pic(S); still()({ tap: "line", want: ["c:2"] })(S) }, {
    check: (_S, h) => (h.seg === 2 ? true : h.seg === 0 ? "There the speed is going up." : "There the speed stays the same."),
    then: S => { still([2])()(S) },
    walk: [{ say: "Slowing down means the speed is going down." }, { say: "Find the part where the line goes down." }],
  }),
  watch("ng-stop", "It stops when the speed reaches $0$, at $60$ seconds.", S => { pic(S); still([2])({ pts: [{ id: "s", x: 60, y: 0, col: YELLOW, pulse: true }] })(S) }, 5),
]

// ── 2. Acceleration ──────────────────────────────────────────────────────

const triA = { id: "ta", a: [0, 0] as Vec, b: [20, 10] as Vec, runCol: BLUE, riseCol: PINK, runTex: T("20\\text{ s}"), riseTex: V(`10${MS}`) }
// under the line: along the time axis from 60 back to 50, then up
const triD = { id: "td", a: [60, 0] as Vec, b: [50, 10] as Vec, runCol: BLUE, riseCol: PINK, runTex: T("10\\text{ s}"), riseTex: V(`10${MS}`) }
const CYC: Vec[] = [[0, 0], [20, 15], [30, 15], [50, 5]]
const cyc = (x: Extra = {}, lit?: number[]) => board({ x0: 0, x1: 50, y0: 0, y1: 20, xs: 10, ys: 5, xm: 5, ym: 5, xName: "Time ($t$ seconds)", yName: "Speed (m/s)", lines: [{ id: "y", pts: CYC, col: CHALK, dur: 1.4, lit }] })(x)
const SAM: Vec[] = [[0, 0], [120, 20], [480, 20], [600, 0]]
const sam = (x: Extra = {}, lit?: number[]) => board({ x0: 0, x1: 600, y0: 0, y1: 20, xs: 120, ys: 10, xm: 60, ym: 5, xName: "Time (seconds)", yName: "Speed (m/s)", lines: [{ id: "m", pts: SAM, col: CHALK, dur: 1.4, lit }] })(x)

const ACCEL: Beat[] = [
  watch("ac-name", "Speeding up is called *acceleration*.", S => { pic(S); still([0])()(S) }, 4),
  watch("ac-gain", "In the first $20$ seconds, the speed goes up by $10$ m/s.", S => { pic(S); still([0])({ tris: [triA] })(S) }, 5.4),
  ask("ac-each", "How much speed does it gain each second?", S => { keys(S); still([0])({ tris: [{ ...triA, at: 0 }] })(S) }, {
    answer: 0.5, calc: true, dec: true,
    form: (_S, box) => row([atom("ql", words("each second")), op("qe", "="), box, atom("qu", MS)]),
    slips: [{ v: "2", say: "Share the $10$ m/s over the $20$ seconds. $10 \\div 20$." }, { v: "200", say: "Share the $10$ m/s over the $20$ seconds. Divide." }],
    walk: [{ say: "It gains $10$ m/s in $20$ seconds.", show: S => { still([0])({ tris: [{ ...triA, at: 0 }] })(S) } }, { say: "Share the $10$ over the $20$ seconds." }],
  }),
  watch("ac-unit", "So the acceleration is $0.5\\text{ m/s}^2$, $0.5$ m/s more every second.", S => {
    alone(S); show(() => row([atom("a", words("acceleration")), op("e", "="), F("f", V("10"), T("20")), op("e2", "="), atom("r", `${G("0.5")}${MS2}`)]))(S)
  }, 5.4),
  watch("ac-rule", "Acceleration is the change in speed $\\div$ the time. It is the *gradient* of the line.", S => {
    pic(S, 2.4); still([0])({ tris: [{ ...triA, at: 0 }] })(S); show(() => row([atom("a", words("acceleration")), op("e", "="), atom("b", `${V(words("change in speed"))} \\div ${T(words("time"))}`)]))(S)
  }, 6),
  watch("de-name", "Slowing down is called *deceleration*. Here the speed drops $10$ m/s in $10$ seconds.", S => { pic(S); still([2])({ tris: [triD] })(S) }, 6),
  ask("de-ask", "What is the deceleration?", S => { keys(S); still([2])({ tris: [{ ...triD, at: 0 }] })(S) }, {
    answer: 1, calc: true, neg: true,
    form: (_S, box) => row([atom("ql", words("deceleration")), op("qe", "="), box, atom("qu", MS2)]),
    slips: [{ v: "−1", say: "Deceleration already means slowing down, so write it without a minus." }, { v: "100", say: "The speed it loses $\\div$ the time. $10 \\div 10$." }],
    walk: [{ say: "It loses $10$ m/s in $10$ seconds." }, { say: "Divide the speed lost by the time." }],
  }),
  // w21_12 Q14(a)(b)
  ...inQuestion("14 The diagram shows the speed-time graph for the start of a cyclist's journey.\n(a) Find the acceleration during the first $20$ seconds.", [
    qIntro("x1-intro", S => { pic(S); cyc() (S) }),
    ask("x1-acc", "What is the acceleration in the first $20$ seconds?", S => { keys(S); cyc({ tris: [{ id: "t", a: [0, 0], b: [20, 15], runCol: BLUE, riseCol: PINK }] }, [0])(S) }, {
      answer: 0.75, calc: true, dec: true,
      form: (_S, box) => row([atom("ql", words("acceleration")), op("qe", "="), box, atom("qu", MS2)]),
      slips: [{ v: "1.3333333333333333", say: "Speed gained $\\div$ time, $15 \\div 20$, not the other way." }, { v: "0.5", say: "Read the speed at $20$ seconds again. It is $15$ m/s." }],
      walk: [{ say: "Read the speed at $20$ seconds.", show: S => { cyc({ reads: [{ id: "r", x: 20, y: 15, col: YELLOW, from: "x" }] }, [0])(S) } }, { say: "Divide the speed gained by the $20$ seconds." }],
    }),
  ]),
  ...inQuestion("(b) Describe the motion of the cyclist between $t = 20$ and $t = 30$.", [
    pickBeat("x2-pick", "What does the flat part show?", S => { pic(S); cyc({}, [1])(S) }, {
      options: ["The cyclist has stopped", "A constant speed of $15$ m/s", "The cyclist is speeding up"], answer: 1,
      notes: { 0: "On a speed-time graph, flat means a steady speed, not stopped.", 2: "The speed is not going up. The line is flat." },
      rightNote: "Constant speed is what the mark scheme looks for.",
    }),
  ]),
  // w22_11 Q17(a)
  ...inQuestion("17 The diagram shows the speed–time graph of Sam's journey from home to work.\n(a) Calculate the acceleration, in $\\text{m/s}^2$, for the first $2$ minutes of Sam's journey.", [
    qIntro("x3-intro", S => { pic(S); sam()(S) }),
    ask("x3-sec", "The graph is in seconds. How many seconds are $2$ minutes?", S => { keys(S); sam({}, [0])(S) }, {
      answer: 120, calc: true,
      form: (_S, box) => row([atom("ql", words("2 minutes")), op("qe", "="), box, atom("qu", words(" s"))]),
      slips: [{ v: "200", say: "A minute is $60$ seconds, not $100$." }],
      walk: [{ say: "A minute is $60$ seconds." }, { say: "So $2$ minutes is $2 \\times 60$." }],
    }),
    ask("x3-acc", "So what is the acceleration?", S => { keys(S); sam({ tris: [{ id: "t", a: [0, 0], b: [120, 20], runCol: BLUE, riseCol: PINK, runTex: T("120\\text{ s}"), riseTex: V(`20${MS}`) }] }, [0])(S) }, {
      answer: 1 / 6, calc: true, dec: true, accept: v => Math.abs(v - 1 / 6) <= 0.0005,
      form: (_S, box) => row([atom("ql", words("acceleration")), op("qe", "="), box, atom("qu", MS2)]),
      slips: [{ v: "0.17", say: "Keep $3$ significant figures, $0.167$, or type it as $20 \\div 120$." }, { v: "6", say: "Speed gained $\\div$ time, $20 \\div 120$." }, { v: "10", say: "Use the time in seconds, $120$, not $2$." }],
      walk: [{ say: "It gains $20$ m/s in $120$ seconds." }, { say: "Divide the speed gained by the time." }],
    }),
  ]),
]

// ── 3. Distance is the area ──────────────────────────────────────────────

const AREA: Beat[] = [
  ask("ar-steady", "In the flat part, the car goes $10$ m every second for $30$ seconds. How far is that?", S => { keys(S); still([1])({ spans: [{ id: "s", x0: 20, x1: 50, y: 0, col: BLUE, tex: T("30\\text{ s}"), below: true }] })(S) }, {
    answer: 300, calc: true,
    form: (_S, box) => row([atom("ql", words("distance")), op("qe", "="), box, atom("qu", words(" m"))]),
    slips: [{ v: "40", say: "$10$ m every second for $30$ seconds is $30$ lots of $10$ m." }, { v: "3", say: "$10$ m every second for $30$ seconds. Multiply." }],
    walk: [{ say: "Each second it goes $10$ m." }, { say: "That is $30$ lots of $10$ m." }],
  }),
  watch("ar-rect", "That is the area of the rectangle under the line, $30 \\times 10$.", S => { pic(S); still([1])({ areas: [area("r", A2, YELLOW, G(300))] })(S) }, 5.4),
  watch("ar-rule", "The distance travelled is always the area under a speed-time graph.", S => { pic(S); still()({ areas: [area("r", A2, YELLOW, G(300), { at: 0 })] })(S) }, 5),
  watch("ar-tri", "When it speeds up from $0$, the area is a triangle.", S => { pic(S); still([0])({ areas: [area("r", A2, YELLOW, G(300), { at: 0 }), area("t", A1, PINK)] })(S) }, 4.8),
  ask("ar-tri-ask", "The triangle is $20$ wide and $10$ tall. What is its area?", S => { keys(S); still([0])({ areas: [area("r", A2, YELLOW, G(300), { at: 0 }), area("t", A1, PINK, undefined, { at: 0, lit: true })] })(S) }, {
    answer: 100, calc: true,
    form: (_S, box) => row([atom("ql", `\\tfrac{1}{2} \\times ${T(20)} \\times ${V(10)}`), op("qe", "="), box]),
    slips: [{ v: "200", say: "A triangle is half of the rectangle around it." }, { v: "30", say: "Multiply, then halve. $\\frac{1}{2} \\times 20 \\times 10$." }],
    walk: [{ say: "A triangle is half of the rectangle around it." }, { say: "$20 \\times 10$, then half of that." }],
  }),
  watch("ar-why", "It speeds up from $0$ to $10$ m/s, so on average it goes $5$ m/s. $5 \\times 20 = 100$ m, the same.", S => {
    pic(S, 2.2); still([0])({ areas: [area("r", A2, YELLOW, G(300), { at: 0 }), area("t", A1, PINK, G(100), { at: 0 })] })(S)
    show(() => row([atom("a", `${V(5)} \\times ${T(20)}`), op("e", "="), atom("b", G(100))]))(S)
  }, 6.4),
  ask("ar-last", "Now the last triangle, $10$ wide and $10$ tall. What is its area?", S => { keys(S); still([2])({ areas: [area("r", A2, YELLOW, G(300), { at: 0 }), area("t", A1, PINK, G(100), { at: 0 }), area("u", A3, BLUE, undefined, { lit: true })] })(S) }, {
    answer: 50, calc: true,
    form: (_S, box) => row([atom("ql", words("area")), op("qe", "="), box]),
    slips: [{ v: "100", say: "A triangle is half the rectangle around it, $\\frac{1}{2} \\times 10 \\times 10$." }],
    walk: [{ say: "It is $10$ wide and $10$ tall." }, { say: "Half of $10 \\times 10$." }],
  }),
  ask("ar-total", "So how far does the car go in the whole $60$ seconds?", S => { keys(S); still()({ areas: [area("r", A2, YELLOW, G(300), { at: 0 }), area("t", A1, PINK, G(100), { at: 0 }), area("u", A3, BLUE, G(50), { at: 0 })] })(S) }, {
    answer: 450, calc: true,
    form: (_S, box) => row([atom("ql", words("total distance")), op("qe", "="), box, atom("qu", words(" m"))]),
    slips: [{ v: "400", say: "Add all three shapes, the last triangle too." }],
    walk: [{ say: "The distance is the whole area under the line." }, { say: "Add the three shapes." }],
  }),
  // w21_12 Q14(c)
  ...inQuestion("(c) Find the total distance travelled in the $50$ seconds.", [
    qIntro("x4-intro", S => { pic(S); cyc()(S) }, { say: "Here is part (c) of the cyclist question." }),
    watch("x4-split", "Split the area under the line into shapes you know.", S => {
      pic(S); cyc({ areas: [area("a", [[0, 0], [20, 0], [20, 15]], PINK, undefined, { at: 0.3 }), area("b", [[20, 0], [30, 0], [30, 15], [20, 15]], YELLOW, undefined, { at: 0.9 }), area("c", [[30, 0], [50, 0], [50, 5], [30, 15]], BLUE, undefined, { at: 1.5 })] })(S)
    }, 5.4),
    ask("x4-a", "The triangle first. What is its area?", S => { keys(S); cyc({ areas: [area("a", [[0, 0], [20, 0], [20, 15]], PINK, undefined, { at: 0, lit: true }), area("b", [[20, 0], [30, 0], [30, 15], [20, 15]], YELLOW, undefined, { at: 0 }), area("c", [[30, 0], [50, 0], [50, 5], [30, 15]], BLUE, undefined, { at: 0 })] })(S) }, {
      answer: 150, calc: true,
      form: (_S, box) => row([atom("ql", words("triangle")), op("qe", "="), box]),
      slips: [{ v: "300", say: "A triangle is half of $20 \\times 15$." }],
      walk: [{ say: "It is $20$ wide and $15$ tall." }, { say: "Half of $20 \\times 15$." }],
    }),
    ask("x4-b", "Then the rectangle. What is its area?", S => { keys(S); cyc({ areas: [area("a", [[0, 0], [20, 0], [20, 15]], PINK, G(150), { at: 0 }), area("b", [[20, 0], [30, 0], [30, 15], [20, 15]], YELLOW, undefined, { at: 0, lit: true }), area("c", [[30, 0], [50, 0], [50, 5], [30, 15]], BLUE, undefined, { at: 0 })] })(S) }, {
      answer: 150, calc: true,
      form: (_S, box) => row([atom("ql", words("rectangle")), op("qe", "="), box]),
      slips: [{ v: "450", say: "The rectangle is from $20$ to $30$ seconds, so $10$ wide." }],
      walk: [{ say: "It is $10$ wide, from $20$ to $30$." }, { say: "It is $15$ tall." }],
    }),
    watch("x4-trap", "The last shape is a trapezium. Its area is half the two sides added, times the width.", S => {
      pic(S, 2.4); cyc({ areas: [area("a", [[0, 0], [20, 0], [20, 15]], PINK, G(150), { at: 0 }), area("b", [[20, 0], [30, 0], [30, 15], [20, 15]], YELLOW, G(150), { at: 0 }), area("c", [[30, 0], [50, 0], [50, 5], [30, 15]], BLUE, undefined, { at: 0, lit: true })] })(S)
      show(() => row([atom("a", words("trapezium")), op("e", "="), atom("b", `\\tfrac{1}{2}(${V(15)} + ${V(5)}) \\times ${T(20)}`)]))(S)
    }, 6.4),
    ask("x4-c", "What is the trapezium's area?", S => { keys(S); cyc({ areas: [area("a", [[0, 0], [20, 0], [20, 15]], PINK, G(150), { at: 0 }), area("b", [[20, 0], [30, 0], [30, 15], [20, 15]], YELLOW, G(150), { at: 0 }), area("c", [[30, 0], [50, 0], [50, 5], [30, 15]], BLUE, undefined, { at: 0, lit: true })] })(S) }, {
      answer: 200, calc: true,
      form: (_S, box) => row([atom("ql", `\\tfrac{1}{2}(${V(15)} + ${V(5)}) \\times ${T(20)}`), op("qe", "="), box]),
      slips: [{ v: "400", say: "Half of $15 + 5$, then times $20$." }, { v: "150", say: "Add the two sides first, $15 + 5 = 20$." }],
      walk: [{ say: "Add the two sides, $15 + 5$." }, { say: "Halve it, then times the width, $20$." }],
    }),
    ask("x4-tot", "So what is the total distance?", S => { keys(S); cyc({ areas: [area("a", [[0, 0], [20, 0], [20, 15]], PINK, G(150), { at: 0 }), area("b", [[20, 0], [30, 0], [30, 15], [20, 15]], YELLOW, G(150), { at: 0 }), area("c", [[30, 0], [50, 0], [50, 5], [30, 15]], BLUE, G(200), { at: 0 })] })(S) }, {
      answer: 500, calc: true,
      form: (_S, box) => row([box, atom("qu", words(" m"))]),
      slips: [{ v: "350", say: "Add all three shapes." }],
      walk: [{ say: "The distance is the whole area under the line." }, { say: "Add the three areas, $150$, $150$ and $200$." }],
    }),
    watch("x4-mark", "This is $3$ marks. A full method for the whole area earns two of them, even with a slip in the adding.", S => { alone(S); show(() => row([atom("a", "150 + 150 + 200"), op("e", "="), atom("b", `${G(500)}\\text{ m}`)]))(S) }, 6),
  ]),
  // s23_12 Q16
  ...inQuestion("16 The diagram shows the speed–time graph for part of a car's journey.\nCalculate the distance travelled by the car in the $150$ seconds.", [
    qIntro("x5-intro", S => { pic(S); s23()(S) }),
    ask("x5-tr", "The first shape is a trapezium. What is its area?", S => { keys(S); s23({ areas: [area("a", [[0, 0], [100, 0], [100, 14], [0, 20]], BLUE, undefined, { lit: true }), area("b", [[100, 0], [150, 0], [150, 14], [100, 14]], YELLOW)] })(S) }, {
      answer: 1700, calc: true,
      form: (_S, box) => row([atom("ql", words("trapezium")), op("qe", "="), box]),
      slips: [{ v: "3400", say: "Half of $20 + 14$, then times $100$." }, { v: "1400", say: "Its sides are $20$ and $14$. It is not a rectangle." }],
      walk: [{ say: "Its two sides are $20$ and $14$, and it is $100$ wide." }, { say: "Half the two sides added, times the width." }],
    }),
    ask("x5-rect", "And the rectangle?", S => { keys(S); s23({ areas: [area("a", [[0, 0], [100, 0], [100, 14], [0, 20]], BLUE, G(1700), { at: 0 }), area("b", [[100, 0], [150, 0], [150, 14], [100, 14]], YELLOW, undefined, { at: 0, lit: true })] })(S) }, {
      answer: 700, calc: true,
      form: (_S, box) => row([atom("ql", words("rectangle")), op("qe", "="), box]),
      slips: [{ v: "2100", say: "The rectangle is from $100$ to $150$, so $50$ wide." }],
      walk: [{ say: "It is $50$ wide, from $100$ to $150$." }, { say: "It is $14$ tall." }],
    }),
    ask("x5-tot", "So how far does the car travel?", S => { keys(S); s23({ areas: [area("a", [[0, 0], [100, 0], [100, 14], [0, 20]], BLUE, G(1700), { at: 0 }), area("b", [[100, 0], [150, 0], [150, 14], [100, 14]], YELLOW, G(700), { at: 0 })] })(S) }, {
      answer: 2400, calc: true,
      form: (_S, box) => row([box, atom("qu", words(" m"))]),
      slips: [{ v: "1000", say: "Add the two areas." }],
      walk: [{ say: "The distance is the whole area under the line." }, { say: "Add the two areas, $1700$ and $700$." }],
    }),
  ]),
  // w22_11 Q17(b)
  ...inQuestion("(b) Calculate Sam's average speed, in m/s, for the whole journey.", [
    qIntro("x6-intro", S => { pic(S); sam()(S) }, { say: "Here is part (b) of Sam's question." }),
    ask("x6-d", "Average speed needs the total distance first. What is the area under the line?", S => {
      keys(S); sam({ areas: [area("a", [[0, 0], [120, 0], [120, 20]], PINK, G(1200)), area("b", [[120, 0], [480, 0], [480, 20], [120, 20]], YELLOW, undefined, { at: 0.8 }), area("c", [[480, 0], [600, 0], [480, 20]], BLUE, G(1200), { at: 1.4 })] })(S)
    }, {
      answer: 9600, calc: true,
      form: (_S, box) => row([atom("ql", words("total distance")), op("qe", "="), box, atom("qu", words(" m"))]),
      slips: [{ v: "7200", say: "That is the rectangle. Add the two triangles too." }, { v: "12000", say: "The two ends are triangles, half of a rectangle each." }],
      walk: [{ say: "Each triangle is $\\frac{1}{2} \\times 120 \\times 20 = 1200$." }, { say: "The rectangle is $360 \\times 20$. Add all three." }],
    }),
    ask("x6-s", "The journey takes $600$ seconds. What is the average speed?", S => { keys(S) }, {
      answer: 16, calc: true,
      above: () => row([atom("a", words("average speed")), op("e", "="), atom("b", `${V(9600)} \\div ${T(600)}`)]),
      form: (_S, box) => row([atom("ql", words("average speed")), op("qe", "="), box, atom("qu", MS)]),
      slips: [{ v: "20", say: "$20$ m/s is the top speed. The average is less, as it speeds up and slows down." }, { v: "10", say: "Total distance $\\div$ total time, $9600 \\div 600$." }],
      walk: [{ say: "Total distance $\\div$ total time.", show: lit("b") }, { say: "How many lots of $600$ make $9600$?" }],
    }),
    watch("x6-mark", "Finding the $9600$ m earns two of the three marks.", S => { alone(S); show(() => row([atom("a", `${V(9600)} \\div ${T(600)}`), op("e", "="), atom("b", `${G(16)}${MS}`)]))(S) }, 5),
  ]),
  // w23_12 Q18
  ...inQuestion("18 The diagram shows the speed–time graph of part of a journey for two cyclists, $A$ and $B$.\n(b) Find which cyclist travelled further in the first $20$ seconds and by how many metres.", [
    qIntro("x7-intro", S => { pic(S); w23()(S) }),
    ask("x7-b", "Cyclist $B$ goes at a steady $5$ m/s. How far does $B$ go in $20$ seconds?", S => { keys(S); w23({ areas: [area("b", [[0, 0], [20, 0], [20, 5], [0, 5]], ORANGE, undefined, { lit: true })] })(S) }, {
      answer: 100, calc: true,
      form: (_S, box) => row([atom("ql", words("B")), op("qe", "="), box, atom("qu", words(" m"))]),
      slips: [{ v: "25", say: "$5$ m every second for $20$ seconds. Multiply." }],
      walk: [{ say: "The area under $B$'s line is a rectangle." }, { say: "$20$ wide and $5$ tall." }],
    }),
    ask("x7-a", "Cyclist $A$'s area is a trapezium. How far does $A$ go?", S => { keys(S); w23({ areas: [area("a", [[0, 0], [20, 0], [20, 7], [0, 1]], BLUE, undefined, { lit: true })] })(S) }, {
      answer: 80, calc: true,
      form: (_S, box) => row([atom("ql", words("A")), op("qe", "="), box, atom("qu", words(" m"))]),
      slips: [{ v: "160", say: "Half of $1 + 7$, then times $20$." }, { v: "140", say: "The sides are $1$ and $7$. It is a trapezium, not a rectangle." }],
      walk: [{ say: "Its two sides are $1$ and $7$, and it is $20$ wide." }, { say: "Half the two sides added, times the width." }],
    }),
    ask("x7-diff", "So $B$ goes further. By how many metres?", S => { keys(S) }, {
      answer: 20, calc: true,
      above: () => row([atom("a", `${words("B")} = 100, \\; ${words("A")} = 80`)]),
      form: (_S, box) => row([box, atom("qu", words(" m"))]),
      slips: [{ v: "180", say: "How much further is $100$ than $80$? Take away." }],
      walk: [{ say: "$B$ goes $100$ m and $A$ goes $80$ m.", show: lit("a") }, { say: "Take away to find the difference." }],
    }),
  ]),
]
function s23(x: Extra = {}) {
  return board({
    x0: 0, x1: 165, y0: 0, y1: 22, xs: 50, ys: 10, sketch: true, xTicks: [tick(0), tick(100), tick(150)], yTicks: [tick(0), tick(14), tick(20)], xName: "Time (seconds)", yName: "Speed (m/s)",
    lines: [dash("d1", [0, 14], [100, 14]), dash("d2", [100, 14], [100, 0]), dash("d3", [150, 14], [150, 0]), { id: "s", pts: [[0, 20], [100, 14], [150, 14]], col: CHALK, dur: 1.4 }],
  })(x)
}
function w23(x: Extra = {}) {
  return board({
    x0: 0, x1: 24, y0: 0, y1: 8, xs: 10, ys: 1, sketch: true, xTicks: [tick(0), tick(20)], yTicks: [tick(0), tick(1), tick(5), tick(7)], xName: "Time (seconds)", yName: "Speed (m/s)",
    lines: [dash("d1", [0, 7], [20, 7]), dash("d2", [20, 7], [20, 0]), { id: "B", pts: [[0, 5], [20, 5]], col: ORANGE, dur: 1.2, name: "Cyclist $B$" }, { id: "A", pts: [[0, 1], [20, 7]], col: BLUE, dur: 1.2, at: 0.6, name: "Cyclist $A$" }],
  })(x)
}

// ── 4. Finding an unknown ────────────────────────────────────────────────

const s25 = (x: Extra = {}, o: { v?: string; T?: string; lit?: number[] } = {}) => board({
  x0: 0, x1: 240, y0: 0, y1: 12, xs: 50, ys: 5, sketch: true, xTicks: [tick(0), tick(40), tick(100), tick(220, o.T ?? "T")], yTicks: [tick(0), tick(10, o.v ?? "v")], xName: "Time (seconds)", yName: "Speed (m/s)",
  lines: [dash("d1", [0, 10], [40, 10]), dash("d2", [40, 10], [40, 0]), dash("d3", [100, 10], [100, 0]), { id: "s", pts: [[0, 0], [40, 10], [100, 10], [220, 0]], col: CHALK, dur: 1.4, lit: o.lit }],
})(x)
const s20 = (x: Extra = {}, o: { v?: string } = {}) => board({
  x0: 0, x1: 215, y0: 0, y1: 15, xs: 50, ys: 5, sketch: true, xTicks: [tick(0), tick(40, "T"), tick(140), tick(200)], yTicks: [tick(0), tick(12, o.v ?? "v")], xName: "Time ($t$ seconds)", yName: "Speed (m/s)",
  lines: [dash("d1", [0, 12], [40, 12]), dash("d2", [40, 12], [40, 0]), dash("d3", [140, 12], [140, 0]), { id: "s", pts: [[0, 0], [40, 12], [140, 12], [200, 0]], col: CHALK, dur: 1.4 }],
})(x)

const UNKNOWN: Beat[] = [
  // s25_12 Q18
  ...inQuestion("18 The diagram shows the speed–time graph for a cyclist's journey.\n(a) Describe the motion of the cyclist between $t = 40$ and $t = 100$.", [
    qIntro("x8-intro", S => { pic(S); s25()(S) }),
    pickBeat("x8-pick", "What is the cyclist doing between $40$ and $100$ seconds?", S => { pic(S); s25({}, { lit: [1] })(S) }, {
      options: ["Stopped", "Going at a constant speed", "Slowing down"], answer: 1,
      notes: { 0: "Flat on a speed-time graph means a steady speed, not stopped.", 2: "The line is flat, so the speed is not changing." },
    }),
  ]),
  ...inQuestion("(b) The acceleration of the cyclist between $t = 0$ and $t = 40$ is $0.25\\text{ m/s}^2$.\nShow that $v = 10$.", [
    ask("x9-v", "It gains $0.25$ m/s every second for $40$ seconds. What speed does it reach?", S => { keys(S); s25({ tris: [{ id: "t", a: [0, 0], b: [40, 10], runCol: BLUE, riseCol: PINK, runTex: T("40\\text{ s}"), riseTex: V("v") }] })(S) }, {
      answer: 10, calc: true, dec: true,
      form: (_S, box) => row([atom("ql", `${V("v")}`), op("qe", "="), box]),
      slips: [{ v: "160", say: "$0.25$ m/s more each second, for $40$ seconds. $0.25 \\times 40$." }, { v: "40.25", say: "Each second adds $0.25$, so $40$ seconds add $40$ lots of it." }],
      walk: [{ say: "Each second it gains $0.25$ m/s." }, { say: "In $40$ seconds it gains $40$ lots of that." }],
    }),
    watch("x9-show", "Writing $0.25 \\times 40 = 10$ shows it, and earns the mark.", S => { alone(S); show(() => row([atom("a", "0.25 \\times 40"), op("e", "="), atom("b", G(10))]))(S) }, 4.8),
  ]),
  ...inQuestion("(c) The total distance travelled by the cyclist between $t = 0$ and $t = T$ is $1.4$ km.\nFind the value of $T$.", [
    ask("x10-m", "The graph is in metres. How many metres is $1.4$ km?", S => { keys(S); s25({}, { v: "10" })(S) }, {
      answer: 1400, calc: true,
      form: (_S, box) => row([atom("ql", "1.4\\text{ km}"), op("qe", "="), box, atom("qu", words(" m"))]),
      slips: [{ v: "140", say: "$1$ km is $1000$ m, so $1.4$ km is $1.4 \\times 1000$." }],
      walk: [{ say: "$1$ km is $1000$ m." }, { say: "So $1.4$ km is $1.4 \\times 1000$ m." }],
    }),
    ask("x10-a", "The first two shapes come to how many metres?", S => {
      keys(S); s25({ areas: [area("a", [[0, 0], [40, 0], [40, 10]], PINK, G(200)), area("b", [[40, 0], [100, 0], [100, 10], [40, 10]], YELLOW, G(600), { at: 0.8 })] }, { v: "10" })(S)
    }, {
      answer: 800, calc: true,
      form: (_S, box) => row([atom("ql", "200 + 600"), op("qe", "="), box]),
      walk: [{ say: "The triangle is $\\frac{1}{2} \\times 40 \\times 10 = 200$." }, { say: "The rectangle is $60 \\times 10 = 600$. Add them." }],
    }),
    ask("x10-last", "So the last triangle must be how many metres?", S => {
      keys(S); s25({ areas: [area("a", [[0, 0], [40, 0], [40, 10]], PINK, G(200), { at: 0 }), area("b", [[40, 0], [100, 0], [100, 10], [40, 10]], YELLOW, G(600), { at: 0 }), area("c", [[100, 0], [220, 0], [100, 10]], BLUE, "?", { lit: true })] }, { v: "10" })(S)
    }, {
      answer: 600, calc: true,
      form: (_S, box) => row([atom("ql", "1400 - 800"), op("qe", "="), box]),
      slips: [{ v: "2200", say: "The whole $1400$ m is all three shapes. Take away the $800$." }],
      walk: [{ say: "All three shapes make $1400$ m." }, { say: "The first two make $800$ m." }],
    }),
    ask("x10-w", "The triangle is $10$ tall. How wide is it, if its area is $600$?", S => {
      keys(S); s25({ areas: [{ ...area("c", [[100, 0], [220, 0], [100, 10]], BLUE, G(600), { lit: true }), labAt: [118, 6] }], spans: [{ id: "w", x0: 100, x1: 220, y: 0, col: BLUE, tex: T("T - 100"), below: true }] }, { v: "10" })(S)
    }, {
      answer: 120, calc: true,
      above: () => row([atom("a", `\\tfrac{1}{2} \\times ${T(words("width"))} \\times ${V(10)}`), op("e", "="), atom("b", "600")]),
      form: (_S, box) => row([atom("ql", T(words("width"))), op("qe", "="), box]),
      slips: [{ v: "60", say: "Half the width times $10$ is $600$, so $5 \\times$ width $= 600$." }, { v: "6000", say: "Half the width times $10$ makes $600$. Divide." }],
      walk: [{ say: "$\\frac{1}{2} \\times$ width $\\times 10$ is $5 \\times$ width.", show: lit("a") }, { say: "So $5 \\times$ width $= 600$." }],
    }),
    ask("x10-T", "The triangle starts at $100$ seconds. What is $T$?", S => { keys(S); s25({ spans: [{ id: "w", x0: 100, x1: 220, y: 0, col: BLUE, tex: T("120"), below: true }] }, { v: "10" })(S) }, {
      answer: 220, calc: true,
      form: (_S, box) => row([atom("ql", "T"), op("qe", "="), box]),
      slips: [{ v: "120", say: "That is the width. It starts at $100$ seconds." }, { v: "20", say: "It starts at $100$ and is $120$ wide. Add." }],
      walk: [{ say: "It starts at $100$ seconds." }, { say: "It is $120$ seconds wide." }],
    }),
  ]),
  // s20_12 Q18
  ...inQuestion("18 The diagram is the speed–time graph for part of a car's journey.\n(a) The deceleration of the car between $t = 140$ and $t = 200$ is $0.2\\text{ m/s}^2$.\nFind the value of $v$.", [
    qIntro("x11-intro", S => { pic(S); s20()(S) }),
    ask("x11-v", "It slows down from $v$ to $0$ in $60$ seconds, losing $0.2$ m/s each second. What is $v$?", S => { keys(S); s20({ tris: [{ id: "t", a: [200, 0], b: [140, 12], runCol: BLUE, riseCol: PINK, runTex: T("60\\text{ s}"), riseTex: V("v") }] })(S) }, {
      answer: 12, calc: true, dec: true,
      form: (_S, box) => row([atom("ql", V("v")), op("qe", "="), box]),
      slips: [{ v: "300", say: "It loses $0.2$ each second for $60$ seconds. $0.2 \\times 60$." }, { v: "0.0033333333333333335", say: "It loses $0.2$ each second for $60$ seconds. Multiply." }],
      walk: [{ say: "From $140$ to $200$ is $60$ seconds." }, { say: "It loses $0.2$ m/s each second, so $60$ lots of $0.2$." }],
    }),
  ]),
  ...inQuestion("(b) The car travels a total of $1800$ m in the $200$ seconds.\nFind the value of $T$.", [
    watch("x12-shapes", "Write each area with $T$ in it. The triangle is $\\frac{1}{2} \\times T \\times 12 = 6T$.", S => {
      pic(S, 2.4); s20({ areas: [area("a", [[0, 0], [40, 0], [40, 12]], PINK, G("6T"))] }, { v: "12" })(S); show(() => row([atom("a", `\\tfrac{1}{2} \\times T \\times 12`), op("e", "="), atom("b", G("6T"))]))(S)
    }, 6.4),
    watch("x12-rect", "The rectangle is $140 - T$ wide, so its area is $12(140 - T)$.", S => {
      pic(S, 2.4); s20({ areas: [area("a", [[0, 0], [40, 0], [40, 12]], PINK, G("6T"), { at: 0 }), area("b", [[40, 0], [140, 0], [140, 12], [40, 12]], YELLOW, G("12(140 - T)"))], spans: [{ id: "w", x0: 40, x1: 140, y: 0, col: BLUE, tex: T("140 - T"), below: true }] }, { v: "12" })(S)
    }, 6),
    ask("x12-last", "The last triangle is $60$ wide and $12$ tall. What is its area?", S => { keys(S); s20({ areas: [area("a", [[0, 0], [40, 0], [40, 12]], PINK, G("6T"), { at: 0 }), area("b", [[40, 0], [140, 0], [140, 12], [40, 12]], YELLOW, G("12(140 - T)"), { at: 0 }), area("c", [[140, 0], [200, 0], [140, 12]], BLUE, undefined, { lit: true })] }, { v: "12" })(S) }, {
      answer: 360, calc: true,
      form: (_S, box) => row([atom("ql", words("area")), op("qe", "="), box]),
      slips: [{ v: "720", say: "Half of $60 \\times 12$." }],
      walk: [{ say: "It is $60$ wide and $12$ tall." }, { say: "Half of $60 \\times 12$." }],
    }),
    watch("x12-eq", "All three make $1800$. So $6T + 12(140 - T) + 360 = 1800$.", S => {
      alone(S); show(() => row([atom("a", `${G("6T")} + ${G("12(140 - T)")} + ${G(360)}`), op("e", "="), atom("b", "1800")]))(S)
    }, 5.6),
    watch("x12-br", "Multiply out the bracket. $12 \\times 140 = 1680$, and $12 \\times T = 12T$.", S => {
      alone(S); show(() => lines("w", row([atom("a", "6T + 12(140 - T) + 360"), op("e", "="), atom("b", "1800")]), row([atom("c", `6T + ${c(YELLOW, "1680 - 12T")} + 360`), op("e2", "="), atom("d", "1800")])))(S)
    }, 6),
    watch("x12-tidy", "Put like terms together. $1680 + 360 = 2040$, and $6T - 12T = -6T$.", S => {
      alone(S); show(() => lines("w", row([atom("c", "6T + 1680 - 12T + 360"), op("e2", "="), atom("d", "1800")]), row([atom("f", c(YELLOW, "2040 - 6T")), op("e3", "="), atom("g", "1800")])))(S)
    }, 6),
    ask("x12-exp", "Now solve it. What is $T$?", S => { keys(S) }, {
      answer: 40, calc: true, neg: true,
      above: () => row([atom("c", "2040 - 6T"), op("e2", "="), atom("d", "1800")]),
      form: (_S, box) => row([atom("ql", "T"), op("qe", "="), box]),
      slips: [{ v: "−40", say: "$2040 - 1800 = 6T$, so $6T = 240$." }, { v: "640", say: "Move $6T$ across, so $2040 - 1800 = 6T$." }],
      walk: [{ say: "Move $6T$ across, so $2040 = 1800 + 6T$." }, { say: "So $6T = 240$." }],
    }),
  ]),
]

// ── 5. Drawing a speed-time graph ────────────────────────────────────────

const DRW = (k: 0 | 1 | 2 | 3, x: Extra = {}) => board({
  x0: 0, x1: 120, y0: 0, y1: 20, xs: 20, ys: 5, xm: 10, ym: 2.5, xName: "Time (s)", yName: "Speed (m/s)", snap: [10, 2.5],
  lines: [...(k >= 2 ? [{ id: "f", pts: [[0, 10], [80, 10]] as Vec[], col: ORANGE, dur: 1.2 }] : []), ...(k >= 3 ? [{ id: "d", pts: [[80, 10], [100, 0]] as Vec[], col: ORANGE, dur: 1.2 }] : [])],
  pts: [...(k >= 1 ? [{ id: "p0", x: 0, y: 10, col: ORANGE }] : []), ...(k >= 2 ? [{ id: "p1", x: 80, y: 10, col: ORANGE }] : []), ...(k >= 3 ? [{ id: "p2", x: 100, y: 0, col: ORANGE }] : [])],
})(x)
const tapWalk = (a: string, b: string): Walk => [{ say: a }, { say: b }]

const DRAW: Beat[] = [
  ...inQuestion("12 (b) A car travels at a constant speed of $10$ m/s for $80$ seconds.\nIt then decelerates at a constant rate of $0.5\\text{ m/s}^2$ until it stops.\nOn the grid, draw the speed–time graph for this journey.", [
    qIntro("x13-intro", S => { pic(S); DRW(0)(S) }, { after: 5.4 }),
    tapGraph("x13-start", "It is already going at $10$ m/s at the start. Tap where the line starts.", S => { pic(S); DRW(0, { tap: "grid", want: ["0,10"] })(S) }, {
      check: (_S, h) => (h.x === 0 && h.y === 10 ? true : h.x === 0 ? `That is a speed of $${h.y}$ m/s. It starts at $10$ m/s.` : "The start is at time $0$, on the speed axis."),
      then: S => { DRW(1)(S) },
      walk: tapWalk("The start is at $0$ seconds.", "Its speed then is $10$ m/s."),
    }),
    tapGraph("x13-flat", "It keeps that speed for $80$ seconds. Tap where that part ends.", S => { pic(S); DRW(1, { tap: "grid", want: ["80,10"] })(S) }, {
      check: (_S, h) => (h.x === 80 && h.y === 10 ? true : h.y !== 10 ? "A constant speed stays at $10$ m/s, so the line is flat." : `That is $${h.x}$ seconds. It keeps going until $80$ seconds.`),
      then: S => { DRW(2)(S) },
      walk: tapWalk("A constant speed means a flat line.", "It ends at $80$ seconds."),
      wait: 3200,
    }),
    ask("x13-time", "It loses $0.5$ m/s every second. How many seconds does it take to stop from $10$ m/s?", S => { keys(S); DRW(2)(S) }, {
      answer: 20, calc: true,
      form: (_S, box) => row([atom("ql", words("time to stop")), op("qe", "="), box, atom("qu", words(" s"))]),
      slips: [{ v: "5", say: "How many $0.5$s make $10$? More than $10$." }],
      walk: [{ say: "Each second it loses $0.5$ m/s." }, { say: "How many lots of $0.5$ make $10$?" }],
    }),
    tapGraph("x13-stop", "So it stops $20$ seconds later. Tap where it stops.", S => { pic(S); DRW(2, { tap: "grid", want: ["100,0"] })(S) }, {
      check: (_S, h) => (h.x === 100 && h.y === 0 ? true : h.y !== 0 ? "When it stops, its speed is $0$." : `That is $${h.x}$ seconds. $20$ seconds after $80$ is when?`),
      then: S => { DRW(3)(S) },
      walk: tapWalk("When it stops, the speed is $0$.", "$20$ seconds after $80$."),
      wait: 3400,
    }),
    watch("x13-mark", "The flat line earns one mark, and the line down to $100$ seconds earns the other.", S => { pic(S); DRW(3)(S) }, 5),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a speed-time graph shows the speed at each time.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Up means speeding up, flat means a steady speed, and down means slowing down. It has stopped only at $0$.",
          "Acceleration is the change in speed $\\div$ the time, in $\\text{m/s}^2$. It is the gradient.",
          "Distance is the area under the line. Split it into triangles, rectangles and trapeziums.",
          "Average speed is the total distance $\\div$ the total time.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...NEWG, ...ACCEL, ...AREA, ...UNKNOWN, ...DRAW, ...END]

const PARTS: [string, string][] = [
  ["ng-axes", "A new graph"],
  ["ac-name", "Acceleration"],
  ["ar-steady", "Distance is the area"],
  ["x8-intro", "Finding an unknown"],
  ["x13-intro", "Drawing a speed-time graph"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
