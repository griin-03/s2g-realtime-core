'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const t = require('../src/shared-timer-domain.cjs');
const start = Date.parse('2026-10-25T02:00:00+07:00');
const room = changes => ({ status: 'running', accumulated_ms: 10000, anchor_at: new Date(start), expires_at: new Date(start + t.ROOM_LIFETIME), duration_ms: null, ...changes });
test('shared clock uses server anchors, carries pauses and never counts paused or future time', () => {
  assert.equal(t.elapsed(room(), start + 30000), 40000);
  const paused = t.transition(room(), 'pause', start + 30000);
  const row = room({ status: paused.status, accumulated_ms: paused.accumulatedMs, anchor_at: paused.anchorAt });
  assert.equal(t.elapsed(row, start + 300000), 40000);
  const resumed = t.transition(row, 'start', start + 300000);
  assert.equal(t.elapsed({ ...row, status: resumed.status, anchor_at: resumed.anchorAt }, start + 315000), 55000);
  assert.equal(t.elapsed(room(), start - 60000), 10000);
  assert.throws(() => t.transition(row, 'pause', start));
});
test('countdowns, six-hour stopwatch cap and twelve-hour room expiry stop without server ticks', () => {
  assert.equal(t.elapsed(room({ duration_ms: 25000 }), start + 60000), 25000);
  assert.equal(t.status(room({ duration_ms: 25000 }), start + 60000), 'ended');
  assert.equal(t.elapsed(room(), start + 8 * 3600000), t.MAX_ELAPSED);
  assert.equal(t.status(room({ status: 'paused', anchor_at: null }), start + t.ROOM_LIFETIME), 'ended');
  assert.throws(() => t.transition(room({ status: 'ended' }), 'start', start));
});
test('music has its own server anchor and pause preserves position independently of timer', () => {
  assert.equal(t.musicPosition({ status: 'playing', positionMs: 20000, anchorAt: start }, start + 40000), 60000);
  assert.equal(t.musicPosition({ status: 'paused', positionMs: 20000, anchorAt: null }, start + 40000), 20000);
  assert.equal(t.musicPosition({ status: 'playing', positionMs: 20000, anchorAt: start }, start - 40000), 20000);
  assert.equal(t.deadline(room({ duration_ms: 60000 })), start + 50000);
  const cutoff = Math.min(start + 90000, t.deadline(room({ duration_ms: 60000 })));
  assert.equal(t.musicPosition({ status: 'playing', positionMs: 0, anchorAt: start }, cutoff), 50000, 'Music cannot advance after a countdown ends');
});
test('personal music accepts only real YouTube video IDs and known YouTube URL hosts', () => {
  for (const value of ['jfKfPfyJRdk', 'https://www.youtube.com/watch?v=jfKfPfyJRdk', 'https://youtu.be/jfKfPfyJRdk', 'https://youtube.com/embed/jfKfPfyJRdk']) assert.equal(t.videoId(value), 'jfKfPfyJRdk');
  for (const value of ['https://youtube.com.evil.test/watch?v=jfKfPfyJRdk', 'javascript:alert(1)', 'https://evil.test/jfKfPfyJRdk', 'jfKfPfyJRdk<script>', null]) assert.equal(t.videoId(value), null);
});
test('browser clock math survives local clock changes and matches server countdown/pause arithmetic', () => {
  const ts = require('typescript'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
  const code = ts.transpileModule(fs.readFileSync(path.resolve(__dirname, '../src/shared-clock.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const exports = {}; vm.runInNewContext(code, { exports, require: () => ({ workspaceApi: () => {} }) });
  const model = exports.serverClock(start, 1000, 1100);
  assert.equal(model.serverAtReceive, start + 50); assert.equal(model.monotonicAtReceive, 1100);
  const client = { status: 'running', accumulatedMs: 10000, anchorAt: start, expiresAt: start + t.ROOM_LIFETIME, durationMs: 60000, mode: 'countdown' };
  for (const delta of [-10000, 0, 5000, 25000, 120000]) {
    const now = model.serverAtReceive + delta;
    assert.equal(exports.sharedElapsed(client, now), t.elapsed(room({ duration_ms: 60000 }), now));
    assert.equal(exports.sharedDisplay(client, now), 60000 - t.elapsed(room({ duration_ms: 60000 }), now));
  }
  assert.equal(exports.sharedDeadline(client), t.deadline(room({ duration_ms: 60000 })));
  assert.equal(exports.sharedClockLabel(3723000), '01:02:03');
});
