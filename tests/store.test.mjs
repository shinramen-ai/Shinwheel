import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeState, loadState, saveState, sampleState, KEY } from '../js/store.js';

const mem = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };

test('sampleState has two wheels', () => {
  const s = sampleState();
  assert.deepEqual(s.wheels.map(w => w.name), ['Dinner tonight', 'Yes or no']);
  assert.ok(s.wheels.every(w => w.id && w.options.length >= 2 && Array.isArray(w.history)));
});

test('normalizeState falls back to samples on garbage', () => {
  assert.equal(normalizeState(null).wheels[0].name, 'Dinner tonight');
  assert.equal(normalizeState('garbage').wheels[0].name, 'Dinner tonight');
  assert.equal(normalizeState({ wheels: 5 }).wheels[0].name, 'Dinner tonight');
});

test('normalizeState keeps an empty wheel list as empty', () => {
  assert.deepEqual(normalizeState({ wheels: [] }).wheels, []);
});

test('normalizeState cleans wheels', () => {
  const hist = Array.from({ length: 30 }, (_, i) => ({ label: 'h' + i, at: i }));
  const s = normalizeState({ wheels: [{ name: '', options: [{ label: ' A ', weight: 'bad' }, { label: '  ' }, null, { label: 'B', weight: 2 }], history: hist }] });
  const w = s.wheels[0];
  assert.ok(w.id);
  assert.equal(w.name, 'Untitled wheel');
  assert.deepEqual(w.options, [{ label: 'A', weight: 1 }, { label: 'B', weight: 2 }]);
  assert.equal(w.history.length, 20);
  assert.equal(w.history[0].label, 'h0');
});

test('save then load round-trips', () => {
  const st = mem();
  const s = sampleState();
  s.wheels[0].name = 'Mine';
  saveState(s, st);
  assert.ok(st.m[KEY]);
  assert.equal(loadState(st).wheels[0].name, 'Mine');
});

test('loadState survives throwing or corrupt storage', () => {
  const bad = { getItem() { throw new Error('nope'); }, setItem() { throw new Error('nope'); } };
  assert.equal(loadState(bad).wheels.length, 2);
  assert.doesNotThrow(() => saveState(sampleState(), bad));
  const st = mem(); st.setItem(KEY, '{not json');
  assert.equal(loadState(st).wheels.length, 2);
  assert.equal(loadState(undefined).wheels.length, 2);
});
