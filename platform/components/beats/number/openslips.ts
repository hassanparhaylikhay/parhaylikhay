/**
 * The usual mistakes, made on purpose.
 *
 * `slipsOf` takes a line that is right and makes every mistake O-Level
 * students make on a line like it, each with what the teacher would say about
 * it, in the numbers of that line. The board compares a wrong line with these
 * by value, so the same slip is caught whether the student stopped after it or
 * went on for two more steps. The likeliest mistakes come first.
 */

import {
  type Item, type Mono, type N,
  bare, divOf, factorsOf, held, isSum, itemN, itemsOf, mulOf, monoN, monoTex, near, negOf, num, numTex, ofMono, powOf, ratio, same, sameLetters, small, spanOf, sumOf, swap, termTex, tex, upTex, value, workTex,
} from "./openmath"

export type Kind = "sign" | "stay" | "lost" | "twice" | "bracket" | "unlike" | "copy" | "number" | "xterms" | "divide" | "oneside" | "square" | "pair" | "power" | "fraction" | "cancel" | "root" | "factor" | "other"
export interface Made {
  kind: Kind
  /** the whole line, with the mistake in it */
  n: N
  /** the part of the line it happened to */
  at: [number, number]
  say: string
  /** the wrong term as it would be written, and where in it the cursor goes to mend it */
  piece?: N
  mend?: "sign" | "end"
  /** a sign or a term read wrongly deep inside the line: only if nothing likelier fits */
  weak?: boolean
  /** one term of the line's own sum, with its sign read wrongly or left out */
  term?: boolean
}

const list = (ns: N[]): N => sumOf(...ns)
const span = (n: N): [number, number] => [n.a, n.b]
/** The number and letters in front of a bracket, with the sign of its term: −5, 2x (null: something else is). */
const outer = (rest: N[], sg: 1 | -1): Mono | null => { const m = rest.length ? monoN(mulOf(...rest)) : { c: 1, e: {} }; return m && { c: m.c * sg, e: m.e } }
const both = (n: number) => (n === 2 ? "both terms" : "every term")
const neg = (n: N) => { const m = monoN(n); return m ? m.c < 0 : n.k === "sum" && n.ts.length === 1 && n.ts[0].sg < 0 }
/** The sign rule for a product, said about these two terms. */
const signSay = (a: N | string, aNeg: boolean, b: N) => `$${typeof a === "string" ? a : termTex(a)} \\times ${held(termTex(b))}$ is ${aNeg === neg(b) ? "positive" : "negative"}, so check its sign.`

/** A term that is negative by itself, with its sign read wrongly: 5 × (−2) as 10, −(−15) as −15. */
export const negSay = (t: Item): string => {
  const b = bare(t.n), m = monoN(t.n)
  if (b.k !== "num" && b.k !== "sum") return `$${workTex(t)}$ is ${(m?.c ?? 0) * t.sg < 0 ? "negative" : "positive"}, so check its sign.`
  const own = termTex(t.n)
  return t.sg < 0 ? `Taking away $${own}$ is the same as adding $${own.replace("-", "")}$.` : `Adding $${own}$ is the same as taking away $${own.replace("-", "")}$.`
}

/** Every mistake of the usual kinds on this line. */
export function slipsOf(root: N): Made[] {
  const out: Made[] = []
  const add = (at: N | null, by: N, m: Omit<Made, "n">) => { const n = at ? swap(root, at, by) : by; if (!same(n, root)) out.push({ ...m, n }) }

  /** A sum's terms, one of them changed for others. */
  const within = (S: N & { k: "sum" }, i: number, by: N[]): N => ({ ...S, ts: S.ts.flatMap((t, j) => (j === i ? by.map(n => ({ sg: 1 as const, n, s: null })) : [t])) })

  /** Mistakes on one term (its sign with it): brackets multiplied out. */
  const term = (t: Item, put: (by: N[]) => N, whole: N | null, before: Item[] = []) => {
    if (t.sg === 0) return
    const fs = factorsOf(t.n), at = spanOf(t)
    const sums = fs.filter(isSum), squares = fs.filter(f => f.k === "pow" && isSum(f.n) && value(f.e, {}) === 2)
    const rest = fs.filter(f => !isSum(f) && !squares.includes(f)), k = outer(rest, t.sg)
    const go = (by: N[], m: Omit<Made, "n" | "at">) => add(whole, put(by), { at, ...m })
    if (k && sums.length === 1 && !squares.length && (rest.length || t.sg < 0)) {
      const ins = itemsOf(sums[0]).map(itemN), ks = monoTex(k), kn = ofMono(k), minus = !rest.length
      const right = ins.map(p => { const m = monoN(p); return m ? ofMono({ c: k.c * m.c, e: joined(k.e, m.e) }) : mulOf(kn, p) })
      if (minus) {
        // −(2x − 1): the minus given to the first term only
        go([right[0], ...ins.slice(1)], { kind: "bracket", say: `The minus is for ${both(ins.length)} in the bracket.`, piece: ins[1], mend: "sign" })
      } else {
        go([right[0], ...ins.slice(1)], { kind: "bracket", say: ins.length === 2 ? `The $${ks}$ multiplies the $${termTex(ins[1])}$ as well.` : `The $${ks}$ multiplies every term in the bracket.`, piece: ins[1], mend: "end" })
      }
      right.forEach((p, j) => go(right.map((q, h) => (h === j ? negOf(q) : q)), { kind: "bracket", say: minus ? `The minus is for ${both(ins.length)} in the bracket.` : signSay(ks, k.c < 0, ins[j]), piece: negOf(p), mend: "sign" }))
      if (!minus && !Object.keys(k.e).length) {
        const more = (s: 1 | -1) => ins.map(p => { const m = monoN(p); return m ? ofMono({ c: m.c + (s > 0 ? 1 : Math.sign(m.c)) * k.c, e: m.e }) : p })
        for (const by of [more(1), more(-1)]) go(by, { kind: "bracket", say: `Multiply by the $${ks}$, don't add it.` })
      }
      // x × 3x written as 3x
      ins.forEach((p, j) => {
        const m = monoN(p), l = m && Object.keys(k.e).find(x => (m.e[x] ?? 0) > 0)
        if (!m || !l) return
        const w = ofMono({ c: k.c * m.c, e: { ...joined(k.e, m.e), [l]: (joined(k.e, m.e)[l] ?? 0) - 1 } })
        go(right.map((q, h) => (h === j ? w : q)), { kind: "bracket", say: `$${l} \\times ${l}$ is $${l}^2$.`, piece: w, mend: "end" })
      })
      // the number in front put together with the one before it: 16 + 2y − 3(3 − y) as 13(...)
      if (whole === null && !Object.keys(k.e).length) for (const q of before) {
        const b = q.sg !== 0 ? monoN(q.n) : null
        if (b && !Object.keys(b.e).length) out.push({ kind: "bracket", at, n: swallow(t, q, b.c * q.sg + k.c, sums[0]), say: `The $${ks}$ belongs to the bracket. Multiply it out first.` })
      }
    }
    if (k && sums.length >= 2 && !squares.length) {
      // the first two brackets multiplied together, any others still waiting
      const [A, B] = sums.map(s => itemsOf(s).map(itemN)), others = sums.slice(2)
      const kn = near(k.c, 1) && !Object.keys(k.e).length ? [] : [ofMono(k)]
      const give = (prods: N[], m: Omit<Made, "n" | "at">) => go(kn.length || others.length ? [mulOf(...kn, list(prods), ...others)] : prods, m)
      const prods = A.flatMap(a => B.map(b => ({ a, b, p: product(a, b) })))
      if (A.length === 2 && B.length === 2) give([prods[0].p, prods[3].p], { kind: "pair", say: "Each term in one bracket multiplies both in the other." })
      for (const x of prods) give(prods.filter(y => y !== x).map(y => y.p), { kind: "pair", say: `You still need $${termTex(x.a)} \\times ${held(termTex(x.b))}$.` })
      for (const x of prods) give(prods.map(y => (y === x ? negOf(y.p) : y.p)), { kind: "pair", say: signSay(x.a, neg(x.a), x.b), piece: negOf(x.p), mend: "sign" })
      if (kn.length) go([mulOf(kn[0], list(prods.map(y => y.p)), kn[0], ...others)], { kind: "bracket", say: `The $${monoTex(k)}$ multiplies only once.` })
    }
    if (k && squares.length === 1 && !sums.length) {
      const sq = squares[0] as N & { k: "pow" }, ins = itemsOf(sq.n).map(itemN)
      if (ins.length === 2) {
        const [a, b] = ins, kn = near(k.c, 1) && !Object.keys(k.e).length ? null : ofMono(k)
        const give = (by: N[], m: Omit<Made, "n" | "at">) => go(kn ? [mulOf(kn, list(by))] : by, m)
        const aa = product(a, a), bb = product(b, b), ab = product(a, b), two = `(${tex(bare(sq.n))})`
        const means = `$${two}^2$ means $${two}${two}$.`
        give([aa, bb], { kind: "square", say: means })
        give([aa, negOf(bb)], { kind: "square", say: means })
        give([aa, ab, bb], { kind: "square", say: `The middle term comes twice, $${termTex(ab)}$ and $${termTex(ab)}$.` })
        give([aa, negOf(ab), negOf(ab), bb], { kind: "square", say: signSay(a, neg(a), b) })
        give([aa, ab, ab, negOf(bb)], { kind: "square", say: signSay(b, neg(b), b) })
        if (kn) go([list([powOf(mulOf(kn, a), 2), mulOf(num(2), kn, kn, ab), powOf(mulOf(kn, b), 2)])], { kind: "square", say: `Square the bracket first. Then multiply by the $${monoTex(k)}$.` })
      }
    }
  }

  /** The whole line with a number and a bracket's number put together: 13(3 − y). */
  function swallow(t: Item, before: Item, c: number, S: N): N {
    const ts = root.k === "sum" ? root.ts : []
    return { k: "sum", ts: ts.flatMap(x => (x === before ? [] : x === t ? [{ sg: 1 as const, n: mulOf(num(c), S), s: null }] : [x])), a: 0, b: 0 }
  }

  /** Mistakes on a sum: a term's sign read wrongly, a term left out, unlike terms put together. */
  const sum = (S: N & { k: "sum" }) => {
    const ms = S.ts.map(t => (t.sg === 0 ? null : monoN(itemN(t)))), weak = S !== root
    S.ts.forEach((t, i) => {
      if (t.sg === 0 || !ms[i]) return
      const alike = ms.some((m, j) => j !== i && m && sameLetters(m, ms[i]!))
      if (i === 0 && t.s === null && !alike) return
      const size = termTex(t.n)
      add(S, within(S, i, [negOf(itemN(t))]), { kind: "sign", at: spanOf(t), say: ms[i]!.c * t.sg < 0 ? negSay(t) : t.sg < 0 ? `The $${size}$ is taken away, not added.` : i === 0 && t.s === null ? `The $${size}$ is positive. Check its sign.` : `The $${size}$ is added, not taken away.`, piece: negOf(itemN(t)), mend: "sign", weak, term: true })
    })
    // 2x + 3x as 5x²
    pairs(S.ts.length).forEach(([i, j]) => {
      const a = ms[i], b = ms[j]
      if (!a || !b) return
      const rest = S.ts.filter((_, h) => h !== i && h !== j).map(itemN), c = a.c + b.c
      const at: [number, number] = [spanOf(S.ts[i])[0], spanOf(S.ts[j])[1]]
      if (sameLetters(a, b)) {
        const ls = Object.keys(a.e)
        if (ls.length && near(b.c, -1) && a.c > 1) add(S, list([...rest, num(a.c)]), { kind: "unlike", at, say: `$${monoTex({ c: 1, e: b.e })}$ means $1${monoTex({ c: 1, e: b.e })}$, so $${monoTex(a)}$ take away $${monoTex({ c: 1, e: b.e })}$ leaves $${monoTex({ c, e: a.e })}$.` })
        if (ls.length) add(S, list([...rest, ofMono({ c, e: joined(a.e, b.e) })]), { kind: "unlike", at, say: `$${termTex(ofMono(a))}$ and $${termTex(ofMono(b))}$ make $${monoTex({ c, e: a.e })}$. The letters stay the same.` })
      } else {
        const words = `$${monoTex(a)}$ and $${monoTex(b)}$ aren't like terms, so they stay apart.`
        for (const e of [joined(a.e, b.e), a.e, b.e]) add(S, list([...rest, ofMono({ c, e })]), { kind: "unlike", at, say: words })
      }
    })
    S.ts.forEach((t, i) => { if (S.ts.length > 1 && t.sg !== 0) add(S, within(S, i, []), { kind: "lost", at: spanOf(t), say: `The $${termTex(itemN(t))}$ is missing from your line.`, weak, term: true }) })
  }

  /** The same mistake on every bracket: 3(2x − 3) + 5(x + 2) as 6x − 3 + 5x + 2. */
  const everyBracket = (S: N & { k: "sum" }) => {
    const ps = S.ts.map(t => {
      if (t.sg === 0) return null
      const fs = factorsOf(t.n), sums = fs.filter(isSum), k = outer(fs.filter(f => !isSum(f)), t.sg)
      return sums.length === 1 && fs.length > 1 && k && !fs.some(f => f.k === "pow" && isSum(f.n)) ? { k: ofMono(k), ins: itemsOf(sums[0]).map(itemN) } : null
    })
    if (ps.filter(Boolean).length < 2) return
    add(S, list(S.ts.flatMap((t, i) => { const p = ps[i]; return p ? [product(p.k, p.ins[0]), ...p.ins.slice(1)] : [itemN(t)] })), { kind: "bracket", at: [S.a, S.b], say: "Each number in front multiplies everything in its bracket." })
  }

  /** Mistakes when fractions are added: a sum with a ÷ in it. */
  const fractions = (S: N & { k: "sum" }) => {
    if (S.ts.some(t => t.sg === 0) || !S.ts.some(t => bare(t.n).k === "div")) return
    const fr = S.ts.map(t => { const d = bare(t.n); return d.k === "div" ? { t, n: d.n, d: d.d, whole: false } : { t, n: t.n, d: num(1), whole: true } })
    const sg = (t: Item, n: N) => (t.sg < 0 ? negOf(n) : n), at: [number, number] = [S.a, S.b]
    const ds: N[] = []
    for (const f of fr) if (!f.whole && !ds.some(d => same(d, f.d))) ds.push(f.d)
    const cs = ds.map(d => monoN(d)), single = cs.every(Boolean)
    // the bottoms the student may have made the same: all of them multiplied, or the smallest that works
    const D = [mulOf(...ds)]
    if (single) { const l = cs.reduce((a, m) => lcm(a, Math.round(m!.c)), 1), e: Record<string, number> = {}; for (const m of cs) for (const [x, p] of Object.entries(m!.e)) e[x] = Math.max(e[x] ?? 0, p); if (l > 0) D.push(ofMono({ c: l, e })) }
    if (ds.length > 1) {
      const tops = S.ts.every(t => t.sg > 0) ? "Then add only the tops." : "Then put only the tops together."
      const signed = list(fr.filter(f => !f.whole).map(f => sg(f.t, f.d)))
      for (const d of [list(fr.filter(f => !f.whole).map(f => f.d)), signed, negOf(signed)]) add(S, divOf(list(fr.map(f => sg(f.t, f.n))), d), { kind: "fraction", at, say: `Make the bottoms the same first. ${tops}` })
      for (const d of D) add(S, divOf(list(fr.map(f => sg(f.t, f.n))), d), { kind: "fraction", at, say: "When a bottom is multiplied, its top is multiplied by the same thing." })
      if (fr.length === 2) add(S, divOf(list(fr.map(f => sg(f.t, mulOf(f.d, f.n)))), D[0]), { kind: "fraction", at, say: "Multiply each top by the other bottom, not by its own." })
    }
    for (const d of D) fr.forEach((f, i) => {
      const by = times(d, f.d)
      if (near(value(by, SAMPLE), 1)) return
      const words = f.whole ? `Multiply the $${termTex(f.n)}$ by $${small(tex(bare(ofPiece(d))))}$ as well.` : `The top of $${small(tex(bare(f.t.n)))}$ has to be multiplied by $${small(cut(d, f.d))}$ too.`
      add(S, divOf(list(fr.map((g, j) => sg(g.t, j === i ? g.n : mulOf(times(d, g.d), g.n)))), d), { kind: "fraction", at: spanOf(f.t), say: words })
    })
    // the minus given to the first term of a top only: 3/8 − (x + 1)/8 as (3 − x + 1)/8
    fr.forEach((f, i) => {
      if (f.t.sg > 0 || !isSum(f.n)) return
      const ins = itemsOf(f.n).map(itemN)
      add(S, sumOf(...fr.map((g, j) => (j === i ? divOf(list([negOf(ins[0]), ...ins.slice(1)]), g.d) : sg(g.t, divOf(g.n, g.d))))), { kind: "sign", at: spanOf(f.t), say: `The minus is for all of $${tex(bare(f.n))}$, so both signs change.` })
    })
  }

  /** Mistakes on one fraction: something cancelled that only adds, one term of the top divided. (`on`: the piece it stands for, when that is a product of fractions.) */
  const fraction = (F: N & { k: "div" }, on: N = F) => {
    const at = span(on), T = itemsOf(F.n), B = itemsOf(F.d), tf = factorsOf(bare(F.n)), bf = factorsOf(bare(F.d))
    // a ÷ of two fractions: neither turned over, or the first one
    const X = bare(F.n), Y = bare(F.d)
    if (X.k === "div" && Y.k === "div") {
      add(on, divOf(mulOf(X.n, Y.n), mulOf(X.d, Y.d)), { kind: "fraction", at, say: "To divide, turn the second fraction over. Then multiply." })
      add(on, divOf(mulOf(X.d, Y.n), mulOf(X.n, Y.d)), { kind: "fraction", at, say: "Only the second fraction turns over." })
    }
    // a bracket in both, and a different one taken out
    const both = tf.find(f => isSum(f) && bf.some(g => isSum(g) && same(bare(f), bare(g))))
    if (both) for (const h of tf.filter(f => isSum(f) && f !== both)) add(on, divOf(mulOf(...tf.filter(f => f !== h), num(1)), mulOf(...bf.filter(g => !same(bare(g), bare(both))), num(1))), { kind: "cancel", at, say: `The bracket that cancels is $(${tex(bare(both))})$. It's in the top and the bottom.` })
    if (T.length > 1 && B.length > 1) {
      const t2 = T.filter(t => !B.some(b => same(itemN(b), itemN(t)))), b2 = B.filter(b => !T.some(t => same(itemN(b), itemN(t))))
      if (t2.length < T.length && t2.length && b2.length) add(on, divOf(list(t2.map(itemN)), list(b2.map(itemN))), { kind: "cancel", at, say: "Only something that multiplies the whole top and the whole bottom can cancel." })
    }
    if (T.length > 1 && B.length === 1) {
      const words = `The $${small(tex(bare(F.d)))}$ divides every term on the top.`
      T.forEach((_, i) => add(on, list(T.map((t, j) => (j === i ? divOf(itemN(t), F.d) : itemN(t)))), { kind: "cancel", at, say: words }))
      T.forEach((t, i) => { if (same(t.n, F.d)) add(on, list(T.filter((_, j) => j !== i).map(itemN)), { kind: "cancel", at, say: words }) })
    }
    if (T.length === 1 && B.length > 1) B.forEach((b, i) => {
      if (!same(b.n, F.n)) return
      const rest = B.filter((_, j) => j !== i).map(itemN)
      for (const d of [list(rest), list([num(1), ...rest])]) add(on, divOf(num(1), d), { kind: "cancel", at, say: "The bottom is a sum, so one term of it can't cancel on its own." })
    })
    const a = monoN(F.n), b = monoN(F.d)
    if (a && b) {
      const ls = Object.keys(a.e).filter(l => b.e[l])
      for (const l of ls) {
        const p = a.e[l], q = b.e[l], c = a.c / b.c, e = (x: number) => ({ ...joined(a.e, Object.fromEntries(Object.entries(b.e).map(([m, y]) => [m, -y]))), [l]: x })
        add(on, ofMono({ c, e: e(p / q) }), { kind: "power", at, say: `To divide powers of $${l}$, take one index from the other.` })
        add(on, ofMono({ c, e: e(p + q) }), { kind: "power", at, say: `Dividing takes the indices away, it doesn't add them.` })
        add(on, ofMono({ c, e: e(q - p) }), { kind: "power", at, say: `It's the top index take away the bottom one, $${numTex(p)} - ${held(numTex(q))}$.` })
      }
      const e = joined(a.e, Object.fromEntries(Object.entries(b.e).map(([m, y]) => [m, -y])))
      if (near(b.c, 1) && !near(a.c, 1)) add(on, ofMono({ c: 1, e }), { kind: "number", at, say: `The $${numTex(a.c)}$ is missing from your line.` })
      if (!near(b.c, 1)) {
        add(on, ofMono({ c: a.c - b.c, e }), { kind: "number", at, say: `The numbers divide, $${numTex(a.c)} \\div ${held(numTex(b.c))}$.` })
        add(on, ofMono({ c: b.c / a.c, e }), { kind: "number", at, say: `The numbers divide, $${numTex(a.c)} \\div ${held(numTex(b.c))}$.` })
        add(on, ofMono({ c: a.c, e }), { kind: "number", at, say: `The $${numTex(b.c)}$ divides the $${numTex(a.c)}$ too.` })
      }
    }
  }

  /** Mistakes on a product: indices multiplied, numbers added, fractions multiplied across. */
  const product1 = (P: N & { k: "mul" }) => {
    const at = span(P), fs = P.fs, ms = fs.map(monoN)
    if (fs.some(f => bare(f).k === "div")) { fractionsTimes(P); return }
    if (ms.some(m => !m) || !fs.some(f => f.k !== "num" && f.k !== "var")) return
    const M = ms as Mono[], c = M.reduce((a, m) => a * m.c, 1), e = M.reduce((a, m) => joined(a, m.e), {} as Record<string, number>)
    for (const l of Object.keys(M.reduce((a, m) => ({ ...a, ...m.e }), {} as Record<string, number>))) {
      const ps = M.map(m => m.e[l]).filter(p => p !== undefined && p !== 0)
      if (ps.length < 2) continue
      const qs = ps.map(ratio), sum = ps.map((p, i) => (i ? held(upTex(p)) : upTex(p))).join(" + ")
      add(P, ofMono({ c, e: { ...e, [l]: ps.reduce((a, p) => a * p, 1) } }), { kind: "power", at, say: `To multiply powers of $${l}$, add the indices.` })
      // ½ + ¼ as 2/6
      if (qs.some(q => q[1] > 1)) add(P, ofMono({ c, e: { ...e, [l]: qs.reduce((a, q) => a + q[0], 0) / qs.reduce((a, q) => a + q[1], 0) } }), { kind: "power", at, say: `Add the fractions properly. $${sum}$ needs the same bottom first.` })
      add(P, ofMono({ c, e: { ...e, [l]: ps.reduce((a, p, i) => (i ? a - p : p), 0) } }), { kind: "power", at, say: `To multiply powers of $${l}$, add the indices.` })
      add(P, ofMono({ c, e: { ...e, [l]: ps.reduce((a, p) => a + Math.abs(p), 0) } }), { kind: "power", at, say: `Watch the minus. It's $${sum}$.` })
    }
    const cs = M.map(m => m.c), more = cs.filter(x => !near(x, 1))
    if (more.length > 1) {
      const words = `The numbers multiply, $${more.map((x, i) => (i ? held(numTex(x)) : numTex(x))).join(" \\times ")}$.`
      add(P, ofMono({ c: more.reduce((a, x) => a + x, 0), e }), { kind: "number", at, say: words })
      for (const x of more) add(P, ofMono({ c: x, e }), { kind: "number", at, say: "Multiply the numbers in front too." })
    } else if (more.length === 1 && cs.length > 1) {
      const one = M.find(m => near(m.c, 1))!, joinedUp = fs.length === 2 && fs[0].b === fs[1].a
      if (!joinedUp) add(P, ofMono({ c: more[0] + cs.length - 1, e }), { kind: "number", at, say: `$${small(monoTex(one))}$ has a $1$ in front, and $1 \\times ${held(numTex(more[0]))}$ is $${numTex(more[0])}$.` })
      add(P, ofMono({ c: 1, e }), { kind: "number", at, say: `The $${numTex(more[0])}$ is missing from your line.` })
    }
  }
  /** Fractions multiplied: one of them turned over, a part of the top or the bottom left out, or put on the wrong side. */
  const fractionsTimes = (P: N & { k: "mul" }) => {
    const at = span(P), F = P.fs.map(bare), D = F.filter(f => f.k === "div") as (N & { k: "div" })[]
    if (D.length === 2 && F.length === 2) add(P, divOf(mulOf(D[0].n, D[1].d), mulOf(D[0].d, D[1].n)), { kind: "fraction", at, say: "Nothing turns over here. It's top times top, and bottom times bottom." })
    const tops = F.flatMap(f => factorsOf(bare(f.k === "div" ? f.n : f))), bots = D.flatMap(f => factorsOf(bare(f.d)))
    const one = (t: N[], b: N[]) => divOf(mulOf(...t, num(1)), mulOf(...b, num(1)))
    const name = (f: N) => { const b = bare(f); return isSum(b) ? `(${tex(b)})` : small(tex(b)) }
    bots.forEach((f, i) => {
      add(P, one(tops, bots.filter((_, j) => j !== i)), { kind: "lost", at, say: `The $${name(f)}$ on the bottom is missing from your line.` })
      add(P, one([...tops, f], bots.filter((_, j) => j !== i)), { kind: "fraction", at, say: `The $${name(f)}$ is on the bottom, so it divides.` })
    })
    tops.forEach((f, i) => add(P, one(tops.filter((_, j) => j !== i), bots), { kind: "lost", at, say: `The $${name(f)}$ on the top is missing from your line.` }))
    fraction(one(tops, bots) as N & { k: "div" }, P)
    // n × n as n, or as 2n
    for (const l of new Set(tops.flatMap(f => (f.k === "var" ? [f.n] : [])))) if (tops.filter(f => f.k === "var" && f.n === l).length > 1) {
      const i = tops.findIndex(f => f.k === "var" && f.n === l)
      add(P, one([...tops.filter((_, j) => j !== i), num(2)], bots), { kind: "power", at, say: `$${l} \\times ${l}$ is $${l}^2$, not $2${l}$.` })
    }
  }

  /** Mistakes on a power: the number left out of it, indices added, a negative or a fraction index misread. */
  const power = (X: N & { k: "pow" }) => {
    const at = span(X), p = value(X.e, {}), b = bare(X.n), m = monoN(b)
    if (!Number.isFinite(p) || (b.k === "div" ? !monoN(b) && !monoN(b.n) : !m)) return
    const P = tex(X.e), S = small(P)
    if (near(p, 0)) {
      add(X, num(0), { kind: "power", at, say: "Anything to the power $0$ is $1$." })
      add(X, X.n, { kind: "power", at, say: "Anything to the power $0$ is $1$." })
      return
    }
    if (!m) return
    // the number is read as it is written: a quarter is a 4 on the bottom
    const under = m.c < 1 && m.c > 0 && near(1 / m.c, Math.round(1 / m.c)), B = under ? 1 / m.c : m.c, side = (x: number) => (under ? 1 / x : x)
    const pow = (x: number, y: number) => value(powOf(num(x), num(y)), {}), c = pow(m.c, p), ls = Object.keys(m.e), [top, root] = ratio(p), q = Math.abs(p)
    if (!Number.isFinite(c)) return
    const all = (f: (x: number, l: string) => number) => Object.fromEntries(Object.entries(m.e).map(([l, x]) => [l, f(x, l)])), e = all(x => x * p), bn = numTex(B), big = held(bn)
    type Part<T> = { is: T; say: string }
    const cm: Part<number>[] = [], em: Part<Record<string, number>>[] = []
    if (!near(B, 1)) {
      const wrongWay = p === 2 ? `$${big}^2$ is $${bn} \\times ${big}$.` : near(p, 3) ? `$${big}^3$ is $${bn} \\times ${big} \\times ${big}$.` : near(q, 0.5) ? "A power of $\\tfrac{1}{2}$ means the square root, not half." : near(q, 1 / 3) ? "A power of $\\tfrac{1}{3}$ means the cube root, not a third." : `$${big}^{${S}}$ is not $${bn} \\times ${held(S)}$.`
      if (ls.length) cm.push({ is: m.c, say: `The power is for the $${bn}$ as well.` })
      cm.push({ is: side(B * p), say: wrongWay }, { is: side(B * q), say: wrongWay }, { is: 1 / side(B * q), say: wrongWay })
      if (p < 0) {
        const no = "A negative index means one over it, not a negative number."
        cm.push({ is: 1 / m.c, say: root > 1 ? `The $${bn}$ is turned over. Now take its ${rootName(root)} too.` : `The power is for the $${bn}$ as well.` })
        cm.push({ is: -pow(m.c, q), say: no }, { is: -c, say: no }, { is: pow(m.c, q), say: ls.length ? `The minus in the index turns the $${bn}$ over as well.` : "The minus in the index turns it over." })
      }
      if (root > 1 && Math.abs(top) > 1) {
        cm.push({ is: pow(m.c, Math.sign(p) / root), say: `That is the root of the $${bn}$. Now raise it to the power $${Math.abs(top)}$.` }, { is: pow(m.c, top), say: `The $${root}$ in the index is a root. Take it as well.` })
      }
    }
    if (ls.length) {
      const l0 = ls[0], one = ls.length === 1
      em.push({ is: { ...m.e }, say: one ? `The power is for the $${l0}$ as well.` : "The power is for every letter as well." })
      em.push({ is: all(x => x + p), say: `Multiply the indices, $${one ? `${numTex(m.e[l0])} \\times ${held(S)}` : `each one by ${S}`}$.` })
      if (p < 0) em.push({ is: all(x => x * q), say: `The minus in the index turns ${one ? `the $${l0}$` : "the letters"} over as well.` })
      if (Number.isInteger(p) && p > 1 && ls.some(l => !near(m.e[l], 1))) em.push({ is: all(x => Math.pow(x, p)), say: `Multiply the indices, $${numTex(m.e[l0])} \\times ${held(S)}$.` })
      if (root > 1 && Math.abs(top) > 1) em.push({ is: all(x => (x * Math.sign(p)) / root), say: `That is the root of the letters. Now raise them to the power $${Math.abs(top)}$.` }, { is: all(x => x * top), say: `The $${root}$ in the index is a root. Take it for the letters too.` })
      // one letter's index only
      if (!one) for (const l of ls) for (const w of [{ is: m.e[l], say: `The power is for the $${l}$ as well.` }, { is: m.e[l] + p, say: `Multiply the indices, $${numTex(m.e[l])} \\times ${held(S)}$.` }]) em.push({ is: { ...e, [l]: w.is }, say: w.say })
    }
    const put = (c1: number, e1: Record<string, number>, say: string) => { if (Number.isFinite(c1)) add(X, ofMono({ c: c1, e: e1 }), { kind: "power", at, say }) }
    // the whole of it with the minus ignored, or with only its root, or only its power
    if (p < 0) put(pow(m.c, q), all(x => x * q), "The minus in the index turns it over.")
    if (root > 1 && Math.abs(top) > 1) {
      put(pow(m.c, Math.sign(p) / root), all(x => (x * Math.sign(p)) / root), `That is the root. Now raise it to the power $${Math.abs(top)}$.`)
      put(pow(m.c, top), all(x => x * top), `The $${root}$ in the index is a root. Take it as well.`)
    }
    for (const w of cm) put(w.is, e, w.say)
    for (const w of em) put(c, w.is, w.say)
    for (const w of cm) for (const v of em) put(w.is, v.is, w.say)
  }

  /** A root of a sum taken term by term. */
  const root1 = (R: N & { k: "root" }) => {
    const ts = itemsOf(R.n)
    if (ts.length > 1 && ts.every(t => t.sg !== 0)) add(R, list(ts.map(t => (t.sg < 0 ? negOf({ ...R, n: t.n }) : { ...R, n: t.n }))), { kind: "root", at: span(R), say: "The root is of the whole sum, not of each term." })
  }

  // every piece of the line, the biggest first
  const visit = (n: N) => {
    if (n.k === "sum") {
      n.ts.forEach((t, i) => term(t, by => within(n, i, by), n))
      if (n === root) n.ts.forEach((t, i) => { if (i > 0) term(t, by => within(n, i, by), null, n.ts.slice(0, i)) })
      everyBracket(n)
      fractions(n)
      sum(n)
      n.ts.forEach(t => visit(t.n))
    } else if (n.k === "mul") {
      if (n === root || !parentSum.has(n)) term({ sg: 1, n, s: null }, by => list(by), n)
      product1(n)
      n.fs.forEach(visit)
    } else if (n.k === "div") {
      fraction(n)
      visit(n.n); visit(n.d)
    } else if (n.k === "pow") {
      if (!parentSum.has(n)) term({ sg: 1, n, s: null }, by => list(by), n)
      power(n)
      visit(n.n)
    } else if (n.k === "root") { root1(n); visit(n.n) } else if (n.k === "par") visit(n.n)
  }
  // terms of a sum are done with their sign, by the sum
  const parentSum = new Set<N>()
  const mark = (n: N) => {
    if (n.k === "sum") n.ts.forEach(t => { parentSum.add(t.n); mark(t.n) })
    else if (n.k === "mul") n.fs.forEach(f => { if (f.k === "pow") parentSum.add(f); mark(f) })
    else if (n.k === "div") { mark(n.n); mark(n.d) } else if (n.k === "pow" || n.k === "par" || n.k === "root") mark(n.n)
  }
  mark(root)
  visit(root)
  return out
}

const rootName = (q: number) => (q === 2 ? "square root" : q === 3 ? "cube root" : `${q}th root`)
const SAMPLE = Object.fromEntries([..."abcdefghijklmnopqrstuvwxyz"].map((c, i) => [c, 1.73 + i * 0.317]))
const joined = (a: Record<string, number>, b: Record<string, number>) => { const o = { ...a }; for (const [l, p] of Object.entries(b)) o[l] = (o[l] ?? 0) + p; return o }
const pairs = (n: number) => { const o: [number, number][] = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) o.push([i, j]); return o }
/** Two terms multiplied, worked out where both are single terms. */
const product = (a: N, b: N): N => { const p = monoN(a), q = monoN(b); return p && q ? ofMono({ c: p.c * q.c, e: joined(p.e, q.e) }) : mulOf(a, b) }
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
export const lcm = (a: number, b: number) => (a && b ? Math.abs(a * b) / gcd(a, b) : 0)
/** What a bottom was multiplied by to make the common one. */
const times = (D: N, d: N): N => divOf(D, d)
const ofPiece = (n: N) => n
/** The same, as it is written: (x − 4)(x + 5) over x − 4 is x + 5. */
function cut(D: N, d: N): string {
  const v = divOf(D, d), m = monoN(v)
  if (m) return monoTex(m)
  const left = factorsOf(D).filter(f => !same(f, d))
  return left.map(f => (left.length > 1 && isSum(f) ? `(${tex(bare(f))})` : tex(bare(f)))).join("")
}
