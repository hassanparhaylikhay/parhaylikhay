#!/usr/bin/env node
/**
 * The site around the lessons: what each page lets a browser load, links that
 * may not lead off the site, the form on the front page, and that nothing a
 * page needs is refused by its own rules.
 *
 *   npm run test:site        against the built site on port 3124 (HOST picks another)
 */
import fs from "node:fs"
import path from "node:path"
import { createRequire } from "node:module"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const need = createRequire(path.join(ROOT, "package.json"))
const { CHROME, HOST, close } = need("./tests/lessons/lib.cjs")
const puppeteer = need("puppeteer-core")
const { ownPath } = await import(pathToFileURL(path.join(ROOT, "lib/own-path.ts")).href)

let checks = 0
const wrong = []
const check = (what, ok) => { checks++; if (!ok) wrong.push(what) }

// ── links that came from someone else ────────────────────────────────────
const US = "https://parhaylikhay.com"
for (const [next, want] of [
  ["/learn", "/learn"], ["/learn/angles?beat=3#x", "/learn/angles?beat=3#x"], [null, "/dashboard"], ["", "/dashboard"],
  ["@evil.example", "/dashboard"], [".evil.example", "/dashboard"], ["//evil.example", "/dashboard"], ["/\\evil.example", "/dashboard"], ["/\t/evil.example", "/dashboard"],
  ["https://evil.example", "/dashboard"], ["javascript:alert(1)", "/dashboard"], ["/%2f%2fevil.example", "/%2f%2fevil.example"],
]) check(`after login, next=${JSON.stringify(next)} goes to ${ownPath(next, US)}`, ownPath(next, US) === want && new URL(ownPath(next, US), US).origin === US)

const get = (p, o = {}) => fetch(HOST + p, { redirect: "manual", ...o })
const failed = await get("/api/auth/confirm?code=x&next=//evil.example")
check(`a login link that fails goes to ${failed.headers.get("location")}`, new URL(failed.headers.get("location") ?? "x:").pathname === "/login")

// ── what each page says about itself ─────────────────────────────────────
for (const p of ["/", "/learn", "/learn/angles", "/login", "/signup"]) {
  const r = await get(p), csp = r.headers.get("content-security-policy") ?? ""
  check(`${p} opens`, r.status === 200)
  check(`${p} may only be framed by us`, /frame-ancestors 'self'/.test(csp) && r.headers.get("x-frame-options") === "SAMEORIGIN")
  check(`${p} loads scripts only from us`, /default-src 'self'/.test(csp) && !/jsdelivr|unsafe-eval/.test(csp))
  check(`${p} has the other headers`, r.headers.get("x-content-type-options") === "nosniff" && !!r.headers.get("referrer-policy") && !!r.headers.get("permissions-policy") && !r.headers.get("x-powered-by"))
}
check("a lesson that does not exist is a 404", (await get("/learn/no-such-lesson")).status === 404)
check("the dashboard asks for a login", /\/login$/.test((await get("/dashboard")).headers.get("location") ?? ""))

// ── the front page form ──────────────────────────────────────────────────
// (a new visitor each time this runs, so that one run never uses up the next one's tries)
const visitor = `test-${Date.now()}`
const good = { name: "Test", role: "Student", email: "test@example.com", whatsapp: "1" }
const post = (body, h = {}) => get("/api/try-signup", { method: "POST", headers: { "Content-Type": "application/json", "x-real-ip": visitor, ...h }, body: typeof body === "string" ? body : JSON.stringify(body) })
check("the form: another site may not post", (await post(good, { origin: "https://evil.example" })).status === 403)
check("the form: a page with no site may not post", (await post(good, { origin: "null" })).status === 403)
check("the form: broken text", (await post("{")).status === 400)
check("the form: not an object", (await post("7")).status === 400)
check("the form: something missing", (await post({ ...good, whatsapp: "" })).status === 400)
check("the form: a made-up role", (await post({ ...good, role: "Admin" })).status === 400)
check("the form: not an email", (await post({ ...good, email: "test" })).status === 400)
check("the form: far too long", (await post({ ...good, name: "x".repeat(5000) })).status === 413)
let last = 0
for (let i = 0; i < 9; i++) last = (await post("{", { "x-real-ip": `${visitor}-b` })).status
check("the form: too many tries", last === 429)

// ── nothing a page needs is refused ──────────────────────────────────────
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] })
const widgets = fs.readdirSync(path.join(ROOT, "public/widgets")).filter(f => f.endsWith(".html")).map(f => `/widgets/${f}`)
const lessons = ["angles", "circle-theorems-2", "sine-rule", "pythagoras-3d", "bearings", "similar-shapes", "naming-shapes", "decimals", "angles-in-polygons", "trigonometry", "pythagoras", "equation-of-a-line", "translations"].map(l => `/learn/${l}`)
const queue = ["/", "/learn", "/login", "/signup", "/landing.html", "/embed-circle.html", ...lessons, ...widgets]
const opened = queue.length
// (first, that a script from another site is refused, and that this test would notice)
{
  const page = await browser.newPage()
  const said = []
  page.on("console", m => said.push(m.text()))
  await page.goto(`${HOST}/learn`, { waitUntil: "load" })
  const ran = await page.evaluate(() => new Promise(r => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"; s.onload = () => r(true); s.onerror = () => r(false); document.head.append(s) }))
  const sent = await page.evaluate(() => fetch("https://example.com/", { mode: "no-cors" }).then(() => true, () => false))
  check("a script from another site is refused", !ran && said.some(t => /Content Security Policy|Refused to/i.test(t)))
  check("nothing can be sent to another site", !sent)
  await page.close()
}
await Promise.all(Array.from({ length: 5 }, async () => {
  const page = await browser.newPage()
  let refused = []
  page.on("console", m => { if (/Content Security Policy|Refused to/i.test(m.text())) refused.push(m.text().slice(0, 200)) })
  page.on("pageerror", e => refused.push(`error: ${e.message.slice(0, 160)}`))
  while (queue.length) {
    const p = queue.shift()
    refused = []
    try {
      await page.goto(HOST + p, { waitUntil: "load", timeout: 30000 })
      await new Promise(r => setTimeout(r, p.startsWith("/widgets") ? 150 : 900))
    } catch (e) { refused.push(`did not open: ${e.message.slice(0, 100)}`) }
    check(`${p}: ${refused[0]}`, !refused.length)
  }
}))
await close(browser)

console.log(`${opened} pages opened, ${checks} checks, ${wrong.length} wrong`)
for (const w of wrong.slice(0, 30)) console.log("  " + w)
process.exit(wrong.length ? 1 : 0)
