import { normWeight, pickWeighted, sliceAngles, landingRotation, sliceAtPointer } from './wheel.js';
import { loadState, saveState, newId, HISTORY_MAX } from './store.js';
import * as sound from './sound.js';

const $ = id => document.getElementById(id);
const PALETTE = ['#ff5a36', '#ffb703', '#2bb673', '#1e88e5', '#8e5cf6', '#ff4f9a', '#00b8d4', '#fb8500', '#5c6bc0', '#c0ca33'];
const SPIN_MS = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1500 : 4200;

let state = loadState();
let current = null;      // wheel being viewed
let active = [];         // options still in play (shrinks with "Remove & spin")
let removed = 0;
let rotation = 0;
let spinning = false;
let draft = [];          // option rows while editing

const save = () => saveState(state);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function colorFor(i, n) {
  let c = i % PALETTE.length;
  // keep the last slice from matching the first one it touches
  if (n > 1 && i === n - 1 && c === 0) c = 2;
  return PALETTE[c];
}

function inkFor(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 170 ? '#1d1a1f' : '#ffffff';
}

/* ---------- drawing ---------- */
function drawWheel(canvas, options, rot, { labels = true } = {}) {
  const dpr = window.devicePixelRatio || 1;
  const size = canvas.clientWidth || 300;
  if (canvas.width !== Math.round(size * dpr)) { canvas.width = canvas.height = Math.round(size * dpr); }
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, size, size);
  const c = size / 2, r = c - 4;
  if (!options.length) {
    g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2);
    g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--line'); g.fill();
    return;
  }
  const slices = sliceAngles(options);
  slices.forEach((s, i) => {
    const col = colorFor(i, options.length);
    g.beginPath(); g.moveTo(c, c);
    g.arc(c, c, r, s.start + rot, s.end + rot); g.closePath();
    g.fillStyle = col; g.fill();
    if (options.length > 1) { g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = labels ? 2 : 1; g.stroke(); }
    if (!labels) return;
    const mid = (s.start + s.end) / 2 + rot;
    const arc = s.end - s.start;
    const maxW = r * 0.78 - r * 0.2;
    let fs = Math.max(11, Math.min(r * 0.13, arc * r * 0.42));
    g.save(); g.translate(c, c); g.rotate(mid);
    g.fillStyle = inkFor(col); g.textAlign = 'right'; g.textBaseline = 'middle';
    g.font = `700 ${fs}px ui-rounded, -apple-system, system-ui, sans-serif`;
    let text = options[i].label;
    if (g.measureText(text).width > maxW) {
      while (text.length > 1 && g.measureText(text + '…').width > maxW) text = text.slice(0, -1);
      text += '…';
    }
    g.fillText(text, r - 14, 0);
    g.restore();
  });
  // rim + hub
  g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.lineWidth = labels ? 5 : 2; g.strokeStyle = '#ffffff'; g.stroke();
  if (labels) {
    g.beginPath(); g.arc(c, c, r * 0.12, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill();
    g.beginPath(); g.arc(c, c, r * 0.06, 0, Math.PI * 2); g.fillStyle = '#1d1a1f'; g.fill();
  }
}

/* ---------- views ---------- */
function show(view) {
  for (const v of ['list', 'wheel', 'edit']) $('view-' + v).hidden = v !== view;
  window.scrollTo(0, 0);
}

function renderList() {
  $('list').innerHTML = state.wheels.map(w => `
    <li class="wheel-item" data-id="${esc(w.id)}">
      <button class="wheel-open"><canvas width="52" height="52"></canvas>
        <span><span class="wheel-name">${esc(w.name)}</span>
        <span class="wheel-meta">${w.options.length} option${w.options.length === 1 ? '' : 's'}</span></span>
      </button>
      <button class="wheel-more" aria-label="More for ${esc(w.name)}">⋯</button>
    </li>`).join('');
  $('empty').hidden = state.wheels.length > 0;
  $('list').querySelectorAll('.wheel-item').forEach(li => {
    const w = state.wheels.find(x => x.id === li.dataset.id);
    drawWheel(li.querySelector('canvas'), w.options, -Math.PI / 2, { labels: false });
  });
  show('list');
}

function openWheel(w) {
  current = w;
  active = w.options.slice();
  removed = 0;
  rotation = 0;
  $('wheel-title').textContent = w.name;
  show('wheel');
  renderWheel();
}

function renderWheel() {
  drawWheel($('wheel'), active, rotation);
  $('spin').disabled = active.length === 0 || spinning;
  $('no-options').hidden = active.length > 0;
  $('reset').hidden = removed === 0;
  $('reset').textContent = `Reset wheel (${removed} removed)`;
  renderHistory();
  renderMute();
}

function renderHistory() {
  const h = current.history;
  $('history-list').innerHTML = h.map(x => {
    const d = new Date(x.at);
    const when = d.toDateString() === new Date().toDateString()
      ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    return `<li><b>${esc(x.label)}</b><time>${esc(when)}</time></li>`;
  }).join('');
  $('no-history').hidden = h.length > 0;
  $('clear-history').hidden = h.length === 0;
}

const SPEAKER_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const SPEAKER_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="m16 9 6 6M22 9l-6 6"/></svg>';
function renderMute() {
  const m = sound.isMuted();
  $('mute').innerHTML = m ? SPEAKER_OFF : SPEAKER_ON;
  $('mute').setAttribute('aria-label', m ? 'Sound off' : 'Sound on');
}

/* ---------- spinning ---------- */
function spin() {
  if (spinning || active.length === 0) return;
  sound.unlock();
  closeOverlay('result');
  spinning = true;
  $('spin').disabled = true;
  const opts = active;
  const win = pickWeighted(opts);
  const from = rotation;
  const to = landingRotation(opts, win, from);
  const t0 = performance.now();
  let last = sliceAtPointer(opts, from);
  const ease = t => 1 - (1 - t) ** 4;
  const frame = now => {
    const t = Math.min(1, (now - t0) / SPIN_MS);
    rotation = from + (to - from) * ease(t);
    drawWheel($('wheel'), opts, rotation);
    const at = sliceAtPointer(opts, rotation);
    if (at !== last) { last = at; sound.tick(); }
    if (t < 1) requestAnimationFrame(frame);
    else finish(opts, win);
  };
  requestAnimationFrame(frame);
}

function finish(opts, win) {
  spinning = false;
  rotation %= Math.PI * 2;
  const label = opts[win].label;
  current.history.unshift({ label, at: Date.now() });
  current.history.length = Math.min(current.history.length, HISTORY_MAX);
  save();
  sound.chime();
  $('result-label').textContent = label;
  const col = colorFor(win, opts.length);
  $('result').style.setProperty('--win', col);
  $('result').style.setProperty('--win-ink', inkFor(col));
  $('result').dataset.win = String(win);
  $('remove-spin').disabled = opts.length < 2;
  renderWheel();
  openOverlay('result');
}

function removeAndSpin() {
  const i = Number($('result').dataset.win);
  if (active.length < 2 || !(i >= 0)) return;
  active = active.filter((_, k) => k !== i);
  removed++;
  renderWheel();
  spin();
}

/* ---------- editing ---------- */
function openEdit(w) {
  current = w;
  draft = w.options.map(o => ({ ...o }));
  while (draft.length < 2) draft.push({ label: '', weight: 1 });
  $('wheel-name').value = w.name === 'Untitled wheel' ? '' : w.name;
  renderDraft();
  show('edit');
}

function renderDraft(focus) {
  $('opt-list').innerHTML = draft.map((o, i) => `
    <li class="opt-row" style="--c:${colorFor(i, draft.length)}">
      <input class="opt-label" data-i="${i}" type="text" value="${esc(o.label)}" placeholder="Option ${i + 1}" autocomplete="off" enterkeyhint="next" aria-label="Option ${i + 1}">
      <input class="opt-weight" data-i="${i}" type="text" inputmode="decimal" value="${esc(o.weight)}" aria-label="Weight for option ${i + 1}">
      <button class="opt-del" data-i="${i}" aria-label="Remove option ${i + 1}">✕</button>
    </li>`).join('');
  if (focus != null) $('opt-list').querySelectorAll('.opt-label')[focus]?.focus();
}

function commitDraft() {
  const name = $('wheel-name').value.trim();
  current.name = name || 'Untitled wheel';
  current.options = draft
    .filter(o => o.label.trim())
    .map(o => ({ label: o.label.trim(), weight: normWeight(o.weight) }));
  save();
}

/* ---------- overlays ---------- */
function openOverlay(id) { $(id).classList.add('open'); }
function closeOverlay(id) { $(id).classList.remove('open'); }

function sheet(title, actions) {
  $('sheet-title').textContent = title;
  const box = $('sheet-actions');
  box.innerHTML = '';
  for (const a of [...actions, { label: 'Cancel', cls: 'plain', run: () => {} }]) {
    const b = document.createElement('button');
    b.className = 'big ' + (a.cls || 'ghost');
    b.textContent = a.label;
    b.onclick = () => { closeOverlay('sheet'); a.run(); };
    box.appendChild(b);
  }
  openOverlay('sheet');
}

function wheelMenu(w) {
  sheet(w.name, [
    { label: 'Edit', run: () => openEdit(w) },
    { label: 'Duplicate', run: () => {
      const copy = { ...structuredClone(w), id: newId(), name: w.name + ' copy', history: [] };
      state.wheels.splice(state.wheels.indexOf(w) + 1, 0, copy);
      save(); renderList();
    } },
    { label: 'Delete', cls: 'danger', run: () => setTimeout(() => sheet(`Delete “${w.name}”?`, [
      { label: 'Delete', cls: 'danger', run: () => {
        state.wheels = state.wheels.filter(x => x !== w);
        save(); renderList();
      } },
    ]), 0) },
  ]);
}

/* ---------- events ---------- */
$('list').addEventListener('click', e => {
  const li = e.target.closest('.wheel-item');
  if (!li) return;
  const w = state.wheels.find(x => x.id === li.dataset.id);
  if (e.target.closest('.wheel-more')) wheelMenu(w);
  else if (e.target.closest('.wheel-open')) openWheel(w);
});
$('new-wheel').onclick = () => {
  const w = { id: newId(), name: 'Untitled wheel', options: [], history: [] };
  state.wheels.push(w);
  save();
  openEdit(w);
  $('wheel-name').focus();
};
$('back').onclick = () => { if (!spinning) renderList(); };
$('edit').onclick = () => { if (!spinning) openEdit(current); };
$('spin').onclick = spin;
$('wheel').onclick = spin;
$('again').onclick = spin;
$('remove-spin').onclick = removeAndSpin;
$('close-result').onclick = () => closeOverlay('result');
$('reset').onclick = () => { if (spinning) return; active = current.options.slice(); removed = 0; renderWheel(); };
$('clear-history').onclick = () => { current.history = []; save(); renderHistory(); };
$('mute').onclick = () => { sound.setMuted(!sound.isMuted()); sound.unlock(); renderMute(); };
for (const id of ['result', 'sheet']) $(id).addEventListener('click', e => { if (e.target.id === id) closeOverlay(id); });

$('wheel-name').addEventListener('input', commitDraft);
$('wheel-name').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('opt-list').querySelector('.opt-label')?.focus(); } });
$('opt-list').addEventListener('input', e => {
  const i = Number(e.target.dataset.i);
  if (e.target.classList.contains('opt-label')) draft[i].label = e.target.value;
  if (e.target.classList.contains('opt-weight')) draft[i].weight = e.target.value;
  commitDraft();
});
$('opt-list').addEventListener('change', e => {
  if (!e.target.classList.contains('opt-weight')) return;
  const i = Number(e.target.dataset.i);
  draft[i].weight = normWeight(draft[i].weight);
  e.target.value = draft[i].weight;
});
$('opt-list').addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target.classList.contains('opt-label')) return;
  e.preventDefault();
  const i = Number(e.target.dataset.i);
  if (i === draft.length - 1) draft.push({ label: '', weight: 1 });
  renderDraft(i + 1);
});
$('opt-list').addEventListener('click', e => {
  const b = e.target.closest('.opt-del');
  if (!b) return;
  draft.splice(Number(b.dataset.i), 1);
  if (!draft.length) draft.push({ label: '', weight: 1 });
  commitDraft();
  renderDraft();
});
$('add-opt').onclick = () => { draft.push({ label: '', weight: 1 }); renderDraft(draft.length - 1); };
$('done').onclick = () => { commitDraft(); openWheel(current); };

let resizeTimer;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (!$('view-wheel').hidden && !spinning) drawWheel($('wheel'), active, rotation); }, 100);
});

renderList();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
