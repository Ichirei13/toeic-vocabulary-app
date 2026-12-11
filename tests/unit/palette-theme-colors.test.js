// パレットテーマの色を作る道具（tools/palette_theme_colors.mjs）の計算を確かめる
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.resolve(__dirname, '../../tools/palette_theme_colors.mjs')).href);
const PALETTES = {
  'pal-business': ['#CDCCC9', '#215270', '#EE9F2F', 'light'],
  'pal-retro': ['#E7D9B8', '#9FBF4E', '#844D1F', 'light'],
  'pal-asagi': ['#72BEC0', '#C24657', '#E47578', 'light'],
  'pal-jouhin': ['#CDDBE0', '#EEBE8E', '#BBD2CC', 'light'],
  'pal-natsuzora': ['#78C3E1', '#ED7765', '#FFE860', 'light'],
  'pal-ai': ['#1F4F6A', '#A28C65', '#943030', 'dark'],
  'pal-natural': ['#EFEDDA', '#938176', '#B6C89B', 'light'],
  'pal-aonibi': ['#486370', '#918543', '#145346', 'dark'],
  'pal-pastel': ['#EAF6FB', '#FBDEE5', '#B2DEE0', 'light']
};

test('混色: 同じ色どうしは同じ色、白と黒の半々は中間の灰色', async () => {
  const m = await load();
  assert.equal(m.mixOklab('#215270', '#215270', 0.3), '#215270');
  assert.equal(m.mixOklab('#FFFFFF', '#000000', 1), '#FFFFFF');
  const [r, g, b] = m.hexToRgb(m.mixOklab('#FFFFFF', '#000000', 0.5));
  assert.ok(r === g && g === b && r > 90 && r < 110, `oklab の L 0.5 は sRGB で 99 前後（${r}）`);
});

test('コントラスト比: 白と黒は 21、同じ色は 1', async () => {
  const m = await load();
  assert.equal(Math.round(m.contrast('#FFFFFF', '#000000') * 100) / 100, 21);
  assert.equal(m.contrast('#777777', '#777777'), 1);
});

test('ensureContrast は基準に届くまで明度だけをずらす。届いている色は変えない', async () => {
  const m = await load();
  assert.equal(m.ensureContrast('#000000', '#FFFFFF', 4.5), '#000000');
  const c = m.ensureContrast('#EEBE8E', '#D4E0E5', 4.5);
  assert.ok(m.contrast(c, '#D4E0E5') >= 4.5);
  assert.ok(m.luminance(c) < m.luminance('#EEBE8E'), '明るい背景の上では暗くする');
});

test('ビジネスの 3 色から、今のビジネステーマと同じ派生色が出る', async () => {
  const m = await load();
  const v = m.themeVars({ base: '#CDCCC9', accent: '#215270', sub: '#EE9F2F', tone: 'light' });
  assert.equal(v.bg, '#D4D4D1');
  assert.equal(v.surface, '#EBEAE9');
  assert.equal(v.text, '#312A22');
  assert.equal(v['text-muted'], '#4E4841');
  assert.equal(v['sub-soft'], '#DFC3A2');
  assert.equal(v.gold, '#774D12');
  assert.equal(v['accent-hover'], '#184059');
  assert.equal(v.border, '#B9B8B4');
});

test('9 つのパレットで、コントラストの約束を満たす値が出る', async () => {
  const m = await load();
  const edgeOk = (fill, edge, bg) => m.contrast(edge, bg) >= 3 || m.distance(fill, bg) >= m.DISTINCT;
  for (const [id, [base, accent, sub, tone]] of Object.entries(PALETTES)) {
    const v = m.themeVars({ base, accent, sub, tone });
    const checks = {
      'ページの文字 / ページ': m.contrast(v.text, v.bg) >= 4.5,
      '薄い文字 / ページ': m.contrast(v['text-muted'], v.bg) >= 4.5,
      '薄い文字 / 面': m.contrast(v['text-muted'], v.surface) >= 4.5,
      'カードの文字 / カード': m.contrast(v['card-text'], v.card) >= 4.5,
      'カードの薄い文字 / カード': m.contrast(v['card-muted'], v.card) >= 4.5,
      'accent の文字 / ページ': m.contrast(v['accent-ink'], v.bg) >= 4.5,
      'accent の文字 / 面': m.contrast(v['accent-ink'], v.surface) >= 4.5,
      'accent の文字 / カード': m.contrast(v['card-accent'], v.card) >= 4.5,
      '主ボタンの文字 / 主ボタン': m.contrast(v['on-accent'], v['accent-btn']) >= 4.5,
      'sub の上の文字 / sub': m.contrast(v['on-sub'], sub) >= 4.5,
      '金の文字 / ページ': m.contrast(v.gold, v.bg) >= 4.5,
      '選択中のものの形': edgeOk(sub, v['sub-border'], v.bg),
      '主ボタンの形': edgeOk(v['accent-btn'], v['accent-border'], v.bg),
      'ページが真っ白でない': v.bg !== '#FFFFFF',
      '明暗が合う': tone === 'dark' ? m.luminance(v.bg) < 0.2 : m.luminance(v.bg) > 0.3
    };
    for (const [name, ok] of Object.entries(checks)) assert.ok(ok, `${id}: ${name}`);
    for (const [k, val] of Object.entries(v)) assert.match(val, /^#[0-9A-F]{6}$|^rgba\(/, `${id}: --c-${k} が 16 進か rgba でない`);
  }
});
