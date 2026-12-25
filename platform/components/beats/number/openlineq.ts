/**
 * "Find the equation of the line" on the open board, beside the grid.
 *
 * The student writes the gradient, puts a point in to find c, and writes the
 * equation (in any order, in any form that is the same line). The lines are
 * read by ruleKind, with y = mx + c as the rule; this adds what is special
 * about a line: a wrong gradient or a wrong equation is drawn on the grid, so
 * that the student sees it miss the point or cross at the wrong angle.
 */

import { letters, near, parse, small, tex, value } from "./openmath"
import { alone, bareLine, eqOf, readLine, sols } from "./openeq"
import { type Hint, type Judged, type Kind, type Slip, modelLine } from "./openkind"
import { type Find, ruleKind } from "./openrule"
import type { Part } from "./openwords"
import { asHint } from "./openfunc"
import { later, type Scene, BLUE, PINK, YELLOW } from "./scene"
import { drawLine, dropLines } from "./coord-kit"

export interface LineQ {
  /** its gradient and its c, as they would be typed: "5÷3", "−3" */
  m: string; c: string
  /** a point it goes through, and what the question calls it (left out: its coordinates) */
  at: [string, string]
  point?: string
  /** the line it is made from: its gradient, what it is called, and whether the new line is perpendicular to it (else parallel) */
  from?: { m: string; name: string; perp: boolean }
  /** when the point has to be found first: the question that leads to it */
  mid?: Part
  /** another point on it, when its gradient comes from two points */
  via?: string
  /** what a student who is stuck at the start is asked: these lead to the gradient */
  parts: Part[]
  slips?: { v: string; say: string }[]
  /** asked for as well, once the line is found */
  finds?: Find[]
  /** the lines for that */
  more?: string[]
  /** said at the end */
  end: string
  /** the finished picture */
  drawn?: (S: Scene) => void
}

const num = (t: string) => value(parse(t)!, {})
const show = (t: string) => small(tex(parse(t)!))
/** 5÷3 of x, as it is typed: 5x÷3. */
const timesX = (m: string) => { const [, sg, a, b] = /^(−?)([\d.]+)(÷\d+)?$/.exec(m)!; return `${sg}${a === "1" ? "" : a}x${b ?? ""}` }
const plus = (c: string) => (c.startsWith("−") ? c : c === "0" ? "" : `+${c}`)

export function lineKind(L: LineQ): Kind {
  const [px, py] = L.at, m = num(L.m), F = L.from, f = F ? num(F.m) : NaN
  const mLine = `m=${L.m}`, putIn = `${py}=${L.m}×[${px.startsWith("−") ? `(${px})` : px}]+c`, last = `y=${timesX(L.m)}${plus(L.c)}`
  const point = L.point ?? `(${show(px)}, ${show(py)})`
  const K = ruleKind({
    rule: "y=mx+c", is: { m: L.m, c: L.c }, pairs: [{ x: px, y: py }], finds: L.finds ?? [], name: "equation", model: [mLine, putIn, `c=${L.c}`, last, ...(L.more ?? [])],
    parts: L.parts, slips: L.slips, end: L.end, cols: { x: BLUE, y: PINK, m: PINK, c: YELLOW }, vars: ["y", "x", "m", "c"],
  })
  const has = (v: string, l: string) => { const q = eqOf(v); return letters(q.l).has(l) || letters(q.r).has(l) }
  const isM = (v: string) => !!alone(eqOf(v), "m") && !has(v, "x"), isC = (v: string) => !!alone(eqOf(v), "c") && !has(v, "x") && !has(v, "m")
  const isLine = (v: string) => has(v, "x") && has(v, "y")
  /** Is the gradient on the page? And c? */
  const gotM = (ls: string[]) => ls.some(v => (isM(v) && K.judge(v, []).k === "right" && !/work it out/.test(sayOf(v))) || (isLine(v) && !has(v, "m")) || (has(v, "c") && !has(v, "m") && !isLine(v)))
  const sayOf = (v: string) => { const J = K.judge(v, []); return J.k === "right" ? J.say : "" }
  const gotC = (ls: string[]) => ls.some(v => isC(v) && !/work it out/.test(sayOf(v)))
  const gotLine = (ls: string[]) => ls.some(v => isLine(v) && !has(v, "m") && !has(v, "c"))

  /** What is wrong with a gradient, and the line it makes. */
  const badM = (x: number, t: string, at: Pick<Slip, "caret" | "fresh">): Judged => {
    const wrong = (say: string, what = "finding the gradient"): Judged => ({ k: "wrong", slip: { kind: "gradient", what, say, ...at }, show: (S, then) => { drawMine(S, x, [num(px), num(py)]); then(S) } })
    if (Math.abs(x - m) < 0.0101) return { k: "calm", say: `Write it as a fraction, $${show(L.m)}$. A rounded one makes the line miss.` }
    if (F && near(x, f, 1e-6)) return { k: "calm", say: `Yes, that's the gradient of $${F.name}$. Now change it for a perpendicular line.` }
    if (F?.perp && near(x, 1 / f, 1e-6)) return wrong("Turned upside down, yes. Now change its sign too.", "a perpendicular gradient")
    if (F?.perp && near(x, -f, 1e-6)) return wrong("The sign has changed. Now turn it upside down too.", "a perpendicular gradient")
    if (F && !F.perp && near(x, -1 / f, 1e-6)) return wrong("That's for a perpendicular line. Parallel lines have the same gradient.", "a parallel gradient")
    if (F && !F.perp && near(x, -f, 1e-6)) return wrong("Parallel lines go the same way, so the sign stays.", "a parallel gradient")
    if (!F && near(x, -m, 1e-6)) return wrong(`Check the sign. This line goes ${m < 0 ? "down" : "up"}.`)
    if (!F && near(x, 1 / m, 1e-6)) return wrong("That's the run over the rise. The rise goes on top.")
    return wrong(`A line with gradient $${show(t)}$ goes like this. It ${F ? (F.perp ? "isn't at a right angle" : "isn't parallel") : `misses $${L.via ?? "B"}$`}.`)
  }

  const judge = (typed: string, lines: string[]): Judged => {
    const v = bareLine(typed), R = readLine(v)
    if (!("bad" in R) && R.parts.length === 1) {
      const q = R.parts[0], a = alone(q, "m")
      if (a && !letters(a.side).size) { const x = value(a.side, {}); if (Number.isFinite(x) && !near(x, m, 1e-6)) return badM(x, v.replace(/^m=|=m$/g, ""), v.startsWith("m=") ? { caret: v.length, fresh: [2, v.length] } : {}) }
    }
    const J = K.judge(typed, lines)
    if (J.k === "right" && !J.done) {
      const all = [...lines, J.v]
      if (/work it out/.test(J.say)) return J
      if (gotLine(all)) return J
      if (isM(J.v)) return { ...J, say: gotC(lines) ? "Yes. Now write the equation." : `Yes. Now put in $${point}$ to find $c$.` }
      if (isC(J.v)) return { ...J, say: gotM(lines) || !has(J.v, "m") ? `Yes, $c = ${show(L.c)}$. Now write the equation.` : J.say }
      if (isLine(J.v)) return { ...J, say: has(J.v, "m") ? "Yes. Now find the gradient, $m$." : `Yes. Now put in $${point}$ to find $c$.` }
      return J
    }
    // a whole equation that is wrong is drawn
    if (J.k === "wrong" && !J.show && !("bad" in R) && isLine(v) && !has(v, "m") && !has(v, "c")) {
      const y0 = sols(R.parts[0], "y", { x: 0 })[0], y1 = sols(R.parts[0], "y", { x: 1 })[0]
      if (Number.isFinite(y0) && Number.isFinite(y1)) {
        const g = y1 - y0, say = near(g, m, 1e-6) ? "The gradient is right. Check $c$." : near(y0, num(L.c), 1e-6) ? "$c$ is right. Check the gradient." : J.slip.say
        return { ...J, slip: { ...J.slip, say }, show: (S, then) => { drawMine(S, g, [0, y0]); then(S) } }
      }
    }
    return J
  }

  const hintOf = (lines: string[], was: string | null): Hint | null => {
    if (!lines.length) return asHint(L.parts, "Now write $m = \\ldots$")
    const v = lines[lines.length - 1], going = (isM(v) || (has(v, "c") && !has(v, "x"))) && !(isM(v) && gotM([v])) && !(isC(v) && gotC([v]))
    if (going || gotLine(lines)) return K.hintOf?.(lines, was) ?? null
    if (!gotM(lines)) return asHint(L.parts, "Now write $m = \\ldots$")
    if (!gotC(lines) && L.mid) return asHint([L.mid], "Put it into $y = mx + c$, with your gradient.")
    if (!gotC(lines)) return {
      k: "pick", say: "You have the gradient. How do we find $c$?", right: `Put in $${point}$`, wrong: [{ t: `$c = ${show(py)}$`, say: `$${show(py)}$ is $y$ when $x = ${show(px)}$. $c$ is $y$ when $x = 0$.` }],
      yes: `Yes, $x = ${show(px)}$ and $y = ${show(py)}$.`, end: "Put them into $y = mx + c$, with your gradient.",
    }
    return { k: "pick", say: "You have $m$ and $c$. Which one goes with $x$?", right: `$${show(L.m)}$`, wrong: [{ t: `$${show(L.c)}$`, say: "That's $c$. It goes on its own, after the $x$." }], yes: "Yes, the gradient goes with $x$.", end: "Now write $y = mx + c$ with your numbers." }
  }
  return {
    ...K, judge, hintOf,
    keys: [["7", "8", "9", "x", "y", "m", "c", "="], ["4", "5", "6", "+", "−", "×", "÷", "( )"], ["1", "2", "3", "0", ".", "back", "go"]],
    begin: (lines, chose) => {
      if (!lines.length || (!gotM(lines) && !isM(lines[lines.length - 1]))) return { v: "m=" }
      const v = lines[lines.length - 1]
      if (gotM(lines) && !gotC(lines) && !gotLine(lines) && !(has(v, "c") && !has(v, "x"))) return modelLine(putIn).begun
      return K.begin(lines, chose)
    },
    noWork: mine => mine.length === 1,
    prove: (S, end) => { dropLines(S, "mine"); L.drawn?.(S); later(S, L.drawn ? 2.2 : 0.2, end) },
  }
}
/** A wrong line on the grid, dashed: it goes again after a while. */
function drawMine(S: Scene, m: number, at: [number, number]) {
  if (!drawLine(S, "mine", at, m)) return
  const mine = S.graph!.lines.find(l => l.id === "mine")
  later(S, 9, S2 => { if (S2.graph?.lines.includes(mine!)) dropLines(S2, "mine") })
}

/** The gradient of the line between two points, from its step ("$B$ is $3$ across and $2$ down from $A$."). */
export function stepPart(name: string, m: string, step: string): Part {
  const [, sg, a, b] = /^(−?)(\d+)(?:÷(\d+))?$/.exec(m)!, up = `${sg}${b ?? "1"}${a === "1" ? "" : `÷${a}`}`, off = sg ? m.slice(1) : `−${m}`
  return {
    say: `${step} What's the gradient?`, right: `$${show(m)}$`,
    wrong: [{ t: `$${show(up)}$`, say: "That's the run over the rise. The rise goes on top." }, { t: `$${show(off)}$`, say: sg ? "It goes down, so the gradient is negative." : "It goes up, so the gradient is positive." }],
    yes: "Yes, the rise over the run.",
  }
}
/** The gradient of a line whose equation is given. */
export const readPart = (name: string, eq: string, m: string, wrong: Part["wrong"], say?: string): Part => ({ say: say ?? `$${name}$ is $${eq}$. What is its gradient?`, right: `$${show(m)}$`, wrong, yes: `Yes, the gradient is $${show(m)}$.` })
/** A parallel line has the same gradient. */
export function samePart(name: string, m: string): Part {
  const up = num(m) < 0 ? `1÷${m.slice(1)}` : `−1÷${m}`
  return { say: `$${name}$ has gradient $${show(m)}$. What is the gradient of a parallel line?`, right: `$${show(m)}$`, wrong: [{ t: `$${show(up)}$`, say: "That's for a perpendicular line." }], yes: "Yes, it's the same." }
}
/** Questions that lead to a perpendicular gradient, from this one (as it is typed: −2÷3). */
export function perpPart(name: string, from: string, to: string): Part {
  const minus = (t: string) => (t.startsWith("−") ? t.slice(1) : `−${t}`)
  return {
    say: `The gradient of $${name}$ is $${show(from)}$. What is a perpendicular one?`, right: `$${show(to)}$`,
    wrong: [{ t: `$${show(minus(to))}$`, say: "Upside down, yes. Change its sign too." }, { t: `$${show(minus(from))}$`, say: "Its sign has changed. Turn it upside down too." }],
    yes: "Yes, upside down, with its sign changed.",
  }
}
