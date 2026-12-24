/**
 * Inequalities on the open board, with one sign (6x − 7 > 5 − 2x) or two
 * (10 < 3(x + 1) ≤ 24).
 *
 * A line is read twice. First as an equation, with = for its sign, by
 * openline.ts: a term that crossed and kept its sign, a bracket half
 * multiplied out. Then the sign itself: it turns round when both sides are
 * divided by a negative number or swapped, and at no other time, and < never
 * becomes ≤. A wrong answer is tried with a number from it, so the student
 * sees that it does not fit.
 *
 * With two signs, each half is read on its own: the left part with the middle,
 * and the middle with the right part. A student may also do the halves one
 * after another and put them together at the end.
 */

import { type Hint, type Judged, type Kind, type Slip, type Span, modelLine } from "./openkind"
import { type Line, isX, judge, lineOf, numTex, readLine, termTex, terms } from "./openline"
import { linearBegin, linearHint, turnAsk } from "./openlinear"
import { after, inPhrase, idsAt, putIn, speak, wrongNow } from "./openboard"
import { oneSlip, relabel } from "./openeq"
import type { Scene } from "./scene"

type Rel = "<" | ">" | "≤" | "≥"
const TEX: Record<Rel, string> = { "<": "<", ">": ">", "≤": "\\le", "≥": "\\ge" }
const more = (r: Rel) => r === ">" || r === "≥"
const orEqual = (r: Rel) => r === "≤" || r === "≥"
const turnedOf = (r: Rel): Rel => (r === "<" ? ">" : r === ">" ? "<" : r === "≤" ? "≥" : "≤")
const near = (a: number, b: number) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a), Math.abs(b))
const holds = (a: number, r: Rel, b: number) => (near(a, b) ? orEqual(r) : more(r) ? a > b : a < b)

/** One sign of a line with what is on either side of it. */
interface Half {
  /** the two sides with = between them */
  eq: string
  rel: Rel
  /** where its sign is in the line, and where its left side starts */
  at: number
  from: number
  /** which line of the page it is in */
  k: number
}
function halvesOf(v: string, k = 0): Half[] {
  const at = [...v].flatMap((c, i) => (/[<>≤≥]/.test(c) ? [i] : [])), cut = [-1, ...at, v.length]
  return at.map((i, n) => ({ eq: `${v.slice(cut[n] + 1, i)}=${v.slice(i + 1, cut[n + 2])}`, rel: v[i] as Rel, at: i, from: cut[n] + 1, k }))
}
/** The numbers that fit: from b up or down, b itself or not. */
interface Region { b: number; up: boolean; on: boolean }
const asX = (v: string, u: string) => (u === "x" ? v : v.split(u).join("x"))
/** How many x more the left has than the right. */
const xOf = (q: Line) => (q.l.x ?? 0) - (q.r.x ?? 0)
function regionOf(h: Half, u: string): Region | null {
  const q = readLine(asX(h.eq, u))
  if ("bad" in q || Math.abs(xOf(q)) < 1e-9) return null
  return { b: -((q.l[""] ?? 0) - (q.r[""] ?? 0)) / xOf(q), up: more(h.rel) === xOf(q) > 0, on: orEqual(h.rel) }
}
const has = (R: Region, t: number) => (near(t, R.b) ? R.on : R.up ? t > R.b : t < R.b)
const bare = (v: string) => v.replace(/([<>≤≥])\+/g, "$1").replace(/^\+/, "")
const single = (v: string) => halvesOf(v).length === 1

const WHAT: Record<string, string> = {
  sign: "a sign when a term crossed", stay: "a sign when a term crossed", lost: "a term that got left out", twice: "a term that got left behind",
  bracket: "multiplying out the bracket", unlike: "keeping $x$ terms and numbers apart", copy: "copying a number", number: "adding up the numbers",
  xterms: "adding up the $x$ terms", divide: "the last division", oneside: "dividing both sides",
  turn: "turning the sign round", strict: "keeping $<$ and $\\le$ apart", three: "doing the same to all three parts",
}

export interface Ineq {
  /** the question, as it would be typed: "6x−7>5−2x", "10<3(x+1)≤24" */
  q: string
  /** one good way to do it, line by line; [ ] is what the student is left to write when a line is started for them */
  model: string[]
  u?: string
  /** hints of this question's own, by the line they are about ("" is the question) */
  hints?: Record<string, Hint>
}

type Wrong = Extract<Judged, { k: "wrong" }>
type One =
  | { k: "calm"; say: string }
  /** the same as a line above */
  | { k: "same"; done: boolean }
  | { k: "right"; say: string; done: boolean; turned: boolean }
  /** `alone`: x on its own, so a number can be tried in it */
  | { k: "wrong"; slip: Slip; alone: boolean }

export function ineqKind(E: Ineq): Kind {
  const u = E.u ?? "x", W = relabel(u), Q = halvesOf(E.q), T = Q.map(h => regionOf(h, u)!), two = Q.length > 1, model = E.model.map(modelLine)
  const line = (h: Half) => lineOf(asX(h.eq, u))
  /** Is a half of the question (which one) solved by this: x on its own, with nothing left to work out? */
  const isDone = (h: Half, i: number) => { const J = judge(asX(h.eq, u), [line(Q[i])]); return J.k === "right" && J.done }

  /** One half against the lines before it (`i`: which half of the question it goes on from), its places counted in the whole line. */
  function one(h: Half, hist: Half[], i: number): One {
    const prev = hist[hist.length - 1], sign = (t: string) => W(t.replace(/\$=\$/g, `$${TEX[h.rel]}$`)), R = T[i]
    // the same two sides as a line above: the same line, or its sign was changed for nothing
    const twin = hist.find(p => bare(p.eq) === bare(h.eq))
    if (twin?.rel === h.rel) return { k: "same", done: isDone(h, i) }
    if (twin) return { k: "wrong", alone: false, slip: orEqual(twin.rel) !== orEqual(h.rel) ? signSlip(h, "strict", `The line above has $${TEX[twin.rel]}$, not $${TEX[h.rel]}$.`) : signSlip(h, "turn", "Nothing was divided there, so the sign stays as it was.") }
    const J = judge(asX(h.eq, u), hist.map(line)), a = line(prev)
    if (J.k === "calm") return { k: "calm", say: /both sides of/.test(J.say) ? "Write something on both sides of the sign." : sign(J.say) }
    if (J.k === "wrong") {
      const s = J.slip, span = (t: { sign: number | null; from: number; to: number }, d: number): Span => [(t.sign ?? t.from) + d, t.to + d]
      const value: Span = h.eq.startsWith(`${u}=`) ? [2 + h.from, h.eq.length + h.from] : [h.from, h.eq.indexOf("=") + h.from]
      // ("the sign" of a number, said so that it is not taken for the sign between the sides)
      const ax = terms(a).find(isX), b = terms(a).find(t => !isX(t)), n = b?.p[""] ?? 0, c = ax?.p.x ?? 1
      const say = s.kind === "divide" && /changes the sign|positive is negative/.test(s.say) ? `$${numTex(n)} \\div ${c < 0 ? `(${numTex(c)})` : numTex(c)}$ is ${n / c < 0 ? "negative" : "positive"}.`
        : /Check its sign/.test(s.say) ? `The number is right. Should it be ${J.put !== undefined && J.put < 0 ? "negative" : "positive"}?` : sign(s.say)
      // (which number it is, if that can be told)
      const o = s.general ? oneSlip(prev.eq, h.eq) : null, by = ([a, b]: Span, d: number): Span => [a + d, b + d]
      if (o) return { k: "wrong", alone: false, slip: { ...o, what: W(WHAT[s.kind] ?? "one of the lines"), caret: o.caret === undefined ? undefined : o.caret + h.from, links: o.links?.map(l => ({ ...l, from: l.from && { k: prev.k, at: by(l.from.at, prev.from) }, to: l.to && by(l.to, h.from) })) } }
      return {
        k: "wrong", alone: J.put !== undefined && s.kind !== "divide",
        slip: {
          kind: s.kind, what: W(WHAT[s.kind] ?? "one of the lines"), say, caret: s.caret === undefined ? undefined : s.caret + h.from, fresh: s.fresh === "value" ? value : two ? undefined : s.fresh,
          links: s.links?.map(l => ({ from: { k: prev.k, at: span(l.from, prev.from) }, to: l.to && span(l.to, h.from), sign: (s.kind === "sign" || s.kind === "stay") && !!l.to && l.to.sign !== null })),
          tex: s.links?.[0] ? W(`$${termTex(s.links[0].from.p)}$`).slice(1, -1) : "",
        },
      }
    }
    // its two sides are right: is its sign?
    const C = regionOf(h, u)!, c = line(h), turned = more(prev.rel) !== more(h.rel), m = moveOf(a, c)
    if (C.on !== R.on) return { k: "wrong", alone: false, slip: signSlip(h, "strict", `The line above has $${TEX[prev.rel]}$, not $${TEX[h.rel]}$.`) }
    if (C.up !== R.up) {
      const say = m.by < 0 && m.swapped ? "You swapped the sides too, so the sign turns round again."
        : xOf(a) * xOf(c) > 0 ? (m.by > 0 && !near(m.by, 1) ? `$${numTex(m.by)}$ isn't negative, so the sign stays as it was.` : "The sign turns only when you divide by a negative.")
        : m.swapped ? "You swapped the two sides, so the sign turns round." : `You divided by $${numTex(m.by)}$, so the sign turns round.`
      const from = m.by < 0 ? terms(a).find(isX) : undefined
      return { k: "wrong", alone: J.done, slip: { ...signSlip(h, "turn", say), links: [{ ...(from ? { from: { k: prev.k, at: [(from.sign ?? from.from) + prev.from, from.to + prev.from] as Span } } : {}), to: [h.at, h.at + 1] }] } }
    }
    const did = !turned ? J.say : m.swapped && m.by > 0 ? "Yes. You swapped the sides, so the sign turned round." : m.by < 0 ? `Yes. You divided by $${numTex(m.by)}$, so the sign turned round.` : J.say
    return { k: "right", done: J.done, turned, say: J.done && !turned ? "" : sign(did) }
  }
  const signSlip = (h: Half, kind: "turn" | "strict", say: string): Slip => ({ kind, what: WHAT[kind], say, caret: h.at + 1, fresh: [h.at, h.at + 1], links: [{ to: [h.at, h.at + 1] }] })
  /** What was done to x between two lines that say the same: the sides swapped, or its number divided by. */
  function moveOf(a: Line, c: Line): { swapped: boolean; by: number } {
    const side = (q: Line) => (q.l.x && q.r.x ? null : q.l.x ? "l" : "r"), sa = side(a), sc = side(c)
    if (!sa || !sc) return { swapped: xOf(a) * xOf(c) < 0, by: 1 }
    return { swapped: sa !== sc, by: (a[sa].x ?? 1) / (c[sc].x ?? 1) }
  }

  /** The lines that went before, for each half of the question. */
  function history(lines: string[]): Half[][] {
    const out: Half[][] = Q.map(() => [])
    const gap = (h: Half, i: number) => { const R = regionOf(h, u); return !R ? 1e9 : Math.abs(R.b - T[i].b) + (R.up === T[i].up ? 0 : 1e6) }
    lines.forEach((v, k) => {
      const hs = halvesOf(bare(v), k)
      if (!two) out[0].push(hs[0])
      else if (hs.length < 2) out[gap(hs[0], 0) <= gap(hs[0], 1) ? 0 : 1].push(hs[0])
      else if (gap(hs[0], 1) + gap(hs[1], 0) < gap(hs[0], 0) + gap(hs[1], 1)) { out[1].push(hs[0]); out[0].push(hs[1]) }
      else hs.forEach((h, i) => out[i].push(h))
    })
    return out
  }
  /** Which halves of the question are solved on these lines. */
  const solved = (lines: string[]) => history(lines).map((hist, i) => hist.some(h => isDone(h, i)))

  function judge1(typed: string, lines: string[]): Judged {
    const v = bare(typed), hs = halvesOf(v, lines.length), hist = history(lines), short = typed.length - v.length
    // (places in a line typed with a plus nobody needs are not worked out: it is only said what went wrong)
    const wrong = (slip: Slip, show?: Wrong["show"]): Judged => ({ k: "wrong", slip: short ? { ...slip, caret: undefined, fresh: undefined, links: [] } : slip, show })
    if (!hs.length) return { k: "calm", say: "Put the sign in, with something on both sides of it." }
    if (lines.some(l => bare(l) === v)) return { k: "calm", say: bare(lines[lines.length - 1]) === v ? "That's the line above. Change one thing in it." : "That line is already there. Go on from the last one." }
    if (!two) {
      const J = one(hs[0], hist[0], 0)
      if (J.k === "calm") return J
      if (J.k === "wrong") return wrong(J.slip, J.alone ? tryOne(v, [regionOf(hs[0], u)!]) : undefined)
      return { k: "right", v, done: J.done, say: J.k === "right" && J.say ? J.say : `Yes, $${texOf(v)}$.` }
    }
    if (hs.length === 1) {
      // one half on its own: which one is it?
      const all = T.map((_, i) => ({ i, J: one(hs[0], hist[i], i) })), R = regionOf(hs[0], u)
      const hit = all.find(x => x.J.k === "right" || x.J.k === "same") ?? all.find(x => x.J.k === "calm") ?? all.find(x => R && near(R.b, T[x.i].b)) ?? all.find(x => x.J.k === "wrong" && x.J.slip.kind !== "other") ?? all[0], J = hit.J
      if (J.k === "calm") return J
      if (J.k === "wrong") return wrong(J.slip)
      if (!J.done) return { k: "right", v, done: false, say: J.k === "right" ? J.say : "Yes. Do this part first." }
      return { k: "right", v, done: false, say: solved(lines)[1 - hit.i] ? "Both parts are solved. Now write them as one line." : "Yes, that's one part. Now do the other one." }
    }
    // two signs: each half on its own (the whole line may be the other way round)
    const pair = (order: [number, number]) => hs.map((h, n) => one(h, hist[order[n]], order[n])), good = (p: One[]) => p.filter(x => x.k === "right" || x.k === "same").length
    const C = hs.map(h => regionOf(h, u)), ends = (order: [number, number]) => C.filter((R, n) => R && near(R.b, T[order[n]].b)).length
    const A = pair([0, 1]), B = pair([1, 0]), back = good(B) * 10 + ends([1, 0]) > good(A) * 10 + ends([0, 1]), J = back ? B : A
    const calm = J.find(x => x.k === "calm")
    if (calm?.k === "calm") return calm
    const bad = J.filter((x): x is Extract<One, { k: "wrong" }> => x.k === "wrong")
    if (!bad.length) {
      if (J.every(x => x.k !== "wrong" && x.k !== "calm" && x.done)) return { k: "right", v, done: true, say: `Yes, $${texOf(v)}$.` }
      const turned = J.some(x => x.k === "right" && x.turned), said = J.map(x => (x.k === "right" ? x.say : "")).find(s => /multiplies/.test(s))
      return { k: "right", v, done: false, say: turned ? "Yes. Both signs turned round." : said ?? "Yes. You did the same to all three parts." }
    }
    // every part is x with a number: one of them can be tried
    const tried = J.every(x => x.k !== "wrong" || x.alone) && C.every(Boolean) ? tryOne(v, C as Region[]) : undefined
    const kinds = bad.map(x => x.slip.kind)
    if (kinds.length === 2 && kinds.every(k => k === "turn")) return wrong({ ...bad[0].slip, say: back ? "Written this way round, both signs turn too." : bad[0].slip.say.replace("the sign turns round", "both signs turn round"), links: bad.flatMap(x => x.slip.links ?? []) }, tried)
    const sg = bad.find(x => x.slip.kind === "turn" || x.slip.kind === "strict")
    if (sg) return wrong(sg.slip, tried)
    // the part at an end that is as it was, though the middle has changed (or the other way about)
    const last = [...lines].reverse().find(l => !single(l))!, was = bare(last).split(/[<>≤≥]/), now = v.split(/[<>≤≥]/)
    const middle = !samePoly(was[1], now[1], u), kept = [0, 2].filter(i => was[i] === now[i])
    const three = (say: string, i?: number) => wrong({ kind: "three", what: WHAT.three, say, ...(i === undefined ? {} : { caret: i === 0 ? now[0].length : v.length, links: [{ to: (i === 0 ? [0, now[0].length] : [v.length - now[2].length, v.length]) as Span }] }) })
    if (middle && kept.length === 2 && !kinds.includes("bracket")) return three("You changed only the middle. Do the same to all three parts.")
    if (middle && kept.length === 1 && bad.length === 1) return three(`Do the same to the $${inPhrase(now[kept[0]])}$ too.`, kept[0])
    if (!middle && kept.length === 0) return three("Do the same to the middle too.")
    const gone = readLine(`${asX(was[1], u)}=0`), t = "bad" in gone ? undefined : gone.L.find(x => !isX(x) && !x.bracket)
    if (middle && kinds.length === 2 && kinds.every(k => k === "sign") && t) {
      const n = t.p[""] ?? 0, N = numTex(Math.abs(n))
      return three(n > 0 ? `To lose the $+${N}$, take $${N}$ off all three parts.` : `To lose the $-${N}$, add $${N}$ to all three parts.`)
    }
    return wrong((bad.find(x => x.slip.kind !== "other") ?? bad[0]).slip, tried)
  }

  /** A number the student's answer lets in (or leaves out), when it should not: it goes into the question. */
  function tryOne(v: string, C: Region[]): Wrong["show"] {
    const mine = (t: number) => C.every(R => has(R, t)), truth = (t: number) => T.every(R => has(R, t))
    const ts = [...Array(81)].map((_, i) => (i % 2 ? (i + 1) / 2 : -i / 2) + 0), t = ts.find(x => mine(x) && !truth(x)) ?? ts.find(x => truth(x) && !mine(x))
    if (t === undefined) return undefined
    const lets = mine(t)
    return (S, then) => {
      speak(S, lets ? `Your answer lets $${u}$ be $${t}$. Let's try it.` : `Your answer leaves out $${t}$. Let's try it.`)
      put(S, t, v, S.page!.lines.length, S2 => { speak(S2, lets ? `$${sum(t)}$ isn't true, so $${t}$ doesn't fit.` : `$${sum(t)}$ is true, so $${t}$ has to fit.`); after(S2, 3.6, then) })
    }
  }
  /** What the parts of the question come to at a number, and how they read: −5 > 7. */
  const partsAt = (t: number) => { const f = (p: Record<string, number>) => (p.x ?? 0) * t + (p[""] ?? 0); return Q.map(h => { const q = line(h); return { l: f(q.l), rel: h.rel, r: f(q.r) } }) }
  const sum = (t: number) => { const s = partsAt(t); return `${numTex(s[0].l)} ${s.map(h => `${TEX[h.rel]} ${numTex(h.r)}`).join(" ")}` }
  /** The question written again with a number in it, which comes from line k. */
  function put(S: Scene, t: number, v: string, k: number, then: (S: Scene) => void) {
    const s = partsAt(t), src = idsAt(S, k, [0, v.length]).filter(id => !id.endsWith("="))
    after(S, 1, S2 => putIn(S2, E.q, { [u]: { tex: String(t), src } }, { l: s[0].l, r: s[0].r, end: s[1]?.r, signs: s.map(h => ({ rel: h.rel, ok: holds(h.l, h.rel, h.r) })) }, S3 => then(S3)))
  }

  /** The line with = for its sign, for the questions about equations (each sign is one character, so nothing moves). */
  const asEq = (v: string) => v.replace(/[<>≤≥]/, "=")
  const ownHint = (lines: string[]) => E.hints?.[lines[lines.length - 1]] ?? (lines.length === 1 ? E.hints?.[""] : undefined)
  /** Is the last line one half of the question, solved, with the other half still to do? */
  const halfDone = (lines: string[]) => two && single(lines[lines.length - 1]) && history([lines[0], lines[lines.length - 1]]).some((hist, i) => hist.length > 1 && isDone(hist[1], i))
  const signsOf = (v: string): Span[] => halvesOf(v).map(h => [h.at, h.at + 1])

  return {
    first: [E.q], rels: "<>≤≥", two, vars: [u], ops: ["÷"], cols: u === "x" ? undefined : { [u]: "#00abfa" }, model: model.map(m => m.full), half: two ? [2.4, 3.2] : undefined,
    keys: [["7", "8", "9", u, "(", ")", "÷", "back"], ["4", "5", "6", "+", "−", "<", ">", "."], ["1", "2", "3", "0", "≤", "≥", "go"]],
    longest: ["You divided by $-2$, so the sign turns round.", "Check it with a number from your answer, like $-7$."],
    judge: judge1,
    hint: S => {
      const ls = S.page!.lines, last = ls[ls.length - 1], w = wrongNow(S)
      if (ownHint(ls) || !single(last) || halfDone(ls) || w?.slip.kind === "turn" || w?.slip.kind === "strict") return false
      return linearHint(S, u, { read: asEq, sign: TEX[halvesOf(last)[0].rel], turn: true })
    },
    hintOf: (lines, was) => {
      const last = lines[lines.length - 1], w = was ? judge1(was, lines) : null, kind = w?.k === "wrong" ? w.slip.kind : ""
      if (kind === "strict") return { k: "tell", ring: signsOf(last), say: two ? "Look at which signs have a line under them." : orEqual(halvesOf(last)[0].rel) ? "This sign has a line under it, so keep it." : "This sign has no line under it, so don't add one.", end: "Now write your line." }
      if (kind === "turn" && single(last) && single(was!)) {
        const h = halvesOf(bare(last))[0], a = line(h), m = moveOf(a, line(halvesOf(bare(was!))[0])), x = terms(a).find(isX)
        if (m.by < 0) return { ...turnAsk(m.by), ring: x && [[x.sign ?? x.from, x.to]] }
        if (!m.swapped) return { k: "pick", say: "Did you divide by a negative number?", right: "No", wrong: [{ t: "Yes", say: near(m.by, 1) ? "Look again. Nothing was divided." : `Look again. You divided by $${numTex(m.by)}$.` }], yes: "Then the sign stays as it is.", end: "Now write your line." }
        const [l, r] = bare(last).split(/[<>≤≥]/).map(inPhrase), big = more(h.rel)
        return { k: "pick", say: `Here $${l}$ is ${big ? "more" : "less"} than $${r}$. So what is $${r}$?`, ring: signsOf(last), right: `${big ? "Less" : "More"} than $${l}$`, wrong: [{ t: `${big ? "More" : "Less"} than $${l}$`, say: `They can't both be ${big ? "more" : "less"}.` }], yes: "Yes, so the sign turns round.", end: "Now write your line." }
      }
      const own = ownHint(lines)
      if (own) return own
      if (halfDone(lines)) return { k: "tell", say: solved(lines).every(Boolean) ? W("Both parts are solved. Put them on one line, with $x$ in the middle.") : "That part is solved. Now do the other part the same way.", end: "Now write your line." }
      return two && !single(last) ? threeHint(last, u, W) : null
    },
    begin: (lines, chose) => {
      const last = lines[lines.length - 1], at = lines.length === 1 ? 0 : model.findIndex(m => m.full === last) + 1
      if ((lines.length === 1 || at > 0) && !chose && model[at]?.begun.v) return model[at].begun
      if (!single(last) || halfDone(lines)) return null
      const h = halvesOf(last)[0], q = line(h), b = linearBegin(asEq(last), chose, u)
      if (!b) return null
      const lone = b.v.startsWith(`${u}=`), c = (q.l.x ?? 0) || (q.r.x ?? 1)
      // (when the last step divides by a negative, the sign is the student's to turn)
      return lone && c < 0 ? { v: u } : { ...b, v: b.v.replace("=", lone && !q.l.x ? turnedOf(h.rel) : h.rel) }
    },
    prove: (S, end) => {
      const P = S.page!, v = P.lines[P.lines.length - 1]
      // a number near the end of what fits: with the sign the wrong way round it would not
      const t = T.length > 1 ? Math.round((T[0].b + T[1].b) / 2) : T[0].up ? Math.floor(T[0].b) + 1 : Math.ceil(T[0].b) - 1
      if (!T.every(R => has(R, t))) { after(S, 1.2, end); return }
      after(S, 0.6, S2 => {
        speak(S2, `Check it with a number from your answer, like $${t}$.`)
        put(S2, t, v, P.lines.length - 1, S3 => { speak(S3, `$${sum(t)}$ is true, so $${t}$ fits.`); after(S3, 1.2, end) })
      })
    },
  }
}

/** A line of an inequality as KaTeX. */
export const texOf = (v: string) => v.split(/([<>≤≥])/).map(p => (/^[<>≤≥]$/.test(p) ? ` ${TEX[p as Rel]} ` : inPhrase(p))).join("")

/** Do these come to the same, whatever the letter is? */
function samePoly(a: string, b: string, u: string): boolean {
  const p = readLine(`${asX(a, u)}=0`), q = readLine(`${asX(b, u)}=0`)
  return !("bad" in p) && !("bad" in q) && near(p.l.x ?? 0, q.l.x ?? 0) && near(p.l[""] ?? 0, q.l[""] ?? 0)
}

/** A smaller question about a line with two signs. */
function threeHint(v: string, u: string, W: (t: string) => string): Hint | null {
  const mid = v.split(/[<>≤≥]/)[1], at0 = v.search(/[<>≤≥]/) + 1, q = readLine(`${asX(mid, u)}=0`)
  if ("bad" in q) return null
  const ts = terms(q).filter(t => t.side === "L"), span = (t: { sign: number | null; from: number; to: number }): Span => [(t.sign ?? t.from) + at0, t.to + at0]
  const b = ts.find(t => t.bracket), n = ts.find(t => !t.bracket && !isX(t)), x = ts.find(isX)
  if (b) {
    const { out, inside } = b.bracket!, head: Span = [span(b)[0], at0 + mid.indexOf("(")], [c, d] = inside.map(s => W(`$${s.replace("−", "-")}$`))
    return { k: "pick", say: `What does the $${out.replace("−", "-")}$ multiply?`, ring: [head], right: `The ${c} and the ${d}`, wrong: [{ t: `Only the ${c}`, say: "It multiplies everything in the bracket." }], yes: "Yes, it multiplies both.", end: "Multiply out the middle. The ends stay as they are." }
  }
  if (n && x) {
    const c = n.p[""] ?? 0, A = numTex(Math.abs(c)), all = c > 0 ? `Take $${A}$ off all three parts` : `Add $${A}$ to all three parts`
    return { k: "pick", say: `How do you get rid of the $${c > 0 ? "+" : "-"}${A}$ in the middle?`, ring: [span(n)], right: all, wrong: [{ t: c > 0 ? `Take $${A}$ off the middle` : `Add $${A}$ to the middle`, say: "Then the parts don't match any more. Do it to all three." }], yes: "Yes, all three parts change.", end: "Now write all three parts." }
  }
  const c = x?.p.x ?? 1
  if (!x || near(c, 1)) return null
  const C = numTex(c)
  return {
    k: "pick", say: W("How do you get $x$ on its own in the middle?"), ring: [span(x)], right: `Divide all three parts by $${C}$`,
    wrong: [{ t: `Take $${C}$ off all three parts`, say: W(`The $${C}$ multiplies $x$, so divide by it.`) }, { t: `Divide the middle by $${C}$`, say: "Then the parts don't match any more. Do it to all three." }],
    yes: "Yes, divide all three.", end: "Now write all three parts.", next: c < 0 ? turnAsk(c, true) : undefined,
  }
}

// ── reading one off a number line ────────────────────────────────────────

/** What a number line shows: from `lo` to `hi` (null: no end that way), each end itself in or not. */
export interface Shown { lo: number | null; hi: number | null; loIn?: boolean; hiIn?: boolean }

/** "Write down the inequality represented on the number line." The student reads the number, the side and the circle. */
export function readKind(R: Shown, u = "x"): Kind {
  const N = (v: number) => numTex(v), T: Region[] = [...(R.lo === null ? [] : [{ b: R.lo, up: true, on: !!R.loIn }]), ...(R.hi === null ? [] : [{ b: R.hi, up: false, on: !!R.hiIn }])], two = T.length > 1
  const typed = (v: number) => String(v).replace("-", "−"), sg = (on: boolean, up: boolean) => (up ? (on ? "≥" : ">") : on ? "≤" : "<")
  const model = two ? `${typed(T[0].b)}${sg(T[0].on, false)}${u}${sg(T[1].on, false)}${typed(T[1].b)}` : `${u}${sg(T[0].on, T[0].up)}${typed(T[0].b)}`
  const bad = (kind: string, say: string, h?: Half, at?: Span): Judged => ({ k: "wrong", slip: { kind, what: kind === "strict" ? "open and filled circles" : kind === "turn" ? "which way the line runs" : "reading the number", say, ...(kind === "number" || !h ? {} : { caret: h.at + 1, fresh: [h.at, h.at + 1] as Span }), links: at ? [{ to: at }] : [] } })
  return {
    first: [], rels: "<>≤≥", two, vars: [u], cols: u === "x" ? undefined : { [u]: "#00abfa" }, model: [model], rows: 1,
    keys: [["7", "8", "9", "<", ">", "back"], ["4", "5", "6", "≤", "≥", "−"], ["1", "2", "3", "0", ".", u, "go"]],
    longest: ["The circle is filled in, so $x$ can be $-2$ itself."],
    judge: (raw, lines) => {
      const v = bare(raw), hs = halvesOf(v)
      if (!hs.length) return { k: "calm", say: `Write $${u}$, a sign, and the number.` }
      const C = hs.map(h => regionOf(h, u))
      if (C.some(c => !c)) return { k: "calm", say: `Write $${u}$ on one side of the sign and a number on the other.` }
      const place = (c: Region): Span => { const i = v.indexOf(typed(c.b)); return i < 0 ? [0, v.length] : [i, i + typed(c.b).length] }
      for (const [i, h] of hs.entries()) {
        const c = C[i]!, t = T.find(q => near(q.b, c.b))
        if (!t) return bad("number", `There's no circle at $${N(c.b)}$ on the line. Read where the circle${two ? "s are" : " is"}.`, h, place(c))
        if (t.up !== c.up) return bad("turn", `That says $${u}$ is ${c.up ? "more" : "less"} than $${N(t.b)}$. Which way does the line run?`, h, [h.at, h.at + 1])
        if (t.on !== c.on) return bad("strict", t.on ? `The circle is filled in, so $${u}$ can be $${N(t.b)}$ itself.` : `The circle is open, so $${u}$ can't be $${N(t.b)}$ itself.`, h, [h.at, h.at + 1])
      }
      const has1 = T.map(t => C.some(c => near(c!.b, t.b)) || lines.some(l => halvesOf(l).some(h => { const c = regionOf(h, u); return !!c && near(c.b, t.b) })))
      if (hs.length < T.length) return { k: "right", v, done: false, say: has1.every(Boolean) ? "Yes. Now write both as one line." : "Yes, that's one end. Now the other one." }
      return { k: "right", v, done: true, say: `Yes, $${texOf(v)}$.` }
    },
    hintOf: () => {
      const t = T[0], n = N(t.b)
      return {
        k: "pick", say: `Look at the circle at $${n}$. Can $${u}$ be $${n}$ itself?`, right: t.on ? "Yes, it's filled in" : "No, it's open", wrong: [{ t: t.on ? "No" : "Yes", say: t.on ? "A filled circle means the number is included." : "An open circle means the number is left out." }], yes: "Yes.",
        next: two ? undefined : { k: "pick", say: `Is $${u}$ more than $${n}$, or less?`, right: t.up ? "More, the line runs right" : "Less, the line runs left", wrong: [{ t: t.up ? "Less" : "More", say: `The line runs to the ${t.up ? "right, where the numbers are bigger" : "left, where the numbers are smaller"}.` }], yes: "Yes.", end: `Now write it, starting with $${u}$.` },
        end: "Now write the inequality.",
      }
    },
    begin: () => (two ? null : { v: u }),
  }
}
