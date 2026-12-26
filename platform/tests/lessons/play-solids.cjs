// Scripted play-through of "Solids and nets", beat by beat: the cube turned
// and its faces, edges and vertices tapped (turning it to reach the hidden
// ones, and one tapped twice for the note), counts typed with a slip each,
// solids named (a wrong word first), and nets unfolded and folded by their
// handle. Then the questions done alone and the check. FROM=n starts at beat
// n; SLIPS=1 gets every one of those wrong first, so the ones like it come up too.
const { openLesson, sleep } = require("./old-lib.cjs")

;(async () => {
  const T = await openLesson("solids-and-nets", "play-solids")
  const { page, next, tap, path, expect, fail, TOUCH, tapSel } = T

  const api = (fn, ...args) => page.evaluate((fn, args) => window.__beatApi[fn](window.__beatScene, ...args), fn, args)
  const st = () => page.evaluate(() => {
    const s = window.__beatScene
    return { note: s.note && s.note.text, got: [...s.got], count: s.vals.count || 0, input: s.input && s.input.state, typed: s.input && s.input.typed, regions: (s.regions || []).map(r => r.id), segs: s.tapSegs || [], pts: s.tapPoints || [], lit: Object.keys(s.faceLit), edgeCol: Object.keys(s.edgeCol), glow: s.glowPts, t: s.net && s.net.t, w: s.w, h: s.h }
  })
  const idNow = () => page.evaluate(() => window.__beatApi.beats[window.__beatIdx ?? 0].id)
  const waitFor = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await sleep(100) } return false }
  const noted = async what => expect((await st()).note, "no note after " + what)
  const line = (a, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n])
  /** Turn the solid: a drag across the empty middle of the board. */
  const orbit = async (dx, dy = 0) => {
    const s = await st(), L = await api("layout"), cy = (L.solidCell.y0 + L.solidCell.y1) / 2
    const a = [s.w * 0.5 - dx / 2, cy - dy / 2], b = [s.w * 0.5 + dx / 2, cy + dy / 2]
    await path(line(a, b, 16))
    await sleep(500)
  }
  const type = async str => {
    if (TOUCH) {
      for (const ch of str) { await tapSel(`button[aria-label="${ch}"]`); await sleep(60) }
      await tapSel('button[aria-label="Check"]'); await sleep(700); return
    }
    for (const ch of str) { await page.keyboard.press(ch); await sleep(50) }
    await page.keyboard.press("Enter"); await sleep(700)
  }
  const right = async () => { await type((await st()).typed); await expect((await st()).input === "right", "count not taken") }
  const slip = async (str, re) => { await type(str); const s = await st(); await expect(s.input === "wrong", `"${str}" was taken`); if (re) await expect(re.test(s.note || ""), `no note like ${re} for ${str}: ${s.note}`) }
  const pickIdx = async k => {
    const ok = await waitFor(async () => (await page.$$("[class*=choices] button")).length > k, 5000)
    if (!ok) return fail("no choice " + k)
    const bs = await page.$$("[class*=choices] button")
    const r = await bs[k].boundingBox()
    await tap(r.x + r.width / 2, r.y + r.height / 2)
    await sleep(500)
  }
  const reason = async (wrong, rightK) => { await pickIdx(wrong); await noted("picking " + wrong); await sleep(500); await pickIdx(rightK) }

  /** How a student turns it to see every side: a quarter turn at a time, and once tipped to see underneath. */
  const TURNS = [[214, 0], [214, 0], [214, 0], [0, -110], [214, 0], [214, 0], [0, 220], [214, 0]]

  /** Tap every face, turning the cube to find the hidden ones; one face is tapped twice for its note. */
  const tapFaces = async id => {
    let twice = false
    for (let round = 0; round < 8 && (await idNow()) === id; round++) {
      const s = await st()
      if (process.env.VERBOSE) console.log("  round", round, "regions", s.regions.join(","), "lit", s.lit.join(","), "count", s.count)
      for (const r of s.regions) {
        if ((await idNow()) !== id) return
        if (s.lit.includes(r) && twice) continue
        const p = await api("regionAt", r)
        if (!p) continue
        await tap(...p); await sleep(350)
        if (s.lit.includes(r) && !twice) { twice = true; await noted("tapping a face twice") }
      }
      if ((await st()).got.includes("done")) return
      await orbit(...TURNS[round % TURNS.length])
    }
  }
  /** Tap every edge (or vertex), turning when one is hard to reach. */
  const tapAll = async (id, kind) => {
    for (let round = 0; round < 6 && (await idNow()) === id; round++) {
      const s = await st(), keys = kind === "edges" ? s.segs.filter(k => !s.edgeCol.includes(k)) : s.pts.filter(n => !s.glow.includes(n))
      for (const k of keys) {
        if ((await idNow()) !== id) return
        const p = kind === "edges" ? await api("segMid", ...k.split("-")) : await api("ptS", k)
        await tap(...p); await sleep(300)
      }
      if ((await st()).got.includes("done")) return
      await orbit(...TURNS[round % TURNS.length])
    }
  }
  /** Drag a net's fold handle up (fold) or down (unfold) along its axis on the screen. */
  const fold = async up => {
    await sleep(500)
    const id0 = await idNow()
    const h = await api("handleAt", "fold"), ax = await api("handleAxis", "fold")
    if (!h || !ax) return fail("no fold handle")
    const k = up ? 3.2 : -3.2
    await path(line(h, [h[0] + ax[0] * k, h[1] + ax[1] * k], 24))
    await sleep(600)
    await expect((await st()).got.includes("done") || (await idNow()) !== id0, "the net did not click")
  }

  /** The questions done alone: a slip first where there is to be one, then the right answer. */
  const PICKS = { k2: [0, 2], k2b: [1, 0], k3: [0, 2], k3b: [0, 1] }
  const TYPED = { k1: ["12", /run along/], k1b: ["10", /run along/], k5: ["14", /join/], k5b: ["10", /join/] }
  const CELLS = { a2c: ["c1_1", "c2_1"], k4: ["c2_1", "c1_1"], k4b: ["c3_1", "c4_1"] }
  const NETS = { a1: ["F", "A", "C", "E"], a1b: ["D", "B", "C"] }
  const slipAll = !!process.env.SLIPS, first = new Set(["a1", "k1", "k3", "k4"]), seen = []
  /** Tap the middle of a face of the net on the board. */
  const face = async id => { const p = await page.evaluate(id => { const s = window.__beatScene, f = s.net.def.faces.find(f => f.id === id).flat; return window.__beatApi.projAt(s, [f.reduce((t, q) => t + q[0], 0) / f.length, f.reduce((t, q) => t + q[1], 0) / f.length, 0]) }, id); await tap(...p); await sleep(450) }
  const drawing = async l => face(await page.evaluate(l => window.__beatScene.net.def.faces.find(f => f.id.startsWith(l + ":")).id, l))
  for await (const id of T.walk()) {
    if (/^(a\d|k)/.test(id)) seen.push(id)
    const slipNow = slipAll || first.has(id)
    if (PICKS[id]) { const [no, yes] = PICKS[id]; await sleep(300); if (slipNow) await reason(no, yes); else await pickIdx(yes); continue }
    if (TYPED[id]) { if (slipNow) await slip(...TYPED[id]); await right(); continue }
    if (CELLS[id]) { const [no, yes] = CELLS[id]; if (slipNow) { await face(no); await noted("tapping " + no) } await face(yes); continue }
    if (NETS[id]) { const [no, ...yes] = NETS[id]; if (slipNow) { await drawing(no); await noted("tapping " + no) } for (const l of yes) await drawing(l); continue }
    if (id === "a2-a") { if (slipAll) { await tap(...await api("ptS", "K")); await sleep(400); await noted("tapping K") } for (const n of ["G", "E"]) { await tap(...await api("ptS", n)); await sleep(400) } continue }
    if (id === "a2-b") { if (slipAll) { await tap(...await api("segMid", "J", "K")); await sleep(400); await noted("tapping JK") } await tap(...await api("segMid", "A", "B")); continue }
    if (["cube", "cuboid", "prism", "pyr", "cyl", "cone", "hemi", "frustum"].includes(id)) { await orbit(320); await orbit(-200); await next(); continue }
    if (id === "faces-tap") { await tapFaces(id); continue }
    if (id === "edges-tap") { await tapAll(id, "edges"); continue }
    if (id === "verts-tap") {
      // a vertex tapped twice gets a note
      const n = (await st()).pts[0], p = await api("ptS", n)
      await tap(...p); await sleep(300); await tap(...p); await sleep(300)
      await noted("tapping a vertex twice")
      await tapAll(id, "vertices"); continue
    }
    if (id === "cuboid-v") { await slip("4", /bottom/); await right(); continue }
    if (id === "prism-f") { await slip("6", /ends/); await right(); continue }
    if (id === "prism-e") { await slip("6", /along/); await right(); continue }
    if (id === "prism-v") { await slip("3", /other end/); await right(); continue }
    if (id === "pyr-f") { await slip("4", /square/); await right(); continue }
    if (id === "pyr-e") { await slip("4", /top/); await right(); continue }
    if (id === "pyr-v") { await slip("4", /top/); await right(); continue }
    if (id === "w19-v") { await slip("8", /corners/); await right(); continue }
    if (id === "quiz-cone") { await reason(0, 2); continue }
    if (id === "quiz-frustum") { await reason(1, 0); continue }
    if (id === "w21-1n") { await reason(0, 1); continue }
    if (id === "w21-2n") { await reason(1, 0); continue }
    if (id === "w21-3n") { await reason(0, 1); continue }
    if (id === "unfold") { await fold(false); continue }
    if (["fold", "w21-1", "w21-2", "w21-3", "w19-fold"].includes(id)) { await fold(true); continue }
    if (id === "end") {
      const got = seen.filter(x => /^(a1b|a2c|k\db)$/.test(x)), like = slipAll ? ["a1b", "a2c", "k1b", "k2b", "k3b", "k4b", "k5b"] : ["a1b", "k1b", "k3b", "k4b"]
      await expect(got.join() === like.join(), `the ones like a slip: ${got.join()} came up, not ${like.join()}`)
      await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break
    }
    // a watching beat
    await next()
  }
  await T.finish()
})()
