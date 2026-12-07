// Scripted play-through of "Comparing, ordering and rounding decimals":
// guesses, the bigger number tapped (the smaller first), the sign picked
// (the wrong one first), numbers tapped onto the line, cards put in order
// (a too-big one first), the nearer whole number or tenth tapped on the line
// (the far one first), and every typed answer with a slip first, including
// an answer of the right size written to the wrong number of places.
// FROM=n starts at beat n.
const { open, sleep } = require("./trig-lib.cjs")

;(async () => {
  const T = await open("ordering-decimals", "play-order-decimals")
  const { page, next, tap, expect, fail, TOUCH, tapSel, api } = T

  const st = () => page.evaluate(() => {
    const s = window.__beatScene
    const note = s.note && s.note.text.replace(/\\color\{[^}]*\}/g, "").replace(/[{}$]/g, "")
    return { note, got: [...s.got], input: s.input && s.input.state }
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
  const type = async str => {
    if (TOUCH) {
      for (const ch of str) { await tapSel(`button[aria-label="${ch}"]`); await sleep(70) }
      await tapSel('button[aria-label="Check"]'); await sleep(700); return
    }
    for (const ch of str) { await page.keyboard.press(ch); await sleep(60) }
    await page.keyboard.press("Enter"); await sleep(700)
  }
  const right = async str => { await type(str); await expect((await st()).input === "right", `"${str}" not taken`) }
  const slip = async (str, re) => {
    await type(str)
    const s = await st()
    await expect(s.input === "wrong", `"${str}" was taken`)
    if (re) await expect(re.test(s.note || ""), `no note like ${re} for ${str}: ${s.note}`)
  }
  const noteLike = async (re, what) => { const s = await st(); await expect(re.test(s.note || ""), `${what}: no note like ${re} (${s.note})`) }
  const pickIdx = async k => {
    const t0 = Date.now()
    while (Date.now() - t0 < 5000 && (await page.$$("[class*=choices] button")).length <= k) await sleep(100)
    const bs = await page.$$("[class*=choices] button")
    if (!bs[k]) return fail("no choice " + k)
    const r = await bs[k].boundingBox()
    await tap(r.x + r.width / 2, r.y + r.height / 2)
    await sleep(500)
  }
  const tapAt = async (line, v) => { const p = await api("lineAt", line, v); if (!p) return fail("no line " + line); await tap(p[0], p[1]) }
  const tapAtom = async id => { const p = await api("atomAt", id); if (!p) return fail("no piece " + id); await tap(p[0], p[1]); await sleep(900) }

  const FROM = +(process.env.FROM || 1)
  for (const id of beats.slice(FROM - 1)) {
    if (!(await at(id))) break
    if (process.env.VERBOSE) console.log("beat", id)
    if (id === "bigger") { await pickIdx(1); await expect(await moved(id), "did not move on"); continue }
    if (id === "tap-1") { await tapAtom("n1k0"); await noteLike(/0\.30/, "tapped 0.29"); await tapAtom("n0k1"); await expect(await moved(id), "0.3 not taken"); continue }
    if (id === "tap-2") { await tapAtom("n0k2"); await noteLike(/1\.50/, "tapped 1.05"); await tapAtom("n1k1"); await expect(await moved(id), "1.5 not taken"); continue }
    if (id === "tap-3") { await tapAtom("n0k1"); await noteLike(/0\.70/, "tapped 0.69"); await tapAtom("n1k0"); await expect(await moved(id), "0.7 not taken"); continue }
    if (id === "tap-4") { await tapAtom("n0k2"); await noteLike(/0\.10/, "tapped 0.08"); await tapAtom("n1k1"); await expect(await moved(id), "0.1 not taken"); continue }
    if (id === "sign-pick") { await pickIdx(0); await noteLike(/0\.30/, "picked <"); await pickIdx(1); await expect(await moved(id), "did not move on"); continue }
    if (id === "drop") { for (const i of [0, 1, 2, 3]) await tapAtom(`n${i}k0`); await expect(await moved(id), "did not move on"); continue }
    if (id === "order4") {
      await tapAtom("c-a"); await noteLike(/smaller/, "tapped 0.5 first")
      for (const k of ["b", "d", "a", "c"]) await tapAtom(`c-${k}`)
      await expect(await moved(id), "the order was not taken"); continue
    }
    if (id === "s07-66") { await slip("66", /less than/); await right("0.66"); continue }
    if (id === "s07-666") { await slip("0.0666", /3 digits/); await right("0.666"); continue }
    if (id === "s07-order") {
      await tapAtom("c-b"); await noteLike(/smaller/, "tapped 0.6 recurring first")
      for (const k of ["a", "d", "b", "c"]) await tapAtom(`c-${k}`)
      await expect(await moved(id), "the order was not taken"); continue
    }
    if (id === "near-27") { await tapAt("m", 2.1); await noteLike(/7 parts from 2/, "tapped 2"); await tapAt("m", 2.95); await expect(await moved(id), "3 not taken"); continue }
    if (id === "r64") { await slip("7", /4 parts/); await right("6"); continue }
    if (id === "r35") { await slip("3", /halfway/); await right("4"); continue }
    if (id === "r981") { await slip("9", /nearer to 10/); await right("10"); continue }
    if (id === "r347") { await tapAt("m", 3.405); await noteLike(/7 small parts/, "tapped 3.4"); await tapAt("m", 3.495); await expect(await moved(id), "3.5 not taken"); continue }
    if (id === "r085") { await slip("0.8", /round it up/); await slip("0.90", /Right size/); await right("0.9"); continue }
    if (id === "r796") { await slip("7.9", /round it up/); await slip("8", /Right size/); await right("8.0"); continue }
    if (id === "s11-q19") { await slip("0.04", /round it up/); await right("0.05"); continue }
    if (id === "end") { await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break }
    // a watching beat
    await next()
  }
  await Promise.race([T.finish(), sleep(5000)])
  process.exit(0)
})()
