/**
 * HCF and LCM (1.1, lesson 3 of 3), on the number board.
 *
 * The factors of 12 and 18 are listed; the student rings the ones they
 * share, and the biggest is the HCF (then 8 and 20). Hops of 4 and 6 land
 * together at 12, 24, 36: the smallest is the LCM (then 3 and 5, and the
 * buses of w23_11 Q14(b), listed and turned into a time). For big numbers
 * the primes go into two circles; the student drags each pair they share
 * into the middle: the middle multiplied is the HCF, everything multiplied
 * the LCM (12 and 18 again, then s21_11 Q6(b), s10_12 Q9(b), s20_12 Q13(b)).
 * Numbers given with powers line up in a table: the smaller power of each
 * prime for the HCF, the bigger for the LCM (w22_12 Q10(b), w19_11 Q14(a)(b),
 * w24_12 Q14).
 *
 * Colours: the first number blue, the second pink, the third orange, what
 * they share yellow, results white, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, eqSlow, type ENode } from "../equation"
import { type Scene, type VRegion, type VItem, BLUE, PINK, ORANGE, CHALK, YELLOW, GREEN, QUIET, resetBeat, lists, hops, venn, ptable, trees, treeRoot, later, say, over, primesOf, powTex } from "./scene"
import { type Beat, type Walk, look, watch, room, ask, askBoxes, askProduct, askValue, stack, lit, inQuestion, qIntro, ghost, withSay } from "./kit"

// ── lists ────────────────────────────────────────────────────────────────

const factorsOf = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter(d => n % d === 0)
/** The factors of a and b, one row each (blue, pink). */
function factorLists(S: Scene, a: number, b: number, o: { tap?: boolean; keys?: boolean } = {}) {
  resetBeat(S)
  room(S, !!o.keys, 2.4)
  return lists(S, [
    { id: "a", label: String(a), col: BLUE, nums: factorsOf(a) },
    { id: "b", label: String(b), col: PINK, nums: factorsOf(b) },
  ], { tap: o.tap })
}
/** Ring n in both rows (scene time t). */
const ringBoth = (S: Scene, n: number, t = S.time) => { if (S.lists) { S.lists.ring[`a:${n}`] = t; S.lists.ring[`b:${n}`] = t } }

/** Tap every number in both lists: each is ringed in both. */
function tapShared(id: string, text: string, a: number, b: number): Beat {
  const shared = factorsOf(a).filter(n => b % n === 0)
  return {
    id, say: text,
    enter: S => {
      factorLists(S, a, b, { tap: true })
      const got = new Set<number>()
      S.onListTap = (S2, row0, n) => {
        if (got.has(n) || S2.got.has("done")) return
        const other = row0 === "a" ? b : a
        if (other % n) { say(S2, `$${n}$ is a factor of $${row0 === "a" ? a : b}$, but not of $${other}$.`, "wrong", 3.6); return }
        got.add(n)
        ringBoth(S2, n)
        S2.note = null
        if (got.size === shared.length) { S2.got.add("done"); S2.flashGood = 1; S2.touched = "lists" }
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: 2400,
  }
}

// ── hops ─────────────────────────────────────────────────────────────────

/** Two lines hopping in a and b up to top; `upTo` hops drawn so far on each (fraction of the way). */
function twoHops(S: Scene, a: number, b: number, top: number, o: { drawn?: number; every?: number } = {}) {
  resetBeat(S)
  room(S, false, 2.4)
  const H = hops(S, [
    // each line writes its own multiples, so neither is crowded
    { id: "a", a: 0, b: top, every: o.every ?? a, col: BLUE, hop: a, n: (top / a) * (o.drawn ?? 1) },
    { id: "b", a: 0, b: top, every: o.every ?? b, col: PINK, hop: b, n: (top / b) * (o.drawn ?? 1) },
  ])
  for (const l of H.lines) l.nD = l.n
  return H
}

// ── the Venn diagram ─────────────────────────────────────────────────────

/** The primes of a (blue circle) and b (pink circle), with `inMiddle` primes already shared. */
function vennBoard(S: Scene, a: number, b: number, o: { shared?: boolean; keys?: boolean } = {}) {
  resetBeat(S)
  room(S, o.keys ?? true, 2.4)
  // once the student has dragged the shared primes in, the diagram stays as they made it (nothing is reordered)
  const made = o.shared ? (S.saved[`venn:${a}:${b}`] as VItem[] | undefined) : undefined
  if (made) return venn(S, String(a), String(b), made.map(it => ({ ...it, pulse: false })))
  const pa = primesOf(a), pb = primesOf(b)
  if (!o.shared) return venn(S, String(a), String(b), [...pa.map((p, i) => ({ id: `a${i}`, tex: String(p), at: "A" as VRegion })), ...pb.map((p, i) => ({ id: `b${i}`, tex: String(p), at: "B" as VRegion }))])
  // shared: each pair is one prime in the middle
  const left = [...pb]
  const mid: number[] = [], onlyA: number[] = []
  for (const p of pa) { const j = left.indexOf(p); if (j >= 0) { mid.push(p); left.splice(j, 1) } else onlyA.push(p) }
  return venn(S, String(a), String(b), [
    ...onlyA.map((p, i) => ({ id: `a${i}`, tex: String(p), at: "A" as VRegion })),
    ...mid.map((p, i) => ({ id: `m${i}`, tex: String(p), at: "M" as VRegion })),
    ...left.map((p, i) => ({ id: `b${i}`, tex: String(p), at: "B" as VRegion })),
  ])
}
const sharedOf = (a: number, b: number) => { const left = primesOf(b); const out: number[] = []; for (const p of primesOf(a)) { const j = left.indexOf(p); if (j >= 0) { out.push(p); left.splice(j, 1) } } return out }
const hcfOf = (a: number, b: number) => sharedOf(a, b).reduce((x, y) => x * y, 1)
const lcmOf = (a: number, b: number) => (a * b) / hcfOf(a, b)

/** Empty circles for a and b, then their primes come in one at a time (blue first). Returns when the last lands. */
function vennFillIn(S: Scene, a: number, b: number, from = 0.9, per = 0.75) {
  const V = vennBoard(S, a, b)
  const all = V.items
  V.items = []
  all.forEach((it, i) => later(S, from + i * per, S2 => { if (S2.venn) S2.venn.items = [...S2.venn.items, it] }))
  return from + all.length * per
}
/** A watch beat: the primes go into the circles one at a time, under the working that lists them. */
function vennFill(id: string, text: string, a: number, b: number, o: { eq?: (S: Scene) => ENode | null } = {}): Beat {
  return {
    id, say: text,
    enter: S => {
      vennFillIn(S, a, b)
      if (o.eq) S.eqFn = o.eq
      look(S, o.eq ? ["eq"] : [])
    },
    cta: "", ctaAfter: 0.9 + (primesOf(a).length + primesOf(b).length) * 0.75 + 2.6,
  }
}
/** The working for two numbers' primes, the second line written after the first. */
function primesWork(id: string, text: string, a: number, b: number, o: { after?: number } = {}): Beat {
  return {
    id, say: text,
    enter: S => {
      const V = vennBoard(S, a, b)
      V.items = []
      S.vals.k = 1
      // the second line is written under a first line that keeps still
      S.eqFn = S2 => stack("w", primeLine("pa", a, BLUE), S2.vals.k >= 2 ? primeLine("pb", b, PINK) : ghost(`${b} = ${primesOf(b).join(" \\times ")}`))
      look(S, ["eq"])
      later(S, o.after ?? 2.6, S2 => { S2.vals.k = 2; eqSlow(S2.eq, 1.6, 0.5) })
    },
    cta: "", ctaAfter: (o.after ?? 2.6) + 3.6,
  }
}

/** Drag each pair they share into the middle: the one dragged goes in, its partner joins it there, then glides into it and fades. */
function vennDrag(id: string, text: string, a: number, b: number, o: { keys?: boolean } = {}): Beat {
  const need = sharedOf(a, b).length
  return {
    id, say: text,
    enter: S => {
      const V = vennBoard(S, a, b, { keys: o.keys })
      V.drag = true
      for (const it of V.items) it.pulse = true
      S.vals.pairs = 0
      S.onVennDrop = (S2, iid, to) => {
        const it = V.items.find(x => x.id === iid)
        if (!it || it.at === "M" || !V.drag) return
        if (to !== "M") { if (to) say(S2, "Drag it into the middle, where the circles overlap.", "calm", 3); return }
        const otherSide = it.at === "A" ? "B" : "A"
        const partner = V.items.find(x => x.at === otherSide && x.tex === it.tex && x.gone === undefined)
        if (!partner) {
          const other = otherSide === "B" ? b : a
          const had = primesOf(other).includes(Number(it.tex))
          say(S2, `$${other}$ has no ${had ? "other " : ""}$${it.tex}$ to pair it with.`, "wrong", 3.6)
          return
        }
        // the pair sits side by side in the middle first, then it becomes one
        it.at = "M"
        it.pulse = false
        partner.at = "M"
        partner.pulse = false
        say(S2, `Both numbers have a $${it.tex}$. They share it, so one $${it.tex}$ goes in the middle.`, "calm", 3.4)
        later(S2, 1.5, S3 => { partner.into = it.id; partner.gone = S3.time + 1.2 })
        S2.vals.pairs = (S2.vals.pairs ?? 0) + 1
        if (S2.vals.pairs >= need) {
          V.drag = false
          for (const x of V.items) x.pulse = false
          later(S2, 3.6, S3 => {
            S3.got.add("done"); S3.flashGood = 1; S3.touched = "venn"
            // keep the diagram as the student made it, for the next steps
            if (S3.venn) S3.saved[`venn:${a}:${b}`] = S3.venn.items.filter(x => x.gone === undefined).map(x => ({ id: x.id, tex: x.tex, at: x.at }))
          })
        }
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: 2400,
  }
}

/** The factor trees of 12 and 18, every prime ringed. */
function bigTrees(S: Scene) {
  resetBeat(S)
  room(S, true, 4.6)
  trees(S)
  treeRoot(S, "a", 12, [["a", 3, 4], ["ar", 2, 2]], "all")
  treeRoot(S, "b", 18, [["b", 2, 9], ["br", 3, 3]], "all")
  S.trees!.nodes.a.col = BLUE
  S.trees!.nodes.b.col = PINK
}
/** 12 and 18 as their primes, each prime its own piece (so the shared ones can light up). */
function primeRow(id: string, n: number, col: string, litIds: string[]): ENode {
  const ps = primesOf(n)
  const items: ENode[] = [atom(`${id}n`, String(n), { col }), op(`${id}e`, "=")]
  ps.forEach((q, i) => { if (i) items.push(op(`${id}x${i}`, "\\times")); items.push(atom(`${id}${i}`, String(q), { pulse: litIds.includes(`${id}${i}`), col: litIds.includes(`${id}${i}`) ? YELLOW : undefined })) })
  return row(items)
}
const twoPrimeRows = (litIds: string[]) => stack("w", primeRow("pa", 12, BLUE, litIds), primeRow("pb", 18, PINK, litIds))

/** The primes of a number written out, blue or pink, for the working. */
const primeLine = (id: string, n: number, col: string): ENode => row([atom(`${id}n`, String(n), { col }), op(`${id}e`, "="), atom(`${id}p`, primesOf(n).join(" \\times "))])

/** Multiply the middle (the HCF) or everything (the LCM): the walk lights the part, then names the multiplication. */
function vennAsk(id: string, text: string, a: number, b: number, which: "HCF" | "LCM", slips: { v: string; say: string }[] = []): Beat {
  const ans = which === "HCF" ? hcfOf(a, b) : lcmOf(a, b)
  const walk: Walk = which === "HCF"
    ? [
        { say: "The middle holds the primes both numbers share.", show: S => { if (S.venn) S.venn.lit = ["M"] } },
        { say: "Multiply the primes in the middle.", tex: `\\text{HCF} = ${sharedOf(a, b).join(" \\times ")}`, show: lit("ql") },
      ]
    : [
        { say: "Every prime in both circles counts once.", show: S => { if (S.venn) S.venn.lit = ["A", "M", "B"] } },
        { say: "Multiply them all, one at a time.", tex: `\\text{LCM} = ${vennAll(a, b).join(" \\times ")}`, show: lit("ql") },
      ]
  // the answer may be typed as the primes multiplied (2 × 2 × 7) or as the number they make
  return askValue(id, text, S => { const V = vennBoard(S, a, b, { shared: true }); V.lit = which === "HCF" ? ["M"] : [] }, {
    answer: ans, lead: `\\text{${which}}`, typed: String(ans), walk, slips,
    then: S => { if (S.venn) S.venn.lit = [] },
  })
}
const vennAll = (a: number, b: number) => { const left = primesOf(b); const out = primesOf(a); for (const p of out) { const j = left.indexOf(p); if (j >= 0) left.splice(j, 1) } return [...out, ...left].sort((x, y) => x - y) }

// ── 1. Common factors ────────────────────────────────────────────────────

const FACTORS: Beat[] = [
  watch("lists", "Here are the factors of $12$ and of $18$.", S => {
    const Ls = factorLists(S, 12, 18)
    for (const r of Ls.rows) r.shown = 0
    over(S, 5, (_S2, e) => { for (const r of Ls.rows) r.shown = Math.round(e * r.nums.length) }, 0.8)
    look(S)
  }, 7.6),
  tapShared("tap-common", "Tap the factors that are in both lists.", 12, 18),
  watch("biggest", "$6$ is the biggest factor they share.", S => {
    const Ls = factorLists(S, 12, 18)
    for (const n of [1, 2, 3, 6]) ringBoth(S, n, -99)
    Ls.pulse = ["a:6", "b:6"]
    look(S)
  }, 3.4),
  watch("hcf-name", "It is their *highest common factor*, the HCF.", S => {
    factorLists(S, 12, 18)
    for (const n of [1, 2, 3, 6]) ringBoth(S, n, -99)
    S.eqFn = () => row([atom("h", "\\text{HCF}"), op("e", "="), atom("v", "6")])
    look(S, ["eq"])
  }, 3.4),
  tapShared("tap-8-20", "Now tap the factors that $8$ and $20$ share.", 8, 20),
  ask("hcf-8-20", "What is the HCF of $8$ and $20$?", S => { factorLists(S, 8, 20, { keys: true }); for (const n of [1, 2, 4]) ringBoth(S, n, -99) }, {
    answer: 4, lead: "\\text{HCF}",
    slips: [{ v: "2", say: "$2$ is shared, but there is a bigger one." }, { v: "40", say: "That is a multiple of both. We want the biggest factor they share." }],
    walk: [
      { say: "The ringed numbers are in both lists.", show: S => { if (S.lists) S.lists.pulse = ["a:1", "a:2", "a:4"] } },
      { say: "Which ringed number is the biggest?", show: S => { if (S.lists) S.lists.pulse = [] } },
    ],
  }),
]

// ── 2. Common multiples ──────────────────────────────────────────────────

const Q_BUS = "Bus A leaves the bus station every $36$ minutes. Bus B leaves the bus station every $48$ minutes. The two buses both leave the bus station at $09\\,30$. Find the next time when the two buses leave the bus station together."

const MULTIPLES: Beat[] = [
  {
    id: "hops46",
    say: "Let's hop in $4$s and in $6$s at the same time.",
    enter: S => {
      const H = twoHops(S, 4, 6, 36, { drawn: 0 })
      over(S, 6, (_S2, e) => { H.lines[0].n = 9 * e; H.lines[0].nD = H.lines[0].n; H.lines[1].n = 6 * e; H.lines[1].nD = H.lines[1].n }, 0.6)
      look(S)
    },
    cta: "", ctaAfter: 7,
  },
  {
    id: "land",
    say: "They land together at $12$, $24$ and $36$.",
    enter: S => {
      const H = twoHops(S, 4, 6, 36)
      ;[12, 24, 36].forEach((v, i) => later(S, 1.0 + i * 1.6, S2 => { if (S2.hops) S2.hops.joins = [...S2.hops.joins, { v, t0: S2.time }] }))
      void H
      look(S)
    },
    cta: "", ctaAfter: 6.4,
  },
  watch("lcm-name", "$12$ is the smallest. It is the *lowest common multiple*, the LCM.", S => {
    const H = twoHops(S, 4, 6, 36)
    H.joins = [12, 24, 36].map(v => ({ v, t0: -99 }))
    S.eqFn = () => row([atom("h", "\\text{LCM}"), op("e", "="), atom("v", "12")])
    look(S, ["eq"])
  }, 3.4),
  {
    id: "lcm-35",
    say: "Now a new pair. Let's hop in $3$s and in $5$s.",
    enter: S => {
      // the last picture fades away first, so it is clear this is a different one
      resetBeat(S)
      room(S, true, 2.4)
      later(S, 0.7, S2 => {
        S2.hops = null
        const H = twoHops(S2, 3, 5, 30, { drawn: 0 })
        room(S2, true, 2.4)
        over(S2, 5, (_S3, e) => { H.lines[0].n = 10 * e; H.lines[0].nD = H.lines[0].n; H.lines[1].n = 6 * e; H.lines[1].nD = H.lines[1].n }, 0.5)
        look(S2)
      })
      look(S)
    },
    cta: "", ctaAfter: 7,
  },
  ask("lcm-3-5", "What is the LCM of $3$ and $5$?", S => { twoHops(S, 3, 5, 30); room(S, true, 2.4) }, {
    answer: 15, lead: "\\text{LCM}",
    slips: [{ v: "30", say: "They land together at $30$, but there is a smaller one." }, { v: "1", say: "That is a factor they share. We want the smallest multiple they share." }],
    walk: [
      { say: "The blue hops land on the multiples of $3$. The pink hops land on the multiples of $5$.", show: S => { if (S.hops) S.hops.lines.forEach(l => { l.marks = [] }) } },
      { say: "Where do they first land on the same number?", show: S => { if (S.hops) S.hops.joins = [] } },
    ],
  }),
  // w23_11 Q14(b)
  ...inQuestion(Q_BUS, [
  qIntro("bus", S => {
    resetBeat(S)
    room(S, true, 2.4)
    lists(S, [{ id: "a", label: "\\text{A}", col: BLUE, nums: [36], more: false }, { id: "b", label: "\\text{B}", col: PINK, nums: [48], more: false }])
  }),
  {
    id: "bus-list",
    say: "To answer it, let's list when each bus leaves, in minutes after $09\\,30$.",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      const Ls = lists(S, [{ id: "a", label: "\\text{A}", col: BLUE, nums: [36, 72, 108, 144, 180] }, { id: "b", label: "\\text{B}", col: PINK, nums: [48, 96, 144, 192] }])
      Ls.rows[0].shown = 1; Ls.rows[1].shown = 1
      // one time at a time, A then B, so the student can follow each add
      const order: [number, number][] = [[0, 2], [1, 2], [0, 3], [1, 3], [0, 4], [1, 4], [0, 5]]
      order.forEach(([r, k], i) => later(S, 1.0 + i * 1.1, S2 => { if (S2.lists) S2.lists.rows[r].shown = k }))
      look(S)
    },
    cta: "", ctaAfter: 9.6,
  },
  {
    id: "bus-tap",
    say: "When do both buses first leave together? Tap it.",
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4)
      const Ls = lists(S, [{ id: "a", label: "\\text{A}", col: BLUE, nums: [36, 72, 108, 144, 180] }, { id: "b", label: "\\text{B}", col: PINK, nums: [48, 96, 144, 192] }], { tap: true })
      S.onListTap = (S2, r, n) => {
        if (S2.got.has("done")) return
        const inBoth = Ls.rows.every(x => x.nums.includes(n))
        if (!inBoth) { say(S2, `Only bus ${r === "a" ? "A" : "B"} leaves at $${n}$ minutes.`, "wrong", 3.4); return }
        ringBoth(S2, n)
        S2.got.add("done"); S2.flashGood = 1; S2.touched = "lists"
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: 2400,
  },
  watch("bus-144", "So they next leave together $144$ minutes after $09\\,30$.", S => {
    resetBeat(S)
    room(S, true, 2.4)
    lists(S, [{ id: "a", label: "\\text{A}", col: BLUE, nums: [36, 72, 108, 144, 180] }, { id: "b", label: "\\text{B}", col: PINK, nums: [48, 96, 144, 192] }])
    ringBoth(S, 144, -99)
    S.eqFn = () => row([atom("h", "\\text{LCM}"), op("e", "="), atom("v", "144"), atom("u", "\\text{ minutes}")])
    look(S, ["eq"])
  }, 3.4),
  ask("bus-hours", "The question asks for a time. How many whole hours are in $144$ minutes?", S => { resetBeat(S); room(S, true, 2.4); lists(S, [{ id: "a", label: "\\text{A}", col: BLUE, nums: [36, 72, 108, 144, 180] }, { id: "b", label: "\\text{B}", col: PINK, nums: [48, 96, 144, 192] }]); ringBoth(S, 144, -99) }, {
    answer: 2,
    form: (_S, box) => row([atom("m", "144\\text{ min}"), op("e", "="), box, atom("hu", "\\text{ h}"), atom("hm", "\\text{ and } ?\\text{ min}", { col: QUIET })]),
    slips: [{ v: "1", say: "$1$ hour is $60$ minutes. Two hours is $120$, still less than $144$." }, { v: "3", say: "$3$ hours is $180$ minutes, more than $144$." }],
    walk: [
      { say: "One hour is $60$ minutes.", tex: "1 \\text{ hour} = 60 \\text{ minutes}", show: lit("hu") },
      { say: "How many $60$s fit into $144$?", tex: "60,\\ 120,\\ 180", show: lit("m") },
    ],
  }),
  ask("bus-mins", "$2$ hours is $120$ minutes. How many minutes are left?", S => { resetBeat(S); room(S, true, 2.4); lists(S, [{ id: "a", label: "\\text{A}", col: BLUE, nums: [36, 72, 108, 144, 180] }, { id: "b", label: "\\text{B}", col: PINK, nums: [48, 96, 144, 192] }]); ringBoth(S, 144, -99) }, {
    answer: 24,
    form: (_S, box) => row([atom("m", "144"), op("mi", "-"), atom("t", "120"), op("e", "="), box]),
    walk: [
      { say: "Take the $120$ minutes away from $144$.", tex: "144 - 120", show: lit("t") },
      { say: "Count up from $120$ to $144$.", tex: "120 \\to 140 \\to 144", show: lit("m") },
    ],
  }),
  askBoxes("bus-time", "So when do the two buses next leave together?", S => { resetBeat(S); room(S, true, 2.4); lists(S, [{ id: "a", label: "\\text{A}", col: BLUE, nums: [36, 72, 108, 144, 180] }, { id: "b", label: "\\text{B}", col: PINK, nums: [48, 96, 144, 192] }]); ringBoth(S, 144, -99) }, {
    n: 2, shape: "time", typed: "11\n54", answer: 1154,
    check: (_S, [h, m]) => {
      if (h * 60 + m === 11 * 60 + 54 && m < 60) return { v: "right" }
      if (h === 11 && m === 24) return { v: "wrong", say: "Add the $24$ minutes to the $30$ minutes as well." }
      if (h === 2 && m === 24) return { v: "wrong", say: "That is how long after. Add it to $09\\,30$." }
      return { v: "wrong" }
    },
    above: () => row([atom("a", "09\\,30"), op("p", "+"), atom("b", "2"), atom("bh", "\\text{ h }"), atom("c", "24"), atom("cm", "\\text{ min}")]),
    form: S => row([{ k: "box", id: "b0", tex: S.input?.boxes[0] ?? "", state: S.input?.state ?? "idle", wrongAt: S.input?.wrongAt ?? -9, slot: S.input?.focus !== 0 && !S.input?.boxes[0] && S.input?.state !== "wrong" }, atom("sp", "\\,"), { k: "box", id: "b1", tex: S.input?.boxes[1] ?? "", state: S.input?.state ?? "idle", wrongAt: S.input?.wrongAt ?? -9, slot: S.input?.focus !== 1 && !S.input?.boxes[1] && S.input?.state !== "wrong" }], 0.1),
    walk: [
      { say: "Add the $2$ hours first.", tex: "09\\,30 + 2 \\text{ h} = 11\\,30", show: lit("b", "bh") },
      { say: "Now add the $24$ minutes to $11\\,30$.", tex: "11\\,30 + 24 \\text{ min}", show: lit("c", "cm") },
    ],
  }),
  ]),
]

// ── 3. Using prime factors ───────────────────────────────────────────────

const Q_S21 = "Find the highest common factor (HCF) of $308$ and $66$."
const Q_S10 = "Written as a product of prime factors, $168 = 2^3 \\times 3 \\times 7$. Find the highest common factor of $168$ and $140$."
const Q_S20 = "Find the lowest common multiple (LCM) of $108$ and $180$."

const VENN: Beat[] = [
  watch("big", "Listing every factor is slow for big numbers. There is a quicker way.", S => {
    factorLists(S, 12, 18)
    look(S)
  }, 4),
  watch("big-trees", "It uses prime factors. Here are the factor trees of $12$ and $18$.", S => { bigTrees(S); look(S) }, 4.4),
  watch("big-primes", "So $12 = 2 \\times 2 \\times 3$, and $18 = 2 \\times 3 \\times 3$.", S => { bigTrees(S); S.eqFn = () => twoPrimeRows([]); look(S, ["eq"]) }, 4.6),
  watch("big-share", "Both have a $2$ and a $3$. Those are the primes they share.", S => { bigTrees(S); S.eqFn = () => twoPrimeRows(["pa0", "pa2", "pb0", "pb1"]); look(S, ["eq"]) }, 5),
  watch("big-hcf", "Multiply the primes they share: $2 \\times 3 = 6$. That is the HCF again.", S => {
    bigTrees(S)
    S.eqFn = () => stack("w2", twoPrimeRows(["pa0", "pa2", "pb0", "pb1"]), row([atom("h", "\\text{HCF}"), op("he", "="), atom("h2", "2"), op("hx", "\\times"), atom("h3", "3"), op("hf", "="), atom("h6", "6")]))
    room(S, true, 4.6)
    look(S, ["eq"])
  }, 5),
  {
    id: "venn-intro",
    say: "A Venn diagram keeps track of them. What they share goes in the middle.",
    enter: S => { const V = vennBoard(S, 12, 18); V.items = []; later(S, 1.2, S2 => { if (S2.venn) S2.venn.lit = ["M"] }); look(S) },
    cta: "", ctaAfter: 5,
  },
  vennFill("venn", "$12$'s primes go in the blue circle. $18$'s go in the pink one.", 12, 18, { eq: () => twoPrimeRows([]) }),
  vennDrag("venn-drag", "Both have a $2$. Drag one $2$ into the middle, then do the same for the $3$.", 12, 18),
  watch("venn-mid", "The middle holds the primes both numbers share.", S => { const V = vennBoard(S, 12, 18, { shared: true }); V.lit = ["M"]; look(S) }, 2.8),
  vennAsk("venn-hcf", "Multiply the primes in the middle. What is the HCF?", 12, 18, "HCF"),
  watch("venn-same", "$6$, the same as the lists gave.", S => {
    const V = vennBoard(S, 12, 18, { shared: true })
    V.lit = ["M"]
    S.eqFn = () => row([atom("h", "\\text{HCF}"), op("e", "="), atom("a", "2"), op("x", "\\times"), atom("b", "3"), op("f", "="), atom("v", "6")])
    look(S, ["eq"])
  }, 3.4),
  vennAsk("venn-lcm", "Now multiply everything in the circles. What is the LCM?", 12, 18, "LCM", [{ v: "6", say: "That is the middle only. Multiply everything in both circles." }, { v: "216", say: "The middle counts once, not twice." }]),
  watch("venn-lcm-same", "That's $36$, where hops of $12$ and $18$ would first meet.", S => {
    const V = vennBoard(S, 12, 18, { shared: true })
    V.lit = ["A", "M", "B"]
    S.eqFn = () => row([atom("h", "\\text{LCM}"), op("e", "="), atom("a", "2 \\times 3 \\times 2 \\times 3"), op("f", "="), atom("v", "36")])
    look(S, ["eq"])
  }, 3.4),
  watch("venn-steps", "Here are the steps.", S => {
    resetBeat(S)
    room(S, false, 0)
    S.card = { numbered: true, lit: null, lines: ["Write each number as a product of primes.", "Put the pairs they share in the middle.", "The HCF is the middle multiplied.", "The LCM is everything multiplied."] }
    look(S)
  }, 4.4),
  // s21_11 Q6(b)
  ...inQuestion(Q_S21, [
    qIntro("s21", S => { const V = vennBoard(S, 308, 66); V.items = [] }),
    primesWork("s21-primes", "First, write each number as a product of primes.", 308, 66),
    vennFill("s21-fill", "Now put $308$'s primes in the blue circle, and $66$'s in the pink one.", 308, 66, { eq: () => stack("w", primeLine("pa", 308, BLUE), primeLine("pb", 66, PINK)) }),
    vennDrag("s21-drag", "Which primes do $308$ and $66$ share? Drag each one into the middle.", 308, 66),
    vennAsk("s21-q6b", "So what is the HCF of $308$ and $66$?", 308, 66, "HCF", [{ v: "11", say: "Multiply both primes in the middle." }, { v: "2", say: "Multiply both primes in the middle." }]),
  ]),
  // s10_12 Q9(b)
  ...inQuestion(Q_S10, [
    qIntro("s10", S => { const V = vennBoard(S, 168, 140); V.items = [] }),
    primesWork("s10-primes", "The question gives $168$'s primes. We need $140$'s too.", 168, 140),
    vennFill("s10-fill", "Now put $168$'s primes in the blue circle, and $140$'s in the pink one.", 168, 140, { eq: () => stack("w", primeLine("pa", 168, BLUE), primeLine("pb", 140, PINK)) }),
    vennDrag("s10-drag", "Which primes do $168$ and $140$ share? Drag each one into the middle.", 168, 140),
    vennAsk("s10-q9b", "So what is the highest common factor of $168$ and $140$?", 168, 140, "HCF", [{ v: "14", say: "There are two $2$s in the middle." }]),
  ]),
  // s20_12 Q13(b)
  ...inQuestion(Q_S20, [
    qIntro("s20", S => { const V = vennBoard(S, 108, 180); V.items = [] }),
    primesWork("s20-primes", "First, write each number as a product of primes.", 108, 180),
    vennFill("s20-fill", "Now put $108$'s primes in the blue circle, and $180$'s in the pink one.", 108, 180, { eq: () => stack("w", primeLine("pa", 108, BLUE), primeLine("pb", 180, PINK)) }),
    vennDrag("s20-drag", "Which primes do $108$ and $180$ share? Drag each one into the middle.", 108, 180),
    vennAsk("s20-q13b", "So what is the LCM of $108$ and $180$?", 108, 180, "LCM", [{ v: "36", say: "That is the middle only. The LCM is everything multiplied." }, { v: "19440", say: "The middle counts once, not twice." }]),
  ]),
]

// ── 4. A quicker way with powers ─────────────────────────────────────────

/** Powers of each prime for a number. */
const pw = (n: number, primes: number[]) => primes.map(p => primesOf(n).filter(q => q === p).length)
/** A table for these numbers (blue, pink, orange), with a result row `res` (HCF or LCM) still empty. */
function powerTable(S: Scene, nums: { n: number; name: string }[], primes: number[], res: string | null, o: { keys?: boolean } = {}) {
  resetBeat(S)
  room(S, o.keys ?? true, 2.4)
  const cols = [BLUE, PINK, ORANGE]
  return ptable(S, primes, nums.map((x, i) => ({ id: `r${i}`, name: x.name, col: cols[i], pw: pw(x.n, primes) })), res ? { name: `\\text{${res}}`, pw: primes.map(() => null) } : null)
}
/** Write rows `rs` of the table one cell at a time (a power of 0 is a blank, written at once). Returns when done. */
function fillRows(S: Scene, rs: number[], from = 0.9, per = 0.55) {
  const P = S.ptable!
  let t = from
  for (const r of rs) {
    const full = [...P.rows[r].pw]
    P.rows[r].pw = full.map(() => null)
    full.forEach((e, k) => {
      if (e) { later(S, t, () => { P.rows[r].pw[k] = e }); t += per } else P.rows[r].pw[k] = e
    })
    t += per * 0.6
  }
  return t
}
/** A watch beat: the table's rows `rs` are written in, a cell at a time, while the working lists the numbers. */
function tableFill(id: string, text: string, nums: { n: number; name: string }[], primes: number[], rs: number[], o: { eq?: () => ENode; keys?: boolean } = {}): Beat {
  return {
    id, say: text,
    enter: S => {
      powerTable(S, nums, primes, null, { keys: o.keys })
      fillRows(S, rs)
      if (o.eq) S.eqFn = o.eq
      look(S, o.eq ? ["eq"] : [])
    },
    cta: "", ctaAfter: 0.9 + rs.reduce((t, r) => t + (pw(nums[r].n, primes).filter(Boolean).length + 0.6) * 0.55, 0) + 2.6,
  }
}
/** Which power each column takes: the smaller (HCF) or the bigger (LCM), and in which row. */
function pick(nums: number[], primes: number[], kind: "HCF" | "LCM"): { r: number; e: number }[] {
  return primes.map(p => {
    const es = nums.map(n => primesOf(n).filter(q => q === p).length)
    const e = kind === "HCF" ? Math.min(...es) : Math.max(...es)
    return { r: es.indexOf(e), e }
  })
}
/** Ring the chosen power in each column, one column after another, and write it in the result row. */
function ringCols(S: Scene, nums: number[], primes: number[], kind: "HCF" | "LCM", from = 1.0, per = 1.9) {
  const P = S.ptable!
  pick(nums, primes, kind).forEach(({ r, e }, k) => {
    later(S, from + k * per, () => { P.litCol = k })
    later(S, from + k * per + 0.7, S2 => {
      if (e > 0) P.rings = [...P.rings, { r, k, t0: S2.time }]
      if (P.res) P.res.pw[k] = e
    })
  })
  later(S, from + primes.length * per, () => { P.litCol = null })
}
const resTex = (nums: number[], primes: number[], kind: "HCF" | "LCM") => pick(nums, primes, kind).map(({ e }, k) => (e === 0 ? "" : e === 1 ? String(primes[k]) : `${primes[k]}^{${e}}`)).filter(Boolean).join(" \\times ")

/** Tap the power to take in each column (the smaller for the HCF, the bigger for the LCM). */
function tapPowers(id: string, text: string, nums: { n: number; name: string }[], primes: number[], kind: "HCF" | "LCM"): Beat {
  const ns = nums.map(x => x.n)
  const want = pick(ns, primes, kind)
  return {
    id, say: text,
    enter: S => {
      const P = powerTable(S, nums, primes, kind)
      const done = new Set<number>()
      // a column where a number has none of the prime: nothing to take for the HCF
      want.forEach(({ e }, k) => { if (e === 0) { done.add(k); if (P.res) P.res.pw[k] = 0 } })
      S.onPCellTap = (S2, r, k) => {
        if (done.has(k) || S2.got.has("done")) return
        const es = ns.map(n => primesOf(n).filter(q => q === primes[k]).length)
        if (es[r] !== want[k].e) { say(S2, kind === "HCF" ? `For the HCF, take the smaller power of $${primes[k]}$.` : `For the LCM, take the bigger power of $${primes[k]}$.`, "wrong", 3.4); return }
        done.add(k)
        P.rings = [...P.rings, { r, k, t0: S2.time }]
        if (P.res) P.res.pw[k] = es[r]
        S2.note = null
        if (done.size === primes.length) { S2.got.add("done"); S2.flashGood = 1; S2.touched = "ptable"; S2.saved[`rings:${id}`] = P.rings.map(x => ({ ...x, t0: -99 })) }
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: 2400,
  }
}

/** The rings the student made in a tap beat (or these, when the beat was opened on its own). */
const ringsMade = (S: Scene, id: string, fallback: { r: number; k: number; t0: number }[]) => ((S.saved[`rings:${id}`] as typeof fallback | undefined) ?? fallback).map(x => ({ ...x }))

const N168 = { n: 168, name: "168" }, N140 = { n: 140, name: "140" }
const N420 = { n: 420, name: "420" }, N1512 = { n: 1512, name: "1512" }
const NP = { n: 600, name: "p" }, NQ = { n: 90, name: "q" }, N21 = { n: 21, name: "21" }
const N120 = { n: 120, name: "120" }, N126 = { n: 126, name: "126" }
const Q_W22 = "Given that $1512 = 2^3 \\times 3^3 \\times 7$, find the highest common factor of $420$ and $1512$."
const Q_W19A = "$p = 2^3 \\times 3 \\times 5^2$ and $q = 2 \\times 3^2 \\times 5$. Find the highest common factor (HCF) of $p$ and $q$."
const Q_W19B = "$p = 2^3 \\times 3 \\times 5^2$ and $q = 2 \\times 3^2 \\times 5$. Find the lowest common multiple (LCM) of $p$, $q$ and $21$. Give your answer as the product of prime factors."
const Q_W24 = "$120 = 2^3 \\times 3 \\times 5$ and $126 = 2 \\times 3^2 \\times 7$. The lowest common multiple (LCM) of $120$ and $126$ is $2520$. Write $2520$ as a product of its prime factors."
const POWERS: Beat[] = [
  tableFill("ptab", "When numbers come with powers, line up each prime in a column.", [N168, N140], [2, 3, 5, 7], [0, 1], { keys: true }),
  {
    id: "ptab-hcf",
    say: "For the HCF, take the smaller power of each prime.",
    enter: S => { powerTable(S, [N168, N140], [2, 3, 5, 7], "HCF"); ringCols(S, [168, 140], [2, 3, 5, 7], "HCF"); look(S) },
    cta: "", ctaAfter: 9.6,
  },
  watch("ptab-none", "$3$ and $5$ are not in both numbers, so they are not in the HCF.", S => {
    const P = powerTable(S, [N168, N140], [2, 3, 5, 7], "HCF")
    P.res!.pw = [2, 0, 0, 1]
    P.rings = [{ r: 1, k: 0, t0: -99 }, { r: 0, k: 3, t0: -99 }]
    P.litCol = null
    later(S, 0.9, S2 => { if (S2.ptable) S2.ptable.litCol = 1 })
    later(S, 2.8, S2 => { if (S2.ptable) S2.ptable.litCol = 2 })
    later(S, 4.7, S2 => { if (S2.ptable) S2.ptable.litCol = null })
    look(S)
  }, 5.4),
  watch("ptab-hcf-same", "$2^2 \\times 7 = 28$, the same as the Venn diagram gave.", S => {
    const P = powerTable(S, [N168, N140], [2, 3, 5, 7], "HCF")
    P.res!.pw = [2, 0, 0, 1]
    P.rings = [{ r: 1, k: 0, t0: -99 }, { r: 0, k: 3, t0: -99 }]
    S.eqFn = () => row([atom("h", "\\text{HCF}"), op("e", "="), atom("a", "2^2 \\times 7"), op("f", "="), atom("v", "28")])
    look(S, ["eq"])
  }, 3.4),
  {
    id: "ptab-lcm",
    say: "For the LCM, take the bigger power of each prime.",
    enter: S => { powerTable(S, [N168, N140], [2, 3, 5, 7], "LCM"); ringCols(S, [168, 140], [2, 3, 5, 7], "LCM"); look(S) },
    cta: "", ctaAfter: 9.6,
  },
  watch("ptab-lcm-is", "So the LCM is $2^3 \\times 3 \\times 5 \\times 7 = 840$.", S => {
    const P = powerTable(S, [N168, N140], [2, 3, 5, 7], "LCM")
    P.res!.pw = [3, 1, 1, 1]
    P.rings = [{ r: 0, k: 0, t0: -99 }, { r: 0, k: 1, t0: -99 }, { r: 1, k: 2, t0: -99 }, { r: 0, k: 3, t0: -99 }]
    S.eqFn = () => row([atom("h", "\\text{LCM}"), op("e", "="), atom("a", resTex([168, 140], [2, 3, 5, 7], "LCM")), op("f", "="), atom("v", "840")])
    look(S, ["eq"])
  }, 3.4),
  // w22_12 Q10(b)
  ...inQuestion(Q_W22, [
    qIntro("w22", S => { powerTable(S, [N420, N1512], [2, 3, 5, 7], null).rows.forEach(r => { r.pw = r.pw.map(() => null) }) }),
    tableFill("w22-fill", "Part (a) gave $420 = 2^2 \\times 3 \\times 5 \\times 7$. Let's line up both numbers in the table.", [N420, N1512], [2, 3, 5, 7], [0, 1], { eq: () => row([atom("a", "420", { col: BLUE }), op("e", "="), atom("b", powTex(420))]) }),
    tapPowers("w22-tap", "Which power of each prime goes in the HCF? Tap it in each column.", [N420, N1512], [2, 3, 5, 7], "HCF"),
    askValue("w22-q10b", "So what is the highest common factor of $420$ and $1512$?", S => {
      const P = powerTable(S, [N420, N1512], [2, 3, 5, 7], "HCF")
      P.res!.pw = [2, 1, 0, 1]
      P.rings = ringsMade(S, "w22-tap", [{ r: 0, k: 0, t0: -99 }, { r: 0, k: 1, t0: -99 }, { r: 0, k: 3, t0: -99 }])
    }, {
      answer: 84, lead: "\\text{HCF}", typed: "84",
      above: () => row([atom("h0", "\\text{HCF}"), op("e0", "="), atom("a0", "2^2 \\times 3 \\times 7")]),
      slips: [{ v: "42", say: "$2^2$ is $4$, not $2$." }],
      walk: [
        { say: "The result row holds $2^2$, $3$ and $7$.", show: S => { if (S.ptable) S.ptable.litCol = 0 } },
        { say: "Work out $2^2$ first, then multiply by $3$, then by $7$.", tex: "4 \\times 3 \\times 7", show: S => { if (S.ptable) S.ptable.litCol = null } },
      ],
    }),
  ]),
  // w19_11 Q14(a)
  ...inQuestion(Q_W19A, [
    qIntro("w19", S => { powerTable(S, [NP, NQ], [2, 3, 5], null).rows.forEach(r => { r.pw = r.pw.map(() => null) }) }),
    tableFill("w19-fill", "Let's line up $p$ and $q$ in the table.", [NP, NQ], [2, 3, 5], [0, 1]),
    tapPowers("w19-tap", "Which power of each prime goes in the HCF? Tap it in each column.", [NP, NQ], [2, 3, 5], "HCF"),
    askValue("w19-q14a", "So what is the HCF of $p$ and $q$?", S => {
      const P = powerTable(S, [NP, NQ], [2, 3, 5], "HCF")
      P.res!.pw = [1, 1, 1]
      P.rings = ringsMade(S, "w19-tap", [{ r: 1, k: 0, t0: -99 }, { r: 0, k: 1, t0: -99 }, { r: 1, k: 2, t0: -99 }])
    }, {
      answer: 30, lead: "\\text{HCF}", typed: "30",
      above: () => row([atom("h0", "\\text{HCF}"), op("e0", "="), atom("a0", "2 \\times 3 \\times 5")]),
      walk: [
        { say: "The result row holds $2$, $3$ and $5$.", show: S => { if (S.ptable) S.ptable.litCol = 0 } },
        { say: "Multiply them.", tex: "2 \\times 3 \\times 5", show: S => { if (S.ptable) S.ptable.litCol = null } },
      ],
    }),
  ]),
  // w19_11 Q14(b)
  ...inQuestion(Q_W19B, [
    qIntro("w19-b", S => { powerTable(S, [NP, NQ, N21], [2, 3, 5, 7], null).rows[2].pw = [null, null, null, null] }, { say: "Here is part (b) of the same question." }),
    tableFill("w19-21", "$21 = 3 \\times 7$. It goes in a third row.", [NP, NQ, N21], [2, 3, 5, 7], [2], { eq: () => row([atom("a", "21", { col: ORANGE }), op("e", "="), atom("b", "3 \\times 7")]) }),
    tapPowers("w19-lcm-tap", "Which power of each prime goes in the LCM? Tap it in each column.", [NP, NQ, N21], [2, 3, 5, 7], "LCM"),
    askProduct("w19-q14b", "So what is the LCM of $p$, $q$ and $21$, as a product of primes?", S => {
      const P = powerTable(S, [NP, NQ, N21], [2, 3, 5, 7], "LCM")
      P.res!.pw = [3, 2, 2, 1]
      P.rings = ringsMade(S, "w19-lcm-tap", [{ r: 0, k: 0, t0: -99 }, { r: 1, k: 1, t0: -99 }, { r: 0, k: 2, t0: -99 }, { r: 2, k: 3, t0: -99 }])
    }, {
      n: 12600, typed: "2^3*3^2*5^2*7", lead: "\\text{LCM}",
      walk: [
        { say: "The result row holds the power of each prime.", show: S => { if (S.ptable) S.ptable.litCol = 0 } },
        { say: "Write them with $\\times$ between, smallest prime first.", tex: "2^3 \\times \\ldots", show: S => { if (S.ptable) S.ptable.litCol = null } },
      ],
    }),
  ]),
  // w24_12 Q14
  ...inQuestion(Q_W24, [
    qIntro("w24", S => { powerTable(S, [N120, N126], [2, 3, 5, 7], null).rows.forEach(r => { r.pw = r.pw.map(() => null) }) }),
    tableFill("w24-fill", "$2520$ is the LCM of $120$ and $126$. Let's line both up in the table.", [N120, N126], [2, 3, 5, 7], [0, 1]),
    tapPowers("w24-tap", "Which power of each prime goes in the LCM? Tap it in each column.", [N120, N126], [2, 3, 5, 7], "LCM"),
    askProduct("w24-q14", "So what is $2520$ as a product of its prime factors?", S => {
      const P = powerTable(S, [N120, N126], [2, 3, 5, 7], "LCM")
      P.res!.pw = [3, 2, 1, 1]
      P.rings = ringsMade(S, "w24-tap", [{ r: 0, k: 0, t0: -99 }, { r: 1, k: 1, t0: -99 }, { r: 0, k: 2, t0: -99 }, { r: 1, k: 3, t0: -99 }])
    }, {
      n: 2520, typed: "2^3*3^2*5*7", lead: "2520",
      walk: [
        { say: "The result row holds the power of each prime.", show: S => { if (S.ptable) S.ptable.litCol = 0 } },
        { say: "Write them with $\\times$ between, smallest prime first.", tex: "2^3 \\times \\ldots", show: S => { if (S.ptable) S.ptable.litCol = null } },
      ],
    }),
  ]),
]

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, the HCF is the biggest factor two numbers share, and the LCM is the smallest multiple they share.",
    enter: S => { const V = vennBoard(S, 12, 18, { shared: true, keys: false }); V.lit = ["M"]; S.eqFn = () => stack("w", row([atom("h", "\\text{HCF}"), op("e", "="), atom("v", "6")]), row([atom("l", "\\text{LCM}"), op("f", "="), atom("w", "36")])); look(S, ["eq"]) },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...FACTORS, ...MULTIPLES, ...VENN, ...POWERS, ...END]
void CHALK
void YELLOW
void GREEN
void eqSlow

const PARTS: [string, string][] = [
  ["lists", "Common factors"],
  ["hops46", "Common multiples"],
  ["big", "Using prime factors"],
  ["ptab", "Numbers written with powers"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
