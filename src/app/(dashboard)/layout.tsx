import type { ReactNode } from 'react'

import { auth } from '@clerk/nextjs/server'
import Link from 'next/link'
import { redirect } from 'next/navigation'

type DashboardLayoutProps = {
  children: ReactNode
}

const navItems = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/digests', label: 'Past Digests' },
  { href: '/settings', label: 'Settings' }
]

export default async function DashboardLayout({ children }: DashboardLayoutProps) {
  const { userId } = await auth()

  if (!userId) {
    redirect('/sign-in')
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5 md:px-10">
          <span className="text-sm font-semibold uppercase tracking-widest text-slate-300">
            Daily Digest AI
          </span>
          <nav className="flex items-center gap-6 text-sm text-slate-300">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition hover:text-slate-50"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <div className="pb-16">{children}</div>
    </div>
  )
}
