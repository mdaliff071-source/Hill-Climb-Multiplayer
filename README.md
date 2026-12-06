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


## Latest game update
- Five selectable environments: Green Hills, Desert Run, Snow Peaks, Lava Ridge, and Night Valley.
- Five selectable vehicles are packed in `public/cars.png` as a 5-frame horizontal sprite sheet (each frame is 80×64 px).
- The gold collectible is `public/coin.png` (64×64 px).
- Coin balance and per-stage collected coins are saved in the browser's local storage.
- Selected car and stage are sent to the multiplayer room; players in different stages are not drawn together.
- Choose a stage and car from the main menu before pressing PLAY.


## Garage and connection display
- The main menu includes a live preview for all five stages and the selected car sprite.
- The HUD shows the current stage, saved coin balance, player count, distance, and measured WebSocket round-trip ping.
- Ping is measured from the browser to the Cloudflare Worker; it is not a direct player-to-player measurement.


## Automated checks
GitHub Actions checks the browser client and Worker JavaScript syntax and runs project smoke tests whenever code is pushed or a pull request is opened.

- Fuel drains while accelerating; red fuel cans on the road refill the tank. When fuel runs out, the player can restart the run.

- Each stage has a finish line and progress meter. Completing a stage unlocks the next stage in the rotation.
