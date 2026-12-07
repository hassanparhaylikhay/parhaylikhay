// Written column sums in the decimals play-throughs: carry the second number
// under the first (a wrong drop first, which must not be taken and must get a
// note), wait for the typing to start, then work the sum a digit at a time
// with a wrong digit first; "sK" in the working taps top digit K to borrow.
const sleep = ms => new Promise(r => setTimeout(r, ms))

module.exports = function sumKit({ api, drag, tap, key, st, expect, fail }) {
  /** Carry the second number into place. `wrongCols`: let it go that many columns out first (null: no wrong try). */
  const lineUp = async ({ wrongCols = 1, wrongNote = /point/ } = {}) => {
    if (wrongCols !== null) {
      const a = await api("sumRowAt"), z = await api("sumRowAt", wrongCols)
      if (!a || !z) return fail("no number to carry")
      await drag(a, z, 16)
      await sleep(1000)
      const s = await st()
      await expect(!s.got.includes("lined"), "a drop with the points not lined up was taken")
      await expect(wrongNote.test(s.note || ""), `no note like ${wrongNote} for a wrong drop (${s.note})`)
    }
    const a = await api("sumRowAt"), z = await api("sumRowAt", 0)
    if (!a || !z) return fail("no number to carry")
    await drag(a, z, 20)
    await sleep(900)
    await expect((await st()).got.includes("lined"), "lining up the points was not taken")
  }
  const waitTyping = async () => {
    for (let i = 0; i < 40; i++) { if ((await st()).typed) return true; await sleep(200) }
    fail("the typing never started")
    return false
  }
  /** Work the sum through, a wrong digit first. */
  const work = async () => {
    if (!(await waitTyping())) return
    const typed = (await st()).typed
    const w = await api("colWant")
    await key(String(w === null ? 5 : (w + 1) % 10))
    await expect(!!(await st()).note, "no note for a wrong digit")
    for (const tok of typed.split(" ")) {
      if (tok.startsWith("s")) {
        const p = await api("cellAt", 0, Number(tok.slice(1)))
        if (!p) { fail("no digit to borrow from"); continue }
        await tap(p[0], p[1])
        await sleep(2100)
      } else await key(tok)
      await sleep(800)
    }
    await expect((await st()).input === "right", "the sum was not finished")
  }
  return { lineUp, waitTyping, work }
}
