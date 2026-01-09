'use client'

import type { RoomState, SaleOrderMode } from '@/lib/types'

interface HostControlsProps {
  room: {
    state: RoomState
    saleOrderMode: SaleOrderMode
    squares: { id: string; ownerId: string | null }[]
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
  onStartReserve: () => void
}

export function HostControls({
  room,
  auction,
  onStartAuction,
  onCloseBidding,
  onPauseTimer,
  onResumeTimer,
  onStartReserve,
}: HostControlsProps) {
  const unsoldCount = room.squares.filter((s) => !s.ownerId).length
  const soldCount = room.squares.length - unsoldCount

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
                  <button onClick={onStartReserve} className="btn-primary">
                    Start Reserve Phase
                  </button>
                )}
              </>
            )}

            <div className="text-sm text-gray-500 ml-auto">
              {soldCount} sold / {unsoldCount} remaining
            </div>
          </div>
        )

      case 'RESERVE_ACTIVE':
        return (
          <div className="text-sm text-gray-500">
            Reserve phase in progress...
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
    <div className="card p-4 bg-yellow-50 border-yellow-200">
      <div className="flex items-center gap-2 mb-3">
        <svg className="w-5 h-5 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
        </svg>
        <h3 className="font-semibold text-yellow-800">Host Controls</h3>
      </div>
      {renderControls()}
    </div>
  )
}
