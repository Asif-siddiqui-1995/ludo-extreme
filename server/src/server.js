import http from 'node:http';
import { pathToFileURL } from 'node:url';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { Server } from 'socket.io';
import { registerSocketHandlers } from './sockets/socketHandlers.js';

export function createGameServer(options) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));
  app.use(rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  }));

  const server = http.createServer(app);
  const io = new Server(server, {
    transports: ['websocket', 'polling'],
    maxHttpBufferSize: 16 * 1024,
    cors: { origin: true, methods: ['GET', 'POST'] },
  });
  const { rooms } = registerSocketHandlers(io, options);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', rooms: rooms.size, connections: io.engine.clientsCount });
  });

  return { app, server, io, rooms };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { server } = createGameServer();
  const port = Number(process.env.PORT || 3001);
  server.listen(port, '0.0.0.0', () => {
    console.log(`LUDO EXTREME server listening on port ${port}`);
  });
}
