// How a play-through waits. Normally it waits in real time, as a student
// would. With FAST=1 the page has a clock of its own that runs only while the
// test waits, as fast as the machine can draw the board (thirty pictures for
// each second of it): a lesson of five minutes is played in about one, and
// nothing depends on how busy the machine is.
//
//   await clock.install(page)     before the page is opened
//   await clock.sleep(700)        700 ms of the board's time
//   clock.now()                   the time, for "give up after ..." loops
//   await clock.appears(page, selector, ms)
const FAST = process.env.FAST === "1"
let page = null, t = 0

const real = ms => new Promise(r => setTimeout(r, ms))

async function install(p) {
  if (!FAST) return
  page = p
  await p.evaluateOnNewDocument(() => {
    const STEP = 1000 / 30, ch = new MessageChannel(), frames = new Map(), timers = new Map(), realTimeout = window.setTimeout.bind(window), realClear = window.clearTimeout.bind(window)
    // (the page loads by itself: the clock starts out running, and stops when the test first waits)
    let now = 0, id = 1e6, left = 20000, want = null, busy = false
    const kick = () => { if (!busy && left > 0) { busy = true; ch.port2.postMessage(0) } }
    performance.now = () => now
    window.requestAnimationFrame = f => { frames.set(++id, f); kick(); return id }
    window.cancelAnimationFrame = i => { frames.delete(i) }
    window.setTimeout = (f, d = 0, ...a) => { timers.set(++id, { at: now + Math.max(0, Number(d) || 0), f: typeof f === "function" ? () => f(...a) : () => {} }); kick(); return id }
    window.clearTimeout = i => { if (!timers.delete(i)) realClear(i) }
    ch.port1.onmessage = () => {
      busy = false
      now += STEP
      left -= STEP
      for (const [i, x] of [...timers]) if (x.at <= now && timers.delete(i)) x.f()
      const fs = [...frames.values()]
      frames.clear()
      for (const f of fs) f(now)
      if (left > 0) { kick(); return }
      // (after what these frames drew is on the page)
      const w = want
      want = null
      if (w) realTimeout(w, 0)
    }
    window.addEventListener("click", () => { window.__clicks = (window.__clicks ?? 0) + 1 }, true)
    window.__tick = ms => new Promise(done => { left = ms; want = done; kick() })
    document.addEventListener("DOMContentLoaded", () => { const e = document.createElement("style"); e.textContent = "*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition: none !important }"; document.head.append(e) })
  })
}

async function sleep(ms) {
  if (!page) return real(ms)
  t += ms
  try { await page.evaluate(n => (window.__tick ? window.__tick(n) : null), ms) } catch { await real(5) }
}
const now = () => (page ? t : Date.now())

/** Waits until something is on the page. */
async function appears(p, selector, ms) {
  const t0 = now()
  while (now() - t0 < ms) { if (await p.$(selector)) return true; await sleep(100) }
  return false
}

/**
 * Presses a button, and waits (in real time) until the page has had the click:
 * a finger's tap becomes one a little later, by the machine's own clock. False
 * if none came.
 */
async function clicked(p, press) {
  if (!page) { await press(); return true }
  const count = () => p.evaluate(() => window.__clicks ?? 0).catch(() => -1), before = await count()
  await press()
  for (let i = 0; i < 150; i++) { if ((await count()) !== before) return true; await real(10) }
  return false
}

module.exports = { FAST, install, sleep, now, appears, real, clicked }
