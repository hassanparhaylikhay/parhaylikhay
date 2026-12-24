#!/usr/bin/env node
/**
 * The open board's judge (components/beats/number/openline.ts), without a
 * browser: lines students really write, right and wrong, and what each gets
 * back; then random equations, solved in random right steps (every line must
 * be ticked) and with one slip put in (it must be caught, and named).
 *
 *   node tests/lessons/open-line.mjs           SHOW=1 prints every listed line, MISSED=1 the random slips not named
 */
import { registerHooks } from "node:module"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

// the lesson code imports its neighbours without ".ts"
registerHooks({
  resolve(spec, ctx, next) {
    if (/^\.\.?\//.test(spec) && !/\.\w+$/.test(spec)) return next(`${spec}.ts`, ctx)
    return next(spec, ctx)
  },
})
const HERE = path.dirname(fileURLToPath(import.meta.url))
const { judge, lineOf, readLine, stageOf, solutionOf, numTex } = await import(pathToFileURL(path.resolve(HERE, "../../components/beats/number/openline.ts")).href)

let checks = 0
const bad = []
const U = s => s.replace(/-/g, "−").replace(/ /g, "").replace(/\//g, "÷")
/** Judges `typed` after the lines `before`; wants its kind and (part of) what it says. */
function want(before, typed, k, say, more = {}) {
  checks++
  const j = judge(U(typed), before.map(b => lineOf(U(b))))
  const said = j.k === "wrong" ? j.slip.say : j.say
  const probs = []
  if (j.k !== k) probs.push(`is ${j.k}, not ${k}`)
  if (say !== undefined && !said.includes(say)) probs.push(`does not say "${say}"`)
  if (more.done !== undefined && !!j.done !== more.done) probs.push(`done is ${j.done}`)
  if (more.kind && j.slip?.kind !== more.kind) probs.push(`slip is ${j.slip?.kind}, not ${more.kind}`)
  if (more.at !== undefined) { const u = U(typed); const got = j.slip?.caret === undefined ? "none" : `${u.slice(0, j.slip.caret)}|${u.slice(j.slip.caret)}`; if (got !== U(more.at)) probs.push(`cursor at ${got}, not ${U(more.at)}`) }
  if (more.put !== undefined && Math.abs((j.put ?? NaN) - more.put) > 1e-6) probs.push(`puts back ${j.put}`)
  if (more.fresh !== undefined && (j.slip?.fresh ?? "") !== more.fresh) probs.push(`starts again: ${j.slip?.fresh}`)
  if (probs.length) bad.push(`${before.at(-1)}  >  ${typed}: ${probs.join("; ")}   [${j.k}: ${said}]`)
  else if (process.env.SHOW) console.log(`${before.at(-1).padEnd(22)} > ${typed.padEnd(28)} ${j.k}${j.done ? " done" : ""}  ${said}`)
}

// ── question 1: 9 − 5x = 2x − 12 ─────────────────────────────────────────
const Q = ["9 - 5x = 2x - 12"]
// right lines, any way round
want(Q, "9 + 12 = 2x + 5x", "right", "Both of them changed sign")
want(Q, "9 = 2x + 5x - 12", "right", "The $-5x$ became $+5x$")
want(Q, "9 - 5x + 12 = 2x", "right", "The $-12$ became $+12$")
want(Q, "9 = -12 + 2x + 5x", "right", "The $-5x$ became $+5x$")
want(Q, "21 = 7x", "right", "one $x$ term and one number")
want(Q, "-5x - 2x = -12 - 9", "right", "Both of them")
want(Q, "-7x = -21", "right", "one $x$ term and one number")
want(Q, "7x = 21", "right", "one $x$ term and one number")
want(Q, "2x + 5x = 9 + 12", "right", "Both of them changed sign")
want(Q, "2x - 12 = 9 - 5x", "right", "the other way round")
want(Q, "9 - 5x + 5x = 2x - 12 + 5x", "right", "the same to both sides")
want(Q, "9 - 5x + 12 = 2x - 12 + 12", "right", "the same to both sides")
want(Q, "9 = 7x - 12", "right")
want(Q, "0 = 7x - 21", "right")
want(Q, "9 - 5x - 2x + 12 = 0", "right", "Both of them")
want(Q, "x = 3", "right", "", { done: true })
want(Q, "3 = x", "right", "", { done: true })
want(Q, "x = +3", "right", "", { done: true })
want(Q, "x = 21/7", "right", "Now work out $21 \\div 7$", { done: false })
want(Q, "x = -21/-7", "right", "Now work out $-21 \\div (-7)$", { done: false })
want(Q, "x = (9+12)/7", "right", "Now work out the right side", { done: false })
want([...Q, "9 + 12 = 2x + 5x"], "21 = 7x", "right", "one $x$ term and one number")
want([...Q, "9 + 12 = 2x + 5x"], "21 = 2x + 5x", "right", "worked out right")
want([...Q, "21 = 7x"], "x = 21/7", "right", "Now work out")
want([...Q, "21 = 7x"], "7x = 21", "right", "the other way round")
want([...Q, "21 = 7x", "x = 21/7"], "x = 3", "right", "", { done: true })
// the slips
want(Q, "9 - 12 = 2x + 5x", "wrong", "The $-12$ crossed over, so it becomes $+12$.", { kind: "sign", at: "9 -|12 = 2x + 5x" })
want(Q, "9 + 12 = 2x - 5x", "wrong", "The $-5x$ crossed over, so it becomes $+5x$.", { kind: "sign", at: "9 + 12 = 2x -|5x" })
want(Q, "9 + 12 = -5x + 2x", "wrong", "The $-5x$ crossed over, so it becomes $+5x$.", { kind: "sign", at: "9 + 12 = -|5x + 2x" })
want(Q, "9 - 12 = 2x - 5x", "wrong", "both change sign", { kind: "sign", at: "9 -|12 = 2x - 5x" })
want(Q, "9 = 2x - 5x - 12", "wrong", "The $-5x$ crossed over", { kind: "sign", at: "9 = 2x -|5x - 12" })
want(Q, "9 - 5x - 12 = 2x", "wrong", "The $-12$ crossed over", { kind: "sign", at: "9 - 5x -|12 = 2x" })
want(Q, "-3 = 7x", "wrong", "The $-12$ crossed over, so it becomes $+12$.", { kind: "sign" })
want(Q, "-3 - 5x = 2x", "wrong", "The $-12$ crossed over, so it becomes $+12$.", { kind: "sign" })
want(Q, "21 = -3x", "wrong", "The $-5x$ crossed over, so it becomes $+5x$.", { kind: "sign" })
want(Q, "-5x + 2x = -12 - 9", "wrong", "The $2x$ crossed over, so it becomes $-2x$.", { kind: "sign", at: "-5x +|2x = -12 - 9" })
want(Q, "2x - 5x = -12 - 9", "wrong", "The $2x$ crossed over", { kind: "sign", at: "|2x - 5x = -12 - 9" })
want(Q, "-5x - 2x = -12 + 9", "wrong", "The $9$ crossed over, so it becomes $-9$.", { kind: "sign", at: "-5x - 2x = -12 +|9" })
want(Q, "-5x - 2x = 9 - 12", "wrong", "The $9$ crossed over, so it becomes $-9$.", { kind: "sign", at: "-5x - 2x = |9 - 12" })
want(Q, "9 - 5x + 5x = 2x - 12 - 5x", "wrong", "The $-5x$ crossed over", { kind: "sign" })
want(Q, "9 + 5x = 2x - 12", "wrong", "The $-5x$ hasn't crossed over, so it keeps its sign.", { kind: "stay", at: "9 +|5x = 2x - 12" })
want(Q, "9 + 5x = 2x + 12", "wrong", "only when its term crosses", { kind: "stay", at: "9 +|5x = 2x + 12" })
want(Q, "9 + 12 = 2x + 5x - 12", "wrong", "has crossed over, so take it off the right side", { kind: "twice", at: "9 + 12 = 2x + 5x - 12|" })
want(Q, "9 - 5x = 2x + 5x - 12", "wrong", "has crossed over, so take it off the left side", { kind: "twice", at: "9 - 5x| = 2x + 5x - 12" })
want(Q, "9 = 2x + 5x", "wrong", "The $-12$ is missing", { kind: "lost" })
want(Q, "9 + 12 = 5x", "wrong", "The $2x$ is missing", { kind: "lost" })
want(Q, "9 + 21 = 2x + 5x", "wrong", "The line above has $-12$. Check that number.", { kind: "copy", at: "9 + 21| = 2x + 5x" })
want(Q, "9 + 12 = 3x + 5x", "wrong", "The line above has $2x$. Check that number.", { kind: "copy", at: "9 + 12 = 3|x + 5x" })
want(Q, "4x = 2x - 12", "wrong", "$9$ and $-5x$ aren't like terms", { kind: "unlike" })
want(Q, "9 - 5x = -10x", "wrong", "$-12$ and $2x$ aren't like terms", { kind: "unlike" })
want(Q, "4x = -10x", "wrong", "aren't like terms", { kind: "unlike" })
want(Q, "20 = 7x", "wrong", "The $x$ terms are right. Work out the numbers again.", { kind: "number", at: "20| = 7x" })
want(Q, "21 = 3x", "wrong", "The numbers are right. Work out the $x$ terms again.", { kind: "xterms", at: "21 = 3|x" })
want([...Q, "9 + 12 = 2x + 5x"], "20 = 7x", "wrong", "Work out $9 + 12$ again.", { kind: "number", at: "20| = 7x" })
want([...Q, "9 + 12 = 2x + 5x"], "21 = 3x", "wrong", "Work out $2x + 5x$ again.", { kind: "xterms", at: "21 = 3|x" })
want([...Q, "9 + 12 = 2x + 5x"], "21 = 10x", "wrong", "Work out $2x + 5x$ again.")
want([...Q, "21 = 7x"], "x = 7/21", "wrong", "It's $21 \\div 7$, not $7 \\div 21$.", { kind: "divide", put: 1 / 3, fresh: "value" })
want([...Q, "21 = 7x"], "x = 14", "wrong", "so divide by it", { kind: "divide", fresh: "value" })
want([...Q, "21 = 7x"], "x = 21 - 7", "wrong", "so divide by it", { kind: "divide" })
want([...Q, "21 = 7x"], "x = -3", "wrong", "The number is right. Check its sign.", { kind: "divide", at: "x = -|3", fresh: "" })
want([...Q, "21 = 7x"], "x = 147", "wrong", "so divide by it", { kind: "divide" })
want([...Q, "21 = 7x"], "x = 21", "wrong", "still multiplies $x$", { kind: "divide" })
want([...Q, "21 = 7x"], "x = 4", "wrong", "$7 \\times 4$ is $28$, not $21$.", { kind: "divide", put: 4 })
want([...Q, "21 = 7x"], "3 = 7x", "wrong", "Divide the $7x$ as well", { kind: "oneside" })
want([...Q, "-7x = -21"], "x = -3", "wrong", "Dividing by a negative number changes the sign", { kind: "divide" })
want([...Q, "-7x = -21"], "x = 3", "right", "", { done: true })
// a jump to the answer: the slip behind it, when it can be told
want(Q, "x = 5", "wrong", "Write the line before it", { kind: "other", put: 5, fresh: "line" })
want(Q, "x = 1", "wrong", "Check the signs of the terms that crossed over.", { kind: "sign", put: 1 })
want(Q, "x = -7", "wrong", "Did the $-5x$ change its sign when it crossed?", { kind: "sign", put: -7 })
want(Q, "x = 7", "wrong", "Did the $2x$ change its sign when it crossed?", { kind: "sign", put: 7 })
want(Q, "x = -3/7", "wrong", "Did the $-12$ change its sign when it crossed?", { kind: "sign", put: -3 / 7 })
want(Q, "x = -3", "wrong", "The number is right. Check its sign.", { put: -3, at: "x = -|3" })
want(Q, "x = 3.01", "wrong", undefined, { put: 3.01 })
// not a line yet, or nothing new: calm, never a mistake
want(Q, "21", "calm", "A line has two sides")
want(Q, "= 21", "calm", "both sides of the $=$")
want(Q, "9 + = 2x", "calm", "isn't finished yet")
want(Q, "3(x + 2 = 9", "calm", "isn't finished yet")
want(Q, "9 - 5x = 2x - 12", "calm", "That's the line above")
want([...Q, "21 = 7x"], "9 - 5x = 2x - 12", "calm", "already there")
want(Q, "3x = 3x", "calm", "Both sides are the same")
want(Q, "7 = 21/x", "calm", "Keep $x$ out of the bottom")
want(Q, "9 = 5xx", "calm", "$x$ times $x$")
want(Q, "21 = 0", "wrong", "The $x$ has gone")

// ── question 2: 3x = 1 − 5(x + 4) ────────────────────────────────────────
const B = ["3x = 1 - 5(x + 4)"]
want(B, "3x = 1 - 5x - 20", "right", "The $-5$ multiplies both terms")
want(B, "3x = -5x - 19", "right", "The $-5$ multiplies both terms")
want(B, "3x + 5x = 1 - 20", "right", "two steps in one line")
want(B, "8x = -19", "right", "one $x$ term and one number")
want(B, "3x + 5(x + 4) = 1", "right")
want(B, "x = -19/8", "right", "", { done: true })
want(B, "x = 19/-8", "right", "tidy up the signs", { done: false })
want(B, "x = -57/24", "right", "$3$ goes into both", { done: false })
want(B, "x = -2.375", "right", "", { done: true })
want(B, "x = -2.38", "right", "", { done: true })
want(B, "x = -2.4", "calm", "rounded too much")
want(B, "x = -2", "wrong")
want([...B, "3x = 1 - 5x - 20"], "3x + 5x = 1 - 20", "right", "The $-5x$ became $+5x$")
want(B, "3x = 1 - 5x + 20", "wrong", "$-5 \\times 4$ is negative, so check its sign.", { kind: "bracket", at: "3x = 1 - 5x +|20" })
want(B, "8x = 21", "wrong", "$-5 \\times 4$ is negative, so check its sign.", { kind: "bracket" })
want(B, "3x = 1 - 5x + 4", "wrong", "The $-5$ multiplies the $4$ as well.", { kind: "bracket" })
want(B, "3x = 1 - 5x - 4", "wrong", "The $-5$ multiplies the $4$ as well", { kind: "bracket", at: "3x = 1 - 5x - 4|" })
want(B, "3x = 1 - 5x - 25", "wrong", "Work out $-5 \\times 4$ again", { kind: "bracket", at: "3x = 1 - 5x - 25|" })
want(B, "3x = -4(x + 4)", "wrong", "belongs to the bracket", { kind: "bracket" })
want(B, "3x = -4x - 16", "wrong", "belongs to the bracket", { kind: "bracket" })
want(B, "3x - 5x = 1 - 20", "wrong", "The $-5x$ crossed over, so it becomes $+5x$.", { kind: "sign", at: "3x -|5x = 1 - 20" })
want([...B, "8x = -19"], "x = 19/8", "wrong", "A negative divided by a positive is negative", { kind: "divide", at: "x = |19/8" })
want([...B, "8x = -19"], "x = -8/19", "wrong", "It's $-19 \\div 8$, not $8 \\div (-19)$", { kind: "divide" })
want([...B, "8x = -19"], "x = -27", "wrong", "divide by it", { kind: "divide" })

// ── what is left to do ───────────────────────────────────────────────────
for (const [v, s] of [["9 - 5x = 2x - 12", "both"], ["9 + 12 = 2x + 5x", "collect"], ["21 = 7x", "divide"], ["9 + 12 = 7x", "collect"], ["21 = 2x + 5x", "collect"], ["7x - 12 = 9", "apart"], ["3x = 1 - 5(x + 4)", "bracket"], ["9 = 7x - 12", "apart"], ["0 = 7x - 21", "apart"], ["9 - 5x - 2x + 12 = 0", "collect"], ["-7x = -21", "divide"]]) {
  checks++
  if (stageOf(lineOf(U(v))) !== s) bad.push(`${v} is at "${stageOf(lineOf(U(v)))}", not "${s}"`)
}
checks++
if (numTex(-16) !== "-16" || numTex(-2.375) !== "-2.375" || numTex(1 / 3) !== "\\tfrac{1}{3}" || numTex(-57 / 7) !== "-\\tfrac{57}{7}") bad.push(`numTex ${[numTex(-16), numTex(-2.375), numTex(1 / 3), numTex(-57 / 7)].join(" ")}`)

// ── random equations ─────────────────────────────────────────────────────
let seed = 20261223
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1))
const nz = (a, b) => { let n = 0; while (!n) n = int(a, b); return n }
const T = (c, x) => ({ c, x })
const write = ts => ts.map((t, i) => { const m = Math.abs(t.c), b = t.x ? `${m === 1 ? "" : m}x` : `${m}`; return `${t.c < 0 ? "−" : i ? "+" : ""}${b}` }).join("") || "0"
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = int(0, i); [b[i], b[j]] = [b[j], b[i]] } return b }
const say = j => (j.k === "wrong" ? j.slip.say : j.say)
let right = 0, wrongs = 0, named = 0, ambiguous = 0
for (let n = 0; n < 4000; n++) {
  const L = shuffle([T(nz(-12, 12), false), T(nz(-9, 9), true)]), R = shuffle([T(nz(-9, 9), true), T(nz(-20, 20), false)])
  const m = L.find(t => t.x).c - R.find(t => t.x).c
  if (!m) continue
  const q = `${write(L)}=${write(R)}`, lines = [lineOf(q)]
  const sol = solutionOf(lines[0])
  const step = (typed, wantDone) => {
    checks++
    const j = judge(typed, lines)
    if (j.k !== "right" || (wantDone !== undefined && j.done !== wantDone)) { bad.push(`random: ${q} then ${lines.at(-1).v} > ${typed}: ${j.k} ${say(j)}`); return false }
    right++
    lines.push(j.line)
    return true
  }
  // solve it in right steps, some of them skipped, the x terms gathered on a random side
  const xs = rnd() < 0.5 ? "L" : "R"
  const moved = side => [...(side === "L" ? L : R).filter(t => t.x === (side === xs)), ...(side === "L" ? R : L).filter(t => t.x === (side === xs)).map(t => T(-t.c, t.x))]
  const l1 = shuffle(moved("L")), r1 = shuffle(moved("R"))
  if (rnd() < 0.8 && !step(`${write(l1)}=${write(r1)}`)) continue
  const tot = ts => T(ts.reduce((a, t) => a + t.c, 0), ts[0].x)
  const a = xs === "L" ? tot(l1).c : tot(r1).c, b = xs === "L" ? tot(r1).c : tot(l1).c
  const ax = write([T(a, true)]), bb = b === 0 ? "0" : write([T(b, false)])
  const flat = xs === "L" ? `${ax}=${bb}` : `${bb}=${ax}`
  if (rnd() < 0.8 && lines.at(-1).v !== flat && !step(flat)) continue
  const g = (x, y) => (y ? g(y, x % y) : Math.abs(x)), k = g(a, b), p = (b / k) * Math.sign(a), d = Math.abs(a) / k
  if (Math.abs(a) !== 1 || b % a !== 0 || lines.at(-1).v.replace(/^x=|=x$/, "") === lines.at(-1).v) step(`x=${p < 0 ? "−" : ""}${Math.abs(p)}${d === 1 ? "" : `÷${d}`}`, true)

  // the same first line with one term keeping its sign as it crosses
  const crossing = [...(xs === "L" ? R : L).filter(t => t.x).map(t => ({ t, to: xs })), ...(xs === "L" ? L : R).filter(t => !t.x).map(t => ({ t, to: xs === "L" ? "R" : "L" }))]
  const bent = crossing[int(0, crossing.length - 1)]
  let turned = false
  const flip = (ts, side) => ts.map(t => { if (turned || side !== bent.to || t.x !== bent.t.x || t.c !== -bent.t.c) return t; turned = true; return T(-t.c, t.x) })
  const wrong = `${write(flip(moved("L"), "L"))}=${write(flip(moved("R"), "R"))}`
  checks++
  const now = readLine(wrong), s2 = "bad" in now ? null : solutionOf(now)
  if (s2 !== null && Math.abs(s2 - sol) < 1e-7) { ambiguous++; continue }
  const j = judge(wrong, [lines[0]])
  if (j.k !== "wrong" && j.k !== "calm") { bad.push(`random slip: ${q} > ${wrong}: ${j.k} ${say(j)}`); continue }
  wrongs++
  if (j.k === "wrong" && j.slip.kind === "sign" && j.slip.say.includes(`$${write([bent.t]).replace("−", "-")}$`)) named++
  else if (process.env.MISSED) console.log(`  unnamed: ${q}  >  ${wrong}: ${say(j)}`)
  // its cursor: one key there mends it
  if (j.k === "wrong" && j.slip.kind === "sign" && j.slip.links?.length === 1 && j.slip.caret !== undefined) {
    checks++
    const at = j.slip.caret, head = wrong.slice(0, at), tail = wrong.slice(at)
    const mended = /[+−]$/.test(head) ? head.slice(0, -1) + (head.endsWith("−") ? (/(^|=)−$/.test(head) ? "" : "+") : "−") + tail : `${head}−${tail}`
    if (judge(mended, [lines[0]]).k !== "right") bad.push(`random slip: ${q} > ${wrong}: one key at the cursor gives ${mended}, still not right`)
  }
}
checks++
if (named / wrongs < 0.97) bad.push(`only ${named} of ${wrongs} random sign slips were named`)

console.log(`${right} right lines ticked, ${named} of ${wrongs} random sign slips named (${ambiguous} more came out right anyway)`)
for (const b of bad.slice(0, 40)) console.log("  " + b)
console.log(`${checks} checks, ${bad.length} problems`)
process.exit(bad.length ? 1 : 0)
