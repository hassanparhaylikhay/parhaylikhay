// Scripted play-through of the polygon lesson. Waits for each phrase.
const { openLesson } = require("./old-lib.cjs")

;(async () => {
  const T = await openLesson("angles-in-polygons", "play-polygons")
  const { page, W, H, sleep, tap, tapSel, shot, want, drag, next, type, playPages } = T

  const scene = () => page.evaluate(() => { const S = window.__beatScene; return { D: S.D, P: S.P, walk: S.walk && { ...S.walk } } })
  const dragV = async (i, to) => { const s = await scene(); await drag(s.D[i], to) }
  const cen = P => { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1] } return [x / P.length, y / P.length] }
  // move a corner out from the middle and back, the way a student plays
  const wiggle = async i => { await sway(i); if (W < 600) await sway(i) }
  const sway = async i => { const s = await scene(); const a = s.D[i]; const c = cen(s.D); const out = [a[0] + (a[0] - c[0]) * 0.5, a[1] + (a[1] - c[1]) * 0.5]; await drag(a, out); await drag((await scene()).D[i], a) }
  const K = Math.min(W / 880, H / 900, 1)
  const cx = W / 2, cy = H / 2 + 40 * K
  const P = (dx, dy) => [cx + dx * K, cy + dy * K]

  // 1. four corners
  await want("Draw a shape"); await shot("draw-empty")
  const Q = [P(-160, 130), P(170, 140), P(150, -110), P(-120, -120)]
  for (let k = 0; k < 4; k++) await drag(Q[k], Q[(k + 1) % 4])
  await sleep(250); await shot("drawn")
  await want("Move the corners"); for (const i of [0, 1, 2, 3]) await wiggle(i); await next()
  await want("Make it long"); { await dragV(0, P(-330, 60)); await dragV(1, P(330, 60)); await dragV(2, P(320, 0)); await dragV(3, P(-320, 0)) } await shot("thin"); await next()
  await want("Move a corner"); await wiggle(1); await wiggle(3); await next()
  await want("Guess: what"); await type("300"); await shot("guessed")
  await want("Move the corners again"); for (const i of [0, 2, 1, 3]) await wiggle(i); await shot("again"); await next()
  // 2. why
  await want("Draw a line to the opposite"); { const s = await scene(); await drag(s.D[0], s.D[1]); await sleep(300); await shot("diag-wrong"); await drag(s.D[0], s.D[2]) }
  await want("Together their"); await sleep(1000); await shot("split"); await next()
  await want("Move a corner. It's always"); await wiggle(1); await wiggle(3); await wiggle(2); await next()
  // 3. more corners
  await want("Tap a side"); { const s = await scene(); const m = [(s.D[0][0] + s.D[1][0]) / 2, (s.D[0][1] + s.D[1][1]) / 2]; await tap(m[0], m[1]) } await sleep(600); await shot("added-5")
  await want("From this corner"); { const s = await scene(); await drag(s.D[0], s.D[2]); await drag(s.D[0], s.D[3]) } await sleep(300); await shot("diags-5")
  await want("Add one more"); { const s = await scene(); const m = [(s.D[2][0] + s.D[3][0]) / 2, (s.D[2][1] + s.D[3][1]) / 2]; await tap(m[0], m[1]) }
  await want("Guess: how many"); await type("5"); await sleep(1500); await shot("guess-tris")
  await want("A shape has"); await type("12"); await shot("ten-wrong"); await type("8"); await sleep(2500); await shot("ten-right")
  await want("Any shape with"); await next()
  await want("Here are some of their names"); await sleep(3000); await shot("names"); await next()
  // 4. regular
  await want("Watch this hexagon"); await sleep(2000); await shot("regular"); await next()
  await want("Find each angle"); await type("120"); await shot("each-120")
  await want("Turn it or resize"); { const s = await scene(); const c = cen(s.D); const a = s.D[0]; await drag(a, [c[0] + (a[0] - c[0]) * 0.6 + 60 * K, c[1] + (a[1] - c[1]) * 0.6]); await sleep(200); await shot("turned"); const s2 = await scene(); await drag(s2.D[0], [c[0] - 30 * K, c[1] - 160 * K]) } await next()
  await want("This is a regular pentagon"); await type("108")
  // 5. exterior
  await want("Stretch one side"); { const s = await scene(); const a = s.D[0], b = s.D[1]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; await drag(b, [b[0] + u[0] * 100 * K, b[1] + u[1] * 100 * K]) } await shot("stretched")
  await want("Now walk"); await tap(cx, cy); await sleep(1200)
  await want("At each corner"); await tap(cx, cy); await sleep(1000); await shot("first-turn")
  await want("Keep walking")
  for (let k = 0; k < 8; k++) { await tap(cx, cy); await sleep(1000) }
  await shot("walked")
  await want("Move the corners. Watch the turns"); for (const i of [0, 2, 3, 1, 4]) await wiggle(i); await shot("turns-live"); await next()
  // 6. regular, quick way
  await want("Find each turn"); await type("60")
  await want("Each angle inside"); await type("120"); await shot("same-120")
  await want("This is a regular decagon"); await type("36")
  await want("Now each interior"); await type("144")
  await want("Every turn is"); await sleep(4200); await shot("fill-30"); await type("12"); await sleep(600); await shot("twelve")
  await want("Every inside angle is"); await type("40")
  await want("So how many sides"); await type("9")
  // 7. missing angles
  await want("Find the missing angle"); await shot("missing-quad"); await type("105")
  await want("What do a pentagon"); await type("540")
  await want("Find the missing angle"); await shot("missing-pent"); await type("115")
  await want("Here are a regular pentagon"); await shot("pent-hex"); await next()
  await want("What is each angle of the pentagon"); await type("108")
  await want("What is each angle of the hexagon"); await type("120")
  await want("Find")
  await type("132"); await sleep(500); await shot("x-132")
  // 8. build to order
  await want("Make a regular polygon"); for (let k = 0; k < 2; k++) { await tapSel('button[aria-label="More sides"]'); await sleep(500) } await shot("built-120")
  await want("Now one with angles of 140"); for (let k = 0; k < 3; k++) { await tapSel('button[aria-label="More sides"]'); await sleep(500) } await shot("built-140")
  await want("Now one with angles of 100"); for (let k = 0; k < 4; k++) { await tapSel('button[aria-label="Fewer sides"]'); await sleep(500) } await shot("tried-100"); await next()
  await want("The turns must"); await sleep(4600); await shot("impossible-dial"); await next()
  await want("You can't have"); await shot("half-side"); await next()
  // ── the exam questions and the check ──
  await playPages()
  await want("In summary, in any polygon"); await sleep(4200); await shot("end")
  await T.finish()
})().catch(e => { console.error(e); process.exit(1) })
