/**
 * Is everything the open board says short enough for a phone? The simulator
 * (open-sim.mjs) hears every phrase; here each is measured as the page draws
 * it, on the narrowest phones. Two lines are kept for what the board says: a
 * third pushes the question and the student's lines down.
 *
 *   HOST=http://localhost:3127 node tests/lessons/phrases.cjs [lesson …]
 */
const { execFileSync } = require("node:child_process")
const { readFileSync, mkdtempSync } = require("node:fs")
const os = require("node:os"), path = require("node:path")
const puppeteer = require("puppeteer-core")
const { CHROME, close } = require("./lib.cjs")

const HOST = process.env.HOST ?? "http://localhost:3000", only = process.argv.slice(2)
;(async () => {
  const file = path.join(mkdtempSync(path.join(os.tmpdir(), "phrases-")), "all.json")
  try { execFileSync("node", [path.join(__dirname, "open-sim.mjs"), ...only], { env: { ...process.env, PHRASES: file, SHOW: "0" }, stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1e8 }) } catch { /* its own problems are its own test */ }
  const all = JSON.parse(readFileSync(file, "utf8"))
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] }), page = await b.newPage()
  const bad = new Map()
  for (const w of [375, 360]) {
    await page.setViewport({ width: w, height: 640, isMobile: true, hasTouch: true })
    await page.goto(`${HOST}/learn/solving-equations?debug`, { waitUntil: "load" })
    await page.waitForFunction(() => window.__beatScene && window.__beatApi, { timeout: 20000, polling: 60 })
    await page.evaluate(() => document.fonts.ready)
    const hs = await page.evaluate(ts => { const S = window.__beatScene, one = window.__beatApi.phraseH(S, "Yes."); return ts.map(t => window.__beatApi.phraseH(S, t) / one) }, all.map(p => p.text))
    hs.forEach((h, i) => { if (h > 2.45) bad.set(all[i].text, `${all[i].where} (${w}, ${h.toFixed(1)} lines): ${all[i].text}`) })
  }
  for (const t of bad.values()) console.log("✗ " + t)
  console.log(`${all.length} phrases, ${bad.size} too long for a phone`)
  await close(b)
  process.exit(bad.size ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
