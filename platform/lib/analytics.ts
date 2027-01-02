import type { PostHog } from "posthog-js"

type Props = Record<string, unknown>

/**
 * Analytics for the front page only. The tool is fetched when that page
 * starts it, so lessons never load it. What happens before it is ready is
 * kept and sent once it is.
 */
let ready: PostHog | null = null
let started = false
const waiting: [string, Props | undefined][] = []

export async function startAnalytics(key: string, host: string) {
  if (started) return
  started = true
  try {
    const { default: posthog } = await import("posthog-js")
    posthog.init(key, {
      api_host: host,
      capture_pageview: true,
      capture_pageleave: true,
      autocapture: true,
      person_profiles: "identified_only",
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: "input,textarea,select",
      },
    })
    ready = posthog
    for (const [event, props] of waiting.splice(0)) posthog.capture(event, props)
  } catch {
    // never break the page on analytics
  }
}

export function capture(event: string, props?: Props) {
  if (!started) return
  if (!ready) { if (waiting.length < 50) waiting.push([event, props]); return }
  try { ready.capture(event, props) } catch { /* never break the page on analytics */ }
}
