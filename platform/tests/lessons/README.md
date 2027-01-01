# Lesson tests

Browser tests for the beat lessons (`components/beats/`). Each script drives
Chrome against a production build of the site, the way a student would, and
checks what is on screen.

```bash
npm run test:lessons        # quick suite: build, start, open every beat of every lesson (~20 min)
npm run test:lessons:full   # everything below (a few hours: run it in parts)
node tests/lessons/run.mjs list                       # every job by name
node tests/lessons/run.mjs play:pythagoras walk:circle-3   # just these
HOST=https://parhaylikhay.com node tests/lessons/run.mjs cold:angles   # against the live site
```

Run the full suite before shipping a new lesson or a change to a lesson's
board. CI (`.github/workflows/lessons.yml`) runs the quick suite on every push.

| Job | What it checks |
|---|---|
| `cold:<lesson>` | Every beat opened directly (`?beat=N`): no page errors, no KaTeX errors, no NaN on screen, a phrase showing |
| `walk:<lesson>` | Every "Show me how": it appears after 30 s or 3 wrong answers, each step changes the phrase, the keypad comes back, the right answer moves on |
| `play:<lesson>` | A full play-through as a student, mouse, desktop size: every phrase in order, every task done, wrong attempts get their note. A lesson with an equation on its board is watched frame by frame all the while: no maths may be written over other maths as it moves (`overlaps.cjs`) |
| `play-phone:<lesson>` | The same with touch at 390 x 844 |
| `fuzz:<lesson>` | Random drags at random screen sizes; after each, the maths on screen must still hold and labels stay on screen. The two trig lessons share `fuzz-trig.cjs` (`LESSON=trigonometry` or `why-trig-works`): it also drops chips onto the equation, drags its pieces and types on the calculator, and checks the equation stays true, the lengths agree with the angle, and nothing leaves the screen. The number-board and decimals lessons have nothing random: `fuzz-number.cjs` and `fuzz-decimals.cjs` open every frame at each screen size and look for anything written over anything else |
| `fits:<lesson>` | Every frame of a number-board lesson at the height a phone's browser really leaves (390 x 664): its graph is drawn, the question's card cuts nothing, no formula breaks over two lines, no choice leaves its pill, nothing is written over the phrase or the working, and it looks the same whether it was stepped to or opened. Every step of every "Show me how" is looked at too |
| `edit:<part>`, `edit-phone:<part>` | A wrong answer put right with real keys and taps: a line of algebra stays with its cursor, boxes that were right stay, every number pad is the full one, Back then Forward, a folded card opened, a held delete key |
| `fractions:<lesson>` | A fraction moves in one piece: its top and bottom never drift off their bar or run into it between frames |
| `open-line`, `open:<part>`, `open-phone:<part>` | The open board (`/learn/open-board`): its judge on its own, then the board played by students who get it right, slip, ask for hints, or press keys at random |
| `open-sim`, `open-pair` | No browser: every open question of every lesson worked by its model lines, with its hints and its usual wrong lines; and random lines for random pairs of equations, checked against the pair itself |
| `green` | No browser: every question with two boxes or more, in every lesson. Each box has to turn green once it holds the right number and is left, whatever the others hold, and a wrong number never does |
| `cards` | Part titles: show on open and when moving forward, never with `?beat=N` or going back; a tap skips |
| `note` | A note always sits under the phrase's last line |
| `overshoot` | A finger that runs on past a target (a fast flick past the diameter) still clicks the point in, and the beat moves on |
| `near-miss` | A length that is not the target never reads as the target (√170 shows 13.04, not 13) |
| `o-letter`, `right-mark` | The letter O and the right-angle mark never flick from side to side |
| `flash` | Only what the student touched flashes green |

A phone is tested at two heights. `play-phone` uses the whole 390 x 844 screen;
`fits`, `edit-phone` and `open-phone` use 390 x 664, because Safari's and
Chrome's bars take the rest, and that is where a graph has gone missing before.
After a change to the layout (`scene.ts`, `graph.ts`), run `fits.cjs` by hand at
the other sizes too: `W=360 H=640` (a small Android in Chrome), `W=375 H=553`
(an iPhone SE or 8 in Safari, where a folded question's name goes up beside the
close button) and `W=1280 H=800`. A laptop's browser leaves little height too:
run `fuzz-number.cjs` with `SIZES=1366x625,1024x600`.

`fits`, `fractions` and the two fuzz scripts above drive the page's clock
themselves (`ownClock` in `lib.cjs`): each takes a whole processor core and no
waiting, so run two or three at once and no more.

Settings: `HOST` (default `http://localhost:3124`), `CHROME_PATH` (Chrome or
Chromium; found automatically on a Mac and on Linux), `OUT` (screenshots;
default a temp folder), `WIDTH` (jobs at once, default 3). Logs of each run
are in `<temp>/lesson-tests/logs/`.

`trig-lib.cjs` holds what the trig play-throughs share (turn the arm, slide
the triangle, tap a side by its role, tap a rule card, drag a chip onto the
equation, tap or drag a piece of the equation, type on the calculator).

`shots.cjs` (with `LESSON=<slug>`) screenshots every beat, and
`contact-sheet.py <folder> <out>` lays them out on sheets for review.

When a lesson's wording changes, the play-through for that lesson waits for
the new phrase: update its `want("...")` lines.
