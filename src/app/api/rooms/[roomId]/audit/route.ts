import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET - Get room audit log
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

    // Get audit logs
    const logs = await prisma.auditLog.findMany({
      where: { roomId },
      include: {
        user: {
          select: { displayName: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 500, // Limit to last 500 events
    })

    const formattedLogs = logs.map((log) => ({
      id: log.id,
      eventType: log.eventType,
      user: log.user?.displayName || 'System',
      details: JSON.parse(log.details),
      createdAt: log.createdAt.toISOString(),
    }))

    return NextResponse.json({ success: true, logs: formattedLogs })
  } catch (error) {
    console.error('Audit log error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
