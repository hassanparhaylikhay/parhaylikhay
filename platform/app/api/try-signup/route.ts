import { NextResponse } from "next/server"
import { fromOurSite } from "@/lib/own-path"
import { takeTurn } from "@/lib/rate-limit"
import { createAdminClient } from "@/lib/supabase/admin"

/**
 * POST /api/try-signup
 *
 * Saves the form on the front page to the `try_signups` table. It says so
 * only when it is saved: the form then keeps what was typed and asks the
 * visitor to try again. What they typed is never written to the logs.
 */
const ALLOWED_ROLES = new Set([
  "Student",
  "Parent",
  "Teacher",
  "School admin",
  "Tutor",
  "Other",
])

const no = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status })

export async function POST(req: Request) {
  if (!fromOurSite(req)) return no("Not allowed", 403)
  if (!(await takeTurn("try-signup", req, 8, 600))) return no("Too many tries. Please wait a few minutes.", 429)

  let body: Record<string, unknown>
  try {
    const text = await req.text()
    if (text.length > 4000) return no("Too long", 413)
    const json: unknown = JSON.parse(text)
    if (!json || typeof json !== "object") return no("Invalid JSON", 400)
    body = json as Record<string, unknown>
  } catch {
    return no("Invalid JSON", 400)
  }

  const field = (k: string, max: number) => (typeof body[k] === "string" ? (body[k] as string).trim().slice(0, max) : "")
  const name = field("name", 80), role = field("role", 40), email = field("email", 120).toLowerCase(), whatsapp = field("whatsapp", 40)

  if (!name || !role || !email || !whatsapp) return no("Missing required field", 400)
  if (!ALLOWED_ROLES.has(role)) return no("Invalid role", 400)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return no("Invalid email", 400)

  try {
    const supabase = createAdminClient()
    // (sent twice, or sent again by a browser that could not get through before: kept once)
    const { data: had } = await supabase.from("try_signups").select("email").eq("email", email).eq("whatsapp", whatsapp).limit(1)
    if (had?.length) return NextResponse.json({ ok: true })
    const { error } = await supabase.from("try_signups").insert({ name, role, email, whatsapp })
    if (!error) return NextResponse.json({ ok: true })
    console.error("[try-signup] not saved:", error.code, error.message)
  } catch (e) {
    console.error("[try-signup] not saved:", e instanceof Error ? e.name : "unknown")
  }
  return no("Not saved", 503)
}
