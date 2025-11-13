import { redirect } from 'next/navigation'
import { currentUser } from '@clerk/nextjs/server'

import { AccountActions } from '@/components/account-actions'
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
      <header className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">
            Daily Digest AI
          </p>
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold text-slate-50">
              Welcome back{user.firstName ? `, ${user.firstName}` : ''}.
            </h1>
            <p className="text-sm text-slate-300">
              Forward links to your unique inbox{' '}
              <code className="rounded border border-slate-700 bg-slate-900/70 px-2 py-1 text-xs text-slate-200">
                {forwardingEmail}
              </code>{' '}
              and we&rsquo;ll process them automatically before your next digest.
            </p>
          </div>
        </div>
        <AccountActions />
      </header>

      <ForwardingInboxCard email={forwardingEmail} handle={forwardingLocalPart} />

      <DashboardContent
        forwardingEmail={forwardingEmail}
        initialItems={serializedItems}
      />
    </main>
  )
}
