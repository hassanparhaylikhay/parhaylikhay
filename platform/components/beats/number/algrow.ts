/**
 * Algebra lines written on the board, shared by the expanding and
 * factorising lessons: terms with their own sign pieces, a bracket with its
 * outside term, two brackets in a row, and the claws or arrows that multiply
 * them out.
 */

import { atom, op, row, type ENode } from "../equation"
import { type Scene, YELLOW, PINK } from "./scene"
import { look } from "./kit"

export const texOf = (b: string) => b.replace(/²/g, "^2").replace(/³/g, "^3").replace(/−/g, "-")
/** Terms with their own sign pieces: ids `${p}0`, `${p}s1`, `${p}1` ... */
export function terms(p: string, list: string[], o: { cols?: (string | undefined)[] } = {}): ENode[] {
  const items: ENode[] = []
  list.forEach((t, i) => {
    const neg = t.startsWith("−")
    if (i > 0 || neg) items.push(op(`${p}s${i}`, neg ? "-" : "+", { col: o.cols?.[i] }))
    items.push(atom(`${p}${i}`, texOf(t.replace(/^[+−]/, "")), { col: o.cols?.[i] }))
  })
  return items
}
/** A bracket with its outside term: ids `${p}o` (outside), `${p}l`, the terms `${p}t0`.., `${p}r`. */
export const brk = (p: string, outside: string, inside: string[], o: { col?: string } = {}): ENode[] => [...(outside ? [atom(`${p}o`, texOf(outside), { col: o.col })] : []), atom(`${p}l`, "("), ...terms(`${p}t`, inside), atom(`${p}r`, ")")]
/** Claws from a bracket's outside term to each term inside, one after another. */
export const claws = (p: string, n: number, at = 0.4) => (S: Scene) => { S.claws = Array.from({ length: n }, (_, i) => ({ from: `${p}o`, to: `${p}t${i}`, col: YELLOW, t0: S.time + at + i * 0.9 })) }
/** Two brackets in a row, (a + b)(c + d): ids `${p}a0`, `${p}a1` and `${p}b0`, `${p}b1` for the terms. */
export const twoBr = (p: string, A: string[], B: string[], o: { cols?: (string | undefined)[] } = {}): ENode[] => [atom(`${p}l1`, "("), ...terms(`${p}a`, A, { cols: o.cols?.slice(0, A.length) }), atom(`${p}r1`, ")"), atom(`${p}l2`, "("), ...terms(`${p}b`, B, { cols: o.cols?.slice(A.length) }), atom(`${p}r2`, ")")]
/** Arrows from each term of the first bracket to each of the second, one after another (from the first term yellow, from the second pink). */
export const arrows4 = (p: string, at = 0.4, step = 0.9, only?: number[]) => (S: Scene) => {
  const all = [["a0", "b0"], ["a0", "b1"], ["a1", "b0"], ["a1", "b1"]]
  S.claws = all.map((q, i) => ({ q, i })).filter(({ i }) => !only || only.includes(i)).map(({ q, i }, k) => ({ from: `${p}${q[0]}`, to: `${p}${q[1]}`, col: i < 2 ? YELLOW : PINK, t0: S.time + at + k * step }))
}
export const lineOf = (...nodes: ENode[]) => (S: Scene) => { S.eqFn = () => row(nodes); look(S, ["eq"]) }
