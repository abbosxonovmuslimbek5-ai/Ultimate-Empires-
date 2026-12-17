# Ultimate Empires (multiplayer alpha)

## What it includes
- Real-time rooms with 6-character room codes
- Up to 4 players per room
- Shared territory map
- Gold and food income every 5 seconds
- Recruit troops, upgrade your territory, attack rival or neutral territories
- Server-authoritative game state using Socket.IO

## Run locally
1. Install Node.js 18 or newer.
2. In this folder run: `npm install`
3. Run: `npm start`
4. Open `http://localhost:3000`

## Publish
This is a Node.js web app, not a static site. Deploy the folder to a Node.js host that supports WebSockets (for example Render Web Service). Build command: `npm install`; Start command: `npm start`. Use the generated HTTPS URL as the Telegram Mini App URL.
