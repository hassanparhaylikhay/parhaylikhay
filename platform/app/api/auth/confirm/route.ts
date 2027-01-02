import { ownPath } from "@/lib/own-path"
import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const next = new URL(ownPath(searchParams.get("next"), origin), origin)

  // PKCE flow — new Supabase publishable keys send ?code=
  const code = searchParams.get("code")
  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(next)
    }
  }

  // Legacy OTP flow — old anon keys send ?token_hash= + ?type=
  const token_hash = searchParams.get("token_hash")
  const type = searchParams.get("type") as "email" | null
  if (token_hash && type) {
    const supabase = await createClient()
    const { error } = await supabase.auth.verifyOtp({ type, token_hash })
    if (!error) {
      return NextResponse.redirect(next)
    }
  }

  return NextResponse.redirect(`${origin}/login?error=confirmation_failed`)
}
