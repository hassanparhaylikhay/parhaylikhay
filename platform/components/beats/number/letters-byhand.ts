/**
 * Algebra basics, by hand, with algebra tiles. The end of a bar is dragged, so
 * x is seen to be any number, and 3x, x + 3 and x² change with it. An
 * expression shows in tiles while it is typed. Groups of tiles that are alike
 * are put together. Dashed tiles cancel solid ones. What is said follows what
 * the student does.
 */

import { type ELine, type ENode, atom, eqSlow, lines, op, row } from "../equation"
import { type ATile, type Scene, atiles, isCompact, later, resetBeat, say, startInput } from "./scene"
import { type Beat, type Walk, algSame, askBoxes, boxNode, ghost, look, multiBox, room, stack } from "./kit"
import { speak } from "./openboard"
import { type N, bare, factorsOf, isSum, itemsOf, monoN, numTex, parse, value } from "./openmath"

type T = Omit<ATile, "t0"> & { at?: number }
/** These tiles in a second row, so that all of them are bigger. */
export const twoRows = (tiles: T[], below: (t: T) => boolean = t => t.k === "1") => tiles.map(t => (below(t) ? { ...t, row: 1 } : t))
/** The same, only on a phone. */
export const under = (S: Scene, tiles: T[]) => (isCompact(S) ? twoRows(tiles) : tiles)
const X = "\\textcolor{#00abfa}{x}"

// ── a bar whose end is dragged ───────────────────────────────────────────

export interface Pull {
  /** the tiles with an x in them get longer together; `end` is the one with the handle */
  tiles: T[]
  end: string
  /** the room they need when they are longest, in units across and down */
  fit: [number, number]
  from: number
  hi: number
  /** the line under them, with the number x is now */
  line: (x: number, over: boolean) => ENode
  /** the number x has to be (left out: the student tries a few of their own) */
  to?: number
  /** said when it is let go at another number */
  off?: (x: number) => string
  end_: string
  hint: string
}
/** Drag the end of a bar: x is this many now, and whatever is made of x changes with it. */
export function pullBeat(id: string, text: string, o: Pull): Beat {
  let x = o.from, seen = new Set<number>(), touched = 0
  const over = (S: Scene) => S.got.has("pulled")
  const put = (S: Scene) => atiles(S, o.tiles.map(t => (t.k === "1" ? t : { ...t, fill: x })), {
    fit: o.fit, pull: over(S) ? undefined : { id: o.end, lo: 1, hi: o.hi, want: o.to ?? (x > 4 ? 2 : o.hi - 1) },
  })
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      x = o.from
      seen = new Set([x])
      touched = S.time
      put(S)
      S.eqFn = S2 => o.line(x, over(S2))
      S.onPull = (S2, v, done) => {
        x = v
        touched = S2.time
        seen.add(v)
        const P = S2.atiles?.pull
        if (P) P.want = o.to ?? (x > 4 ? 2 : o.hi - 1)
        if (!done) return
        if (o.to === undefined ? seen.size < 4 : v !== o.to) { speak(S2, o.off?.(v) ?? `Now $x$ is $${v}$. Try some more.`); return }
        S2.got.add("pulled")
        S2.flashGood = 1
        S2.touched = "atiles"
        speak(S2, o.end_)
        put(S2)
        // (any number will do: the bar goes back to being x)
        if (o.to === undefined) later(S2, 1.6, S3 => { atiles(S3, o.tiles); eqSlow(S3.eq, 1, 0.1, true) })
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("pulled"),
    advanceAfter: 4400,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("pulled") && S.time - touched >= 14,
      act: S => { touched = S.time; speak(S, o.hint) },
    },
  }
}

/** What three expressions come to for one number, each in its own box. */
export function threeBoxes(id: string, text: string, x: number, rows: { tex: string; v: number; /** what a wrong number means */ slips: { v: number; say: string }[]; else: string }[]): Beat {
  return askBoxes(id, text, S => { resetBeat(S); room(S, true, 4.4, 3, true) }, {
    n: rows.length, shape: "split", typed: rows.map(r => r.v).join("\n"), answer: rows[0].v,
    check: (_S, vals) => {
      const ok = rows.flatMap((r, i) => (vals[i] === r.v ? [i] : [])), k = rows.findIndex((r, i) => vals[i] !== r.v)
      if (k < 0) return { v: "right" }
      return { v: "wrong", say: rows[k].slips.find(s => s.v === vals[k])?.say ?? rows[k].else, ok }
    },
    form: S => lines([
      { l: atom("vx", X), eq: op("ve", "="), r: atom("vn", String(x)) },
      ...rows.map((r, i): ELine => ({ l: atom(`l${i}`, r.tex), eq: op(`e${i}`, "="), r: multiBox(S, i) })),
    ], 2, 0),
    walk: rows.map((r, i) => ({ say: r.else, show: (S: Scene) => { S.eqLit = [`l${i}`] } })),
  })
}

// ── tiles for a list of terms ────────────────────────────────────────────

/** Tiles for terms as they are written (2x, +3, −y, 3x²), a group to a term: x (or the first letter) blue, y (or the second one) pink, a minus dashed. */
export function tilesOf(list: string[], o: { regroup?: boolean; lit?: string; at?: number; fill?: Record<string, number> } = {}): T[] {
  const out: T[] = [], count: Record<string, number> = {}
  const letters = [...new Set(list.map(t => /[a-z]/.exec(t)?.[0]).filter((v): v is string => !!v))]
  list.forEach((t, gi) => {
    const neg = t.startsWith("−"), m = /^(\d*)([a-z]?)(²?)$/.exec(t.replace(/^[+−]/, ""))!
    const pink = m[2] === "y" || (m[2] !== "x" && m[2] !== "" && letters.indexOf(m[2]) === 1)
    const k: ATile["k"] = m[3] ? "x2" : !m[2] ? "1" : pink ? "y" : "x"
    const v = m[2] && m[2] !== "x" && m[2] !== "y" ? m[2] : undefined, n = m[2] ? (m[1] ? Number(m[1]) : 1) : Number(m[1]), kind = `${k}${neg ? "n" : "p"}`
    for (let i = 0; i < n; i++) {
      const c = (count[kind] = (count[kind] ?? 0) + 1)
      out.push({ id: `${kind}${c}`, k, v, neg, g: o.regroup ? k : `g${gi}`, lit: o.lit === k, at: o.at, fill: m[2] ? o.fill?.[m[2]] : undefined })
    }
  })
  return out
}
const texOf = (b: string) => b.replace(/²/g, "^2").replace(/−/g, "-")
/** A line of terms, each with its own sign piece: ids `${p}0`, `${p}s1`, `${p}1` ... in the order given. */
export function termsRow(p: string, list: string[], o: { cols?: Record<number, string>; order?: number[] } = {}): ENode {
  const items: ENode[] = []
  ;(o.order ?? list.map((_, i) => i)).forEach((i, at) => {
    const neg = list[i].startsWith("−")
    if (at > 0 || neg) items.push(op(`${p}s${i}`, neg ? "-" : "+"))
    items.push(atom(`${p}${i}`, texOf(list[i].replace(/^[+−]/, "")), { col: o.cols?.[i] }))
  })
  return row(items)
}
/** Tap every term of one kind in a line of terms (its sign counts as part of it): each gets a box in its colour. */
export function tapTerms(id: string, text: string, board0: (S: Scene) => void, o: { p: string; n: number; right: number[]; col: string; wrong: string }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      S.atomTaps = Array.from({ length: o.n }, (_, i) => [`${o.p}${i}`, `${o.p}s${i}`]).flat()
      S.atomWant = o.right.map(i => `${o.p}${i}`)
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("tapped")) return
        const i = Number(aid.replace(o.p, "").replace("s", ""))
        if (!o.right.includes(i)) { say(S2, o.wrong, "wrong", 4.4); return }
        if (S2.boxes.some(b => b.ids.includes(`${o.p}${i}`))) return
        S2.boxes = [...S2.boxes, { ids: [...(S2.eq.atoms[`${o.p}s${i}`] ? [`${o.p}s${i}`] : []), `${o.p}${i}`], col: o.col, t0: S2.time }]
        S2.atomWant = o.right.filter(r => !S2.boxes.some(b => b.ids.includes(`${o.p}${r}`))).map(r => `${o.p}${r}`)
        S2.note = null
        if (!S2.atomWant.length) { S2.got.add("tapped"); S2.atomTaps = null; S2.flashGood = 1; S2.touched = "eq" }
        else say(S2, "That's one. Are there more?", "calm", 600)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: 2600,
  }
}

// ── an expression that shows in tiles as it is typed ─────────────────────

/** Tiles for what is typed so far, or null when it can't be drawn (it isn't finished, or it would be too many). 3(x + 2) is three rows. */
export function tilesFor(v: string): T[] | null {
  const u = v.replace(/[+−×÷(]+$/, ""), open = u.split("(").length - u.split(")").length, n = u ? parse(u + ")".repeat(Math.max(0, open))) : null
  if (!n) return null
  const out: T[] = [], count: Record<string, number> = {}
  const put = (node: N, r?: number): boolean => itemsOf(node).every((t, g) => {
    const m = t.sg === 0 ? null : monoN(t.n)
    if (!m || !Number.isInteger(m.c)) return false
    const ls = Object.entries(m.e), k: ATile["k"] | null = !ls.length ? "1" : ls.length === 1 && ls[0][0] === "x" && ls[0][1] < 3 ? (ls[0][1] === 2 ? "x2" : "x") : null
    if (!k || Math.abs(m.c) > 12) return false
    const neg = m.c * t.sg < 0, kind = `${k}${neg ? "n" : "p"}`
    for (let i = 0; i < Math.abs(m.c); i++) out.push({ id: `${kind}${(count[kind] = (count[kind] ?? 0) + 1)}`, k, neg, g: `g${g}`, row: r })
    return true
  })
  const fs = factorsOf(bare(n)), sums = fs.filter(isSum), k = sums.length === 1 ? monoN({ ...(bare(n) as N & { k: "mul" }), fs: fs.filter(f => !isSum(f)) } as N) : null
  const rows = k && !Object.keys(k.e).length && Number.isInteger(k.c) && k.c > 1 && k.c < 6 ? k.c : 0
  const ok = rows ? Array.from({ length: rows }, (_, r) => put(sums[0], r)).every(Boolean) : put(n)
  return ok && out.length && out.length < 31 ? out : null
}
/** Write an expression for some words, and see in tiles what is written: a bar for each box of x, a square for each 1. */
export function buildBeat(id: string, text: string, o: {
  /** what it counts, to the left of the = */
  name: string
  target: string
  slips: { v: string; say: string }[]
  /** a number for x to try any other wrong one with */
  at: number
  end: string | ((typed: string) => string)
  walk: Walk
}): Beat {
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4, 3, true)
      const one: T[] = [{ id: "xp1", k: "x", g: "g0" }]
      atiles(S, one)
      let typed = "", drawn = "", t0 = S.time
      startInput(S, {
        kind: "alg", vars: ["x"], answer: 0, typed: o.target,
        check: (_S2, inp) => {
          if (algSame(inp.value, o.target)) return { v: "right" }
          const own = o.slips.find(s => algSame(inp.value, s.v)), n = parse(inp.value), a = n ? value(n, { x: o.at }) : NaN, b = value(parse(o.target)!, { x: o.at })
          return { v: "wrong", say: own?.say ?? (Number.isFinite(a) && a !== b ? `With $${o.at}$ in a box there are $${numTex(b)}$. Yours makes $${numTex(a)}$.` : "Read the words again, one part at a time.") }
        },
        onRight: S2 => speak(S2, typeof o.end === "string" ? o.end : o.end(S2.input?.value ?? "")),
      })
      S.eqFn = S2 => {
        const now = S2.input?.value ?? ""
        if (now !== typed) { typed = now; t0 = S2.time }
        // (a moment after the last key, so that the tiles don't come and go with each one)
        else if (drawn !== typed && S2.time - t0 > 0.35) { drawn = typed; const L = typed ? tilesFor(typed) : one; if (L) atiles(S2, L.some(t => t.row) ? L : under(S2, L)) }
        return row([atom("ql", `\\text{${o.name}}`), op("qe", "="), boxNode(S2)])
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 4200,
    walk: o.walk,
  }
}

// ── groups that go together ──────────────────────────────────────────────

/**
 * Put like terms together: tap a group of tiles, then one that goes with it.
 * They slide together, and so do the terms in the line. Two groups that are
 * not alike stay where they are, and why is said.
 */
export function joinBeat(id: string, text: string, o: {
  /** the terms, as they are written: 2x, +3, +x, +2 */
  terms: string[]
  /** said when two groups go together, by the kind of tile */
  joined: Record<string, string>
  /** two that are not alike */
  apart: string
  /** the simplified line, and what is said with it */
  sum: string
  end: string
}): Beat {
  const kindOf = (i: number): ATile["k"] => (/²/.test(o.terms[i]) ? "x2" : /x/.test(o.terms[i]) ? "x" : "1")
  const size = (i: number) => { const m = /\d+/.exec(o.terms[i]); return m ? Number(m[0]) : 1 }
  let order: number[] = [], group: number[] = [], held: number | null = null, touched = 0
  /** two terms that are alike and still apart */
  const pair = (): [number, number] | null => { for (const i of order) { const j = order.find(q => q !== i && kindOf(q) === kindOf(i) && group[q] !== group[i]); if (j !== undefined) return [i, j] } return null }
  const draw = (S: Scene, lit: number[] = held === null ? [] : [held]) => {
    const A = atiles(S, order.flatMap(i => Array.from({ length: size(i) }, (_, j): T => ({ id: `t${i}-${j}`, k: kindOf(i), g: `g${group[i]}`, lit: lit.some(q => group[q] === group[i]), row: !isCompact(S) ? 0 : new Set(group).size < order.length ? Number(kindOf(i) === "1") : Number(order.indexOf(i) * 2 >= order.length) }))))
    const p = pair()
    A.tap = !!p
    A.want = !p ? [] : held === null ? [`t${p[0]}-0`] : [`t${p[1]}-0`]
  }
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      order = o.terms.map((_, i) => i)
      group = o.terms.map((_, i) => i)
      held = null
      touched = S.time
      draw(S)
      S.eqFn = S2 => stack("jw", termsRow("t", o.terms, { order }), S2.got.has("joined") ? row([op("je", "="), atom("jr", texOf(o.sum))]) : ghost(`= ${texOf(o.sum)}`, "jg"))
      S.onTileTap = (S2, tid) => {
        const i = Number(/^t(\d+)-/.exec(tid)?.[1])
        if (S2.got.has("joined") || Number.isNaN(i)) return
        touched = S2.time
        if (held === null) { held = i; draw(S2); speak(S2, "Now tap a group that goes with it."); return }
        if (group[held] === group[i]) { held = null; draw(S2); return }
        if (kindOf(held) !== kindOf(i)) { held = null; draw(S2); speak(S2, o.apart); return }
        // the later one comes over to the earlier one
        const [a, b] = order.indexOf(held) < order.indexOf(i) ? [held, i] : [i, held], from = group[b]
        const moved = order.filter(q => group[q] === from), rest = order.filter(q => group[q] !== from), last = Math.max(...rest.map((q, at) => (group[q] === group[a] ? at : -1)))
        order = [...rest.slice(0, last + 1), ...moved, ...rest.slice(last + 1)]
        for (const q of moved) group[q] = group[a]
        held = null
        draw(S2)
        eqSlow(S2.eq, 1.4, 0.1, true)
        if (pair()) { speak(S2, o.joined[kindOf(i)]); return }
        speak(S2, o.joined[kindOf(i)])
        S2.got.add("last")
        later(S2, 2.6, S3 => { S3.got.add("joined"); S3.flashGood = 1; S3.touched = "eq"; speak(S3, o.end); eqSlow(S3.eq, 0.9, 0.1, true) })
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("joined"),
    advanceAfter: 4400,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("last") && S.time - touched >= 14,
      act: S => { const p = pair(); touched = S.time; held = null; if (p) { draw(S, p); speak(S, "These two are alike. Tap one, then the other.") } },
    },
  }
}

/**
 * Take one kind of bar from another of the same letter: solid bars on top,
 * dashed ones under them. A tap brings a dashed bar and the solid one over it
 * together, and both go. What is left is the answer.
 */
export function cancelBeat(id: string, text: string, o: {
  /** how many solid bars and how many dashed ones, and their letter */
  p: number; n: number; v?: string
  /** said after the first pair */
  first: string
  /** the answer, and what is said with it */
  sum: string
  end: string
}): Beat {
  const v = o.v ?? "x", name = v === "x" ? undefined : v, pairs = Math.min(o.p, o.n)
  let gone = new Set<number>(), touched = 0
  const all = (): T[] => [
    ...Array.from({ length: o.p }, (_, i): T => ({ id: `p${i}`, k: "x", v: name, g: "p", row: 0 })),
    ...Array.from({ length: o.n }, (_, i): T => ({ id: `n${i}`, k: "x", v: name, neg: true, g: "n", row: 1 })),
  ]
  const wide = Math.max(o.p, o.n) * 3.92 - 0.32
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      gone = new Set()
      touched = S.time
      const A = atiles(S, all(), { fit: [wide, 2.9] })
      A.tap = true
      A.want = ["n0"]
      const start = `${o.p}${v} - ${o.n}${v}`, sum = texOf(o.sum)
      S.eqFn = S2 => row([atom("cl", start), S2.got.has("cancelled") ? op("ce", "=") : op("ce", "\\phantom{=}"), S2.got.has("cancelled") ? atom("cr", sum) : ghost(sum, "cg")])
      S.onTileTap = (S2, tid) => {
        const i = Number(tid.slice(1)), B = S2.atiles
        if (S2.got.has("last") || !B || gone.has(i)) return
        touched = S2.time
        if (i >= pairs) { speak(S2, tid[0] === "n" ? `There's no solid $${v}$ over that one to cancel.` : `There's no dashed $${v}$ under that one.`); return }
        gone.add(i)
        for (const t of B.tiles) { if (t.id === `p${i}`) t.meet = { at: `n${i}`, t0: S2.time }; if (t.id === `n${i}`) t.meet = { at: `p${i}`, t0: S2.time } }
        B.want = Array.from({ length: pairs }, (_, j) => j).filter(j => !gone.has(j)).map(j => `n${j}`)
        if (gone.size < pairs) { speak(S2, gone.size === 1 ? o.first : "Now tap the next one."); return }
        B.tap = false
        S2.got.add("last")
        // what is left closes up in the middle
        later(S2, 1.4, S3 => atiles(S3, all().filter(t => Number(t.id.slice(1)) >= pairs).map(t => ({ ...t, row: 0 }))))
        later(S2, 2.4, S3 => { S3.got.add("cancelled"); S3.flashGood = 1; S3.touched = "eq"; speak(S3, o.end); eqSlow(S3.eq, 0.9, 0.1, true) })
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("cancelled"),
    advanceAfter: 4400,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("last") && S.time - touched >= 14,
      act: S => { touched = S.time; const j = Array.from({ length: pairs }, (_, q) => q).find(q => !gone.has(q)); for (const t of S.atiles?.tiles ?? []) t.lit = t.id === `n${j}` || t.id === `p${j}`; speak(S, "One solid and one dashed make $0$. Tap this pair.") },
    },
  }
}
