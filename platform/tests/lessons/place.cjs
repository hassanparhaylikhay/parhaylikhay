// A lesson left halfway: the title asks "Carry on" or "Start again", and
// carrying on brings back the frame and every line the student had written.
// The learn page shows it on the lesson's card, with the check's best result.
//
// TOUCH=1 a phone (390 x 664). SHOTS=folder saves pictures of what it sees.
const fs = require("fs")
const path = require("path")
const puppeteer = require("puppeteer-core")
const { CHROME, HOST, close } = require("./lib.cjs")
const TOUCH = !!process.env.TOUCH, W = +(process.env.W || (TOUCH ? 390 : 1280)), H = +(process.env.H || (TOUCH ? 664 : 800)), SHOTS = process.env.SHOTS
const SLUG = process.env.LESSON || "solving-equations", BEAT = process.env.BEAT || "x2", LINE = process.env.LINE || "2x=5-12", KEPT = LINE.replace(/-/g, "−").replace(/\//g, "÷")
const sleep = ms => new Promise(r => setTimeout(r, ms))

let checks = 0
const problems = [], errors = []
const ok = (c, m) => { checks++; if (!c) { problems.push(m); console.log(`  !! ${m}`) } }

;(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
  const page = await b.newPage()
  page.on("pageerror", e => errors.push(e.message))
  page.on("console", m => { if (m.type() === "error" && !/favicon|404/.test(m.text())) errors.push(m.text()) })
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: TOUCH, hasTouch: TOUCH })
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
  const shot = async name => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }) }

  const lesson = async () => {
    await page.goto(`${HOST}/learn/${SLUG}?debug&place`, { waitUntil: "load" })
    await page.waitForFunction(() => window.__beatScene && window.__beatScene.w > 0 && window.__beatApi)
    await sleep(700)
  }
  const now = () => page.evaluate(() => {
    const S = window.__beatScene, P = S.page
    return { beat: window.__beatApi.beats[window.__beatIdx ?? 0].id, lines: P ? P.lines : [], typing: !!(P && P.open && S.vis.keypad.t > 0.5) }
  })
  const until = async (test, ms = 9000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await now(); if (test(s)) return s; await sleep(80) } return s }
  const buttons = () => page.evaluate(() => [...document.querySelectorAll("button")].filter(e => e.offsetParent && getComputedStyle(e).visibility !== "hidden").map(e => e.textContent.trim()).filter(Boolean))
  const press = async text => {
    const h = await page.evaluateHandle(t => [...document.querySelectorAll("button")].find(e => e.textContent.trim() === t && e.offsetParent), text)
    const q = h.asElement() && await h.asElement().boundingBox()
    ok(!!q, `there should be a "${text}" button, not only ${(await buttons()).join(", ")}`)
    if (!q) return
    ok(q.x >= 0 && q.y >= 0 && q.x + q.width <= W && q.y + q.height <= H, `"${text}" is off the screen`)
    if (TOUCH) await page.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); else await page.mouse.click(q.x + q.width / 2, q.y + q.height / 2)
  }
  const chip = () => page.evaluate(slug => { const a = document.querySelector(`a[href$="/learn/${slug}"]`); return a ? a.textContent.replace(/\s+/g, " ") : "" }, SLUG)

  // nothing kept yet: the lesson simply starts
  await lesson()
  ok(!(await buttons()).includes("Carry on"), "a new student is asked to carry on")
  // halfway: one line written, then away to the learn page
  await page.evaluate(id => { const k = window.__beatApi.beats.findIndex(x => x.id === id); window.__beatApi.go(k - 1); window.__beatApi.go(k) }, BEAT)
  let s = await until(x => x.beat === BEAT && x.typing)
  for (const ch of KEPT) await page.keyboard.press({ "−": "-", "÷": "/", "×": "*" }[ch] || ch)
  await page.keyboard.press("Enter")
  s = await until(x => x.lines.includes(KEPT))
  ok(s.lines.includes(KEPT), `${KEPT} should be on the page: ${s.lines.join(" | ")}`)
  const had = s.lines
  await sleep(2600)
  await page.goto(`${HOST}/learn`, { waitUntil: "load" })
  await sleep(500)
  ok(/Carry on/.test(await chip()), `the learn page should say Carry on: ${await chip()}`)
  await page.evaluate(slug => document.querySelector(`a[href$="/learn/${slug}"]`)?.scrollIntoView({ block: "center", behavior: "instant" }), SLUG)
  await sleep(700)
  await shot("1-learn-carry-on")

  // back in the lesson
  await lesson()
  await sleep(1200)
  await shot("2-title")
  ok((await buttons()).includes("Carry on") && (await buttons()).includes("Start again"), `the title should ask: ${(await buttons()).join(", ")}`)
  await sleep(4500)
  ok((await buttons()).includes("Carry on"), "the title should wait for the student")
  await press("Carry on")
  s = await until(x => x.beat === BEAT && x.typing)
  ok(s.beat === BEAT, `carrying on goes to ${s.beat}, not ${BEAT}`)
  ok(s.lines.join("|") === had.join("|"), `the lines should come back: ${s.lines.join(" | ")} for ${had.join(" | ")}`)
  await sleep(1500)
  await shot("3-carried-on")

  // and the other way
  await lesson()
  await press("Start again")
  await sleep(900)
  const first = await page.evaluate(() => ({ id: window.__beatApi.beats[0].id, title: document.querySelector("[class*=cardTitle]")?.textContent ?? "" }))
  s = await now()
  ok(s.beat === first.id && first.title && first.title !== "Welcome back", `starting again goes to ${s.beat}, with the title "${first.title}"`)
  await sleep(2600)
  await sleep(1500)
  await shot("4-start-again")

  // the check's result on the learn page
  await page.evaluate(slug => localStorage.setItem(`pl:check:${slug}`, JSON.stringify({ right: 4, of: 5, best: 4, at: "" })), SLUG)
  await page.goto(`${HOST}/learn`, { waitUntil: "load" })
  await sleep(500)
  ok(/4 of 5/.test(await chip()), `the learn page should show 4 of 5: ${await chip()}`)
  await page.evaluate(slug => document.querySelector(`a[href$="/learn/${slug}"]`)?.scrollIntoView({ block: "center", behavior: "instant" }), SLUG)
  await sleep(700)
  await shot("5-learn-result")

  console.log(`${checks} checks, ${problems.length} problems`)
  console.log(`errors: ${errors.length ? errors.slice(0, 5).join(" | ") : "none"}`)
  await close(b)
  process.exit(problems.length || errors.length ? 1 : 0)
})()
