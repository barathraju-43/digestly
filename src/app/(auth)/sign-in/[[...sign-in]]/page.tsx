"use client"

import Link from 'next/link'

import { SignIn, SignOutButton, useAuth, useUser } from '@clerk/nextjs'

import { Button } from '@/components/ui/button'

export default function SignInPage() {
  const { isLoaded, userId } = useAuth()
  const { user } = useUser()

  if (isLoaded && userId) {
    const displayName =
      user?.fullName ??
      user?.primaryEmailAddress?.emailAddress ??
      user?.username ??
      'your account'

    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-16">
        <div className="w-full max-w-md space-y-6 rounded-2xl bg-slate-900/60 p-8 shadow-xl ring-1 ring-slate-800">
          <div className="space-y-2">
            <h1 className="text-xl font-semibold text-slate-100">
              You’re already signed in
            </h1>
            <p className="text-sm text-slate-300">
              Logged in as{' '}
              <span className="font-medium text-slate-100">{displayName}</span>.
              Head to your dashboard or sign out to switch accounts.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/dashboard"
              className="inline-flex flex-1 items-center justify-center rounded-full bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-sky-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
            >
              Go to dashboard
            </Link>
            <SignOutButton redirectUrl="/">
              <Button variant="ghost" className="flex-1">
                Sign out
              </Button>
            </SignOutButton>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-16">
      <div className="w-full max-w-md rounded-2xl bg-slate-900/60 p-8 shadow-xl ring-1 ring-slate-800">
        <SignIn
          routing="path"
          path="/sign-in"
          signUpUrl="/sign-up"
          afterSignInUrl="/dashboard"
        />
      </div>
    </main>
  )
}
