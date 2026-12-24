/**
 * Two equations with two letters on the open board.
 *
 * The student may do it any way: get rid of either letter, multiply one line
 * or both, or write one letter in terms of the other and put that in. A line
 * is right when the question's two answers fit it, whichever lines it came
 * from. The question's lines are named (1) and (2), and each new line with
 * both letters gets the next number, as on paper.
 *
 * A wrong line is compared with the usual slips on the lines it could have
 * come from: one term not multiplied, the numbers added when the letters were
 * taken away, terms that do not cancel yet, 42 for 4 × 2. With one letter left
 * it is an equation like any other, so openeq.ts reads it and openlinear.ts
 * asks about it.
 *
 * In a question in words the student makes the two equations first. Nothing
 * here draws anything: it asks the board to (openboard.ts).
 */

import type { Scene } from "./scene"
import { type Item, bare, held, itemN, itemsOf, letters, monoN, monoTex, near, numTex, ratio, small, spanOf, tex, value } from "./openmath"
import { type Eq, type Read, WHAT, alone, asLinear, bareLine, did, eqOf, hintEq, judgeEq, readLine, truthOf } from "./openeq"
import { lcm } from "./openslips"
import { type Begun, type Hint, type Kind, type Link, type Slip, type Span, mendAt, modelLine, padFor } from "./openkind"
import { linearBegin, linearHint, numberAt } from "./openlinear"
import type { Part } from "./openwords"
import { after, askPick, askTap, handBack, idsAt, inPhrase, putBack, putIn, ring, rings, runHint, speak, untap, wrongNow } from "./openboard"

/** The words of a question: what each sentence makes, and what to ask a student who can't start. */
export interface Sentences {
  /** the two equations, in the order of the sentences */
  eqs: [string, string]
  /** what the two letters count: cards and envelopes */
  things: [string, string]
  /** small questions about each sentence, one after another */
  parts: [Part[], Part[]]
}
export interface Pair {
  /** the question's equations, as they would be typed (left out: the student makes them from the words) */
  eqs?: [string, string]
  words?: Sentences
  /** the two letters: the first is blue, the second pink */
  vars?: [string, string]
  /** one good way to do it, line by line */
  model: string[]
  /** what the two answers mean in the question: said last */
  end?: string
}

type W = 0 | 1
const other = (w: W): W => (w === 0 ? 1 : 0)
/** A line, as ax + by = c. */
type Three = [number, number, number]
interface Ln { k: number; v: string; q: Eq; n: Three }
/** A smaller question about a wrong line; its places are in the lines above. */
interface Ask { say: string; ring: { k: number; at: Span }[]; right: string; wrong: { t: string; say: string }[]; yes: string; end?: string }
interface Miss { slip: Slip; ask?: Ask; show?: (S: Scene, then: (S: Scene) => void) => void }

/** What to check next time, after a slip of each kind. */
const LATER = {
  join: "adding the lines, or taking one away", scale: "multiplying every term", put: "putting the first number back in",
  gone: "making the terms match first", sub: "brackets when you put one letter into the other line", words: "turning the words into equations",
}
const other1 = (say: string): Slip => ({ kind: "other", say })
const LOST = other1("That doesn't follow. Try one step at a time.")

const int = (x: number) => near(x, Math.round(x))
/** A term, as KaTeX and as it is typed: −2y. */
const T = (c: number, l: string) => monoTex({ c, e: { [l]: 1 } })
const typeNum = (x: number): string => { const [p, q] = ratio(x), t = int(x) ? String(Math.round(Math.abs(x))) : near(x, Number(x.toFixed(4))) ? String(Number(Math.abs(x).toFixed(4))) : `${Math.abs(p)}÷${q}`; return `${x < 0 ? "−" : ""}${t}` }
const typeTerm = (c: number, l: string) => `${c < 0 ? "−" : ""}${near(Math.abs(c), 1) ? "" : typeNum(Math.abs(c))}${l}`
const plus = (t: string) => (t.startsWith("−") ? t : `+${t}`)
/** Two things added, or one taken from the other: −2y − (−2y). */
const sum = (a: string, b: string, add: boolean) => `${a} ${add ? "+" : "-"} ${held(b)}`
/** What one line was multiplied by to make another (null: it wasn't). */
const times = (from: Three, to: Three): number | null => { const i = from.findIndex(c => !near(c, 0)), m = to[i] / from[i]; return Math.abs(m) > 1e-9 && from.every((c, j) => near(c * m, to[j])) ? m : null }

export function pairKind(E: Pair): Kind {
  const V = E.vars ?? ["x", "y"], F = E.words, eqs = E.eqs ?? F!.eqs
  const cache = new Map<string, Omit<Ln, "k"> | null>()
  /** A line as ax + by = c (null: it can't be read, or it isn't one). */
  const read = (v0: string, k: number): Ln | null => {
    const v = bareLine(v0)
    let L = cache.get(v)
    if (L === undefined) {
      const r = readLine(v), q = "bad" in r || r.parts.length > 1 ? null : r.parts[0], n = q && three(q)
      L = q && n ? { v, q, n } : null
      cache.set(v, L)
    }
    return L && { ...L, v: v0, k }
  }
  const three = (q: Eq): Three | null => {
    const f = (x: number, y: number) => { const e = { [V[0]]: x, [V[1]]: y }; return value(q.l, e) - value(q.r, e) }
    const o = f(0, 0), a = f(1, 0) - o, b = f(0, 1) - o, z = (x: number) => (Math.abs(x) < 1e-9 ? 0 : x)
    return [o, a, b].every(Number.isFinite) && [[2, 3], [-1.7, 0.6]].every(([x, y]) => near(f(x, y), a * x + b * y + o)) ? [z(a), z(b), z(-o)] : null
  }
  const [Q1, Q2] = eqs.map((v, k) => read(v, k)!), D = Q1.n[0] * Q2.n[1] - Q2.n[0] * Q1.n[1]
  const SOL: [number, number] = [(Q1.n[2] * Q2.n[1] - Q2.n[2] * Q1.n[1]) / D, (Q1.n[0] * Q2.n[2] - Q2.n[0] * Q1.n[2]) / D]
  const fits = (L: Ln) => near(L.n[0] * SOL[0] + L.n[1] * SOL[1], L.n[2], 1e-6)

  /** A letter on its own on one side: is that its value, and is it in its simplest form? */
  const valueIn = (v: string, u: W): Read | null => {
    const q = read(v, 0)?.q
    if (!q || !alone(q, V[u])) return null
    const eq = `${V[u]}+1=${typeNum(SOL[u] + 1)}`
    return judgeEq(v, [eq], { eq, u: V[u] }, truthOf(eq, V[u]))
  }
  /** The lines so far that are right: with both letters, with one, and where each letter was found. */
  const state = (lines: string[]) => {
    const all = lines.map(read).filter((L): L is Ln => !!L && fits(L)), both = all.filter(L => L.n[0] && L.n[1])
    const one = [0, 1].map(u => all.filter(L => L.n[u] && !L.n[1 - u])) as [Ln[], Ln[]]
    const got = one.map((ls, u) => ls.find(L => { const r = valueIn(L.v, u as W); return r?.k === "right" && r.done }) ?? null) as [Ln | null, Ln | null]
    return { all, both, one, got }
  }
  type St = ReturnType<typeof state>
  /** The number a two-letter line is known by. */
  const numberOf = (lines: string[], k: number) => lines.slice(0, k + 1).filter(v => { const L = read(v, 0); return !!L && !!L.n[0] && !!L.n[1] }).length
  const nameOf = (lines: string[], k: number): string | null => { const L = read(lines[k], k); return L && L.n[0] && L.n[1] ? `(${numberOf(lines, k)})` : null }
  /** The terms of a line that have this letter in them (2: its plain numbers), wherever they stand. */
  const termsOf = (L: Ln, w: 0 | 1 | 2): Item[] => [L.q.l, L.q.r].flatMap(s => itemsOf(s)).filter(t => { const m = t.sg === 0 ? null : monoN(itemN(t)), ls = m && Object.keys(m.e); return !!m && !!ls && (w === 2 ? !ls.length && !near(m.c, 0) : ls.length === 1 && ls[0] === V[w]) })
  const at = (L: Ln, w: 0 | 1 | 2) => termsOf(L, w).map(t => ({ k: L.k, at: spanOf(t) as Span }))
  const ids = (S: Scene, L: Ln, w: 0 | 1 | 2) => at(L, w).flatMap(x => idsAt(S, x.k, x.at))
  const linksTo = (froms: Ln[], line: Ln, w: 0 | 1 | 2) => { const to = termsOf(line, w)[0]; return froms.flatMap(L => at(L, w)).map(from => ({ from, to: to && (spanOf(to) as Span) })) }

  // ── a line that is right ───────────────────────────────────────────────

  function right(v: string, L: Ln, st: St, lines: string[]): { k: "calm"; say: string } | { k: "right"; v: string; say: string; done: boolean } {
    const yes = (say: string, done = false) => ({ k: "right" as const, v, say, done })
    if (L.n[0] && L.n[1]) {
      for (const P of [...st.both].reverse()) {
        const m = times(P.n, L.n)
        if (m === null) continue
        const n = Math.abs(m)
        if (near(n, 1)) return yes(did(P.q, L.q, V[1] && alone(L.q, V[1]) ? V[1] : V[0]))
        return yes(n > 1 ? `Yes. Every term is multiplied by $${numTex(n)}$.` : `Yes. Every term is divided by $${numTex(1 / n)}$.`)
      }
      return yes("That's true, but both letters are still there.")
    }
    const u: W = L.n[0] ? 0 : 1, w = other(u)
    if (st.got[u]) return { k: "calm", say: st.got[w] ? `You have $${V[u]}$ already.` : `You have $${V[u]}$ already. Now find $${V[w]}$.` }
    const val = valueIn(v, u)
    if (val) {
      if (val.k === "calm") return val
      if (val.k === "right" && val.done) {
        const own = alone(L.q, V[u])!
        // (a rounded first value would make the second one come out wrong)
        if (!st.got[w] && !near(value(own.side, {}), SOL[u])) return { k: "calm", say: `Keep it exact, so that $${V[w]}$ comes out right. Write a fraction.` }
        return yes(st.got[w] ? val.say : `${val.say} Now find $${V[w]}$.`, !!st.got[w])
      }
      if (val.k === "right") return yes(val.say)
    }
    if (st.one[u].length) {
      const J = chain(v, st.one[u], u)
      if (J.k !== "wrong") return J.k === "calm" ? J : yes(J.say)
    }
    if (st.got[w]) return yes(`Yes, the $${numTex(SOL[w])}$ is in. Now find $${V[u]}$.`)
    return yes(lines.some(l => { const P = read(l, 0); return !!P && !!alone(P.q, V[w]) }) ? `Yes. Only $${V[u]}$ is left now.` : `Yes. The $${V[w]}$ terms are gone.`)
  }
  /** A line with one letter, read against the ones like it. */
  const chain = (v: string, base: { v: string }[], u: W) => judgeEq(v, base.map(L => L.v), { eq: base[0].v, u: V[u] }, truthOf(base[0].v, V[u]))

  // ── a line that is wrong ───────────────────────────────────────────────

  /** What was wrong in an equation with one letter, about the lines on the page (`where`: a place in line k of those as it is on the page). */
  function named(J: Read, where: (k: number | undefined, at: Span) => { k: number; at: Span }, lines: string[]): Miss | null {
    if (J.k !== "wrong" || J.slip.kind === "other") return null
    const links = J.slip.links?.map(l => ({ ...l, from: l.from && where(l.from.k, l.from.at) })), k = links?.find(l => l.from && l.from.k !== lines.length - 1)?.from?.k, n = k === undefined ? null : nameOf(lines, k)
    return { slip: { ...J.slip, links, say: k === undefined ? J.slip.say : J.slip.say.replace(/^(The line above|It) has/, n ? `Line ${n} has` : "It has") } }
  }
  /** How many of its terms a line has from another, each on the same side. */
  const shared = (L: Ln, M: Ln | null) => (M ? ([L.q.l, L.q.r] as const).reduce((n, s, i) => { const had = itemsOf([M.q.l, M.q.r][i]).map(t => monoN(itemN(t))); return n + itemsOf(s).filter(t => { const m = monoN(itemN(t)), j = m ? had.findIndex(h => !!h && near(h.c, m.c) && Object.keys(h.e).join() === Object.keys(m.e).join()) : -1; if (j >= 0) had.splice(j, 1); return j >= 0 }).length }, 0) : 0)
  /** A line with a letter's value in it, worked out, and where each of its terms stands in the line itself. */
  function withValue(L: Ln, w: W): { v: string; where: (at: Span) => Span } {
    const bits: { a: number; b: number; at: Span }[] = []
    let v = ""
    for (const s of [L.q.l, L.q.r]) {
      if (s === L.q.r) v += "="
      itemsOf(s).forEach((t, i) => {
        const m = monoN(itemN(t)), own = m && Object.keys(m.e).join() === V[w] ? typeNum(m.c * SOL[w]) : `${t.sg < 0 ? "−" : ""}${L.v.slice(t.n.a, t.n.b)}`, a = v.length
        v += i ? plus(own) : own
        bits.push({ a, b: v.length, at: spanOf(t) as Span })
      })
    }
    return { v, where: at0 => { const on = bits.filter(b => b.a < at0[1] && b.b > at0[0]).map(b => b.at); return on.length ? [Math.min(...on.map(x => x[0])), Math.max(...on.map(x => x[1]))] : [0, L.v.length] } }
  }

  /** A line with the other letter written in place of one, and where each part of that stands on the page. */
  function withLine(B: Ln, A: Ln, w: W): { v: string; where: (at: Span) => { k: number; at: Span } } | null {
    const t = termsOf(B, w)[0], own = alone(A.q, V[w])
    if (!t || !own) return null
    const [a, b] = spanOf(t) as Span, c = monoN(itemN(t))!.c, first = a === 0 || B.v[a - 1] === "=", h = `${c < 0 ? "−" : first ? "" : "+"}${near(Math.abs(c), 1) ? "" : typeNum(Math.abs(c))}(`, E1 = A.v.slice(own.from, own.to), v = `${B.v.slice(0, a)}${h}${E1})${B.v.slice(b)}`, i0 = a + h.length, i1 = i0 + E1.length
    return { v, where: ([p, q]) => (p >= i0 && q <= i1 ? { k: A.k, at: [own.from + p - i0, own.from + q - i0] } : { k: B.k, at: q <= a ? [p, q] : p > i1 ? [p - (i1 + 1) + b, q - (i1 + 1) + b] : [a, b] }) }
  }

  /** Two lines put together so that a letter goes, the slips that can happen, and what each makes: p of the letter that stays is r. */
  interface Made { p: number; r: number; say: string; what: string; kind: string; links: Link[]; ask?: Ask }
  function joins(st: St, u: W, line: Ln, lines: string[]): { slips: Made[]; near: { p: number; r: number; num: Made; let: Made }[] } {
    const w = other(u), U = V[u], X = V[w], slips: Made[] = [], close: { p: number; r: number; num: Made; let: Made }[] = []
    const pairs = st.both.flatMap((A, i) => st.both.slice(i + 1).map(B => [A, B] as const)).filter(([A, B]) => times(A.n, B.n) === null).reverse()
    const nm = (L: Ln) => `(${numberOf(lines, L.k)})`
    const opts = (rightTex: string, ws: { t: string; say: string }[]) => ws.filter((x, i) => x.t !== `$${rightTex}$` && ws.findIndex(y => y.t === x.t) === i).slice(0, 2)
    for (const [A0, B0] of pairs) for (const [A, B] of [[A0, B0], [B0, A0]] as const) {
      const a = Math.abs(A.n[w]), b = Math.abs(B.n[w]), whole = int(a) && int(b), l = near(a, b) ? a : whole ? lcm(Math.round(a), Math.round(b)) : 0
      const add = Math.sign(A.n[w]) !== Math.sign(B.n[w])
      if (add && A !== A0) continue
      const ask = (say: string, ring: Ask["ring"], good: string, wrong: { t: string; say: string }[], yes: string, end?: string): Ask => ({ say, ring, right: `$${good}$`, wrong: opts(good, wrong), yes, end })
      if (l) {
        const [ma, mb] = [l / a, l / b], P = A.n.map(c => c * ma) as Three, R = B.n.map(c => c * mb) as Three, go = (x: number, y: number, how = add) => (how ? x + y : x - y)
        const p = go(P[u], R[u]), r = go(P[2], R[2]), nums = sum(numTex(P[2]), numTex(R[2]), add), lets = sum(T(P[u], U), T(R[u], U), add), linkN = linksTo([A, B], line, 2), linkL = linksTo([A, B], line, u)
        const askN = ask(`What is $${nums}$?`, [...at(A, 2), ...at(B, 2)], numTex(r), [{ t: `$${numTex(go(P[2], R[2], !add))}$`, say: `That's $${sum(numTex(P[2]), numTex(R[2]), !add)}$.` }, { t: `$${numTex(-r)}$`, say: "The number is right. Check its sign." }], `Yes, it's $${numTex(r)}$.`)
        const askL = ask(`What is $${lets}$?`, [...at(A, u), ...at(B, u)], T(p, U), [{ t: `$${T(go(P[u], R[u], !add), U)}$`, say: `That's $${sum(T(P[u], U), T(R[u], U), !add)}$.` }, { t: `$${T(-p, U)}$`, say: "The number is right. Check its sign." }], `Yes, it's $${T(p, U)}$.`)
        const numMade = (say: string, r1: number, q = askN): Made => ({ p, r: r1, say, what: LATER.join, kind: "number", links: linkN, ask: q }), letMade = (say: string, p1: number): Made => ({ p: p1, r, say, what: LATER.join, kind: "xterms", links: linkL, ask: askL })
        const did1 = add ? "added" : "took away", plain = ma === 1 && mb === 1
        if (!near(p, 0)) {
          // (a negative number first: its own words say more than which way the column went)
          if (!add && R[2] < 0) slips.push(numMade(`Taking away $${numTex(R[2])}$ is the same as adding $${numTex(-R[2])}$.`, P[2] + R[2]))
          if (add && R[2] < 0 && P[2] >= 0) slips.push(numMade(`Adding $${numTex(R[2])}$ makes it smaller.`, P[2] - R[2]))
          slips.push(numMade(add ? `You added the $${U}$ terms, so add the numbers too.` : `You took the $${U}$ terms away, so take the numbers away too.`, go(P[2], R[2], !add)))
          if (!add && R[u] < 0) slips.push(letMade(`Taking away $${T(R[u], U)}$ is the same as adding $${T(-R[u], U)}$.`, P[u] + R[u]))
          slips.push(letMade(`You ${did1} the numbers, so ${add ? "add" : "take away"} the $${U}$ terms too.`, go(P[u], R[u], !add)))
          if (!add) slips.push(numMade(`Take them away in the same order, $${nums}$.`, -r))
          // a line multiplied in the head, but not all of it
          if (!plain) for (const [L, m, k] of [[A, ma, 0], [B, mb, 1]] as const) if (m !== 1) {
            const c = numTex(L.n[2]), say = `Line ${nm(L)} is multiplied by $${numTex(m)}$, so its $${c}$ is too.`, N1: Three = k ? P : (L.n as Three), N2: Three = k ? (L.n as Three) : R
            slips.push({ ...numMade(say, go(N1[2], N2[2])), what: LATER.scale, kind: "multiply", ask: ask(`What is $${numTex(m)} \\times ${held(c)}$?`, at(L, 2), numTex(m * L.n[2]), [{ t: `$${numTex(m + L.n[2])}$`, say: `That's $${numTex(m)} + ${held(c)}$.` }, { t: `$${numTex(-m * L.n[2])}$`, say: "Check its sign." }], `Yes, so use $${numTex(m * L.n[2])}$ for line ${nm(L)}.`) })
          }
          if (!plain) { const t = sum(T(P[w], X), T(R[w], X), !add), c = T(go(P[w], R[w], !add), X); slips.push({ p: go(P[u], R[u], !add), r: go(P[2], R[2], !add), say: `$${t}$ is $${c}$, so $${X}$ hasn't gone. ${add ? "Add the lines." : "Take one away."}`, what: LATER.join, kind: "gone", links: [...at(A, w), ...at(B, w)].map(from => ({ from })) }) }
          close.push({ p, r, num: numMade(`Work out $${nums}$ again.`, r), let: letMade(`Work out $${lets}$ again.`, p) })
        }
      }
      // the letter crossed out though its terms do not cancel
      for (const how of [true, false]) {
        const c = how ? A.n[w] + B.n[w] : A.n[w] - B.n[w], p = how ? A.n[u] + B.n[u] : A.n[u] - B.n[u], r = how ? A.n[2] + B.n[2] : A.n[2] - B.n[2]
        if (near(c, 0) || near(p, 0) || (how && A !== A0)) continue
        const t = sum(T(A.n[w], X), T(B.n[w], X), how), match = near(a, b)
        slips.push({
          p, r, say: `$${t}$ is $${T(c, X)}$, so $${X}$ hasn't gone. ${match ? (how ? "Take one away." : "Add the lines.") : "Make them match first."}`, what: match ? LATER.join : LATER.gone, kind: "gone", links: [...at(A, w), ...at(B, w)].map(from => ({ from })),
          ask: ask(`What is $${t}$?`, [...at(A, w), ...at(B, w)], T(c, X), [{ t: "$0$", say: match ? `$${sum(T(A.n[w], X), T(B.n[w], X), !how)}$ is $0$. This one isn't.` : "They only make $0$ when the numbers in front match." }], `Yes, so $${X}$ is still there.`, match ? (how ? "Take one line away instead." : "Add the lines instead.") : "Multiply a line first, so they match."),
        })
      }
    }
    return { slips, near: close }
  }

  /** One letter was written in terms of the other, and put in without its brackets. */
  function putSlips(st: St, u: W): Made[] {
    const w = other(u), out: Made[] = []
    for (const A of st.both) {
      const own = alone(A.q, V[w]) ?? null, side = own && bare(own.side)
      if (!own || !side || itemsOf(side).length < 2) continue
      const ms = itemsOf(side).map(t => monoN(itemN(t)))
      for (const B of st.both) for (const [side1, t] of [[1, itemsOf(B.q.l)], [-1, itemsOf(B.q.r)]].flatMap(([k, ts]) => (ts as Item[]).filter(x => termsOf(B, w).some(y => y.n === x.n)).map(x => [k as number, x] as const))) {
        const b = monoN(itemN(t))!.c
        if (times(A.n, B.n) !== null || near(b, 1) || ms.some(m => !m)) continue
        // the first term of it is multiplied, and the rest is left as it was
        const part = (which: "u" | "n") => side1 * ms.reduce((t1, m, i) => t1 + ((Object.keys(m!.e).length ? "u" : "n") === which ? m!.c * (i ? 1 : b) : 0), 0)
        const E1 = small(tex(side))
        out.push({ p: B.n[u] + part("u"), r: B.n[2] - part("n"), say: near(b, -1) ? `The minus goes with all of $${E1}$. Put it in brackets.` : `The $${numTex(b)}$ multiplies all of $${E1}$. Put it in brackets.`, what: LATER.sub, kind: "bracket", links: [...at(B, w).map(from => ({ from })), { from: { k: A.k, at: [own.from, own.to] as Span } }] })
      }
    }
    return out
  }

  function wrongOf(v: string, L: Ln, st: St, lines: string[]): Miss {
    const made = (m: Made): Miss => ({ slip: { kind: m.kind, what: m.what, say: m.say, links: m.links }, ask: m.ask })
    if (!L.n[0] && !L.n[1]) return { slip: { kind: "gone", what: LATER.join, say: "Both letters have gone. Only one of them should go.", fresh: "line" } }
    if (L.n[0] && L.n[1]) return wrongBoth(v, L, st, lines) ?? { slip: LOST }

    const u: W = L.n[0] ? 0 : 1, w = other(u), own = alone(L.q, V[u]), is = (p: number, r: number) => near(L.n[2] / L.n[u], r / p, 1e-6) && (!!own || near(Math.abs(L.n[u]), Math.abs(p)))
    // the value that was found, in the place of the other letter
    if (st.got[u]) {
      const x = SOL[u], P = st.both.find(A => near(L.n[2] / L.n[u], (A.n[2] - A.n[w] * x) / A.n[u], 1e-6))
      if (P && !st.got[w]) return { slip: { kind: "put", what: LATER.put, say: `The $${numTex(x)}$ is $${V[u]}$. Put it in place of $${V[u]}$, not $${V[w]}$.`, links: at(P, u).map(from => ({ from })) } }
      return { slip: LOST }
    }
    // one letter already: what is wrong is in the step from there
    if (st.one[u].length) { const m = named(chain(v, st.one[u], u), (k, a) => ({ k: st.one[u][k ?? st.one[u].length - 1].k, at: a }), lines); if (m) return m }
    // only the sign is wrong: that is true whatever made it
    if (own && near(value(own.side, {}), -SOL[u])) return { slip: { kind: "sign", what: WHAT.sign, say: "The number is right. Check its sign.", fresh: [own.from, own.to] } }
    if (st.got[w]) {
      const x = SOL[w], X = numTex(x)
      if (!st.one[u].length) {
        // (a letter on its own came from one of the question's lines, not from a multiplied one)
        const from = own ? st.both.filter(P => P.k < 2) : st.both
        const on = (P: Ln, t: Item) => itemsOf(P.q.l).some(y => y.n === t.n), beside = (P: Ln, a: 0 | 1 | 2, b: 0 | 1 | 2) => termsOf(P, a).some(s => termsOf(P, b).some(t => on(P, s) === on(P, t))), across = (P: Ln, a: 0 | 1 | 2, b: 0 | 1 | 2) => termsOf(P, a).some(s => termsOf(P, b).some(t => on(P, s) !== on(P, t)))
        const stays = (P: Ln) => (beside(P, w, u) ? beside(L, 2, u) : across(L, 2, u))
        const cands: { n: number; P: Ln; say: string; sign?: boolean; c: number }[] = from.flatMap(P => termsOf(P, w).flatMap(t => {
          const c = monoN(itemN(t))!.c, C = numTex(c), ct = T(c, V[w]), by = `${C} \\times ${held(X)}`, whole = int(c) && int(x) && x >= 0, side = itemsOf(P.q.l).includes(t) ? 1 : -1
          const put = (n: number, say: string, sign?: boolean) => ({ n: (n - c * x) * side, P, say, sign, c })
          if (near(Math.abs(c), 1)) return [put(-c * x, `Check the sign. $${ct}$ is $${c < 0 && x < 0 ? `-(${X})` : numTex(c * x)}$ now.`, true)]
          return [
            ...(whole ? [put(Number(`${Math.round(c)}${Math.round(x)}`), `$${ct}$ means $${by}$, not $${Math.round(c)}${Math.round(x)}$.`)] : []),
            put(c + x, `$${ct}$ means $${by}$, so multiply.`), put(x, `$${ct}$ means $${by}$, so use the $${C}$ as well.`), put(c, `Put the $${X}$ in as well. $${ct}$ means $${by}$.`), put(-c * x, `Check the sign of $${by}$.`, true),
          ]
        })).filter(c => !near(c.n, 0))
        const hit = (c: (typeof cands)[number]) => is(c.P.n[u], c.P.n[2] - c.P.n[w] * x - c.n)
        const about = (c: (typeof cands)[number]): Miss => ({
          slip: { kind: "put", what: LATER.put, say: c.say, links: linksTo([c.P], L, 2).map(l => ({ ...l, from: at(c.P, w)[0] })) },
          ask: near(Math.abs(c.c), 1) ? undefined : { say: `What is $${numTex(c.c)} \\times ${held(X)}$?`, ring: at(c.P, w), right: `$${numTex(c.c * x)}$`, wrong: [{ t: `$${numTex(c.c + x)}$`, say: `That's $${numTex(c.c)} + ${held(X)}$.` }, { t: `$${numTex(-c.c * x)}$`, say: c.c < 0 && x < 0 ? "A negative times a negative is positive." : c.c * x < 0 ? "One of them is negative, so the answer is negative." : "Both are positive, so the answer is positive." }].filter((o, i, all) => o.t !== `$${numTex(c.c * x)}$` && all.findIndex(y => y.t === o.t) === i), yes: `Yes, it's $${numTex(c.c * x)}$.`, end: "Now write the whole line." },
        })
        const plain = cands.find(c => (stays(c.P) || !c.sign) && hit(c))
        if (plain) return about(plain)
        // the line with the number in it, read as an equation of its own
        const tries = from.map(P => { const M = withValue(P, w); return { m: named(chain(v, [M], u), (_k, a) => ({ k: P.k, at: M.where(a) }), lines), like: (near(Math.abs(L.n[u]), Math.abs(P.n[u])) ? 1 : 0) + (near(L.n[u], P.n[u]) ? 1 : 0) + 3 * shared(L, read(M.v, 0)) } }).filter(t => t.m && t.like).sort((x, y) => y.like - x.like)
        const best = own ? (new Set(tries.map(t => t.m!.slip.say)).size === 1 ? tries[0] : undefined) : tries.find(t => t.like)
        if (best?.m && best.m.slip.kind !== "copy") return best.m
        const sign = cands.find(c => c.sign && hit(c))
        if (sign) return about(sign)
        if (best?.m) return best.m
      }
      if (own) return { slip: { ...other1(`Those two numbers don't both fit. Find $${V[u]}$ again.`), what: LATER.put, fresh: [own.from, own.to] }, show: showBoth(v, L, st, u, own) }
      return { slip: LOST }
    }
    // one letter was written in terms of the other: the line that makes, with its brackets, read as an equation of its own
    const puts = putSlips(st, u).filter(m => is(m.p, m.r))
    if (puts.length && (!own || new Set(puts.map(m => m.say)).size === 1)) return made(puts[0])
    const swaps = st.both.filter(A => A.k > 1 && alone(A.q, V[w])).flatMap(A => st.both.filter(B => times(A.n, B.n) === null).flatMap(B => { const M = withLine(B, A, w), m = M && named(chain(v, [M], u), (_k, a) => M.where(a), lines); return m ? [m] : [] }))
    if (swaps.length && (!own || new Set(swaps.map(m => m.slip.say)).size === 1)) return swaps[0]
    // two lines put together
    const J = joins(st, u, L, lines), all = J.slips.filter(m => is(m.p, m.r) || (m.kind === "gone" && !own && is(m.p, -m.r)))
    if (all.length && (!own || new Set(all.map(m => m.say)).size === 1 || all[0].kind === "gone")) return made(all[0])
    if (!own) for (const c of J.near) {
      const over = near(L.n[u], c.p) ? 1 : near(L.n[u], -c.p) ? -1 : 0
      if (over) return made({ ...c.num, ...(near(L.n[2] * over, -c.r) ? { say: "The number is right. Check its sign.", kind: "sign", what: WHAT.sign } : {}) })
      if (!near(c.r, 0) && near(Math.abs(L.n[2]), Math.abs(c.r))) return made(c.let)
    }
    if (own) {
      const x = L.n[2] / L.n[u], ys = [Q1, Q2].map(q => (q.n[2] - q.n[u] * x) / q.n[w])
      if (ys.every(y => numTex(y).length < 7 || !numTex(y).includes("frac")) && st.both[0]?.k === 0) return { slip: { ...other1(`If $${V[u]}$ is $${numTex(x)}$, line (1) gives $${V[w]} = ${numTex(ys[0])}$ but line (2) gives $${numTex(ys[1])}$.`), what: LATER.join, fresh: [own.from, own.to], links: [{ from: { k: 0, at: [0, lines[0].length] } }, { from: { k: 1, at: [0, lines[1].length] } }] } }
    }
    return { slip: own ? { ...other1("Write the line before it, and we'll find the slip."), fresh: "line" } : LOST }
  }

  /** A wrong line that still has both letters: one of the lines multiplied, or rearranged, or two of them put together. */
  function wrongBoth(v: string, L: Ln, st: St, lines: string[]): Miss | null {
    const names = [`$${V[0]}$ terms`, `$${V[1]}$ terms`, "numbers"], nm = (P: Ln) => `line (${numberOf(lines, P.k)})`, part = (P: Ln, i: number) => (i < 2 ? T(P.n[i], V[i]) : numTex(P.n[2]))
    // every term multiplied (or divided) but one
    for (const P of st.both) {
      const rs = P.n.map((c, i) => (near(c, 0) ? (near(L.n[i], 0) ? null : NaN) : L.n[i] / c)), known = rs.map((r, i) => ({ r, i })).filter((x): x is { r: number; i: number } => x.r !== null)
      for (const { r: m } of known) {
        if (!Number.isFinite(m) || near(Math.abs(m), 1) || near(m, 0) || !(int(m) || int(1 / m))) continue
        const odd = known.filter(x => !near(x.r, m)), crossed = !!alone(L.q, V[0]) || !!alone(L.q, V[1]), up = Math.abs(m) > 1, n = numTex(up ? Math.abs(m) : Math.abs(1 / m)), does = up ? "Multiply" : "Divide"
        if (odd.length === 1 && known.length === 3 && !(crossed && near(odd[0].r, -m))) {
          const i = odd[0].i as 0 | 1 | 2, was = part(P, i), prod = up ? `${n} \\times ${held(was)}` : `${was} \\div ${n}`, good = part({ ...P, n: P.n.map(c => c * m) as Three }, i), flip = part({ ...P, n: P.n.map(c => -c * m) as Three }, i), r = odd[0].r
          const say = near(r, 1) ? `${does} the $${was}$ by $${n}$ as well.` : near(r, -m) ? `Check the sign. $${prod}$ is ${(P.n[i] < 0) === (m < 0) ? "positive" : "negative"}.` : `Work out $${prod}$ again.`
          return {
            slip: { kind: "multiply", what: LATER.scale, say, links: linksTo([P], L, i), ...(termsOf(L, i)[0] ? { caret: spanOf(termsOf(L, i)[0])[1] } : {}) },
            ask: { say: `What is $${prod}$?`, ring: at(P, i), right: `$${good}$`, wrong: [{ t: `$${was}$`, say: `That's still the same. ${does} it by $${n}$.` }, { t: `$${flip}$`, say: "The number is right. Check its sign." }], yes: `Yes, it's $${good}$.`, end: "Now write the whole line." },
          }
        }
        if (odd.length === 2 && known.length === 3 && odd.every(x => near(x.r, 1)) && up) return { slip: { kind: "multiply", what: LATER.scale, say: `Multiply every term of ${nm(P)} by $${n}$, not only the $${part(P, known.find(x => near(x.r, m))!.i)}$.`, links: odd.flatMap(x => linksTo([P], L, x.i as 0 | 1 | 2)) } }
      }
    }
    // a letter on its own, and the number that multiplied it is only gone
    for (const u of [0, 1] as const) { const own = alone(L.q, V[u]), P = own && st.both.find(A => !near(Math.abs(A.n[u]), 1) && [1, -1].some(g => near(L.n[1 - u] / L.n[u], (g * A.n[1 - u]) * Math.sign(A.n[u])) && near(L.n[2] / L.n[u], (g * A.n[2]) * Math.sign(A.n[u])))); if (P) return { slip: { kind: "divide", what: WHAT.divide, say: `The $${numTex(Math.abs(P.n[u]))}$ multiplies $${V[u]}$, so divide the other side by it.`, links: at(P, u).map(from => ({ from })) } } }
    // a line of its own with a term moved, or one thing copied wrongly
    const alike = (P: Ln) => Math.max(...P.n.map((d, j) => (near(d, 0) ? 0 : P.n.filter((c, i) => near(Math.abs(c * L.n[j]), Math.abs(L.n[i] * d))).length))), u: W = alone(L.q, V[1]) ? 1 : 0
    const near1 = st.both.filter(P => alike(P) >= 2).sort((a, b) => alike(b) - alike(a))
    for (const P of near1) { const m = named(judgeEq(v, [P.v], { eq: P.v, u: V[u] }, truthOf(P.v, V[u])), (_k, a) => ({ k: P.k, at: a }), lines); if (m) return m }
    // two lines put together with both letters still there, and one column wrong
    for (const A of st.both) for (const B of st.both) for (const add of [true, false]) {
      if (A === B || times(A.n, B.n) !== null || (add && A.k > B.k)) continue
      const M = A.n.map((c, i) => (add ? c + B.n[i] : c - B.n[i])), odd = [0, 1, 2].filter(i => !near(M[i], L.n[i]))
      if (odd.length === 1) { const i = odd[0] as 0 | 1 | 2, now = near(L.n[i], add ? A.n[i] - B.n[i] : A.n[i] + B.n[i]); return { slip: { kind: "number", what: LATER.join, say: now ? `You ${add ? "added" : "took away"} the others, so ${add ? "add" : "take away"} the ${names[i]} too.` : `Work out $${sum(part(A, i), part(B, i), add)}$ again.`, links: linksTo([A, B], L, i) } } }
    }
    return null
  }

  /** Both numbers go back into one of the question's lines, and its two sides come out different. */
  const showBoth = (v: string, L: Ln, st: St, u: W, own: { side: Parameters<typeof value>[0]; from: number; to: number }): Miss["show"] => (S, then) => {
    const w = other(u), x = value(own.side, {}), env = { [V[u]]: x, [V[w]]: SOL[w] }, P = st.both.find(A => A.k < 2) ?? st.both[0], g = st.got[w]!
    putBack(S, P.v, { [V[u]]: { tex: inPhrase(v.slice(own.from, own.to)), src: idsAt(S, S.page!.lines.length, [own.from, own.to]) }, [V[w]]: { tex: numTex(SOL[w]), src: idsAt(S, g.k, numberAt(g.v)) } }, { l: value(P.q.l, env), r: value(P.q.r, env) }, then, `Let's put both numbers into line (${numberOf(S.page!.lines, P.k)}).`)
  }

  // ── the equations in the words ─────────────────────────────────────────

  function forming(v: string, L: Ln, lines: string[]): Read {
    const had = lines.map(read), i0 = eqs.findIndex((_, i) => !had.some(H => H && times([Q1, Q2][i].n, H.n) !== null)), i = Math.max(0, i0), Qs = [Q1, Q2]
    const is = Qs.findIndex(q => times(q.n, L.n) !== null)
    if (!L.n[0] || !L.n[1]) return { k: "calm", say: fits(L) && (L.n[0] || L.n[1]) ? "That's right, but the question wants the two equations first." : `Each sentence makes an equation with both $${V[0]}$ and $${V[1]}$ in it.` }
    if (is >= 0) return had.some(H => H && times(Qs[is].n, H.n) !== null) ? { k: "calm", say: "You have that one already. Now the other sentence." } : { k: "right", v, say: lines.length ? "Yes. Now solve the two equations." : `Yes, that's the ${is ? "second" : "first"} sentence. Now the other one.`, done: false }
    const slip = (say: string, q = Qs[i]): Read => ({ k: "wrong", slip: { kind: "words", what: LATER.words, say, ...mendAt(v, q.v) } })
    for (const q of [Qs[i], Qs[1 - i]]) {
      const [a, b, c] = q.n, [p, r, s] = L.n, two = `$${numTex(a)}$ ${F!.things[0]} is $${T(a, V[0])}$, and $${numTex(b)}$ ${F!.things[1]} is $${T(b, V[1])}$.`
      if (near(p, b) && near(r, a) && !near(a, b)) return slip(two, q)
      if (near(p, a) && near(r, b)) return slip(near(s, Qs[q === Q1 ? 1 : 0].n[2]) ? "That total is in the other sentence." : "The left side is right. Check the total.", q)
      if (near(s, c) && near(p, a)) return slip(`Check how many ${F!.things[1]} there are.`, q)
      if (near(s, c) && near(r, b)) return slip(`Check how many ${F!.things[0]} there are.`, q)
    }
    return slip("That doesn't match the words. Read them again.")
  }
  const made = (lines: string[]) => !F || lines.length >= 2

  // ── what to do next ────────────────────────────────────────────────────

  type Step =
    | { k: "one"; u: W } | { k: "put"; w: W } | { k: "sub"; A: Ln; B: Ln; w: W } | { k: "cross"; L: Ln; t: Item; /** the other equation, as it stands */ B: Ln }
    | { k: "join"; A: Ln; B: Ln; w: W } | { k: "scale"; A: Ln; B: Ln; w: W; m: number; /** what both terms become */ l: number; two: boolean }
  /** Its letters on one side, and its number on the other. */
  const neat = (L: Ln) => [[L.q.l, L.q.r], [L.q.r, L.q.l]].some(([a, b]) => itemsOf(a).length === 2 && itemsOf(a).every(t => letters(t.n).size === 1) && !letters(b).size && itemsOf(b).length === 1)
  function next(lines: string[], chose: string | null): Step | null {
    const st = state(lines)
    if (st.got[0] && st.got[1]) return null
    for (const w of [0, 1] as const) if (st.got[w]) return st.one[other(w)].length ? { k: "one", u: other(w) } : { k: "put", w }
    const ones = ([0, 1] as const).filter(u => st.one[u].length).sort((a, b) => st.one[b].at(-1)!.k - st.one[a].at(-1)!.k)
    if (ones.length) return { k: "one", u: ones[0] }
    // one letter in terms of the other
    const end = st.both.at(-1)
    if (end && end.k > 1) for (const w of [1, 0] as const) { const B = st.both.find(b => times(end.n, b.n) === null); if (alone(end.q, V[w]) && B) return { k: "sub", A: end, B, w } }
    const of = (q: Ln) => st.both.filter(L => times(q.n, L.n) !== null), [As, Bs] = [Q1, Q2].map(q => of(q).filter(neat))
    for (const [q, xs, ys] of [[Q1, As, Bs], [Q2, Bs, As]] as const) if (!xs.length) {
      const L = of(q).at(-1), B = ys.at(-1) ?? of(q === Q1 ? Q2 : Q1).at(-1)
      if (!L || !B) return null
      const [a, b] = [L.q.l, L.q.r].map(itemsOf), t = b.find(x => letters(x.n).size) ?? a.find(x => !letters(x.n).size)
      return t ? { k: "cross", L, t, B } : null
    }
    const cost = (a: number, b: number) => { const [x, y] = [Math.abs(a), Math.abs(b)]; return near(x, y) ? 0 : int(x / y) || int(y / x) ? 1 + Math.max(x, y) / 1000 : 2 + (int(x) && int(y) ? lcm(Math.round(x), Math.round(y)) : x * y) / 1000 }
    const best = As.flatMap(A => Bs.flatMap(B => ([1, 0] as const).map(w => ({ A, B, w, c: cost(A.n[w], B.n[w]) - (chose === String(w) ? 3 : 0) })))).sort((x, y) => x.c - y.c || y.A.k + y.B.k - x.A.k - x.B.k)[0]
    const { A, B, w } = best, [a, b] = [A, B].map(L => Math.abs(L.n[w]))
    if (near(a, b)) return { k: "join", A, B, w }
    const l = int(a) && int(b) ? lcm(Math.round(a), Math.round(b)) : Math.max(a, b), up = near(l, a) ? B : A
    return { k: "scale", A: up, B: up === A ? B : A, w, m: l / Math.abs(up.n[w]), l, two: !near(l, a) && !near(l, b) }
  }

  /** The lines the next step is made from. */
  function using(lines: string[], chose: string | null): number[] {
    if (!made(lines)) return lines.map((_, k) => k)
    const Z = next(lines, chose), found = state(lines).got.flatMap(L => (L ? [L.k] : []))
    if (!Z) return [0, 1, ...found]
    if (Z.k === "one") return []
    return Z.k === "put" ? [0, 1, ...found] : Z.k === "sub" ? [0, 1, Z.A.k] : Z.k === "cross" ? [Z.L.k, Z.B.k] : [Z.A.k, Z.B.k]
  }
  let used: { key: string; ks: number[] } | null = null
  const uses = (lines: string[], chose: string | null) => { const key = `${lines.join("\n")}|${chose}`; if (used?.key !== key) used = { key, ks: using(lines, chose) }; return used.ks }

  /** The smaller question for the step the student is on. */
  function asks(S: Scene): boolean {
    const P = S.page!, lines = P.lines, st = state(lines), Z = next(lines, P.chose), name = (L: Ln) => `line (${numberOf(lines, L.k)})`, clear = (S2: Scene) => { S2.choice = null; S2.boxes = [] }
    if (!Z) return false
    const line = (L: Ln) => idsAt(S, L.k, [0, L.v.length])
    if (Z.k === "one") {
      const ls = st.one[Z.u], end = ls.at(-1)!
      if (plainLine(end.v, Z.u)) return linearHint(S, V[Z.u], { at: ls.map(L => L.k) })
      const h: Hint | null = hintEq(end.v, { eq: end.v, u: V[Z.u] }, truthOf(end.v, V[Z.u]))
      if (h) runHint(S, h, end.k)
      return !!h
    }
    if (Z.k === "put") {
      const w = Z.w, x = SOL[w], X = numTex(x), Ls = st.both.filter(L => L.k < 2)
      askTap(S, `Which line will you put $${V[w]} = ${X}$ into?`, Ls.map(L => ({ key: String(L.k), ids: line(L) })), (S2, key) => {
        const L = Ls.find(A => String(A.k) === key)!, c = monoN(itemN(termsOf(L, w)[0]))!.c, by = `${numTex(c)} \\times ${held(X)}`, good = numTex(c * x)
        P.chose = key
        untap(S2)
        ring(S2, ids(S2, L, w))
        if (near(Math.abs(c), 1)) { speak(S2, `Good. The $${V[w]}$ there is $${X}$.`); after(S2, 2, S3 => handBack(S3, `Write ${name(L)} with $${good.startsWith("-") ? `(${good})` : good}$ in place of $${T(c, V[w])}$.`)); return }
        askPick(S2, `Good. What is $${T(c, V[w])}$ when $${V[w]}$ is $${X}$?`, `$${good}$`, [...(int(c) && int(x) && x >= 0 ? [{ t: `$${Math.round(c)}${Math.round(x)}$`, say: `$${T(c, V[w])}$ means $${by}$.` }] : [{ t: `$${numTex(-c * x)}$`, say: c < 0 && x < 0 ? "A negative times a negative is positive." : c * x < 0 ? "One of them is negative, so the answer is negative." : "Check its sign." }]), { t: `$${numTex(c + x)}$`, say: `That's $${numTex(c)} + ${held(X)}$.` }].filter((o, i, all) => o.t !== `$${good}$` && all.findIndex(y => y.t === o.t) === i), `Yes, it's $${good}$.`, `Now write ${name(L)} with the $${good}$ in it.`)
      })
      return true
    }
    if (Z.k === "sub") {
      const { A, B, w } = Z, own = alone(A.q, V[w])!, E1 = small(tex(bare(own.side)))
      askTap(S, `Which line will you put this into, in place of $${V[w]}$?`, [Q1, Q2].map(q => ({ key: String(q.k), ids: line(q) })), (S2, key) => {
        if (Number(key) !== B.k) { speak(S2, "That's the line it came from. Use the other one."); return }
        untap(S2)
        rings(S2, [ids(S2, B, w), idsAt(S2, A.k, [own.from, own.to])])
        const b = monoN(itemN(termsOf(B, w)[0]))!.c, inn = near(b, 1) ? `(${E1})` : near(b, -1) ? `-(${E1})` : `${numTex(b)}(${E1})`, out = `${near(b, 1) ? "" : near(b, -1) ? "-" : numTex(b)}${E1}`
        askPick(S2, `What does the $${T(b, V[w])}$ become?`, `$${inn}$`, [{ t: `$${out}$`, say: `It needs brackets, so that all of $${E1}$ is ${b < 0 && near(b, -1) ? "taken away" : "multiplied"}.` }], "Yes, with brackets round it.", "Now write the whole line.")
      })
      return true
    }
    if (Z.k === "cross") {
      const tt = T0(Z.t), c = tt.startsWith("-") ? `+${tt.slice(1)}` : `-${tt}`
      ring(S, idsAt(S, Z.L.k, spanOf(Z.t) as Span))
      askPick(S, `Move the $${tt}$ across in ${name(Z.L)}. What does it become?`, `$${c}$`, [{ t: `$${tt.startsWith("-") ? tt : `+${tt}`}$`, say: "It changes its sign when it crosses the $=$." }], `Yes, it becomes $${c}$.`, "Now write your line.")
      return true
    }
    const { A, B, w } = Z, pairOf = (x: W) => [A, B].map(L => T(L.n[x], V[x])), both = (S2: Scene, x: W) => rings(S2, [A, B].map(L => ids(S2, L, x)))
    const taps = ([0, 1] as const).flatMap(x => [A, B].map(L => ({ key: `${x}${L.k}`, ids: ids(S, L, x) })))
    if (Z.k === "join") {
      const add = Math.sign(A.n[w]) !== Math.sign(B.n[w]), [s, t] = pairOf(w)
      askTap(S, "Which terms match, so that one letter can go? Tap one.", taps, (S2, key) => {
        const x = Number(key[0]) as W
        if (!near(Math.abs(A.n[x]), Math.abs(B.n[x]))) { const [a, b] = pairOf(x); speak(S2, `$${a}$ and $${b}$ don't match.`); return }
        untap(S2)
        both(S2, w)
        askPick(S2, `They are $${s}$ and $${t}$. Add the lines, or take one away?`, add ? "Add them" : "Take one away", [{ t: add ? "Take one away" : "Add them", say: `$${sum(s, t, !add)}$ is $${T(add ? A.n[w] - B.n[w] : A.n[w] + B.n[w], V[w])}$, so $${V[w]}$ would still be there.` }], `Yes. $${sum(s, t, add)}$ is $0$.`, "Now write the line you get.")
      })
      return true
    }
    const M = Z, end = () => `Now write ${name(M.A)} with every term multiplied by $${numTex(M.m)}$.`
    /** What to multiply by, once the letter is chosen. */
    const by = (S2: Scene, L: Ln, k: number, to: number, last: string, then?: (S: Scene) => void) => {
      const c = L.n[M.w], good = numTex(k), wrongs = [k + 1, k === 2 ? 4 : k - 1].filter(n => n > 1 && n !== k)
      ring(S2, ids(S2, L, M.w))
      askPick(S2, `What do you multiply ${name(L)} by, to make $${T(Math.sign(c) * to, V[M.w])}$?`, `$${good}$`, wrongs.map(n => ({ t: `$${numTex(n)}$`, say: `$${numTex(n)} \\times ${held(T(c, V[M.w]))}$ is $${T(n * c, V[M.w])}$.` })), `Yes, $${good} \\times ${held(T(c, V[M.w]))}$ is $${T(k * c, V[M.w])}$.`, last, undefined, then)
    }
    const ask2 = (S2: Scene) => {
      if (!M.two) { by(S2, M.A, M.m, M.l, end()); return }
      const [s, t] = [M.A, M.B].map(L => T(Math.abs(L.n[M.w]), V[M.w])), a = Math.abs(M.A.n[M.w]), b = Math.abs(M.B.n[M.w])
      both(S2, M.w)
      askPick(S2, `What can $${s}$ and $${t}$ both become?`, `$${T(M.l, V[M.w])}$`, [{ t: `$${T(a + b, V[M.w])}$`, say: `$${numTex(a)}$ doesn't go into $${numTex(a + b)}$.` }, { t: `$${T(Math.max(a, b), V[M.w])}$`, say: `$${numTex(Math.min(a, b))}$ doesn't go into $${numTex(Math.max(a, b))}$.` }], `Yes, both go into $${numTex(M.l)}$.`, "", undefined, S3 => { clear(S3); by(S3, M.A, M.m, M.l, end()) })
    }
    // (a line has been multiplied already, so the letter is settled)
    if ([A, B].some(L => [Q1, Q2].every(q => !near(Math.abs(times(q.n, L.n) ?? 0), 1)))) { ask2(S); return true }
    askTap(S, "No terms match yet. Which letter will you get rid of?", taps, (S2, key) => {
      const x = Number(key[0]) as W, Y = next(lines, String(x))
      if (Y?.k === "scale" && Y.two && !M.two) { speak(S2, `That works, but the $${V[other(x)]}$ terms need less multiplying.`); return }
      P.chose = String(x)
      untap(S2)
      clear(S2)
      if (Y?.k === "scale") Object.assign(M, Y)
      ask2(S2)
    })
    return true
  }
  const T0 = (t: Item) => { const m = monoN(itemN(t)); return m ? monoTex(m) : small(tex(itemN(t))) }
  /** A line openlinear.ts can ask about. */
  const plainLine = (v: string, u: W) => { const q = asLinear(v, V[u]); return !!q && !alone(eqOf(v), V[u]) && [...q.L, ...q.R].every(t => !t.bracket) }

  /** The next line, started. */
  function begins(lines: string[], chose: string | null): Begun | null {
    const Z = next(lines, chose), st = state(lines)
    if (!Z) return null
    /** A line without one of its terms, the cursor where that was (`by`: with this there instead, the cursor so far into it). */
    const without = (L: Ln, t: Item, by = "", at1 = 0): Begun => { const [a, b] = spanOf(t), first = a === 0 || L.v[a - 1] === "=", put = by && !first ? plus(by) : by; return { v: L.v.slice(0, a) + put + L.v.slice(b), at: a + at1 + (put.length - by.length) } }
    if (Z.k === "one") {
      const end = st.one[Z.u].at(-1)!
      if (plainLine(end.v, Z.u)) return linearBegin(end.v, null, V[Z.u])
      const t = [end.q.l, end.q.r].flatMap(s => itemsOf(s)).find(x => !letters(x.n).size && bare(x.n).k !== "num")
      return alone(end.q, V[Z.u]) ? { v: `${V[Z.u]}=` } : t ? without(end, t) : null
    }
    if (Z.k === "put") { const L = st.both.find(A => A.k === Number(chose ?? 0)) ?? st.both[0]; return without(L, termsOf(L, Z.w)[0]) }
    if (Z.k === "sub") { const t = termsOf(Z.B, Z.w)[0], c = monoN(itemN(t))!.c, h = `${c < 0 ? "−" : ""}${near(Math.abs(c), 1) ? "" : typeNum(Math.abs(c))}()`; return without(Z.B, t, h, h.length - 1) }
    if (Z.k === "cross") return { v: `${typeTerm(Z.L.n[0], V[0])}${plus(typeTerm(Z.L.n[1], V[1]))}=` }
    if (Z.k === "scale") return { v: `${typeTerm(Z.A.n[0] * Z.m, V[0])}${plus(typeTerm(Z.A.n[1] * Z.m, V[1]))}=` }
    const { A, B, w } = Z, u = other(w), p = Math.sign(A.n[w]) !== Math.sign(B.n[w]) ? A.n[u] + B.n[u] : Math.abs(A.n[u] - B.n[u])
    return near(p, 0) ? null : { v: `${typeTerm(p, V[u])}=` }
  }

  // ── the kind ───────────────────────────────────────────────────────────

  const hintsIn = (parts: Part[]) => parts.reduceRight<Hint | undefined>((then, p) => ({ k: "pick", say: p.say, right: p.right, wrong: p.wrong, yes: p.yes, end: "Now write the equation.", next: then }), undefined) ?? null
  const missing = (lines: string[]) => { const had = lines.map(read); return Math.max(0, [Q1, Q2].findIndex(q => !had.some(H => H && times(q.n, H.n) !== null))) }
  return {
    first: E.eqs ? [...E.eqs] : [], hold: 2, uses, nameOf, vars: V, ops: ["÷", "×"], keys: padFor(V, ["÷", "×"]), cols: { [V[0]]: "#00abfa", [V[1]]: "#ff4670" }, model: E.model.map(m => modelLine(m).full),
    longest: [`If $${V[0]}$ is $0.5$, line (1) gives $${V[1]} = -1.5$ but line (2) gives $-3.5$.`, "That doesn't follow. Try one step at a time."],
    judge: (typed, lines) => {
      const v = bareLine(typed), r = readLine(v)
      if ("bad" in r) return { k: "calm", say: r.bad }
      const L = read(v, lines.length), st = state(lines), again = lines.findIndex(l => bareLine(l) === v)
      if (!L) return { k: "wrong", slip: LOST }
      if (again >= 0) {
        const name = nameOf(lines, again), w = st.got[0] ? 0 : 1
        return { k: "calm", say: name ? (st.got[w] ? `That's line ${name}. Put $${numTex(SOL[w])}$ in place of $${V[w]}$.` : `That's line ${name} again. Write the next one.`) : "That line is already there. Go on from the last one." }
      }
      if (!made(lines)) return forming(v, L, lines)
      if (!L.n[0] && !L.n[1] && !L.n[2]) return { k: "calm", say: st.both.some(P => P.k > 1 && (alone(P.q, V[0]) || alone(P.q, V[1]))) ? "Both sides are the same. Put it into the other line instead." : "Both sides are the same there, so it tells us nothing new." }
      if (fits(L) || valueIn(v, L.n[0] ? 0 : 1)?.k === "right") return right(v, L, st, lines)
      const val = !(L.n[0] && L.n[1]) && (L.n[0] || L.n[1]) ? valueIn(v, L.n[0] ? 0 : 1) : null
      if (val?.k === "calm" || (val?.k === "wrong" && val.slip.kind === "round")) return val
      return { k: "wrong", ...wrongOf(v, L, st, lines) }
    },
    hintOf: lines => (made(lines) ? null : hintsIn(F!.parts[missing(lines)])),
    hint: S => {
      const P = S.page!, was = wrongNow(S)
      if (!made(P.lines)) return false
      if (was) {
        const v = bareLine(was.v), L = read(v, P.lines.length), q = L && wrongOf(v, L, state(P.lines), P.lines).ask
        if (q) { rings(S, q.ring.map(x => idsAt(S, x.k, x.at))); askPick(S, q.say, q.right, q.wrong, q.yes, q.end ?? "Now write the whole line."); return true }
      }
      return asks(S)
    },
    begin: (lines, chose) => {
      if (made(lines)) return begins(lines, chose)
      const q = [Q1, Q2][missing(lines)]
      return { v: `${typeTerm(q.n[0], V[0])}+=${typeNum(q.n[2])}`, at: typeTerm(q.n[0], V[0]).length + 1 }
    },
    answers: lines => state(lines).got.flatMap(L => (L ? [L.k] : [])),
    noWork: mine => mine.every(v => { const q = read(v, 0)?.q; return !!q && (!!alone(q, V[0]) || !!alone(q, V[1])) }),
    prove: (S, end) => {
      const lines = S.page!.lines, st = state(lines), [gx, gy] = st.got
      if (!gx || !gy) { after(S, 1.2, end); return }
      // the line the second letter was not found from
      const u: W = gx.k > gy.k ? 0 : 1, w = other(u), T1 = st.one[u][0], like = [0, 1].map(k => { const L = read(lines[k], k)!, r = L.n[2] - L.n[w] * SOL[w]; return near(T1.n[2] / T1.n[u], r / L.n[u]) ? shared(T1, read(withValue(L, w).v, 0)) : -1 }), used = like[0] > like[1] ? 0 : like[1] > like[0] ? 1 : null
      const P = read(lines[used === 0 ? 1 : 0], used === 0 ? 1 : 0)!, vals = [gx, gy].map(g => value(alone(g.q, V[g === gx ? 0 : 1])!.side, {})), env = { [V[0]]: vals[0], [V[1]]: vals[1] }, sides = { l: value(P.q.l, env), r: value(P.q.r, env) }
      if (!near(sides.l, sides.r)) { after(S, 1.2, end); return }
      const put = (g: Ln) => ({ tex: inPhrase(g.v.slice(...numberAt(g.v))), src: idsAt(S, g.k, numberAt(g.v)) })
      after(S, 0.3, S2 => speak(S2, used === null ? `Check both numbers in line (${P.k + 1}).` : `You used line (${used + 1}) last, so check in line (${P.k + 1}).`))
      after(S, 1.3, S2 => putIn(S2, P.v, { [V[0]]: put(gx), [V[1]]: put(gy) }, sides, (S3, C) => { speak(S3, `Both sides are $${numTex(C.l)}$, so both numbers are right.`); if (!E.end) { after(S3, 1.2, end); return } after(S3, 3.4, S4 => { speak(S4, E.end!); after(S4, 1.2, end) }) }))
    },
  }
}
