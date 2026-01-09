import { createServer } from 'http'
import { Server, Socket } from 'socket.io'
import { PrismaClient } from '@prisma/client'
import jwt from 'jsonwebtoken'

const prisma = new PrismaClient()

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key'
const PORT = parseInt(process.env.WS_PORT || '3001')

// Simple seeded random and shuffle functions
function seededRandom(seed: string): () => number {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return function () {
    hash = (hash * 1103515245 + 12345) & 0x7fffffff
    return hash / 0x7fffffff
  }
}

function shuffleArray<T>(array: T[], seed: string): T[] {
  const shuffled = [...array]
  const random = seededRandom(seed)
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

function generateId(): string {
  return crypto.randomUUID()
}

interface AuthenticatedSocket extends Socket {
  oduserId?: string
  roomId?: string
}

interface JWTPayload {
  userId: string
  email: string
}

// Room timers map
const roomTimers = new Map<string, NodeJS.Timeout>()

// Create HTTP server and Socket.IO instance
const httpServer = createServer()
const io = new Server(httpServer, {
  cors: {
    origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    credentials: true,
  },
})

// Authentication middleware
io.use(async (socket: AuthenticatedSocket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.cookie?.split('auth-token=')[1]?.split(';')[0]

    if (!token) {
      return next()
    }

    const payload = jwt.verify(token, JWT_SECRET) as JWTPayload
    socket.oduserId = payload.userId
    next()
  } catch {
    next()
  }
})

// Connection handler
io.on('connection', (socket: AuthenticatedSocket) => {
  console.log(`Client connected: ${socket.id}, userId: ${socket.oduserId || 'anonymous'}`)

  // Join room
  socket.on('JOIN_ROOM', async (data: { roomId: string }) => {
    if (!socket.oduserId) {
      socket.emit('ERROR', { message: 'Not authenticated' })
      return
    }

    const { roomId } = data

    try {
      const member = await prisma.roomMember.findUnique({
        where: {
          roomId_userId: {
            roomId,
            userId: socket.oduserId,
          },
        },
        include: {
          user: true,
        },
      })

      if (!member) {
        socket.emit('ERROR', { message: 'Not a member of this room' })
        return
      }

      if (socket.roomId) {
        socket.leave(socket.roomId)
      }

      socket.roomId = roomId
      socket.join(roomId)

      socket.to(roomId).emit('MEMBER_JOINED', {
        oduserId: socket.oduserId,
        displayName: member.user.displayName,
        avatarPath: member.user.avatarPath,
        points: member.points,
        squaresOwned: member.squaresOwned,
        isHost: false,
      })

      console.log(`User ${socket.oduserId} joined room ${roomId}`)
    } catch (error) {
      console.error('Error joining room:', error)
      socket.emit('ERROR', { message: 'Failed to join room' })
    }
  })

  // Leave room
  socket.on('LEAVE_ROOM', (data: { roomId: string }) => {
    const { roomId } = data
    socket.leave(roomId)

    if (socket.oduserId) {
      socket.to(roomId).emit('MEMBER_LEFT', { oduserId: socket.oduserId })
    }

    socket.roomId = undefined
  })

  // Place bid
  socket.on('PLACE_BID', async (data: { roomId: string; squareId: string; amount: number }) => {
    if (!socket.oduserId) {
      socket.emit('ERROR', { message: 'Not authenticated' })
      return
    }

    const { roomId, squareId, amount } = data

    try {
      const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: {
          currentSquare: true,
          members: {
            where: { userId: socket.oduserId },
            include: { user: true },
          },
        },
      })

      if (!room) {
        socket.emit('ERROR', { message: 'Room not found' })
        return
      }

      if (room.state !== 'AUCTION_ACTIVE') {
        socket.emit('ERROR', { message: 'Auction is not active' })
        return
      }

      if (room.currentSquareId !== squareId) {
        socket.emit('ERROR', { message: 'This square is not currently being auctioned' })
        return
      }

      if (room.auctionPausedAt) {
        socket.emit('ERROR', { message: 'Auction is paused' })
        return
      }

      const member = room.members[0]
      if (!member) {
        socket.emit('ERROR', { message: 'Not a member of this room' })
        return
      }

      const currentHighBid = await prisma.bid.findFirst({
        where: { squareId, isWinning: true },
        orderBy: { amount: 'desc' },
      })

      const minBid = (currentHighBid?.amount || 0) + 1

      if (amount < minBid) {
        socket.emit('ERROR', { message: `Bid must be at least ${minBid}` })
        return
      }

      if (amount > member.points) {
        socket.emit('ERROR', { message: 'Insufficient points' })
        return
      }

      if (member.squaresOwned >= room.maxSquaresPerPerson) {
        socket.emit('ERROR', { message: 'You have reached the maximum number of squares' })
        return
      }

      await prisma.$transaction(async (tx) => {
        await tx.bid.updateMany({
          where: { squareId, isWinning: true },
          data: { isWinning: false },
        })

        await tx.bid.create({
          data: {
            roomId,
            squareId,
            userId: socket.oduserId!,
            amount,
            isWinning: true,
          },
        })

        const timerEndsAt = new Date(Date.now() + room.timerResetSeconds * 1000)
        await tx.room.update({
          where: { id: roomId },
          data: { timerEndsAt },
        })

        await tx.auditLog.create({
          data: {
            roomId,
            userId: socket.oduserId,
            eventType: 'BID_PLACED',
            details: JSON.stringify({
              squareId,
              amount,
              previousBid: currentHighBid?.amount || 0,
            }),
          },
        })

        io.to(roomId).emit('BID_PLACED', {
          squareId,
          oduserId: socket.oduserId,
          userName: member.user.displayName,
          amount,
          timerEndsAt: timerEndsAt.toISOString(),
        })

        resetRoomTimer(roomId, room.timerResetSeconds * 1000)
      })
    } catch (error) {
      console.error('Error placing bid:', error)
      socket.emit('ERROR', { message: 'Failed to place bid' })
    }
  })

  // HOST: Start auction
  socket.on('START_AUCTION', async (data: { roomId: string }) => {
    await handleHostAction(socket, data.roomId, async (room) => {
      if (room.state !== 'LOBBY') {
        throw new Error('Can only start auction from lobby')
      }

      const squares = await prisma.square.findMany({
        where: { roomId: room.id },
        include: { afcTeam: true, nfcTeam: true },
      })

      let orderedSquares: typeof squares

      if (room.saleOrderMode === 'seed') {
        orderedSquares = squares.sort((a, b) => {
          if (a.afcTeam.seed !== b.afcTeam.seed) {
            return a.afcTeam.seed - b.afcTeam.seed
          }
          return a.nfcTeam.seed - b.nfcTeam.seed
        })
      } else if (room.saleOrderMode === 'random') {
        orderedSquares = shuffleArray(squares, room.saleOrderSeed || room.id)
      } else {
        orderedSquares = squares
      }

      await prisma.saleOrder.deleteMany({ where: { roomId: room.id } })
      await prisma.saleOrder.createMany({
        data: orderedSquares.map((s, i) => ({
          id: generateId(),
          roomId: room.id,
          squareId: s.id,
          position: i,
        })),
      })

      await prisma.room.update({
        where: { id: room.id },
        data: { state: 'AUCTION_ACTIVE' },
      })

      io.to(room.id).emit('STATE_CHANGED', { state: 'AUCTION_ACTIVE' })

      if (room.saleOrderMode !== 'manual') {
        await openNextSquare(room.id)
      }

      await prisma.auditLog.create({
        data: {
          roomId: room.id,
          userId: socket.oduserId,
          eventType: 'STATE_CHANGED',
          details: JSON.stringify({ from: 'LOBBY', to: 'AUCTION_ACTIVE' }),
        },
      })
    })
  })

  // HOST: Open specific square (manual mode)
  socket.on('OPEN_SQUARE', async (data: { roomId: string; squareId: string }) => {
    await handleHostAction(socket, data.roomId, async (room) => {
      if (room.state !== 'AUCTION_ACTIVE') {
        throw new Error('Auction is not active')
      }

      if (room.currentSquareId) {
        throw new Error('A square is already being auctioned')
      }

      await openSquare(room.id, data.squareId)
    })
  })

  // HOST: Close bidding (sell current square)
  socket.on('CLOSE_BIDDING', async (data: { roomId: string }) => {
    await handleHostAction(socket, data.roomId, async (room) => {
      if (room.state !== 'AUCTION_ACTIVE') {
        throw new Error('Auction is not active')
      }

      if (!room.currentSquareId) {
        throw new Error('No square is being auctioned')
      }

      await sellCurrentSquare(room.id)
    })
  })

  // HOST: Pause timer
  socket.on('PAUSE_TIMER', async (data: { roomId: string }) => {
    await handleHostAction(socket, data.roomId, async (room) => {
      if (!room.currentSquareId || room.auctionPausedAt) return

      clearRoomTimer(room.id)

      await prisma.room.update({
        where: { id: room.id },
        data: { auctionPausedAt: new Date() },
      })

      io.to(room.id).emit('TIMER_UPDATE', {
        timerEndsAt: room.timerEndsAt?.toISOString() || null,
        isPaused: true,
      })
    })
  })

  // HOST: Resume timer
  socket.on('RESUME_TIMER', async (data: { roomId: string }) => {
    await handleHostAction(socket, data.roomId, async (room) => {
      if (!room.currentSquareId || !room.auctionPausedAt) return

      const pausedAt = room.auctionPausedAt.getTime()
      const endAt = room.timerEndsAt?.getTime() || pausedAt
      const remainingMs = Math.max(0, endAt - pausedAt)

      const newEndTime = new Date(Date.now() + remainingMs)

      await prisma.room.update({
        where: { id: room.id },
        data: {
          timerEndsAt: newEndTime,
          auctionPausedAt: null,
        },
      })

      resetRoomTimer(room.id, remainingMs)

      io.to(room.id).emit('TIMER_UPDATE', {
        timerEndsAt: newEndTime.toISOString(),
        isPaused: false,
      })
    })
  })

  // HOST: Skip current square (pass without selling)
  socket.on('SKIP_SQUARE', async (data: { roomId: string }) => {
    await handleHostAction(socket, data.roomId, async (room) => {
      if (room.state !== 'AUCTION_ACTIVE') {
        throw new Error('Auction is not active')
      }

      if (!room.currentSquareId) {
        throw new Error('No square is being auctioned')
      }

      // Clear any timer
      clearRoomTimer(room.id)

      // Delete the opening bid (system bid at 0)
      await prisma.bid.deleteMany({
        where: { squareId: room.currentSquareId, amount: 0 },
      })

      // Clear the current auction without selling
      await prisma.room.update({
        where: { id: room.id },
        data: {
          currentSquareId: null,
          timerEndsAt: null,
          auctionPausedAt: null,
        },
      })

      await prisma.auditLog.create({
        data: {
          roomId: room.id,
          userId: socket.oduserId,
          eventType: 'SQUARE_SKIPPED',
          details: JSON.stringify({ squareId: room.currentSquareId }),
        },
      })

      io.to(room.id).emit('SQUARE_SKIPPED', { squareId: room.currentSquareId })

      // Auto-advance to next square if enabled
      if (room.autoAdvance && room.saleOrderMode !== 'manual') {
        await openNextSquare(room.id)
      }
    })
  })

  // HOST: Start cleanup phase
  socket.on('START_CLEANUP', async (data: { roomId: string }) => {
    await handleHostAction(socket, data.roomId, async (room) => {
      if (room.state !== 'AUCTION_ACTIVE') {
        throw new Error('Auction must be active')
      }

      const unsoldCount = await prisma.square.count({
        where: { roomId: room.id, ownerId: null },
      })

      if (unsoldCount === 0) {
        throw new Error('All squares are sold')
      }

      await prisma.room.update({
        where: { id: room.id },
        data: {
          state: 'CLEANUP_ACTIVE',
          currentSquareId: null,
          timerEndsAt: null,
          cleanupOrderSeed: generateId(),
          currentCleanupIndex: 0,
        },
      })

      io.to(room.id).emit('STATE_CHANGED', { state: 'CLEANUP_ACTIVE' })

      await prisma.auditLog.create({
        data: {
          roomId: room.id,
          userId: socket.oduserId,
          eventType: 'CLEANUP_STARTED',
          details: JSON.stringify({ unsoldCount }),
        },
      })
    })
  })

  // HOST: Assign next cleanup square
  socket.on('ASSIGN_CLEANUP', async (data: { roomId: string }) => {
    await handleHostAction(socket, data.roomId, async (room) => {
      if (room.state !== 'CLEANUP_ACTIVE') {
        throw new Error('Not in cleanup phase')
      }

      await assignNextCleanupSquare(room.id)
    })
  })

  // Disconnect handler
  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`)

    if (socket.roomId && socket.oduserId) {
      socket.to(socket.roomId).emit('MEMBER_LEFT', { oduserId: socket.oduserId })
    }
  })
})

// Helper: Handle host action
async function handleHostAction(
  socket: AuthenticatedSocket,
  roomId: string,
  action: (room: NonNullable<Awaited<ReturnType<typeof prisma.room.findUnique>>>) => Promise<void>
) {
  if (!socket.oduserId) {
    socket.emit('ERROR', { message: 'Not authenticated' })
    return
  }

  try {
    const room = await prisma.room.findUnique({
      where: { id: roomId },
    })

    if (!room) {
      socket.emit('ERROR', { message: 'Room not found' })
      return
    }

    if (room.hostId !== socket.oduserId) {
      socket.emit('ERROR', { message: 'Only the host can perform this action' })
      return
    }

    await action(room)
  } catch (error) {
    console.error('Host action error:', error)
    socket.emit('ERROR', { message: error instanceof Error ? error.message : 'Action failed' })
  }
}

// Helper: Open next square in sequence
async function openNextSquare(roomId: string) {
  const room = await prisma.room.findUnique({ where: { id: roomId } })
  if (!room) return

  const nextOrder = await prisma.saleOrder.findFirst({
    where: {
      roomId,
      square: { ownerId: null },
    },
    orderBy: { position: 'asc' },
  })

  if (nextOrder) {
    await openSquare(roomId, nextOrder.squareId)
  }
}

// Helper: Open a specific square for auction
async function openSquare(roomId: string, squareId: string) {
  const room = await prisma.room.findUnique({ where: { id: roomId } })
  if (!room) return

  const square = await prisma.square.findUnique({
    where: { id: squareId },
    include: { afcTeam: true, nfcTeam: true },
  })

  if (!square || square.ownerId) return

  const timerEndsAt = new Date(Date.now() + room.auctionTimerSeconds * 1000)

  await prisma.room.update({
    where: { id: roomId },
    data: {
      currentSquareId: squareId,
      auctionStartedAt: new Date(),
      timerEndsAt,
      auctionPausedAt: null,
    },
  })

  // Create initial bid record at 0
  await prisma.bid.create({
    data: {
      id: generateId(),
      roomId,
      squareId,
      userId: room.hostId, // System bid
      amount: 0,
      isWinning: true,
    },
  })

  io.to(roomId).emit('AUCTION_STARTED', {
    squareId,
    afcTeam: square.afcTeam,
    nfcTeam: square.nfcTeam,
    currentBid: 0,
    currentBidderId: null,
    currentBidderName: null,
    timerEndsAt: timerEndsAt.toISOString(),
    isPaused: false,
  })

  await prisma.auditLog.create({
    data: {
      roomId,
      eventType: 'SQUARE_OPENED',
      details: JSON.stringify({
        squareId,
        afcTeam: square.afcTeam.abbrev,
        nfcTeam: square.nfcTeam.abbrev,
      }),
    },
  })

  resetRoomTimer(roomId, room.auctionTimerSeconds * 1000)
}

// Helper: Sell current square
async function sellCurrentSquare(roomId: string) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: { currentSquare: true },
  })

  if (!room || !room.currentSquareId) return

  const winningBid = await prisma.bid.findFirst({
    where: { squareId: room.currentSquareId, isWinning: true },
    include: { user: true },
    orderBy: { amount: 'desc' },
  })

  if (!winningBid || winningBid.amount === 0) {
    await prisma.room.update({
      where: { id: roomId },
      data: {
        currentSquareId: null,
        timerEndsAt: null,
        auctionPausedAt: null,
      },
    })

    clearRoomTimer(roomId)

    if (room.autoAdvance && room.saleOrderMode !== 'manual') {
      await openNextSquare(roomId)
    }

    return
  }

  await prisma.$transaction(async (tx) => {
    await tx.square.update({
      where: { id: room.currentSquareId! },
      data: {
        ownerId: winningBid.userId,
        winningBid: winningBid.amount,
        soldAt: new Date(),
      },
    })

    await tx.roomMember.update({
      where: {
        roomId_userId: {
          roomId,
          userId: winningBid.userId,
        },
      },
      data: {
        points: { decrement: winningBid.amount },
        squaresOwned: { increment: 1 },
      },
    })

    await tx.room.update({
      where: { id: roomId },
      data: {
        currentSquareId: null,
        timerEndsAt: null,
        auctionPausedAt: null,
      },
    })

    await tx.auditLog.create({
      data: {
        roomId,
        userId: winningBid.userId,
        eventType: 'SQUARE_SOLD',
        details: JSON.stringify({
          squareId: room.currentSquareId,
          amount: winningBid.amount,
          winner: winningBid.user.displayName,
        }),
      },
    })
  })

  io.to(roomId).emit('SQUARE_SOLD', {
    squareId: room.currentSquareId,
    ownerId: winningBid.userId,
    ownerName: winningBid.user.displayName,
    amount: winningBid.amount,
  })

  const members = await prisma.roomMember.findMany({
    where: { roomId },
    include: { user: true },
  })

  io.to(roomId).emit('MEMBERS_UPDATE', members.map((m) => ({
    oduserId: m.userId,
    displayName: m.user.displayName,
    avatarPath: m.user.avatarPath,
    points: m.points,
    squaresOwned: m.squaresOwned,
    isHost: m.userId === room.hostId,
  })))

  clearRoomTimer(roomId)

  const unsoldCount = await prisma.square.count({
    where: { roomId, ownerId: null },
  })

  if (unsoldCount === 0) {
    await prisma.room.update({
      where: { id: roomId },
      data: { state: 'COMPLETE' },
    })

    io.to(roomId).emit('STATE_CHANGED', { state: 'COMPLETE' })
  } else if (room.autoAdvance && room.saleOrderMode !== 'manual') {
    await openNextSquare(roomId)
  }
}

// Helper: Assign next cleanup square
// Cleanup phase ordering: most points first, tiebreaker = least squares owned
async function assignNextCleanupSquare(roomId: string) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: {
      members: {
        include: { user: true },
      },
    },
  })

  if (!room) return

  // Sort members: most points first, then least squares owned as tiebreaker
  const sortedMembers = [...room.members].sort((a, b) => {
    if (b.points !== a.points) {
      return b.points - a.points // Most points first
    }
    return a.squaresOwned - b.squaresOwned // Least squares as tiebreaker
  })

  // Find first eligible player who can still get squares
  const eligiblePlayer = sortedMembers.find(
    (m) => m.points > 0 && m.squaresOwned < room.maxSquaresPerPerson
  )

  if (!eligiblePlayer) {
    await prisma.room.update({
      where: { id: roomId },
      data: { state: 'COMPLETE' },
    })

    io.to(roomId).emit('STATE_CHANGED', { state: 'COMPLETE' })
    return
  }

  const unsoldSquares = await prisma.square.findMany({
    where: { roomId, ownerId: null },
    include: { afcTeam: true, nfcTeam: true },
  })

  if (unsoldSquares.length === 0) {
    await prisma.room.update({
      where: { id: roomId },
      data: { state: 'COMPLETE' },
    })

    io.to(roomId).emit('STATE_CHANGED', { state: 'COMPLETE' })
    return
  }

  // Pick random unsold square
  const randomIndex = Math.floor(Math.random() * unsoldSquares.length)
  const square = unsoldSquares[randomIndex]

  await prisma.$transaction(async (tx) => {
    await tx.square.update({
      where: { id: square.id },
      data: {
        ownerId: eligiblePlayer.userId,
        winningBid: 1,
        isCleanupSale: true,
        soldAt: new Date(),
      },
    })

    // Deduct 1 point for cleanup assignment
    await tx.roomMember.update({
      where: {
        roomId_userId: {
          roomId,
          userId: eligiblePlayer.userId,
        },
      },
      data: {
        points: { decrement: 1 },
        squaresOwned: { increment: 1 },
      },
    })

    await tx.auditLog.create({
      data: {
        roomId,
        userId: eligiblePlayer.userId,
        eventType: 'CLEANUP_ASSIGNED',
        details: JSON.stringify({
          squareId: square.id,
          afcTeam: square.afcTeam.abbrev,
          nfcTeam: square.nfcTeam.abbrev,
        }),
      },
    })
  })

  io.to(roomId).emit('CLEANUP_ASSIGNED', {
    squareId: square.id,
    ownerId: eligiblePlayer.userId,
    ownerName: eligiblePlayer.user.displayName,
  })

  const squares = await prisma.square.findMany({
    where: { roomId },
    include: {
      afcTeam: true,
      nfcTeam: true,
      owner: { select: { id: true, displayName: true, avatarPath: true } },
    },
  })

  io.to(roomId).emit('GRID_UPDATE', squares.map((s) => ({
    id: s.id,
    afcTeam: s.afcTeam,
    nfcTeam: s.nfcTeam,
    ownerId: s.ownerId,
    ownerName: s.owner?.displayName || null,
    ownerAvatar: s.owner?.avatarPath || null,
    winningBid: s.winningBid,
    isCleanupSale: s.isCleanupSale,
    soldAt: s.soldAt?.toISOString() || null,
  })))

  const members = await prisma.roomMember.findMany({
    where: { roomId },
    include: { user: true },
  })

  io.to(roomId).emit('MEMBERS_UPDATE', members.map((m) => ({
    oduserId: m.userId,
    displayName: m.user.displayName,
    avatarPath: m.user.avatarPath,
    points: m.points,
    squaresOwned: m.squaresOwned,
    isHost: m.userId === room.hostId,
  })))

  const remainingUnsold = await prisma.square.count({
    where: { roomId, ownerId: null },
  })

  if (remainingUnsold === 0) {
    await prisma.room.update({
      where: { id: roomId },
      data: { state: 'COMPLETE' },
    })

    io.to(roomId).emit('STATE_CHANGED', { state: 'COMPLETE' })
  }
}

// Timer management
function resetRoomTimer(roomId: string, durationMs: number) {
  clearRoomTimer(roomId)

  const timer = setTimeout(async () => {
    await sellCurrentSquare(roomId)
  }, durationMs)

  roomTimers.set(roomId, timer)
}

function clearRoomTimer(roomId: string) {
  const existing = roomTimers.get(roomId)
  if (existing) {
    clearTimeout(existing)
    roomTimers.delete(roomId)
  }
}

// Start server
httpServer.listen(PORT, () => {
  console.log(`WebSocket server running on port ${PORT}`)
})
