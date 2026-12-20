// Pure wheel maths. Angles are radians, clockwise from the +x axis (canvas convention).
// The pointer sits at the top of the wheel, i.e. at angle -PI/2.
const TAU = Math.PI * 2;
const POINTER = -Math.PI / 2;

export function normWeight(w) {
  const n = typeof w === 'number' ? w : parseFloat(w);
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.min(100, Math.max(0.1, n));
}

export function pickWeighted(options, rand = Math.random) {
  const ws = options.map(o => normWeight(o.weight));
  const total = ws.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < ws.length; i++) {
    if (r < ws[i]) return i;
    r -= ws[i];
  }
  return ws.length - 1;
}

export function sliceAngles(options) {
  const ws = options.map(o => normWeight(o.weight));
  const total = ws.reduce((a, b) => a + b, 0);
  let at = 0;
  return ws.map((w, i) => {
    const start = at;
    at = i === ws.length - 1 ? TAU : at + (w / total) * TAU;
    return { start, end: at };
  });
}

const mod = (x, m) => ((x % m) + m) % m;

export function sliceAtPointer(options, rotation) {
  const a = mod(POINTER - rotation, TAU);
  const s = sliceAngles(options);
  const i = s.findIndex(x => a >= x.start && a < x.end);
  return i < 0 ? s.length - 1 : i;
}

export function landingRotation(options, index, currentRot, rand = Math.random, turns = 6) {
  const { start, end } = sliceAngles(options)[index];
  const target = start + (0.1 + 0.8 * rand()) * (end - start);
  const base = POINTER - target;
  const min = currentRot + turns * TAU;
  return base + Math.ceil((min - base) / TAU) * TAU;
}
