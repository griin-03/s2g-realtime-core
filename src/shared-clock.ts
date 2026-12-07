export interface SharedSong { id: string; title: string; videoId: string }
export interface SharedMusic { queue: SharedSong[]; index: number; status: 'playing' | 'paused'; positionMs: number; anchorAt: number | null }
export interface SharedTimer {
  id: string; hostId: string; title: string; mode: 'stopwatch' | 'countdown'; durationMs: number | null;
  status: 'waiting' | 'running' | 'paused' | 'ended'; accumulatedMs: number; anchorAt: number | null; elapsedMs: number;
  expiresAt: number; version: number; capacity: number; serverNow: number;
  members: { id: string; name: string; image: string | null; joinedAt: number }[]; music: SharedMusic | null;
}
export function sharedElapsed(room: SharedTimer, now: number) {
  if (room.status === 'ended') return room.elapsedMs;
  const delta = room.status === 'running' && room.anchorAt !== null ? Math.max(0, Math.min(now, room.expiresAt) - room.anchorAt) : 0;
  return Math.min(room.durationMs || 21600000, Math.max(0, room.accumulatedMs + delta));
}
export function sharedStatus(room: SharedTimer, now: number) { return now >= room.expiresAt || sharedElapsed(room, now) >= (room.durationMs || 21600000) ? 'ended' : room.status; }
export function sharedDisplay(room: SharedTimer, now: number) { const elapsed = sharedElapsed(room, now); return room.mode === 'countdown' ? Math.max(0, (room.durationMs || 0) - elapsed) : elapsed; }
export function sharedMusicPosition(music: SharedMusic, now: number) { return Math.max(0, music.positionMs + (music.status === 'playing' && music.anchorAt !== null ? Math.max(0, now - music.anchorAt) : 0)); }
export function sharedDeadline(room: SharedTimer) { return room.status === 'running' && room.anchorAt !== null ? Math.min(room.expiresAt, room.anchorAt + (room.durationMs || 21600000) - room.accumulatedMs) : room.expiresAt; }
export function sharedClockLabel(ms: number) { const seconds = Math.floor(Math.max(0, ms) / 1000); return `${Math.floor(seconds / 3600).toString().padStart(2, '0')}:${Math.floor(seconds / 60 % 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`; }
export function serverClock(serverAtSend: number, monotonicStart: number, monotonicEnd: number) { return { serverAtReceive: serverAtSend + Math.max(0, monotonicEnd - monotonicStart) / 2, monotonicAtReceive: monotonicEnd }; }
