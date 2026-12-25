// Scripted play-through. Every step waits for the phrase it expects, so a
// beat that fails shows as a mismatch instead of desyncing what follows.
const { openLesson } = require("./old-lib.cjs")

;(async () => {
  const T = await openLesson("angles-in-a-triangle", "play-triangle")
  const { page, W, H, sleep, tap, shot, want, drag, next, type, playPages } = T

  const scene = () => page.evaluate(() => { const S = window.__beatScene; return { D: S.D, P: S.P, apex: S.apex } })
  const dragV = async (i, to) => { const s = await scene(); await drag(s.D[i], to) }
  const setTri = async pts => { for (let i = 0; i < 3; i++) await dragV(i, pts[i]) }
  const cen = P => [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3]
  const tapAngle = async i => { const s = await scene(); const c = cen(s.D); await tap(s.D[i][0] + (c[0] - s.D[i][0]) * 0.15, s.D[i][1] + (c[1] - s.D[i][1]) * 0.15) }
  const K = Math.min(W / 880, H / 900, 1)
  const cx = W / 2, cy = H / 2 + 40 * K
  const P = (dx, dy) => [cx + dx * K, cy + dy * K]
  // Move corner i out and back, the way a student plays.
  const wiggle = async i => { const s = await scene(); const a = s.D[i]; const c = cen(s.D); const out = [a[0] + (a[0] - c[0]) * 0.45, a[1] + (a[1] - c[1]) * 0.45]; await drag(a, out); await drag(out, a) }

  await want("Draw a triangle"); await shot("draw-empty")
  const A = P(-160, 120), B = P(180, 140), C = P(-30, -120)
  await drag(A, B); await drag(B, C); await drag(C, A); await sleep(250); await shot("draw-closed")
  await want("Move the corners"); await wiggle(0); await wiggle(1); await wiggle(2); await shot("move-playing"); await next()
  await want("Make it long"); await setTri([P(-330, 100), P(330, 100), P(0, 30)]); await shot("flat"); await next()
  await want("Now make it tall"); await setTri([P(-45, 190), P(45, 190), P(0, -170)]); await shot("tall"); await next()
  await want("Move a corner"); await wiggle(2); await wiggle(0); await wiggle(1); await shot("watch-angles"); await next()
  await want("Make one angle"); await setTri([P(-260, 100), P(260, 100), P(10, 20)]); await shot("big"); await next()
  await want("Now make one"); await setTri([P(-25, 190), P(25, 190), P(0, -160)]); await shot("small"); await next()
  await want("Move the corners again"); await setTri([P(-180, 120), P(200, 110), P(-40, -120)]); await wiggle(2); await wiggle(0); await wiggle(1); await shot("again"); await next()
  await want("Tap each"); await sleep(900); await tapAngle(0); await sleep(1300); await tapAngle(2); await sleep(1300); await tapAngle(1); await sleep(1400); await shot("tear-done")
  await want("Make two sides")
  {
    const s = await scene()
    const m = [(s.P[0][0] + s.P[1][0]) / 2, (s.P[0][1] + s.P[1][1]) / 2]
    const d = [s.P[1][0] - s.P[0][0], s.P[1][1] - s.P[0][1]]
    const L = Math.hypot(...d); const nr = [-d[1] / L, d[0] / L]
    const sg = Math.sign((s.P[2][0] - m[0]) * nr[0] + (s.P[2][1] - m[1]) * nr[1]) || 1
    await dragV(2, [m[0] + nr[0] * 220 * K * sg + 6, m[1] + nr[1] * 220 * K * sg]); await shot("iso-made")
  }
  await want("Move the glowing")
  // the top corner to set base angles: low, high, low, back up
  for (const b of [25, 70, 35, 62]) {
    const s = await scene(); const j = (s.apex + 1) % 3, k = (s.apex + 2) % 3
    const m = [(s.P[j][0] + s.P[k][0]) / 2, (s.P[j][1] + s.P[k][1]) / 2]; const ap = s.P[s.apex]
    const half = Math.hypot(s.P[k][0] - s.P[j][0], s.P[k][1] - s.P[j][1]) / 2
    const u = [ap[0] - m[0], ap[1] - m[1]]; const ul = Math.hypot(...u)
    const h = half * Math.tan(b * Math.PI / 180)
    await dragV(s.apex, [m[0] + u[0] / ul * h, m[1] + u[1] / ul * h])
  }
  await shot("iso-move"); await next()
  await want("Now make all"); await sleep(1200)
  {
    const s = await scene(); const j = (s.apex + 1) % 3, k = (s.apex + 2) % 3
    const m = [(s.P[j][0] + s.P[k][0]) / 2, (s.P[j][1] + s.P[k][1]) / 2]
    const base = Math.hypot(s.P[k][0] - s.P[j][0], s.P[k][1] - s.P[j][1])
    const ap = s.P[s.apex]; const u = [ap[0] - m[0], ap[1] - m[1]]; const ul = Math.hypot(...u)
    const h = base * Math.sqrt(3) / 2 * 1.04
    await dragV(s.apex, [m[0] + u[0] / ul * h, m[1] + u[1] / ul * h]); await shot("equi-made")
  }
  await want("Move any"); { const s = await scene(); const c = cen(s.D); await dragV(0, [c[0] - 60 * K, c[1] + 200 * K]); await dragV(0, [c[0] - 220 * K, c[1] - 40 * K]); await dragV(0, [c[0] + 40 * K, c[1] - 200 * K]) } await shot("equi-move"); await next()
  await want("What is the third"); await type("60"); await type("80"); await shot("p1-wrong2"); await type("70"); await shot("p1-right")
  await want("Find the missing"); await type("65")
  await want("Find the missing"); await type("55")
  await want("Two sides are equal"); await type("70"); await shot("p4-right")
  await want("Which angle"); await tapAngle(2); await sleep(500); await tapAngle(1)
  await want("Now find the top"); await type("50")
  const apexAt = (s, a, b) => {
    const Pj = s.P[0], Pk = s.P[1]
    const L = Math.hypot(Pk[0] - Pj[0], Pk[1] - Pj[1]); const ub = [(Pk[0] - Pj[0]) / L, (Pk[1] - Pj[1]) / L]
    let nr = [-ub[1], ub[0]]; if ((s.P[2][0] - Pj[0]) * nr[0] + (s.P[2][1] - Pj[1]) * nr[1] < 0) nr = [-nr[0], -nr[1]]
    const Ar = a * Math.PI / 180, Br = b * Math.PI / 180; const sl = L * Math.sin(Br) / Math.sin(Ar + Br)
    return [Pj[0] + ub[0] * sl * Math.cos(Ar) + nr[0] * sl * Math.sin(Ar) + 2, Pj[1] + ub[1] * sl * Math.cos(Ar) + nr[1] * sl * Math.sin(Ar) + 1]
  }
  await want("Make a triangle with"); { const s = await scene(); await dragV(2, apexAt(s, 41, 31)); await sleep(200); await shot("make-1-done") }
  await want("Now make these"); { const s = await scene(); await dragV(2, apexAt(s, 31, 89)); await sleep(200); await shot("make-2-done") }
  await want("Now try these"); { const s = await scene(); await dragV(2, apexAt(s, 50, 60)) } await shot("make-3")
  await next()
  // ── the exam questions and the check ──
  await playPages()
  await want("In summary, the angles in a triangle"); await sleep(4200); await shot("end")
  await T.finish()
})().catch(e => { console.error(e); process.exit(1) })
