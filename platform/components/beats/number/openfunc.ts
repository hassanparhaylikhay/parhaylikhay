/**
 * Functions on the open board.
 *
 *   valueKind   f(11), and fg(4): a number goes in place of x, one function after another.
 *               What stands left of the = is there already (g(4), then fg(4)); the student writes the rest.
 *   inverseKind f⁻¹(x): y = 3x − 7, x on its own, and the last line with x in place of y. A student who
 *               swaps the letters first (x = 3y − 7) and finds y is read just as well.
 *
 * The maths of each line is read by the kinds that are there already: exprKind
 * for the numbers, solveKind for the letters.
 */

import { type Env, letters, parse, same, small, tex, value } from "./openmath"
import { alone, bareLine, eqOf, readLine, sameLine } from "./openeq"
import { exprKind } from "./openexpr"
import { type Hint, type Judged, type Kind, type Slip, modelLine, padFor } from "./openkind"
import { solveKind } from "./opensolve"
import type { Part } from "./openwords"

const near = (a: number, b: number) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(b))
export const asHint = (parts: Part[] | undefined, end: string): Hint | null =>
  parts?.reduceRight<Hint | undefined>((next, p) => ({ k: "pick", say: p.say, right: p.right, wrong: p.wrong, yes: p.yes, show: p.show, end, next }), undefined) ?? null
/** A slip read with lines on the page that aren't really there: its arrows keep only to the lines that are. */
const moved = (s: Slip, by: number, own: number): Slip => ({
  ...s, links: s.links?.map(l => { const k = l.from ? (l.from.k ?? own) + by : 0; return l.from ? { ...l, from: k < 0 ? undefined : { ...l.from, k } } : l }).filter(l => l.from || l.to),
})

// ── a number goes in ─────────────────────────────────────────────────────

export interface Stage {
  /** what stands left of the =: f(11) */
  tag: string
  /** the function, as it would be typed, and what goes in for its letters */
  rule: string
  at: Env
  /** the lines, from the numbers in it to the answer */
  model: string[]
  slips?: { v: string; say: string }[]
  /** said when this one is found and there is another to go: "Now put it into $f$." */
  next?: string
  /** asked first, when the student is stuck at the start of it */
  parts?: Part[]
}
/** Until its first line is there, the board doesn't say which function goes first. */
const FIRST = "\\text{first}"
export function valueKind(stages: Stage[], o: { ops?: string[]; end?: string } = {}): Kind {
  const last = stages.length - 1, ks = stages.map((s, i) => exprKind({ from: s.rule, at: s.at, form: "number", model: s.model, slips: s.slips, ops: o.ops, end: i === last ? o.end ?? `Yes, $${s.tag} = ${small(tex(parse(modelLine(s.model[s.model.length - 1]).full)!))}$.` : undefined }))
  const vals = stages.map(s => value(parse(s.rule)!, s.at)), num = (v: string) => { const n = parse(v); return n && !letters(n).size ? value(n, {}) : NaN }
  const early = (i: number, v: string) => i < last && near(num(v), vals[last]) && !near(vals[i], vals[last])
  /** Which of them the next line is about, and where its lines start. */
  const place = (lines: string[]) => {
    let i = 0, from = 0
    lines.forEach((v, k) => {
      if (early(i, v)) { i = last; from = k }
      const J = i < last ? ks[i].judge(v, [stages[i].rule]) : null
      if (J?.k === "right" && J.done) { i++; from = k + 1 }
    })
    return { i, from, own: lines.slice(from) }
  }
  const letter = Object.keys(stages[0].at)[0], ops = [...new Set(["×", "÷", ...(o.ops ?? [])])]
  return {
    first: [], lead: true, vars: [], ops, keys: padFor([], ops, "", true), model: stages.flatMap(s => s.model.map(m => modelLine(m).full)), half: [4.2, 5],
    tag: (lines, line) => { const p = place(lines); return p.own.length ? null : line === undefined ? (p.i < last ? FIRST : stages[p.i].tag) : early(p.i, line) ? stages[last].tag : stages[p.i].tag },
    longest: ["The line above has $-22$. Check that number.", `Put the $${letter}$ in brackets when it's negative.`],
    judge: (typed, lines): Judged => {
      const p = place(lines), i = early(p.i, typed) ? last : p.i, own = i === p.i ? p.own : [], J = ks[i].judge(typed, [stages[i].rule, ...own])
      if (J.k === "calm") return /^That's the question/.test(J.say) ? { k: "calm", say: `Put the number in place of $${letter}$.` } : J
      if (J.k === "wrong") {
        const say = own.length ? J.slip.say : J.slip.say.replace(/^The line above has/, "The function has")
        return { ...J, show: undefined, slip: moved({ ...J.slip, say }, p.from - 1, own.length) }
      }
      return J.done && i < last ? { ...J, done: false, say: `Yes, $${stages[i].tag} = ${small(tex(parse(J.v)!))}$. ${stages[i].next ?? ""}`.trim() } : J
    },
    hintOf: (lines, was) => {
      const p = place(lines), S = stages[p.i]
      const h = (!p.own.length && asHint(S.parts, "Now write the numbers in.")) || ks[p.i].hintOf?.([S.rule, ...p.own], was) || null
      // (with none of its own lines on the page there is nothing to ring)
      if (!p.own.length && h?.k === "pick") return { ...h, ring: undefined, arrows: undefined, on: undefined }
      return p.own.length ? h : { k: "pick", say: `What goes in place of $${letter}$?`, right: `$${small(String(S.at[letter]).replace("−", "-"))}$`, wrong: [{ t: `$${letter}$`, say: "That's the letter. Look inside the brackets." }], yes: "Yes.", end: "Write the line with it in." }
    },
    begin: () => null,
    answers: lines => lines.map((_, k) => k).filter(k => { const p = place(lines.slice(0, k)); return near(num(lines[k]), vals[last]) && k === lines.length - 1 && p.i <= last }),
    // (one mark, one line)
    noWork: mine => stages.length > 1 && mine.length === 1,
  }
}

// ── the inverse ──────────────────────────────────────────────────────────

export interface Inverse {
  /** the function, as it would be typed: 3x−7 */
  rule: string
  /** x on its own, line by line, after y = 3x−7: y+7=3x, x=(y+7)÷3 */
  model: string[]
  /** the answer: (x+7)÷3 */
  last: string
  /** what the function is called, and more letters or keys */
  name?: string
  vars?: string[]
  ops?: string[]
  slips?: { v: string; say: string }[]
}
export function inverseKind(W: Inverse): Kind {
  const Y = `y=${W.rule}`, X = `x=${W.rule.replace(/x/g, "y")}`, f = W.name ?? "f", tagged = `${f}^{-1}(x)`
  const swap = (v: string) => v.replace(/[xy]/g, c => (c === "x" ? "y" : "x"))
  const vars = [...new Set(["x", "y", ...(W.vars ?? [])])], ops = [...new Set(["÷", ...(W.ops ?? [])])]
  const S = { x: solveKind({ eq: Y, u: "x", model: W.model, vars, ops, slips: W.slips }), y: solveKind({ eq: X, u: "y", model: W.model.map(m => swap(m)), vars, ops, slips: W.slips?.map(s => ({ ...s, v: swap(s.v) })) }) }
  const L = parse(W.last)!, F = parse(W.rule)!, envs: Env[] = [1.7, 2.9, 4.3].map(x => ({ x, y: x + 0.6, a: 2.3, b: 3.1 }))
  const showX = small(tex(L))
  /** Which letter is being found, and the lines with the first one put in if the student left it out. */
  const way = (lines: string[]): { u: "x" | "y"; all: string[]; by: number } => {
    const v = lines[0]
    if (v === undefined) return { u: "x", all: [Y], by: -1 }
    if (sameLine(eqOf(v), eqOf(Y))) return { u: "x", all: lines, by: 0 }
    if (sameLine(eqOf(v), eqOf(X))) return { u: "y", all: lines, by: 0 }
    return S.y.judge(v, [X]).k === "right" && S.x.judge(v, [Y]).k !== "right" ? { u: "y", all: [X, ...lines], by: -1 } : { u: "x", all: [Y, ...lines], by: -1 }
  }
  /** Is x on its own on the last line? Then only its letter is left to change. */
  const found = (lines: string[]) => { const v = lines[lines.length - 1]; return !!v && v.includes("=") && !!alone(eqOf(v), "x") && way(lines).u === "x" && !sameLine(eqOf(v), eqOf(X)) }
  return {
    first: [], vars, ops, keys: padFor(vars, ops), cols: { x: "#00abfa", y: "#ff4670" }, model: [Y, ...W.model.map(m => modelLine(m).full), W.last],
    tag: lines => (found(lines) ? tagged : null),
    longest: [`Yes, $${tagged} = ${showX}$.`, "Write it with $x$ in place of $y$. Nothing else changes."],
    judge: (typed, lines): Judged => {
      if (found(lines)) {
        const T = parse(typed)
        if (!T) return { k: "calm", say: "That line isn't finished yet." }
        if (letters(T).has("y")) return { k: "wrong", slip: { kind: "letter", what: "the last line of an inverse", say: "It still has $y$ in it. Write $x$ in its place." } }
        if (same(T, L, envs)) return { k: "right", v: typed, done: true, say: `Yes, that's $${tagged}$.` }
        if (same(T, F, envs)) return { k: "wrong", slip: { kind: "letter", what: "the last line of an inverse", say: `That's $${f}(x)$ again. Look at the line above.`, fresh: "line" } }
        return { k: "wrong", slip: { kind: "letter", what: "the last line of an inverse", say: "Only the letter changes. Copy the rest from the line above." } }
      }
      const v = bareLine(typed), R = readLine(v)
      if ("bad" in R) return { k: "calm", say: R.bad }
      if (!lines.length) {
        const q = R.parts[0]
        if (sameLine(q, eqOf(Y))) return { k: "right", v, done: false, say: "Yes. Now get $x$ on its own." }
        if (sameLine(q, eqOf(X))) return { k: "right", v, done: false, say: "Yes, the letters are swapped. Now get $y$ on its own." }
        const a = alone(q, "y")
        if (a && same(a.side, L, envs)) return { k: "right", v, done: true, say: `Yes, so $${tagged} = ${showX}$.` }
        if (a && !letters(a.side).has("y")) return { k: "wrong", slip: { kind: "copy", what: "copying the function", say: `Look at $${f}(x)$ again. $y$ is all of it.` } }
      }
      const w = way(lines), J = S[w.u].judge(v, w.all)
      const J0 = !lines.length && J.k !== "right" ? S.y.judge(v, [X]) : J
      if (J0.k === "right") {
        const u = J0 === J ? w.u : "y", q = eqOf(J0.v), done = !!alone(q, u)
        if (!done) return { ...J0, done: false }
        return u === "y" ? { ...J0, say: `Yes, so $${tagged} = ${showX}$.` } : { ...J0, done: false, say: "Yes. Last, write it with $x$ in place of $y$." }
      }
      if (J.k !== "wrong") return J
      const own = w.all.length - 1, say = lines.length ? J.slip.say : /line above|You had|question has/.test(J.slip.say) ? `Write $y = ${small(tex(F))}$ first, then change one thing.` : J.slip.say
      return { ...J, show: undefined, slip: moved({ ...J.slip, say }, w.by, own) }
    },
    hintOf: (lines, was) => {
      if (!lines.length) return { k: "pick", say: `What do we call $${f}(x)$ first?`, right: "$y$", wrong: [{ t: "$x$", say: "$x$ is what goes in. We need a letter for what comes out." }], yes: "Yes, $y$ is what comes out.", end: "Write the function with $y = $ in front." }
      if (found(lines)) return { k: "pick", say: "The answer needs one change. Which one?", right: "Write $x$ in place of $y$", wrong: [{ t: "Divide again", say: "$x$ is on its own already." }], yes: `Yes, because it's $${tagged}$.`, end: "Copy the line with $x$ in it." }
      const w = way(lines), h = S[w.u].hintOf?.(w.all, was) ?? null
      return h && w.by && h.on !== undefined ? { ...h, on: h.on + w.by } : h
    },
    hint: Sc => { const ls = Sc.page!.lines; return ls.length && !found(ls) && !way(ls).by ? S[way(ls).u].hint?.(Sc) ?? false : false },
    begin: (lines, chose) => { if (!lines.length) return { v: "y=" }; if (found(lines)) return null; const w = way(lines); return S[w.u].begin(w.all, chose) },
    noWork: mine => mine.length === 1,
  }
}
