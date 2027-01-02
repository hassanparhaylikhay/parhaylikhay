/**
 * A page of ours to go on to, from an address someone else could have
 * written (`?next=`). Anything that leads off this site gives `fallback`.
 */
export function ownPath(next: string | null | undefined, origin: string, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/")) return fallback
  try {
    const url = new URL(next, origin)
    // "//other.site" and "/\\other.site" start with a slash and still leave
    return url.origin === new URL(origin).origin ? url.pathname + url.search + url.hash : fallback
  } catch {
    return fallback
  }
}

/** Was this request sent by a page of ours? A browser always says which site a form or script posted from. */
export function fromOurSite(req: Request): boolean {
  const from = req.headers.get("origin")
  if (!from) return true
  try { return new URL(from).host === req.headers.get("host") } catch { return false }
}
