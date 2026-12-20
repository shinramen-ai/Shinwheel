import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('service worker install bypasses the HTTP cache (no stale mixed versions)', async () => {
  const handlers = {};
  let added = null;
  const self = { addEventListener: (t, f) => (handlers[t] = f), skipWaiting: () => {}, clients: { claim: () => {} } };
  const caches = { open: async () => ({ addAll: async reqs => { added = reqs; } }) };
  // a real service worker resolves relative URLs against its own location
  const Req = class extends Request { constructor(u, o) { super(new URL(u, 'https://me.github.io/wheel-spinner/sw.js'), o); } };
  new Function('self', 'caches', 'Request', readFileSync(new URL('../sw.js', import.meta.url), 'utf8'))(self, caches, Req);
  let p;
  handlers.install({ waitUntil: x => (p = x) });
  await p;
  assert.ok(added && added.length > 0);
  for (const r of added) assert.equal(r instanceof Request ? r.cache : 'default', 'reload', 'fetched with cache: reload');
});

test('audio resumes when iOS leaves the context "interrupted"', async () => {
  let resumed = 0;
  globalThis.window = { AudioContext: class { constructor() { this.state = 'interrupted'; } resume() { resumed++; } } };
  const sound = await import('../js/sound.js');
  sound.unlock();
  assert.equal(resumed, 1);
});
