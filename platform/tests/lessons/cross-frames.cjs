// Frames of a "move it across" beat: open the beat cold, carry the lit term
// over the =, pick the right choice, and take a screenshot every STEP ms for
// DUR ms from just before the drop (LESSON, BEAT id, OUT; PICK a choice index, else the right one).
const puppeteer = require("puppeteer-core")
const { CHROME, HOST, outDir } = require("./lib.cjs")
const sleep = ms => new Promise(r => setTimeout(r, ms))
const L = process.env.LESSON, B = process.env.BEAT, PICK = +(process.env.PICK || 0)
const OUT = outDir(`cross-${L}-${B}`)
const W = +(process.env.W || 1280), H = +(process.env.H || 800), STEP = +(process.env.STEP || 200), DUR = +(process.env.DUR || 4000)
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
  const shot = async () => page.screenshot({ path: `${OUT}/${String(i++).padStart(3, "0")}.png` })
  await shot()
  const d = await page.evaluate(() => window.__beatApi.crossDrop(window.__beatScene))
  if (!d) throw new Error("nothing to carry")
  const [a, b] = d
  await page.mouse.move(a[0], a[1]); await page.mouse.down()
  for (let k = 1; k <= 12; k++) { await page.mouse.move(a[0] + (b[0] - a[0]) * k / 12, a[1] + (b[1] - a[1]) * k / 12); await sleep(30); if (k === 6) await shot() }
  await shot()
  await page.mouse.up()
  await sleep(700); await shot()
  // the choices come up once the phrase has asked what it becomes
  for (let t = 0; t < 6000 && !(await page.$$("[class*=choices] button")).length; t += 100) await sleep(100)
  await sleep(400); await shot()
  const right = await page.evaluate(() => window.__beatScene.choice && window.__beatScene.choice.answer)
  const bs = await page.$$("[class*=choices] button")
  const r = await bs[process.env.PICK ? PICK : right].boundingBox()
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2)
  for (let t = 0; t <= DUR; t += STEP) { await shot(); await sleep(STEP) }
  await Promise.race([browser.close(), sleep(3000)])
  process.exit(0)
})().catch(e => { console.error(e); process.exit(1) })
