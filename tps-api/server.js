'use strict';

const http = require('node:http');
const crypto = require('node:crypto');

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 3017);
const TOKEN = process.env.TPS_API_TOKEN || '';
const MAX_BODY = 4096;
const STALE_AFTER_MS = 5000;

let latest = {
  online: false,
  tps: 0,
  tps1m: 0,
  tps5m: 0,
  tps15m: 0,
  players: 0,
  maxPlayers: 0,
  updatedAt: 0
};

function authorized(req) {
  if (!TOKEN) return false;
  const header = req.headers.authorization || '';
  const supplied = header.startsWith('Bearer ') ? header.slice(7) : '';
  const a = Buffer.from(supplied);
  const b = Buffer.from(TOKEN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function sendJson(res, status, value) {
  const body = Buffer.from(JSON.stringify(value));
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': body.length,
    'cache-control': 'no-store, max-age=0',
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET, OPTIONS',
    'access-control-allow-headers': 'Content-Type'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function numberInRange(value, min, max) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname !== '/api/tps') {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, OPTIONS',
      'access-control-allow-headers': 'Content-Type'
    });
    res.end();
    return;
  }

  if (req.method === 'GET') {
    const fresh = latest.updatedAt > 0 && Date.now() - latest.updatedAt <= STALE_AFTER_MS;
    sendJson(res, 200, {
      online: fresh && latest.online,
      tps: latest.tps,
      tps1m: latest.tps1m,
      tps5m: latest.tps5m,
      tps15m: latest.tps15m,
      players: latest.players,
      maxPlayers: latest.maxPlayers,
      updatedAt: latest.updatedAt || null
    });
    return;
  }

  if (req.method === 'POST') {
    if (!authorized(req)) {
      sendJson(res, 401, { error: 'Unauthorized' });
      return;
    }
    try {
      const data = JSON.parse(await readBody(req));
      const tps = numberInRange(data.tps, 0, 20);
      if (data.online !== true || tps === null) {
        sendJson(res, 400, { error: 'Invalid TPS payload' });
        return;
      }
      latest = {
        online: true,
        tps,
        tps1m: numberInRange(data.tps1m, 0, 20) ?? tps,
        tps5m: numberInRange(data.tps5m, 0, 20) ?? tps,
        tps15m: numberInRange(data.tps15m, 0, 20) ?? tps,
        players: Math.round(numberInRange(data.players, 0, 100000) ?? 0),
        maxPlayers: Math.round(numberInRange(data.maxPlayers, 0, 100000) ?? 0),
        updatedAt: Date.now()
      };
      sendJson(res, 200, { ok: true });
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON body' });
    }
    return;
  }

  res.setHeader('allow', 'GET, POST, OPTIONS');
  sendJson(res, 405, { error: 'Method not allowed' });
});

if (!TOKEN) {
  console.error('TPS_API_TOKEN is required. Refusing to start without an ingest secret.');
  process.exit(1);
}

server.listen(PORT, HOST, () => {
  console.log(`MaoLauncher TPS API listening on http://${HOST}:${PORT}/api/tps`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
