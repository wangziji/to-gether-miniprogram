import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = new URL('./', import.meta.url);
const read = (file) => readFile(new URL(file, root), 'utf8');
const docs = (await readdir(root)).filter((name) => /^\d\d-.*\.md$/.test(name)).sort();
assert.equal(docs.length, 7);
const prd = await read('../2026-12-07-trip-planning-requirements.md');
const original = new Set([...prd.matchAll(/^- \*\*([A-Z]+-\d+)\*\*/gm)].map((match) => match[1]));
const index = await read('README.md');
const assignments = index.split('## 总需求归属')[1].split('## 全局约定')[0];
const listed = new Set();
const owners = new Map();
for (const line of assignments.split('\n')) {
  const owner = line.match(/^- \*\*(\d\d)\*\*/)?.[1];
  if (!owner) continue;
  const ids = [];
  for (const [, family, start, end] of line.matchAll(/\b([A-Z]+)-(\d+)(?: 至 \1-(\d+))?/g)) {
    for (let n = Number(start); n <= Number(end ?? start); n += 1) {
      const id = `${family}-${String(n).padStart(2, '0')}`;
      assert(!listed.has(id), `Requirement has multiple owners: ${id}`);
      listed.add(id);
      ids.push(id);
    }
  }
  owners.set(owner, ids);
}
assert.deepEqual([...listed].sort(), [...original].sort(), 'The index must own each canonical requirement exactly once');
for (const file of [...docs, 'README.md', 'acceptance-baseline.md']) {
  const doc = await read(file);
  assert(!doc.split('\n').some((line) => /[ \t]+$/.test(line)), `${file}: trailing whitespace`);
  for (const [, link] of doc.matchAll(/\[[^\]\n]+\]\((\.{1,2}\/[^ )]+)\)/g)) {
    await stat(new URL(link, root));
  }
  if (docs.includes(file)) {
    const id = file.slice(0, 2);
    assert.deepEqual([...doc.matchAll(/^## (.+)$/gm)].map((m) => m[1]), ['Functional', 'Non-functional'], file);
    const [, nfr] = doc.split('## Non-functional');
    assert.match(nfr, /p95|P95/, file);
    assert.match(nfr, /p99|P99/, file);
    assert(doc.includes(`prototype.html#${id}`) && doc.includes(`${id}-workflow.html`) && doc.includes(`${id}-lifecycle.html`), file);
    // Both full notation (TRIP-01 至 TRIP-06) and compressed notation (TRIP-01–06) are valid.
    const ids = new Set([...doc.matchAll(/\b([A-Z]+)-(\d+)(?:(?: 至 |–)(?:\1-)?(\d+))?/g)].flatMap(([, prefix, start, until]) =>
      Array.from({ length: Number(until ?? start) - Number(start) + 1 }, (_, n) => `${prefix}-${String(n + Number(start)).padStart(2, '0')}`)));
    for (const required of owners.get(id)) assert(ids.has(required), `${file}: missing ${required}`);
  }
}
const receipts = JSON.parse(await read('diagrams/receipts.json'));
assert.equal(receipts.length, 14);
for (const { spec, html, specification, artifact, validation } of receipts) {
  assert.equal(validation, '9/9 showcase, 0 errors, 0 warnings');
  for (const [file, hash] of [[spec, specification], [html, artifact]]) {
    const bytes = await readFile(new URL(`diagrams/${file}`, root));
    assert.equal(bytes.length, hash.bytes, file);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash.sha256, file);
  }
}
console.log(`Product docs: ${docs.length} PRDs, ${original.size} source requirements, links and ${receipts.length} diagram digests verified.`);
const page = await read('prototype.html');
assert(page.includes('id="reader"') && page.includes('id="phone"'), 'Missing side-by-side point review');
const { build } = await import('./build-review.mjs');
assert.equal(page === await build(), true, 'Rebuild prototype.html with node build-review.mjs');
if (!process.argv.includes('--browser')) process.exit(0);

const scratch = await mkdtemp(join(tmpdir(), 'togather-browse-'));
const profile = join(scratch, 'chrome-profile');
const bin = process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = spawn(bin, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-background-networking',
  '--disable-component-update', `--user-data-dir=${profile}`, '--remote-debugging-pipe'],
{ stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
let seq = 0;
const pending = new Map();
const warnings = [];
const unexpectedRequests = [];
let buffer = '';
let lastChromeError = '';
browser.stderr.on('data', (data) => { lastChromeError = (lastChromeError + data).slice(-2000); });
function failBrowser(error) {
  for (const { done, fail } of pending.values()) { clearTimeout(done); fail(error); }
  pending.clear();
}
browser.once('error', failBrowser);
browser.once('exit', (code) => failBrowser(new Error(`Chrome exited: ${code}\n${lastChromeError}`)));
browser.stdio[4].setEncoding('utf8');
browser.stdio[4].on('data', (chunk) => {
  buffer += chunk;
  const frames = buffer.split('\0');
  buffer = frames.pop();
  for (const frame of frames) {
    if (!frame) continue;
    const response = JSON.parse(frame);
    if (response.method === 'Runtime.exceptionThrown') {
      warnings.push(response.params.exceptionDetails.exception?.description ?? response.params.exceptionDetails.text);
    }
    if (response.method === 'Log.entryAdded' && response.params.entry.level === 'error') warnings.push(response.params.entry.text);
    if (response.method === 'Network.requestWillBeSent' && /^https?:/.test(response.params.request.url)) {
      unexpectedRequests.push(response.params.request.url);
    }
    if (!response.id) continue;
    const record = pending.get(response.id);
    if (!record) continue;
    clearTimeout(record.done);
    pending.delete(response.id);
    if (response.error) record.fail(new Error(response.error.message));
    else record.ok(response.result);
  }
});
function call(method, params = {}, sessionId) {
  const id = ++seq;
  return new Promise((ok, fail) => {
    const done = setTimeout(() => { pending.delete(id); fail(new Error(`${method} timed out\n${lastChromeError}`)); }, 60_000);
    pending.set(id, { ok, fail, done });
    browser.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
  });
}

try {
  const { targetId } = await call('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
  const api = (method, params) => call(method, params, sessionId);
  await Promise.all(['Page', 'Runtime', 'Log', 'Network'].map((domain) => api(`${domain}.enable`)));
  const evaluate = async (fn, ...args) => {
    const value = await api('Runtime.evaluate', { expression: `(${fn})(${args.map((a) => JSON.stringify(a)).join(',')})`, returnByValue: true });
    if (value.exceptionDetails) throw new Error(value.exceptionDetails.exception?.description ?? value.exceptionDetails.text);
    return value.result.value;
  };
  if (!process.argv.includes('--legacy')) {
    const { exercise } = await import('./verify-review.mjs');
    await exercise({ api, evaluate, scratch, root, ids: [...original] });
    assert.deepEqual(unexpectedRequests, []);
    assert.deepEqual(warnings, []);
    console.log(`Point-by-point review passed. Screenshots: ${scratch}`);
  } else {
  const observation = (where) => evaluate((selector) => document.querySelector(selector)?.innerText, where);
  const screen = () => observation('#screen');
  const log = () => observation('#result');
  const navigate = async (id) => {
    const url = pathToFileURL(fileURLToPath(new URL('chapter.html', root)));
    url.hash = id;
    const result = await api('Page.navigate', { url: url.href });
    assert(!result.errorText, result.errorText);
    for (let tries = 0; tries < 40; tries += 1) {
      if (await evaluate((hash) => document.querySelector('#module-nav a[aria-current]')?.hash === `#${hash}`, id)) return;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error(`Prototype not ready for ${id}; ${warnings.join('\n')}`);
  };
  const click = (id, value) => evaluate((action, parameter) => {
    const button = [...document.querySelectorAll(`button[data-action="${action}"]`)].find((e) => parameter === null || e.dataset.value === parameter);
    if (!button || button.disabled) throw new Error(`Action not available: ${action} ${parameter}`);
    button.click();
  }, id, value ?? null);
  const set = (key, value) => evaluate((k, v) => {
    const target = document.querySelector(`select[data-key="${k}"]`);
    if (target) { target.value = v; target.dispatchEvent(new Event('change', { bubbles: true })); return; }
    const button = document.querySelector(`button[data-key="${k}"][data-value="${v}"]`);
    if (!button) throw new Error(`Option not available: ${k}=${v}`);
    button.click();
  }, key, value);
  const field = (id, value) => evaluate((name, v) => {
    const node = document.getElementById(name);
    node.value = v;
    node.dispatchEvent(new Event('input', { bubbles: true }));
  }, id, value);
  const actionDisabled = (id) => evaluate((action) => document.querySelector(`button[data-action="${action}"]`)?.disabled === true, id);
  const viewport = (width, height) => api('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await viewport(1440, 900);

  await navigate('01');
  await click('declineDoc'); assert.match(await screen(), /照常使用普通行程/);
  await click('consentDoc'); await click('saveDoc'); await click('linkDoc'); await click('expireDoc');
  assert.match(await screen(), /SAMPLE-ONLY/);
  await set('role', 'lead'); assert.doesNotMatch(await screen(), /SAMPLE-ONLY/); assert.match(await screen(), /证件待更新/);
  await set('role', 'owner'); await click('revokeDoc'); assert.doesNotMatch(await screen(), /SAMPLE-ONLY/);
  await set('role', 'keeper'); await click('consentDoc'); assert(await actionDisabled('saveDoc'));
  await click('proofDoc'); await click('saveDoc'); assert.match(await screen(), /SAMPLE-ONLY/);
  console.log('01: decline, guardian authorization and role separation');

  await navigate('02');
  await click('createTeam'); await set('role', 'member');
  await set('full', 'true'); await click('join'); assert.match(await log(), /满/);
  await set('full', 'false'); await click('join'); await click('observeOn'); await set('target', 'child'); await click('createChild');
  await set('role', 'lead'); assert.match(await screen(), /未受邀/); assert.doesNotMatch(await screen(), /步行看海/);
  await set('role', 'external'); await click('join'); assert.match(await screen(), /步行看海/);
  await set('target', 'main'); assert.match(await screen(), /不显示主行程/); assert.doesNotMatch(await screen(), /海港与步道/);
  await set('role', 'lead'); await click('quit'); await set('role', 'friend'); assert.match(await screen(), /没有该时间线/);
  console.log('02: full capacity, independent invites and cascading revocation');

  await navigate('03'); await click('propose'); await set('role', 'lead'); await click('approve', '0');
  assert.match(await screen(), /已生效/); assert.match(await screen(), /待领队决定/);
  await set('conflict', 'true'); await click('approve', '1'); assert.match(await screen(), /冲突待调整/);
  await click('retryChange', '1'); await click('reject', '1'); assert.match(await screen(), /已拒绝/);
  await set('tab', 'mail'); await set('mail', 'forged'); await click('mail'); assert.match(await log(), /未挂材料/);
  await set('mail', 'verified'); await click('mail'); await click('mail'); assert.match(await log(), /重复投递/);
  await set('tab', 'oauth'); await click('oauth-read'); await click('oauth-change'); assert.match(await log(), /只读/);
  await click('oauth-write'); await click('oauth-change'); assert.match(await log(), /单条生效/);
  await click('oauth-revoke'); await click('oauth-get'); assert.match(await log(), /被拒绝/);
  await set('foreign', 'true'); await click('oauth-read'); assert.match(await log(), /境外路径/);
  console.log('03: single decisions, conflicts, verified mail and OAuth revocation');

  await navigate('04'); await click('checklist'); assert.match(await screen(), /3 人里 2 人/);
  await click('map'); assert(await evaluate(() => document.querySelector('dialog')?.open)); await click('closeMap');
  await set('day', 'd2'); assert.match(await screen(), /暂无地图坐标/);
  await set('offline', 'true'); await click('newVersion'); assert(await actionDisabled('checklist')); assert.match(await screen(), /视图 v4/);
  await set('offline', 'false'); await click('refresh'); assert.match(await screen(), /视图 v5/);
  console.log('04: day view, native-navigation simulation and offline refresh');

  await navigate('05'); assert.match(await screen(), /SAMPLE-ONLY/);
  await set('role', 'lead'); assert.doesNotMatch(await screen(), /SAMPLE-ONLY/);
  await set('role', 'owner'); await set('offline', 'true'); assert.doesNotMatch(await screen(), /SAMPLE-ONLY/);
  await set('offline', 'false'); await set('case', 'missing'); assert.match(await screen(), /入境资料卡/);
  await set('case', 'transit'); assert.match(await screen(), /无入境指南/);
  console.log('05: template fallback, transit fallback and offline certificate redaction');

  await navigate('06'); await set('tab', 'position'); await set('share', 'specific');
  await click('locationOpen'); await set('role', 'allowed'); assert.match(await screen(), /无已授权/);
  await set('role', 'self'); await click('locationPermission'); await click('locationOpen');
  await set('role', 'allowed'); assert.match(await screen(), /最近快照/);
  await set('role', 'unallowed'); assert.doesNotMatch(await screen(), /演示海港站/);
  await set('role', 'self'); await click('locationRevoke'); await set('role', 'allowed'); assert.doesNotMatch(await screen(), /演示海港站/);
  await set('role', 'self'); await set('tab', 'safety'); await click('sendSafety'); assert.match(await screen(), /未订阅微信通知/);
  await set('role', 'unallowed'); assert.match(await screen(), /未收到/);
  console.log('06: independent location authorization and check-in recipients');

  await navigate('07'); await field('cost-amount', '100.01'); await set('split', 'some'); await click('expense');
  assert.match(await log(), /至少一位/);
  await evaluate(() => { const items = document.querySelectorAll('.payer'); items[0].click(); items[1].click(); });
  await click('previewExpense'); assert.match(await log(), /50.01.*50.00/);
  await click('expense'); await set('tab', 'report'); assert.match(await screen(), /100.01/);
  await click('tripEnded'); await click('confirmReport'); assert.match(await screen(), /当前版已确认/);
  await set('tab', 'expenses'); await click('editExpense'); await set('tab', 'report'); assert.match(await screen(), /当前版待确认/);
  await set('tab', 'recap'); await click('generateRecap'); await click('saveRecap'); await click('shareRecap');
  assert.match(await log(), /证件或位置/);
  for (const [channel, label] of [['group', '微信群'], ['friend', '好友']]) {
    await set('channel', channel); assert(await actionDisabled('shareRecap'));
    await click('saveRecap'); await click('shareRecap'); assert.match(await log(), new RegExp(label));
  }
  console.log('07: rounding, report version confirmation and private recap');

  const desktop = await api('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(scratch, 'desktop.png'), Buffer.from(desktop.data, 'base64'));
  for (const width of [320, 390, 430, 1440]) {
    await viewport(width, 900);
    for (const id of docs.map((file) => file.slice(0, 2))) {
      await navigate(id);
      const overflow = await evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      assert(!overflow, `${id} overflows at ${width}`);
    }
  }
  await viewport(390, 844);
  await navigate('04');
  const phone = await api('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(scratch, 'phone.png'), Buffer.from(phone.data, 'base64'));
  assert.deepEqual(unexpectedRequests, []);
  assert.deepEqual(warnings, []);
  console.log(`Chrome: all seven scenarios, 28 viewport checks, zero network requests or runtime errors. Screenshots: ${scratch}`);
  }
} finally {
  const closed = new Promise((resolve) => { if (browser.exitCode !== null) resolve(); else browser.once('close', resolve); });
  browser.kill();
  await closed;
  await rm(profile, { recursive: true, force: true });
}
