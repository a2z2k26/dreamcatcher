import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const baseURL = process.env.WORKSPACE_BASE_URL || 'http://127.0.0.1:3038';
const out = `artifacts/workspace/${new Date().toISOString().replaceAll(':', '-')}`;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const page = await context.newPage();
const errors = [];
const checks = [];
const screenshots = [];
page.on('pageerror', e => errors.push(e.message));
const check = (name, result) => { assert.ok(result, name); checks.push(name); };
const shot = async name => { await page.screenshot({ path: `${out}/${name}.png` }); screenshots.push(`${name}.png`); };
const tab = name => page.getByRole('navigation', { name: 'Exploration views' }).getByRole('button', { name, exact: true });
const noOverflow = async () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
async function snapshots() {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const req = indexedDB.open('dreamcacher-sessions', 1);
    req.onsuccess = () => {
      const db = req.result;
      const read = db.transaction('snapshots').objectStore('snapshots').getAll();
      read.onsuccess = () => { db.close(); resolve(read.result); };
      read.onerror = () => reject(read.error);
    };
    req.onerror = () => reject(req.error);
  }));
}
try {
  await page.goto(baseURL);
  await page.getByRole('button', { name: 'Try a sample exploration' }).waitFor();
  await page.waitForFunction(() => !document.querySelector('.ws-new').disabled);
  await shot('desktop-empty');
  await page.getByRole('button', { name: 'Try a sample exploration' }).click();
  await page.locator('.ws-message').nth(3).waitFor();
  check('Sample is labeled and has four messages', await page.getByText('Sample exploration', { exact: true }).isVisible());
  await shot('desktop-explore');
  await page.route('**/api/offshoot', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
    branches: [
      { id: 'adjacent', name: 'Adjacent possibility', text: 'Invite eight users rather than twelve and compare completion.', model: 'openai/gpt-4o-mini' },
      { id: 'contrast', name: 'Contrasting possibility', text: 'Test with three design partners and inspect depth of feedback.', model: 'openai/gpt-4o-mini' },
    ], synthesis: 'The adjacent study tests support capacity. The contrasting study tests feedback depth. Try eight users before committing to the beta size.',
    reviewer: 'openai/gpt-4o', scope: 'Two text studies, one review; no image generation',
  }) }));
  await tab('Offshoots').click();
  await page.locator('.ws-offshoot-start .ws-button').first().click();
  await page.getByText('Try eight users before committing to the beta size.', { exact: false }).waitFor();
  check('Two bounded studies and a synthesis are visible', await page.locator('.ws-offshoot-run').first().locator('.ws-offshoot-branches section').count() === 2);
  await shot('desktop-offshoots');
  await page.locator('.ws-offshoot-review').first().scrollIntoViewIfNeeded();
  await shot('desktop-offshoot-synthesis');
  await page.reload();
  await tab('Offshoots').click();
  check('Offshoot result survives reload', await page.locator('.ws-offshoot-run').count() === 2);
  await page.locator('.ws-offshoot-control input[type="checkbox"]').check();
  await tab('Explore').click();
  await page.locator('.ws-message').nth(2).getByRole('button', { name: 'Branch here' }).click();
  await tab('Offshoots').click();
  await page.waitForFunction(() => document.querySelectorAll('.ws-offshoot-run').length === 3);
  check('Opt-in branch selection launches one bounded run', await page.locator('.ws-offshoot-run').count() === 3);
  await page.locator('.ws-offshoot-control input[type="checkbox"]').uncheck();
  await page.getByRole('button', { name: 'Continue from study' }).first().click();
  check('Continuing a study prepares an unsent prompt', (await page.getByLabel('Message', { exact: true }).inputValue()).includes('Invite eight users'));
  await page.getByLabel('Message', { exact: true }).fill('');
  await page.locator('.ws-message').nth(1).getByTitle('Save material').click();
  await page.getByText('Material saved on this device', { exact: true }).waitFor();
  await tab('Compare 3').click();
  check('Three alternatives can be compared', await page.locator('.ws-candidate').count() === 3);
  await page.getByRole('button', { name: 'Choose this direction' }).first().click();
  await page.getByLabel('Why this direction?').fill('The private beta gives us feedback within six weeks without overwhelming support. Revisit if activation stays below 40%.');
  await page.locator('.ws-comparison').evaluate(el => { el.scrollTop = 0; });
  await shot('desktop-compare');
  await page.getByRole('button', { name: 'Record decision' }).click();
  await page.getByRole('heading', { name: 'Decisions', exact: true }).waitFor();
  check('Decision contains chosen direction and rationale', (await page.locator('.ws-decision').innerText()).includes('Revisit if activation'));
  await shot('desktop-decision');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await (await download).saveAs(`${out}/decision.md`);
  checks.push('Decision Markdown export downloads');
  await page.reload();
  await page.locator('.ws-message').nth(3).waitFor();
  check('Brief persists after reload', (await page.getByLabel('The question').inputValue()).includes('six weeks'));
  await page.getByRole('button', { name: 'Decisions 1', exact: true }).click();
  check('Decision persists after reload', await page.locator('.ws-decision').count() === 1);
  await page.getByRole('button', { name: 'Saved material 1', exact: true }).click();
  check('Saved material persists with content', (await page.locator('.ws-decision').innerText()).includes('12 invited users'));
  await page.getByRole('button', { name: 'Explore from this' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.ws-message').length === 2 && document.querySelector('.ws-main').getAttribute('aria-busy') === 'false');
  check('Saved material restores source path', await page.locator('.ws-message').count() === 2);
  await page.getByRole('button', { name: 'New exploration', exact: true }).click();
  await page.getByRole('button', { name: 'Try a sample exploration' }).waitFor();
  await page.getByLabel('Message', { exact: true }).fill('What is the smallest useful experiment?');
  // Deterministic model transport for UI tests; never sends a paid provider request.
  await page.route('**/api/chat', route => route.fulfill({ status: 200, headers: { 'Content-Type': 'text/plain', 'X-Dreamcatcher-Mode': 'mock' }, body: 'Run one focused experiment with three users. Measure task completion and collect one concrete objection from each person.' }));
  await page.getByTitle('Send message').click();
  await page.getByText('Mock response · no API key', { exact: true }).waitFor();
  await page.waitForFunction(() => !document.querySelector('.ws-new').disabled);
  check('Mock response is honestly labeled', await page.locator('.ws-message').count() === 2);
  await page.locator('.ws-message').first().getByRole('button', { name: 'Branch here' }).click();
  await page.getByLabel('Message', { exact: true }).fill('Explore a lower-cost alternative.');
  await page.getByTitle('Send message').click();
  await page.locator('.ws-message').nth(3).waitFor();
  await page.waitForFunction(() => !document.querySelector('.ws-new').disabled);
  await page.waitForTimeout(250);
  const data = await snapshots();
  const current = data.find(s => s.session.name === 'What is the smallest useful experiment?');
  check('Branch uses the chosen ancestor', current.nodes[2].parentId === current.nodes[0].id);
  check('Prior explorations are retained', data.length >= 4);
  await page.reload();
  await page.locator('.ws-message').nth(3).waitFor();
  check('Conversation survives reload', await page.locator('.ws-message').count() === 4);
  check('Mock provenance survives reload', await page.locator('.ws-message-head').getByText('Mock response', { exact: true }).count() === 2);
  await tab('Map').click();
  await page.waitForTimeout(1200);
  check('Map renders graph nodes', await page.locator('.ws-map svg [data-id]').count() >= 4);
  await shot('desktop-map');
  const nodePoint = await page.evaluate(() => {
    // The existing canvas replaces its SVG markup each frame; query and measure
    // in one browser task so the node is still attached when measured.
    const el = document.querySelector('.ws-map svg [data-id]');
    const transform = el.getScreenCTM();
    const point = new DOMPoint(0, 0).matrixTransform(transform);
    return { x: point.x, y: point.y };
  });
  await page.mouse.click(nodePoint.x, nodePoint.y, { button: 'right' });
  await page.getByRole('button', { name: 'Continue here', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Continue here', exact: true }).click();
  check('Map selection continues in the workspace composer', await page.getByLabel('Message', { exact: true }).isVisible());
  await page.setViewportSize({ width: 1280, height: 800 });
  await tab('Explore').click();
  check('Laptop has no horizontal overflow', await noOverflow());
  await shot('laptop-explore');
  await page.setViewportSize({ width: 390, height: 844 });
  check('Mobile has no horizontal overflow', await noOverflow());
  await shot('mobile-explore');
  await tab('Offshoots').click();
  await page.getByTitle('Open navigation').click();
  await page.getByRole('navigation', { name: 'Explorations', exact: true }).getByRole('button', { name: 'How should we launch the first version?' }).click();
  await tab('Offshoots').click();
  check('Mobile offshoot studies remain readable', await page.locator('.ws-offshoot-branches section').count() === 6 && await noOverflow());
  await shot('mobile-offshoots');
  await page.locator('.ws-offshoot-review').first().scrollIntoViewIfNeeded();
  await shot('mobile-offshoot-synthesis');
  await tab('Brief').click();
  await page.getByLabel('The question').fill('Which small experiment should we run first?');
  check('Mobile brief is accessible', await page.getByLabel('What matters').isVisible());
  await shot('mobile-brief');
  await page.getByTitle('Open navigation').click();
  await shot('mobile-navigation');
  await page.getByRole('navigation', { name: 'Explorations', exact: true }).getByRole('button', { name: 'How should we launch the first version?' }).click();
  await tab('Compare 3').click();
  check('Mobile comparison has no overflow', await noOverflow());
  await shot('mobile-compare');
  await page.setViewportSize({ width: 320, height: 700 });
  check('Narrow phone has no horizontal overflow', await noOverflow());
  await tab('Explore').click();
  await page.route('**/api/chat', route => route.fulfill({ status: 500, body: 'Unavailable' }));
  await page.getByLabel('Message', { exact: true }).fill('Failure-path check');
  await page.getByTitle('Send message').click();
  await page.locator('.ws-error[role=alert]').waitFor();
  check('Failed requests are visible and the composer recovers', await page.getByLabel('Message', { exact: true }).isEnabled());
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseURL}/canvas?greenland=showcase`);
  await page.waitForFunction(() => window.__GREENLAND_READY);
  await page.waitForTimeout(1000);
  check('Original canvas is still available', await page.locator('.dc-observatory-canvas').isVisible());
  await shot('legacy-canvas');
  check('No browser runtime errors', errors.length === 0);
} finally {
  await writeFile(`${out}/manifest.json`, JSON.stringify({ baseURL, checks, screenshots, errors }, null, 2));
  await browser.close();
  console.log(JSON.stringify({ out, checks: checks.length, errors }, null, 2));
}
