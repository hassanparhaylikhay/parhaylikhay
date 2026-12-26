// Scripted play-through of "Drawing nets", beat by beat: a cube's net made
// by tapping squares (one that clashes first: it folds, turns pink and opens
// out; a face is taken off and another added), a net drawn to size on the
// 1 cm grid (a different net from the cross), a cuboid's top and bottom drawn
// by pulling corner to corner, and the cuboid's face areas and total typed,
// with a slip each. Then the questions done alone (faces of the wrong size,
// that join nothing, and that land on another first) and the check. FROM=n
// starts at beat n; SLIPS=1 gets every one of those wrong first, so the ones
// like it come up too.
const { openLesson, sleep } = require("./old-lib.cjs")

;(async () => {
  const T = await openLesson("drawing-nets", "play-nets")
  const { page, next, tap, path, expect, TOUCH, tapSel } = T

  const api = (fn, ...args) => page.evaluate((fn, args) => window.__beatApi[fn](window.__beatScene, ...args), fn, args)
  const st = () => page.evaluate(() => {
    const s = window.__beatScene
    return { note: s.note && s.note.text, got: [...s.got], input: s.input && s.input.state, typed: s.input && s.input.typed, net: window.__beatApi.netNow(s) }
  })
  const idNow = () => page.evaluate(() => window.__beatApi.beats[window.__beatIdx ?? 0].id)
  const type = async str => {
    if (TOUCH) {
      for (const ch of str) { await tapSel(`button[aria-label="${{ "*": "×", "/": "÷" }[ch] ?? ch}"]`); await sleep(60) }
      await tapSel('button[aria-label="Check"]'); await sleep(700); return
    }
    for (const ch of str) { await page.keyboard.press(ch); await sleep(50) }
    await page.keyboard.press("Enter"); await sleep(700)
  }
  const right = async str => { await type(str ?? (await st()).typed); await expect((await st()).input === "right", `"${str}" not taken`) }
  const noted = async (what, re) => { const n = (await st()).note; await expect(re.test(n || ""), `no note like ${re} after ${what}: ${n}`) }
  const slip = async (str, re) => { await type(str); await expect((await st()).input === "wrong", `"${str}" was taken`); if (re) await noted(str, re) }
  /** Tap a square of the floor's grid (cells of k cm). */
  const cell = async (i, j, k) => { await tap(...(await api("cellAt", i, j, k))); await sleep(450) }
  const faces = async () => ((await st()).net || { faces: [] }).faces.length
  const doneOrOn = async (id, what) => expect((await st()).got.includes("done") || (await idNow()) !== id, `${id}: ${what}`)
  const corner = (x, y) => api("projAt", [x, y, 0])
  /** Draw a face on the squared paper: from its bottom left corner to its top right one. */
  const pull = async (x, y, w, h) => {
    const a = await corner(x, y), b = await corner(x + w, y + h)
    await path(Array.from({ length: 15 }, (_, i) => [a[0] + (b[0] - a[0]) * i / 14, a[1] + (b[1] - a[1]) * i / 14]))
    await sleep(450)
  }
  /** The same with two taps, one on each corner. */
  const tapTwo = async (x, y, w, h) => { await tap(...(await corner(x, y))); await sleep(450); await tap(...(await corner(x + w, y + h))); await sleep(450) }

  const TYPED = { "a3-area": ["48", /two triangles/], a3b: ["72", /two triangles/], k2: ["9", /times itself/], k2b: ["16", /times itself/], k4: ["27", /square base/], k4b: ["80", /half of its base/], k5: ["20", /half of/], k5b: ["6", /by the length/] }
  const DRAWN = {
    a1b: { no: [6, 7, 3, 3, /no face that is/], yes: [[8, 4, 4, 3], [2, 7, 4, 2], [2, 2, 4, 2]] },
    "a2-net": { no: [4, 9, 4, 5, /How tall is the box/], yes: [[4, 9, 4, 3], [4, 2, 4, 3], [1, 5, 3, 4], [8, 5, 3, 4], [11, 5, 4, 4]] },
    a2b: { no: [4, 7, 3, 3, null], yes: [[4, 7, 3, 2], [4, 2, 3, 2], [2, 4, 2, 3], [7, 4, 2, 3], [9, 4, 3, 3]] },
    k3: { no: [8, 4, 2, 3, /both faces/i], yes: [[8, 4, 4, 3]], taps: true },
    k3b: { no: [3, 2, 3, 2, /just like it/], yes: [[3, 3, 3, 1]] },
  }
  const slipAll = !!process.env.SLIPS, first = new Set(["a2-net", "k2", "k3"]), seen = []

  for await (const id of T.walk()) {
    if (/^(a\d|k)/.test(id)) seen.push(id)
    const slipNow = slipAll || first.has(id)
    if (TYPED[id]) { if (slipNow) await slip(...TYPED[id]); await right(); continue }
    if (DRAWN[id]) {
      const { no, yes, taps } = DRAWN[id]
      if (slipNow && no[4]) { await pull(...no.slice(0, 4)); await noted("the wrong face", no[4]) }
      if (slipNow && !no[4]) {
        // a square face where a side goes: it is a size the box has, but the box can't close
        await pull(...no.slice(0, 4)); await expect((await faces()) === 2, "a square face was not taken")
        const m = await corner(5.5, 8.5); await tap(...m); await sleep(500)
        await expect((await faces()) === 1, "a tap in the middle did not take the face off")
      }
      for (const f of yes) await (taps ? tapTwo : pull)(...f)
      await sleep(4400)
      await doneOrOn(id, `not folded (${await faces()} faces, ${(await st()).note})`); continue
    }
    if (id === "box-draw") {
      await noted("the first dashed face", /dashed face/)
      await pull(4, 8, 2, 3)
      await noted("the top", /bottom/)
      await pull(4, 1, 2, 3); await sleep(4400); await doneOrOn(id, "not folded"); continue
    }
    if (id === "a1-net") {
      if (slipNow || !slipAll) {
        // a face that only part of a side touches, one on top of another, then two that land in the same place
        await pull(8, 4, 2, 3); await noted("half a side", /whole side/)
        await pull(5, 5, 2, 3); await noted("on a face", /already/)
        for (const f of [[8, 4, 2, 4], [3, 8, 2, 3], [0, 8, 3, 2]]) await pull(...f)
        await sleep(4600)
        await noted("two in one place", /same place/)
        await expect(Object.values((await st()).net.cols).includes("#ff4670"), "no pink faces")
        await sleep(4000)
        await tap(...(await corner(1.5, 9))); await sleep(500)
        await expect((await faces()) === 5, `the face did not come off (${await faces()})`)
      }
      // then one that joins but does not fit: the end lies along the side of the other end
      await pull(3, 1, 2, 3)
      await sleep(4400); await doneOrOn(id, `not folded: ${(await st()).note}`); continue
    }
    if (id === "k1" || id === "k1b") {
      if (slipNow) {
        await cell(...(id === "k1" ? [2, 2] : [0, 1]), 1); await sleep(5200); await noted("a square that clashes", /same place/); await sleep(3800)
        await cell(...(id === "k1" ? [1, 1] : [1, 1]), 1); await noted("a square of the question", /part of the question/)
        await cell(...(id === "k1" ? [2, 2] : [0, 1]), 1); await expect((await faces()) === 5, "the square did not come off")
      }
      await cell(...(id === "k1" ? [1, 0] : [3, 2]), 1); await sleep(4800); await doneOrOn(id, "not a cube"); continue
    }
    if (id === "make") {
      // two flaps side by side on one side of the row: a square of four, which can't fold into a cube
      for (const [i, j] of [[0, 1], [2, 1], [3, 1], [1, 2], [2, 2]]) await cell(i, j, 2)
      await expect((await faces()) === 6, `six faces (${await faces()})`)
      await sleep(4800)
      await noted("a clash", /same place/)
      await expect(Object.values((await st()).net.cols).includes("#ff4670"), "no pink faces")
      await sleep(3800)
      // a face that would split the net: a note; then one at an end comes off and another goes on
      await cell(1, 1, 2)
      await noted("splitting the net", /split/)
      await cell(2, 2, 2)
      await expect((await faces()) === 5, "the face did not come off")
      await cell(1, 0, 2)
      await sleep(4800); await doneOrOn(id, "the cross did not fold into a cube"); continue
    }
    if (id === "s25-side") { await slip("9", /area/); await right("3"); continue }
    if (id === "s25-draw") {
      // the staircase net, not the cross
      for (const [i, j] of [[1, 0], [0, 0], [2, 1], [2, 2], [3, 2]]) await cell(i, j, 3)
      await sleep(4800); await doneOrOn(id, "the staircase did not fold into a cube"); continue
    }
    if (id === "box-top") {
      const bs = await page.$$("[class*=choices] button"), at = async k => { const r = await bs[k].boundingBox(); await tap(r.x + r.width / 2, r.y + r.height / 2); await sleep(600) }
      await at(1); await noted("the wrong size", /blue face/); await at(0); continue
    }
    if (id === "w25-blue") { await slip("7.7", null); await right("14.1"); continue }
    if (id === "w25-yellow") { await right("24.44"); continue }
    if (id === "w25-pink") { await right("15.6"); continue }
    if (id === "w25-total") { await slip("54.14", /two of each/); await right("108"); continue }
    if (id === "end") {
      const got = seen.filter(x => /^(a|k)\db$/.test(x)), like = slipAll ? ["a1b", "a2b", "a3b", "k1b", "k2b", "k3b", "k4b", "k5b"] : ["a1b", "a2b", "k2b", "k3b"]
      await expect(got.join() === like.join(), `the ones like a slip: ${got.join()} came up, not ${like.join()}`)
      await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break
    }
    // a watching beat
    await next()
  }
  await T.finish()
})()
