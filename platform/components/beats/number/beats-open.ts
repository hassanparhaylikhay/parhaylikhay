/**
 * A trial of the open board (23 Dec 2026): one kind of question, x on both
 * sides, solved in the student's own lines. Hassan approved it on 24 Dec; the
 * lessons use the board now (open-kit.ts), and this page stays, unlisted, for
 * trying the board on its own.
 *
 * Which question comes next depends on the student. The past paper question
 * comes first, with nothing taught before it. A student who slipped or needed
 * a hint gets one like it with new numbers (and one more if they still need
 * it); a student who did not goes straight to a harder past paper question.
 *
 * Questions: 4024/11 October/November 2020 Q3(a), and 4024/22 May/June 2019,
 * in the papers' own words.
 */

import { type Beat, look, room, withSay } from "./kit"
import { resetBeat } from "./scene"
import { ends, lookBack, practise, solve, startsClean } from "./open-kit"
import { linearKind } from "./openlinear"

const [first, ...like] = practise(
  { id: "o-first", say: "Here is a question from a past paper.", kind: linearKind("9−5x=2x−12", ["9+12=2x+5x", "21=7x", "x=3"]), card: "(a) Solve the equation $9 - 5x = 2x - 12$.", ask: "Solve it line by line, as you would on paper." },
  { id: "o-like", say: "Here's one like it, with new numbers.", kind: linearKind("10−3x=5x−6", ["10+6=5x+3x", "16=8x", "x=2"]) },
  { id: "o-more", say: "One more like it.", kind: linearKind("11−4x=2x−13", ["11+13=2x+4x", "24=6x", "x=4"]) },
)

export const BEATS: Beat[] = withSay([
  startsClean(first),
  ...like,
  solve({ id: "o-hard", say: "Here is a harder question from a past paper.", kind: linearKind("3x=1−5(x+4)", ["3x=1−5x−20", "3x+5x=1−20", "8x=−19", "x=−19÷8"]), card: "(b) Solve $3x = 1 - 5(x + 4)$.", ask: "Solve it line by line again." }),
  {
    id: "o-end",
    say: "In summary, a term that crosses the $=$ changes sign.",
    enter: S => {
      resetBeat(S)
      ends(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null, foot: lookBack(S) || undefined,
        lines: [
          "Multiply out any bracket first.",
          "Move the $x$ terms to one side and the numbers to the other.",
          "Put the like terms together.",
          "Divide by the number in front of $x$.",
        ],
      }
      look(S)
    },
    cta: "Start again",
    ctaAfter: 3,
    restart: true,
  },
])
