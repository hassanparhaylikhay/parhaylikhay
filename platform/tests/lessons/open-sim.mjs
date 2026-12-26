#!/usr/bin/env node
/**
 * A student without a browser, for every question on the open board in every
 * lesson. Each question is played three ways:
 *
 *   right   its model lines, one by one: every one has to be ticked, and the last one has to finish it
 *   stuck   a hint on every line: each question the hint asks is answered (the wrong choices first), then a
 *           second hint has to start the line, and the model line has to go on from what it started
 *   wrong   the model lines with one thing changed: a wrong line must never be ticked, and must get a word
 *
 * Everything said is checked: it has to be drawable, short enough for a phone,
 * and free of leftovers (undefined, 1x, + −).
 *
 *   node tests/lessons/open-sim.mjs                 all lessons
 *   SHOW=1 node tests/lessons/open-sim.mjs equations     what is said, to read through (SHOW=2: the wrong lines too)
 *   PHRASES=file.json node tests/lessons/open-sim.mjs     everything said, for phrases.cjs to measure on a phone
 */
import { readdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { NUMBER, katex, numberFile, fileAt } from "./lesson-loader.mjs"

const { createScene, typeKey, pick } = await import(numberFile("scene"))
const { modelLine } = await import(numberFile("openkind"))
const { keysOf: keysFor } = await import(numberFile("fracline"))

const only = process.argv.slice(2), SHOW = Number(process.env.SHOW ?? 0)
// (the older lessons on other boards keep their questions for the open board in a file beside their own)
// (pythagoras/more.ts is "pythagoras", terms/more-circles.ts is "circles")
const BOARDS = path.dirname(NUMBER), PAGE_FILES = Object.fromEntries(readdirSync(BOARDS, { withFileTypes: true }).filter(d => d.isDirectory()).flatMap(({ name: d }) => readdirSync(path.join(BOARDS, d)).flatMap(f => { const m = /^more(?:-(.+))?\.ts$/.exec(f); return m ? [[m[1] ?? d, path.join(BOARDS, d, f)]] : [] })))
const PAGES = Object.keys(PAGE_FILES)
const files = [...readdirSync(NUMBER).filter(f => /^beats-.*\.ts$/.test(f)).map(f => f.slice(6, -3)), ...PAGES].filter(n => !only.length || only.includes(n))

let checks = 0
const bad = []
const note = (where, what) => bad.push(`${where}: ${what}`)
const print = (...a) => { if (SHOW) console.log(...a) }

/** What is said on the board, looked over. */
const seen = new Set(), said1 = new Map()
function words(where, text) {
  if (!text || seen.has(where + text)) return
  seen.add(where + text)
  said1.set(text, where)
  checks++
  const tex = [...text.matchAll(/\$([^$]*)\$/g)].map(m => m[1]), plain = text.replace(/\$([^$]*)\$/g, (_, t) => t.replace(/\\text\{([^}]*)\}/g, "$1").replace(/\\[a-zA-Z]+/g, "x").replace(/[{}^_\\ ]/g, ""))
  if ((text.match(/\$/g) ?? []).length % 2) note(where, `odd $ in "${text}"`)
  for (const t of tex) { try { katex.renderToString(t, { throwOnError: true, strict: false }) } catch (e) { note(where, `cannot be drawn: ${t} (${e.message.slice(0, 60)})`) } }
  if (/undefined|NaN|null|\[object|Infinity/.test(text)) note(where, `leftover in "${text}"`)
  if (tex.some(t => /(^|[^\d.])1(?=[a-z](?![a-z]))|\+ ?-|- ?-\s*\d|\+ ?\+/.test(t.replace(/\\[a-zA-Z]+/g, " ")))) note(where, `odd maths in "${text}"`)
  if (/—|  /.test(text)) note(where, `dash or double space in "${text}"`)
  if (plain.length > 112) note(where, `long (${plain.length}): "${text}"`)
}

const tick = (S, secs) => {
  for (let t = 0; t < secs; t += 0.05) {
    S.time += 0.05
    if (!S.timers.length) continue
    const due = S.timers.filter(x => S.time >= x.at)
    S.timers = S.timers.filter(x => S.time < x.at)
    for (const d of due) d.fn(S)
  }
}
/** The ids of everything drawn on the page now. */
const drawn = S => {
  const ids = new Set(), walk = n => { if (!n || typeof n !== "object") return; if (Array.isArray(n)) return n.forEach(walk); if (typeof n.id === "string") ids.add(n.id); Object.values(n).forEach(walk) }
  walk(S.eqFn?.(S))
  return ids
}
/** What a hint outlines, or asks to be tapped, has to be there (a list can name a sign that a first term doesn't have). */
const pointed = (S, where, what) => {
  const on = drawn(S)
  for (const b of S.boxes ?? []) { checks++; if (!b.ids.some(i => on.has(i))) note(where, `"${what}" points at something that isn't drawn (${b.ids.join() || "nothing"})`) }
  for (const t of S.page?.taps ?? []) { checks++; if (!t.ids.some(i => on.has(i))) note(where, `"${what}" asks for a tap on something that isn't drawn (${t.ids.join() || "nothing"})`) }
}
const until = (S, ok, secs = 12) => { for (let t = 0; t < secs && !ok(); t += 0.1) tick(S, 0.1); return ok() }
const said = S => S.voice?.text ?? null

/** The keys a line needs. */
// (a pad for volumes has a key of its own for a cube)
const cubed = (v, ops) => (ops?.includes("x³") ? v.replace(/\^\{3\}/g, "³") : v)
const keysOf = (v, cube) => [...cubed(v, cube ? ["x³"] : []).split("|").at(-1).replace(/([√∛ⓢⓒⓣⓈⒸⓉ])\(/g, "$1").replace(/\^/g, "")].map(c => ({ ...FN_KEY, "{": "xⁿ", "}": "xⁿ", "³": cube ? "x³" : "xⁿ", "²": "x²", "√": "sqrt", "∛": "cbrt" }[c] ?? c))
const FN_KEY = { "ⓢ": "sin", "ⓒ": "cos", "ⓣ": "tan", "Ⓢ": "sin⁻¹", "Ⓒ": "cos⁻¹", "Ⓣ": "tan⁻¹" }
/** A line on the keypad: x² and powers, a root opens its own bracket, ÷ again comes out from under a line. */
function typeLine(S, line) {
  const inp = S.input, v = keysFor(cubed(line, S.input?.algOps))
  if (!inp) return
  for (let i = 0; i < v.length; i++) {
    const ch = v[i]
    let k = ch
    if (ch === "^") continue
    if (ch === "{" || ch === "}") k = "xⁿ"
    if (ch === "√" || ch === "∛") { k = ch === "√" ? "sqrt" : "cbrt"; if (v[i + 1] === "(") i++ }
    if (FN_KEY[ch]) { k = FN_KEY[ch]; if (v[i + 1] === "(") i++ }
    if (ch === "²") k = "x²"
    if (ch === "³" && inp.algOps?.includes("x³")) k = "x³"
    else if (ch === "³") { S.typedAt = S.time; typeKey(S, "xⁿ"); typeKey(S, "3"); k = "xⁿ" }
    S.typedAt = S.time
    typeKey(S, k)
  }
}
const enter = S => { S.typedAt = S.time; typeKey(S, "go") }

function open(b) {
  const S = createScene()
  S.w = 1280
  S.h = 800
  b.enter(S)
  until(S, () => !!S.input || !!S.geo?.onTap || S.page?.done)
  return S
}
const isMark = S => !!S.page?.mark
/** An angle question: the angle is tapped, its size written, and its reason picked (the wrong ones first). */
function tapped(S, line) {
  const [id, , v] = line.split("|"), were = S.page.lines.length, heard = []
  if (!until(S, () => S.geo?.onTap && !S.page.settle && !S.page.asking && !S.page.hinting, 8)) return { said: `${id} cannot be tapped`, state: "wrong", typed: line }
  if (S.page.kind.aim !== id) S.geo.onTap(S, id)
  if (!until(S, () => !!S.input && S.page.open, 4)) return { said: `a tap on ${id} opens no line: ${said(S)}`, state: "wrong", typed: line }
  if (S.input.value) Object.assign(S.input, { value: "", caret: undefined, sel: undefined, state: "idle" })
  typeLine(S, v)
  enter(S)
  const s = said(S), st = S.input?.state
  until(S, () => S.choice?.state === "idle" || S.page.lines.length > were || S.page.done, 5)
  if (S.choice?.state === "idle") {
    const c = S.choice
    c.options.forEach((o, k) => { words(line, o); if (k !== c.answer) { pick(S, k); heard.push(`${o}: ${said(S)}`); words(line, said(S)); tick(S, 0.3); c.state = "idle" } })
    pick(S, c.answer)
    heard.push(`${c.options[c.answer]}: ${said(S)}`)
    words(line, said(S))
  }
  until(S, () => (S.page.lines.length > were && !S.page.settle && !S.page.asking) || S.page.done, 8)
  return { said: `${s}  ${heard.join("  |  ")}`, state: st, typed: line, heard: s }
}
/** Types a model line and lets it settle: what was said about it. */
function play(S, v) {
  if (v.includes("|")) return tapped(S, v)
  if (!S.input) return { said: said(S) }
  // (a line that was started is written over)
  if (S.input.value) Object.assign(S.input, { value: "", caret: undefined, sel: undefined, state: "idle" })
  typeLine(S, v)
  const typed = S.input?.value
  enter(S)
  const s = said(S), st = S.input?.state
  until(S, () => (S.page.open && S.input && !S.page.settle && S.input.state !== "right") || S.page.done, 8)
  return { said: s, state: st, typed }
}

for (const name of files) {
  let beats
  try { beats = PAGES.includes(name) ? (await import(fileAt(PAGE_FILES[name]))).PAGE : (await import(numberFile(`beats-${name}`))).BEATS } catch (e) { if (/BEATS|requested module/.test(String(e))) continue; throw e }
  for (const b of beats ?? []) {
    if (!b.open) continue
    const K = b.open.kind, where = `${name}/${b.id}`, model = K.model.map(m => modelLine(m).full)
    print(`\n── ${where}${b.open.guide ? " (together)" : ""}   ${K.first.join("   ")}`)
    if (b.open.card) {
      // (only a printed question is called one: ours has no part letters, and is not brought in as a past paper question)
      const S = open(b), made = !!S.question?.made, letters = /(^|\n)\s*\((?:[a-h]|[ivx]+)\)/.test(b.open.card)
      print(`   card: ${b.open.card.replace(/\n/g, " / ")}   [${made ? "ours" : "printed"}]`)
      checks++
      if (made ? letters || /past paper/i.test(b.say) : /new numbers/.test(b.say)) note(where, `its card says it is ${made ? "ours" : "from a past paper"}`)
    }
    checks++
    if (!b.say.trim()) note(where, "nothing is said over its card")
    words(where, b.say); words(where, b.open.ask)
    print(`   say: ${b.say}${b.open.ask ? `  ${b.open.ask}` : ""}`)
    if (b.open.card) for (const l of b.open.card.split("\n")) for (const m of l.matchAll(/\$([^$]*)\$/g)) { try { katex.renderToString(m[1], { throwOnError: true, strict: false }) } catch { note(where, `card cannot be drawn: ${m[1]}`) } }

    // ── the pad has every key the model needs (and a point, so that a pad never says what the answer is made of)
    const pad = new Set(K.keys.flat().flatMap(k => (k === "( )" ? ["(", ")"] : [k])))
    for (const k of new Set([".", ...model.flatMap(m => keysOf(m, pad.has("x³")))])) { checks++; if (!pad.has(k)) note(where, `its pad has no ${k} key`) }
    // (beside a picture the pad has a column of its own: no row can be longer than eight keys, and the arrow is as wide as two)
    if (b.open.scene) for (const r of K.keys) { checks++; if (r.length + (r.includes("go") ? 1 : 0) > 8) note(where, `a row of its pad is too long: ${r.join(" ")}`) }

    // ── right
    {
      const S = open(b), mark = isMark(S)
      for (const [i, v] of model.entries()) {
        checks++
        const r = play(S, v)
        words(where, r.heard ?? r.said)
        const last = i === model.length - 1
        if (!mark) {
          print(`   ${r.typed ?? v}   ${r.said}`)
          if (S.page.lines.length !== S.page.own + i + 1) { note(where, `model line ${v} was not taken: ${r.said}`); break }
          if (!!S.page.done !== last) { note(where, `${v}: ${S.page.done ? "finished early" : "did not finish"}`); if (S.page.done) break }
        } else if (S.page.lines.length !== S.page.own + i + 1) { note(where, `model line ${v} was not kept: ${r.said}`); break }
      }
      if (mark) {
        b.help.act(S)
        const heard = []
        until(S, () => { const s = said(S); if (s && heard.at(-1) !== s) heard.push(s); return S.page.done || !S.page.mark }, 30)
        if (!S.page.done) note(where, `the check did not take the model: ${heard.join(" > ")}`)
      }
      const heard = []
      if (!until(S, () => { const s = said(S); if (s && heard.at(-1) !== s) heard.push(s); return S.page.finished }, 30)) note(where, "never finished")
      heard.forEach(h => words(where, h))
      print(`   end: ${heard.join("  >  ")}`)
    }

    // ── stuck
    for (let i = 0; i < model.length; i++) {
      const S = open(b)
      for (const v of model.slice(0, i)) play(S, v)
      if (S.page.done) break
      if (S.page.mark) S.page.mark = false
      if (!S.page.hinting) b.help.act(S)
      const heard = []
      let first = !S.input?.value, turns = 0
      while (S.page.hinting && turns++ < 14) {
        const h = said(S)
        words(where, h)
        pointed(S, where, h)
        if (S.choice && S.choice.state === "idle") {
          const c = S.choice, wrongs = c.options.map((_, k) => k).filter(k => k !== c.answer), notes = []
          c.options.forEach(o => words(where, o))
          if (new Set(c.options).size !== c.options.length) note(where, `two choices alike: ${c.options.join(" | ")}`)
          for (const k of wrongs) { pick(S, k); notes.push(`${c.options[k]}: ${said(S)}`); words(where, said(S)); tick(S, 0.3); c.state = "idle" }
          pick(S, c.answer)
          words(where, said(S))
          heard.push(`${h}  [${c.options[c.answer]}]  ${notes.join("  |  ")}  >  ${said(S)}`)
          until(S, () => S.choice !== c || !S.page.hinting, 6)
        } else if (S.page.taps.length) {
          const T = S.page.taps, notes = []
          let went = false
          for (const t of T) {
            S.page.got(S, t.key)
            tick(S, 0.1)
            const now = said(S)
            words(where, now)
            // (the right one: the question moves on)
            if (S.page.taps !== T) { heard.push(`${h}  [tap ${t.key}]  ${notes.join("  |  ")}  >  ${now}`); went = true; break }
            notes.push(now)
          }
          if (!went) { note(where, `no right tap for: ${h}`); break }
          until(S, () => (S.choice && S.choice.state === "idle") || !S.page.hinting || (S.page.taps.length && S.page.taps !== T), 6)
        } else { until(S, () => !S.page.hinting || (S.choice && S.choice.state === "idle") || S.page.taps.length > 0, 8); if (heard.at(-1) !== h) heard.push(h) }
        checks++
      }
      if (S.page.hinting) note(where, `the hint on line ${i + 1} never ends`)
      const end = said(S)
      words(where, end)
      print(`   hint on ${S.page.lines.at(-1) ?? "(the words)"}:  ${heard.join("  >>  ")}  >  ${end}`)
      // the second hint starts the line
      if (first && !S.input?.value) {
        b.help.act(S)
        if (S.page.hinting) until(S, () => !S.page.hinting, 8)
        const v = S.input?.value, at = S.input?.caret ?? v?.length
        if (v) {
          words(where, said(S))
          print(`      started: ${v.slice(0, at)}▏${v.slice(at)}`)
          if (/(^|[^\d.])0(?=[a-z(])/.test(v)) note(where, `started with a 0 in front of a letter: ${v}`)
          // what was started has to be a part of a right line: the model's own next one, or a line the judge takes once it is filled in
          const next = model[i].split("|").at(-1), fits = next.startsWith(v.slice(0, at)) && next.endsWith(v.slice(at))
          if (!fits && SHOW) print(`      (the model goes on: ${next})`)
        } else print(`      nothing started: ${said(S)}`)
      }
    }

    // ── wrong
    const got = new Map(), aside = []
    for (let i = 0; i < model.length; i++) for (const [w, at] of changed(model[i])) {
      const S = open(b), before = model.slice(0, i)
      const J = K.judge(w, [...K.first, ...before])
      checks++
      const s = J.k === "wrong" ? J.slip.say : J.say
      words(where, s)
      got.set(`${before.at(-1) ?? K.first.at(-1) ?? ""}  >  ${w}`, `${J.k}: ${s}`)
      // the place it names is the place that was changed
      const far = J.k === "wrong" ? misses(J.slip, at) : null
      if (far) { const was = `${before.at(-1) ?? K.first.at(-1) ?? ""}  >  ${w}`; if (SHOW > 1) console.log(`     elsewhere: ${was}   ${s}   (${far})`); aside.push(was); if (/^(The line above has|Work out)|check its sign|crossed over, so it/.test(s)) note(where, `${was}: "${s}" ${far}`) }
      if (J.k === "wrong") {
        // what is shown for it has to come to an end with its words
        play(S, before[0] ?? "")
      }
    }
    if (SHOW > 1) for (const [k, v] of got) console.log(`     ${k}   ${v}`)
    const vague = [...got.values()].filter(v => /^wrong: (That doesn't follow|Write the line before)/.test(v)).length
    print(`   wrong lines: ${got.size}, without a named slip: ${vague}`)
    if (SHOW > 1 && aside.length) print(`   pointing somewhere else: ${aside.length}`)
  }
}

/** Does a slip point somewhere else in the line than at `at`? (null: no, or it points at nothing) */
function misses(slip, at) {
  const spans = [...(slip.links ?? []).map(l => l.to), Array.isArray(slip.fresh) ? slip.fresh : null].filter(Boolean), c = slip.caret
  if (!spans.length && c === undefined) return null
  if (spans.some(([a, b]) => at >= a - 1 && at <= b) || (c !== undefined && Math.abs(c - at) <= 1)) return null
  return `changed at ${at}, points at ${spans.map(x => x.join("-")).join(" ") || c}`
}
/** A line with one thing changed (a sign, a number), and where. */
function changed(v) {
  const out = new Map()
  for (let i = 0; i < v.length; i++) {
    if (v[i] === "+") out.set(v.slice(0, i) + "−" + v.slice(i + 1), i)
    if (v[i] === "−") out.set((i === 0 || /[=(÷×{∨<>≤≥]/.test(v[i - 1]) ? v.slice(0, i) : v.slice(0, i) + "+") + v.slice(i + 1), i)
    if (/\d/.test(v[i]) && !/\d/.test(v[i + 1] ?? "")) out.set(v.slice(0, i) + String((Number(v[i]) + 1) % 10) + v.slice(i + 1), i)
  }
  return [...out].filter(([w]) => w !== v)
}

if (process.env.PHRASES) writeFileSync(process.env.PHRASES, JSON.stringify([...said1].map(([text, where]) => ({ where, text }))))
const uniq = [...new Set(bad)]
for (const b of uniq.slice(0, 60)) console.log("✗ " + b)
console.log(`${checks} checks, ${uniq.length} problems`)
process.exit(uniq.length ? 1 : 0)
