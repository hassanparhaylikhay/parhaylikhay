// The open board (components/beats/number/openboard.ts), played as students
// play it: with real keys (real taps on the keypad with TOUCH=1).
//
//   PART=right    every line right, the check, the harder question, the end, Start again
//   PART=slips    a sign, a sum, a division and a wrong x, each put right; a second and a third question
//   PART=hints    nothing to write: the hints at every stage, and a line started for the student
//   PART=wrong    hints about a wrong line: the term it asks about, and the wrong part rubbed out
//   PART=edit     the cursor by tap, sides by tap, a held delete key, going back and forward
//   PART=random   a minute of random keys, taps, hints and picks: nothing breaks and nothing leaves the screen
//
// All through, the question's card must stay where it is and everything
// written must stay on the screen. W, H the screen; SEED for PART=random.
// FAST=1 plays it on the board's own clock (clock.cjs): not for edit (a key is held) or random (a minute is a minute).
const puppeteer = require("puppeteer-core")
const { CHROME, HOST, close } = require("./lib.cjs")
const { install, sleep, now, appears } = require("./clock.cjs")
const PART = process.env.PART || "right"
const TOUCH = !!process.env.TOUCH, W = +(process.env.W || (TOUCH ? 390 : 1280)), H = +(process.env.H || (TOUCH ? 664 : 800))
const U = s => s.replace(/-/g, "−").replace(/\//g, "÷").replace(/ /g, "")

/** x from a line, worked out here and not by the board. */
const root = line => {
  const js = line.replace(/−/g, "-").replace(/÷/g, "/").replace(/([\dx)])(?=[x(])/g, "$1*").replace("=", "-(") + ")"
  const f = Function("x", `return ${js}`), a = f(1) - f(0)
  return -f(0) / a
}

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
  await install(page)

  /** Opens the lesson at a question, and starts watching what must never happen. */
  const open = async id => {
    await page.goto(`${HOST}/learn/open-board?debug&beat=${["o-first", "o-like", "o-more", "o-hard", "o-end"].indexOf(id) + 1}`, { waitUntil: "load" })
    for (let i = 0; i < 100 && !(await page.evaluate(want => !!(window.__beatScene && window.__beatScene.w > 0 && window.__beatApi && window.__beatApi.beats[window.__beatIdx ?? 0].id === want), id)); i++) await sleep(60)
    await page.evaluate(() => {
      window.__seen = { card: {}, out: null, low: null }
      // (a piece on its way to a new place may pass over an edge: it counts once it has been there for a while)
      const since = {}
      const stays = (k, bad, t) => { if (!bad) { delete since[k]; return false } return t - (since[k] ??= t) > 0.5 }
      const look = () => {
        const S = window.__beatScene, P = S && S.page
        const card = document.querySelector("[class*=qcard]")
        if (P && P.opened && card && S.time - P.opened > 0.6) { const y = Math.round(card.getBoundingClientRect().top); (window.__seen.card[P.key] ??= {})[y] = 1 }
        if (P && S.vis.eq.t > 0.5) for (const [k, d] of Object.entries(S.eq.atoms)) {
          if (stays(`out ${k}`, d.x < -2 || d.x + d.w > S.w + 2, S.time)) window.__seen.out ??= `${k} at ${Math.round(d.x)} to ${Math.round(d.x + d.w)} of ${S.w}, size ${Math.round(S.eq.size)}, writing ${S.input ? S.input.value : "nothing"} after ${P.lines.join(" | ")}`
          const pad = document.querySelector("[class*=keypad]"), r = pad && S.vis.keypad.v > 0.9 ? pad.getBoundingClientRect() : { left: 0, top: S.h, bottom: S.h }
          // (on a laptop the keypad stands beside the lines: they may go on down past its top, not into it)
          const foot = d.y - d.base + d.h, into = d.x + d.w > r.left + 3 && foot > r.top + 3
          if (stays(`low ${k}`, into || foot > r.bottom + 3, S.time)) window.__seen.low ??= `${k} runs into the keypad (${Math.round(d.y - d.base)} to ${Math.round(foot)}, under ${Math.round(r.top)}), writing ${S.input ? S.input.value : "nothing"} after ${P.lines.join(" | ")}`
        }
        requestAnimationFrame(look)
      }
      requestAnimationFrame(look)
    })
  }
  const state = () => page.evaluate(() => {
    const S = window.__beatScene, P = S.page, i = S.input, R = P && S.saved[`open:${P.key}`]
    return {
      beat: window.__beatApi.beats[window.__beatIdx ?? 0].id, says: S.voice ? S.voice.text : window.__beatApi.beats[window.__beatIdx ?? 0].say,
      lines: P ? P.lines : [], typed: i ? i.value : null, caret: i ? (i.caret === undefined ? i.value.length : i.caret) : null, state: i && i.state,
      open: !!(P && P.open && S.vis.keypad.t > 0.5), done: !!(P && P.done), finished: !!(P && P.finished), taps: P ? P.taps.map(t => t.key) : [],
      choice: S.choice ? { options: S.choice.options, answer: S.choice.answer } : null, slips: R ? R.slips.map(s => s.kind) : [], hints: R ? R.hints : 0, foot: S.card ? S.card.foot : null,
    }
  })
  const until = async (test, ms = 8000) => { const t0 = now(); let s; while (now() - t0 < ms) { s = await state(); if (test(s)) return s; await sleep(60) } return s }
  /** The sentence says this within a few seconds. */
  const says = async (text, ms) => { const s = await until(x => x.says.includes(text), ms); ok(s.says.includes(text), `should say "${text}", but says "${s.says}" (${s.typed ?? ""})`); return s }
  const click = async h => { const q = await h.boundingBox(); if (!q) return; if (TOUCH) await page.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); else await page.mouse.click(q.x + q.width / 2, q.y + q.height / 2) }
  const at = async (x, y) => { if (TOUCH) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await sleep(120) }
  const LABEL = { Enter: "Check", Backspace: "Delete" }, REAL = { "−": "-", "÷": "/" }
  const press = async k => {
    if (TOUCH) { const h = await page.$(`button[aria-label="${LABEL[k] || k}"]`); if (!h) { fail(`there is no ${k} key`); return } await click(h) } else await page.keyboard.press(REAL[k] || k)
    await sleep(35)
  }
  const ready = () => until(s => s.open && s.state !== "right")
  /** Writes a line in the empty outline, and sends it. */
  const write = async line => { await ready(); for (const ch of U(line)) await press(ch); const s = await state(); ok(s.typed === U(line), `typed ${U(line)}, but the line has ${s.typed}`); await press("Enter"); await sleep(120) }
  const keys = async (...ks) => { for (const k of ks) await press(k) }
  /** The sent line was right: it is on the page. */
  const kept = async (line, say) => { const s = await until(x => x.lines.includes(U(line)) || x.done); ok(s.lines.includes(U(line)), `${line} should be on the page: ${s.lines.join(" | ")}`); if (say) await says(say) }
  const button = async (name, ms = 9000) => { const sel = `[class*=ctaWrap] button[aria-label="${name}"]`, h = (await appears(page, sel, ms)) ? await page.$(sel) : null; checks++; if (!h) { fail(`no "${name}" button`); return } await sleep(350); await click(h); await sleep(250) }
  const next = async id => { await button("Continue", 14000); const s = await until(x => x.beat === id); ok(s.beat === id, `should go on to ${id}, not ${s.beat}`) }
  const tap = async pre => { const p = await page.evaluate(id => window.__beatApi.pageAt(window.__beatScene, id), pre); ok(!!p, `nothing at ${pre}`); if (p) await at(p[0], p[1]) }
  const pick = async want => {
    const s = await until(x => x.choice), n = want === "right" ? s.choice.answer : s.choice.options.findIndex(o => o.replace(/[$ ]/g, "") === want)
    for (let i = 0; i < 60 && !(await page.evaluate(() => window.__beatScene.vis.chips.v > 0.9)); i++) await sleep(60)
    const hs = await page.$$("[class*=choices] button")
    ok(!!hs[n], `no choice ${want} in ${JSON.stringify(s.choice && s.choice.options)}`)
    if (hs[n]) await click(hs[n])
    await sleep(120)
  }
  const watched = async () => {
    const s = await page.evaluate(() => window.__seen)
    for (const [k, ys] of Object.entries(s.card)) ok(Math.max(...Object.keys(ys).map(Number)) - Math.min(...Object.keys(ys).map(Number)) <= 1, `the card of ${k} moved: ${Object.keys(ys).join(", ")}`)
    ok(!s.out, `off the screen: ${s.out}`)
    ok(!s.low, s.low)
  }

  if (PART === "right") {
    await open("o-first")
    await write("9+12=2x+5x"); await kept("9+12=2x+5x", "Both of them changed sign")
    await write("21=7x"); await kept("21=7x", "one $x$ term and one number")
    await write("x=3")
    await says("Yes, $x = 3$."); await says("Check it by putting $3$ back"); await says("Both sides are $-6$, so $x = 3$ is right.")
    await watched()
    // no slip: straight to the harder one
    await next("o-hard")
    await write("3x=1-5x-20"); await kept("3x=1-5x-20", "The $-5$ multiplies both terms.")
    // typing on at once, over the tick
    await write("8x=-19")
    await keys("x", "=", "−", "1", "9", "÷", "8")
    let s = await state()
    ok(s.typed === "x=−19÷8" && s.lines.includes("8x=−19"), `typing straight on: ${s.typed} after ${s.lines.join(" | ")}`)
    await press("Enter")
    await says("Yes, $x = -\\frac{19}{8}$."); await says("Both sides are $-7.125$, so $x = -\\tfrac{19}{8}$ is right.")
    await watched()
    await next("o-end")
    s = await state()
    ok(s.foot === "You solved both without a slip.", `the end says "${s.foot}"`)
    await button("Start again")
    s = await until(x => x.beat === "o-first" && x.open)
    ok(s.beat === "o-first" && s.lines.length === 1, `Start again leaves ${s.lines.join(" | ")}`)
    // the answer alone, and an answer to 3 figures
    await write("x=3"); await says("Both sides are $-6$"); await says("In the exam, write your working too.")
    await next("o-hard")
    await write("x=-2.4"); await says("That's rounded too much.")
    await keys("Backspace", "3", "8", "Enter")
    await says("Yes, $x = -2.38$ to $3$ figures."); await says("In the exam, write your working too.")
    await watched()
  }

  if (PART === "slips") {
    await open("o-first")
    await write("9-12=2x+5x"); let s = await says("The $-12$ crossed over, so it becomes $+12$.")
    ok(s.typed === "9−12=2x+5x" && s.caret === 2 && s.state === "wrong", `the line should stay with the cursor after its sign: ${s.typed} at ${s.caret}`)
    // sent again unchanged: the same note, not a second mistake
    await press("Enter"); await sleep(300)
    s = await state(); ok(s.slips.length === 1, `sent twice, it counts ${s.slips.length} mistakes`)
    await keys("Backspace", "+", "Enter"); await kept("9+12=2x+5x")
    await write("20=7x"); s = await says("Work out $9 + 12$ again.")
    ok(s.caret === 2, `the cursor should be after 20, not at ${s.caret}`)
    await keys("Backspace", "Backspace", "2", "1", "Enter"); await kept("21=7x")
    await write("x=14"); await says("The $7$ multiplies $x$, so divide by it.")
    // the number is lit: the next key takes its place
    await press("3"); s = await state(); ok(s.typed === "x=3", `3 should take the place of 14: ${s.typed}`)
    await press("Enter"); await says("Both sides are $-6$, so $x = 3$ is right.")
    s = await state(); ok(s.slips.join() === "sign,number,divide", `slips kept: ${s.slips.join()}`)
    await watched()
    await next("o-like"); await says("You put the $-12$ right. Now try one like it.")
    // a wrong x goes back into the question
    await write("x=5"); await says("Let's put $5$ back into the question."); await says("The left is $-5$ but the right is $19$.")
    await says("Write the line before it, and we'll find the slip.")
    // the next key starts the line again
    await press("1"); s = await state(); ok(s.typed === "1", `a new line should start: ${s.typed}`)
    await keys("6", "=", "8", "x", "Enter"); await kept("16=8x")
    await write("x=2"); await says("Both sides are $4$")
    await next("o-more"); await says("You put your slip right. One more like it.")
    await write("-4x-2x=-13-11"); await kept("-4x-2x=-13-11"); await write("-6x=-24"); await kept("-6x=-24")
    await write("x=-4"); await says("Dividing by a negative number changes the sign.")
    await keys("Backspace"); s = await state(); ok(s.typed === "x=4", `delete should take the minus away: ${s.typed}`)
    await press("Enter"); await says("Both sides are $-5$")
    await next("o-hard")
    await write("3x=1-5x+20"); s = await says("$-5 \\times 4$ is negative, so check its sign.")
    await keys("Backspace", "−", "Enter"); await kept("3x=1-5x-20")
    await write("3x-5x=1-20"); await says("The $-5x$ crossed over, so it becomes $+5x$.")
    await keys("Backspace", "+", "Enter"); await kept("3x+5x=1-20")
    await write("x=-19/8"); await says("Both sides are $-7.125$")
    await watched()
    await next("o-end"); s = await state()
    ok(/^You slipped twice on /.test(s.foot || ""), `the end says "${s.foot}"`)
  }

  if (PART === "hints") {
    await open("o-first"); await ready()
    await press("Enter"); await says("Write your next line first."); await button("Give me a hint")
    await says("Which side do you want the $x$ terms on?"); await tap("o0R")
    await says("Good. Which $x$ term has to cross over?")
    await tap("o0L0"); await says("That's a number. Look for the $x$ terms.")
    await tap("o0R0"); await says("The $2x$ is already on that side.")
    await tap("o0L1"); await says("What does $-5x$ become when it crosses?")
    await pick("-5x"); await says("It changes its sign when it crosses the $=$.")
    await pick("\\div5x"); await says("Only a number multiplying $x$ turns into a divide.")
    await pick("right"); await says("Yes, it becomes $+5x$."); await says("Now write your line.")
    // still nothing: the line is started for them
    await ready(); await press("Enter"); await button("Give me a hint")
    let s = await says("I've started the line for you. Now finish it."); ok(s.typed === "9=2x−12", `started: ${s.typed}`)
    await keys("+", "5", "x", "Enter"); await kept("9=2x-12+5x")
    // two x terms on one side: they are put together first
    await ready(); await press("Enter"); await button("Give me a hint")
    await says("What is $2x + 5x$?"); await pick("right"); await says("Yes, it's $7x$."); await says("Now write the whole line.")
    await write("9=7x-12"); await kept("9=7x-12")
    // an x term and a number still together
    await ready(); await press("Enter"); await button("Give me a hint")
    await says("What has to cross over to leave $7x$ alone?"); await tap("o2R1"); await says("What does $-12$ become when it crosses?"); await pick("right"); await says("Now write your line.")
    await write("9+12=7x"); await kept("9+12=7x")
    // two numbers to add up
    await ready(); await press("Enter"); await button("Give me a hint")
    await says("What is $9 + 12$?"); await pick("right"); await says("Yes, it's $21$."); await says("Now write the whole line.")
    await write("21=7x"); await kept("21=7x")
    await ready(); await press("Enter"); await button("Give me a hint")
    await says("The $7$ multiplies $x$. What does it do when it crosses?"); await pick("-7"); await says("The $7$ isn't added to $x$. It multiplies it."); await pick("right"); await says("Yes, it turns into a divide.")
    await says("Now write your line."); await ready(); await press("Enter"); await button("Give me a hint")
    s = await says("I've started the line for you."); ok(s.typed === "x=21÷", `started: ${s.typed}`)
    await keys("7", "Enter"); await kept("x=21/7", "Now work out $21 \\div 7$")
    await ready(); await press("Enter"); await button("Give me a hint"); await says("What is $21 \\div 7$?"); await pick("right"); await says("Now write your line.")
    await write("x=3"); await says("Both sides are $-6$")
    s = await state(); ok(s.hints === 8 && s.slips.length === 0, `kept ${s.hints} hints and ${s.slips.length} slips`)
    await watched()
    await next("o-like"); await says("You did that with a hint. Try one like it.")
    await open("o-hard"); await ready()
    await press("Enter"); await button("Give me a hint")
    await says("What does the $-5$ multiply?"); await pick("right"); await says("Multiply both, then write your line.")
    await ready(); await press("Enter"); await button("Give me a hint")
    s = await says("I've started the line for you."); ok(s.typed === "3x=1−5x", `started: ${s.typed}`)
    await keys("−", "2", "0", "Enter"); await kept("3x=1-5x-20")
    await watched()
  }

  if (PART === "wrong") {
    await open("o-first")
    // a wrong x after a right line: put back with all of it on the screen
    await write("9=2x-12+5x"); await kept("9=2x-12+5x"); await write("x=5"); await says("The left is $-16$ but the right is $-2$."); await sleep(1200)
    await says("Write the line before it, and we'll find the slip."); await watched()
    await open("o-first")
    await write("9-12=2x-5x"); let s = await says("The $-5x$ and $-12$ crossed over, so both change sign."); ok(s.caret === 2, `the cursor should be at the first of them, not ${s.caret}`)
    await keys("Backspace", "+", "Enter"); await says("The $-5x$ crossed over, so it becomes $+5x$.")
    // two misses: the hint is about the term that went wrong, and the line stays
    await button("Give me a hint", 6000); await says("What does $-5x$ become when it crosses?")
    await pick("right"); s = await says("Now put your line right."); ok(s.typed === "9+12=2x−5x" && s.caret === 8, `the line should wait: ${s.typed} at ${s.caret}`)
    // changed the wrong way, twice over: the wrong part is rubbed out, the rest stays
    await keys("Backspace", "+", "7", "Backspace", "Backspace", "−", "Enter"); await sleep(300); await press("Enter")
    s = await state(); ok(s.typed === "9+12=2x−5x", `the line is ${s.typed}`)
    await button("Give me a hint", 26000); s = await says("I've rubbed out the wrong part. Write it again.")
    ok(s.typed === "9+12=2x", `should leave 9+12=2x, not ${s.typed}`)
    await keys("+", "5", "x", "Enter"); await kept("9+12=2x+5x")
    await write("22=7x"); await says("Work out $9 + 12$ again."); await keys("Backspace", "3", "Enter"); await says("Work out $9 + 12$ again.")
    await button("Give me a hint", 6000); await says("What is $9 + 12$?"); await pick("right"); await says("Now put your line right.")
    await keys("Backspace", "1", "Enter"); await kept("21=7x")
    // lines that cannot be read are answered calmly and are not mistakes
    const before = (await state()).slips.length
    for (const [v, say] of [["7x", "A line has two sides"], ["21=", "both sides of the $=$"], ["21=7x+", "isn't finished yet"], ["21=7x", "That's the line above"], ["9-5x=2x-12", "already there"], ["3x=3x", "Both sides are the same"], ["7=21/x", "Keep $x$ out of the bottom"]]) {
      await write(v); await says(say); for (let i = 0; i < 40 && (await state()).typed; i++) { if ((await state()).caret === 0) await tapEnd(); await press("Backspace") }
    }
    s = await state(); ok(s.slips.length === before, `calm lines counted as ${s.slips.length - before} mistakes`)
    await watched()
  }

  /** Taps at the end of the line being written. */
  async function tapEnd() { const p = await page.evaluate(() => { const f = window.__beatScene.eq.atoms.box; return [f.x + f.w - 6, f.y] }); await at(p[0], p[1]) }
  /** The middle of one written piece of the line, and its width. */
  const piece = id => page.evaluate(want => { const d = window.__beatScene.eq.atoms[want]; return d ? { x: d.x, w: d.w, y: d.y - d.base + d.h / 2 } : null }, id)

  if (PART === "edit") {
    await open("o-first"); await ready()
    // the right half of the outline is the other side
    await keys("2", "1"); let f = await page.evaluate(() => { const q = window.__beatScene.eq.atoms.box; return [q.x + q.w * 0.85, q.y] })
    await at(f[0], f[1]); let s = await state(); ok(s.typed === "21=", `a tap on the right side should go over the =: ${s.typed}`)
    await keys("7", "x"); s = await state(); ok(s.typed === "21=7x", s.typed)
    // the cursor by tap: in front of the 7, a 1 is typed; then deleted
    let q = await piece("o1R0.t"); await at(q.x + 2, q.y); s = await state(); ok(s.caret === 3, `a tap in front of the 7 puts the cursor at ${s.caret}`)
    await keys("1"); s = await state(); ok(s.typed === "21=17x", s.typed); await keys("Backspace"); s = await state(); ok(s.typed === "21=7x" && s.caret === 3, `${s.typed} at ${s.caret}`)
    q = await piece("o1L0.t"); await at(q.x + q.w - 2, q.y); s = await state(); ok(s.caret === 2, `a tap behind the 21 puts the cursor at ${s.caret}`)
    if (!TOUCH) { await keys("ArrowLeft"); s = await state(); ok(s.caret === 1, `the arrow key: ${s.caret}`); await keys("ArrowRight", "ArrowRight", "ArrowRight"); s = await state(); ok(s.caret === 4, `the arrow keys: ${s.caret}`) }
    // a held delete key empties the line
    await tapEnd()
    if (TOUCH) { const h = await page.$('button[aria-label="Delete"]'), r = await h.boundingBox(); await page.touchscreen.touchStart(r.x + r.width / 2, r.y + r.height / 2); await sleep(1500); await page.touchscreen.touchEnd() }
    else for (let i = 0; i < 6; i++) await press("Backspace")
    s = await state(); ok(s.typed === "", `held delete leaves ${s.typed}`)
    // a sign swapped where it stands: the cursor between the 9 and the 5x
    await write("9-12=2x+5x"); await says("crossed over"); q = await piece("o1L1.s"); ok(!!q, "the minus is a piece of its own")
    await keys("Backspace", "+", "Enter"); await kept("9+12=2x+5x")
    // back and forward: the lines are still there
    await write("x=3"); await says("Both sides are $-6$"); await next("o-like"); await ready()
    await keys("1", "6")
    const nav = async n => { const h = await page.$(`button[aria-label="${n}"]`); ok(!!h, `no ${n} chevron`); if (h) await click(h); await sleep(400) }
    await nav("Back"); s = await says("This is your working."); ok(s.beat === "o-first" && s.lines.length === 3, `back shows ${s.lines.join(" | ")}`)
    await sleep(1500); await nav("Forward"); s = await until(x => x.beat === "o-like" && x.open); ok(s.beat === "o-like" && s.lines.length === 1, `forward shows ${s.beat}: ${s.lines.join(" | ")}`)
    await write("16=8x"); await kept("16=8x"); await nav("Back"); await sleep(1600); await nav("Forward")
    s = await says("Carry on from your last line."); ok(s.lines.join() === "10−3x=5x−6,16=8x", `the line written before should still be there: ${s.lines.join(" | ")}`)
    await watched()
  }

  if (PART === "random") {
    let seed = +(process.env.SEED || 7)
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
    const any = l => l[Math.floor(rnd() * l.length)]
    const LINES = ["9-5x+5x-12+12+21-7x+100=2x-12", "9+12=2x+5x", "9-12=2x+5x", "21=7x", "20=7x", "x=3", "x=5", "-7x=-21", "9=7x-12", "x=21/7", "10+6=5x+3x", "16=8x", "x=2", "8x=-19", "3x=1-5x-20", "3x=1-5x+4", "x=-19/8", "x", "=", "((", "9--5", "x=(((3", "9-5x+5x-12+12+21-7x+100=2x", "123456789=1.2.3x", "x=1÷3÷4", "−", "9=9x9x"]
    const t0 = Date.now(), end = +(process.env.MS || 50000)
    await open("o-first")
    let n = 0
    while (Date.now() - t0 < end) {
      const s = await state(), r = rnd(); n++
      if (s.choice) await pick(rnd() < 0.5 ? "right" : s.choice.options[0].replace(/[$ ]/g, ""))
      else if (s.taps.length && r < 0.8) { const p = await page.evaluate(k => { const P = window.__beatScene.page, t = P.taps[k % P.taps.length]; return t ? window.__beatApi.pageAt(window.__beatScene, t.ids) : null }, Math.floor(rnd() * 9)); if (p) await at(p[0], p[1]) }
      else if (s.finished) { const h = await page.$("[class*=ctaWrap] button"); if (h) await click(h); await sleep(400) }
      else if (s.open && r < 0.45) { for (const ch of U(any(LINES))) await press(ch); await press("Enter"); await sleep(any([60, 300, 1200])) }
      else if (s.open && r < 0.65) for (let i = 0; i < 4; i++) await press(any(["Backspace", "Backspace", "7", "x", "+", "−", "=", "(", "÷", ".", "Enter"]))
      else if (r < 0.8) { const h = await page.$("[class*=ctaWrap] button"); if (h) await click(h); await sleep(150) }
      else if (r < 0.93) await at(rnd() * W, H * (0.12 + rnd() * 0.5))
      else if (r < 0.96) { const h = await page.$(`button[aria-label="${any(["Back", "Forward"])}"]`); if (h) await click(h); await sleep(200) }
      else await sleep(700)
      const look = await page.evaluate(() => {
        const S = window.__beatScene, P = S.page
        if (!P) return null
        const words = [...document.querySelectorAll('[class*="phraseWrap"] > div')].map(e => e.textContent).join("")
        return { lines: P.lines, bad: P.open && !S.input ? "a line is open with nothing to write in"
          : P.open && S.vis.keypad.t < 0.5 && S.vis.chips.t < 0.5 ? "neither the keypad nor the choices are up"
          : /undefined|NaN|Infinity|\[object/.test(words) ? `says "${words}"` : null }
      })
      let bad = look && look.bad
      if (look) for (const l of look.lines) if (Math.abs(root(l) - root(look.lines[0])) > 0.01) bad = `a line that is not right is on the page: ${l}`
      checks++
      if (bad) { fail(`${bad} (step ${n})`); break }
      if (errors.length) break
    }
    console.log(`${n} random moves`)
    const s = await page.evaluate(() => window.__seen); ok(!s.out, `off the screen: ${s.out}`); ok(!s.low, s.low)
  }

  console.log(`open board (${PART}, ${W}x${H}${TOUCH ? " touch" : ""}): ${checks} checks, ${problems.length} problems`)
  console.log(`errors: ${errors.length ? errors.slice(0, 5).join(" | ") : "none"}`)
  await close(b)
  process.exit(problems.length || errors.length ? 1 : 0)
})()
