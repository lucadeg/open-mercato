import { redirect } from 'next/navigation'
import { getAuthFromCookies } from '@open-mercato/shared/lib/auth/server'

// FIKALYNDIA is a private business ERP, not a public demo or setup portal.
export const dynamic = 'force-dynamic'

export default async function PrivateEntry() {
  const auth = await getAuthFromCookies()
  redirect(auth ? '/backend' : '/login')
}
