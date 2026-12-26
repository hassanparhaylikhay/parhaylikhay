/**
 * A question in words on the open board: the student makes the equation, then
 * solves it. The words are on the card; the board has no line of its own, so
 * the first line is the student's equation. Any equation that fits the words
 * will do. From there on it is an equation to solve (opensolve.ts), and the
 * answer is put back into the equation they wrote.
 *
 * A quadratic has two answers, and the story may only allow one of them (a
 * length can't be −11): `only`. A question that says "show that it simplifies
 * to ..." is finished at the line it gives: `goal`.
 *
 * `saysKind` is for a question whose answer is an expression ("write an
 * expression for the width"). A wrong one is tried with a number, so the
 * student sees that it doesn't fit the words.
 */

import { type Env, letters, near as close, parse, same, small, tex, value } from "./openmath"
import { alone, bareLine, eqOf, foundOn, readLine, sameLine, sols, truthOf } from "./openeq"
import { type Form, exprKind, leftIn } from "./openexpr"
import { type Hint, type Judged, type Kind, mendAt, modelLine, padFor } from "./openkind"
import { type Solve, solveKind } from "./opensolve"
import { numTex } from "./openline"
import type { Scene } from "./scene"

/** A small question about a part of the words. `show` lights that part of a picture. */
export interface Part { say: string; right: string; wrong: { t: string; say: string }[]; yes: string; show?: (S: Scene) => void }

export interface Words {
  /** the letter the question uses */
  u: string
  /** a good way to do it, line by line, the equation first; [ ] is what the student is left to write when a line is started */
  model: string[]
  /** about the words, one after another; the last one's `yes` leads on to writing the line */
  parts: Part[]
  /** wrong equations students make, and what to say (any other line that comes to the same is met too) */
  wrong?: { v: string; say: string }[]
  /** more keys */
  ops?: string[]
  /** "show that it simplifies to ...": the line to finish with */
  goal?: string
  /** the equation is there already (the question gives it): the student only solves it */
  given?: boolean
  /** answers the story allows, and why the other one is no good: "A length can't be negative." */
  only?: { ok: (x: number) => boolean; say: string }
  /** how the answers are wanted (decimal places, the formula's key), and hints and slips on the way */
  more?: Partial<Pick<Solve, "dp" | "sf" | "surd" | "formula" | "hints" | "slips">>
}

export function wordsKind(W: Words): Kind {
  const u = W.u, model = W.model.map(modelLine), Q = eqOf(model[0].full), truth = sols(Q, u), ops = [...new Set(["÷", "×", ...(W.ops ?? [])])]
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b))
  const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => near(x, b[i]))
  const solve = (first: string) => solveKind({ eq: first, u, model: W.model.slice(1), ops: ops.filter(k => k !== "÷"), goal: W.goal, ...W.more })
  const hint = W.parts.reduceRight<Hint | undefined>((next, p) => ({ k: "pick", say: p.say, right: p.right, wrong: p.wrong, yes: p.yes, show: p.show, end: "Now write the equation.", next }), undefined)
  const good = truth.filter(x => W.only?.ok(x) ?? true), bad = truth.filter(x => !good.includes(x))
  /** Which of the two answers are on these lines, finished. */
  const foundIn = (lines: string[]) => foundOn(lines, { eq: lines[0], u, ...W.more }, truthOf(lines[0], u))
  /** Both answers are on the page, and only one of them fits the story. */
  const toChoose = (lines: string[]) => bad.length > 0 && lines.length > 1 && foundIn(lines).size === truth.length

  /** An answer, read with the story in mind. */
  const inStory = (J: Judged, typed: string, lines: string[]): Judged => {
    const L = readLine(typed)
    if (!W.only || J.k !== "right" || "bad" in L || !L.parts.every(p => alone(p, u))) return J
    const now = foundIn([lines[0], typed]), has = (xs: number[]) => xs.some(x => now.has(truth.indexOf(x)))
    if (!now.size) return J
    if (has(bad)) return { ...J, done: false, say: has(good) ? `Yes. ${W.only.say} So which one is it?` : `Yes, that's one of them. ${W.only.say} Find the other one.` }
    return { ...J, done: true, say: `Yes, $${u} = ${numTex(good[0])}$.${toChoose(lines) ? "" : ` ${W.only.say}`}` }
  }

  return {
    first: W.given ? [model[0].full] : [], vars: [u], ops, keys: padFor([u], ops), cols: u === "x" ? undefined : { [u]: "#00abfa" }, model: model.slice(W.given ? 1 : 0).map(m => m.full),
    longest: ["That doesn't match the words. Read them again."],
    ...(W.more?.formula ? { snips: solve(model[0].full).snips, gaps: "abc" } : {}),
    answers: lines => (lines.length > 1 && !W.only ? solve(lines[0]).answers!(lines) : [lines.length - 1]),
    judge: (typed, lines) => {
      if (lines.length) {
        const J = solve(lines[0]).judge(typed, lines)
        return J.k === "wrong" && toChoose(lines) ? { k: "wrong", slip: { kind: "copy", say: `Write one of your two answers, $${numTex(bad[0])}$ or $${numTex(good[0])}$.`, fresh: "line" } } : inStory(J, typed, lines)
      }
      const v = bareLine(typed), L = readLine(v)
      if ("bad" in L) return { k: "calm", say: L.bad }
      const q = L.parts[0]
      if (!letters(q.l).has(u) && !letters(q.r).has(u)) return { k: "calm", say: `Use $${u}$ in your equation, for the number we want.` }
      if (W.goal && sameLine(q, eqOf(W.goal))) return { k: "calm", say: "That's the line to finish with. Start from the words." }
      const xs = [...new Set(L.parts.flatMap(p => sols(p, u)))].sort((a, b) => a - b)
      if (L.parts.every(p => alone(p, u))) return { k: "calm", say: xs.length && xs.every(x => truth.some(t => near(x, t))) ? "The number is right. The question wants the equation too." : "Write the equation first. Then solve it." }
      if (L.parts.length === 1 && sameSet(xs, truth)) return { k: "right", v, say: W.goal ? "Yes, that's the equation. Now simplify it." : "Yes, that's the equation. Now solve it.", done: false }
      const known = W.wrong?.find(w => { const s = sols(eqOf(w.v), u); return bareLine(w.v) === v || (s.length > 0 && sameSet(s, xs)) })
      // written the way the model is, with one small part of it different: that part is pointed at
      const M = mendAt(v, model[0].full), near1 = !known && Math.abs(v.length - model[0].full.length) < 3 && (M.fresh !== undefined || M.caret !== undefined)
      return { k: "wrong", slip: { kind: "words", what: "turning the words into an equation", say: known?.say ?? (near1 ? (M.fresh ? "Nearly. Look at this part again." : "Nearly. Something is missing here.") : "That doesn't match the words. Read them again."), ...(known || near1 ? M : {}) } }
    },
    hintOf: lines => {
      if (!lines.length) return hint ?? null
      if (toChoose(lines)) return { k: "pick", say: "Which one fits the question?", right: `$${u} = ${numTex(good[0])}$`, wrong: bad.map(x => ({ t: `$${u} = ${numTex(x)}$`, say: W.only!.say })), yes: `Yes. ${W.only!.say}`, end: "Write that one on its own." }
      return solve(lines[0]).hintOf!(lines, null)
    },
    hint: S => { const ls = S.page!.lines; return ls.length && !toChoose(ls) ? solve(ls[0]).hint!(S) : false },
    begin: (lines, chose) => (toChoose(lines) ? { v: `${u}=` } : lines.length ? solve(lines[0]).begin(lines, chose) : model[0].begun.v ? model[0].begun : null),
    prove: (S, end) => (W.goal ? end(S) : solve(S.page!.lines[0]).prove!(S, end)),
  }
}

// ── words that make an expression ────────────────────────────────────────

export interface Says {
  /** what is asked for, on the left of the = as the paper has it: \text{width} */
  left?: string
  /** the expression, and the lines that make it simpler if it is not left as it is */
  model: string[]
  /** about the words, one after another */
  parts: Part[]
  /** wrong expressions students make, and what to say */
  wrong?: { v: string; say: string }[]
  /** any other wrong one, with a number for each letter: what theirs comes to, and what the words make it */
  put: { at: Env; say: (mine: string, right: string) => string }
  /** how it has to be left (default: any way at all) */
  form?: Form
  ops?: string[]
  vars?: string[]
  /** what to write once the questions are answered: "Now write her age." */
  now?: string
  end?: string
}
export function saysKind(W: Says): Kind {
  const model = W.model.map(modelLine), Q = parse(model[0].full)!, vars = W.vars ?? [...letters(Q)].sort(), ops = W.ops ?? [], form = W.form ?? "any"
  const rest = (first: string) => exprKind({ from: first, form, model: W.model.length > 1 ? W.model.slice(1) : W.model, vars, ops, left: W.left, end: W.end })
  const hint = W.parts.reduceRight<Hint | undefined>((next, p) => ({ k: "pick", say: p.say, right: p.right, wrong: p.wrong, yes: p.yes, show: p.show, end: W.now ?? "Now write the expression.", next }), undefined)
  return {
    first: [], lead: true, left: W.left, vars, ops, keys: padFor(vars, ops, "", true), model: model.map(m => m.full), half: [4.2, 5],
    longest: ["That doesn't match the words. Read them again.", W.put.say("100", "100")],
    judge: (typed0, lines) => {
      if (lines.length) return rest(lines[0]).judge(typed0, lines)
      const v = typed0.replace(/^\+/, ""), T = parse(v)
      if (!T) return { k: "calm", say: /^[+−×÷]|[+−×÷(√.]$/.test(v) || v.split("(").length !== v.split(")").length ? "That line isn't finished yet." : "I can't read that line. Check it again." }
      if (same(T, Q)) { const left = leftIn(v, T, form, Q); return { k: "right", v, done: !left, say: left ?? W.end ?? `Yes, it's $${small(tex(T))}$.` } }
      if (!letters(T).size) return { k: "calm", say: `Use $${vars.join("$ and $")}$ in it. We don't know the number.` }
      const known = W.wrong?.find(w => same(parse(w.v)!, T)), mine = value(T, W.put.at), right = value(Q, W.put.at)
      const say = known?.say ?? (Number.isFinite(mine) && !close(mine, right) ? W.put.say(numTex(mine), numTex(right)) : "That doesn't match the words. Read them again.")
      return { k: "wrong", slip: { kind: "words", what: "turning words into an expression", say, ...mendAt(v, model[0].full) } }
    },
    hintOf: (lines, was) => (lines.length ? rest(lines[0]).hintOf!(lines, was) : hint ?? null),
    begin: (lines, chose) => (lines.length ? rest(lines[0]).begin(lines, chose) : model[0].begun.v ? model[0].begun : null),
    // (an expression is its own working)
    noWork: () => false,
  }
}
