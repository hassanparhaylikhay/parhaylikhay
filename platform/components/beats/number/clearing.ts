/**
 * Clearing fractions by hand: a whole made of equal parts, one number tried on
 * every term of an equation until no bottom is left, and brackets that cancel
 * with a bottom.
 */

import { type ENode, atom, eqSlow, frac, op, row } from "../equation"
import { type Scene, BLUE, PINK, YELLOW, choose, later, lcm, mbar, numValue, resetBeat, startInput } from "./scene"
import { type Beat, ask, boxNode, look, room, stack, tapAtoms } from "./kit"
import { speak } from "./openboard"

const keys = (S: Scene, eq = 3.2) => { resetBeat(S); room(S, true, eq, 3, true) }
const X = (id: string) => atom(id, "x", { col: BLUE })

/** A bar cut into n equal parts, one of them known. How big is the whole? (x over 3 is 4, so x is three 4s.) */
export function partsBeat(id: string, text: string, o: { n: number; one: number; end: string }): Beat {
  const { n, one } = o
  const bar = (S: Scene, k: number) => {
    const full = Array.from({ length: k }, (_, i) => i)
    mbar(S, [{ id: "p", line: 0, start: 0, n, w: 1, col: BLUE, vals: Array.from({ length: n }, (_, i) => (i < k ? String(one) : null)), lit: full }], { span: n, lines: 1, braces: [{ line: 0, from: 0, to: n, side: "up", tex: "x", col: BLUE }] })
  }
  return ask(id, text, S => { keys(S, 3.4); bar(S, 1) }, {
    answer: n * one, calc: true, typed: `${one}×${n}`, wait: 6200,
    slips: [
      { v: String(one + n), say: `That's $${one} + ${n}$. There are $${n}$ parts, and each one is $${one}$.` },
      { v: String(one), say: `$${one}$ is one part. $x$ is the whole bar.` },
      { v: String(one / n), tol: 0.01, say: `One part is $${one}$ already, so $x$ is bigger than $${one}$.` },
    ],
    form: (S, box) => stack("w",
      row([frac("f", X("x"), atom("d", String(n), { col: YELLOW })), op("eq", "="), atom("r", String(one))]),
      row([X("x2"), op("e2", "="), ...(S.vals.whole && !/×/.test(S.input?.value ?? "") ? [atom("r2", String(one)), op("m2", "\\times"), atom("d2", String(n), { col: YELLOW }), op("e3", "=")] : []), box])),
    walk: [
      { say: `All $${n}$ parts are equal, so each one is $${one}$.`, show: S => bar(S, n) },
      { say: `$x$ is the whole bar, $${n}$ lots of $${one}$.`, show: S => { S.eqLit = ["x2"] } },
    ],
    then: S => {
      for (let k = 2; k <= n; k++) later(S, 0.45 * (k - 1), S2 => bar(S2, k))
      later(S, 0.45 * n + 0.3, S2 => { S2.vals.whole = 1; eqSlow(S2.eq, 1.2, 0.2, true); speak(S2, o.end) })
    },
  })
}

/**
 * x over 2 plus x over 3 is 5: the student types one number, and every term is
 * multiplied by it. What is left on a bottom stays yellow. Any number both
 * bottoms go into will do.
 */
export function clearTry(id: string, text: string, o: { bots: [number, number]; r: number }): Beat {
  const [a, b] = o.bots, L = lcm(a, b)
  let tried: string | null = null, touched = 0
  const term = (i: number, d: number, v: number): ENode => {
    if (v % d === 0) return row([...(v / d === 1 ? [] : [atom(`k${i}`, String(v / d))]), X(`y${i}`)], 0.02)
    return frac(`g${i}`, row([atom(`k${i}`, String(v)), X(`y${i}`)], 0.02), atom(`h${i}`, String(d), { col: YELLOW, pulse: true }))
  }
  const result = (v: number): ENode => row([term(0, a, v), op("p2", "+"), term(1, b, v), op("eq2", "="), atom("r2", String(v * o.r))])
  return {
    id, say: text,
    enter: S => {
      keys(S, 4.4)
      tried = null
      touched = S.time
      startInput(S, {
        answer: L, typed: String(L), max: 4,
        check: (S2, inp) => {
          const v = numValue(inp)
          touched = S2.time
          if (!Number.isInteger(v) || v < 0) { tried = null; speak(S2, "Try a whole number."); return { v: "notyet" } }
          tried = inp.value
          eqSlow(S2.eq, 0.7, 0.1, true)
          const left = [a, b].filter(d => v % d)
          if (v === 0) { speak(S2, "Everything times $0$ is $0$, so the $x$ would be gone too."); tried = null; return { v: "notyet" } }
          if (!left.length) { speak(S2, v === L ? `$${a}$ and $${b}$ both go into $${v}$, so no fractions are left.` : `No fractions are left. $${L}$ works too, and it keeps the numbers smaller.`); return { v: "right" } }
          speak(S2, v === 1 ? "Multiplying by $1$ changes nothing." : left.length > 1 ? `$${a}$ and $${b}$ don't go into $${v}$, so both are still on the bottom.` : `$${left[0]}$ doesn't go into $${v}$, so it's still on the bottom.`)
          return { v: "notyet" }
        },
      })
      S.eqFn = S2 => {
        const inp = S2.input, v = inp?.value ?? "", shown = tried !== null && (v === tried || inp?.state === "right")
        // the number goes in front of every term as it is typed
        const m = (k: string) => [atom(k, v || "\\square", { col: PINK, ...(v ? {} : { dim: 0.6 }) }), op(`${k}x`, "\\times", { col: PINK })]
        const top = row([boxNode(S2), op("m0x", "\\times", { col: PINK }), frac("f0", X("x0"), atom("b0", String(a), { col: YELLOW })), op("p", "+"), ...m("m1"), frac("f1", X("x1"), atom("b1", String(b), { col: YELLOW })), op("eq", "="), ...m("m2"), atom("r", String(o.r))])
        return stack("w", top, shown ? result(Number(tried)) : row([atom("room", "\\phantom{\\dfrac{x}{3}}")]))
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 5600,
    help: {
      label: "Give me a hint",
      when: S => S.input?.state !== "right" && S.time - Math.max(touched, S.typedAt ?? 0) >= 16,
      act: S => { touched = S.time; speak(S, `Try a number that $${a}$ and $${b}$ both go into.`) },
    },
  }
}

/** One of a few things to multiply every term by: each pick shows what is left, and only one of them clears every bottom. */
export function clearPick(id: string, text: string, o: { eq: () => ENode; picks: { tex: string; say: string; left?: () => ENode }[]; answer: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      keys(S, 4)
      let k0 = -1
      S.eqFn = () => stack("w", o.eq(), o.picks[k0]?.left?.() ?? row([atom("room", "\\phantom{\\dfrac{x}{3}}")]))
      choose(S, o.picks.map(p => `$${p.tex}$`), o.answer, (S2, k, right) => {
        k0 = k
        eqSlow(S2.eq, 0.9, 0.1, true)
        speak(S2, o.picks[k].say)
        if (right) S2.got.add("picked")
      })
      look(S, ["eq", "chips"])
    },
    done: S => S.got.has("picked"),
    advanceAfter: 4200,
  }
}

const YB = (id: string, tex: string, more = {}) => atom(id, tex, { col: YELLOW, ...more })

/**
 * Each term multiplied by both brackets, one at a time. The student taps the
 * bracket that cancels with the term's bottom, both are struck out, and what
 * is left goes into the line without fractions.
 */
export function cancelBeats(pre: string, o: {
  /** the question's line, over the working */
  eq: () => ENode
  /** the two brackets */
  br: [string, string]
  /** each term: its top, which bracket is its bottom, and what is left of it */
  terms: { top: string; bot: 0 | 1; left: string }[]
  /** between the terms, and what stands right of the =, multiplied by both */
  sign: "+" | "-"
  r: string; rLeft: string
  end: string
}): Beat[] {
  const [B0, B1] = o.br, br = (i: number, st?: number, on = -1) => [atom("c0", `(${B0})`, on === 0 ? { col: PINK, strike: st } : {}), atom("c1", `(${B1})`, on === 1 ? { col: PINK, strike: st } : {})].map(a => ({ ...a, id: `${a.id}${i}` }))
  /** the line without fractions, as far as it has come: what is still to come keeps its place, so nothing moves (a little smaller on a phone, where all of it has to fit) */
  const line = (S: Scene, k: number): ENode => {
    const on = (n: number) => ({ ...(k > n ? {} : { dim: 0 }), ...(S.w < 560 ? { scale: 0.76 } : {}) })
    return row([atom("l0", o.terms[0].left, on(0)), op("ls", o.sign, on(1)), atom("l1", o.terms[1].left, on(1)), op("le", "=", on(2)), atom("l2", o.rLeft, on(2))])
  }
  const three = (S: Scene, mid: ENode, k: number) => stack("w2", stack("w", o.eq(), mid), line(S, k))
  const beats: Beat[] = o.terms.map((t, i): Beat => {
    const bot = o.br[t.bot], other = o.br[1 - t.bot]
    const mid = (st?: number) => row([frac(`q${i}`, atom(`t${i}`, t.top), st === undefined ? YB(`d${i}`, bot) : atom(`d${i}`, bot, { col: PINK, strike: st })), op(`x${i}`, "\\times"), ...br(i, st, st === undefined ? -1 : t.bot)])
    const say = i === 0 ? "Take the first term. Tap the bracket that cancels with its bottom." : "Now the second term. Which bracket cancels with its bottom?"
    return {
      ...tapAtoms(`${pre}-${i}`, say, S => { keys(S, 5.4); S.eqFn = S2 => three(S2, mid(), i) }, {
        taps: [`c0${i}`, `c1${i}`], right: [`c${t.bot}${i}`],
        notes: { [`c${1 - t.bot}${i}`]: `That's $${other}$. The bottom is $${bot}$.` },
        then: S => {
          const st = S.time + 0.3
          S.eqFn = S2 => three(S2, mid(st), i)
          later(S, 1.7, S2 => { eqSlow(S2.eq, 0.8, 0.1, true); S2.eqFn = S3 => three(S3, mid(st), i + 1); S2.eqLit = [`l${i}`]; speak(S2, `$${t.left}$ is left.`) })
        },
        wait: 4600,
      }),
    }
  })
  const n = o.terms.length, mid = () => row([atom("t9", o.r), op("x9", "\\times"), ...br(9), atom("vp", "\\vphantom{\\dfrac{4}{x - 1}}")])
  beats.push({
    id: `${pre}-r`, say: `The $${o.r}$ on the right has no bottom. What does it become?`,
    enter: S => {
      keys(S, 5.4)
      S.eqFn = S2 => three(S2, mid(), n)
      choose(S, [`$${o.rLeft}$`, `$${o.r}$`], 0, (S2, _k, right) => {
        if (!right) { speak(S2, `The $${o.r}$ is a term too, so it's multiplied by both brackets.`); return }
        eqSlow(S2.eq, 0.9, 0.1, true)
        S2.eqFn = S3 => three(S3, mid(), n + 1)
        S2.eqLit = ["l2"]
        speak(S2, o.end)
        S2.got.add("picked")
      })
      look(S, ["eq", "chips"])
    },
    done: S => S.got.has("picked"),
    advanceAfter: 5600,
  })
  return beats
}
