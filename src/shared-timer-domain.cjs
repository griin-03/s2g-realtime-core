'use strict';
const d = require('./domain-support.cjs');
const CAPACITY = 4;
const MAX_ELAPSED = 6 * 3600000;
const ROOM_LIFETIME = 12 * 3600000;
const INVITE_LIFETIME = 30 * d.MINUTE;

function elapsed(room, now) {
  const limit = Number(room.duration_ms || MAX_ELAPSED);
  const last = room.status === 'running' && room.anchor_at ? Math.max(0, Math.min(now, new Date(room.expires_at).getTime()) - new Date(room.anchor_at).getTime()) : 0;
  return Math.min(limit, Math.max(0, Number(room.accumulated_ms) + last));
}
function status(room, now) {
  return room.status === 'ended' || now >= new Date(room.expires_at).getTime() || elapsed(room, now) >= Number(room.duration_ms || MAX_ELAPSED) ? 'ended' : room.status;
}
function musicPosition(music, now) {
  return Math.max(0, Number(music.positionMs || 0) + (music.status === 'playing' && music.anchorAt ? Math.max(0, now - music.anchorAt) : 0));
}
function deadline(room) {
  const expiry = new Date(room.expires_at).getTime();
  return room.status === 'running' && room.anchor_at ? Math.min(expiry, new Date(room.anchor_at).getTime() + Number(room.duration_ms || MAX_ELAPSED) - Number(room.accumulated_ms)) : expiry;
}
function transition(room, action, now) {
  const current = status(room, now);
  if (current === 'ended') throw new d.WorkspaceError('Phiên đã kết thúc. Hãy mở phiên mới.', 409, 'TIMER_ENDED');
  let next;
  if (action === 'start' && ['waiting', 'paused'].includes(current)) next = 'running';
  if (action === 'pause' && current === 'running') next = 'paused';
  if (action === 'end') next = 'ended';
  if (!next) throw new d.WorkspaceError('Trạng thái đồng hồ đã thay đổi. Hãy đồng bộ lại.', 409, 'STALE_TIMER');
  return { status: next, accumulatedMs: elapsed(room, now), anchorAt: next === 'running' ? new Date(now) : null };
}
function videoId(value) {
  if (typeof value !== 'string') return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(value.trim())) return value.trim();
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol)) return null;
    let id;
    if (['youtu.be', 'www.youtu.be'].includes(url.hostname)) id = url.pathname.slice(1);
    else if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) id = url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1];
    return /^[A-Za-z0-9_-]{11}$/.test(id || '') ? id : null;
  } catch { return null; }
}
module.exports = { CAPACITY, MAX_ELAPSED, ROOM_LIFETIME, INVITE_LIFETIME, elapsed, status, transition, musicPosition, deadline, videoId };
