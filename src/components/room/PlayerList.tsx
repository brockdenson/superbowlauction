'use client'

import { getInitials } from '@/lib/utils'
import type { RoomState } from '@/lib/types'

interface PlayerListProps {
  members: {
    oduserId: string
    displayName: string
    avatarPath: string | null
    mainPoints: number
    reservePoints: number
    squaresOwned: number
    isHost: boolean
  }[]
  currentUserId: string
  state: RoomState
}

export function PlayerList({ members, currentUserId, state }: PlayerListProps) {
  const sortedMembers = [...members].sort((a, b) => {
    // Host first, then by squares owned
    if (a.isHost && !b.isHost) return -1
    if (!a.isHost && b.isHost) return 1
    return b.squaresOwned - a.squaresOwned
  })

  return (
    <div className="card p-4">
      <h2 className="font-semibold mb-4 flex items-center gap-2">
        <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
        Players ({members.length})
      </h2>

      <ul className="space-y-3" role="list" aria-label="Players in room">
        {sortedMembers.map((member) => (
          <li
            key={member.oduserId}
            className={`flex items-center gap-3 p-2 rounded-lg ${
              member.oduserId === currentUserId ? 'bg-primary-50' : ''
            }`}
          >
            {/* Avatar */}
            <div className="flex-shrink-0">
              {member.avatarPath ? (
                <img
                  src={member.avatarPath}
                  alt=""
                  className="w-10 h-10 rounded-full object-cover"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-medium">
                  {getInitials(member.displayName)}
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium truncate">
                  {member.displayName}
                  {member.oduserId === currentUserId && (
                    <span className="text-gray-500 text-sm ml-1">(You)</span>
                  )}
                </span>
                {member.isHost && (
                  <span className="text-xs bg-yellow-100 text-yellow-800 px-1.5 py-0.5 rounded">
                    Host
                  </span>
                )}
              </div>
              <div className="text-sm text-gray-500 flex gap-3">
                <span title="Main points">{member.mainPoints} pts</span>
                <span
                  title="Reserve points"
                  className="flex items-center gap-0.5"
                >
                  {state !== 'RESERVE_ACTIVE' && (
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                    </svg>
                  )}
                  {member.reservePoints}R
                </span>
                <span title="Squares owned">{member.squaresOwned} sq</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
