// Frames of one beat's animation: open the beat cold and take a screenshot
// every STEP ms for DUR ms (LESSON, BEAT id or number, OUT, W, H). For looking
// at motion frame by frame.
const puppeteer = require("puppeteer-core")
const { CHROME, HOST, outDir } = require("./lib.cjs")
const sleep = ms => new Promise(r => setTimeout(r, ms))
const L = process.env.LESSON, B = process.env.BEAT
const OUT = outDir(`frames-${L}-${B}`)
const W = +(process.env.W || 1280), H = +(process.env.H || 800), STEP = +(process.env.STEP || 200), DUR = +(process.env.DUR || 5000)
;(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
  const page = await browser.newPage()
  await page.setViewport({ width: W, height: H })
  await page.goto(`${HOST}/learn/${L}?debug&beat=1`, { waitUntil: "load" })
  await page.waitForFunction(() => window.__beatApi)
  const n = /^\d+$/.test(B) ? +B : (await page.evaluate(id => window.__beatApi.beats.findIndex(b => b.id === id), B)) + 1
  await page.goto(`${HOST}/learn/${L}?debug&beat=${n}`, { waitUntil: "load" })
  await page.waitForFunction(() => window.__beatScene && window.__beatScene.w > 0)
  for (let t = 0, i = 0; t <= DUR; t += STEP, i++) {
    await page.screenshot({ path: `${OUT}/${String(i).padStart(3, "0")}.png` })
    await sleep(STEP)
  }
  await Promise.race([browser.close(), sleep(3000)])
  process.exit(0)
})().catch(e => { console.error(e); process.exit(1) })
