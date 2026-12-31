/**
 * MECHFORGE Temporary In-Memory Multiplayer Match Server
 * - Holds NO persistent player profiles, credits, inventories, or Supabase connections.
 * - All queues, private rooms, and active authoritative matches live strictly in RAM
 *   and are deleted immediately once a room closes or match finishes.
 */

import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { ARENA_CONFIGS, AuthoritativeMatch, sanitizeDesignCosmetics } from './matchCore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');
const ARENA_IDS = Object.keys(ARENA_CONFIGS);

const app = express();
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    storage: 'none (in-memory match server only)',
    onlineClients: wss.clients.size,
    rooms: rooms.size,
    activeMatches: matches.size
  });
});

if (fs.existsSync(DIST)) {
  app.use('/MECHFORGE', express.static(DIST));
  app.use(express.static(DIST));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(DIST, 'index.html'));
  });
}

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const queues = {
  quick_1v1: [],
  ranked_1v1: [],
  ffa_4p: []
};
const rooms = new Map(); // code -> { code, mode, arenaId, durationSec, hostId, players: Map<id, { id, name, design, summaryStats, ready, ws }> }
const matches = new Map(); // matchId -> { sim, sockets: Map<playerId, ws> }
const playerMatches = new Map(); // playerId -> matchId

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return `MF-${out}`;
}

function send(ws, obj) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj));
}

function broadcastRoom(room) {
  const payload = {
    type: 'room_update',
    code: room.code,
    mode: room.mode,
    arenaId: room.arenaId,
    durationSec: room.durationSec,
    hostId: room.hostId,
    requiredPlayers: room.mode === 'private_ffa' ? 4 : 2,
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id, name: p.name, robotName: p.design?.name || 'Mech', ready: p.ready, design: p.design
    }))
  };
  for (const p of room.players.values()) send(p.ws, payload);
}

function launchMatch(mode, arenaId, durationSec, entries) {
  const matchId = `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const chosenArena = ARENA_CONFIGS[arenaId] ? arenaId : ARENA_IDS[Math.floor(Math.random() * ARENA_IDS.length)];
  const sim = new AuthoritativeMatch({
    id: matchId,
    mode,
    arenaId: chosenArena,
    durationSec,
    players: entries.map((e) => ({ id: e.id, name: e.name, design: sanitizeDesignCosmetics(e.design), summaryStats: e.summaryStats }))
  });
  const sockets = new Map();
  for (const e of entries) {
    sockets.set(e.id, e.ws);
    playerMatches.set(e.id, matchId);
  }

  const meta = { sim, sockets };
  matches.set(matchId, meta);

  const startMsg = {
    type: 'match_init',
    matchId,
    mode,
    arenaId: chosenArena,
    durationSec: sim.maxDuration,
    roster: sim.actors.map((a) => ({ id: a.id, name: a.name, color: a.color, design: a.design }))
  };
  for (const e of entries) send(e.ws, { ...startMsg, yourId: e.id });
}

// Authoritative 30Hz physics tick + 20Hz state broadcast
let tickCount = 0;
setInterval(() => {
  tickCount++;

  // Matchmaking pass: widen ranked rating window gradually over wait time
  const now = Date.now();
  // 1) Quick 1v1
  while (queues.quick_1v1.length >= 2) {
    const a = queues.quick_1v1.shift();
    const b = queues.quick_1v1.shift();
    if (a.ws.readyState === 1 && b.ws.readyState === 1) {
      launchMatch('quick_1v1', a.arenaId, 150, [a, b]);
    }
  }
  // 2) Ranked 1v1 with widening player-reported rating range
  for (let i = 0; i < queues.ranked_1v1.length; i++) {
    const a = queues.ranked_1v1[i];
    if (a.ws.readyState !== 1) continue;
    const waitedSec = (now - a.joinedAt) / 1000;
    const allowedDiff = waitedSec < 5 ? 150 : waitedSec < 12 ? 320 : waitedSec < 22 ? 600 : 9999;
    const matchIdx = queues.ranked_1v1.findIndex((b, j) => j > i && b.ws.readyState === 1 && Math.abs((b.rating || 1050) - (a.rating || 1050)) <= allowedDiff);
    if (matchIdx > i) {
      const b = queues.ranked_1v1.splice(matchIdx, 1)[0];
      queues.ranked_1v1.splice(i, 1);
      launchMatch('ranked_1v1', a.arenaId, 150, [a, b]);
      i--;
    }
  }
  // 3) Four-Player Free-for-All (1v1v1v1)
  while (queues.ffa_4p.length >= 4) {
    const group = queues.ffa_4p.splice(0, 4).filter((p) => p.ws.readyState === 1);
    if (group.length === 4) {
      launchMatch('ffa_4p', group[0].arenaId, 180, group);
    } else {
      queues.ffa_4p.unshift(...group);
      break;
    }
  }

  // Step active matches
  for (const [matchId, meta] of matches) {
    meta.sim.step(1 / 30);
    if (tickCount % 2 === 0 || meta.sim.finished) {
      const snap = meta.sim.getSnapshot();
      const packet = JSON.stringify({ type: 'match_state', matchId, ...snap });
      for (const ws of meta.sockets.values()) {
        if (ws && ws.readyState === 1) ws.send(packet);
      }
      if (meta.sim.finished) {
        for (const pid of meta.sockets.keys()) playerMatches.delete(pid);
        matches.delete(matchId); // Immediately purge finished match from memory
      }
    }
  }
}, 1000 / 30);

function removeFromQueues(playerId) {
  for (const q of Object.values(queues)) {
    const i = q.findIndex((e) => e.id === playerId);
    if (i >= 0) q.splice(i, 1);
  }
}

wss.on('connection', (ws) => {
  let myId = null;
  let myRoomCode = null;
  let myMatchId = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }

    if (msg.type === 'hello') {
      myId = String(msg.playerId || `anon_${Math.random().toString(36).slice(2, 8)}`);
      send(ws, { type: 'welcome', onlineCount: wss.clients.size });
      return;
    }

    if (msg.type === 'queue_join') {
      const mode = msg.mode === 'ranked_1v1' ? 'ranked_1v1' : msg.mode === 'ffa_4p' ? 'ffa_4p' : 'quick_1v1';
      myId = msg.playerId || myId;
      removeFromQueues(myId);
      queues[mode].push({
        id: myId,
        name: String(msg.name || 'PILOT').slice(0, 22),
        design: sanitizeDesignCosmetics(msg.design),
        summaryStats: msg.summaryStats,
        rating: Number(msg.rating) || 1050,
        arenaId: msg.arenaId,
        joinedAt: Date.now(),
        ws
      });
      send(ws, { type: 'queued', mode, count: queues[mode].length, needed: mode === 'ffa_4p' ? 4 : 2 });
      return;
    }

    if (msg.type === 'queue_cancel') {
      removeFromQueues(msg.playerId || myId);
      return;
    }

    if (msg.type === 'create_room') {
      myId = msg.playerId || myId;
      const code = makeCode();
      const mode = msg.mode === 'private_ffa' ? 'private_ffa' : 'private_1v1';
      const room = {
        code,
        mode,
        arenaId: ARENA_CONFIGS[msg.arenaId] ? msg.arenaId : 'cinder_basin',
        durationSec: Math.min(300, Math.max(60, Number(msg.durationSec) || 150)),
        hostId: myId,
        players: new Map()
      };
      room.players.set(myId, { id: myId, name: msg.name, design: sanitizeDesignCosmetics(msg.design), summaryStats: msg.summaryStats, ready: false, ws });
      rooms.set(code, room);
      myRoomCode = code;
      broadcastRoom(room);
      return;
    }

    if (msg.type === 'join_room') {
      myId = msg.playerId || myId;
      const code = String(msg.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) { send(ws, { type: 'room_error', error: `Room ${code} not found or expired.` }); return; }
      const cap = room.mode === 'private_ffa' ? 4 : 2;
      if (room.players.size >= cap && !room.players.has(myId)) {
        send(ws, { type: 'room_error', error: `Room ${code} is full (${cap}/${cap}).` });
        return;
      }
      room.players.set(myId, { id: myId, name: msg.name, design: sanitizeDesignCosmetics(msg.design), summaryStats: msg.summaryStats, ready: false, ws });
      myRoomCode = code;
      broadcastRoom(room);
      return;
    }

    if (msg.type === 'room_ready' && myRoomCode) {
      const room = rooms.get(myRoomCode);
      const p = room?.players.get(myId);
      if (p) {
        p.ready = Boolean(msg.ready);
        if (msg.design) p.design = sanitizeDesignCosmetics(msg.design);
        if (msg.summaryStats) p.summaryStats = msg.summaryStats;
        broadcastRoom(room);
      }
      return;
    }

    if (msg.type === 'room_config' && myRoomCode) {
      const room = rooms.get(myRoomCode);
      if (room && room.hostId === myId) {
        if (msg.mode === 'private_1v1' || msg.mode === 'private_ffa') room.mode = msg.mode;
        if (msg.arenaId && ARENA_CONFIGS[msg.arenaId]) room.arenaId = msg.arenaId;
        if (msg.durationSec) room.durationSec = Math.min(300, Math.max(60, Number(msg.durationSec)));
        broadcastRoom(room);
      }
      return;
    }

    if (msg.type === 'room_start' && myRoomCode) {
      const room = rooms.get(myRoomCode);
      if (!room || room.hostId !== myId) return;
      const req = room.mode === 'private_ffa' ? 4 : 2;
      const list = Array.from(room.players.values());
      if (list.length < req || !list.every((p) => p.ready)) {
        send(ws, { type: 'room_error', error: `Need ${req} ready players to start.` });
        return;
      }
      rooms.delete(myRoomCode);
      launchMatch(room.mode, room.arenaId, room.durationSec, list);
      return;
    }

    if (msg.type === 'room_leave' && myRoomCode) {
      const room = rooms.get(myRoomCode);
      if (room) {
        room.players.delete(myId);
        if (room.players.size === 0) rooms.delete(myRoomCode);
        else {
          if (room.hostId === myId) room.hostId = Array.from(room.players.keys())[0];
          broadcastRoom(room);
        }
      }
      myRoomCode = null;
      return;
    }

    if (msg.type === 'input') {
      const meta = matches.get(msg.matchId);
      if (meta && !meta.sim.finished) {
        myMatchId = msg.matchId;
        meta.sim.setInput(myId || msg.playerId, msg.input);
      }
      return;
    }

    if (msg.type === 'reconnect') {
      const meta = matches.get(msg.matchId);
      if (meta && meta.sockets.has(msg.playerId)) {
        myId = msg.playerId;
        myMatchId = msg.matchId;
        meta.sockets.set(myId, ws);
        playerMatches.set(myId, myMatchId);
        meta.sim.markReconnected(myId);
        send(ws, { type: 'reconnected', matchId: msg.matchId });
      }
    }
  });

  ws.on('close', () => {
    if (myId) removeFromQueues(myId);
    if (myRoomCode && rooms.has(myRoomCode)) {
      const room = rooms.get(myRoomCode);
      room.players.delete(myId);
      if (room.players.size === 0) rooms.delete(myRoomCode);
      else {
        if (room.hostId === myId) room.hostId = Array.from(room.players.keys())[0];
        broadcastRoom(room);
      }
    }
    const activeMid = myMatchId || (myId ? playerMatches.get(myId) : null);
    if (activeMid && matches.has(activeMid)) {
      matches.get(activeMid).sim.markDisconnected(myId);
      playerMatches.delete(myId);
    }
  });
});

const PORT = Number(process.env.PORT || 8080);
server.listen(PORT, '0.0.0.0', () => {
  console.log(`MECHFORGE temporary match server (in-memory only) listening on 0.0.0.0:${PORT}`);
});
