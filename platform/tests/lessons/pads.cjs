/**
 * Is every key of every keypad on the screen? Each lesson's questions are
 * opened on the narrowest phones once their keypad is out, and every key has
 * to lie inside the page and be big enough to tap.
 *
 *   HOST=http://localhost:3127 LESSON=slug node tests/lessons/pads.cjs
 */
const puppeteer = require("puppeteer-core")
const { CHROME, close, ownClock, run } = require("./lib.cjs")

const HOST = process.env.HOST ?? "http://localhost:3000"
const SLUGS = process.env.LESSON ? [process.env.LESSON] : process.argv.slice(2)
;(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
  const bad = []
  let seen = 0
  const one = async (slug, w, h) => {
    const page = await b.newPage()
    await page.setViewport({ width: w, height: h, isMobile: true, hasTouch: true })
    await ownClock(page)
    await page.goto(`${HOST}/learn/${slug}?debug`, { waitUntil: "load" })
    await page.waitForFunction(() => window.__beatScene && window.__beatApi, { timeout: 20000, polling: 60 })
    // (only the questions with keys of their own on the open board: the others share the number pads)
    const open = await page.evaluate(() => window.__beatApi.beats.map((q, k) => (q.open ? k : -1)).filter(k => k >= 0))
    for (const k of open) {
      await page.evaluate(i => window.__beatApi.go(i), k)
      await run(page, 3)
      const r = await page.evaluate(W => {
        const S = window.__beatScene, id = window.__beatApi.beats[window.__beatIdx].id, keys = [...document.querySelectorAll("[class*=keypad] button, [class*=pad] button")].map(e => [e.getAttribute("aria-label") || e.textContent, e.getBoundingClientRect()]).filter(([, q]) => q.width > 0)
        return { id, out: S.vis.keypad.t > 0.5, n: keys.length, off: keys.filter(([, q]) => q.left < 0 || q.right > W + 0.5 || q.width < 22).map(([t, q]) => `${t} (${Math.round(q.left)} to ${Math.round(q.right)})`) }
      }, w)
      if (!r.out) continue
      seen++
      if (!r.n) bad.push(`${slug} ${r.id} (${w}): no keys found`)
      if (r.off.length) bad.push(`${slug} ${r.id} (${w}): ${r.off.join(", ")}`)
    }
    await page.close()
  }
  for (const s of SLUGS) for (const [w, h] of [[360, 640], [390, 664]]) await one(s, w, h)
  for (const x of bad) console.log("✗ " + x)
  console.log(`${seen} keypads, ${bad.length} with a key off the screen`)
  await close(b)
  process.exit(bad.length ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
