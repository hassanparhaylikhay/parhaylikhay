/**
 * A tree diagram (Unit 8): one thing happens, then another, and each path
 * from the left to the right is one result. The probabilities stand by the
 * branches and the outcomes at their ends, as the paper prints them.
 *
 * It is drawn with the people piece: the branches with a pen, one after
 * another, and a path that is looked at is gone over in yellow. The student
 * types on the branches and at the ends, and taps a path at its end (or on
 * its last branch).
 *
 * What the student wrote on a branch stays as they wrote it (3/5 or 6/10),
 * and their answers are read against the tree: a path worked out on its own
 * goes to the end of that path, and a wrong number is told apart by what it
 * is on this tree (another path, the two branches added, one branch only).
 *
 * Branches are named by their place: "0", "1" for the first ones from the
 * top, "00", "01" for the ones after branch 0. Ends are numbered from the top.
 */

import type { Vec } from "../geometry"
import { type Beat, type Walk, look } from "./kit"
import { type Scene, CHALK, YELLOW, algValue, boxVal, plainLen, startInput } from "./scene"
import { type PBox, type PDot, type PLab, type PLine, people } from "./people"
import { inTable, keys, pic, speak, tapOn } from "./stat-kit"
import { type PAsk, askP, fracOf } from "./chance"
import { parse, small, tex } from "./openmath"

export interface Twig {
  /** the outcome, on one line or two ("Team does\nnot win") */
  name: string
  /** how it is said in a sentence ("the team wins"), where the name does not do */
  word?: string
  /** its probability as it is typed: "0.7", "6÷10" */
  p: string
  /** a counter of this colour stands before the name */
  col?: string
  /** what is left in the bag after it: small counters under its name, by their colours */
  left?: string[]
  then?: Twig[]
}
export interface PTree {
  /** its own letters: a tree keeps its place through the beats */
  id: string
  /** what stands over the first and the second outcomes */
  heads?: [string, string]
  twigs: Twig[]
}
export interface TreeO {
  /** only the first branches are there */
  first?: boolean
  /** the branches that have their probability written (left out: all of them) */
  has?: (key: string) => boolean
  /** the student types on these, in this order: branches, and ends as "=0" */
  typed?: string[]
  /** paths gone over in yellow, by their ends */
  lit?: number[]
  /** what is written at the ends */
  ends?: Record<number, string>
  /** something else is written by a branch than its probability ("x") */
  as?: Record<string, string>
  /** what is left in the bag is shown under these first outcomes */
  left?: number[]
  /** what stands over the outcomes is left out, where there is no room for it */
  plain?: boolean
  /** room is kept at the ends for their probabilities */
  wide?: boolean
  tap?: boolean
  next?: number
}

// ── what is on it ────────────────────────────────────────────────────────

interface End { e: number; i: number; j: number; keys: [string, string]; twigs: [Twig, Twig] }
export const endsOf = (T: PTree): End[] => {
  let e = 0
  return T.twigs.flatMap((a, i) => (a.then ?? []).map((b, j) => ({ e: e++, i, j, keys: [`${i}`, `${i}${j}`] as [string, string], twigs: [a, b] as [Twig, Twig] })))
}
const twigAt = (T: PTree, key: string): Twig => (key.length > 1 ? T.twigs[Number(key[0])].then![Number(key[1])] : T.twigs[Number(key)])
const wordOf = (t: Twig) => t.word ?? t.name.replace(/\n/g, " ")
/** "hit, then miss" */
export const pathName = (T: PTree, e: number) => endsOf(T)[e].twigs.map(wordOf).join(", then ")
const val = (p: string) => algValue(p, {}) ?? NaN
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9
const isDec = (T: PTree) => /\./.test(T.twigs[0].p)

const savedAt = (T: PTree) => `ptree-${T.id}`
/** A branch's probability as the student wrote it, or as it is given. */
const pOf = (S: Scene, T: PTree, key: string) => (S.saved[savedAt(T)] as Record<string, string> | undefined)?.[key] ?? twigAt(T, key).p
/** A number, or a small fraction (with a letter in it, too). */
export const pTex = (p: string) => { const m = /^(\d+)÷(\d+)$/.exec(p), n = !m && /[a-z(]/.test(p) ? parse(p) : null; return m ? `\\tfrac{${m[1]}}{${m[2]}}` : n ? small(tex(n)) : p }
const clean = (v: number) => String(Number(v.toFixed(6)))
/** What a calculation comes to, as it is written on the tree: 0.21, or 6/25 as it comes out of 3/5 × 2/5. */
const worth = (t: string) => { const f = /\./.test(t) ? null : fracOf(t); return f ? (f[1] === 1 ? String(f[0]) : `\\tfrac{${f[0]}}{${f[1]}}`) : clean(val(t)) }
const along = (S: Scene, T: PTree, e: number) => endsOf(T)[e].keys.map(k => pOf(S, T, k)).join("×")
/** The probability of the path that ends at e, worked out from its branches. */
export const endTex = (S: Scene, T: PTree, e: number) => worth(along(S, T, e))

// ── drawing it ───────────────────────────────────────────────────────────

/** Units a letter of a name takes, and the sizes of the parts. */
const CH = 0.31, FIRST = 3.3, SECOND = 3.1, GAP = 0.24, BOX: Vec = [1.45, 1.18], DOT = 0.72
const linesOf = (t: Twig) => t.name.split("\n")
const wide = (t: Twig) => Math.max(...linesOf(t).map(plainLen)) * CH + (t.col ? DOT : 0)
/** A small fraction is written bigger than a decimal, as far as there is room between the branches. */
const bigger = (tex: string) => (tex.startsWith("\\tfrac") ? { size: 1.7, fit: 0.86 } : { size: 1.08 })
/** What is left in a bag: small counters, at most five in a line. */
const LEFT = { r: 0.17, gap: 0.42, per: 5 }
function plan(T: PTree) {
  // (nine paths are closer together and longer, so that they are as big as the board allows)
  // (a first branch with nothing after it takes the room of one end)
  const ends = endsOf(T), at: number[] = [], mid: number[] = []
  let n = 0
  for (const t of T.twigs) { const k = t.then?.length ?? 0; for (let j = 0; j < k; j++) at.push(n + j); mid.push(n + Math.max(0, k - 1) / 2); n += k || 1 }
  const many = n > 6, d = many ? 1.6 : 2, H = d * n
  const yEnd = (e: number) => H - d / 2 - d * at[e], yTwig = (i: number) => H - d / 2 - d * mid[i]
  const n1 = Math.max(...T.twigs.map(t => Math.max(wide(t), Math.min(LEFT.per, t.left?.length ?? 0) * LEFT.gap))), n2 = Math.max(...ends.map(q => wide(q.twigs[1])))
  const x1 = many ? 4.3 : FIRST, xs = x1 + 2 * GAP + n1, x2 = xs + (many ? 4.6 : SECOND), x3 = x2 + GAP + n2 + 0.35
  return { ends, d, H, yEnd, yTwig, n1, n2, x1, xs, x2, x3, root: T.twigs.reduce((s, _t, i) => s + yTwig(i), 0) / T.twigs.length }
}
type Plan = ReturnType<typeof plan>
const lineOf = (T: PTree, q: Plan, key: string): [Vec, Vec] => {
  const i = Number(key[0])
  if (key.length === 1) return [[0.05, q.root], [q.x1, q.yTwig(i)]]
  return [[q.xs, q.yTwig(i)], [q.x2, q.yEnd(q.ends.find(d => d.keys[1] === key)!.e)]]
}
/** The middle of what is written by a branch: over one that goes up, under one that goes down. One between two others has it on the side with more room (over it, if they are the same), and further along, where there is more room between them. */
function byLine(T: PTree, q: Plan, key: string): Vec {
  const [a, b] = lineOf(T, q, key), k = Number(key[key.length - 1]), fan = key.length > 1 ? T.twigs[Number(key[0])].then!.length : T.twigs.length
  const s = (b[1] - a[1]) / (b[0] - a[0]), yOf = (n: number) => lineOf(T, q, key.slice(0, -1) + n)[1][1], mid = k > 0 && k < fan - 1
  const up = mid ? yOf(k - 1) - b[1] > b[1] - yOf(k + 1) - 1e-6 : s > -1e-9
  const t = mid ? 0.74 : 0.47, off = Math.abs(s) * (BOX[0] / 2) + BOX[1] / 2 + 0.07
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + (up ? off : -off)]
}

export const tree = (T: PTree, o: TreeO = {}) => (S: Scene) => {
  const q = plan(T), up = (k: string) => !!S.people?.lines.some(l => l.id === `${T.id}l${k}`)
  const firsts = T.twigs.map((_t, i) => `${i}`), seconds = o.first ? [] : q.ends.map(d => d.keys[1]), all = [...firsts, ...seconds]
  // (the pen draws the first branches, then the ones after each of them)
  const fresh = !up("0"), late = (k: string) => (k.length === 1 ? 0.15 + 0.55 * Number(k) : (fresh ? 0.95 + 0.55 * T.twigs.length : 0.2) + 0.32 * seconds.indexOf(k))
  const lines: (PLine & { wait?: number; dur?: number })[] = all.map(k => { const [a, b] = lineOf(T, q, k); return { id: `${T.id}l${k}`, a, b, pts: [a, b], w: 2.2, col: "#a8a59c", wait: up(k) ? 0 : late(k), dur: 0.7 } })
  const labs: (PLab & { wait?: number })[] = [], dots: (PDot & { wait?: number })[] = [], boxes: PBox[] = []
  const lit = new Set((o.lit ?? []).flatMap(e => q.ends[e].keys))
  for (const k of lit) { const [a, b] = lineOf(T, q, k); lines.push({ id: `${T.id}y${k}`, a, b, pts: [a, b], w: 4.6, col: YELLOW, wait: k.length === 1 ? 0 : 0.45, dur: 0.6 }) }
  for (const k of all) {
    const t = twigAt(T, k), [, b] = lineOf(T, q, k), wait = up(k) ? 0 : late(k) + 0.6, col = lit.has(k) ? YELLOW : CHALK, text = linesOf(t), room = k.length === 1 ? q.n1 : q.n2
    // the name: the first ones in the middle of their room, the ends from the left
    const w = wide(t), x = b[0] + GAP + (k.length === 1 ? (room - w) / 2 : 0)
    if (t.col) dots.push({ id: `_${T.id}d${k}`, at: [x + 0.3, b[1]], col: t.col, r: 0.3, wait })
    text.forEach((s, i) => { const y = b[1] + ((text.length - 1) / 2 - i) * 0.74; labs.push({ id: `${T.id}n${k}-${i}`, at: k.length === 1 && !t.col ? [x + w / 2, y] : [x + (t.col ? DOT : 0), y], tex: s, phrase: true, fit: 0.58, col, wait, ...(k.length === 1 && !t.col ? {} : { from: "left" as const }) }) })
    if (k.length === 1 && t.left && o.left?.includes(Number(k))) t.left.forEach((col, i) => {
      const row = Math.floor(i / LEFT.per), n = Math.min(LEFT.per, t.left!.length - row * LEFT.per)
      dots.push({ id: `_${T.id}left${k}-${i}`, at: [b[0] + GAP + room / 2 + ((i % LEFT.per) - (n - 1) / 2) * LEFT.gap, b[1] - 0.72 - row * LEFT.gap], col, r: LEFT.r, wait: wait + 0.3 + i * 0.08 })
    })
    const c = byLine(T, q, k), at = o.typed?.indexOf(k) ?? -1
    if (at >= 0) boxes.push({ id: `${T.id}t${k}`, x0: c[0] - BOX[0] / 2, x1: c[0] + BOX[0] / 2, y0: c[1] - BOX[1] / 2, y1: c[1] + BOX[1] / 2, cell: true, edge: false, fill: 0, box: at })
    else if (o.as?.[k] || (o.has?.(k) ?? true)) { const p = o.as?.[k] ?? pTex(pOf(S, T, k)); labs.push({ id: `${T.id}p${k}`, at: c, tex: p, ...bigger(p), wait: wait ? wait + 0.2 : 0 }) }
  }
  for (const d of o.first ? [] : q.ends) {
    const y = q.yEnd(d.e), at = o.typed?.indexOf(`=${d.e}`) ?? -1, tex = o.ends?.[d.e]
    if (at >= 0) boxes.push({ id: `${T.id}t=${d.e}`, x0: q.x3, x1: q.x3 + 1.9, y0: y - 0.64, y1: y + 0.64, cell: true, edge: false, fill: 0, box: at })
    else if (tex) labs.push({ id: `${T.id}q${d.e}`, at: [q.x3, y], tex, ...bigger(tex), from: "left", col: lit.has(d.keys[1]) ? YELLOW : CHALK, wait: 0.2 })
    if (o.tap) boxes.push(
      { id: `${T.id}e${d.e}`, x0: q.x2 + 0.06, x1: q.x2 + GAP + q.n2 + 0.2, y0: y - q.d * 0.37, y1: y + q.d * 0.37, cell: true, edge: false, fill: 0, breathe: !o.lit?.includes(d.e) },
      { id: `${T.id}f${d.e}`, x0: q.xs, x1: q.x2, y0: Math.min(y, q.yTwig(d.i)), y1: Math.max(y, q.yTwig(d.i)), cell: true, edge: false, fill: 0 },
    )
  }
  let right = q.x3 + (o.wide || o.ends || o.typed?.some(k => k[0] === "=") ? 2 : -0.2)
  if (T.heads && !o.plain) {
    const half = plainLen(T.heads[1]) * CH * 0.5, x = Math.min(q.x2 + GAP + q.n2 / 2, Math.max(right, q.x2 - 0.4 + 2 * half) - half)
    if (!o.first) right = Math.max(right, x + half + 0.25)
    labs.push({ id: `${T.id}h0`, at: [q.x1 + GAP + q.n1 / 2, q.H + 0.5], tex: T.heads[0], phrase: true, col: "#a8a59c", wait: 0.1 })
    if (!o.first) labs.push({ id: `${T.id}h1`, at: [x, q.H + 0.5], tex: T.heads[1], phrase: true, col: "#a8a59c", wait: fresh ? late("00") - 0.3 : 0.1 })
  }
  people(S, { lines, labs, dots, boxes, r: 0.5, quiet: true, tap: o.tap ? "box" : null, want: o.next === undefined ? undefined : `box:${T.id}e${o.next}`, view: [-0.1, right, 0, q.H + (T.heads ? (o.plain ? 0.75 : 1) : 0)] })
}
/** Seconds the pen takes to draw the whole tree. */
export const treeSecs = (T: PTree) => 0.95 + 0.55 * T.twigs.length + 0.32 * endsOf(T).length + 1

// ── typing on it ─────────────────────────────────────────────────────────

const one = (p: string) => /^\d+(\.\d+)?$|^\d+÷\d+$/.test(p)
const keep = (S: Scene, T: PTree, key: string, p: string) => { S.saved[savedAt(T)] = { ...(S.saved[savedAt(T)] as Record<string, string> | undefined), [key]: p } }

interface Fill {
  /** the branches that have their probability already (left out: all the others) */
  has?: (key: string) => boolean
  first?: boolean
  left?: number[]
  as?: Record<string, string>
  /** what to say about a wrong one, before the usual slips are looked for */
  why?: (key: string, v: number) => string | null
  walk: Walk
  then?: (S: Scene) => void
  /** said when they are all right */
  says?: string
  wait?: number
  other?: string
}
/** Boxes on the tree that are typed in one after another. */
function boxesOn(id: string, text: string, T: PTree, typed: string[], o: Fill, want: (S: Scene) => string[], why: (S: Scene, k: number, vals: number[]) => string): Beat {
  const draw = tree(T, { typed, has: k => !typed.includes(k) && (o.has?.(k) ?? true), first: o.first, left: o.left, as: o.as })
  return {
    id, say: text,
    enter: S => {
      const w = want(S)
      inTable(S)
      draw(S)
      startInput(S, {
        kind: "multi", full: true, boxes: typed.map(() => ""), answer: val(w[0]), typed: w.join("\n"), boxDec: typed.map(() => true),
        check: (S2, inp) => {
          const vals = inp.boxes.map(boxVal), bad = vals.findIndex((v, i) => !near(v, val(w[i])))
          return bad < 0 ? { v: "right" } : { v: "wrong", say: why(S2, bad, vals), ok: vals.flatMap((v, i) => (near(v, val(w[i])) ? [i] : [])) }
        },
        onRight: S2 => {
          S2.touched = "graph"
          typed.forEach((k, i) => { const p = S2.input!.boxes[i]; if (k[0] !== "=" && one(p)) keep(S2, T, k, p) })
          if (o.says) speak(S2, o.says)
          o.then?.(S2)
        },
      })
      look(S, ["keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: o.wait ?? 3200,
    walk: o.walk,
  }
}

/** Write the probabilities on these branches. */
export function fillTree(id: string, text: string, T: PTree, typed: string[], o: Fill): Beat {
  return boxesOn(id, text, T, typed, o, () => typed.map(k => twigAt(T, k).p), (S, bad, vals) => {
    const key = typed[bad], v = vals[bad], mine = key.length > 1 ? T.twigs[Number(key[0])].then! : T.twigs, me = twigAt(T, key), said = o.why?.(key, v)
    if (said) return said
    if (v > 1) return "A probability is never more than $1$."
    if (mine.length === 2) {
      const by = mine.find(t => t !== me)!, sib = `${key.slice(0, -1)}${mine.indexOf(by)}`, k = typed.indexOf(sib), there = k < 0 || near(vals[k], val(by.p))
      if (near(v, val(by.p)) && there) return `$${pTex(k < 0 ? by.p : pOf(S, T, sib))}$ is for “${wordOf(by)}”. What is left for “${wordOf(me)}”?`
      if (!near(v + (k < 0 ? val(by.p) : vals[k]), 1)) return o.other ?? "The two branches from one point have to add up to $1$."
    }
    return o.other ?? `What is the probability of “${wordOf(me)}” here?`
  })
}
/** Write the probabilities at these ends. */
export function fillEnds(id: string, text: string, T: PTree, ends: number[], o: Fill & { /** ends that have theirs already */ got?: number[] }): Beat {
  const b = boxesOn(id, text, T, ends.map(e => `=${e}`), o, S => ends.map(e => { const f = fracOf(along(S, T, e)); return f && !isDec(T) ? `${f[0]}÷${f[1]}` : clean(val(along(S, T, e))) }), (S, bad, vals) => {
    const e = ends[bad], v = vals[bad], [p, q] = endsOf(T)[e].keys.map(k => val(pOf(S, T, k)))
    if (near(v, p + q)) return "That adds the two branches. Along a path you multiply."
    if (near(v, p) || near(v, q)) return "That is only one of the two branches on the path."
    const other = endsOf(T).find(d => d.e !== e && near(v, val(along(S, T, d.e))))
    if (other) return `That is the one for ${pathName(T, other.e)}. This end is ${pathName(T, e)}.`
    return `This end is ${pathName(T, e)}. Multiply the two numbers on the way to it.`
  })
  const enter = b.enter
  return { ...b, enter: S => { enter(S); if (o.got?.length) { const inp = S.input; tree(T, { typed: ends.map(e => `=${e}`), ends: Object.fromEntries(o.got.map(e => [e, endTex(S, T, e)])) })(S); S.input = inp } } }
}

// ── paths ────────────────────────────────────────────────────────────────

/** Tap every path that is wanted, at its end. */
export function tapPaths(id: string, text: string, T: PTree, want: number[], o: { /** what a wrong path is missing: said after its name */ why: string | ((e: number) => string); says?: string; walk?: Walk; ends?: number[]; wait?: number }): Beat {
  const num = (k: string) => Number(/\d+$/.exec(k)![0])
  const draw = (S: Scene, lit: number[], tap: boolean) => tree(T, { lit, tap, next: tap ? want.find(e => !lit.includes(e)) : undefined, ends: o.ends ? Object.fromEntries(o.ends.map(e => [e, endTex(S, T, e)])) : undefined })(S)
  return tapOn(id, text, S => { pic(S); draw(S, [], true) }, {
    need: want.length, as: k => `e${num(k)}`, wait: o.wait ?? 2800,
    check: (_S, k) => want.includes(num(k)) || `That path is ${pathName(T, num(k))}. ${typeof o.why === "string" ? o.why : o.why(num(k))}`,
    each: (S, found) => draw(S, found.map(num), found.length < want.length),
    then: S => { if (o.says) speak(S, o.says) },
    walk: o.walk ?? [{ say: "Start at the left, and follow one branch, then the next." }, { say: `This path is ${pathName(T, want[0])}.`, show: S => draw(S, [want[0]], true) }],
  })
}

/**
 * The probability of what these paths give. One path worked out on its own is right as far as it goes: it is written at
 * the end of that path, and the student goes on with the next.
 */
export function askTree(id: string, text: string, T: PTree, want: number[], o: Omit<PAsk, "answer" | "walk" | "other" | "slips" | "carry"> & {
  /** asked while a path is still missing ("Which other path has exactly one hit?") */
  more?: string
  slips?: { v: string; say: string }[]
  other?: string
  walk?: Walk
  /** said once it is right */
  says?: string
  /** ends that have their probability already */
  had?: number[]
  /** more on the tree (what is left in the bag) */
  tree?: TreeO
}): Beat {
  const ends = endsOf(T), dec = isDec(T), prod = (e: number) => ends[e].twigs.map(t => t.p).join("×"), v = (e: number) => val(prod(e)), total = want.reduce((s, e) => s + v(e), 0)
  let got: Record<number, string> = {}
  const had = (S: Scene) => Object.fromEntries((o.had ?? []).map(e => [e, endTex(S, T, e)]))
  const draw = (S: Scene, lit: number[]) => tree(T, { ...o.tree, lit, ends: { ...had(S), ...got }, wide: true, plain: S.h < 700 && S.w < 560 })(S)
  const slips = [...(o.slips ?? [])], slip = (x: number, say: string) => { if (!near(x, total) && !want.some(e => near(x, v(e)) && want.length > 1)) slips.push({ v: clean9(x), say }) }
  for (const d of ends) if (!want.includes(d.e)) slip(v(d.e), `That is the path for ${pathName(T, d.e)}.`)
  const sums = want.map(e => ends[e].twigs.map(t => val(t.p)))
  if (want.length === 1) {
    slip(sums[0][0] + sums[0][1], "That adds the two branches. Along a path you multiply.")
    for (const p of sums[0]) slip(p, "That is only one branch. The path has two of them.")
  } else {
    slip(want.reduce((s, e) => s * v(e), 1), "Each of these paths gives what you want, so add them.")
    slip(sums.flat().reduce((s, p) => s + p, 0), "Along each path you multiply. Then you add the paths.")
    for (const [p, q] of sums) slip(p + q, "That adds the two branches. Along a path you multiply.")
  }
  slip(1 - total, "That is the probability that it does *not* happen.")
  const all = fracOf(want.map(prod).join("+"))
  return askP(id, text, S => { got = {}; keys(S); draw(S, []) }, {
    ...o, slips, dec: dec || undefined, raw: true,
    answer: dec || !all ? [Number(total.toFixed(9)), 1] : all, typed: o.lowest ? undefined : want.map(prod).join("+"),
    other: o.other ?? (want.length === 1 ? "Follow the path. Which two numbers are on it?" : "Work out one path first. Which two numbers are on it?"),
    walk: o.walk ?? [
      ...want.map((e, i) => ({ say: want.length === 1 ? `Follow the path for ${pathName(T, e)}.` : i ? `This one is ${pathName(T, e)}.` : `This path is ${pathName(T, e)}.`, show: (S: Scene) => draw(S, want.slice(0, i + 1)) })),
      { say: want.length === 1 ? "Multiply the two numbers on that path." : "Multiply along each path, then add." },
    ],
    carry: want.length === 1 ? undefined : (S, t, x) => {
      const left = want.filter(e => !(e in got)), hit = left.find(e => near(x, v(e))), two = hit === undefined ? left.flatMap((a, i) => left.slice(i + 1).map(b => [a, b])).find(([a, b]) => near(x, v(a) + v(b))) : undefined
      const now = hit !== undefined ? [hit] : two
      if (!now) return want.some(e => e in got && near(x, v(e))) ? "You have that one already. It is on the tree." : null
      for (const e of now) got[e] = now.length === 1 ? worth(t) : endTex(S, T, e)
      draw(S, Object.keys(got).map(Number))
      const still = want.filter(e => !(e in got))
      return still.length ? `Yes, that is ${now.map(e => pathName(T, e)).join(" and ")}. ${o.more ?? "Which other path do you need?"}` : "Now you have every path. Put them together."
    },
    then: S => {
      for (const e of want) got[e] ??= endTex(S, T, e)
      draw(S, want)
      if (o.says) speak(S, o.says)
      o.then?.(S)
    },
  })
}
const clean9 = (v: number) => String(Number(v.toFixed(9)))

/**
 * What a wrong probability on a second branch shows, when the first one was not put back. `n`: how many of each outcome
 * there were at the start; `thing`: what they are ("counter").
 */
export const outWhy = (T: PTree, n: number[], thing: string) => (key: string, v: number): string | null => {
  if (key.length < 2) return null
  const N = n.reduce((a, b) => a + b, 0), i = Number(key[0]), j = Number(key[1]), a = wordOf(T.twigs[i]), b = wordOf(T.twigs[i].then![j]), c = n[j]
  if (i === j && near(v, (c - 1) / N)) return `There are fewer ${thing}s altogether as well. Only $${N - 1}$ are left.`
  if (near(v, c / N)) return `One ${thing} is out, so there are $${N - 1}$ left, not $${N}$.`
  if (i === j && near(v, c / (N - 1))) return `The one that was taken is ${a}, so there is one ${a} fewer too.`
  if (i !== j && near(v, (c - 1) / (N - 1))) return `The one that was taken is ${a}. All $${c}$ of the ${b} ones are still there.`
  return null
}
