// Scripted play-through of "Decimals", beat by beat: the gap cut by taps (a
// tap outside first), the parts counted (past the point first), points
// dragged along the line (a wrong place first), the bar and the square lit by
// dragging (a wrong amount first), digits tapped, guesses, and every typed
// answer with a slip first (a fraction's two boxes too).
// FROM=n starts at beat n.
const { open, sleep } = require("./trig-lib.cjs")

;(async () => {
  const T = await open("decimals", "play-decimals")
  const { page, next, tap, drag, expect, fail, TOUCH, tapSel, api } = T

  const st = () => page.evaluate(() => {
    const s = window.__beatScene
    // the note as it reads (colours and maths marks taken out)
    const note = s.note && s.note.text.replace(/\\color\{[^}]*\}/g, "").replace(/[{}$]/g, "")
    return { note, got: [...s.got], input: s.input && s.input.state, lit: (s.blocks.find(b => b.id === "b") || {}).lit }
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
  const dragPt = async (line, v) => {
    const a = await api("ptAt", line, "h"), b = await api("lineAt", line, v)
    if (!a || !b) return fail(`no point on ${line}`)
    await drag(a, b, 22)
    await sleep(500)
  }
  const fill = async n => {
    const s = await st()
    const from = await api("blockAt", "b", Math.max(1, Math.min(s.lit || 1, n)))
    const to = await api("blockAt", "b", n)
    if (!from || !to) return fail("no blocks")
    await drag(from, to, 18)
    await sleep(500)
  }
  const tapAtom = async id => { const p = await api("atomAt", id); if (!p) return fail("no digit " + id); await tap(p[0], p[1]) }

  const FROM = +(process.env.FROM || 1)
  for (const id of beats.slice(FROM - 1)) {
    if (!(await at(id))) break
    if (process.env.VERBOSE) console.log("beat", id)
    if (id === "which") { await pickIdx(0); await noteLike(/past/, "picked 2"); await pickIdx(2); await expect(await moved(id), "did not move on"); continue }
    if (id === "cut") {
      await tapAt("m", 0.5); await noteLike(/between/, "tapped outside the gap")
      for (let i = 0; i < 9; i++) { await tapAt("m", 2.5); await sleep(120) }
      await expect(await moved(id), "the cut did not finish"); continue
    }
    if (id === "count") {
      await tapAt("m", 2.65); await noteLike(/past the point/, "counted past")
      // straight on the point lights one part only: the parts are counted one a tap
      await tapAt("m", 2.4); await noteLike(/Keep going/, "tapped the point")
      await expect((await page.evaluate(() => window.__beatScene.vals.counted)) === 1, "a tap on the point lit more than one part")
      // the edge of the dot is the point, not past it
      const q = await api("lineAt", "m", 2.4); await tap(q[0] + 9, q[1]); await noteLike(/Keep going/, "tapped the edge of the dot")
      await tapAt("m", 2.15); await sleep(200); await tapAt("m", 2.35); await expect(await moved(id), "the count did not finish"); continue
    }
    if (id === "where-now") { await slip("7", /wholes first/); await slip("2.3", /from/); await right("2.7"); continue }
    if (id === "put-21") { await dragPt("m", 1.2); await noteLike(/1\.2/, "dropped at 1.2"); await dragPt("m", 2.1); await expect(await moved(id), "2.1 not taken"); continue }
    if (id === "put-15") { await dragPt("m", 1.5); await expect(await moved(id), "1.5 not taken"); continue }
    if (id === "put-08") { await dragPt("m", 0.8); await expect(await moved(id), "0.8 not taken"); continue }
    if (id === "after-09") { await pickIdx(0); await sleep(300); await noteLike(/same as/, "guessed 0.10"); await expect(await moved(id, 8000), "did not move on"); continue }
    if (id === "make-06") { await fill(40); await noteLike(/0\.4/, "lit 0.4"); await fill(60); await expect(await moved(id), "0.6 not taken"); continue }
    if (id === "make-03") { await fill(30); await expect(await moved(id), "0.3 not taken"); continue }
    if (id === "make-13") { await fill(30); await fill(130); await expect(await moved(id), "1.3 not taken"); continue }
    if (id === "tap-tenths") { await tapAtom("tdk0"); await noteLike(/ones digit/, "tapped the ones"); await tapAtom("tdk1"); await expect(await moved(id), "tenths not taken"); continue }
    if (id === "read-307") { await slip("37", /ones place/); await right("30.7"); continue }
    if (id === "zoom-34") { await tapAt("m", 0.75); await noteLike(/between/, "tapped the wrong gap"); await tapAt("m", 0.35); await expect(await moved(id, 9000), "did not zoom"); continue }
    if (id === "count-h") {
      await tapAt("m", 0.355); await noteLike(/past the point/, "counted past")
      for (const v of [0.305, 0.315, 0.325, 0.335]) { await tapAt("m", v); await sleep(200) }
      await expect(await moved(id), "the count did not finish"); continue
    }
    if (id === "how-many") { await slip("10", /strips/); await right("100"); continue }
    if (id === "make-025") { await fill(52); await noteLike(/0\.52/, "made 0.52"); await fill(25); await expect(await moved(id), "0.25 not taken"); continue }
    if (id === "make-007") { await fill(70); await noteLike(/7\$? strips/, "made 0.7"); await fill(7); await expect(await moved(id, 9000), "0.07 not taken"); continue }
    if (id === "07-007") {
      // a wrong guess is never green: it is marked "guessed" and the right one lights up
      await pickIdx(0)
      await expect((await page.evaluate(() => window.__beatScene.choice && window.__beatScene.choice.state)) === "guessed", "a wrong guess looked right")
      await expect(await moved(id, 9000), "did not move on"); continue
    }
    if (id === "05-050") { await pickIdx(0); await expect(await moved(id, 9000), "did not move on"); continue }
    if (id === "put-058") {
      await dragPt("m", 0.3); await noteLike(/between/, "dropped at 0.3")
      await dragPt("m", 0.5); await sleep(2600)
      await dragPt("m", 0.55); await noteLike(/0\.55/, "dropped at 0.55")
      await dragPt("m", 0.58); await expect(await moved(id), "0.58 not taken"); continue
    }
    if (id === "find-3") { await dragPt("t", 0.5); await noteLike(/0\.5/, "dropped at 0.5"); await dragPt("t", 0.3); await expect(await moved(id), "0.3 not taken"); continue }
    if (id === "find-34") { await dragPt("h", 0.34); await expect(await moved(id), "0.34 not taken"); continue }
    if (id === "find-347") { await dragPt("k", 0.347); await expect(await moved(id), "0.347 not taken"); continue }
    if (id === "tap-h") { await tapAtom("tdk1"); await noteLike(/tenths digit/, "tapped the tenths"); await tapAtom("tdk2"); await expect(await moved(id), "hundredths not taken"); continue }
    if (id === "worth-6") { await slip("0.6", /tenths/); await right("0.06"); continue }
    if (id === "say-307") { await pickIdx(0); await noteLike(/each digit/, "picked hundred and seven"); await pickIdx(1); await expect(await moved(id, 9000), "did not move on"); continue }
    if (id === "s25-007") { await slip("7\n10", /hundredths/); await right("7\n100"); continue }
    if (id === "x5") { await slip("10", /half a strip/); await right("5"); continue }
    if (id === "13x5") { await slip("18", /13 \+ 5/); await right("65"); continue }
    if (id === "s05-1320") { await slip("65", /less than/); await right("0.65"); continue }
    if (id === "x4") { await slip("25", /groups/); await right("4"); continue }
    if (id === "8x4") { await slip("12", /8 \+ 4/); await right("32"); continue }
    if (id === "s14-825") { await slip("0.8", /bottom/); await right("0.32"); continue }
    if (id === "s25-1625") { await slip("0.16", /bottom/); await right("0.64"); continue }
    if (id === "end") { await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break }
    // a watching beat
    await next()
  }
  await Promise.race([T.finish(), sleep(5000)])
  process.exit(0)
})()
