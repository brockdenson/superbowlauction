// Room state machine states
export type RoomState =
  | 'LOBBY'
  | 'AUCTION_SETUP'
  | 'AUCTION_ACTIVE'
  | 'RESERVE_ACTIVE'
  | 'COMPLETE'

// Sale order modes
export type SaleOrderMode = 'seed' | 'random' | 'manual'

// Conference types
export type Conference = 'AFC' | 'NFC'

// Audit log event types
export type AuditEventType =
  | 'PLAYER_JOINED'
  | 'PLAYER_LEFT'
  | 'SQUARE_OPENED'
  | 'BID_PLACED'
  | 'SQUARE_SOLD'
  | 'RESERVE_STARTED'
  | 'RESERVE_ASSIGNED'
  | 'ROOM_RESET'
  | 'STATE_CHANGED'
  | 'TIMER_PAUSED'
  | 'TIMER_RESUMED'

// Team data
export interface TeamData {
  id: string
  conference: Conference
  seed: number
  name: string
  abbrev: string
  logoPath: string | null
}

// Square data for the grid
export interface SquareData {
  id: string
  afcTeam: TeamData
  nfcTeam: TeamData
  ownerId: string | null
  ownerName: string | null
  ownerAvatar: string | null
  winningBid: number | null
  isReserveSale: boolean
  soldAt: string | null
}

// Room member data
export interface RoomMemberData {
  id: string
  oduserId: string
  displayName: string
  avatarPath: string | null
  mainPoints: number
  reservePoints: number
  squaresOwned: number
  isHost: boolean
}

// Room data for the client
export interface RoomData {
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
}

// Bid data
export interface BidData {
  id: string
  oduserId: string
  userName: string
  amount: number
  createdAt: string
}

// Current auction state
export interface AuctionState {
  squareId: string
  afcTeam: TeamData
  nfcTeam: TeamData
  currentBid: number
  currentBidderId: string | null
  currentBidderName: string | null
  timerEndsAt: string | null
  isPaused: boolean
  bids: BidData[]
}

// WebSocket event types
export interface WSEvents {
  // Client -> Server
  JOIN_ROOM: { roomId: string; token: string }
  LEAVE_ROOM: { roomId: string }
  PLACE_BID: { roomId: string; squareId: string; amount: number }

  // Host actions
  START_AUCTION: { roomId: string }
  OPEN_SQUARE: { roomId: string; squareId: string }
  CLOSE_BIDDING: { roomId: string }
  PAUSE_TIMER: { roomId: string }
  RESUME_TIMER: { roomId: string }
  START_RESERVE: { roomId: string }
  ASSIGN_RESERVE: { roomId: string }
  RESET_ROOM: { roomId: string }

  // Server -> Client
  ROOM_STATE: RoomData
  MEMBER_JOINED: RoomMemberData
  MEMBER_LEFT: { userId: string }
  MEMBERS_UPDATE: RoomMemberData[]
  GRID_UPDATE: SquareData[]
  AUCTION_STARTED: AuctionState
  BID_PLACED: BidData & { squareId: string }
  SQUARE_SOLD: { squareId: string; ownerId: string; ownerName: string; amount: number }
  TIMER_UPDATE: { timerEndsAt: string | null; isPaused: boolean }
  RESERVE_STARTED: { reserveOrder: string[] }
  RESERVE_ASSIGNED: { squareId: string; ownerId: string; ownerName: string }
  ROOM_COMPLETE: { winnerId: string | null; winnerName: string | null }
  ERROR: { message: string }
}

// API response types
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

// Form validation
export interface SignupForm {
  email: string
  password: string
  displayName: string
}

export interface LoginForm {
  email: string
  password: string
}

export interface CreateRoomForm {
  name: string
  buyInAmount: number
  maxSquaresPerPerson: number
  auctionTimerSeconds: number
  timerResetSeconds: number
  autoAdvance: boolean
  saleOrderMode: SaleOrderMode
  afcTeams: Omit<TeamData, 'id'>[]
  nfcTeams: Omit<TeamData, 'id'>[]
}
