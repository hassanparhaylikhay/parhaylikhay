import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Lesson from "@/components/beats/lessons"
import { BEAT_LESSONS } from "@/components/beats/registry"

// Every lesson's page is built ahead of time; any other address is a 404.
export const dynamicParams = false
export const generateStaticParams = () => Object.keys(BEAT_LESSONS).map(lesson => ({ lesson }))

/**
 * Beat lessons with no login, so a link can be sent to anyone to try.
 * Same lesson as /dashboard/learn/<slug>; the X leads back to the lesson list.
 */
export async function generateMetadata({ params }: { params: Promise<{ lesson: string }> }): Promise<Metadata> {
  const { lesson } = await params
  const entry = BEAT_LESSONS[lesson]
  if (!entry) return { title: "Lesson" }
  return {
    title: entry.title,
    description: entry.description,
    openGraph: { title: `${entry.title} · Parhaylikhay`, description: entry.description, type: "website" },
    // a trial is only for people who have its link
    ...(entry.trial ? { robots: { index: false, follow: false } } : {}),
  }
}

export default async function PublicLearnPage({ params }: { params: Promise<{ lesson: string }> }) {
  const { lesson } = await params
  const entry = BEAT_LESSONS[lesson]
  if (!entry) notFound()
  return <Lesson slug={entry.slug} closeHref="/learn" />
}
