// Service Worker のキャッシュ（版ごと・キャッシュ優先）の検証。
// 実行: NODE_PATH=$(npm root -g) node --test tests/sw-cache-writes.test.js
// 設計: docs/superpowers/specs/2026-12-05-sw-cache-versioning-design.md
// - 版（CACHE）のキャッシュは、入れたあとに書き換えない。開くときはそこから返す（電波が弱くても即起動）。
// - 新しい版は install で全件そろえてから待機し、開いているページがすべて閉じてから切り替わる（ページの途中で版が混ざらない）。
// - 開発サーバ（localhost）ではキャッシュを使わず、いつもネットワークから取る。
// 公開先と同じく ETag を付けるサーバで、sw.js の先頭に「書いた数」を数える仕掛けを足して配る。
// 注: テストは app.localhost で開く（localhost は、キャッシュを使わない開発サーバ扱いのため）。
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
const COUNTER = `self.__c={put:0};(()=>{const o=Cache.prototype.put;Cache.prototype.put=function(r,res){self.__c.put++;return o.call(this,r,res)}})();\n`;

// 試験ごとに変えられる、サーバの振る舞い
const behavior = { changed: new Map(), swBody: null, delayMs: 0, cacheControl: 'max-age=0' }; // changed: 相対パス → { body, etag }
let browser, server, port;
const base = () => `http://app.localhost:${port}`;
const localBase = () => `http://localhost:${port}`;

const readRepo = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const cssOriginal = readRepo('css/app.css');

before(async () => {
  server = http.createServer((req, res) => {
    const serve = () => {
      const pathname = new URL(req.url, 'http://local').pathname;
      const rel = pathname === '/' ? 'index.html' : pathname.slice(1);
      const file = path.resolve(root, rel);
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
      const type = TYPES[path.extname(file)] || 'application/octet-stream';
      if (rel === 'sw.js') {
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
        return res.end(COUNTER + (behavior.swBody ?? fs.readFileSync(file, 'utf8')));
      }
      const st = fs.statSync(file);
      const changed = behavior.changed.get(rel);
      res.writeHead(200, {
        'Content-Type': type,
        'Cache-Control': behavior.cacheControl,
        ETag: changed ? changed.etag : `W/"${st.mtimeMs.toString(16)}-${st.size.toString(16)}"`,
        'Last-Modified': st.mtime.toUTCString(),
      });
      res.end(changed ? changed.body : fs.readFileSync(file));
    };
    behavior.delayMs > 0 ? setTimeout(serve, behavior.delayMs) : serve();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  port = server.address().port;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server.close(); });

// SW が起動して、ページが SW の管理下になるまで待つ
// cacheControl: 公開先（GitHub Pages）は max-age=600。HTTP キャッシュ越しの取り込みを試すときに指定する
async function open(t, at = base(), { cacheControl = 'max-age=0' } = {}) {
  behavior.changed.clear();
  behavior.swBody = null;
  behavior.delayMs = 0;
  behavior.cacheControl = cacheControl;
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(at + '/index.html');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.waitForTimeout(1500);
  return { context, page };
}

// SW がキャッシュに書いた回数（SW の中で数える）
async function writes(context) {
  const sw = context.serviceWorkers().find(w => w.url().endsWith('/sw.js'));
  return sw.evaluate(() => self.__c.put);
}

// ページから見える css/app.css の中身（SW を通る）
const cssSeenBy = page => page.evaluate(async () => (await fetch('css/app.css')).text());

test('再読み込みでは、キャッシュに何も書かない', async t => {
  const { context, page } = await open(t);
  const before = await writes(context);
  for (let i = 0; i < 2; i++) {
    await page.reload();
    await page.waitForTimeout(1500);
  }
  assert.equal((await writes(context)) - before, 0);
});

test('版が同じなら、サーバの中身が変わっても、開く中身は変わらない（版の中身は作ったあと変えない）', async t => {
  const { page } = await open(t);
  behavior.changed.set('css/app.css', { body: '/* 変更後 */\n' + cssOriginal, etag: 'W/"changed-1"' });
  await page.reload();
  await page.waitForTimeout(1500);
  assert.equal(await cssSeenBy(page), cssOriginal);
});

test('電波が弱く応答が遅くても、キャッシュから先に開く', async t => {
  const { page } = await open(t);
  t.after(() => { behavior.delayMs = 0; });
  behavior.delayMs = 4000; // どのファイルも 4 秒遅れて返す
  await page.reload();
  await page.waitForFunction(() => typeof RAW_WORDS !== 'undefined' && typeof renderCurrent === 'function', null, { timeout: 3000 });
  assert.ok(await page.evaluate(() => RAW_WORDS.length > 1000));
});

test('オフラインでも、キャッシュからアプリが開く', async t => {
  const { context, page } = await open(t);
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => typeof RAW_WORDS !== 'undefined' && typeof renderCurrent === 'function');
  assert.equal(await page.title(), 'TOEIC Drill');
  assert.ok(await page.evaluate(() => RAW_WORDS.length > 1000));
});

test('新しい版は、開いているページがある間は切り替わらず、ページを全部閉じてから入れ替わる（版が混ざらない）', async t => {
  const { context, page } = await open(t);
  const oldCss = await cssSeenBy(page);
  // 次の版: 版の名前と css/app.css を変えて、sw.js の中身も変える
  behavior.swBody = COUNTER + readRepo('sw.js').replace("const CACHE = 'toeic-drill-dev';", "const CACHE = 'toeic-drill-next';");
  behavior.changed.set('css/app.css', { body: '/* 次の版 */\n' + oldCss, etag: 'W/"next-1"' });
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
  let waiting = false;
  for (let i = 0; i < 50 && !waiting; i++) {
    waiting = await page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration()).waiting));
    if (!waiting) await page.waitForTimeout(200);
  }
  assert.equal(waiting, true, '新しい版が待機していない');
  assert.equal(await cssSeenBy(page), oldCss, '開いているページの中身が、途中で新しい版に変わった');

  await page.close();
  const next = await context.newPage();
  next.setDefaultTimeout(8000);
  let seen = '';
  for (let i = 0; i < 50 && !seen.startsWith('/* 次の版 */'); i++) {
    await next.goto(base() + '/index.html');
    await next.waitForFunction(() => navigator.serviceWorker.controller !== null);
    seen = await cssSeenBy(next);
    if (!seen.startsWith('/* 次の版 */')) await next.waitForTimeout(200);
  }
  assert.ok(seen.startsWith('/* 次の版 */'), 'ページを閉じても新しい版に切り替わらない');
  assert.deepEqual(await next.evaluate(() => caches.keys()), ['toeic-drill-next']);
});

test('10 分以内に再デプロイしても、新しい版のキャッシュには新しい中身が入る（HTTP キャッシュの古い写しを入れない）', async t => {
  // 公開先は max-age=600。前の版の install で取った css/app.css が HTTP キャッシュに残っている状態で、次の版を入れる
  const { context, page } = await open(t, base(), { cacheControl: 'max-age=600' });
  const oldCss = await cssSeenBy(page);
  behavior.swBody = COUNTER + readRepo('sw.js').replace("const CACHE = 'toeic-drill-dev';", "const CACHE = 'toeic-drill-next';");
  behavior.changed.set('css/app.css', { body: '/* 次の版 */\n' + oldCss, etag: 'W/"next-1"' });
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
  let waiting = false;
  for (let i = 0; i < 50 && !waiting; i++) {
    waiting = await page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration()).waiting));
    if (!waiting) await page.waitForTimeout(200);
  }
  assert.equal(waiting, true, '新しい版が待機していない');
  // 待機中の新しい版のキャッシュを、SW を通さず直接読む
  const stored = await page.evaluate(async () => (await (await (await caches.open('toeic-drill-next')).match('css/app.css')).text()));
  assert.ok(stored.startsWith('/* 次の版 */'), '新しい版のキャッシュに、前の版の css/app.css が入っている');
});

test('開発サーバ（localhost）では、キャッシュを使わず、いつもネットワークから取る', async t => {
  const { page } = await open(t, localBase());
  behavior.changed.set('css/app.css', { body: '/* 開発中 */\n' + cssOriginal, etag: 'W/"dev-1"' });
  await page.reload();
  await page.waitForTimeout(1000);
  assert.ok((await cssSeenBy(page)).startsWith('/* 開発中 */'));
});

test('新しい版が入るとき、自分の版以外のキャッシュ（引退した試用版の toeic-next-* も）を消す', async t => {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  // SW を登録しないページで、古いキャッシュを先に作っておく
  await page.goto(base() + '/manifest.webmanifest');
  await page.evaluate(async () => {
    for (const name of ['toeic-next-v1', 'toeic-drill-v1']) {
      await (await caches.open(name)).put('/dummy', new Response('old'));
    }
  });
  await page.goto(base() + '/index.html');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const cacheName = /const CACHE = '([^']+)'/.exec(readRepo('sw.js'))[1];
  // 掃除は activate の中で非同期に進むので、しばらく待って確かめる
  let keys = [];
  for (let i = 0; i < 40; i++) {
    keys = await page.evaluate(() => caches.keys());
    if (keys.length === 1 && keys[0] === cacheName) break;
    await page.waitForTimeout(200);
  }
  assert.deepEqual(keys, [cacheName]);
});

// 設定 > データ管理 の「アプリのキャッシュを消して再読み込み」を押す
async function clickClearCache(page) {
  await page.click('.top-page-tab[data-page="settings"]');
  await page.click('text=アプリのキャッシュを消して再読み込み');
}

test('設定の「キャッシュを消して再読み込み」: 全キャッシュを消して作り直し、学習記録は残る', async t => {
  const { page } = await open(t);
  const cacheName = /const CACHE = '([^']+)'/.exec(readRepo('sw.js'))[1];
  await page.evaluate(async name => {
    await (await caches.open('toeic-drill-stale')).put('/dummy', new Response('old'));
    await (await caches.open(name)).put('/dummy', new Response('broken'));
    localStorage.setItem('toeic_clear_cache_probe', 'keep');
  }, cacheName);
  const dialogs = [];
  page.on('dialog', d => { dialogs.push(d.message()); d.accept(); });
  await Promise.all([page.waitForNavigation(), clickClearCache(page)]);
  assert.equal(dialogs.length, 1, '確認が 1 回出る');
  assert.ok(dialogs[0].includes('学習記録は消えません'));
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  let state = null;
  for (let i = 0; i < 40; i++) {
    state = await page.evaluate(async name => {
      const keys = await caches.keys();
      const cache = keys.includes(name) ? await caches.open(name) : null;
      return { keys, dummy: cache ? Boolean(await cache.match('/dummy')) : null, probe: localStorage.getItem('toeic_clear_cache_probe') };
    }, cacheName);
    if (state.keys.length === 1 && state.keys[0] === cacheName) break;
    await page.waitForTimeout(200);
  }
  assert.deepEqual(state.keys, [cacheName], '全部消えて、今の版が作り直されている');
  assert.equal(state.dummy, false, '壊れた版の中身が残っていない');
  assert.equal(state.probe, 'keep', '学習記録（localStorage）は消えない');
});

test('設定の「キャッシュを消して再読み込み」: オフラインのときは何も消さない', async t => {
  const { context, page } = await open(t);
  await page.evaluate(async () => { await (await caches.open('toeic-drill-stale')).put('/dummy', new Response('old')); });
  let asked = false;
  page.on('dialog', d => { asked = true; d.dismiss(); });
  await context.setOffline(true);
  await clickClearCache(page);
  await page.waitForTimeout(500);
  assert.equal(asked, false, 'オフラインでは確認も出さない');
  assert.ok((await page.evaluate(() => caches.keys())).includes('toeic-drill-stale'));
});
