'use client'

import { useState, useEffect, useCallback } from 'react'
import { formatTimeRemaining, cn, getInitials } from '@/lib/utils'
import type { SquareData } from '@/lib/types'

interface AuctionPanelProps {
  auction: {
    squareId: string
    currentBid: number
    currentBidderId: string | null
    currentBidderName: string | null
    timerEndsAt: string | null
    isPaused: boolean
  }
  square: SquareData
  userPoints: number
  userSquares: number
  maxSquares: number
  timerResetSeconds: number
  onPlaceBid: (amount: number) => void
  isCurrentUser: (id: string) => boolean
}

const QUICK_BID_AMOUNTS = [1, 2, 5, 10]

export function AuctionPanel({
  auction,
  square,
  userPoints,
  userSquares,
  maxSquares,
  timerResetSeconds,
  onPlaceBid,
  isCurrentUser,
}: AuctionPanelProps) {
  const [timeLeft, setTimeLeft] = useState<number>(0)
  const [bidAmount, setBidAmount] = useState<string>('')

  // Calculate time remaining
  useEffect(() => {
    if (!auction.timerEndsAt || auction.isPaused) {
      setTimeLeft(auction.isPaused ? timeLeft : 0)
      return
    }

    const updateTimer = () => {
      const endTime = new Date(auction.timerEndsAt!).getTime()
      const now = Date.now()
      const remaining = Math.max(0, endTime - now)
      setTimeLeft(remaining)
    }

    updateTimer()
    const interval = setInterval(updateTimer, 100)

    return () => clearInterval(interval)
  }, [auction.timerEndsAt, auction.isPaused])

  const minBid = auction.currentBid + 1
  const canBid = userPoints >= minBid && userSquares < maxSquares
  const isWinning = auction.currentBidderId && isCurrentUser(auction.currentBidderId)

  const handleQuickBid = useCallback(
    (increment: number) => {
      const newBid = auction.currentBid + increment
      if (newBid <= userPoints && userSquares < maxSquares) {
        onPlaceBid(newBid)
      }
    },
    [auction.currentBid, userPoints, userSquares, maxSquares, onPlaceBid]
  )

  const handleCustomBid = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      const amount = parseInt(bidAmount)
      if (amount >= minBid && amount <= userPoints && userSquares < maxSquares) {
        onPlaceBid(amount)
        setBidAmount('')
      }
    },
    [bidAmount, minBid, userPoints, userSquares, maxSquares, onPlaceBid]
  )

  // Timer color based on time remaining
  const timerColor =
    timeLeft <= 5000
      ? 'text-red-600'
      : timeLeft <= 10000
      ? 'text-orange-500'
      : 'text-gray-900'

  return (
    <div
      className={cn(
        'card p-6 border-2',
        isWinning ? 'border-green-500 bg-green-50' : 'border-yellow-500 bg-yellow-50'
      )}
      role="region"
      aria-label="Current auction"
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Square info */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-1">
            Now Auctioning
          </h2>
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold text-afc">
              {square.afcTeam.abbrev}
            </span>
            <span className="text-gray-400">vs</span>
            <span className="text-2xl font-bold text-nfc">
              {square.nfcTeam.abbrev}
            </span>
          </div>
          <p className="text-sm text-gray-600 mt-1">
            {square.afcTeam.name} vs {square.nfcTeam.name}
          </p>
        </div>

        {/* Timer */}
        <div className="text-center">
          <div
            className={cn(
              'font-mono text-5xl font-bold tabular-nums',
              timerColor,
              auction.isPaused && 'opacity-50',
              timeLeft <= 5000 && !auction.isPaused && 'animate-pulse'
            )}
            role="timer"
            aria-label={`Time remaining: ${formatTimeRemaining(timeLeft)}`}
          >
            {formatTimeRemaining(timeLeft)}
          </div>
          {auction.isPaused && (
            <span className="text-sm text-orange-600 font-medium">PAUSED</span>
          )}
        </div>

        {/* Current bid info */}
        <div className="text-center md:text-right">
          <div className="text-sm text-gray-600">Current Bid</div>
          <div className="text-4xl font-bold text-gray-900">
            {auction.currentBid} <span className="text-lg">pts</span>
          </div>
          {auction.currentBidderName && (
            <div className="text-sm text-gray-600 flex items-center justify-center md:justify-end gap-1 mt-1">
              <span>by</span>
              <span className="font-medium">
                {isWinning ? 'You' : auction.currentBidderName}
              </span>
              {isWinning && (
                <span className="bg-green-500 text-white text-xs px-1.5 py-0.5 rounded">
                  WINNING
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bidding controls */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        {userSquares >= maxSquares ? (
          <div className="text-center text-orange-600 font-medium">
            You&apos;ve reached the maximum of {maxSquares} squares
          </div>
        ) : isWinning ? (
          <div className="text-center text-green-600 font-medium">
            You&apos;re currently winning this square!
          </div>
        ) : (
          <div className="space-y-4">
            {/* Quick bid buttons */}
            <div className="flex flex-wrap gap-2 justify-center">
              {QUICK_BID_AMOUNTS.map((increment) => {
                const newBid = auction.currentBid + increment
                const canAfford = newBid <= userPoints

                return (
                  <button
                    key={increment}
                    onClick={() => handleQuickBid(increment)}
                    disabled={!canAfford || auction.isPaused}
                    className={cn(
                      'btn text-lg px-6 py-3',
                      canAfford
                        ? 'bg-primary-600 text-white hover:bg-primary-700'
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    )}
                    aria-label={`Bid ${newBid} points (${increment} more than current)`}
                  >
                    +{increment}
                    <span className="text-sm ml-1 opacity-75">({newBid})</span>
                  </button>
                )
              })}
            </div>

            {/* Custom bid input */}
            <form onSubmit={handleCustomBid} className="flex gap-2 justify-center">
              <div className="relative">
                <input
                  type="number"
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                  min={minBid}
                  max={userPoints}
                  placeholder={`Min: ${minBid}`}
                  className="input w-32 text-center"
                  disabled={auction.isPaused}
                  aria-label="Custom bid amount"
                />
              </div>
              <button
                type="submit"
                disabled={
                  !bidAmount ||
                  parseInt(bidAmount) < minBid ||
                  parseInt(bidAmount) > userPoints ||
                  auction.isPaused
                }
                className="btn-primary px-8"
              >
                Place Bid
              </button>
            </form>

            {/* Points remaining */}
            <div className="text-center text-sm text-gray-500">
              You have <strong>{userPoints}</strong> points remaining
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
