// Is any maths written over other maths while it moves, or left out because two
// pieces have the same name? Every play-through of a lesson with an equation on
// its board watches for it (trig-lib.cjs): `watch` runs in the page and adds
// up, frame by frame, how long two pieces that can both be seen stand on each
// other on their way. Pieces that belong on each other (a crossed-out
// number under its line) do not count, nor one that has dimmed to pass behind.
// `found` gives the beats where a pair did for longer than LIMIT seconds.

/** The longest two pieces may be read as one, in seconds: about a blink. */
const LIMIT = 0.4

const watch = () => {
  const beats = {}, twice = {}
  let last = 0
  const seen = d => d.op * (d.veil ?? 1) * (d.node.k === "a" ? d.node.dim ?? 1 : 1) > 0.4 && !d.node.frame
  const over = (a, ax, ay, b, bx, by) =>
    Math.min(ax + a.w, bx + b.w) - Math.max(ax, bx) > 4 &&
    Math.min(ay + a.down, by + b.down) - Math.max(ay - a.up, by - b.up) > 0.3 * Math.min(a.up + a.down, b.up + b.down)
  const each = () => {
    requestAnimationFrame(each)
    const S = window.__beatScene, A = window.__beatApi
    if (!S?.eq || !S.vis || !A) return
    if (S.eq.twice) { twice[A.beats[window.__beatIdx ?? 0].id] = S.eq.twice; S.eq.twice = undefined }
    const dt = Math.min(0.1, Math.max(0, S.time - last)); last = S.time
    if (!S.eqFn || S.vis.eq.v < 0.35) return
    const list = Object.entries(S.eq.atoms).filter(([, d]) => seen(d))
    for (const [i, [p, a]] of list.entries()) for (const [q, b] of list.slice(i + 1)) {
      if (!over(a, a.x, a.y, b, b.x, b.y)) continue
      if (a.tx !== undefined && b.tx !== undefined && over(a, a.tx, a.ty, b, b.tx, b.ty)) continue
      const at = (beats[A.beats[window.__beatIdx ?? 0].id] ??= {}), k = `${p} + ${q}`
      at[k] = (at[k] ?? 0) + dt
    }
  }
  requestAnimationFrame(each)
  window.__overlaps = () => ({ beats, twice })
}

/** What was wrong, a line for each beat it happened on. */
const found = async page => {
  const { beats, twice } = await page.evaluate(() => window.__overlaps())
  const over = Object.entries(beats).flatMap(([id, pairs]) => {
    const bad = Object.entries(pairs).filter(([, s]) => s > LIMIT).sort((a, b) => b[1] - a[1])
    return bad.length ? [`maths written over maths while it moves, on ${id}: ${bad.slice(0, 4).map(([k, s]) => `${k} for ${s.toFixed(1)} s`).join(", ")}`] : []
  })
  return [...over, ...Object.entries(twice).map(([id, name]) => `two pieces of the working are both called "${name}" on ${id}, so one is missing`)]
}

module.exports = { watch, found, LIMIT }
