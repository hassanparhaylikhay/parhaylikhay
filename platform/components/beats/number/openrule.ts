/**
 * A question with a formula of its own on the open board: y is proportional
 * to x², a line through two points. The student writes the formula with a
 * letter for the number they don't know yet, puts in what the question gives,
 * finds that number, and uses the formula. The words are on the card, so the
 * board has no line of its own.
 *
 * Every line is read by what it says: a formula has to hold for every x, a
 * line with one letter left has to be true of the numbers in the question.
 * The lines can come in any order, and any of them can be left out. From a
 * line with one letter on, it is an equation to solve (opensolve.ts) or a sum
 * to work out (openexpr.ts), and those name the slips and ask the questions.
 */

import { type Env, letters, near, parse, small, tex, value } from "./openmath"
import { type Eq, alone, bareLine, eqOf, readLine, sameLine, sols } from "./openeq"
import { exprKind } from "./openexpr"
import { type Begun, type Hint, type Judged, type Kind, type Slip, type Span, mendAt, modelLine, padFor } from "./openkind"
import { solveKind } from "./opensolve"
import { numTex } from "./openline"
import type { Part } from "./openwords"

/** What is wanted: this letter, when the others are these. */
export interface Find { u: string; at: Record<string, string>; is: string; /** right as well (−4 beside 4) */ also?: string[] }
export interface Rule {
  /** the formula the words make, with a letter for each number that is not known yet: y=kx^{2} */
  rule: string
  /** what those numbers are: { k: "1÷2" }, or { k: "t÷4" } */
  is: Record<string, string>
  /** what the question gives: { x: "4", y: "8" } */
  pairs: Record<string, string>[]
  /** what it asks for, in order (none: the formula itself, with its numbers in) */
  finds: Find[]
  /** one good way to do it, line by line; [ ] is what the student is left to write when a line is started */
  model: string[]
  /** about the words, one after another; the last one leads on to writing the formula */
  parts: Part[]
  /** formulas students write by mistake, and what to say; `put`: said when the numbers went into one of these (# is the number that went in for x) */
  wrong?: { rule: string; say: string; put?: string }[]
  /** what the formula is called: "formula", "equation" */
  name?: string
  ops?: string[]
  vars?: string[]
  cols?: Record<string, string>
  /** wrong lines of this question, and what to say */
  slips?: { v: string; say: string }[]
  /** said when it is done, instead of "Yes, y = 4.5." */
  end?: string
  /** there is a table beside the pad: only the keys it needs */
  beside?: boolean
  /** this question's own hints, by what the last line is: "general", "rule", "k" (found) */
  hints?: Record<string, Hint>
}

/** What a line is: the formula with its letters, the formula with its numbers, a line to find one letter from, or a sum. */
type Sort = "general" | "rule" | "sum" | `one:${string}` | "mixed"
const YS = [1.7, 3.3, 5.2], TS = [1.9, 3.7]

export function ruleKind(W: Rule): Kind {
  const R = eqOf(W.rule), consts = Object.keys(W.is), both = [...new Set([...letters(R.l), ...letters(R.r)])].filter(l => !consts.includes(l)), name = W.name ?? "formula"
  const names = [...new Set(W.finds.map(f => f.u))], known = new Set([...consts, ...both, ...names])
  const model = W.model.map(modelLine), num = (t: string, env: Env) => value(parse(t)!, env)
  /** Numbers for a letter that stays (t), and with them the numbers this question hides. */
  const rests: Env[] = TS.map(t => { const e: Env = Object.fromEntries(Object.entries({ t, a: t + 0.4, n: t + 0.9, c: t + 1.3 }).filter(([l]) => !known.has(l))); return { ...e, ...Object.fromEntries(consts.map(k => [k, num(W.is[k], e)])) } })
  const other = both.find(l => { const b = R.l.k === "var" ? R.l.n : both[0]; return l !== b }) ?? both[1], lead = both.find(l => l !== other)!
  const pairAt = (p: Record<string, string>, e: Env): Env => ({ ...e, ...Object.fromEntries(Object.entries(p).map(([l, v]) => [l, num(v, e)])) })
  /** The formula at three places, for each of those. */
  const everywhere = (q: Eq = R): Env[] => rests.flatMap(e => YS.map(x => { const at = { ...e, [other]: x }; return { ...at, [lead]: sols(q, lead, at)[0] ?? NaN } }))
  const holds = (q: Eq, env: Env) => { const l = value(q.l, env), r = value(q.r, env); return Number.isFinite(l) && near(l, r, 1e-6) }
  const answers = (f: Find) => [f.is, ...(f.also ?? [])]
  const worlds: { env: (e: Env) => Env; find?: number }[] = [...W.pairs.map(p => ({ env: (e: Env) => pairAt(p, e) })), ...W.finds.flatMap((f, find) => answers(f).map(is => ({ find, env: (e: Env) => pairAt({ ...f.at, [f.u]: is }, e) })))]
  const lettersOf = (q: Eq) => [...new Set([...letters(q.l), ...letters(q.r)])].filter(l => known.has(l))
  const sortOf = (q: Eq): Sort => {
    const ls = lettersOf(q)
    if (!ls.length) return "sum"
    if (both.every(l => ls.includes(l))) return ls.some(l => consts.includes(l)) ? "general" : "rule"
    return ls.length === 1 ? `one:${ls[0]}` : "mixed"
  }
  const sortAt = (v: string): Sort => sortOf(eqOf(v.split("∨")[0]))
  const modelOf = (s: Sort) => model.filter(m => sortAt(m.full) === s)
  const t$ = (v: string) => `$${small(tex(parse(v)!))}$`, is$ = (l: string, v: string) => `$${l} = ${small(tex(parse(v)!))}$`
  const pair$ = (p: Record<string, string>) => Object.entries(p).map(([l, v]) => is$(l, v)).join(" and ")

  /** The lines about one letter that the last line belongs to: where they start. */
  const runOf = (lines: string[], u: string): number => { let k = lines.length; while (k > 0 && sortAt(lines[k - 1]) === `one:${u}` && !finished(lines[k - 1], u)) k--; return k }
  /** The question for one letter, from this line on. */
  const from = (first: string, u: string): Kind => { const m = modelOf(`one:${u}`).map(x => x.full); return solveKind({ eq: first, u, model: m.length > 1 && bareLine(m[0]) === bareLine(first) ? W.model.filter(x => sortAt(modelLine(x).full) === `one:${u}`).slice(1) : W.model.filter(x => sortAt(modelLine(x).full) === `one:${u}`).slice(-1) }) }
  const first = (u: string): string => modelOf(`one:${u}`)[0]?.full ?? `${u}=${W.is[u] ?? W.finds.find(f => f.u === u)?.is ?? "0"}`
  /** Is this letter found on this line, with nothing left to do to it? */
  function finished(v: string, u: string): boolean {
    const q = v.split("∨").map(p => alone(eqOf(p), u))
    return q.every(a => {
      if (!a) return false
      const text = typedOf(v, a), f = /^−?(\d+)÷(\d+)$/.exec(text)
      if (/^±?−?\d+(\.\d+)?$/.test(text)) return true
      if (f || /^±\d+÷\d+$/.test(text)) { const [p, d] = (f ?? /(\d+)÷(\d+)/.exec(text)!).slice(1).map(Number); return gcd(p, d) === 1 && d > 1 }
      const ls = [...letters(a.side)]
      return ls.length > 0 && /^[\da-zA-Z²]+(÷(\d+|[a-zA-Z]|\([\da-zA-Z²]+\)))?$/.test(text) && !reducible(text)
    })
  }
  /** The answers that are on the page, finished. */
  const doneOn = (lines: string[]) => W.finds.map(f => lines.some(v => sortAt(v) === `one:${f.u}` && finished(v, f.u)))
  const nextFind = (lines: string[]) => { const d = doneOn(lines); return W.finds.find((_, i) => !d[i]) }
  const isFound = (lines: string[], u: string) => lines.some(v => sortAt(v) === `one:${u}` && finished(v, u))

  /** What to do after a right line. */
  const goOn = (v: string, lines: string[], q: Eq): { say: string; done: boolean } => {
    const s = sortOf(q), all = [...lines, v], f = nextFind(all)
    if (s === "general") return { say: consts.every(k => isFound(lines, k)) ? `Yes. Put ${consts.map(k => is$(k, W.is[k])).join(" and ")} into it.` : `Yes, that's the ${name}. Now put in the numbers you know.`, done: false }
    if (s === "rule") return !W.finds.length ? { say: W.end ?? `Yes, that's the ${name}.`, done: true } : f ? { say: `Yes. Now put in ${pair$(f.at)}.`, done: false } : { say: "Yes.", done: false }
    if (s === "mixed") return { say: "Yes, that line is right. Go on.", done: false }
    const u = s.slice(4)
    if (!finished(v, u)) return { say: s === "sum" ? "Yes." : alone(q, u) ? "Yes. Now work it out." : `Yes. Now find $${u}$.`, done: false }
    const got = v.split("∨").map(p => { const e = p.indexOf("="), a = alone(eqOf(p), u)!, t = typedOf(p, a); void e; return `$${u} = ${/^−?\d+\.\d+$/.test(t) ? t.replace("−", "-") : small(tex(a.side))}$` }).join(" or ")
    if (consts.includes(u)) return { say: `Yes, ${got}. Now write the ${name} with ${consts.length > 1 ? "it" : `your $${u}$`}.`, done: false }
    return f ? { say: `Yes, ${got}. Now find $${f.u}$.`, done: false } : { say: W.end ?? `Yes, ${got}.`, done: true }
  }
  const slipOf = (say: string, v = "", right?: string, what = "putting numbers into the formula"): Judged => ({ k: "wrong", slip: { kind: "formula", what, say, ...(right ? mendAt(v, right) : {}) } })

  /** A line about one letter, wrong: did its numbers go into a wrong formula, or in the wrong places? */
  const badPut = (q: Eq, u: string, lines: string[]): string | null => {
    const W0 = consts.includes(u) ? W.pairs : W.finds.filter(f => f.u === u).map(f => f.at)
    const solo = alone(q, u), e = rests[0], mine = sols(q, u, without(e, u))
    const like = (X: Eq, at: Env) => {
      const env = without(at, u)
      const xs = sols(X, u, env)
      return xs.length > 0 && mine.length > 0 && mine.every(m => xs.some(x => near(x, m, 1e-6))) && (!!solo || sides(X, q, env, u))
    }
    const swapFor = (f: Record<string, string>) => { const [a, b] = both; return a in f && b in f ? { ...f, [a]: f[b], [b]: f[a] } : null }
    // (a letter the question has its own name for stands where the formula's own letter is)
    const asRule = (X: Eq): Eq => { const f = W.finds.find(x => x.u === u), l = f && both.find(b => !(b in f.at)); return l && l !== u ? renamed(X, l, u) : X }
    for (const p of W0) {
      const at = pairAt(p, e), sw = swapFor(p)
      for (const w of W.wrong ?? []) if (like(asRule(eqOf(w.rule)), at)) { const x = p[other]; if (w.put && x) return w.put.replaceAll("#", small(tex(parse(x)!))); if (!lines.some(l => sortAt(l) === "general")) return w.say }
      if (sw && like(asRule(R), pairAt(sw, e))) return `Wrong way round. The question says ${pair$(p)}.`
    }
    if (consts.includes(u)) for (const p of W.pairs) for (const f of W.finds) if (f.at[other] && like(R, pairAt({ ...p, [other]: f.at[other] }, e))) return `${is$(lead, p[lead])} goes with ${is$(other, p[other])}.`
    if (!consts.includes(u)) for (const p of W.pairs) { const rest = without(p, u); if (like(asRule(R), pairAt(rest, e))) return `That's the pair you were given. Now it's ${pair$(W.finds.find(f => f.u === u)!.at)}.` }
    return null
  }
  /** The right formula with one wrong number in it: which one. */
  const numberOff = (q: Eq, u: string, lines: string[]): string | null => {
    const p = consts.includes(u) ? W.pairs[0] : W.finds.find(f => f.u === u)?.at, seen: { x: number; n: Eq["l"] }[] = []
    if (!p || alone(q, u)?.side.k === "num") return null
    const e = pairAt(p, rests[0]), f = W.finds.find(x => x.u === u), gone = both.find(b => !(b in p)), X = f && gone && gone !== u ? renamed(R, gone, u) : R
    const look = (n: Eq["l"]) => {
      const x = value(n, {})
      if (Number.isFinite(x) && n.k !== "par") seen.push({ x, n })
      if (n.k === "sum") n.ts.forEach(t => { look(t.n); if (t.sg < 0) { const y = value(t.n, {}); if (Number.isFinite(y)) seen.push({ x: -y, n: { ...n, ts: [t] } }) } })
      else if (n.k === "mul") n.fs.forEach(look)
      else if (n.k === "div") { look(n.n); look(n.d) }
      else if (n.k === "pow" || n.k === "par" || n.k === "root") look(n.n)
    }
    look(q.l); look(q.r)
    for (const mine of sols(q, u, without(e, u))) for (const l of [...consts, ...both].filter(b => b !== u && b in e && lettersOf(X).includes(b) && !seen.some(y => near(y.x, e[b], 1e-6)))) {
      const zs = sols(X, l, without({ ...e, [u]: mine }, l)), z = seen.find(y => zs.some(x => near(x, y.x, 1e-6)))
      if (!z) continue
      const it = `$${small(tex(z.n))}$`
      return consts.includes(l) ? (isFound(lines, l) ? (/frac/.test(it) ? `You found ${is$(l, W.is[l])}. Use that here.` : `You found ${is$(l, W.is[l])}, not ${it}.`) : `That uses ${it} for $${l}$. Find $${l}$ from the pair you know first.`) : `The question says ${is$(l, p[l])}, not ${it}.`
    }
    return null
  }
  /** A number on its own, put back into the line it came from: what that comes to. */
  const putBack = (q: Eq, u: string, run: string[]): string | null => {
    const a = alone(q, u), v = [...run].reverse().find(l => !alone(eqOf(l), u)), X = v ? eqOf(v) : null
    if (a && !X && run.length) { const b = alone(eqOf(run[run.length - 1]), u); if (b && a.side.k === "div" && b.side.k === "div" && !letters(a.side).size && !letters(b.side).size) return `$${small(tex(a.side))}$ isn't the same as $${small(tex(b.side))}$.` }
    if (!a || !X || letters(a.side).size || letters(X.l).size + letters(X.r).size > 1) return null
    const [n, c] = letters(X.l).has(u) ? [X.l, X.r] : [X.r, X.l], x = value(a.side, {}), y = value(n, { [u]: x }), z = value(c, {})
    if (Number.isFinite(y) && Number.isFinite(z) && /frac/.test(tex(n))) return `With $${u} = ${small(tex(a.side))}$, it comes to $${numTex(Number(y.toFixed(3)))}$, not $${numTex(Number(z.toFixed(3)))}$.`
    return Number.isFinite(y) && Number.isFinite(z) ? `With $${u} = ${small(tex(a.side))}$, $${small(tex(n)).replace(/^([a-z])(?=\{?\d)/, "$1 \\times ")}$ is $${numTex(Number(y.toFixed(3)))}$, not $${numTex(Number(z.toFixed(3)))}$.` : null
  }
  /** A number on its own, put back into the formula: what it makes. */
  const tryOut = (q: Eq, u: string): string | null => {
    const a = alone(q, u), p = W.pairs[0]
    if (!a || !consts.includes(u) || !p || letters(a.side).size || consts.length > 1) return null
    const k = value(a.side, {}), at = pairAt({ [other]: p[other] }, { [u]: k }), y = sols(R, lead, at)[0]
    return Number.isFinite(k) && Number.isFinite(y) && !letters(parse(p[lead])!).size ? `With $${u} = ${small(tex(a.side))}$, $${lead}$ is $${numTex(Number(y.toFixed(3)))}$ when ${is$(other, p[other])}. It should be ${t$(p[lead])}.` : null
  }

  const judge = (typed0: string, lines: string[]): Judged => {
    const v = bareLine(typed0), L = readLine(v)
    if ("bad" in L) return { k: "calm", say: L.bad }
    if (lines.some(l => bareLine(l) === v)) return { k: "calm", say: "That line is already there. Go on from the last one." }
    const q = L.parts[0], s = sortOf(q), right = (): Judged => ({ k: "right", v, ...goOn(v, lines, q) })
    if (lettersOf(q).length === 0 && ![...letters(q.l), ...letters(q.r)].length) {
      const l = value(q.l, {}), r = value(q.r, {})
      if (!Number.isFinite(l) || !Number.isFinite(r)) return { k: "calm", say: "I can't read that line. Check it again." }
      if (!near(l, r, 1e-6)) return slipOf(`The left side comes to $${numTex(Number(l.toFixed(4)))}$, and the right side to $${numTex(Number(r.toFixed(4)))}$.`, v, undefined, "working out the numbers")
      const f = nextFind(lines), at = f && answers(f).some(x => !letters(parse(x)!).size && near(value(parse(x)!, {}), r, 1e-6))
      return { k: "right", v, say: at ? `Yes, so ${is$(f.u, f.is)}.` : "Yes, that's right.", done: !!at && W.finds.length === 1 }
    }
    if (s === "general" || s === "rule") {
      if (everywhere().every(e => holds(q, e))) return everywhere().every(e => holds(q, { ...e, [lead]: e[lead] * 1.3 + 0.7 })) ? { k: "calm", say: "Both sides are the same there. Go on from the last line." } : right()
      // (as it stands, or with the number the pair gives it)
      const w = (W.wrong ?? []).find(x => {
        const X = eqOf(x.rule), e0 = W.pairs[0] && consts.length === 1 ? pairAt(W.pairs[0], rests[0]) : null
        const k = e0 ? sols(X, consts[0], without(e0, consts[0]))[0] : undefined
        return sameLine(X, q) || everywhere(X).every(e => holds(q, e)) || (s === "rule" && k !== undefined && YS.every(x0 => { const at: Env = without({ ...e0, [consts[0]]: k, [other]: x0 }, lead); return holds(q, { ...at, [lead]: sols(X, lead, at)[0] ?? NaN }) }))
      })
      if (w) return slipOf(w.say, v, modelOf(s)[0]?.full, `writing the ${name}`)
      if (s === "rule" && consts.length === 1 && !isFound(lines, consts[0]) && YS.every(x => { const at: Env = { ...rests[0], [consts[0]]: 1, [other]: x }; return holds(q, { ...at, [lead]: sols(R, lead, at)[0] ?? NaN }) })) return slipOf(`There's a number in it too. We don't know it yet, so call it $${consts[0]}$.`, v, modelOf("general")[0]?.full, `writing the ${name}`)
      if (s === "rule") for (const p of W.pairs) {
        const e = pairAt(p, rests[0]), y = sols(q, lead, without(e, lead))[0]
        if (y !== undefined && !near(y, e[lead], 1e-6) && !letters(parse(p[lead])!).size) return slipOf(`Try ${is$(other, p[other])}. Yours makes $${lead} = ${numTex(Number(y.toFixed(3)))}$, not ${t$(p[lead])}.`, v, modelOf("rule")[0]?.full, `writing the ${name}`)
      }
      return slipOf("That doesn't match the words. Read them again.", v, modelOf(s)[0]?.full, `writing the ${name}`)
    }
    // (a line about the letter the question asks for has to be true where it asks, not at the pair it gives)
    const mineOnly = s.startsWith("one:") && W.finds.some(f => f.u === s.slice(4)), at = mineOnly ? worlds.filter(w => w.find !== undefined && W.finds[w.find].u === s.slice(4)) : worlds
    const fits = at.some(w => rests.every(e => L.parts.every(p => holds(p, w.env(e)))) ) || (L.parts.length > 1 && L.parts.every(p => at.some(w => rests.every(e => holds(p, w.env(e))))))
    if (s === "mixed" || s === "sum") return fits ? right() : slipOf("That doesn't follow. Try one step at a time.", v)
    const u = s.slice(4)
    // what the question says already
    if (alone(q, u) && !consts.includes(u) && !W.finds.some(f => f.u === u)) return { k: "calm", say: fits ? `The question gives that. Put it into the ${name}.` : `The question gives you $${u}$. Look at it again.` }
    const k = runOf(lines, u), run = lines.slice(k)
    if (fits) {
      // (the sum or the equation it came from says what is left to do to it)
      if (alone(q, u) && !finished(v, u)) { const J = delegate(run.length ? run : [first(u)], u, v, run.length ? k : null); if (J?.k === "right" && !J.done && !/one of them/.test(J.say)) return { ...J, v } }
      return right()
    }
    const own = W.slips?.find(x => { const X = readLine(bareLine(x.v)); return !("bad" in X) && sameLine(X.parts[0], q) })
    if (own) return slipOf(own.say, v)
    const put = badPut(q, u, lines), J = delegate(run.length ? run : [first(u)], u, v, run.length ? k : null)
    // (what the line it came from says is wrong with it comes first)
    // (with no line of its own on the page, a note about "the line above" would point at nothing)
    const exact = J?.k === "wrong" && !(!run.length && /line above|You had|question has/.test(J.slip.say)) && !/^Write the line before|^That doesn't follow|Work it out again|\$2a\$/.test(J.slip.say) ? J : null
    // (an answer on its own is put back, when all there is to say about it is that a number has changed)
    const back = exact && run.length && /Check that number|^Work out .* again|^The line above has \$[\d.]+\$, not \$[\d.]+\$/.test(exact.slip.say) ? (alone(q, u) ? putBack(q, u, run) : "That doesn't follow from the line above. Work it out again.") : null
    if (back) return slipOf(back, v, undefined, consts.includes(u) ? `finding $${u}$` : "working out the numbers")
    if (exact && run.length) return exact
    if (put) return slipOf(put, v)
    const off = run.length ? null : numberOff(q, u, lines)
    if (off) return slipOf(off, v)
    if (exact && lines.some(l => sortAt(l) === "general")) return exact
    const t = putBack(q, u, run) ?? (run.length ? null : tryOut(q, u))
    if (t) return slipOf(t, v, undefined, consts.includes(u) ? `finding $${u}$` : "working out the numbers")
    if (J?.k === "wrong" && run.length && !/^Write the line before|^That doesn't follow|\$2a\$/.test(J.slip.say)) return J
    return J?.k === "calm" ? J : { k: "wrong", slip: { kind: "other", say: alone(q, u) && finished(v, u) ? "Write the line with the numbers in it, and we'll find the slip." : `That doesn't fit. Check it against the ${name}.`, ...(alone(q, u) && finished(v, u) ? { fresh: "line" as const } : {}) } }
  }

  /** The judge of an equation or a sum, for these lines (`k`: where they start on the page; null: they aren't on it). */
  function delegate(run: string[], u: string, v: string, k: number | null): Judged | null {
    const off = (s: Slip): Slip => ({ ...s, what: s.what, links: k === null ? [] : s.links?.map(l => ({ ...l, from: l.from && { ...l.from, k: (l.from.k ?? run.length - 1) + k } })) })
    const S = sumOn(run, u)
    if (S) {
      const e = v.indexOf("=")
      if (v.slice(0, e) !== u || v.includes("∨")) return null
      const J = S.kind.judge(v.slice(e + 1), S.lines), by = (x: Span): Span => [x[0] + e + 1, x[1] + e + 1]
      if (J.k === "calm") return J
      if (J.k === "right") return { ...J, v: `${u}=${J.v}` }
      const s = J.slip
      return { ...J, show: undefined, slip: off({ ...s, caret: s.caret === undefined ? undefined : s.caret + e + 1, fresh: Array.isArray(s.fresh) ? by(s.fresh) : s.fresh, links: s.links?.map(l => ({ ...l, from: l.from && { ...l.from, at: by(l.from.at) }, to: l.to && by(l.to) })) }) }
    }
    const J = from(run[0], u).judge(v, run)
    return J.k === "wrong" ? { k: "wrong", slip: off(J.slip) } : J
  }
  /** u = a sum with only numbers in it: the sum, to work out. */
  function sumOn(run: string[], u: string): { kind: Kind; lines: string[] } | null {
    if (!run.every(l => l.startsWith(`${u}=`) && ![...l.slice(u.length + 1)].some(ch => /[a-zA-Z±∨]/.test(ch)))) return null
    const ls = run.map(l => l.slice(u.length + 1)), m = modelOf(`one:${u}`).map(x => x.full).filter(x => x.startsWith(`${u}=`)).map(x => x.slice(u.length + 1)).slice(-1)
    return { lines: ls, kind: exprKind({ from: ls[0], form: "number", model: m.length ? m : [ls[0]] }) }
  }

  const words = W.parts.reduceRight<Hint | undefined>((next, p) => ({ k: "pick", say: p.say, right: p.right, wrong: p.wrong, yes: p.yes, show: p.show, end: `Now write the ${name}.`, next }), undefined)
  /** (a root is not said as a power of 0.5) */
  const rooted = (h: Hint): Hint => JSON.parse(JSON.stringify(h).replace(/\{?([a-zA-Z])\}?\^\{0\.5\}/g, "\\\\sqrt{$1}")) as Hint
  const shift = (h: Hint, by: number, on: number): Hint => {
    const m = (x: Span): Span => [x[0] + by, x[1] + by], ar = <T extends { from: Span; to: Span }>(a?: T[]) => a?.map(x => ({ ...x, from: m(x.from), to: m(x.to) }))
    const line = h.on === undefined ? {} : { on: h.on + on }
    if (h.k === "tap") return { ...h, ...line, taps: h.taps.map(t => ({ ...t, at: m(t.at), next: t.next && shift(t.next, by, on) })), arrows: ar(h.arrows), next: h.next && shift(h.next, by, on) }
    return h.k === "pick" ? { ...h, ...line, ring: h.ring?.map(m), arrows: ar(h.arrows), next: h.next && shift(h.next, by, on) } : { ...h, ...line, ring: h.ring?.map(m), arrows: ar(h.arrows) }
  }
  /** What the student has to do next, by what is on the page. */
  const place = (lines: string[]): { at: "words" | "general" | "found" | "rule" | "one"; u?: string } => {
    if (!lines.length) return { at: "words" }
    const v = lines[lines.length - 1], s = sortAt(v)
    if (s.startsWith("one:")) { const u = s.slice(4); return !finished(v, u) ? { at: "one", u } : consts.includes(u) ? { at: "found", u } : { at: "rule" } }
    if (s === "general") return consts.every(k => isFound(lines, k)) ? { at: "found", u: consts[0] } : { at: "general" }
    return { at: lines.some(l => sortAt(l) === "rule") || consts.every(k => isFound(lines, k)) ? "rule" : "general" }
  }
  const hintOf = (lines: string[], was: string | null): Hint | null => {
    const p = place(lines), f = nextFind(lines), G = W.pairs[0]
    if (p.at === "words") return words ?? null
    if (p.at === "one") {
      const k = runOf(lines, p.u!), run = lines.slice(k), S = sumOn(run, p.u!), h = S ? S.kind.hintOf?.(S.lines, was) : from(run[0], p.u!).hintOf?.(run, was)
      return h ? shift(rooted(h), S ? p.u!.length + 1 : 0, k) : { k: "tell", say: "Work out the numbers in that line.", ring: [[0, lines[lines.length - 1].length]] }
    }
    const own = W.hints?.[p.at]
    if (own) return own
    if (p.at === "general") return { k: "pick", say: `Which numbers go into the ${name} first?`, right: pair$(G), wrong: f ? [{ t: pair$(f.at), say: `That's where we want $${f.u}$. First find $${consts[0]}$, from the pair you know.` }] : [{ t: is$(consts[0], "1"), say: `We don't know $${consts[0]}$ yet.` }], yes: "Yes, we know both of those.", end: `Put them into the ${name}.` }
    if (p.at === "found") return { k: "pick", say: `You know $${p.u}$ now. What do you do with it?`, right: `Put it in the ${name}`, wrong: [{ t: "It's the answer", say: f ? `The question wants $${f.u}$, not $${p.u}$.` : `The question wants the whole ${name}.` }], yes: `Yes, then the ${name} works for every pair.`, end: `Write the ${name} with your $${p.u}$.` }
    return f ? { k: "pick", say: `Now we want $${f.u}$. Which number goes in?`, right: pair$(f.at), wrong: [{ t: pair$(Object.fromEntries(Object.entries(G).filter(([l]) => l in f.at || f.u === l).slice(0, 1))), say: "That's from the pair you've used already." }].filter(w => w.t !== pair$(f.at)), yes: "Yes.", end: `Put it into the ${name}.` } : null
  }
  const startOf = (m: { full: string; begun: Begun } | undefined): Begun | null => (!m ? null : m.begun.v ? m.begun : { v: m.full.slice(0, m.full.indexOf("=") + 1) })
  const vars = W.vars ?? [...new Set([lead, other, ...consts, ...names, ...[W.rule, ...W.model].flatMap(v => [...v].filter(c => /[a-zA-Z]/.test(c)))])]
  const ops = [...new Set(["÷", "×", ...(W.ops ?? [])])]
  // (beside a table the pad has a column of its own, eight keys wide at most)
  const beside = [["7", "8", "9", ...vars], ["4", "5", "6", "−", ...ops, "="], ["1", "2", "3", "0", ".", "back", "go"]]
  return {
    first: [], vars, ops, keys: W.beside ? beside : padFor(vars, ops), model: model.map(m => m.full),
    cols: { [other]: "#00abfa", [lead]: "#ff4670", ...Object.fromEntries(consts.map(k => [k, "#fff067"])), ...W.cols },
    longest: ["That doesn't match the words. Read them again.", ...(W.wrong ?? []).map(w => w.say)],
    answers: lines => { const d = lines.map((_, k) => k).filter(k => W.finds.some(f => sortAt(lines[k]) === `one:${f.u}` && finished(lines[k], f.u))); return d.length ? d : [lines.length - 1] },
    judge,
    hintOf,
    hint: S => { const ls = S.page!.lines, p = place(ls); return p.at === "one" && !sumOn(ls.slice(runOf(ls, p.u!)), p.u!) ? from(ls[runOf(ls, p.u!)], p.u!).hint?.(S) ?? false : false },
    begin: (lines, chose) => {
      const p = place(lines), f = nextFind(lines)
      if (p.at === "words") return startOf(model[0])
      if (p.at === "one") { const k = runOf(lines, p.u!), run = lines.slice(k); return sumOn(run, p.u!) ? { v: `${p.u}=` } : from(run[0], p.u!).begin(run, chose) }
      if (p.at === "general") return startOf(modelOf(`one:${consts.find(k => !isFound(lines, k))}`)[0])
      if (p.at === "found") return startOf(modelOf("rule")[0] ?? (f ? modelOf(`one:${f.u}`)[0] : undefined))
      return f ? startOf(modelOf(`one:${f.u}`)[0]) : null
    },
    noWork: mine => mine.length === 1 && !(!W.finds.length && sortAt(mine[0]) === "rule"),
  }
}

/** These numbers, but not this letter's. */
const without = <T,>(e: Record<string, T>, u: string): Record<string, T> => Object.fromEntries(Object.entries(e).filter(([l]) => l !== u))
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
/** The value a letter is given, as it is typed. */
const typedOf = (v: string, a: { from: number; to: number }) => { const p = v.split("∨").find(x => a.to <= x.length) ?? v; return p.slice(a.from, a.to) }
/** 6t over 4: a number still goes into both. */
const reducible = (t: string) => { const [p, d] = t.split("÷").map(x => /^\(?(\d+)/.exec(x)?.[1]); return !!p && !!d && gcd(Number(p), Number(d)) > 1 }
/** The same equation, with another letter in the place of this one. */
function renamed(q: Eq, l: string, u: string): Eq {
  const go = (n: Eq["l"]): Eq["l"] => {
    switch (n.k) {
      case "num": return n
      case "var": return n.n === l ? { ...n, n: u } : n
      case "sum": return { ...n, ts: n.ts.map(t => ({ ...t, n: go(t.n) })) }
      case "mul": return { ...n, fs: n.fs.map(go) }
      case "div": return { ...n, n: go(n.n), d: go(n.d) }
      case "pow": return { ...n, n: go(n.n), e: go(n.e) }
      case "par": case "root": case "fn": return { ...n, n: go(n.n) }
    }
  }
  return { ...q, l: go(q.l), r: go(q.r) }
}
/** Do both sides come to the same as these, whatever u is? (either way round) */
function sides(X: Eq, q: Eq, env: Env, u: string): boolean {
  const at = [1.3, 2.9].map(x => ({ ...env, [u]: x })), eq = (a: Eq["l"], b: Eq["l"]) => at.every(e => near(value(a, e), value(b, e), 1e-6))
  return (eq(X.l, q.l) && eq(X.r, q.r)) || (eq(X.l, q.r) && eq(X.r, q.l))
}
