// ビジネス テーマ（css/app.css の末尾。配色指示書のパレット business-2）の検証。
// 実行: NODE_PATH=$(npm root -g) node --test tests/theme-business.test.js
// 配色指示書の決まり: 本文と背景のコントラスト比は 4.5 以上。ボタンの文字も同じ基準で見る。
// 色は変数の値ではなく、ブラウザが計算した実際の色で比べる（color-mix などの書き方に左右されないように）。
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
let browser, server, base;
before(async () => {
  server = http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://local').pathname;
    const file = path.resolve(root, pathname === '/' ? 'index.html' : '.' + pathname);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server.close(); });

async function open(t, { colorScheme = 'light', hash = '' } = {}) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, colorScheme });
  t.after(() => context.close());
  await context.route(url => new URL(url).origin !== base, route => route.abort());
  await context.addInitScript(() => { try { localStorage.setItem('toeic_app_theme', 'business'); } catch (e) {} });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  await page.goto(base + '/index.html' + hash);
  await page.waitForTimeout(500);
  return page;
}

// ページの中で使う道具: 色を実際の rgb にして、相対輝度からコントラスト比を出す
const installContrast = page => page.evaluate(() => {
  const probe = document.createElement('div');
  document.body.appendChild(probe);
  const rgb = color => {
    probe.style.color = '';
    probe.style.color = color;
    const m = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number);
    return m.slice(0, 3);
  };
  const lum = c => {
    const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  window.__ratio = (a, b) => { const x = lum(a), y = lum(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };
  window.__var = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
});

test('起動時に保存したテーマで開き、パレットの 3 色が入る', async t => {
  const page = await open(t);
  const got = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    base: getComputedStyle(document.documentElement).getPropertyValue('--c-base').trim(),
    sub: getComputedStyle(document.documentElement).getPropertyValue('--c-sub').trim(),
    accent: getComputedStyle(document.documentElement).getPropertyValue('--c-accent').trim()
  }));
  assert.deepEqual(got, { theme: 'business', base: '#CDCCC9', sub: '#EE9F2F', accent: '#215270' });
});

test('文字と背景の組み合わせが、どれもコントラスト比 4.5 以上', async t => {
  const page = await open(t);
  await installContrast(page);
  const pairs = await page.evaluate(() => {
    const v = window.__var, r = window.__ratio;
    return {
      '本文 / ページ背景': r(v('--text-page'), v('--bg-page')),
      '本文 / カード': r(v('--text-card'), v('--bg-card')),
      '補足 / ページ背景': r(v('--text-muted'), v('--bg-page')),
      '補足 / カード': r(v('--text-card-muted'), v('--bg-card')),
      'リンク・強調(accent) / ページ背景': r(v('--accent'), v('--bg-page')),
      'リンク・強調(accent) / カード': r(v('--accent'), v('--bg-card')),
      '主ボタンの文字 / 主ボタン': r(v('--accent-btn-text'), v('--accent-btn-bg')),
      '白 / 正解の塗り': r('#ffffff', v('--correct-bg')),
      '白 / 不正解の塗り': r('#ffffff', v('--wrong-bg')),
      '本文 / sub（選択中のタブ）': r(v('--text-page'), v('--c-sub')),
      '本文 / sub の薄い版': r(v('--text-page'), v('--c-sub-soft')),
      '設定シートの本文 / カード': r(v('--fd-text'), v('--fd-surface')),
      '設定シートの補足 / シート': r(v('--fd-muted'), v('--fd-bg')),
      'シートの文字 / シート': r(v('--sheet-text'), v('--sheet-bg'))
    };
  });
  for (const [name, ratio] of Object.entries(pairs)) assert.ok(ratio >= 4.5, `${name} のコントラスト比が ${ratio}`);
});

test('ページ背景は真っ白でなく、端末がダークでも明るいまま', async t => {
  for (const colorScheme of ['light', 'dark']) {
    const page = await open(t, { colorScheme });
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const [r, g, b] = bg.match(/[\d.]+/g).map(Number);
    assert.ok(!(r === 255 && g === 255 && b === 255), `${colorScheme}: ページ背景が真っ白`);
    assert.ok(r > 180 && g > 180 && b > 180, `${colorScheme}: ページ背景が暗い（${bg}）`);
  }
});

test('選択中のタブ・区分は sub（オレンジ）、主ボタンは accent（紺）で塗る', async t => {
  const page = await open(t, { hash: '#home' });
  const got = await page.evaluate(() => {
    const bg = sel => { const el = document.querySelector(sel); return el && getComputedStyle(el).backgroundColor; };
    return { tab: bg('.top-page-tab.active'), segment: bg('.segment.active'), primary: bg('.home-btn-primary') };
  });
  assert.equal(got.tab, 'rgb(238, 159, 47)');
  assert.equal(got.segment, 'rgb(238, 159, 47)');
  assert.equal(got.primary, 'rgb(33, 82, 112)');
});

test('設定画面に「ビジネス」のカードがあり、選択中になっている。設定画面の文字がどれも読める', async t => {
  const page = await open(t, { hash: '#settings' });
  await page.waitForSelector('.settings-theme-card.active');
  assert.match(await page.textContent('.settings-theme-card.active'), /ビジネス/);
  await installContrast(page);
  // 設定画面の文字（暗いシート向けにベタ書きされた色が残っていると、明るいカードの上で読めない）
  const low = await page.evaluate(() => {
    const out = [];
    const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(c) && !/, 0\.\d+\)$/.test(c)) return c; } return getComputedStyle(document.body).backgroundColor; };
    for (const el of document.querySelectorAll('#settings-page *, .settings-wrap *')) {
      if (!el.offsetParent) continue;
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
      const ratio = window.__ratio(getComputedStyle(el).color, bgOf(el));
      if (ratio < 4.5) out.push(`${el.className || el.tagName}「${el.textContent.trim().slice(0, 16)}」${ratio}`);
    }
    return out;
  });
  assert.deepEqual(low, []);
});
