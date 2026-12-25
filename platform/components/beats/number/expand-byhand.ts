/**
 * Expanding and factorising, by hand. A row of tiles is pulled down, so
 * 3(x + 2) is three rows of x + 2. Tiles are shared into equal rows, so
 * 4x + 6 is 2(2x + 3). What a number multiplies is tapped, and an arrow goes
 * to it. The parts of a box are worked out one after another, or its sides
 * from its parts. Two terms are written out in full, and their numbers and
 * letters gathered. A term is tapped in each of two brackets until every pair
 * is there. What two terms have in common is tapped, and goes outside a
 * bracket. What is said follows what the student does.
 */

import { type ELine, type ENode, atom, eqSlow, lines, op, row } from "../equation"
import { type ATile, type ABCol, type Scene, BLUE, CHALK, PINK, YELLOW, XLEN, abox, atiles, later, resetBeat, startInput } from "./scene"
import { type Beat, type Walk, boxNode, look, room, stack, working } from "./kit"
import { speak } from "./openboard"
import { texOf } from "./algrow"
import { type Mono, bare, held, itemsOf, monoN, monoTex, mulOf, near, numTex, ofMono, parse, same, sameLetters, typed } from "./openmath"

type T = Omit<ATile, "t0"> & { at?: number }
/** Seconds of quiet before a hint is offered. */
const QUIET = 14
/** A ring round one factor touches nothing beside it: they stand close together. */
const RING = 0.13
/** x (and any letter by itself) is blue, and y beside it pink. */
const colOf = (t: string, number: string = CHALK) => (/[a-z]/.test(t) ? (/y/.test(t) && !/x/.test(t) ? PINK : BLUE) : number)

// ── rows of tiles ────────────────────────────────────────────────────────

const xs = (n: number) => `${n === 1 ? "" : n}x`
/** Every row the same: `x` long tiles and `ones` small ones, in `n` rows (ids x0-2: the first long tile of the third row). */
export const rowTiles = (x: number, ones: number, n: number, lit?: "x" | "1"): T[] => Array.from({ length: n }, (_, r) => [
  ...Array.from({ length: x }, (_, i): T => ({ id: `x${i}-${r}`, k: "x", row: r, g: "x", lit: lit === "x", at: 0 })),
  ...Array.from({ length: ones }, (_, i): T => ({ id: `u${i}-${r}`, k: "1", row: r, g: "1", lit: lit === "1", at: 0 })),
]).flat()
const wideOf = (x: number, ones: number) => x * XLEN + ones + (x + ones - 2) * 0.32 + 0.8
const tallOf = (n: number) => n * 1.32 - 0.32

/** Pull one row of tiles down until there are as many rows as the phrase asks for. */
export function rowsBeat(id: string, text: string, o: { x: number; ones: number; to: number; hi: number; end: string }): Beat {
  const inside = `${xs(o.x)} + ${o.ones}`
  let n = 1, touched = 0
  const put = (S: Scene) => {
    const all = rowTiles(o.x, o.ones, n)
    // a new row slides out from under the one over it
    for (const t of all) for (const q of ["x", "y"]) {
      const [c, r] = t.id.split("-"), from = S.dl[`ta:${c}-${Number(r) - 1}${q}`]
      if (S.dl[`ta:${t.id}${q}`] === undefined && from !== undefined) S.dl[`ta:${t.id}${q}`] = from
    }
    atiles(S, all, { block: true, fit: [wideOf(o.x, o.ones), tallOf(o.hi)], pull: S.got.has("pulled") ? undefined : { id: `x0-${n - 1}`, lo: 1, hi: o.hi, want: o.to, rows: n } })
  }
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      n = 1
      touched = S.time
      put(S)
      S.eqFn = () => row([...(n > 1 ? [atom(`rn${n}`, String(n)), atom("rl", "(")] : [atom("rn", "\\phantom{1}"), atom("rlg", "\\phantom{(}")]), atom("rx", xs(o.x), { col: BLUE }), op("rp", "+"), atom("ru", String(o.ones)), n > 1 ? atom("rr", ")") : atom("rrg", "\\phantom{)}")])
      S.onPull = (S2, v, done) => {
        n = v
        touched = S2.time
        if (done && v === o.to) {
          S2.got.add("pulled")
          S2.flashGood = 1
          S2.touched = "atiles"
          speak(S2, o.end)
        } else if (done) speak(S2, v < o.to ? (v === 1 ? "That's one row. Pull it down further." : `That's $${v}$ rows of $${inside}$. Keep going.`) : `That's $${v}$ rows. Go back to $${o.to}$.`)
        put(S2)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("pulled"),
    advanceAfter: 4400,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("pulled") && S.time - touched >= QUIET,
      act: S => { touched = S.time; speak(S, "Drag the yellow dot under the tiles.") },
    },
  }
}

/** Tiles shared into `n` rows, the first rows taking any left over (ids x3, u5). */
const shared = (x: number, ones: number, n: number): T[] => {
  const put = (many: number, k: "x" | "1", p: string): T[] => {
    const base = Math.floor(many / n), extra = many % n
    return Array.from({ length: many }, (_, i): T => ({ id: `${p}${i}`, k, g: k, row: i < extra * (base + 1) ? Math.floor(i / (base + 1)) : extra + Math.floor((i - extra * (base + 1)) / Math.max(1, base)), at: 0 }))
  }
  return [...put(x, "x", "x"), ...put(ones, "1", "u")]
}
/** Share tiles into equal rows by pulling them down: 4x + 6 makes two rows of 2x + 3. With `most`, as many equal rows as there can be. */
export function shareBeat(id: string, text: string, o: { x: number; ones: number; to: number; hi: number; most?: boolean; end: string }): Beat {
  let n = 1, touched = 0
  const equal = (k: number) => o.x % k === 0 && o.ones % k === 0, inside = (k: number) => `${xs(o.x / k)} + ${o.ones / k}`
  const put = (S: Scene) => atiles(S, shared(o.x, o.ones, n), {
    block: true, fit: [wideOf(o.x, o.ones), tallOf(o.hi)],
    pull: S.got.has("pulled") ? undefined : { id: n > o.ones ? `x${o.x - 1}` : `u${o.ones - 1}`, lo: 1, hi: o.hi, want: o.to, rows: n },
  })
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      n = 1
      touched = S.time
      put(S)
      const start = [atom("sx", xs(o.x), { col: BLUE }), op("sp", "+"), atom("su", String(o.ones))]
      S.eqFn = () => {
        const now = n > 1 && equal(n)
        return row(now
          ? [...start, op("se", "="), atom(`sn${n}`, String(n)), atom("sl", "("), atom(`si${n}`, xs(o.x / n), { col: BLUE }), op("sq", "+"), atom(`sj${n}`, String(o.ones / n)), atom("sr", ")")]
          : [...start, op("seg", "\\phantom{=}"), atom("sng", `\\phantom{${o.to}(${inside(o.to)})}`)])
      }
      S.onPull = (S2, v, done) => {
        n = v
        touched = S2.time
        if (done && v === o.to) {
          S2.got.add("pulled")
          S2.flashGood = 1
          S2.touched = "atiles"
          speak(S2, o.end)
        } else if (done) speak(S2, v === 1 ? "That's one row. Pull it down to make more." : equal(v) ? "Those rows are equal, but you can make more." : `The rows aren't equal. $${v}$ doesn't go into $${o.x % v ? o.x : o.ones}$.`)
        put(S2)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("pulled"),
    advanceAfter: 5000,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("pulled") && S.time - touched >= QUIET,
      act: S => { touched = S.time; speak(S, `Which ${o.most ? "is the biggest number that" : "number"} goes into both $${o.x}$ and $${o.ones}$?`) },
    },
  }
}

// ── pieces of a line ─────────────────────────────────────────────────────

/** Terms written one at a time: those that are `on` are there, and the rest keep their room. (A minus at the start belongs to its term.) */
const written = (p: string, list: string[], on: (i: number) => boolean, number: string = CHALK): ENode[] => list.flatMap((t, i) => {
  const neg = t.startsWith("−"), sign = neg ? "-" : "+", tex = `${neg && !i ? "-" : ""}${texOf(t.replace(/^[+−]/, ""))}`
  return [...(i > 0 ? [on(i) ? op(`${p}s${i}`, sign) : op(`${p}h${i}`, `\\phantom{${sign}}`)] : []), on(i) ? atom(`${p}${i}`, tex, { col: colOf(t, number) }) : atom(`${p}g${i}`, `\\phantom{${tex}}`)]
})
/** Tap everything that is wanted, in any order. Each gets a ring as it is found, and they go into one ring at the end. */
export function tapAll(id: string, text: string, board: (S: Scene) => void, o: { taps: string[]; right: string[]; found: (left: string[], aid: string) => string; notes?: Record<string, string>; wrong: string; end: string; then?: (S: Scene) => void; hint: string }): Beat {
  let touched = 0
  return {
    id, say: text,
    enter: S => {
      board(S)
      touched = S.time
      S.atomTaps = [...o.taps]
      S.atomWant = [...o.right]
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("tapped") || !S2.atomWant) return
        touched = S2.time
        if (!o.right.includes(aid)) { speak(S2, o.notes?.[aid] ?? o.wrong); return }
        if (!S2.atomWant.includes(aid)) return
        S2.boxes = [...S2.boxes, { ids: [aid], col: YELLOW, t0: S2.time }]
        S2.atomWant = S2.atomWant.filter(a => a !== aid)
        if (S2.atomWant.length) { speak(S2, o.found(S2.atomWant, aid)); return }
        S2.got.add("tapped")
        S2.atomTaps = null
        S2.flashGood = 1
        S2.touched = "eq"
        S2.boxes = [{ ids: o.right, col: YELLOW, t0: S2.time + 0.2 }]
        speak(S2, o.end)
        o.then?.(S2)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: 4600,
    help: { label: "Give me a hint", when: S => !S.got.has("tapped") && S.time - touched >= QUIET, act: S => { touched = S.time; speak(S, o.hint) } },
  }
}

/** Tap what the number outside multiplies: an arrow goes from it to each term, and what they make is written. `scene` draws the tiles, with the kind just made lit. */
export function clawBeat(id: string, text: string, o: { out: string; ins: string[]; made: string[]; scene: (S: Scene, lit: number | null) => void; end: string }): Beat {
  let on: number[] = [], touched = 0
  const say = (i: number) => `$${texOf(o.out)} \\times ${texOf(o.ins[i].replace(/^\+/, ""))}$ is $${texOf(o.made[i].replace(/^\+/, ""))}$`
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 2)
      on = []
      touched = S.time
      o.scene(S, null)
      S.eqFn = () => row([atom("qo", texOf(o.out)), atom("ql", "("), ...written("qt", o.ins, () => true), atom("qr", ")"), op("qe", "="), ...written("qm", o.made, i => on.includes(i))])
      S.atomTaps = ["qo", ...o.ins.flatMap((_, i) => [`qt${i}`, ...(i ? [`qts${i}`] : [])])]
      S.atomWant = o.ins.map((_, i) => `qt${i}`)
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("tapped")) return
        touched = S2.time
        if (aid === "qo") { speak(S2, `$${texOf(o.out)}$ is what multiplies. Tap what it multiplies.`); return }
        const i = Number(aid.replace(/^qts?/, ""))
        if (on.includes(i)) return
        on = [...on, i]
        S2.claws = [...S2.claws, { from: "qo", to: `qt${i}`, col: YELLOW, t0: S2.time }]
        S2.atomWant = o.ins.map((_, k) => `qt${k}`).filter((_, k) => !on.includes(k))
        o.scene(S2, i)
        if (on.length < o.ins.length) { speak(S2, `Yes, ${say(i)}. What else?`); return }
        S2.got.add("tapped")
        S2.atomTaps = null
        speak(S2, `And ${say(i)}.`)
        later(S2, 2.6, S3 => { S3.got.add("all"); S3.flashGood = 1; S3.touched = "eq"; o.scene(S3, null); speak(S3, o.end) })
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("all"),
    advanceAfter: 4400,
    help: { label: "Give me a hint", when: S => !S.got.has("tapped") && S.time - touched >= QUIET, act: S => { touched = S.time; speak(S, "Which tiles are in every row? Tap those in the bracket.") } },
  }
}

// ── products, one after another ──────────────────────────────────────────

/** A side of a box for a term: a letter is long (it isn't a whole number of units), a number is its own size. */
export const side = (t: string, o: { ask?: boolean } = {}): ABCol => {
  const letter = /[a-z]/.test(t), n = Math.abs(Number(t.replace(/[^\d.]/g, "")) || 1)
  return { tex: texOf(t.replace(/^\+/, "")), w: letter ? XLEN * (/^[−+]?\d/.test(t) ? Math.min(2, n) : 1) : Math.max(1, Math.min(5, n)), col: colOf(t, YELLOW), ask: o.ask }
}
const term = (t: string): Mono => monoN(parse(t.replace(/^\+/, ""))!)!
const times = (a: Mono, b: Mono): Mono => monoN(mulOf(ofMono(a), ofMono(b)))!
const lettersOf = (m: Mono): Mono => ({ c: 1, e: m.e })
const none = (m: Mono) => !Object.keys(m.e).length

/** What is wrong with a product that was typed for a × b (null: nothing is). */
export function productSlip(v: string, a: string, b: string): { say: string; tidy?: boolean } | null {
  const A = term(a), B = term(b), R = times(A, B), n = parse(v), t = n && monoN(n), $ = (m: Mono) => `$${monoTex(m)}$`, sum = `$${monoTex(A)} \\times ${held(monoTex(B))}$`
  if (n && t && same(n, ofMono(R))) {
    // (the right size, but not as one term: x × x, 3x × 2)
    return bare(n).k !== "mul" || itemsOf(n).length === 1 && typed(n).replace(/[()]/g, "") === typed(ofMono(R)).replace(/[()]/g, "") ? null : { say: "Yes. Now write it as one term.", tidy: true }
  }
  if (!t) return { say: n && same(n, parse(`${typed(ofMono(A))}+${typed(ofMono(B))}`.replace("+−", "−"))!) ? `They're multiplied, so it's ${sum}, not a sum.` : "It's one term. Multiply the numbers, then the letters." }
  if (sameLetters(t, R) && near(t.c, -R.c)) return { say: A.c < 0 && B.c < 0 ? "A negative times a negative is positive." : R.c < 0 ? "Only one of them is negative, so it's negative." : "Neither of them is negative, so it's positive." }
  // x × x taken for x + x, 3 × 2 for 3 + 2
  if (sameLetters(A, B) && sameLetters(t, A) && near(t.c, A.c + B.c)) return { say: none(A) ? "Multiply them, don't add them." : `${$({ c: A.c + B.c, e: A.e })} is ${$(A)} added to ${$(B)}. Here they multiply.` }
  if (near(t.c, R.c) && !sameLetters(t, R)) return { say: none(t) ? `The ${$(lettersOf(R))} has to be there too.` : none(R) ? "There are no letters in this one." : `Check the letters. ${sum} has ${$(lettersOf(A))}${none(A) ? "" : ` and ${$(lettersOf(B))}`} in it.`.replace("$1$", $(lettersOf(B))) }
  if (sameLetters(t, R) && near(t.c, A.c + B.c)) return { say: `That's $${numTex(A.c)} + ${held(numTex(B.c))}$. Here they multiply.` }
  if (sameLetters(t, R)) return { say: `Work out $${numTex(A.c)} \\times ${held(numTex(B.c))}$ again.` }
  return { say: "Multiply the numbers, then the letters." }
}

/** One of the products to work out: what is multiplied (as typed), the pieces of the line its arrow joins, and its part of the box (row, column). */
export interface Prod { a: string; b: string; claw?: [string, string]; cell?: [number, number]; /** said as it comes up */ say?: string }
/** Products typed one after another. Each has its arrow on the line, or its part of a box lit, and what it makes is written in. */
export function fillBeat(id: string, text: string, o: { vars: string[]; parts: Prod[]; top: ENode[]; /** what the line makes, a term to a product */ made?: string[]; /** it goes on the next line of the working, not after the question */ under?: boolean; box?: { cols: string[]; rows: string[]; even?: boolean }; end: string; walk: Walk }): Beat {
  // (parts of a box that nobody is asked for are written in at the end)
  const last = o.parts.length - 1, made = o.parts.map(q => times(term(q.a), term(q.b))), pin = o.box ? YELLOW : CHALK
  // (a cube needs its own key)
  const cube = made.some(m => Object.values(m.e).some(p => p > 2))
  let k = 0
  const boxOf = (S: Scene, done: number, all = false) => {
    if (!o.box) return
    const { cols, rows, even } = o.box, at = (i: number, j: number) => o.parts.findIndex(q => q.cell?.[0] === i && q.cell?.[1] === j)
    abox(S, cols.map(c => side(c)), rows.map(r => side(r)), rows.map((r, i) => cols.map((c, j) => (all || (at(i, j) >= 0 && at(i, j) < done) ? monoTex(times(term(r), term(c))) : null))), { even, lit: done > last ? [] : [o.parts[done].cell!.join("-")] })
  }
  const start = (S: Scene) => {
    const q = o.parts[k]
    startInput(S, {
      kind: "alg", vars: o.vars, algOps: cube ? ["xⁿ"] : undefined, answer: 0, typed: cube ? typed(ofMono(made[k])).replace("²", "^{2}") : typed(ofMono(made[k])),
      check: (_S2, inp) => { const bad = productSlip(inp.value, q.a, q.b); return !bad ? { v: "right" } : { v: bad.tidy ? "notyet" : "wrong", say: bad.say } },
      onRight: S2 => {
        boxOf(S2, k + 1)
        if (k === last) { S2.got.add("filled"); later(S2, 0.8, S3 => { boxOf(S3, k + 1, true); speak(S3, o.end) }); return }
        later(S2, 1.5, S3 => {
          k++
          if (o.parts[k].say) speak(S3, o.parts[k].say!)
          eqSlow(S3.eq, 0.8, 0.1, true)
          start(S3)
          claw(S3)
          boxOf(S3, k)
          look(S3, ["eq", "keypad"])
        })
      },
    })
  }
  const claw = (S: Scene) => { const c = o.parts[k].claw; if (c) S.claws = [...S.claws, { from: c[0], to: c[1], col: YELLOW, t0: S.time + 0.3 }] }
  const fac = (i: string, t: string, second: boolean) => { const tex = texOf(t.replace(/^\+/, "")); return atom(i, second ? held(tex) : tex, { col: colOf(t, pin) }) }
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4, 3, true)
      k = 0
      start(S)
      boxOf(S, 0)
      claw(S)
      S.eqFn = S2 => {
        const q = o.parts[k], has = (i: number) => i < k || (i === k && S2.input?.state === "right")
        const all = o.made ? written("fm", o.made, has) : []
        return stack("fl", o.under ? working([row(o.top), row(all)]) : row([...o.top, ...(o.made ? [op("fe", "="), ...all] : [])]), row([fac(`fa${k}`, q.a, false), op("ft", "\\times"), fac(`fb${k}`, q.b, true), op("fq", "="), boxNode(S2)]))
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.got.has("filled"),
    advanceAfter: 5200,
    walk: o.walk,
  }
}

/** Two terms multiplied, written out in full: 2y × 4y² = 2 × y × 4 × y × y. The numbers are tapped, then every one of the letter, and what they make is written under them. */
export function gatherBeat(id: string, text: string, o: { tex: string; f: string[]; letter: string; end: string }): Beat {
  const at = (yes: (f: string) => boolean) => o.f.flatMap((f, i) => (yes(f) ? [`gf${i}`] : [])), nums = at(f => /\d/.test(f)), ls = at(f => f === o.letter)
  const number = o.f.filter(f => /\d/.test(f)).reduce((a, f) => a * Number(f), 1), power = monoTex({ c: 1, e: { [o.letter]: ls.length } })
  let got: string[] = [], touched = 0
  const has = (g: string[]) => g.every(i => got.includes(i)), now = () => (has(nums) ? ls : nums)
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 2.4)
      got = []
      touched = S.time
      S.eqFn = () => {
        const n = has(nums), l = n && has(ls)
        return lines([
          { l: atom("gl", o.tex), eq: op("ge", "="), r: row(o.f.flatMap((f, i) => [...(i ? [op(`gx${i}`, "\\times")] : []), atom(`gf${i}`, f, { col: colOf(f) })])) },
          { l: null, eq: n ? op("gq", "=") : op("gqh", "\\phantom{=}"), r: row([n ? atom("gn", String(number)) : atom("gnh", `\\phantom{${number}}`), l ? atom("gp", power, { col: colOf(o.letter) }) : atom("gph", `\\phantom{${power}}`)], 0) },
        ], 0, 0)
      }
      S.atomTaps = [...nums, ...ls]
      S.atomWant = [...nums]
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("tapped") || got.includes(aid)) return
        touched = S2.time
        const g = now(), letters = g === ls
        if (!g.includes(aid)) { speak(S2, letters ? `The numbers are done. Tap every $${o.letter}$.` : "That's a letter. Tap the numbers first."); return }
        got = [...got, aid]
        S2.boxes = [...S2.boxes, { ids: [aid], col: YELLOW, t0: S2.time, pad: RING }]
        S2.atomWant = now().filter(i => !got.includes(i))
        if (!has(g)) return
        eqSlow(S2.eq, 0.9, 0.1, true)
        if (!letters) {
          speak(S2, `$${o.f.filter(f => /\d/.test(f)).join(" \\times ")}$ is $${number}$. Now tap every $${o.letter}$.`)
          later(S2, 1.4, S3 => { S3.boxes = S3.boxes.filter(b => !nums.includes(b.ids[0])) })
          return
        }
        S2.got.add("tapped")
        S2.atomTaps = null
        S2.flashGood = 1
        S2.touched = "eq"
        speak(S2, o.end)
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("tapped"),
    advanceAfter: 4600,
    help: { label: "Give me a hint", when: S => !S.got.has("tapped") && S.time - touched >= QUIET, act: S => { touched = S.time; S.eqLit = now().filter(i => !got.includes(i)).slice(0, 1); speak(S, has(nums) ? `This is a $${o.letter}$. Are there any more?` : "This is a number. Is there another?") } },
  }
}

/** A box whose parts are known and one side: what goes along the other side, a part at a time (3 × [ ] = 6x). */
export function sidesBeat(id: string, text: string, o: { side: string; parts: string[]; sides: string[]; vars: string[]; next: string[]; end: string; walk: Walk }): Beat {
  const last = o.parts.length - 1, F = term(o.side)
  let k = 0
  const boxOf = (S: Scene, done: number) => { abox(S, o.sides.map((t, j) => side(t, { ask: j >= done })), [side(o.side)], [o.parts.map(p => texOf(p.replace(/^\+/, "")))], { lit: done > last ? [] : [`0-${done}`] }) }
  const start = (S: Scene) => startInput(S, {
    kind: "alg", vars: o.vars, answer: 0, typed: o.sides[k].replace(/^\+/, ""),
    check: (_S2, inp) => {
      const n = parse(inp.value), t = n && monoN(n), P = term(o.parts[k])
      if (n && same(n, parse(o.sides[k].replace(/^\+/, ""))!)) return { v: "right" }
      return { v: "wrong", say: t ? `$${monoTex(F)} \\times ${held(monoTex(t))}$ is $${monoTex(times(F, t))}$, not $${monoTex(P)}$.` : "It's one term, a number or a number with a letter." }
    },
    onRight: S2 => {
      boxOf(S2, k + 1)
      if (k === last) { S2.got.add("filled"); later(S2, 0.8, S3 => speak(S3, o.end)); return }
      later(S2, 1.5, S3 => { k++; speak(S3, o.next[k - 1]); eqSlow(S3.eq, 0.8, 0.1, true); start(S3); boxOf(S3, k); look(S3, ["eq", "keypad"]) })
    },
  })
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, true, 2.4, 3, true)
      k = 0
      start(S)
      boxOf(S, 0)
      S.eqFn = S2 => {
        const has = (i: number) => i < k || (i === k && S2.input?.state === "right")
        return stack("fl", row([...written("st", o.parts, () => true), op("fe", "="), atom("so", monoTex(F)), atom("sl", "("), ...written("si", o.sides, has), atom("sr", ")")]),
          row([atom("sf", monoTex(F)), op("ft", "\\times"), boxNode(S2), op("fq", "="), atom(`sp${k}`, texOf(o.parts[k].replace(/^\+/, "")), { col: colOf(o.parts[k], YELLOW) })]))
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.got.has("filled"),
    advanceAfter: 5200,
    walk: o.walk,
  }
}

// ── every pair of two brackets ───────────────────────────────────────────

/** Two brackets: tap a term in one, then a term in the other. An arrow joins them and what they make is written, until every pair is there; then the like terms go together. */
export function pairsBeat(id: string, text: string, o: { A: string[]; B: string[]; sum: string; end: string }): Beat {
  const all = o.A.flatMap((a, i) => o.B.map((b, j) => ({ i, j, tex: monoTex(times(term(a), term(b))), pos: times(term(a), term(b)).c > 0 })))
  const key = (i: number, j: number) => `${i}-${j}`
  let got: string[] = [], hold: string | null = null, touched = 0
  const want = () => { const p = all.find(q => !got.includes(key(q.i, q.j)) && (hold === null || hold === `qa${q.i}` || hold === `qb${q.j}`)); return p ? [hold === null || hold[1] === "b" ? `qa${p.i}` : `qb${p.j}`] : [] }
  const ring = (S: Scene) => { S.boxes = hold ? [{ ids: [...(S.eq.atoms[hold.replace(/(\d)$/, "s$1")] ? [hold.replace(/(\d)$/, "s$1")] : []), hold], col: hold[1] === "a" && hold.endsWith("1") ? PINK : YELLOW, t0: S.time }] : []; S.atomWant = want() }
  const products = all.map(q => (q.pos ? `+${q.tex}` : q.tex.replace(/^-/, "−")))
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 3.4)
      got = []
      hold = null
      touched = S.time
      const two = (p: string, list: string[]) => written(p, list, () => true)
      S.eqFn = S2 => lines([
        { l: null, eq: op("pn", "\\phantom{=}"), r: row([atom("pl1", "("), ...two("qa", o.A), atom("pr1", ")"), atom("pl2", "("), ...two("qb", o.B), atom("pr2", ")")]) },
        { l: null, eq: op("pe", "="), r: row(written("pp", products.map((t, i) => (i ? t : t.replace(/^\+/, ""))), i => got.includes(key(all[i].i, all[i].j)))) },
        S2.got.has("sum") ? { l: null, eq: op("ps", "="), r: atom("pt", texOf(o.sum)) } : { l: null, eq: op("pg", "\\phantom{=}"), r: atom("ph", `\\phantom{${texOf(o.sum)}}`) },
      ], 0, 0, true)
      S.atomTaps = [...o.A.flatMap((_, i) => [`qa${i}`, ...(i ? [`qas${i}`] : [])]), ...o.B.flatMap((_, j) => [`qb${j}`, ...(j ? [`qbs${j}`] : [])])]
      S.atomWant = want()
      S.onAtomTap = (S2, aid0) => {
        if (S2.got.has("tapped")) return
        const aid = aid0.replace("s", "")
        touched = S2.time
        if (hold === aid) { hold = null; ring(S2); return }
        if (hold === null || hold[1] === aid[1]) {
          const again = hold !== null
          hold = aid
          ring(S2)
          speak(S2, again ? "That's in the same bracket. Tap one in the other." : "Now tap a term in the other bracket.")
          return
        }
        const [a, b] = hold[1] === "a" ? [hold, aid] : [aid, hold], i = Number(a.slice(2)), j = Number(b.slice(2))
        hold = null
        if (got.includes(key(i, j))) { ring(S2); speak(S2, "You have that pair already. Find another."); return }
        got = [...got, key(i, j)]
        S2.claws = [...S2.claws, { from: a, to: b, col: i ? PINK : YELLOW, t0: S2.time }]
        ring(S2)
        const p = all.find(q => q.i === i && q.j === j)!, left = all.length - got.length, it = `$${texOf(o.A[i].replace(/^\+/, ""))} \\times ${held(texOf(o.B[j].replace(/^\+/, "")))}$ is $${p.tex}$.`
        if (left) { speak(S2, `${it} ${left === 1 ? "One pair left." : "Find another pair."}`); return }
        S2.got.add("tapped")
        S2.atomTaps = null
        speak(S2, `${it} That's all of them.`)
        later(S2, 2.8, S3 => { S3.got.add("sum"); S3.flashGood = 1; S3.touched = "eq"; eqSlow(S3.eq, 0.9, 0.1, true); speak(S3, o.end) })
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("sum"),
    advanceAfter: 4800,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("tapped") && S.time - touched >= QUIET,
      act: S => { touched = S.time; hold = null; const p = all.find(q => !got.includes(key(q.i, q.j))); if (p) { hold = `qa${p.i}`; ring(S); speak(S, "Start from this one. Which term hasn't it multiplied yet?") } },
    },
  }
}

// ── what two terms have in common ────────────────────────────────────────

const ORD = (f: string) => (/\d/.test(f) ? "0" : "1") + f
const outTex = (fs: string[]) => { const n = fs.filter(f => /\d/.test(f)).reduce((a, f) => a * Number(f), 1), ls = fs.filter(f => !/\d/.test(f)).sort(); return monoTex(term(`${n === 1 && ls.length ? "" : n}${ls.join("")}`)) }
export interface Common { /** the two terms, as typed: 2x², 6x */ terms: [string, string]; /** each as its factors, numbers first */ f: [string[], string[]]; /** what stays in the bracket, as typed: x+3 */ inside: string }
/** The factors that are in both terms, as places in each: [the first term's, the second's]. */
const inBoth = (o: Common): [number, number][] => {
  const free = o.f[1].map(() => true), out: [number, number][] = []
  o.f[0].forEach((f, i) => { const j = o.f[1].findIndex((g, q) => free[q] && g === f); if (j >= 0) { free[j] = false; out.push([i, j]) } })
  return out
}
const ringsOn = (o: Common, pairs: [number, number][], t0: number): Scene["boxes"] => pairs.flatMap(([i, j]) => [`ca${i}`, `cb${j}`].map(a => ({ ids: [a], col: colOf(o.f[0][i], YELLOW), t0, pad: RING })))
/** The two terms as everything multiplied together, and the sum under them with what has gone outside a bracket so far. */
export const commonLines = (o: Common, out: string[], inside: ENode[] | null): ENode => lines([
  ...["a", "b"].map((s, k): ELine => ({ l: atom(`c${s}t`, texOf(o.terms[k])), eq: op(`c${s}e`, "="), r: row(o.f[k].flatMap((f, i) => [...(i ? [op(`c${s}x${i}`, "\\times")] : []), atom(`c${s}${i}`, f, { col: colOf(f) })])) })),
  {
    l: row(written("cs", `${o.terms[0]}${/^[+−]/.test(o.terms[1]) ? "" : "+"}${o.terms[1]}`.split(/(?=[+−])/), () => true)), eq: op("ce", "="),
    r: row(out.length ? [atom(`co${out.join("")}`, outTex(out)), atom("cl", "("), ...(inside ?? [atom("ch", `\\phantom{${texOf(o.inside)}}`)]), atom("cr", ")")] : [atom("chh", `\\phantom{${outTex(["2", "x"])}(${texOf(o.inside)})}`)]),
  },
], 0, 0)
/** What is in both lines, ringed already (the beat after the tapping). */
export const commonRings = (S: Scene, o: Common) => { S.boxes = ringsOn(o, inBoth(o), S.time) }
/** Tap what is in both terms: each find is ringed in both lines and goes outside the bracket. `finish`: what is left is written in at the end. */
export function commonBeat(id: string, text: string, o: Common & { end: string; finish?: boolean }): Beat {
  const both = inBoth(o)
  let got: [number, number][] = [], touched = 0
  const free = (k: number, i: number) => !got.some(p => p[k] === i)
  // (those there already stay as they are)
  const rings = (S: Scene) => { S.boxes = ringsOn(o, got, S.time).map(b => S.boxes.find(q => q.ids[0] === b.ids[0]) ?? b) }
  const out = () => got.map(([i]) => o.f[0][i]).sort((a, b) => ORD(a).localeCompare(ORD(b)))
  const left = () => both.length - got.length
  // what stays in the bracket, ringed pink
  const leftOver = (S: Scene) => { S.boxes = [...S.boxes, ...[0, 1].flatMap(k => o.f[k].flatMap((_, i) => (free(k, i) ? [{ ids: [`c${"ab"[k]}${i}`], col: PINK, t0: S.time, pad: RING }] : [])))] }
  const next = () => o.f[0].flatMap((f, i) => (free(0, i) && o.f[1].some((g, j) => g === f && free(1, j)) ? [`ca${i}`] : []))
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      room(S, false, 3.6)
      got = []
      touched = S.time
      S.eqFn = S2 => commonLines(o, out(), S2.got.has("done") && o.finish ? written("ci", o.inside.split(/(?=[+−])/), () => true) : null)
      S.atomTaps = [0, 1].flatMap(k => o.f[k].map((_, i) => `c${"ab"[k]}${i}`))
      S.atomWant = next()
      S.onAtomTap = (S2, aid) => {
        if (S2.got.has("tapped")) return
        touched = S2.time
        const k = aid[1] === "a" ? 0 : 1, i = Number(aid.slice(2)), f = o.f[k][i]
        if (!free(k, i)) return
        const j = o.f[1 - k].findIndex((g, q) => g === f && free(1 - k, q))
        if (j < 0) { speak(S2, o.f[1 - k].includes(f) ? `The other line has no more of $${f}$.` : `There's no $${f}$ in the other line.`); return }
        got = [...got, k ? [j, i] : [i, j]]
        rings(S2)
        S2.atomWant = next()
        eqSlow(S2.eq, 0.9, 0.1, true)
        if (left()) { speak(S2, `Yes, $${f}$ is in both, so it goes outside. What else?`); return }
        S2.got.add("tapped")
        S2.atomTaps = null
        speak(S2, `Yes, $${f}$ is in both as well.`)
        later(S2, 2.4, S3 => { S3.got.add("done"); S3.flashGood = 1; S3.touched = "eq"; if (o.finish) leftOver(S3); eqSlow(S3.eq, 0.9, 0.1, true); speak(S3, o.end) })
      }
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 4800,
    help: {
      label: "Give me a hint",
      when: S => !S.got.has("tapped") && S.time - touched >= QUIET,
      act: S => { touched = S.time; const a = next()[0]; if (!a) return; S.eqLit = [a]; speak(S, "Is this one in the other line too?") },
    },
  }
}
