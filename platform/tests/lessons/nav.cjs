// Back and forward: back steps one frame; forward only over frames already
// seen; on a question, forward appears after two Show me how attempts.
const puppeteer = require("puppeteer-core")
const { CHROME, HOST } = require("./lib.cjs")
const sleep = ms => new Promise(r => setTimeout(r, ms))
let bad = 0
const expect = (what, ok) => { if (!ok) { bad++; console.log("  FAIL", what) } else console.log("  ok", what) }
;(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
  const page = await browser.newPage()
  await page.setViewport({ width: 1280, height: 800 })
  const errs = []
  page.on("pageerror", e => errs.push(String(e)))
  const idx = () => page.evaluate(() => window.__beatIdx ?? 0)
  const has = label => page.$(`button[aria-label="${label}"]`).then(Boolean)
  const click = async label => { const b = await page.$(`button[aria-label="${label}"]`); if (!b) return false; await b.click(); await sleep(700); return true }
  const waitCta = async () => { for (let t = 0; t < 120; t++) { if (await page.$("[class*=ctaWrap] button")) return true; await sleep(100) } return false }

  // 1. step on twice, back twice, forward twice: forward stops at the furthest frame
  await page.goto(`${HOST}/learn/limits-of-accuracy?debug&beat=1`, { waitUntil: "load" })
  await page.waitForFunction(() => window.__beatScene && window.__beatScene.w > 0)
  expect("no back on the first frame", !(await has("Back")))
  expect("no forward on a new frame", !(await has("Forward")))
  for (let k = 0; k < 2; k++) { await waitCta(); await page.click("[class*=ctaWrap] button"); await sleep(2600) }
  const far = await idx()
  expect(`moved on to frame ${far + 1}`, far === 2)
  await click("Back"); await click("Back")
  expect("back twice reaches the first frame", (await idx()) === 0)
  expect("forward offered after going back", await has("Forward"))
  await click("Forward"); await click("Forward")
  expect("forward returns to the furthest frame", (await idx()) === far)
  expect("no forward past the furthest frame", !(await has("Forward")))

  // 2. a question: forward appears only after two Show me how attempts
  await page.goto(`${HOST}/learn/rounding-and-estimating?debug`, { waitUntil: "load" })
  await page.waitForFunction(() => window.__beatApi)
  const n = (await page.evaluate(() => window.__beatApi.beats.map(b => b.id))).indexOf("rd-4382") + 1
  await page.goto(`${HOST}/learn/rounding-and-estimating?debug&beat=${n}`, { waitUntil: "load" })
  await page.waitForFunction(() => window.__beatScene && window.__beatScene.input)
  await sleep(900)
  const wrong = async () => { for (const ch of "1234") await page.keyboard.press(ch); await page.keyboard.press("Enter"); await sleep(500) }
  const walkThrough = async () => {
    for (let t = 0; t < 12; t++) {
      const b = await page.$("[class*=ctaWrap] button")
      if (!b) { await sleep(400); continue }
      const label = await page.evaluate(e => e.getAttribute("aria-label"), b)
      await b.click(); await sleep(1500)
      if (await page.evaluate(() => window.__beatScene.walkTex === null && window.__beatScene.vis.keypad.t > 0.5)) return true
      void label
    }
    return false
  }
  for (let k = 0; k < 3; k++) await wrong()
  expect("no forward before any walkthrough", !(await has("Forward")))
  expect("first walkthrough ran", await walkThrough())
  expect("no forward after one walkthrough", !(await has("Forward")))
  for (let k = 0; k < 2; k++) await wrong()
  expect("second walkthrough ran", await walkThrough())
  expect("forward offered after two walkthroughs", await has("Forward"))
  const before = await idx()
  await click("Forward")
  expect("forward skips past the question", (await idx()) === before + 1)

  console.log(bad ? `${bad} problems` : "all good", "errors:", errs.length ? errs.slice(0, 3) : "none")
  await Promise.race([browser.close(), sleep(3000)])
  process.exit(0)
})().catch(e => { console.error(e); process.exit(1) })
