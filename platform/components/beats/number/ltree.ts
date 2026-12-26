/**
 * A tree diagram with a letter in it (Unit 8): n of the counters are blue, and
 * nobody says how many. It is the same tree as in ptree.ts; only its
 * probabilities are written with the letter. The branch that is asked about
 * has a pink question mark on it, the student types what goes there on a line
 * under the tree, and it takes its place on the branch.
 */

import { PINK, type Scene, type Slip } from "./scene"
import { type Beat, type Walk, askAlg } from "./kit"
import { keys, speak } from "./stat-kit"
import { type PTree, type TreeO, endsOf, pTex, tree } from "./ptree"

const allKeys = (T: PTree) => [...T.twigs.map((_t, i) => `${i}`), ...endsOf(T).map(d => d.keys[1])]
const atKey = (T: PTree, k: string) => (k.length > 1 ? T.twigs[Number(k[0])].then![Number(k[1])] : T.twigs[Number(k)]).p
const ASK = `\\textcolor{${PINK}}{?}`

export interface LTreeO extends Omit<TreeO, "as"> {
  /** the branch that is asked about */
  ask?: string
}
export const ltree = (T: PTree, o: LTreeO = {}) => (S: Scene) => {
  const as = Object.fromEntries(allKeys(T).filter(k => k !== o.ask && (o.has?.(k) ?? true)).map(k => [k, pTex(atKey(T, k))]))
  tree(T, { ...o, has: () => false, as: { ...as, ...(o.ask ? { [o.ask]: ASK } : {}) } })(S)
}

export interface Branch {
  /** the branches that are still empty, with this one */
  empty: string[]
  first?: boolean
  /** on a phone: only the part of the tree that it is about */
  small?: PTree
  vars?: string[]
  slips?: Slip[]
  notes?: (t: string) => string | undefined
  walk: Walk
  says?: string
  wait?: number
}
/** Write what goes on one branch, with the letter in it. */
export function askBranch(id: string, text: string, T: PTree, key: string, o: Branch): Beat {
  const has = (k: string) => !o.empty.includes(k), on = (S: Scene) => (o.small && S.w < 560 ? o.small : T)
  return askAlg(id, text, S => { keys(S); ltree(on(S), { ask: key, has, first: o.first })(S) }, {
    target: atKey(T, key), vars: o.vars ?? ["n"], form: "fraction", algOps: ["÷"], lead: ASK, slips: o.slips, notes: o.notes, walk: o.walk, wait: o.wait ?? (o.says ? 4200 : 3000),
    then: S => { const inp = S.input; ltree(on(S), { has: k => k === key || has(k), first: o.first })(S); S.input = inp; if (o.says) speak(S, o.says) },
  })
}

