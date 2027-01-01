#!/usr/bin/env node
/**
 * Runs the lesson tests against a production build of the site.
 *
 *   node tests/lessons/run.mjs quick          what CI runs on every push (under an hour there)
 *   node tests/lessons/run.mjs full           everything: play-throughs on desktop and phone,
 *                                             walkthroughs, fuzz, flicker (a few hours)
 *   node tests/lessons/run.mjs cold:pythagoras play:pythagoras ...   chosen jobs by name
 *   node tests/lessons/run.mjs list           the job names
 *
 * Options:
 *   --serve      build the site and start it on port 3124 first (skipped if it is already up)
 *   --no-build   with --serve, start the build that is already there
 *
 * HOST picks another server (for example HOST=https://parhaylikhay.com), and
 * CHROME_PATH another browser. A job passes when its script exits cleanly and
 * prints its pass line; a failing job prints the end of its output.
 */

import { spawn } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, "../..")
const HOST = (process.env.HOST || "http://localhost:3124").replace(/\/$/, "")
const LOGS = path.join(os.tmpdir(), "lesson-tests", "logs")
fs.mkdirSync(LOGS, { recursive: true })

const LESSONS = [
  ["triangle", "angles-in-a-triangle"],
  ["polygons", "angles-in-polygons"],
  ["angles", "angles"],
  ["circle-1", "circle-theorems-1"],
  ["circle-2", "circle-theorems-2"],
  ["circle-3", "circle-theorems-3"],
  ["pythagoras", "pythagoras"],
  ["trig", "trigonometry"],
  ["trig-why", "why-trig-works"],
  ["trig-angles", "trigonometry-angles"],
  ["sine-rule", "sine-rule"],
  ["cosine-rule", "cosine-rule"],
  ["triangle-area", "triangle-area"],
  ["pythagoras-3d", "pythagoras-3d"],
  ["angles-3d", "angles-3d"],
  ["bearings", "bearings"],
  ["scale-drawings", "scale-drawings"],
  ["drawing-bearings", "drawing-bearings"],
  ["bearings-triangles", "bearings-triangles"],
  ["similar", "similar-shapes"],
  ["similar-vol", "similar-areas-volumes"],
  ["terms", "naming-shapes"],
  ["solids", "solids-and-nets"],
  ["sym", "symmetry"],
  ["planes", "symmetry-of-solids"],
  ["measure", "measuring-angles"],
  ["construct", "constructing-triangles"],
  ["nets", "drawing-nets"],
  ["units", "units-of-measure"],
  ["perimeter", "perimeter-and-area"],
  ["circles", "circles"],
  ["sectors", "arcs-and-sectors"],
  ["volume", "volume-of-prisms"],
  ["surface", "surface-area"],
  ["decimals", "decimals"],
  ["order-decimals", "ordering-decimals"],
  ["add-decimals", "adding-decimals"],
  ["mul-decimals", "multiplying-decimals"],
  ["div-decimals", "dividing-decimals"],
  ["frac-decimals", "fractions-and-decimals"],
  ["rec-decimals", "recurring-decimals"],
  ["cones", "pyramids-cones-spheres"],
  ["compound", "compound-solids"],
  ["factors", "factors-multiples-primes"],
  ["primes", "prime-factors"],
  ["hcf", "hcf-and-lcm"],
  ["fractions", "fractions"],
  ["addfrac", "adding-fractions"],
  ["mulfrac", "multiplying-fractions"],
  ["powers", "powers-and-roots"],
  ["indices", "indices"],
  ["types", "types-of-number"],
  ["rounding", "rounding-and-estimating"],
  ["stdform", "standard-form"],
  ["surds", "surds"],
  ["bounds", "limits-of-accuracy"],
  ["percent", "percentages"],
  ["ratio", "ratio-and-proportion"],
  ["interest", "interest-growth-decay"],
  ["time", "time-speed-rates"],
  ["sets", "sets"],
  ["negative", "negative-numbers"],
  ["oporder", "order-of-operations"],
  ["ordering", "ordering-numbers"],
  ["algebra", "algebra-basics"],
  ["expand", "expanding-and-factorising"],
  ["equations", "solving-equations"],
  ["ineq", "inequalities"],
  ["simul", "simultaneous-equations"],
  ["subject", "changing-the-subject"],
  ["factor2", "factorising-further"],
  ["quadeq", "quadratic-equations"],
  ["algfrac", "algebraic-fractions"],
  ["algind", "indices-in-algebra"],
  ["fraceq", "equations-with-fractions"],
  ["seq", "sequences"],
  ["prop", "proportion"],
  ["travel", "travel-graphs"],
  ["sorting", "sorting-data"],
  ["bars", "bar-charts"],
  ["pie", "pie-charts"],
  ["averages", "mean-median-mode"],
  ["tables", "averages-from-a-table"],
  ["grouped", "estimating-the-mean"],
  ["scatter", "scatter-diagrams"], ["cumfreq", "cumulative-frequency"], ["cumread", "reading-cumulative-frequency"], ["hist", "histograms"], ["compare", "comparing-data"],
  ["chance", "probability"],
  ["whole", "probabilities-add-up-to-1"],
  ["trials", "relative-frequency"],
  ["pairs", "possibility-diagrams"],
  ["vennp", "probability-from-venn-diagrams"],
  ["ptree", "tree-diagrams"],
  ["noback", "without-replacement"],
  ["picks", "picking-two-or-three"],
  ["probalg", "probability-with-algebra"],
  ["translate", "translations"],
  ["speed", "speed-time-graphs"],
  ["graphs", "graphs-of-functions"],
  ["sketch", "sketching-curves"],
  ["funcs", "functions"],
  ["gradient", "coordinates-and-gradient"],
  ["length", "length-and-midpoint"],
  ["lineeq", "equation-of-a-line"],
  ["perp", "parallel-and-perpendicular"],
  ["regions", "regions-and-inequalities"],
  ["reflect", "reflections"],
  ["slant", "slanted-mirror-lines"],
  ["rotate", "rotations"],
  ["turns", "describing-rotations"],
  ["enlarge", "enlargements"],
  ["neggrow", "negative-enlargements"],
  ["describe", "describing-transformations"],
  ["two", "two-transformations"],
  ["vectors", "vectors"],
  ["position", "position-vectors"],
  ["routes", "vectors-on-diagrams"],
  ["proofs", "vector-proofs"],
]

/** Unit 7: the hand moves things on the plane all the time, so the motion check runs on every one of them. */
const MOVES = ["translate", "reflect", "slant", "rotate", "turns", "enlarge", "neggrow", "describe", "two", "vectors", "position", "routes", "proofs"]
/** The lessons whose exam questions are worked on the open board. */
const OPEN = ["algebra", "expand", "equations", "ineq", "fraceq", "subject", "simul", "quadeq", "factor2", "algfrac", "algind", "prop", "funcs", "sketch", "seq", "travel", "speed", "graphs", "perp", "regions", "length", "lineeq"]

/** Lessons with a board of their own and the open board for their exam questions and check. */
const TWO = ["angles", "triangle", "polygons", "circle-1", "circle-2", "circle-3", "pythagoras", "units", "perimeter", "circles", "sectors", "volume", "surface", "cones", "compound", "trig", "trig-angles", "sine-rule", "cosine-rule", "triangle-area", "bearings-triangles", "pythagoras-3d", "angles-3d", "similar", "similar-vol", "bearings", "scale-drawings", "drawing-bearings", "measure", "construct", "terms", "solids", "planes", "sym", "nets"]

const noPageErrors = out => !/PAGEERROR/.test(out)
const PASS = {
  cold: out => /problems: none/.test(out) && /errors: none/.test(out),
  walk: out => /problems: none/.test(out) && /errors: none/.test(out),
  play: out => /done, 0 mismatches/.test(out) && noPageErrors(out),
  fuzzOld: out => /\d+ checks, 0 failures/.test(out) && /page errors: 0/.test(out),
  fuzz: out => /\d+ checks, 0 problems/.test(out) && /errors: none/.test(out),
}

/** Every job: a script, its settings, and how to tell it passed. `solo` jobs time things and run alone. */
const JOBS = []
for (const [short, slug] of LESSONS) {
  JOBS.push({ name: `cold:${short}`, script: "cold.cjs", env: { LESSON: slug, WAIT: "900" }, pass: PASS.cold })
  JOBS.push({ name: `walk:${short}`, script: "walk.cjs", env: { LESSON: slug }, pass: PASS.walk, solo: true })
  JOBS.push({ name: `play:${short}`, script: `play-${short}.cjs`, env: {}, pass: PASS.play })
  JOBS.push({ name: `play-phone:${short}`, script: `play-${short}.cjs`, env: { TOUCH: "1", W: "390", H: "844" }, pass: PASS.play })
  // the open board's lessons, played by a student who writes a wrong line first at every step (on a clock of the test's own)
  if (OPEN.includes(short)) {
    JOBS.push({ name: `slips:${short}`, script: `play-${short}.cjs`, env: { FAST: "1", SLIPS: "1" }, pass: PASS.play })
    JOBS.push({ name: `slips-phone:${short}`, script: `play-${short}.cjs`, env: { FAST: "1", SLIPS: "1", TOUCH: "1", W: "390", H: "664" }, pass: PASS.play })
    // every key of the open board's keypads is on the screen of a narrow phone (travel graphs are read and drawn: no question there has one)
    if (short !== "travel") JOBS.push({ name: `pads:${short}`, script: "pads.cjs", env: { LESSON: slug }, pass: out => /[1-9]\d* keypads, 0 with a key off/.test(out) })
  }
  if (TWO.includes(short)) {
    JOBS.push({ name: `slips:${short}`, script: `play-${short}.cjs`, env: { FAST: "1", SLIPS: "1" }, pass: PASS.play })
    JOBS.push({ name: `slips-phone:${short}`, script: `play-${short}.cjs`, env: { FAST: "1", SLIPS: "1", TOUCH: "1", W: "390", H: "664" }, pass: PASS.play })
  }
  // the trig lessons share one fuzz script, told which lesson by LESSON
  // the 3D lessons share one too
  const fuzz = short.startsWith("trig") ? { script: "fuzz-trig.cjs", env: { LESSON: slug } } : short.endsWith("-3d") || short === "solids" || short === "planes" || short === "nets" || short === "units" || short === "volume" || short === "surface" || short === "cones" || short === "compound" ? { script: "fuzz-3d.cjs", env: { LESSON: slug } } : ["bearings", "scale-drawings", "drawing-bearings", "measure", "construct"].includes(short) ? { script: "fuzz-bearings.cjs", env: { LESSON: slug } } : short.startsWith("similar") ? { script: "fuzz-similar.cjs", env: { LESSON: slug } } : short.endsWith("decimals") ? { script: "fuzz-decimals.cjs", env: { LESSON: slug } } : short.startsWith("terms") || short === "sym" || short === "perimeter" || short === "circles" || short === "sectors" ? { script: "fuzz-terms.cjs", env: { LESSON: slug } } : ["factors", "primes", "hcf", "fractions", "addfrac", "mulfrac", "powers", "indices", "types", "rounding", "stdform", "surds", "bounds", "percent", "ratio", "interest", "time", "sets", "negative", "oporder", "ordering", "algebra", "expand", "equations", "ineq", "simul", "subject", "factor2", "quadeq", "algfrac", "algind", "fraceq", "seq", "prop", "travel", "speed", "graphs", "sketch", "funcs", "gradient", "length", "lineeq", "perp", "regions", "length"].includes(short) ? { script: "fuzz-number.cjs", env: { LESSON: slug } } : { script: `fuzz-${short}.cjs`, env: {} }
  JOBS.push({ name: `fuzz:${short}`, ...fuzz, pass: short === "triangle" || short === "polygons" ? PASS.fuzzOld : PASS.fuzz })
  // the number board's lessons: every frame at the height a phone's browser leaves (a graph is drawn, a card cuts nothing)
  if (fuzz.script === "fuzz-number.cjs") JOBS.push({ name: `fits:${short}`, script: "fits.cjs", env: { LESSON: slug }, pass: out => /\d+ frames, .* 0 problems/.test(out) && /errors: none/.test(out) })
  // a fraction in the working moves in one piece
  JOBS.push({ name: `fractions:${short}`, script: "fractions.cjs", env: { LESSON: slug }, pass: out => /looks at a fraction, 0 problems/.test(out) && /errors: none/.test(out) })
  // the coordinate plane lessons and the open board's: nothing skips between beats, or while a point is dragged
  if (["gradient", "length", "lineeq", "perp", "regions", ...OPEN, ...MOVES].includes(short)) JOBS.push({ name: `motion:${short}`, script: "motion.cjs", env: { LESSON: slug }, pass: out => /steps between beats, 0 problems/.test(out) })
}
JOBS.push({ name: "cards", script: "cards.cjs", env: {}, pass: out => /all good/.test(out) })
JOBS.push({ name: "note", script: "note.cjs", env: {}, pass: out => (out.match(/ OK$/gm) || []).length >= 3 && !/OVERLAP/.test(out) })
JOBS.push({ name: "near-miss", script: "near-miss.cjs", env: {}, pass: out => /near miss: ok/.test(out) })
JOBS.push({ name: "nav", script: "nav.cjs", env: {}, pass: out => /all good/.test(out) })
JOBS.push({ name: "overshoot", script: "overshoot.cjs", env: {}, pass: out => /overshoot: ok/.test(out) && /errors: none/.test(out) })
JOBS.push({ name: "o-letter", script: "o-letter.cjs", env: {}, pass: out => /flicks/.test(out) && !/\b[1-9]\d* flicks/.test(out) })
JOBS.push({ name: "right-mark", script: "right-mark.cjs", env: {}, pass: out => /side changes/.test(out) && !/\b[1-9]\d* side changes/.test(out) })
// the open board: its judge on its own, then the board played by students of every kind (desktop, and a phone in a browser)
JOBS.push({ name: "open-line", script: "open-line.mjs", env: {}, pass: out => /\d+ checks, 0 problems/.test(out) })
// every open question of every lesson, by a student without a browser, and all it says measured on a phone
JOBS.push({ name: "open-sim", script: "open-sim.mjs", env: {}, pass: out => /\d+ checks, 0 problems/.test(out) })
JOBS.push({ name: "green", script: "green.mjs", env: {}, pass: out => /every right box turns green/.test(out) })
// two equations: random lines for a random pair, judged against the pair itself
JOBS.push({ name: "open-pair", script: "open-pair.mjs", env: {}, pass: out => /\d+ checks, 0 problems/.test(out) })
JOBS.push({ name: "phrases", script: "phrases.cjs", env: {}, pass: out => /\d+ phrases, 0 too long/.test(out) })
// a lesson left halfway is carried on with
for (const phone of [false, true]) JOBS.push({ name: phone ? "place-phone" : "place", script: "place.cjs", env: phone ? { TOUCH: "1" } : {}, pass: PASS.fuzz })
for (const part of ["right", "slips", "hints", "wrong", "edit", "random"]) for (const phone of [false, true])
  JOBS.push({ name: `${phone ? "open-phone" : "open"}:${part}`, script: "open-board.cjs", env: { PART: part, ...(phone ? { TOUCH: "1" } : {}), ...(/edit|random/.test(part) ? {} : { FAST: "1" }) }, pass: PASS.fuzz })
// an answer typed, got wrong and put right, in the algebra and graph lessons
for (const part of ["numbers", "lines", "boxes", "steps", "bars"]) for (const phone of [false, true])
  JOBS.push({ name: `${phone ? "edit-phone" : "edit"}:${part}`, script: "edit.cjs", env: { PART: part, ...(phone ? { TOUCH: "1" } : {}) }, pass: PASS.fuzz })
JOBS.push({ name: "flash", script: "flash.cjs", env: {}, pass: out => /\d+ checks, 0 wrong/.test(out) })

const SUITES = {
  quick: JOBS.filter(j => /^(cold|fits|fractions|slips-phone|pads):/.test(j.name) || ["cards", "note", "near-miss", "nav", "overshoot", "o-letter", "right-mark", "open-line", "open-sim", "green", "open-pair", "phrases", "place-phone", "open:hints", "open-phone:right", "open-phone:slips", "open-phone:wrong", "open-phone:edit", "edit:numbers", "edit-phone:lines", "edit-phone:boxes", "edit-phone:steps", "edit:bars", "edit-phone:bars"].includes(j.name)),
  full: JOBS,
}

// ── the site ─────────────────────────────────────────────────────────────

async function up() {
  try { const r = await fetch(`${HOST}/learn/angles`); return r.ok } catch { return false }
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd: ROOT, stdio: "inherit", ...opts })
    p.on("exit", code => (code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(" ")} exited with ${code}`))))
  })
}

async function serve(build) {
  if (await up()) { console.log(`Using the site already running at ${HOST}`); return null }
  if (build) { console.log("Building the site..."); await run("npx", ["next", "build"]) }
  console.log("Starting the site on port 3124...")
  const server = spawn("npx", ["next", "start", "-p", "3124"], { cwd: ROOT, stdio: "ignore", detached: true })
  for (let i = 0; i < 120; i++) {
    if (await up()) return server
    await new Promise(r => setTimeout(r, 500))
  }
  throw new Error("The site did not start")
}

// ── the jobs ─────────────────────────────────────────────────────────────

function runJob(job) {
  return new Promise(resolve => {
    const t0 = Date.now()
    const log = path.join(LOGS, `${job.name.replace(/:/g, "-")}.log`)
    const p = spawn(process.execPath, [path.join(HERE, job.script)], { cwd: ROOT, env: { ...process.env, HOST, ...job.env } })
    let out = ""
    p.stdout.on("data", d => { out += d })
    p.stderr.on("data", d => { out += d })
    const timer = setTimeout(() => { out += "\nTIMED OUT"; p.kill("SIGKILL") }, 25 * 60 * 1000)
    p.on("exit", code => {
      clearTimeout(timer)
      fs.writeFileSync(log, out)
      const ok = code === 0 && job.pass(out)
      resolve({ job, ok, secs: Math.round((Date.now() - t0) / 1000), out, log })
    })
  })
}

async function runAll(jobs, width) {
  const results = []
  const report = r => {
    console.log(`${r.ok ? "  pass" : "  FAIL"}  ${r.job.name.padEnd(24)} ${String(r.secs).padStart(4)}s`)
    if (!r.ok) console.log(r.out.trim().split("\n").slice(-25).map(l => "        " + l).join("\n") + `\n        (full log: ${r.log})`)
    results.push(r)
  }
  const shared = jobs.filter(j => !j.solo)
  const queue = [...shared]
  await Promise.all(Array.from({ length: Math.min(width, queue.length) }, async () => {
    while (queue.length) report(await runJob(queue.shift()))
  }))
  // jobs that time things run one at a time, with nothing else loading the machine
  for (const j of jobs.filter(j => j.solo)) report(await runJob(j))
  return results
}

// ── main ─────────────────────────────────────────────────────────────────

const args = process.argv.slice(2)
const names = args.filter(a => !a.startsWith("--"))
if (!names.length || names[0] === "list") {
  console.log("Suites: quick, full\nJobs:\n" + JOBS.map(j => "  " + j.name).join("\n"))
  process.exit(0)
}
const chosen = []
for (const n of names) {
  if (SUITES[n]) chosen.push(...SUITES[n])
  else {
    const j = JOBS.find(x => x.name === n)
    if (!j) { console.error(`No job or suite called ${n}. Try: node tests/lessons/run.mjs list`); process.exit(2) }
    chosen.push(j)
  }
}

// --part=2/4: the second of four shares, each with as many jobs of every kind (GitHub runs them side by side)
const part = args.find(a => a.startsWith("--part="))?.slice(7).split("/").map(Number)
if (part) {
  const seen = {}, kind = j => j.name.split(":")[0]
  chosen.splice(0, chosen.length, ...chosen.filter(j => { const k = names.includes("full") || /:/.test(j.name) ? kind(j) : "one"; seen[k] = (seen[k] ?? -1) + 1; return seen[k] % part[1] === part[0] - 1 }))
}

let server = null
if (args.includes("--serve")) server = await serve(!args.includes("--no-build"))
else if (!(await up())) { console.error(`Nothing is running at ${HOST}. Start the site, or add --serve.`); process.exit(2) }

console.log(`Running ${chosen.length} jobs against ${HOST}`)
const t0 = Date.now()
const results = await runAll(chosen, Number(process.env.WIDTH || 3))
const failed = results.filter(r => !r.ok)
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed, ${Math.round((Date.now() - t0) / 60000)} min`)
if (server) process.kill(-server.pid)
process.exit(failed.length ? 1 : 0)
