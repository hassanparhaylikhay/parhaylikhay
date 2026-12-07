// Scripted play-through of "Fractions and decimals": fractions typed with a
// slip first (and one that is the right size but not in its lowest terms),
// 48/84 divided down a different way from the default (by 2, then by 6),
// "Does any number go into both?" answered wrong both ways first, short
// divisions worked with a wrong digit first, the next digit picked, digits
// tapped (a wrong one first), and the dots read and placed.
// FROM=n starts at beat n.
const { open, sleep } = require("./trig-lib.cjs")

;(async () => {
  const T = await open("fractions-and-decimals", "play-frac-decimals")
  const { page, next, tap, expect, fail, TOUCH, tapSel, api } = T

  const st = () => page.evaluate(() => {
    const s = window.__beatScene
    // the note as it reads (colours and maths marks taken out)
    const note = s.note && s.note.text.replace(/\\color\{[^}]*\}/g, "").replace(/[{}$]/g, "")
    return { note, got: [...s.got], input: s.input && s.input.state, typed: s.input && s.input.typed, ch: s.mem.ch, choice: !!s.choice }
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
  const key = async ch => { if (TOUCH) await tapSel(`button[aria-label="${ch}"]`); else await page.keyboard.press(ch); await sleep(450) }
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
  const waitFor = async (fn, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await sleep(120) } return false }
  const tapAtom = async id => { const p = await api("atomAt", id); if (!p) return fail("no piece " + id); await tap(p[0], p[1]); await sleep(700) }
  /** Work a short division through, a wrong digit first. */
  const work = async () => {
    const typed = (await st()).typed
    if (!typed) return fail("no working")
    const w = await api("colWant")
    await key(String(w === null ? 5 : (w + 1) % 10))
    await expect(!!(await st()).note, "no note for a wrong digit")
    for (const tok of typed.split(" ")) { await key(tok); await sleep(600) }
    await expect((await st()).input === "right", "the division was not finished")
  }

  const FROM = +(process.env.FROM || 1)
  for (const id of beats.slice(FROM - 1)) {
    if (!(await at(id))) break
    if (process.env.VERBOSE) console.log("beat", id)
    if (id === "l-045-ask") { await slip("45\n10", /hundredths/); await right("45\n100"); continue }
    if (id === "l-9") { await slip("45", /small squares/); await right("9"); continue }
    if (id === "w11-q2") {
      await slip("5", /doesn't go into/)
      await slip("8", /not into 84/)
      await right("2")
      await expect(await moved(id), "48/84 ÷ 2 did not move on")
      continue
    }
    if (id === "w11-more") {
      // 24/42: No is wrong (both are even); Yes, then 6 (not the default 2); then 4/7: Yes is wrong, No is right
      await pickIdx(1); await noteLike(/both are even/, "No at 24/42")
      await pickIdx(0)
      await expect(await waitFor(async () => !!(await page.$('button[aria-label="Check"]'))), "no keypad after Yes")
      await sleep(500)
      await slip("4", /not into 42/)
      await right("6")
      await expect(await waitFor(async () => (await st()).choice, 5000), "the question did not come back")
      await sleep(600)
      await pickIdx(0); await noteLike(/Try 2/, "Yes at 4/7")
      await pickIdx(1)
      await expect(await moved(id), "lowest terms not finished")
      continue
    }
    if (id === "w11-end") { await expect((await st()).ch === 3, `the student's way was not kept (${(await st()).ch} steps)`); await next(); continue }
    if (id === "w12-q1") {
      await slip("6\n10", /0\.6/)
      // the right size but not lowest is never wrong: it is divided down from there
      await type("6\n100"); await expect((await st()).input !== "wrong", "6/100 was marked wrong")
      await sleep(1200); await noteLike(/right size/, "6/100 typed")
      await slip("4", /not into 6/); await right("2")
      await expect(await moved(id), "6/100 was not divided down to 3/50"); continue
    }
    if (["d-58-div", "d-23-div", "d-711-div", "d-16-div"].includes(id)) { await work(); await expect(await moved(id, 9000), "did not move on"); continue }
    if (id === "d-23-next") { await pickIdx(1); await noteLike(/six times/, "picked 0"); await pickIdx(0); await expect(await moved(id, 9000), "did not move on"); continue }
    if (id === "d-16-tap") { await tapAtom("tdk1"); await noteLike(/only once/, "tapped the 1"); await tapAtom("tdk4"); await expect(await moved(id), "the 6 not taken"); continue }
    if (id === "dots-312") { await pickIdx(1); await noteLike(/no dot/, "picked 0.312312"); await pickIdx(0); await expect(await moved(id), "did not move on"); continue }
    if (id === "dots-312b") { await pickIdx(0); await noteLike(/block is 312/, "picked 0.3121212"); await pickIdx(1); await expect(await moved(id), "did not move on"); continue }
    if (id === "dots-418") {
      await tapAtom("tdk1"); await noteLike(/only once/, "tapped the 4")
      await tapAtom("tdk5"); await noteLike(/first appears/, "tapped a later 1")
      // either order: the 8 first
      await tapAtom("tdk3"); await tapAtom("tdk2")
      await expect(await moved(id), "the dots were not taken")
      continue
    }
    if (id === "end") { await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break }
    // a watching beat
    await next()
  }
  await Promise.race([T.finish(), sleep(5000)])
  process.exit(0)
})()
