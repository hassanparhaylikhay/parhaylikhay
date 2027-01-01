/**
 * Factors, multiples and primes (1.1, lesson 1 of 3), on the number board.
 *
 * Twelve squares are pulled into equal rows: a number of rows that leaves
 * none over is a factor (2 rows of 6). Every rectangle of 12 is found; 4 × 3
 * turns onto 3 × 4, so factors come in pairs, and the pairs method lists the
 * factors of 18 and 36. Hops of 3 are the multiples of 3; the student taps
 * the multiples of 4, sees "3 is a factor of 12" and "12 is a multiple of 3"
 * side by side, and tests Mei's claim (s24_12 Q6(b)). Seven squares make only
 * one row: a prime has exactly two factors. The number square finds every
 * prime to 50 (ring a prime, its multiples are crossed out). Exam questions:
 * s22_11 Q6(a) (a prime between 10 and 15), s25_22 (b) (between 20 and 30),
 * s24_12 Q6(a) (the card ?3 that is not prime), s13_12 Q8(b) (Omar's number).
 *
 * Colours: the squares blue, squares left over pink, the handle, rings and
 * what to tap yellow, results white, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import { type Scene, BLUE, PINK, CHALK, QUIET, GREEN, YELLOW, resetBeat, tiles, grid, hops, later, say, over, isPrime } from "./scene"
import { type Beat, look, watch, room, ask, pickBeat, stack, inQuestion, qIntro, withSay } from "./kit"
import { speak } from "./openboard"

// ── boards ───────────────────────────────────────────────────────────────

/** A board of n squares in rows (the picture glides on from the last beat when n is the same). */
function sq(S: Scene, n: number, rows: number, o: Parameters<typeof tiles>[3] & { keys?: boolean; eq?: number } = {}) {
  resetBeat(S)
  room(S, !!o.keys, o.eq ?? 2.4)
  return tiles(S, n, rows, o)
}
/** Facts like 2 × 6, written in a line (two lines once there are more than three). */
function facts(pairs: [number, number][], o: { pulse?: (a: number) => boolean; tail?: ENode[] } = {}): ENode {
  const one = (ps: [number, number][], from: number) => row([
    ...ps.flatMap(([a, b], i): ENode[] => [
      ...(i ? [atom(`fc${a}`, "\\quad", { col: QUIET })] : []),
      atom(`fa${a}`, String(a), { pulse: o.pulse?.(a) }), op(`fx${a}`, "\\times"), atom(`fb${b}`, String(b), { pulse: o.pulse?.(a) }),
    ]),
    ...(from === 0 && ps.length === pairs.length ? o.tail ?? [] : []),
  ])
  if (pairs.length <= 3) return one(pairs, 0)
  return stack("facts", one(pairs.slice(0, 3), 0), row([one(pairs.slice(3), 3), ...(o.tail ?? [])]))
}
/** A list of numbers in a row, commas between. */
function list(id: string, ns: number[], o: { col?: (n: number) => string; pulse?: (n: number) => boolean; more?: boolean } = {}): ENode {
  const items: ENode[] = []
  ns.forEach((n, i) => {
    if (i) items.push(atom(`${id}c${i}`, ",\\;", { col: QUIET }))
    items.push(atom(`${id}${n}`, String(n), { col: o.col?.(n), pulse: o.pulse?.(n) }))
  })
  if (o.more) items.push(atom(`${id}more`, ",\\ \\ldots", { col: QUIET }))
  return row(items, 0.04)
}
const found = (S: Scene) => [1, 2, 3, 4, 6].filter(r => S.mem[`f12-${r}`])
const pairsOf = (n: number): [number, number][] => { const out: [number, number][] = []; for (let a = 1; a * a <= n; a++) if (n % a === 0) out.push([a, n / a]); return out }
const factorsOf = (n: number) => pairsOf(n).flatMap(([a, b]) => (a === b ? [a] : [a, b])).sort((x, y) => x - y)

/** The squares tell how many are left over when the student lets go. */
function leftNote(S: Scene, n: number, r: number) {
  const k = n % r
  if (k) say(S, `With $${r}$ rows, $${k}$ ${k === 1 ? "square is" : "squares are"} left over.`, "calm", 3.2)
  else say(S, `$${r}$ ${r === 1 ? "row" : "rows"} of $${n / r}$. None left over.`, "calm", 3.2)
}

// ── 1. Factors ───────────────────────────────────────────────────────────

const FACTORS: Beat[] = [
  watch("twelve", "Here are $12$ squares.", S => { sq(S, 12, 1, { maxRows: 6, anchor: "top", appear: true }); look(S) }, 2.6),
  {
    id: "rows2",
    say: "Pull the handle down to make $2$ equal rows.",
    enter: S => {
      sq(S, 12, 1, { maxRows: 6, anchor: "top", drag: true })
      S.onTiles = (S2, r, ended) => { if (ended && r !== 2) say(S2, r === 1 ? "Pull it a little further down." : `That's $${r}$ rows. Push it back up to $2$.`, "calm", 3) }
      look(S)
    },
    done: S => S.tiles?.rows === 2 && S.drag?.kind !== "tiles",
    advanceAfter: 2000,
  },
  {
    id: "two-rows",
    say: "$2$ rows of $6$ make $12$.",
    enter: S => {
      sq(S, 12, 2, { maxRows: 6, anchor: "top", sides: true })
      later(S, 0.8, S2 => { if (S2.tiles) S2.tiles.pulse = "rows" })
      later(S, 2.2, S2 => { if (S2.tiles) S2.tiles.pulse = "per" })
      later(S, 3.4, S2 => { if (S2.tiles) S2.tiles.pulse = null; S2.vals.eq = 1 })
      S.eqFn = S2 => (S2.vals.eq ? row([atom("a", "2"), op("x", "\\times"), atom("b", "6"), op("e", "="), atom("c", "12")]) : null)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.6,
  },
  {
    id: "rows5",
    say: "Now pull it down to $5$ rows.",
    enter: S => {
      sq(S, 12, 2, { maxRows: 6, anchor: "top", drag: true })
      S.onTiles = (S2, r, ended) => { if (ended && r !== 5) say(S2, `That's $${r}$ rows. We want $5$.`, "calm", 3) }
      look(S)
    },
    done: S => S.tiles?.rows === 5 && S.drag?.kind !== "tiles",
    advanceAfter: 1600,
  },
  watch("left2", "With $5$ rows, $2$ squares are left over.", S => {
    sq(S, 12, 5, { maxRows: 6, anchor: "top" })
    later(S, 1.6, S2 => say(S2, "So $5$ doesn't go into $12$ exactly.", "calm", 600))
    look(S)
  }, 3.4),
  {
    id: "every",
    say: "Find every number of rows that leaves none over.",
    enter: S => {
      sq(S, 12, 5, { maxRows: 6, anchor: "top", drag: true })
      for (const r of [1, 2, 3, 4, 6]) delete S.mem[`f12-${r}`]
      S.onTiles = (S2, r, ended) => {
        if (!ended) return
        if (12 % r === 0) {
          if (!S2.mem[`f12-${r}`]) { S2.mem[`f12-${r}`] = 1; S2.flashGood = 0.9; S2.touched = "tiles" }
          const left = 5 - found(S2).length
          say(S2, left ? `$${r}$ ${r === 1 ? "row" : "rows"} of $${12 / r}$. ${left === 1 ? "One more to find." : `$${left}$ more to find.`}` : "That's all of them.", "calm", 3.2)
        } else leftNote(S2, 12, r)
      }
      S.eqFn = S2 => { const f = found(S2); return f.length ? facts(f.map(r => [r, 12 / r] as [number, number])) : null }
      look(S, ["eq"])
    },
    done: S => found(S).length === 5,
    free: true, minPlay: 4,
  },
  watch("twelve-rows", "$12$ rows of $1$ works too. It is $1$ row of $12$, turned round.", S => {
    sq(S, 12, 1, { maxRows: 6, anchor: "top" })
    S.eqFn = () => facts([[1, 12], [2, 6], [3, 4], [4, 3], [6, 2], [12, 1]], { pulse: a => a === 12 || a === 1 })
    look(S, ["eq"])
  }, 3.2),
  watch("goes-in", "Each of these goes into $12$ exactly.", S => {
    sq(S, 12, 3, { maxRows: 6, anchor: "top" })
    S.eqFn = () => facts([[1, 12], [2, 6], [3, 4], [4, 3], [6, 2], [12, 1]])
    look(S, ["eq"])
  }, 3.4),
  watch("factors", "They are the *factors* of $12$.", S => {
    sq(S, 12, 3, { maxRows: 6, anchor: "top" })
    S.eqFn = () => list("f", [1, 2, 3, 4, 6, 12])
    look(S, ["eq"])
  }, 3.4),
  {
    id: "turned",
    say: "$4$ rows of $3$ is $3$ rows of $4$, turned round.",
    enter: S => {
      const T = sq(S, 12, 4, { maxRows: 6, anchor: "mid" })
      // it turns a quarter turn, slowly; then it simply is 3 rows of 4
      over(S, 1.8, (_S2, e) => { T.turn.t = e; T.turn.v = e }, 1.0, S2 => { if (S2.tiles) { S2.tiles.rows = 3; S2.tiles.turn = { v: 0, t: 0 }; S2.tiles.atD = S2.tiles.atD.map(() => null) } })
      S.eqFn = () => row([atom("a", "4"), op("x", "\\times"), atom("b", "3"), op("e", "="), atom("c", "3"), op("y", "\\times"), atom("d", "4")])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3.8,
  },
  {
    id: "pairs",
    say: "So the factors of $12$ come in pairs.",
    enter: S => {
      sq(S, 12, 3, { maxRows: 6, anchor: "mid" })
      S.eqFn = () => list("f", [1, 2, 3, 4, 6, 12])
      // each pair joined underneath, one after another
      ;[["f1", "f12"], ["f2", "f6"], ["f3", "f4"]].forEach((ids, i) => later(S, 1.0 + i * 1.6, S2 => { S2.links = [...S2.links, { ids, t0: S2.time, col: YELLOW }] }))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.6,
  },
]

// ── 2. Factors in pairs ──────────────────────────────────────────────────

/** The factors of 18 so far, as pairs written down the page. */
const pairs18 = (upTo: number): [number, number][] => pairsOf(18).filter(([a]) => a <= upTo)
function partnerAsk(id: string, n: number, a: number, minRows: number, before: [number, number][]): Beat {
  const b = n / a
  return ask(id, `What goes with $${a}$ to make $${n}$?`, S => { sq(S, n, a, { maxRows: Math.max(a, 6), minRows, anchor: "mid", keys: true }) }, {
    answer: b,
    form: (_S, box) => before.length ? facts(before, { tail: [atom("fcq", "\\quad", { col: QUIET }), atom("qa", String(a)), op("qx", "\\times"), box] }) : row([atom("qa", String(a)), op("qx", "\\times"), box]),
    slips: [{ v: String(n - a), say: `That adds up to $${n}$. We want two numbers that multiply to make $${n}$.` }],
    walk: [
      { say: `Here are the $${n}$ squares in $${a}$ equal rows.`, show: S => { if (S.tiles) { S.tiles.sides = "rows"; S.tiles.pulse = "rows" } } },
      { say: "Count the squares in one row.", show: S => { if (S.tiles) S.tiles.rowLit = 0 } },
    ],
  })
}

const PAIRS: Beat[] = [
  watch("f18", "Let's find the factors of $18$ in pairs.", S => {
    sq(S, 18, 1, { maxRows: 6, minRows: 1, anchor: "mid", appear: true, keys: true })
    S.eqFn = () => facts([[1, 18]])
    look(S, ["eq"])
  }, 3.4),
  watch("f18-1", "$1$ always goes. $1$ row of $18$.", S => {
    sq(S, 18, 1, { maxRows: 6, minRows: 1, anchor: "mid", keys: true })
    S.eqFn = () => facts([[1, 18]], { pulse: () => true })
    look(S, ["eq"])
  }, 3.4),
  partnerAsk("f18-2", 18, 2, 1, pairs18(1)),
  partnerAsk("f18-3", 18, 3, 1, pairs18(2)),
  pickBeat("f18-4", "Does $4$ go into $18$?", S => {
    sq(S, 18, 3, { maxRows: 6, minRows: 1, anchor: "mid", keys: true })
    S.eqFn = () => facts(pairs18(3))
  }, {
    options: ["Yes", "No"], answer: 1, guess: true,
    then: S => { if (S.tiles) S.tiles.rows = 4; later(S, 1.2, S2 => speak(S2, "$4$ rows leaves $2$ over. So $4$ is not a factor.")) },
    after: 3800,
  }),
  watch("f18-5", "$5$ rows leaves $3$ over, so $5$ is not a factor either.", S => {
    sq(S, 18, 5, { maxRows: 6, minRows: 1, anchor: "mid", keys: true })
    S.eqFn = () => facts(pairs18(3))
    look(S, ["eq"])
  }, 3.4),
  partnerAsk("f18-6", 18, 6, 1, pairs18(3)),
  watch("f18-stop", "We've met $3$ already, so we stop.", S => {
    sq(S, 18, 3, { maxRows: 6, minRows: 1, anchor: "mid", keys: true })
    S.eqFn = () => facts([...pairs18(3), [6, 3]], { pulse: a => a === 3 || a === 6 })
    look(S, ["eq"])
  }, 3.4),
  {
    id: "f18-list",
    say: "So the factors of $18$ are $1$, $2$, $3$, $6$, $9$ and $18$.",
    enter: S => {
      sq(S, 18, 3, { maxRows: 6, minRows: 1, anchor: "mid" })
      S.eqFn = () => list("f", factorsOf(18))
      ;[["f1", "f18"], ["f2", "f9"], ["f3", "f6"]].forEach((ids, i) => later(S, 1.0 + i * 1.6, S2 => { S2.links = [...S2.links, { ids, t0: S2.time, col: YELLOW }] }))
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 6.6,
  },
  watch("f36", "Now the factors of $36$.", S => {
    sq(S, 36, 2, { maxRows: 6, minRows: 2, anchor: "mid", appear: true, keys: true })
    S.eqFn = () => facts([[1, 36]])
    look(S, ["eq"])
  }, 3.4),
  partnerAsk("f36-2", 36, 2, 2, [[1, 36]]),
  partnerAsk("f36-3", 36, 3, 2, [[1, 36], [2, 18]]),
  partnerAsk("f36-4", 36, 4, 2, [[1, 36], [2, 18], [3, 12]]),
  pickBeat("f36-5", "Does $5$ go into $36$?", S => {
    sq(S, 36, 4, { maxRows: 6, minRows: 2, anchor: "mid", keys: true })
    S.eqFn = () => facts([[1, 36], [2, 18], [3, 12], [4, 9]])
  }, {
    options: ["Yes", "No"], answer: 1, guess: true,
    then: S => { if (S.tiles) S.tiles.rows = 5; later(S, 1.2, S2 => speak(S2, "$5$ rows leaves $1$ over. So $5$ is not a factor.")) },
    after: 3800,
  }),
  partnerAsk("f36-6", 36, 6, 2, [[1, 36], [2, 18], [3, 12], [4, 9]]),
  watch("f36-square", "$6$ goes with itself, so we write it once.", S => {
    sq(S, 36, 6, { maxRows: 6, minRows: 2, anchor: "mid", sides: true })
    S.eqFn = () => facts([[1, 36], [2, 18], [3, 12], [4, 9], [6, 6]], { pulse: a => a === 6 })
    look(S, ["eq"])
  }, 3.4),
  watch("f36-list", "The factors of $36$ are these nine numbers.", S => {
    sq(S, 36, 6, { maxRows: 6, minRows: 2, anchor: "mid" })
    S.eqFn = () => list("f", factorsOf(36))
    ;[["f1", "f36"], ["f2", "f18"], ["f3", "f12"], ["f4", "f9"]].forEach((ids, i) => later(S, 1.0 + i * 1.4, S2 => { S2.links = [...S2.links, { ids, t0: S2.time, col: YELLOW }] }))
    look(S, ["eq"])
  }, 7.4),
]

// ── 3. Multiples ─────────────────────────────────────────────────────────

/** A line from 0 to b, labelled every `every`, with `n` hops of `hop`. */
function line(S: Scene, b: number, hop: number, n: number, o: { every?: number; col?: string; tap?: boolean; id?: string } = {}) {
  resetBeat(S)
  room(S, false, 2.4)
  return hops(S, [{ id: o.id ?? "l", a: 0, b, every: o.every ?? hop, col: o.col ?? BLUE, hop, n, tap: o.tap }])
}
/** The hops grow one after another, over `dur` seconds. */
const hopOn = (S: Scene, n: number, dur: number, wait = 0.6) => over(S, dur, (S2, e) => { const l = S2.hops?.lines[0]; if (l) { l.n = n * e; l.nD = l.n } }, wait)

const Q_MEI = "Mei says: “When I add two multiples of $3$, the answer is always a multiple of $6$.” Give an example to show that Mei is wrong."

const MULTIPLES: Beat[] = [
  {
    id: "count3",
    say: "Let's count in $3$s.",
    enter: S => {
      line(S, 30, 3, 0)
      hopOn(S, 10, 5)
      look(S)
    },
    cta: "", ctaAfter: 6,
  },
  watch("mult3", "These are the *multiples* of $3$: the $3$ times table.", S => {
    line(S, 30, 3, 10)
    S.eqFn = () => list("m", [3, 6, 9, 12, 15, 18, 21, 24, 27, 30], { more: true })
    look(S, ["eq"])
  }, 3.4),
  {
    id: "tap4",
    say: "Tap the multiples of $4$, up to $20$.",
    enter: S => {
      const H = line(S, 20, 4, 0, { every: S.w < 560 ? 2 : 1, tap: true })
      const l = H.lines[0]
      S.onLineTap = (S2, _id, v) => {
        if (S2.got.has("done")) return
        if (v === 0) { say(S2, "Start from the first hop of $4$.", "calm", 3); return }
        if (v % 4) { say(S2, `$${v}$ is not in the $4$ times table.`, "wrong", 3.4); return }
        if (l.marks.includes(v)) return
        l.marks = [...l.marks, v]
        S2.note = null
        if (l.marks.length === 5) {
          S2.got.add("done")
          // the hops draw in over the marks
          over(S2, 2, (S3, e) => { const ll = S3.hops?.lines[0]; if (ll) { ll.n = 5 * e; ll.nD = ll.n } }, 0.2)
        }
      }
      S.eqFn = () => (l.marks.length ? list("m", [...l.marks].sort((a, b) => a - b), { col: () => BLUE }) : null)
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 3200,
  },
  {
    id: "both-ways",
    say: "$3$ is a factor of $12$, and $12$ is a multiple of $3$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      tiles(S, 12, 4, { maxRows: 4, anchor: "mid" })
      hops(S, [{ id: "l", a: 0, b: 15, every: 3, col: BLUE, hop: 3, n: 0 }])
      S.beside = true
      over(S, 3, (S2, e) => { const l = S2.hops?.lines[0]; if (l) { l.n = 4 * e; l.nD = l.n } }, 0.8)
      later(S, 4.2, S2 => { S2.vals.eq = 1 })
      S.eqFn = S2 => (S2.vals.eq ? row([atom("a", "4"), op("x", "\\times"), atom("b", "3"), op("e", "="), atom("c", "12")]) : null)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5,
  },
  ...inQuestion(Q_MEI, [
  qIntro("mei", S => line(S, 30, 3, 0)),
  {
    id: "mei-test",
    say: "Let's test what she says. Tap two multiples of $3$.",
    enter: S => {
      const H = line(S, 30, 3, 0, { tap: true })
      const l = H.lines[0]
      S.vals.a = 0; S.vals.b = 0
      S.onLineTap = (S2, _id, v) => {
        if (S2.got.has("done") || S2.vals.b) return
        if (v === 0) { say(S2, "Pick a multiple bigger than $0$.", "calm", 3); return }
        if (v % 3) { say(S2, `$${v}$ is not a multiple of $3$.`, "wrong", 3.2); return }
        S2.note = null
        if (!S2.vals.a) { S2.vals.a = v; l.marks = [v]; return }
        S2.vals.b = v
        l.marks = [...new Set([S2.vals.a, v])]
        const s = S2.vals.a + v
        if (s % 6) {
          later(S2, 0.9, S3 => { S3.got.add("done"); S3.flashGood = 1; S3.touched = "eq"; say(S3, `$${s}$ is not a multiple of $6$, so Mei is wrong.`, "calm", 600) })
        } else {
          later(S2, 0.9, S3 => say(S3, `$${s}$ is a multiple of $6$, so this pair agrees with her. Try another pair.`, "calm", 4))
          later(S2, 3.4, S3 => { if (!S3.got.has("done")) { S3.vals.a = 0; S3.vals.b = 0; l.marks = [] } })
        }
      }
      S.eqFn = S2 => (S2.vals.a ? row([atom("a", String(S2.vals.a)), op("p", "+"), atom("b", S2.vals.b ? String(S2.vals.b) : "?", { col: S2.vals.b ? CHALK : QUIET }), ...(S2.vals.b ? [op("e", "="), atom("s", String(S2.vals.a + S2.vals.b), { col: S2.got.has("done") ? GREEN : CHALK })] : [])]) : null)
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 3600,
  },
  watch("mei-one", "One pair that doesn't work is enough to show she is wrong.", S => {
    line(S, 30, 3, 0)
    look(S)
  }, 3.6),
  ]),
]

// ── 4. Prime numbers ─────────────────────────────────────────────────────

/** Is it prime? The squares then show why (the rows that work). */
function isItPrime(n: number, rows: number): Beat {
  return pickBeat(`prime${n}`, `Is $${n}$ a prime number?`, S => { sq(S, n, 1, { maxRows: Math.max(rows, 3), minRows: 1, anchor: "mid", appear: true }) }, {
    options: ["Prime", "Not prime"], answer: isPrime(n) ? 0 : 1, guess: true,
    then: S => {
      later(S, 0.9, S2 => { if (S2.tiles) S2.tiles.rows = rows })
      later(S, 1.8, S2 => say(S2, isPrime(n) ? `Only $1$ row of $${n}$ works, so $${n}$ is prime.` : `$${rows}$ rows of $${n / rows}$ works too, so $${n}$ is not prime.`, "calm", 600))
    },
    after: 4200,
  })
}

const PRIMES: Beat[] = [
  {
    id: "seven",
    say: "Here are $7$ squares. Try to make equal rows.",
    enter: S => {
      sq(S, 7, 1, { maxRows: 7, anchor: "top", drag: true, appear: true })
      S.onTiles = (S2, r, ended) => { if (ended) { S2.got.add(`r${r}`); leftNote(S2, 7, r) } }
      look(S)
    },
    done: S => [...S.got].filter(g => g.startsWith("r") && g !== "r1" && g !== "r7").length >= 2,
    free: true, minPlay: 4,
  },
  watch("seven-one", "Only $1$ row of $7$ works.", S => {
    sq(S, 7, 1, { maxRows: 7, anchor: "top" })
    S.eqFn = () => row([atom("a", "1"), op("x", "\\times"), atom("b", "7")])
    look(S, ["eq"])
  }, 3.4),
  watch("seven-two", "So $7$ has only two factors, $1$ and $7$.", S => {
    sq(S, 7, 1, { maxRows: 7, anchor: "top" })
    S.eqFn = () => list("f", [1, 7])
    look(S, ["eq"])
  }, 3.4),
  watch("prime", "A number with exactly two factors is a *prime number*.", S => {
    sq(S, 7, 1, { maxRows: 7, anchor: "top" })
    S.eqFn = () => list("f", [1, 7], { pulse: () => true })
    look(S, ["eq"])
  }, 3.4),
  isItPrime(5, 1),
  isItPrime(9, 3),
  isItPrime(11, 1),
  isItPrime(15, 3),
  watch("one", "$1$ has only one factor, so $1$ is not prime.", S => {
    sq(S, 1, 1, { maxRows: 3, anchor: "mid", appear: true })
    S.eqFn = () => list("f", [1])
    look(S, ["eq"])
  }, 3.4),
]

// ── 5. Every prime up to 50 ──────────────────────────────────────────────

const LIMIT = 50
/** The number square as it is after the primes up to `p` are ringed and their multiples crossed out (none drawn in). */
function sieveBoard(S: Scene, upTo: number, o: { tap?: boolean } = {}) {
  resetBeat(S)
  room(S, false, 2.4)
  const G = grid(S, { to: LIMIT, tap: o.tap })
  if (upTo >= 1) G.cross[1] = -99
  for (const p of [2, 3, 5, 7]) {
    if (p > upTo) break
    G.ring[p] = -99
    for (let m = p * 2; m <= LIMIT; m += p) G.cross[m] = -99
  }
  return G
}
/** Cross out p's multiples that are still there, one after another. */
function sweep(S: Scene, p: number, from: number) {
  const G = S.grid!
  let t = from
  for (let m = p * 2; m <= LIMIT; m += p) if (G.cross[m] === undefined) { G.cross[m] = S.time + t; t += 0.16 }
  return t
}
/** Ring the next prime: tap it; then its multiples are crossed out. */
function ringNext(id: string, text: string, p: number, prev: number): Beat {
  return {
    id, say: text,
    enter: S => {
      const G = sieveBoard(S, prev, { tap: true })
      S.onCellTap = (S2, v) => {
        if (S2.got.has("ringed")) return
        if (v === p) {
          G.ring[p] = S2.time
          S2.got.add("ringed")
          S2.note = null
          const end = sweep(S2, p, 0.9)
          later(S2, end + 0.4, S3 => { S3.got.add("swept"); say(S3, p === 2 ? "Every other even number has $2$ as a factor, so none of them are prime." : `Every other multiple of $${p}$ has $${p}$ as a factor.`, "calm", 600) })
          return
        }
        if (G.cross[v] !== undefined) { say(S2, `$${v}$ is crossed out already.`, "calm", 3); return }
        if (G.ring[v] !== undefined) { say(S2, `$${v}$ is ringed already.`, "calm", 3); return }
        say(S2, v < p ? `Look after $${prev}$.` : `Is there a number before $${v}$ that is not crossed out?`, "calm", 3.4)
      }
      look(S)
    },
    done: S => S.got.has("swept"),
    advanceAfter: 3200,
  }
}

const SIEVE: Beat[] = [
  watch("sq50", "Let's find every prime up to $50$.", S => { sieveBoard(S, 0); look(S) }, 2.4),
  watch("cross1", "$1$ is not prime, so we cross it out.", S => {
    const G = sieveBoard(S, 0)
    G.cross[1] = S.time + 0.8
    look(S)
  }, 3.4),
  ringNext("ring2", "$2$ is prime. Tap it to ring it.", 2, 1),
  ringNext("ring3", "The next number left is prime. Tap it.", 3, 2),
  ringNext("ring5", "Ring the next number that is left.", 5, 3),
  ringNext("ring7", "Now ring the next number that is left.", 7, 5),
  {
    id: "rest",
    say: "Every number left now is prime.",
    enter: S => {
      const G = sieveBoard(S, 7)
      let t = 0.8
      for (let v = 11; v <= LIMIT; v++) if (G.cross[v] === undefined) { G.ring[v] = S.time + t; t += 0.35 }
      look(S)
    },
    cta: "", ctaAfter: 6,
  },
  watch("even", "$2$ is the only even prime.", S => {
    const G = sieveBoard(S, 7)
    for (let v = 11; v <= LIMIT; v++) if (G.cross[v] === undefined) G.ring[v] = -99
    G.pulse = [2]
    look(S)
  }, 3.4),
]

// ── 6. Exam questions ────────────────────────────────────────────────────

/** A plain number square to tap an answer on (no rings: the student knows the primes now). */
function primeTap(id: string, text: string, lo: number, hi: number, notes: Record<number, string>): Beat {
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      const G = grid(S, { to: LIMIT, tap: true })
      S.onCellTap = (S2, v) => {
        if (S2.got.has("done")) return
        if (v <= lo || v >= hi) { say(S2, `Between $${lo}$ and $${hi}$ means bigger than $${lo}$ and smaller than $${hi}$.`, "calm", 3.6); return }
        if (isPrime(v)) {
          G.lit[v] = GREEN
          S2.got.add("done")
          S2.flashGood = 1
          const other = Array.from({ length: hi - lo - 1 }, (_, i) => lo + 1 + i).filter(x => isPrime(x) && x !== v)
          say(S2, other.length ? `Spot on. $${other[0]}$ works too.` : "Spot on.", "calm", 600)
          if (other.length) G.pulse = other
          return
        }
        say(S2, notes[v] ?? (v % 2 === 0 ? `$${v}$ is even, so $2$ goes into it.` : `$${v}$ is not prime.`), "wrong", 3.8)
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: 3200,
  }
}

const Q_S22 = "Write down a prime number between $10$ and $15$."
const Q_S25 = "Write down a prime number between $20$ and $30$."
const Q_S24 = "Jack uses number cards to make a $2$-digit number. Complete the missing card to give a $2$-digit number that is not a prime number."
const Q_S13 = "Omar thinks of a two-digit number. It is a factor of $78$. It is a prime number. What is his number?"
/** Jack's two cards: the first still blank, the second a 3. */
const cards = (S: Scene) => { resetBeat(S); room(S, true, 2.4); S.eqFn = () => row([{ k: "box", id: "card", tex: "", state: "idle", wrongAt: -9, slot: true }, atom("c3", "3")], 0.3) }
/** 78's factors in pairs, written one pair at a time from `from` (scene time). */
const pairs78 = (S: Scene, upTo: number): ENode => facts(([[1, 78], [2, 39], [3, 26], [6, 13]] as [number, number][]).slice(0, upTo))

const EXAM: Beat[] = [
  ...inQuestion(Q_S22, [
    qIntro("s22-intro", S => { resetBeat(S); room(S, false, 2.4); grid(S, { to: LIMIT }) }),
    primeTap("s22-q6", "Which number between $10$ and $15$ is prime? Tap it on the number square.", 10, 15, { 12: "$12 = 2 \\times 6$, so it is not prime.", 14: "$14 = 2 \\times 7$, so it is not prime." }),
  ]),
  ...inQuestion(Q_S25, [
    qIntro("s25-intro", S => { resetBeat(S); room(S, false, 2.4); grid(S, { to: LIMIT }) }),
    primeTap("s25-q", "Which number between $20$ and $30$ is prime? Tap it.", 20, 30, { 21: "$21 = 3 \\times 7$, so it is not prime.", 25: "$25 = 5 \\times 5$, so it is not prime.", 27: "$27 = 3 \\times 9$, so it is not prime." }),
  ]),
  ...inQuestion(Q_S24, [
    qIntro("s24-intro", cards),
    ask("s24-q6", "Which digit could go on the missing card? Try one.", S => { resetBeat(S); room(S, true, 2.4) }, {
      answer: 9, typed: "9",
      accept: v => [3, 6, 9].includes(v),
      form: (_S, box) => row([box, atom("c3", "3")], 0.3),
      slips: [1, 2, 4, 5, 7, 8].map(d => ({ v: String(d), say: `$${d}3$ is prime. Try another digit.` })).concat([{ v: "0", say: "$03$ is not a $2$-digit number." }]),
      then: S => {
        const d = Number(S.input!.value)
        const n = d * 10 + 3
        later(S, 0.6, S2 => { tiles(S2, n, 3, { maxRows: 3, minRows: 3, anchor: "mid", appear: true }); say(S2, `$${n} = 3 \\times ${n / 3}$, so it is not prime.`, "calm", 600) })
      },
      wait: 5200,
      walk: [
        { say: "Try $1$ first: $13$ squares make only one row, so $13$ is prime.", tex: "13 = 1 \\times 13", show: S => { tiles(S, 13, 1, { maxRows: 3, minRows: 1, anchor: "mid", appear: true }) } },
        { say: "Here are the multiples of $3$. Which of them end in $3$?", tex: "3,\\ 6,\\ 9,\\ \\ldots", show: S => { if (S.tiles) S.tiles.vis.t = 0; hops(S, [{ id: "l", a: 0, b: 39, every: 3, col: BLUE, hop: 3, n: 13 }]) } },
      ],
    }),
  ]),
  ...inQuestion(Q_S13, [
    qIntro("s13-intro", S => { resetBeat(S); room(S, false, 2.4); tiles(S, 78, 6, { maxRows: 6, minRows: 6, anchor: "mid" }) }),
    {
      id: "s13-omar",
      say: "His number is a factor of $78$. Let's list the factors of $78$ in pairs.",
      enter: S => {
        resetBeat(S)
        room(S, false, 2.4)
        tiles(S, 78, 6, { maxRows: 6, minRows: 6, anchor: "mid" })
        S.vals.k = 0
        for (let i = 1; i <= 4; i++) later(S, 0.4 + i * 1.6, S2 => { S2.vals.k = i })
        S.eqFn = S2 => (S2.vals.k ? pairs78(S2, S2.vals.k) : null)
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 9,
    },
    {
      id: "s13-q8",
      say: "It has two digits and it is prime. Which factor is it? Tap it.",
      enter: S => {
        resetBeat(S)
        room(S, false, 2.4)
        tiles(S, 78, 6, { maxRows: 6, minRows: 6, anchor: "mid" })
        const notes: Record<number, string> = {
          1: "$1$ has only one digit, and it is not prime.", 2: "$2$ is prime, but it has only one digit.", 3: "$3$ is prime, but it has only one digit.", 6: "$6$ has only one digit.",
          26: "$26 = 2 \\times 13$, so it is not prime.", 39: "$39 = 3 \\times 13$, so it is not prime.", 78: "$78 = 2 \\times 39$, so it is not prime.",
        }
        S.atomTaps = ["fa1", "fb78", "fa2", "fb39", "fa3", "fb26", "fa6", "fb13"]
        S.onAtomTap = (S2, id) => {
          if (S2.got.has("done")) return
          const v = Number(id.slice(2))
          if (v === 13) { S2.got.add("done"); S2.flashGood = 1; S2.touched = "eq"; say(S2, "$13$ has two digits, goes into $78$, and is prime.", "calm", 600); return }
          say(S2, notes[v] ?? "Not that one.", "wrong", 3.8)
        }
        S.eqFn = S2 => facts([[1, 78], [2, 39], [3, 26], [6, 13]], { pulse: a => S2.got.has("done") && a === 6 })
        look(S, ["eq"])
      },
      done: S => S.got.has("done"),
      advanceAfter: 4200,
    },
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a factor goes into a number exactly, the multiples are its times table, and a prime has exactly two factors.",
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      tiles(S, 12, 3, { maxRows: 3, anchor: "mid" })
      hops(S, [{ id: "l", a: 0, b: 15, every: 3, col: BLUE, hop: 3, n: 5 }])
      S.beside = true
      S.eqFn = () => list("f", [1, 2, 3, 4, 6, 12])
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...FACTORS, ...PAIRS, ...MULTIPLES, ...PRIMES, ...SIEVE, ...EXAM, ...END]
void PINK

const PARTS: [string, string][] = [
  ["twelve", "Factors"],
  ["f18", "Finding factors in pairs"],
  ["count3", "Multiples"],
  ["seven", "Prime numbers"],
  ["sq50", "Every prime up to $50$"],
  ["s22-q6", "Exam questions"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
