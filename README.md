# Super Bowl Squares Auction

A multiplayer browser-based web app to run a 7x7 Super Bowl matchup squares game using a fixed cash pot and point-based auctions.

## Features

- **7x7 Grid**: 49 matchup squares (AFC teams vs NFC teams)
- **Point-Based Bidding**: Each player starts with 100 points (95 main + 5 reserve)
- **Real-Time Auctions**: Live bidding with WebSocket updates
- **Timer-Based Auctions**: Configurable countdown timers with auto-sell
- **Reserve Phase**: Forced clearing of unsold squares using reserve points
- **Room Management**: Create rooms, invite players via shareable links
- **Mobile-Friendly**: Responsive design with touch-friendly controls
- **Accessible**: Keyboard navigation, ARIA labels, focus states

## Tech Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes + Custom WebSocket Server
- **Database**: SQLite (via Prisma) - designed for easy Postgres migration
- **Real-Time**: Socket.IO
- **Auth**: Email/password with JWT

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Setup

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd super-bowl-auction
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   ```bash
   cp .env.example .env
   ```

4. Generate Prisma client and push schema:
   ```bash
   npm run db:generate
   npm run db:push
   ```

   Or run all setup at once:
   ```bash
   npm run setup
   ```

5. Start the development servers:
   ```bash
   npm run dev
   ```

   This starts both:
   - Next.js on http://localhost:3000
   - WebSocket server on http://localhost:3001

### Environment Variables

```env
# Database
DATABASE_URL="file:./dev.db"

# Authentication
JWT_SECRET="your-secret-key"
JWT_EXPIRES_IN="7d"

# URLs
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_WS_URL="http://localhost:3001"
```

## Game Rules

### Points System
- Each player receives **100 points** total
- **Main points** (95 default): Used for auction bidding
- **Reserve points** (5 default): Locked until reserve phase
- Reserve = ceil(49 / player_count), Main = 100 - Reserve

### Auction Phase
1. Squares are auctioned one at a time
2. Bidding starts at 1 point, minimum raise is 1 point
3. Timer counts down; new bids reset the timer
4. Highest bidder when timer expires wins the square
5. Winning bid is deducted from player's main points

### Reserve Phase
1. Host triggers reserve phase after main auction
2. All unsold squares are assigned at 1 reserve point each
3. Players are assigned squares in order of remaining reserve points
4. Continues until all squares are assigned or no eligible players remain

### Ownership Limit
- Default max: 12 squares per player (configurable)
- Players at cap cannot bid or receive reserve assignments

## Project Structure

```
├── prisma/
│   └── schema.prisma      # Database schema
├── public/
│   └── teams/             # Team logo placeholders
├── server/
│   └── index.ts           # WebSocket server
├── src/
│   ├── app/               # Next.js App Router pages
│   ├── components/        # React components
│   ├── contexts/          # React contexts (Auth, Socket)
│   ├── hooks/             # Custom hooks
│   └── lib/               # Utilities, types, validation
└── package.json
```

## API Routes

- `POST /api/auth/signup` - Create account
- `POST /api/auth/login` - Log in
- `POST /api/auth/logout` - Log out
- `GET /api/auth/me` - Get current user
- `PATCH /api/profile` - Update profile
- `POST /api/profile/avatar` - Upload avatar
- `GET /api/rooms` - List user's rooms
- `POST /api/rooms` - Create room
- `POST /api/rooms/join` - Join room
- `GET /api/rooms/[roomId]` - Get room details

## WebSocket Events

### Client → Server
- `JOIN_ROOM` - Join a room
- `LEAVE_ROOM` - Leave a room
- `PLACE_BID` - Place a bid

### Host Actions
- `START_AUCTION` - Begin the auction
- `OPEN_SQUARE` - Open specific square (manual mode)
- `CLOSE_BIDDING` - End current auction early
- `PAUSE_TIMER` / `RESUME_TIMER` - Pause/resume
- `START_RESERVE` - Begin reserve phase
- `ASSIGN_RESERVE` - Assign next reserve square

### Server → Client
- `STATE_CHANGED` - Room state update
- `AUCTION_STARTED` - New square being auctioned
- `BID_PLACED` - New bid placed
- `SQUARE_SOLD` - Square awarded to winner
- `TIMER_UPDATE` - Timer state change
- `MEMBERS_UPDATE` - Player list update
- `GRID_UPDATE` - Grid state update

## Switching to PostgreSQL

1. Update `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```

2. Update `.env`:
   ```env
   DATABASE_URL="postgresql://user:password@host:5432/database"
   ```

3. Run migrations:
   ```bash
   npm run db:push
   ```

## Switching to S3 for Uploads

1. Update `.env`:
   ```env
   STORAGE_TYPE="s3"
   AWS_ACCESS_KEY_ID="your-key"
   AWS_SECRET_ACCESS_KEY="your-secret"
   AWS_REGION="us-east-1"
   AWS_S3_BUCKET="your-bucket"
   ```

2. Update `src/app/api/profile/avatar/route.ts` to use AWS SDK instead of filesystem.

## License

MIT
