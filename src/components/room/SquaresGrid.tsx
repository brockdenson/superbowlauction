'use client'

import { getInitials, cn } from '@/lib/utils'
import type { TeamData, SquareData, RoomState, SaleOrderMode } from '@/lib/types'

interface SquaresGridProps {
  squares: SquareData[]
  afcTeams: TeamData[]
  nfcTeams: TeamData[]
  currentSquareId: string | null
  isHost: boolean
  saleOrderMode: SaleOrderMode
  state: RoomState
  onSelectSquare?: (squareId: string) => void
}

export function SquaresGrid({
  squares,
  afcTeams,
  nfcTeams,
  currentSquareId,
  isHost,
  saleOrderMode,
  state,
  onSelectSquare,
}: SquaresGridProps) {
  // Create a map for quick lookup
  const squareMap = new Map<string, SquareData>()
  squares.forEach((s) => {
    const key = `${s.afcTeam.id}-${s.nfcTeam.id}`
    squareMap.set(key, s)
  })

  const canSelectSquare =
    isHost &&
    saleOrderMode === 'manual' &&
    state === 'AUCTION_ACTIVE' &&
    !currentSquareId

  return (
    <div className="card p-4 overflow-x-auto">
      <div className="min-w-[600px]">
        {/* Header row with NFC teams */}
        <div className="grid grid-cols-8 gap-1 mb-1">
          {/* Empty corner cell */}
          <div className="aspect-square bg-gray-100 rounded flex items-center justify-center">
            <span className="text-xs text-gray-400 font-medium">AFC / NFC</span>
          </div>
          {/* NFC team headers */}
          {nfcTeams.map((team) => (
            <div
              key={team.id}
              className="aspect-square bg-nfc-light rounded flex flex-col items-center justify-center p-1"
            >
              <TeamLogo team={team} />
              <span className="text-xs font-bold text-nfc-dark mt-0.5">
                {team.abbrev}
              </span>
            </div>
          ))}
        </div>

        {/* Grid rows */}
        {afcTeams.map((afcTeam) => (
          <div key={afcTeam.id} className="grid grid-cols-8 gap-1 mb-1">
            {/* AFC team header */}
            <div className="aspect-square bg-afc-light rounded flex flex-col items-center justify-center p-1">
              <TeamLogo team={afcTeam} />
              <span className="text-xs font-bold text-afc-dark mt-0.5">
                {afcTeam.abbrev}
              </span>
            </div>

            {/* Square cells */}
            {nfcTeams.map((nfcTeam) => {
              const key = `${afcTeam.id}-${nfcTeam.id}`
              const square = squareMap.get(key)

              if (!square) return <div key={key} className="aspect-square bg-gray-200 rounded" />

              const isAuctioning = square.id === currentSquareId
              const isSold = !!square.ownerId
              const canClick = canSelectSquare && !isSold

              return (
                <button
                  key={square.id}
                  onClick={() => canClick && onSelectSquare?.(square.id)}
                  disabled={!canClick}
                  className={cn(
                    'aspect-square rounded flex flex-col items-center justify-center p-1 transition-all',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
                    isAuctioning && 'bg-yellow-200 border-2 border-yellow-500 animate-pulse',
                    isSold && !isAuctioning && 'bg-gray-100',
                    !isSold && !isAuctioning && 'bg-white border border-gray-200',
                    canClick && 'hover:bg-primary-50 hover:border-primary-300 cursor-pointer'
                  )}
                  aria-label={`${afcTeam.abbrev} vs ${nfcTeam.abbrev}${isSold ? `, owned by ${square.ownerName}` : ''}`}
                >
                  {isSold ? (
                    <>
                      {/* Owner avatar/initials */}
                      {square.ownerAvatar ? (
                        <img
                          src={square.ownerAvatar}
                          alt=""
                          className="w-6 h-6 sm:w-8 sm:h-8 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 text-xs font-medium">
                          {getInitials(square.ownerName || '?')}
                        </div>
                      )}
                      {/* Winning bid */}
                      <span className="text-xs text-gray-500 mt-0.5">
                        {square.winningBid}
                        {square.isReserveSale && 'R'}
                      </span>
                    </>
                  ) : isAuctioning ? (
                    <span className="text-sm font-bold text-yellow-700">LIVE</span>
                  ) : (
                    <span className="text-xs text-gray-400">-</span>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-white border border-gray-200 rounded"></div>
          <span>Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-yellow-200 border-2 border-yellow-500 rounded"></div>
          <span>Auctioning</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gray-100 rounded"></div>
          <span>Sold</span>
        </div>
      </div>
    </div>
  )
}

function TeamLogo({ team }: { team: TeamData }) {
  if (team.logoPath) {
    return (
      <img
        src={team.logoPath}
        alt={team.name}
        className="w-6 h-6 sm:w-8 sm:h-8 object-contain"
        onError={(e) => {
          // Fallback to abbreviation if image fails
          e.currentTarget.style.display = 'none'
        }}
      />
    )
  }

  // Placeholder circle with seed number
  const bgColor = team.conference === 'AFC' ? 'bg-afc' : 'bg-nfc'
  return (
    <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full ${bgColor} flex items-center justify-center text-white text-xs font-bold`}>
      {team.seed}
    </div>
  )
}
