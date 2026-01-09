import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { calculateReservePoints, calculateMainPoints } from '@/lib/utils'

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const body = await req.json()
    const { inviteCode } = body

    if (!inviteCode || typeof inviteCode !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invite code is required' },
        { status: 400 }
      )
    }

    // Find room by invite code
    const room = await prisma.room.findUnique({
      where: { inviteCode: inviteCode.toUpperCase() },
      include: {
        _count: { select: { members: true } },
        members: { where: { userId: user.id } },
      },
    })

    if (!room) {
      return NextResponse.json(
        { success: false, error: 'Room not found' },
        { status: 404 }
      )
    }

    // Check if already a member
    if (room.members.length > 0) {
      return NextResponse.json({
        success: true,
        room: { id: room.id, name: room.name },
        alreadyMember: true,
      })
    }

    // Check if room is accepting new members (only in LOBBY state)
    if (room.state !== 'LOBBY') {
      return NextResponse.json(
        { success: false, error: 'This room is no longer accepting new players' },
        { status: 400 }
      )
    }

    // Calculate points based on current member count + 1
    const newMemberCount = room._count.members + 1
    const reservePoints = calculateReservePoints(newMemberCount)
    const mainPoints = calculateMainPoints(reservePoints)

    // Add user as member and update all members' points
    await prisma.$transaction(async (tx) => {
      // Add new member
      await tx.roomMember.create({
        data: {
          roomId: room.id,
          userId: user.id,
          mainPoints,
          reservePoints,
        },
      })

      // Update existing members' points
      await tx.roomMember.updateMany({
        where: { roomId: room.id, userId: { not: user.id } },
        data: { mainPoints, reservePoints },
      })

      // Create audit log entry
      await tx.auditLog.create({
        data: {
          roomId: room.id,
          userId: user.id,
          eventType: 'PLAYER_JOINED',
          details: JSON.stringify({ displayName: user.displayName }),
        },
      })
    })

    return NextResponse.json({
      success: true,
      room: { id: room.id, name: room.name },
    })
  } catch (error) {
    console.error('Error joining room:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
