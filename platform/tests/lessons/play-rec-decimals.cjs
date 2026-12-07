// Scripted play-through of "Recurring decimals to fractions": the copy
// dragged left (too far first, then back), take-aways and "how many x"
// typed with a slip first, the number dragged across the = (short of it
// once) with a wrong pick first, and fractions typed with a slip first.
// FROM=n starts at beat n.
const { open, sleep } = require("./trig-lib.cjs")

;(async () => {
  const T = await open("recurring-decimals", "play-rec-decimals")
  const { page, next, tap, drag, expect, fail, TOUCH, tapSel, api } = T

  const st = () => page.evaluate(() => {
    const s = window.__beatScene
    const note = s.note && s.note.text.replace(/\\color\{[^}]*\}/g, "").replace(/[{}$]/g, "")
    return { note, got: [...s.got], input: s.input && s.input.state, shift: s.table && s.table.slide ? s.table.slide.shift : null }
  })
  const beats = await page.evaluate(() => window.__beatApi.beats.map(b => b.id))
  const idNow = () => page.evaluate(() => window.__beatApi.beats[window.__beatIdx ?? 0].id)
  const at = async (id, ms = 30000) => {
    const t0 = Date.now()
    while (Date.now() - t0 < ms) {
      if ((await idNow()) === id) {
        await sleep(300)
        const ready = await page.evaluate(() => !document.querySelector("[class*=cardInner]") && [...document.querySelectorAll("[class*=phrase]")].some(e => !/phraseOut|phraseWrap/.test(e.className) && e.textContent.trim()))
        if (ready) { await sleep(1000); return true }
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
      for (const ch of str) { await tapSel(ch === "\n" ? 'button[aria-label="Check"]' : `button[aria-label="${ch}"]`); await sleep(70) }
      await tapSel('button[aria-label="Check"]'); await sleep(700); return
    }
    for (const ch of str) { await page.keyboard.press(ch === "\n" ? "Enter" : ch); await sleep(60) }
    await page.keyboard.press("Enter"); await sleep(700)
  }
  const right = async str => { await type(str); await expect((await st()).input === "right", `"${str}" not taken`) }
  const slip = async (str, re) => {
    await type(str)
    const s = await st()
    await expect(s.input === "wrong", `"${str}" was taken`)
    if (re) await expect(re.test(s.note || ""), `no note like ${re} for ${JSON.stringify(str)}: ${s.note}`)
  }
  const noteLike = async (re, what) => { const s = await st(); await expect(re.test(s.note || ""), `${what}: no note like ${re} (${s.note})`) }
  const pickIdx = async k => {
    const t0 = Date.now()
    while (Date.now() - t0 < 5000 && (await page.$$("[class*=choices] button")).length <= k) await sleep(100)
    const bs = await page.$$("[class*=choices] button")
    if (!bs[k]) return fail("no choice " + k)
    const r = await bs[k].boundingBox()
    await tap(r.x + r.width / 2, r.y + r.height / 2)
    await sleep(600)
  }
  /** Drag the copy (the top row) by `cols` columns (left is positive). */
  const slideBy = async cols => {
    const a = await api("cellAt", 0, 1), b = await api("cellAt", 0, 2)
    if (!a || !b) return fail("no row to drag")
    const cw = b[0] - a[0]
    await drag(a, [a[0] - cols * cw, a[1]], 18)
    await sleep(800)
  }
  /** Carry the number in front of x to a point beside the =, then let go. */
  const carry = async (dx, dy = 0) => {
    const p = await api("atomAt", "n9"), e = await api("atomAt", "eq")
    if (!p || !e) return fail("no number to carry")
    await drag(p, [e[0] + dx, e[1] + dy], 16)
    await sleep(700)
  }

  const FROM = +(process.env.FROM || 1)
  for (const id of beats.slice(FROM - 1)) {
    if (!(await at(id))) break
    if (process.env.VERBOSE) console.log("beat", id)
    if (id === "r-slide4") { await slideBy(2); await noteLike(/too far/, "slid 2"); await slideBy(-1); await expect(await moved(id), "one place not taken"); continue }
    if (id === "r-slide7" || id === "r-slide27a" || id === "r-slide27b") { await slideBy(1); await expect(await moved(id), "the slide not taken"); continue }
    if (id === "r-slide14") { await slideBy(2); await noteLike(/sooner/, "slid 2"); await slideBy(-1); await expect(await moved(id), "one place not taken"); continue }
    if (id === "r-sub4") { await slip("8", /don't add/); await right("4"); continue }
    if (id === "r-sub7") { await slip("7.7", /every 7/); await right("7"); continue }
    if (id === "r-sub27") { await slip("2.7", /27/); await right("27"); continue }
    if (id === "r-sub14") { await slip("1.4", /tenths/); await right("1.3"); continue }
    if (id === "r-9x") { await slip("10", /one x away/); await right("9"); continue }
    if (id === "r-99x") { await slip("90", /99/); await right("99"); continue }
    if (id === "r-9x14") { await right("9"); continue }
    if (id === "r-cross7") { await carry(60); await pickIdx(2); await noteLike(/opposite/, "picked times"); await pickIdx(0); await expect(await moved(id), "the move across did not finish"); continue }
    if (id === "r-cross27") { await carry(70, 160); await noteLike(/over the/, "let go well below the line"); await carry(70); await pickIdx(1); await noteLike(/undo/, "picked minus"); await pickIdx(0); await expect(await moved(id), "the move across did not finish"); continue }
    if (id === "r-cross14") { await carry(60); await pickIdx(0); await expect(await moved(id), "the move across did not finish"); continue }
    if (id === "r-frac7") { await slip("9\n7", /upside down/); await right("7\n9"); continue }
    if (id === "r-low27") { await type("9\n33"); await sleep(1200); await noteLike(/right size/, "9/33 typed"); await type("3"); await expect(await moved(id), "9/33 not divided down"); continue }
    if (id === "r-x10") { await slip("13\n9", /bottom/); await right("13\n90"); continue }
    if (id === "s-2") { await slip("2\n10", /stops/); await right("2\n9"); continue }
    if (id === "s-6") { await type("6\n9"); await sleep(1200); await noteLike(/right size/, "6/9 typed"); await type("3"); await expect(await moved(id), "6/9 not divided down"); continue }
    if (id === "s-14") { await slip("14\n9", /99/); await right("14\n99"); continue }
    if (id === "r-36") {
      await type("36\n99"); await sleep(1200); await noteLike(/right size/, "36/99 typed")
      await type("3"); await sleep(2600); await noteLike(/still goes into both/, "12/33 not lowest yet")
      await type("3"); await expect(await moved(id), "36/99 not divided down"); continue
    }
    if (id === "end") { await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break }
    await next()
  }
  await Promise.race([T.finish(), sleep(5000)])
  process.exit(0)
})()
