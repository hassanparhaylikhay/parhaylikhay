/**
 * Quadratic equations, by hand: pairs of numbers that multiply to make 0; a
 * point slid along a curve until its height is what the equation says; a
 * number that makes both sides the same, and then the other one that does; a
 * strip cut in half and carried round a square. What is said follows what the
 * student does.
 */

import { type ELine, type ENode, atom, eqSlow, frac, lines, op, row } from "../equation"
import { type Vec } from "../geometry"
import { type FMove, fig } from "./fig"
import { type GraphSpec, curveLines, graph } from "./graph"
import { type Scene, type Verdict, BLUE, CHALK, GREEN, PINK, YELLOW, boxVal, later, resetBeat, startInput } from "./scene"
import { type Beat, type Walk, ask, askBoxes, ghost, look, multiBox, pickBeat, room, roomCol, stack } from "./kit"
import { speak } from "./openboard"
import { held, near, numTex } from "./openmath"

const CLEAR = "rgba(0,0,0,0)"
const T = (v: number) => numTex(v)

// ── two answers, one from each bracket ───────────────────────────────────

/**
 * x = [ ] or x = [ ], in either order. `from` is each bracket as it is
 * written (x - 6), so a wrong answer is asked what makes its bracket 0.
 */
export function askRoots(id: string, text: string, board0: (S: Scene) => void, o: { u?: string; roots: [number, number]; from: [string, string]; above: () => ENode; walk: Walk }): Beat {
  const u = o.u ?? "x", [r0, r1] = o.roots, why = (k: number) => `What makes $${o.from[k]}$ equal to $0$?`
  return askBoxes(id, text, board0, {
    n: 2, shape: undefined, typed: o.roots.map(r => T(r).replace("-", "−")).join("\n"), answer: r0, boxNeg: [true, true], boxDec: o.roots.every(Number.isInteger) ? undefined : [true, true],
    check: (_S, [a, b]): Verdict => {
      if ((near(a, r0) && near(b, r1)) || (near(a, r1) && near(b, r0))) return { v: "right" }
      if (near(a, b)) return { v: "wrong", say: "Both answers are the same. Each bracket gives its own.", ok: o.roots.some(r => near(a, r)) ? [0] : undefined }
      if ((near(a, -r0) && near(b, -r1)) || (near(a, -r1) && near(b, -r0))) return { v: "wrong", say: `Both signs are the wrong way round. ${why(0)}` }
      const k = [0, 1].find(k => near(a, o.roots[k]) || near(b, o.roots[k]))
      if (k !== undefined) return { v: "wrong", say: `$${u} = ${T(o.roots[k])}$ is right. ${why(1 - k)}`, ok: [near(a, o.roots[k]) ? 0 : 1] }
      return { v: "wrong", say: `Put each bracket equal to $0$. ${why(0)}` }
    },
    form: S => stack("rw", o.above(), row([atom("rx1", u, { col: BLUE }), op("re1", "="), multiBox(S, 0), op("ror", "\\text{or}"), atom("rx2", u, { col: BLUE }), op("re2", "="), multiBox(S, 1)])),
    walk: o.walk,
  })
}

/** One answer of the formula to 2 decimal places, worked out on the calculator. The usual slips are named: only the root divided, half of 2a, the sign of b, the other answer, cut off instead of rounded. */
export function formulaAsk(id: string, text: string, board0: (S: Scene) => void, o: { a: number; b: number; c: number; sign: 1 | -1; form: (S: Scene, box: ENode) => ENode; walk: Walk }): Beat {
  const D = o.b * o.b - 4 * o.a * o.c, r = Math.sqrt(D), root = (-o.b + o.sign * r) / (2 * o.a), r2 = Number(root.toFixed(2)), pm = o.sign > 0 ? "+" : "-"
  const slips = [
    ...(o.a !== 1 ? [{ w: (-o.b + o.sign * r) / 2, say: `The bottom is $${2 * o.a}$, not $2$.` }] : []),
    { w: -o.b + (o.sign * r) / (2 * o.a), say: `The $${2 * o.a}$ divides the whole top. Put the top in brackets.` },
    { w: (o.b + o.sign * r) / (2 * o.a), say: `The top starts with $${-o.b}$.` },
    { w: (-o.b - o.sign * r) / (2 * o.a), say: `That's the other answer. This one has $${pm}$ before the root.` },
  ]
  return ask(id, text, board0, {
    answer: r2, dec: true, neg: true, calc: true, sq: true, dp: 2, max: 22,
    typed: `(${o.b > 0 ? "−" : ""}${Math.abs(o.b)}${o.sign > 0 ? "+" : "−"}√${D})÷${2 * o.a}`,
    form: o.form, walk: o.walk,
    check: (S, v): Verdict => {
      const raw = S.input?.value ?? "", sumTyped = /[×÷+−√(]/.test(raw.replace(/^−/, "")), dps = (raw.split(".")[1] ?? "").length
      if (sumTyped ? Math.abs(v - root) < 1e-6 : Math.abs(v - r2) < 1e-9) return { v: "right" }
      if (!sumTyped && Math.abs(v - root) < 0.0051 && dps > 2) return { v: "notyet", say: "Now round it to $2$ decimal places." }
      if (!sumTyped && Math.abs(v - root) < 0.0101 && dps === 2) return { v: "wrong", say: "Look at the third decimal place before you round." }
      return { v: "wrong", say: slips.find(s => Math.abs(v - s.w) < 0.006)?.say ?? "Put the whole top in brackets, then divide." }
    },
  })
}

// ── two numbers that make 0 ──────────────────────────────────────────────

/** [ ] × [ ] = 0: the student types a pair, then a different one. Then a question about them, with their own pairs still up. */
export function zeroBeats(o: { ids: [string, string]; make: string; again: string; end: string; can: string }): Beat[] {
  let found: [number, number][] = []
  const wide = (i: string, v: number) => atom(i, `\\hspace{1.3em}\\mathclap{${held(T(v))}}\\hspace{1.3em}`, { col: near(v, 0) ? GREEN : BLUE })
  const start = (S: Scene) => startInput(S, {
    kind: "multi", shape: "split", boxes: ["", ""], answer: 0, typed: found.length ? "0\n3" : "7\n0", boxNeg: [true, true], boxDec: [true, true],
    check: (_S2, inp) => {
      const [a, b] = inp.boxes.map(boxVal)
      if (!Number.isFinite(a + b)) return { v: "notyet", say: "Type a number in each box." }
      if (!near(a * b, 0)) return { v: "wrong", say: `$${T(a)} \\times ${held(T(b))}$ is $${T(a * b)}$, not $0$.` }
      return found.some(f => near(f[0], a) && near(f[1], b)) ? { v: "notyet", say: "You have that pair already. Find a different one." } : { v: "right" }
    },
    onRight: S2 => {
      const [a, b] = S2.input!.boxes.map(boxVal)
      found = [...found, [a, b]]
      if (found.length > 1) { speak(S2, o.end); return }
      speak(S2, o.again)
      later(S2, 1.3, S3 => { eqSlow(S3.eq, 0.6, 0.1, true); start(S3); look(S3, ["eq", "keypad"]) })
    },
  })
  /** The pairs, one to a line; the line being typed; and room for the second from the start. */
  const board = (S: Scene, pairs: [number, number][]) => {
    const typing = S.input ? pairs.length - (S.input.state === "right" ? 1 : 0) : 2
    return lines([0, 1].map((i): ELine => {
      const eq = op(`ze${i}`, i > typing ? "\\phantom{=}" : "="), r = atom(`zr${i}`, i > typing ? "\\phantom{0}" : "0")
      if (i > typing) return { l: ghost("0 \\times 0", `zg${i}`), eq, r }
      if (i === typing) return { l: row([multiBox(S, 0), op(`zt${i}`, "\\times"), multiBox(S, 1)]), eq, r }
      return { l: row([wide(`za${i}`, pairs[i][0]), op(`zt${i}`, "\\times"), wide(`zb${i}`, pairs[i][1])]), eq, r }
    }), 0, 0)
  }
  return [{
    id: o.ids[0], say: o.make,
    enter: S => {
      resetBeat(S)
      room(S, true, 3.4, 3, true)
      found = []
      start(S)
      S.eqFn = S2 => board(S2, found)
      look(S, ["eq", "keypad"])
    },
    done: () => found.length > 1,
    advanceAfter: 4200,
    walk: [
      { say: "Choose any number you like for the first box.", show: S => { S.eqLit = ["b0"] } },
      { say: "What can you multiply it by to get $0$?", show: S => { S.eqLit = ["b1"] } },
    ],
  }, pickBeat(o.ids[1], o.can, S => {
    resetBeat(S)
    room(S, false, 0)
    const own: [number, number][] = found.length > 1 ? found : [[7, 0], [0, 3]]
    S.eqFn = S2 => board(S2, own)
  }, { options: ["Yes", "No"], answer: 1, notes: { 0: "Try some. $3 \\times 5$ is $15$, and $-2 \\times 4$ is $-8$." }, rightNote: "Right. One of them has to be $0$.", after: 4200 })]
}

// ── along a curve ────────────────────────────────────────────────────────

export interface Slide {
  /** y = (x − p)(x − q) */
  p: number; q: number
  /** the height to slide to, and where the point starts */
  to: number; from: number
  view: [number, number, number, number]
  /** said at the first place found, and at the last */
  first: (x: number) => string
  end: (x: number) => string
}
/** A point on the curve, dragged by whole numbers of x; the sum it stands for is worked out as it goes. Every place at the height asked for has to be found. */
export function slideBeat(id: string, text: string, o: Slide): Beat {
  const [x0, x1, y0, y1] = o.view, f = (x: number) => (x - o.p) * (x - o.q)
  const xs = Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i).filter(x => f(x) <= y1 && f(x) >= y0), goals = xs.filter(x => near(f(x), o.to))
  let at = o.from, got: number[] = [], touched = 0
  const over = () => got.length === goals.length
  const snap = (x: number, y: number): Vec => { const X = xs.reduce((a, b) => { const d = (v: number) => ((x - v) / (x1 - x0)) ** 2 + ((y - f(v)) / (y1 - y0)) ** 2; return d(b) < d(a) ? b : a }); return [X, f(X)] }
  /** its name stands inside the curve, or under its lowest part */
  const side = (x: number): "s" | "ne" | "nw" => (f(x) < 0 ? "s" : x < (o.p + o.q) / 2 ? "ne" : "nw")
  const spec = (): GraphSpec => ({
    x0, x1, y0, y1, xs: 1, ys: 2, xName: "x", yName: "y", mid: true,
    // (no number at the top: the curve leaves the graph there)
    yTicks: Array.from({ length: (y1 - y0) / 2 }, (_, i) => y0 + 2 * i).filter(v => v).map(v => ({ v, tex: T(v) })),
    lines: [
      ...(o.to ? [{ id: "to", pts: [[0, o.to], [x1, o.to]] as Vec[], col: PINK, dash: true, at: 1.4, dur: 0.9 }] : []),
      ...curveLines("cv", f, { x0, x1, y0, y1, col: BLUE, at: 0.2, dur: 1.6 }),
    ],
    pts: [
      ...got.map(x => ({ id: `g${x}`, x, y: o.to, col: GREEN, tex: `x = ${T(x)}`, side: side(x), on: f })),
      ...(over() ? [] : [{ id: "p", x: at, y: f(at), col: YELLOW, tex: got.includes(at) ? "" : `x = ${T(at)}`, side: side(at), on: f, drag: { snap }, at: 1.6 }]),
    ],
    dragWant: over() ? undefined : { p: `${goals.find(x => !got.includes(x))},${o.to}` },
  })
  const bracket = (k: string, n: number) => [atom(`${k}l`, "("), atom(`${k}x`, T(at), { col: BLUE }), atom(`${k}n`, `{} ${n < 0 ? "+" : "-"} ${T(Math.abs(n))}`), atom(`${k}r`, ")")]
  /** a number that changes, in the middle of the room its widest value takes (`half`, in em), so the signs beside it stay still */
  const slot = (i: string, tex: string, half: number, col = CHALK) => atom(i, `\\hspace{${half}em}\\mathclap{${tex}}\\hspace{${half}em}`, { col })
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 1.6)
      at = o.from
      got = []
      touched = S.time
      graph(S, spec())
      S.eqFn = () => {
        const a = at - o.p, b = at - o.q, v = a * b, hit = near(v, o.to), zero = (n: number) => (hit && near(n, 0) ? GREEN : CHALK)
        return row([...bracket("sa", o.p), ...bracket("sb", o.q), op("se", "="), slot("sv", T(a), 0.64, zero(a)), op("st", "\\times"), slot("sw", held(T(b)), 1.03, zero(b)), op("sf", "="), atom("su", `\\mathrlap{${T(v)}}\\hphantom{-00}`, { col: hit ? GREEN : CHALK })], 0.06)
      }
      S.onPtDrag = (S2, _pt, x, _y, done) => {
        if (over()) return
        touched = S2.time
        at = x
        if (done && near(f(x), o.to) && !got.includes(x)) {
          got = [...got, x]
          S2.flashGood = 1
          S2.touched = "graph"
          speak(S2, over() ? o.end(x) : o.first(x))
          if (over()) S2.got.add("found")
        } else if (done && !got.includes(x)) speak(S2, `That makes $${T(f(x))}$. Keep sliding until it's $${T(o.to)}$.`)
        graph(S2, spec())
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("found"),
    advanceAfter: 5600,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("found") && S.time - touched >= 14,
      act: S => { touched = S.time; speak(S, !got.length ? `Drag the yellow point along the curve${o.to ? ", up to the dashed line" : ", to where it meets the $x$-axis"}.` : "Now drag it along to the other side of the curve.") },
    },
  }
}

// ── a number that makes both sides the same ──────────────────────────────

/** x² and kx, worked out for each number the student types; done when both of the numbers that make them the same are found. */
export function bothBeat(id: string, text: string, o: { k: number; again: (v: number) => string; end: string }): Beat {
  let found: number[] = [], miss: number | null = null
  const val = (x: number) => [x * x, o.k * x]
  const start = (S: Scene) => startInput(S, {
    kind: "multi", shape: "split", boxes: [""], answer: o.k, typed: found.some(v => near(v, o.k)) ? "0" : String(o.k), boxNeg: [true], boxDec: [true],
    check: (_S2, inp) => {
      const v = boxVal(inp.boxes[0]), [a, b] = val(v)
      if (!Number.isFinite(v)) return { v: "notyet", say: "Type a number in the box." }
      if (!near(a, b)) return { v: "wrong", say: `$${held(T(v))}^2$ is $${T(a)}$, but $${o.k} \\times ${held(T(v))}$ is $${T(b)}$.` }
      return found.some(f => near(f, v)) ? { v: "notyet", say: "You have that one. Find the other number." } : { v: "right" }
    },
    onWrong: S2 => { miss = boxVal(S2.input!.boxes[0]) },
    onRight: S2 => {
      const v = boxVal(S2.input!.boxes[0])
      found = [...found, v]
      miss = null
      if (found.length > 1) { speak(S2, o.end); S2.got.add("both"); return }
      speak(S2, o.again(v))
      later(S2, 1.6, S3 => { eqSlow(S3.eq, 0.6, 0.1, true); start(S3); look(S3, ["eq", "keypad"]) })
    },
  })
  /** in a column as wide as a box, so the numbers and the box stand evenly */
  const cell = (i: string, tex: string, col: string, more = {}) => atom(i, `\\hspace{1.3em}\\mathclap{${tex}}\\hspace{1.3em}`, { col, ...more })
  const col = (k: string, x: ENode, a: ENode, b: ENode) => frac(`${k}r`, frac(`${k}q`, x, a, CLEAR), b, CLEAR)
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, true, 4.6, 3, true)
      found = []
      miss = null
      start(S)
      S.eqFn = S2 => {
        const inp = S2.input, typing = inp?.state !== "right", name = (i: string, tex: string, c = CHALK) => atom(i, `\\hphantom{${o.k}x}\\mathllap{${tex}}`, { col: c })
        const done = (v: number, k: string) => col(k, cell(`${k}x`, T(v), GREEN), cell(`${k}a`, T(val(v)[0]), GREEN), cell(`${k}b`, T(val(v)[1]), GREEN))
        // what a wrong number makes, for as long as it is in the box
        const tried = miss !== null && inp && near(boxVal(inp.boxes[0]), miss) ? val(miss) : null
        const under = (i: number) => (tried ? cell(`m${i}-${T(miss!)}`, T(tried[i]), CHALK, { dim: 0.7 }) : ghost("0", `bg${i}`))
        return row([
          col("nm", name("nx", "x", BLUE), name("na", "x^2"), name("nb", `${o.k}x`)),
          ...found.map((v, i) => done(v, `f${i}`)),
          ...(typing ? [col("bx", multiBox(S2, 0), under(0), under(1))] : []),
        ], 0.7)
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.got.has("both"),
    advanceAfter: 4600,
    walk: [
      { say: `$x^2$ is $x \\times x$, and $${o.k}x$ is $${o.k} \\times x$.`, show: S => { S.eqLit = ["na", "nb"] } },
      { say: "Try small numbers, from $0$ up.", show: S => { S.eqLit = ["b0"] } },
    ],
  }
}

// ── the square that is nearly there ──────────────────────────────────────

/** x drawn this long. */
const XL = 3.6
const box = (x0: number, x1: number, y0: number, y1: number): Vec[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
export type SquareAt = "strip" | "cut" | "loose" | "under" | "whole"
/** x² with a strip n wide beside it; the strip cut in half; one half to be carried under the square (`loose`); it is there; the corner filled in. */
export function squareUp(S: Scene, n: number, at: SquareAt, mid = false) {
  const h = n / 2, gap: FMove = { by: [0.35, 0], turn: 0 }, there: FMove = { by: [-XL / 2 - 1.5 * h, -(XL + h) / 2], turn: -90 }, t = T(h)
  const over = (id: string, x: number, w: number, tex: string, col: string) => ({ id, a: [x + w, XL] as Vec, b: [x, XL] as Vec, tex, col })
  const strip = at === "strip", down = at === "under" || at === "whole"
  fig(S, {
    // room for the strip beside the square; once it is a whole square (`mid`), only the square's own
    view: mid ? [0, XL + h, -h, XL] : [0, XL + n + 0.4, -h, XL],
    shapes: [
      { id: "sq", pts: box(0, XL, 0, XL), fill: BLUE, tex: "x^2" },
      ...(strip ? [{ id: "strip", pts: box(XL, XL + n, 0, XL), fill: YELLOW, tex: `${T(n)}x`, at: 0.9 }] : [
        { id: "ha", pts: box(XL, XL + h, 0, XL), fill: YELLOW, tex: `${t}x`, at: -9 },
        { id: "hb", pts: box(XL + h, XL + n, 0, XL), fill: YELLOW, tex: `${t}x`, at: -9, move: down ? there : gap, ...(at === "loose" ? { drag: { ...there, rest: gap } } : {}) },
      ]),
      ...(down ? [{ id: "gone", pts: box(XL, XL + h, -h, 0), col: PINK, dash: true, at: 0.8 }] : []),
      ...(at === "whole" ? [{ id: "corner", pts: box(XL, XL + h, -h, 0), fill: PINK, tex: T(h * h), at: 0 }] : []),
    ],
    sides: [
      { ...over("tx", 0, XL, "x", BLUE), at: 1 },
      { id: "lx", a: [0, XL], b: [0, 0], tex: "x", col: BLUE, at: 1 },
      ...(strip ? [{ ...over("tn", XL, n, T(n), YELLOW), at: 1.9 }] : [{ ...over("ta", XL, h, t, YELLOW), at: 0.5 }]),
      ...(!strip && !down ? [{ ...over("tb", XL + h + 0.35, h, t, YELLOW), of: "hb", at: 0.5 }] : []),
      ...(down ? [{ id: "lh", a: [0, 0] as Vec, b: [0, -h] as Vec, tex: t, col: YELLOW, at: 0.7 }] : []),
    ],
  })
}
/** The loose half is carried under the square: it turns on the way and settles where it fits. */
export function carryBeat(id: string, text: string, o: { n: number; end: string }): Beat {
  let touched = 0
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      touched = S.time
      squareUp(S, o.n, "loose")
      S.onFigDrop = (S2, _id, fits) => {
        touched = S2.time
        if (!fits) { speak(S2, "It goes under the $x^2$ square. It turns as you drag it."); return }
        S2.got.add("carried")
        S2.flashGood = 1
        S2.touched = "fig"
        squareUp(S2, o.n, "under")
        speak(S2, o.end)
      }
      look(S, [])
    },
    done: S => S.got.has("carried"),
    advanceAfter: 4600,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("carried") && S.time - touched >= 14,
      act: S => { touched = S.time; speak(S, "Take hold of the yellow half, and pull it down under the $x^2$ square.") },
    },
  }
}
/** Typing beside the picture. */
export const squareKeys = (n: number, at: SquareAt) => (S: Scene) => { resetBeat(S); roomCol(S); squareUp(S, n, at, at === "under" || at === "whole") }
