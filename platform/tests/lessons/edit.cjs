// Typing an answer, getting it wrong, and putting it right, in the algebra and
// graph lessons, with real keys (real taps on the keypad with TOUCH=1).
//
//   PART=numbers  one number: any sum typed for it, the full keypad, notes on slips, answers that are close but wrong
//   PART=lines    a line of algebra stays after a mistake: the cursor by keys and by tap, a sign swapped, either order
//   PART=boxes    several boxes: the ones that were right stay, the cursor goes to the first that was not
//   PART=steps    Back then Forward, stepping past a question, a folded card opened and closed, a held delete key
//   PART=bars     a fraction: what is typed after ÷ stays under the line, and the cursor is where it is typed
//
// W, H the screen (390 x 664 with TOUCH=1: an iPhone in Safari).
const puppeteer = require("puppeteer-core")
const { CHROME, HOST, close } = require("./lib.cjs")
const PART = process.env.PART || "numbers"
const TOUCH = !!process.env.TOUCH, W = +(process.env.W || (TOUCH ? 390 : 1280)), H = +(process.env.H || (TOUCH ? 664 : 800))
const sleep = ms => new Promise(r => setTimeout(r, ms))

let checks = 0
const problems = [], errors = []
const fail = m => { problems.push(m); console.log(`  !! ${m}`) }
const ok = (c, m) => { checks++; if (!c) fail(m) }

;(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
  const page = await b.newPage()
  page.on("pageerror", e => errors.push(e.message))
  page.on("console", m => { if (m.type() === "error" && !/favicon|404/.test(m.text())) errors.push(m.text()) })
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: TOUCH, hasTouch: TOUCH })

  let where = ""
  const beatNow = () => page.evaluate(() => window.__beatApi.beats[window.__beatIdx ?? 0].id)
  /** Opens a lesson at a frame, by its id. */
  const open = async (slug, id) => {
    where = `${slug} ${id}`
    await page.goto(`${HOST}/learn/${slug}?debug&beat=1`, { waitUntil: "load" })
    await page.waitForFunction(() => window.__beatScene && window.__beatScene.w > 0 && window.__beatApi)
    await sleep(150)
    const n = await page.evaluate(want => { const k = window.__beatApi.beats.findIndex(x => x.id === want); if (k > 0) { window.__beatApi.go(k - 1); window.__beatApi.go(k) } return k }, id)
    if (n < 0) return fail(`${slug} has no frame ${id}`)
    await sleep(900)
  }
  const state = () => page.evaluate(() => {
    const S = window.__beatScene, i = S.input
    return {
      typed: i ? i.value : null, boxes: i && i.kind === "multi" ? [...i.boxes] : null, focus: i ? i.focus : null,
      caret: i ? (i.caret === undefined ? i.value.length : i.caret) : null, state: i && i.state,
      note: S.note ? S.note.text.replace(/\\color\{[^}]*\}/g, "").replace(/[{}$\\]/g, "") : "", pad: S.vis.keypad.t > 0.5,
      folded: !!S.question && S.question.form === 2, open: !!S.question && !!S.question.open,
    }
  })
  const at = async (x, y) => { if (TOUCH) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await sleep(140) }
  const LABEL = { Enter: "Check", Backspace: "Delete" }, REAL = { "−": "-", "÷": "/", "×": "*", "²": "^" }
  const press = async k => {
    if (!TOUCH || k.startsWith("Arrow")) { await page.keyboard.press(REAL[k] || k); await sleep(45); return }
    const h = await page.$(`button[aria-label="${LABEL[k] || k}"]`) || (k === "²" ? await page.$('button[aria-label="x²"]') : null)
    if (!h) return fail(`${where}: the keypad has no ${k}`)
    const q = await h.boundingBox()
    await page.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2)
    await sleep(55)
  }
  const keys = async (...ks) => { for (const k of ks) await press(k) }
  const type = async str => { for (const ch of str.replace(/-/g, "−").replace(/\//g, "÷")) await press(ch) }
  /** Types an answer and checks it. */
  const answer = async str => { await type(str); await press("Enter"); await sleep(260); return state() }
  const right = async (str, why = "should be right") => { const s = await answer(str); ok(s.state === "right", `${where}: ${str} ${why} (${s.state}; ${s.note})`) }
  const wrong = async (str, note) => { const s = await answer(str); ok(s.state === "wrong", `${where}: ${str} should be wrong (${s.state})`); if (note) ok(note.test(s.note), `${where}: ${str} should bring ${note}, but it says "${s.note}"`); return s }

  if (PART === "numbers") {
    // the gradient of the tangent is 3.3 ÷ 1.5: the answer, or the sum that makes it, and not the difference
    await open("graphs-of-functions", "x5-grad")
    await wrong("1.8", /divide|÷|rise/i)
    await right("2.2")
    await open("graphs-of-functions", "x5-grad")
    await right("3.3/1.5")
    // a long sum stays, to be put right where it is wrong
    await open("graphs-of-functions", "x5-grad")
    let s = await wrong("3.3/1.6")
    ok(s.typed === "3.3÷1.6" && s.caret === 7, `${where}: the sum should stay with the cursor at its end: ${s.typed} at ${s.caret}`)
    await keys("Backspace", "5", "Enter"); await sleep(260)
    s = await state(); ok(s.state === "right" && s.typed.startsWith("3.3÷1.5"), `${where}: mended to 3.3÷1.5 it should be right (${s.typed}, ${s.state})`)
    // a short number starts again
    await open("graphs-of-functions", "x5-grad")
    await wrong("5"); await press("2"); s = await state()
    ok(s.typed === "2", `${where}: after a wrong 5 a new number should start: ${s.typed}`)
    // a minus is a key everywhere, and what is typed is what is marked
    await open("coordinates-and-gradient", "s-arun")
    await type("-6"); s = await state()
    ok(s.typed === "-6", `${where}: −6 typed reads ${s.typed}`)
    await press("Enter"); await sleep(260); s = await state()
    ok(s.state === "wrong", `${where}: −6 is not 6`)
    // the run over the rise
    await open("coordinates-and-gradient", "g-first")
    await wrong("4/2", /rise.*(top|run)|run.*rise/i)
    await right("2/4")
    await open("coordinates-and-gradient", "g-first")
    await wrong("2", /rise|run|divide/i)
    await right("0.5")
    // a division that goes on for ever, typed as the division or as a decimal
    await open("speed-time-graphs", "x3-acc"); await wrong("120/20", /20/); await right("20/120")
    await open("speed-time-graphs", "x3-acc"); await wrong("0.17", /0\.167/); await right("0.167")
    await open("functions", "x5-x"); await wrong("16/6"); await right("-16/6")
    await open("functions", "x5-x"); await right("16/-6")
    // the keys this answer needs are on the pad
    await open("sketching-curves", "x4-b"); await wrong("5/2"); await right("-5/2")
  }

  if (PART === "lines") {
    // the last number is wrong: it is the only part to be typed again
    await open("sketching-curves", "x11-br")
    let s = await wrong("(x-2)(x-7)")
    ok(s.typed === "(x−2)(x−7)", `${where}: the line should stay: ${s.typed}`)
    await keys("Backspace", "Backspace", "5", ")"); s = await state()
    ok(s.typed === "(x−2)(x−5)", `${where}: after ⌫ ⌫ 5 ) the line reads ${s.typed}`)
    await press("Enter"); await sleep(260); s = await state()
    ok(s.state === "right", `${where}: ${s.typed} should be right (${s.note})`)
    // either bracket first, and a bracket's two parts either way round
    await open("sketching-curves", "x11-br"); await right("(x-5)(x-2)")
    await open("sketching-curves", "x11-br"); await right("(-5+x)(-2+x)")
    // the cursor goes back into the line, and a sign takes the place of a sign
    await open("sketching-curves", "x11-br")
    s = await wrong("(x+2)(x-5)")
    if (TOUCH) {
      const q = await page.evaluate(() => { const e = [...document.querySelectorAll('[data-c="3"]')].pop(); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + 1, (r.top + r.bottom) / 2] })
      ok(!!q, `${where}: the 2 cannot be found in the line`)
      if (q) await at(q[0], q[1])
    } else for (let i = 0; i < 7; i++) await press("ArrowLeft")
    s = await state(); ok(s.caret === 3 && s.state === "idle", `${where}: the cursor should be after the plus, not at ${s.caret} (${s.state})`)
    await press("−"); s = await state()
    ok(s.typed === "(x−2)(x−5)" && s.caret === 3, `${where}: − should take the plus's place: ${s.typed}, cursor ${s.caret}`)
    await press("Enter"); await sleep(260); s = await state()
    ok(s.state === "right", `${where}: ${s.typed} should be right (${s.note})`)
    // typed into the middle
    await open("sketching-curves", "x11-ex")
    await type("x-7x+10")
    if (!TOUCH) {
      for (let i = 0; i < 6; i++) await press("ArrowLeft")
      await press("²"); s = await state()
      ok(s.typed === "x²−7x+10" && s.caret === 2, `${where}: a square typed in the middle: ${s.typed} at ${s.caret}`)
      await press("Enter"); await sleep(260); s = await state(); ok(s.state === "right", `${where}: ${s.typed} should be right (${s.note})`)
    }
    // the equation of a line and an nth term, each way round
    await open("regions-and-inequalities", "x1-l"); await wrong("2x-1", /sign/); await keys("Backspace", "Backspace", "+", "1", "Enter"); await sleep(260); s = await state(); ok(s.state === "right" && s.typed === "2x+1", `${where}: mended to 2x + 1 it should be right (${s.typed}, ${s.state})`)
    await open("sequences", "x11-ask"); await wrong("4n+39"); s = await state()
    ok(s.typed === "4n+39", `${where}: the line should stay: ${s.typed}`)
    await open("sequences", "x11-ask"); await right("39-4n")
    await open("sequences", "x11-ask"); await right("-4n+39")
  }

  if (PART === "boxes") {
    // the first answer was right: it stays, and the cursor goes to the other
    await open("quadratic-equations", "x7-ab")
    await type("-3"); await press("Enter"); await sleep(120)
    let s = await wrong("16")
    ok(s.boxes[0] === "-3" && s.focus === 1, `${where}: −3 was right, so it stays and the cursor goes to the other box: ${s.boxes.join(" , ")} at ${s.focus}`)
    await right("-16")
    // either way round
    await open("quadratic-equations", "x10-dim")
    await type("8"); await press("Enter"); await sleep(120); await right("10")
    // coordinates: the first is wrong and the second right, so only the first is typed again
    await open("length-and-midpoint", "x5-m")
    await type("4"); await press("Enter"); await sleep(120)
    s = await wrong("1"); ok(s.boxes[1] === "1" && s.focus === 0, `${where}: 1 was right, so it stays: ${s.boxes.join(" , ")} at ${s.focus}`)
    await type("3.5"); s = await state(); ok(s.boxes.join(",") === "3.5,1", `${where}: only the first box should change: ${s.boxes.join(" , ")}`)
    await press("Enter"); await sleep(260); s = await state(); ok(s.state === "right", `${where}: (3.5, 1) should be right (${s.state}; ${s.note})`)
  }

  if (PART === "steps") {
    const chevron = async name => { const h = await page.$(`button[aria-label="${name}"]`); if (!h) return false; const q = await h.boundingBox(); if (!q) return false; await at(q.x + q.width / 2, q.y + q.height / 2); await sleep(700); return true }
    // points picked by hand, then Back and Forward again: the next question still has its step and its box
    await open("coordinates-and-gradient", "x3-pick")
    const p = await page.evaluate(() => [[1, 3], [2, 5]].map(q => window.__beatApi.graphAt(window.__beatScene, q[0], q[1])))
    for (const q of p) { await at(q[0], q[1]); await sleep(500) }
    await page.waitForFunction(() => window.__beatApi.beats[window.__beatIdx].id === "x3-grad", { timeout: 9000 }).catch(() => {})
    ok((await beatNow()) === "x3-grad", `${where}: two corners tapped should lead on, but it is on ${await beatNow()}`)
    ok(await chevron("Back"), `${where}: there is no Back`); ok((await beatNow()) === "x3-pick", `${where}: Back leads to ${await beatNow()}`)
    ok(await chevron("Forward"), `${where}: there is no Forward`); ok((await beatNow()) === "x3-grad", `${where}: Forward leads to ${await beatNow()}`)
    let s = await state()
    ok(s.pad && s.typed === "", `${where}: after Back and Forward the box should be there`)
    await right("2")
    // straight to it, as when a student steps past the picking
    await open("coordinates-and-gradient", "x3-grad"); await right("4/2")

    // the card folded for the picture's sake opens at a tap, and closes when the student types
    if (TOUCH) {
      const folded = await page.evaluate(async () => {
        const A = window.__beatApi, S = window.__beatScene, wait = ms => new Promise(r => setTimeout(r, ms))
        for (let k = 1; k < A.beats.length; k++) { A.go(k); if (!S.question || !S.input) continue; await wait(700); if (S.question.form === 2 && S.vis.keypad.t > 0.5) return A.beats[k].id }
        return null
      })
      if (folded) {
        where = `coordinates-and-gradient ${folded}`
        const line = await page.evaluate(() => { const r = document.querySelector("[data-qcard]").getBoundingClientRect(); return [(r.left + r.right) / 2, r.top + 12] })
        // (open, it holds the whole question and stays on the screen)
        const card = () => page.evaluate(() => { const e = document.querySelector("[data-qopen]"); if (!e) return null; const r = e.getBoundingClientRect(); return { h: r.height, in: r.top >= 0 && r.bottom <= innerHeight, words: e.textContent.length } })
        ok(!(await card()), `${where}: the card should start folded`)
        await at(line[0], line[1]); await sleep(500)
        const o = await card()
        ok(!!o && o.h > 50 && o.in && o.words > 40, `${where}: a tap should open the card, all of it on the screen: ${JSON.stringify(o)}`)
        await press("1"); await sleep(500)
        s = await state()
        ok(!(await card()) && s.typed === "1", `${where}: typing should put the card away and keep the 1 (${s.typed})`)
        await at(line[0], line[1]); await sleep(400); ok(!!(await card()), `${where}: a second tap should open it again`)
        await at(line[0], line[1]); await sleep(400); ok(!(await card()), `${where}: a tap on the open card should put it away`)
      }
    }

    // a held delete key goes on deleting; a tap takes one away
    await open("sketching-curves", "x11-br")
    await type("(x-2)(x-5)"); await press("Backspace"); s = await state()
    ok(s.typed === "(x−2)(x−5", `${where}: one tap on ⌫ leaves ${s.typed}`)
    if (TOUCH) {
      const h = await page.$('button[aria-label="Delete"]'), q = await h.boundingBox()
      const t = await page.touchscreen.touchStart(q.x + q.width / 2, q.y + q.height / 2)
      await sleep(1500)
      if (t && t.end) await t.end(); else await page.touchscreen.touchEnd()
      await sleep(120); s = await state()
      ok(s.typed.length <= 3, `${where}: ⌫ held for a second and a half leaves ${s.typed}`)
      const left = s.typed; await sleep(500); s = await state()
      ok(s.typed === left, `${where}: ⌫ let go goes on deleting (${left}, then ${s.typed})`)
    }
  }

  if (PART === "bars") {
    const typing = () => page.evaluate(() => window.__beatApi.typing(window.__beatScene))
    /** Where each character of the line is drawn (its middle), and where the cursor is. */
    const drawn = () => page.evaluate(() => {
      const at = e => { const r = e.getBoundingClientRect(); return { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2, l: r.left, r: r.right, h: r.height } }
      const last = s => [...document.querySelectorAll(s)].filter(e => e.getBoundingClientRect().width > 0)
      const cs = {}
      for (const e of last("[data-c]")) cs[e.getAttribute("data-c")] = at(e)
      const cur = last(".pl-in, .pl-cl, .pl-cr")
      return { cs, n: cur.length, cur: cur.length ? { ...at(cur[0]), box: cur[0].classList.contains("pl-in") } : null }
    })
    const is = async (want, what) => { const t = await typing(); ok(t === want, `${where}: ${what}: the line is ${t}, not ${want}`); const d = await drawn(); ok(d.n === 1, `${where}: ${what}: ${d.n} cursors are drawn`); return d }
    const tapOn = async (sel, side) => {
      const q = await page.evaluate((s, right) => { const e = [...document.querySelectorAll(s)].filter(x => x.getBoundingClientRect().width > 0).pop(); if (!e) return null; const r = e.getBoundingClientRect(); return [right ? r.right - 1 : r.left + 1, (r.top + r.bottom) / 2] }, sel, side === "right")
      if (!q) return fail(`${where}: nothing drawn for ${sel}`)
      await at(q[0], q[1])
    }

    // 14x² over 18x: the cursor goes into the bottom, and the x stays there
    await open("algebraic-fractions", "aa-sum")
    await keys("1", "4", "x", "²"); let d = await is("14x²|", "14x² typed")
    const line = d.cs["2"].y
    await press("÷"); d = await is("⟮14x²⟯÷⟮|⟯", "÷ pressed")
    ok(d.cur && d.cur.box && d.cur.y > d.cs["3"].y + 8, `${where}: the cursor should be under the line, not at ${JSON.stringify(d.cur)}`)
    await keys("1", "8", "x"); d = await is("⟮14x²⟯÷⟮18x|⟯", "18x typed")
    ok(Math.abs(d.cs["10"].y - d.cs["8"].y) < 6 && d.cs["10"].y > d.cs["3"].y + 8, `${where}: the x should be under the line, beside the 18`)
    ok(Math.abs(d.cur.x - d.cs["10"].x) < 14 && d.cur.y > d.cs["3"].y + 8, `${where}: the cursor should be after the x under the line`)
    ok((await state()).typed === "14x²÷(18x)", `${where}: it is read as ${(await state()).typed}`)
    await press("Enter"); await sleep(260); let s = await state()
    ok(s.state !== "right" && /goes into the top and the bottom/.test(s.note), `${where}: 14x²/18x should bring the note on what is left to cancel (${s.state}; ${s.note})`)
    ok(line > 0, "")

    // out of the bottom: ÷ again, the arrow, a tap beside the fraction; and in again
    await open("algebraic-fractions", "aa-sum")
    await keys("7", "÷", "9", "÷"); await is("⟮7⟯÷⟮9⟯|", "÷ pressed again")
    await press("x"); await is("⟮7⟯÷⟮9⟯x|", "x typed beside it"); ok((await state()).typed === "7÷9x", `${where}: it is read as ${(await state()).typed}`)
    await press("Enter"); await sleep(260); s = await state(); ok(s.state === "right", `${where}: 7/9 of x is the same answer (${s.state}; ${s.note})`)
    await open("algebraic-fractions", "aa-sum")
    await keys("7", "÷", "9", "x")
    if (TOUCH) { await tapOn("[data-e]", "right"); await is("⟮7⟯÷⟮9x⟯|", "a tap beside the fraction") }
    else { await press("ArrowRight"); await is("⟮7⟯÷⟮9x⟯|", "the right arrow"); await press("ArrowUp"); await is("⟮7|⟯÷⟮9x⟯", "the up arrow"); await press("ArrowDown"); await is("⟮7⟯÷⟮9x|⟯", "the down arrow") }
    // the x goes from the bottom to the top
    if (TOUCH) await tapOn('[data-c="6"]', "right")
    await is("⟮7⟯÷⟮9x|⟯", "back in the bottom")
    await press("Backspace"); await is("⟮7⟯÷⟮9|⟯", "⌫")
    if (TOUCH) await tapOn('[data-c="1"]', "right"); else await press("ArrowUp")
    await press("x"); d = await is("⟮7x|⟯÷⟮9⟯", "x typed on the top")
    ok(d.cs["2"].y < d.cs["6"].y - 8, `${where}: the x should be on the top`)
    await press("Enter"); await sleep(260); s = await state(); ok(s.state === "right" && s.typed === "7x÷9", `${where}: 7x/9 should be right (${s.typed}; ${s.state}; ${s.note})`)

    // a fraction that is not finished says so, and the cursor goes to the empty place
    await open("algebraic-fractions", "aa-sum")
    await keys("7", "x", "÷", "Enter"); await sleep(260); s = await state()
    ok(s.state !== "wrong" && s.state !== "right" && /isn't finished/.test(s.note), `${where}: 7x over nothing isn't finished (${s.state}; ${s.note})`)
    await is("⟮7x⟯÷⟮|⟯", "Enter on an empty bottom")
    await press("Backspace"); await is("7x|", "⌫ in an empty bottom")

    // a sum on the top: all of it where one fraction is asked for, and at a second ÷ elsewhere
    await open("algebraic-fractions", "x1-ans")
    await keys("2", "x", "−", "1", "÷", "2", "x"); await is("⟮2x−1⟯÷⟮2x|⟯", "2x − 1 ÷ 2x")
    await press("Enter"); await sleep(260); s = await state(); ok(s.state === "right", `${where}: (2x − 1)/2x typed straight on should be right (${s.typed}; ${s.state}; ${s.note})`)
    await open("functions", "i-type")
    await keys("x", "−", "5", "÷"); await is("x−⟮5⟯÷⟮|⟯", "x − 5 ÷")
    s = await state(); ok(!s.note, `${where}: nothing is said while the student types on (${s.note})`)
    await sleep(1100); s = await state(); ok(/again/.test(s.note), `${where}: a word on ÷ again is due (${s.note})`)
    await press("÷"); await is("⟮x−5⟯÷⟮|⟯", "÷ again"); s = await state(); ok(!s.note, `${where}: the word on ÷ should go at the next key (${s.note})`)
  }

  console.log(`typing ${PART} at ${W}x${H}: ${checks} checks, ${problems.length} problems`)
  console.log("errors:", errors.length ? [...new Set(errors)].slice(0, 5).join(" | ") : "none")
  await close(b)
  process.exit(problems.length || errors.length ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
