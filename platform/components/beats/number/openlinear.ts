/**
 * Simple equations with one letter on the open board: the student gets it
 * alone in lines of their own. Judging a line is in openline.ts, which reads
 * the letter as x; this is what the board needs on top of it, the hints about
 * the line the student is on, and the answer put back into the question.
 */

import type { Begun, Hint, Judged, Kind, Slip as BoardSlip, Span } from "./openkind"
import {
  type Line, type SideId, type Slip, type SlipKind, type Term,
  crossedTex, isNum, isX, judge, lineOf, numTex, other, sidesAt, solutionOf, stageOf, sumTex, termTex, terms,
} from "./openline"
import { P as poly, polyTex, scale } from "./poly"
import { askPick, askTap, idsAt, inPhrase, putBack, putIn, after, ring, speak, untap, wrongNow } from "./openboard"
import { oneSlip, relabel } from "./openeq"
import type { Scene } from "./scene"

const spanOf = (t: Term): Span => [t.sign ?? t.from, t.to]
/** The part of "x = 3" that is its number. */
export const numberAt = (v: string): Span => { const e = v.indexOf("="); return /^[a-zA-Z]$/.test(v.slice(0, e)) ? [e + 1, v.length] : [0, e] }
/** A line with its letter written as x. */
const asX = (v: string, u: string) => (u === "x" ? v : v.split(u).join("x"))

/** Digits, the letter, brackets, + − ÷, a point and one =. */
export const lineKeys = (u: string): string[][] => [
  ["7", "8", "9", u, "(", ")", "back"],
  ["4", "5", "6", "+", "−", "÷", "."],
  ["1", "2", "3", "0", "=", "go"],
]

/** What to check next time, after a slip of each kind. */
const WHAT: Record<SlipKind, string> = {
  sign: "a sign when a term crossed",
  stay: "a sign when a term crossed",
  lost: "a term that got left out",
  twice: "a term that got left behind",
  bracket: "multiplying out the bracket",
  unlike: "keeping $x$ terms and numbers apart",
  copy: "copying a number",
  number: "adding up the numbers",
  xterms: "adding up the $x$ terms",
  divide: "the last division",
  oneside: "dividing both sides",
  other: "one of the lines",
}

/** An equation to solve for one letter, as it would be typed ("9−5x=2x−12"), and one good way to solve it. */
export function linearKind(eq: string, model: string[], u = "x"): Kind {
  const Q = lineOf(asX(eq, u)), sol = solutionOf(Q)!, W = relabel(u)

  return {
    first: [eq],
    vars: [u],
    keys: lineKeys(u),
    cols: u === "x" ? undefined : { [u]: "#00abfa" },
    model,
    longest: ["The $-5x$ crossed over, so it becomes $+5x$.", "Both sides are $-7.125$, so $x = -\\tfrac{19}{8}$ is right."],

    judge: (typed, lines) => {
      const J = judge(asX(typed, u), lines.map(l => lineOf(asX(l, u)))), mine = (v: string) => (u === "x" ? v : v.replace(/x/g, u))
      if (J.k === "calm") return { k: "calm", say: W(J.say) }
      if (J.k === "right") {
        const was = terms(lineOf(asX(lines[lines.length - 1], u))).filter(t => t.bracket).length, now = terms(J.line).filter(t => t.bracket).length
        if (!J.done) return { k: "right", v: mine(J.line.v), say: was > 1 && !now ? "Yes. Both brackets are multiplied out." : W(J.say), done: false }
        const [a, b] = J.line.v.split("="), v = a === "x" ? J.line.r[""] ?? 0 : J.line.l[""] ?? 0
        return { k: "right", v: mine(J.line.v), done: true, say: `Yes, $${u} = ${asSaid(a === "x" ? b : a)}$${Math.abs(v - sol) < 1e-9 ? "" : " to $3$ figures"}.` }
      }
      // places in the typed line count the plus signs left out
      const shift = (n: number) => n + (typed.startsWith("+") ? 1 : 0) + (/=\+/.test(typed) && n > J.line.eq ? 1 : 0)
      const { slip } = J, sign = slip.kind === "sign" || slip.kind === "stay"
      const out: BoardSlip = {
        kind: slip.kind, what: W(WHAT[slip.kind]), say: W(slip.say), caret: slip.caret, fresh: slip.fresh === "value" ? numberAt(typed) : slip.fresh,
        links: slip.links?.map(l => ({ from: { at: spanOf(l.from) }, to: l.to && [shift(spanOf(l.to)[0]), shift(spanOf(l.to)[1])], sign: sign && l.to ? l.to.sign !== null : false })),
        tex: slip.links?.[0]?.from ? inTex(W, termTex(slip.links[0].from.p)) : "",
      }
      // (which number it is, if that can be told)
      const o = slip.general ? oneSlip(lines[lines.length - 1], typed) : null
      if (o) return { k: "wrong", slip: { ...o, what: W(WHAT[slip.kind]), caret: o.caret === undefined ? undefined : shift(o.caret), links: o.links?.map(l => ({ ...l, to: l.to && [shift(l.to[0]), shift(l.to[1])] })) } }
      // a wrong answer by a slip in the last division is said straight away; any other wrong one goes back into the question
      if (J.put === undefined || slip.kind === "divide") return { k: "wrong", slip: out }
      return { k: "wrong", slip: out, show: showWrong(eq, u, typed, sidesAt(Q, J.put)) }
    },

    prove: (S, end) => {
      const P = S.page!, v = P.lines[P.lines.length - 1], last = lineOf(asX(v, u)), x = Math.abs(last.r.x ?? 0) > 0 ? last.l[""] ?? 0 : last.r[""] ?? 0
      // (rounded: its two sides would not come out quite the same)
      if (Math.abs(x - sol) > 1e-9) { after(S, 1.2, end); return }
      proveBy(S, eq, u, v, sidesAt(Q, x), end)
    },

    hint: S => linearHint(S, u),
    begin: (lines, chose) => linearBegin(lines[lines.length - 1], chose, u),
  }
}
const inTex = (W: (t: string) => string, tex: string) => W(`$${tex}$`).slice(1, -1)

/** A wrong value goes back into the question before anything is said about it. */
export const showWrong = (eq: string, u: string, typed: string, sides: { l: number; r: number }): Extract<Judged, { k: "wrong" }>["show"] => (S, then) => {
  const at = numberAt(typed)
  putBack(S, eq, { [u]: { tex: inPhrase(typed.slice(...at)), src: idsAt(S, S.page!.lines.length, at) } }, sides, then)
}
/** The right answer put back into the question: both sides come out the same. */
export function proveBy(S: Scene, eq: string, u: string, v: string, sides: { l: number; r: number }, end: (S: Scene) => void) {
  const P = S.page!, n = { tex: inPhrase(v.slice(...numberAt(v))), src: idsAt(S, P.lines.length - 1, numberAt(v)) }
  after(S, 0.3, S2 => speak(S2, `Check it by putting $${n.tex}$ back into the question.`))
  after(S, 1.3, S2 => putIn(S2, eq, { [u]: n }, sides, (S3, C) => {
    speak(S3, `Both sides are $${numTex(C.l)}$, so ${/frac/.test(numTex(C.l)) && /frac/.test(n.tex) ? "that's" : `$${u} = ${n.tex}$ is`} right.`)
    after(S3, 1.2, end)
  }))
}

/** The term a wrong line should be asked about: the one that kept its sign, or (a sum that came out wrong in one go) the one that had to cross for it. */
function crossed(q: Line, slip: Slip, line: Line): Term | null {
  const links = slip.links ?? []
  if (slip.kind === "sign") return ([...links].filter(l => l.to).sort((a, b) => a.to!.from - b.to!.from)[0] ?? links[0])?.from ?? null
  if (slip.kind !== "number" && slip.kind !== "xterms") return null
  // (the side the student has the x terms on)
  const l = line.L.some(isX), r = line.R.some(isX), x = slip.kind === "xterms"
  if (l === r) return null
  return q[l === x ? "R" : "L"].find(t => (x ? isX(t) : isNum(t) && t.p[""])) ?? null
}

/**
 * A smaller question about the last line, which has one letter and no fraction with it. An inequality asks the same
 * ones: `read` puts = for its sign, `sign` is how it is written, and dividing by a negative asks what happens to it.
 * `at`: which lines of the page are about this letter (the last of them is asked about), when others are there too.
 */
export function linearHint(S: Scene, u: string, o: { read?: (v: string) => string; sign?: string; turn?: boolean; at?: number[] } = {}): boolean {
  const name = relabel(u), W = (t: string) => name(o.sign ? t.replace(/\$=\$/g, `$${o.sign}$`) : t), read = (v: string) => asX(o.read ? o.read(v) : v, u)
  const P = S.page!, on = o.at ?? P.lines.map((_, i) => i), k = on[on.length - 1], q = lineOf(read(P.lines[k])), st = stageOf(q)
  const at = (S2: Scene, t: Term) => idsAt(S2, k, spanOf(t))
  const pick = (S2: Scene, text: string, right: string, wrong: { t: string; say: string }[], yes: string, end: string, then?: (S: Scene) => void, next?: (S: Scene) => void) => askPick(S2, W(text), W(right), wrong.map(w => ({ t: W(w.t), say: W(w.say) })), W(yes), W(end), then, next)
  const say = (S2: Scene, t: string) => speak(S2, W(t))

  /** What a term becomes on the other side. Once it is picked, an arrow takes the term over the =. */
  const askCross = (S2: Scene, t: Term) => {
    const tex = t.sign !== null && !termTex(t.p).startsWith("-") ? `+${termTex(t.p)}` : termTex(t.p)
    untap(S2)
    ring(S2, at(S2, t))
    pick(S2, `What does $${tex}$ become when it crosses?`, `$${crossedTex(t.p)}$`, [
      { t: `$${/^[-+]/.test(tex) ? tex : `+${tex}`}$`, say: "It changes its sign when it crosses the $=$." },
      { t: `$\\div ${tex.replace(/^[-+]/, "")}$`, say: "Only a number multiplying $x$ turns into a divide." },
    ], `Yes, it becomes $${crossedTex(t.p)}$.`, "Now write your line.", S3 => {
      const to = q[other(t.side)]
      P.arrows = [{ from: at(S3, t), to: at(S3, to[to.length - 1]), t0: S3.time + 0.2, under: true }]
    })
  }

  // (a wrong line that a simple equation gave: the term it happened to is asked about)
  let was: Extract<ReturnType<typeof judge>, { k: "wrong" }> | null = null
  try {
    const w = wrongNow(S), J = w ? judge(read(w.v), on.map(i => lineOf(read(P.lines[i])))) : null
    if (J?.k === "wrong") was = J
  } catch { /* a line above, or the wrong one, has something openline.ts does not read */ }
  const t0 = was && crossed(q, was.slip, was.line)
  if (t0) { askCross(S, t0); return true }
  const all = terms(q), xAt = (q.L.some(isX) ? "L" : "R") as SideId, lump = st === "apart" ? lumpOf(q, xAt) : null, side = (s: SideId) => q[s].flatMap(t => at(S, t))
  const taps = all.map(t => ({ key: `${t.side}${t.i}`, ids: at(S, t) }))
  if (st === "both") {
    askTap(S, W("Which side do you want the $x$ terms on?"), [{ key: "L", ids: side("L") }, { key: "R", ids: side("R") }], (S2, s) => {
      P.chose = s
      askTap(S2, W("Good. Which $x$ term has to cross over?"), taps, (S3, key) => {
        const t = all.find(v => `${v.side}${v.i}` === key)!
        if (!isX(t)) say(S3, W("That's a number. Look for the $x$ terms."))
        else if (t.side === s) say(S3, `The $${termTex(t.p)}$ is already on that side.`)
        else askCross(S3, t)
      })
    })
  } else if (st === "apart" && !lump) {
    const ax = q[xAt].find(isX)!
    askTap(S, W(`What has to cross over to leave $${termTex(ax.p)}$ alone?`), taps, (S2, key) => {
      const t = all.find(v => `${v.side}${v.i}` === key)!
      if (isX(t)) say(S2, `The $${termTex(t.p)}$ can stay. Look at what is with it.`)
      else if (t.side !== xAt) say(S2, `The $${termTex(t.p)}$ is on the other side already.`)
      else askCross(S2, t)
    })
  } else if (st === "collect" || lump) {
    // the x terms first, if there are two of them on a side (or the numbers, if those are what came out wrong)
    const xl = [q.L.filter(isX), q.R.filter(isX)], nl = [q.L.filter(isNum), q.R.filter(isNum)]
    const list = lump ?? (was?.slip.kind === "number" ? [...nl, ...xl] : [...xl, ...nl]).find(l => l.length > 1)!
    const ns = list.map(t => (isX(t) ? t.p.x : t.p[""]) ?? 0), sum = ns.reduce((n, m) => n + m, 0), z = ns[ns.length - 1]
    const tex = (n: number) => `$${isX(list[0]) ? polyTex({ x: n }) : numTex(n)}$`
    ring(S, list.flatMap(t => at(S, t)))
    // what the usual slips come to: the last one's sign the wrong way round, and the answer's own sign
    const slips = [
      { n: sum - 2 * z, say: ns.length === 2 ? `That's $${z > 0 ? `${tex(ns[0])} - ${tex(z)}` : `${tex(ns[0])} + ${tex(-z)}`}$.`.replace(/\$(-?[\d.a-z]+)\$/g, "$1").replace(/^That's \$?/, "That's $").replace(/\$?\.$/, "$.") : `Check the sign in front of the ${tex(Math.abs(z))}.` },
      { n: -sum, say: "The number is right. Check its sign." },
    ]
    pick(S, `What is $${sumTex(list)}$?`, tex(sum), slips.filter((w, i) => Math.abs(w.n - sum) > 1e-9 && Math.abs(w.n) > 1e-9 && slips.findIndex(x => Math.abs(x.n - w.n) < 1e-9) === i).map(w => ({ t: tex(w.n), say: w.say })), `Yes, it's ${tex(sum)}.`, "Now write the whole line.")
  } else if (st === "divide" && workOut(q)) {
    const { n, d, v, tex: sumOf } = workOut(q)!
    ring(S, side(other(xAt)))
    const again = `How many times does $${numTex(Math.abs(d))}$ go into $${numTex(Math.abs(n))}$?`
    pick(S, `What is $${sumOf}$?`, `$${numTex(v)}$`, [...new Set([v < 0 ? -v : v + 1, n - d].filter(w => w !== v))].map(w => ({ t: `$${numTex(w)}$`, say: again })), `Yes, it's $${numTex(v)}$.`, "Now write your line.")
  } else if (st === "divide") {
    const ax = q[xAt].find(isX)!, c = ax.p.x, A = numTex(c), p = c < 0 ? `(${A})` : A
    ring(S, at(S, ax))
    // (an inequality's sign: it turns round after dividing by a negative)
    const turn = o.turn && c < 0 ? (S2: Scene) => { S2.choice = null; const h = turnAsk(c); askPick(S2, h.say, h.right, h.wrong, h.yes, h.end!) } : undefined
    if (turn && Math.abs(c + 1) < 1e-9) {
      pick(S, "How do you get rid of the minus in front of $x$?", "Divide both sides by $-1$", [{ t: "Take the minus off", say: "Then the two sides don't match any more." }], "Yes, divide both sides.", "", undefined, turn)
      return true
    }
    // (−x = 7: there is no number to divide by)
    if (Math.abs(c + 1) < 1e-9) {
      pick(S, "What gets rid of the minus in front of $x$?", "Changing the sign of both sides", [{ t: "Taking the minus off", say: "Then the two sides aren't equal any more." }], "Yes, both sides change sign.", "Now write your line.")
      return true
    }
    pick(S, `The $${A}$ multiplies $x$. What does it do when it crosses?`, `$\\div ${p}$`, [
      { t: `$${c < 0 ? "+" : "-"}${numTex(Math.abs(c))}$`, say: `The $${A}$ isn't added to $x$. It multiplies it.` },
      { t: `$\\times ${p}$`, say: "It does the opposite when it crosses." },
    ], "Yes, it turns into a divide.", "Now write your line.", undefined, turn)
  } else {
    const b = all.find(t => t.bracket)!, { out, inside } = b.bracket!, [c, d] = inside.map(s => termTex(poly(s))), p = `o${k}${b.side}${b.i}.`
    // (only the number in front, with its sign: that is what is asked about)
    ring(S, [`${p}s`, `${p}t`])
    pick(S, `What does the $${out.replace("−", "-")}$ multiply?`, `The $${c}$ and the $${d}$`, [{ t: `Only the $${c}$`, say: "It multiplies everything in the bracket." }], "Yes, it multiplies both.", all.filter(t => t.bracket).length > 1 ? "Do the same with the other bracket. Then write your line." : "Multiply both, then write your line.", S2 => {
      P.arrows = inside.map((_, i) => ({ from: [`${p}t`], to: [`${p}i${i}s`, `${p}i${i}t`], t0: S2.time + 0.2 + i * 0.5, under: true }))
    })
  }
  return true
}

/** After dividing an inequality by a negative: what happens to its sign (or to both of them)? */
export const turnAsk = (c: number, both = false): Extract<Hint, { k: "pick" }> => ({
  k: "pick", say: `You divide by $${numTex(c)}$. What happens to the ${both ? "two signs" : "sign"}?`, right: both ? "They both turn round" : "It turns round",
  wrong: [{ t: both ? "They stay as they are" : "It stays as it is", say: "Dividing by a negative turns the sign round." }],
  yes: "Yes. Dividing by a negative turns it round.", end: both ? "Now write all three parts." : "Now write your line.",
})

/** Two x terms, or two numbers, on the side the x terms are on: they are put together before anything crosses. */
function lumpOf(q: Line, s: SideId): Term[] | null {
  return [q[s].filter(isX), q[s].filter(t => isNum(t) && Math.abs(t.p[""] ?? 0) > 1e-9)].find(l => l.length > 1) ?? null
}

/** The next line of a simple equation, started: what does not change is written, and the student's part is left. */
export function linearBegin(line: string, chose: string | null, u: string): Begun | null {
  const q = lineOf(asX(line, u)), st = stageOf(q)
  const X = (q.L.some(isX) ? "L" : "R") as SideId
  const text = (t: Term) => q.v.slice(t.sign ?? t.from, t.to)
  const join = (ts: string[]) => ts.map((t, i) => (i === 0 ? t.replace(/^\+/, "") : /^[+−]/.test(t) ? t : `+${t}`)).join("")
  const some = (t: Term) => isNum(t) && Math.abs(t.p[""] ?? 0) > 1e-9
  const of = (p: { x: number }) => polyTex(p).replace(/-/g, "−").replace(/ /g, "")
  const out = (b: Begun): Begun => ({ ...b, v: u === "x" ? b.v : b.v.replace(/x/g, u) })
  /** The line, with the cursor at the end of this side. */
  const set = (s: SideId, mine: string, its: string) => out(s === "L" ? { v: `${mine}=${its}`, at: mine.length } : { v: `${its}=${mine}` })
  const cross = (t: Term) => {
    const to = other(t.side), rest = q[to].filter(v => some(v) || isX(v)).map(text)
    return set(to, join(rest), join(q[t.side].filter(v => v !== t).map(text)) || "0")
  }
  if (st === "both") {
    const to = (chose as SideId | null) ?? ((q.r.x ?? 0) > (q.l.x ?? 0) ? "R" : "L")
    return cross(q[other(to)].find(isX)!)
  }
  if (st === "apart" && lumpOf(q, X)) {
    // the x terms are put together for them, and the numbers are theirs (or the other way round, if there is only one number)
    const xs = q[X].filter(isX), ns = q[X].filter(some), its = join(q[other(X)].map(text)), sum = of({ x: xs.reduce((n, t) => n + (t.p.x ?? 0), 0) })
    if (ns.length > 1) return set(X, sum, its)
    const n = text(ns[0]), rest = /^[+−]/.test(n) ? n : `+${n}`
    return out(X === "L" ? { v: `${rest}=${its}`, at: 0 } : { v: `${its}=${rest}`, at: its.length + 1 })
  }
  if (st === "apart") return cross(q[X].find(some)!)
  if (st === "collect") {
    const nx = q[X].filter(isX), over = q[other(X)].filter(some), sum = of({ x: nx.reduce((n, t) => n + (t.p.x ?? 0), 0) })
    if (q[X].some(some)) return set(X, sum, "0")
    return over.length > 1 ? set(other(X), "", sum) : set(X, "", join(over.map(text)) || "0")
  }
  if (st === "divide") {
    const n = q[other(X)].find(isNum), ax = q[X].find(isX)
    if (workOut(q) || (ax && Math.abs((ax.p.x ?? 0) + 1) < 1e-9)) return out({ v: "x=" })
    return out({ v: `x=${n ? text(n).replace(/^\+/, "") : "0"}÷` })
  }
  // up to the first product of the bracket
  const b = terms(q).find(t => t.bracket)!, product = of(scale(poly(b.bracket!.inside[0]), poly(b.bracket!.out)[""] ?? 0) as { x: number })
  const sides = (["L", "R"] as const).map(s => {
    const before = q[s].slice(0, b.i).map(text), rest = q[s].slice(b.i + 1).map(text)
    if (s !== b.side) return { head: join(q[s].map(text)), tail: "" }
    return { head: join([...before, product]), tail: rest.map(t => (/^[+−]/.test(t) ? t : `+${t}`)).join("") }
  })
  return out({
    v: `${sides[0].head}${sides[0].tail}=${sides[1].head}${sides[1].tail}`,
    at: b.side === "L" ? sides[0].head.length : sides[0].head.length + sides[0].tail.length + 1 + sides[1].head.length,
  })
}

/** A number said in a phrase, as the student wrote it. */
const asSaid = (u: string) => inPhrase(u).replace(/\\tfrac/g, "\\frac")

/** x = 21 ÷ 7: a division that comes out whole, still to be worked out. */
function workOut(q: Line): { n: number; d: number; v: number; tex: string } | null {
  const [a, b] = q.v.split("="), u = a === "x" ? b : b === "x" ? a : ""
  const m = /^(−?\d+)÷\(?(−?\d+)\)?$/.exec(u)
  if (!m) return null
  const n = Number(m[1].replace("−", "-")), d = Number(m[2].replace("−", "-"))
  return Number.isInteger(n / d) ? { n, d, v: n / d, tex: `${n} \\div ${d < 0 ? `(${d})` : d}` } : null
}
