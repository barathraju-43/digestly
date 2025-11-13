import { currentUser } from '@clerk/nextjs/server'

import { SettingsForm } from '@/components/settings-form'
import { getForwardingDomain } from '@/lib/forwarding'

export default async function SettingsPage() {
  const user = await currentUser()
  const forwardingDomain = getForwardingDomain()

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-6 py-12 md:px-10">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">
          Settings
        </p>
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold text-slate-50">
            Tune your digest schedule{user?.firstName ? `, ${user.firstName}` : ''}
          </h1>
          <p className="text-sm text-slate-300">
            Control when we send digests, how many items appear, and whether email delivery is
            active. Updates apply immediately to new digests.
          </p>
        </div>
      </header>

      <SettingsForm forwardingDomain={forwardingDomain} />
    </main>
  )
}
