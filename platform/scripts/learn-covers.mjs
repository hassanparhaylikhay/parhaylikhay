#!/usr/bin/env node
/**
 * Pictures for the lesson list at /learn: one frame of each beat lesson,
 * cropped to its figure and saved as public/learn/<slug>.webp.
 *
 *   node scripts/learn-covers.mjs              every lesson in PICKS
 *   node scripts/learn-covers.mjs sine-rule    one lesson
 *   node scripts/learn-covers.mjs sine-rule=x  one lesson, from another beat (to try one out; OUT=dir saves elsewhere)
 *
 * Needs the site running (npm run build, then npm start on port 3124; HOST
 * picks another server). For a new lesson, add its slug and the id of a beat
 * with a good figure to PICKS. A lesson with no picture still gets a card.
 */
import { createRequire } from "node:module"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const require = createRequire(import.meta.url)
const puppeteer = require("puppeteer-core")
const sharp = require("sharp")
const { CHROME } = require("../tests/lessons/lib.cjs")

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const OUT = process.env.OUT || path.join(ROOT, "public", "learn")
const HOST = (process.env.HOST || "http://localhost:3124").replace(/\/$/, "")

/** Lesson slug → the beat whose figure is its picture. */
const PICKS = {
  decimals: "034-sq",
  "ordering-decimals": "table4",
  "adding-decimals": "end",
  "multiplying-decimals": "smaller",
  "dividing-decimals": "bus-demo",
  "fractions-and-decimals": "d-711-dots",
  "recurring-decimals": "s-all2",
  "factors-multiples-primes": "f36-square",
  "prime-factors": "ends72",
  "hcf-and-lcm": "venn-mid",
  "types-of-number": "end",
  "powers-and-roots": "sq13-9",
  indices: "n-why",
  "rounding-and-estimating": "rd-cut",
  "standard-form": "pt-same",
  surds: "sp-parts",
  "limits-of-accuracy": "ar-sway",
  percentages: "pc-34l",
  "ratio-and-proportion": "rs-3",
  "interest-growth-decay": "cm-arrows",
  "time-speed-rates": "rt-same",
  sets: "ct-cof",
  "negative-numbers": "ud-rest",
  "order-of-operations": "wf-loose",
  "ordering-numbers": "x2-col",
  "algebra-basics": "lb-own",
  "expanding-and-factorising": "tb-sum",
  "solving-equations": "bl-share",
  "changing-the-subject": "fm-read",
  "simultaneous-equations": "sp-line",
  "inequalities": "ng-flip",
  "factorising-further": "fp-fit",
  "quadratic-equations": "pz-two",
  "algebraic-fractions": "af-res",
  "indices-in-algebra": "x6-each",
  "equations-with-fractions": "tf-cancel",
  "sequences": "nt-rule",
  "proportion": "ip-table",
  "travel-graphs": "cv-across",
  "speed-time-graphs": "ar-total",
  "graphs-of-functions": "x3-cmark",
  "sketching-curves": "a-x",
  functions: "i-undo",
  "coordinates-and-gradient": "s-step",
  "length-and-midpoint": "m-rule",
  "equation-of-a-line": "e-pts",
  "parallel-and-perpendicular": "pe-meet",
  "regions-and-inequalities": "h-R",
  "sorting-data": "c1",
  "bar-charts": "fb-stack",
  "pie-charts": "sl-name",
  "mean-median-mode": "md-name",
  "averages-from-a-table": "mn-fam",
  "estimating-the-mean": "m-15",
  "scatter-diagrams": "l-paper",
  "cumulative-frequency": "g-steep",
  "reading-cumulative-frequency": "q-four",
  histograms: "d-same",
  "comparing-data": "c-small",
  probability: "b-look",
  "probabilities-add-up-to-1": "w-one",
  "relative-frequency": "p-look",
  "possibility-diagrams": "d-p7",
  "probability-from-venn-diagrams": "v-or-tap",
  "tree-diagrams": "m-big",
  "without-replacement": "a-n",
  "picking-two-or-three": "t-f1",
  "probability-with-algebra": "a-n",
  "translations": "s-maps", // unit 7
  "reflections": "r-name", // unit 7
  "slanted-mirror-lines": "l-across", // unit 7
  "rotations": "r-clock", // unit 7
  "describing-rotations": "c-same", // unit 7
  "enlargements": "c-move", // unit 7
  "describing-transformations": "l-e", // unit 7
  "two-transformations": "s-two", // unit 7
  "negative-enlargements": "n-move", // unit 7
  "vectors": "v-tip", // unit 7
  "position-vectors": "r-num", // unit 7
  "vector-proofs": "q-drag", // unit 7
  "vectors-on-diagrams": "n-way", // unit 7
  fractions: "same-size",
  "adding-fractions": "lcm6",
  "multiplying-fractions": "sixth",
  angles: "copies",
  "angles-in-a-triangle": "rule",
  "angles-in-polygons": "equal-turns",
  "circle-theorems-1": "twice",
  "circle-theorems-2": "alt-name",
  "circle-theorems-3": "equal-angles",
  pythagoras: "smaller",
  trigonometry: "soh",
  "trigonometry-angles": "dep-name",
  "why-trig-works": "to-35",
  "sine-rule": "x",
  "cosine-rule": "bigger",
  "triangle-area": "make-30",
  "pythagoras-3d": "stands",
  "angles-3d": "box-shadow-line",
  bearings: "both",
  "scale-drawings": "read",
  "drawing-bearings": "c-found",
  "bearings-triangles": "b1-diff",
  "similar-shapes": "times",
  "similar-areas-volumes": "cube-x27",
  "naming-shapes": "q-sq-rect",
  "solids-and-nets": "faces-6",
  symmetry: "rect-2-lines",
  "symmetry-of-solids": "mirror",
  "measuring-angles": "other-a",
  "constructing-triangles": "rh-done",
  "drawing-nets": "eleven",
  "units-of-measure": "thousand",
  "perimeter-and-area": "pg-rect",
  circles: "strip-a",
  "arcs-and-sectors": "same-frac",
  "volume-of-prisms": "layers",
  "surface-area": "tank",
  "pyramids-cones-spheres": "cone-third",
  "compound-solids": "s25-out",
}

/** Pictures with no working in them: just the figure (the lesson's one idea, kept minimal). */
const BARE = new Set([
  "vectors-on-diagrams",
  "vector-proofs",
  "position-vectors",
  "vectors",
  "negative-enlargements",
  "two-transformations",
  "describing-transformations",
  "enlargements",
  "describing-rotations",
  "rotations",
  "slanted-mirror-lines",
  "reflections",
  "translations",
  "sorting-data", "mean-median-mode", "averages-from-a-table", "estimating-the-mean", "scatter-diagrams", "cumulative-frequency", "reading-cumulative-frequency", "histograms", "comparing-data", "probability", "probabilities-add-up-to-1", "relative-frequency", "possibility-diagrams", "probability-from-venn-diagrams", "tree-diagrams", "without-replacement", "picking-two-or-three", "probability-with-algebra",
  "factorising-further",
  "algebra-basics", "expanding-and-factorising", "solving-equations", "travel-graphs", "speed-time-graphs",
  "coordinates-and-gradient", "length-and-midpoint", "equation-of-a-line", "parallel-and-perpendicular",
])
/** Minimal graphs: no axis numbers or names, no point letters (the shape says it). */
const NO_AXES = new Set([
  "vectors-on-diagrams",
  "vector-proofs",
  "position-vectors",
  "vectors",
  "negative-enlargements",
  "two-transformations",
  "describing-transformations",
  "enlargements",
  "describing-rotations",
  "rotations",
  "slanted-mirror-lines",
  "reflections",
  "translations",
  "scatter-diagrams", "cumulative-frequency", "reading-cumulative-frequency", "histograms", "comparing-data",
  "travel-graphs", "speed-time-graphs",
  "coordinates-and-gradient", "length-and-midpoint", "equation-of-a-line", "parallel-and-perpendicular",
])

/** Only the shapes: no names, numbers or scale at all. */
const NO_WORDS = new Set(["comparing-data"])
/** Only the counters: no boxes to type in. */
const NO_BOXES = new Set(["picking-two-or-three"])

/** Figures whose lines run to the board's edges are cropped by hand (1280 × 800 page coordinates). */
const BY_HAND = {
  translations: [361, 257, 921, 607],
  "vectors": [212, 320, 612, 570],
  "position-vectors": [126, 256, 686, 606],
  "two-transformations": [233, 181, 873, 581],
  "describing-transformations": [250, 215, 650, 465],
  "enlargements": [387, 230, 947, 580],
  "describing-rotations": [391, 245, 871, 545],
  "rotations": [312, 255, 932, 643],
  "slanted-mirror-lines": [353, 208, 969, 593],
  "negative-enlargements": [490, 355, 930, 630],
  "reflections": [387, 166, 947, 516],
  angles: [290, 215, 990, 653],
  "circle-theorems-2": [200, 150, 1080, 700],
  "measuring-angles": [330, 140, 960, 420],
  "constructing-triangles": [340, 150, 940, 680],
  "arcs-and-sectors": [380, 180, 900, 700],
  "surface-area": [200, 175, 1080, 725],
  "dividing-decimals": [400, 240, 920, 720],
  "recurring-decimals": [190, 200, 1090, 700],
  // close in on the one shape, so the grid stays quiet behind it
  "coordinates-and-gradient": [180, 371, 580, 621],
  "length-and-midpoint": [197, 308, 633, 580],
  "parallel-and-perpendicular": [408, 368, 744, 578],
  "equation-of-a-line": [228, 128, 1012, 618],
  "picking-two-or-three": [70, 143, 566, 453],
}

/** Beats that play out slowly get longer before the picture is taken (ms; 3200 otherwise). */
const WAIT = {
  "vectors-on-diagrams": 3500,
  "vector-proofs": 4500,
  "position-vectors": 3500,
  "vectors": 4200,
  "negative-enlargements": 5200,
  "two-transformations": 5200,
  "describing-transformations": 5200,
  "enlargements": 5200,
  "describing-rotations": 8200,
  "rotations": 7000,
  "slanted-mirror-lines": 8200,
  "reflections": 5200,
  "translations": 6200,
  "arcs-and-sectors": 4500,
  "surface-area": 6000,
  "dividing-decimals": 7000,
  "fractions-and-decimals": 6000,
  "recurring-decimals": 6000,
  "interest-growth-decay": 5200,
  "time-speed-rates": 4600,
  "negative-numbers": 5600,
  "ordering-numbers": 4400,
  "expanding-and-factorising": 3600,
  "solving-equations": 4600,
  "changing-the-subject": 4200,
  "simultaneous-equations": 4200,
  "inequalities": 4800,
  "factorising-further": 5400,
  "quadratic-equations": 4400,
  "algebraic-fractions": 4600,
  "indices-in-algebra": 4600,
  "equations-with-fractions": 4800,
  "sequences": 5200,
  "reading-cumulative-frequency": 6600,
  "tree-diagrams": 16000,
}

/** A way already gone along a diagram's lines, point by point (the lesson is about the way, not the empty net). */
const GONE = { "vectors-on-diagrams": ["O", "n10", "n11", "n21", "C"] }

const W = 1280, H = 800, SCALE = 2
const sleep = ms => new Promise(r => setTimeout(r, ms))

/** The box round the figure: below the phrase, above the next arrow, ignoring faint grid lines. */
async function figureBox(png) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const at = (x, y) => (y * info.width + x) * 3
  const b = at(640 * SCALE, 790 * SCALE), bg = [data[b], data[b + 1], data[b + 2]]
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1
  for (let y = 118 * SCALE; y < 735 * SCALE; y += 2) {
    for (let x = 0; x < info.width; x += 2) {
      const i = at(x, y)
      if (Math.max(Math.abs(data[i] - bg[0]), Math.abs(data[i + 1] - bg[1]), Math.abs(data[i + 2] - bg[2])) > 48) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  const pad = 44 * SCALE
  return [x0 - pad, y0 - pad, x1 + pad, y1 + pad]
}

/** Grow a box to 16:10 round its middle, kept inside the page. */
function cover([x0, y0, x1, y1]) {
  let w = x1 - x0, h = y1 - y0
  if (w / h < 1.6) w = h * 1.6
  else h = w / 1.6
  w = Math.min(w, W * SCALE)
  h = Math.min(h, H * SCALE)
  const left = Math.max(0, Math.min(W * SCALE - w, (x0 + x1) / 2 - w / 2))
  const top = Math.max(0, Math.min(H * SCALE - h, (y0 + y1) / 2 - h / 2))
  // rounded down, so the box never runs a pixel past the page
  const L = Math.floor(left), T = Math.floor(top)
  return { left: L, top: T, width: Math.min(Math.round(w), W * SCALE - L), height: Math.min(Math.round(h), H * SCALE - T) }
}

const only = process.argv.slice(2)
// "slug=beat" tries another beat for a lesson
for (const a of only) if (a.includes("=")) { const [sl, b] = a.split("="); PICKS[sl] = b }
const slugs = only.length ? only.map(a => a.split("=")[0]) : Object.keys(PICKS)
fs.mkdirSync(OUT, { recursive: true })
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
const page = await browser.newPage()
await page.setViewport({ width: W, height: H, deviceScaleFactor: SCALE })
for (const slug of slugs) {
  const id = PICKS[slug]
  if (!id) { console.log(`${slug}: not in PICKS`); continue }
  await page.goto(`${HOST}/learn/${slug}?debug&beat=1`, { waitUntil: "load" })
  await page.waitForFunction(() => window.__beatApi)
  const n = (await page.evaluate(() => window.__beatApi.beats.map(b => b.id))).indexOf(id) + 1
  if (!n) { console.log(`${slug}: no beat "${id}"`); continue }
  await page.goto(`${HOST}/learn/${slug}?debug&beat=${n}`, { waitUntil: "load" })
  await page.waitForFunction(() => document.querySelector("svg"))
  await sleep(WAIT[slug] ?? 3200)
  if (GONE[slug]) { await page.evaluate(w => { window.__beatScene.moves.road.path = w }, GONE[slug]); await sleep(1500) }
  // no buttons in a picture (the next arrow can sit just under a figure)
  await page.evaluate(() => document.querySelectorAll("button").forEach(b => { b.style.visibility = "hidden" }))
  // no words in a picture either: the phrase, its note, a question card and the way out are hidden too
  await page.evaluate(() => document.querySelectorAll("[class*=phraseWrap], [data-qcard], [class*=close], [class*=progress]").forEach(e => { e.style.visibility = "hidden" }))
  // a bare picture has no working either
  // working in a picture has no dark halo round its terms (it shows as boxes when the picture is close)
  await page.evaluate(() => document.querySelectorAll(".pl-eq-atom").forEach(e => { e.style.textShadow = "none" }))
  if (BARE.has(slug)) await page.evaluate(() => document.querySelectorAll("[data-working]").forEach(e => { e.style.visibility = "hidden" }))
  if (NO_AXES.has(slug)) await page.evaluate(() => document.querySelectorAll('[data-k^="gx-"], [data-k^="gy-"], [data-k="g-o"], [data-k="g-xn"], [data-k="g-yn"], [data-k^="gp-"], [data-k^="g-r"]').forEach(e => { e.style.visibility = "hidden" }))
  if (NO_WORDS.has(slug)) await page.evaluate(() => document.querySelectorAll('[data-k], .pl-eq-atom, line[stroke="#888780"], line[stroke="#3a3f45"]').forEach(e => { e.style.visibility = "hidden" }))
  if (NO_BOXES.has(slug)) await page.evaluate(() => document.querySelectorAll("svg rect, [data-k]").forEach(e => { e.style.visibility = "hidden" }))
  const png = await page.screenshot()
  const box = BY_HAND[slug] ? BY_HAND[slug].map(v => v * SCALE) : await figureBox(png)
  const file = path.join(OUT, `${slug}.webp`)
  await sharp(png).extract(cover(box)).resize(960, 600).webp({ quality: 82, effort: 6 }).toFile(file)
  console.log(`${slug}: beat ${n} (${id}), ${Math.round(fs.statSync(file).size / 1024)} KB`)
}
await browser.close()
