import { startAnalytics } from "@/lib/analytics"

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com"

// Only on the sales demo page: lessons and student pages stay private. The
// root "/" rewrites server-side to /try, so on the client the pathname stays
// "/" for visitors who land on parhaylikhay.com.
if (typeof window !== "undefined" && KEY) {
  const p = window.location.pathname
  if (p === "/" || p === "/try" || p.startsWith("/try/")) void startAnalytics(KEY, HOST)
}
