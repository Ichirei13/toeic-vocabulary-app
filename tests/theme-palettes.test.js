// パレットテーマ（css/app.css の末尾。配色指示書のパレットから作ったテーマ。ID は pal- で始まる）の検証。
// 実行: NODE_PATH=$(npm root -g) node --test tests/theme-palettes.test.js
// 配色指示書の決まり: 本文と背景のコントラスト比は 4.5 以上。ボタンの文字も同じ基準で見る。選択中のもの・主ボタンの形は 3 以上で見えること。
// 色は変数の書き方ではなく、ブラウザが計算した実際の色で比べる。比の計算は色を作る道具（tools/palette_theme_colors.mjs）と同じもの。
// 設計: docs/superpowers/specs/2026-12-10-palette-themes-design.md
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

// [ID, 設定画面の名前, 明暗, base, accent, sub]
const PALETTE_THEMES = [
  ['pal-business', 'ビジネス', 'light', '#CDCCC9', '#215270', '#EE9F2F'],
  ['pal-retro', 'レトロ', 'light', '#E7D9B8', '#9FBF4E', '#844D1F'],
  ['pal-asagi', '浅葱', 'light', '#72BEC0', '#C24657', '#E47578'],
  ['pal-jouhin', '上品', 'light', '#CDDBE0', '#EEBE8E', '#BBD2CC'],
  ['pal-natsuzora', '夏空', 'light', '#78C3E1', '#ED7765', '#FFE860'],
  ['pal-ai', '藍', 'dark', '#1F4F6A', '#A28C65', '#943030'],
  ['pal-natural', 'ナチュラル', 'light', '#EFEDDA', '#938176', '#B6C89B'],
  ['pal-aonibi', '青鈍', 'dark', '#486370', '#918543', '#145346'],
  ['pal-pastel', 'パステル', 'light', '#EAF6FB', '#FBDEE5', '#B2DEE0']
];

const root = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
let browser, server, base, colors;
before(async () => {
  colors = await import(pathToFileURL(path.join(root, 'tools/palette_theme_colors.mjs')).href);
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

async function open(t, theme, { colorScheme = 'light', hash = '' } = {}) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, colorScheme });
  t.after(() => context.close());
  await context.route(url => new URL(url).origin !== base, route => route.abort());
  await context.addInitScript(id => { try { localStorage.setItem('toeic_app_theme', id); } catch (e) {} }, theme);
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  await page.goto(base + '/index.html' + hash);
  await page.waitForTimeout(400);
  return page;
}

// ページの中で色を 16 進にする道具（変数の値が var() や rgba でも、ブラウザに計算させる）
const installHex = page => page.evaluate(() => {
  const probe = document.createElement('div');
  document.body.appendChild(probe);
  window.__hex = color => {
    probe.style.color = '';
    probe.style.color = color;
    const [r, g, b] = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number);
    return '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
  };
  window.__var = (name, el = document.documentElement) => window.__hex(getComputedStyle(el).getPropertyValue(name).trim());
});

for (const [id, name, tone, baseColor, accent, sub] of PALETTE_THEMES) {
  test(`${name}（${id}）: パレットの 3 色が入り、文字と背景の組み合わせがどれも 4.5 以上`, async t => {
    const page = await open(t, id);
    await installHex(page);
    const v = await page.evaluate(() => {
      const card = document.querySelector('.card');
      const names = ['--c-base', '--c-accent', '--c-sub', '--bg-page', '--text-page', '--text-muted', '--bg-card', '--text-card', '--text-card-muted',
        '--accent', '--accent-btn-bg', '--accent-btn-text', '--correct-bg', '--wrong-bg', '--c-on-sub', '--c-sub-soft', '--gold',
        '--fd-bg', '--fd-surface', '--fd-text', '--fd-muted', '--sheet-bg', '--sheet-text', '--top-sheet-bg', '--c-sub-border', '--c-accent-border'];
      const out = Object.fromEntries(names.map(n => [n, window.__var(n)]));
      out.cardAccent = window.__var('--accent', card);
      out.cardMuted = window.__var('--text-muted', card);
      out.theme = document.documentElement.dataset.theme;
      return out;
    });
    assert.equal(v.theme, id);
    assert.deepEqual([v['--c-base'], v['--c-accent'], v['--c-sub']], [baseColor, accent, sub]);
    const c = colors.contrast;
    const pairs = {
      '本文 / ページ背景': c(v['--text-page'], v['--bg-page']),
      '補足 / ページ背景': c(v['--text-muted'], v['--bg-page']),
      '本文 / カード': c(v['--text-card'], v['--bg-card']),
      '補足 / カード': c(v['--text-card-muted'], v['--bg-card']),
      'カードの中の補足 / カード': c(v.cardMuted, v['--bg-card']),
      'リンク・強調(accent) / ページ背景': c(v['--accent'], v['--bg-page']),
      'カードの中の accent / カード': c(v.cardAccent, v['--bg-card']),
      '主ボタンの文字 / 主ボタン': c(v['--accent-btn-text'], v['--accent-btn-bg']),
      '白 / 正解の塗り': c('#FFFFFF', v['--correct-bg']),
      '白 / 不正解の塗り': c('#FFFFFF', v['--wrong-bg']),
      'sub の上の文字 / sub（選択中のタブ）': c(v['--c-on-sub'], v['--c-sub']),
      '本文 / sub の薄い版（連続日数）': c(v['--text-page'], v['--c-sub-soft']),
      '金の文字 / ページ背景': c(v['--gold'], v['--bg-page']),
      '設定シートの本文 / カード': c(v['--fd-text'], v['--fd-surface']),
      '設定シートの補足 / シート': c(v['--fd-muted'], v['--fd-bg']),
      '設定シートの補足 / カード': c(v['--fd-muted'], v['--fd-surface']),
      'シートの文字 / シート': c(v['--sheet-text'], v['--sheet-bg'])
    };
    for (const [label, ratio] of Object.entries(pairs)) assert.ok(ratio >= 4.5, `${label} のコントラスト比が ${ratio.toFixed(2)}`);
    // 形が見えること: 枠線が背景と 3 以上、または塗りの色が背景と大きく違う
    const edge = (fill, line, bg) => c(line, bg) >= 3 || colors.distance(fill, bg) >= colors.DISTINCT;
    assert.ok(edge(v['--c-sub'], v['--c-sub-border'], v['--bg-page']), '選択中のタブの形がページ背景に溶ける');
    assert.ok(edge(v['--c-sub'], v['--c-sub-border'], v['--top-sheet-bg']), '選択中のチップの形が上のシートに溶ける');
    assert.ok(edge(v['--accent-btn-bg'], v['--c-accent-border'], v['--bg-page']), '主ボタンの形がページ背景に溶ける');
  });

  test(`${name}（${id}）: ページ背景は真っ白でなく、端末の明暗に左右されない`, async t => {
    for (const colorScheme of ['light', 'dark']) {
      const page = await open(t, id, { colorScheme });
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const [r, g, b] = bg.match(/[\d.]+/g).map(Number);
      const hex = '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
      assert.notEqual(hex, '#FFFFFF', `${colorScheme}: ページ背景が真っ白`);
      const lum = colors.luminance(hex);
      if (tone === 'light') assert.ok(lum > 0.3, `${colorScheme}: 明るいテーマのページ背景が暗い（${bg}）`);
      else assert.ok(lum < 0.2, `${colorScheme}: 暗いテーマのページ背景が明るい（${bg}）`);
    }
  });

  test(`${name}（${id}）: 選択中のタブ・区分は sub、主ボタンは accent で塗る`, async t => {
    const page = await open(t, id, { hash: '#home' });
    await installHex(page);
    const got = await page.evaluate(() => {
      const bg = sel => { const el = document.querySelector(sel); return el && window.__hex(getComputedStyle(el).backgroundColor); };
      return { tab: bg('.top-page-tab.active'), segment: bg('.segment.active'), primary: bg('.home-btn-primary'), btn: window.__var('--accent-btn-bg') };
    });
    assert.equal(got.tab, sub);
    assert.equal(got.segment, sub);
    assert.equal(got.primary, got.btn);
  });

  test(`${name}（${id}）: 設定画面に「${name}」のカードがあり、選択中になっている。設定画面の文字がどれも読める`, async t => {
    const page = await open(t, id, { hash: '#settings' });
    await page.waitForSelector('.settings-theme-card.active');
    assert.match(await page.textContent('.settings-theme-card.active'), new RegExp(name));
    await installHex(page);
    const items = await page.evaluate(() => {
      const out = [];
      const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(c) && !/, 0\.\d+\)$/.test(c)) return c; } return getComputedStyle(document.body).backgroundColor; };
      for (const el of document.querySelectorAll('#settings-page *, .settings-wrap *')) {
        if (!el.offsetParent) continue;
        if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
        out.push([`${el.className || el.tagName}「${el.textContent.trim().slice(0, 16)}」`, window.__hex(getComputedStyle(el).color), window.__hex(bgOf(el))]);
      }
      return out;
    });
    assert.ok(items.length > 10, '設定画面の文字が見つからない');
    const low = items.map(([label, fg, bg]) => [label, colors.contrast(fg, bg)]).filter(([, r]) => r < 4.5).map(([l, r]) => `${l} ${r.toFixed(2)}`);
    assert.deepEqual(low, []);
  });
}
