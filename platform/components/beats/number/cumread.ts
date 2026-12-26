/**
 * Reading a cumulative frequency curve (Unit 9). A yellow dot slides along the
 * curve with dashed lines down to the bottom and across to the side, so a
 * count is read from a height, and a height from a count. The median and the
 * quartiles are places up the side; "more than" is what is left of the total;
 * and a group's frequency is the difference between two readings.
 *
 * A reading is right within about half a small square, as on the paper, and what
 * is worked out from it is judged with the student's own reading.
 */

import type { Vec } from "../geometry"
import { type ENode, atom, frac, op, row } from "../equation"
import { type Beat, type Walk, ask, askBoxes, look, multiBox } from "./kit"
import { type Scene, YELLOW, clamp } from "./scene"
import { type CF, type CO, backFrom, curveOf, diagram, reach, toStep } from "./cumfreq"
import { fillTable, inTable, keys, pic, slipper } from "./stat-kit"
import { dtable } from "./dtable"

/** A printed curve: the places it goes through, up to the total. */
export const printed = (o: Omit<CF, "T" | "printed">): CF => o
export const total = (C: CF) => C.pts[C.pts.length - 1][1]
const ends = (C: CF): Vec => [C.pts[0][0], C.pts[C.pts.length - 1][0]]
/** What the curve gives: up from a value, or back from a count. */
export const countAt = (C: CF, x: number) => curveOf(C)(x)
export const valueAt = (C: CF, y: number) => backFrom(curveOf(C), ends(C), y)
/** How far off a reading may be: a bit over half a small square. */
const tolX = (C: CF) => Math.max(0.6 * C.xm, 0.012 * (C.x[1] - C.x[0])), tolY = (C: CF) => Math.max(0.6 * C.ym, 0.012 * (C.y[1] - C.y[0]))
const near = (a: number, b: number, t: number) => Math.abs(a - b) <= t + 1e-9
const num = (v: number) => Number(v.toFixed(6))
const words = (t: string) => `\\text{${t}}`

/** A dot on the curve, to slide (`drag`: read from the bottom, x, or from the side, y) or standing there. */
export const reader = (C: CF, at: Vec, drag?: "x" | "y"): NonNullable<CO["pts"]>[number] => {
  const f = curveOf(C), [a, b] = ends(C), W = C.x[1] - C.x[0], H = C.y[1] - C.y[0]
  const snap = (x: number, y: number): Vec => {
    // the nearest place on the curve to the finger, then a whole step of the axis it is read from
    let best = a, bd = Infinity
    for (let k = 0; k <= 200; k++) { const X = a + ((b - a) * k) / 200, d = ((X - x) / W) ** 2 + ((f(X) - y) / H) ** 2; if (d < bd) { bd = d; best = X } }
    if (drag === "y") { const Y = clamp(toStep(f(best), C.step[1]), 0, total(C)); return [valueAt(C, Y), Y] }
    const X = clamp(toStep(best, C.step[0]), a, b)
    return [X, f(X)]
  }
  return { id: `${C.id}rd`, x: at[0], y: at[1], col: YELLOW, glide: true, on: f, guide: YELLOW, at: drag ? 0.8 : 0.1, ...(drag ? { drag: { snap } } : {}) }
}
interface At { /** from this value along the bottom, or from this count up the side */ x?: number; y?: number }
export const spot = (C: CF, o: At): Vec => (o.x !== undefined ? [o.x, countAt(C, o.x)] : [valueAt(C, o.y!), o.y!])
/** Where the dot waits: a little way along. */
const waits = (C: CF): Vec => { const [a, b] = ends(C), x = toStep(a + (b - a) * 0.12, C.step[0]); return [x, countAt(C, x)] }

/** The student slides the dot along the curve to a value on the bottom, or to a count on the side. */
export function slideCurve(id: string, text: string, C: CF, o: At & { then?: (S: Scene) => void; wait?: number; board?: CO }): Beat {
  const T = spot(C, o), by = o.x !== undefined ? 0 : 1
  return {
    id, say: text,
    enter: S => {
      pic(S)
      diagram(C, { on: [], curve: true, still: true, ...o.board, pts: [reader(C, waits(C), by ? "y" : "x")], dragWant: { [`${C.id}rd`]: T.join(",") } })(S)
      const slip = slipper([{ say: by ? "Look at the side. The dashed line shows where you are." : "Look at the bottom. The dashed line shows where you are." }])
      S.onPtDrag = (S2, _pt, x, y, done) => {
        if (!done || S2.got.has("dragged")) return
        if (Math.abs([x, y][by] - T[by]) > reach(S2, C.step)[by]) { slip(S2, by ? `That is level with $${num(y)}$. Go to $${T[1]}$.` : `That is over $${num(x)}$. Go to $${T[0]}$.`); return }
        S2.got.add("dragged")
        S2.note = null; S2.flashGood = 1; S2.touched = "graph"
        diagram(C, { on: [], curve: true, still: true, ...o.board, pts: [reader(C, T)] })(S2)
        o.then?.(S2)
      }
      look(S)
    },
    done: S => S.got.has("dragged"),
    advanceAfter: o.wait ?? 1800,
  }
}

type Form = (S: Scene, box: ENode) => ENode
/** "median = [box] cm" */
export const says = (lead: string, unit?: string, tex?: boolean): Form => (_S, box) => row([atom("ql", tex ? lead : words(lead)), op("qe", "="), box, ...(unit ? [atom("qu", unit === "%" ? "\\%" : words(` ${unit}`))] : [])])

/** A reading from the curve. The dot can be slid along it (or, once it has been, stands there). `keep`: the reading is remembered under this name. */
export function readCurve(id: string, text: string, C: CF, o: At & {
  form: Form
  there?: boolean
  keep?: string
  slips?: { v: number; say: string; tol?: number }[]
  /** how to get to the count, before it is read */
  walk?: Walk
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  const T = spot(C, o), by = o.x !== undefined ? 1 : 0, tol = by ? tolY(C) : tolX(C), given = o.x ?? o.y!
  const show = (S: Scene) => { const q = S.graph?.pts.find(p => p.id === `${C.id}rd`); if (q) q.ring = YELLOW }
  return ask(id, text, S => { keys(S); diagram(C, { on: [], curve: true, pts: [o.there ? reader(C, T) : reader(C, waits(C), by ? "x" : "y")] })(S) }, {
    answer: toStep(T[by], by ? 1 : C.step[0]), dec: true, form: o.form,
    check: (S, v) => {
      if (near(v, T[by], tol)) {
        if (by && !Number.isInteger(v)) return { v: "notyet", say: "This is a count. Round it to a whole number." }
        if (o.keep) S.saved[o.keep] = v
        return { v: "right" }
      }
      const slip = o.slips?.find(s => near(v, s.v, s.tol ?? tol * 0.6))
      return { v: "wrong", say: slip?.say ?? (near(v, given, 1e-6) ? (by ? "That is the number along the bottom. Look across to the side." : "That is the count. Look down to the bottom.") : by ? `Go up from $${given}$ to the curve, then across to the side.` : `Go across from $${given}$ to the curve, then down to the bottom.`) }
    },
    walk: [...(o.walk ?? []), ...(o.there ? [] : [{ say: by ? `Slide the yellow dot until it is over $${given}$.` : `Slide the yellow dot until it is level with $${given}$.`, show }]), { say: by ? "Follow the dashed line across to the side." : "Follow the dashed line down to the bottom." }, { say: `Each small square there is $${num(by ? C.ym : C.xm)}$.` }],
    then: S => { diagram(C, { on: [], curve: true, pts: [reader(C, T)] })(S); o.then?.(S) },
    wait: o.wait ?? 3200,
  })
}

/** Is it a count above a value: how many are left of the total after what the curve gives there? `of`: written as a percentage. */
export function readAbove(id: string, text: string, C: CF, o: { x: number; form: Form; /** "took less than $20$ minutes" */ below: string; percent?: boolean; keep?: string; first?: Walk; then?: (S: Scene) => void; wait?: number }): Beat {
  const N = total(C), y = countAt(C, o.x), left = N - y, k = o.percent ? 100 / N : 1, tol = tolY(C) * k
  return ask(id, text, S => { keys(S); diagram(C, { on: [], curve: true, pts: [reader(C, waits(C), "x")] })(S) }, {
    answer: num(Math.round(left) * k), dec: true, ...(o.percent ? { calc: true } : {}), form: o.form,
    check: (S, v) => {
      if (near(v, left * k, tol)) {
        if (!o.percent && !Number.isInteger(v)) return { v: "notyet", say: "This is a count. Round it to a whole number." }
        if (o.keep) S.saved[o.keep] = v
        return { v: "right" }
      }
      if (near(v, y * k, tol)) return { v: "wrong", say: `Those ${o.below}. We want the others.` }
      if (o.percent && near(v, left, tolY(C))) return { v: "wrong", say: `That is how many there are. Now write it as a percentage of $${N}$.` }
      if (o.percent && near(v, y, tolY(C))) return { v: "wrong", say: `Those ${o.below}. We want the others, as a percentage of $${N}$.` }
      return { v: "wrong", say: `Go up from $${o.x}$ to the curve, then across. Take that away from $${N}$.` }
    },
    walk: [
      ...(o.first ?? []), { say: `Slide the yellow dot until it is over $${o.x}$, and look across.` }, { say: `That is how many ${o.below}. Take it away from the total, $${N}$.` },
      ...(o.percent ? [{ say: `Then divide by $${N}$ and multiply by $100$.` }] : []),
    ],
    then: S => { diagram(C, { on: [], curve: true, pts: [reader(C, spot(C, { x: o.x }))] })(S); o.then?.(S) }, wait: o.wait,
  })
}

/** How many are between two values: the count at the end take away the count at the start, each read by the student. */
export function askBetween(id: string, text: string, C: CF, o: { a: number; b: number; walk?: Walk; then?: (S: Scene) => void; wait?: number }): Beat {
  const A = countAt(C, o.a), B = countAt(C, o.b), tol = tolY(C), a = Math.round(A), b = Math.round(B)
  return askBoxes(id, text, S => { keys(S); diagram(C, { on: [], curve: true, pts: [reader(C, waits(C), "x")] })(S) }, {
    n: 3, shape: "split", typed: [b, a, b - a].join("\n"), answer: b - a,
    form: S => row([multiBox(S, 0), op("im", "-"), multiBox(S, 1), op("ie", "="), multiBox(S, 2)]),
    check: (_S, [p, q, d]) => {
      const P = near(p, B, tol), Q = near(q, A, tol)
      if (!P && !Q && near(p, A, tol) && near(q, B, tol)) return { v: "wrong", say: `Start with the bigger count, the one at $${o.b}$.` }
      if (!P) return { v: "wrong", say: `The first one is the count at $${o.b}$. Slide the dot there and look across.` }
      if (!Q) return { v: "wrong", say: `The second one is the count at $${o.a}$. Slide the dot there and look across.` }
      return near(d, p - q, 1e-6) ? { v: "right" } : { v: "wrong", say: `Work out $${p} - ${q}$ again.` }
    },
    walk: o.walk ?? [{ say: `First read the count at $${o.b}$. Slide the dot there and look across.` }, { say: `Some of those are below $${o.a}$ too. Read the count at $${o.a}$.` }, { say: "Take them away. What is left is between the two." }],
    then: S => {
      diagram(C, { on: [], curve: true, reads: [{ id: "ra", x: o.a, y: A, col: YELLOW, from: "x", at: 0.2 }, { id: "rb", x: o.b, y: B, col: YELLOW, from: "x", at: 0.2 }] })(S)
      o.then?.(S)
    }, wait: o.wait ?? 3600,
  })
}

/** What fraction that is of them all: any fraction equal to the one the student's own count makes. */
export function askShare(id: string, text: string, C: CF, o: { keep: string; count: number; x: number; wait?: number }): Beat {
  const N = total(C), own = (S: Scene) => (S.saved[o.keep] as number | undefined) ?? o.count
  return askBoxes(id, text, S => { keys(S, 3); diagram(C, { on: [], curve: true, pts: [reader(C, spot(C, { x: o.x }))] })(S) }, {
    n: 2, shape: "frac", typed: `${o.count}\n${N}`, answer: o.count,
    form: S => frac("shr", multiBox(S, 0), multiBox(S, 1)),
    check: (S, [t, b]) => {
      const k = own(S)
      if (b && near(t / b, k / N, 1e-6)) return { v: "right" }
      if (near(b, N, 1e-6)) return { v: "wrong", say: `The top is the number you just found, $${k}$.`, ok: [1] }
      return near(t, k, 1e-6) ? { v: "wrong", say: `The bottom is all of the ${C.who}.`, ok: [0] } : { v: "wrong", say: `Put your $${k}$ over all of the ${C.who}.` }
    },
    walk: [{ say: "The top is the number you just found." }, { say: `The bottom is all of the ${C.who}, $${N}$.` }], wait: o.wait,
  })
}

/** The middle half of them, from the lower quartile to the upper one. */
export const middleHalf = (C: CF, tex?: string): CO => {
  const N = total(C), l = valueAt(C, N / 4), u = valueAt(C, (3 * N) / 4)
  return {
    on: [], curve: true, still: true, areas: [{ id: "half", pts: [[l, 0], [u, 0], [u, C.y[1]], [l, C.y[1]]], col: YELLOW, op: 0.14, edge: false, at: 0.2 }],
    reads: [{ id: "lq", x: l, y: N / 4, col: YELLOW, from: "y", at: 0.2 }, { id: "uq", x: u, y: (3 * N) / 4, col: YELLOW, from: "y", at: 0.6 }],
    ...(tex ? { spans: [{ id: "iq", x0: l, x1: u, y: C.y[1] * 0.9, col: YELLOW, tex, at: 1 }] } : {}),
  }
}
/** The interquartile range in one line: upper quartile − lower quartile = the answer, each read by the student. */
export function askIqr(id: string, text: string, C: CF, o: { unit?: string; keep?: string; then?: (S: Scene) => void; wait?: number } = {}): Beat {
  const N = total(C), q = N / 4, p = 3 * q, L = valueAt(C, q), U = valueAt(C, p), tol = tolX(C), l = toStep(L, C.step[0]), u = toStep(U, C.step[0])
  const at = (v: number, want: number, count: number, name: string) => (near(v, count, 1e-6) && !near(v, want, tol) ? `$${count}$ is the count. Go across to the curve, then down to the bottom.` : `The ${name} quartile is ${name === "upper" ? "three quarters" : "a quarter"} of the way up. That is at $${count}$.`)
  return askBoxes(id, text, S => { keys(S); diagram(C, { on: [], curve: true, pts: [reader(C, waits(C), "y")] })(S) }, {
    n: 3, shape: "split", typed: [u, l, num(u - l)].join("\n"), answer: num(u - l), boxDec: [true, true, true],
    form: S => row([multiBox(S, 0), op("im", "-"), multiBox(S, 1), op("ie", "="), multiBox(S, 2), ...(o.unit ? [atom("iu", words(` ${o.unit}`))] : [])]),
    check: (S, [a, b, d]) => {
      const A = near(a, U, tol), B = near(b, L, tol)
      if (!A && !B && near(a, L, tol) && near(b, U, tol)) return { v: "wrong", say: "Start with the bigger one, the upper quartile." }
      if (!A) return { v: "wrong", say: at(a, U, p, "upper") }
      if (!B) return { v: "wrong", say: at(b, L, q, "lower") }
      if (!near(d, a - b, 1e-6)) return { v: "wrong", say: `Work out $${a} - ${b}$ again.` }
      if (o.keep) S.saved[o.keep] = d
      return { v: "right" }
    },
    walk: [
      { say: `The upper quartile is three quarters of the way up. That is at $${p}$.` }, { say: `Slide the dot until it is level with $${p}$. Then look down to the bottom.` },
      { say: `The lower quartile is a quarter of the way up. That is at $${q}$.` }, { say: "Read that one too. Then take it away from the upper quartile." },
    ],
    then: S => { diagram(C, middleHalf(C))(S); o.then?.(S) }, wait: o.wait ?? 3600,
  })
}

/** A frequency table to complete from the curve: each frequency is the difference between the readings at the two ends of its group. */
export function askFreqs(id: string, text: string, C: CF, o: { head: string; letter: string; ends: number[]; /** the frequencies that are printed already */ given: number; dp?: number; then?: (S: Scene) => void; wait?: number; guided?: boolean }): Beat {
  const E = o.ends, n = E.length - 1, cum = E.map(x => Math.round(countAt(C, x))), fr = cum.slice(1).map((c, i) => c - cum[i]), t = (v: number) => v.toFixed(o.dp ?? 0)
  const todo = fr.map((_, i) => i).filter(i => i >= o.given), k0 = todo[0]
  return fillTable(id, text, S => {
    inTable(S)
    S.beside = 0.36
    dtable(S, {
      heads: [{ id: "k", head: o.head }, { id: "f", head: "Frequency" }],
      // (a phone keeps the last printed one, and the ones to fill in)
      rows: Array.from({ length: n }, (_, i) => ({ id: `r${i}`, cells: [{ tex: `${t(E[i])} < ${o.letter} \\leqslant ${t(E[i + 1])}` }, i < o.given ? { tex: String(fr[i]) } : null] })).slice(S.w < 700 ? Math.max(0, o.given - 1) : 0),
    })
    diagram(C, { on: [], curve: true, pts: [reader(C, waits(C), "x")] })(S)
  }, {
    at: todo.map(i => `r${i}:f`), want: todo.map(i => fr[i]),
    why: (_S, vals, j) => {
      const i = todo[j], v = vals[j]
      return v === cum[i + 1] ? `That is everyone up to $${t(E[i + 1])}$. Take away the ones up to $${t(E[i])}$.` : `Read the count at $${t(E[i])}$ and at $${t(E[i + 1])}$. Then take away.`
    },
    walk: [
      { say: `Start with $${t(E[k0])}$ to $${t(E[k0 + 1])}$. Read the count at each end.` }, { say: `At $${t(E[k0 + 1])}$ it is $${cum[k0 + 1]}$, and at $${t(E[k0])}$ it is $${cum[k0]}$.` },
      { say: `So that frequency is $${cum[k0 + 1]} - ${cum[k0]}$. Do the others in the same way.` },
    ],
    then: o.then, wait: o.wait,
  })
}
