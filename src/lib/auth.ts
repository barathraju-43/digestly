import { auth as clerkAuth } from '@clerk/nextjs/server'

export async function getAuthUserId() {
  const { userId } = await clerkAuth()
  return userId
}
