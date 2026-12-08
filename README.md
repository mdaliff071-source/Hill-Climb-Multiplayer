# Fleet-IO

Mobile-first browser multiplayer space game prototype.

## Current features
- Main menu and pilot name
- Online room browser, room creation and joining
- Cloudflare Worker WebSocket endpoint
- Durable Object room lobby with room membership and real-time player movement
- Mobile joystick and keyboard controls

## Cloudflare setup
Deploy with Wrangler from a supported computer or through the connected Cloudflare Git integration. Android ARM Termux cannot run Wrangler's workerd runtime locally.

## Current limitations
- This is the first multiplayer foundation. Player accounts, saved progression, combat, AI pirates, solar systems, energy pickups and regional matchmaking are not implemented yet.
