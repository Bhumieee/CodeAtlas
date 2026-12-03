'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Compass, Moon, Sun } from 'lucide-react'
import { useSession } from '../../app/providers'
import { useEffect, useState } from 'react'

export default function AppHeader() {
  const { user, loading, signOut } = useSession()
  const router = useRouter()
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')

  useEffect(() => {
    const saved = window.localStorage.getItem('codeatlas_theme')
    const next = saved === 'light' ? 'light' : 'dark'
    const frame = window.requestAnimationFrame(() => {
      setTheme(next)
      document.documentElement.dataset.theme = next
    })
    return () => window.cancelAnimationFrame(frame)
  }, [])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.dataset.theme = next
    window.localStorage.setItem('codeatlas_theme', next)
  }

  return (
    <header className="rp-header">
      <Link href="/" className="rp-brand">
        <span className="rp-brand-mark"><Compass size={19} /></span>
        <span>Code<span className="gradient-text">Atlas</span></span>
      </Link>
      <nav className="rp-nav" aria-label="Main navigation">
        <Link href="/analyze">Analyze a repo</Link>
        <Link href="/projects">Projects</Link>
        <Link href="/community">Community</Link>
        <Link href="/users">Developers</Link>
      </nav>
      <div className="rp-header-actions">
        <button className="rp-theme-toggle" type="button" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        {loading ? <span className="rp-muted">Loading…</span> : user ? (
          <>
            <Link className="rp-user-link" href="/profile">@{user.username}</Link>
            <button className="rp-button rp-button-quiet" onClick={() => { signOut(); router.push('/') }}>Sign out</button>
          </>
        ) : (
          <>
            <Link className="rp-button rp-button-quiet" href="/login">Sign in</Link>
            <Link className="rp-button rp-button-primary" href="/register">Create account</Link>
          </>
        )}
      </div>
    </header>
  )
}
