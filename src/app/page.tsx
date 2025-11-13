import Link from 'next/link'

const features = [
  'Forward any article or video to your personal inbox',
  'AI summaries capture the why in 3–5 sentences',
  'Daily digest ships on your schedule with key takeaways',
  'Dashboard keeps every processed item searchable'
]

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-50">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.12),_transparent_60%)]" />
      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 pb-24 pt-32 md:px-12 lg:px-24">
        <section className="max-w-2xl space-y-6">
          <div className="rounded-full border border-slate-800/80 bg-slate-900/40 px-4 py-2 text-sm text-slate-300 shadow-lg shadow-slate-900/40 backdrop-blur">
            Daily Digest AI
          </div>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Ship a curated digest from everything you save — without rereading
            every link.
          </h1>
          <p className="text-lg text-slate-300">
            Forward articles or videos to your unique address, let the pipeline
            clean and summarize them, and wake up to a focused digest you will
            actually read.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/sign-up"
              className="inline-flex items-center justify-center rounded-full bg-sky-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
            >
              Create your account
            </Link>
            <Link
              href="/sign-in"
              className="inline-flex items-center justify-center rounded-full border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:text-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-200"
            >
              Sign in
            </Link>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          {features.map((feature) => (
            <div
              key={feature}
              className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-6 text-sm text-slate-200 shadow-lg shadow-slate-900/40 backdrop-blur"
            >
              {feature}
            </div>
          ))}
        </section>
      </div>
    </main>
  )
}
