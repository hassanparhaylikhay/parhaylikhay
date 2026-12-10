// Scripted play-through of "Pyramids, cones and spheres": a guess, the cone
// poured three times (a tap off the cone first), the slant height tapped
// (the height first), and every typed answer with a slip first, typed as a
// calculation where the paper would have one. FROM=n starts at beat n.
const { open, sleep } = require("./trig-lib.cjs")
const { kit3d } = require("./kit3d.cjs")

;(async () => {
  const T = await open("pyramids-cones-spheres", "play-cones")
  const { page, next, expect, tap } = T
  const K = kit3d(T)
  const beats = await page.evaluate(() => window.__beatApi.beats.map(b => b.id))
  const busy = () => page.evaluate(() => !!window.__beatScene.vals.busy)
  const moved = async (id, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await K.idNow()) !== id) return true; await sleep(150) } return false }
  const FROM = +(process.env.FROM || 1)
  for (const id of beats.slice(FROM - 1)) {
    if (!(await K.at(id))) break
    if (process.env.VERBOSE) console.log("beat", id)
    if (id === "cone-guess") { await K.pickIdx(0); await expect(await moved(id), "the guess did not move on"); continue }
    if (id === "cone-pour") {
      // a tap on the cylinder first
      const cy = await K.api("projAt", [1.6, 0, 1.2])
      await tap(cy[0], cy[1])
      await expect(/Tap the cone/.test((await K.st()).note || ""), "no word for a tap off the cone")
      for (let n = 0; n < 3; n++) {
        const p = await K.api("projAt", [-1.9, 0, 2.7])
        await tap(p[0], p[1])
        await sleep(600)
        const t0 = Date.now()
        while (Date.now() - t0 < 14000 && (await busy())) await sleep(150)
      }
      await expect(await moved(id), "three pours did not finish")
      continue
    }
    if (id === "s23-27") { await K.slip("81", /third/); await K.right("27"); continue }
    if (id === "tap-l") {
      const h = await K.api("segMid", "O", "T"); await tap(h[0], h[1])
      await expect(/height/.test((await K.st()).note || ""), "no word for tapping the height")
      const l = await K.api("segMid", "T", "R"); await tap(l[0], l[1])
      await expect(await moved(id), "the slant height was not taken")
      continue
    }
    if (id === "s10-ab") { await K.slip("21", /Square/); await K.right("r9^+12^"); continue }
    if (id === "s10-curved") { await K.slip("p*9*12", /slant/); await K.right("p*9*15"); continue }
    if (id === "s10-total") { await K.slip("p*9^", /curved/); await K.right("p*9*15+p*9^"); continue }
    if (id === "s10-vol") { await K.slip("p*9^*12", /third/); await K.right("p*9^*12/3"); continue }
    if (id === "w24-side") { await K.slip("343/3", /divides/); await K.right("R343"); continue }
    if (id === "w24-r") { await K.slip("7", /diameter/); await K.right("3.5"); continue }
    if (id === "w24-vol") { await K.slip("4/3*p*7*7*7", /radius/); await K.right("4/3*p*3.5#"); continue }
    if (id === "w25-cylv") {
      await K.pickIdx(1)
      await expect(/circumference/.test((await K.st()).note || ""), "no word for 2πr × 6")
      await K.pickIdx(0)
      await expect(await moved(id), "πr² × 6 did not move on")
      continue
    }
    if (id === "w25-half") {
      await K.pickIdx(1)
      await expect(/double/.test((await K.st()).note || ""), "no word for 8/3")
      await K.pickIdx(0)
      await expect(await moved(id), "2/3 did not move on")
      continue
    }
    if (id === "w25-third") { await K.slip("4", /two thirds/); await K.right("3"); continue }
    if (id === "w25-r") { await K.slip("6", /two of the thirds/); await K.right("9"); continue }
    if (id === "w25-curved") { await K.slip("324p", /whole sphere/); await K.right("162p"); continue }
    if (id === "w25-flat") { await K.slip("18p", /square/); await K.right("81p"); continue }
    if (id === "w25-area") { await K.slip("162p", /flat circle/); await K.right("243p"); continue }
    if (id === "end") { await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break }
    await next()
  }
  // closing the browser can hang: give it a moment, then go
  await Promise.race([T.finish(), sleep(5000)])
  process.exit(0)
})()
