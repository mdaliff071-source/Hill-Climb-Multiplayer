# Hill Climb Multiplayer

Mobile-friendly 2D side-view multiplayer racing prototype.

## Included
- Browser game and touch controls
- WebSocket connection
- Cloudflare Worker
- Durable Object race room
- Wrangler configuration

## Deploy
1. Push the whole project to GitHub.
2. Connect the repository in Cloudflare Workers & Pages.
3. Build command: leave blank.
4. Deploy command: `npx wrangler deploy`
5. Root directory: `/`

The Worker URL is also the game URL. The client connects to `/ws` on the same domain.

This is an early multiplayer prototype. Player positions are shared, while car physics are currently client-side.
