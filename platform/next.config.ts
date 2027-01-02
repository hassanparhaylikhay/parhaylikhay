import type { NextConfig } from "next"
import path from "node:path"

const dev = process.env.NODE_ENV !== "production"
const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const POSTHOG = "https://us.i.posthog.com https://us-assets.i.posthog.com"

/**
 * What a page may load, and from where. Anything not named here is refused
 * by the browser, so a script slipped into a page cannot be fetched from
 * another site, or send anything to one. Our pages are built ahead of time,
 * so their own small scripts are allowed by 'unsafe-inline' (a nonce needs a
 * page built for each visitor).
 */
const rules = (more: { script?: string; style?: string; font?: string; connect?: string; framedBy?: string } = {}) =>
  [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://us-assets.i.posthog.com ${more.script ?? ""}`,
    `style-src 'self' 'unsafe-inline' ${more.style ?? ""}`,
    `font-src 'self' data: ${more.font ?? ""}`,
    "img-src 'self' data: blob:",
    `connect-src 'self' ${SUPABASE} ${SUPABASE.replace(/^http/, "ws")} ${POSTHOG} ${dev ? "ws:" : ""} ${more.connect ?? ""}`,
    "worker-src 'self' blob:",
    "frame-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(more.framedBy ? [`frame-ancestors ${more.framedBy}`] : []),
  ].map(r => r.replace(/\s+/g, " ").trim()).join("; ")

// The widgets are pages of their own that take KaTeX and the fonts from a CDN. They hold nothing private, and other sites may show them in a frame.
const CDN = "https://cdn.jsdelivr.net"
const widgetRules = rules({ script: CDN, style: `${CDN} https://fonts.googleapis.com`, font: `${CDN} https://fonts.gstatic.com`, connect: CDN })

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ],
      },
      {
        source: "/((?!widgets/|embed-|landing).*)",
        headers: [
          { key: "Content-Security-Policy", value: rules({ framedBy: "'self'" }) },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      { source: "/(widgets/.*|embed-.*|landing.*)", headers: [{ key: "Content-Security-Policy", value: widgetRules }] },
    ]
  },
  // Vercel's framework adapter has been throwing 'path argument
  // undefined' inside its modifyConfig step ever since 2026-05-22.
  // Their support flagged the custom root directory ('platform/') as
  // the likely cause. Setting outputFileTracingRoot explicitly tells
  // Next.js (and Vercel's adapter) exactly where the project root is
  // instead of letting it infer.
  outputFileTracingRoot: path.join(__dirname, ".."),
  async rewrites() {
    return {
      // beforeFiles runs before pages are checked — serves /try at the
      // root so parhaylikhay.com lands visitors directly on the demo.
      // The browser URL stays "/" (rewrite, not redirect). The old
      // marketing page remains directly accessible at /landing.html.
      beforeFiles: [
        {
          source: "/",
          destination: "/try",
        },
      ],
      afterFiles: [],
      fallback: [],
    }
  },
}

export default nextConfig
