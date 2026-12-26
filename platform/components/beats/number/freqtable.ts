/**
 * Averages worked out from a table (Unit 9): the table as the paper has it,
 * the columns the student's working adds to it, and what goes wrong with a
 * mode, a median and a mean when the numbers in the table are mixed up with
 * how many times each one comes.
 */

import { atom, op, row } from "../equation"
import { type Beat, type Walk, ask, askBoxes, look, multiBox } from "./kit"
import { type Scene, type VisKey, BLUE, PINK, boxVal, startInput } from "./scene"
import { type DCell, cells, dtable } from "./dtable"
import { speak } from "./openboard"
import { keys, tapOn, pic } from "./stat-kit"

const words = (t: string) => `\\text{${t}}`
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const tidy = (v: number) => Number(v.toFixed(4))

/** A table of numbers and how many times each one comes. */
export interface FT {
  id: string
  /** what stands over the numbers, and over how many of each ("Number of\npets") */
  v: string; f: string
  vals: (number | string)[]
  fs: (number | string | DCell | null)[]
  /** in the question's words: how many PETS the STUDENTS have; one of them is "student" */
  what: string; who: string; one: string
  /** the paper has it across the page */
  across?: boolean
  /** the numbers pink and how many of each blue, while they are being told apart */
  tint?: boolean
  /** the values are in groups: where each one starts and ends, and how the table writes it (`vals` are their midpoints) */
  ends?: [number, number][]
  show?: string[]
}
/** A table whose values are in groups: 20 < d ≤ 25, or with `lt` 20 ≤ d < 25. */
export const groupedTable = (o: Omit<FT, "vals" | "show"> & { letter: string; ends: [number, number][]; lt?: boolean }): FT => ({
  ...o, vals: o.ends.map(([a, b]) => tidy((a + b) / 2)), show: o.ends.map(([a, b]) => (o.lt ? `${a} \\leqslant ${o.letter} < ${b}` : `${a} < ${o.letter} \\leqslant ${b}`)),
})
/** A column the working adds. */
export interface FCol { id: string; head: string; cells: (DCell | string | number | null)[] }
export interface FTO { cols?: FCol[]; lit?: string[]; tap?: "row" | "cell"; want?: string }
export const ftable = (T: FT, o: FTO = {}) => (S: Scene) => {
  const tint = (c: DCell | string | number | null, col: string): DCell | null => (c === null ? null : { ...(typeof c === "object" ? c : { tex: String(c) }), ...(T.tint ? { col } : {}) })
  dtable(S, {
    across: T.across, lit: o.lit, tap: o.tap, want: o.want,
    heads: [{ id: `k-${T.id}`, head: T.v, ...(T.tint ? { col: PINK } : {}) }, { id: "f", head: T.f, ...(T.tint ? { col: BLUE } : {}) }, ...(o.cols ?? []).map(c => ({ id: c.id, head: c.head }))],
    rows: T.vals.map((v, i) => ({ id: `r${i}`, cells: [tint(T.show?.[i] ?? v, PINK), tint(T.fs[i], BLUE), ...(o.cols ?? []).map(c => c.cells[i] ?? null)] })),
  })
}
const nums = (T: FT) => ({ v: T.vals.map(Number), f: T.fs.map(Number) })
export const totalF = (T: FT) => sum(nums(T).f)
export const products = (T: FT) => { const { v, f } = nums(T); return v.map((x, i) => tidy(x * f[i])) }
export const soFar = (T: FT) => { const { f } = nums(T); return f.map((_, i) => sum(f.slice(0, i + 1))) }
export const meanOf = (T: FT) => sum(products(T)) / totalF(T)
/** Which line of the table person `k` is on. */
export const lineOf = (T: FT, k: number) => soFar(T).findIndex(c => c >= k)
export const medianOf = (T: FT) => { const n = totalF(T), { v } = nums(T); return n % 2 ? v[lineOf(T, (n + 1) / 2)] : (v[lineOf(T, n / 2)] + v[lineOf(T, n / 2 + 1)]) / 2 }
export const modeOf = (T: FT) => { const { v, f } = nums(T); return v[f.indexOf(Math.max(...f))] }
export const nth = (k: number) => `$${k}$${k % 100 > 10 && k % 100 < 14 ? "th" : k % 10 === 1 ? "st" : k % 10 === 2 ? "nd" : k % 10 === 3 ? "rd" : "th"}`

/** The column of number × how many, and the running count. */
export const timesCol = (T: FT, filled: (i: number) => boolean = () => true, head?: string): FCol => ({ id: "x", head: head ?? (T.ends ? "Midpoint ×\nfrequency" : `${cap(T.what)} ×\n${T.who}`), cells: products(T).map((p, i) => (filled(i) ? p : null)) })
export const countCol = (T: FT, filled: (i: number) => boolean = () => true): FCol => ({ id: "c", head: "Count\nso far", cells: soFar(T).map((p, i) => (filled(i) ? p : null)) })
export const midCol = (T: FT, filled: (i: number) => boolean = () => true): FCol => ({ id: "m", head: "Midpoint", cells: T.vals.map((v, i) => (filled(i) ? v : null)) })
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)

export interface TSlip { v: string | number; say: string; /** it is this close (a mean that goes on and on) */ tol?: number }
export const modeSlips = (T: FT): TSlip[] => {
  const { v, f } = nums(T)
  return [{ v: Math.max(...f), say: `That is how many ${T.who} there are with that answer. The mode is the answer itself.` }, { v: Math.max(...v), say: `That is the highest number. Which one has the most ${T.who}?` }]
}
export const rangeSlips = (T: FT): TSlip[] => {
  const { v, f } = nums(T)
  return [{ v: Math.max(...f) - Math.min(...f), say: `That uses how many ${T.who} there are. Use the numbers of ${T.what}.` }, { v: Math.max(...v), say: `That is the highest. Now take away the lowest.` }, { v: Math.min(...v) - Math.max(...v), say: "Start with the highest, then take away the lowest." }]
}
export const meanSlips = (T: FT): TSlip[] => {
  const { v, f } = nums(T), t = sum(products(T)), n = sum(f), k = v.length
  return [
    { v: t, say: `That is the total. Now divide it by the $${n}$ ${T.who}.` },
    { v: t / k, say: `You divided by $${k}$, but there are $${n}$ ${T.who}. Add up how many there are.` },
    { v: t / sum(v), say: `Divide by how many ${T.who} there are, and that is $${n}$.` },
    { v: n / k, say: `That only uses the ${T.who}. First multiply each number of ${T.what} by how many ${T.who} have it.` },
    { v: sum(v) / k, say: `That counts each number once. Use how many ${T.who} have each one too.` },
    { v: n / t, say: `That is the wrong way round. Divide the ${T.what} by the ${T.who}.` },
    { v: medianOf(T), say: "That is the median. For the mean, share the total out equally." },
  ].map(s => ({ ...s, v: tidy(s.v), ...(Number.isInteger(s.v) ? {} : { tol: 0.005 }) }))
}
export const medianSlips = (T: FT): TSlip[] => {
  const { v, f } = nums(T), n = sum(f), p = (n + 1) / 2, a = lineOf(T, Math.floor(p)), m = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2
  return [
    { v: p, say: `That is the middle place. Now count along the table to that ${T.one}.` },
    { v: f[a], say: `That is how many ${T.who} there are. Which number of ${T.what} is that for?` },
    { v: m, say: `That is the middle of the numbers of ${T.what}. We want the middle ${T.one}, so count the ${T.who}.` },
    { v: modeOf(T), say: "That is the mode. For the median, find who is in the middle." },
    { v: tidy(meanOf(T)), say: "That is the mean. For the median, find who is in the middle." },
    ...(n % 2 ? [] : [{ v: v[lineOf(T, n / 2)], say: `The ${nth(n / 2)} and the ${nth(n / 2 + 1)} are different. Go halfway between them.` }, { v: v[lineOf(T, n / 2 + 1)], say: `The ${nth(n / 2)} and the ${nth(n / 2 + 1)} are different. Go halfway between them.` }]),
  ]
}
export const modeWalk = (T: FT): Walk => [{ say: `Look for the biggest number of ${T.who}.` }, { say: `It is $${Math.max(...nums(T).f)}$. Which number of ${T.what} is that for?` }]
export const meanWalk = (T: FT): Walk => [
  { say: `Multiply each number of ${T.what} by how many ${T.who} have it.` }, { say: `Add those up. The total is $${sum(products(T))}$.` },
  { say: `Add up the ${T.who} too. There are $${totalF(T)}$.` }, { say: `Work out $${sum(products(T))} \\div ${totalF(T)}$.` },
]
export const medianWalk = (T: FT): Walk => {
  const n = totalF(T), a = n % 2 ? (n + 1) / 2 : n / 2, i = lineOf(T, a), j = lineOf(T, n % 2 ? a : a + 1), before = i ? soFar(T)[i - 1] : 0
  return [
    { say: `There are $${n}$ ${T.who}. Add $1$ and halve it to find the middle place.` },
    { say: n % 2 ? `The middle one is the ${nth(a)}.` : `The middle is between the ${nth(a)} and the ${nth(a + 1)}.` },
    { say: `Now count along the table until you reach the ${nth(a)}.` },
    ...(i === j ? [{ say: before ? `The first $${before}$ have fewer ${T.what} than that. The ${nth(a)} is one of the next $${nums(T).f[i]}$.` : `The ${nth(a)} is one of the first $${nums(T).f[0]}$.` }] : [{ say: `The ${nth(a)} has $${T.vals[i]}$ and the ${nth(a + 1)} has $${T.vals[j]}$. Go halfway between them.` }]),
  ]
}

/** Is this what `a` rounds to, with three figures or more? */
export const rounded = (typed: string, a: number) => { const v = boxVal(typed); if (/[×÷+]/.test(typed)) return Math.abs(v - a) < 1e-3; const dp = (typed.split(".")[1] ?? "").length; return Number(a.toFixed(dp)) === v && String(typed).replace(/^[−-]?0*\.?0*|\./g, "").length >= 3 }

/**
 * A question of the student's own on a table. The empty column is theirs to use or leave: only the answer under it has to
 * be there. A wrong answer looks at the column first, so what is wrong there is the first thing they hear.
 */
export function ownTable(id: string, text: string, board: (S: Scene) => void, o: {
  /** the empty cells ("r2:x"), what belongs in them, and what to say about one that is wrong */
  at: string[]
  want: number[]
  why: (i: number) => string
  lead: string
  answer: number
  slips: TSlip[]
  other: string
  walk: Walk
  then?: (S: Scene) => void
  tol?: number
  /** the answer goes on and on: it may be rounded, to three figures or more */
  rounds?: boolean
  wait?: number
}): Beat {
  const n = o.at.length
  return {
    id, say: text,
    enter: S => {
      keys(S)
      board(S)
      cells(S, Object.fromEntries(o.at.map((k, i) => [k, { box: i, tex: String(o.want[i]) }])))
      startInput(S, {
        kind: "multi", boxes: [...o.at.map(() => ""), ""], answer: o.answer, typed: [...o.want, o.answer].join("\n").replace(/-/g, "−"),
        boxDec: Array(n + 1).fill(true), boxNeg: Array(n + 1).fill(true), boxOpt: [...o.at.map(() => true), false],
        check: (_S, inp) => {
          const vals = inp.boxes.map(boxVal), v = vals[n]
          if (Math.abs(v - o.answer) <= 1e-6 || (o.rounds && rounded(inp.boxes[n], o.answer))) return { v: "right" }
          const wrong = o.want.findIndex((w, i) => inp.boxes[i] !== "" && Math.abs(vals[i] - w) > (o.tol ?? 0) + 1e-9)
          const ok = o.want.flatMap((w, i) => (inp.boxes[i] === "" || Math.abs(vals[i] - w) <= (o.tol ?? 0) + 1e-9 ? [i] : []))
          if (wrong >= 0) return { v: "wrong", say: o.why(wrong), ok }
          const slip = o.slips.find(s => Math.abs(Number(s.v) - v) < 5e-4 || (!Number.isInteger(Number(s.v)) && Math.abs(Number(s.v) - v) < 5.1e-3))
          return { v: "wrong", say: slip?.say ?? o.other, ok }
        },
        // (the column is shown whole and right once the answer is: a gap they left is filled in)
        onRight: S2 => { S2.touched = "eq"; cells(S2, Object.fromEntries(o.at.map((k, i) => [k, { tex: String(o.want[i]) }]))); o.then?.(S2) },
      })
      S.eqFn = S2 => row([atom("ql", words(o.lead)), op("qe", "="), multiBox(S2, n)])
      look(S, ["eq", "keypad"] as VisKey[])
    },
    done: S => S.input?.state === "right",
    advanceAfter: o.wait ?? 3200,
    walk: o.walk,
  }
}
/** The mean from a table, on their own. */
export const ownMean = (id: string, say: string, T: FT, o: { wait?: number } = {}): Beat => ownTable(id, say, ftable(T, { cols: [timesCol(T, () => false)] }), {
  at: T.vals.map((_, i) => `r${i}:x`), want: products(T), why: i => `Look at this one again. It is $${T.vals[i]} \\times ${T.fs[i]}$.`,
  lead: "mean", answer: tidy(meanOf(T)), slips: meanSlips(T), other: `Multiply each number by how many ${T.who} have it. Then add, and divide by how many there are.`, walk: meanWalk(T), wait: o.wait,
})
/** The median from a table, on their own. */
export const ownMedian = (id: string, say: string, T: FT, o: { wait?: number; then?: (S: Scene) => void } = {}): Beat => ownTable(id, say, ftable(T, { cols: [countCol(T, () => false)] }), {
  at: T.vals.map((_, i) => `r${i}:c`), want: soFar(T), why: i => (i ? `Add the next $${T.fs[i]}$ to the $${soFar(T)[i - 1]}$ before.` : `The first count is the first $${T.fs[0]}$ ${T.who}.`),
  lead: "median", answer: medianOf(T), slips: medianSlips(T), other: `Find the middle place first. Then count the ${T.who} until you get there.`, walk: medianWalk(T), wait: o.wait,
  // (the line, or the two, that the middle is on)
  then: S => { const n = totalF(T); ftable(T, { cols: [countCol(T)], lit: [...new Set([lineOf(T, Math.floor((n + 1) / 2)), lineOf(T, Math.ceil((n + 1) / 2))])].map(i => `r${i}`) })(S); o.then?.(S) },
})
/** The mode and the range from a table: a number to type under it. */
export const askTableMode = (id: string, say: string, T: FT, o: { board?: (S: Scene) => void } = {}): Beat => ask(id, say, S => { keys(S); (o.board ?? ftable(T))(S) }, {
  answer: modeOf(T), form: (_S, box) => row([atom("ql", words("mode")), op("qe", "="), box]), slips: modeSlips(T).map(s => ({ ...s, v: String(s.v) })), other: `Which number has the most ${T.who}?`, walk: modeWalk(T),
})
export const askTableRange = (id: string, say: string, T: FT, o: { then?: (S: Scene) => void; wait?: number } = {}): Beat => {
  const { v } = nums(T), hi = Math.max(...v), lo = Math.min(...v)
  return ask(id, say, S => { keys(S); ftable(T)(S) }, {
    answer: hi - lo, calc: true, form: (_S, box) => row([atom("ql", words("range")), op("qe", "="), box]), slips: rangeSlips(T).map(s => ({ ...s, v: String(s.v).replace("-", "−") })), other: `Find the highest and the lowest number of ${T.what}.`,
    walk: [{ say: `Look at the numbers of ${T.what}. The highest is $${hi}$ and the lowest is $${lo}$.` }, { say: `Work out $${hi} - ${lo}$.` }], then: o.then, wait: o.wait,
  })
}

// ── values in groups ─────────────────────────────────────────────────────

/** What goes wrong with an estimated mean: an end of each group or its width in place of the midpoint, a wrong division. */
export const groupSlips = (T: FT): TSlip[] => {
  const { f } = nums(T), t = sum(products(T)), n = sum(f), k = f.length, by = (g: (e: [number, number]) => number) => sum(T.ends!.map((e, i) => g(e) * f[i])) / n
  return [
    { v: t, say: `That is the total. Now divide it by the total frequency, $${n}$.` },
    { v: t / k, say: `You divided by $${k}$, but there are $${n}$ ${T.who}. Add up the frequencies.` },
    { v: sum(T.vals.map(Number)) / k, say: "That counts each midpoint once. Multiply each one by its frequency first." },
    { v: by(e => e[1]), say: "You used the end of each group. Use the middle of it." }, { v: by(e => e[0]), say: "You used the start of each group. Use the middle of it." },
    { v: by(e => e[1] - e[0]), say: "You used how wide each group is. Use the middle of it." }, { v: by(e => (e[1] - e[0]) / 2), say: "That is half of each group's width. The midpoint is halfway between the two ends." },
    { v: t / sum(T.vals.map(Number)), say: `Divide by the total frequency, $${n}$.` },
  ].map(s => ({ ...s, v: tidy(s.v), ...(Number.isInteger(s.v) ? {} : { tol: 0.005 }) }))
}
export const whyMid = (T: FT, i: number) => `The midpoint is halfway between $${T.ends![i][0]}$ and $${T.ends![i][1]}$.`
export const groupWalk = (T: FT): Walk => [
  { say: `Find each midpoint first. The first one is halfway between $${T.ends![0][0]}$ and $${T.ends![0][1]}$.` },
  { say: `Multiply each midpoint by its frequency. The first one is $${T.vals[0]} \\times ${T.fs[0]}$.` },
  { say: `Add those up. The total is $${tidy(sum(products(T)))}$.` }, { say: `There are $${totalF(T)}$ ${T.who}. Work out $${tidy(sum(products(T)))} \\div ${totalF(T)}$.` },
]
/** The estimated mean of a grouped table, on their own: columns for the midpoints and for midpoint × frequency are there to use. `mids`: those are filled in already. */
export const ownEstimate = (id: string, say: string, T: FT, o: { wait?: number; mids?: boolean; then?: (S: Scene) => void } = {}): Beat => {
  const k = T.vals.length, m = o.mids ? 0 : k, a = meanOf(T), exact = Number.isInteger(Math.round(a * 1e6) / 1e3)
  return ownTable(id, say, ftable(T, { cols: [midCol(T, () => !!o.mids), timesCol(T, () => false)] }), {
    at: [...(o.mids ? [] : T.vals.map((_, i) => `r${i}:m`)), ...T.vals.map((_, i) => `r${i}:x`)], want: [...(o.mids ? [] : T.vals.map(Number)), ...products(T)],
    why: i => (i < m ? whyMid(T, i) : `Look at this one again. It is $${T.vals[i - m]} \\times ${T.fs[i - m]}$.`),
    lead: "mean", answer: exact ? tidy(a) : Number(a.toFixed(2)), rounds: true, slips: groupSlips(T), other: "Multiply each midpoint by its frequency. Then add, and divide by the total frequency.", walk: o.mids ? groupWalk(T).slice(1) : groupWalk(T), wait: o.wait, then: o.then,
  })
}
/** Tap the group with the most in it, or the one the middle one is in. */
export const tapModal = (id: string, say: string, T: FT, o: { then?: string; wait?: number } = {}): Beat => {
  const { f } = nums(T), m = f.indexOf(Math.max(...f))
  return tapOn(id, say, S => { pic(S); ftable(T, { tap: "row", want: `r${m}` })(S) }, {
    check: (_S, k) => k === `r${m}` || `That group has $${T.fs[Number(k.slice(1))]}$. Another group has more.`, walk: modeWalk(T).slice(0, 1),
    then: S => { ftable(T, { lit: [`r${m}`] })(S); if (o.then) speak(S, o.then) }, wait: o.wait ?? 2600,
  })
}
export const tapMiddle = (id: string, say: string, T: FT, o: { count?: boolean; then?: string; wait?: number } = {}): Beat => {
  const n = totalF(T), at = Math.floor((n + 1) / 2), m = lineOf(T, at), far = soFar(T), cols = o.count === false ? undefined : [countCol(T)]
  return tapOn(id, say, S => { pic(S); ftable(T, { cols, tap: "row", want: `r${m}` })(S) }, {
    check: (_S, k) => { const i = Number(k.slice(1)); return i === m || (i < m ? `The count is only $${far[i]}$ at the end of this group.` : `The count was already $${far[i - 1]}$ before this group.`) }, walk: [{ say: `Count along until you reach the ${nth(at)}.` }],
    then: S => { ftable(T, { cols, lit: [`r${m}`] })(S); if (o.then) speak(S, o.then) }, wait: o.wait ?? 3000,
  })
}

// ── missing frequencies ──────────────────────────────────────────────────

/** Two unknown frequencies: how many there are altogether gives one line, the mean gives the other. */
export const twoGaps = (id: string, say: string, T: FT, all: number, mean: number, want: [number, number]): Beat => {
  const know = T.fs.map(f => (typeof f === "number" ? f : 0)), at = T.fs.flatMap((f, i) => (typeof f === "string" ? [i] : [])), v = T.vals.map(Number)
  const left = all - sum(know), kt = tidy(sum(know.map((f, i) => f * v[i]))), t = tidy(all * mean), rest = tidy(t - kt)
  const [a, b] = at.map(i => v[i]), [P, Q] = at.map(i => String(T.fs[i]))
  return askBoxes(id, say, S => { keys(S); ftable(T)(S) }, {
    n: 2, shape: "split", typed: want.join("\n"), answer: want[0],
    then: S => cells(S, Object.fromEntries(at.map((i, k) => [`r${i}:f`, { tex: String(want[k]), state: "ok" as const }]))),
    form: S => row([atom("pl", P), op("pe", "="), multiBox(S, 0), op("pc", ","), atom("ql", Q), op("qe", "="), multiBox(S, 1)]),
    check: (_S, [p, q]) => {
      if (p === want[0] && q === want[1]) return { v: "right" }
      if (p + q !== left) return { v: "wrong", say: `All the frequencies have to add up to $${all}$. Yours make $${sum(know) + p + q}$.` }
      return { v: "wrong", say: `They add up to $${all}$, but the mean would be $${Number(((kt + a * p + b * q) / all).toFixed(3))}$. It should be $${mean}$.` }
    },
    walk: [
      ...(T.ends ? [{ say: `Use the midpoints. For $${P}$ it is $${a}$, and for $${Q}$ it is $${b}$.` }] : []),
      { say: `The mean is $${mean}$, so the total is $${all} \\times ${mean} = ${t}$.` },
      { say: `The ones we know make $${kt}$, so $${rest}$ is left.` },
      ...(a === 0 ? [{ say: `$0 \\times ${P}$ is $0$. So it all comes from $${b} \\times ${Q}$.` }, { say: `$${Q} = ${rest} \\div ${b}$. Then use the total of $${all}$ to find $${P}$.` }]
        : [{ say: `So $${a}${P} + ${b}${Q} = ${rest}$, and $${P} + ${Q} = ${left}$.` }, { say: `Put $${left} - ${Q}$ in place of $${P}$, and solve for $${Q}$.` }]),
    ],
  })
}
