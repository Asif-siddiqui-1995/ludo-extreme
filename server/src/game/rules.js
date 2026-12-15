// The rules live in the mobile app so local, bot and online games share one
// implementation. The server re-exports them; deploy the server together with
// the mobile/src/game folder.
export * from '../../../mobile/src/game/engine.js';
export * from '../../../mobile/src/game/bot.js';
