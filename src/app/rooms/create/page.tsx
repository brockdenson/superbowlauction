'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'

const TIMER_OPTIONS = [
  { value: 15, label: '15 seconds' },
  { value: 30, label: '30 seconds' },
  { value: 45, label: '45 seconds' },
  { value: 60, label: '1 minute' },
  { value: 90, label: '90 seconds' },
]

export default function CreateRoomPage() {
  const router = useRouter()
  const { user, loading } = useAuth()
  const [formData, setFormData] = useState({
    name: '',
    buyInAmount: 10,
    maxSquaresPerPerson: 12,
    auctionTimerSeconds: 30,
    timerResetSeconds: 30,
    autoAdvance: true,
    saleOrderMode: 'seed' as 'seed' | 'random' | 'manual',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await res.json()

      if (res.ok && data.success) {
        router.push(`/rooms/${data.room.id}`)
      } else {
        setError(data.error || 'Failed to create room')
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
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold mb-8">Create New Room</h1>

        {error && (
          <div
            className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4"
            role="alert"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="card p-6 space-y-6">
          {/* Room Name */}
          <div>
            <label htmlFor="name" className="label">
              Room Name
            </label>
            <input
              id="name"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="input"
              required
              maxLength={100}
              placeholder="e.g., Super Bowl 2025 Pool"
            />
          </div>

          {/* Buy-in Amount */}
          <div>
            <label htmlFor="buyInAmount" className="label">
              Buy-in Amount (Cash Metadata)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
              <input
                id="buyInAmount"
                type="number"
                value={formData.buyInAmount}
                onChange={(e) => setFormData({ ...formData, buyInAmount: parseInt(e.target.value) || 0 })}
                className="input pl-8"
                min={0}
              />
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Cash is tracked as metadata only. All in-app bidding uses points.
            </p>
          </div>

          {/* Max Squares Per Person */}
          <div>
            <label htmlFor="maxSquares" className="label">
              Max Squares Per Person
            </label>
            <input
              id="maxSquares"
              type="number"
              value={formData.maxSquaresPerPerson}
              onChange={(e) => setFormData({ ...formData, maxSquaresPerPerson: parseInt(e.target.value) || 1 })}
              className="input"
              min={1}
              max={49}
            />
            <p className="text-sm text-gray-500 mt-1">
              Default is 12. Players cannot own more than this many squares.
            </p>
          </div>

          {/* Auction Timer */}
          <div>
            <label htmlFor="auctionTimer" className="label">
              Auction Timer Duration
            </label>
            <select
              id="auctionTimer"
              value={formData.auctionTimerSeconds}
              onChange={(e) => setFormData({ ...formData, auctionTimerSeconds: parseInt(e.target.value) })}
              className="input"
            >
              {TIMER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Timer Reset */}
          <div>
            <label htmlFor="timerReset" className="label">
              Timer Reset on New Bid
            </label>
            <select
              id="timerReset"
              value={formData.timerResetSeconds}
              onChange={(e) => setFormData({ ...formData, timerResetSeconds: parseInt(e.target.value) })}
              className="input"
            >
              {TIMER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Auto Advance */}
          <div className="flex items-center gap-3">
            <input
              id="autoAdvance"
              type="checkbox"
              checked={formData.autoAdvance}
              onChange={(e) => setFormData({ ...formData, autoAdvance: e.target.checked })}
              className="w-5 h-5 text-primary-600 rounded focus:ring-primary-500"
            />
            <label htmlFor="autoAdvance" className="text-sm">
              Auto-advance to next square after sale
            </label>
          </div>

          {/* Sale Order Mode */}
          <div>
            <label className="label">Sale Order</label>
            <div className="space-y-2">
              <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="saleOrderMode"
                  value="seed"
                  checked={formData.saleOrderMode === 'seed'}
                  onChange={() => setFormData({ ...formData, saleOrderMode: 'seed' })}
                  className="w-4 h-4 text-primary-600"
                />
                <div>
                  <div className="font-medium">Seed Strength Order</div>
                  <div className="text-sm text-gray-500">
                    Auction by AFC seed blocks (AFC #1 vs all NFC, then AFC #2, etc.)
                  </div>
                </div>
              </label>
              <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="saleOrderMode"
                  value="random"
                  checked={formData.saleOrderMode === 'random'}
                  onChange={() => setFormData({ ...formData, saleOrderMode: 'random' })}
                  className="w-4 h-4 text-primary-600"
                />
                <div>
                  <div className="font-medium">Random Order</div>
                  <div className="text-sm text-gray-500">
                    Shuffle all 49 squares randomly
                  </div>
                </div>
              </label>
              <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="saleOrderMode"
                  value="manual"
                  checked={formData.saleOrderMode === 'manual'}
                  onChange={() => setFormData({ ...formData, saleOrderMode: 'manual' })}
                  className="w-4 h-4 text-primary-600"
                />
                <div>
                  <div className="font-medium">Manual Selection</div>
                  <div className="text-sm text-gray-500">
                    Host clicks squares to auction next
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Submit */}
          <div className="flex gap-3 pt-4">
            <Link href="/dashboard" className="btn-secondary flex-1 text-center">
              Cancel
            </Link>
            <button
              type="submit"
              className="btn-primary flex-1"
              disabled={submitting}
            >
              {submitting ? 'Creating...' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </main>
  )
}
