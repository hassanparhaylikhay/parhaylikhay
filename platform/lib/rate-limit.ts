import { createHash } from "node:crypto"
import { createAdminClient } from "@/lib/supabase/admin"

/**
 * How often one visitor may do something. The count is kept in the database
 * (take_turn, migration 0003), so it holds across every server. If the
 * database does not answer, this server counts by itself.
 */
const here = new Map<string, { n: number; until: number }>()

function takeTurnHere(key: string, max: number, seconds: number): boolean {
  const now = Date.now()
  if (here.size > 5000) for (const [k, v] of here) if (v.until < now) here.delete(k)
  const was = here.get(key)
  const t = was && was.until > now ? was : { n: 0, until: now + seconds * 1000 }
  t.n++
  here.set(key, t)
  return t.n <= max
}

/** One more go for this visitor at `what`: may they have it? (at most `max` in `seconds`) */
export async function takeTurn(what: string, req: Request, max: number, seconds: number): Promise<boolean> {
  // (the address is set by Vercel, not by the visitor; only a fingerprint of it is kept)
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown"
  const key = `${what}:${createHash("sha256").update(`${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}${ip}`).digest("hex").slice(0, 32)}`
  if (!takeTurnHere(key, max, seconds)) return false
  try {
    const { data, error } = await createAdminClient().rpc("take_turn", { p_key: key, p_max: max, p_seconds: seconds })
    return error ? true : data !== false
  } catch {
    return true
  }
}
