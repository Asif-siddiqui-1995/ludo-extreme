# Socket.IO Events

The server is the authoritative source for room and match state. Rules live in `mobile/src/game/engine.js` and are shared by the app and the server.

Every client event takes an optional acknowledgement callback that receives `{ ok: true, data? }` or `{ ok: false, message }`. Rejections are also sent as an `error` event. Each socket may send at most 20 events per second.

## Client to server

| Event | Purpose |
|---|---|
| `create_room` | Create an in-memory private room. Payload `{ name, capacity: 2-4, bots, difficulty }`, where `difficulty` is `Easy` (0% lined-up kills), `Normal` (25%), `Hard` (50%) or `Extreme` (85%, the default). The ack returns `{ room, playerId, secret }` |
| `join_room` | Join by six-character room code. Payload `{ code, name }`. The ack returns `{ room, playerId, secret }` |
| `leave_room` | Leave the current room |
| `player_ready` | Update temporary lobby readiness |
| `start_game` | Host starts a match |
| `roll_dice` | Request a server-generated dice roll |
| `move_token` | Request a validated token move. Payload `{ tokenIndex: 0-3 }` |
| `request_game_state` | Request the current room/game state |
| `reconnect_player` | Rejoin using `{ code, playerId, secret }` |
| `add_bot` | Add a bot in an available lobby slot |
| `remove_bot` | Remove a lobby bot |
| `pause_game` | Pause an active match for everyone |
| `resume_game` | Resume a paused match |

## Server to client

| Event | Purpose |
|---|---|
| `room_created` | Room code and initial state |
| `room_joined` | Confirmation of joining |
| `room_updated` | Lobby or player state update |
| `player_joined` | A human or bot joined |
| `player_left` | A room participant left |
| `game_started` | Match starts |
| `turn_changed` | Active turn changed |
| `dice_rolled` | Server-generated roll result |
| `valid_moves` | Server-approved movable tokens |
| `token_moved` | A token movement occurred |
| `token_captured` | An opponent landed on a token and sent it back to base |
| `token_home` | A token reached home |
| `player_won` | A player completed all tokens |
| `game_completed` | Final match result |
| `game_paused` | Match paused |
| `game_resumed` | Match resumed |
| `game_state` | `{ room, game, events }`: full state after every change |
| `error` | Rejected or invalid operation |
