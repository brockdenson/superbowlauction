import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { createRoomSchema } from '@/lib/validation'
import { generateInviteCode, generateId, calculateReservePoints, calculateMainPoints } from '@/lib/utils'
import { DEFAULT_AFC_TEAMS, DEFAULT_NFC_TEAMS } from '@/lib/teams'

// GET - List user's rooms
export async function GET() {
  try {
    const user = await getAuthUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const memberships = await prisma.roomMember.findMany({
      where: { userId: user.id },
      include: {
        room: {
          select: {
            id: true,
            name: true,
            state: true,
            buyInAmount: true,
            hostId: true,
            _count: {
              select: { members: true },
            },
          },
        },
      },
      orderBy: { joinedAt: 'desc' },
    })

    const rooms = memberships.map((m) => ({
      id: m.room.id,
      name: m.room.name,
      state: m.room.state,
      buyInAmount: m.room.buyInAmount,
      memberCount: m.room._count.members,
      isHost: m.room.hostId === user.id,
    }))

    return NextResponse.json({ success: true, rooms })
  } catch (error) {
    console.error('Error fetching rooms:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST - Create new room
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

    const result = createRoomSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error.errors[0].message },
        { status: 400 }
      )
    }

    const {
      name,
      buyInAmount,
      maxSquaresPerPerson,
      auctionTimerSeconds,
      timerResetSeconds,
      autoAdvance,
      saleOrderMode,
    } = result.data

    // Generate unique invite code
    let inviteCode = generateInviteCode()
    let existingRoom = await prisma.room.findUnique({ where: { inviteCode } })
    while (existingRoom) {
      inviteCode = generateInviteCode()
      existingRoom = await prisma.room.findUnique({ where: { inviteCode } })
    }

    // Create room with default teams and squares
    const room = await prisma.$transaction(async (tx) => {
      // Create the room
      const newRoom = await tx.room.create({
        data: {
          name,
          inviteCode,
          hostId: user.id,
          buyInAmount,
          maxSquaresPerPerson,
          auctionTimerSeconds,
          timerResetSeconds,
          autoAdvance,
          saleOrderMode,
          saleOrderSeed: generateId(),
        },
      })

      // Create AFC teams
      const afcTeams = await Promise.all(
        DEFAULT_AFC_TEAMS.map((team) =>
          tx.team.create({
            data: {
              id: generateId(),
              roomId: newRoom.id,
              conference: team.conference,
              seed: team.seed,
              name: team.name,
              abbrev: team.abbrev,
              logoPath: team.logoPath,
            },
          })
        )
      )

      // Create NFC teams
      const nfcTeams = await Promise.all(
        DEFAULT_NFC_TEAMS.map((team) =>
          tx.team.create({
            data: {
              id: generateId(),
              roomId: newRoom.id,
              conference: team.conference,
              seed: team.seed,
              name: team.name,
              abbrev: team.abbrev,
              logoPath: team.logoPath,
            },
          })
        )
      )

      // Create 49 squares (7x7 grid)
      const squares = []
      for (const afcTeam of afcTeams) {
        for (const nfcTeam of nfcTeams) {
          squares.push({
            id: generateId(),
            roomId: newRoom.id,
            afcTeamId: afcTeam.id,
            nfcTeamId: nfcTeam.id,
          })
        }
      }

      await tx.square.createMany({ data: squares })

      // Initial points for 1 player
      const reservePoints = calculateReservePoints(1)
      const mainPoints = calculateMainPoints(reservePoints)

      // Add host as first member
      await tx.roomMember.create({
        data: {
          roomId: newRoom.id,
          userId: user.id,
          mainPoints,
          reservePoints,
        },
      })

      // Create audit log entry
      await tx.auditLog.create({
        data: {
          roomId: newRoom.id,
          userId: user.id,
          eventType: 'PLAYER_JOINED',
          details: JSON.stringify({ displayName: user.displayName, isHost: true }),
        },
      })

      return newRoom
    })

    return NextResponse.json({
      success: true,
      room: {
        id: room.id,
        name: room.name,
        inviteCode: room.inviteCode,
      },
    })
  } catch (error) {
    console.error('Error creating room:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
