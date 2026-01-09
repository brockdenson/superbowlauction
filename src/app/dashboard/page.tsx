'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency } from '@/lib/utils'

interface RoomSummary {
  id: string
  name: string
  state: string
  buyInAmount: number
  memberCount: number
  isHost: boolean
}

export default function DashboardPage() {
  const router = useRouter()
  const { user, loading, logout } = useAuth()
  const [rooms, setRooms] = useState<RoomSummary[]>([])
  const [loadingRooms, setLoadingRooms] = useState(true)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      fetchRooms()
    }
  }, [user])

  const fetchRooms = async () => {
    try {
      const res = await fetch('/api/rooms')
      if (res.ok) {
        const data = await res.json()
        setRooms(data.rooms || [])
      }
    } catch (error) {
      console.error('Error fetching rooms:', error)
    } finally {
      setLoadingRooms(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    router.push('/')
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </main>
    )
  }

  if (!user) {
    return null
  }

  const getStateLabel = (state: string) => {
    const labels: Record<string, string> = {
      LOBBY: 'In Lobby',
      AUCTION_SETUP: 'Setting Up',
      AUCTION_ACTIVE: 'Auction Active',
      RESERVE_ACTIVE: 'Reserve Phase',
      COMPLETE: 'Completed',
    }
    return labels[state] || state
  }

  const getStateColor = (state: string) => {
    const colors: Record<string, string> = {
      LOBBY: 'bg-gray-100 text-gray-800',
      AUCTION_SETUP: 'bg-yellow-100 text-yellow-800',
      AUCTION_ACTIVE: 'bg-green-100 text-green-800',
      RESERVE_ACTIVE: 'bg-orange-100 text-orange-800',
      COMPLETE: 'bg-blue-100 text-blue-800',
    }
    return colors[state] || 'bg-gray-100 text-gray-800'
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
            <div className="flex items-center gap-4">
              <Link
                href="/profile"
                className="text-gray-700 hover:text-gray-900"
              >
                {user.displayName}
              </Link>
              <button
                onClick={handleLogout}
                className="btn-secondary text-sm"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <h1 className="text-2xl font-bold">Your Rooms</h1>
          <div className="flex gap-3">
            <Link href="/rooms/join" className="btn-secondary">
              Join Room
            </Link>
            <Link href="/rooms/create" className="btn-primary">
              Create Room
            </Link>
          </div>
        </div>

        {loadingRooms ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
          </div>
        ) : rooms.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-gray-600 mb-4">
              You haven&apos;t joined any rooms yet.
            </p>
            <div className="flex justify-center gap-3">
              <Link href="/rooms/join" className="btn-secondary">
                Join a Room
              </Link>
              <Link href="/rooms/create" className="btn-primary">
                Create a Room
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <Link
                key={room.id}
                href={`/rooms/${room.id}`}
                className="card p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex justify-between items-start mb-3">
                  <h2 className="font-semibold text-lg">{room.name}</h2>
                  {room.isHost && (
                    <span className="text-xs bg-primary-100 text-primary-700 px-2 py-1 rounded">
                      Host
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  <span className={`text-xs px-2 py-1 rounded ${getStateColor(room.state)}`}>
                    {getStateLabel(room.state)}
                  </span>
                </div>
                <div className="text-sm text-gray-600">
                  <p>Buy-in: {formatCurrency(room.buyInAmount)}</p>
                  <p>{room.memberCount} player{room.memberCount !== 1 ? 's' : ''}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
