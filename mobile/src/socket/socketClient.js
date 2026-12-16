import { io } from 'socket.io-client';

export const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || 'http://localhost:3001';

// For the first call of an online match: a hosted server that went to sleep can
// take about a minute to wake up.
export const WAKE_TIMEOUT_MS = 75000;

let socket;
let session = null; // { code, playerId, secret } of the room we are seated in
let seatLostHandler = null;

// Called when we come back too late and the server has given up our seat.
export function onSeatLost(handler) {
  seatLostHandler = handler;
}

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket'],
      reconnection: true,
      timeout: 10000,
    });
    // After a dropped connection, reclaim our seat with the credential the server gave us.
    socket.io.on('reconnect', () => {
      if (session) socket.emit('reconnect_player', session, (response) => {
        if (response?.ok) return;
        session = null;
        seatLostHandler?.();
      });
    });
  }
  return socket;
}

export function setSession(next) {
  session = next;
}

export function getSession() {
  return session;
}

// Emits with an acknowledgement; resolves { ok, data?, message? } and never rejects.
export function call(event, payload = {}, timeoutMs = 8000) {
  const client = getSocket();
  return new Promise((resolve) => {
    if (!client.connected) client.connect();
    client.timeout(timeoutMs).emit(event, payload, (error, response) => {
      if (error) resolve({ ok: false, message: `Cannot reach the game server (${SOCKET_URL})` });
      else resolve(response || { ok: false, message: 'No response from server' });
    });
  });
}

export function leaveRoom() {
  if (session) getSocket().emit('leave_room', {}, () => {});
  session = null;
}
