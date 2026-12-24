// Every beat of a decimals lesson (LESSON picks one), opened cold at six
// screen sizes and left to settle: no two labels sit on each other, none is
// off the screen or up in the phrase, none sits on the working line, the
// keypad or the word choices, no block square is off the screen, and nothing
// says NaN. The page's clock is driven by hand (lib.cjs), so each frame gets
// its seconds without anyone waiting for them.
const puppeteer = require("puppeteer-core")
const { CHROME, HOST, ownClock, run, close } = require("./lib.cjs")
const LESSON = process.env.LESSON || "decimals"
const BASE = process.env.BASE || `${HOST}/learn/${LESSON}`
const SIZES = (process.env.SIZES || "1440x900,1280x720,390x844,360x640,820x1180,1024x600").split(",").map(s => s.split("x").map(Number))

;(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
  const page = await browser.newPage()
  const errs = []
  page.on("pageerror", e => errs.push(e.message))
  let checks = 0
  const bad = []
  await page.setViewport({ width: 1280, height: 800 })
  await ownClock(page)
  const ready = () => page.waitForFunction(() => window.__beatApi && window.__beatScene && window.__beatScene.w > 0 && document.fonts.status === "loaded", { polling: 50 })
  await page.goto(`${BASE}?debug&beat=1`, { waitUntil: "load" })
  await ready()
  const ids = await page.evaluate(() => window.__beatApi.beats.map(b => b.id))
  for (const [W, H] of SIZES) {
    await page.setViewport({ width: W, height: H })
    for (let n = 1; n <= ids.length; n++) {
      await page.goto(`${BASE}?debug&beat=${n}`, { waitUntil: "load" })
      await ready()
      await run(page, +(process.env.WAIT || 3.6))
      checks++
      const r = await page.evaluate(() => {
        const out = []
        const vis = el => { let op = 1; for (let e = el; e && e.tagName.toLowerCase() !== "body"; e = e.parentElement) { const o = e.style.opacity; if (o !== "") op *= +o } return op > 0.2 }
        const box = el => { const k = el.querySelector(".katex-html") || el.querySelector("span") || el; const b = k.getBoundingClientRect(); return { x0: b.left, y0: b.top, x1: b.right, y1: b.bottom } }
        const hit = (a, b, pad = 1) => a.x0 < b.x1 - pad && b.x0 < a.x1 - pad && a.y0 < b.y1 - pad && b.y0 < a.y1 - pad
        const labs = [...document.querySelectorAll("[data-k]")].filter(vis).map(el => ({ k: el.getAttribute("data-k"), b: box(el), t: el.textContent }))
        const phrase = Math.max(0, ...[...document.querySelectorAll("[class*=phraseWrap] [class*=phrase]")].map(e => e.getBoundingClientRect().bottom))
        const atoms = [...document.querySelectorAll(".pl-eq-atom")].filter(vis).map(box)
        const ui = [...document.querySelectorAll("[class*=keypad] button, [class*=choices] button, [class*=ctaWrap] button")].map(e => { const b = e.getBoundingClientRect(); return { x0: b.left, y0: b.top, x1: b.right, y1: b.bottom } })
        for (let i = 0; i < labs.length; i++) {
          const a = labs[i]
          if (a.b.x0 < 0 || a.b.x1 > innerWidth || a.b.y0 < 0 || a.b.y1 > innerHeight) out.push(`${a.k} "${a.t}" off screen`)
          if (a.b.y0 < phrase - 2) out.push(`${a.k} "${a.t}" in the phrase`)
          for (let j = i + 1; j < labs.length; j++) if (hit(a.b, labs[j].b)) out.push(`${a.k} "${a.t}" on ${labs[j].k} "${labs[j].t}"`)
          if (atoms.some(t => hit(a.b, t))) out.push(`${a.k} "${a.t}" on the working`)
          if (ui.some(u => hit(a.b, u))) out.push(`${a.k} "${a.t}" on a button`)
        }
        // the working stays clear of the buttons
        for (const t of atoms) if (ui.some(u => hit(t, u, 2))) { out.push("the working on a button"); break }
        if (/NaN|undefined|Infinity/.test(document.body.innerText)) out.push("NaN on screen")
        // every block square on the screen
        for (const r of window.__beatApi.blockRects(window.__beatScene)) if (r.x0 < 2 || r.x1 > innerWidth - 2 || r.y0 < 0 || r.y1 > innerHeight) { out.push(`a block square off the screen (${Math.round(r.x0)}..${Math.round(r.x1)})`); break }
        return out
      })
      for (const p of r) bad.push(`${W}x${H} ${n} ${ids[n - 1]}: ${p}`)
    }
  }
  console.log(`${checks} checks, ${bad.length} problems${bad.length ? "\n  " + bad.join("\n  ") : ""}`)
  console.log("errors:", errs.length ? [...new Set(errs)].slice(0, 6) : "none")
  await close(browser)
  process.exit(0)
})().catch(e => { console.error(e); process.exit(1) })
