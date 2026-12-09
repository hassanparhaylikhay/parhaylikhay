// Scripted play-through of "Arcs and sectors" (rebuilt Dec 2026): the radius
// turned round, a quarter made (let go wrongly first, then clicked in at
// 90°), the 2π moved across (a wrong pick first), and every typed answer with
// a slip (one in terms of π left as a bare number first). FROM=n starts at
// beat n.
const { open, sleep } = require("./trig-lib.cjs")
const { termsKit } = require("./terms-lib.cjs")

;(async () => {
  const T = await open("arcs-and-sectors", "play-sectors")
  const { page, next, expect } = T
  const K = termsKit(T)
  const beats = await page.evaluate(() => window.__beatApi.beats.map(b => b.id))
  const FROM = +(process.env.FROM || 1)
  const locked = () => page.evaluate(() => window.__beatScene.locked.has("B"))
  for (const id of beats.slice(FROM - 1)) {
    if (!(await K.at(id))) break
    if (process.env.VERBOSE) console.log("beat", id)
    if (id === "turn") {
      await K.turnBy("B", "O", 90)
      await K.turnBy("B", "O", -40)
      await next()
      continue
    }
    if (id === "quarter") {
      // let go at 150°: a calm word, not done
      await K.turnBy("B", "O", 90)
      await expect(/square corner/.test((await K.st()).note || ""), "no word for a wrong quarter")
      await expect(!(await locked()), "150° was taken as a quarter")
      // back to 90°: it clicks in and moves on
      await K.turnBy("B", "O", -60)
      await expect(await K.moves(id, 6000), "a quarter did not move on")
      continue
    }
    if (id === "sixth") { await K.slip("6", /parts/); await K.right("60"); await expect(await K.moves(id, 9000), "the sixth did not move on"); continue }
    if (id === "major-angle") { await K.slip("60", /minor/); await K.right("300"); continue }
    if (id === "q20-c6") { await K.slip("6p", /circumference/); await K.noPi("37.7"); await K.right("2*p*6"); continue }
    if (id === "q20-ab") { await K.slip("12p", /all the way/); await K.right("2p"); continue }
    if (id === "q20-cd") { await K.slip("2p", /radius/); await K.right("60/360*2*p*9"); continue }
    if (id === "q20-ac") { await K.slip("9", /OC/); await K.right("3"); continue }
    if (id === "q20-a") { await K.slip("6", /arcs/); await K.right("5"); continue }
    if (id === "q20-b") { await K.slip("3", /two/); await K.right("6"); continue }
    if (id === "q20-bigA") { await K.slip("81p", /whole/); await K.right("13.5p"); continue }
    if (id === "q20-smallA") { await K.slip("36p", /whole/); await K.right("6p"); continue }
    if (id === "q20-area") { await K.slip("19.5p", /adds/); await K.right("7.5p"); continue }
    if (id === "w24-c") { await K.slip("10p", /lots/); await K.right("24p"); continue }
    if (id === "w24-cross") { await K.across("t2", 1, 0); continue }
    if (id === "w24-r") { await K.slip("24", /Divide/); await K.right("12"); continue }
    if (id === "w24-area") { await K.slip("144p", /whole/); await K.right("24p"); continue }
    if (id === "q23-full") { await K.slip("81p", /area/); await K.right("18p"); continue }
    if (id === "q23-angle") { await K.slip("260", /small/); await K.right("100"); continue }
    if (id === "q23-major") { await K.slip("100", /minor/); await K.right("260"); continue }
    if (id === "q23-area") { await K.slip("36p", /whole/); await K.right("26p"); continue }
    if (id === "end") { await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break }
    // a watching beat
    await next()
  }
  await T.finish()
})()
