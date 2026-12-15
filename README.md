# LUDO EXTREME

Production-oriented Android Ludo project using Expo, React Native, Node.js, Express, and Socket.IO.

## Prerequisites

- Node.js 20 or newer
- npm
- Expo CLI
- Android Studio and an Android emulator, or Expo Go on Android

## Install

```bash
cd mobile
npm install

cd ../server
npm install
```

## Development

Start the backend:

```bash
cd server
npm run dev
```

Start the Expo app:

```bash
cd mobile
npx expo start
```

Online play needs the server to be reachable. Copy `mobile/.env.example` to `mobile/.env` and set `EXPO_PUBLIC_SOCKET_URL` (Expo reads `.env` from the `mobile` folder). For a physical Android device, use your computer's LAN IP (for example, `http://192.168.1.20:3001`). The value is built into the app, so rebuild the APK after changing it. Local and bot matches work offline.

## Tests

```bash
cd server
npm test
```

This covers the rules engine (captures, safe squares, exact home, no third six in a row, one token per square for each player, the kill rule at each difficulty (Easy 0%, Normal 25%, Hard 50%, Extreme 85%), full bot-vs-bot games, and the capture animation plan) and an end-to-end socket match.

## Project layout

- `mobile/src/game/`: the rules engine, bot AI and board geometry. This is the single source of truth and the server imports it, so deploy the server together with this folder.
- `mobile/src/screens/`: the app screens. Local and bot games run on the device; online games are rendered from server state.
- `server/src/sockets/socketHandlers.js`: rooms, lobby, authoritative turns, bots, and reconnects (see `SOCKET_EVENTS.md`).

## Android build

```bash
cd mobile
npx expo prebuild
npx expo run:android
npx eas build -p android
```

