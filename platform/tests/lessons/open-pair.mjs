#!/usr/bin/env node
/**
 * Random simultaneous equations for the open board, against a check of its own
 * (each line is worked out with the two answers in it): a true line is never
 * called wrong, a false one is never ticked, whatever way the student goes.
 * What is said can be drawn, and every place it points at is on the page.
 *
 *   node tests/lessons/open-pair.mjs          400 pairs (N=2000 for more, SEED=7 for others)
 *   SHOW=1 N=6 node tests/lessons/open-pair.mjs     every line and what is said about it
 */
import { katex, numberFile } from "./lesson-loader.mjs"

const { pairKind } = await import(numberFile("openpair"))
const N = Number(process.env.N ?? 400), SHOW = !!process.env.SHOW
let seed = Number(process.env.SEED ?? 1)
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), one = xs => xs[int(0, xs.length - 1)], some = (a, b) => { let v = 0; while (!v) v = int(a, b); return v }

// ── writing and working out lines ────────────────────────────────────────
const num = v => (v < 0 ? `−${num(-v)}` : String(Number(v.toFixed(4))))
const term = (c, l) => (c < 0 ? "−" : "") + (Math.abs(c) === 1 ? "" : num(Math.abs(c))) + l
const join = ts => ts.filter(t => t && t !== "0").reduce((s, t) => (s ? s + (t.startsWith("−") ? t : `+${t}`) : t), "") || "0"
const line = ([a, b, c], V = ["x", "y"]) => `${join([a ? term(a, V[0]) : "", b ? term(b, V[1]) : ""])}=${num(c)}`
const side = (s, x, y) => Function("x", "y", `return ${s.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/").replace(/(\d|\))(?=[xy(])/g, "$1*").replace(/([xy])(?=[xy(\d])/g, "$1*").replace(/--/g, "- -").replace(/\+-/g, "+ -")}`)(x, y)
const truth = (v, x, y) => { const [l, r] = v.split("=").map(s => side(s, x, y)); return Math.abs(l - r) < 1e-6 * Math.max(1, Math.abs(l)) }

let checks = 0
const bad = new Map(), seen = new Set()
const note = (what, where) => { if (!bad.has(what)) bad.set(what, []); bad.get(what).push(where) }
function words(text, where) {
  if (seen.has(text)) return
  seen.add(text)
  for (const [, t] of text.matchAll(/\$([^$]*)\$/g)) {
    try { katex.renderToString(t, { throwOnError: true, strict: false }) } catch { note("cannot be drawn", `${t}   ${where}`) }
    if (/(^|[^\d.])1(?=[a-z](?![a-z]))|\+ ?-|- ?-\s*\d|\+ ?\+/.test(t.replace(/\\[a-zA-Z]+/g, " "))) note("odd maths", `${text}   ${where}`)
  }
  if (/undefined|NaN|null|Infinity|\[object/.test(text)) note("leftover", `${text}   ${where}`)
  if (text.replace(/\$([^$]*)\$/g, (_, t) => t.replace(/\\[a-zA-Z]+/g, "x").replace(/[{}^_\\ ]/g, "")).length > 118) note("long", `${text}   ${where}`)
}
let lately = 0, vague = 0, wrongs = 0
function check(K, lines, typed, x, y) {
  const where = `${lines.join("  ")}  >  ${typed}`
  let J
  try { J = K.judge(typed, lines) } catch (e) { note("fails", `${where}   ${String(e).slice(0, 80)}`); return null }
  checks++
  const say = J.k === "wrong" ? J.slip.say : J.say, ok = truth(typed, x, y)
  if (SHOW) console.log(`${where}   ${J.k}: ${say}`)
  words(say ?? "", where)
  if (J.k === "right" && !ok) note("ticked, but it is false", where)
  if (J.k === "wrong" && ok) note("called wrong, but it is true", `${where}   ${say}`)
  if (J.k === "wrong") {
    wrongs++
    if (/^(That doesn't follow|Write the line before)/.test(say)) vague++
    for (const l of J.slip.links ?? []) {
      const k = l.from?.k ?? lines.length - 1, L = lines[k]
      if (l.from && (!L || l.from.at[0] < 0 || l.from.at[1] > L.length || l.from.at[0] >= l.from.at[1])) note("points at nothing above", `${where}   ${JSON.stringify(l.from)}`)
      if (l.to && (l.to[0] < 0 || l.to[1] > typed.length || l.to[0] >= l.to[1])) note("points at nothing in the line", `${where}   ${JSON.stringify(l.to)}`)
    }
    // the sum it says to work out again is not what was typed
    const m = /^Work out \$([^$]*)\$ again/.exec(say)
    if (m && !/[a-z\\]/.test(m[1].replace(/\\times/g, "")) ) {
      const v = Function(`return ${m[1].replace(/\\times/g, "*").replace(/- -/g, "- (-1)*")}`)()
      if (typed.split(/[=+]/).some(t => /^−?[\d.]+$/.test(t) && Math.abs(Number(t.replace("−", "-")) - v) < 1e-9) && !/[xy].*[xy]/.test(typed)) lately++
    }
  }
  return J
}
/** A line with one thing changed. */
function changed(v) {
  const out = new Set()
  for (let i = 0; i < v.length; i++) {
    if (v[i] === "+") out.add(v.slice(0, i) + "−" + v.slice(i + 1))
    if (v[i] === "−") out.add((i === 0 || /[=(÷×]/.test(v[i - 1]) ? v.slice(0, i) : v.slice(0, i) + "+") + v.slice(i + 1))
    if (/\d/.test(v[i]) && !/\d/.test(v[i + 1] ?? "")) { out.add(v.slice(0, i) + String((Number(v[i]) + 1) % 10) + v.slice(i + 1)); out.add(v.slice(0, i) + String((Number(v[i]) + 9) % 10) + v.slice(i + 1)) }
  }
  return [...out].filter(w => !/(^|[^\d.])0[xy\d]|÷0|=$|^=/.test(w))
}

for (let n = 0; n < N; n++) {
  const x = rnd() < 0.8 ? some(-6, 6) : some(-9, 9) / 2, y = rnd() < 0.8 ? some(-6, 6) : some(-9, 9) / 2
  let a, b, c, d
  do { a = some(-7, 7); b = some(-7, 7); c = some(-7, 7); d = some(-7, 7) } while (a * d === b * c)
  const A = [a, b, a * x + b * y], B = [c, d, c * x + d * y]
  // (sometimes a line is not in columns: 2y = x + 12)
  const askew = rnd() < 0.2, first = [askew ? `${term(A[1], "y")}=${join([term(-A[0], "x"), num(A[2])])}` : line(A), line(B)]
  const K = pairKind({ eqs: first, model: [] })
  const w = int(0, 1), u = 1 - w, L = [Math.abs(A[w]), Math.abs(B[w])], g = ((p, q) => { while (q) [p, q] = [q, p % q]; return p })(L[0], L[1]), m = [L[1] / g, L[0] / g]
  const mA = A.map(v => v * m[0]), mB = B.map(v => v * m[1]), add = Math.sign(A[w]) !== Math.sign(B[w]), C = mA.map((v, i) => (add ? v + mB[i] : v - mB[i]))
  const val = [x, y], U = ["x", "y"][u], W = ["x", "y"][w], P = rnd() < 0.5 ? A : B
  // the usual way, line by line
  const steps = [...(m[0] > 1 ? [line(mA)] : []), ...(m[1] > 1 ? [line(mB)] : []), `${term(C[u], U)}=${num(C[2])}`, `${U}=${num(val[u])}`,
    join(w ? [num(P[0] * x), term(P[1], "y")] : [term(P[0], "x"), num(P[1] * y)]) + `=${num(P[2])}`, `${term(P[w], W)}=${num(P[2] - P[u] * val[u])}`, `${W}=${num(val[w])}`]
  const lines = [...first]
  for (const s of steps) {
    if (lines.includes(s)) continue
    const J = check(K, lines, s, x, y)
    for (const t of changed(s)) check(K, lines, t, x, y)
    // slips of its own kind
    if (s === steps.find(t => t === `${term(C[u], U)}=${num(C[2])}`)) {
      check(K, lines, `${term(C[u], U)}=${num(add ? mA[2] - mB[2] : mA[2] + mB[2])}`, x, y)
      const D = add ? mA[u] - mB[u] : mA[u] + mB[u]
      if (D) { check(K, lines, `${term(D, U)}=${num(C[2])}`, x, y); check(K, lines, `${U}=${num(C[2] / D)}`, x, y) }
    }
    if (!J || J.k === "wrong") break
    if (J.k === "right") { lines.push(J.v); if (J.done) break }
  }
  // the other way: one letter written in terms of the other, and put into the other line
  if (Math.abs(A[w]) === 1) {
    const s0 = A[w], E = join([term(-A[u] * s0, U), A[2] * s0 ? num(A[2] * s0) : ""]), own = `${W}=${E}`, T0 = `${term(B[u], U)}`, k = B[w]
    const put = `${join([T0, `${k < 0 ? "−" : ""}${Math.abs(k) === 1 ? "" : Math.abs(k)}(${E})`])}=${num(B[2])}`, open = `${join([T0, term(-A[u] * s0 * k, U), A[2] * s0 * k ? num(A[2] * s0 * k) : ""])}=${num(B[2])}`
    const ls = [...first]
    for (const s of [own, put, open]) {
      const J = ls.includes(s) ? null : check(K, ls, s, x, y)
      for (const t of changed(s)) check(K, ls, t, x, y)
      if (J?.k === "right") ls.push(J.v)
    }
    // the bracket left out
    check(K, [...first, own], `${join([T0, term(-A[u] * s0 * k, U), A[2] * s0 ? num(A[2] * s0) : ""])}=${num(B[2])}`, x, y)
  }
}

for (const [what, ws] of bad) { console.log(`✗ ${what}: ${ws.length}`); for (const w of ws.slice(0, 12)) console.log(`    ${w}`) }
console.log(`${checks} checks, ${[...bad.values()].reduce((n, w) => n + w.length, 0)} problems   (${wrongs} wrong lines, ${vague} without a named slip${lately ? `, ${lately} sums that are right` : ""})`)
process.exit(bad.size ? 1 : 0)
