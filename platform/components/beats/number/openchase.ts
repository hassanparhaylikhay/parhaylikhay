/**
 * An angle question on the open board: the student taps any angle they can
 * find, writes its size, and says why. Each one they find is written in the
 * figure and on the page with its reason, as the exam wants it, until they
 * reach the angle that was asked for.
 *
 * The order is theirs, and so is the rule: chase.ts knows every fact in the
 * figure. A wrong size is read for the mistake that makes it, and the angles
 * it came from are lit.
 */

import { type AngleFig, type Fact, type RuleId, factsOf, gives, wayTo } from "./chase"
import { type GeoSpec, geo, geoLit, geoTex, isReflex, sizeOf } from "./geo"
import { type Hint, type Judged, type Kind, padFor } from "./openkind"
import type { Q } from "./open-kit"
import { hush, openLine, recOf, speak, wrongNow } from "./openboard"
import { asHint } from "./openfunc"
import type { Part } from "./openwords"
import { parse, value, tex } from "./openmath"
import { roomCol } from "./kit"
import { dist } from "../geometry"
import { type Scene, GREEN, PINK, choose, show } from "./scene"

const D = "^\\circ"
const nm = (v: number) => String(Number(v.toFixed(1)))
/** An angle's name in a sentence, and in a line of working. */
export const said = (id: string) => `angle $${id.slice(0, 3)}$`
const inLine = (id: string) => `${isReflex(id) ? "\\text{reflex }" : ""}\\angle ${id.slice(0, 3)}`
const both = (ids: string[]) => ids.map(i => `$${i.slice(0, 3)}$`).join(" and ")

interface Rule { /** on a button, and beside the line */ name: string; /** the whole reason, as the exam wants it */ full: string }
export const RULES: Record<RuleId, Rule> = {
  vert: { name: "vertically opposite", full: "Vertically opposite angles are equal." },
  line: { name: "straight line", full: `Angles on a straight line add up to $180${D}$.` },
  point: { name: "round a point", full: `Angles round a point add up to $360${D}$.` },
  parts: { name: "parts of an angle", full: "The parts make the whole angle." },
  alt: { name: "alternate", full: "Alternate angles are equal." },
  corr: { name: "corresponding", full: "Corresponding angles are equal." },
  coint: { name: "co-interior", full: `Co-interior angles add up to $180${D}$.` },
  tri: { name: "triangle", full: `Angles in a triangle add up to $180${D}$.` },
  iso: { name: "isosceles triangle", full: "An isosceles triangle has two equal angles." },
  equi: { name: "equilateral triangle", full: `Each angle of an equilateral triangle is $60${D}$.` },
  ext: { name: "exterior angle", full: "The exterior angle is the two far angles together." },
  poly: { name: "quadrilateral", full: `Angles in a quadrilateral add up to $360${D}$.` },
  semi: { name: "semicircle", full: `The angle in a semicircle is $90${D}$.` },
  centre: { name: "angle at the centre", full: "At the centre it's twice the one at the circumference." },
  same: { name: "same segment", full: "Angles in the same segment are equal." },
  cyc: { name: "cyclic quadrilateral", full: `Opposite angles of a cyclic quadrilateral add up to $180${D}$.` },
  tan: { name: "tangent and radius", full: `A tangent meets the radius at $90${D}$.` },
  altseg: { name: "alternate segment", full: "That's the alternate segment theorem." },
  tans: { name: "equal tangents", full: "Tangents from one point are equal, so these angles match." },
  mid: { name: "middle of a chord", full: `The line from $O$ to the middle of a chord meets it at $90${D}$.` },
  chords: { name: "equal chords", full: "Equal chords make equal angles at the centre." },
}
/** The shape a rule goes by, for the reasons that are wrong. */
const LOOK: Partial<Record<RuleId, string>> = {
  alt: "Alternate angles make a Z. Look again.", corr: "Corresponding angles make an F. Look again.", coint: "Co-interior angles make a C. Look again.",
  vert: "Those are opposite each other where two lines cross.", line: "That needs angles side by side on a straight line.", point: "That goes all the way round a point.",
  tri: "That needs all three angles of a triangle.", iso: "That needs a triangle with two equal sides.", equi: "That needs three equal sides.", poly: "That needs all the angles of a four-sided shape.",
  semi: "That's for the angle opposite a diameter.", centre: "That needs an angle at the centre.", same: "That needs two angles on the same arc, both on the circle.", cyc: "That needs all four corners on the circle.",
  tan: "That needs a tangent and a radius that meet.", altseg: "That needs a tangent and a chord.", ext: "That needs a side carried on past a corner.", tans: "That needs two tangents from one point.", mid: "That needs a line to the middle of a chord.", chords: "That needs two equal chords.",
}

export interface ChaseQ {
  fig: AngleFig
  /** anything drawn besides its lines, circle and marks */
  draw?: Partial<GeoSpec>
  /** what the question gives: each angle and its size, as it is written in the figure (null: known, and drawn as a square corner) */
  given: Record<string, number | null>
  /** the angle asked for (or a few, in order), and what the question calls it: { ABC: "x" } (printed as x°, so x itself is a number) */
  find: string | string[]
  call?: Record<string, string>
  /** the rules this lesson is about: they are used first, and offered as reasons */
  like: RuleId[]
  /** said at the end */
  end?: string
}

const lineOf = (id: string, rule: string, v: string) => `${id}|${rule}|${v}`
export const readLine = (l: string) => { const [id, rule, v] = l.split("|"); return { id, rule: rule as RuleId, v } }
const plain = (v: string) => /^[\d.]+$/.test(v)

/** The kind of an angle question, and its figure. */
export function chaseKind(C: ChaseQ): Kind & { chase: ChaseQ; facts: Fact[] } {
  const fs = factsOf(C.fig), wants = Array.isArray(C.find) ? C.find : [C.find], size = (id: string) => Number(sizeOf(C.fig.at, id).toFixed(2))
  // (a hint goes by the rules of this lesson where they are enough)
  const liked = fs.filter(f => f.rule === "parts" || C.like.includes(f.rule))
  const call = (id: string) => C.call?.[id]
  const spoken = (id: string) => (call(id) ? `$${call(id)}$` : said(id))
  const knownOf = (lines: string[]) => new Set([...Object.keys(C.given), ...lines.map(l => readLine(l).id)])
  /** the next few steps for a student with these lines */
  const wayOf = (lines: string[]) => { const have = knownOf(lines), next = wants.find(w => !have.has(w)); return next ? (wayTo(liked, have, next, C.like) ?? wayTo(fs, have, next, C.like)) : null }
  const model: string[] = []
  for (let n = 0; n < 12; n++) { const w = wayOf(model); if (!w) break; model.push(lineOf(w[0].id, w[0].f.rule, nm(size(w[0].id)))) }
  const ends = C.end ?? `Yes, ${wants.map(w => (call(w) ? `$${call(w)} = ${nm(size(w))}$` : `${wants.length > 2 ? `$${w.slice(0, 3)}$` : said(w)} is $${nm(size(w))}${D}$`)).join(", ").replace(/, (?=[^,]*$)/, " and ")}.`
  const light = (f: Fact, id: string | null) => (S: Scene) => geoLit(S, f.terms.map(t => t[1]).filter(x => x !== id), f.trace, f.closed)

  // ── a wrong size ──
  const slipOf = (id: string, v: number, lines: string[]): { say: string; f?: Fact; rule?: RuleId } => {
    const have = knownOf(lines), now = gives(fs, have, id), right = size(id), is = (x: number) => Math.abs(v - x) < 0.06
    for (const f of now) {
      const rest = f.terms.filter(t => t[1] !== id), ks = rest.map(t => size(t[1])), sum = ks.reduce((a, b) => a + b, 0), R = RULES[f.rule]
      const adds = f.terms.every(t => t[0] === 1) && rest.length > 0, me = f.terms.find(t => t[1] === id)![0]
      const names = both(rest.map(t => t[1]))
      if (adds) {
        if (rest.length > 1 && is(sum)) return { say: `You've added them. Now take that from $${f.sum}${D}$.`, f, rule: f.rule }
        if (rest.length === 1 && is(ks[0])) return { say: `These two aren't equal. They add up to $${f.sum}${D}$.`, f, rule: f.rule }
        if (rest.length > 1) for (const [i, k] of ks.entries()) if (is(f.sum - k)) return { say: `Take away ${said(rest[i ? 0 : 1][1])} too.`, f, rule: f.rule }
        for (const s of [90, 180, 360, 540]) if (s !== f.sum && is(s - sum)) return { say: f.rule === "tri" || f.rule === "line" || f.rule === "point" || f.rule === "poly" || f.rule === "cyc" ? `They add up to $${f.sum}${D}$, not $${s}${D}$.` : R.full, f, rule: f.rule }
      } else if (f.rule === "iso" || f.rule === "tans") {
        const base = f.terms.find(t => t[0] === 2)
        if (base) {
          if (me === 2) {
            if (is(180 - ks[0])) return { say: "That's both equal angles together. Share it between them.", f, rule: f.rule }
            if (is(ks[0])) return { say: "The equal angles are opposite the equal sides.", f, rule: f.rule }
            if (is(ks[0] / 2)) return { say: `Take it from $180${D}$ first. Then halve.`, f, rule: f.rule }
          } else {
            if (is(180 - ks[0])) return { say: "Take away both of the equal angles.", f, rule: f.rule }
            if (is(ks[0])) return { say: "This one isn't one of the two equal angles.", f, rule: f.rule }
            if (is(2 * ks[0])) return { say: `You've added them. Now take that from $180${D}$.`, f, rule: f.rule }
          }
        } else if (is(180 - ks[0]) || is(180 - 2 * ks[0])) return { say: "These two are opposite the equal sides, so they match.", f, rule: f.rule }
      } else if (f.rule === "centre") {
        if (is(ks[0]) || is(2 * right) || is(right / 2) || is(180 - ks[0])) return { say: me === 1 ? "The angle at the centre is twice the one on the circle." : "The angle on the circle is half the one at the centre.", f, rule: f.rule }
        if (is(360 - ks[0])) return { say: "That's the way round the centre. Halve the angle on the same arc.", f, rule: f.rule }
        if (is((360 - ks[0]) / 2)) return { say: "Use the angle at the centre on the same arc.", f, rule: f.rule }
      } else if (f.rule === "parts") {
        if (rest.some((t, i) => is(ks[i]))) return { say: me === 1 ? "That's only one part. Add the other one." : "Take one part away from the whole.", f, rule: f.rule }
        if (me === -1 && is(sum)) return { say: "This is a part of the big one. Take away, don't add.", f, rule: f.rule }
        if (me === 1 && ks.length === 2 && is(Math.abs(ks[0] - ks[1]))) return { say: "This angle is both parts together. Add them.", f, rule: f.rule }
      } else if (rest.length === 1 && (is(180 - ks[0]) || is(90 - ks[0]) || is(ks[0] / 2) || is(2 * ks[0]))) return { say: `${R.full.replace(/ are equal\.$/, " are equal,").replace(/theorem\.$/, "theorem,")} so it's the same as ${names}.`, f, rule: f.rule }
      else if (!rest.length) return { say: R.full, f, rule: f.rule }
    }
    // half (or twice) of the wrong angle at the centre, before the right one is there
    for (const f of fs) if (f.rule === "centre" && f.terms.some(t => t[1] === id) && !now.includes(f)) {
      const c = f.terms[0][1], rim = f.terms[1][1]
      if (rim === id && is((360 - size(c)) / 2)) return { say: isReflex(c) ? "That's half of the wrong one. It needs the reflex angle at the centre." : "Use the angle at the centre on the same arc.", f, rule: f.rule }
    }
    // the size of another angle in the figure
    const other = [...have].find(k => k !== id && Math.abs(size(k) - v) < 0.06)
    if (now[0] && Math.abs(v - right) <= 3) return { say: "Nearly. Work it out again.", f: now[0], rule: now[0].rule }
    if (now[0] && Math.abs(v - right) % 10 < 0.01 && Math.abs(v - right) <= 100) return { say: "Right idea. Check your adding and taking away.", f: now[0], rule: now[0].rule }
    if (other) return { say: `That's ${said(other)}. You tapped ${said(id)}.`, f: now[0], rule: now[0]?.rule }
    if (now[0]) return { say: RULES[now[0].rule].full, f: now[0], rule: now[0].rule }
    return { say: "You need another angle first. Which one can you find?" }
  }

  const K: Kind & { chase: ChaseQ; facts: Fact[] } = {
    chase: C, facts: fs, aim: null,
    first: [], vars: [], ops: [], keys: padFor([], ["×", "÷"], "", true), model, half: [3, 3.6],
    longest: [`The equal angles are opposite the equal sides.`, "The angle at the centre is twice the one on the circle.", ends],
    tag: (_lines, line) => { const id = line ? readLine(line).id : K.aim; return id ? (call(id) ?? inLine(id)) : null },
    face: line => { const { id, v } = readLine(line), n = parse(v), o = call(id) ? "" : D; return plain(v) || !n ? `${v}${o}` : `${tex(n)} = ${nm(value(n, {}))}${o}` },
    nameOf: (lines, k) => { const r = readLine(lines[k]).rule; return r === "parts" ? null : RULES[r].name },
    judge: (typed, lines): Judged => {
      // (the tests send the whole line, with its angle and reason)
      const whole = typed.includes("|") ? readLine(typed) : null, id = whole?.id ?? K.aim!, v0 = whole?.v ?? typed, n = parse(v0)
      if (!n) return { k: "calm", say: "That line isn't finished yet." }
      const v = value(n, {}), done = wants.every(w => w === id || knownOf(lines).has(w))
      if (Math.abs(v - size(id)) < 0.06) return { k: "right", v: typed, say: "Yes.", done }
      const s = slipOf(id, v, lines)
      return { k: "wrong", slip: { kind: s.rule ?? "angle", say: s.say, what: s.rule ? RULES[s.rule].name.replace(/^(alternate|corresponding|co-interior)$/, "$1 angles") : "which angle to find first", fresh: "line" }, show: (S, then) => { if (s.f) light(s.f, id)(S); then(S) } }
    },
    wait: S => {
      const P = S.page!, G = S.geo!, first = P.lines.length === 0
      K.aim = null
      G.picked = null
      G.tap = C.fig.angles
      G.onTap = tapped
      P.quiet = S.time
      const left = wants.find(w => !knownOf(P.lines).has(w))
      speak(S, first ? "Tap an angle you can find." : left && gives(fs, knownOf(P.lines), left).length ? `Now can you find ${spoken(left)}?` : "Which angle can you find next?")
    },
    why: (S, v, go) => {
      const P = S.page!, id = K.aim!, have = knownOf(P.lines), now = gives(fs, have, id), any = fs.filter(f => f.terms.some(t => t[1] === id))
      const keep = (rule: RuleId) => go(lineOf(id, rule, v))
      geoTex(S, id, `${nm(size(id))}${D}`, GREEN)
      const good = now.find(f => C.like.includes(f.rule)) ?? now[0] ?? any[0]
      // (an angle put together from its parts needs no reason)
      if (!good || good.rule === "parts") { keep("parts"); return }
      // the wrong reasons are ones from this figure where there are any
      const works = new Set(now.map(f => f.rule)), later = new Set(any.map(f => f.rule)), here = [...new Set(fs.map(f => f.rule))]
      const near: RuleId[] = ["alt", "corr", "coint", "vert", "line"].includes(good.rule) ? ["corr", "alt", "coint", "vert"] : ["mid", "chords"].includes(good.rule) ? ["chords", "tan", "mid", "centre", "iso"] : ["same", "centre", "cyc", "semi", "altseg", "tan", "tans"].includes(good.rule) ? ["same", "centre", "cyc", "altseg", "semi", "tan"] : ["tri", "line", "iso", "point", "vert"]
      const wrong = [...near.filter(r => here.includes(r)), ...here, ...near].filter((r, i, a) => !works.has(r) && r !== "parts" && r !== "ext" && r !== "point" && a.indexOf(r) === i).slice(0, 2)
      const at = (P.lines.length + id.charCodeAt(0)) % (wrong.length + 1), all: RuleId[] = [...wrong]
      all.splice(at, 0, good.rule)
      speak(S, "Why? Pick the reason.")
      show(S, ["board", "eq", "chips", ...S.keepUp ?? []])
      choose(S, all.map(r => RULES[r].name.replace(/^./, c => c.toUpperCase())), at, (S2, i, ok) => {
        if (!ok) {
          P.turn++
          recOf(S2, P.key)?.slips.push({ kind: "reason", tex: "", what: "picking the reason" })
          light(good, null)(S2)
          speak(S2, later.has(all[i]) ? "That's with an angle you haven't found yet." : LOOK[all[i]] ?? "Look at the lines again.")
          return
        }
        light(good, null)(S2)
        speak(S2, RULES[good.rule].full)
        S2.timers.push({ at: S2.time + 2.1, fn: S3 => { if (S3.page === P && P.asking) { S3.choice = null; keep(good.rule) } } })
      })
    },
    kept: (S, lines) => { for (const l of lines) { const { id } = readLine(l); geoTex(S, id, `${nm(size(id))}${D}`, GREEN) } },
    hintOf: lines => {
      const way = wayOf(lines), have = knownOf(lines), mine = K.aim && gives(fs, have, K.aim)
      const step = mine && mine.length ? { id: K.aim!, f: mine.find(f => C.like.includes(f.rule)) ?? mine[0] } : way?.[0]
      if (!step) return null
      const h = asHint([askOf(step.f, step.id)], K.aim === step.id ? "Now write its size." : `Now tap ${spoken(step.id)}, and write its size.`)
      return h && ({ ...h, show: (S: Scene) => { light(step.f, null)(S) } } as Hint)
    },
    // the angle is chosen for them, and their line started
    begin: lines => {
      const way = wayOf(lines)
      if (!way) return null
      const { id, f } = way[0], add = f.terms.every(t => t[0] === 1) && f.terms.length > 1
      K.aim = id
      return { v: add ? `${f.sum}−` : f.rule === "centre" ? (f.terms.find(t => t[1] === id)![0] === 1 ? "2×" : "") : "" }
    },
    prove: (S, done) => { speak(S, ends); S.timers.push({ at: S.time + 2.2, fn: done }) },
  }
  const pickAngle = (S: Scene, id: string, text = "") => {
    K.aim = id
    S.geo!.picked = id
    openLine(S, text)
  }
  function tapped(S: Scene, id: string) {
    const P = S.page!
    if (P.done || P.asking || P.settle || P.marking) return
    P.quiet = S.time
    if (knownOf(P.lines).has(id)) { if (!P.hinting) speak(S, `You know that one. It's $${nm(size(id))}${D}$.`); return }
    if (id === K.aim) return
    const on = S.geo && { lit: S.geo.lit, trace: S.geo.trace }, hinted = P.hinting
    if (hinted && S.choice && S.choice.state !== "right") return
    hush(S)
    if (S.geo && on) Object.assign(S.geo, on)
    pickAngle(S, id)
    speak(S, `How big is ${spoken(id)}?`)
  }
  // a second hint: the board chooses the angle and starts its line
  K.hint = S => {
    const P = S.page!
    if (P.asked < 2 || wrongNow(S)) return false
    const b = K.begin(P.lines, null), way = wayOf(P.lines)
    if (!b || !way) return false
    hush(S)
    pickAngle(S, way[0].id, b.v)
    light(way[0].f, way[0].id)(S)
    speak(S, b.v ? "I've started the line for you. Now finish it." : "It comes from the angle I've lit. Write its size.")
    return true
  }
  return K
}

/** A smaller question about the fact that gives an angle. */
function askOf(f: Fact, id: string): Part {
  const equal = { t: "They're equal", say: "" }, adds = (n: number) => `They add up to $${n}${D}$`
  const pair = (say: string, isEqual: boolean, yes: string, no: string): Part => ({ say, right: isEqual ? equal.t : adds(180), wrong: [{ t: isEqual ? adds(180) : equal.t, say: no }], yes })
  switch (f.rule) {
    case "alt": return pair("These two make a Z. What do you know about them?", true, "Yes. Alternate angles are equal.", "That's for a C shape. This is a Z.")
    case "corr": return pair("These two make an F. What do you know about them?", true, "Yes. Corresponding angles are equal.", "That's for a C shape. This is an F.")
    case "coint": return pair("These two make a C. What do you know about them?", false, `Yes. Co-interior angles add up to $180${D}$.`, "That's for a Z or an F. This is a C.")
    case "vert": return pair("These two are opposite each other. What do you know?", true, "Yes. Vertically opposite angles are equal.", "That's for angles side by side on a line.")
    case "line": return { say: "What do angles on a straight line add up to?", right: `$180${D}$`, wrong: [{ t: `$360${D}$`, say: "That's all the way round. A line is half of it." }], yes: `Yes, $180${D}$.` }
    case "point": return { say: "What do angles round a point add up to?", right: `$360${D}$`, wrong: [{ t: `$180${D}$`, say: "That's a straight line. This goes all the way round." }], yes: `Yes, $360${D}$.` }
    case "tri": return { say: "What do a triangle's angles add up to?", right: `$180${D}$`, wrong: [{ t: `$360${D}$`, say: "That's a shape with four sides." }], yes: `Yes, $180${D}$.` }
    case "poly": { const n = f.sum / 180 + 2; return { say: `What do the angles of this shape add up to?`, right: `$${f.sum}${D}$`, wrong: [{ t: `$${f.sum - 180}${D}$`, say: `It has $${n}$ sides, so it splits into $${n - 2}$ triangles.` }], yes: `Yes, $${f.sum}${D}$.` } }
    case "ext": return { say: "What makes the angle outside the triangle?", right: "The two far angles together", wrong: [{ t: "The angle next to it", say: `Those two make a straight line, so they add up to $180${D}$.` }], yes: "Yes. Add the two far ones." }
    case "equi": return { say: "All three sides are equal. What about the angles?", right: "All equal too", wrong: [{ t: "Only two are equal", say: "That's when two sides are equal." }], yes: `Yes. They share $180${D}$.` }
    case "iso": case "tans": {
      const base = f.terms.find(t => t[0] === 2), eq = f.terms.length === 2 && !base
      if (eq) return { say: f.rule === "tans" ? "These two sides are tangents from one point. What follows?" : "Two sides are equal. What about these angles?", right: "They're equal too", wrong: [{ t: `They add up to $180${D}$`, say: "Opposite the equal sides, the angles match." }], yes: "Yes, they match." }
      return base![1] === id
        ? { say: "Two angles here are equal. How do you find one?", right: `Take from $180${D}$, then halve`, wrong: [{ t: "Halve this angle", say: `The two equal ones share what's left of $180${D}$.` }], yes: "Yes. They share what's left." }
        : { say: "Two angles here are equal. How do you find the third?", right: `Take both from $180${D}$`, wrong: [{ t: `Take one from $180${D}$`, say: "There are two of them. Take both away." }], yes: "Yes, take both away." }
    }
    case "semi": return { say: "This side is a diameter. What is the angle on the circle?", right: "A right angle", wrong: [{ t: "Half a right angle", say: "It's in a semicircle. Think of the rule." }], yes: "Yes, in a semicircle it's a right angle." }
    case "centre": return { say: "Both stand on the same arc. Which one is bigger?", right: "The one at the centre", wrong: [{ t: "The one on the circle", say: "The one at the centre is closer, so it opens wider." }], yes: "Yes. It's twice as big." }
    case "same": return { say: "Both stand on the same arc. What do you know?", right: "They're equal", wrong: [{ t: "One is twice the other", say: "That's when one is at the centre. Both are on the circle." }], yes: "Yes. Angles in the same segment are equal." }
    case "cyc": return { say: "All its corners are on the circle. What about opposite ones?", right: adds(180), wrong: [{ t: "They're equal", say: "Opposite angles here add up. They aren't equal." }], yes: `Yes, they add up to $180${D}$.` }
    case "tan": return { say: "How does a tangent meet the radius?", right: "At a right angle", wrong: [{ t: "At any angle", say: "It always meets it square on." }], yes: "Yes, always at a right angle." }
    case "altseg": return { say: "Tangent and chord. What do you know about these two?", right: "They're equal", wrong: [{ t: adds(180), say: "It's the alternate segment theorem. They match." }], yes: "Yes, by the alternate segment theorem." }
    case "mid": return { say: "$O$ is joined to the middle of this chord. How do they meet?", right: "At a right angle", wrong: [{ t: "At any angle", say: "Fold the chord in half along this line. Its two sides match." }], yes: "Yes, always at a right angle." }
    case "chords": return { say: "These chords are equal. What about their angles at $O$?", right: "They're equal too", wrong: [{ t: adds(180), say: "Turn one chord onto the other. It fits exactly." }], yes: "Yes. Equal chords make equal angles." }
    case "parts": { const whole = f.terms.find(t => t[0] === 1)![1]; return whole === id
      ? { say: "This angle is made of these parts. What do you do?", right: "Add them", wrong: [{ t: "Take one from the other", say: "It's the whole angle, so put the parts together." }], yes: "Yes, add them." }
      : { say: `This is a part of ${said(whole)}. What do you do?`, right: "Take the other part away", wrong: [{ t: "Add the other part", say: "That would be more than the whole angle." }], yes: "Yes, take it away." } }
  }
}

/** A figure's lines, circle, and marks for what is parallel and what is equal. */
export function drawn(F: AngleFig, more: Partial<GeoSpec> = {}): Omit<GeoSpec, "at" | "angs"> {
  // a mark goes in the middle of the longest stretch between two points on the line
  const gap = (l: string, from: string, to: string) => {
    const s = l.slice(Math.min(l.indexOf(from), l.indexOf(to)), Math.max(l.indexOf(from), l.indexOf(to)) + 1), len = (i: number) => dist(F.at[s[i]], F.at[s[i + 1]])
    let k = 0
    for (let i = 1; i < s.length - 1; i++) if (len(i) > len(k) * 1.05) k = i
    return l.indexOf(from) < l.indexOf(to) ? [s[k], s[k + 1]] : [s[k + 1], s[k]]
  }
  const segs: NonNullable<GeoSpec["segs"]> = F.lines.map(l => ({ a: l[0], b: l[l.length - 1] }))
  const groups: string[][] = []
  for (const [m, n] of F.par ?? []) { const g = groups.find(x => x.includes(m) || x.includes(n)); if (g) g.push(...[m, n].filter(x => !g.includes(x))); else groups.push([m, n]) }
  groups.forEach((g, i) => g.forEach(m => { const l = F.lines.find(x => x.includes(m[0]) && x.includes(m[1]))!, [a, b] = gap(l, m[0], m[1]); segs.push({ id: `p${m}`, a, b, par: i + 1, only: true }) }))
  ;(F.eq ?? []).forEach((g, i) => g.forEach(m => segs.push({ id: `e${m}`, a: m[0], b: m[1], tick: i + 1, only: true })))
  const c = F.circle && { c: F.circle.c ?? "o", r: 1 }
  return { arcs: c ? [c] : [], dots: F.circle?.c ? [F.circle.c] : [], ...more, segs: [...segs, ...more.segs ?? []] }
}

/** The question's figure, ready to be tapped. */
export function chaseScene(C: ChaseQ): (S: Scene) => void {
  const wants = Array.isArray(C.find) ? C.find : [C.find]
  return S => {
    roomCol(S)
    geo(S, {
      // (a circle whose centre is not marked still has one)
      ...drawn(C.fig, C.draw), at: C.fig.circle && !C.fig.circle.c ? { ...C.fig.at, o: [0, 0] } : C.fig.at,
      angs: C.fig.angles.map(id => {
        const g = C.given[id], call = C.call?.[id]
        if (id in C.given) return g === null ? { id, right: true } : { id, tex: `${nm(g)}${D}` }
        if (wants.includes(id)) return { id, tex: call ? `${call}${D}` : "?", col: PINK }
        return { id, faint: true }
      }),
    })
  }
}
/** A whole question: `q` says what is on its card and how it is brought in. */
export const chase = (q: Omit<Q, "kind" | "scene">, C: ChaseQ): Q => ({ ...q, kind: chaseKind(C), scene: chaseScene(C) })
