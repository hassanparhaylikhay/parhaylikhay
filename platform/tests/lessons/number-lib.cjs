// Shared play-through for the number lessons (Unit 1: factors, primes, HCF
// and LCM, fractions). Every beat is played: watching beats wait for the
// arrow; doing beats are solved from what the board shows (typed answers,
// factor trees, the Venn diagram, the lists, the powers table, word picks).
// A lesson's own script adds what is special to it, including at least one
// wrong attempt for each kind of task, with the note it should bring.
// Questions on the open board (openboard.ts) are played by their model lines;
// with SLIPS=1 the first line of each goes in wrong first, so the questions
// for a student who slipped are played too. FROM=n starts at beat n. FAST=1
// plays it on the board's own clock, several times faster (clock.cjs).
const { open, sleep } = require("./trig-lib.cjs")
const { startOver, keysFor } = require("./lib.cjs")
const { now, real } = require("./clock.cjs")

const isPrime = n => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const smallestFactor = n => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return d; return n }

async function playNumber(slug, name, special = {}) {
  const T = await open(slug, name)
  const { page, next, tap, expect, fail, TOUCH, tapSel, api, drag, path, press, moveTo, release } = T

  const beats = await page.evaluate(() => window.__beatApi.beats.map(b => ({ id: b.id, cta: b.cta, done: b.done, skip: b.skip, open: b.open })))
  const idNow = () => page.evaluate(() => window.__beatApi.beats[window.__beatIdx ?? 0].id)
  const at = async (id, ms = 30000) => {
    const t0 = now()
    while (now() - t0 < ms) {
      if ((await idNow()) === id) {
        await sleep(300)
        const ready = await page.evaluate(() => !document.querySelector("[class*=cardInner]") && [...document.querySelectorAll("[class*=phrase]")].some(e => !/phraseOut|phraseWrap/.test(e.className) && e.textContent.trim()))
        if (ready) { await sleep(900); return true }
      }
      await sleep(120)
    }
    fail(`never reached ${id} (on ${await idNow()})`)
    return false
  }
  const moved = async (id, ms = 9000) => {
    const t0 = now()
    while (now() - t0 < ms) { if ((await idNow()) !== id) return true; await sleep(150) }
    return false
  }
  const st = () => page.evaluate(() => {
    const S = window.__beatScene
    const note = S.note && S.note.text.replace(/\\color\{[^}]*\}/g, "").replace(/[{}$\\]/g, "")
    return { note, tone: S.note && S.note.tone, input: S.input && S.input.state, fresh: !!(S.input && S.input.fresh), got: [...S.got] }
  })
  // a power typed as ^{...}: ^ opens it, } closes it (the same key again), { is not a key
  const KEY = { "^": "xⁿ", "}": "xⁿ", "*": "×", "/": "÷", "²": "x²", "-": "−", "\n": "Check" }
  const PRESS = { "√": "r", "π": "p", "−": "-", "×": "*", "÷": "/", "²": "^", "}": "^", "\n": "Enter" }
  /** A press in the middle of a key (or a choice) lands on it, and not on something sticking out of the one beside it. Each pad is looked at once. */
  const padsSeen = new Set()
  const ownPress = async () => {
    const { pad, off } = await page.evaluate(() => {
      const bs = [...document.querySelectorAll("[class*=keyRow] button, [class*=choices] button")], name = b => b.getAttribute("aria-label") || b.textContent.slice(0, 14)
      const off = bs.flatMap(b => {
        const r = b.getBoundingClientRect(), at = [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]].map(([x, y]) => document.elementFromPoint(r.x + r.width * x, r.y + r.height * y))
        const e = r.width ? at.find(e => e && e.closest("button") && !b.contains(e)) : null
        return e ? [`${name(b)} has ${name(e.closest("button"))} over it`] : []
      })
      return { pad: bs.map(name).join(" "), off }
    })
    if (!pad || padsSeen.has(pad)) return
    padsSeen.add(pad)
    await expect(!off.length, `a press lands on the wrong key: ${off.join(", ")}`)
  }
  /** A key of the pad (some pads have both brackets on one key). */
  const keyOn = k => (k === "(" || k === ")" ? `button[aria-label="${k}"], button[aria-label="( )"]` : `button[aria-label="${k}"]`)
  /** Type on the keyboard (or the keypad on a phone): digits, ^ a power, * ×, a line break moves to the next box; Enter at the end. */
  const type = async line => {
    await startOver(page)
    await ownPress()
    const str = await keysFor(page, line)
    if (TOUCH) {
      for (const ch of str) {
        if (ch === "{") continue
        // a square root is "√" on a calculator pad and "sqrt" on the algebra pad
        const k = ch === "√" ? ((await page.$('button[aria-label="√"]')) ? "√" : "sqrt") : KEY[ch] || ch
        await tapSel(keyOn(k)); await sleep(70)
      }
      await tapSel('button[aria-label="Check"]'); await sleep(800); return
    }
    for (const ch of str) { if (ch === "{") continue; await page.keyboard.press(PRESS[ch] || ch); await sleep(55) }
    await page.keyboard.press("Enter"); await sleep(800)
  }
  const slip = async (str, re) => {
    await type(str)
    const s = await st()
    await expect(s.input === "wrong", `"${str}" was taken`)
    if (re) await expect(re.test(s.note || ""), `no note like ${re} for ${str}: ${s.note}`)
  }
  /** A right-size answer that is not finished: calm, never wrong, and the next key starts again. */
  const notYet = async (str, re) => {
    await type(str)
    const s = await st()
    await expect(s.input !== "right" && s.input !== "wrong", `"${str}" was ${s.input}`)
    if (re) await expect(re.test(s.note || ""), `no calm note like ${re} for ${str}: ${s.note}`)
  }
  const noteLike = async (re, what) => { const s = await st(); await expect(re.test(s.note || ""), `${what}: no note like ${re} (${s.note})`) }
  /** What the teacher says where the phrase is (a by-hand beat, the open board). */
  const voiceLike = async (re, what) => { const v = await page.evaluate(() => { const S = window.__beatScene; return S.voice ? S.voice.text : "" }); await expect(re.test(v), `${what}: does not say ${re} (${v})`) }
  const tapGraphAt = async (x, y) => { const p = await api("graphAt", x, y); if (!p) return fail(`no graph point ${x},${y}`); await tap(p[0], p[1]); await sleep(700) }
  /** One stroke with the finger through these points of the graph: a curve the student draws, right or wrong. */
  const stroke = async (f, x0, x1, n = 30) => {
    const pts = []
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, p = await api("graphAt", x, f(x)); if (p) pts.push(p) }
    if (pts.length < 2) return fail("nothing to draw on")
    await path(pts); await sleep(900)
  }
  const tapSeqCell = async key => { const p = await api("seqAt", key); if (!p) return fail("no cell " + key); await tap(p[0], p[1]); await sleep(600) }
  const tapAtom = async id => { const p = await api("atomAt", id); if (!p) return fail("no piece " + id); await tap(p[0], p[1]); await sleep(700) }
  const tapCell = async v => { const p = await api("cellAt", v); if (!p) return fail("no cell " + v); await tap(p[0], p[1]); await sleep(500) }
  const tapLine = async (line, v) => { const p = await api("lineAt", line, v); if (!p) return fail("no line " + line); await tap(p[0], p[1]); await sleep(500) }
  const tapList = async (row, n) => { const p = await api("listAt", row, n); if (!p) return fail(`no ${n} in ${row}`); await tap(p[0], p[1]); await sleep(500) }
  const tapPart = async (bar, k) => { const p = await api("partAt", bar, k); if (!p) return fail("no bar " + bar); await tap(p[0], p[1]); await sleep(450) }
  const tapNode = async id => { const p = await api("nodeAt", id); if (!p) return fail("no node " + id); await tap(p[0], p[1]); await sleep(600) }
  const pcell = async (r, k) => { const p = await api("pcellAt", r, k); if (!p) return fail("no cell"); await tap(p[0], p[1]); await sleep(600) }
  /** Pull the squares' handle to r rows (and let go). */
  const rows = async r => {
    const a = await api("tilesHandle"), b = await api("tilesHandle", r)
    if (!a || !b) return fail("no handle")
    await drag(a, b, 18)
    await sleep(900)
  }
  const pick = async k => {
    const t0 = now()
    while (now() - t0 < 5000 && (await page.$$("[class*=choices] button")).length <= k) await sleep(100)
    const bs = await page.$$("[class*=choices] button")
    if (!bs[k]) return fail("no choice " + k)
    await ownPress()
    const r = await bs[k].boundingBox()
    await tap(r.x + r.width / 2, r.y + r.height / 2)
    await sleep(600)
  }
  /** Drag a Venn item into a region. */
  const vennDrop = async (id, region) => {
    const a = await api("vennItem", id), b = await api("vennRegion", region)
    if (!a || !b) return fail("no venn " + id)
    await drag(a, b, 16)
    await sleep(900)
  }

  /** Tap a cell of the bracket grid. */
  const tapXCell = async id => { const p = await api("xCellAt", id); if (!p) return fail("no cell " + id); await tap(p[0], p[1]); await sleep(700) }
  /** Tap an item of an exam list. */
  const tapStrip = async id => { const p = await api("stripAt", id); if (!p) return fail("no list item " + id); await tap(p[0], p[1]); await sleep(700) }
  /** Drag a number into a family. */
  const nestDrop = async (id, region) => {
    const a = await api("nestItem", id), b = await api("nestRegion", region)
    if (!a || !b) return fail("no nest " + id)
    await drag(a, b, 16)
    await sleep(900)
  }
  /** Tap block i of a row of the block bars. */
  const setDrop = async (id, m) => { const a = await api("setItemAt", id), b = await api("regionAt", m); if (!a || !b) return fail(`no set item ${id} or region ${m}`); await drag(a, b, 16); await sleep(900) }
  const tapRegion = async m => { const p = await api("regionAt", m); if (!p) return fail(`no region ${m}`); await tap(p[0], p[1]); await sleep(700) }
  const tapSetItem = async id => { const p = await api("setItemAt", id); if (!p) return fail(`no set item ${id}`); await tap(p[0], p[1]); await sleep(700) }
  const tapYear = async (col, j) => { const p = await api("yearAt", col, j); if (!p) return fail(`no year piece ${col}:${j}`); await tap(p[0], p[1]); await sleep(700) }
  const tapScalePt = async id => { const p = await api("scalePt", id); if (!p) return fail(`no scale point ${id}`); await tap(p[0], p[1]); await sleep(700) }
  const dragLevel = async v => {
    const L = await page.evaluate(() => { const S = window.__beatScene; return S.scale ? { lv: S.dl.sclv ?? S.scale.level } : null })
    if (!L) return fail("no scale")
    const a = await api("scaleAt", Math.round(L.lv)), b = await api("scaleAt", v)
    await drag(a, b, 24)
    await sleep(900)
  }
  const tapDRow = async id => { const p = await api("drowAt", id); if (!p) return fail(`no row ${id}`); await tap(p[0], p[1]); await sleep(700) }
  const tapBlock = async (row, i) => { const p = await api("blockAt", row, i); if (!p) return fail(`no block ${row}:${i}`); await tap(p[0], p[1]); await sleep(700) }
  /** Slide a number line's probe from one end of its range to the other. */
  const sweep = async line => {
    const P = await api("probe", line)
    if (!P) return fail("no probe " + line)
    await drag([P.x, P.y], [P.xLo, P.y], 14)
    await drag([P.xLo, P.y], [P.xHi, P.y], 36)
    await sleep(600)
  }
  /** What the board asks for, read from the scene. */
  const look = () => page.evaluate(() => {
    const S = window.__beatScene
    return {
      inp: S.input && S.input.state !== "right" && S.input.state !== "guessed" ? { kind: S.input.kind, typed: S.input.typed } : null,
      ch: S.choice && S.choice.state !== "right" && S.choice.state !== "guessed" ? S.choice.answer : null,
      tree: S.trees && S.trees.tap && !S.input ? Object.values(S.trees.nodes).filter(n => !n.kids && n.ring === undefined).map(n => ({ id: n.id, v: n.v })) : null,
      venn: S.venn && S.venn.drag ? S.venn.items.filter(i => i.gone === undefined).map(i => ({ id: i.id, tex: i.tex, at: i.at })) : null,
      lists: S.lists && S.lists.tap && S.onListTap ? { rows: S.lists.rows.map(r => ({ id: r.id, nums: r.nums })), ring: Object.keys(S.lists.ring) } : null,
      pt: S.onPCellTap && S.ptable ? { rows: S.ptable.rows.map(r => r.pw), kind: S.ptable.res && S.ptable.res.name, set: S.ptable.res ? S.ptable.res.pw.map(x => x !== null) : [] } : null,
      flip: !!(S.atomTaps && S.atomTaps.length === 1 && S.atomTaps[0] === "qo"),
      strip: S.strip && S.strip.tap && S.onStripTap && S.strip.want ? S.strip.want[0] : null,
      nest: S.nest && S.nest.drag ? S.nest.items.filter(i => i.at === null && i.want).map(i => ({ id: i.id, want: i.want })) : null,
      atom: S.atomTaps && S.onAtomTap && S.atomWant ? S.atomWant[0] : null,
      line: S.onLineTap && S.lineWant ? S.lineWant : null,
      bar: S.bars && S.onBarTap ? (S.bars.bars.find(b => b.tap === "bar") || {}).id || null : null,
      xcell: S.xgrid && S.xgrid.tap && S.onXCellTap && S.xgrid.want ? (S.xgrid.want.find(c => !S.xgrid.lit.includes(c)) || null) : null,
      block: S.mbar && S.mbar.tap && S.onBlockTap && S.mbar.want ? S.mbar.want[0] : null,
      year: S.years && S.years.tap && S.onYearTap && S.years.want ? S.years.want[0] || null : null,
      setDrag: S.sets && S.sets.drag && S.onSetDrop ? (S.sets.items.find(i => i.at === null && i.want !== undefined) || null) : null,
      region: S.sets && S.sets.tapRegions && S.onRegionTap && S.sets.want && S.sets.want.length ? S.sets.want[0] : null,
      setItem: S.sets && S.sets.tapItems && S.onSetItemTap && S.sets.want && S.sets.want.length ? S.sets.want[0] : null,
      tile: S.atiles && S.atiles.tap && S.onTileTap && S.atiles.want && S.atiles.want.length ? S.atiles.want[0] : null,
      cross: S.dragAtoms && S.dragAtoms.length && S.onAtomDrop && !S.vals.crossed ? true : null,
      scalePt: S.scale && S.scale.tap && S.onScalePt && S.scale.want && S.scale.want.length ? S.scale.want[0] : null,
      level: S.scale && S.scale.drag && S.onScaleLevel && S.vals.levelWant !== undefined && !S.got.has("placed") ? S.vals.levelWant : null,
      drow: S.dcol && S.dcol.tap && S.onDRowTap && S.dcol.want && S.dcol.want.length ? S.dcol.want[0] : null,
      probe: S.hops && !S.got.has("found") ? (S.hops.lines.find(l => l.probe && l.probe.drag) || {}).id || null : null,
      iline: S.iline && S.iline.tap && S.onILineTap && S.iline.want && S.iline.want.length ? S.iline.want[0] : null,
      curve: S.curve && S.curve.tap && S.onCurveTap && S.curve.want && S.curve.want.length ? String(S.curve.want[0]) : null,
      seq: S.seq && S.seq.tap && S.onSeqTap && S.seq.want && S.seq.want.length ? S.seq.want[0] : null,
      fm: S.fmach && S.fmach.tap && S.onFmTap && S.fmach.want && S.fmach.want.length ? S.fmach.want[0] : null,
      // a graph drag, as world points to move the finger through: a trace along its line, the ruler's end
      // turned onto the tangent, a handle pulled to S.vals.handleWant
      mover: S.graph && S.graph.move && S.graph.move.open && !S.graph.move.auto ? true : null,
      gdrag: (() => {
        const G = S.graph
        if (!G || !S.onGraphDrag || S.got.has("dragged")) return null
        if (G.trace && G.trace.u < 1) {
          const l = G.lines.find(x => x.id === G.trace.line)
          if (!l) return null
          const n = 40, out = []
          for (let i = 0; i <= n; i++) { const k = Math.min(l.pts.length - 1, Math.round((i / n) * (l.pts.length - 1))); out.push(l.pts[k]) }
          return out
        }
        // the student's own pen: the first piece of the curve that isn't drawn yet
        if (G.pen && G.pen.open) {
          const l = G.pen.runs.find((_, i) => !G.pen.got.some(g => g.piece === i)), n = 36
          return l ? Array.from({ length: n + 1 }, (_, i) => l[Math.round((i / n) * (l.length - 1))]) : null
        }
        if (G.ruler && G.ruler.turn && G.ruler.m !== G.ruler.want) {
          const R = G.ruler, out = []
          for (let i = 0; i <= 16; i++) { const m = R.m + ((R.want - R.m) * i) / 16; out.push([R.at[0] + R.len, R.at[1] + m * R.len]) }
          return out
        }
        if (G.handle && S.vals.handleWant !== undefined && Math.abs(G.handle.y - S.vals.handleWant) > 1e-6) {
          const H = G.handle, out = []
          for (let i = 0; i <= 12; i++) out.push([H.x, H.y + ((S.vals.handleWant - H.y) * i) / 12])
          return out
        }
        return null
      })(),
      // a point to drag (Unit 3): to where dragWant says, or (a beat to play with) about a little
      pdrag: (() => {
        const G = S.graph
        if (!G || !S.onPtDrag || S.got.has("dragged")) return null
        const drags = G.pts.filter(p => p.drag)
        if (!drags.length) return null
        const line = (p, x, y, n = 14) => { const out = []; for (let i = 0; i <= n; i++) out.push([p.x + ((x - p.x) * i) / n, p.y + ((y - p.y) * i) / n]); return out }
        if (G.dragWant) {
          for (const [id, w] of Object.entries(G.dragWant)) {
            const p = drags.find(q => q.id === id)
            if (!p) continue
            const [x, y] = w.split(",").map(Number)
            if (Math.abs(p.x - x) < 1e-9 && Math.abs(p.y - y) < 1e-9) continue
            return line(p, x, y)
          }
          return null
        }
        if (S.got.has("played")) return null
        const p = drags[0]
        return [[p.x, p.y], [p.x + 0.5, p.y + 1], [p.x + 1, p.y + 2], [p.x + 0.5, p.y + 1], [p.x, p.y - 1], [p.x, p.y]]
      })(),
      // a part of the figure to drag: from its middle to where it fits
      fdrag: S.onFigDrop && window.__beatApi.figDrag ? window.__beatApi.figDrag(S) : null,
      // the end of a tile to drag
      pull: S.onPull && window.__beatApi.pullTo ? window.__beatApi.pullTo(S) : null,
      // a graph tap: "x,y" a place on the grid, "line:seg" the middle of a section, else an area's middle
      graph: (() => {
        const G = S.graph
        if (!G || !G.tap || !S.onGraph || !G.want || !G.want.length) return null
        const w = G.want[0]
        if (w.includes(",")) return w.split(",").map(Number)
        if (w.includes(":")) { const [id, k] = w.split(":"); const l = G.lines.find(x => x.id === id); if (!l) return null; const a = l.pts[+k], b = l.pts[+k + 1]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }
        const A = G.areas.find(x => x.id === w)
        return A ? [A.pts.reduce((t, q) => t + q[0], 0) / A.pts.length, A.pts.reduce((t, q) => t + q[1], 0) / A.pts.length] : null
      })(),
    }
  })
  /** Do one thing the board asks for; false when it asks for nothing this helper knows. */
  const act = async () => {
    const L = await look()
    if (L.inp) { await type(L.inp.typed); return true }
    if (L.ch !== null && L.ch !== undefined) { await pick(L.ch < 0 ? 0 : L.ch); return true }
    if (L.tree && L.tree.length) {
      const nd = L.tree[0]
      await tapNode(nd.id)
      if (!isPrime(nd.v)) { const a = smallestFactor(nd.v); await type(`${a}\n${nd.v / a}`); await sleep(900) }
      return true
    }
    if (L.venn) {
      for (const it of L.venn) {
        if (it.at !== "A") continue
        if (L.venn.some(x => x.at === "B" && x.tex === it.tex)) { await vennDrop(it.id, "M"); return true }
      }
      return false
    }
    if (L.lists) {
      const [a, b] = L.lists.rows
      const n = a.nums.find(x => b.nums.includes(x) && !L.lists.ring.includes(`a:${x}`))
      if (n !== undefined) { await tapList("a", n); return true }
      return false
    }
    if (L.pt) {
      const hcf = /HCF/.test(L.pt.kind || "")
      const k = L.pt.set.findIndex(x => !x)
      if (k < 0) return false
      const es = L.pt.rows.map(r => r[k])
      const want = hcf ? Math.min(...es) : Math.max(...es)
      await pcell(es.indexOf(want), k)
      return true
    }
    if (L.flip) { await tapAtom("qo"); return true }
    if (L.strip) { await tapStrip(L.strip); return true }
    if (L.nest && L.nest.length) { await nestDrop(L.nest[0].id, L.nest[0].want); return true }
    if (L.atom) { await tapAtom(L.atom); return true }
    if (L.line) { await tapLine(L.line.line, L.line.v); return true }
    if (L.bar) { await tapPart(L.bar, 0); return true }
    if (L.xcell) { await tapXCell(L.xcell); return true }
    if (L.block) { const [r, i] = L.block.split(":"); await tapBlock(r, +i); return true }
    if (L.year) { const [c, j] = L.year.split(":"); await tapYear(c, +j); return true }
    if (L.setDrag) { await setDrop(L.setDrag.id, L.setDrag.want); return true }
    if (L.region !== null && L.region !== undefined) { await tapRegion(L.region); return true }
    if (L.setItem) { await tapSetItem(L.setItem); return true }
    if (L.probe) { await sweep(L.probe); return true }
    if (L.tile) { const p = await api("tileAt", L.tile); if (!p) return false; await tap(p[0], p[1]); await sleep(700); return true }
    if (L.cross) { const d = await api("crossDrop"); if (!d) return false; await drag(d[0], d[1], 20); await sleep(900); return true }
    if (L.scalePt) { await tapScalePt(L.scalePt); return true }
    if (L.level !== null && L.level !== undefined) { await dragLevel(L.level); return true }
    if (L.drow) { await tapDRow(L.drow); return true }
    if (L.curve) { const p = await api("curveAt", L.curve); if (!p) return false; await tap(p[0], p[1]); await sleep(700); return true }
    if (L.seq) { const p = await api("seqAt", L.seq); if (!p) return false; await tap(p[0], p[1]); await sleep(700); return true }
    if (L.graph) { const p = await api("graphAt", L.graph[0], L.graph[1]); if (!p) return false; await tap(p[0], p[1]); await sleep(700); return true }
    if (L.pdrag) {
      const pts = []
      for (const q of L.pdrag) { const p = await api("graphAt", q[0], q[1]); if (p) pts.push(p) }
      if (pts.length < 2) return false
      await path(pts); await sleep(1100); return true
    }
    if (L.fdrag) { await drag(L.fdrag.from, L.fdrag.to, 24); await sleep(1100); return true }
    if (L.pull) { await drag(L.pull.from, L.pull.to, 24); await sleep(900); return true }
    if (L.mover) {
      // a hand that follows the line to match, in time with the clock
      let a = await api("moveAim")
      if (!a || a.over) { await sleep(400); return true }
      await press(a.p[0], a.p[1])
      for (const t0 = now(); now() - t0 < 20000 && a && !a.over; a = await api("moveAim")) { await moveTo(a.p[0], a.p[1]); await sleep(40) }
      await release(); await sleep(900); return true
    }
    if (L.gdrag) {
      const pts = []
      for (const q of L.gdrag) { const p = await api("graphAt", q[0], q[1]); if (p) pts.push(p) }
      if (pts.length < 2) return false
      await path(pts); await sleep(900); return true
    }
    if (L.iline) { const p = await api("ilineAt", L.iline); if (!p) return false; await tap(p[0], p[1]); await sleep(700); return true }
    if (L.fm) { const p = await api("fmAt", L.fm); if (!p) return false; await tap(p[0], p[1]); await sleep(700); return true }
    return false
  }
  // ── the open board ──
  const ON = { "²": "x²", "^": "xⁿ", "}": "xⁿ", "√": "sqrt", "∛": "cbrt", "∨": "or", "±": "±", "\n": "Check" }, REAL = { "−": "-", "÷": "/", "×": "*", "\n": "Enter" }
  /** Writes a line in the empty outline and sends it: real keys, and the keypad on a phone (and for what a keyboard has no key for). */
  const writeLine = async line => {
    const ks = [], v = await keysFor(page, line)
    for (let i = 0; i < v.length; i++) {
      if (v[i] === "{") continue
      if (v[i] === "³") { ks.push("^", "3", "}"); continue }
      ks.push(v[i])
      // (a root opens its own bracket)
      if ((v[i] === "√" || v[i] === "∛") && v[i + 1] === "(") i++
    }
    for (const k of [...ks, "\n"]) {
      if (TOUCH || (ON[k] && k !== "\n")) await tapSel(keyOn(ON[k] || k))
      // (a keyboard has no key for these: < and then = makes ≤)
      else if (k === "≤" || k === "≥") { await page.keyboard.press(k === "≤" ? "<" : ">"); await page.keyboard.press("=") }
      else await page.keyboard.press(REAL[k] || k)
      await sleep(30)
    }
  }
  const board = () => page.evaluate(() => {
    const S = window.__beatScene, P = S.page, i = S.input
    if (!P) return null
    return {
      n: P.lines.length - P.own, lines: P.lines, model: P.kind.model, typed: i ? i.value : "", state: i && i.state, asked: P.asked, guide: P.guide, mark: P.mark, marking: P.marking, done: P.done, finished: P.finished,
      ready: !!(P.open && i && S.vis.keypad.t > 0.5 && S.vis.keypad.v > 0.9 && !P.settle && !P.marking && !P.done && !P.hinting && !P.slip && i.state !== "right"),
      answer: S.choice && S.choice.state === "idle" && S.vis.chips.v > 0.9 ? S.choice.answer : null, picks: S.choice ? S.choice.options.length : 0, taps: P.taps.map(t => t.ids),
      says: S.voice ? S.voice.text : "",
    }
  })
  /** The line with one thing changed that makes it wrong. */
  const spoilt = v => { const i = v.search(/[+−](?=[^+−]*$)/); return i > 0 && /[\da-zA-Z)²]/.test(v[i - 1]) ? v.slice(0, i) + (v[i] === "+" ? "−" : "+") + v.slice(i + 1) : (/\d/.test(v) ? v.replace(/\d(?=\D*$)/, d => String((Number(d) + 1) % 10)) : /k/.test(v) ? v.replace(/k[÷×]?/, "") : `${v}+1`) }
  /** A question on the open board, from its first line to its arrow. */
  const playOpen = async (id, ms = 150000) => {
    const t0 = now(), slips = !!process.env.SLIPS
    let tapped = 0, taps = "", opened = 0, slipped = !slips, picked = false
    while (now() - t0 < ms) {
      const s = await board()
      if (!s) { await sleep(150); continue }
      if (s.finished) { await next(); return true }
      if (s.answer !== null) {
        // (the first time, a wrong choice before the right one)
        if (!picked && s.answer >= 0) { picked = true; await pick(s.answer === 0 ? 1 : 0); const w = await board(); await expect(w.says !== s.says, "a wrong choice got no word") }
        await pick(s.answer < 0 ? 0 : s.answer)
        await sleep(300)
        continue
      }
      if (s.taps.length) {
        const k = JSON.stringify(s.taps)
        if (k !== taps) { taps = k; tapped = 0 }
        const p = await api("pageAt", s.taps[tapped++ % s.taps.length])
        if (p) await tap(p[0], p[1])
        await sleep(500)
        continue
      }
      if (!s.ready) { opened = 0; await sleep(120); continue }
      await ownPress()
      // done together: the board asks about each line first
      if (s.guide && !s.asked && !s.typed) { opened ||= now(); if (now() - opened < 5000) { await sleep(150); continue } }
      if (s.mark && s.n >= s.model.length) { await tapSel('[class*=ctaWrap] button[aria-label="Mark my working"]'); await sleep(600); continue }
      if (s.typed) { await startOver(page); await sleep(60); if ((await board()).typed) for (let i = 0; i < s.typed.length; i++) await page.keyboard.press("Backspace") }
      if (!slipped && !s.guide) {
        slipped = true
        await writeLine(spoilt(s.model[s.n]))
        await sleep(500)
        const w = await board()
        if (s.mark) { await tapSel('[class*=ctaWrap] button[aria-label="Mark my working"]'); await sleep(3400) }
        else await expect(w.state === "wrong" && w.says, `the wrong line ${spoilt(s.model[s.n])} got ${w.state}: ${w.says}`)
        continue
      }
      await writeLine(s.model[s.n])
      const t1 = now()
      while (now() - t1 < 9000) { const w = await board(); if (w.done || w.n > s.n) break; if (w.state === "wrong") { fail(`${id}: the model line ${s.model[s.n]} was refused (${w.says})`); return false } await sleep(80) }
    }
    fail(`could not finish ${id}`)
    return false
  }
  /** A wrong line on the open board: taken as wrong, with these words where the phrase is. */
  const openSlip = async (line, re) => {
    const t0 = now()
    while (now() - t0 < 30000) { const s = await board(); if (s && s.ready) break; await sleep(120) }
    const s = await board()
    if (s && s.typed) { await startOver(page); await sleep(60); if ((await board()).typed) for (let i = 0; i < s.typed.length; i++) await page.keyboard.press("Backspace") }
    await writeLine(line); await sleep(600)
    const w = await board()
    await expect(w && w.state === "wrong" && re.test(w.says), `the wrong line ${line} got ${w && w.state}, not ${re}: ${w && w.says}`)
  }
  /** Do the one thing a beat asks for, and hear what is said about it before the lesson moves on. */
  const thenSays = async (re, what) => { await act(); await sleep(500); await voiceLike(re, what) }
  /** Solve a doing beat: act until it moves on (a playing beat: its arrow). */
  const solve = async (id, ms = 60000) => {
    const t0 = now()
    while (now() - t0 < ms) {
      if ((await idNow()) !== id) return true
      const did = await act()
      if (!did) {
        // nothing left to do: a playing beat offers its arrow, a doing beat moves on by itself
        if (await moved(id, 4000)) return true
        const cta = await page.$("[class*=ctaWrap] button")
        if (cta) { await next(); return true }
      }
    }
    fail(`could not finish ${id}`)
    return false
  }

  const ctx = { ...T, openSlip, playOpen, thenSays, at, moved, stroke, st, type, slip, tapGraphAt, notYet, noteLike, voiceLike, tapStrip, tapXCell, tapBlock, tapYear, setDrop, tapRegion, tapSetItem, tapScalePt, dragLevel, tapDRow, sweep, nestDrop, tapAtom, tapSeqCell, tapCell, tapLine, tapList, tapPart, tapNode, pcell, rows, pick, vennDrop, solve, act, look, sleep }
  const FROM = +(process.env.FROM || 1)
  for (const b of beats.slice(FROM - 1)) {
    // (a question only for a student who slipped)
    if (b.skip) { await sleep(400); if ((await idNow()) !== b.id) continue }
    if (!(await at(b.id))) break
    if (process.env.VERBOSE) console.log("beat", b.id)
    if (special[b.id]) { await special[b.id](ctx, b.id); continue }
    if (b.id === "end") { await sleep(3400); await expect(!!(await page.$("[class*=ctaWrap] button")), "no Finish"); break }
    if (b.open) { await playOpen(b.id); continue }
    if (b.cta !== undefined && !b.done) { await next(); continue }
    await solve(b.id)
  }
  await Promise.race([T.finish(), real(5000)])
  process.exit(0)
}

module.exports = { playNumber, isPrime, smallestFactor, sleep }
