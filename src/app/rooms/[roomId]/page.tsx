'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { useSocket } from '@/contexts/SocketContext'
import { SquaresGrid } from '@/components/room/SquaresGrid'
import { PlayerList } from '@/components/room/PlayerList'
import { AuctionPanel } from '@/components/room/AuctionPanel'
import { HostControls } from '@/components/room/HostControls'
import { CleanupPanel } from '@/components/room/CleanupPanel'
import { RoomHeader } from '@/components/room/RoomHeader'
import type { TeamData, SquareData, RoomState, SaleOrderMode } from '@/lib/types'

interface RoomMember {
  oduserId: string
  displayName: string
  avatarPath: string | null
  points: number
  squaresOwned: number
  isHost: boolean
}

interface RoomDataFull {
  id: string
  name: string
  inviteCode: string
  hostId: string
  state: RoomState
  buyInAmount: number
  maxSquaresPerPerson: number
  auctionTimerSeconds: number
  timerResetSeconds: number
  autoAdvance: boolean
  saleOrderMode: SaleOrderMode
  currentSquareId: string | null
  timerEndsAt: string | null
  auctionPausedAt: string | null
  members: RoomMember[]
  afcTeams: TeamData[]
  nfcTeams: TeamData[]
  squares: SquareData[]
  currentUserId: string
  currentUserMembership: {
    points: number
    squaresOwned: number
  }
}

interface AuctionData {
  squareId: string
  currentBid: number
  currentBidderId: string | null
  currentBidderName: string | null
  timerEndsAt: string | null
  isPaused: boolean
}

export default function RoomPage() {
  const router = useRouter()
  const params = useParams()
  const roomId = params.roomId as string
  const { user, loading: authLoading } = useAuth()
  const { socket, connected, joinRoom, leaveRoom, on, off, emit } = useSocket()

  const [room, setRoom] = useState<RoomDataFull | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [auction, setAuction] = useState<AuctionData | null>(null)

  // Fetch room data
  const fetchRoom = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${roomId}`)
      const data = await res.json()

      if (res.ok && data.success) {
        setRoom(data.room)
        // Set current auction if there's one active
        if (data.room.currentSquareId && data.room.state === 'AUCTION_ACTIVE') {
          const currentSquare = data.room.squares.find(
            (s: SquareData) => s.id === data.room.currentSquareId
          )
          if (currentSquare) {
            setAuction({
              squareId: currentSquare.id,
              currentBid: currentSquare.winningBid || 0,
              currentBidderId: currentSquare.ownerId,
              currentBidderName: currentSquare.ownerName,
              timerEndsAt: data.room.timerEndsAt,
              isPaused: !!data.room.auctionPausedAt,
            })
          }
        }
      } else {
        setError(data.error || 'Failed to load room')
      }
    } catch {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }, [roomId])

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
      return
    }

    if (user) {
      fetchRoom()
    }
  }, [user, authLoading, router, fetchRoom])

  // WebSocket connection
  useEffect(() => {
    if (!connected || !room) return

    joinRoom(roomId)

    // Handle socket events
    const handleMemberJoined = (data: unknown) => {
      const member = data as RoomMember
      setRoom((prev) => {
        if (!prev) return prev
        const existing = prev.members.find((m) => m.oduserId === member.oduserId)
        if (existing) return prev
        return { ...prev, members: [...prev.members, member] }
      })
    }

    const handleMemberLeft = (data: unknown) => {
      const { oduserId } = data as { oduserId: string }
      setRoom((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          members: prev.members.filter((m) => m.oduserId !== oduserId),
        }
      })
    }

    const handleMembersUpdate = (data: unknown) => {
      const members = data as RoomMember[]
      setRoom((prev) => {
        if (!prev) return prev
        return { ...prev, members }
      })
    }

    const handleGridUpdate = (data: unknown) => {
      const squares = data as SquareData[]
      setRoom((prev) => {
        if (!prev) return prev
        return { ...prev, squares }
      })
    }

    const handleStateChanged = (data: unknown) => {
      const { state } = data as { state: RoomState }
      setRoom((prev) => {
        if (!prev) return prev
        return { ...prev, state }
      })
      if (state !== 'AUCTION_ACTIVE') {
        setAuction(null)
      }
    }

    const handleAuctionStarted = (data: unknown) => {
      const auctionData = data as AuctionData
      setAuction(auctionData)
      setRoom((prev) => {
        if (!prev) return prev
        return { ...prev, currentSquareId: auctionData.squareId, state: 'AUCTION_ACTIVE' }
      })
    }

    const handleBidPlaced = (data: unknown) => {
      const bid = data as {
        squareId: string
        oduserId: string
        userName: string
        amount: number
        timerEndsAt: string
      }
      setAuction((prev) => {
        if (!prev || prev.squareId !== bid.squareId) return prev
        return {
          ...prev,
          currentBid: bid.amount,
          currentBidderId: bid.oduserId,
          currentBidderName: bid.userName,
          timerEndsAt: bid.timerEndsAt,
        }
      })
    }

    const handleSquareSold = (data: unknown) => {
      const { squareId, ownerId, ownerName, amount } = data as {
        squareId: string
        ownerId: string
        ownerName: string
        amount: number
      }
      setRoom((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          squares: prev.squares.map((s) =>
            s.id === squareId
              ? { ...s, ownerId, ownerName, winningBid: amount, soldAt: new Date().toISOString() }
              : s
          ),
        }
      })
      setAuction(null)
    }

    const handleTimerUpdate = (data: unknown) => {
      const { timerEndsAt, isPaused } = data as { timerEndsAt: string | null; isPaused: boolean }
      setAuction((prev) => {
        if (!prev) return prev
        return { ...prev, timerEndsAt, isPaused }
      })
    }

    const handlePointsUpdate = (data: unknown) => {
      const { points, squaresOwned } = data as {
        points: number
        squaresOwned: number
      }
      setRoom((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          currentUserMembership: { points, squaresOwned },
        }
      })
    }

    const handleSquareSkipped = () => {
      setAuction(null)
    }

    on('MEMBER_JOINED', handleMemberJoined)
    on('MEMBER_LEFT', handleMemberLeft)
    on('MEMBERS_UPDATE', handleMembersUpdate)
    on('GRID_UPDATE', handleGridUpdate)
    on('STATE_CHANGED', handleStateChanged)
    on('AUCTION_STARTED', handleAuctionStarted)
    on('BID_PLACED', handleBidPlaced)
    on('SQUARE_SOLD', handleSquareSold)
    on('TIMER_UPDATE', handleTimerUpdate)
    on('POINTS_UPDATE', handlePointsUpdate)
    on('SQUARE_SKIPPED', handleSquareSkipped)

    return () => {
      leaveRoom(roomId)
      off('MEMBER_JOINED', handleMemberJoined)
      off('MEMBER_LEFT', handleMemberLeft)
      off('MEMBERS_UPDATE', handleMembersUpdate)
      off('GRID_UPDATE', handleGridUpdate)
      off('STATE_CHANGED', handleStateChanged)
      off('AUCTION_STARTED', handleAuctionStarted)
      off('BID_PLACED', handleBidPlaced)
      off('SQUARE_SOLD', handleSquareSold)
      off('TIMER_UPDATE', handleTimerUpdate)
      off('POINTS_UPDATE', handlePointsUpdate)
      off('SQUARE_SKIPPED', handleSquareSkipped)
    }
  }, [connected, room?.id, roomId, joinRoom, leaveRoom, on, off])

  // Place bid
  const placeBid = useCallback(
    (amount: number) => {
      if (!auction) return
      emit('PLACE_BID', { roomId, squareId: auction.squareId, amount })
    },
    [emit, roomId, auction]
  )

  // Host actions
  const startAuction = useCallback(() => {
    emit('START_AUCTION', { roomId })
  }, [emit, roomId])

  const openSquare = useCallback(
    (squareId: string) => {
      emit('OPEN_SQUARE', { roomId, squareId })
    },
    [emit, roomId]
  )

  const closeBidding = useCallback(() => {
    emit('CLOSE_BIDDING', { roomId })
  }, [emit, roomId])

  const pauseTimer = useCallback(() => {
    emit('PAUSE_TIMER', { roomId })
  }, [emit, roomId])

  const resumeTimer = useCallback(() => {
    emit('RESUME_TIMER', { roomId })
  }, [emit, roomId])

  const startCleanup = useCallback(() => {
    emit('START_CLEANUP', { roomId })
  }, [emit, roomId])

  const assignCleanup = useCallback(() => {
    emit('ASSIGN_CLEANUP', { roomId })
  }, [emit, roomId])

  const skipSquare = useCallback(() => {
    emit('SKIP_SQUARE', { roomId })
  }, [emit, roomId])

  const deleteRoom = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${roomId}`, { method: 'DELETE' })
      if (res.ok) {
        router.push('/dashboard')
      }
    } catch (error) {
      console.error('Error deleting room:', error)
    }
  }, [roomId, router])

  const alterPoints = useCallback(async (targetUserId: string, newPoints: number) => {
    try {
      const res = await fetch(`/api/rooms/${roomId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'alterPoints', targetUserId, newPoints }),
      })
      if (res.ok) {
        // Refresh room data to get updated points
        fetchRoom()
      }
    } catch (error) {
      console.error('Error altering points:', error)
    }
  }, [roomId, fetchRoom])

  if (authLoading || loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading room...</p>
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="card p-8 text-center max-w-md">
          <h1 className="text-xl font-bold text-red-600 mb-4">Error</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <Link href="/dashboard" className="btn-primary">
            Back to Dashboard
          </Link>
        </div>
      </main>
    )
  }

  if (!room) {
    return null
  }

  const isHost = room.hostId === room.currentUserId
  const currentSquare = auction
    ? room.squares.find((s) => s.id === auction.squareId)
    : null

  return (
    <main className="min-h-screen bg-gray-50">
      <RoomHeader
        room={room}
        connected={connected}
        currentUserMembership={room.currentUserMembership}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Main grid area */}
          <div className="lg:col-span-3 space-y-6">
            {/* Auction/Reserve Panel */}
            {room.state === 'AUCTION_ACTIVE' && auction && currentSquare && (
              <AuctionPanel
                auction={auction}
                square={currentSquare}
                userPoints={room.currentUserMembership.points}
                userSquares={room.currentUserMembership.squaresOwned}
                maxSquares={room.maxSquaresPerPerson}
                timerResetSeconds={room.timerResetSeconds}
                onPlaceBid={placeBid}
                isCurrentUser={(id) => id === room.currentUserId}
              />
            )}

            {room.state === 'CLEANUP_ACTIVE' && (
              <CleanupPanel
                room={room}
                isHost={isHost}
                onAssignCleanup={assignCleanup}
              />
            )}

            {/* Host Controls */}
            {isHost && (
              <HostControls
                room={room}
                auction={auction}
                onStartAuction={startAuction}
                onOpenSquare={openSquare}
                onCloseBidding={closeBidding}
                onPauseTimer={pauseTimer}
                onResumeTimer={resumeTimer}
                onStartCleanup={startCleanup}
                onSkipSquare={skipSquare}
                onDeleteRoom={deleteRoom}
                onAlterPoints={alterPoints}
              />
            )}

            {/* Grid */}
            <SquaresGrid
              squares={room.squares}
              afcTeams={room.afcTeams}
              nfcTeams={room.nfcTeams}
              currentSquareId={auction?.squareId || null}
              isHost={isHost}
              saleOrderMode={room.saleOrderMode}
              state={room.state}
              onSelectSquare={isHost && room.saleOrderMode === 'manual' ? openSquare : undefined}
            />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <PlayerList
              members={room.members}
              currentUserId={room.currentUserId}
              state={room.state}
            />
          </div>
        </div>
      </div>
    </main>
  )
}
