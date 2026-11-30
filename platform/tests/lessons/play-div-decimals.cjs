// Scripted play-through of "Dividing decimals": digits dragged right (too far
// or not far enough first), the whole square tapped to break it (the other
// square first), short divisions worked a digit at a time with a wrong digit
// first, × 10 tapped until the divisor is whole, and typed answers with a
// slip first. FROM=n starts at beat n.
const { open, sleep } = require("./trig-lib.cjs")

;(async () => {
  const T = await open("dividing-decimals", "play-div-decimals")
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
        if (ready) { await sleep(900); return true }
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
  const key = async ch => { if (TOUCH) await tapSel(`button[aria-label="${ch}"]`); else await page.keyboard.press(ch); await sleep(500) }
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
  /** Drag the table's rows by `cols` columns (left is positive). */
  const slideBy = async cols => {
    const a = await api("cellAt", 0, 0), b = await api("cellAt", 0, 1)
    if (!a || !b) return fail("no row to drag")
    const cw = b[0] - a[0]
    await drag(a, [a[0] - cols * cw, a[1]], 18)
    await sleep(700)
  }
  /** Work a short division through, a wrong digit first. */
  const work = async () => {
    const typed = (await st()).typed
    if (!typed) return fail("no working")
    const w = await api("colWant")
    await key(String(w === null ? 5 : (w + 1) % 10))
    await expect(!!(await st()).note, "no note for a wrong digit")
    for (const tok of typed.split(" ")) { await key(tok); await sleep(700) }
    await expect((await st()).input === "right", "the division was not finished")
  }
  /** Tap × 10 until it is done. */
  const scale = async () => {
    for (let i = 0; i < 4; i++) {
      if ((await st()).got.includes("done")) break
      const bs = await page.$$("[class*=choices] button")
      if (!bs[0]) { await sleep(400); continue }
      const r = await bs[0].boundingBox()
      await tap(r.x + r.width / 2, r.y + r.height / 2)
      await sleep(900)
    }
  }

  const FROM = +(process.env.FROM || 1)
  for (const id of beats.slice(FROM - 1)) {
    if (!(await at(id))) break
    if (process.env.VERBOSE) console.log("beat", id)
    if (id === "d10-drag") { await slideBy(-2); await noteLike(/too far/, "dragged 2"); await slideBy(1); await expect(await moved(id), "÷10 not taken"); continue }
    if (id === "d100-drag") { await slideBy(-1); await noteLike(/Keep going/, "dragged 1"); await slideBy(-1); await expect(await moved(id), "÷100 not taken"); continue }
    if (id === "d1000") { await slip("0.52", /3/); await right("0.052"); continue }
    if (id === "share-6-ask") { await slip("2", /tenth/); await right("0.2"); continue }
    if (id === "break-whole") {
      const p = await api("blockAt", "p", 155); await tap(p[0], p[1]); await noteLike(/white square/, "tapped the strips")
      const q = await api("blockAt", "p", 50); await tap(q[0], q[1]); await expect(await moved(id), "the whole did not break"); continue
    }
    if (id === "share-18-ask") { await slip("3", /tenth/); await right("0.3"); continue }
    if (["bus-84", "bus-75", "s23-q1", "bus-38", "w21-q6", "s14b-q1"].includes(id)) { await work(); await expect(await moved(id, 9000), "did not move on"); continue }
    if (id.endsWith("-scale")) { await scale(); await expect(await moved(id, 9000), "the scaling did not finish"); continue }
    if (id === "s14-q2") { await slip("9", /Half/); await right("90"); continue }
    if (id === "s06-q1") { await slip("7", /ten times/); await right("70"); continue }
    if (id === "w10-q2") { await slip("7", /ten times/); await right("70"); continue }
    if (id === "w22-q1") { await slip("400", /Half/); await right("4000"); continue }
    if (id === "s19-a") { await slip("3", /Half/); await right("30"); continue }
    if (id === "s19-q1") { await slip("30", /add/); await right("31"); continue }
    if (id === "w15-q6") { await slip("5.38", /1000/); await right("0.538"); continue }
    if (id === "end") { await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break }
    // a watching beat
    await next()
  }
  await Promise.race([T.finish(), sleep(5000)])
  process.exit(0)
})()
