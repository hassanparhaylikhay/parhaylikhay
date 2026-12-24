// Motion: nothing skips. For every step from one beat to the next (LESSON),
// and every point the student drags, record each frame and look for:
//  - a jump: a label or the plane's axes moving much further in one frame than
//    in the frames round it (a picture moving in steps, not gliding);
//  - a pop: a label there in one frame and gone the next (or the other way),
//    with no fade.
// FROM / TO pick a stretch of beats; W, H the screen.
const puppeteer = require("puppeteer-core")
const { CHROME, HOST, close } = require("./lib.cjs")
const LESSON = process.env.LESSON
const W = +(process.env.W || 1280), H = +(process.env.H || 800)
const sleep = ms => new Promise(r => setTimeout(r, ms))

/** In the page: record every frame for `ms` (the axes, the grid's spacing, and every label). */
const record = ms => new Promise(done => {
  const frames = []
  const t0 = performance.now()
  const num = s => s.match(/-?\d+(\.\d+)?/g).map(Number)
  const tick = () => {
    const f = { t: performance.now() - t0, labs: {}, ax: null }
    const pics = document.querySelector("[data-pictures]")
    if (pics) {
      // the axes of a plane: where the y-axis (x) and the x-axis (y) are drawn
      const ps = [...pics.querySelectorAll("path")].filter(p => p.getAttribute("stroke") === "#888780" && p.getAttribute("stroke-width") === "2")
      if (ps.length >= 2) { const a = num(ps[0].getAttribute("d")), b = num(ps[1].getAttribute("d")); f.ax = [b[0], a[1]] }
      // the grid's spacing: two neighbouring vertical lines
      const gl = [...pics.querySelectorAll('g[mask="url(#pl-pmv)"] > line')].map(l => +l.getAttribute("x1")).filter((x, i, a) => i === 0 || x !== a[i - 1])
      if (gl.length >= 2) f.u = gl[1] - gl[0]
    }
    for (const el of document.querySelectorAll("[data-k]")) {
      let op = 1
      for (let e = el; e && e.tagName && e.tagName.toLowerCase() !== "body"; e = e.parentElement) { const o = e.style && e.style.opacity; if (o !== undefined && o !== "") op *= +o }
      const b = el.getBoundingClientRect()
      if (!el.textContent.trim()) continue
      f.labs[el.dataset.k] = { x: b.left + b.width / 2, y: b.top + b.height / 2, op, t: el.textContent.trim() }
    }
    frames.push(f)
    if (performance.now() - t0 < ms) requestAnimationFrame(tick)
    else done(frames)
  }
  requestAnimationFrame(tick)
})

/** What skipped in a run of frames. */
function skips(frames) {
  const out = []
  const jump = (series, what) => {
    // a step much bigger than the steps either side of it (a glide never does that)
    for (let i = 2; i + 2 < series.length; i++) {
      const d = series.map((p, j) => (j ? Math.hypot(p[0] - series[j - 1][0], p[1] - series[j - 1][1]) : 0))
      const here = d[i], round = Math.max(d[i - 1], d[i + 1], 0.25)
      if (here > 5 && here > round * 4) { out.push(`${what} jumps ${here.toFixed(1)}px in a frame (${d[i - 1].toFixed(1)}, ${d[i + 1].toFixed(1)} round it)`); return }
    }
  }
  jump(frames.map(f => f.ax).filter(Boolean), "the axes")
  const us = frames.map(f => f.u).filter(Boolean)
  for (let i = 2; i + 2 < us.length; i++) {
    const d = Math.abs(us[i] - us[i - 1]), r = Math.max(Math.abs(us[i - 1] - us[i - 2]), Math.abs(us[i + 1] - us[i]), 0.05)
    if (d > 1.5 && d > r * 4) { out.push(`the grid's squares jump ${us[i - 1].toFixed(1)} → ${us[i].toFixed(1)}px`); break }
  }
  const keys = new Set(frames.flatMap(f => Object.keys(f.labs)))
  for (const k of keys) {
    if (k.endsWith("~")) continue
    // a label's place while it is clearly showing in two frames running
    const runs = []
    let cur = []
    frames.forEach(f => { const l = f.labs[k]; if (l && l.op > 0.3) cur.push([l.x, l.y]); else { if (cur.length) runs.push(cur); cur = [] } })
    if (cur.length) runs.push(cur)
    for (const r of runs) jump(r, `label ${k}`)
    // popping: clearly there, then gone (or the other way) in one frame, with nothing fading in its place
    for (let i = 1; i < frames.length; i++) {
      const a = frames[i - 1].labs[k], b = frames[i].labs[k]
      const ao = a ? a.op : 0, bo = b ? b.op : 0
      const ghost = frames[i].labs[`${k}~`]
      if (ao > 0.6 && bo < 0.05 && !(ghost && ghost.op > 0.3)) { out.push(`label ${k} "${a.t}" pops out`); break }
      if (ao < 0.05 && bo > 0.6 && i > 2) { out.push(`label ${k} "${b.t}" pops in`); break }
    }
  }
  return out
}

;(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
  const page = await browser.newPage()
  await page.setViewport({ width: W, height: H })
  await page.goto(`${HOST}/learn/${LESSON}?debug&beat=1`, { waitUntil: "load" })
  await page.waitForFunction(() => window.__beatApi && window.__beatScene && window.__beatScene.w > 0)
  const beats = await page.evaluate(() => window.__beatApi.beats.map(b => b.id))
  const from = +(process.env.FROM || 1), to = +(process.env.TO || beats.length)
  const bad = []
  let n = 0
  for (let i = from; i < to; i++) {
    // settle on beat i, then step to the next and watch
    // a beat that needs what was worked out before it (opened out of order) is skipped
    const go = k => page.evaluate(k2 => { try { window.__beatApi.go(k2); return true } catch (e) { return false } }, k)
    if (!(await go(i - 1))) continue
    await sleep(+(process.env.SETTLE || 2400))
    const rec = page.evaluate(record, 1700)
    if (!(await go(i))) { await rec; continue }
    const fr = await rec
    n++
    for (const s of skips(fr)) bad.push(`${i}→${i + 1} ${beats[i - 1]}→${beats[i]}: ${s}`)
    // a point to drag: drag it slowly and watch (labels round it glide, never hop)
    await sleep(1400)
    const want = await page.evaluate(() => { const G = window.__beatScene.graph; if (!G || !G.dragWant) return null; const id = Object.keys(G.dragWant)[0]; const p = G.pts.find(q => q.id === id); return p ? { id, from: [p.x, p.y], to: G.dragWant[id].split(",").map(Number) } : null })
    if (want) {
      const scr = []
      for (let j = 0; j <= 16; j++) { const p = await page.evaluate((x, y) => window.__beatApi.graphAt(window.__beatScene, x, y), want.from[0] + ((want.to[0] - want.from[0]) * j) / 16, want.from[1] + ((want.to[1] - want.from[1]) * j) / 16); if (p) scr.push(p) }
      if (scr.length > 2) {
        const rec2 = page.evaluate(record, 2600)
        await page.mouse.move(scr[0][0], scr[0][1]); await page.mouse.down()
        for (const p of scr.slice(1)) { await page.mouse.move(p[0], p[1], { steps: 4 }); await sleep(40) }
        await page.mouse.up()
        const fr2 = await rec2
        for (const s of skips(fr2)) bad.push(`${i + 1} ${beats[i]} (dragging ${want.id}): ${s}`)
      }
    }
    // a part of the figure to drag: slowly to where it fits
    const part = await page.evaluate(() => { const S = window.__beatScene; return S.onFigDrop && window.__beatApi.figDrag ? window.__beatApi.figDrag(S) : null })
    if (part) {
      const rec4 = page.evaluate(record, 3000)
      await page.mouse.move(part.from[0], part.from[1]); await page.mouse.down()
      for (let j = 1; j <= 16; j++) { await page.mouse.move(part.from[0] + ((part.to[0] - part.from[0]) * j) / 16, part.from[1] + ((part.to[1] - part.from[1]) * j) / 16, { steps: 4 }); await sleep(40) }
      await page.mouse.up()
      for (const s of skips(await rec4)) bad.push(`${i + 1} ${beats[i]} (dragging ${part.id}): ${s}`)
    }
    // the end of a tile to drag: slowly to where it is wanted
    const end = await page.evaluate(() => { const S = window.__beatScene; return S.onPull && window.__beatApi.pullTo ? window.__beatApi.pullTo(S) : null })
    if (end) {
      const rec5 = page.evaluate(record, 3000)
      await page.mouse.move(end.from[0], end.from[1]); await page.mouse.down()
      for (let j = 1; j <= 16; j++) { await page.mouse.move(end.from[0] + ((end.to[0] - end.from[0]) * j) / 16, end.from[1] + ((end.to[1] - end.from[1]) * j) / 16, { steps: 4 }); await sleep(40) }
      await page.mouse.up()
      for (const s of skips(await rec5)) bad.push(`${i + 1} ${beats[i]} (dragging the end of a tile): ${s}`)
    }
    // a machine to undo: tap the step it wants and watch
    for (let j = 0; j < 5; j++) {
      const box = await page.evaluate(() => { const S = window.__beatScene, F = S.fmach, id = F && F.tap && F.want && F.want[0]; return id ? { id, at: window.__beatApi.fmAt(S, id) } : null })
      if (!box || !box.at) break
      const rec3 = page.evaluate(record, 2600)
      await page.mouse.click(box.at[0], box.at[1])
      for (const s of skips(await rec3)) bad.push(`${i + 1} ${beats[i]} (undoing ${box.id}): ${s}`)
    }
  }
  console.log(`${n} steps between beats, ${bad.length} problems`)
  for (const b of bad.slice(0, 80)) console.log("  " + b)
  await close(browser)
  process.exit(0)
})().catch(e => { console.error(e); process.exit(1) })
