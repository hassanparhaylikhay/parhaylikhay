// Every beat of a number lesson (LESSON picks one), opened cold at four
// screen sizes. After it settles: no two labels on the picture sit on each
// other, no label sits on the working, under the phrase or on the keypad,
// nothing is off the screen, and nothing says NaN or undefined. BEATS=15,20
// and SIZES=360x640 look at those only. The page's clock is driven by hand
// (lib.cjs), so each frame gets its seconds without anyone waiting for them.
const puppeteer = require("puppeteer-core")
const { CHROME, HOST, ownClock, run, close } = require("./lib.cjs")
const LESSON = process.env.LESSON || "factors-multiples-primes"
const BASE = process.env.BASE || `${HOST}/learn/${LESSON}`
const SIZES = (process.env.SIZES || "1440x900,1024x600,390x844,360x640").split(",").map(s => s.split("x").map(Number))
const BEATS = process.env.BEATS ? process.env.BEATS.split(",").map(Number) : null

;(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
  const page = await browser.newPage()
  const errs = []
  page.on("pageerror", e => errs.push(e.message))
  let checks = 0
  const bad = []
  await page.setViewport({ width: SIZES[0][0], height: SIZES[0][1] })
  await ownClock(page)
  const ready = () => page.waitForFunction(() => window.__beatApi && window.__beatScene && window.__beatScene.w > 0 && document.fonts.status === "loaded", { polling: 50 })
  await page.goto(`${BASE}?debug&beat=1`, { waitUntil: "load" })
  await ready()
  const ids = await page.evaluate(() => window.__beatApi.beats.map(b => b.id))
  for (const [w, h] of SIZES) {
    await page.setViewport({ width: w, height: h })
    for (let n = 1; n <= ids.length; n++) {
      if (BEATS && !BEATS.includes(n)) continue
      await page.goto(`${BASE}?debug&beat=${n}`, { waitUntil: "load" })
      await ready()
      await run(page, +(process.env.WAIT || 2.8))
      const look = () => page.evaluate(() => {
        const S = window.__beatScene
        const res = []
        const vis = el => { let op = 1; for (let e = el; e && e.tagName && e.tagName.toLowerCase() !== "body"; e = e.parentElement) { const o = e.style && e.style.opacity; if (o !== undefined && o !== "") op *= +o } return op }
        const labs = [...document.querySelectorAll("[data-k]")].filter(el => vis(el) > 0.5 && el.textContent.trim()).map(el => ({ k: el.dataset.k, t: el.textContent.trim(), b: el.getBoundingClientRect() }))
        const overlap = (a, c) => { const ow = Math.min(a.right, c.right) - Math.max(a.left, c.left), oh = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); return ow > 0 && oh > 0 ? ow * oh : 0 }
        for (let i = 0; i < labs.length; i++) for (let j = i + 1; j < labs.length; j++) {
          const a = labs[i].b, c = labs[j].b
          if (overlap(a, c) > 0.3 * Math.min(a.width * a.height, c.width * c.height)) res.push(`labels overlap: ${labs[i].k} "${labs[i].t}" / ${labs[j].k} "${labs[j].t}"`)
        }
        const atoms = [...document.querySelectorAll(".pl-eq-atom")].filter(el => vis(el) > 0.5 && el.textContent.trim()).map(el => el.getBoundingClientRect())
        for (const l of labs) for (const a of atoms) if (overlap(l.b, a) > 0.25 * Math.min(l.b.width * l.b.height, a.width * a.height)) { res.push(`label on the working: ${l.k} "${l.t}"`); break }
        const phraseBottom = Math.max(0, ...[...document.querySelectorAll("[class*=phrase]")].filter(e => !/phraseOut|phraseWrap/.test(e.className) && e.textContent.trim()).map(e => e.getBoundingClientRect().bottom))
        const keys = [...document.querySelectorAll("[class*=keypad] button, [class*=choices] button")].map(el => el.getBoundingClientRect())
        for (const l of labs) {
          const b = l.b
          if (b.left < -2 || b.right > innerWidth + 2 || b.top < 0 || b.bottom > innerHeight) res.push(`label off screen: ${l.k} "${l.t}"`)
          if (b.top < phraseBottom - 4) res.push(`label under the phrase: ${l.k} "${l.t}"`)
          if (keys.some(k => overlap(b, k) > 4)) res.push(`label on the keypad: ${l.k} "${l.t}"`)
        }
        for (const a of atoms) if (a.left < -3 || a.right > innerWidth + 3 || a.top < 0) { res.push("working off screen"); break }
        for (const a of atoms) if (a.top < phraseBottom - 4) { res.push("working under the phrase"); break }
        for (const a of atoms) if (keys.some(k => overlap(a, k) > 4)) { res.push("working on the keypad"); break }
        // the pictures: nothing drawn on the working
        const opOf = el => { let o = 1; for (let e = el; e && e.tagName && e.tagName.toLowerCase() !== "body"; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity || "1"); return o }
        const shapes = [...document.querySelectorAll("[data-pictures] rect, [data-pictures] line, [data-pictures] circle, [data-pictures] ellipse, [data-pictures] path, [data-pictures] polyline, [data-pictures] polygon")]
          .filter(el => opOf(el) > 0.3).map(el => el.getBoundingClientRect()).filter(b => b.width + b.height > 2)
        const touch = (a, c) => { const ow = Math.min(a.right, c.right) - Math.max(a.left, c.left), oh = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); return ow > 0 && oh > -1 ? ow * Math.max(oh, 1) : 0 }
        for (const a of atoms) if (shapes.some(b => touch(a, b) > 0.12 * a.width * a.height)) { res.push("picture on the working"); break }
        // the question card: nothing on it, and it sits whole on the screen, under the phrase and clear of the keypad
        const card = document.querySelector("[data-qcard]")
        if (card && vis(card) > 0.5) {
          const q = card.getBoundingClientRect()
          if (q.bottom > innerHeight || q.left < -2 || q.right > innerWidth + 2) res.push("question card off screen")
          if (q.top < phraseBottom - 4) res.push("question card under the phrase")
          if (keys.some(k => overlap(q, k) > 4)) res.push("question card on the keypad")
          for (const l of labs) if (overlap(l.b, q) > 4) { res.push(`label on the question card: ${l.k} "${l.t}"`); break }
          for (const a of atoms) if (overlap(a, q) > 4) { res.push("working on the question card"); break }
        }
        if (/NaN|undefined|Infinity/.test(document.body.innerText)) res.push("NaN or undefined on screen")
        return { res, n: labs.length + atoms.length }
      })
      let out = await look()
      if (out.res.length) { await run(page, 1.8); const again = await look(); out = { res: out.res.filter(r => again.res.includes(r)), n: out.n } }
      checks += 1 + out.n
      for (const r of out.res) bad.push(`${w}x${h} ${n} ${ids[n - 1]}: ${r}`)
    }
  }
  console.log(`${checks} checks, ${bad.length} problems`)
  for (const b of [...new Set(bad)].slice(0, 60)) console.log("  " + b)
  console.log("errors:", errs.length ? [...new Set(errs)].slice(0, 8) : "none")
  await close(browser)
  process.exit(bad.length || errs.length ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
