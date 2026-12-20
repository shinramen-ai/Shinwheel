// Saved wheels live in localStorage on the device. Everything read back is cleaned,
// so a corrupt or missing value never crashes the app.
import { normWeight } from './wheel.js';

export const KEY = 'wheelspinner.v1';
export const HISTORY_MAX = 20;

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const wheel = (name, labels) => ({ id: newId(), name, options: labels.map(label => ({ label, weight: 1 })), history: [] });

export function sampleState() {
  return {
    wheels: [
      wheel('Dinner tonight', ['Pizza', 'Tacos', 'Sushi', 'Burgers', 'Thai', 'Pasta']),
      wheel('Yes or no', ['Yes', 'No']),
    ],
  };
}

function cleanWheel(w) {
  if (!w || typeof w !== 'object') return null;
  const options = (Array.isArray(w.options) ? w.options : [])
    .filter(o => o && typeof o.label === 'string' && o.label.trim())
    .map(o => ({ label: o.label.trim(), weight: normWeight(o.weight) }));
  const history = (Array.isArray(w.history) ? w.history : [])
    .filter(h => h && typeof h.label === 'string')
    .slice(0, HISTORY_MAX)
    .map(h => ({ label: h.label, at: Number(h.at) || 0 }));
  const name = typeof w.name === 'string' && w.name.trim() ? w.name.trim() : 'Untitled wheel';
  return { id: typeof w.id === 'string' && w.id ? w.id : newId(), name, options, history };
}

export function normalizeState(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.wheels)) return sampleState();
  return { wheels: raw.wheels.map(cleanWheel).filter(Boolean) };
}

export function loadState(storage = globalThis.localStorage) {
  try {
    const txt = storage?.getItem(KEY);
    return normalizeState(txt ? JSON.parse(txt) : null);
  } catch {
    return sampleState();
  }
}

export function saveState(state, storage = globalThis.localStorage) {
  try {
    storage?.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
