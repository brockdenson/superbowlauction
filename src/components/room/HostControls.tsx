'use client'

import { useState } from 'react'
import type { RoomState, SaleOrderMode } from '@/lib/types'

interface HostControlsProps {
  room: {
    id: string
    state: RoomState
    saleOrderMode: SaleOrderMode
    squares: { id: string; ownerId: string | null }[]
    members: {
      oduserId: string
      displayName: string
      points: number
      squaresOwned: number
    }[]
  }
  auction: {
    squareId: string
    isPaused: boolean
  } | null
  onStartAuction: () => void
  onOpenSquare: (squareId: string) => void
  onCloseBidding: () => void
  onPauseTimer: () => void
  onResumeTimer: () => void
  onStartCleanup: () => void
  onSkipSquare: () => void
  onDeleteRoom: () => void
  onAlterPoints: (userId: string, newPoints: number) => void
}

export function HostControls({
  room,
  auction,
  onStartAuction,
  onCloseBidding,
  onPauseTimer,
  onResumeTimer,
  onStartCleanup,
  onSkipSquare,
  onDeleteRoom,
  onAlterPoints,
}: HostControlsProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showPointsModal, setShowPointsModal] = useState(false)
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null)
  const [newPoints, setNewPoints] = useState('')

  const unsoldCount = room.squares.filter((s) => !s.ownerId).length
  const soldCount = room.squares.length - unsoldCount

  const handleDeleteConfirm = () => {
    onDeleteRoom()
    setShowDeleteConfirm(false)
  }

  const handlePointsSubmit = () => {
    if (selectedPlayer && newPoints) {
      const points = parseInt(newPoints, 10)
      if (!isNaN(points) && points >= 0) {
        onAlterPoints(selectedPlayer, points)
        setShowPointsModal(false)
        setSelectedPlayer(null)
        setNewPoints('')
      }
    }
  }

  const openPointsModal = (userId: string, currentPoints: number) => {
    setSelectedPlayer(userId)
    setNewPoints(currentPoints.toString())
    setShowPointsModal(true)
  }

  // Determine available actions based on state
  const renderControls = () => {
    switch (room.state) {
      case 'LOBBY':
        return (
          <div className="flex flex-wrap gap-3 items-center">
            <button onClick={onStartAuction} className="btn-primary">
              Start Auction
            </button>
            <span className="text-sm text-gray-500">
              {room.squares.length} squares ready
            </span>
          </div>
        )

      case 'AUCTION_SETUP':
        return (
          <div className="flex flex-wrap gap-3 items-center">
            <span className="text-gray-600">Setting up auction...</span>
          </div>
        )

      case 'AUCTION_ACTIVE':
        return (
          <div className="flex flex-wrap gap-3 items-center">
            {auction ? (
              <>
                {auction.isPaused ? (
                  <button onClick={onResumeTimer} className="btn-success">
                    Resume Timer
                  </button>
                ) : (
                  <button onClick={onPauseTimer} className="btn-secondary">
                    Pause Timer
                  </button>
                )}
                <button onClick={onCloseBidding} className="btn-primary">
                  Sold! (End Bidding)
                </button>
                <button onClick={onSkipSquare} className="btn-warning">
                  Skip Square
                </button>
              </>
            ) : (
              <>
                {unsoldCount > 0 ? (
                  room.saleOrderMode === 'manual' ? (
                    <span className="text-gray-600">
                      Click a square on the grid to auction it
                    </span>
                  ) : (
                    <span className="text-gray-600">
                      Waiting for next square...
                    </span>
                  )
                ) : (
                  <button onClick={onStartCleanup} className="btn-primary">
                    Start Cleanup Phase
                  </button>
                )}
              </>
            )}

            <div className="text-sm text-gray-500 ml-auto">
              {soldCount} sold / {unsoldCount} remaining
            </div>
          </div>
        )

      case 'CLEANUP_ACTIVE':
        return (
          <div className="text-sm text-gray-500">
            Cleanup phase in progress...
          </div>
        )

      case 'COMPLETE':
        return (
          <div className="text-green-600 font-medium">
            All squares have been assigned!
          </div>
        )

      default:
        return null
    }
  }

  return (
    <>
      <div className="card p-4 bg-yellow-50 border-yellow-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
            <h3 className="font-semibold text-yellow-800">Host Controls</h3>
          </div>

          {/* Host menu */}
          <div className="flex gap-2">
            <button
              onClick={() => setShowPointsModal(true)}
              className="text-xs px-2 py-1 bg-yellow-100 text-yellow-700 rounded hover:bg-yellow-200"
              title="Manage player points"
            >
              Manage Points
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
              title="Delete room"
            >
              Delete Room
            </button>
          </div>
        </div>
        {renderControls()}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md mx-4">
            <h3 className="text-lg font-bold text-red-600 mb-4">Delete Room?</h3>
            <p className="text-gray-600 mb-6">
              This will permanently delete the room and all auction data. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="btn-danger"
              >
                Delete Room
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Points Management Modal */}
      {showPointsModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md mx-4 w-full">
            <h3 className="text-lg font-bold mb-4">Manage Player Points</h3>

            {selectedPlayer ? (
              // Edit specific player
              <div>
                <p className="text-gray-600 mb-4">
                  Editing: {room.members.find(m => m.oduserId === selectedPlayer)?.displayName}
                </p>
                <label className="block mb-2 text-sm font-medium">
                  New Points Value
                </label>
                <input
                  type="number"
                  value={newPoints}
                  onChange={(e) => setNewPoints(e.target.value)}
                  className="input mb-4"
                  min="0"
                />
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setSelectedPlayer(null)
                      setNewPoints('')
                    }}
                    className="btn-secondary"
                  >
                    Back
                  </button>
                  <button onClick={handlePointsSubmit} className="btn-primary">
                    Save Points
                  </button>
                </div>
              </div>
            ) : (
              // Player list
              <div>
                <ul className="space-y-2 max-h-60 overflow-y-auto mb-4">
                  {room.members.map((member) => (
                    <li
                      key={member.oduserId}
                      className="flex justify-between items-center p-2 bg-gray-50 rounded"
                    >
                      <div>
                        <span className="font-medium">{member.displayName}</span>
                        <span className="text-sm text-gray-500 ml-2">
                          {member.points} pts / {member.squaresOwned} sq
                        </span>
                      </div>
                      <button
                        onClick={() => openPointsModal(member.oduserId, member.points)}
                        className="text-xs px-2 py-1 bg-primary-100 text-primary-700 rounded hover:bg-primary-200"
                      >
                        Edit
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="flex justify-end">
                  <button
                    onClick={() => setShowPointsModal(false)}
                    className="btn-secondary"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
