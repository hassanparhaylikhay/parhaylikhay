/**
 * A question in words on the open board: the student makes the equation, then
 * solves it. The words are on the card; the board has no line of its own, so
 * the first line is the student's equation. Any equation that fits the words
 * will do. From there on it is an equation to solve (opensolve.ts), and the
 * answer is put back into the equation they wrote.
 */

import { letters } from "./openmath"
import { alone, bareLine, eqOf, readLine, sols } from "./openeq"
import { type Hint, type Kind, mendAt, modelLine, padFor } from "./openkind"
import { solveKind } from "./opensolve"

/** A small question about a part of the words. */
export interface Part { say: string; right: string; wrong: { t: string; say: string }[]; yes: string }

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
}

export function wordsKind(W: Words): Kind {
  const u = W.u, model = W.model.map(modelLine), Q = eqOf(model[0].full), truth = sols(Q, u)[0], ops = [...new Set(["÷", "×", ...(W.ops ?? [])])]
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b))
  const solve = (first: string) => solveKind({ eq: first, u, model: W.model.slice(1), ops: ops.filter(k => k !== "÷") })
  const hint = W.parts.reduceRight<Hint | undefined>((next, p) => ({ k: "pick", say: p.say, right: p.right, wrong: p.wrong, yes: p.yes, end: "Now write the equation.", next }), undefined)

  return {
    first: [], vars: [u], ops, keys: padFor([u], ops), cols: u === "x" ? undefined : { [u]: "#00abfa" }, model: model.map(m => m.full),
    longest: ["That doesn't match the words. Read them again."],
    judge: (typed, lines) => {
      if (lines.length) return solve(lines[0]).judge(typed, lines)
      const v = bareLine(typed), L = readLine(v)
      if ("bad" in L) return { k: "calm", say: L.bad }
      const q = L.parts[0], own = alone(q, u)
      if (!letters(q.l).has(u) && !letters(q.r).has(u)) return { k: "calm", say: `Use $${u}$ in your equation, for the number we want.` }
      const xs = sols(q, u)
      if (own) return { k: "calm", say: xs.length && near(xs[0], truth) ? "The number is right. The question wants the equation too." : "Write the equation first. Then solve it." }
      if (xs.length === 1 && near(xs[0], truth)) return { k: "right", v, say: "Yes, that's the equation. Now solve it.", done: false }
      const known = W.wrong?.find(w => { const s = sols(eqOf(w.v), u); return bareLine(w.v) === v || (s.length === 1 && xs.length === 1 && near(s[0], xs[0])) })
      return { k: "wrong", slip: { kind: "words", what: "turning the words into an equation", say: known?.say ?? "That doesn't match the words. Read them again.", ...(known ? mendAt(v, model[0].full) : {}) } }
    },
    hintOf: lines => (lines.length ? solve(lines[0]).hintOf!(lines, null) : hint ?? null),
    hint: S => { const ls = S.page!.lines; return ls.length ? solve(ls[0]).hint!(S) : false },
    begin: (lines, chose) => (lines.length ? solve(lines[0]).begin(lines, chose) : model[0].begun.v ? model[0].begun : null),
    prove: (S, end) => solve(S.page!.lines[0]).prove!(S, end),
  }
}
