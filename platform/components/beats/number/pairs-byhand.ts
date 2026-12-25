/**
 * Two equations with two letters, by hand: pairs of numbers that fit one
 * equation, tried in a second one; two lines added, or one taken away, to see
 * whether a letter goes; a line multiplied until its terms match the other's.
 * What each choice does is shown, so the student sees which one works.
 */

import { type ELine, type ENode, atom, eqSlow, frac, lines, op, row } from "../equation"
import { type Scene, BLUE, CHALK, GREEN, PINK, QUIET, YELLOW, boxVal, choose, later, resetBeat, say, startInput } from "./scene"
import { type Beat, ghost, look, multiBox, room } from "./kit"
import { speak } from "./openboard"
import { held, monoTex, near, numTex } from "./openmath"

const keys = (S: Scene, eq = 4.4) => { resetBeat(S); room(S, true, eq, 3, true) }
const RULE = "rgba(232,230,224,0.7)", CLEAR = "rgba(0,0,0,0)"
/** ax + by = c, as three numbers. */
export type Eq3 = [number, number, number]
export type Two = [string, string]
const XY: Two = ["x", "y"]
const T = (c: number, l: string) => monoTex({ c, e: { [l]: 1 } })
/** Two things added, or one taken from the other. */
const sum = (a: string, b: string, add: boolean) => `${a} ${add ? "+" : "-"} ${held(b)}`

// ── lines in columns ─────────────────────────────────────────────────────

/** One line in columns. `op` stands in front of it, `tag` after it; `strike` crosses a column out (0 the first letter, 1 the second); `hide` leaves columns empty; `box` is the answer box in place of its number. A term and the sign before it are one piece. */
export interface Col { id: string; e: Eq3; op?: "+" | "-"; tag?: ENode; box?: ENode; strike?: { w: 0 | 1; t: number }; hide?: 0 | 1; lit?: 0 | 1; /** right: that column in green */ good?: 0 | 1; name?: string }
/** The room each column needs, so that every line's columns line up (and stay where they are as the numbers change). */
function widths(ls: { e: Eq3 }[], v: Two) {
  const most = (f: (e: Eq3) => string) => ls.map(l => f(l.e)).reduce((a, t) => (t.length > a.length ? t : a), "")
  return { x: most(e => T(e[0], v[0])), y: most(e => T(Math.abs(e[1]), v[1])), k: most(e => numTex(e[2])) }
}
const right = (id: string, tex: string, widest: string, more: Parameters<typeof atom>[2] = {}) => atom(id, `\\hphantom{${widest}}\\mathllap{${tex}}`, more)
const left = (id: string, tex: string, widest: string, more: Parameters<typeof atom>[2] = {}) => atom(id, `\\mathrlap{${tex}}\\hphantom{${widest}}`, more)
function colNode(l: Col, W: ReturnType<typeof widths>, v: Two): ENode {
  const p = l.id, x = l.hide === 0 || near(l.e[0], 0), y = l.hide === 1 || near(l.e[1], 0), st = (w: 0 | 1) => (l.strike?.w === w ? { strike: l.strike.t } : {}), lit = (w: 0 | 1) => (l.lit === w ? { pulse: true } : {})
  return row([
    ...(l.name ? [atom(`${p}n`, l.name, { col: QUIET, scale: 0.8 })] : []),
    right(`${p}o`, l.op ?? "", "+"),
    right(`${p}x`, x ? "" : T(l.e[0], v[0]), W.x, { col: l.good === 0 ? GREEN : BLUE, ...st(0), ...lit(0) }),
    // (a term with nothing before it carries its own sign: 5y, −7e)
    atom(`${p}y`, y ? `\\hphantom{\\;+\\;${W.y}}` : `${x ? "\\hphantom{\\;+\\;}" : `\\textcolor{${l.good === 1 ? GREEN : CHALK}}{\\;${l.e[1] < 0 ? "-" : "+"}\\;}`}\\hphantom{${W.y}}\\mathllap{${T(x ? l.e[1] : Math.abs(l.e[1]), v[1])}}`, { col: l.good === 1 ? GREEN : PINK, ...st(1), ...lit(1) }),
    atom(`${p}e`, "\\;=\\;"),
    l.box ?? left(`${p}k`, numTex(l.e[2]), W.k),
    ...(l.tag ? [l.tag] : []),
  ])
}
/** Two lines in columns, and (with `res`) a rule under them and the line they make. `most`: the biggest numbers they will have. */
export function block(p: string, a: Col, b: Col, v: Two = XY, res?: Col, most: { e: Eq3 }[] = []): ENode {
  const W = widths([a, b, ...(res ? [res] : []), ...most], v)
  const two = frac(`${p}ab`, colNode(a, W, v), colNode(b, W, v), CLEAR, true)
  return res ? frac(`${p}rl`, two, colNode(res, W, v), RULE, true) : two
}

// ── pairs that fit ───────────────────────────────────────────────────────

/** x + y = 7: the student types any pair that fits, then a different one. */
export function pairsBeat(id: string, text: string, o: { sum: number; again: string; end: string }): Beat {
  let found: Two[] = []
  // (each letter, and each number of a pair found, in the middle of a place as wide as a box)
  const wide = (i: string, tex: string, col: string) => atom(i, `\\hspace{1.3em}\\mathclap{${tex}}\\hspace{1.3em}`, { col }), t = numTex(o.sum)
  const start = (S: Scene) => startInput(S, {
    kind: "multi", shape: "split", boxes: ["", ""], answer: o.sum, typed: found.length ? `${o.sum - 2}\n2` : `${o.sum - 4}\n4`, boxNeg: [true, true], boxDec: [true, true],
    check: (_S2, inp) => {
      const [a, b] = inp.boxes.map(boxVal), [A, B] = [a, b].map(numTex)
      if (!Number.isFinite(a + b)) return { v: "notyet", say: "Type a number in each box." }
      if (!near(a + b, o.sum)) return { v: "wrong", say: `$${sum(A, B, true)}$ is $${numTex(a + b)}$, not $${t}$.`, ok: [0] }
      return found.some(f => near(boxVal(f[0]), a)) ? { v: "notyet", say: "You have that pair already. Find a different one." } : { v: "right" }
    },
    onRight: S2 => {
      const inp = S2.input!
      found = [...found, [inp.boxes[0], inp.boxes[1]]]
      if (found.length > 1) { speak(S2, o.end); return }
      speak(S2, o.again)
      later(S2, 1.3, S3 => { eqSlow(S3.eq, 0.6, 0.1, true); start(S3); look(S3, ["eq", "keypad"]) })
    },
  })
  return {
    id, say: text,
    enter: S => {
      keys(S)
      found = []
      start(S)
      // three rows from the start (the last one empty at first), so a pair stays where it was typed
      S.eqFn = S2 => {
        const typing = found.length - (S2.input?.state === "right" ? 1 : 0)
        const line = (i: number): ELine => {
          if (i > typing) return { l: ghost("0 + 0", `g${i}`), eq: op(`ge${i}`, "\\phantom{=}"), r: ghost(t, `gr${i}`) }
          const f = found[i], eq = op(`fe${i}`, "="), r = atom(`fr${i}`, t)
          if (i === typing) return { l: row([multiBox(S2, 0), op(`fp${i}`, "+"), multiBox(S2, 1)]), eq, r }
          return { l: row([wide(`fx${i}`, numTex(boxVal(f[0])), BLUE), op(`fp${i}`, "+"), wide(`fy${i}`, held(numTex(boxVal(f[1]))), PINK)]), eq, r, tick: atom(`ft${i}`, "\\checkmark", { col: GREEN }) }
        }
        return lines([{ l: row([wide("px", "x", BLUE), op("pp", "+"), wide("py", "y", PINK)]), eq: op("pe", "="), r: atom("pr", t) }, line(0), line(1)], 0, 0)
      }
      look(S, ["eq", "keypad"])
    },
    done: () => found.length > 1,
    advanceAfter: 4600,
    walk: [
      { say: "$x$ can be any number you like.", show: S => { S.eqLit = ["px"] } },
      { say: `Then $y$ is what's left of $${t}$.`, show: S => { S.eqLit = ["py"] } },
    ],
  }
}

/** The pairs that fit x + y, in a row. A tap on one puts it into a second equation; only one of them fits that too. */
export function trialBeat(id: string, text: string, o: { sum: number; xs: number[]; a: number; b: number; r: number; end: string }): Beat {
  const { a, b, r } = o, side = `${T(a, "x")} + ${T(b, "y")}`, val = (x: number) => a * x + b * (o.sum - x)
  let tried: number[] = [], touched = 0
  const cell = (i: string, tex: string, col: string, more = {}) => atom(i, `\\hphantom{00}\\mathllap{${tex}}`, { col, ...more })
  const col = (k: string, x: ENode, y: ENode, v: ENode) => frac(`${k}r`, frac(`${k}q`, x, y, CLEAR), v, CLEAR)
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      tried = []
      touched = S.time
      S.eqFn = S2 => {
        const got = S2.got.has("found"), lab = (i: string, tex: string, c: string) => atom(i, `\\hphantom{${side}}\\mathllap{${tex}}`, { col: c })
        return row([
          col("l", lab("lx", "x", BLUE), lab("ly", "y", PINK), lab("lv", side, CHALK)),
          ...o.xs.map((x, i) => {
            const fits = val(x) === r, dim = got && !fits ? { dim: 0.4 } : {}, on = tried.includes(i)
            return col(`c${i}`, cell(`cx${i}`, String(x), got && fits ? GREEN : BLUE, dim), cell(`cy${i}`, String(o.sum - x), got && fits ? GREEN : PINK, dim),
              on ? cell(`cv${i}`, String(val(x)), fits ? GREEN : CHALK, dim) : cell(`cq${i}`, "?", YELLOW, got ? { dim: 0.15 } : { pulse: true }))
          }),
        ], 0.55)
      }
      const all = o.xs.flatMap((_, i) => [`cx${i}`, `cy${i}`, `cv${i}`, `cq${i}`]), good = o.xs.findIndex(x => val(x) === r)
      S.atomTaps = all
      S.atomWant = [`cq${good}`]
      S.onAtomTap = (S2, aid) => {
        const i = Number(aid.slice(2)), x = o.xs[i], y = o.sum - x
        if (S2.got.has("found") || tried.includes(i)) return
        touched = S2.time
        tried = [...tried, i]
        eqSlow(S2.eq, 0.6, 0.1, true)
        const work = `${a === 1 ? "" : `${a} \\times `}${x} + ${b === 1 ? "" : `${b} \\times `}${y}`
        if (val(x) !== r) { speak(S2, `$${work}$ is $${val(x)}$, but it has to be $${r}$.`); return }
        S2.got.add("found")
        S2.atomTaps = null
        S2.flashGood = 1
        S2.touched = "eq"
        speak(S2, `$${work}$ is $${r}$. ${o.end}`)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("found"),
    advanceAfter: 5600,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("found") && S.time - touched >= 14,
      act: S => {
        touched = S.time
        const last = tried.at(-1)
        speak(S, last === undefined ? `Tap a pair, and I'll put it into $${side}$.` : val(o.xs[last]) < r === a > b ? "That was too small. Try a bigger $x$." : "That was too big. Try a smaller $x$.")
      },
    },
  }
}

/** Two lines in columns: the student taps the two terms that are the same. The first one tapped is lit until the second. */
export function sameBeat(id: string, text: string, o: { p: string; a: Eq3; b: Eq3; v?: Two; w: 0 | 1; end: string }): Beat {
  const v = o.v ?? XY, eqs = [o.a, o.b], all = ["ax", "ay", "bx", "by"].map(k => o.p + k)
  const at = (aid: string) => ({ i: aid[o.p.length] === "a" ? 0 : 1, w: aid.endsWith("x") ? 0 : 1 })
  const termOf = (aid: string) => { const { i, w } = at(aid); return T(eqs[i][w], v[w]) }
  let first: string | null = null, touched = 0
  return {
    id, say: text,
    enter: S => {
      keys(S)
      first = null
      touched = S.time
      const most = [true, false].map(k => ({ e: madeOf(o.a, o.b, k) }))
      S.eqFn = S2 => {
        const good = S2.got.has("tapped") ? o.w : undefined
        const line = (i: 0 | 1): Col => ({ id: `${o.p}${"ab"[i]}`, e: eqs[i], good, lit: good === undefined && first && at(first).i === i ? (at(first).w as 0 | 1) : undefined })
        return block(o.p, line(0), line(1), v, undefined, most)
      }
      S.atomTaps = all
      S.atomWant = [`${o.p}a${o.w ? "y" : "x"}`]
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("tapped") || aid === first) return
        touched = S2.time
        S2.note = null
        // (one from the same line is a new first)
        if (!first || at(first).i === at(aid).i) { first = aid; S2.atomWant = [`${o.p}${at(aid).i ? "a" : "b"}${o.w ? "y" : "x"}`]; return }
        const one = first
        first = null
        S2.atomWant = [`${o.p}a${o.w ? "y" : "x"}`]
        if (termOf(one) !== termOf(aid)) { say(S2, `$${termOf(one)}$ and $${termOf(aid)}$ aren't the same.`, "wrong", 4.6); return }
        S2.got.add("tapped")
        S2.atomTaps = null
        S2.flashGood = 1
        S2.touched = "eq"
        speak(S2, o.end)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: 3400,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("tapped") && S.time - touched >= 14,
      act: S => { touched = S.time; speak(S, first ? "Now tap one in the other line." : `Compare the $${v[0]}$ terms, then the $${v[1]}$ terms.`) },
    },
  }
}

// ── making a letter go ───────────────────────────────────────────────────

export interface Go {
  /** what its pieces are called (the same from beat to beat, so the lines stay where they are) */
  p: string
  a: Eq3; b: Eq3; v?: Two
  /** the letter that can go: 0 the first, 1 the second */
  w: 0 | 1
  end: string
  /** the number of the line they make is left for the student (the beat after asks for it) */
  blank?: boolean
}
/** The line two others make, added or taken away. */
export const madeOf = (a: Eq3, b: Eq3, add: boolean) => a.map((c, i) => (add ? c + b[i] : c - b[i])) as Eq3
export const goneWell = (o: Go) => Math.sign(o.a[o.w]) !== Math.sign(o.b[o.w])
/** Add the two lines, or take one away: the line it makes comes up under them, and the student sees whether the letter has gone. */
export function goBeat(id: string, text: string, o: Go & { after?: number }): Beat {
  const v = o.v ?? XY, add = goneWell(o), U = v[o.w]
  return {
    id, say: text,
    enter: S => {
      keys(S)
      let pick: boolean | null = null, at = 0
      S.eqFn = () => {
        const ok = pick === add, strike = ok ? { w: o.w, t: at + 0.5 } : undefined
        const e = pick === null ? null : madeOf(o.a, o.b, pick)
        return block(o.p, { id: `${o.p}a`, e: o.a, strike }, { id: `${o.p}b`, e: o.b, op: pick === null ? undefined : pick ? "+" : "-", strike }, v,
          e ? { id: `${o.p}${ok ? "g" : "h"}`, e, lit: ok ? undefined : o.w, box: ok && o.blank ? atom(`${o.p}gq`, "\\square", { col: QUIET }) : undefined } : undefined, [true, false].map(k => ({ e: madeOf(o.a, o.b, k) })))
      }
      choose(S, ["Add the lines", "Take one line away"], add ? 0 : 1, (S2, k, right) => {
        pick = k === 0
        at = S2.time
        eqSlow(S2.eq, 0.9, 0.1, true)
        const s = sum(T(o.a[o.w], U), T(o.b[o.w], U), pick), c = madeOf(o.a, o.b, pick)[o.w]
        if (!right) { speak(S2, `$${s}$ is $${T(c, U)}$, so $${U}$ is still there.`); return }
        speak(S2, `$${s}$ is $0$. ${o.end}`)
        S2.got.add("picked")
      })
      look(S, ["eq", "chips"])
    },
    done: S => S.got.has("picked"),
    advanceAfter: o.after ?? 5200,
  }
}

/**
 * Lines multiplied by hand: the − and + after a line change the number it is
 * multiplied by, and every term of it changes together. It is done when one
 * letter has the same number in front of it in both lines (or the opposite one).
 */
export function matchBeat(id: string, text: string, o: { p: string; a: Eq3; b: Eq3; v?: Two; /** which lines can be multiplied */ can: [boolean, boolean]; most?: number; /** the letter that matches is kept under this name, for the beats after */ keep?: string; end: (letter: string, term: string) => string }): Beat {
  const v = o.v ?? XY, most = o.most ?? 5, base = [o.a, o.b]
  let by = [1, 1], touched = 0, moved = false
  const now = (i: number) => base[i].map(c => c * by[i]) as Eq3
  const same = (): 0 | 1 | null => { const [a, b] = [now(0), now(1)], w = ([1, 0] as const).find(k => near(Math.abs(a[k]), Math.abs(b[k]))); return w ?? null }
  /** A good next tap: towards the nearest numbers that make a letter match. */
  const next = (): string[] => {
    const to = Array.from({ length: most * most }, (_, i) => [1 + Math.floor(i / most), 1 + (i % most)])
      .filter(m => [0, 1].every(i => o.can[i] || m[i] === 1) && [0, 1].some(k => near(Math.abs(base[0][k] * m[0]), Math.abs(base[1][k] * m[1]))))
      .sort((m, n) => Math.abs(m[0] - by[0]) + Math.abs(m[1] - by[1]) - Math.abs(n[0] - by[0]) - Math.abs(n[1] - by[1]))[0]
    const i = to ? [0, 1].find(i => to[i] !== by[i]) : undefined
    return i === undefined ? [] : [`${o.p}${"ab"[i]}${to[i] > by[i] ? "up" : "dn"}`]
  }
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      by = [1, 1]
      touched = S.time
      moved = false
      S.eqFn = S2 => {
        const over = S2.got.has("match"), w = over ? same() ?? undefined : undefined
        const line = (i: number): Col => {
          const k = `${o.p}${"ab"[i]}`, act = o.can[i] && !over
          return {
            id: k, e: now(i), lit: w, name: `(${i + 1})\\;`,
            tag: !o.can[i] ? undefined : row([
              atom(`${k}sp`, "\\quad"),
              atom(`${k}dn`, "\\ominus", { col: YELLOW, scale: 1.25, dim: !act ? 0 : by[i] > 1 ? 1 : 0.3 }),
              atom(`${k}by`, `\\times ${by[i]}`, { col: YELLOW }),
              atom(`${k}up`, "\\oplus", { col: YELLOW, scale: 1.25, dim: !act ? 0 : by[i] < most ? 1 : 0.3, ...(act && !moved ? { pulse: true } : {}) }),
            ], 0.22),
          }
        }
        return block(o.p, line(0), line(1), v, undefined, [0, 1].map(i => ({ e: base[i].map(c => c * (o.can[i] ? most : 1)) as Eq3 })))
      }
      S.atomTaps = [0, 1].flatMap(i => (o.can[i] ? [`${o.p}${"ab"[i]}dn`, `${o.p}${"ab"[i]}up`] : []))
      S.atomWant = next()
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("match")) return
        const i = aid[o.p.length] === "a" ? 0 : 1, d = aid.endsWith("up") ? 1 : -1, to = by[i] + d
        if (to < 1 || to > most) return
        by[i] = to
        S2.atomWant = next()
        touched = S2.time
        moved = true
        eqSlow(S2.eq, 0.5, 0.05, true)
        const w = same()
        if (w === null) { const [a, b] = [now(0), now(1)]; speak(S2, to === 1 ? `Line $(${i + 1})$ is back as it was.` : o.can[0] && o.can[1] ? `Every term of line $(${i + 1})$ is times $${to}$.` : `Every term is times $${to}$. $${T(a[1], v[1])}$ and $${T(b[1], v[1])}$ don't match yet.`); return }
        S2.got.add("match")
        if (o.keep) S2.saved[o.keep] = w
        S2.atomTaps = null
        S2.flashGood = 1
        S2.touched = "eq"
        speak(S2, o.end(v[w], T(Math.abs(now(0)[w]), v[w])))
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("match"),
    advanceAfter: 5200,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("match") && S.time - touched >= 14,
      act: S => {
        touched = S.time
        if (!moved) { speak(S, "Tap the plus after a line to multiply it."); return }
        const [a, b] = [0, 1].map(i => Math.abs(base[i][0]))
        speak(S, o.can[0] && o.can[1] ? `Look at $${T(a, v[0])}$ and $${T(b, v[0])}$. What do $${numTex(a)}$ and $${numTex(b)}$ both go into?` : `Keep going until the $${v[1]}$ terms are the same.`)
      },
    },
  }
}
