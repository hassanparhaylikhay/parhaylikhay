/**
 * Beat makers for the number lessons: watch beats, typed answers (a
 * number; a fraction, made smaller a step at a time and then written as a
 * mixed number; boxes for a split, a mixed number or a time; a product of
 * primes), word picks, factor trees to split and ring, and the number square.
 */

import type { GHit } from "./graph"
import type { BeatOf } from "../beat"
import { TYPE_IT_IN, type WalkStep } from "../walk"
import { atom, row, op, frac, lines, eqSlow, eqHop, eqCentre, type ENode, type EBox } from "../equation"
import { diagnose, factorLeft, fracLeft, parsePoly, type Mistake } from "./poly"
import { monoLeft, monoNote } from "./mono"
import { type Under, underOf } from "./fracline"
import { speak } from "./openboard"
import {
  type Scene, type VisKey, type NumInput, type Verdict, CHALK, PINK, YELLOW, GREEN, QUIET,
  show, say, later, startInput, choose, algValue, algTex, ALG_ENV, POS_ENV, BLUE, ORANGE, gcd, isPrime, primesOf, parseProduct, splitNode, treeLeaves, saveTrees, tightAbove, parseExpr, parseSurd, surdValue, surdSimplest, inBold, inputTex, boxTex, boxDone, boxVal, numValue, curveY,
  type NRegion, type Slip,
} from "./scene"

export type Beat = BeatOf<Scene>
export type Walk = WalkStep<Scene>[]

/** Show the board's layers; the working then moves slowly into its new place, so a step can be followed. */
export const look = (S: Scene, more: VisKey[] = []) => { show(S, ["board", ...more]); eqSlow(S.eq, 1.6, 0.5) }
/** A Show me how step's light: these pieces of the working breathe. */
export const lit = (...ids: string[]) => Object.assign((S: Scene) => { S.eqLit = ids }, { ids })
/**
 * A watching beat: the arrow comes after `after` seconds. It starts from a cleared board, so the keypad and the
 * working of the question before it hand their room to the picture.
 */
export const watch = (id: string, say0: string, enter: (S: Scene) => void, after = 3.2): Beat => ({ id, say: say0, enter: S => { show(S, []); enter(S); if (S.vis.board.t === 0) look(S, S.eqFn ? ["eq"] : []) }, cta: "", ctaAfter: after })
/** How an exam question is announced: once. The ones after it are "another", and its own later parts say that it is the same question. */
const OPENER = { first: "Here is a question from a past paper.", more: "Here is another question from a past paper.", same: "Here is the next part of the same question." }
/** What a question's beats know about it: its text, and the lists its card keeps of what its steps say. */
type Asked = { text: string; says: string[][] }
const askedOf = new WeakMap<Beat, Asked>()
/** An opener the lesson left to us reads right for where it stands: the first past paper question, another one, or the same one again. */
function openers(beats: Beat[]): Beat[] {
  const seen: string[] = []
  let any = false
  return beats.map(b => {
    const q = askedOf.get(b), plain = b.say === OPENER.first
    const say = plain && any ? (q && seen.includes(q.text) ? OPENER.same : OPENER.more) : b.say
    if (plain || b.say?.startsWith("Here is a question from a past paper")) any = true
    if (q && !seen.includes(q.text)) seen.push(q.text)
    if (say === b.say) return b
    for (const l of q?.says ?? []) l.forEach((t, i) => { if (t === b.say) l[i] = say ?? "" })
    return { ...b, say }
  })
}
/** The lesson's beats, each telling the board its phrase (so a long phrase pushes the board down). */
export const withSay = (beats: Beat[]): Beat[] => openers(beats).map(b => ({ ...b, enter: (S: Scene) => { b.enter(S); S.sayNow = b.say ?? ""; S.sayPast = []; S.hints = b.walk } }))
/** Keep room for the keypad and the working (in lines of working), so the picture never moves when they come. */
export const room = (S: Scene, keys: boolean, eq = 2.4, keyRows?: number, side?: boolean) => { S.room = { keys, eq, ...(keyRows ? { keyRows } : {}), ...(side ? { side } : {}) } }
/** The keypad's room kept on the right, with the working in that column over it (a wide screen); the picture takes the left at full height. */
export const roomCol = (S: Scene, keyRows = 3) => { S.room = { keys: true, eq: 2.4, keyRows, side: true, col: true } }

/** A fraction in the working: ids `${id}t` (top) and `${id}b` (bottom). */
export const fr = (id: string, t: string | number, b: string | number, o: { col?: string; tcol?: string; bcol?: string; pulse?: boolean; tpulse?: boolean; bpulse?: boolean } = {}): ENode =>
  frac(id, atom(`${id}t`, String(t), { col: o.tcol ?? o.col, pulse: o.tpulse ?? o.pulse }), atom(`${id}b`, String(b), { col: o.bcol ?? o.col, pulse: o.bpulse ?? o.pulse }))
/** A mixed number: the whole, then the fraction. */
export const mixed = (id: string, w: number | string, t: number | string, b: number | string, o: { col?: string; pulse?: boolean } = {}): ENode =>
  row([atom(`${id}w`, String(w), { col: o.col, pulse: o.pulse }), fr(`${id}f`, t, b, o)], 0.05)
/** Lines stacked one under another (the working so far over the line asked about). */
export const stack = (id: string, top: ENode, bottom: ENode): ENode => frac(id, top, bottom, "rgba(0,0,0,0)")
/** Working as it goes on paper: the question, then a line for each step with the equals signs under one another. `left`: what stands in front of the first one (r = 4p − 3t). */
export const working = (rows: ENode[], left?: ENode): ENode => lines(rows.map((r, i) => ({ l: left && !i ? left : null, eq: op(`wk${i}`, left || i ? "=" : "\\phantom{=}"), r })), 0, 0, !left)
/** An empty line that keeps the room of `tex`, so the line over it stays still when the real line is written in. */
export const ghost = (tex: string, id = "ghost"): ENode => atom(id, `\\phantom{${tex}}`)
/** A line written a piece at a time: the first `k` pieces shown, the rest keeping their room unseen (an `=` or a sign keeps a sign's room). */
export const writeOn = (pieces: { node: ENode; tex: string; sign?: boolean }[], k: number): ENode =>
  row(pieces.map((p, i) => (i < k ? p.node : p.sign ? op(`wg${i}`, `\\phantom{${p.tex}}`) : ghost(p.tex, `wg${i}`))))

/**
 * A line that grows: `base` now, `more` written on after `at` seconds into room
 * kept for it from the start (so the line never shifts). Pieces are single atoms.
 */
export function grow(S: Scene, base: ENode[], more: ENode[], at: number) {
  const pieces = [...base, ...more].map(n => ({ node: n, tex: n.k === "a" ? n.tex : "", sign: n.k === "a" && !!n.op }))
  S.vals.wk = base.length
  S.eqFn = S2 => writeOn(pieces, S2.vals.wk ?? base.length)
  later(S, at, S2 => { S2.vals.wk = pieces.length })
}
/** Two lines, the second written in after `at` seconds into room kept for it (the first never moves). */
export function growDown(S: Scene, id: string, top: ENode, bottom: ENode, bottomTex: string, at: number) {
  S.vals.wd = 0
  S.eqFn = S2 => stack(id, top, (S2.vals.wd ?? 0) ? bottom : ghost(bottomTex, `${id}g`))
  later(S, at, S2 => { S2.vals.wd = 1 })
}

export { groupDigits } from "./scene"
/** The answer box, for a line's tail. */
export const boxNode = (S: Scene, id = "box"): ENode => ({ k: "box", id, tex: inputTex(S.input), state: S.input?.state ?? "idle", wrongAt: S.input?.wrongAt ?? -9, keep: !!S.input?.keep })
/** The answer box up in an index's place: small and raised. */
export const powBox = (S: Scene, id = "box"): ENode => ({ ...(boxNode(S, id) as EBox), scale: 0.6, raise: 0.45 })
/** A power: the base, then its index small and raised. Ids `${id}b` and `${id}e`. */
export const pw = (id: string, base: string | number, exp: string | number, o: { col?: string; ecol?: string; pulse?: boolean; epulse?: boolean; bpulse?: boolean } = {}): ENode =>
  row([atom(`${id}b`, String(base), { col: o.col, pulse: o.bpulse ?? o.pulse }), atom(`${id}e`, String(exp), { col: o.ecol ?? o.col, pulse: o.epulse ?? o.pulse, scale: 0.62, raise: 0.4 })], 0.01)
/** v × v × v ... n times: ids `${id}0`, `${id}x1`, `${id}1` ... */
export function times(id: string, n: number, v: string | number, o: { col?: string; pulse?: boolean; strike?: (i: number) => number | undefined } = {}): ENode[] {
  const out: ENode[] = []
  for (let i = 0; i < n; i++) {
    if (i) out.push(op(`${id}x${i}`, "\\times", { col: o.col }))
    out.push(atom(`${id}${i}`, String(v), { col: o.col, pulse: o.pulse, strike: o.strike?.(i) }))
  }
  return out
}
/** The same written a piece at a time: the first k pieces. */
export function timesOn(id: string, n: number, v: string | number, k: number, o: { col?: string } = {}): ENode {
  const pieces = times(id, n, v, o).map((node, i) => ({ node, tex: i % 2 ? "\\times" : String(v), sign: i % 2 === 1 }))
  return writeOn(pieces, k)
}
/** A base with the answer box as its index. */
export const pwAsk = (S: Scene, id: string, base: string | number, o: { col?: string } = {}): ENode => row([atom(`${id}b`, String(base), { col: o.col }), powBox(S)], 0.04)
/** Box i of several: the one being typed in shows its caret; the others wait (empty ones breathe). */
export function multiBox(S: Scene, i: number): EBox {
  const inp = S.input!
  const v = inp.boxes[i] ?? ""
  // (a box that is right is green from the moment it is filled in and left, whatever the others hold)
  const state = boxDone(inp, i) ? "right" : inp.state
  return { k: "box", id: `b${i}`, tex: boxTex(inp, i), state, wrongAt: inp.okBox?.[i] ? -9 : inp.wrongAt, slot: inp.focus !== i && !v && inp.state !== "wrong" }
}
export const fracBoxes = (S: Scene, i0 = 0): ENode => frac("fbx", multiBox(S, i0), multiBox(S, i0 + 1))
export const mixedBoxes = (S: Scene): ENode => row([multiBox(S, 0), fracBoxes(S, 1)], 0.08)

// ── exam questions ───────────────────────────────────────────────────────

/** Put an exam question on the board, as on the paper. The same question stays put from step to step; a new one slides in. */
export function setQuestion(S: Scene, text: string, say?: string | string[], short?: string, first = false, own?: string[]) {
  const same = S.qLast?.text === text ? S.qLast : null
  // (a card folded for the picture stays folded through the question's steps; its first frame opens it)
  S.question = { text, born: same?.born ?? S.time, say, short, first, own, form: first ? 0 : same?.form ?? 0 }
  S.qLast = S.question
}
/**
 * The steps of one exam question: its card stays on the board through every one of them. `short`: what the card keeps
 * on a phone with no room for the picture under it all (else it keeps everything from its first part, "(a)" or "(i)");
 * with no room even then it folds to one line, which a tap opens. `shorts`: the same for one step ("(ii) ..."). `seen`: the student has read it, on the steps before.
 * `parts`: the whole card for one step, when it is about a later part of the question.
 */
export function inQuestion(text: string, beats: Beat[], o: { short?: string; shorts?: Record<string, string>; seen?: boolean; parts?: Record<string, string> } = {}): Beat[] {
  // what each of its steps says: the card sits under the tallest of them, so it keeps one place through them all
  const say = [...new Set(beats.map(b => b.say ?? ""))]
  return beats.map((b, i) => {
    const own = [b.say, ...(b.walk?.length ? [...b.walk.map(st => st.say), TYPE_IT_IN] : [])]
    const asked: Beat = { ...b, enter: (S: Scene) => { b.enter(S); setQuestion(S, o.parts?.[b.id] ?? text, say, o.shorts?.[b.id] ?? o.short, i === 0 && !o.seen, own) } }
    askedOf.set(asked, { text, says: [say, own] as string[][] })
    return asked
  })
}
/** The question's first frame: it says it is a question, and the card slides in for the student to read. */
export function qIntro(id: string, board0: (S: Scene) => void, o: { after?: number; say?: string } = {}): Beat {
  return watch(id, o.say ?? OPENER.first, S => { board0(S); look(S, S.eqFn ? ["eq"] : []) }, o.after ?? 4.6)
}

// ── a number ─────────────────────────────────────────────────────────────

/**
 * A number to type: `lead = [box]`, or the line `form` builds round the box.
 * `above` keeps the working so far over it.
 */
export function ask(id: string, text: string, board0: (S: Scene) => void, o: {
  /** (worked out from the board when it follows what the student did before) */
  answer: number | ((S: Scene) => number)
  lead?: string
  after?: string
  form?: (S: Scene, box: ENode) => ENode
  above?: (S: Scene) => ENode
  slips?: Slip[] | ((S: Scene) => Slip[])
  /** said for a wrong number that none of the slips explains */
  other?: string | ((S: Scene) => string)
  accept?: (v: number) => boolean
  walk: Walk
  then?: (S: Scene) => void
  guess?: boolean
  typed?: string
  wait?: number
  /** after a wrong answer (after its slip note, if any) */
  onWrong?: (S: Scene, as: string) => void
  /** draws what a wrong answer would make, and says what it shows */
  draw?: (S: Scene, as: string) => string | null
  /** a decimal point may be typed */
  dec?: boolean
  /** a minus may be typed first */
  neg?: boolean
  /** × and ÷ on the keypad: the answer may be typed as the calculation that makes it */
  calc?: boolean
  /** a decimal calculation's one operation (two rows of keys) */
  ops?: string
  /** a power key too (the calculator pad, three rows) */
  pow?: boolean
  /** a cube root key in place of the power key */
  root?: boolean
  /** bracket keys (a calculator that takes brackets) */
  br?: boolean
  /** brackets and a square root key (the quadratic formula) */
  sq?: boolean
  /** a worked-out answer is shown to this many decimal places */
  dp?: number
  /** the most digits */
  max?: number
  /** judges the typed number (right, wrong with a note, or not yet) */
  check?: (S: Scene, v: number) => Verdict
  /** a reading: right within this of the answer */
  tol?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const answer = typeof o.answer === "function" ? o.answer(S) : o.answer, slips = typeof o.slips === "function" ? o.slips(S) : o.slips, other = typeof o.other === "function" ? o.other(S) : o.other
      startInput(S, { tol: o.tol, answer, slips, other, accept: o.accept ?? (o.tol !== undefined ? (v: number) => Math.abs(v - answer) <= o.tol! + 1e-9 : undefined), guess: o.guess, typed: o.typed ?? String(answer), onRight: S2 => o.then?.(S2), onWrong: o.onWrong, draw: o.draw, dec: o.dec, neg: o.neg, calc: o.calc, ops: o.ops, pow: o.pow, root: o.root, br: o.br || o.sq, sq: o.sq, dp: o.dp, max: o.calc ? Math.max(o.max ?? 6, 22) : o.max, check: o.check ? (S2, inp) => o.check!(S2, numValue(inp)) : undefined })
      S.eqFn = S2 => {
        const line = o.form ? o.form(S2, boxNode(S2)) : row([...(o.lead ? [atom("ql", o.lead), op("eq", "=")] : []), boxNode(S2), ...(o.after ? [atom("qa", o.after)] : [])])
        return o.above && !tightAbove(S2) ? stack("work", o.above(S2), line) : line
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right" || (!!o.guess && S.input?.state === "guessed"),
    advanceAfter: o.wait ?? 3200,
    walk: o.walk,
  }
}

// ── boxes ────────────────────────────────────────────────────────────────

/**
 * Several boxes in a line (a split 72 = [ ] × [ ], a time [ ] [ ]): Enter
 * moves to the next box; `check` judges them all once they are full.
 */
export function askBoxes(id: string, text: string, board0: (S: Scene) => void, o: {
  n: number
  shape: NumInput["shape"]
  /** what a test types (boxes split by "\n"), and the value a test adds to for a wrong answer */
  typed: string
  answer: number
  check: (S: Scene, vals: number[]) => Verdict
  form: (S: Scene) => ENode
  above?: (S: Scene) => ENode
  walk: Walk
  then?: (S: Scene, vals: number[]) => void
  wait?: number
  /** boxes that take a minus first, or a decimal point */
  boxNeg?: boolean[]
  boxDec?: boolean[]
  /** judged together only (a point of the student's own) */
  together?: boolean
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      startInput(S, {
        kind: "multi", shape: o.shape, boxes: Array(o.n).fill(""), answer: o.answer, typed: o.typed, boxNeg: o.boxNeg, boxDec: o.boxDec, together: o.together,
        check: (S2, inp) => {
          const vals = inp.boxes.map(boxVal), vd = o.check(S2, vals)
          if (vd.v !== "wrong" || vd.ok || o.shape === "time" || o.together) return vd
          // the boxes that were right stay: each is tried beside the right answers to the others
          const want = o.typed.split("\n").map(boxVal)
          const ok = vals.flatMap((v, i) => (o.check(S2, want.map((w, k) => (k === i ? v : w))).v === "right" ? [i] : []))
          return ok.length && ok.length < o.n ? { ...vd, ok } : vd
        },
        onRight: S2 => o.then?.(S2, S2.input!.boxes.map(boxVal)),
      })
      S.eqFn = S2 => (o.above && !tightAbove(S2) ? stack("work", o.above(S2), o.form(S2)) : o.form(S2))
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: o.wait ?? 3200,
    walk: o.walk,
  }
}

// ── a fraction, made smaller, then written as a mixed number ────────────

type Pair = [number, number]
function chainPairs(S: Scene): Pair[] {
  return Array.from({ length: S.vals.cn ?? 0 }, (_, i) => [S.vals[`ct${i}`], S.vals[`cb${i}`]] as Pair)
}
function pushPair(S: Scene, [t, b]: Pair) {
  const n = S.vals.cn ?? 0
  S.vals[`ct${n}`] = t
  S.vals[`cb${n}`] = b
  S.vals.cn = n + 1
}
/** The fractions so far, each joined to the next by what both were divided by. Only the last `keep` show, so it fits a phone. */
function chainRow(pairs: Pair[], o: { tail?: ENode[]; keep?: number; pulseLast?: boolean } = {}): ENode {
  const items: ENode[] = []
  const from = Math.max(0, pairs.length - (o.keep ?? 3))
  pairs.forEach(([t, b], i) => {
    if (i < from) return
    if (i > from) {
      const by = pairs[i - 1][0] / t
      items.push(stack(`cdv${i}`, atom(`cdvt${i}`, `\\div ${by}`, { col: YELLOW, scale: 0.7 }), atom(`cdvb${i}`, `\\div ${by}`, { col: YELLOW, scale: 0.7 })))
      items.push(op(`ce${i}`, "="))
    }
    const last = i === pairs.length - 1 && !!o.pulseLast
    items.push(fr(`cf${i}`, t, b, { col: i === 0 ? GREEN : CHALK, pulse: last }))
  })
  return row([...items, ...(o.tail ?? [])])
}
const notBoth = (v: number, t: number, b: number): string => {
  if (!Number.isInteger(v)) return "Use a whole number."
  if (v === 1) return "$1$ goes into every number, so it changes nothing. Find a bigger one."
  if (v === 0) return "Nothing can be divided by $0$."
  if (t % v && b % v) return `$${v}$ doesn't go into $${t}$ or $${b}$.`
  if (t % v) return `$${v}$ goes into $${b}$, but not into $${t}$.`
  return `$${v}$ goes into $${t}$, but not into $${b}$.`
}
const smallestBoth = (t: number, b: number) => { for (let v = 2; v <= Math.min(t, b); v++) if (t % v === 0 && b % v === 0) return v; return 1 }

/** The last step: an improper fraction as a mixed number, in three boxes after the working. */
function mixedStep(S: Scene, then?: (S: Scene) => void) {
  const pairs = chainPairs(S)
  const [t, b] = pairs[pairs.length - 1]
  const w = Math.floor(t / b), r = t % b
  S.vals.cmix = 1
  startInput(S, {
    kind: "multi", shape: "mixed", boxes: ["", "", ""], answer: t / b, typed: `${w}\n${r}\n${b}`,
    check: (_S2, inp) => {
      const [W, T, B] = inp.boxes.map(Number)
      if (!B) return { v: "wrong" }
      if (Math.abs(W + T / B - t / b) > 1e-9) return { v: "wrong", say: W !== w ? `How many whole $${b}$s fit into $${t}$?` : `What is left over when $${b} \\times ${w}$ is taken from $${t}$?` }
      if (T >= B) return { v: "notyet", say: `That's the right size, but $\\frac{${T}}{${B}}$ is still a whole or more. Take the wholes out of it.` }
      if (gcd(T, B) > 1) return { v: "notyet", say: `That's the right size. Now simplify $\\frac{${T}}{${B}}$.` }
      return { v: "right" }
    },
    onRight: S2 => { S2.got.add("fracDone"); S2.vals.cpulse = 1; then?.(S2) },
  })
  say(S, `It is in its simplest form. Now write it as a mixed number: how many wholes are in $\\frac{${t}}{${b}}$?`, "calm", 600)
  look(S, ["eq", "keypad"])
}

/** The next step down: a number that goes into both the top and the bottom; both are divided by it. In its lowest terms: done (or on to the mixed number). */
function divideStep(S: Scene, mixedToo: boolean, then?: (S: Scene) => void) {
  const pairs = chainPairs(S)
  const [t, b] = pairs[pairs.length - 1]
  if (gcd(t, b) === 1) {
    if (mixedToo && t > b) { mixedStep(S, then); return }
    S.got.add("fracDone")
    S.input = null
    S.flashGood = 1
    S.touched = "eq"
    S.vals.cpulse = 1
    say(S, pairs.length > 1 ? `Nothing else goes into both $${t}$ and $${b}$, so it is in its simplest form.` : "That's it, in its simplest form.", "calm", 600)
    look(S, ["eq"])
    then?.(S)
    return
  }
  S.vals.cpush = 0
  startInput(S, {
    answer: gcd(t, b), typed: String(smallestBoth(t, b)),
    accept: v => Number.isInteger(v) && v > 1 && t % v === 0 && b % v === 0,
    onWrong: (S2, as) => say(S2, notBoth(Number(as), t, b), "wrong", 4.6),
    onRight: S2 => {
      const v = Number(S2.input!.value)
      S2.note = null
      later(S2, 0.7, S3 => {
        pushPair(S3, [t / v, b / v])
        S3.vals.cpush = 1
        eqSlow(S3.eq, 1.3)
        later(S3, 1.6, S4 => divideStep(S4, mixedToo, then))
      })
    },
  })
  say(S, pairs.length === 1 ? `That's the right size. Now let's make it simpler: what number goes into both $${t}$ and $${b}$?` : `Something still goes into both $${t}$ and $${b}$. Which number?`, "calm", 600)
  look(S, ["eq", "keypad"])
}

/**
 * A fraction to type, top then bottom: `lead = [ ]/[ ]` (or the line `form`
 * builds round the boxes). Any fraction the right size is right. With
 * `lowest`, one that can go smaller turns green and the student divides it
 * down, a number that goes into both at a time; with `mixed`, an improper
 * one is then written as a mixed number.
 */
export function askFrac(id: string, text: string, board0: (S: Scene) => void, o: {
  /** the answer as a fraction */
  top: number
  bot: number
  lead?: ENode
  form?: (S: Scene, boxes: ENode) => ENode
  above?: (S: Scene) => ENode
  lowest?: boolean
  mixed?: boolean
  slips?: Slip[]
  walk: Walk
  then?: (S: Scene) => void
  /** what a test types: "top\nbottom" (default the answer itself) */
  typed?: string
}): Beat {
  const val = o.top / o.bot
  return {
    id, say: text,
    enter: S => {
      board0(S)
      S.vals.cn = 0
      startInput(S, {
        kind: "multi", shape: "frac", boxes: ["", ""], answer: val, typed: o.typed ?? `${o.top}\n${o.bot}`, slips: o.slips,
        check: (_S2, inp) => {
          const [t, b] = inp.boxes.map(Number)
          if (!b) return { v: "wrong", say: "Nothing can be divided by $0$." }
          return Math.abs(t / b - val) < 1e-9 ? { v: "right" } : { v: "wrong" }
        },
        onRight: S2 => {
          const [t, b] = S2.input!.boxes.map(Number)
          const more = (o.lowest && gcd(t, b) > 1) || (o.mixed && t > b)
          if (!more) { S2.got.add("fracDone"); o.then?.(S2); return }
          // right, not finished: it stays (green) and the next step comes
          later(S2, 0.9, S3 => { S3.vals.cn = 0; pushPair(S3, [t, b]); eqSlow(S3.eq, 1.1); divideStep(S3, !!o.mixed, o.then) })
        },
      })
      S.eqFn = S2 => {
        const pairs = chainPairs(S2)
        const tail = pairs.length
          ? chainRow(pairs, {
              tail: S2.vals.cmix
                ? [op("cmeq", "="), S2.input?.kind === "multi" ? mixedBoxes(S2) : atom("cmx", "")]
                : S2.vals.cpush || S2.got.has("fracDone") ? [] : [stack("cdq", row([op("cdqt", "\\div"), boxNode(S2, "dbx")]), row([op("cdqb", "\\div"), boxNode(S2, "dbx2")]))],
              pulseLast: !!S2.vals.cpulse && !S2.vals.cmix,
            })
          : fracBoxes(S2)
        const line = o.form ? o.form(S2, tail) : row([...(o.lead ? [o.lead, op("eq", "=")] : []), tail])
        return o.above && !tightAbove(S2) ? stack("work", o.above(S2), line) : line
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.got.has("fracDone"),
    advanceAfter: 3600,
    walk: o.walk,
  }
}

/** A mixed number to type in three boxes: the whole, then the fraction. Right only in its simplest form; the right size another way is "not yet". */
export function askMixed(id: string, text: string, board0: (S: Scene) => void, o: {
  w: number
  t: number
  b: number
  lead?: ENode
  form?: (S: Scene, boxes: ENode) => ENode
  above?: (S: Scene) => ENode
  slips?: Slip[]
  walk: Walk
  then?: (S: Scene) => void
}): Beat {
  const val = o.w + o.t / o.b
  return {
    id, say: text,
    enter: S => {
      board0(S)
      startInput(S, {
        kind: "multi", shape: "mixed", boxes: ["", "", ""], answer: val, typed: `${o.w}\n${o.t}\n${o.b}`, slips: o.slips,
        check: (_S2, inp) => {
          const [W, T, B] = inp.boxes.map(Number)
          if (!B) return { v: "wrong", say: "Nothing can be divided by $0$." }
          if (Math.abs(W + T / B - val) > 1e-9) return { v: "wrong" }
          if (T >= B) return { v: "notyet", say: `That's the right size, but $\\frac{${T}}{${B}}$ is still a whole or more. Take the wholes out of it.` }
          if (gcd(T, B) > 1) return { v: "notyet", say: `That's the right size. Now simplify $\\frac{${T}}{${B}}$.` }
          return { v: "right" }
        },
        onRight: S2 => o.then?.(S2),
      })
      S.eqFn = S2 => {
        const line = o.form ? o.form(S2, mixedBoxes(S2)) : row([...(o.lead ? [o.lead, op("eq", "=")] : []), mixedBoxes(S2)])
        return o.above && !tightAbove(S2) ? stack("work", o.above(S2), line) : line
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 3400,
    walk: o.walk,
  }
}

// ── a product of primes ──────────────────────────────────────────────────

/** Judges a typed product against n: right when every factor is prime and they make n. */
export function productVerdict(v: string, n: number): Verdict {
  const fs = parseProduct(v)
  if (!fs) return { v: "wrong" }
  const value = fs.reduce((p, f) => p * f.base ** f.exp, 1)
  if (value !== n) {
    const want = primesOf(n)
    const typed = fs.flatMap(f => Array(f.exp).fill(f.base) as number[]).sort((a, b) => a - b)
    // the same primes, a power wrong
    if (typed.every(p => want.includes(p)) && new Set(typed).size === new Set(want).size) return { v: "wrong", say: `Those primes multiply to $${value}$, not $${n}$. Count each prime's power again.` }
    return { v: "wrong", say: `That multiplies to $${value}$, not $${n}$.` }
  }
  const notP = fs.find(f => !isPrime(f.base))
  if (notP) return { v: "notyet", say: `That's the right size, but $${notP.base}$ is not prime. It can be split again.` }
  return { v: "right" }
}
/** A product of primes to type: digits, × and the power key. */
export function askProduct(id: string, text: string, board0: (S: Scene) => void, o: {
  n: number
  lead?: string
  form?: (S: Scene, box: ENode) => ENode
  above?: (S: Scene) => ENode
  walk: Walk
  then?: (S: Scene) => void
  /** what a test types (^ for a power, * for ×) */
  typed: string
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      startInput(S, { kind: "product", answer: o.n, typed: o.typed, check: (_S2, inp) => productVerdict(inp.value, o.n), onRight: S2 => o.then?.(S2) })
      S.eqFn = S2 => {
        const line = o.form ? o.form(S2, boxNode(S2)) : row([atom("ql", o.lead ?? String(o.n)), op("eq", "="), boxNode(S2)])
        return o.above && !tightAbove(S2) ? stack("work", o.above(S2), line) : line
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 3400,
    walk: o.walk,
  }
}

/** A whole number that may be written as a product (n = 2 × 3 × 7 or 42): the keypad has × and powers; right when it comes to `answer`. */
export function askValue(id: string, text: string, board0: (S: Scene) => void, o: {
  answer: number
  lead: string
  typed: string
  above?: (S: Scene) => ENode
  slips?: Slip[]
  walk: Walk
  then?: (S: Scene) => void
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      startInput(S, {
        kind: "product", answer: o.answer, typed: o.typed, slips: o.slips,
        check: (_S2, inp) => {
          const fs = parseProduct(inp.value)
          if (!fs) return { v: "wrong" }
          const v = fs.reduce((p, f) => p * f.base ** f.exp, 1)
          return v === o.answer ? { v: "right" } : { v: "wrong", say: fs.length > 1 ? `That makes $${v}$.` : undefined }
        },
        onRight: S2 => o.then?.(S2),
      })
      S.eqFn = S2 => {
        const line = row([atom("ql", o.lead), op("eq", "="), boxNode(S2)])
        return o.above && !tightAbove(S2) ? stack("work", o.above(S2), line) : line
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 3400,
    walk: o.walk,
  }
}

// ── a number written with a root or π ────────────────────────────────────

/** A number to type with √ and π (an irrational number in a range): `check` judges what was typed. */
export function askExpr(id: string, text: string, board0: (S: Scene) => void, o: {
  check: (S: Scene, e: NonNullable<ReturnType<typeof parseExpr>>) => Verdict
  typed: string
  lead?: string
  form?: (S: Scene, box: ENode) => ENode
  above?: (S: Scene) => ENode
  walk: Walk
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      startInput(S, { kind: "expr", answer: 0, typed: o.typed, check: (S2, inp) => { const e = parseExpr(inp.value); return e ? o.check(S2, e) : { v: "wrong" } }, onRight: S2 => o.then?.(S2) })
      S.eqFn = S2 => {
        const line = o.form ? o.form(S2, boxNode(S2)) : row([...(o.lead ? [atom("ql", o.lead), op("eq", "=")] : []), boxNode(S2)])
        return o.above && !tightAbove(S2) ? stack("work", o.above(S2), line) : line
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: o.wait ?? 3400,
    walk: o.walk,
  }
}

// ── standard form ────────────────────────────────────────────────────────

/** The two boxes of a number in standard form: the number, then the power of ten (small and raised, a minus may go in front). */
export const sfBoxes = (S: Scene, id = "sf"): ENode => row([multiBox(S, 0), op(`${id}x`, "\\times"), atom(`${id}t`, "10"), { ...multiBox(S, 1), scale: 0.6, raise: 0.45 }], 0.08)
/** a × 10ⁿ as working: the number, ×, 10 and its power (ids `${id}a`, `${id}x`, `${id}t`, `${id}n`) */
export const sfNode = (id: string, a: string | number, n: string | number, o: { col?: string; acol?: string; ncol?: string; pulse?: boolean; npulse?: boolean } = {}): ENode =>
  row([atom(`${id}a`, String(a), { col: o.acol ?? o.col, pulse: o.pulse }), op(`${id}x`, "\\times"), atom(`${id}t`, "10", { col: o.col }), atom(`${id}n`, String(n), { col: o.ncol ?? o.col, scale: 0.62, raise: 0.4, pulse: o.npulse })], 0.06)

/**
 * A number in standard form to type, `a × 10ⁿ`. The same size with the first
 * number not from 1 up to 10 is right but not finished (a calm note).
 */
export function askSF(id: string, text: string, board0: (S: Scene) => void, o: {
  a: number
  n: number
  form?: (S: Scene, boxes: ENode) => ENode
  above?: (S: Scene) => ENode
  slips?: { a: number; n: number; say: string }[]
  /** what to say when the right size has its first number outside 1 to 10 */
  notYet?: (a: number, n: number) => string
  walk: Walk
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  const val = (a: number, n: number) => a * Math.pow(10, n)
  return {
    id, say: text,
    enter: S => {
      board0(S)
      startInput(S, {
        kind: "multi", boxes: ["", ""], boxDec: [true, false], boxNeg: [false, true], answer: val(o.a, o.n), typed: `${o.a}\n${o.n < 0 ? "−" : ""}${Math.abs(o.n)}`,
        check: (_S2, inp) => {
          const a = Number(inp.boxes[0]), n = Number(inp.boxes[1].replace("−", "-"))
          if (!Number.isFinite(a) || !Number.isFinite(n) || inp.boxes[1] === "−") return { v: "wrong" }
          const slip = o.slips?.find(s => Math.abs(s.a - a) < 1e-9 && s.n === n)
          if (slip) return { v: "wrong", say: slip.say }
          const same = Math.abs(val(a, n) - val(o.a, o.n)) <= Math.abs(val(o.a, o.n)) * 1e-9
          if (same && a >= 1 && a < 10) return { v: "right" }
          if (same) return { v: "notyet", say: o.notYet?.(a, n) ?? `That's the right size, but in standard form the first number is from $1$ up to $10$. $${a}$ is not.` }
          if (Math.abs(a - o.a) < 1e-9) return { v: "wrong", say: n === -o.n ? "Check the sign of the power. Is the number big or small?" : "The first number is right. Count the places again for the power." }
          if (n === o.n && a >= 1 && a < 10) return { v: "wrong", say: "The power is right. Check the first number." }
          return { v: "wrong" }
        },
        onRight: S2 => o.then?.(S2),
      })
      S.eqFn = S2 => {
        const line = o.form ? o.form(S2, sfBoxes(S2)) : sfBoxes(S2)
        return o.above && !tightAbove(S2) ? stack("work", o.above(S2), line) : line
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: o.wait ?? 3400,
    walk: o.walk,
  }
}

// ── surds ────────────────────────────────────────────────────────────────

/** A surd as maths: [{c: 3, r: 7}] → 3\sqrt{7}; [{c: 2, r: 7}, {c: -4, r: 1}] → 2\sqrt{7} - 4. */
export function surdOf(t: { c: number; r: number }[]): string {
  return t.map((x, i) => {
    const sign = x.c < 0 ? (i ? " - " : "-") : i ? " + " : ""
    const k = Math.abs(x.c)
    const body = x.r === 1 ? String(k) : `${k === 1 ? "" : k}\\sqrt{${x.r}}`
    return sign + body
  }).join("")
}

/**
 * A surd to type (3√7, 2√7 − 4). The right value not in its simplest form is
 * right but not finished: a calm note asks for the next step.
 */
export function askSurd(id: string, text: string, board0: (S: Scene) => void, o: {
  want: { c: number; r: number }[]
  typed?: string
  lead?: string
  form?: (S: Scene, box: ENode) => ENode
  above?: (S: Scene) => ENode
  slips?: Slip[]
  /** what to say when the value is right but not simplest */
  notYet?: (v: string) => string
  /** the value is right only in this form (a number left as a root is wrong here) */
  strict?: boolean
  walk: Walk
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  const target = surdValue(o.want)
  const typed = o.typed ?? o.want.map((x, i) => `${x.c < 0 ? "−" : i ? "+" : ""}${x.r === 1 ? Math.abs(x.c) : `${Math.abs(x.c) === 1 ? "" : Math.abs(x.c)}√${x.r}`}`).join("")
  return {
    id, say: text,
    enter: S => {
      board0(S)
      room(S, true, S.room.eq || 2.4, 3)
      startInput(S, {
        kind: "surd", answer: target, typed, slips: o.slips,
        check: (_S2, inp) => {
          const t = parseSurd(inp.value)
          if (!t) return { v: "wrong" }
          if (Math.abs(surdValue(t) - target) > 1e-9) return { v: "wrong" }
          if (!surdSimplest(t)) return { v: "notyet", say: o.notYet?.(inp.value) ?? "That's the right size. Can it be simplified more?" }
          return { v: "right" }
        },
        onRight: S2 => o.then?.(S2),
      })
      S.eqFn = S2 => {
        const line = o.form ? o.form(S2, boxNode(S2)) : row([...(o.lead ? [atom("ql", o.lead), op("eq", "=")] : []), boxNode(S2)])
        return o.above && !tightAbove(S2) ? stack("work", o.above(S2), line) : line
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: o.wait ?? 3400,
    walk: o.walk,
  }
}

// ── the bracket grid ─────────────────────────────────────────────────────

/** Tap the cells of the grid that answer the question (the two that cancel). Either order. */
export function tapCells(id: string, text: string, board0: (S: Scene) => void, o: {
  right: string[]
  notes?: Record<string, string>
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const X = S.xgrid
      if (X) { X.tap = true; X.want = o.right }
      S.onXCellTap = (S2, cid) => {
        const G = S2.xgrid
        if (!G || S2.got.has("tapped")) return
        if (!o.right.includes(cid)) { say(S2, o.notes?.[cid] ?? "Not that one.", "wrong", 4.6); return }
        if (G.lit.includes(cid)) return
        G.lit = [...G.lit, cid]
        S2.flashGood = 1
        S2.touched = "xgrid"
        if (o.right.every(r => G.lit.includes(r))) { G.tap = false; S2.got.add("tapped"); S2.note = null; o.then?.(S2) }
        else say(S2, "That's one. Find the other.", "calm", 600)
      }
      look(S)
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3600,
  }
}

/** Tap a list's numbers from the smallest up. A tap out of turn gets a note. */
export function tapOrder(id: string, text: string, board0: (S: Scene) => void, o: {
  order: string[]
  notes?: Record<string, string>
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const St = S.strip
      if (St) { St.tap = true; St.want = [...o.order] }
      S.vals.ord = 0
      S.onStripTap = (S2, tid) => {
        const T = S2.strip
        if (!T || S2.got.has("tapped")) return
        const k = S2.vals.ord ?? 0
        if (T.ring[tid] !== undefined) return
        if (o.order[k] !== tid) { say(S2, o.notes?.[tid] ?? "There is a smaller one still to go.", "wrong", 4.6); return }
        T.ring[tid] = S2.time
        const it = T.items.find(x => x.id === tid)
        if (it) { it.note = String(k + 1); it.noteCol = GREEN }
        S2.vals.ord = k + 1
        T.want = o.order.slice(k + 1)
        S2.note = null
        if (k + 1 === o.order.length) { T.tap = false; S2.got.add("tapped"); S2.flashGood = 1; S2.touched = "strip"; o.then?.(S2) }
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3600,
  }
}

// ── an exam list ─────────────────────────────────────────────────────────

/**
 * Tap the number in a list that answers the question. A right tap is ringed
 * green (its note, = 5, may come with it); a wrong one gets its own note.
 */
export function tapStrip(id: string, text: string, board0: (S: Scene) => void, o: {
  right: string[]
  notes?: Record<string, string>
  /** notes written under items when they are tapped (√25: = 5) */
  marks?: Record<string, string>
  rightNote?: (S: Scene, id: string) => string | undefined
  then?: (S: Scene, id: string) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const St = S.strip
      if (St) { St.tap = true; St.want = o.right }
      S.onStripTap = (S2, tid) => {
        const T = S2.strip
        if (!T || S2.got.has("tapped")) return
        const it = T.items.find(x => x.id === tid)
        if (it && o.marks?.[tid]) { it.note = o.marks[tid]; it.noteCol = o.right.includes(tid) ? GREEN : QUIET }
        if (!o.right.includes(tid)) { say(S2, o.notes?.[tid] ?? "Not that one.", "wrong", 4.6); return }
        T.ring[tid] = S2.time
        T.tap = false
        S2.got.add("tapped")
        S2.flashGood = 1
        S2.touched = "strip"
        const rn = o.rightNote?.(S2, tid)
        S2.note = null
        if (rn) speak(S2, rn)
        o.then?.(S2, tid)
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3600,
  }
}

// ── the families of numbers ──────────────────────────────────────────────

/** Drag each number from the tray into its family. A wrong family gets a note and the number goes back. */
export function nestSort(id: string, text: string, board0: (S: Scene) => void, o: {
  where: Record<string, NRegion>
  notes?: (id: string, to: NRegion | null) => string | undefined
  onPlaced?: (S: Scene, id: string) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const Ns = S.nest
      if (Ns) { Ns.drag = true; for (const it of Ns.items) it.want = o.where[it.id] }
      S.onNestDrop = (S2, nid, to) => {
        const N = S2.nest
        const it = N?.items.find(x => x.id === nid)
        if (!N || !it || to === null) return
        if (o.where[nid] !== to) {
          it.at = null
          say(S2, o.notes?.(nid, to) ?? "Not that family. Look again.", "wrong", 4.8)
          return
        }
        it.at = to
        it.pulse = false
        S2.note = null
        o.onPlaced?.(S2, nid)
        if (N.items.every(x => x.at !== null)) { N.drag = false; S2.got.add("sorted"); S2.flashGood = 1; S2.touched = "nest" }
      }
      look(S)
    },
    done: S => S.got.has("sorted"),
    advanceAfter: o.wait ?? 3600,
  }
}

// ── the year chart ───────────────────────────────────────────────────────

/**
 * Tap pieces of the year chart ("col:j"). With `all`, every right piece must
 * be tapped (lit one by one); else one right tap is enough. A wrong piece
 * gets its own note.
 */
export function tapYear(id: string, text: string, board0: (S: Scene) => void, o: {
  right: string[]
  all?: boolean
  notes?: Record<string, string>
  more?: string
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const Y = S.years
      if (Y) { Y.tap = true; Y.want = [...o.right] }
      S.onYearTap = (S2, col, j) => {
        const T = S2.years
        const key = `${col}:${j}`
        if (!T || S2.got.has("tapped")) return
        if (!o.right.includes(key)) { say(S2, o.notes?.[key] ?? o.notes?.[col] ?? "Not that one.", "wrong", 4.6); return }
        if (T.lit.includes(key)) return
        T.lit = [...T.lit, key]
        T.want = o.right.filter(r => !T.lit.includes(r))
        S2.flashGood = 1
        S2.touched = "years"
        if (!o.all || o.right.every(r => T.lit.includes(r))) { T.tap = false; S2.got.add("tapped"); S2.note = null; o.then?.(S2) }
        else say(S2, o.more ?? "That's part of it. Is there more?", "calm", 600)
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3600,
  }
}

// ── the Venn board ───────────────────────────────────────────────────────

/** A slip on the picture: what is wrong, and from the third one the next hint. */
export const slipper = (walk?: Walk) => {
  let n = 0
  return (S: Scene, text: string) => {
    const hint = ++n >= 3 && walk?.length ? walk[Math.min(n - 3, walk.length - 1)] : null
    hint?.show?.(S)
    say(S, hint ? hint.say : text, hint ? "calm" : "wrong", hint ? 600 : 4.4)
    // (a hint is help too: the check counts it)
    S.got.add("slipped")
  }
}

/** Drag each element from the tray into its region. A wrong region gets a note and the element goes back. */
export function sortSets(id: string, text: string, board0: (S: Scene) => void, o: {
  where: Record<string, number>
  notes?: (id: string, to: number | null) => string | undefined
  then?: (S: Scene) => void
  /** hints, from the third slip on */
  walk?: Walk
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const V = S.sets
      if (V) { V.drag = true; for (const it of V.items) if (it.at === null) it.want = o.where[it.id] }
      const slip = slipper(o.walk)
      S.onSetDrop = (S2, sid, to) => {
        const W = S2.sets
        const it = W?.items.find(x => x.id === sid)
        if (!W || !it || to === null) return
        if (o.where[sid] !== to) { slip(S2, o.notes?.(sid, to) ?? "Not there. Check which sets it belongs to."); return }
        it.at = to
        it.pulse = false
        S2.note = null
        if (W.items.every(x => x.at !== null)) { W.drag = false; S2.got.add("sorted"); S2.flashGood = 1; S2.touched = "sets"; o.then?.(S2) }
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("sorted"),
    advanceAfter: o.wait ?? 3600,
  }
}

/** Tap the regions to shade. Each right one shades; a wrong one gets a note; done when all are shaded. */
export function shadeSets(id: string, text: string, board0: (S: Scene) => void, o: {
  right: number[]
  notes?: Record<number, string>
  more?: string
  then?: (S: Scene) => void
  /** hints, from the third slip on */
  walk?: Walk
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const V = S.sets
      if (V) { V.tapRegions = true; V.want = o.right.filter(m => !V.shade.some(x => x.m === m)) }
      const slip = slipper(o.walk)
      S.onRegionTap = (S2, m) => {
        const W = S2.sets
        if (!W || S2.got.has("shaded") || W.shade.some(x => x.m === m)) return
        if (!o.right.includes(m)) { slip(S2, o.notes?.[m] ?? "Not that part. Look at what the set means."); return }
        W.shade = [...W.shade, { m, t0: S2.time }]
        W.want = o.right.filter(r => !W.shade.some(x => x.m === r))
        if (W.want.length) { say(S2, o.more ?? "That's part of it. Is there more?", "calm", 600); return }
        W.tapRegions = false
        S2.got.add("shaded")
        S2.note = null
        S2.flashGood = 1
        S2.touched = "sets"
        o.then?.(S2)
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("shaded"),
    advanceAfter: o.wait ?? 3600,
  }
}

/** Tap the elements that answer the question (the elements of A' ∩ B). Each right one is ringed; a wrong one gets a note. */
export function tapSetItems(id: string, text: string, board0: (S: Scene) => void, o: {
  right: string[]
  notes?: Record<string, string>
  more?: string
  then?: (S: Scene) => void
  /** hints, from the third slip on */
  walk?: Walk
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const V = S.sets
      if (V) { V.tapItems = true; V.want = [...o.right] }
      const slip = slipper(o.walk)
      S.onSetItemTap = (S2, sid) => {
        const W = S2.sets
        const it = W?.items.find(x => x.id === sid)
        if (!W || !it || S2.got.has("tapped") || it.ring !== undefined) return
        if (!o.right.includes(sid)) { slip(S2, o.notes?.[sid] ?? "Not that one."); return }
        it.ring = S2.time
        W.want = o.right.filter(r => W.items.find(x => x.id === r)?.ring === undefined)
        if (W.want.length) { say(S2, o.more ?? "That's one. Are there more?", "calm", 600); return }
        W.tapItems = false
        S2.got.add("tapped")
        S2.note = null
        S2.flashGood = 1
        S2.touched = "sets"
        o.then?.(S2)
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3600,
  }
}

// ── the upright scale ────────────────────────────────────────────────────

/** Tap the right point (or every right point, with `all`) on the scale. A wrong one gets its own note. */
export function tapScale(id: string, text: string, board0: (S: Scene) => void, o: {
  right: string[]
  all?: boolean
  notes?: Record<string, string>
  more?: string
  then?: (S: Scene, pid: string) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const Sc = S.scale
      if (Sc) { Sc.tap = true; Sc.want = [...o.right] }
      S.onScalePt = (S2, pid) => {
        const T = S2.scale
        const q = T?.pts.find(x => x.id === pid)
        if (!T || !q || S2.got.has("tapped") || q.ring !== undefined) return
        if (!o.right.includes(pid)) { say(S2, o.notes?.[pid] ?? "Not that one.", "wrong", 4.6); return }
        q.ring = S2.time
        T.want = o.right.filter(r => T.pts.find(x => x.id === r)?.ring === undefined)
        S2.flashGood = 1
        S2.touched = "scale"
        if (o.all && T.want.length) { say(S2, o.more ?? "That's one. Are there more?", "calm", 600); return }
        T.tap = false
        S2.got.add("tapped")
        S2.note = null
        o.then?.(S2, pid)
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3600,
  }
}

/** Tap the scale's points in order (lowest first, say). Each right tap is ringed; `then` hears how many are done. */
export function tapScaleOrder(id: string, text: string, board0: (S: Scene) => void, o: {
  order: string[]
  notes?: Record<string, string>
  wrong?: string
  each?: (S: Scene, k: number) => void
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const Sc = S.scale
      if (Sc) { Sc.tap = true; Sc.want = [...o.order] }
      S.vals.ord = 0
      S.onScalePt = (S2, pid) => {
        const T = S2.scale
        const q = T?.pts.find(x => x.id === pid)
        if (!T || !q || S2.got.has("tapped") || q.ring !== undefined) return
        const k = S2.vals.ord ?? 0
        if (o.order[k] !== pid) { say(S2, o.notes?.[pid] ?? o.wrong ?? "There is a lower one still to go.", "wrong", 4.6); return }
        q.ring = S2.time
        S2.vals.ord = k + 1
        T.want = o.order.slice(k + 1)
        S2.note = null
        o.each?.(S2, k + 1)
        if (k + 1 === o.order.length) { T.tap = false; S2.got.add("tapped"); S2.flashGood = 1; S2.touched = "scale"; o.then?.(S2) }
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3600,
  }
}

/** Drag the scale's level to a value and let go there. A let-go anywhere else gets a note (by where it is). */
export function dragLevel(id: string, text: string, board0: (S: Scene) => void, o: {
  to: number
  note?: (v: number) => string | undefined
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      S.vals.levelWant = o.to
      S.onScaleLevel = (S2, v, ended) => {
        if (!ended || S2.got.has("placed")) return
        if (Math.abs(v - o.to) > 1e-9) { say(S2, o.note?.(v) ?? "Not quite. Read the scale again.", "wrong", 4.6); return }
        if (S2.scale) S2.scale.drag = null
        S2.got.add("placed")
        S2.flashGood = 1
        S2.touched = "scale"
        S2.note = null
        o.then?.(S2)
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("placed"),
    advanceAfter: o.wait ?? 3200,
  }
}

// ── the decimal column ───────────────────────────────────────────────────

/** Tap the column's rows from the smallest up: each is ringed and numbered. */
export function tapDOrder(id: string, text: string, board0: (S: Scene) => void, o: {
  order: string[]
  notes?: Record<string, string>
  each?: (S: Scene, k: number) => void
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const D = S.dcol
      if (D) { D.tap = true; D.want = [...o.order] }
      S.vals.ord = 0
      S.onDRowTap = (S2, rid) => {
        const T = S2.dcol
        const r = T?.rows.find(x => x.id === rid)
        if (!T || !r || S2.got.has("tapped") || r.ring !== undefined) return
        const k = S2.vals.ord ?? 0
        if (o.order[k] !== rid) { say(S2, o.notes?.[rid] ?? "There is a smaller one still to go.", "wrong", 4.6); return }
        r.ring = S2.time
        r.note = String(k + 1)
        S2.vals.ord = k + 1
        T.want = o.order.slice(k + 1)
        S2.note = null
        o.each?.(S2, k + 1)
        if (k + 1 === o.order.length) { T.tap = false; S2.got.add("tapped"); S2.flashGood = 1; S2.touched = "dcol"; o.then?.(S2) }
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3600,
  }
}

// ── pieces of the working ────────────────────────────────────────────────

/** Tap a piece of the working (a sign, a number): any of `right` is right. A wrong one gets its own note. */
export function tapAtoms(id: string, text: string, board0: (S: Scene) => void, o: {
  taps: string[]
  right: string[]
  notes?: Record<string, string>
  wrong?: string
  then?: (S: Scene, aid: string) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      S.atomTaps = [...o.taps]
      S.atomWant = [...o.right]
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("tapped")) return
        if (!o.right.includes(aid)) { say(S2, o.notes?.[aid] ?? o.wrong ?? "Not that one.", "wrong", 4.6); return }
        S2.got.add("tapped")
        S2.atomTaps = null
        S2.flashGood = 1
        S2.touched = "eq"
        S2.note = null
        o.then?.(S2, aid)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3000,
  }
}

// ── a graph ──────────────────────────────────────────────────────────────

/**
 * Tap where the curve meets the x-axis: each crossing in `right`, in any
 * order, is marked as it is found. A wrong place says where the curve is
 * there instead.
 */
export function tapCurve(id: string, text: string, board0: (S: Scene) => void, o: {
  right: number[]
  /** the label under a crossing found (x = 2) */
  mark?: (x: number) => string
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const C = S.curve
      if (C) { C.tap = true; C.want = [...o.right] }
      S.onCurveTap = (S2, x) => {
        const K = S2.curve
        if (!K || !K.tap) return
        if (!o.right.includes(x)) {
          const y = curveY(K, x)
          say(S2, `At $x = ${x}$ the curve is at $y = ${Number(y.toFixed(2))}$, not on the $x$-axis.`, "wrong", 4.6)
          return
        }
        if (K.pts.some(q => q.id === `hit${x}`)) return
        K.pts = [...K.pts, { id: `hit${x}`, x, y: 0, tex: o.mark?.(x) ?? String(x), col: GREEN, t0: S2.time, below: true }]
        K.want = (K.want ?? []).filter(v => v !== x)
        S2.flashGood = 1
        S2.touched = "curve"
        if (K.want.length) { say(S2, "That's one. Where else does it meet the $x$-axis?", "calm", 600); return }
        K.tap = false
        S2.got.add("tapped")
        S2.note = null
        o.then?.(S2)
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3200,
  }
}

/**
 * Tap a cell of the sequence (any of `right`, "row:i"); with `all`, every one
 * of them, each ringed green as it is found. A wrong one gets its own note.
 */
export function tapSeq(id: string, text: string, board0: (S: Scene) => void, o: {
  row: string
  right: number[]
  all?: boolean
  notes?: Record<number, string>
  wrong?: string
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const Q = S.seq
      if (Q) { Q.tap = o.row; Q.want = o.right.map(i => `${o.row}:${i}`) }
      S.onSeqTap = (S2, row, i) => {
        const K = S2.seq
        if (!K || K.tap !== row) return
        if (!o.right.includes(i)) { say(S2, o.notes?.[i] ?? o.wrong ?? "Not that one. Look again.", "wrong", 4.2); return }
        const key = `${row}:${i}`
        if (K.ring.includes(key)) return
        K.ring = [...K.ring, key]
        K.want = (K.want ?? []).filter(w => w !== key)
        S2.flashGood = 1
        S2.touched = "seq"
        if (o.all && K.want.length) { say(S2, "That's one. Find the others.", "calm", 600); return }
        K.tap = null
        S2.got.add("tapped")
        S2.note = null
        o.then?.(S2)
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 2600,
  }
}

/**
 * Tap the graph: a place on the grid, a section of a line, or an area.
 * `check` says yes, or gives the note for that wrong tap (a wrong place
 * says what it is: "That is 08 40.").
 */
export function tapGraph(id: string, text: string, board0: (S: Scene) => void, o: {
  check: (S: Scene, hit: GHit) => true | string
  then?: (S: Scene, hit: GHit) => void
  /** hints, one more after each wrong tap from the third (Show me how is for typed answers) */
  walk?: Walk
  wait?: number
  /** several places to find, in any order: `key` names which one a right tap found; `each` marks it */
  need?: number
  key?: (hit: GHit) => string
  each?: (S: Scene, found: string[], hit: GHit) => void
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      let wrongs = 0
      const found: string[] = []
      S.onGraph = (S2, hit) => {
        if (S2.got.has("tapped")) return
        const r = o.check(S2, hit)
        // (a line that was tapped is lit already: it turns green, or dims again)
        const tapped = hit.line ? S2.linePicks.find(q => q.line === hit.line && q.seg === hit.seg && q.ok === null) : undefined
        if (tapped) { if (r === true) tapped.ok = true; else tapped.off = S2.time + 0.9 }
        if (r !== true) {
          wrongs++
          const hint = wrongs >= 3 && o.walk?.length ? o.walk[Math.min(wrongs - 3, o.walk.length - 1)] : null
          if (hint) hint.show?.(S2)
          say(S2, hint ? hint.say : r, hint ? "calm" : "wrong", hint ? 600 : 4.2)
          return
        }
        if (o.need && o.key) {
          const k = o.key(hit)
          if (found.includes(k)) { say(S2, "You have found that one. Find another.", "calm", 3); return }
          found.push(k)
          o.each?.(S2, found, hit)
          // the tests tap the places still to find
          if (S2.graph?.want) S2.graph.want = S2.graph.want.filter(w => { const [x, y] = w.split(",").map(Number), [line, sg] = w.split(":"); return !found.includes(o.key!(w.includes(":") ? { line, seg: Number(sg) } : { x, y })) })
          if (found.length < o.need) { S2.note = null; S2.flashGood = 1; return }
        }
        if (S2.graph) S2.graph.tap = null
        S2.got.add("tapped")
        S2.note = null
        S2.flashGood = 1
        S2.touched = "graph"
        o.then?.(S2, hit)
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 2600,
  }
}

/**
 * The student drags something on the graph: traces a curve, turns the ruler
 * onto the tangent, or pulls a handle. `live` redraws as it moves; `check`
 * (on letting go, or as it moves when `eager`) says done (true), a note, or
 * nothing (null). A `free` beat is play: it waits for its arrow once the
 * student has moved it for a while.
 */
export function dragGraph(id: string, text: string, board0: (S: Scene) => void, o: {
  live?: (S: Scene, v: number) => void
  check?: (S: Scene, v: number, done: boolean) => true | string | null
  then?: (S: Scene) => void
  /** hints after the third try that is let go short */
  walk?: Walk
  wait?: number
  free?: boolean
  minPlay?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      let tries = 0, moves = 0
      const seen = new Set<number>()
      S.onGraphDrag = (S2, _what, v, done) => {
        if (S2.got.has("dragged")) return
        o.live?.(S2, v)
        moves++
        seen.add(v)
        // played with: moved a while, or through a few different values
        if (moves > 8 || seen.size >= 3) S2.got.add("played")
        if (!o.check) return
        const r = o.check(S2, v, done)
        if (r === true) {
          S2.got.add("dragged")
          S2.note = null
          S2.flashGood = 1
          S2.touched = "graph"
          if (S2.graph?.ruler) S2.graph.ruler.turn = false
          o.then?.(S2)
          return
        }
        if (done && typeof r === "string") {
          tries++
          const hint = tries >= 3 && o.walk?.length ? o.walk[Math.min(tries - 3, o.walk.length - 1)] : null
          if (hint) hint.show?.(S2)
          say(S2, hint ? hint.say : r, hint ? "calm" : "wrong", hint ? 600 : 4.2)
        }
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => (o.free ? S.got.has("played") : S.got.has("dragged")),
    ...(o.free ? { free: true, minPlay: o.minPlay ?? 5, cta: "" } : { advanceAfter: o.wait ?? 2600 }),
  }
}

/**
 * The student drags a point of the graph (or one of several). `live` runs as
 * it moves (redraw what hangs on it); `check` says, once it is let go (or as
 * it moves, `eager`), done (true), a note, or nothing (null). A `free` beat is
 * play: its arrow comes once the point has been moved about for a while.
 */
export function dragPt(id: string, text: string, board0: (S: Scene) => void, o: {
  live?: (S: Scene, pt: string, x: number, y: number) => void
  check?: (S: Scene, x: number, y: number, done: boolean, pt: string) => true | string | null
  then?: (S: Scene) => void
  /** done as soon as it is in the right place, still held */
  eager?: boolean
  walk?: Walk
  wait?: number
  free?: boolean
  minPlay?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      let tries = 0, moves = 0
      const seen = new Set<string>()
      S.onPtDrag = (S2, pt, x, y, done) => {
        if (S2.got.has("dragged")) return
        o.live?.(S2, pt, x, y)
        moves++
        seen.add(`${x},${y}`)
        if (moves > 6 || seen.size >= 4) S2.got.add("played")
        if (!o.check) return
        const r = o.check(S2, x, y, done, pt)
        if (r === true && (done || o.eager)) {
          S2.got.add("dragged")
          S2.note = null
          S2.flashGood = 1
          S2.touched = "graph"
          // the points stay where they are, and can no longer be moved
          if (S2.graph) for (const q of S2.graph.pts) delete q.drag
          o.then?.(S2)
          return
        }
        if (done && typeof r === "string") {
          tries++
          const hint = tries >= 3 && o.walk?.length ? o.walk[Math.min(tries - 3, o.walk.length - 1)] : null
          if (hint) hint.show?.(S2)
          say(S2, hint ? hint.say : r, hint ? "calm" : "wrong", hint ? 600 : 4.2)
        } else if (done && r === null) S2.note = null
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => (o.free ? S.got.has("played") : S.got.has("dragged")),
    ...(o.free ? { free: true, minPlay: o.minPlay ?? 5, cta: "" } : { advanceAfter: o.wait ?? 2600 }),
  }
}

// ── algebra ──────────────────────────────────────────────────────────────

/** The terms of an algebra answer at its top level, each with its sign: 3x² − 5x + 2 is ["3x²", "−5x", "+2"]. */
export function topTerms(u: string): string[] {
  const out: string[] = []
  let depth = 0, cur = ""
  for (let i = 0; i < u.length; i++) {
    const ch = u[i]
    if (ch === "(" || ch === "{") depth++
    if (ch === ")" || ch === "}") depth--
    if ((ch === "+" || ch === "−") && depth === 0 && cur && cur !== "−") { out.push(cur); cur = ch; continue }
    cur += ch
  }
  if (cur) out.push(cur)
  return out
}
/** A term's number in front and its letters (with powers): −3a²b is { c: −3, letters: { a: 2, b: 1 } }. */
export function parseTerm(t: string): { c: number; letters: Record<string, number> } {
  const sg = t.startsWith("−") ? -1 : 1
  const body = t.replace(/^[+−]/, "")
  const m = /^(\d*\.?\d*)(.*)$/.exec(body)!
  const letters: Record<string, number> = {}
  for (const mm of m[2].matchAll(/([a-z])(²?)/g)) letters[mm[1]] = (letters[mm[1]] ?? 0) + (mm[2] ? 2 : 1)
  return { c: sg * (m[1] ? Number(m[1]) : 1), letters }
}
/** Is a typed answer the same as the target for every value of its letters? */
export { POS_ENV }
export const algSame = (typed: string, target: string, envs = ALG_ENV) => envs.every(env => {
  const a = algValue(typed, env), b = algValue(target, env)
  return a !== null && b !== null && Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b))
})
/** Is a right-sized answer finished, in the form asked for? A note when it is not. */
export type AlgForm = "simplified" | "expanded" | "factorised" | "fraction" | "index" | "any"
export function algFinished(t: string, form: AlgForm, target: string): string | null {
  return algUnfinished(t, form, target)?.say ?? null
}
/**
 * What is left to do to a right-sized answer, if anything. `carry`: the
 * student's line is right so far and stays in the working, and the next line
 * finishes it (`next` says how).
 */
export function algUnfinished(t: string, form: AlgForm, target: string): { say: string; carry: boolean; next?: string } | null {
  if (form === "any") return null
  if (form === "index") return monoLeft(t)
  if (form === "fraction") return fracLeft(t)
  if (form === "factorised") return factorLeft(t, parsePoly(target) ?? {})
  if (t.includes("(")) return { say: "Multiply out the brackets.", carry: true, next: "That's right so far. Now multiply out the bracket that is left." }
  if (topTerms(t).length > topTerms(target).length) return { say: "Some of these are like terms. Put them together.", carry: true, next: "That's right so far. Now put the like terms together." }
  if (/(^|[^\d.])1[a-z]/.test(t)) return { say: "Write the letter on its own, without a $1$ in front.", carry: false }
  return null
}
/** A line drawn under (or over) only a part of what it should: the answer is right once all of it is there. */
function divNote(t: string, target: string): string | undefined {
  let depth = 0, at = -1
  for (let i = 0; i < t.length; i++) { if (t[i] === "(") depth++; else if (t[i] === ")") depth--; else if (depth === 0 && t[i] === "÷") at = i }
  if (at <= 0) return undefined
  const L = t.slice(0, at), R = t.slice(at + 1)
  const is = (c: string) => algSame(c, target, POS_ENV), m = (u: string) => `$${algTex(u)}$`
  if (is(`(${L})÷${R}`)) return `The line has to go under all of ${m(L)}.`
  if (is(`${L}÷(${R})`)) return `All of ${m(R)} goes under the line.`
  return is(`(${L})÷(${R})`) ? `The line goes under all of ${m(L)}, and over all of ${m(R)}.` : undefined
}
/** A line the student typed, a piece per term (ids `${id}s${i}` sign, `${id}t${i}` term), to carry forward. */
export function typedLine(t: string, id: string, bold = false): ENode {
  const items: ENode[] = []
  topTerms(t).forEach((term, i) => {
    const neg = term.startsWith("−")
    const body = term.replace(/^[+−]/, "")
    if (i > 0 || neg) items.push(op(`${id}s${i}`, neg ? "-" : "+"))
    items.push(atom(`${id}t${i}`, algTex(body, bold ? inBold() : undefined, true), { glue: i === 0 && neg }))
  })
  return row(items)
}
/** Boxes round the like terms of a typed line, a colour for each kind. */
function likeBoxes(S: Scene, t: string, id: string) {
  const kinds: Record<string, number[]> = {}
  topTerms(t).forEach((term, i) => {
    if (term.includes("(")) return
    const ls = parseTerm(term).letters
    const k = Object.keys(ls).sort().map(l => `${l}${ls[l]}`).join("")
    ;(kinds[k] ??= []).push(i)
  })
  const cols = [BLUE, PINK, YELLOW, ORANGE]
  let c = 0
  S.boxes = Object.values(kinds).filter(g => g.length > 1).flatMap(g => {
    const col = cols[c++ % cols.length]
    return g.map((i, n) => ({ ids: [...(i > 0 || topTerms(t)[i].startsWith("−") ? [`${id}s${i}`] : []), `${id}t${i}`], col, t0: S.time + 0.4 + n * 0.25 }))
  })
}

/**
 * An algebra answer to type (Simplify 6x + 15 − 2x + 8): right when it has
 * the target's value for every value of its letters AND is in the form asked
 * for; right-sized but unfinished is "not yet", never wrong.
 */
export function askAlg(id: string, text: string, board0: (S: Scene) => void, o: {
  target: string
  vars: string[]
  form?: AlgForm
  typed?: string
  lead?: string
  form2?: (S: Scene, box: ENode) => ENode
  /** the working so far, as on paper: the answer is typed on the line under it, and so is each unfinished line */
  work?: (S: Scene) => ENode[]
  above?: (S: Scene) => ENode
  slips?: Slip[]
  notes?: (typed: string) => string | undefined
  walk: Walk
  then?: (S: Scene) => void
  wait?: number
  /** extra keys for a formula: ÷, and sqrt for a root (its letters are then checked at positive values) */
  algOps?: string[]
  /** the mistakes students make on this question (worked out by poly.ts), each with its note */
  mistakes?: Mistake[]
  /** a right, finished answer that is not the one this step needs (3(−2d − e) where the pair needs −3(2d + e)): what to say */
  prefer?: (typed: string) => string | undefined
  /** other answers that are right too (the same equation times −1) */
  also?: string[]
  /** after a wrong answer (a sequence writes out what the typed rule gives) */
  onWrong?: (S: Scene, typed: string) => void
  /** what the bottoms of the fractions typed here hold (left out: read off the answer). `number`: y = −½x + 7, where anything but a digit comes after the fraction */
  under?: Under
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      startInput(S, {
        kind: "alg", vars: o.vars, answer: 0, typed: o.typed ?? o.target, slips: o.slips, algOps: o.algOps,
        under: o.under ?? underOf([o.target, ...(o.also ?? [])]), onTop: o.form === "fraction",
        check: (S2, inp) => {
          const t = inp.value
          // wrong: the mistake it shows (a known one, else where it differs from the answer)
          if (!algSame(t, o.target, o.algOps ? POS_ENV : ALG_ENV) && !(o.also ?? []).some(x => algSame(t, x, o.algOps ? POS_ENV : ALG_ENV))) {
            o.onWrong?.(S2, t)
            const own = o.notes ?? (o.form === "index" ? (u: string) => monoNote(u, o.target, o.vars) : undefined)
            // (the reader of mistakes only knows small letters: a capital T has its own notes)
            if (/[A-Z]/.test(o.target)) return { v: "wrong", say: o.notes?.(t) }
            return { v: "wrong", say: divNote(t, o.target) ?? diagnose(t, o.target, o.mistakes, own) }
          }
          const left = algUnfinished(t, o.form ?? "simplified", o.target)
          if (!left) { const pf = o.prefer?.(t); return pf ? { v: "notyet", say: pf } : { v: "right" } }
          // right so far: the student's line stays, and the next line finishes it
          if (left.carry && S2.algLines.length < 3 && !S2.algLines.includes(t)) {
            const k = S2.algLines.length
            S2.algLines.push(t)
            inp.value = ""
            if (left.next?.includes("like terms")) likeBoxes(S2, t, `al${k}`)
            return { v: "notyet", say: left.next ?? left.say, hold: true }
          }
          return { v: "notyet", say: left.say }
        },
        onRight: S2 => o.then?.(S2),
      })
      S.eqFn = S2 => {
        if (o.work) return working([...o.work(S2), ...S2.algLines.map((t, i) => typedLine(t, `al${i}`)), boxNode(S2)])
        const base = (box: ENode) => (o.form2 ? o.form2(S2, box) : row([...(o.lead ? [atom("ql", o.lead), op("eq", "=")] : []), box]))
        let line: ENode
        if (!S2.algLines.length) line = base(boxNode(S2))
        else {
          // the student's own lines, then the box on a line of its own
          line = base(typedLine(S2.algLines[0], "al0"))
          S2.algLines.slice(1).forEach((t, i) => { line = stack(`alw${i + 1}`, line, row([op(`ale${i + 1}`, "="), typedLine(t, `al${i + 1}`)])) })
          line = stack("alwb", line, row([op("aleb", "="), boxNode(S2)]))
        }
        return o.above && !tightAbove(S2) ? stack("work", o.above(S2), line) : line
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: o.wait ?? 3200,
    walk: o.walk,
  }
}

/** Tap a tile (any of `right`). A wrong one gets its own note. */
export function tapTiles(id: string, text: string, board0: (S: Scene) => void, o: {
  right: string[]
  notes?: Record<string, string>
  wrong?: string
  then?: (S: Scene) => void
  wait?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const T = S.atiles
      if (T) { T.tap = true; T.want = [...o.right] }
      S.onTileTap = (S2, tid) => {
        if (S2.got.has("tapped")) return
        if (!o.right.includes(tid)) { say(S2, o.notes?.[tid] ?? o.wrong ?? "Not that one.", "wrong", 4.6); return }
        if (S2.atiles) S2.atiles.tap = false
        S2.got.add("tapped"); S2.flashGood = 1; S2.touched = "atiles"; S2.note = null
        o.then?.(S2)
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 3400,
  }
}

// ── moving across the = ──────────────────────────────────────────────────

/**
 * Drag a piece of the working over the =, then pick what it becomes on the
 * other side. `then` sets the working's new shape (it glides there slowly).
 */
export function crossBeat(id: string, text: string, board0: (S: Scene) => void, o: {
  /** the pieces carried together (one term), the first is the handle */
  ids: string[]
  label: string
  options: string[]
  answer: number
  notes?: Record<number, string>
  ask?: string
  landed?: string
  then: (S: Scene) => void
  wait?: number
  /** the = it crosses (its id in the working) */
  eqId?: string
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      S.dragAtoms = [...o.ids]
      S.crossEq = o.eqId ?? "eq"
      for (const a of o.ids) S.dragTex[a] = o.label
      S.vals.crossed = 0
      S.onAtomDrop = (S2, _aid, at) => {
        if (S2.vals.crossed) return
        const e = eqCentre(S2.eq, S2.crossEq), a = eqCentre(S2.eq, o.ids[0])
        if (!e || !a) return
        const dir = a[0] < e[0] ? 1 : -1
        const over = dir > 0 ? at[0] > e[0] + 6 : at[0] < e[0] - 6
        if (!over || Math.abs(at[1] - e[1]) > S2.eq.size * 3.2) { say(S2, "Drag it over the $=$, to the other side.", "calm", 3); return }
        S2.vals.crossed = 1
        S2.dragAtoms = []
        S2.eqLit = [...o.ids]
        say(S2, o.ask ?? "What does it become over there?", "calm", 600)
        show(S2, ["board", "eq", "chips"])
        choose(S2, o.options, o.answer, (S3, k, right) => {
          if (!right) { say(S3, o.notes?.[k] ?? "Moving across does the opposite.", "wrong", 4.2); return }
          S3.note = null
          // the picked choice stays (green) while the term travels, so the line does not jump
          later(S3, 0.45, S4 => {
            S4.eqLit = []
            eqHop(S4.eq, o.ids, 1.6, 0.3)
            o.then(S4)
            S4.touched = "eq"
            S4.flashGood = 0.6
            if (o.landed) say(S4, o.landed, "calm", 600)
            later(S4, 1.9, S5 => { S5.got.add("crossed") })
          })
        })
      }
      // room for the choices from the start, so the line never moves when they come
      look(S, ["eq", "chips"])
    },
    done: S => S.got.has("crossed"),
    advanceAfter: o.wait ?? 2600,
  }
}

// ── words ────────────────────────────────────────────────────────────────

/** Pick one of a few words. `notes` say why a wrong one is wrong; with `guess` any pick is taken and `then` shows. */
export function pickBeat(id: string, text: string, board0: (S: Scene) => void, o: {
  options: string[]
  answer: number
  notes?: Record<number, string>
  guess?: boolean
  then?: (S: Scene, k: number) => void
  rightNote?: string
  after?: number
}): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      choose(S, o.options, o.answer, (S2, k, right) => {
        const ch = S2.choice, before = S2.note
        if (o.guess) {
          o.then?.(S2, k)
          S2.choice = ch
          if (S2.note === before || !S2.note) say(S2, k === o.answer ? "Spot on." : "Let's see.", "calm", 2.6)
          S2.got.add("picked")
          return
        }
        if (!right) { say(S2, o.notes?.[k] ?? "Not that one.", "wrong", 4.2); return }
        o.then?.(S2, k)
        S2.choice = ch
        // (what the right answer shows is the point of the beat: it goes where the phrase is, never in a small note)
        if (o.rightNote) { S2.note = null; speak(S2, o.rightNote) }
        else if (S2.note === before) S2.note = null
        S2.got.add("picked")
      }, !!o.guess)
      look(S, ["chips", ...(S.eqFn ? (["eq"] as VisKey[]) : [])])
    },
    done: S => S.got.has("picked"),
    advanceAfter: o.after ?? 3400,
  }
}

// ── factor trees ─────────────────────────────────────────────────────────

/**
 * Split a tree down to primes: tap a number; a prime is ringed, any other
 * number is split by typing two numbers that multiply to it (any split
 * bigger than 1 works). Done when every end is ringed.
 */
export function treeWork(S: Scene, o: { onAllRinged?: (S: Scene) => void; firstNote?: boolean; save?: string } = {}) {
  const T = S.trees
  if (!T) return
  T.tap = true
  const allDone = () => Object.values(T.nodes).every(n => n.kids || n.ring !== undefined)
  const finish = (S2: Scene) => {
    if (!allDone()) return
    T.tap = false
    T.sel = null
    S2.input = null
    S2.got.add("ringed")
    S2.flashGood = 1
    S2.touched = "trees"
    if (o.save) saveTrees(S2, o.save)
    look(S2, S2.eqFn ? ["eq"] : [])
    o.onAllRinged?.(S2)
  }
  S.onNodeTap = (S2, nid) => {
    const nd = T.nodes[nid]
    if (!nd || nd.kids || nd.ring !== undefined || S2.got.has("ringed")) return
    if (isPrime(nd.v)) {
      nd.ring = S2.time
      T.sel = T.sel === nid ? null : T.sel
      if (!S2.mem.saidRing) { say(S2, `$${nd.v}$ is prime, so we ring it.`, "calm", 2.8); S2.mem.saidRing = 1 }
      later(S2, 0.6, finish)
      return
    }
    T.sel = nid
    const v = nd.v
    startInput(S2, {
      kind: "multi", shape: "split", boxes: ["", ""], answer: v, typed: `${smallestFactor(v)}\n${v / smallestFactor(v)}`,
      check: (_S3, inp) => {
        const [a, b] = inp.boxes.map(Number)
        // a second miss brings a hint on how to find a split (help in place: Show me how would start the tree again)
        const hint = inp.tries >= 1 ? ` Try dividing $${v}$ by $2$, then $3$, then $5$.` : ""
        if (a === 1 || b === 1) return { v: "wrong", say: `A split with $1$ in it doesn't break $${v}$ down. Use two numbers bigger than $1$.${hint}` }
        if (a * b !== v) return { v: "wrong", say: `$${a} \\times ${b} = ${a * b}$, not $${v}$.${hint}` }
        return { v: "right" }
      },
      onRight: S3 => {
        const [a, b] = S3.input!.boxes.map(Number)
        later(S3, 0.5, S4 => {
          splitNode(S4, nid, a, b)
          T.sel = null
          S4.input = null
          S4.got.add(`split-${nid}`)
          if (o.save) saveTrees(S4, o.save)
          look(S4, S4.eqFn ? ["eq"] : [])
        })
      },
    })
    S2.eqFn = S3 => (S3.input?.shape === "split" ? row([atom("sv", String(v)), op("seq", "="), multiBox(S3, 0), op("sx", "\\times"), multiBox(S3, 1)]) : null)
    look(S2, ["eq", "keypad"])
  }
}
export const smallestFactor = (v: number) => { for (let d = 2; d * d <= v; d++) if (v % d === 0) return d; return v }

/** The ends of a tree as a product line: `2 \\times 2 \\times 3`, each end flying down from its place on the tree, one after another. */
export function leavesRow(S: Scene, root: string, o: { from?: boolean; id?: string; count?: number } = {}): ENode {
  const T = S.trees
  if (!T) return atom("lr", "")
  const ls = treeLeaves(T, root).slice().sort((a, b) => a.v - b.v).slice(0, o.count ?? 99)
  const items: ENode[] = []
  const pre = o.id ?? "lf"
  ls.forEach((l, i) => {
    if (i) items.push(op(`${pre}x${i}`, "\\times"))
    const at = S.labD[`n-${l.id}`]
    items.push(atom(`${pre}${i}`, String(l.v), o.from && at ? { from: [at[0], at[1]], fly: 1.6 } : {}))
  })
  return row(items)
}

export { CHALK, PINK, YELLOW, GREEN, QUIET }
