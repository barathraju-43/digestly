"use client"

import { SignOutButton, useUser } from '@clerk/nextjs'

import { Button } from '@/components/ui/button'

export function AccountActions() {
  const { user } = useUser()

  const label =
    user?.fullName ??
    user?.primaryEmailAddress?.emailAddress ??
    user?.username ??
    'your account'

  return (
    <div className="flex w-full max-w-xs flex-col gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/40 p-4 text-left sm:max-w-sm">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
          Signed in as
        </p>
        <p className="mt-1 text-sm font-medium text-slate-100">{label}</p>
      </div>
      <SignOutButton redirectUrl="/">
        <Button size="sm" variant="ghost" className="w-full">
          Sign out
        </Button>
      </SignOutButton>
    </div>
  )
}
