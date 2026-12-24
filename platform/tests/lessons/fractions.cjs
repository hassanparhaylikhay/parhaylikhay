// A fraction moves in one piece. Every frame of a lesson is stepped to from the
// one before it, and through the next two seconds the top and the bottom of
// each fraction in the working are measured against its bar: neither may drift
// off to one side of it, or run into it.
// LESSON the slug; W, H the screen; LIMIT how far off the middle a top or a
// bottom may be (in letters of the line's own size); SHOW=1 lists every frame.
// The page's clock is driven by hand, so two seconds of a lesson take a moment.
const puppeteer = require("puppeteer-core")
const { CHROME, HOST, ownClock, close } = require("./lib.cjs")
const LESSON = process.env.LESSON, W = +(process.env.W || 1280), H = +(process.env.H || 800), TOUCH = W < 700
const LIMIT = +(process.env.LIMIT || 1)
/** Frames where a piece leaves its place on purpose: a fraction turning over, a whole number put over 1, a letter going back into its fraction. */
const MEANT = { "multiplying-fractions": ["flip", "s20-over1"], "equations-with-fractions": ["x2-other"] }[LESSON] || []

;(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
  const page = await b.newPage(), errs = []
  page.on("pageerror", e => errs.push(e.message))
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: TOUCH, hasTouch: TOUCH })
  await ownClock(page)
  await page.goto(`${HOST}/learn/${LESSON}?debug&beat=1`, { waitUntil: "load" })
  await page.waitForFunction(() => window.__beatApi && window.__beatScene && window.__beatScene.w > 0, { polling: 100 })
  await page.evaluate(() => document.fonts.ready)
  const r = await page.evaluate(async (limit, meant) => {
    const S = window.__beatScene, A = window.__beatApi, out = []
    if (!S.eq || !S.eq.bars || !S.eq.atoms) return { n: A.beats.length, seen: 0, out }
    const run = window.__run
    let seen = 0
    for (let k = 1; k < A.beats.length; k++) {
      const had = Object.keys(S.eq.bars)
      A.go(k)
      let worst = 0, who = "", when = 0, hit = 0
      const t0 = S.time
      if (!had.length) { await run(0.4); if (!Object.keys(S.eq.bars).length) continue }
      await run(2.2, () => {
        for (const [id, bar] of Object.entries(S.eq.bars)) {
          if (bar.op < 0.6 || bar.col === "rgba(0,0,0,0)") continue
          for (const [end, up] of [["t", 1], ["b", 0]]) {
            const d = S.eq.atoms[id + end]
            // (a piece carried in from somewhere else has a way of its own to go)
            if (!d || d.op < 0.6 || (d.flight && !d.flight.glide) || (d.flight && d.flight.hop)) continue
            seen++
            const off = Math.abs(d.x + d.w / 2 - (bar.x + bar.w / 2)) / S.eq.size
            const top = d.y - d.base, into = up ? top + d.h * 0.72 - bar.y : bar.y - (top + d.h * 0.28)
            if (off > worst) { worst = off; who = id + end; when = S.time - t0 }
            if (into > 2) hit = Math.max(hit, into)
          }
        }
      })
      if ((worst > limit || hit > 2) && !meant.includes(A.beats[k].id)) out.push({ n: k + 1, id: A.beats[k].id, off: +worst.toFixed(2), who, when: +when.toFixed(2), hit: Math.round(hit) })
    }
    return { n: A.beats.length, seen, out }
  }, LIMIT, MEANT)
  for (const o of r.out) console.log(`  !! ${o.n} (${o.id}): ${o.off > LIMIT ? `${o.who} is ${o.off} letters off its bar after ${o.when} s` : ""}${o.hit ? ` a number is ${o.hit} px into its bar` : ""}`)
  console.log(`${LESSON}: ${r.n} frames, ${r.seen} looks at a fraction, ${r.out.length} problems`)
  console.log("errors:", errs.length ? [...new Set(errs)].slice(0, 5).join(" | ") : "none")
  await close(b)
  process.exit(r.out.length || errs.length ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
