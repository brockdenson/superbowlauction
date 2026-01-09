'use client'

import type { RoomState, SquareData } from '@/lib/types'

interface CleanupPanelProps {
  room: {
    state: RoomState
    squares: SquareData[]
    members: {
      oduserId: string
      displayName: string
      points: number
      squaresOwned: number
    }[]
    maxSquaresPerPerson: number
  }
  isHost: boolean
  onAssignCleanup: () => void
}

export function CleanupPanel({ room, isHost, onAssignCleanup }: CleanupPanelProps) {
  const unsoldSquares = room.squares.filter((s) => !s.ownerId)

  // Get eligible players (have points and under cap)
  // Order: most points first, tiebreaker = least squares owned
  const eligiblePlayers = room.members
    .filter(
      (m) =>
        m.points > 0 && m.squaresOwned < room.maxSquaresPerPerson
    )
    .sort((a, b) => {
      // Sort by points remaining (most first)
      if (b.points !== a.points) {
        return b.points - a.points
      }
      // Then by squares owned (fewer first) as tiebreaker
      return a.squaresOwned - b.squaresOwned
    })

  const nextPlayer = eligiblePlayers[0]

  if (unsoldSquares.length === 0) {
    return (
      <div className="card p-6 bg-green-50 border-green-200 text-center">
        <div className="text-green-600 text-xl font-bold mb-2">
          All Squares Assigned!
        </div>
        <p className="text-gray-600">
          The auction is complete. All 49 squares have been assigned.
        </p>
      </div>
    )
  }

  return (
    <div className="card p-6 bg-orange-50 border-orange-200">
      <div className="flex items-center gap-2 mb-4">
        <svg className="w-6 h-6 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <h2 className="text-lg font-semibold text-orange-800">Cleanup Phase</h2>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Status */}
        <div>
          <div className="text-3xl font-bold text-gray-900 mb-1">
            {unsoldSquares.length}
          </div>
          <div className="text-gray-600">Squares remaining</div>

          <div className="mt-4 p-4 bg-white rounded-lg">
            <div className="text-sm text-gray-500 mb-1">Next Assignment</div>
            {nextPlayer ? (
              <div>
                <div className="font-medium text-lg">{nextPlayer.displayName}</div>
                <div className="text-sm text-gray-500">
                  {nextPlayer.points} pts / {nextPlayer.squaresOwned} squares
                </div>
              </div>
            ) : (
              <div className="text-gray-400">No eligible players</div>
            )}
          </div>
        </div>

        {/* Eligible players */}
        <div>
          <h3 className="font-medium text-gray-700 mb-2">
            Order: Most Points (ties: fewest squares)
          </h3>
          <ul className="space-y-2 max-h-40 overflow-y-auto">
            {eligiblePlayers.map((player, index) => (
              <li
                key={player.oduserId}
                className={`flex justify-between items-center p-2 rounded ${
                  index === 0 ? 'bg-orange-100' : 'bg-white'
                }`}
              >
                <span className="font-medium">
                  {index === 0 && '→ '}
                  {player.displayName}
                </span>
                <span className="text-sm text-gray-500">
                  {player.points} pts / {player.squaresOwned} sq
                </span>
              </li>
            ))}
          </ul>

          {eligiblePlayers.length === 0 && (
            <p className="text-gray-500 text-sm">
              No players have points remaining or are under the square cap.
            </p>
          )}
        </div>
      </div>

      {/* Host action */}
      {isHost && nextPlayer && (
        <div className="mt-6 pt-4 border-t border-orange-200">
          <button
            onClick={onAssignCleanup}
            className="btn-primary w-full md:w-auto"
          >
            Assign Next Square to {nextPlayer.displayName}
          </button>
          <p className="text-sm text-gray-500 mt-2">
            This will assign a random unsold square for 1 point.
          </p>
        </div>
      )}
    </div>
  )
}
