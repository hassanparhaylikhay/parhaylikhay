// Shared settings for the lesson tests: which Chrome to drive, which server
// to test, and where screenshots go.
const fs = require("fs")
const os = require("os")
const path = require("path")

const CANDIDATES = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
]
const CHROME = CANDIDATES.find(p => p && fs.existsSync(p))
if (!CHROME) {
  console.error("No Chrome found. Set CHROME_PATH to a Chrome or Chromium binary.")
  process.exit(2)
}

/** The site under test, without a trailing slash (a local production build by default). */
const HOST = (process.env.HOST || "http://localhost:3124").replace(/\/$/, "")

/** Where a test saves its screenshots: $OUT, or a folder in the system temp directory. */
function outDir(name) {
  const dir = process.env.OUT || path.join(os.tmpdir(), "lesson-tests", name)
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

/**
 * An answer that was checked and stays in its box to be mended (a line of
 * algebra, a long calculation, the boxes that were right) is emptied, so a test
 * can type a whole new one. edit.cjs mends them with real keys and taps.
 */
const startOver = page => page.evaluate(() => {
  const i = window.__beatScene && window.__beatScene.input
  if (!i || i.state === "right" || i.state === "guessed" || !(i.state === "wrong" || i.fresh)) return
  i.value = ""
  i.caret = undefined
  if (i.kind === "multi") { i.boxes = i.boxes.map(() => ""); i.focus = 0 }
  i.stale = i.okBox = undefined
  i.keep = false
})

/**
 * The keys that type a line of algebra. The page knows them: what follows a ÷
 * stays under the line, so ÷ is pressed again where more comes after it. Any
 * other answer is typed as it stands.
 */
const keysFor = (page, str) => page.evaluate(v => {
  const S = window.__beatScene, A = window.__beatApi
  return S && S.input && S.input.kind === "alg" && v.includes("÷") && A && A.keysOf ? A.keysOf(S, v) : v
}, str)

/**
 * Drives the board's clock by hand: a sixtieth of a second a frame, however
 * long the frame takes, so two seconds of a lesson pass in a moment. Call it
 * before the page loads; then `await run(page, seconds)`.
 */
const ownClock = page => page.evaluateOnNewDocument(() => {
  let now = 0, id = 0
  const due = new Map(), ch = new MessageChannel()
  window.requestAnimationFrame = f => { due.set(++id, f); if (due.size === 1) ch.port2.postMessage(0); return id }
  window.cancelAnimationFrame = i => { due.delete(i) }
  window.__each = []
  ch.port1.onmessage = () => { const fs = [...due.values()]; due.clear(); now += 1000 / 60; for (const f of fs) f(now); for (const f of [...window.__each]) f() }
  /** The board's next `secs` seconds; `each` is called after every frame of them. */
  window.__run = (secs, each) => new Promise(done => {
    const S = window.__beatScene, t0 = S.time
    const f = () => { if (each) each(S.time - t0); if (S.time - t0 >= secs) { window.__each.splice(window.__each.indexOf(f), 1); done() } }
    window.__each.push(f)
  })
  // what the page fades or slides by itself is there at once
  document.addEventListener("DOMContentLoaded", () => { const e = document.createElement("style"); e.textContent = "*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition: none !important }"; document.head.append(e) })
})
const run = async (page, secs) => { await page.evaluate(s => window.__run(s), secs); await new Promise(r => setTimeout(r, 40)) }

/** Ends a test's browser. (Asked politely, Chrome sometimes never answers, and a test that has finished would hang there.) */
const close = async browser => {
  const p = browser.process()
  if (!p) return
  await new Promise(done => { p.once("exit", done); p.kill("SIGKILL"); setTimeout(done, 2000) })
  // (from version 159 a helper of its own lives on, holding these open: the test would wait for it for ever)
  for (const io of [p.stdin, p.stdout, p.stderr]) if (io) io.destroy()
  try { process.kill(-p.pid, "SIGKILL") } catch { /* all of it has gone */ }
  // (its throw-away profile folder is cleared as it goes)
  await new Promise(done => setTimeout(done, 300))
}

module.exports = { startOver, keysFor, ownClock, run, close, CHROME, HOST, outDir }
