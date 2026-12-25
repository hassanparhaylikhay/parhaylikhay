// Type answers into one beat and screenshot after each (LESSON, BEAT id, TYPES answers split by "|", OUT, W, H).
// For looking at feedback: a mistake's note, an unfinished answer carried to a next line.
const puppeteer = require("puppeteer-core")
const { CHROME, HOST, outDir, keysFor, close } = require("./lib.cjs")
const sleep = ms => new Promise(r => setTimeout(r, ms))
const L = process.env.LESSON, B = process.env.BEAT
const OUT = outDir(`types-${L}-${B}`)
const W = +(process.env.W || 1280), H = +(process.env.H || 800)
// a power typed as ^{...}: ^ opens it, } closes it (the same key again), { is not a key
const PRESS = { "√": "r", "π": "p", "−": "-", "×": "*", "÷": "/", "²": "^", "}": "^" }
;(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
  const page = await browser.newPage()
  await page.setViewport({ width: W, height: H })
  await page.goto(`${HOST}/learn/${L}?debug&beat=1`, { waitUntil: "load" })
  await page.waitForFunction(() => window.__beatApi)
  const n = (await page.evaluate(id => window.__beatApi.beats.findIndex(b => b.id === id), B)) + 1
  await page.goto(`${HOST}/learn/${L}?debug&beat=${n}`, { waitUntil: "load" })
  await page.waitForFunction(() => window.__beatScene && window.__beatScene.w > 0)
  await sleep(2600)
  let i = 0
  for (const t of (process.env.TYPES || "").split("|")) {
    for (const ch of await keysFor(page, t)) { if (ch === "{") continue; await page.keyboard.press(PRESS[ch] || ch); await sleep(40) }
    await page.keyboard.press("Enter")
    await sleep(1600)
    await page.screenshot({ path: `${OUT}/${String(i++).padStart(2, "0")}.png` })
  }
  await close(browser)
  process.exit(0)
})().catch(e => { console.error(e); process.exit(1) })
