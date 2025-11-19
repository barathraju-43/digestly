import { redirect } from 'next/navigation'
import { currentUser } from '@clerk/nextjs/server'

import { AccountActions } from '@/components/account-actions'
import { GenerateDigestButton } from '@/components/generate-digest-button'
import { DashboardContent } from '@/components/dashboard-content'
import { ForwardingInboxCard } from '@/components/forwarding-inbox-card'
import { prisma } from '@/lib/db'
import { buildForwardingAddress } from '@/lib/forwarding'
import { ensureForwardingHandle } from '@/lib/forwarding-handle'

export default async function DashboardPage() {
  const user = await currentUser()

  if (!user) {
    redirect('/sign-in')
  }

  const forwardingLocalPart = await ensureForwardingHandle(user.id)
  const forwardingEmail = buildForwardingAddress(forwardingLocalPart)

  const contentItems = await prisma.contentItem.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' }
  })

  const serializedItems = contentItems.map((item) => ({
    id: item.id,
    url: item.url,
    title: item.title,
    summary: item.summary,
    keyPoints: Array.isArray(item.keyPoints) ? (item.keyPoints as string[]) : null,
    status: item.status as 'pending' | 'processed' | 'failed',
    createdAt: item.createdAt.toISOString()
  }))

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12 md:px-10">
      <header className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3 lg:max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-400">
            Daily Digest AI
          </p>
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Welcome back{user.firstName ? `, ${user.firstName}` : ''}.
            </h1>
            <p className="text-base text-slate-400">
              Forward links to your unique inbox{' '}
              <code className="rounded border border-sky-500/20 bg-sky-500/10 px-2 py-1 text-sm text-sky-300">
                {forwardingEmail}
              </code>{' '}
              and we&rsquo;ll process them automatically before your next digest.
            </p>
          </div>
        </div>
        <div className="flex flex-shrink-0 items-center gap-3">
          <GenerateDigestButton />
          <AccountActions />
        </div>
      </header>

      <ForwardingInboxCard email={forwardingEmail} handle={forwardingLocalPart} />

      <DashboardContent
        forwardingEmail={forwardingEmail}
        initialItems={serializedItems}
      />
    </main>
  )
}
