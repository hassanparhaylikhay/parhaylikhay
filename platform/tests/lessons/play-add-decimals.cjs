// Scripted play-through of "Adding and taking away decimals", written as in
// the exam: the second number carried under the first (let go with the ends
// lined up, or a column out, first: not taken, with a note), a gap tapped to
// fill it with 0 (the wrong place first), every sum worked a digit at a time
// with a wrong digit first, and borrowing by tapping the digit to the left
// (a wrong digit first). FROM=n starts at beat n.
const { open, sleep } = require("./trig-lib.cjs")
const sumKit = require("./decsum.cjs")

;(async () => {
  const T = await open("adding-decimals", "play-add-decimals")
  const { page, next, tap, drag, expect, fail, TOUCH, tapSel, api } = T

  const st = () => page.evaluate(() => {
    const s = window.__beatScene
    const note = s.note && s.note.text.replace(/\\color\{[^}]*\}/g, "").replace(/[{}$]/g, "")
    return { note, got: [...s.got], input: s.input && s.input.state, typed: s.input && s.input.typed }
  })
  const beats = await page.evaluate(() => window.__beatApi.beats.map(b => b.id))
  const idNow = () => page.evaluate(() => window.__beatApi.beats[window.__beatIdx ?? 0].id)
  const at = async (id, ms = 30000) => {
    const t0 = Date.now()
    while (Date.now() - t0 < ms) {
      // the beat is on, its title (if it has one) has come and gone, and its phrase is up
      if ((await idNow()) === id) {
        await sleep(300)
        const ready = await page.evaluate(() => !document.querySelector("[class*=cardInner]") && [...document.querySelectorAll("[class*=phrase]")].some(e => !/phraseOut|phraseWrap/.test(e.className) && e.textContent.trim()))
        if (ready) { await sleep(800); return true }
      }
      await sleep(120)
    }
    fail(`never reached ${id} (on ${await idNow()})`)
    return false
  }
  const moved = async (id, ms = 9000) => {
    const t0 = Date.now()
    while (Date.now() - t0 < ms) { if ((await idNow()) !== id) return true; await sleep(150) }
    return false
  }
  const key = async ch => { if (TOUCH) await tapSel(`button[aria-label="${ch}"]`); else await page.keyboard.press(ch); await sleep(600) }
  const noteLike = async (re, what) => { const s = await st(); await expect(re.test(s.note || ""), `${what}: no note like ${re} (${s.note})`) }
  const { lineUp, work } = sumKit({ api, drag, tap, key, st, expect, fail })
  const tapCell = async k => { const p = await api("cellAt", 0, k); if (!p) return fail(`no digit in place ${k}`); await tap(p[0], p[1]); await sleep(900) }

  const FROM = +(process.env.FROM || 1)
  for (const id of beats.slice(FROM - 1)) {
    if (!(await at(id))) break
    if (process.env.VERBOSE) console.log("beat", id)
    // 0.25 let go with its 5 under the 5 of 0.5: the ends, not the points
    if (id === "l-drag") { await lineUp({ wrongCols: -1, wrongNote: /not the ends/ }); await expect(await moved(id), "did not move on"); continue }
    if (["c-q", "t-527"].includes(id)) { await lineUp(); await expect(await moved(id), "did not move on"); continue }
    if (id === "l-zero") { await tapCell(1); await noteLike(/empty place/, "tapped the 5"); await tapCell(2); await expect(await moved(id), "the gap was not filled"); continue }
    if (id === "t-borrow") { await tapCell(0); await noteLike(/Tap the 5/, "tapped the 0"); await tapCell(1); await expect(await moved(id), "the borrow was not taken"); continue }
    if (["l-add", "c-rest", "t-83", "t-finish"].includes(id)) { await work(); await expect(await moved(id, 9000), "did not move on"); continue }
    if (["c-36", "c-12", "t-62", "w10-q1", "w16-a", "w16-b"].includes(id)) { await lineUp(); await work(); await expect(await moved(id, 9000), "did not move on"); continue }
    if (id === "end") { await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break }
    // a watching beat
    await next()
  }
  await Promise.race([T.finish(), sleep(5000)])
  process.exit(0)
})()
