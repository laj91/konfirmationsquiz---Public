# Quiz Game

Multiplayer quiz app inspired by classroom quiz games.

The project includes:
- Host screen for the presenter.
- Guest screen for players on phones.
- Remote control panel for controlling the game from another device.
- Optional Electron wrapper for desktop usage.

## Features

- Real-time gameplay with Socket.IO.
- Multiple game phases: lobby, question reveal, answer window, reveal, leaderboard, final.
- Speed-based scoring.
- Live answer progress and per-question stats.
- Reconnect support for guests (temporary disconnect recovery).
- Host authentication endpoint and remote token flow.

## Tech Stack

- Node.js + Express
- Socket.IO
- Vanilla JavaScript (client)
- Electron (optional desktop app)

## Project Structure

```text
.
├─ electron/
│  └─ main.js
├─ server/
│  ├─ index.js
│  ├─ questions.js
│  ├─ game/
│  ├─ socket/
│  └─ utils/
├─ public/
│  ├─ host/
│  ├─ guest/
│  ├─ remote/
│  ├─ images/
│  ├─ audio/
│  ├─ videos/
│  └─ slideshowimages/
└─ package.json
```

## Quick Start

### 1) Install dependencies

```bash
npm install
```

### 2) Run the server

```bash
npm start
```

Development with auto-reload:

```bash
npm run dev
```

### 3) Open the app pages

- Host: http://localhost:3000/host
- Guest: http://YOUR-LAN-IP:3000/guest
- Remote: http://localhost:3000/remote

The server also exposes an endpoint that returns the guest join URL:

- GET /api/url

## Scripts

- npm start: Run the Node server.
- npm run dev: Run with nodemon.
- npm run electron: Start Electron shell.
- npm run build:win: Build Windows app with electron-builder.
- npm run build:linux: Build Linux AppImage.

## Configuration

Environment variables (optional):

- PORT: Server port (default 3000).
- HOST_PASSWORD: Password for host authentication endpoint.
- GAME_CODE: If set, guests must enter this code to join.
- PUBLIC_URL: Public base URL used by /api/url.

Example (PowerShell):

```powershell
$env:HOST_PASSWORD = "my-password"
$env:GAME_CODE = "1234"
npm start
```

Example (bash):

```bash
HOST_PASSWORD=my-password GAME_CODE=1234 npm start
```

## Editing Quiz Questions

Question data lives in:

- server/questions.js

Each question contains:

- questionId
- question
- answers (array)
- correct (0-based answer index)
- points

The export includes media fields with null or empty defaults so the rest of the app can keep a stable data shape.

## Media Files

Media folders under public are currently ignored in Git so personal files are not committed:

- public/images
- public/audio
- public/videos
- public/slideshowimages

If you want to use media locally, place files in those folders and reference them from question data.

## Public Repository Notes

This repository is prepared for public sharing:

- Personal quiz content has been replaced with generic content.
- Media references were removed from server question data.
- Private media folders are ignored by Git.

Before publishing, still verify:

- No personal names in screenshots/videos committed elsewhere.
- No secrets in commit history.
- No production passwords checked into code.

## Troubleshooting

- Guests cannot connect:
  - Ensure all devices are on the same network.
  - Check firewall rules for the selected port.
  - Use the LAN IP shown by the server logs.

- Remote says session expired:
  - Re-authenticate from the host login flow.
  - Ensure host and remote point to the same server instance.

- Port already in use:
  - Change PORT or stop the process using that port.

## License

This project uses the MIT License. See [LICENSE](LICENSE).
