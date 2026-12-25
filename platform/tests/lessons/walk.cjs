// "Show me how" on every question that has it: three wrong answers bring
// the button; each step changes the phrase and shows its picture; at the
// end the keypad comes back and the right answer moves the lesson on.
// One question also waits out the 30 seconds with no answer at all, and one
// is got wrong twice more after its walkthrough, which must offer it again.
const puppeteer = require("puppeteer-core")
const { CHROME, HOST, outDir, startOver, keysFor, close } = require("./lib.cjs")
const fs = require("fs")
const BASE = process.env.BASE || `${HOST}/learn/${process.env.LESSON || "angles"}`
const OUT = outDir("walk")
fs.mkdirSync(OUT, { recursive: true })
const W = +(process.env.W || 1280), H = +(process.env.H || 800)
const sleep = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
  const page = await browser.newPage()
  await page.setViewport({ width: W, height: H })
  const errs = []
  page.on("pageerror", e => errs.push(e.message))
  const bad = []
  const phrase = () => page.evaluate(() => { const els = [...document.querySelectorAll("[class*=phrase]")].filter(e => !/phraseOut|phraseWrap/.test(e.className)); return els.length ? els[els.length - 1].textContent : null })
  const btn = () => page.evaluate(() => { const b = document.querySelector("[class*=ctaWrap] button"); return b ? b.textContent.trim() : null })
  const click = async () => { const el = await page.$("[class*=ctaWrap] button"); const b = await el.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2) }
  const waitBtn = async (want, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { const b = await btn(); if (b !== null && (want === undefined || b === want)) return true; await sleep(100) } return false }
  // keypad signs typed on a keyboard: ÷ is /, × is *, √ is r, − is -, a square is ^
  // a power typed as ^{...}: ^ opens it, } closes it (the same key again), { is not a key
  const KB = { "÷": "/", "×": "*", "√": "r", "−": "-", "²": "^", "}": "^" }
  const type = async line => { await startOver(page); for (const ch of await keysFor(page, line)) { if (ch === "{") continue; await page.keyboard.press(KB[ch] || ch); await sleep(50) } await page.keyboard.press("Enter"); await sleep(500) }
  const open = async n => {
    await page.goto(`${BASE}?debug&beat=${n}`, { waitUntil: "load" })
    await page.waitForFunction(() => window.__beatScene && window.__beatScene.w > 0 && window.__beatApi)
    await sleep(1200)
  }
  await open(1)
  const beats = await page.evaluate(() => window.__beatApi.beats)
  const qs = beats.map((b, i) => ({ ...b, n: i + 1 })).filter(b => b.walk > 0)
  console.log(`${qs.length} questions with a walkthrough`)
  let first = true
  for (const q of qs) {
    await open(q.n)
    // a beat whose question comes after a first step (a sum lined up first): the lesson's debug hook does that step
    if (await page.evaluate(() => !window.__beatScene.input && !!window.__beatApi.prepWalk)) {
      await page.evaluate(() => window.__beatApi.prepWalk(window.__beatScene))
      for (let i = 0; i < 30 && !(await page.evaluate(() => !!window.__beatScene.input)); i++) await sleep(200)
      await sleep(600)
    }
    const answer = await page.evaluate(() => window.__beatScene.input && window.__beatScene.input.answer)
    // what answers it, when that is a calculation rather than the answer's digits
    const typed = await page.evaluate(() => window.__beatScene.input && window.__beatScene.input.typed)
    if (answer == null) { bad.push(`${q.id}: no input`); continue }
    if (first) {
      // nothing typed at all: the button comes by itself after 30 seconds
      first = false
      const early = await btn()
      if (early !== null) bad.push(`${q.id}: a button before 30s (${early})`)
      if (!(await waitBtn("Show me how", 33000))) bad.push(`${q.id}: no "Show me how" after 30s`)
    } else {
      // a measured answer is right within its tolerance: a wrong one must be further off
      const tolv = await page.evaluate(() => window.__beatScene.input && window.__beatScene.input.tol) || 0
      // a fraction's two boxes: k over k is 1, never the answer here; a column sum: a digit its column does not want
      const kind = await page.evaluate(() => window.__beatScene.input && window.__beatScene.input.kind)
      for (const k of [1, 2, 3]) {
        if (kind === "cols") { const w = await page.evaluate(() => window.__beatApi.colWant(window.__beatScene)); await page.keyboard.press(String(w === null ? 5 : (w + 1) % 10)); await sleep(500); continue }
        // several boxes (a fraction, a mixed number, a split, a time): a number in each, Enter between
        const boxes = await page.evaluate(() => window.__beatScene.input && window.__beatScene.input.boxes ? window.__beatScene.input.boxes.length : 0)
        // an algebra answer's "answer" is 0 (it is checked by its value): a number it never is
        await type(kind === "frac" ? `${k}\n${k}` : kind === "multi" ? Array(boxes).fill(answer === k + 1 ? k + 11 : k + 1).join("\n") : kind === "alg" ? String(96 + k) : String(answer + k + Math.ceil(tolv)))
      }
      if (!(await waitBtn("Show me how", 3000))) { bad.push(`${q.id}: no "Show me how" after 3 wrong answers`); continue }
    }
    const asked = await phrase()
    await click(); await sleep(300)
    const seen = [asked]
    for (let k = 0; k < q.walk; k++) {
      const p = await phrase()
      if (seen.includes(p)) bad.push(`${q.id}: step ${k + 1} did not change the phrase ("${p}")`)
      seen.push(p)
      const keypad = await page.$('button[aria-label="Check"]')
      if (keypad) bad.push(`${q.id}: keypad showing during step ${k + 1}`)
      await sleep(900)
      await page.screenshot({ path: `${OUT}/${String(q.n).padStart(3, "0")}-${q.id}-${k + 1}.png` })
      if (!(await waitBtn("", 4000))) { bad.push(`${q.id}: no arrow on step ${k + 1}`); break }
      await click(); await sleep(250)
    }
    await sleep(700)
    const endP = await phrase()
    if (endP !== "Now you type it in.") bad.push(`${q.id}: end phrase "${endP}"`)
    const keypad = await page.$('button[aria-label="Check"]')
    if (!keypad) bad.push(`${q.id}: no keypad after the walkthrough`)
    // still stuck after the walkthrough: two more wrong answers bring it back (never left stuck)
    if (q === qs[1]) {
      const kind2 = await page.evaluate(() => window.__beatScene.input && window.__beatScene.input.kind)
      const boxes2 = await page.evaluate(() => window.__beatScene.input && window.__beatScene.input.boxes ? window.__beatScene.input.boxes.length : 0)
      for (const k of [1, 2]) await type(kind2 === "frac" ? `${k + 5}\n${k + 5}` : kind2 === "multi" ? Array(boxes2).fill(k + 5).join("\n") : String(answer + k + 5))
      if (!(await waitBtn("Show me how", 3000))) bad.push(`${q.id}: "Show me how" not offered again after the walkthrough`)
    }
    const kindNow = await page.evaluate(() => window.__beatScene.input && window.__beatScene.input.kind)
    if (kindNow === "cols") {
      // digits one column at a time; "s2" taps the top digit in place 2 to swap one of it for ten
      for (const tok of typed.split(" ")) {
        if (tok.startsWith("s")) { const p = await page.evaluate(k => window.__beatApi.cellAt(window.__beatScene, 0, k), Number(tok.slice(1))); if (p) await page.mouse.click(p[0], p[1]); await sleep(1600) }
        else { await page.keyboard.press(tok); await sleep(1500) }
      }
    } else await type(typed || String(answer))
    const st = await page.evaluate(() => window.__beatScene.input && window.__beatScene.input.state)
    if (st !== "right" && st !== "guessed") bad.push(`${q.id}: answer not taken (${st})`)
    const t = Date.now(); let moved = false
    while (Date.now() - t < 9000) { const p = await phrase(); if (p !== endP) { moved = true; break } await sleep(100) }
    if (!moved) bad.push(`${q.id}: did not move on after the right answer`)
  }
  console.log(`problems: ${bad.length ? "\n  " + bad.join("\n  ") : "none"}`)
  console.log("errors:", errs.length ? [...new Set(errs)].slice(0, 5) : "none")
  await close(browser)
})().catch(e => { console.error(e); process.exit(1) })
