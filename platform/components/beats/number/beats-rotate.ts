/**
 * Rotations (7.1, the fourth lesson of Unit 7), on the coordinate plane with
 * tracing paper held by a pin.
 *
 * The student turns the paper and finds the one point that stays still: the
 * centre. A clock's face shows which way is clockwise. Then they turn one point
 * by its steps from the centre: right turns into down, up turns into right.
 * That is all it takes to draw a whole image without paper. The way teachers do
 * it with real tracing paper comes last: an arrow drawn straight up from the
 * centre shows when the paper has turned far enough.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * w25_12 Q11(b) → (2,−1), (3,−1), (3,−2), (2,−3); s20_21 Q2(b) → (1,1), (1,4),
 * (0,2); w25_11 Q8(b) → (3,−2), (4,−2), (4,−5); w19_21 Q3(b) → (3,0), (4,0),
 * (4,−2), (3,−1); s17_11 Q22(c) → (1, 0).
 *
 * Colours: the shape we start from is blue, its image is pink, the paper in the
 * hand is yellow. A step across is blue and a step up or down is pink, and each
 * keeps its colour when it turns.
 */

import { applyParts } from "../chapter"
import type { Vec } from "../geometry"
import { type Scene, CHALK, PINK, resetBeat } from "./scene"
import { type Beat, inQuestion, look, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { askCoord, dot } from "./coord-kit"
import { type Motion, type MovesSpec, also, beside, drop, field, fits, goBack, goes, hand, landed, later, moves, on, perform, pickShape, playWith, plot, putAway, speak, tapSpots, typing } from "./moves-kit"
import type { MShape } from "./moves"
import { act, degSay } from "./describe"
import { ACW, CW, at, pinDown, stepWords, steps, swing, turn, turnChecks, turned, waySay, whyPoint, wrongTurns } from "./turn-kit"

const F = field(-6, 6, -5, 5), O: Vec = [0, 0]
const degOf = (m: Motion) => (m.k === "turn" ? m.deg : 0)

// ── 1. turning the paper ─────────────────────────────────────────────────

const A1: Vec[] = [[1, 1], [4, 1], [4, 3]], A2: Vec[] = [[-4, 0], [-2, 0], [-2, 3]], C2: Vec = [1, -1], A3: Vec[] = [[2, 1], [4, 1], [4, 3]]
/** The paper turns a quarter turn and back, again and again, until the still point is found. */
const rock = (S: Scene) => perform(S, { n: CW }, 2.4, S2 => later(S2, 0.6, S3 => { if (S3.got.has("moved")) return; goBack(S3, 2.4, S4 => later(S4, 0.6, S5 => { if (!S5.got.has("moved")) rock(S5) })) }))
const clocked = (n = 0): MovesSpec => ({ shapes: [{ id: "a", pts: A3, name: "A" }], tool: { k: "turn", pts: A3, c: O, n, trail: true, want: CW }, pin: { at: O, clock: { r: 1.5 } } })
const wrongWay = (want: number) => (_S: Scene, m: Motion): true | string | null => {
  const d = degOf(m)
  if (d === want || (Math.abs(want) === 180 && Math.abs(d) === 180)) return true
  if (!d) return null
  if (Math.abs(want) === 180) return Math.abs(d) === 90 ? "That is a quarter turn. $180^{\\circ}$ is two of them." : "That is too far. $180^{\\circ}$ is two quarter turns."
  if (d === -want) return want < 0 ? "That is anticlockwise. Go the way the clock's hand goes." : "That is clockwise. Go the other way round."
  return "That is too far. $90^{\\circ}$ is only a quarter turn."
}
const TURN: Beat[] = [
  playWith("r-turn", "This paper is held down by a pin. Drag the paper and turn it.", on(F({ shapes: [{ id: "a", pts: A1, name: "A" }], tool: { k: "turn", pts: A1, c: O, trail: true, at: 1 }, pin: { at: O, wait: 1.4 } })), {
    times: 3, next: { 1: "Turn it some more. Try the other way too." }, says: "The shape goes round the pin. This is called a *rotation*.",
  }),
  tapSpots("r-find", "This time the pin is hidden. One point on the paper doesn't move. Tap it.", S => { on(F({ shapes: [{ id: "a", pts: A2, name: "A" }], tool: { k: "turn", pts: A2, c: C2, open: false, trail: true, at: 0.6 } }))(S); later(S, 1.8, rock) }, {
    spots: [C2], why: () => "That point moves when the paper turns. Find the point that stays still.",
    walk: [{ say: "Watch the three curves. The corners go round one point. Which point is it?" }],
    then: S => { pinDown(S, C2); speak(S, "Yes, the paper turns about this point. It is called the *centre of rotation*.") }, wait: 5200,
  }),
  watch("r-clock", "The hands of a clock go round this way. It is called *clockwise*.", S => {
    on(F({ pin: { at: O, clock: { r: 3.6, to: -360, dur: 5 } } }, { bare: "all" }))(S)
    later(S, 6.8, S2 => { S2.moves!.pin!.clock = { r: 3.6, to: 360, dur: 5, t0: S2.time + 0.6 }; speak(S2, "Going the other way round is called *anticlockwise*.") })
  }, 13.4),
  hand("r-cw", "Turn the paper $90^{\\circ}$ clockwise.", on(F(clocked())), {
    check: wrongWay(CW), then: S => speak(S, "Yes, that is $90^{\\circ}$ clockwise. It is a quarter of a full turn."), wait: 4600,
  }),
  hand("r-acw", "Now turn it $90^{\\circ}$ anticlockwise.", S => { on(F(clocked()))(S); S.moves!.tool!.want = ACW }, {
    check: wrongWay(ACW), then: S => speak(S, "Yes. It is a quarter turn again, but the other way round."), wait: 4400,
  }),
  hand("r-half", "Now turn it $180^{\\circ}$. You can go either way.", S => { on(F(clocked()))(S); S.moves!.tool!.want = 180 }, {
    check: wrongWay(180),
    then: S => {
      const n = S.moves!.tool!.n
      speak(S, "$180^{\\circ}$ is half of a full turn.")
      later(S, 2.6, S2 => { speak(S2, "Go the other way round, and it lands in the same place."); perform(S2, { n: -n }, 3.4, S3 => fits(S3, landed(S3)), 0.6) })
    }, wait: 9600,
  }),
  (() => {
    const T = [180, CW, ACW], ids = ["p", "q", "r"], A: Vec[] = [[2, 1], [4, 1], [4, 4]]
    const show = (S: Scene, k: string) => { const d = T[ids.indexOf(k)]; act(S, turn(O, d), A, undefined, { dur: 1.8, wait: 0.3 }); later(S, 4, S2 => { if (!S2.got.has("moved")) goBack(S2, 0.8, S3 => { if (!S3.got.has("moved")) putAway(S3, "tool") }) }) }
    return pickShape("r-which", "$A$ is turned $90^{\\circ}$ clockwise about the pin. Where does it land? Tap it.", on(F({
      shapes: [{ id: "a", pts: A, name: "A" }, ...T.map((d, i): MShape & { at: number } => ({ id: ids[i], pts: turned(O, d, A), name: ids[i].toUpperCase(), col: CHALK, at: 0.8 + i * 0.35 }))], pin: { at: O },
    })), {
      from: ids, right: "q", show, why: { p: "It takes half a turn to land there. We want a quarter turn.", r: "It lands there when it turns anticlockwise. We want clockwise." },
      then: S => { const M = S.moves!; M.shapes = M.shapes.map(s => (s.id === "q" ? { ...s, col: PINK } : s.id === "a" ? s : { ...s, op: 0.4 })); act(S, turn(O, CW), A, S2 => { fits(S2, landed(S2)); speak(S2, "It lands there after a quarter turn clockwise.") }, { wait: 0.5, dur: 2.2 }) }, wait: 6400,
    })
  })(),
  watch("r-same", "Each corner goes round the centre in part of a circle.", S => {
    const p = A1[2], q = goes(turn(O, CW), p)
    on(F({ shapes: [{ id: "a", pts: A1, name: "A" }, { id: "b", pts: turned(O, CW, A1), col: PINK, name: "B", at: 3.2 }], arcs: A1.map((c0, i) => ({ id: `v${i}`, c: O, from: c0, deg: CW, at: 1 + i * 0.4, dur: 2 })), pin: { at: O } }))(S)
    later(S, 5.4, S2 => { drop(S2, "v0", "v1"); also(S2, { arrows: [{ id: "s0", a: O, b: p, plain: true, col: CHALK, at: 0.3 }, { id: "s1", a: O, b: q, plain: true, col: CHALK, at: 1.3 }] }); speak(S2, "So a corner and its image are the same distance from the centre.") })
  }, 10.4),
  // the pin is dragged: the paper turns about it every time it is let go
  ((): Beat => {
    const A: Vec[] = [[-3, 1], [-1, 1], [-1, 4]], spots: Vec[] = [[1, 0], [-1, -1], [0, 1]]
    let n = 0
    return {
      id: "r-pin", say: "Now drag the pin somewhere else. The paper will turn $90^{\\circ}$ clockwise about it.", free: true, minPlay: 5,
      enter: S => {
        n = 0
        on(F({ shapes: [{ id: "a", pts: A, name: "A" }], tool: { k: "turn", pts: A, c: [0, 0], open: false, trail: true }, pin: { at: [0, 0], drag: true, want: spots[0] } }))(S)
        S.moves!.pin!.onDrop = (S2, _p, done) => {
          if (!done) return
          n++
          S2.moves!.pin!.want = null
          perform(S2, { n: CW }, 2, S3 => {
            S3.moves!.pin!.want = spots[n % 3]
            if (n === 1) speak(S3, "Try the pin in another place. Does the shape land in the same place?")
            else if (n >= 2) { S3.got.add("moved"); speak(S3, "A different centre puts it in a different place. So the centre matters."); S3.got.add("fits") }
          }, 0.35)
        }
        look(S)
      },
      done: S => S.got.has("fits"),
    }
  })(),
]

// ── 2. turning one point ─────────────────────────────────────────────────

/** A point P and the pin, on the plane. */
const point = (p: Vec, c: Vec = O, m: MovesSpec = {}) => F({ ...m, pin: { at: c } }, { pts: [dot("p", p[0], p[1], { tex: "P", side: p[0] >= c[0] ? "ne" : "nw", at: 0.4 })] })
/** Tap where P goes: a wrong place is named; when it is right the way to P turns on the paper. */
const turnPoint = (id: string, text: string, p: Vec, deg: number, says: string, o: { c?: Vec; wait?: number; more?: string } = {}): Beat => {
  const c = o.c ?? O, q = goes(turn(c, deg), p), w = stepWords(c, p), t = stepWords(c, p, deg)
  return tapSpots(id, text, on(point(p, c)), {
    spots: [q], dot: PINK, why: whyPoint(c, p, deg),
    walk: [
      { say: `Start at the pin and count to $P$. It is ${w.join(" and ")}.`, show: S => also(S, { arrows: steps("w", c, p) }) },
      { say: `Now turn that ${degSay(deg)}. ${w[0]} turns into ${t[0]}.`, show: S => also(S, { arrows: steps("wt", c, p, { deg, only: p[0] !== c[0] ? "x" : "y" }) }) },
    ],
    then: S => { drop(S, "w*"); also(S, { arrows: steps("o", c, p) }); swing(S, c, p, deg, S2 => { speak(S2, says); if (o.more) later(S2, 3.4, S3 => speak(S3, o.more!)) }, 1.9) }, rest: 0.1, wait: o.wait ?? 8200,
  })
}
const P4: Vec = [2, 3]
const POINT: Beat[] = [
  turnPoint("p-up", "Now let's turn just one point. Turn $P$ $90^{\\circ}$ clockwise. Tap where it goes.", [0, 3], CW, "$3$ up has turned into $3$ right."),
  turnPoint("p-right", "Turn this one $90^{\\circ}$ clockwise too. Tap where it goes.", [4, 0], CW, "$4$ right has turned into $4$ down."),
  hand("p-both", "Here $P$ is $4$ right and $1$ up from the pin. Turn the paper $90^{\\circ}$ clockwise.", on(F({ arrows: steps("o", O, [4, 1], { at: 0.6 }), tool: { k: "turn", pts: [O, [4, 0], [4, 1]], c: O, way: true, want: CW, at: 2.8 }, pin: { at: O } }, { pts: [dot("p", 4, 1, { tex: "P", side: "ne", at: 0.4 })] })), {
    check: wrongWay(CW), then: S => { speak(S, "$4$ right turned into $4$ down."); later(S, 2.8, S2 => speak(S2, "And $1$ up turned into $1$ right.")) }, wait: 6600,
  }),
  pickBeat("p-r", "Now without the paper. We turn $P$ $90^{\\circ}$ clockwise. What does $2$ right turn into?", beside(point(P4, O, { arrows: steps("o", O, P4, { at: 0.8 }) })), {
    options: ["$2$ up", "$2$ left", "$2$ down"], answer: 2, notes: { 0: "That is anticlockwise. A clock's hand points right at $3$. Where does it go next?", 1: "That is half a turn. We want a quarter turn." },
    then: S => also(S, { arrows: steps("t", O, P4, { deg: CW, only: "x" }) }), rightNote: "Yes. Right turns into down.", after: 3200,
  }),
  pickBeat("p-u", "And what does $3$ up turn into?", beside(point(P4, O, { arrows: [...steps("o", O, P4), ...steps("t", O, P4, { deg: CW, only: "x" })] })), {
    options: ["$3$ right", "$3$ left", "$3$ down"], answer: 0, notes: { 1: "That is anticlockwise. A clock's hand points up at $12$. Where does it go next?", 2: "That is half a turn. We want a quarter turn." },
    then: S => { also(S, { arrows: steps("t", O, P4, { deg: CW, only: "y" }) }); later(S, 1.1, S2 => { const q = goes(turn(O, CW), P4); also(S2, { shapes: [{ id: "im", pts: [q], open: true, dots: true, col: PINK, dur: 0.01 }] }) }) }, rightNote: "Yes. So $P$ lands $2$ down and $3$ right from the pin.", after: 4800,
  }),
  turnPoint("p-own", "Do this one on your own. Turn $P$ $90^{\\circ}$ clockwise. Tap where it goes.", [4, 2], CW, "$4$ right turned into $4$ down, and $2$ up turned into $2$ right."),
  turnPoint("p-acw", "This time turn $P$ $90^{\\circ}$ anticlockwise. Tap where it goes.", [3, 1], ACW, "Going this way, right turns into up, and up turns into left."),
  turnPoint("p-cen", "Now the pin is at $(1, 1)$. Turn $P$ $90^{\\circ}$ clockwise about the pin.", [4, 3], CW, "We count from the pin, not from the origin. $3$ right and $2$ up turned into $3$ down and $2$ right.", { c: [1, 1] }),
  turnPoint("p-half", "Turn this one $180^{\\circ}$ about the pin. Tap where $P$ goes.", [4, 2], 180, "$3$ right turned into $3$ left, and $2$ up turned into $2$ down.", { c: [1, 0], more: "So after $180^{\\circ}$, $P$ is straight across on the other side of the pin.", wait: 11600 }),
]

// ── 3. turning a shape ───────────────────────────────────────────────────

/** Drawing an image, a corner at a time: each right corner shows its steps, before and after. */
const eachCorner = (A: Vec[], c: Vec, deg: number, say: (S: Scene, i: number) => void) => (S: Scene, i: number) => { drop(S, "o*", "v*"); also(S, { arrows: [...steps(`o${i}`, c, A[i]), ...steps(`v${i}`, c, A[i], { deg, at: 1.4 })] }); say(S, i) }
const ownWalk = (A: Vec[], c: Vec, deg: number, i = 0) => { const w = stepWords(c, A[i]), t = stepWords(c, A[i], deg); return [
  { say: `Start at the centre and count to this corner. It is ${w.join(" and ")}.`, show: (S: Scene) => { if (!S.moves!.pin) pinDown(S, c); also(S, { arrows: steps("w", c, A[i]) }) } },
  { say: `Now turn that ${degSay(deg)}. ${w[0]} turns into ${t[0]}.`, show: (S: Scene) => also(S, { arrows: steps("wt", c, A[i], { deg, only: A[i][0] !== c[0] ? "x" : "y" }) }) },
] }
const T1: Vec[] = [[1, 1], [4, 1], [4, 3]], T2: Vec[] = [[-1, -1], [3, -1], [3, 1]], D2: Vec = [-1, -1], T3: Vec[] = [[2, 1], [5, 1], [5, 3]], D3: Vec = [1, 0], T4: Vec[] = [[1, 2], [4, 2], [1, 4]], D4: Vec = [0, 1]
const SHAPE: Beat[] = [
  plot("s-one", "Now a whole shape. Turn it $90^{\\circ}$ clockwise. Tap where the corner with the ring goes.", on(F({ shapes: [{ id: "a", pts: T1, name: "A" }], pin: { at: O } })), {
    from: T1, to: turned(O, CW, T1), name: "B", guide: true, other: "Count from the pin to the ring. Then turn each step clockwise.", slips: wrongTurns(O, CW),
    each: eachCorner(T1, O, CW, (S, i) => { if (i < 2) speak(S, i ? "Now tap where the last corner goes." : `Yes. ${waySay(O, T1[0])} turned into ${waySay(O, T1[0], CW)}. Now tap where the next corner goes.`) }),
    then: turnChecks(T1, O, CW, "It lands on your drawing. So every corner is right."), wait: 7000,
  }),
  plot("s-on", "Here one corner is at the pin. Turn $A$ $90^{\\circ}$ clockwise. Where does that corner go?", on(F({ shapes: [{ id: "a", pts: T2, name: "A" }], pin: { at: D2 } })), {
    from: T2, to: turned(D2, CW, T2), name: "B", guide: true, other: "Count from the pin to the ring. Then turn each step clockwise.", slips: wrongTurns(D2, CW),
    each: eachCorner(T2, D2, CW, (S, i) => { if (i < 2) speak(S, i ? "Now tap where the last corner goes." : "The centre doesn't move, so that corner stays where it is. Now the next one.") }),
    then: turnChecks(T2, D2, CW, "It lands on your drawing. Only the corner at the centre stayed."), wait: 7000,
  }),
  plot("s-own", "Now turn this one $90^{\\circ}$ anticlockwise about the pin. Tap where its three corners go.", on(F({ shapes: [{ id: "a", pts: T3, name: "A" }], pin: { at: D3 } })), {
    from: T3, to: turned(D3, ACW, T3), name: "B", other: "Count from the pin to a corner. Then turn each step anticlockwise.", slips: wrongTurns(D3, ACW), walk: ownWalk(T3, D3, ACW),
    then: turnChecks(T3, D3, ACW, "It lands on your drawing."), wait: 6400,
  }),
  plot("s-half", "Turn this one $180^{\\circ}$ about the pin. Tap where its three corners go.", on(F({ shapes: [{ id: "a", pts: T4, name: "A" }], pin: { at: D4 } })), {
    from: T4, to: turned(D4, 180, T4), name: "B", other: "Count from the pin to a corner. Then go the same way in the opposite direction.", slips: wrongTurns(D4, 180), walk: ownWalk(T4, D4, 180),
    then: turnChecks(T4, D4, 180, "It lands on your drawing, upside down."), wait: 6400,
  }),
]

// ── 4. with tracing paper in the exam ────────────────────────────────────

const A5: Vec[] = [[-4, 1], [-1, 1], [-1, 3]], C5: Vec = [1, 0], X5 = { pts: [dot("c", 1, 0, { tex: "(1, 0)", side: "nw", at: 0.6 })] }
const paper = (o: Partial<NonNullable<MovesSpec["tool"]>> = {}, pin = true): MovesSpec => ({ shapes: [{ id: "a", pts: A5, name: "A" }], tool: { k: "turn", pts: A5, c: C5, n: 0, open: false, trace: true, hand: 0, ...o }, pin: pin ? { at: C5, kind: "pencil" } : undefined })
const PAPER: Beat[] = [
  watch("e-trace", "In the exam you can use tracing paper for this. First we trace the shape.", S => {
    on(F({ shapes: [{ id: "a", pts: A5, name: "A" }] }, X5))(S)
    later(S, 1.6, S2 => moves(S2, paper({ hand: 5.4, at: 0.2 }, false)))
    later(S, 6.4, S2 => speak(S2, "Then we draw an arrow straight up from the centre."))
  }, 10.2),
  hand("e-turn", "Now your pencil holds the paper at the centre. Turn it until the arrow points right.", on(F(paper({ open: true, want: CW }), X5)), {
    check: (_S, m) => { const d = ((degOf(m) % 360) + 360) % 360; return d === 270 ? true : d === 90 ? "Now the arrow points left. Turn the paper the other way." : d === 180 ? "Now the arrow points down. Keep going until it points right." : null },
    then: S => speak(S, "The arrow pointed up, and now it points right. So the paper turned $90^{\\circ}$ clockwise."), wait: 5600,
  }),
  pickBeat("e-which", "For $90^{\\circ}$ anticlockwise, which way should the arrow point at the end?", beside(F(paper(), X5)), {
    options: ["Right", "Left", "Down"], answer: 1, notes: { 0: "It points right after $90^{\\circ}$ clockwise.", 2: "It points down after $180^{\\circ}$." },
    then: S => perform(S, { n: ACW }, 2.2, S2 => fits(S2, landed(S2)), 0.4), rightNote: "Yes. The arrow goes from up to left.", after: 5200,
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

const quiet = (s: MShape & { at?: number }): MShape & { at?: number } => ({ ...s, col: CHALK, op: 0.55 })
const G1 = field(-5, 5, -5, 5), G2 = field(-2, 9, -3, 6), G3 = field(-5, 7, -6, 6), G4 = field(-6, 8, -5, 6), G5 = field(-5, 7, -2, 6)
const E1: Vec[] = [[1, 2], [1, 3], [2, 3], [3, 2]], E1S: MovesSpec["shapes"] = [{ id: "a", pts: E1, name: "A" }, quiet({ id: "b", pts: [[-4, -2], [-4, -1], [-3, -1], [-2, -2]], name: "B", at: 0.6 })]
const E2: Vec[] = [[1, 1], [2, 2], [4, 1]], K2: Vec = [1, 1], E2S: MovesSpec["shapes"] = [{ id: "a", pts: E2, name: "A" }, quiet({ id: "b", pts: [[1, -1], [4, -1], [2, -2]], name: "B", at: 0.6 })]
const E3: Vec[] = [[-4, 2], [-3, 2], [-4, 5]], E3S: MovesSpec["shapes"] = [{ id: "a", pts: E3, name: "A" }, quiet({ id: "b", pts: [[5, 2], [6, 2], [6, 5]], name: "B", at: 0.6 })]
const E4: Vec[] = [[1, 2], [1, 3], [3, 3], [2, 2]], K4: Vec = [1, 0], E4S: MovesSpec["shapes"] = [{ id: "a", pts: E4, name: "A" }, quiet({ id: "b", pts: [[-5, 3], [-5, 5], [-1, 5], [-3, 3]], name: "B", at: 0.6 })]
const E5: Vec[] = [[2, 3], [5, 4]], K5: Vec = [1, 4], E5S: MovesSpec["shapes"] = [{ id: "a", pts: E5, open: true, dots: true, corners: ["A", "B"] }]
/** The first step of a question that is done together: find the centre. */
const centre = (id: string, text: string, board: (m: MovesSpec) => (S: Scene) => void, shapes: MovesSpec["shapes"], c: Vec, says: string): Beat =>
  tapSpots(id, text, on(board({ shapes })), { spots: [c], why: (_S, p) => `That is $${at(p)}$. We want $${at(c)}$.`, then: S => { pinDown(S, c); speak(S, says) }, wait: 3000 })

const EXAM: Beat[] = [
  // w25_12 Q11(b)
  ...inQuestion("11 Shape $A$ and shape $B$ are drawn on the grid.\n(b) Draw the image of shape $A$ after a rotation of $90^{\\circ}$ clockwise about the origin.", [
    qIntro("x1-intro", on(G1({ shapes: E1S })), { say: "Here is a question from a past paper. We'll do it together.", after: 7 }),
    tapSpots("x1-c", "First, where is the centre? Tap it.", on(G1({ shapes: E1S })), { spots: [O], why: (_S, p) => `That is $${at(p)}$. The question says the origin. Where do the two axes cross?`, then: S => { pinDown(S, O); speak(S, "Yes. The origin is the point $(0, 0)$.") }, wait: 3000 }),
    plot("x1-b", "Now tap where the corner with the ring goes.", on(G1({ shapes: E1S, pin: { at: O } })), {
      from: E1, to: turned(O, CW, E1), guide: true, other: "Count from the origin to the ring. Then turn each step clockwise.", slips: wrongTurns(O, CW),
      each: eachCorner(E1, O, CW, (S, i) => { if (i < 3) speak(S, i === 2 ? "Now tap where the last corner goes." : i ? "Yes. Now tap where the next corner goes." : `Yes. ${waySay(O, E1[0])} turned into ${waySay(O, E1[0], CW)}. Now tap where the next corner goes.`) }),
      then: turnChecks(E1, O, CW, "It lands on your drawing. You can check like this in the exam too.", "pencil"), wait: 7000,
    }),
  ], { short: "(b) Draw the image of shape $A$ after a rotation of $90^{\\circ}$ clockwise about the origin." }),
  // s20_21 Q2(b)
  ...inQuestion("2 (b) Triangle $A$ is mapped onto triangle $C$ by a rotation $90^{\\circ}$ anticlockwise about $(1, 1)$.\nDraw triangle $C$.", [
    qIntro("x2-intro", on(G2({ shapes: E2S })), { say: "We'll do this one together too.", after: 6 }),
    centre("x2-c", "First, tap the centre of the rotation.", G2, E2S, K2, "Yes. It is at one of the corners of $A$ this time."),
    plot("x2-b", "Now tap where the corner with the ring goes.", on(G2({ shapes: E2S, pin: { at: K2 } })), {
      from: E2, to: turned(K2, ACW, E2), name: "C", guide: true, other: "Count from the centre to the ring. Then turn each step anticlockwise.", slips: wrongTurns(K2, ACW),
      each: eachCorner(E2, K2, ACW, (S, i) => { if (i < 2) speak(S, i ? `Yes. ${waySay(K2, E2[1])} turned into ${waySay(K2, E2[1], ACW)}. Now tap where the last corner goes.` : "It is the centre, so it stays where it is. Now tap where the next corner goes.") }),
      then: turnChecks(E2, K2, ACW, "It lands on your drawing, so triangle $C$ is right.", "pencil"), wait: 7000,
    }),
  ]),
  // w25_11 Q8(b)
  ...inQuestion("8 The diagram shows triangle $A$ and triangle $B$.\n(b) Draw the image of triangle $A$ after a rotation of $180^{\\circ}$ about centre $(0, 0)$.", [
    qIntro("x3-intro", on(G3({ shapes: E3S })), { say: "Now do this one on your own.", after: 6 }),
    ...tracked("drawing a rotation of $180^{\\circ}$", [plot("x3-b", "Tap where the three corners of the image go.", on(G3({ shapes: E3S })), {
      from: E3, to: turned(O, 180, E3), other: "Count from the centre to a corner. Then go the same number of squares the opposite way.", slips: wrongTurns(O, 180), walk: ownWalk(E3, O, 180, 1),
      then: turnChecks(E3, O, 180, "It lands on your drawing.", "pencil"), wait: 6000,
    })]),
  ], { short: "(b) Draw the image of triangle $A$ after a rotation of $180^{\\circ}$ about centre $(0, 0)$." }),
  // w19_21 Q3(b)
  ...inQuestion("3 Shape $A$ and shape $B$ are drawn on the grid.\n(b) Shape $A$ is mapped onto shape $C$ by a rotation of $90^{\\circ}$ clockwise, centre $(1, 0)$.\nDraw and label shape $C$ on the grid.", [
    qIntro("x4-intro", on(G4({ shapes: E4S })), { say: "Do this one on your own too.", after: 7 }),
    ...tracked("drawing a rotation of $90^{\\circ}$", [plot("x4-b", "Tap where the four corners of $C$ go.", on(G4({ shapes: E4S })), {
      from: E4, to: turned(K4, CW, E4), name: "C", other: "Count from the centre to a corner. Then turn each step clockwise.", slips: wrongTurns(K4, CW), walk: ownWalk(E4, K4, CW, 3),
      then: turnChecks(E4, K4, CW, "It lands on your drawing.", "pencil"), wait: 6000,
    })]),
  ], { short: "(b) Shape $A$ is mapped onto shape $C$ by a rotation of $90^{\\circ}$ clockwise, centre $(1, 0)$.\nDraw and label shape $C$ on the grid." }),
  // s17_11 Q22(c)
  ...inQuestion("22 The diagram shows a line segment $AB$ joining $A$ $(2, 3)$ and $B$ $(5, 4)$.\n(c) $AB$ is mapped on to $FG$ by a rotation of $90^{\\circ}$ clockwise with centre $(1, 4)$.\nFind the coordinates of $G$.", [
    qIntro("x5-intro", on(G5({ shapes: E5S })), { say: "Last one. Do it on your own.", after: 8 }),
    ...tracked("finding where a point goes in a rotation", [askCoord("x5-c", "Where is $G$?", typing(G5({ shapes: E5S })), {
      x: 1, y: 0, slip: (x, y) => (x === 0 && y === 3 ? "That is $F$, the image of $A$. $G$ is the image of $B$." : x === 1 && y === 8 ? "That is anticlockwise. Clockwise is the way a clock's hands go." : x === 4 && y === -5 ? "You turned it about the origin. The centre is $(1, 4)$." : x === -3 && y === 4 ? "That is half a full turn. $90^{\\circ}$ is only a quarter turn." : undefined),
      walk: [{ say: "$G$ is the image of $B$. How do you get from the centre $(1, 4)$ to $B$?", show: S => { pinDown(S, K5); also(S, { arrows: steps("w", K5, E5[1]) }) } }, { say: "It is $4$ right. Now turn that $90^{\\circ}$ clockwise." }],
      then: S => { drop(S, "w*"); if (!S.moves!.pin) pinDown(S, K5); act(S, turn(K5, CW), E5, S2 => { S2.graph!.pts.push({ ...dot("g", 1, 0, { tex: "G", side: "se", col: PINK }), t0: S2.time }); speak(S2, "Yes. $4$ right turned into $4$ down, so $G$ is at $(1, 0)$.") }, { wait: 0.8, dur: 2 }) }, wait: 7400,
    })]),
  ], { short: "(c) $AB$ is mapped on to $FG$ by a rotation of $90^{\\circ}$ clockwise with centre $(1, 4)$.\nFind the coordinates of $G$." }),
]

// ── the check ────────────────────────────────────────────────────────────

const drawIt = (id: string, text: string, A: Vec[], c: Vec, deg: number): Beat => plot(id, text, on(F({ shapes: [{ id: "a", pts: A, name: "A" }] })), {
  from: A, to: turned(c, deg, A), name: "B", other: Math.abs(deg) === 180 ? "Count from the centre to a corner. Then go the same number of squares the opposite way." : `Count from the centre to a corner. Then turn each step ${deg < 0 ? "clockwise" : "anticlockwise"}.`,
  slips: wrongTurns(c, deg), walk: ownWalk(A, c, deg), then: turnChecks(A, c, deg, "It lands on your drawing."), wait: 5600,
})
const pointAt = (id: string, text: string, p: Vec, deg: number): Beat => {
  const q = goes(turn(O, deg), p), sl = wrongTurns(O, deg).map(w => ({ q: goes(w.m, p), say: w.say })), side = (z: Vec) => (z[0] >= 0 ? "e" : "w") as "e" | "w"
  return askCoord(id, text, typing(F({}, { pts: [dot("p", p[0], p[1], { tex: at(p), side: side(p), at: 0.3 })] })), {
    x: q[0], y: q[1], slip: (x, y) => sl.find(s => s.q[0] === x && s.q[1] === y)?.say,
    walk: [{ say: `From the centre it is ${waySay(O, p)}.`, show: S => { pinDown(S, O); also(S, { arrows: steps("w", O, p) }) } }, { say: `Now turn that ${degSay(deg)}. ${stepWords(O, p)[0]} turns into ${stepWords(O, p, deg)[0]}.`, show: S => also(S, { arrows: steps("wt", O, p, { deg, only: "x" }) }) }],
    then: S => { drop(S, "w*"); also(S, { arrows: steps("o", O, p) }); swing(S, O, p, deg, S2 => { S2.graph!.pts.push({ ...dot("q", q[0], q[1], { tex: at(q), side: side(q), col: PINK }), t0: S2.time }); speak(S2, `Yes. It lands at $${at(q)}$.`) }, 1.9) }, wait: 7600,
  })
}
const CHECK = checkUp("c", [
  pictured("drawing a rotation of $90^{\\circ}$", ["Triangle $A$ is rotated $90^{\\circ}$ clockwise about $(-1, 1)$.", drawIt("c1", "Tap the three corners of the image.", [[0, 2], [3, 2], [3, 4]], [-1, 1], CW)],
    ["Triangle $A$ is rotated $90^{\\circ}$ anticlockwise about $(1, -1)$.", drawIt("c1-like", "One more. Tap the three corners of the image.", [[2, 0], [2, 3], [4, 0]], [1, -1], ACW)]),
  pictured("drawing a rotation of $180^{\\circ}$", ["Triangle $A$ is rotated $180^{\\circ}$ about $(1, 0)$.", drawIt("c2", "Tap the three corners of the image.", [[2, 1], [5, 1], [2, 3]], [1, 0], 180)],
    ["Triangle $A$ is rotated $180^{\\circ}$ about $(-1, 1)$.", drawIt("c2-like", "One more. Tap the three corners of the image.", [[0, 2], [3, 2], [3, 4]], [-1, 1], 180)]),
  pictured("finding where a point goes in a rotation", ["The point $(4, 1)$ is rotated $90^{\\circ}$ anticlockwise about the origin.", pointAt("c3", "Find the coordinates of its image.", [4, 1], ACW)],
    ["The point $(-2, 3)$ is rotated $90^{\\circ}$ clockwise about the origin.", pointAt("c3-like", "One more. Find the coordinates of its image.", [-2, 3], CW)]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a rotation turns a shape about one point, called the centre.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Clockwise is the way a clock's hands go.",
          "$90^{\\circ}$ is a quarter of a full turn, and $180^{\\circ}$ is half of it.",
          "Count from the centre to a corner, then turn each step.",
          "Clockwise, right turns into down and up turns into right.",
          "With tracing paper, an arrow drawn straight up shows how far you have turned.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...TURN, ...POINT, ...SHAPE, ...PAPER, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["r-turn", "Turning the paper"],
  ["p-up", "Turning one point"],
  ["s-one", "Turning a shape"],
  ["e-trace", "With tracing paper"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
