# Super Bowl Squares Auction - TODO

## Completed
- [x] 2026 NFL Playoff teams with correct logos (14 teams)
- [x] Removed reserve points system - now 100 starting points only
- [x] Implemented cleanup phase (order: most points first, tiebreaker = fewest squares)
- [x] Host can delete rooms
- [x] Host can alter player points
- [x] Host can skip current auction square

## In Progress / Needs Testing
- [ ] Test the full auction flow end-to-end
- [ ] Test cleanup phase ordering logic
- [ ] Test host controls (delete room, alter points, skip square)
- [ ] Verify WebSocket events work correctly for all new features

## Remaining Tasks

### Retro/Vintage Football Theme
- [ ] Add pixel/retro font (e.g., Press Start 2P, VT323)
- [ ] Create retro color palette (vintage football colors)
- [ ] Add "football attitude" copywriting throughout UI
- [ ] Style buttons, cards, grid with retro aesthetic
- [ ] Add CRT/scanline effects or vintage textures (optional)
- [ ] Update logo/branding to match theme

### Quality of Life Features
- [ ] Add sound effects for bids/sales
- [ ] Add toast notifications for events
- [ ] Improve mobile responsiveness
- [ ] Add keyboard shortcuts for bidding
- [ ] Export results to PDF

### Technical Debt
- [ ] Add proper error handling for all API routes
- [ ] Add loading states for all async operations
- [ ] Add proper TypeScript types for socket events
- [ ] Add unit tests for critical functions
- [ ] Add E2E tests for auction flow

### Future Enhancements
- [ ] Add spectator mode
- [ ] Add chat functionality
- [ ] Add room history/past auctions
- [ ] Add custom team selection per room
- [ ] Add buy-in payment integration
