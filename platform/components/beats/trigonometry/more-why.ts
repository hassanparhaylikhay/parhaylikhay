/**
 * Why trigonometry works: what the student works out for themselves where
 * the tour used to say it. It has no exam questions, so it has no check: it
 * ends where it began, with the calculator's 0.574.
 */

import { rework } from "../beat"
import { BEATS as TOUR } from "./beats-why"

export const BEATS = rework(TOUR, {
  asks: {
    "same-shape": { say: "What do you notice about them now?", options: ["They're all the same shape", "They're all the same size"], no: "They started at different sizes. What do they share?", yes: "They fit exactly. They are all the *same shape*." },
    count: { say: "How many of the $10$ parts does it cover?", options: ["$5$", "$4$", "$7$"], no: "Count the parts from the bottom up to where it ends.", hide: S => { S.parts = { count: null, live: false } } },
    "still-five": { say: "Did the number of parts change as you moved it?", options: ["No, it's still $5$", "Yes"], no: "Look at the count. It's the same at every size." },
    half: { say: "So what fraction of the hypotenuse is the opposite?", options: ["$\\frac{5}{10}$", "$\\frac{10}{5}$"], no: "It covers $5$ of the $10$ parts.", hide: S => { S.eqFn = null } },
    "own-count": { say: "What happens when the angle changes?", options: ["The number of parts changes", "It always covers $5$"], no: "You've just turned it. Did the count stay at $5$?" },
    "opp-sin": { say: "The hypotenuse is $1$. So how long is the opposite?", options: ["$\\sin\\theta$", "$1$", "$\\theta$"], no: "Sine is the opposite divided by the hypotenuse. Divide by $1$.", hide: S => { S.roleLabels = { H: () => ({ tex: "1" }), O: () => ({ tex: "?" }) } } },
    "tan-one": { say: "How long is the bottom of this bigger triangle?", options: ["$1$", "$\\sin\\theta$"], no: "It goes from the centre out to the circle.", yes: "It's a radius of the circle, so it's $1$.", hide: S => { S.eqFn = null; S.pulseLabs = new Set(); S.timers = [] } },
    mirror: { say: "Look at $30^\\circ$ and $150^\\circ$. Which point is higher?", options: ["They're at the same height", "$150^\\circ$", "$30^\\circ$"], no: "Follow the line across from one to the other." },
    sin150: { say: "$\\sin 30^\\circ$ is $0.5$. So what is $\\sin 150^\\circ$?", options: ["$0.5$", "$2.5$", "$-0.5$"], no: "The two points are at the same height.", hide: S => { S.calcScreen = null } },
  },
})
