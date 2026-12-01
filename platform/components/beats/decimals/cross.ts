/**
 * Moving a number across the = on the decimals board: the student drags it
 * over the =, then picks what it becomes on the other side. A wrong pick
 * gets its own note. Then the working glides into its new shape slowly.
 */

import { eqCentre, eqSlow, type ENode } from "../equation"
import { type Scene, type CrossState, say, choose, later } from "./scene"

export function startCross(S: Scene, o: {
  /** the pieces carried together (one term) */
  ids: string[]
  /** what the carried piece looks like under the finger */
  label: string
  options: string[]
  answer: number
  notes?: Record<number, string>
  before: (st: CrossState) => ENode
  after: () => ENode
  /** said once it is over the = */
  ask?: string
  /** said when it lands */
  landed?: string
}) {
  const st: CrossState = { stage: 0, pulse: new Set(), grab: new Set(o.ids), crossed: false, done: false }
  S.cross = st
  S.dragAtoms = [...o.ids]
  for (const id of o.ids) S.dragTex[id] = o.label
  S.eqFn = () => (st.stage === 0 ? o.before(st) : o.after())
  S.onAtomDrop = (S2, _id, at) => {
    if (st.crossed) return
    const eq = eqCentre(S2.eq, "eq")
    if (!eq) return
    const over = at[0] > eq[0] + 6
    const near = Math.abs(at[1] - eq[1]) < S2.eq.size * 3.2
    if (!over || !near) { say(S2, "Drag it over the $=$, to the other side.", "calm", 3); return }
    st.crossed = true
    st.grab = new Set()
    st.pulse = new Set(o.ids)
    S2.dragAtoms = []
    say(S2, o.ask ?? "What does it become over there?", "calm", 600)
    choose(S2, o.options, o.answer, (S3, k, right) => {
      if (!right) { say(S3, o.notes?.[k] ?? "Moving across does the opposite.", "wrong", 4.2); return }
      S3.note = null
      later(S3, 0.5, S4 => {
        S4.choice = null
        eqSlow(S4.eq, 1.4)
        st.stage = 1
        st.pulse = new Set()
        S4.touched = "eq"
        S4.flashGood = 0.6
        if (o.landed) say(S4, o.landed, "calm", 600)
        later(S4, 1.7, () => { st.done = true })
      })
    })
  }
}
export const crossDone = (S: Scene) => !!S.cross?.done
