/**
 * Lets Node load the lesson files as they are, without a browser or a build:
 * imports without ".ts", .tsx turned into plain JavaScript, stylesheets as
 * empty objects. Import this first, then `await import(beatsFile("equations"))`.
 */
import { createRequire, registerHooks } from "node:module"
import { existsSync, readFileSync } from "node:fs"
import { fileURLToPath, pathToFileURL } from "node:url"
import path from "node:path"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const need = createRequire(path.join(ROOT, "package.json")), ts = need("typescript")

registerHooks({
  resolve(spec, ctx, next) {
    if (/\.css$/.test(spec)) return { url: "data:text/javascript,export default new Proxy({}, { get: (_, k) => String(k) })", shortCircuit: true }
    if (/^(\.\.?|@)\//.test(spec) && ctx.parentURL?.startsWith("file:")) {
      const base = spec.startsWith("@/") ? path.join(ROOT, spec.slice(2)) : path.resolve(path.dirname(fileURLToPath(ctx.parentURL)), spec)
      for (const e of ["", ".ts", ".tsx", "/index.ts"]) if (existsSync(base + e) && /\.(ts|tsx|mjs|js|json)$/.test(base + e)) return { url: pathToFileURL(base + e).href, shortCircuit: true }
    }
    return next(spec, ctx)
  },
  load(url, ctx, next) {
    if (!/\.tsx$/.test(url)) return next(url, ctx)
    const f = fileURLToPath(url)
    const out = ts.transpileModule(readFileSync(f, "utf8"), { fileName: f, compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } })
    return { format: "module", source: out.outputText, shortCircuit: true }
  },
})

export const NUMBER = path.join(ROOT, "components/beats/number")
export const numberFile = name => pathToFileURL(path.join(NUMBER, `${name}.ts`)).href
export const katex = need("katex")
/** Any lesson file, by its path. */
export const fileAt = f => pathToFileURL(f).href
