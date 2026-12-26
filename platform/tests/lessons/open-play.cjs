// Plays a question on the open board (openboard.ts) in a browser, by its model
// lines: a line of algebra or a calculation is written on its keypad, an angle
// is tapped on the figure, its size written and its reason picked ("AOB|centre|116").
// With SLIPS=1 the first line of each goes in wrong first. Used by the number
// lessons (number-lib.cjs) and by the older ones with two boards (old-lib.cjs).
const { sleep } = require("./trig-lib.cjs")
const { startOver, keysFor } = require("./lib.cjs")
const { now } = require("./clock.cjs")

module.exports = T => {
  const { page, next, tap, tapSel, api, expect, fail, TOUCH } = T
  /** A press in the middle of a key (or a choice) lands on it, and not on something sticking out of the one beside it. Each pad is looked at once. */
  const padsSeen = new Set()
  const ownPress = async () => {
    const { pad, off } = await page.evaluate(() => {
      const bs = [...document.querySelectorAll("[class*=keyRow] button, [class*=choices] button")], name = b => b.getAttribute("aria-label") || b.textContent.slice(0, 14)
      const off = bs.flatMap(b => {
        const r = b.getBoundingClientRect(), at = [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]].map(([x, y]) => document.elementFromPoint(r.x + r.width * x, r.y + r.height * y))
        const e = r.width ? at.find(e => e && e.closest("button") && !b.contains(e)) : null
        return e ? [`${name(b)} has ${name(e.closest("button"))} over it`] : []
      })
      return { pad: bs.map(name).join(" "), off }
    })
    if (!pad || padsSeen.has(pad)) return
    padsSeen.add(pad)
    await expect(!off.length, `a press lands on the wrong key: ${off.join(", ")}`)
  }
  /** A key of the pad (some pads have both brackets on one key). */
  const keyOn = k => (k === "(" || k === ")" ? `button[aria-label="${k}"], button[aria-label="( )"]` : `button[aria-label="${k}"]`)
  const pick = async k => {
    const t0 = now()
    while (now() - t0 < 5000 && (await page.$$("[class*=choices] button")).length <= k) await sleep(100)
    const bs = await page.$$("[class*=choices] button")
    if (!bs[k]) return fail("no choice " + k)
    await ownPress()
    const r = await bs[k].boundingBox()
    await tap(r.x + r.width / 2, r.y + r.height / 2)
    await sleep(600)
  }
  const ON = { "²": "x²", "³": "x³", "^": "xⁿ", "}": "xⁿ", "√": "sqrt", "∛": "cbrt", "∨": "or", "±": "±", "ⓢ": "sin", "ⓒ": "cos", "ⓣ": "tan", "Ⓢ": "sin⁻¹", "Ⓒ": "cos⁻¹", "Ⓣ": "tan⁻¹", "\n": "Check" }, REAL = { "−": "-", "÷": "/", "×": "*", "π": "p", "\n": "Enter" }
  /** Writes a line in the empty outline and sends it: real keys, and the keypad on a phone (and for what a keyboard has no key for). */
  const writeLine = async line => {
    const ks = [], v = await keysFor(page, line)
    // (a pad with a key for a cube has no need of the power key)
    const cube = !!(await page.$(keyOn("x³")))
    for (let i = 0; i < v.length; i++) {
      if (cube && v.startsWith("^{3}", i)) { ks.push("³"); i += 3; continue }
      if (v[i] === "{") continue
      if (v[i] === "³" && !cube) { ks.push("^", "3", "}"); continue }
      ks.push(v[i])
      // (a root opens its own bracket, and so does sin)
      if (/[√∛ⓢⓒⓣⓈⒸⓉ]/.test(v[i]) && v[i + 1] === "(") i++
    }
    for (const k of [...ks, "\n"]) {
      if (TOUCH || (ON[k] && k !== "\n")) await tapSel(keyOn(ON[k] || k))
      // (a keyboard has no key for these: < and then = makes ≤)
      else if (k === "≤" || k === "≥") { await page.keyboard.press(k === "≤" ? "<" : ">"); await page.keyboard.press("=") }
      else await page.keyboard.press(REAL[k] || k)
      await sleep(30)
    }
  }
  const board = () => page.evaluate(() => {
    const S = window.__beatScene, P = S.page, i = S.input
    if (!P) return null
    return {
      n: P.lines.length - P.own, lines: P.lines, model: P.kind.model, typed: i ? i.value : "", state: i && i.state, asked: P.asked, guide: P.guide, mark: P.mark, marking: P.marking, done: P.done, finished: P.finished,
      ready: !!(P.open && i && S.vis.keypad.t > 0.5 && S.vis.keypad.v > 0.9 && !P.settle && !P.marking && !P.done && !P.hinting && !P.slip && i.state !== "right"),
      // (an angle to be tapped, before there is a line to write its size on)
      angle: !!(S.geo && S.geo.onTap && P.kind.wait && !P.open && !P.settle && !P.asking && !P.marking && !P.done && !P.hinting && !P.slip && S.time - S.beatStart > 1.5),
      answer: S.choice && S.choice.state === "idle" && S.vis.chips.v > 0.9 ? S.choice.answer : null, picks: S.choice ? S.choice.options.length : 0, taps: P.taps.map(t => t.ids),
      says: S.voice ? S.voice.text : "",
      solid: S.geo && S.geo.turn && S.geo.vis.v > 0.9 && !S.geo.turn.glide ? { ids: Object.keys(S.geo.at), at: [...S.geo.turn.drawn] } : null,
    }
  })
  /** A solid turns under the finger while its question is being answered, and the line waiting to be written is still there after. */
  const turnIt = async (id, s) => {
    const ps = (await Promise.all(s.solid.ids.map(k => api("geoAt", k)))).filter(Boolean)
    if (!ps.length) return
    const c = [0, 1].map(k => ps.reduce((t, p) => t + p[k], 0) / ps.length)
    await T.drag(c, [c[0] + 60, c[1] + 24], 10)
    await sleep(500)
    const w = await board()
    if (!w.solid) return
    await expect(Math.hypot(w.solid.at[0] - s.solid.at[0], w.solid.at[1] - s.solid.at[1]) > 5, `${id}: the solid does not turn when it is dragged`)
    await expect(w.ready && w.n === s.n && w.typed === s.typed, `${id}: turning the solid disturbed the line being written`)
  }
  /** The line with one thing changed that makes it wrong. */
  // (a digit more on 540, or 6 × 7 for 6 × 6, can still be a right step: a calculation is made 97 times too big)
  const spoilt = v => { if (/[×÷√∛ⓢⓒⓣⓈⒸⓉπ]/.test(v) && !/[a-zA-Z=+−:]/.test(v)) return `${v}×97`; const i = v.search(/[+−](?=[^+−]*$)/); return i > 0 && /[\da-zA-Z)²]/.test(v[i - 1]) ? v.slice(0, i) + (v[i] === "+" ? "−" : "+") + v.slice(i + 1) : (/\d/.test(v) ? v.replace(/\d(?=\D*$)/, d => (d === "9" ? "8" : String(Number(d) + 1))) : /k/.test(v) ? v.replace(/k[÷×]?/, "") : `${v}+1`) }
  /** A line a student wrote and can mend is emptied, so a whole new one can be written. */
  const clear = async typed => { await startOver(page); await sleep(60); if ((await board()).typed) for (let i = 0; i < typed.length; i++) await page.keyboard.press("Backspace") }
  /** What is written of a model line: all of it, or an angle's size. */
  const sizeOf = line => (line.includes("|") ? line.split("|")[2] : line)
  /** A question on the open board, from its first line to its arrow. */
  const playOpen = async (id, ms = 150000) => {
    const t0 = now(), slips = !!process.env.SLIPS
    let tapped = 0, taps = "", opened = 0, slipped = !slips, picked = false, angles = 0, turned = false
    while (now() - t0 < ms) {
      const s = await board()
      if (!s) { await sleep(150); continue }
      // (ENDS=1 keeps a picture of every finished page)
      if (s.finished) { if (process.env.ENDS) { await sleep(1500); await T.shot(`end-${id}`) } await next(); return true }
      if (s.answer !== null) {
        // (the first time, a wrong choice before the right one)
        if (!picked && s.answer >= 0) { picked = true; await pick(s.answer === 0 ? 1 : 0); const w = await board(); await expect(w.says !== s.says, "a wrong choice got no word") }
        await pick(s.answer < 0 ? 0 : s.answer)
        await sleep(300)
        continue
      }
      if (s.taps.length) {
        const k = JSON.stringify(s.taps)
        if (k !== taps) { taps = k; tapped = 0 }
        const p = await api("pageAt", s.taps[tapped++ % s.taps.length])
        if (p) await tap(p[0], p[1])
        await sleep(500)
        continue
      }
      // done together: the board asks about each line first
      const together = async () => { if (!s.guide || s.asked || s.typed) return false; opened ||= now(); if (now() - opened >= 6000) return false; await sleep(150); return true }
      if (s.angle && s.n < s.model.length) {
        if (await together()) continue
        const line = s.model[s.n], p = await api("geoAt", line.split("|")[0])
        if (!p) { await sleep(150); continue }
        if (++angles > s.model.length * 3 + 6) { fail(`${id}: a tap on ${line} does not open its line`); return false }
        await tap(p[0], p[1])
        await sleep(700)
        continue
      }
      if (!s.ready) { if (!s.angle) opened = 0; await sleep(120); continue }
      await ownPress()
      if (await together()) continue
      if (!turned && s.solid) { turned = true; await turnIt(id, s) }
      if (s.mark && s.n >= s.model.length) { await tapSel('[class*=ctaWrap] button[aria-label="Mark my working"]'); await sleep(600); continue }
      if (s.typed) await clear(s.typed)
      if (!slipped && !s.guide) {
        slipped = true
        const line = spoilt(sizeOf(s.model[s.n]))
        await writeLine(line)
        await sleep(500)
        const w = await board()
        if (s.mark) { await tapSel('[class*=ctaWrap] button[aria-label="Mark my working"]'); await sleep(3400) }
        else await expect(w.state === "wrong" && w.says, `the wrong line ${line} got ${w.state}: ${w.says}`)
        continue
      }
      await writeLine(sizeOf(s.model[s.n]))
      const t1 = now()
      while (now() - t1 < 9000) { const w = await board(); if (w.done || w.n > s.n || w.answer !== null) break; if (w.state === "wrong") { fail(`${id}: the model line ${s.model[s.n]} was refused (${w.says})`); return false } await sleep(80) }
    }
    fail(`could not finish ${id}`)
    return false
  }
  /** A wrong line on the open board: taken as wrong, with these words where the phrase is. */
  const openSlip = async (line, re) => {
    const t0 = now()
    while (now() - t0 < 30000) { const s = await board(); if (s && s.ready) break; await sleep(120) }
    const s = await board()
    if (s && s.typed) await clear(s.typed)
    await writeLine(line); await sleep(600)
    const w = await board()
    await expect(w && w.state === "wrong" && re.test(w.says), `the wrong line ${line} got ${w && w.state}, not ${re}: ${w && w.says}`)
  }
  return { ownPress, keyOn, pick, writeLine, board, playOpen, openSlip }
}
