/** Prisms and cylinders worked out line by line: the steps, and the words for what goes wrong. */

import { geoLit } from "./geo"
import { CM2 } from "./mens-kit"
import type { Step } from "./openwork"
import { CM3, type Slips } from "./solid-kit"

const FORMULA = "which formula", SQUARE = "squaring the radius"

/** A cylinder's volume. */
export const cylVol = (r: number, h: number, o: Partial<Step> = {}): Step => ({
  v: Math.PI * r * r * h, unit: CM3, as: `π×${r}²×${h}`, start: `π×${r}²`,
  ask: { say: "Which formula gives the volume of a cylinder?", right: "$\\pi r^2 h$", wrong: [{ t: "$2\\pi r h$", say: "That's its curved face." }, { t: "$\\tfrac{1}{3}\\pi r^2 h$", say: "That's a cone." }], yes: "Yes, the circle's area times the height." }, ...o,
})
/** What goes wrong with it (`plus`: what else is in the same answer). */
export const cylVolSlips = (r: number, h: number, plus = 0): Slips => {
  const V = Math.PI * r * r * h, at = (v: number, say: string, what: string) => ({ v: v + plus, say, what })
  return [
    at(4 * V, `The radius is $${r}$. Don't use the diameter.`, "the radius"), at(V / r, `Square the radius. $${r}^2$ is $${r} \\times ${r}$.`, SQUARE), at((2 * V) / r, "That's its curved face. The volume is $\\pi r^2 h$.", FORMULA),
    at(V / Math.PI, "Multiply by $\\pi$ too.", "the π"), at(Math.PI * V, "Only the radius is squared, not the $\\pi$.", SQUARE), at(V / 3, "That's a cone. A cylinder is $\\pi r^2 h$.", FORMULA),
  ]
}
/** A cylinder's curved face. */
export const cylSide = (r: number, h: number, o: Partial<Step> = {}): Step => ({
  v: 2 * Math.PI * r * h, unit: CM2, name: "the curved face", as: `2×π×${r}×${h}`, start: `2×π×${r}`,
  ask: { say: "Opened out, the curved face is a rectangle. How wide is it?", right: "$2\\pi r$, all the way round", wrong: [{ t: "$2r$, straight across", say: "It was wrapped round the circle, so it's longer than that." }], yes: "Yes, so its area is $2\\pi r \\times h$." }, ...o,
})

/** The cross-section's area, and then the volume of the prism. */
export const throughout = (area: Step, len: number, o: Partial<Step> = {}): Step[] => [
  { name: "the cross-section", unit: CM2, show: s => geoLit(s, ["front"]), ...area },
  { v: area.v * len, unit: CM3, as: `${Number(area.v.toFixed(4))}×${len}`, start: `${Number(area.v.toFixed(4))}×`, ask: { say: "You have the cross-section. How do you get the volume?", right: "Multiply by the length", wrong: [{ t: "Add the length", say: "The cross-section slides all the way along, so multiply." }], yes: "Yes, area times length." }, ...o },
]
