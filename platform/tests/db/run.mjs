#!/usr/bin/env node
/**
 * Runs every migration, in order, on an empty Postgres in memory, and checks
 * who can read and write what: a visitor with no account, a signed-in
 * student, another student, and the server.
 *
 *   npm run test:db
 *
 * Supabase's own parts that the migrations lean on (its roles, the auth
 * schema, and the rights it gives new tables) are set up here first.
 */
import { PGlite } from "@electric-sql/pglite"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../supabase/migrations")
const A = "00000000-0000-0000-0000-00000000000a", B = "00000000-0000-0000-0000-00000000000b"

const db = new PGlite()
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  insert into auth.users values ('${A}', 'a@example.com'), ('${B}', 'b@example.com');
`)

const files = fs.readdirSync(DIR).filter(f => f.endsWith(".sql")).sort()
// (twice: a file that has been run before does no harm)
for (const f of [...files, ...files]) await db.exec(fs.readFileSync(path.join(DIR, f), "utf8"))

let checks = 0
const wrong = []
const check = (what, ok) => { checks++; if (!ok) wrong.push(what) }
/** Runs something as one of them. Gives its rows, or "refused". */
async function as(role, user, sql) {
  await db.exec("begin")
  try {
    await db.exec(`select set_config('request.jwt.claim.sub', '${user ?? ""}', true); set local role ${role}`)
    const r = await db.query(sql)
    await db.exec("commit")
    return r.rows
  } catch (e) {
    await db.exec("rollback")
    if (!/permission denied|row-level security/.test(e.message)) throw e
    return "refused"
  }
}
const visitor = sql => as("anon", null, sql), a = sql => as("authenticated", A, sql), b = sql => as("authenticated", B, sql), server = sql => as("service_role", null, sql)
const none = r => r === "refused" || r.length === 0

// every table has row level security on
const open = await db.query("select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity")
check(`tables without row level security: ${open.rows.map(r => r.relname).join(", ")}`, open.rows.length === 0)

// the front page form: only the server
const form = "insert into public.try_signups (name, role, email, whatsapp) values ('N', 'Student', 'n@example.com', '1') returning id"
check("the server saves the form", (await server(form)).length === 1)
for (const [who, run] of [["a visitor", visitor], ["a student", a]]) {
  check(`${who} cannot write the form's table`, await run(form) === "refused")
  check(`${who} cannot read the form's table`, none(await run("select * from public.try_signups")))
  check(`${who} cannot read the counts`, none(await run("select * from public.turns")))
  check(`${who} cannot use up someone's turns`, await run("select public.take_turn('k', 1, 60)") === "refused")
}

// so many goes, and then again once the time is up
const go = async () => (await server("select public.take_turn('x', 2, 60) as ok"))[0].ok
check("two goes, and the third is refused", await go() && await go() && !(await go()))
await db.exec("update public.turns set until = now() - interval '1 second' where key = 'x'")
check("a new count starts once the time is up", await go())

// progress in the old lesson mode: each student their own
const put = id => `insert into public.lesson_mode_progress (user_id, lesson_id, state) values ('${id}', 'l', '{}') returning lesson_id`
check("a student saves their own progress", (await a(put(A))).length === 1)
check("a student cannot save as another", await b(put(A)) === "refused")
check("a student cannot read another's progress", none(await b("select * from public.lesson_mode_progress")))
check("a student cannot change another's progress", none(await b("update public.lesson_mode_progress set state = '{\"x\":1}' returning lesson_id")))
check("a student cannot give their row to another", await a(`update public.lesson_mode_progress set user_id = '${B}' returning lesson_id`) === "refused")
check("a visitor reads no progress", none(await visitor("select * from public.lesson_mode_progress")))

console.log(`${files.length} migrations, ${checks} checks, ${wrong.length} wrong`)
for (const w of wrong) console.log("  " + w)
process.exit(wrong.length ? 1 : 0)
