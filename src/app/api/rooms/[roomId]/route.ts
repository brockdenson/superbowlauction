import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET - Get room details
export async function GET(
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

    // Check if user is a member
    const membership = await prisma.roomMember.findUnique({
      where: {
        roomId_userId: {
          roomId,
          userId: user.id,
        },
      },
    })

    if (!membership) {
      return NextResponse.json(
        { success: false, error: 'Not a member of this room' },
        { status: 403 }
      )
    }

    // Get full room data
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                displayName: true,
                avatarPath: true,
              },
            },
          },
        },
        squares: {
          include: {
            afcTeam: true,
            nfcTeam: true,
            owner: {
              select: {
                id: true,
                displayName: true,
                avatarPath: true,
              },
            },
          },
        },
      },
    })

    if (!room) {
      return NextResponse.json(
        { success: false, error: 'Room not found' },
        { status: 404 }
      )
    }

    // Get AFC and NFC teams sorted by seed
    const afcTeams = await prisma.team.findMany({
      where: { roomId, conference: 'AFC' },
      orderBy: { seed: 'asc' },
    })

    const nfcTeams = await prisma.team.findMany({
      where: { roomId, conference: 'NFC' },
      orderBy: { seed: 'asc' },
    })

    // Format response
    const response = {
      id: room.id,
      name: room.name,
      inviteCode: room.inviteCode,
      hostId: room.hostId,
      state: room.state,
      buyInAmount: room.buyInAmount,
      maxSquaresPerPerson: room.maxSquaresPerPerson,
      auctionTimerSeconds: room.auctionTimerSeconds,
      timerResetSeconds: room.timerResetSeconds,
      autoAdvance: room.autoAdvance,
      saleOrderMode: room.saleOrderMode,
      currentSquareId: room.currentSquareId,
      timerEndsAt: room.timerEndsAt?.toISOString() || null,
      auctionPausedAt: room.auctionPausedAt?.toISOString() || null,
      members: room.members.map((m) => ({
        oduserId: m.userId,
        displayName: m.user.displayName,
        avatarPath: m.user.avatarPath,
        points: m.points,
        squaresOwned: m.squaresOwned,
        isHost: m.userId === room.hostId,
      })),
      afcTeams: afcTeams.map((t) => ({
        id: t.id,
        conference: t.conference,
        seed: t.seed,
        name: t.name,
        abbrev: t.abbrev,
        logoPath: t.logoPath,
      })),
      nfcTeams: nfcTeams.map((t) => ({
        id: t.id,
        conference: t.conference,
        seed: t.seed,
        name: t.name,
        abbrev: t.abbrev,
        logoPath: t.logoPath,
      })),
      squares: room.squares.map((s) => ({
        id: s.id,
        afcTeam: {
          id: s.afcTeam.id,
          conference: s.afcTeam.conference,
          seed: s.afcTeam.seed,
          name: s.afcTeam.name,
          abbrev: s.afcTeam.abbrev,
          logoPath: s.afcTeam.logoPath,
        },
        nfcTeam: {
          id: s.nfcTeam.id,
          conference: s.nfcTeam.conference,
          seed: s.nfcTeam.seed,
          name: s.nfcTeam.name,
          abbrev: s.nfcTeam.abbrev,
          logoPath: s.nfcTeam.logoPath,
        },
        ownerId: s.ownerId,
        ownerName: s.owner?.displayName || null,
        ownerAvatar: s.owner?.avatarPath || null,
        winningBid: s.winningBid,
        isCleanupSale: s.isCleanupSale,
        soldAt: s.soldAt?.toISOString() || null,
      })),
      currentUserId: user.id,
      currentUserMembership: {
        points: membership.points,
        squaresOwned: membership.squaresOwned,
      },
    }

    return NextResponse.json({ success: true, room: response })
  } catch (error) {
    console.error('Error fetching room:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE - Delete room (host only)
export async function DELETE(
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
    })

    if (!room) {
      return NextResponse.json(
        { success: false, error: 'Room not found' },
        { status: 404 }
      )
    }

    if (room.hostId !== user.id) {
      return NextResponse.json(
        { success: false, error: 'Only the host can delete the room' },
        { status: 403 }
      )
    }

    // Delete room and all related data (cascades handle most of it)
    await prisma.$transaction(async (tx) => {
      // Log the deletion first
      await tx.auditLog.create({
        data: {
          roomId,
          userId: user.id,
          eventType: 'ROOM_DELETED',
          details: JSON.stringify({ deletedBy: user.displayName }),
        },
      })

      // Delete teams (not cascaded)
      await tx.team.deleteMany({ where: { roomId } })

      // Delete the room (cascades to squares, bids, members, etc.)
      await tx.room.delete({ where: { id: roomId } })
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete room error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PATCH - Update room settings (host only)
export async function PATCH(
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
    const body = await req.json()

    // Get room and verify host
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: { members: true },
    })

    if (!room) {
      return NextResponse.json(
        { success: false, error: 'Room not found' },
        { status: 404 }
      )
    }

    if (room.hostId !== user.id) {
      return NextResponse.json(
        { success: false, error: 'Only the host can update room settings' },
        { status: 403 }
      )
    }

    // Handle different update actions
    const { action, ...data } = body

    if (action === 'alterPoints') {
      // Alter a specific player's points
      const { targetUserId, newPoints } = data

      if (typeof newPoints !== 'number' || newPoints < 0) {
        return NextResponse.json(
          { success: false, error: 'Invalid points value' },
          { status: 400 }
        )
      }

      const member = room.members.find((m) => m.userId === targetUserId)
      if (!member) {
        return NextResponse.json(
          { success: false, error: 'Player not found in room' },
          { status: 404 }
        )
      }

      await prisma.roomMember.update({
        where: { roomId_userId: { roomId, userId: targetUserId } },
        data: { points: newPoints },
      })

      await prisma.auditLog.create({
        data: {
          roomId,
          userId: user.id,
          eventType: 'POINTS_ALTERED',
          details: JSON.stringify({
            targetUserId,
            oldPoints: member.points,
            newPoints,
          }),
        },
      })

      return NextResponse.json({ success: true })
    }

    if (action === 'updateSettings') {
      // Update room settings (only in LOBBY state)
      if (room.state !== 'LOBBY') {
        return NextResponse.json(
          { success: false, error: 'Can only update settings in lobby' },
          { status: 400 }
        )
      }

      const updates: Record<string, unknown> = {}

      if (typeof data.startingPoints === 'number' && data.startingPoints > 0) {
        updates.startingPoints = data.startingPoints
        // Also update all current members' points to the new starting value
        await prisma.roomMember.updateMany({
          where: { roomId },
          data: { points: data.startingPoints },
        })
      }

      if (typeof data.maxSquaresPerPerson === 'number' && data.maxSquaresPerPerson > 0) {
        updates.maxSquaresPerPerson = data.maxSquaresPerPerson
      }

      if (typeof data.auctionTimerSeconds === 'number' && data.auctionTimerSeconds > 0) {
        updates.auctionTimerSeconds = data.auctionTimerSeconds
      }

      if (typeof data.timerResetSeconds === 'number' && data.timerResetSeconds > 0) {
        updates.timerResetSeconds = data.timerResetSeconds
      }

      if (Object.keys(updates).length > 0) {
        await prisma.room.update({
          where: { id: roomId },
          data: updates,
        })
      }

      return NextResponse.json({ success: true })
    }

    return NextResponse.json(
      { success: false, error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Update room error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
