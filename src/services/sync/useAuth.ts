import { useEffect, useState } from 'react'
import { getUser, handleCallback, signIn, signOut } from './authService'

export function useAuth() {
  const [email, setEmail] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    handleCallback()
      .then(getUser)
      .then((u) => {
        if (alive) {
          setEmail(u ? ((u.profile.email as string | undefined) ?? 'signed in') : null)
          setReady(true)
        }
      })
      .catch(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [])
  return { email, ready, signIn, signOut }
}
