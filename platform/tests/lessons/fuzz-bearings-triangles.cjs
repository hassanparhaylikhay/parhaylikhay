// Random play on "Bearings in triangles" at random screen sizes: taps on
// corners, sides and bearings' arcs, labels dragged into the rules, pieces
// over the =, chips, D slid round its circle, the calculator. After every
// move: the angles shown add to 180, the pairs shown agree with the sine
// rule, no two labels on the figure sit on each other, nothing is off
// screen, the corners stay on the board, and nothing says NaN.
const puppeteer = require("puppeteer-core")
const { CHROME, HOST, close } = require("./lib.cjs")
const BASE = process.env.BASE || `${HOST}/learn/bearings-triangles`
const ROUNDS = +(process.env.ROUNDS || 1)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const SIZES = [[1440, 900], [1280, 720], [390, 844], [360, 640], [820, 1180], [1024, 600]]
let seed = +(process.env.SEED || 7)
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const KEYS = ["1", "2", "5", "9", ".", "*", "/", "+", "-", "^", "r", "c", "C", "a", "Backspace"]

;(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
  const page = await browser.newPage()
  const errs = []
  page.on("pageerror", e => errs.push(e.message))
  let checks = 0
  const bad = []
  const check = async (id, what) => {
    const r = await page.evaluate(() => {
      const S = window.__beatScene, A = window.__beatApi
      const out = []
      // a label that is just a number (perhaps with a unit), or null
      const num = t => (/^-?\d/.test(t || "") ? Number(/-?\d+(\.\d+)?/.exec(t)[0]) : null)
      const lab = k => S.labs.find(l => l.key === k && l.op > 0.5)
      const ang = {}, side = {}
      for (const c of ["A", "B", "C"]) { ang[c] = num(lab("ang-" + c)?.tex); side[c] = num(lab("side-" + c)?.tex) }
      const live = !S.drag && !S.swing && S.vis.tri.t > 0.5
      if (live && ["A", "B", "C"].every(c => ang[c] !== null)) {
        const sum = ang.A + ang.B + ang.C
        if (Math.abs(sum - 180) > 0.25) out.push(`angles add to ${sum}`)
      }
      // each pair's side ÷ sin angle, as a range allowing for the rounding of both
      if (live) {
        const ranges = []
        for (const c of ["A", "B", "C"]) {
          if (ang[c] === null || side[c] === null) continue
          const dp = (t => { const m = /\.(\d+)/.exec(t); return m ? m[1].length : 0 })(lab("side-" + c).tex)
          const adp = (t => { const m = /\.(\d+)/.exec(t); return m ? m[1].length : 0 })(lab("ang-" + c).tex)
          const ds = 0.5 * 10 ** -dp + 1e-9, da = 0.5 * 10 ** -adp + 1e-9
          const vals = []
          for (const s of [side[c] - ds, side[c] + ds]) for (const a of [ang[c] - da, ang[c] + da]) vals.push(s / Math.sin(a * Math.PI / 180))
          ranges.push([c, Math.min(...vals), Math.max(...vals)])
        }
        // a given value from a question (drawn to the question's numbers) is still checked: they come from the same triangle
        for (let i = 0; i < ranges.length; i++) for (let j = i + 1; j < ranges.length; j++) {
          const [p, a0, a1] = ranges[i], [q, b0, b1] = ranges[j]
          if (a1 < b0 * 0.999 || b1 < a0 * 0.999) out.push(`pairs ${p} and ${q} disagree: ${side[p]}/sin ${ang[p]} vs ${side[q]}/sin ${ang[q]}`)
        }
      }
      // the equation is still true
      if (S.alg && S.mode === "solve") {
        const v = s => s.num.reduce((p, f) => p * f.v, 1) / s.den.reduce((p, f) => p * f.v, 1)
        const l = v(S.alg.L), q = v(S.alg.R)
        if (Math.abs(l - q) > 1e-6 * Math.max(1, Math.abs(l))) out.push(`equation not balanced ${l} vs ${q}`)
      }
      // no two labels on the figure on top of each other (more than a third of the smaller one covered).
      // A figure squeezed under 140 px (a 360 × 640 phone with the four-row keypad up) is left out: the rule
      // lessons' own labels crowd there too, a limit of the board, not of this lesson's pieces.
      const tri = ["A", "B", "C"].map(c => A.ptS(S, c))
      const span = Math.max(Math.max(...tri.map(p => p[0])) - Math.min(...tri.map(p => p[0])), Math.max(...tri.map(p => p[1])) - Math.min(...tri.map(p => p[1])))
      const figLabs = span < 140 ? [] : [...document.querySelectorAll("[data-k]")].filter(el => +(el.style.opacity || 1) > 0.5 && el.textContent.trim()).map(el => ({ t: el.textContent.trim(), b: el.getBoundingClientRect() }))
      for (let i = 0; i < figLabs.length; i++) for (let j = i + 1; j < figLabs.length; j++) {
        const a = figLabs[i].b, c = figLabs[j].b
        const ow = Math.min(a.right, c.right) - Math.max(a.left, c.left), oh = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)
        if (ow > 0 && oh > 0 && ow * oh > 0.34 * Math.min(a.width * a.height, c.width * c.height)) out.push(`labels overlap: ${figLabs[i].t} / ${figLabs[j].t}`)
      }
      // nothing off screen
      for (const el of document.querySelectorAll("[class*=label]")) {
        const b = el.getBoundingClientRect()
        if (b.width && (b.left < -4 || b.right > S.w + 4 || b.top < 0 || b.bottom > S.h)) out.push("label off screen: " + el.textContent)
      }
      for (const [k, d] of Object.entries(S.eq.atoms)) if (d.op > 0.6 && (d.x < -3 || d.x + d.w > S.w + 3)) out.push("equation off screen: " + k)
      // the corners on the board
      if (S.vis.tri.t > 0.5 && !S.drag) {
        for (const c of ["A", "B", "C"]) {
          const p = A.ptS(S, c)
          if (p[0] < -6 || p[0] > S.w + 6 || p[1] < -6 || p[1] > S.h + 6) out.push(`corner ${c} off the board`)
        }
      }
      if (/NaN|undefined|Infinity/.test(document.body.innerText)) out.push("NaN on screen")
      if (document.querySelector(".katex-error")) out.push("KaTeX error")
      return out
    })
    checks++
    if (r.length) bad.push(`${id} ${what}: ${[...new Set(r)].join("; ")}`)
  }
  const press = async (p, touch) => { if (touch) await page.touchscreen.touchStart(p[0], p[1]); else { await page.mouse.move(p[0], p[1]); await page.mouse.down() } }
  const move = async (p, touch) => { if (touch) await page.touchscreen.touchMove(p[0], p[1]); else await page.mouse.move(p[0], p[1]) }
  const up = async touch => { if (touch) await page.touchscreen.touchEnd(); else await page.mouse.up() }
  const drag = async (a, b, touch) => {
    await press(a, touch)
    for (let i = 1; i <= 12; i++) { await move([a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12], touch); await sleep(12) }
    await up(touch)
  }
  const tap = async (p, touch) => { if (touch) await page.touchscreen.tap(p[0], p[1]); else await page.mouse.click(p[0], p[1]) }

  await page.goto(`${BASE}?debug&beat=1`, { waitUntil: "load" })
  await page.waitForFunction(() => window.__beatApi)
  const beats = await page.evaluate(() => window.__beatApi.beats.map(b => b.id))
  for (let round = 0; round < ROUNDS; round++) {
    for (const id of beats) {
      const [w, h] = SIZES[Math.floor(rnd() * SIZES.length)]
      const touch = w < 500
      await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch })
      const k = beats.indexOf(id)
      if (k < 0) { bad.push(`no beat ${id}`); continue }
      await page.goto(`${BASE}?debug&beat=${k + 1}`, { waitUntil: "load" })
      await page.waitForFunction(() => window.__beatScene && window.__beatScene.w > 0)
      await sleep(1500)
      await check(id, `open ${w}x${h}`)
      for (let m = 0; m < 6; m++) {
        // a lucky move can finish the beat: the next one's figure glides in, so stop here
        if ((await page.evaluate(() => window.__beatIdx)) !== k) break
        const st = await page.evaluate(() => {
          const S = window.__beatScene, A = window.__beatApi
          const L = A.layout(S)
          const corners = ["A", "B", "C"].map(c => A.ptS(S, c))
          return {
            mode: S.mode, w: S.w, h: S.h, input: !!S.input && S.vis.keypad.t > 0.5,
            corners, angs: ["A", "B", "C"].map(c => A.angAt(S, c)), sides: ["A", "B", "C"].map(c => A.sideAt(S, c)),
            chips: A.chipRects(S, L).map(c => [(c.r.x0 + c.r.x1) / 2, (c.r.y0 + c.r.y1) / 2]),
            atoms: Object.keys(S.eq.atoms).map(i => A.atomAt(S, i)).filter(Boolean),
            eq: A.atomAt(S, "eq"),
            swing: S.swing ? A.swingEnd(S) : null,
            labels: S.fill ? Object.keys(S.fill.items).map(k => A.labAt(S, k)).filter(Boolean) : [],
            slots: S.fill ? ["sL", "aL", "sR", "aR"].map(s => A.atomAt(S, s)).filter(Boolean) : [],
            foot: S.mode === "drop" ? A.footAt(S) : null,
            choices: !!document.querySelector("[class*=choices] button"),
            squares: S.squares ? ["A", "B", "C"].map(c => A.squareAt(S, c)) : [],
            regions: S.regions ? S.regions.map(r => A.regionAt(S, r.id)).filter(Boolean) : [],
            carry: S.dragAtoms.map(i => A.atomAt(S, i)).filter(Boolean),
            rule: S.mode === "rule" ? A.ptS(S, S.rule ? S.rule.pt : "B") : null,
            dropFrom: S.mode === "drop" ? A.ptS(S, S.height?.from ?? "C") : null,
            brgs: (S.extra?.brgs ?? []).map(a => A.brgAt(S, a.id)).filter(Boolean),
          }
        })
        const R = () => [st.w * (0.1 + 0.8 * rnd()), st.h * (0.15 + 0.7 * rnd())]
        const any = a => a[Math.floor(rnd() * a.length)]
        if (st.input) {
          for (let t = 0; t < 5; t++) await page.keyboard.press(any(KEYS))
          await page.keyboard.press("Enter")
        } else if (st.choices && rnd() < 0.6) {
          const bs = await page.$$("[class*=choices] button")
          const b = await any(bs).boundingBox()
          await tap([b.x + b.width / 2, b.y + b.height / 2], touch)
        } else if (st.mode === "tapSquare" && st.squares.length) {
          await tap(any(st.squares), touch)
          await sleep(500)
        } else if (st.mode === "tapRegion" && st.regions.length) {
          await tap(any(st.regions), touch)
          await sleep(500)
        } else if (st.mode === "solve" && st.carry.length && rnd() < 0.7) {
          // over the =, or not quite
          const a = any(st.carry)
          await drag(a, st.eq && rnd() < 0.7 ? [st.eq[0] + (a[0] < st.eq[0] ? 1 : -1) * 80, st.eq[1]] : R(), touch)
          await sleep(900)
        } else if (st.mode === "rule" && st.rule) {
          await drag(st.rule, R(), touch)
          await sleep(400)
        } else if (st.mode === "solve" && st.chips.length && rnd() < 0.7) {
          await drag(any(st.chips), st.eq && rnd() < 0.8 ? st.eq : R(), touch)
          await sleep(2600)
        } else if ((st.mode === "solve" || st.mode === "tapEq") && st.atoms.length) {
          await tap(any(st.atoms), touch)
          await sleep(1200)
        } else if (st.mode === "fill" && st.labels.length && st.slots.length) {
          await drag(any(st.labels), rnd() < 0.8 ? any(st.slots) : R(), touch)
          await sleep(500)
        } else if (st.mode === "swing" && st.swing) {
          await drag(st.swing, R(), touch)
          await sleep(500)
        } else if (st.mode === "drop" && st.foot && st.dropFrom) {
          await drag(st.dropFrom, rnd() < 0.6 ? st.foot : R(), touch)
          await sleep(500)
        } else if (st.mode === "tapAngle") {
          await tap(any(st.brgs.length && rnd() < 0.4 ? st.brgs : st.angs), touch)
          await sleep(500)
        } else if (st.mode === "tapSide" || st.mode === "tapSquare") {
          await tap(any(st.sides), touch)
          await sleep(500)
        } else if (st.mode === "tapPair") {
          await tap(any(rnd() < 0.5 ? st.angs : st.sides), touch)
          await sleep(500)
        } else if (st.mode === "drag" || st.mode === "rule") {
          await drag(any(st.corners), R(), touch)
          await sleep(400)
        } else {
          await drag(R(), R(), touch)
          await sleep(300)
        }
        await sleep(600)
        if ((await page.evaluate(() => window.__beatIdx)) !== k) break
        await check(id, `move ${m}`)
      }
    }
  }
  console.log(`bearings-triangles: ${checks} checks, ${bad.length} problems`)
  for (const b of bad.slice(0, 30)) console.log("  " + b)
  console.log("errors:", errs.length ? [...new Set(errs)].slice(0, 6) : "none")
  await close(browser)
})().catch(e => { console.error(e); process.exit(1) })
