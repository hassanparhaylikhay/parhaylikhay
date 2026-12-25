/**
 * "Calculate the length of PQ" on the open board, beside the grid.
 *
 * Every line goes on from PQ = and comes to the same number: the root with the
 * two squares in it, the root with one number in it, the decimal. A student may
 * start anywhere on the way. A line that comes to something else is one of a
 * few slips (the squares left out, one taken from the other, the root left
 * off, the coordinates added), and the step from P to Q is drawn on the grid
 * for it, with its run and rise.
 */

import { letters, parse, small, tex, value } from "./openmath"
import { type Hint, type Judged, type Kind, modelLine, padFor } from "./openkind"
import type { Part } from "./openwords"
import { asHint } from "./openfunc"
import { later, type Scene } from "./scene"
import { nm, stepPts } from "./coord-kit"
import type { Vec } from "../geometry"

export interface LengthQ {
  /** the two ends: what each is called (its id on the grid) and where it is */
  a: [string, Vec]
  b: [string, Vec]
  /** significant figures the answer is wanted to (left out: it is a whole number) */
  sf?: number
  end?: string
}

const near = (a: number, b: number, by = 1e-7) => Math.abs(a - b) < by * Math.max(1, Math.abs(b))
/** The step between the two ends, drawn with its sizes. */
function step(S: Scene, Q: LengthQ, lit?: "run" | "rise") {
  const G = S.graph
  if (!G) return
  const up = G.tris.find(t => t.id === "step")
  if (up) { up.lit = lit; return }
  G.tris.push({ ...stepPts("step", Q.a[0], Q.b[0], { auto: true, square: true, lit }), t0: S.time })
}

export function lengthKind(Q: LengthQ): Kind {
  const [A, p] = Q.a, [B, q] = Q.b, run = q[0] - p[0], rise = q[1] - p[1], w = Math.abs(run), h = Math.abs(rise), n = run * run + rise * rise, L = Math.sqrt(n), name = `${A}${B}`
  const whole = near(L, Math.round(L)), sf = Q.sf ?? 3, places = sf - 1 - Math.floor(Math.log10(L)), dec = String(Number(L.toFixed(places)))
  const model = [`[√(${w}²+${h}²)]`, `[√(${n})]`, whole ? String(Math.round(L)) : dec], end = Q.end ?? `Yes, $${name} = ${whole ? Math.round(L) : dec}$.`

  const judge = (typed: string, lines: string[]): Judged => {
    const v = typed.replace(/^\+/, ""), N = parse(v)
    if (!N || letters(N).size) return { k: "calm", say: "Use only numbers in this line." }
    const x = value(N, {}), plain = /^[\d.]+$/.test(v)
    const wrong = (say: string, kind: string, what: string): Judged => ({ k: "wrong", slip: { kind, what, say }, show: (S, then) => { step(S, Q); then(S) } })
    if (near(x, L)) {
      if (plain && whole) return { k: "right", v, done: true, say: end }
      const one = /^√\(?[\d.]+\)?$/.test(v)
      return { k: "right", v, done: false, say: one ? (whole ? "Yes. Now take the square root." : `Yes. Now write it to $${sf}$ significant figures.`) : lines.length ? "Yes. Keep going." : "Yes. Now work it out." }
    }
    if (plain && !whole) {
      const d = (v.split(".")[1] ?? "").length
      // rounded right, to enough places
      if (Math.abs(x - L) <= 0.5 * 10 ** -d + 1e-9) return d >= places ? { k: "right", v, done: true, say: end } : { k: "calm", say: `Nearly. Give it to $${sf}$ significant figures.` }
      if (Math.abs(x - L) < 10 ** -Math.max(d, 1)) return wrong("Check the rounding. Look at the next digit.", "rounding", "rounding")
    }
    // the line above was right, so only the working out went wrong
    const last = lines[lines.length - 1]
    if (last && /^√\(?[\d.]+\)?$/.test(last)) return wrong(plain ? (near(x * x, n, 0.3) || !whole ? `That isn't $${small(tex(parse(last)!))}$. Work it out again.` : `Which number times itself makes $${n}$?`) : `Work out $${small(tex(parse(last)!))}$.`, "root", "working out a square root")
    // the two squares are there, with something wrong about one of them
    const two = /^√\(\(?−?(\d+)\)?²([+−])\(?−?(\d+)\)?²\)$/.exec(v)
    if (two) {
      const [a, b] = [Number(two[1]), Number(two[3])]
      if (two[2] === "−") return wrong("Add the squares. A negative squared is positive.", "sign", "a negative squared")
      const across = [w, h].includes(a) && [w, h].includes(b) ? null : a === w || b === w ? "rise" : a === h || b === h ? "run" : null
      if (across) return { k: "wrong", slip: { kind: "step", what: "finding the run and rise", say: across === "run" ? `Check how far across it is from $${A}$ to $${B}$.` : `Check how far up or down it is from $${A}$ to $${B}$.` }, show: (S, then) => { step(S, Q, across); then(S) } }
    } else if (last && /^√\([\d.]+\)$|^√[\d.]+$/.test(v) && !near(x, w + h) && !near(x, Math.sqrt(w + h))) return wrong(`Work out $${w}^2 + ${h}^2$ again. Square each one first.`, "square", "squaring and adding")
    if (near(x, n)) return wrong(`That's $${name}^2$. Take its square root.`, "root", "taking the square root")
    if (near(x, w + h)) return wrong("That adds the two steps. Square each one first.", "square", "squaring before adding")
    if (near(x, Math.sqrt(w + h))) return wrong("Square the two steps before you add them.", "square", "squaring before adding")
    if (near(x, Math.sqrt(2 * w + 2 * h))) return wrong(`Squaring is times itself. $${w}^2 = ${w} \\times ${w}$.`, "square", "squaring a number")
    if (Number.isNaN(x) || near(x, Math.sqrt(Math.abs(w * w - h * h)))) return wrong("Add the squares. A negative squared is positive.", "sign", "a negative squared")
    if (near(x, Math.hypot(p[0] + q[0], p[1] + q[1]))) return wrong("Take one $x$ from the other, and one $y$ from the other.", "step", "finding the run and rise")
    return wrong(`That isn't the length. Look at the step from $${A}$ to $${B}$.`, "step", "finding the run and rise")
  }

  const hintOf = (lines: string[]): Hint | null => {
    const last = lines[lines.length - 1], N = last ? parse(last) : null
    if (!N) {
      const parts: Part[] = [
        { say: `How far across is it from $${A}$ to $${B}$?`, right: `$${w}$`, wrong: [{ t: `$${Math.abs(p[0] + q[0]) === w ? w + 1 : Math.abs(p[0] + q[0])}$`, say: `Go from $${nm(p[0])}$ to $${nm(q[0])}$ along the $x$-axis.` }], yes: "Yes.", show: S => step(S, Q, "run") },
        { say: "And how far up or down?", right: `$${h}$`, wrong: [{ t: `$${Math.abs(p[1] + q[1]) === h ? h + 1 : Math.abs(p[1] + q[1])}$`, say: `Go from $${nm(p[1])}$ to $${nm(q[1])}$ along the $y$-axis.` }], yes: "Yes.", show: S => step(S, Q, "rise") },
        { say: `Which one is $${name}$?`, right: `$\\sqrt{${w}^2 + ${h}^2}$`, wrong: [{ t: `$${w} + ${h}$`, say: `$${name}$ is the longest side here. Use Pythagoras.` }], yes: "Yes, by Pythagoras." },
      ]
      return asHint(parts, "Now write that line.")
    }
    const one = /^√\(?[\d.]+\)?$/.test(last)
    if (!one) return { k: "pick", say: `What is $${w}^2 + ${h}^2$?`, right: `$${n}$`, wrong: [{ t: `$${(w + h) ** 2}$`, say: "Square each one first. Then add." }], yes: "Yes.", end: "Now write its square root." }
    return { k: "tell", say: whole ? `Which number times itself makes $${n}$?` : `Work out $${small(tex(N))}$ on your calculator.`, end: whole ? "Write that number." : `Round it to $${sf}$ significant figures.` }
  }

  return {
    first: [], lead: true, left: name, vars: [], ops: ["x²", "sqrt"], keys: padFor([], ["x²", "sqrt"], "", true), model: model.map(m => modelLine(m).full), half: [2.6, 3.4],
    longest: [`That isn't the length. Look at the step from $${A}$ to $${B}$.`, "Take one $x$ from the other, and one $y$ from the other."],
    judge, hintOf, begin: lines => (lines.length ? null : { v: "√()", at: 2 }),
    noWork: mine => mine.length === 1 && /^[\d.]+$/.test(mine[0]),
    prove: (S, done) => { step(S, Q); later(S, 1.6, done) },
  }
}
