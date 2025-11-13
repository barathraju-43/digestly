"use client"

import { useState, useTransition } from 'react'

import { toast } from 'sonner'

import { ContentCard } from '@/components/content-card'

export type SerializedContentItem = {
  id: string
  url: string
  title: string | null
  summary: string | null
  keyPoints: string[] | null
  status: 'pending' | 'processed' | 'failed'
  createdAt: string
}

type DashboardContentProps = {
  forwardingEmail: string
  initialItems: SerializedContentItem[]
}

export function DashboardContent({ forwardingEmail, initialItems }: DashboardContentProps) {
  const [items, setItems] = useState(initialItems)
  const [isPending, startTransition] = useTransition()

  const handleDelete = (id: string) => {
    startTransition(async () => {
      try {
        const headers: HeadersInit = {
          'Content-Type': 'application/json'
        }

        if (typeof window !== 'undefined') {
          const devBrowserToken =
            window.localStorage?.getItem('__clerk_db_jwt') ?? undefined
          if (devBrowserToken) {
            headers['Clerk-Db-Jwt'] = devBrowserToken
          }
        }

        const response = await fetch('/api/content', {
          method: 'DELETE',
          headers,
          credentials: 'include',
          body: JSON.stringify({ id })
        })

        if (!response.ok) {
          throw new Error('Failed to delete content item')
        }

        setItems((prev) => prev.filter((item) => item.id !== id))
        toast.success('Content deleted')
      } catch (error) {
        console.error(error)
        toast.error('Unable to delete content item')
      }
    })
  }

  if (items.length === 0) {
    return (
      <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800/70 bg-slate-900/40 p-10 text-center text-slate-300">
        <h2 className="text-xl font-semibold text-slate-100">No content yet</h2>
        <p className="mt-2 max-w-sm text-sm text-slate-400">
          Forward an article or video to{' '}
          <code className="rounded border border-slate-700 bg-slate-900/70 px-2 py-1 text-xs text-slate-200">
            {forwardingEmail}
          </code>{' '}
          and you&rsquo;ll see it appear here within a minute.
        </p>
      </section>
    )
  }

  return (
    <section className="space-y-4">
      {isPending && (
        <p className="text-sm text-slate-400">Updating...</p>
      )}
      <div className="grid gap-4">
        {items.map((item) => (
          <ContentCard key={item.id} item={item} onDelete={handleDelete} />
        ))}
      </div>
    </section>
  )
}
