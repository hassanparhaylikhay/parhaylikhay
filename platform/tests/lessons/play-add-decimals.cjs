// Scripted play-through of "Adding and taking away decimals": blocks carried
// onto blocks (let go short of them first, so they go back), a strip broken
// by a tap, typed answers with a slip first, and every column sum worked a
// digit at a time with a wrong digit first; take-aways also try a digit
// before the swap they need, then tap the digit to the left to swap.
// FROM=n starts at beat n.
const { open, sleep } = require("./trig-lib.cjs")

;(async () => {
  const T = await open("adding-decimals", "play-add-decimals")
  const { page, next, tap, drag, expect, fail, TOUCH, tapSel, api } = T

  const st = () => page.evaluate(() => {
    const s = window.__beatScene
    const note = s.note && s.note.text.replace(/\\color\{[^}]*\}/g, "").replace(/[{}$]/g, "")
    const sum = s.table && s.table.sum
    return { note, got: [...s.got], input: s.input && s.input.state, input2: s.input && s.input.typed, at: sum ? sum.at : null }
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
  const type = async str => {
    for (const ch of str) await key(ch)
    if (TOUCH) await tapSel('button[aria-label="Check"]'); else await page.keyboard.press("Enter")
    await sleep(700)
  }
  const right = async str => { await type(str); await expect((await st()).input === "right", `"${str}" not taken`) }
  const slip = async (str, re) => {
    await type(str)
    const s = await st()
    await expect(s.input === "wrong", `"${str}" was taken`)
    if (re) await expect(re.test(s.note || ""), `no note like ${re} for ${str}: ${s.note}`)
  }
  const noteLike = async (re, what) => { const s = await st(); await expect(re.test(s.note || ""), `${what}: no note like ${re} (${s.note})`) }
  const blockMid = async id => {
    const p = await api("blockAt", id, 55)
    return p
  }
  /** Carry the second square onto the first: let go short of it once, then all the way. */
  const carry = async () => {
    const a = await blockMid("b2"), b = await blockMid("b")
    if (!a || !b) return fail("no blocks to carry")
    await drag(a, [a[0], a[1] + 60], 10)
    await sleep(900)
    const s = await st()
    await expect(!s.got.includes("done"), "a short carry was taken")
    const a2 = await blockMid("b2")
    await drag(a2, b, 24)
    await sleep(600)
  }
  /** Work a column sum through, a wrong digit first; "sK" taps the top digit in place K. */
  const work = async () => {
    const typed = (await st()).input2
    if (!typed) return fail("no working for the sum")
    // a wrong digit (or a digit before a swap that is needed)
    const w = await api("colWant")
    await key(String(w === null ? 5 : (w + 1) % 10))
    await expect(!!(await st()).note, "no note for a wrong digit")
    for (const tok of typed.split(" ")) {
      if (tok.startsWith("s")) {
        const p = await api("cellAt", 0, Number(tok.slice(1)))
        if (!p) { fail("no cell to swap"); continue }
        await tap(p[0], p[1]); await sleep(1500)
      } else await key(tok)
      await sleep(900)
    }
    await expect((await st()).input === "right", "the sum was not finished")
  }

  const FROM = +(process.env.FROM || 1)
  for (const id of beats.slice(FROM - 1)) {
    if (!(await at(id))) break
    if (process.env.VERBOSE) console.log("beat", id)
    if (id === "add-35" || id === "add-67" || id === "add-2513") { await carry(); await expect(await moved(id), "the carry was not taken"); continue }
    if (id === "add-35-type") { await slip("8", /less than/); await right("0.8"); continue }
    if (id === "take-83-type") { await slip("1.1", /adds/); await right("0.5"); continue }
    if (id === "break") {
      const p = await api("blockAt", "b", 75)
      await tap(p[0], p[1]); await noteLike(/blue strips/, "tapped an empty strip")
      const q = await api("blockAt", "b", 25)
      await tap(q[0], q[1]); await expect(await moved(id), "the strip did not break"); continue
    }
    if (id === "take-27-type") { await slip("0.32", /wrong way/); await right("0.23"); continue }
    if (id.startsWith("col-") || id.startsWith("w10-") || id.startsWith("w16-")) { await work(); await expect(await moved(id, 9000), "did not move on"); continue }
    if (id === "end") { await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break }
    // a watching beat
    await next()
  }
  await Promise.race([T.finish(), sleep(5000)])
  process.exit(0)
})()
