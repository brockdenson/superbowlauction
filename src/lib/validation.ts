import { z } from 'zod'

export const signupSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  displayName: z.string().min(2, 'Display name must be at least 2 characters').max(50, 'Display name must be less than 50 characters'),
})

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const updateProfileSchema = z.object({
  displayName: z.string().min(2, 'Display name must be at least 2 characters').max(50, 'Display name must be less than 50 characters').optional(),
})

export const createRoomSchema = z.object({
  name: z.string().min(1, 'Room name is required').max(100, 'Room name must be less than 100 characters'),
  buyInAmount: z.number().int().min(0, 'Buy-in must be non-negative').default(10),
  maxSquaresPerPerson: z.number().int().min(1).max(49).default(12),
  auctionTimerSeconds: z.number().int().min(10).max(300).default(30),
  timerResetSeconds: z.number().int().min(5).max(300).default(30),
  autoAdvance: z.boolean().default(true),
  saleOrderMode: z.enum(['seed', 'random', 'manual']).default('seed'),
})

export const bidSchema = z.object({
  squareId: z.string().uuid('Invalid square ID'),
  amount: z.number().int().min(1, 'Bid must be at least 1 point'),
})

export const teamSchema = z.object({
  conference: z.enum(['AFC', 'NFC']),
  seed: z.number().int().min(1).max(7),
  name: z.string().min(1).max(100),
  abbrev: z.string().min(2).max(5),
  logoPath: z.string().nullable().optional(),
})

export type SignupInput = z.infer<typeof signupSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
export type CreateRoomInput = z.infer<typeof createRoomSchema>
export type BidInput = z.infer<typeof bidSchema>
export type TeamInput = z.infer<typeof teamSchema>
