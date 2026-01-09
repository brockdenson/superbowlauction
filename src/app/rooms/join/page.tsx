'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'

export default function JoinRoomPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading } = useAuth()
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    // Check for invite code in URL
    const code = searchParams.get('code')
    if (code) {
      setInviteCode(code.toUpperCase())
    }
  }, [searchParams])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/rooms/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode: inviteCode.toUpperCase() }),
      })

      const data = await res.json()

      if (res.ok && data.success) {
        router.push(`/rooms/${data.room.id}`)
      } else {
        setError(data.error || 'Failed to join room')
      }
    } catch {
      setError('Network error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading || !user) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </main>
    )
  }

  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link href="/" className="text-xl font-bold text-gray-900">
              Super Bowl Squares
            </Link>
            <Link href="/dashboard" className="text-gray-700 hover:text-gray-900">
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold mb-8 text-center">Join a Room</h1>

        {error && (
          <div
            className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4"
            role="alert"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="card p-6">
          <div className="mb-6">
            <label htmlFor="inviteCode" className="label">
              Invite Code
            </label>
            <input
              id="inviteCode"
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              className="input text-center text-2xl tracking-widest font-mono"
              required
              maxLength={6}
              placeholder="XXXXXX"
              autoComplete="off"
              autoFocus
            />
            <p className="text-sm text-gray-500 mt-2 text-center">
              Enter the 6-character code from your invite link
            </p>
          </div>

          <div className="flex gap-3">
            <Link href="/dashboard" className="btn-secondary flex-1 text-center">
              Cancel
            </Link>
            <button
              type="submit"
              className="btn-primary flex-1"
              disabled={submitting || inviteCode.length !== 6}
            >
              {submitting ? 'Joining...' : 'Join Room'}
            </button>
          </div>
        </form>

        <p className="text-center mt-6 text-gray-600">
          Don&apos;t have a code?{' '}
          <Link href="/rooms/create" className="text-primary-600 hover:underline">
            Create your own room
          </Link>
        </p>
      </div>
    </main>
  )
}
