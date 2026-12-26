// What the play-throughs of the older angle and circle lessons share. Each
// lesson's own script says what a student does on its board, phrase by phrase;
// questions with choices under the figure are answered here as they come (a
// wrong one first), and `playPages` does the exam questions and the check on
// the open board, up to the summary. FAST=1 plays it on the board's own clock.
const { open, sleep } = require("./trig-lib.cjs")
const { now } = require("./clock.cjs")
const openPlay = require("./open-play.cjs")

async function openLesson(slug, name) {
  const T = await open(slug, name), { page, tap, tapSel, next, expect, fail, TOUCH } = T
  const O = openPlay(T)
  const W = +(process.env.W || 1440), H = +(process.env.H || 900)
  const phrase = () => page.evaluate(() => {
    const els = [...document.querySelectorAll("[class*=phrase]")].filter(e => !/phraseOut|phraseWrap/.test(e.className))
    return els.length ? els[els.length - 1].textContent : null
  })
  const beat = () => page.evaluate(() => { const b = window.__beatApi.beats[window.__beatIdx ?? 0], S = window.__beatScene; return { id: b.id, card: !!document.querySelector("[class*=cardInner]"), pick: b.pick, open: b.open, skip: b.skip, cta: b.cta !== undefined && !b.done, read: !b.done && b.pick === null && !b.open && b.id !== "end", since: S.beatStart, note: S.note && S.note.text, voice: S.voice ? S.voice.text : "" } })
  const moved = async (from, ms = 9000) => {
    const t0 = now()
    while (now() - t0 < ms) { if ((await beat()).since !== from.since) return true; await sleep(120) }
    return false
  }
  const answered = new Set()
  /** A question with choices under the figure: a wrong one, its words, then the right one and what is said for it. */
  const answer = async () => {
    const b = await beat()
    if (b.card || b.pick === null || answered.has(b.since)) return false
    answered.add(b.since)
    await sleep(900)
    await O.pick(b.pick === 0 ? 1 : 0)
    await expect((await beat()).note, `${b.id}: a wrong choice got no note`)
    await O.pick(b.pick)
    await sleep(500)
    const after = await beat()
    await expect(after.voice && after.since === b.since, `${b.id}: nothing is said after the right choice`)
    if (!(await moved(b, 12000))) fail(`${b.id} did not move on`)
    return true
  }
  let last = -1
  const want = async (prefix, ms = 15000) => {
    let start = now(), seen = { since: -1, at: 0 }
    while (now() - start < ms) {
      if (await answer()) { start = now(); continue }
      const p = await phrase(), b = await beat()
      if (p && p.startsWith(prefix) && b.since !== last && b.pick === null) { last = b.since; await sleep(750); return true }
      // (a frame that is only read is read, and passed)
      if (b.read && !b.card && b.since !== last && b.since === seen.since) { if (now() - seen.at > 1400) { last = b.since; await next(); start = now(); continue } }
      else seen = { since: b.since, at: now() }
      await sleep(100)
    }
    fail(`wanted ${JSON.stringify(prefix)} but phrase is ${JSON.stringify(await phrase())}`)
    return false
  }
  const type = async str => {
    if (TOUCH) { for (const ch of str) { await tapSel(`button[aria-label="${ch}"]`); await sleep(70) } await tapSel('button[aria-label="Check"]'); await sleep(650); return }
    for (const ch of str) { await page.keyboard.press(ch); await sleep(70) } await page.keyboard.press("Enter"); await sleep(650)
  }
  /** Everything from here to the summary: exam questions, the check, and its marks. */
  const playPages = async () => {
    let played = 0
    for (let k = 0; k < 60; k++) {
      const b = await beat()
      if (b.id === "end") break
      if (await answer()) continue
      if (process.env.VERBOSE) console.log("beat", b.id)
      if (b.open) { if (!(await O.playOpen(b.id))) break; played++ }
      else if (b.cta) await next()
      if (!(await moved(b, 20000))) { fail(`${b.id} did not move on`); break }
      await sleep(500)
    }
    await expect(played > 4, `only ${played} questions on the open board`)
  }
  /**
   * The lesson beat by beat, for a script that says what is done on each one by its name: questions with choices and
   * the pages on the open board are answered on the way, and every other beat is handed to the script.
   */
  async function* walk() {
    let from = -1, played = 0
    for (;;) {
      const t0 = now()
      let b = await beat()
      while (b.since === from || b.card) { if (now() - t0 > 30000) { fail(`stuck on ${b.id}`); return } await sleep(120); b = await beat() }
      from = b.since
      if (process.env.VERBOSE) console.log("beat", b.id)
      if (b.pick !== null) { await sleep(600); await answer(); continue }
      if (b.open) { if (!(await O.playOpen(b.id))) return; played++; continue }
      await sleep(700)
      if (b.id === "end") { await expect(played > 4 || !(await page.evaluate(() => window.__beatApi.beats.some(x => x.open))), `only ${played} questions on the open board`); yield b.id; return }
      yield b.id
    }
  }
  return { ...T, ...O, W, H, phrase, beat, answer, want, type, calc: T.type, playPages, walk }
}

module.exports = { openLesson, sleep }
