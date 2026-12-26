// Scripted play-through of "Line and rotational symmetry", beat by beat: the
// house folded, a line turned to each line of symmetry (and to a diagonal
// that is not one), shapes turned round their middles to each fit, squares
// shaded on grids (a shaded one and a wrong one first), and counts typed
// with a slip each. Then the questions done alone (letters tapped, a square
// shaded, corners dragged) and the check. FROM=n starts at beat n; SLIPS=1
// gets every one of those wrong first, so the ones like it come up too.
const { openLesson, sleep } = require("./old-lib.cjs")

;(async () => {
  const T = await openLesson("symmetry", "play-sym")
  const { page, next, tap, tapSel, path, expect, fail } = T

  const api = (fn, ...args) => page.evaluate((fn, args) => window.__beatApi[fn](window.__beatScene, ...args), fn, args)
  const st = () => page.evaluate(() => {
    const s = window.__beatScene
    return { note: s.note && s.note.text, tone: s.note && s.note.tone, got: [...s.got], pts: Object.fromEntries(Object.entries(s.pts).map(([k, v]) => [k, v.p])), input: s.input && s.input.state, typed: s.input && s.input.typed, mem: s.mem }
  })
  const idNow = () => page.evaluate(() => window.__beatApi.beats[window.__beatIdx ?? 0].id)
  const noted = async (what, re) => { const n = (await st()).note; await expect(n && (!re || re.test(n)), `no note ${re ? `like ${re} ` : ""}after ${what}: ${n}`) }
  const line = (a, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n])
  const scr = w => api("projAt", w)

  /** Drag a point to a world place, in a straight line. */
  const dragTo = async (pt, w) => { await sleep(300); await path(line(await api("ptS", pt), await scr(w))); await sleep(450) }
  /** Turn a line's end round its pivot to an angle (degrees, world), the short way. */
  const turnTo = async (grab, pivot, deg) => {
    await sleep(400)
    const s = await st(), c = s.pts[pivot], g = s.pts[grab]
    const r = Math.hypot(g[0] - c[0], g[1] - c[1]), a0 = Math.atan2(g[1] - c[1], g[0] - c[0]) * 180 / Math.PI
    const d = ((deg - a0) % 360 + 540) % 360 - 180, pts = []
    for (let i = 0; i <= 24; i++) { const a = (a0 + d * i / 24) * Math.PI / 180; pts.push(await scr([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)])) }
    await path(pts)
    await sleep(450)
  }
  const tapId = async id => { const p = await api("tapAt", id); if (!p) return fail("no tap target " + id); await tap(...p); await sleep(400) }
  const type = async str => {
    if (T.TOUCH) {
      for (const ch of str) { await tapSel(`button[aria-label="${ch}"]`); await sleep(60) }
      await tapSel('button[aria-label="Check"]'); await sleep(700); return
    }
    for (const ch of str) { await page.keyboard.press(ch); await sleep(50) }
    await page.keyboard.press("Enter"); await sleep(700)
  }
  const right = async () => { await type((await st()).typed); await expect((await st()).input === "right", "answer not taken") }
  const slip = async (str, re) => { await type(str); const s = await st(); await expect(s.input === "wrong", `"${str}" was taken`); if (re) await expect(re.test(s.note || ""), `no note like ${re} for ${str}: ${s.note}`) }
  /** Turn the line to an angle and hold it there while the copy folds. */
  const lineTo = async deg => { await turnTo("Lb", "C", deg); await sleep(1300) }
  /** Turn a shape round its middle by its first corner, to its start angle plus `by`. */
  const shapeBy = async by => {
    const s = await st(), c = s.pts.C, g = s.pts.f0_0
    const now = Math.atan2(g[1] - c[1], g[0] - c[0]) * 180 / Math.PI
    await turnTo("f0_0", "C", now + by)
    await sleep(500)
  }

  // the questions done alone: typed ones, letters (a wrong one, then the right ones), squares, shapes and corners
  const TYPED = { k1: ["8", /regular/], k1b: ["2", /diagonals/], k2: ["2", /before that/], k2b: ["1", /next one/] }
  const WORDS = { "a1-l": ["3N", /turned/], "a1-r": ["1R", /half way/i], "a1b-l": ["2N", /turned/], "a1b-r": ["1A", /upside down/], k5: ["0P", /middle/], k5b: ["5S", /turned/] }
  const LETTERS = { "a1-l": [2, 4], "a1-r": [3], "a1b-l": [0, 1, 4], "a1b-r": [0, 2], k5: [2, 4, 5], k5b: [1, 2, 3, 4] }
  const SHADE = { a2: ["4_4", "3_0"], a2b: ["3_0", "2_1"], k3: ["0_2", "2_0"], k3b: ["3_1", "2_1"] }
  const SHAPES = { k4: ["rect", "para", /two ways/], k4b: ["sq", "iso", /four ways/] }
  const slipAll = !!process.env.SLIPS, first = new Set(["a2", "k1", "k4"]), seen = []

  for await (const id of T.walk()) {
    if (/^(a\d|k)/.test(id)) seen.push(id)
    const slipNow = slipAll || first.has(id)
    if (TYPED[id]) { if (slipNow) await slip(...TYPED[id]); await right(); continue }
    if (WORDS[id]) {
      if (slipNow) {
        const [no, re] = WORDS[id]
        await tapId(no[0]); await noted("tapping " + no[1], re)
        // (tapped again, a letter tries the other fold)
        if (id === "k5") { await sleep(500); await tapId(no[0]); await noted("tapping it again", /across/) }
        await sleep(600)
      }
      const ks = LETTERS[id]
      for (const [i, k] of ks.entries()) { await tapId(String(k)); if (i < ks.length - 1) { await noted("a right letter", /another/); await sleep(500) } }
      await expect((await st()).got.includes("done") || (await idNow()) !== id, `${id}: not done`)
      continue
    }
    if (SHADE[id]) {
      const [no, yes] = SHADE[id]
      if (slipNow) { await tapId(no); await noted("a wrong square", /take it off/); await sleep(400); await tapId(no); await sleep(300) }
      await tapId(yes); await expect((await st()).got.includes("done") || (await idNow()) !== id, `${id}: not done`); continue
    }
    if (SHAPES[id]) { const [no, yes, re] = SHAPES[id]; if (slipNow) { await tapId(no); await noted("tapping " + no, re); await sleep(500) } await tapId(yes); continue }
    // a parallelogram on the way (told what it has), then a kite; the one like it a rectangle
    if (id === "a3-q") {
      // (as if the dashed one had been waited for)
      if (slipAll) await page.evaluate(() => window.__beatScene.got.add("slipped"))
      for (const [pt, w] of [["Q2", [2, -2]], ["Q3", [3, 2]], ["Q4", [-2, 2]]]) await dragTo(pt, w)
      await noted("a parallelogram", /no lines of symmetry and order \$2\$/)
      for (const [pt, w] of [["Q1", [0, -3]], ["Q2", [2, 1]], ["Q3", [0, 3]], ["Q4", [-2, 1]]]) if (!(await st()).got.includes("done")) await dragTo(pt, w)
      await expect((await st()).got.includes("done") || (await idNow()) !== id, "a3-q: not made"); continue
    }
    if (id === "a3b") {
      for (const [pt, w] of [["Q1", [-3, -2]], ["Q2", [3, -2]], ["Q3", [3, 2]], ["Q4", [-3, 2]]]) if (!(await st()).got.includes("done")) await dragTo(pt, w)
      await expect((await st()).got.includes("done") || (await idNow()) !== id, "a3b: not made"); continue
    }
    if (id === "fold") { await dragTo("Fg", [1.5, -0.35]); continue }
    if (id === "rect-1") { await lineTo(90); continue }
    if (id === "rect-2") { await lineTo((await st()).mem.rect === 0 ? 90 : 0); continue }
    if (id === "rect-diag") { await lineTo(Math.atan2(2.4, 4) * 180 / Math.PI); continue }
    if (id === "square-all") { for (const d of [0, 45, 90, 135]) await lineTo(d); continue }
    if (id === "para") { await lineTo(70); await lineTo(150); await next(); continue }
    if (id === "w19-line") { await lineTo(27); continue }
    if (id === "tri-lines") { await slip("1", /corner/); await right(); continue }
    if (id === "hex-lines") { await slip("3", /middles/); await right(); continue }
    if (id === "hex-order") { await slip("3", /more often/); await right(); continue }
    if (id === "s22a") { await slip("2", /little ends/); await right(); continue }
    if (id === "s22b") { await slip("6", /cross/); await right(); continue }
    if (id === "s21h-l") { await slip("6", /shading/); await right(); continue }
    if (id === "s21h-o") { await slip("6", /shading/); await right(); continue }
    if (id === "s21s-l") { await slip("1", /diagonal/); await right(); continue }
    if (id === "s21s-o") { await slip("1", /half way/); await right(); continue }
    if (id === "s25b") {
      await tapId("0_0"); await noted("tapping a shaded square", /already/)
      await sleep(400); await tapId("1_0"); await noted("a wrong square", /No fold matches/)
      await sleep(400); await tapId("1_0"); await sleep(300); await tapId("0_3"); continue
    }
    if (id === "w21") { await tapId("2_0"); continue }
    if (id === "s25a") { await tapId("0_2"); await noted("a wrong square", /half way/); await sleep(400); await tapId("0_2"); await sleep(300); await tapId("2_0"); continue }
    if (id === "rect-turn") { await shapeBy(180); await next(); continue }
    if (id === "tri-turn") { await shapeBy(120); await shapeBy(120); continue }
    if (id === "square-turn") { await shapeBy(90); await shapeBy(90); await shapeBy(90); continue }
    if (id === "end") {
      const got = seen.filter(x => /^(a|k)\db/.test(x)), like = slipAll ? ["a1b-l", "a1b-r", "a2b", "a3b", "k1b", "k2b", "k3b", "k4b", "k5b"] : ["a2b", "k1b", "k4b"]
      await expect(got.join() === like.join(), `the ones like a slip: ${got.join()} came up, not ${like.join()}`)
      await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break
    }
    // a watching beat
    await next()
  }
  await T.finish()
})()
