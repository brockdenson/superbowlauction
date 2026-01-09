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
        mainPoints: m.mainPoints,
        reservePoints: m.reservePoints,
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
        isReserveSale: s.isReserveSale,
        soldAt: s.soldAt?.toISOString() || null,
      })),
      currentUserId: user.id,
      currentUserMembership: {
        mainPoints: membership.mainPoints,
        reservePoints: membership.reservePoints,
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
