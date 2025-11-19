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
    <div className="flex items-center gap-4 rounded-full border border-slate-800/50 bg-slate-900/40 px-4 py-2 backdrop-blur">
      <div className="hidden text-right sm:block">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Signed in as
        </p>
        <p className="text-xs font-medium text-slate-200">{label}</p>
      </div>
      <SignOutButton redirectUrl="/">
        <Button
          size="sm"
          variant="ghost"
          className="h-8 rounded-full border border-red-500/20 bg-red-500/10 text-xs font-medium text-red-400 hover:bg-red-500/20 hover:text-red-300"
        >
          Sign out
        </Button>
      </SignOutButton>
    </div>
  )
}
