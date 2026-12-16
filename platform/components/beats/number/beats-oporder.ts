/**
 * Order of operations (1.6), with using a calculator (1.14), on the number
 * board.
 *
 * Why × comes before +: 2 + 3 × 4 as 3 packs of 4 sweets and 2 loose ones.
 * Then the written method, as on the exam paper: tap the sign worked out
 * first, a box goes round that part, its answer is typed on the next line
 * down with the rest copied. + and − (and × and ÷ side by side) go from left
 * to right, shown on a number line. Brackets first: (2 + 3) × 4 is 5 packs.
 * A number touching a bracket multiplies; a fraction line groups its top and
 * bottom. Powers before × and ÷ (2 × 3² as two squares of 9, not 36). Putting
 * brackets in: tap the first and last number inside. On a calculator, a
 * fraction is typed with brackets round its top and bottom.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s09 P1 Q1(a) 3; s10_11 Q2(a) 9; s12_12 Q10(a) 22; s16_11 Q1(a) 14;
 * s11_12 Q1(a) 7; s12_11 Q2(a) −9; s14_12 Q1(a) 14; s15_11 Q1(b) 3.2;
 * s18_11 Q1 (a) 2 (b) 7; s23_11 Q5(a) (3 + 5) × 2 − 7; s17_11 Q1(b)
 * 2 × (3 + 4) × 5; w22_12 Q2 (a) 4 + 4 × (4 − 4) (b) −24; w25_21 Q2
 * (a) (4.2 − 3) × 5 + 1.2 (b) 5 − 3² − (∛64 + 2); w21_12 Q2 −43.
 *
 * Colours: the part worked out first boxed in yellow, sweets in packs blue,
 * loose sweets yellow, new packs pink, answers white, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, eqSlow, type ENode, type ERow } from "../equation"
import { type Scene, BLUE, PINK, CHALK, YELLOW, resetBeat, say, later, groupNum, calcValue, packs, squares, scale, moveDur } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, stack, inQuestion, qIntro, withSay, pickBeat } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3.4, rows = 2) => { resetBeat(S); room(S, true, eq, rows) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const fmt = (v: number) => groupNum(Number(v.toFixed(6)))
/** A calculator pad of three rows when the answer may be a decimal or below zero, else two (kept the same through a question). */
const rowsOf = (W: { opts: { calc?: boolean; neg?: boolean; dec?: boolean } }) => (W.opts.calc && (W.opts.neg || W.opts.dec) ? 3 : 2)

// ── a line of working as tokens ──────────────────────────────────────────

type Op = "+" | "−" | "×" | "÷"
interface Tk { id: string; k: "n" | "op" | "(" | ")"; tex: string; v?: number; op?: Op; pw?: boolean }
const OPTEX: Record<Op, string> = { "+": "+", "−": "-", "×": "\\times", "÷": "\\div" }
/**
 * "17 - 5 * 3 + 1" as tokens: numbers, signs (- * /), brackets; a number may
 * carry its own TeX and value ("3^2=9", "\\sqrt[3]{64}=4": a power or root,
 * worked out before × and ÷). Ids by place: t0, t1 ...
 */
function toks(src: string): Tk[] {
  return negTex(src.trim().split(/\s+/).map((w, i): Tk => {
    const id = `t${i}`
    if (w === "(") return { id, k: "(", tex: "(\\!" }
    if (w === ")") return { id, k: ")", tex: "\\!)" }
    const o = ({ "+": "+", "-": "−", "*": "×", "/": "÷" } as Record<string, Op>)[w]
    if (o) return { id, k: "op", op: o, tex: OPTEX[o] }
    const m = /^(.*)=(-?[\d.]+)$/.exec(w)
    if (m) return { id, k: "n", tex: m[1], v: Number(m[2]), pw: true }
    const v = Number(w)
    return { id, k: "n", tex: fmt(v), v }
  }))
}
/** A negative number after a sign is written in brackets: 7 × (−5). */
const negTex = (T: Tk[]): Tk[] => T.map((t, j) => (t.k === "n" && !t.pw && (t.v ?? 0) < 0 ? { ...t, tex: T[j - 1]?.k === "op" ? `(${fmt(t.v!)})` : fmt(t.v!) } : t))
/** The innermost bracket groups (inside, without the brackets), or the whole line. */
function groups(T: Tk[]): [number, number][] {
  const out: [number, number][] = []
  let open = -1
  T.forEach((t, i) => { if (t.k === "(") open = i; else if (t.k === ")" && open >= 0) { out.push([open + 1, i - 1]); open = -1 } })
  return out.length ? out : [[0, T.length - 1]]
}
/** What may be worked out next: in each innermost group, a power; else × or ÷ at the start of its run; else the first + or −. */
function nextOps(T: Tk[]): string[] {
  const out: string[] = []
  for (const [a, b] of groups(T)) {
    const inG = T.slice(a, b + 1)
    const pw = inG.filter(t => t.pw)
    if (pw.length) { out.push(...pw.map(t => t.id)); continue }
    const md = inG.filter((t, j) => t.k === "op" && (t.op === "×" || t.op === "÷") && !(inG[j - 2]?.k === "op" && (inG[j - 2].op === "×" || inG[j - 2].op === "÷")))
    if (md.length) { out.push(...md.map(t => t.id)); continue }
    const as = inG.find(t => t.k === "op")
    if (as) out.push(as.id)
  }
  return out
}
/** Why a tap is not next (a note in plain words). */
function whyNot(T: Tk[], id: string): string {
  const t = T.find(x => x.id === id)
  const right = nextOps(T).map(r => T.find(x => x.id === r)!)
  const inBr = (x: Tk) => { const i = T.indexOf(x); let d = 0; for (let j = 0; j < i; j++) { if (T[j].k === "(") d++; if (T[j].k === ")") d-- } return d > 0 }
  if (!t) return "Tap a sign."
  if (right.some(inBr) && !inBr(t)) return "Brackets come first."
  if (right.some(r => r.pw)) return "Powers and roots come before $\\times$ and $\\div$."
  if ((t.op === "+" || t.op === "−") && right.some(r => r.op === "×" || r.op === "÷")) return "$\\times$ and $\\div$ come before $+$ and $-$."
  return "Go from left to right. The one on the left comes first."
}
/** The part a tap works out: the sign and its two numbers (or a power on its own). */
function pairOf(T: Tk[], id: string): string[] {
  const i = T.findIndex(x => x.id === id)
  if (T[i].pw) return [id]
  return [T[i - 1].id, id, T[i + 1].id]
}
const valueOf = (T: Tk[], id: string) => {
  const i = T.findIndex(x => x.id === id)
  if (T[i].pw) return T[i].v!
  const a = T[i - 1].v!, b = T[i + 1].v!
  return Number((T[i].op === "+" ? a + b : T[i].op === "−" ? a - b : T[i].op === "×" ? a * b : a / b).toFixed(9))
}
/** Work one part out: its answer takes its place; brackets round one number go (a number touching them multiplies it). */
function reduce(T: Tk[], id: string, nid: string): Tk[] {
  const i = T.findIndex(x => x.id === id)
  const v = valueOf(T, id)
  const out = [...T]
  const at = T[i].pw ? i : i - 1
  out.splice(at, T[i].pw ? 1 : 3, { id: nid, k: "n", v, tex: fmt(v) })
  for (let j = 0; j + 2 < out.length; j++) {
    if (out[j].k === "(" && out[j + 1].k === "n" && out[j + 2].k === ")") {
      const before = out[j - 1]
      const n = out[j + 1]
      const keep = [n]
      if (before?.k === "n") keep.unshift({ id: `x${nid}`, k: "op", op: "×", tex: "\\times" })
      out.splice(j, 3, ...keep)
    }
  }
  return negTex(out)
}
/** The value of a whole line (brackets and all). */
function lineValue(T: Tk[]): number | null {
  const s = T.map(t => (t.k === "n" ? (t.v! < 0 ? `(-${Math.abs(t.v!)})` : String(t.v)) : t.k === "op" ? t.op : t.k)).join("")
  return calcValue(s)
}

/** A question worked line by line: the student's picks are kept (either of two parts may go first). */
interface Work { key: string; src: string; opts: { calc?: boolean; neg?: boolean; dec?: boolean } }
const picks = (S: Scene, W: Work): string[] => (S.saved[`oo:${W.key}`] as string[] | undefined) ?? []
/** The lines so far: line 0 is the question's own; line k comes after k parts are worked out. */
function linesOf(S: Scene, W: Work, upto: number): { T: Tk[]; done: string | null }[] {
  const out: { T: Tk[]; done: string | null }[] = []
  let T = toks(W.src)
  const ps = picks(S, W)
  for (let k = 0; k <= upto; k++) {
    const nx = nextOps(T)
    const pick = k < upto ? (ps[k] && nx.includes(ps[k]) ? ps[k] : nx[0] ?? null) : null
    out.push({ T, done: pick })
    if (pick) T = reduce(T, pick, `r${k}`)
  }
  return out
}
/** Draw one line: its pieces get the line's own ids, so a line keeps its place as the next is written under it. */
function lineNode(L: { T: Tk[] }, k: number, o: { eq?: boolean; box?: { at: string[]; node: ENode } } = {}): ERow {
  const items: ENode[] = []
  if (o.eq) items.push(op(`L${k}eq`, "="))
  let skip = 0
  for (const t of L.T) {
    if (skip) { skip--; continue }
    if (o.box && t.id === o.box.at[0]) { items.push(o.box.node); skip = o.box.at.length - 1; continue }
    const id = `L${k}${t.id}`
    items.push(t.k === "op" ? op(id, t.tex) : atom(id, t.tex))
  }
  return row(items)
}
const boxPair = (S: Scene, k: number, ids: string[]) => { S.boxes = [{ ids: ids.map(x => `L${k}${x}`), col: YELLOW, t0: S.time + 0.15 }] }

/** Tap the sign to work out first (at line k). The two lines show: the one before, and this one. */
function opTap(id: string, text: string, W: Work, k: number, o: { wait?: number; extra?: (S: Scene) => void } = {}): Beat {
  return {
    id, say: text,
    enter: S => {
      keys(S, 3.4, rowsOf(W))
      o.extra?.(S)
      const Ls = linesOf(S, W, k)
      const cur = Ls[k]
      S.eqFn = () => (k > 0 ? stack("work", lineNode(Ls[k - 1], k - 1, { eq: k > 1 }), lineNode(cur, k, { eq: true })) : lineNode(cur, k))
      const signs = cur.T.filter(t => t.k === "op" || t.pw)
      S.atomTaps = signs.map(t => `L${k}${t.id}`)
      const right = nextOps(cur.T)
      S.atomWant = right.map(r => `L${k}${r}`)
      S.vals.miss = 0
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("tapped")) return
        const tid = aid.slice(`L${k}`.length)
        if (!right.includes(tid)) {
          S2.vals.miss = (S2.vals.miss ?? 0) + 1
          say(S2, whyNot(cur.T, tid), "wrong", 4.8)
          if ((S2.vals.miss ?? 0) >= 2) S2.eqLit = right.map(r => `L${k}${r}`)
          return
        }
        const ps = [...picks(S2, W)]
        ps[k] = tid
        S2.saved[`oo:${W.key}`] = ps.slice(0, k + 1)
        S2.got.add("tapped"); S2.atomTaps = null; S2.eqLit = []; S2.flashGood = 1; S2.touched = "eq"; S2.note = null
        boxPair(S2, k, pairOf(cur.T, tid))
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 2600,
  }
}

/** Work out the part chosen at line k: the next line is written under it with a box in that part's place. */
function opAsk(id: string, text: string, W: Work, k: number, o: { slips?: { v: string; say: string }[]; extra?: (S: Scene) => void; walk?: Walk } = {}): Beat {
  const Wk = (S: Scene) => { const Ls = linesOf(S, W, k + 1); return { Ls, cur: Ls[k], pick: Ls[k].done! } }
  const beat = ask(id, text, S => {
    keys(S, 3.4, rowsOf(W))
    o.extra?.(S)
    const { cur, pick } = Wk(S)
    boxPair(S, k, pairOf(cur.T, pick))
  }, {
    answer: 0, ...W.opts,
    slips: o.slips,
    form: (S2, box) => { const { Ls, cur } = Wk(S2); return stack("work", lineNode(cur, k, { eq: k > 0 }), lineNode(Ls[k + 1], k + 1, { eq: true, box: { at: [`r${k}`], node: box } })) },
    walk: o.walk ?? [
      { say: "This is the part being worked out now.", show: S => { const { cur, pick } = Wk(S); S.eqLit = pairOf(cur.T, pick).map(x => `L${k}${x}`) } },
      { say: "Its answer goes in the box. The rest of the line is copied down.", show: S => { const { Ls } = Wk(S); S.eqLit = Ls[k + 1].T.filter(t => t.id !== `r${k}`).map(t => `L${k + 1}${t.id}`) } },
    ],
  })
  // the answer depends on the part picked
  const enter0 = beat.enter
  return {
    ...beat,
    enter: S => {
      enter0(S)
      const { cur, pick } = Wk(S)
      if (S.input) { S.input.answer = valueOf(cur.T, pick); S.input.typed = typedOf(S.input.answer) }
    },
  }
}
const typedOf = (v: number) => (v < 0 ? `−${fmt(-v)}` : fmt(v))

/** The rest of a line worked out in one go (after the first part is done): Show me how goes through the parts in order. */
function finish(id: string, text: string, W: Work, k: number, o: { slips?: { v: string; say: string }[]; extra?: (S: Scene) => void } = {}): Beat {
  const rest = (S: Scene) => {
    // every line from k to the end
    let n = k
    while (nextOps(linesOf(S, W, n)[n].T).length) n++
    return linesOf(S, W, n)
  }
  const walk: Walk = [0, 1, 2].map(j => ({
    say: j === 0 ? "Find the part that comes first now." : "Then the next part, with its answer copied in.",
    show: (S: Scene) => {
      const Ls = rest(S)
      const L = Ls[k + j]
      if (!L?.done) return
      S.eqLit = pairOf(L.T, L.done).map(x => `L${k}${x}`)
      if (j > 0) { S.walkTex = Ls[k + j].T.map(t => t.tex).join(" ") }
    },
  }))
  return ask(id, text, S => { keys(S, 3.4, rowsOf(W)); o.extra?.(S) }, {
    answer: 0, ...W.opts, slips: o.slips,
    form: (S2, box) => { const Ls = rest(S2); return stack("work", lineNode(Ls[k], k, { eq: k > 0 }), row([op("fe", "="), box])) },
    walk: walk.slice(0, 2),
    then: S => { S.eqLit = [] },
  })
}
/** The value a finish asks for. */
const fixFinish = (b: Beat, W: Work): Beat => ({
  ...b,
  enter: S => {
    b.enter(S)
    let T = toks(W.src)
    const ps = picks(S, W)
    let k = 0
    for (;;) { const nx = nextOps(T); if (!nx.length) break; T = reduce(T, ps[k] && nx.includes(ps[k]) ? ps[k] : nx[0], `r${k}`); k++ }
    if (S.input) { S.input.answer = T[0].v!; S.input.typed = typedOf(T[0].v!) }
  },
})

/** A whole line asked for at once, without working (a check before brackets are put in). */
const lineOnly = (W: Work) => (S: Scene) => { room(S, true, 3.4, rowsOf(W)); S.eqFn = () => lineNode({ T: toks(W.src) }, 0) }

// ── putting brackets in ──────────────────────────────────────────────────

/** Tap the first and the last number inside the brackets; they slide in and the line is worked out. */
function placeBr(id: string, text: string, src: string, target: number, o: { hint1: string; hint2: string; wait?: number }): Beat {
  const T0 = toks(src)
  const nums = T0.filter(t => t.k === "n")
  const tgtTex = fmt(target)
  const withBr = (a: number, b: number): Tk[] => {
    const ia = T0.indexOf(nums[a]), ib = T0.indexOf(nums[b])
    return [...T0.slice(0, ia), { id: "bl", k: "(", tex: "(\\!" }, ...T0.slice(ia, ib + 1), { id: "br", k: ")", tex: "\\!)" }, ...T0.slice(ib + 1)]
  }
  // the pair that makes it right (for the hints and the tests)
  let good: [number, number] = [0, 1]
  for (let a = 0; a < nums.length; a++) for (let b = a + 1; b < nums.length; b++) { const v = lineValue(withBr(a, b)); if (v !== null && Math.abs(v - target) < 1e-9) good = [a, b] }
  return {
    id, say: text,
    enter: S => {
      keys(S)
      S.vals.b0 = -1; S.vals.b1 = -1; S.vals.miss = 0
      S.eqFn = S2 => {
        const a = S2.vals.b0 ?? -1, b = S2.vals.b1 ?? -1
        const T = a >= 0 && b >= 0 ? withBr(Math.min(a, b), Math.max(a, b)) : a >= 0 ? (() => { const ia = T0.indexOf(nums[a]); return [...T0.slice(0, ia), { id: "bl", k: "(" as const, tex: "(\\!" }, ...T0.slice(ia)] })() : T0
        const line = row([...lineNode({ T }, 0).items, op("teq", "="), atom("tgt", tgtTex)])
        if (S2.got.has("placed")) return stack("work", line, row([op("re", "="), atom("rv", tgtTex, { col: CHALK })]))
        return line
      }
      S.atomTaps = nums.map(t => `L0${t.id}`)
      S.atomWant = [`L0${nums[good[0]].id}`]
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("placed")) return
        const j = nums.findIndex(t => `L0${t.id}` === aid)
        if (j < 0) return
        if ((S2.vals.b0 ?? -1) < 0) { S2.vals.b0 = j; S2.note = null; S2.atomWant = [`L0${nums[j === good[0] ? good[1] : good[0]].id}`]; return }
        if (j === S2.vals.b0) { say(S2, "Brackets go round at least two numbers and a sign. Tap the last number inside.", "calm", 4); return }
        S2.vals.b1 = j
        const a = Math.min(S2.vals.b0!, j), b = Math.max(S2.vals.b0!, j)
        const v = lineValue(withBr(a, b))
        const ok = v !== null && Math.abs(v - target) < 1e-9
        if (ok) { S2.got.add("placed"); S2.atomTaps = null; S2.flashGood = 1; S2.touched = "eq"; S2.note = null; S2.eqLit = []; return }
        S2.vals.miss = (S2.vals.miss ?? 0) + 1
        say(S2, `With those brackets it makes $${v === null ? "?" : fmt(v)}$, not $${tgtTex}$. Try again.`, "wrong", 4.6)
        later(S2, 1.6, S3 => {
          if (S3.got.has("placed")) return
          S3.vals.b0 = -1; S3.vals.b1 = -1; S3.atomWant = [`L0${nums[good[0]].id}`]
          if ((S3.vals.miss ?? 0) === 2) say(S3, o.hint1, "calm", 600)
          if ((S3.vals.miss ?? 0) >= 3) { say(S3, o.hint2, "calm", 600); S3.eqLit = [`L0${nums[good[0]].id}`] }
        })
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("placed"),
    advanceAfter: o.wait ?? 3600,
  }
}

// ── 1. Which comes first? ────────────────────────────────────────────────

const plainLine = (tex: string) => (S: Scene) => { S.eqFn = () => row([atom("pl0", tex)]); look(S, ["eq"]) }
const sweets = (o: { loose?: number; extra?: number; lit?: "packs" | "loose" | "all" | null; looseTex?: string; packsTex?: string } = {}) => (S: Scene) =>
  packs(S, { loose: o.loose ?? 0, packs: 3, per: 4, extra: o.extra, lit: o.lit, looseTex: o.looseTex, packsTex: o.packsTex ?? "3 \\times 4" })

const FIRST: Beat[] = [
  watch("wf-q", "What is $2 + 3 \\times 4$?", S => { alone(S); plainLine("2 + 3 \\times 4")(S) }, 3.6),
  pickBeat("wf-guess", "Some people get $20$ and some get $14$. Which do you think it is?", S => { alone(S); plainLine("2 + 3 \\times 4")(S) }, {
    options: ["$20$", "$14$"], answer: 1, guess: true,
  }),
  watch("wf-packs", "Let's picture it. $3 \\times 4$ means $3$ packs of $4$ sweets.", S => { keys(S, 2.4); sweets()(S); plainLine("2 + 3 \\times 4")(S) }, 5),
  watch("wf-loose", "$2 +$ means $2$ more sweets on their own.", S => { keys(S, 2.4); sweets({ loose: 2, looseTex: "2", lit: "loose" })(S); plainLine("2 + 3 \\times 4")(S) }, 4.8),
  ask("wf-count", "How many sweets are there altogether?", S => { keys(S, 2.4); sweets({ loose: 2, looseTex: "2" })(S) }, {
    calc: true, answer: 14, form: (_S, box) => row([atom("ql", "2 + 3 \\times 4"), op("qe", "="), box]),
    slips: [{ v: "20", say: "That's $5$ packs of $4$. The $2$ loose sweets are only $2$." }, { v: "12", say: "Count the $2$ loose sweets too." }],
    walk: [
      { say: "The packs hold $3 \\times 4$ sweets.", show: S => { if (S.packs) S.packs.lit = "packs" } },
      { say: "Then add the $2$ on their own.", show: S => { if (S.packs) S.packs.lit = "loose" } },
    ],
  }),
  watch("wf-rule", "So the $\\times$ is worked out first, then the $+$.", S => {
    keys(S, 2.4); sweets({ loose: 2, looseTex: "2" })(S)
    S.eqFn = () => row([atom("a0", "2 + 3 \\times 4"), op("a1", "="), atom("a2", "2 + 12"), op("a3", "="), atom("a4", "14")])
    look(S, ["eq"])
  }, 5.2),
  watch("wf-rule2", "$\\times$ and $\\div$ are always worked out before $+$ and $-$.", S => { alone(S); plainLine("2 + 3 \\times 4 = 2 + 12 = 14")(S) }, 4.8),
]

// ── 2. Times and divide first ────────────────────────────────────────────

const W1: Work = { key: "s09", src: "17 - 5 * 3 + 1", opts: { calc: true } }
const W2: Work = { key: "s10", src: "10 - 8 / 2 + 3", opts: { calc: true } }
const W3: Work = { key: "s12", src: "6 * 3 + 8 / 2", opts: { calc: true } }

const TIMES: Beat[] = [
  ...inQuestion("(a) Evaluate $17 - 5 \\times 3 + 1$.", [
    qIntro("t1-intro", S => { keys(S); lineOnly(W1)(S); look(S, ["eq"]) }),
    opTap("t1-tap", "Which part is worked out first? Tap its sign.", W1, 0),
    opAsk("t1-a", "Work out $5 \\times 3$.", W1, 0, { slips: [{ v: "36", say: "That's $12 \\times 3$. Only $5 \\times 3$ is in the box." }] }),
    opTap("t1-tap2", "Now there is only $-$ and $+$. Which comes first?", W1, 1),
    opAsk("t1-b", "Work out $17 - 15$.", W1, 1),
    opAsk("t1-c", "Now finish it.", W1, 2),
  ]),
  watch("t1-done", "Each line does one part. The rest is copied down underneath.", S => {
    alone(S)
    const Ls = linesOf(S, W1, 3)
    S.eqFn = () => stack("w1", stack("w0", lineNode(Ls[0], 0), lineNode(Ls[1], 1, { eq: true })), stack("w2", lineNode(Ls[2], 2, { eq: true }), lineNode(Ls[3], 3, { eq: true })))
    look(S, ["eq"])
  }, 5.4),
  ...inQuestion("(a) Evaluate $10 - 8 \\div 2 + 3$.", [
    qIntro("t2-intro", S => { keys(S); lineOnly(W2)(S); look(S, ["eq"]) }),
    opTap("t2-tap", "Which part is worked out first?", W2, 0),
    opAsk("t2-a", "Work out $8 \\div 2$.", W2, 0),
    fixFinish(finish("t2-fin", "Now finish it, going from left to right.", W2, 1, { slips: [{ v: "3", say: "That adds $4 + 3$ first. Go from left to right." }] }), W2),
  ]),
  ...inQuestion("(a) Evaluate $6 \\times 3 + 8 \\div 2$.", [
    qIntro("t3-intro", S => { keys(S); lineOnly(W3)(S); look(S, ["eq"]) }),
    opTap("t3-tap", "There are two parts with $\\times$ or $\\div$. Tap either one.", W3, 0),
    opAsk("t3-a", "Work out the part in the box.", W3, 0),
    opTap("t3-tap2", "Which part comes next?", W3, 1),
    opAsk("t3-b", "Work out the part in the box.", W3, 1),
    opAsk("t3-c", "Now finish it.", W3, 2),
  ]),
]

// ── 3. Left to right ─────────────────────────────────────────────────────

const lrLine = (o: { moves?: number } = {}) => (S: Scene) => {
  const ms = [{ id: "m0", from: 12, to: 10, col: BLUE, tex: "-2", at: 0.4 }, { id: "m1", from: 10, to: 14, col: YELLOW, tex: "+4", lane: 1, at: 0.4 + moveDur(12, 10) + 0.5 }]
  scale(S, { a: 0, b: 16, every: 2, lie: true, pts: [{ id: "p12", v: 12, tex: "12", col: CHALK }], moves: ms.slice(0, o.moves ?? 0) })
}
const W4: Work = { key: "s16", src: "12 - 6 / 3 + 4", opts: { calc: true } }
const W5: Work = { key: "s11", src: "12 + 6 / 2 - 8", opts: { calc: true } }
const W6: Work = { key: "s12b", src: "8 - 5 * 4 + 3", opts: { calc: true, neg: true } }

const LEFT: Beat[] = [
  watch("lr-q", "In $12 - 2 + 4$ there is no $\\times$ or $\\div$. Only $-$ and $+$.", S => { keys(S, 2.4); lrLine()(S); plainLine("12 - 2 + 4")(S) }, 4.8),
  watch("lr-line", "Start at $12$. Take away $2$, then add $4$.", S => { keys(S, 2.4); lrLine({ moves: 2 })(S); plainLine("12 - 2 + 4")(S) }, 6.4),
  ask("lr-ans", "So what is $12 - 2 + 4$?", S => { keys(S, 2.4); lrLine({ moves: 2 })(S) }, {
    calc: true, answer: 14, form: (_S, box) => row([atom("ql", "12 - 2 + 4"), op("qe", "="), box]),
    slips: [{ v: "6", say: "That adds $2 + 4$ first, so it takes away $6$. Go from left to right." }],
    walk: [
      { say: "Taking away $2$ from $12$ lands on $10$.", show: S => { for (const q of S.scale?.pts ?? []) q.pulse = true } },
      { say: "Then add $4$ to that.", show: S => { const m = S.scale?.moves.find(x => x.id === "m1"); if (m) m.t0 = S.time + 0.2 } },
    ],
  }),
  watch("lr-rule", "With only $+$ and $-$ left, work from left to right.", S => { keys(S, 2.4); lrLine({ moves: 2 })(S); plainLine("12 - 2 + 4 = 10 + 4 = 14")(S) }, 4.8),
  watch("lr-md", "$\\times$ and $\\div$ side by side also go from left to right. $12 \\div 3 \\times 2$ is $4 \\times 2$, which is $8$.", S => {
    alone(S); S.eqFn = () => stack("md", row([atom("m0", "12 \\div 3"), atom("m1", "\\times 2")]), row([op("m2", "="), atom("m3", "4 \\times 2"), op("m4", "="), atom("m5", "8")])); S.boxes = [{ ids: ["m0"], col: YELLOW, t0: S.time + 0.6 }]; look(S, ["eq"])
  }, 6.4),
  ...inQuestion("(a) Evaluate $12 - 6 \\div 3 + 4$.", [
    qIntro("t4-intro", S => { keys(S); lineOnly(W4)(S); look(S, ["eq"]) }),
    opTap("t4-tap", "Which part is worked out first?", W4, 0),
    opAsk("t4-a", "Work out $6 \\div 3$.", W4, 0),
    fixFinish(finish("t4-fin", "Now finish it.", W4, 1, { slips: [{ v: "6", say: "That adds $2 + 4$ first. Go from left to right." }] }), W4),
  ]),
  ...inQuestion("(a) Evaluate $12 + 6 \\div 2 - 8$.", [
    qIntro("t5-intro", S => { keys(S); lineOnly(W5)(S); look(S, ["eq"]) }),
    opTap("t5-tap", "Which part is worked out first?", W5, 0),
    opAsk("t5-a", "Work out $6 \\div 2$.", W5, 0),
    fixFinish(finish("t5-fin", "Now finish it.", W5, 1, { slips: [{ v: "1", say: "Go from left to right. Work out $12 + 3$ first." }] }), W5),
  ]),
  ...inQuestion("(a) Evaluate $8 - 5 \\times 4 + 3$.", [
    qIntro("t6-intro", S => { keys(S, 3.4, 3); lineOnly(W6)(S); look(S, ["eq"]) }),
    opTap("t6-tap", "Which part is worked out first?", W6, 0),
    opAsk("t6-a", "Work out $5 \\times 4$.", W6, 0),
    fixFinish(finish("t6-fin", "Now finish it. The answer can be below zero.", W6, 1, { slips: [{ v: "−15", say: "That adds $20 + 3$ first. Go from left to right." }, { v: "15", say: "$8 - 20$ goes below zero first." }] }), W6),
  ]),
]

// ── 4. Brackets first ────────────────────────────────────────────────────

const W7: Work = { key: "s14", src: "12 + 8 / ( 9 - 5 )", opts: { calc: true } }
const W8: Work = { key: "s15", src: "5 - 3 ( 2 - 1.4 )", opts: { calc: true, dec: true } }
const W9: Work = { key: "s18b", src: "9 + 6 / 3 - 4", opts: { calc: true } }

const BRACKETS: Beat[] = [
  watch("br-want", "What if we want $2 + 3$ worked out first? We put it in *brackets*.", S => { keys(S, 2.4); sweets({ loose: 2, looseTex: "2" })(S); plainLine("(2 + 3) \\times 4")(S) }, 5.2),
  watch("br-packs", "$(2 + 3) \\times 4$ means $5$ packs of $4$.", S => { keys(S, 2.4); sweets({ extra: 2, packsTex: "5 \\times 4", lit: "all" })(S); plainLine("(2 + 3) \\times 4")(S) }, 5.4),
  ask("br-ask", "What is $(2 + 3) \\times 4$?", S => { keys(S, 2.4); sweets({ extra: 2, packsTex: "5 \\times 4" })(S) }, {
    calc: true, answer: 20, form: (_S, box) => row([atom("ql", "(2 + 3) \\times 4"), op("qe", "="), box]),
    slips: [{ v: "14", say: "That's without the brackets. The brackets make $2 + 3$ come first." }],
    walk: [
      { say: "The brackets come first. $2 + 3$ makes $5$.", show: S => { S.eqLit = ["ql"] } },
      { say: "Then $5$ packs of $4$ sweets.", show: S => { if (S.packs) S.packs.lit = "all" } },
    ],
  }),
  watch("br-rule", "Brackets are always worked out first.", S => { alone(S); plainLine("(2 + 3) \\times 4 = 5 \\times 4 = 20")(S) }, 4.4),
  ...inQuestion("(a) Evaluate $12 + 8 \\div (9 - 5)$.", [
    qIntro("t7-intro", S => { keys(S); lineOnly(W7)(S); look(S, ["eq"]) }),
    opTap("t7-tap", "Which part is worked out first?", W7, 0),
    opAsk("t7-a", "Work out $9 - 5$.", W7, 0),
    opTap("t7-tap2", "The brackets are done. What comes next?", W7, 1),
    opAsk("t7-b", "Work out $8 \\div 4$.", W7, 1),
    opAsk("t7-c", "Now finish it.", W7, 2),
  ]),
  watch("br-touch", "A number right next to a bracket means multiply. $3(2 - 1.4)$ means $3 \\times (2 - 1.4)$.", S => { alone(S); plainLine("3(2 - 1.4) = 3 \\times (2 - 1.4)")(S) }, 6),
  ...inQuestion("(b) Evaluate $5 - 3(2 - 1.4)$.", [
    qIntro("t8-intro", S => { keys(S, 3.4, 3); lineOnly(W8)(S); look(S, ["eq"]) }),
    opTap("t8-tap", "Which part is worked out first?", W8, 0),
    opAsk("t8-a", "Work out $2 - 1.4$.", W8, 0, { slips: [{ v: "1.4", say: "Write it as $2.0 - 1.4$, with the points lined up." }] }),
    opTap("t8-tap2", "The bracket has gone, and its $3$ now multiplies. What comes next?", W8, 1),
    opAsk("t8-b", "Work out $3 \\times 0.6$.", W8, 1),
    opAsk("t8-c", "Now finish it.", W8, 2, { slips: [{ v: "2.2", say: "Write it as $5.0 - 1.8$, with the points lined up." }] }),
  ]),
  watch("br-frac", "A fraction line works like brackets. The top is worked out first, then the bottom, then divide.", S => {
    alone(S); S.eqFn = () => frac("fq", row([atom("ft0", "3.5"), op("ft1", "-"), atom("ft2", "1.9")]), atom("fb0", "0.8")); S.boxes = [{ ids: ["ft0", "ft1", "ft2"], col: YELLOW, t0: S.time + 1.2 }]; look(S, ["eq"])
  }, 6),
  ...inQuestion("(a) Evaluate $\\dfrac{3.5 - 1.9}{0.8}$.", [
    qIntro("t9-intro", S => { keys(S, 3.4, 3); S.eqFn = () => frac("fq", row([atom("ft0", "3.5"), op("ft1", "-"), atom("ft2", "1.9")]), atom("fb0", "0.8")); look(S, ["eq"]) }),
    ask("t9-top", "Work out the top first.", S => { keys(S, 3.4, 3); S.boxes = [{ ids: ["ft0", "ft1", "ft2"], col: YELLOW, t0: S.time }] }, {
      calc: true, dec: true, answer: 1.6,
      form: (_S, box) => stack("w", frac("fq", row([atom("ft0", "3.5"), op("ft1", "-"), atom("ft2", "1.9")]), atom("fb0", "0.8")), row([op("e1", "="), frac("fn", box, atom("fb1", "0.8"))])),
      slips: [{ v: "2.4", say: "That's $3.5 - 1.1$. Take away $1.9$." }],
      walk: [
        { say: "The top is $3.5 - 1.9$.", show: S => { S.eqLit = ["ft0", "ft1", "ft2"] } },
        { say: "The bottom stays as it is for now.", show: S => { S.eqLit = ["fb0", "fb1"] } },
      ],
    }),
    ask("t9-div", "Now divide by the bottom.", S => { keys(S, 3.4, 3) }, {
      calc: true, dec: true, answer: 2,
      form: (_S, box) => stack("w", row([op("e1", "="), frac("fn", atom("fnt", "1.6"), atom("fb1", "0.8"))]), row([op("e2", "="), box])),
      slips: [{ v: "0.5", say: "That's $0.8 \\div 1.6$. The top is divided by the bottom." }, { v: "1.28", say: "That multiplies. A fraction line means divide." }],
      walk: [
        { say: "A fraction line means the top divided by the bottom.", show: S => { S.eqLit = ["fnt", "fb1"] } },
        { say: "So it is $1.6 \\div 0.8$.", tex: "1.6 \\div 0.8", show: S => { S.eqLit = ["fnt"] } },
      ],
    }),
  ]),
  ...inQuestion("(b) Evaluate $9 + 6 \\div 3 - 4$.", [
    qIntro("t10-intro", S => { keys(S); lineOnly(W9)(S); look(S, ["eq"]) }, { say: "Here is part (b) of the same question." }),
    opTap("t10-tap", "Which part is worked out first?", W9, 0),
    opAsk("t10-a", "Work out $6 \\div 3$.", W9, 0),
    fixFinish(finish("t10-fin", "Now finish it.", W9, 1, { slips: [{ v: "9", say: "That takes $4$ from $2$ first. Go from left to right." }, { v: "3", say: "That works out $2 - 4$ first. Go from left to right." }] }), W9),
  ]),
]

// ── 5. Powers ────────────────────────────────────────────────────────────

const sq = (id: string, side: number, area: string, col = BLUE, o: { pulse?: boolean } = {}) => ({ id, side, area, sideLab: String(side), col, grid: true, pulse: o.pulse })
const ORDER = ["Brackets first.", "Then powers and roots.", "Then $\\times$ and $\\div$, from left to right.", "Then $+$ and $-$, from left to right."]
const orderCard = (lit: number | null = null) => (S: Scene) => { S.card = { numbered: true, lit, lines: ORDER } }

const POWERS: Beat[] = [
  watch("pw-q", "Powers are worked out before $\\times$ and $\\div$. Here is $2 \\times 3^2$.", S => { keys(S, 2.4); plainLine("2 \\times 3^2")(S) }, 5),
  watch("pw-sq", "$3^2$ is a square, $3$ by $3$. That's $9$.", S => { keys(S, 2.4); squares(S, [sq("a", 3, "9")]); plainLine("2 \\times 3^2")(S) }, 5),
  watch("pw-two", "$2 \\times 3^2$ is two of those squares.", S => { keys(S, 2.4); squares(S, [sq("a", 3, "9"), sq("b", 3, "9")]); plainLine("2 \\times 3^2")(S) }, 5),
  ask("pw-ask", "So what is $2 \\times 3^2$?", S => { keys(S, 2.4); squares(S, [sq("a", 3, "9"), sq("b", 3, "9")]) }, {
    calc: true, answer: 18, form: (_S, box) => row([atom("ql", "2 \\times 3^2"), op("qe", "="), box]),
    slips: [{ v: "36", say: "That squares the $2$ as well. The power belongs to the $3$ only." }, { v: "12", say: "$3^2$ is $3 \\times 3$, not $3 \\times 2$." }],
    onWrong: (S, as) => { if (as === "36") squares(S, [sq("a", 3, "9"), sq("b", 3, "9"), sq("c", 6, "36", PINK)]) },
    walk: [
      { say: "The power first: $3^2$ is one square of $9$.", show: S => squares(S, [sq("a", 3, "9", BLUE, { pulse: true }), sq("b", 3, "9")]) },
      { say: "Then there are two of them.", show: S => squares(S, [sq("a", 3, "9", BLUE, { pulse: true }), sq("b", 3, "9", BLUE, { pulse: true })]) },
    ],
  }),
  watch("pw-card", "So this is the order, every time. You may know it as BODMAS or BIDMAS.", S => { alone(S); orderCard()(S); look(S) }, 7),
  ask("pw-ex", "Work out $4 + 2 \\times 3^2$.", S => { keys(S); orderCard()(S) }, {
    calc: true, answer: 22, form: (_S, box) => row([atom("ql", "4 + 2 \\times 3^2"), op("qe", "="), box]),
    slips: [{ v: "54", say: "That adds $4 + 2$ first. Powers, then $\\times$, then $+$." }, { v: "40", say: "The power belongs to the $3$ only." }, { v: "13", say: "$3^2$ is $3 \\times 3$." }],
    walk: [
      { say: "There are no brackets, so the power $3^2$ comes first.", show: orderCard(1) },
      { say: "Then the $\\times$, and the $+$ last.", tex: "4 + 2 \\times 9", show: orderCard(2) },
    ],
  }),
]

// ── 6. Putting brackets in ───────────────────────────────────────────────

const PUTIN: Beat[] = [
  ...inQuestion("(a) Insert one set of brackets to make the calculation correct. $3 + 5 \\times 2 - 7 = 9$", [
    qIntro("b1-intro", S => { keys(S); plainLine("3 + 5 \\times 2 - 7 = 9")(S) }),
    ask("b1-now", "First, what does $3 + 5 \\times 2 - 7$ make without brackets?", S => { keys(S) }, {
      calc: true, answer: 6, form: (_S, box) => row([atom("ql", "3 + 5 \\times 2 - 7"), op("qe", "="), box]),
      slips: [{ v: "9", say: "That works out $3 + 5$ first. Without brackets, the $\\times$ comes first." }],
      walk: [
        { say: "The $\\times$ comes first, so work out $5 \\times 2$.", show: S => { S.eqLit = ["ql"] } },
        { say: "Then from left to right.", tex: "3 + 10 - 7", show: S => { S.eqLit = ["qe"] } },
      ],
    }),
    watch("b1-need", "It makes $6$, but we need $9$. Brackets change which part is worked out first.", S => { keys(S); plainLine("3 + 5 \\times 2 - 7 = 6")(S) }, 5.4),
    placeBr("b1-place", "Tap the first number inside the brackets, then the last one.", "3 + 5 * 2 - 7", 9, {
      hint1: "Try making a different part come first.", hint2: "Try starting the brackets at the first number.",
    }),
  ]),
  ...inQuestion("(b) Add one pair of brackets to make the statement below true. $2 \\times 3 + 4 \\times 5 = 70$", [
    qIntro("b2-intro", S => { keys(S); plainLine("2 \\times 3 + 4 \\times 5 = 70")(S) }),
    watch("b2-now", "Without brackets it makes $6 + 20 = 26$. We need much more.", S => { keys(S); plainLine("2 \\times 3 + 4 \\times 5 = 26")(S) }, 5),
    placeBr("b2-place", "Where do the brackets go? Tap the first and last number inside.", "2 * 3 + 4 * 5", 70, {
      hint1: "Adding before multiplying makes a bigger answer. Which two numbers would you add?", hint2: "Put the $+$ inside the brackets, with a number either side of it.",
    }),
  ]),
  ...inQuestion("(a) Put one pair of brackets into this calculation to make it correct. $4 + 4 \\times 4 - 4 = 4$", [
    qIntro("b3-intro", S => { keys(S); plainLine("4 + 4 \\times 4 - 4 = 4")(S) }),
    watch("b3-now", "Without brackets it makes $4 + 16 - 4 = 16$. We need just $4$.", S => { keys(S); plainLine("4 + 4 \\times 4 - 4 = 16")(S) }, 5),
    placeBr("b3-place", "Where do the brackets go?", "4 + 4 * 4 - 4", 4, {
      hint1: "The answer is the first $4$ on its own. What if the rest made $0$?", hint2: "What could you multiply by to make $0$?",
    }),
  ]),
  ...inQuestion("(a) Insert one set of brackets to make the calculation correct. $4.2 - 3 \\times 5 + 1.2 = 7.2$", [
    qIntro("b4-intro", S => { keys(S); plainLine("4.2 - 3 \\times 5 + 1.2 = 7.2")(S) }),
    placeBr("b4-place", "Where do the brackets go?", "4.2 - 3 * 5 + 1.2", 7.2, {
      hint1: "$7.2$ is $6 + 1.2$. What makes $6$?", hint2: "$1.2 \\times 5 = 6$. Where does $1.2$ come from?",
    }),
  ]),
  ...inQuestion("(b) Insert one set of brackets to make the calculation correct. $5 - 3^2 - \\sqrt[3]{64} + 2 = -10$", [
    qIntro("b5-intro", S => { keys(S); plainLine("5 - 3^2 - \\sqrt[3]{64} + 2 = -10")(S) }, { say: "Here is part (b) of the same question." }),
    watch("b5-pw", "Powers and roots come first. $3^2 = 9$ and $\\sqrt[3]{64} = 4$.", S => { keys(S); plainLine("5 - 9 - 4 + 2")(S) }, 5),
    placeBr("b5-place", "Where do the brackets go?", "5 - 3^2=9 - \\sqrt[3]{64}=4 + 2", -10, {
      hint1: "Without brackets it makes $-6$. We need to take away more.", hint2: "What if the $2$ was taken away too?",
    }),
  ]),
]

// ── 7. With negative numbers ─────────────────────────────────────────────

const W10: Work = { key: "w21", src: "-8 + 7 * -5", opts: { calc: true, neg: true } }
const W11: Work = { key: "w22", src: "-6 * ( -3 + 7 )", opts: { calc: true, neg: true } }

const NEG: Beat[] = [
  ...inQuestion("Work out $-8 + 7 \\times (-5)$.", [
    qIntro("n1-intro", S => { keys(S, 3.4, 3); lineOnly(W10)(S); look(S, ["eq"]) }),
    opTap("n1-tap", "Which part is worked out first?", W10, 0),
    opAsk("n1-a", "Work out $7 \\times (-5)$.", W10, 0, { slips: [{ v: "35", say: "Different signs make a negative." }] }),
    opAsk("n1-b", "Now finish it. Adding a negative takes away.", W10, 1, { slips: [{ v: "27", say: "$-8 + (-35)$ is $-8 - 35$. It goes further below zero." }, { v: "−27", say: "$-8 + (-35)$ is $-8 - 35$, further below zero." }, { v: "43", say: "It is below zero, so it needs a minus sign." }] }),
  ]),
  ...inQuestion("(b) Work out $-6 \\times (-3 + 7)$.", [
    qIntro("n2-intro", S => { keys(S, 3.4, 3); lineOnly(W11)(S); look(S, ["eq"]) }),
    opTap("n2-tap", "Which part is worked out first?", W11, 0),
    opAsk("n2-a", "Work out $-3 + 7$.", W11, 0, { slips: [{ v: "−10", say: "Adding $7$ moves up from $-3$." }, { v: "10", say: "Start at $-3$, then add $7$." }] }),
    opAsk("n2-b", "Now finish it.", W11, 1, { slips: [{ v: "24", say: "Different signs make a negative." }] }),
  ]),
]

// ── 8. On a calculator ───────────────────────────────────────────────────

const FR = () => frac("cf", row([atom("c0", "4.6"), op("c1", "+"), atom("c2", "2.9")]), row([atom("c3", "1.2"), op("c4", "\\times"), atom("c5", "0.5")]))
const FLAT = () => row([atom("cl", "("), atom("c0", "4.6"), op("c1", "+"), atom("c2", "2.9"), atom("cr", ")"), op("cd", "\\div"), atom("cm", "("), atom("c3", "1.2"), op("c4", "\\times"), atom("c5", "0.5"), atom("cn", ")")])
/** Laid flat with room kept for the brackets (they come next, so nothing moves when they do). */
const FLAT0 = () => row([atom("pl", "\\phantom{(}"), atom("c0", "4.6"), op("c1", "+"), atom("c2", "2.9"), atom("pr", "\\phantom{)}"), op("cd", "\\div"), atom("pm", "\\phantom{(}"), atom("c3", "1.2"), op("c4", "\\times"), atom("c5", "0.5"), atom("pn", "\\phantom{)}")])
const BARE = () => row([atom("c0", "4.6"), op("c1", "+"), atom("c2", "2.9"), op("cd", "\\div"), atom("c3", "1.2"), op("c4", "\\times"), atom("c5", "0.5")])
const calcCheck = (want: number, topOnly: number, noBr: number) => (_S: Scene, v: number) => {
  if (Math.abs(v - want) < 1e-6) return { v: "right" as const }
  if (Math.abs(v - topOnly) < 1e-3) return { v: "wrong" as const, say: "That divides by the first number, then multiplies. Put brackets round the bottom too." }
  if (Math.abs(v - noBr) < 1e-3) return { v: "wrong" as const, say: "Without brackets the calculator divides first. Put brackets round the top and the bottom." }
  return { v: "wrong" as const }
}

const CALC: Beat[] = [
  watch("ca-same", "A calculator knows the order too. Type $2 + 3 \\times 4$ and it shows $14$.", S => { alone(S); plainLine("2 + 3 \\times 4 = 14")(S) }, 5),
  watch("ca-frac", "A fraction line keeps its top together and its bottom together.", S => {
    alone(S); S.eqFn = FR; S.boxes = [{ ids: ["c0", "c1", "c2"], col: YELLOW, t0: S.time + 0.8 }, { ids: ["c3", "c4", "c5"], col: BLUE, t0: S.time + 2.2 }]; look(S, ["eq"])
  }, 5.6),
  {
    id: "ca-flat", say: "To type it, put brackets round the top and round the bottom.",
    enter: S => {
      alone(S); S.vals.st = 0; S.eqFn = S2 => [FR, FLAT0, FLAT][S2.vals.st ?? 0](); look(S, ["eq"])
      // the top and bottom slide out flat (the line becomes ÷), then the brackets are written round each
      later(S, 1.4, S2 => { S2.vals.st = 1; eqSlow(S2.eq, 1.9, 0.3) })
      later(S, 4, S2 => { S2.vals.st = 2 })
    },
    cta: "", ctaAfter: 6.6,
  },
  watch("ca-wrong", "Without the brackets, the calculator would work out $2.9 \\div 1.2$ first. That's wrong.", S => {
    alone(S); S.eqFn = BARE; S.boxes = [{ ids: ["c2", "cd", "c3"], col: PINK, t0: S.time + 0.8 }]; look(S, ["eq"])
  }, 5.8),
  ask("ca-ask", "Use the calculator to work out $\\dfrac{4.6 + 2.9}{1.2 \\times 0.5}$.", S => { keys(S, 2.4, 3) }, {
    calc: true, dec: true, br: true, answer: 12.5, typed: "(4.6+2.9)÷(1.2×0.5)",
    check: calcCheck(12.5, 7.5 / 1.2 * 0.5, 4.6 + 2.9 / 1.2 * 0.5),
    form: (_S, box) => row([FR(), op("qe", "="), box]),
    walk: [
      { say: "Brackets round the top: $(4.6 + 2.9)$.", show: S => { S.boxes = [{ ids: ["c0", "c1", "c2"], col: YELLOW, t0: S.time }] } },
      { say: "Then $\\div$, and brackets round the bottom.", show: S => { S.boxes = [{ ids: ["c0", "c1", "c2"], col: YELLOW, t0: S.time - 1 }, { ids: ["c3", "c4", "c5"], col: BLUE, t0: S.time }] } },
    ],
  }),
  ask("ca-ask2", "Now work out $\\dfrac{8.7 - 2.4}{0.9 + 0.5}$ on the calculator.", S => { keys(S, 2.4, 3) }, {
    calc: true, dec: true, br: true, answer: 4.5, typed: "(8.7−2.4)÷(0.9+0.5)",
    check: calcCheck(4.5, 6.3 / 0.9 + 0.5, 8.7 - 2.4 / 0.9 + 0.5),
    form: (_S, box) => row([frac("cg", row([atom("g0", "8.7"), op("g1", "-"), atom("g2", "2.4")]), row([atom("g3", "0.9"), op("g4", "+"), atom("g5", "0.5")])), op("qe", "="), box]),
    walk: [
      { say: "Brackets round the top.", show: S => { S.boxes = [{ ids: ["g0", "g1", "g2"], col: YELLOW, t0: S.time }] } },
      { say: "Then $\\div$, and brackets round the bottom.", show: S => { S.boxes = [{ ids: ["g0", "g1", "g2"], col: YELLOW, t0: S.time - 1 }, { ids: ["g3", "g4", "g5"], col: BLUE, t0: S.time }] } },
    ],
  }),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is the order to work things out in.",
    enter: S => { alone(S); S.card = { numbered: true, lit: null, lines: [...ORDER, "On a calculator, put brackets round the top and the bottom of a fraction."] }; look(S) },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...FIRST, ...TIMES, ...LEFT, ...BRACKETS, ...POWERS, ...PUTIN, ...NEG, ...CALC, ...END]

const PARTS: [string, string][] = [
  ["wf-q", "Which comes first?"],
  ["t1-intro", "Times and divide first"],
  ["lr-q", "Left to right"],
  ["br-want", "Brackets first"],
  ["pw-q", "Powers"],
  ["b1-intro", "Putting brackets in"],
  ["n1-intro", "With negative numbers"],
  ["ca-same", "On a calculator"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)

