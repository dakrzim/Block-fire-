'use strict';
/* BLOCK FIRE — servidor multiplayer (sem dependências: HTTP + WebSocket RFC 6455 próprio).
   Serve o jogo em "/" e o WebSocket em "/ws". Variáveis: PORT, GAME_FILE. */
const http = require('http'), crypto = require('crypto'), fs = require('fs'), path = require('path'), vm = require('vm');
const PORT = +process.env.PORT || 8080;
const GAME_FILE = process.env.GAME_FILE || [path.join(__dirname, 'public', 'index.html'), path.join(__dirname, 'index.html')].find(f => fs.existsSync(f)) || path.join(__dirname, 'public', 'index.html');

/* ---- dados do jogo (mesma fonte do cliente: armas, modos, faca) ---- */
const gctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, 'game_data.js'), 'utf8') + '\n;this.WEAPONS=WEAPONS;this.MODES=MODES;this.KNIFE=KNIFE_SPEC;', gctx);
const { WEAPONS, MODES, KNIFE } = gctx;
const MAPS = ['dust', 'neon', 'factory', 'jungle', 'frost', 'urban', 'temple', 'port'];
const ONLINE_MODES = {
  tdm: { max: 10, min: 2, limit: 30, teams: true },
  dom: { max: 10, min: 2, limit: 200, teams: true, dom: true },
  ffa: { max: 8, min: 2, limit: 20, teams: false },
  duel: { max: 2, min: 2, limit: 3, teams: false, rounds: true }
};
let MAP_PTS = {}; try { MAP_PTS = JSON.parse(fs.readFileSync(path.join(__dirname, 'map_points.json'), 'utf8')) } catch (e) { console.warn('map_points.json ausente: dominação desativada'); delete ONLINE_MODES.dom }
const TICK = 50, RESPAWN = 3.2, SPAWN_PROT = 2, COUNTDOWN = 3.6, MATCH_TIME = 300;
const LIM = { conns: 800, rooms: 200 };

const now = () => Date.now() / 1000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v, d = 0) => (typeof v === 'number' && isFinite(v)) ? v : d;
const r2 = v => Math.round(v * 100) / 100;
const CODE_CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

const players = new Map(), rooms = new Map();
let nextId = 1;

/* ================= WebSocket mínimo ================= */
function wsAccept(key) { return crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64'); }
function frame(op, payload) {
  const b = Buffer.isBuffer(payload) ? payload : Buffer.from(payload);
  const n = b.length; let h;
  if (n < 126) h = Buffer.from([0x80 | op, n]);
  else if (n < 65536) { h = Buffer.alloc(4); h[0] = 0x80 | op; h[1] = 126; h.writeUInt16BE(n, 2) }
  else { h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2) }
  return Buffer.concat([h, b]);
}
class Conn {
  constructor(sock) { this.sock = sock; this.buf = Buffer.alloc(0); this.frag = null; this.open = true; this.onmsg = null; this.onclose = null;
    sock.on('data', d => this.data(d)); sock.on('close', () => this.close()); sock.on('error', () => this.close()); }
  data(d) {
    this.buf = Buffer.concat([this.buf, d]);
    if (this.buf.length > 1 << 20) return this.kill();
    for (;;) {
      const b = this.buf; if (b.length < 2) return;
      const fin = !!(b[0] & 0x80), op = b[0] & 15, masked = !!(b[1] & 0x80); let len = b[1] & 127, off = 2;
      if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4 }
      else if (len === 127) { if (b.length < 10) return; const L = b.readBigUInt64BE(2); if (L > 65536n) return this.kill(); len = Number(L); off = 10 }
      if (!masked) return this.kill();
      if (len > 65536) return this.kill();
      if (b.length < off + 4 + len) return;
      const mk = b.subarray(off, off + 4), p = Buffer.from(b.subarray(off + 4, off + 4 + len));
      for (let i = 0; i < len; i++) p[i] ^= mk[i & 3];
      this.buf = b.subarray(off + 4 + len);
      if (op === 8) { try { this.sock.write(frame(8, p.subarray(0, 2))) } catch (e) {} return this.kill() }
      if (op === 9) { this.raw(frame(10, p)); continue }
      if (op === 10) continue;
      if (op === 1 || op === 0) {
        this.frag = this.frag ? Buffer.concat([this.frag, p]) : p;
        if (this.frag.length > 65536) return this.kill();
        if (fin) { const s = this.frag.toString('utf8'); this.frag = null; if (this.onmsg) this.onmsg(s) }
      }
    }
  }
  raw(b) { if (!this.open) return; if (this.sock.writableLength > 2e6) return; try { this.sock.write(b) } catch (e) {} }
  send(o) { this.raw(frame(1, typeof o === 'string' ? o : JSON.stringify(o))) }
  kill() { try { this.sock.destroy() } catch (e) {} this.close() }
  close() { if (!this.open) return; this.open = false; if (this.onclose) this.onclose() }
}

/* ================= HTTP ================= */
const server = http.createServer((req, res) => {
  const u = req.url.split('?')[0];
  if (u === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
  if (u === '/api/rooms') { res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); return res.end(JSON.stringify({ online: players.size, rooms: publicList() })); }
  if (u === '/' || u === '/index.html') {
    fs.readFile(GAME_FILE, (e, d) => {
      if (e) { res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('BLOCK FIRE server ativo. Coloque o jogo em ' + GAME_FILE); }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' }); res.end(d);
    }); return;
  }
  res.writeHead(404); res.end('not found');
});
server.on('upgrade', (req, sock) => {
  if (req.url.split('?')[0] !== '/ws' || req.headers.upgrade?.toLowerCase() !== 'websocket' || !req.headers['sec-websocket-key'] || players.size >= LIM.conns) { sock.destroy(); return; }
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + wsAccept(req.headers['sec-websocket-key']) + '\r\n\r\n');
  sock.setNoDelay(true); onConnect(new Conn(sock));
});

/* ================= jogadores / salas ================= */
function cleanName(s) { s = String(s || '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 14); return s || 'Jogador' + Math.floor(Math.random() * 900 + 100) }
function onConnect(c) {
  const p = { id: nextId++, c, name: 'Jogador', room: null, team: 1, look: {}, load: {}, msgs: 0, t0: now() };
  resetPlayer(p); players.set(p.id, p);
  c.onmsg = s => { if (++p.msgs > 400 && now() - p.t0 < 5) return c.kill(); if (now() - p.t0 >= 5) { p.t0 = now(); p.msgs = 0 }
    let m; try { m = JSON.parse(s) } catch (e) { return } if (m && typeof m.t === 'string') { try { handle(p, m) } catch (e) { console.error('erro handle', m.t, e) } } };
  c.onclose = () => { leaveRoom(p); players.delete(p.id) };
  c.send({ t: 'welcome', id: p.id, modes: Object.keys(ONLINE_MODES), maps: MAPS });
}
function resetPlayer(p) { Object.assign(p, { rw: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, flags: 4, cur: 1, alive: true, hp: 100, kills: 0, deaths: 0, score: 0, hs: 0, respAt: 0, protUntil: 0, ready: false, bucket: {}, lastState: 0 }) }
function newCode() { for (;;) { let s = ''; for (let i = 0; i < 5; i++) s += CODE_CH[Math.floor(Math.random() * CODE_CH.length)]; if (!rooms.has(s)) return s } }
function roomInfo(r) { return { code: r.code, mode: r.mode, map: r.map, priv: r.priv, state: r.state, host: r.host, max: ONLINE_MODES[r.mode].max, startIn: r.autoAt ? Math.max(0, Math.ceil(r.autoAt - now())) : 0,
  players: [...r.players.values()].map(p => ({ id: p.id, name: p.name, team: p.team, look: p.look, load: p.load })) } }
function publicList() { return [...rooms.values()].filter(r => !r.priv && r.players.size < ONLINE_MODES[r.mode].max).map(r => ({ code: r.code, mode: r.mode, map: r.map, n: r.players.size, max: ONLINE_MODES[r.mode].max, state: r.state })) }
function bcast(r, o, except) { const s = JSON.stringify(o); for (const p of r.players.values()) if (p !== except) p.c.send(s) }
function sendRoom(r) { bcast(r, { t: 'room', room: roomInfo(r) }) }
function freeSlot(r) { const used = new Set([...r.players.values()].map(q => q.team)); let i = 1; while (used.has(i)) i++; return i }
function balanceTeam(r) { if (!ONLINE_MODES[r.mode].teams) return 1; let a = 0, b = 0; for (const p of r.players.values()) p.team === 1 ? a++ : b++; return a <= b ? 1 : 2 }
function createRoom(p, mode, map, priv) {
  if (!ONLINE_MODES[mode]) mode = 'tdm'; if (!MAPS.includes(map)) map = 'dust';
  if (rooms.size >= LIM.rooms) return null;
  const r = { code: newCode(), mode, map, priv: !!priv, host: p.id, players: new Map(), state: 'lobby', autoAt: 0, tA: 0, tB: 0, startAt: 0, endAt: 0, quick: false };
  rooms.set(r.code, r); joinRoom(p, r); return r;
}
function joinRoom(p, r) {
  if (p.room) leaveRoom(p);
  const M = ONLINE_MODES[r.mode]; if (r.players.size >= M.max) return false;
  resetPlayer(p); p.room = r; p.team = M.teams ? balanceTeam(r) : freeSlot(r); r.players.set(p.id, p);
  sendRoom(r);
  if (r.state === 'playing') { p.ready = true; p.protUntil = now() + SPAWN_PROT; p.c.send({ t: 'start', room: roomInfo(r), late: true, left: Math.max(0, Math.ceil(r.endAt - now())), score: scoreMsg(r), dom: domMsg(r) }); }
  checkAuto(r); return true;
}
function leaveRoom(p) {
  const r = p.room; if (!r) return; p.room = null; r.players.delete(p.id);
  if (!r.players.size) { rooms.delete(r.code); return }
  if (r.host === p.id) r.host = r.players.values().next().value.id;
  bcast(r, { t: 'left', id: p.id }); sendRoom(r);
  if (r.state === 'playing' && r.players.size < ONLINE_MODES[r.mode].min) endMatch(r, true);
  checkAuto(r);
}
function checkAuto(r) { // partida rápida inicia sozinha: 3 s se cheia, 12 s com o mínimo
  if (r.state !== 'lobby' || !r.quick) return;
  const M = ONLINE_MODES[r.mode], n = r.players.size;
  if (n < M.min) { r.autoAt = 0; return }
  const t = now() + (n >= M.max ? 3 : 12); if (!r.autoAt || t < r.autoAt) r.autoAt = t;
}
function startMatch(r) {
  if (r.state !== 'lobby') return; const M = ONLINE_MODES[r.mode];
  if (r.players.size < M.min) return;
  r.state = 'loading'; r.autoAt = 0; r.tA = r.tB = 0; r.loadAt = now(); r.roundAt = 0; r.domT = 0; r.domS = 0; r.pts = M.dom ? (MAP_PTS[r.map] || []).map(q => ({ ...q, owner: 0, cap: 0 })) : null;
  for (const p of r.players.values()) { resetPlayer(p); p.alive = true }
  bcast(r, { t: 'start', room: roomInfo(r), late: false });
}
function goMatch(r) {
  r.state = 'playing'; r.startAt = now() + COUNTDOWN; r.endAt = r.startAt + MATCH_TIME;
  for (const p of r.players.values()) p.protUntil = r.startAt + SPAWN_PROT;
  bcast(r, { t: 'go', cd: COUNTDOWN });
}
function scoreMsg(r) { return { t: 'score', tA: r.tA, tB: r.tB, left: Math.max(0, Math.ceil(r.endAt - now())), p: [...r.players.values()].map(p => [p.id, p.kills, p.deaths, p.score, p.hs, p.rw]) } }
function domMsg(r) { return r.pts ? { t: 'dom', p: r.pts.map(q => [q.owner, r2(q.cap)]) } : null }
function endMatch(r, abandon) {
  if (r.state !== 'playing') return; r.state = 'ended'; r.endedAt = now(); const M = ONLINE_MODES[r.mode]; let win = 0;
  if (M.teams) win = r.tA === r.tB ? 0 : r.tA > r.tB ? 1 : 2;
  else { const key = p => M.rounds ? p.rw : p.kills; let best = null, tie = false; for (const p of r.players.values()) { if (!best || key(p) > key(best)) { best = p; tie = false } else if (key(p) === key(best)) tie = true } win = (best && !(M.rounds && tie)) ? best.id : 0 }
  bcast(r, { ...scoreMsg(r), t: 'end', win, abandon: !!abandon });
}

/* ================= mensagens ================= */
function handle(p, m) {
  switch (m.t) {
    case 'hello': p.name = cleanName(m.name); p.look = sanitizeLook(m.look); p.load = sanitizeLoad(m.load); p.c.send({ t: 'hi', name: p.name, id: p.id }); break;
    case 'ping': p.c.send({ t: 'pong', k: m.k }); break;
    case 'list': p.c.send({ t: 'rooms', rooms: publicList(), online: players.size }); break;
    case 'create': if (p.room) leaveRoom(p); { const r = createRoom(p, m.mode, m.map, m.priv); if (!r) p.c.send({ t: 'err', msg: 'Servidor cheio' }); } break;
    case 'quick': { if (p.room) leaveRoom(p); const mode = ONLINE_MODES[m.mode] ? m.mode : 'tdm';
      let best = null; for (const r of rooms.values()) { if (r.priv || r.mode !== mode || r.players.size >= ONLINE_MODES[mode].max || (r.state !== 'lobby' && r.state !== 'playing') || (r.state === 'lobby' && !r.quick)) continue;
        const sc = (r.state === 'playing' ? 1 : 2) * 100 + r.players.size; if (!best || sc > best.sc) best = { r, sc } }
      if (best) joinRoom(p, best.r); else { const r = createRoom(p, mode, MAPS[Math.floor(Math.random() * MAPS.length)], false); if (r) { r.quick = true; checkAuto(r) } } break; }
    case 'join': { const r = rooms.get(String(m.code || '').toUpperCase().trim());
      if (!r) return p.c.send({ t: 'err', msg: 'Sala não encontrada' });
      if (r.players.size >= ONLINE_MODES[r.mode].max) return p.c.send({ t: 'err', msg: 'Sala cheia' });
      if (r.state === 'ended' || r.state === 'loading') return p.c.send({ t: 'err', msg: 'Partida em transição, tente de novo' });
      joinRoom(p, r); break; }
    case 'leave': leaveRoom(p); p.c.send({ t: 'left', id: p.id, self: true }); break;
    case 'cfg': { const r = p.room; if (!r || r.host !== p.id || r.state !== 'lobby') return; if (MAPS.includes(m.map)) r.map = m.map;
      if (ONLINE_MODES[m.mode] && m.mode !== r.mode) { if (r.players.size > ONLINE_MODES[m.mode].max) return; r.mode = m.mode; let i = 0; for (const q of r.players.values()) { q.team = ONLINE_MODES[r.mode].teams ? (i % 2) + 1 : i + 1; i++ } }
      if (typeof m.priv === 'boolean') r.priv = m.priv; sendRoom(r); break; }
    case 'team': { const r = p.room; if (!r || r.state !== 'lobby' || !ONLINE_MODES[r.mode].teams) return; const t = m.team === 2 ? 2 : 1; let n = 0; for (const q of r.players.values()) if (q.team === t) n++;
      if (n < ONLINE_MODES[r.mode].max / 2) { p.team = t; sendRoom(r) } break; }
    case 'start': { const r = p.room; if (!r || r.host !== p.id) return; if (r.players.size < ONLINE_MODES[r.mode].min) return p.c.send({ t: 'err', msg: 'Precisa de pelo menos 2 jogadores' }); startMatch(r); break; }
    case 'ready': { const r = p.room; if (!r) return; p.ready = true; if (r.state === 'loading' && [...r.players.values()].every(q => q.ready)) goMatch(r); break; }
    case 'state': onState(p, m); break;
    case 'fx': { const r = p.room; if (!r || r.state !== 'playing' || !p.alive) return; bcast(r, { t: 'fx', id: p.id, w: String(m.w || '').slice(0, 12), ex: r2(num(m.ex)), ey: r2(num(m.ey)), ez: r2(num(m.ez)) }, p); break; }
    case 'hit': onHit(p, m); break;
  }
}
function sanitizeLook(l) { l = l || {}; const s = v => typeof v === 'string' ? v.slice(0, 20) : null; return { cskin: s(l.cskin), head: s(l.head), gloves: s(l.gloves), back: s(l.back) } }
function sanitizeLoad(l) { l = l || {}; const w = v => (typeof v === 'string' && WEAPONS[v]) ? v : null; const s = v => typeof v === 'string' ? v.slice(0, 20) : null; return { s1: w(l.s1), s2: w(l.s2), s3: w(l.s3), knife: s(l.knife), sk: l.sk && typeof l.sk === 'object' ? Object.fromEntries(Object.entries(l.sk).slice(0, 4).map(([k, v]) => [String(k).slice(0, 12), String(v).slice(0, 16)])) : {} } }
function onState(p, m) {
  const r = p.room; if (!r || r.state !== 'playing') return; const t = now(); if (!p.alive) return;
  const x = num(m.x), y = num(m.y), z = num(m.z);
  // validação básica de velocidade (anti-teleporte): máx ~16 m/s horizontal com folga
  if (p.lastState) { const dt = Math.max(.02, t - p.lastState), d = Math.hypot(x - p.x, z - p.z); if (!process.env.BF_TEST_FREE_MOVE && d > 18 * dt + 1.5 && p.lastState && t - p.lastState < 1) { p.c.send({ t: 'fix', x: p.x, y: p.y, z: p.z }); return } }
  p.x = clamp(x, -200, 200); p.y = clamp(y, -50, 100); p.z = clamp(z, -200, 200); p.yaw = num(m.yaw); p.pitch = clamp(num(m.pitch), -1.6, 1.6); p.cur = clamp(m.cur | 0, 1, 4);
  p.flags = (m.c ? 1 : 0) | (m.s ? 2 : 0) | (m.g ? 4 : 0) | (m.r ? 8 : 0); p.lastState = t;
}
function weaponOf(p, id) { return id === 'knife' ? KNIFE : WEAPONS[id] }
function onHit(p, m) {
  const r = p.room; if (!r || r.state !== 'playing') return; const t = now();
  if (t < r.startAt + .3 || !p.alive) return;
  const v = r.players.get(m.v | 0); if (!v || v === p || !v.alive || t < v.protUntil) return;
  if (ONLINE_MODES[r.mode].teams && v.team === p.team) return;
  const wid = String(m.w || ''), sp = weaponOf(p, wid); if (!sp) return;
  // a arma precisa ser uma das equipadas pelo jogador
  if (wid !== 'knife' && wid !== p.load.s1 && wid !== p.load.s2 && wid !== p.load.s3) return;
  const isK = wid === 'knife', pel = isK ? 1 : (sp.pel || 1), rate = sp.rate || .1;
  const bk = p.bucket[wid] || (p.bucket[wid] = { n: pel * 3, t }); bk.n = Math.min(pel * 3, bk.n + (t - bk.t) * pel / (rate * .8)); bk.t = t; if (bk.n < 1) return; bk.n--;
  const dx = v.x - p.x, dz = v.z - p.z, dy = (v.y + .9) - (p.y + 1.6), dist = Math.hypot(dx, dy, dz);
  if (dist > (sp.range || 3.4) * 1.15 + 4) return;
  let head = !isK && !!m.h, dmg;
  if (isK) { const f1x = -Math.sin(p.yaw), f1z = -Math.cos(p.yaw), f2x = -Math.sin(v.yaw), f2z = -Math.cos(v.yaw); dmg = (f1x * f2x + f1z * f2z) > .5 ? 200 : KNIFE.dmg }
  else { const fall = dist <= sp.range * .6 ? 1 : Math.max(.5, 1 - (dist - sp.range * .6) / (sp.range * .8)); dmg = sp.dmg * (head ? sp.head : 1) * fall }
  v.hp -= dmg;
  bcast(r, { t: 'dmg', to: v.id, from: p.id, hp: Math.max(0, Math.round(v.hp)), head, w: wid });
  if (v.hp <= 0) killPlayer(r, v, p, head, wid);
}
function killPlayer(r, v, att, head, wid) {
  const M = ONLINE_MODES[r.mode];
  v.alive = false; v.hp = 0; v.deaths++; v.respAt = now() + RESPAWN;
  att.kills++; att.score += head ? 150 : 100; if (head) att.hs++;
  if (M.rounds) { att.rw++; v.respAt = Infinity; r.roundAt = now() + 3 } else if (M.teams && !M.dom) { att.team === 1 ? r.tA++ : r.tB++ }
  bcast(r, { t: 'kill', k: att.id, v: v.id, w: wid, head: !!head }); bcast(r, scoreMsg(r));
  const lim = M.limit;
  if (M.rounds ? att.rw >= lim : M.dom ? false : M.teams ? (r.tA >= lim || r.tB >= lim) : att.kills >= lim) endMatch(r);
}

/* ---- dominação: captura de pontos no servidor ---- */
function domTick(r, dt) {
  let changed = false;
  for (const q of r.pts) {
    let n1 = 0, n2 = 0;
    for (const p of r.players.values()) if (p.alive && p.y < 4 && Math.hypot(p.x - q.x, p.z - q.z) < q.r) p.team === 1 ? n1++ : n2++;
    if (n1 && !n2) q.cap = Math.min(1, q.cap + dt * .22 * Math.min(2, n1)); else if (n2 && !n1) q.cap = Math.max(-1, q.cap - dt * .22 * Math.min(2, n2));
    const o = q.cap >= 1 ? 1 : q.cap <= -1 ? 2 : q.owner; if (o !== q.owner) { q.owner = o; changed = true }
  }
  r.domS = (r.domS || 0) + dt; if (changed || r.domS >= .25) { r.domS = 0; bcast(r, domMsg(r)) }
  r.domT += dt;
  if (r.domT >= 1.5) { r.domT = 0; let any = false; for (const q of r.pts) if (q.owner) { q.owner === 1 ? r.tA++ : r.tB++; any = true }
    if (any) { bcast(r, scoreMsg(r)); const lim = ONLINE_MODES[r.mode].limit; if (r.tA >= lim || r.tB >= lim) endMatch(r) } }
}

/* ================= laço do servidor ================= */
setInterval(() => {
  const t = now();
  for (const r of rooms.values()) {
    if (r.state === 'lobby' && r.autoAt && t >= r.autoAt) startMatch(r);
    else if (r.state === 'lobby' && r.autoAt && Math.floor(t * 2) % 2 === 0 && (t - (r._ls || 0)) > 4) { r._ls = t; sendRoom(r) }
    else if (r.state === 'loading' && t - r.loadAt > 20) goMatch(r); // quem não carregou entra depois
    else if (r.state === 'playing') {
      for (const p of r.players.values()) if (!p.alive && t >= p.respAt) { p.alive = true; p.hp = 100; p.protUntil = t + SPAWN_PROT; p.lastState = 0; bcast(r, { t: 'resp', id: p.id }) }
      if (r.roundAt && t >= r.roundAt) { r.roundAt = 0; for (const p of r.players.values()) { p.alive = true; p.hp = 100; p.protUntil = t + SPAWN_PROT; p.lastState = 0; bcast(r, { t: 'resp', id: p.id }) } }
      if (r.pts && t >= r.startAt) domTick(r, TICK / 1000);
      const arr = []; for (const p of r.players.values()) arr.push([p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.yaw), r2(p.pitch), p.flags | (p.alive ? 16 : 0), p.cur]);
      bcast(r, { t: 'snap', p: arr });
      if (t >= r.endAt) endMatch(r);
      else if ((t * 1) % 5 < .06) bcast(r, scoreMsg(r));
    } else if (r.state === 'ended' && t - r.endedAt > 10) { r.state = 'lobby'; r.autoAt = 0; for (const p of r.players.values()) resetPlayer(p); sendRoom(r); checkAuto(r) }
  }
}, TICK);

if (require.main === module) server.listen(PORT, () => console.log('BLOCK FIRE server em :' + PORT));
module.exports = { server, rooms, players, ONLINE_MODES };
