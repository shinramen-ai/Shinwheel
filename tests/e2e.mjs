// Browser smoke test: node tests/e2e.mjs  (serves the folder itself)
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const PORT = 8765;
const root = new URL('..', import.meta.url).pathname;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const URL_ = `http://127.0.0.1:${PORT}/`;
const browser = await chromium.launch();
const errors = [];
let failed = false;
try {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(URL_);

  // 1. sample wheels
  await page.waitForSelector('#list .wheel-item');
  assert.deepEqual(await page.locator('#list .wheel-name').allTextContents(), ['Dinner tonight', 'Yes or no']);

  // 2. open + spin, double tap ignored
  await page.locator('#list .wheel-item').first().click();
  await page.waitForSelector('#view-wheel:not([hidden]) #spin');
  await page.click('#spin');
  await page.click('#spin', { force: true }).catch(() => {});
  await page.waitForSelector('#result.open', { timeout: 8000 });
  const label = await page.textContent('#result-label');
  assert.ok(['Pizza', 'Tacos', 'Sushi', 'Burgers', 'Thai', 'Pasta'].includes(label), 'winner is an option: ' + label);
  await page.click('#close-result');
  assert.equal(await page.locator('#history-list li').count(), 1, 'one history entry');

  // 3. remove & spin
  await page.click('#spin');
  await page.waitForSelector('#result.open', { timeout: 8000 });
  await page.click('#remove-spin');
  await page.waitForSelector('#result.open', { timeout: 8000 });
  assert.match(await page.textContent('#reset'), /1/);
  // tapping Reset mid-spin is ignored, so the announced winner matches the wheel
  await page.click('#close-result');
  await page.click('#spin');
  await page.waitForTimeout(300);
  await page.click('#reset', { force: true });
  await page.waitForSelector('#result.open', { timeout: 8000 });
  assert.match(await page.textContent('#reset'), /1 removed/, 'reset ignored during spin');
  await page.click('#close-result');
  await page.click('#reset');
  assert.equal(await page.locator('#reset').isVisible(), false);

  // 4. new wheel with weights, invalid weight -> 1
  await page.click('#back');
  await page.click('#new-wheel');
  await page.waitForSelector('#view-edit:not([hidden])');
  await page.fill('#wheel-name', 'Chores');
  await page.locator('.opt-label').nth(0).fill('Dishes');
  await page.locator('.opt-label').nth(1).fill('Laundry');
  await page.locator('.opt-weight').nth(1).fill('3');
  await page.locator('.opt-label').nth(1).press('Enter');
  await page.locator('.opt-label').nth(2).fill('Trash');
  await page.locator('.opt-weight').nth(2).fill('abc');
  await page.click('#done');
  await page.reload();
  await page.waitForSelector('#list .wheel-item');
  assert.deepEqual(await page.locator('#list .wheel-name').allTextContents(), ['Dinner tonight', 'Yes or no', 'Chores']);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('wheelspinner.v1')).wheels[2].options);
  assert.deepEqual(saved, [{ label: 'Dishes', weight: 1 }, { label: 'Laundry', weight: 3 }, { label: 'Trash', weight: 1 }]);

  // 5. empty wheel cannot spin
  await page.click('#new-wheel');
  await page.click('#done');
  await page.waitForSelector('#view-wheel:not([hidden])');
  assert.equal(await page.isDisabled('#spin'), true, 'spin disabled with 0 options');

  // 6. delete a wheel via the menu
  await page.click('#back');
  await page.locator('#list .wheel-more').last().click();
  await page.click('#sheet button:has-text("Delete")');
  await page.click('#sheet button:has-text("Delete")');
  assert.equal(await page.locator('#list .wheel-item').count(), 3);

  // 7. service worker
  const sw = await page.evaluate(() => navigator.serviceWorker.ready.then(r => !!r.active));
  assert.equal(sw, true, 'service worker active');

  await page.locator('#list .wheel-item').first().click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: process.env.SHOT || '/tmp/claude-0/s/974582657428/scratchpad/wheel.png' });
  assert.deepEqual(errors, [], 'no console errors');
  console.log('E2E PASS');
} catch (e) {
  failed = true;
  console.error('E2E FAIL', e.message, errors);
} finally {
  await browser.close();
  server.kill();
  process.exit(failed ? 1 : 0);
}
