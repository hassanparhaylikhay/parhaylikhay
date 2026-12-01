// Scripted play-through of "Compound solids": every typed answer with a
// slip first (a calculation where the paper would have one), on the cone on
// a hemisphere, the cone on a cylinder and the frustum. FROM=n starts at beat n.
const { open, sleep } = require("./trig-lib.cjs")
const { kit3d } = require("./kit3d.cjs")

;(async () => {
  const T = await open("compound-solids", "play-compound")
  const { page, next, expect } = T
  const K = kit3d(T)
  const beats = await page.evaluate(() => window.__beatApi.beats.map(b => b.id))
  const FROM = +(process.env.FROM || 1)
  for (const id of beats.slice(FROM - 1)) {
    if (!(await K.at(id))) break
    if (process.env.VERBOSE) console.log("beat", id)
    if (id === "s25-r") { await K.slip("28", /half/); await K.right("7"); continue }
    if (id === "s25-h") { await K.slip("10", /radius/); await K.right("24-7"); continue }
    if (id === "s25-vc") { await K.slip("p*7^*17", /third/); await K.right("p*7^*17/3"); continue }
    if (id === "s25-vh") { await K.slip("4/3*p*7*7*7", /whole sphere/); await K.right("2/3*p*7*7*7"); continue }
    if (id === "s25-v") { await K.right("1590.7"); continue }
    if (id === "s25-l") { await K.slip("338", /square root/); await K.right("r7^+17^"); continue }
    if (id === "s25-ac") { await K.slip("p*7*17", /slant/); await K.right("p*7*r338"); continue }
    if (id === "s25-ah") { await K.slip("4*p*7^", /whole sphere/); await K.right("2*p*7^"); continue }
    if (id === "s25-sa") { await K.right("712"); continue }
    if (id === "w24c-h") { await K.slip("36", /square root/); await K.right("r8.7^-6.3^"); continue }
    if (id === "w24c-y") { await K.slip("4", /bigger part/); await K.right("9"); continue }
    if (id === "w24c-a1") { await K.slip("p*6.3*6", /slant/); await K.right("p*6.3*8.7"); continue }
    if (id === "w24c-a2") { await K.slip("p*6.3*9", /circumference/); await K.right("2*p*6.3*9"); continue }
    if (id === "w24c-a3") { await K.slip("2*p*6.3", /circumference/); await K.right("p*6.3^"); continue }
    if (id === "w24c-tot") { await K.right("172.19+356.26+124.69"); continue }
    if (id === "frus-by") { await K.slip("9", /third/); await K.right("4"); continue }
    if (id === "frus-vs") { await K.slip("36p", /third/); await K.right("12p"); continue }
    if (id === "frus-v") { await K.slip("336p", /take the small/); await K.right("312p"); continue }
    if (id === "end") { await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break }
    await next()
  }
  // closing the browser can hang: give it a moment, then go
  await Promise.race([T.finish(), sleep(5000)])
  process.exit(0)
})()
