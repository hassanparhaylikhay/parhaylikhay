// Scripted play-through of Pythagoras, the way a student would do it.
const { openLesson } = require("./old-lib.cjs")
const D2R = Math.PI / 180

;(async () => {
  const T = await openLesson("pythagoras", "play-pythagoras")
  const { page, sleep, tap, shot, want, drag, next, type, expect, playPages } = T

  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  const st = () => page.evaluate(() => { const S = window.__beatScene; return { note: S.note && S.note.text, locked: S.locked, sq: S.squares.length, input: S.input && S.input.state, pts: S.pts, proof: S.proof && S.proof.moved } })
  const scr = (w) => page.evaluate(w => window.__beatApi.toScreen(window.__beatScene, w), w)
  const ptS = n => page.evaluate(n => window.__beatApi.posOf(window.__beatScene, n), n)
  /** Drag a point to a world spot. */
  const dragTo = async (n, w) => { const a = await ptS(n); const b = await scr(w); await drag(a, b, 22); await sleep(500) }
  const midOf = async (x, y) => { const a = await ptS(x), b = await ptS(y); return lerp(a, b, 0.5) }
  const sq2 = (x, y) => page.evaluate((x, y) => window.__beatApi.sq2(window.__beatScene, x, y), x, y)

  // ── 1. right-angled triangles ──
  await want("This corner"); await shot("corner"); await next()
  await want("Pull out"); await dragTo("A", [0, 3]); await dragTo("B", [4, 0]); await shot("pulled")
  await want("Join their"); { const c = await ptS("C"), a = await ptS("A"); await drag(a, c); await expect((await st()).note, "no note joining A to C"); await sleep(300); await drag(await ptS("A"), await ptS("B")) }
  await want("Move the corners"); await dragTo("A", [0, 5]); await dragTo("B", [2, 0]); await next()
  await want("Make it long"); await dragTo("A", [0, 6]); await dragTo("B", [2, 0])
  await want("It's called the"); await next()
  for (let k = 0; k < 3; k++) {
    await want("Tap the hypotenuse")
    await tap(...(await midOf("C", "A"))); await expect((await st()).note, "no note tapping a short side"); await sleep(300)
    await tap(...(await midOf("A", "B")))
  }
  // ── 2. squares ──
  await want("Tap each side"); for (const [x, y] of [["C", "A"], ["C", "B"], ["A", "B"]]) { await tap(...(await midOf(x, y))); await sleep(500) } await shot("squares")
  await want("Each square has"); await next()
  await want("Move the corners. Watch"); await dragTo("A", [0, 2]); await dragTo("B", [5, 0]); await next()
  await want("Make the short sides"); await dragTo("A", [0, 3]); await dragTo("B", [4, 0]); await expect((await st()).locked, "3-4 did not lock")
  await want("Guess"); await type("20"); await shot("guessed")
  await want("Move the corners again"); { await dragTo("A", [0, 5]); await dragTo("B", [2, 0]); const a = await sq2("C", "A"), b = await sq2("C", "B"), c = await sq2("A", "B"); await expect(a + b === c, `${a}+${b}!=${c}`) } await next()
  await want("This is"); await shot("theorem"); await next()
  // ── 3. proof ──
  await want("Here are four"); await next()
  await want("Tap each glowing")
  for (const k of [0, 2, 3]) {
    const p = await page.evaluate(k => { const S = window.__beatScene, A = window.__beatApi; const [a, b] = A.proofAB(S); const T = A.proofAt(a, b, k, 0); const c = [(T[0][0] + T[1][0] + T[2][0]) / 3 + S.proof.at[0], (T[0][1] + T[1][1] + T[2][1]) / 3 + S.proof.at[1]]; return A.toScreen(S, c) }, k)
    await tap(...p); await sleep(400)
  }
  await sleep(1400); await shot("moved")
  await want("It works the same"); await sleep(1500); await shot("breathe"); await next()
  // ── 4. right angle only ──
  await want("Now let corner"); await dragTo("C", [1, 1])
  await want("Make the angle at"); await dragTo("C", [1, 1]); await expect((await page.evaluate(() => window.__beatScene.drag)) === null, "still dragging")
  await want("Now make it smaller"); await dragTo("C", [-1, -2])
  // ── 5. hypotenuse ──
  await want("Here the two short"); await next()
  await want("Find the hypotenuse"); await type("17"); await shot("hyp-help"); await type("13")
  await want("Find the hypotenuse"); await type("17")
  await want("Triangle PQR"); await type("15")
  // ── 6. shorter side ──
  await want("Now the hypotenuse is 10"); await next()
  await want("To find a short"); await next()
  await want("Find the missing side"); await type("8"); await expect((await st()).note, "no note for 13 - 5"); await shot("slip"); await type("12")
  await want("Find the missing side"); await type("7")
  await want("Find the missing side"); await type("15")
  // ── 7. exam ──
  await want("The diagram shows"); await shot("pqrs"); await next()
  await want("The square's area"); await type("16"); await type("4")
  await want("A square ABCD"); await next()
  await want("BE="); await type("85"); await shot("pent-help"); await type("106")
  await want("B is 12 km"); await next()
  await want("Find BC"); await type("20"); await type("208")
  await want("With a calculator"); await next()
  await want("Find the length AB"); await type("10")
  // ── 8. build ──
  await want("Make the hypotenuse 5"); await dragTo("A", [0, 3]); await dragTo("B", [4, 0]); await expect((await st()).locked, "5 did not lock")
  await want("Now make it 13"); await dragTo("A", [0, 5]); await dragTo("B", [12, 0]); await expect((await st()).locked, "13 did not lock"); await shot("thirteen")
  await want("Make the sides 2"); { await dragTo("A", [0, 2]); await dragTo("B", [3, 0]); const lit = await page.evaluate(() => [...document.querySelectorAll("[class*=chip]")].filter(e => /chipLit/.test(e.className)).length); await expect(lit < 3, "all three lit") } await next()
  // ── the exam questions and the check ──
  await playPages()
  await want("In summary, in a right-angled"); await dragTo("A", [0, 4]); await shot("end")
  await T.finish()
})().catch(e => { console.error(e); process.exit(1) })
