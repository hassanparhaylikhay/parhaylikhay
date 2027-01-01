// Every frame of one lesson at a phone's real size: the height that is left
// once the browser's bars have taken theirs (390 x 664 is an iPhone in
// Safari). A frame is wrong when
//  - the question's card cuts its words, or a formula breaks over two lines;
//  - the lines of the phrase run into each other, or into the card;
//  - a choice leaves the screen, or its words leave their pill;
//  - a graph or another picture is meant to be there and is not drawn, or a
//    graph is squashed flat;
//  - two pieces of the working have one name, so only one of them is drawn;
//  - it keeps something of the frame before it (the room of a keypad that has
//    gone), so it looks one way when stepped to and another when opened;
//  - the phrase, or a line of a walkthrough, is written over the picture's
//    labels or the working;
//  - going to the frame throws.
// A question with a "Show me how" is looked at again at every step of it.
// The page's clock is driven by hand (lib.cjs), so each frame gets its time
// without anyone waiting for it.
// LESSON the slug; W, H the screen (default 390 x 664); FROM, TO a stretch;
// SHOW=1 prints how high every picture is; WAIT the seconds a frame gets.
const puppeteer = require("puppeteer-core")
const { CHROME, HOST, ownClock, run, close } = require("./lib.cjs")
const LESSON = process.env.LESSON
const W = +(process.env.W || 390), H = +(process.env.H || 664), TOUCH = W < 700
/** The least height a graph may have: its axes and labels are still easy to read (a little less on the shortest phones). */
const LEAST = +(process.env.LEAST || (H < 650 ? 70 : 78))

/** In the page: what this frame looks like. */
const look = () => {
  const S = window.__beatScene, out = { bad: [] }
  // the letters as they are drawn (KaTeX's hidden copy left out), each about as high as its ink
  const ink = root => {
    const rs = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    while (w.nextNode()) {
      const n = w.currentNode
      if (!n.textContent.trim() || n.parentElement.closest(".katex-mathml")) continue
      const r = document.createRange(), fs = parseFloat(getComputedStyle(n.parentElement).fontSize), k = n.parentElement.closest(".katex")
      r.selectNodeContents(n)
      for (const q of r.getClientRects()) if (q.width > 0.5) { const m = (q.top + q.bottom) / 2; rs.push({ x0: q.left, x1: q.right, a: m - fs * 0.34, b: m + fs * 0.34, k, t: n.textContent.trim().slice(0, 20) }) }
    }
    return rs
  }
  const card = document.querySelector("[data-qcard]"), c = card && card.getBoundingClientRect()
  if (card) {
    const R = ink(card)
    const low = Math.max(...R.map(q => q.b)), right = Math.max(...R.map(q => q.x1))
    // (folded to one line for the picture's sake, it shows its start, and a tap opens it)
    const folded = !!S.question && !S.question.open && (S.question.form === 2 || card.dataset.folded !== undefined)
    if (!folded && low > c.bottom + 1) out.bad.push(`the card cuts ${Math.round(low - c.bottom)} px off its words`)
    if (!folded && right > c.right + 1) out.bad.push(`the card's words run ${Math.round(right - c.right)} px past its side`)
    // a formula in two pieces, one line under the other
    if (!folded) for (const f of card.querySelectorAll(".katex")) {
      const rows = [...f.querySelectorAll(":scope > .katex-html > .base")].map(x => x.getBoundingClientRect())
      if (rows.length > 1 && Math.max(...rows.map(r => r.left)) - rows[0].left < 1e9 && rows.some((r, i) => i && r.left < rows[i - 1].left - 4)) { out.bad.push(`a formula breaks over two lines: ${f.querySelector("annotation") ? f.querySelector("annotation").textContent.slice(0, 40) : f.textContent.slice(0, 40)}`); break }
    }
  }
  // the words and numbers on the picture and in the working, for what is written over them
  const seenAt = el => { let o = 1; for (let e = el; e && e.tagName !== "BODY"; e = e.parentElement) if (e.style && e.style.opacity !== "") o *= +e.style.opacity; return o }
  const written = [...document.querySelectorAll("[data-k], .pl-eq-atom")].filter(e => e.textContent.trim() && seenAt(e) > 0.4).map(e => ({ t: e.dataset.k ? `the label "${e.innerText.trim().replace(/\s+/g, "").slice(0, 16)}"` : `the working "${e.innerText.trim().replace(/\s+/g, "").slice(0, 16)}"`, R: ink(e) }))
  const over = (what, R) => {
    for (const w of written) for (const q of w.R) for (const p of R) {
      const ox = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), oy = Math.min(p.b, q.b) - Math.max(p.a, q.a)
      if (ox > 1 && oy > 1.5) { out.bad.push(`${what} is written over ${w.t} (${oy.toFixed(0)} px)`); return }
    }
  }
  const line = document.querySelector("[class*=walkLine]")
  if (line) {
    over("the line of the walkthrough", ink(line))
    const R = ink(line), x0 = Math.min(...R.map(q => q.x0), 999), x1 = Math.max(...R.map(q => q.x1), 0)
    if (R.length && (x0 < 4 || x1 > innerWidth - 4)) out.bad.push(`the line of the walkthrough reaches the edge (${Math.round(x0)} to ${Math.round(x1)})`)
  }
  const ph = [...document.querySelectorAll("[class*=phraseWrap] > div")].filter(e => !/phraseOut/.test(e.className)).pop()
  if (ph) {
    const R = ink(ph)
    if (!(S.question && S.question.open)) over("the phrase", R)
    let worst = 0, who = ""
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
      const A = R[i], B = R[j]
      if ((A.k && A.k === B.k) || (!A.k && !B.k)) continue
      const ox = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0), oy = Math.min(A.b, B.b) - Math.max(A.a, B.a)
      if (ox > 1 && oy > worst) { worst = oy; who = `${A.t} and ${B.t}` }
    }
    if (worst > 1.5) out.bad.push(`lines of the phrase overlap by ${worst.toFixed(1)} px (${who})`)
    const low = Math.max(...R.map(q => q.b), 0), x0 = Math.min(...R.map(q => q.x0), 999), x1 = Math.max(...R.map(q => q.x1), 0)
    if (x0 < 4 || x1 > innerWidth - 4) out.bad.push(`the phrase reaches the edge (${Math.round(x0)} to ${Math.round(x1)})`)
    if (card && card.hasAttribute("data-up")) {
      // (folded on the smallest phones, the card is only its name, over the phrase and beside the close button)
      const N = ink(card), top = Math.min(...R.map(q => q.a)), under = Math.max(...N.map(q => q.b))
      if (top - under < 4) out.bad.push(`the folded card's name is ${Math.round(top - under)} px from the phrase`)
      if (Math.min(...N.map(q => q.x0)) < 56 || Math.max(...N.map(q => q.x1)) > innerWidth - 12) out.bad.push("the folded card's name leaves its place")
    } else if (c && low > c.top - 1 && !(S.question && S.question.open)) out.bad.push(`the phrase runs ${Math.round(low - c.top)} px into the card`)
  }
  for (const b of document.querySelectorAll("button[class*=choice]")) {
    const r = b.getBoundingClientRect(), R = ink(b)
    if (r.left < 6 || r.right > innerWidth - 6) out.bad.push(`a choice reaches the edge: ${b.innerText.replace(/\s+/g, " ").slice(0, 40)}`)
    if (R.length && (Math.min(...R.map(q => q.x0)) < r.left + 2 || Math.max(...R.map(q => q.x1)) > r.right - 2 || Math.max(...R.map(q => q.b)) > r.bottom + 1)) out.bad.push(`a choice's words leave its pill: ${b.innerText.replace(/\s+/g, " ").slice(0, 40)}`)
  }
  if (S.eq && S.eq.twice) { out.bad.push(`two pieces of the working are both called "${S.eq.twice}", so one is missing`); S.eq.twice = undefined }
  // a picture that is up: is it drawn, and how high is it?
  const L = window.__beatApi.layout(S)
  const up = Object.keys(L.boxes).filter(p => S[p] && S[p].vis && S[p].vis.t > 0.5)
  if (up.length) {
    const seen = [...document.querySelectorAll("[data-pictures] :is(rect, line, circle, ellipse, path, polyline, polygon)")].map(e => e.getBoundingClientRect()).filter(r => r.width + r.height > 6)
    const tall = seen.length ? Math.max(...seen.map(r => r.bottom)) - Math.min(...seen.map(r => r.top)) : 0
    out.pic = { what: up.join("+"), tall: Math.round(tall), graph: up[0] === "graph" || up[0] === "curve" }
    // (a row of numbers or a table may be made of nothing but its labels)
    const words = out.pic.graph ? 0 : [...document.querySelectorAll("[data-k]")].filter(e => +getComputedStyle(e).opacity > 0.3).length
    // (on the shortest phones a question's first frame, all of it to be read, may leave its picture to the next frame)
    const reading = innerHeight < 600 && !!S.question && S.question.first
    if (!seen.length && !words && !reading) out.bad.push(`the ${up[0]} is not drawn`)
  }
  return out
}

;(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
  const page = await b.newPage(), errs = [], bad = []
  page.on("pageerror", e => errs.push(e.message))
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: TOUCH, hasTouch: TOUCH })
  await ownClock(page)
  await page.goto(`${HOST}/learn/${LESSON}?debug&beat=1`, { waitUntil: "load" })
  await page.waitForFunction(() => window.__beatApi && window.__beatScene && window.__beatScene.w > 0, { polling: 100 })
  await page.evaluate(() => document.fonts.ready)
  await run(page, 0.5)
  const N = await page.evaluate(() => window.__beatApi.beats.length)
  const from = Math.max(1, +(process.env.FROM || 1)), to = Math.min(N, +(process.env.TO || N))
  // each frame entered from the one before it, then again with nothing up: the same things should be showing
  bad.push(...await page.evaluate((a, z) => {
    const S = window.__beatScene, A = window.__beatApi, out = []
    const up = () => Object.keys(S.vis).filter(k => S.vis[k].t > 0.5).join(" + ")
    for (let k = Math.max(1, a - 1); k < z; k++) {
      try {
        A.go(k - 1); A.go(k)
        const after = up()
        for (const v of Object.values(S.vis)) v.t = 0
        A.go(k)
        if (up() !== after) out.push(`${k + 1} (${A.beats[k].id}): shows ${after} after the frame before it, and ${up()} when opened on its own`)
      } catch (e) { /* the frame throws: found again below */ }
    }
    A.go(0)
    return out
  }, from, to))
  // (a stretch starts a frame early, so that its first one follows on as it does in the lesson)
  if (from > 1) { await page.evaluate(k => window.__beatApi.go(k), from - 2); await run(page, 0.5) }
  let pics = 0, steps = 0
  for (let n = from; n <= to; n++) {
    const threw = await page.evaluate(k => { try { window.__beatApi.go(k); return null } catch (e) { return String((e && e.message) || e) } }, n - 1)
    if (threw) { bad.push(`${n}: throws ${threw}`); continue }
    await run(page, +(process.env.WAIT || 0.8))
    const seen = async () => { const r = await page.evaluate(look); if (r.pic && r.pic.graph && r.pic.tall && r.pic.tall < LEAST) r.bad.push(`its picture is only ${r.pic.tall} px high`); return r }
    let r = await seen()
    // (something still on its way in gets a second look)
    if (r.bad.length) { await run(page, 1.8); r = await seen() }
    if (r.pic) { pics++; if (process.env.SHOW) console.log(`${n}: ${r.pic.what} ${r.pic.tall} px`) }
    const { id, walk } = await page.evaluate(() => window.__beatApi.beats[window.__beatIdx ?? 0])
    for (const m of r.bad) bad.push(`${n} (${id}): ${m}`)
    if (!walk || process.env.WALKS === "0") continue
    // its Show me how, one step at a time (three wrong answers bring the button; the arrow comes after a step has been read)
    const ready = await page.evaluate(() => { const S = window.__beatScene, A = window.__beatApi; if (!S.input && A.prepWalk) A.prepWalk(S); return !!S.input })
    if (!ready) await run(page, 2)
    await page.evaluate(() => { const i = window.__beatScene.input; if (i) { i.tries = 3; i.value = "" } })
    await run(page, 0.1)
    for (let s = 1; s <= walk; s++) {
      if (!(await page.evaluate(() => { const b = document.querySelector("[class*=ctaWrap] button"); if (b) b.click(); return !!b }))) { bad.push(`${n} (${id}): no button for step ${s} of its Show me how`); break }
      await run(page, 1.5)
      steps++
      let w = await seen()
      if (w.bad.length) { await run(page, 1.8); w = await seen() }
      for (const m of w.bad) if (!r.bad.includes(m)) bad.push(`${n} (${id}), step ${s} of Show me how: ${m}`)
    }
  }
  for (const m of bad) console.log(`  !! ${m}`)
  console.log(`${LESSON} at ${W}x${H}: ${to - from + 1} frames, ${pics} with a picture, ${steps} steps of Show me how, ${bad.length} problems`)
  console.log("errors:", errs.length ? [...new Set(errs)].slice(0, 5).join(" | ") : "none")
  await close(b)
  process.exit(bad.length || errs.length ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
