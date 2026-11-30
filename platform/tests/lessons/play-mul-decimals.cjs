// Scripted play-through of "Multiplying decimals": digits dragged across the
// table (too far first, or not far enough), the rectangle's corner dragged
// (the wrong size first), a guess, typed answers with a slip first, and the
// column sums inside "multiply first" worked a digit at a time with a wrong
// digit first. FROM=n starts at beat n.
const { open, sleep } = require("./trig-lib.cjs")

;(async () => {
  const T = await open("multiplying-decimals", "play-mul-decimals")
  const { page, next, tap, drag, expect, fail, TOUCH, tapSel, api } = T

  const st = () => page.evaluate(() => {
    const s = window.__beatScene
    const note = s.note && s.note.text.replace(/\\color\{[^}]*\}/g, "").replace(/[{}$]/g, "")
    return { note, got: [...s.got], input: s.input && s.input.state, typed: s.input && s.input.typed, shift: s.table && s.table.slide ? s.table.slide.shift : null }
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
  const pickIdx = async k => {
    const t0 = Date.now()
    while (Date.now() - t0 < 5000 && (await page.$$("[class*=choices] button")).length <= k) await sleep(100)
    const bs = await page.$$("[class*=choices] button")
    if (!bs[k]) return fail("no choice " + k)
    const r = await bs[k].boundingBox()
    await tap(r.x + r.width / 2, r.y + r.height / 2)
    await sleep(500)
  }
  /** Drag the table's row by `cols` columns (left is positive). */
  const slideBy = async cols => {
    const a = await api("cellAt", 0, 0), b = await api("cellAt", 0, 1)
    if (!a || !b) return fail("no row to drag")
    const cw = b[0] - a[0]
    await drag(a, [a[0] - cols * cw, a[1]], 18)
    await sleep(700)
  }
  const corner = async (w, h) => {
    const a = await api("cornerNow", "b"), b = await api("cornerAt", "b", w, h)
    if (!a || !b) return fail("no corner")
    await drag(a, b, 18)
    await sleep(700)
  }
  /** Work a column sum through, a wrong digit first; "sK" taps the top digit in place K. */
  const work = async () => {
    const typed = (await st()).typed
    if (!typed) return fail("no working for the sum")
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
    if (id === "x10-drag") { await slideBy(2); await noteLike(/too far/, "dragged 2"); await slideBy(-1); await expect(await moved(id), "x10 not taken"); continue }
    if (id === "x100-drag") { await slideBy(1); await noteLike(/Keep going/, "dragged 1"); await slideBy(1); await expect(await moved(id), "x100 not taken"); continue }
    if (id === "x1000-drag") { await slideBy(3); await expect(await moved(id), "x1000 not taken"); continue }
    if (id === "x100-ask") { await slip("40.6", /2/); await right("406"); continue }
    if (id === "hops-ans") { await slip("0.12", /past/); await right("1.2"); continue }
    if (id === "w23-q1") { await slip("120", /1 digit/); await right("12"); continue }
    if (id === "guess-033") { await pickIdx(0); await expect(await moved(id), "did not move on"); continue }
    if (id === "rect-drag") { await corner(2, 3); await noteLike(/0\.2 wide/, "made 0.2 by 0.3"); await corner(3, 3); await expect(await moved(id), "3 by 3 not taken"); continue }
    if (id === "count-9") { await slip("6", /rows/); await right("9"); continue }
    if (id === "rect-42") { await corner(4, 3); await noteLike(/0\.3 tall/, "made 0.4 by 0.3"); await corner(4, 2); await expect(await moved(id), "4 by 2 not taken"); continue }
    if (id === "w14-q2") { await slip("0.8", /hundredths/); await right("0.08"); continue }
    if (id === "w11-q1") { await slip("0.14", /3/); await right("0.014"); continue }
    if (id === "s11-q1") { await slip("5.2", /2/); await right("0.52"); continue }
    if (id === "s20-q1") { await slip("0.15", /3/); await right("0.015"); continue }
    if (id === "w10-q1b") { await slip("0.39", /3/); await right("0.039"); continue }
    if (id === "s23-q1") { await slip("1", /0\.5 × 0\.5|0\.5 \\times 0\.5/); await right("0.25"); continue }
    if (id === "s18-q1") { await slip("0.099", /4/); await right("0.0099"); continue }
    if (id === "w13-q2") { await slip("0.602", /4/); await right("0.0602"); continue }
    if (id === "w12-a") { await slip("0.27", /first/); await right("0.06"); continue }
    if (id === "w12-b") { await slip("0.13", /points/); await right("0.76"); continue }
    if (id === "w20-a") { await slip("3.6", /2/); await right("0.36"); continue }
    if (id === "w20-b" || id === "s16-a") { await work(); await expect(await moved(id, 9000), "did not move on"); continue }
    if (id === "s16-b") { await slip("6.9", /3/); await right("0.69"); continue }
    if (id === "end") { await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break }
    // a watching beat
    await next()
  }
  await Promise.race([T.finish(), sleep(5000)])
  process.exit(0)
})()
