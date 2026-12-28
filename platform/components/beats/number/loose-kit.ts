/**
 * Beats with a loose sheet of tracing paper: the student slides it by the
 * paper, turns it by one corner and turns it over by one edge, until the shape
 * on it fits. What it took says which transformation it is, and a shape of
 * another size never fits.
 */

import type { Vec } from "../geometry"
import { type Scene, later, say } from "./scene"
import { type Beat, type Walk, look, slipper } from "./kit"
import { speak } from "./openboard"
import { type Loose, type MovesSpec, hub, looseGo, toolRests } from "./moves"
import { type Board, fits, landed, rest, samePlace, shifted } from "./moves-kit"

const HOME: Loose = { v: [0, 0], n: 0, over: 0 }
/** A loose sheet with this shape on it, lying where it was traced. */
export const loose = (pts: Vec[], o: Partial<NonNullable<MovesSpec["tool"]>> = {}): MovesSpec["tool"] => ({ k: "free", pts, ...HOME, ...o })
/** Where a shape lands on a sheet that lies like this. */
export const lies = (pts: Vec[], at: Loose): Vec[] => { const c = hub(pts); return pts.map(p => looseGo(c, at, p)) }

/** The three things a hand can do with it, one after another: each is asked for once the one before has been done. */
export function learnPaper(id: string, says: [slide: string, turn: string, over: string, end: string], board: Board): Beat {
  return {
    id, say: says[0],
    enter: S => {
      board(S)
      const T = S.moves!.tool!
      let at = 0
      T.can = []; T.want = { v: [4, -2], n: 0, over: 0 }
      S.dl["mv:gt"] = 0; S.dl["mv:go"] = 0
      T.onMove = (S2, done) => {
        if (!done || S2.got.has("moved")) return
        const t = S2.moves!.tool!
        if (at === 0 && (t.v[0] || t.v[1])) { at = 1; t.can = ["turn"]; t.want = { v: t.v, n: t.n - 90, over: 0 }; speak(S2, says[1]) }
        else if (at === 1 && t.n % 360) { at = 2; t.can = ["turn", "over"]; t.want = { v: t.v, n: t.n, over: 1 }; speak(S2, says[2]) }
        else if (at === 2 && t.over > 0.5) { S2.got.add("moved"); S2.flashGood = 0.8; S2.touched = "graph"; later(S2, 0.9, S3 => { S3.got.add("fits"); speak(S3, says[3]) }) }
        else if (at === 2) t.want = { v: t.v, n: t.n, over: 1 }
      }
      look(S)
    },
    done: S => S.got.has("fits"),
    advanceAfter: 5400,
  }
}

/** The paper has to fit on a shape. `want`: how it lies when it does. */
export function fitOn(id: string, text: string, board: Board, o: { to: Vec[]; want: Loose; name: string; says: string; then?: (S: Scene) => void; walk: Walk; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      board(S)
      const T = S.moves!.tool!, slip = slipper(o.walk)
      let tries = 0, told = false
      T.want = o.want
      T.onMove = (S2, done) => {
        if (!done || S2.got.has("moved")) return
        const at = landed(S2)
        if (samePlace(at, o.to)) {
          S2.got.add("moved"); S2.note = null
          rest(S2)
          const settle = (S3: Scene) => { if (!toolRests(S3)) { later(S3, 0.08, settle); return } fits(S3, landed(S3)); S3.got.add("fits"); speak(S3, o.says); o.then?.(S3) }
          settle(S2)
          return
        }
        // the right way round already: only the last slide is missing
        if (shifted(at, o.to)) { if (!told) { told = true; say(S2, `Now it looks just like $${o.name}$. Slide it over $${o.name}$.`, "calm", 5) } return }
        // (moving it about is not a mistake, until it has been let go of in the wrong way a few times)
        if (++tries > 3 && !told) { tries = 0; slip(S2, o.walk[0].say) }
      }
      look(S)
    },
    done: S => S.got.has("fits"),
    advanceAfter: o.wait ?? 5000,
    walk: o.walk,
  }
}
