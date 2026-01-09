import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { calculateReservePoints, calculateMainPoints } from '@/lib/utils'

// POST - Reset room (host only)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ roomId: string }> }
) {
  try {
    const user = await getAuthUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const { roomId } = await params

    // Get room and verify host
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: {
        members: true,
      },
    })

    if (!room) {
      return NextResponse.json(
        { success: false, error: 'Room not found' },
        { status: 404 }
      )
    }

    if (room.hostId !== user.id) {
      return NextResponse.json(
        { success: false, error: 'Only the host can reset the room' },
        { status: 403 }
      )
    }

    // Calculate points based on current member count
    const memberCount = room.members.length
    const reservePoints = calculateReservePoints(memberCount)
    const mainPoints = calculateMainPoints(reservePoints)

    // Reset room in a transaction
    await prisma.$transaction(async (tx) => {
      // Reset all squares
      await tx.square.updateMany({
        where: { roomId },
        data: {
          ownerId: null,
          winningBid: null,
          soldAt: null,
          isReserveSale: false,
        },
      })

      // Reset all members' points
      await tx.roomMember.updateMany({
        where: { roomId },
        data: {
          mainPoints,
          reservePoints,
          squaresOwned: 0,
        },
      })

      // Delete all bids
      await tx.bid.deleteMany({ where: { roomId } })

      // Delete sale orders
      await tx.saleOrder.deleteMany({ where: { roomId } })

      // Reset room state
      await tx.room.update({
        where: { id: roomId },
        data: {
          state: 'LOBBY',
          currentSquareId: null,
          auctionStartedAt: null,
          auctionPausedAt: null,
          timerEndsAt: null,
          currentReserveIndex: 0,
        },
      })

      // Log reset
      await tx.auditLog.create({
        data: {
          roomId,
          userId: user.id,
          eventType: 'ROOM_RESET',
          details: JSON.stringify({ resetBy: user.displayName }),
        },
      })
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Reset error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
