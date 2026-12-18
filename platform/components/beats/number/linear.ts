/**
 * Linear equations and inequalities as terms, and the beats that solve one
 * line by line (shared by Solving linear equations and Inequalities).
 *
 * A line is two sides of terms (a number, or a number of x) joined by =, <,
 * >, ≤ or ≥. Moving a term across flips its sign; a number multiplying x
 * moves across as a divide (an inequality divided by a negative number turns
 * its sign round); sums are typed on the next line down.
 */

import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, resetBeat } from "./scene"
import { type Beat, type Walk, room, ask, askAlg, stack, crossBeat } from "./kit"
import { likeMistakes } from "./poly"

const keys = (S: Scene, eq = 3) => { resetBeat(S); room(S, true, eq, 3, true) }

// ── an equation as terms ─────────────────────────────────────────────────

export interface LT { id: string; c: number; x: boolean }
export interface LEq { L: LT[]; R: LT[]; div?: { side: "L" | "R"; c: number; id: string }; v: string; rel: Rel }
/** The sign between the sides: =, or an inequality. */
export type Rel = "=" | "<" | ">" | "≤" | "≥"
export const relTex = (r: Rel) => (r === "≤" ? "\\le" : r === "≥" ? "\\ge" : r)
/** The sign turned round, as when both sides are divided by a negative number. */
export const flipRel = (r: Rel): Rel => (r === "<" ? ">" : r === ">" ? "<" : r === "≤" ? "≥" : r === "≥" ? "≤" : r)
/** "3x+4=10" as terms with ids a, b, c... in the order written. */
export function parseEq(src: string, v = "x"): LEq {
  let n = 0
  const side = (u: string): LT[] => (u.match(/[+−]?[^+−]+/g) ?? []).map(t => {
    const neg = t.startsWith("−")
    const body = t.replace(/^[+−]/, "")
    const x = body.endsWith(v)
    const num = x ? body.slice(0, -1) : body
    return { id: "abcdefghijkl"[n++], c: (neg ? -1 : 1) * (num === "" ? 1 : Number(num)), x }
  })
  const rel = (["≤", "≥", "<", ">", "="] as Rel[]).find(r => src.includes(r))!
  const [l, r] = src.split(rel)
  return { L: side(l), R: side(r), v, rel }
}
export const fmt = (c: number) => String(Number(c.toFixed(6)))
/** One side's pieces: ids `${p}${id}s` (sign), `${p}${id}c` (number), `${p}${id}x` (the letter). */
export function sideNodes(ts: LT[], v: string, p: string): ENode[] {
  const out: ENode[] = []
  ts.forEach((t, i) => {
    // a leading minus touches its term (−2x), a sign between terms has room either side
    const lead = i === 0 && t.c < 0
    if (i > 0 || t.c < 0) out.push(op(`${p}${t.id}s`, t.c < 0 ? "-" : "+"))
    if (t.x) { if (Math.abs(t.c) !== 1) out.push(atom(`${p}${t.id}c`, fmt(Math.abs(t.c)), { glue: lead })); out.push(atom(`${p}${t.id}x`, v, { col: "#00abfa", glue: Math.abs(t.c) !== 1 || lead })) }
    else out.push(atom(`${p}${t.id}c`, fmt(Math.abs(t.c)), { glue: lead }))
  })
  if (!out.length) out.push(atom(`${p}z`, "0"))
  return out
}
/** The whole line (a side divided by a number shows as a fraction, the number sliding under it). */
export function lineNode(q: LEq, p: string, o: { boxSide?: "L" | "R"; box?: ENode } = {}): ENode {
  const half = (sd: "L" | "R"): ENode[] => {
    if (o.boxSide === sd && o.box) return [o.box]
    const nodes = sideNodes(q[sd], q.v, p)
    if (q.div && q.div.side === sd) return [frac(`${p}fr`, row(nodes), atom(`${p}${q.div.id}c`, fmt(q.div.c)))]
    return nodes
  }
  return row([...half("L"), op(`${p}eq`, relTex(q.rel)), ...half("R")])
}
/** A term moved across: its sign flips. */
export function moved(q: LEq, id: string): LEq {
  const from: "L" | "R" = q.L.some(t => t.id === id) ? "L" : "R"
  const to = from === "L" ? "R" : "L"
  const t = q[from].find(x => x.id === id)!
  return { ...q, [from]: q[from].filter(x => x.id !== id), [to]: [...q[to], { ...t, c: -t.c }] }
}
/** Terms on a side put together into one (its new id). */
export function combined(q: LEq, sd: "L" | "R", nid: string): LEq {
  const ts = q[sd]
  const xs = ts.filter(t => t.x), ns = ts.filter(t => !t.x)
  const out: LT[] = []
  if (xs.length) out.push({ id: nid + "x", c: xs.reduce((a, t) => a + t.c, 0), x: true })
  if (ns.length) out.push({ id: nid, c: ns.reduce((a, t) => a + t.c, 0), x: false })
  return { ...q, [sd]: out.filter(t => t.c !== 0) }
}
/** The x term's number moved across as a divide: the x stands alone. */
export function divided(q: LEq): LEq {
  const sd: "L" | "R" = q.L.some(t => t.x) ? "L" : "R"
  const t = q[sd].find(x => x.x)!
  // dividing an inequality by a negative number turns its sign round
  return { ...q, [sd]: [{ ...t, c: 1 }], div: { side: sd === "L" ? "R" : "L", c: t.c, id: t.id }, rel: t.c < 0 ? flipRel(q.rel) : q.rel }
}
/** A side as it is written: 12 - 5, 8x + 2x. */
export const sideTex = (ts: LT[], v: string) => ts.map((t, i) => `${t.c < 0 ? "-" : i ? "+" : ""}${t.x ? (Math.abs(t.c) === 1 ? "" : fmt(Math.abs(t.c))) + v : fmt(Math.abs(t.c))}`).join(" ")
/** The ids of a side's pieces (to light them). */
export const idsOf = (nodes: ENode[]): string[] => nodes.flatMap(n => (n.k === "a" ? [n.id] : []))
export const value = (q: LEq) => { const d = q.div!; const ts = q[d.side]; return ts.reduce((a, t) => a + t.c, 0) / d.c }

export type Step =
  | { k: "cross"; id: string; text: string; options: string[]; answer: number; notes?: Record<number, string> }
  | { k: "sum"; side: "L" | "R"; text: string; slips?: { v: string; say: string }[]; say2?: string }
  | { k: "div"; text: string; options: string[]; answer: number; notes?: Record<number, string> }
  | { k: "final"; text: string; slips?: { v: string; say: string }[]; say2?: string; dp?: number }
/**
 * The beats of solving one equation line by line: moves across glide in
 * place (the line keeps its pieces), each sum is typed on the next line
 * down, and the line before stays above the one being worked.
 */
export function solve(pre: string, start: LEq, steps: Step[], o: { first?: (S: Scene) => void; card?: boolean; pic?: (S: Scene, step: number, done: boolean) => void } = {}): Beat[] {
  const beats: Beat[] = []
  let q = start, n = 0
  let prev: { q: LEq; n: number } | null = null
  const two = (top: { q: LEq; n: number } | null, cur: ENode) => (top ? stack(`w${pre}`, lineNode(top.q, `${pre}${top.n}`), cur) : cur)
  steps.forEach((st, i) => {
    const id = `${pre}-${i}`
    const cur = q, cn = n, pv = prev
    if (st.k === "cross" || st.k === "div") {
      const next = st.k === "cross" ? moved(cur, st.id) : divided(cur)
      const tid = st.k === "cross" ? st.id : (cur.L.find(t => t.x) ?? cur.R.find(t => t.x))!.id
      const t = [...cur.L, ...cur.R].find(x => x.id === tid)!
      const p = `${pre}${cn}`
      const ids = st.k === "div" ? [`${p}${tid}c`, ...(t.c < 0 ? [`${p}${tid}s`] : [])] : [`${p}${tid}c`, ...(t.x ? [`${p}${tid}x`] : []), ...(cur.L.indexOf(t) > 0 || cur.R.indexOf(t) > 0 || t.c < 0 ? [`${p}${tid}s`] : [])]
      const label = st.k === "div" ? fmt(t.c) : `${t.c < 0 ? "-" : "+"}${fmt(Math.abs(t.c))}${t.x ? cur.v : ""}`
      beats.push(crossBeat(id, st.text, S => { keys(S); o.first?.(S); o.pic?.(S, i, false); S.eqFn = () => two(pv, lineNode(cur, p)) }, {
        ids, label, options: st.options, answer: st.answer, notes: st.notes, eqId: `${p}eq`,
        then: S => { S.eqFn = () => two(pv, lineNode(next, p)); o.pic?.(S, i, true) },
      }))
      q = next
    } else if (st.k === "sum") {
      const next = combined(cur, st.side, `n${i}`)
      const res = next[st.side]
      const hasX = res.some(t => t.x)
      const target = res.map((t, j) => `${t.c < 0 ? "−" : j ? "+" : ""}${t.x ? (Math.abs(t.c) === 1 ? "" : fmt(Math.abs(t.c))) + cur.v : fmt(Math.abs(t.c))}`).join("") || "0"
      const p = `${pre}${cn}`, p2 = `${pre}${cn + 1}`
      const form = (S: Scene, box: ENode) => stack(`w${pre}`, lineNode(cur, p), lineNode(next, p2, { boxSide: st.side, box }))
      const board = (S: Scene) => { keys(S); o.first?.(S); o.pic?.(S, i, false) }
      const lit = idsOf(sideNodes(cur[st.side], cur.v, p))
      const walk: Walk = [
        { say: `It is $${sideTex(cur[st.side], cur.v)}$.`, show: S => { S.eqLit = lit } },
        { say: st.say2 ?? (hasX ? "Add their numbers. Then type it." : "Type what that makes."), show: S => { S.eqLit = [`${p2}eq`] } },
      ]
      // the usual slips, worked out for this line: a sign lost (moving across, or a minus read as a plus), all the signs dropped
      const cs = cur[st.side].map(t => t.c)
      const total = res.reduce((a, t) => a + t.c, 0)
      const termStr = (t: LT) => `${t.c < 0 ? "−" : ""}${t.x && Math.abs(t.c) === 1 ? "" : fmt(Math.abs(t.c))}${t.x ? cur.v : ""}`
      const auto = [
        ...cs.map(c => ({ v: fmt(total - 2 * c), say: `It is $${sideTex(cur[st.side], cur.v)}$. The $${fmt(Math.abs(c))}$ ${c < 0 ? "is taken away" : "is added"}.` })),
        { v: fmt(cs.reduce((a, c) => a + Math.abs(c), 0)), say: "Watch the signs. A minus takes away." },
      ].filter(m => Math.abs(Number(m.v) - total) > 1e-9)
      beats.push(hasX
        ? askAlg(id, st.text, board, { target, vars: [cur.v], form: "simplified", form2: form, slips: st.slips, walk, mistakes: likeMistakes(cur[st.side].map(termStr)) })
        : ask(id, st.text, board, { calc: true, neg: true, dec: true, answer: total, typed: target, form, slips: [...(st.slips ?? []), ...auto], walk }))
      prev = { q: cur, n: cn }
      q = next; n = cn + 1
    } else {
      const ans = value(cur)
      const p = `${pre}${cn}`
      const d = cur.div!
      const top = cur[d.side].reduce((a, t) => a + t.c, 0)
      const walk: Walk = [
        { say: `It is $${fmt(top)}$ divided by $${fmt(d.c)}$.`, show: S => { S.eqLit = [...idsOf(sideNodes(cur[d.side], cur.v, p)), `${p}${d.id}c`] } },
        { say: st.say2 ?? "Type what that makes.", show: S => { S.eqLit = [`${pre}fx`] } },
      ]
      // the usual slips: divided the wrong way up, the sign wrong, taken away or multiplied instead of divided
      const auto = [
        ...(top !== 0 ? [{ v: fmt(d.c / top), say: `It is $${fmt(top)}$ divided by $${fmt(d.c)}$, not the other way round.` }] : []),
        { v: fmt(-ans), say: d.c < 0 ? "Dividing by a negative number changes the sign." : top < 0 ? "A negative divided by a positive is negative." : "Check the sign." },
        { v: fmt(top - d.c), say: `The $${fmt(d.c)}$ multiplies $${cur.v}$, so divide by it.` },
        { v: fmt(top * d.c), say: "Divide, don't multiply." },
      ].filter(m => Math.abs(Number(m.v) - ans) > 1e-9)
      beats.push(ask(id, st.text, S => { keys(S); o.first?.(S); o.pic?.(S, i, false) }, {
        calc: true, neg: true, dec: true, answer: ans, dp: st.dp ?? 3, typed: Number.isInteger(ans * 10) ? fmt(ans).replace("-", "−") : `${fmt(cur[cur.div!.side].reduce((a, t) => a + t.c, 0)).replace("-", "−")}÷${fmt(cur.div!.c)}`,
        accept: v => Math.abs(v - ans) < 0.0051,
        form: (_S, box) => stack(`w${pre}`, lineNode(cur, p), row([atom(`${pre}fx`, cur.v), op("fe", relTex(cur.rel)), box])),
        slips: [...(st.slips ?? []), ...auto], walk,
      }))
    }
  })
  return beats
}
