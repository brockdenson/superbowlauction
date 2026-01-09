import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET - Export room data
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
    const format = req.nextUrl.searchParams.get('format') || 'json'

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

    // Get room with all data
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: {
        members: {
          include: {
            user: {
              select: { displayName: true, email: true },
            },
          },
        },
        squares: {
          include: {
            afcTeam: true,
            nfcTeam: true,
            owner: {
              select: { displayName: true },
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

    if (format === 'csv') {
      // Generate CSV for ownership
      const headers = ['AFC Team', 'NFC Team', 'Owner', 'Winning Bid', 'Reserve Sale', 'Sold At']
      const rows = room.squares.map((s) => [
        s.afcTeam.name,
        s.nfcTeam.name,
        s.owner?.displayName || '',
        s.winningBid?.toString() || '',
        s.isReserveSale ? 'Yes' : 'No',
        s.soldAt?.toISOString() || '',
      ])

      const csv = [
        headers.join(','),
        ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
      ].join('\n')

      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="${room.name}-ownership.csv"`,
        },
      })
    }

    // JSON format
    const exportData = {
      room: {
        id: room.id,
        name: room.name,
        state: room.state,
        buyInAmount: room.buyInAmount,
        maxSquaresPerPerson: room.maxSquaresPerPerson,
        createdAt: room.createdAt.toISOString(),
      },
      members: room.members.map((m) => ({
        displayName: m.user.displayName,
        mainPoints: m.mainPoints,
        reservePoints: m.reservePoints,
        squaresOwned: m.squaresOwned,
      })),
      squares: room.squares.map((s) => ({
        afcTeam: s.afcTeam.name,
        nfcTeam: s.nfcTeam.name,
        owner: s.owner?.displayName || null,
        winningBid: s.winningBid,
        isReserveSale: s.isReserveSale,
        soldAt: s.soldAt?.toISOString() || null,
      })),
      totalPot: room.buyInAmount * room.members.length,
    }

    return NextResponse.json({ success: true, data: exportData })
  } catch (error) {
    console.error('Export error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
