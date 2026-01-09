'use client'

import Link from 'next/link'
import { formatCurrency } from '@/lib/utils'
import type { RoomState } from '@/lib/types'

interface RoomHeaderProps {
  room: {
    id: string
    name: string
    inviteCode: string
    state: RoomState
    buyInAmount: number
    members: { oduserId: string }[]
  }
  connected: boolean
  currentUserMembership: {
    mainPoints: number
    reservePoints: number
    squaresOwned: number
  }
}

const STATE_LABELS: Record<RoomState, string> = {
  LOBBY: 'Waiting in Lobby',
  AUCTION_SETUP: 'Setting Up Auction',
  AUCTION_ACTIVE: 'Auction in Progress',
  RESERVE_ACTIVE: 'Reserve Phase',
  COMPLETE: 'Completed',
}

const STATE_COLORS: Record<RoomState, string> = {
  LOBBY: 'bg-gray-100 text-gray-800',
  AUCTION_SETUP: 'bg-yellow-100 text-yellow-800',
  AUCTION_ACTIVE: 'bg-green-100 text-green-800',
  RESERVE_ACTIVE: 'bg-orange-100 text-orange-800',
  COMPLETE: 'bg-blue-100 text-blue-800',
}

export function RoomHeader({ room, connected, currentUserMembership }: RoomHeaderProps) {
  const copyInviteLink = () => {
    const url = `${window.location.origin}/rooms/join?code=${room.inviteCode}`
    navigator.clipboard.writeText(url)
  }

  const pot = room.buyInAmount * room.members.length

  return (
    <header className="bg-white shadow-sm sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center py-4 gap-4">
          {/* Left: Room info */}
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="text-gray-500 hover:text-gray-700"
              aria-label="Back to dashboard"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-gray-900">{room.name}</h1>
              <div className="flex items-center gap-3 text-sm">
                <span className={`px-2 py-0.5 rounded ${STATE_COLORS[room.state]}`}>
                  {STATE_LABELS[room.state]}
                </span>
                <span className="text-gray-500">
                  {room.members.length} player{room.members.length !== 1 ? 's' : ''}
                </span>
                <span className="text-gray-500">
                  Pot: {formatCurrency(pot)}
                </span>
              </div>
            </div>
          </div>

          {/* Right: User points and invite */}
          <div className="flex items-center gap-4 sm:gap-6">
            {/* Connection status */}
            <div className="flex items-center gap-1">
              <span
                className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`}
                aria-hidden="true"
              />
              <span className="text-xs text-gray-500">
                {connected ? 'Live' : 'Offline'}
              </span>
            </div>

            {/* Points display */}
            <div className="flex gap-4 text-sm">
              <div className="text-center">
                <div className="font-bold text-lg text-primary-600">
                  {currentUserMembership.mainPoints}
                </div>
                <div className="text-gray-500 text-xs">Main Pts</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-lg text-gray-600 flex items-center gap-1">
                  {room.state !== 'RESERVE_ACTIVE' && (
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                    </svg>
                  )}
                  {currentUserMembership.reservePoints}
                </div>
                <div className="text-gray-500 text-xs">Reserve</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-lg">
                  {currentUserMembership.squaresOwned}
                </div>
                <div className="text-gray-500 text-xs">Squares</div>
              </div>
            </div>

            {/* Invite button */}
            {room.state === 'LOBBY' && (
              <button
                onClick={copyInviteLink}
                className="btn-secondary text-sm"
                title="Copy invite link"
              >
                <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                Invite
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
