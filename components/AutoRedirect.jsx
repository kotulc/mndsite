/**
 * Client-side redirect for auto-generated index pages.
 * Uses Next.js router.replace() so basePath is handled automatically.
 */
import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'

export default function AutoRedirect({ to, label }) {
  const router = useRouter()
  useEffect(() => {
    if (router.isReady) router.replace({ pathname: to, hash: window.location.hash })
  }, [router, to])
  return label ? <p><Link href={to}>{label}</Link></p> : null
}
