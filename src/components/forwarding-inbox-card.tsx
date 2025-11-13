"use client"

import { useState } from 'react'

import { toast } from 'sonner'

import { Button } from '@/components/ui/button'

type ForwardingInboxCardProps = {
  email: string
  handle: string
}

export function ForwardingInboxCard({ email, handle }: ForwardingInboxCardProps) {
  const [copied, setCopied] = useState(false)

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
      toast.success('Forwarding address copied')
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error(error)
      toast.error('Unable to copy address')
    }
  }

  return (
    <section className="rounded-2xl border border-slate-800/70 bg-slate-900/40 p-6 shadow-lg shadow-slate-950/30 backdrop-blur">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
            Forwarding inbox
          </p>
          <p className="text-sm text-slate-300">
            Send any link to this address and we&rsquo;ll ingest it automatically.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <code className="rounded border border-slate-700 bg-slate-900/70 px-3 py-1 text-sm text-slate-100">
              {email}
            </code>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={copyToClipboard}
              className="border border-slate-800/70 bg-slate-950/40 text-slate-100 hover:border-slate-700"
            >
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
        </div>
        <div className="rounded-xl border border-slate-800/50 bg-slate-950/40 p-4 text-sm text-slate-300">
          <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Handle</p>
          <p className="mt-1 text-base font-semibold text-slate-100">{handle}</p>
          <p className="mt-2 text-xs text-slate-500">
            Customize this handle from Settings to make it easier to remember.
          </p>
        </div>
      </div>
    </section>
  )
}
