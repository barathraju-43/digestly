import { redirect } from 'next/navigation'

import { auth } from '@clerk/nextjs/server'

export async function protectRoute() {
  const session = await auth()
  if (!session.userId) {
    redirect('/sign-in')
  }
}
