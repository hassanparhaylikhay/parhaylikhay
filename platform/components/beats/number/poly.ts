/**
 * Algebra answers as polynomials, to say what a mistake is.
 *
 * A typed answer (3x(x + 4), 2x² − 14x + 3x − 21, 3(2a − 3)) is read into its
 * terms with like terms put together: { "x^2": 3, "x": 12 }. Two answers are
 * compared term by term, so a note can point at the term that is wrong
 * without giving the answer away. And the usual mistakes for a kind of task
 * (only the first term multiplied, a sign slip on a negative product, the
 * middle parts of two brackets missed, only the inside of a factorised
 * bracket written...) are worked out as polynomials too: an answer that
 * matches one gets the note that says why.
 */

/** Terms by their letters ("" a number, "x^2", "ab"), each with its number in front. */
export type Poly = Record<string, number>

const EPS = 1e-9
const clean = (p: Poly): Poly => Object.fromEntries(Object.entries(p).filter(([, c]) => Math.abs(c) > EPS))
export const add = (...ps: Poly[]): Poly => { const out: Poly = {}; for (const p of ps) for (const [k, c] of Object.entries(p)) out[k] = (out[k] ?? 0) + c; return clean(out) }
export const scale = (p: Poly, k: number): Poly => clean(Object.fromEntries(Object.entries(p).map(([s, c]) => [s, c * k])))
export const neg = (p: Poly): Poly => scale(p, -1)
export const sub = (a: Poly, b: Poly): Poly => add(a, neg(b))

/** A signature's letters and powers: "x^2y" is { x: 2, y: 1 }. */
const lettersOf = (sig: string): Record<string, number> => {
  const out: Record<string, number> = {}
  for (const m of sig.matchAll(/([a-z])(?:\^(\d+))?/g)) out[m[1]] = (out[m[1]] ?? 0) + Number(m[2] ?? 1)
  return out
}
const sigOf = (ls: Record<string, number>) => Object.keys(ls).sort().filter(l => ls[l] > 0).map(l => (ls[l] === 1 ? l : `${l}^${ls[l]}`)).join("")
export function mul(a: Poly, b: Poly): Poly {
  const out: Poly = {}
  for (const [ka, ca] of Object.entries(a)) for (const [kb, cb] of Object.entries(b)) {
    const la = lettersOf(ka), lb = lettersOf(kb)
    for (const [l, n] of Object.entries(lb)) la[l] = (la[l] ?? 0) + n
    const k = sigOf(la)
    out[k] = (out[k] ?? 0) + ca * cb
  }
  return clean(out)
}
export const polyEq = (a: Poly, b: Poly) => { const d = sub(a, b); return Object.keys(d).length === 0 }
/** The degree of a term (x² is 2, xy is 2, a number 0), for putting the biggest first. */
const degree = (sig: string) => Object.values(lettersOf(sig)).reduce((s, n) => s + n, 0)

/**
 * A typed answer read as a polynomial (null if it is not one: a letter in a
 * denominator, a root, or not finished). Accepts −, ², ³, brackets, ÷ by a
 * number, and a number or letter written next to a bracket.
 */
export function parsePoly(v0: string): Poly | null {
  // (a pad with its own power key types x^{2} for x²)
  const v = v0.replace(/\^\{2\}/g, "²").replace(/\^\{3\}/g, "³")
  let i = 0
  let bad = false
  const primary = (): Poly => {
    const ch = v[i]
    if (ch === "(") { i++; const e = expr(); if (v[i] === ")") i++; else bad = true; return e }
    const num = /^(\d+\.?\d*|\.\d+)/.exec(v.slice(i))
    if (num) { i += num[0].length; return { "": Number(num[0]) } }
    if (ch && /[a-z]/.test(ch)) { i++; return { [ch]: 1 } }
    bad = true
    i++
    return {}
  }
  const postfix = (): Poly => { let p = primary(); while (v[i] === "²" || v[i] === "³") { p = v[i] === "²" ? mul(p, p) : mul(mul(p, p), p); i++ } return p }
  const unary = (): Poly => { if (v[i] === "−" || v[i] === "-") { i++; return neg(unary()) } return postfix() }
  const term = (): Poly => {
    let p = unary()
    for (;;) {
      if (v[i] === "÷") {
        i++
        const d = unary()
        const ks = Object.keys(d)
        if (ks.length !== 1 || ks[0] !== "" || Math.abs(d[""]) < EPS) { bad = true; return p }
        p = scale(p, 1 / d[""])
        continue
      }
      if (i < v.length && /[\da-z(]/.test(v[i])) { p = mul(p, unary()); continue }
      return p
    }
  }
  const expr = (): Poly => {
    let p = term()
    while (v[i] === "+" || v[i] === "−" || v[i] === "-") { const s = v[i] === "+" ? 1 : -1; i++; p = add(p, scale(term(), s)) }
    return p
  }
  if (!v || /[√]/.test(v)) return null
  const p = expr()
  return bad || i < v.length ? null : p
}
/** A term string ("−3x", "x²", "4", "2ab") as a polynomial. */
export const P = (t: string): Poly => parsePoly(t) ?? {}

/** How a term reads in a note: "x^2", "x", "ab"; a number term is "the number part". */
const sigTex = (sig: string) => sig.replace(/\^(\d+)/g, "^{$1}")
const termTex = (c: number, sig: string) => `${c < 0 ? "-" : ""}${Math.abs(c) === 1 && sig ? "" : +Math.abs(c).toFixed(4)}${sigTex(sig)}`
/** A polynomial as it is written: 2x^2 - 11x - 21. */
export function polyTex(p: Poly): string {
  const ks = Object.keys(p).sort((a, b) => degree(b) - degree(a) || a.localeCompare(b))
  if (!ks.length) return "0"
  return ks.map((k, i) => { const t = termTex(p[k], k); return i === 0 ? t : t.startsWith("-") ? ` - ${t.slice(1)}` : ` + ${t}` }).join("")
}
/** A term's tex, bracketed when negative (for "4 \times (-3)"). */
export const termParen = (p: Poly) => { const t = polyTex(p); return t.startsWith("-") ? `(${t})` : t }

/**
 * Where a typed answer differs from the target, term by term, biggest term
 * first: a sign, a missing term, a term that should not be there, or a
 * number in front that is wrong. Never says what the right term is.
 */
export function polyDiffNote(typed: Poly, target: Poly): string | null {
  const sigs = [...new Set([...Object.keys(typed), ...Object.keys(target)])].sort((a, b) => degree(b) - degree(a) || a.localeCompare(b))
  for (const s of sigs) {
    const t = target[s] ?? 0, u = typed[s] ?? 0
    if (Math.abs(t - u) < 1e-6) continue
    const name = s ? `$${sigTex(s)}$ term` : "number part"
    if (Math.abs(t + u) < 1e-6) return `Check the sign of your ${name}.`
    if (Math.abs(u) < EPS) return s ? `Your answer has no ${name}, but it needs one.` : "Your answer is missing its number part."
    if (Math.abs(t) < EPS) return s ? `There should be no ${name} in the answer.` : "There should be no number part on its own."
    return `Your ${name} is not right. Work it out again.`
  }
  return null
}

/** A mistake students make, worked out for this question, and what to say. */
export interface Mistake {
  p: Poly
  say: string
  /** what went wrong with a bracket, and which of its products it happened to */
  kind?: "first" | "sign" | "add"
  at?: number
}

/** The sign rule for a product of two numbers' signs. */
const signRule = (a: number, b: number) => (a < 0 && b < 0 ? "Two negatives make a positive." : a < 0 || b < 0 ? "A negative times a positive is negative." : "Two positives make a positive.")
const lead = (p: Poly) => Object.values(p)[0] ?? 1

/** k(a + b + ...): only the first term multiplied, a sign slip on one product, adding instead of multiplying, x × x as 2x. */
export function expandMistakes(out: string, inside: string[]): Mistake[] {
  const o = P(out), ts = inside.map(P)
  const prods = ts.map(t => mul(o, t))
  const right = add(...prods)
  const ms: Mistake[] = []
  if (ts.length > 1) ms.push({ p: add(prods[0], ...ts.slice(1)), say: `The $${polyTex(o)}$ multiplies every term inside the bracket, not just the first.`, kind: "first", at: 1 })
  prods.forEach((pr, i) => ms.push({ p: sub(right, scale(pr, 2)), say: `Check the sign of $${termParen(o)} \\times ${termParen(ts[i])}$. ${signRule(lead(o), lead(ts[i]))}`, kind: "sign", at: i }))
  if (Object.keys(o).length === 1 && o[""] !== undefined) {
    // 4(2x − 3) as 6x + 1 (4 added to each) or 6x − 7 (4 added to each size)
    const addEach = (f: (c: number) => number) => add(...ts.map(t => { const k = Object.keys(t)[0]; return { [k]: f(t[k]) } }))
    for (const p of [addEach(c => c + o[""]), addEach(c => c + Math.sign(c) * o[""])]) ms.push({ p, say: "Multiply, don't add. The number outside times each term.", kind: "add" })
  }
  ts.forEach((t, i) => {
    const k = Object.keys(t)[0]
    const ok = Object.keys(o)[0]
    if (k && ok && k === ok) ms.push({ p: add(sub(right, prods[i]), { [k]: o[ok] + t[k] }), say: `$${sigTex(k)} \\times ${sigTex(k)}$ is $${sigTex(k)}^2$, not $2${sigTex(k)}$.` })
  })
  return ms
}

/** (a + b)(c + d): the middle parts missed, a sign slip on one of the four, the middle parts put together wrongly. */
export function twoBracketMistakes(A: string[], B: string[]): Mistake[] {
  const a = A.map(P), b = B.map(P)
  const parts = a.flatMap(x => b.map(y => ({ x, y, p: mul(x, y) })))
  const right = add(...parts.map(q => q.p))
  const square = A.join() === B.join()
  const ms: Mistake[] = []
  ms.push({ p: add(mul(a[0], b[0]), mul(a[a.length - 1], b[b.length - 1])), say: square ? "A square means the bracket times itself. Multiply it out fully, and there are four parts." : "Multiply each term in the first bracket by each term in the second. That makes four parts, not two." })
  if (square) ms.push({ p: sub(mul(a[0], b[0]), mul(a[1], b[1])), say: "A square means the bracket times itself, so four parts. The last part is a negative times a negative." })
  parts.forEach(q => ms.push({ p: sub(right, scale(q.p, 2)), say: `Check the sign of $${termParen(q.x)} \\times ${termParen(q.y)}$. ${signRule(lead(q.x), lead(q.y))}` }))
  if (parts.length === 4) {
    const mid = add(parts[1].p, parts[2].p)
    ms.push({ p: sub(right, scale(mid, 2)), say: `Check the middle parts. Put $${polyTex(parts[1].p)}$ and $${polyTex(parts[2].p)}$ together again.` })
  }
  return ms
}

/** hcf × (inside terms): only the inside written, the factor written but nothing divided, one term not divided, a sign lost inside. */
export function factorMistakes(hcf: string, inside: string[]): Mistake[] {
  const h = P(hcf), ts = inside.map(P)
  const inner = add(...ts)
  const ms: Mistake[] = [
    { p: inner, say: `That is what goes inside the bracket. Write the $${polyTex(h)}$ in front of it.` },
    { p: mul(h, mul(h, inner)), say: `Divide every term by $${polyTex(h)}$ before it goes inside the bracket.` },
  ]
  ts.forEach((t, i) => {
    const orig = mul(h, t)
    ms.push({ p: mul(h, add(...ts.map((u, j) => (j === i ? orig : u)))), say: `Divide the $${polyTex(orig)}$ by $${polyTex(h)}$ as well.` })
    ms.push({ p: mul(h, add(...ts.map((u, j) => (j === i ? neg(u) : u)))), say: `Keep each term's sign. $${polyTex(orig)}$ divided by $${polyTex(h)}$ is ${lead(t) < 0 ? "negative" : "positive"}.` })
  })
  return ms
}

/** Like terms (3x + 5 + 2x + 1): unlike terms put together, a minus ignored, a term dropped. */
export function likeMistakes(terms: string[]): Mistake[] {
  const ts = terms.map(P)
  const ms: Mistake[] = []
  const letterSig = ts.map(t => Object.keys(t)[0]).find(k => k)
  if (letterSig !== undefined) ms.push({ p: { [letterSig]: ts.reduce((s, t) => s + (Object.values(t)[0] ?? 0), 0) }, say: "Only like terms go together. Terms with different letters, or no letter, stay apart." })
  ts.forEach((t, i) => {
    if (lead(t) < 0) ms.push({ p: add(...ts.map((u, j) => (j === i ? neg(u) : u))), say: `The $-$ belongs to the term after it. $${polyTex(t)}$ takes away.` })
    ms.push({ p: add(...ts.filter((_, j) => j !== i)), say: `Every term counts. Did you leave out $${polyTex(t)}$?` })
  })
  return ms
}

// ── answers in brackets ──────────────────────────────────────────────────

/** A typed answer's terms at its top level, each with its sign: c(2d + e) − 3(2d + e) is ["c(2d+e)", "−3(2d+e)"]. */
export function sumTerms(u: string): string[] {
  const out: string[] = []
  let depth = 0, cur = ""
  for (const ch of u) {
    if (ch === "(") depth++
    if (ch === ")") depth--
    if ((ch === "+" || ch === "−") && depth === 0 && cur && cur !== "−" && cur !== "+") { out.push(cur); cur = ch; continue }
    cur += ch
  }
  if (cur) out.push(cur)
  return out
}
/** A typed product's pieces: 2x(x + 3)(x − 1) is the term 2x and the brackets x + 3, x − 1 (a ² after a bracket repeats it). Null for a sum. */
export function productParts(t: string): { mono: string; brackets: string[] } | null {
  let depth = 0, mono = "", cur = ""
  const brackets: string[] = []
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]
    if (ch === "(") { depth++; if (depth === 1) { cur = ""; continue } }
    if (ch === ")") { depth--; if (depth === 0) { brackets.push(cur); continue } }
    if (depth > 0) { cur += ch; continue }
    if (ch === "²" && t[i - 1] === ")") { brackets.push(brackets[brackets.length - 1]); continue }
    if ((ch === "+" || ch === "−") && i > 0) return null
    mono += ch
  }
  return { mono, brackets }
}
/** A typed piece as it is written: 2d + e. */
const typedTex = (v: string) => v.replace(/²/g, "^{2}").replace(/³/g, "^{3}").replace(/\+/g, " + ").replace(/−/g, " - ").replace(/^ - /, "-")
const gcdN = (a: number, b: number): number => (b ? gcdN(b, a % b) : Math.abs(a))
/** The biggest term that goes into every term of a polynomial (a positive number times the letters in all of them). */
export function commonOf(p: Poly): Poly {
  const ks = Object.keys(p)
  if (!ks.length) return { "": 1 }
  let g = 0
  for (const k of ks) g = gcdN(g, Math.round(Math.abs(p[k])))
  const ls = ks.map(lettersOf)
  const common: Record<string, number> = {}
  for (const l of Object.keys(ls[0])) { const m = Math.min(...ls.map(x => x[l] ?? 0)); if (m > 0) common[l] = m }
  return { [sigOf(common)]: g || 1 }
}
const isOne = (m: Poly) => polyEq(m, { "": 1 })
/** A quadratic's three numbers in one letter (ax² + bx + c), or in two (ax² + bxy + cy²); null for anything else. */
function quadOf(p: Poly): { A: number; B: number; C: number; x: string; y?: string } | null {
  const ks = Object.keys(p)
  const L = [...new Set(ks.flatMap(k => Object.keys(lettersOf(k))))].sort()
  if (L.length === 1) {
    const x = L[0]
    if (!ks.every(k => ["", x, `${x}^2`].includes(k))) return null
    return { A: p[`${x}^2`] ?? 0, B: p[x] ?? 0, C: p[""] ?? 0, x }
  }
  if (L.length === 2) {
    const [x, y] = L
    if (!ks.every(k => [`${x}^2`, `${x}${y}`, `${y}^2`].includes(k))) return null
    return { A: p[`${x}^2`] ?? 0, B: p[`${x}${y}`] ?? 0, C: p[`${y}^2`] ?? 0, x, y }
  }
  return null
}
/** Does a bracket with nothing common in it still factorise: a square take away a square, or a quadratic with whole numbers that work? */
export function factorisesMore(p: Poly): "squares" | "quadratic" | null {
  const q = quadOf(p)
  if (!q || !q.A || !q.C || ![q.A, q.B, q.C].every(Number.isInteger)) return null
  const D = q.B * q.B - 4 * q.A * q.C
  const r = Math.round(Math.sqrt(Math.max(0, D)))
  if (D < 0 || r * r !== D) return null
  return q.B === 0 ? "squares" : "quadratic"
}
/**
 * What is left to do to a factorised answer that has the right value. A
 * sum whose parts share a bracket is right so far (take the bracket out);
 * a sum with no brackets and more terms than the question is the middle
 * split (now pair them); a product with something still common in a
 * bracket, or a bracket that factorises again, is right so far too.
 */
export function factorLeft(t: string, target: Poly): { say: string; carry: boolean; next?: string } | null {
  const sum = sumTerms(t)
  if (sum.length > 1) {
    const parts = sum.map(productParts)
    const one = parts.filter(q => q && q.brackets.length === 1)
    if (one.length === sum.length) {
      const inners = parts.map(q => parsePoly(q!.brackets[0]))
      const first = inners[0]
      if (first && inners.every(p => p && (polyEq(p, first) || polyEq(p, neg(first))))) {
        const texs = parts.map(q => typedTex(q!.brackets[0]))
        const other = inners.findIndex(p => !polyEq(p!, first))
        const twin = texs.findIndex(x => x !== texs[0])
        const next = other > 0
          ? `That's right so far. $(${texs[other]})$ is $-(${texs[0]})$. Write it that way, then take the bracket out.`
          : twin > 0
            ? `That's right so far. $(${texs[0]})$ and $(${texs[twin]})$ are the same bracket. Take it out, and what is left goes in a second bracket.`
            : `That's right so far. $(${texs[0]})$ is in both parts. Take it out, and what is left goes in a second bracket.`
        return { say: "Both parts have the same bracket. Take it out.", carry: true, next }
      }
      return { say: "Make the two brackets the same, then take the bracket out.", carry: false }
    }
    if (one.length) return { say: "Take out what goes into each pair.", carry: true, next: "That's right so far. Now take out what goes into the other pair." }
    if (parts.every(q => q && !q.brackets.length) && sum.length > Object.keys(target).length)
      return { say: "Put the terms in pairs.", carry: true, next: "That's right so far. Now put the terms in pairs, and take out what goes into each pair." }
    return { say: "Factorise it. Write it as things multiplied together, with brackets.", carry: false }
  }
  const q = productParts(t)
  if (!q || !q.brackets.length) return { say: "Factorise it. Write it as things multiplied together, with brackets.", carry: false }
  for (const b of q.brackets) {
    const p = parsePoly(b)
    if (!p) continue
    const cf = commonOf(p)
    if (!isOne(cf)) return { say: "Something still goes into every term inside a bracket. Take that out too.", carry: true, next: `That's right so far. $${polyTex(cf)}$ still goes into every term in the bracket. Take it out too.` }
    const more = factorisesMore(p)
    if (more === "squares") return { say: `$${typedTex(b)}$ is a square take away a square. Factorise it too.`, carry: true, next: `That's right so far. $${typedTex(b)}$ is a square take away a square. Factorise it too.` }
    if (more === "quadratic") return { say: `$${typedTex(b)}$ factorises too.`, carry: true, next: `That's right so far. $${typedTex(b)}$ factorises too. Find its two brackets.` }
  }
  return null
}

/**
 * For a wrong answer in brackets: what the brackets multiply out to, then
 * the one thing to fix (signs the wrong way round, numbers that multiply
 * right but do not add right, a middle part that should cancel).
 */
export function bracketNote(typed: string, U: Poly, T: Poly): string {
  const out = `Multiply out your brackets. They give $${polyTex(U)}$, but you need $${polyTex(T)}$.`
  const qt = quadOf(T), qu = quadOf(U)
  if (qt && qu && qt.x === qu.x && qt.y === qu.y && Math.abs(qt.A - qu.A) < EPS) {
    if (Math.abs(qt.B) < EPS && Math.abs(qu.B) > EPS) return `${out} One bracket needs $+$ and the other $-$, so the middle parts cancel.`
    if (Math.abs(qt.C - qu.C) < EPS) {
      if (Math.abs(qt.B + qu.B) < EPS) return `${out} Swap the signs in your brackets.`
      if (qt.A === 1) return `${out} Your two numbers multiply to give $${qt.C}$, but they must also add to give $${qt.B}$.`
      return `${out} The first and last terms are right. Swap the numbers round, or try other numbers that multiply the same.`
    }
    if (qt.A === 1 && !qt.y) return `${out} The two numbers in your brackets must multiply to give $${qt.C}$.`
  }
  if (qt && qu && qt.x === qu.x && Math.abs(qt.A - qu.A) > EPS) return `${out} Check the first terms in your brackets. They must multiply to give $${termTex(qt.A, `${qt.x}^2`).replace(/\^(\d)/, "^{$1}")}$.`
  const d = polyDiffNote(U, T)
  return d ? `${out} ${d}` : out
}

// ── fractions ────────────────────────────────────────────────────────────

/** A typed fraction's top and bottom, split at its one ÷ outside brackets: (5x + 7)÷((x − 4)(x + 5)). Null for a sum or no ÷. */
export function splitDiv(t: string): [string, string] | null {
  let depth = 0, at = -1
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]
    if (ch === "(") depth++
    else if (ch === ")") depth--
    else if (depth === 0 && ch === "÷") { if (at >= 0) return null; at = i }
    else if (depth === 0 && (ch === "+" || ch === "−") && i > 0) return null
  }
  return at > 0 ? [t.slice(0, at), t.slice(at + 1)] : null
}
const evalPoly = (p: Poly, x: string, v: number) => Object.entries(p).reduce((s, [k, c]) => s + c * Math.pow(v, lettersOf(k)[x] ?? 0), 0)
/** A bracket for a root: −3 is (x + 3), 1/2 is (2x − 1). */
function rootBracket(x: string, r: number): string {
  for (let q = 1; q <= 12; q++) {
    const p = Math.round(r * q)
    if (Math.abs(p / q - r) < 1e-9) return `(${q === 1 ? "" : q}${x} ${p < 0 ? "+" : "-"} ${Math.abs(p)})`
  }
  return "a bracket"
}
/**
 * What is left to do to a fraction that has the right value: a number or
 * letter in the top and the bottom, or a bracket in both (a root of the
 * bottom that makes the top 0 too), still to cancel.
 */
export function fracLeft(t: string): { say: string; carry: boolean; next?: string } | null {
  const parts = splitDiv(t)
  if (!parts) return null
  const top = parsePoly(parts[0]), bot = parsePoly(parts[1])
  if (!top || !bot) return null
  const ct = commonOf(top), cb = commonOf(bot)
  const [kt] = Object.keys(ct), [kb] = Object.keys(cb)
  const g = gcdN(Math.round(ct[kt]), Math.round(cb[kb]))
  const lt = lettersOf(kt), lb = lettersOf(kb)
  const both: Record<string, number> = {}
  for (const l of Object.keys(lt)) if (lb[l]) both[l] = Math.min(lt[l], lb[l])
  if (g > 1 || Object.keys(both).length) {
    const tex = polyTex({ [sigOf(both)]: g || 1 })
    return { say: `$${tex}$ goes into the top and the bottom. Cancel it.`, carry: true, next: `That's right so far. $${tex}$ goes into the top and the bottom. Cancel it.` }
  }
  const q = quadOf(bot)
  if (q && !q.y) {
    const D = q.B * q.B - 4 * q.A * q.C
    const roots = q.A ? (D < 0 ? [] : [(-q.B + Math.sqrt(D)) / (2 * q.A), (-q.B - Math.sqrt(D)) / (2 * q.A)]) : q.B ? [-q.C / q.B] : []
    for (const r of roots) if (Math.abs(r) > 1e-9 && Math.abs(evalPoly(top, q.x, r)) < 1e-7) {
      const b = rootBracket(q.x, r)
      return { say: `The top and the bottom both have $${b}$. Cancel it.`, carry: true, next: `That's right so far. The top and the bottom both have $${b}$. Cancel it.` }
    }
  }
  return null
}

/** The note for a typed answer: a known mistake if it matches one, else the question's own note (`fallback`), else where it differs from the target. */
export function diagnose(typed: string, target: string, mistakes: Mistake[] = [], fallback?: (typed: string) => string | undefined): string | undefined {
  const u = parsePoly(typed), t = parsePoly(target)
  if (!u || !t) return fallback?.(typed)
  const hit = mistakes.find(m => polyEq(u, m.p) && !polyEq(m.p, t))
  if (hit) return hit.say
  const own = fallback?.(typed)
  if (own) return own
  if (typed.includes("(") && target.includes("(")) return bracketNote(typed, u, t)
  return polyDiffNote(u, t) ?? undefined
}
