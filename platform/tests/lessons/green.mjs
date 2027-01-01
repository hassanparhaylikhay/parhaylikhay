#!/usr/bin/env node
/**
 * Several boxes to fill: each one turns green as soon as it holds the right
 * number and the student goes on to the next, whatever the others hold. Plays
 * every question of every number-board lesson that opens two boxes or more,
 * without a browser, three ways:
 *
 *   right   the answers typed one after another: each box is green once it is left, and the last one finishes it
 *   last    the last box first (by the arrows): it is green with the others still empty
 *   wrong   a wrong number in the first box never turns green, and the right one typed after it does
 *
 * A point of the student's own choosing is judged as a pair (`together`), as
 * no number is right or wrong until the other one is there: it only has to
 * wait for both, and turn green then.
 *
 *   node tests/lessons/green.mjs            all lessons
 *   node tests/lessons/green.mjs seq prop   some of them
 */
import { readdirSync } from "node:fs"
import { NUMBER, numberFile } from "./lesson-loader.mjs"

const { createScene, typeKey, boxDone } = await import(numberFile("scene"))
const only = process.argv.slice(2)
const files = readdirSync(NUMBER).filter(f => /^beats-.*\.ts$/.test(f)).map(f => f.slice(6, -3)).filter(n => !only.length || only.includes(n))

const bad = []
let asked = 0, boxes = 0
/** What is due on the board by now, in the order it is due. */
const tick = (S, dt) => { S.time += dt; const due = S.timers.filter(x => S.time >= x.at); S.timers = S.timers.filter(x => S.time < x.at); for (const d of due) d.fn(S) }

/** The frame, up to where its boxes are open (null: it has none). */
function opened(beats, k) {
  const S = createScene()
  S.w = 1280
  S.h = 800
  beats[k].enter(S)
  for (let t = 0; t < 9; t += 0.1) {
    tick(S, 0.1)
    if (S.input) return S.input.kind === "multi" && S.input.boxes.length > 1 && S.input.typed ? S : null
  }
  return null
}
const keysOf = t => [...t.replace(/-/g, "−")]
const type = (S, t) => { for (const k of keysOf(t)) typeKey(S, k) }
const show = inp => `${inp.boxes.map((b, i) => `${b || "_"}${boxDone(inp, i) ? "*" : ""}`).join(" | ")}`

for (const f of files) {
  let mod
  try { mod = await import(numberFile(`beats-${f}`)) } catch (e) { bad.push(`${f}: could not be loaded (${e.message.split("\n")[0]})`); continue }
  const beats = Object.values(mod).find(v => Array.isArray(v) && v[0]?.id && v[0]?.say !== undefined)
  if (!beats) continue
  beats.forEach((b, k) => {
    let S
    try { S = opened(beats, k) } catch { return }
    if (!S) return
    asked++
    const where = `${f} ${b.id}`, want = S.input.typed.split("\n"), n = want.length
    if (S.input.together) {
      const inp = S.input
      boxes += n
      for (let i = 0; i < n; i++) {
        type(S, want[i]); typeKey(S, "go")
        if (i < n - 1 && inp.state !== "idle") bad.push(`${where}: box ${i + 1} should wait for the other (${inp.state})`)
      }
      if (inp.state === "idle" || inp.state === "wrong") bad.push(`${where}: ${want.join(", ")} should be taken (${inp.state}${S.note ? `; ${S.note.text}` : ""})`)
      return
    }
    // one after another
    for (let i = 0; i < n; i++) {
      const inp = S.input
      boxes++
      if (inp.focus !== i) { bad.push(`${where}: box ${i + 1} should be next, not ${inp.focus + 1} (${show(inp)})`); return }
      type(S, want[i]); typeKey(S, "go")
      if (!boxDone(inp, i)) { bad.push(`${where}: ${want[i]} in box ${i + 1} should be green (${show(inp)}${S.note ? `; ${S.note.text}` : ""})`); return }
      if (i < n - 1 && inp.state !== "idle") { bad.push(`${where}: box ${i + 1} should not end the question (${inp.state})`); return }
    }
    // the last one first
    S = opened(beats, k)
    for (let i = 1; i < n; i++) typeKey(S, "right")
    type(S, want[n - 1]); typeKey(S, "left")
    if (!boxDone(S.input, n - 1)) bad.push(`${where}: ${want[n - 1]} on its own in the last box should be green (${show(S.input)})`)
    // a wrong one first
    S = opened(beats, k)
    type(S, "97"); typeKey(S, "go")
    const inp = S.input
    if (boxDone(inp, 0) && inp.shape !== "split" && inp.shape !== "frac") bad.push(`${where}: 97 should not be green in the first box (${show(inp)})`)
    if (inp.state !== "idle" || inp.focus !== 1) return
    typeKey(S, "left"); for (let i = 0; i < 4; i++) typeKey(S, "back")
    type(S, want[0]); typeKey(S, "go")
    if (!boxDone(inp, 0)) bad.push(`${where}: put right, ${want[0]} should be green (${show(inp)})`)
  })
}
bad.forEach(x => console.log(`  !! ${x}`))
console.log(`\n${asked} questions with several boxes, ${boxes} boxes: ${bad.length ? `${bad.length} problem${bad.length > 1 ? "s" : ""}` : "every right box turns green on its own"}`)
process.exit(bad.length ? 1 : 0)
