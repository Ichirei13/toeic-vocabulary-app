#!/usr/bin/env node
// 配色指示書のパレット（base / accent / sub の 3 色）から、パレットテーマ（css/app.css の [data-theme="pal-…"]）の
// 変数の値を計算する道具。出力は CSS の塊（標準出力）で、css/app.css には手で貼る（実行時には生成しない）。
// 使い方: node tools/palette_theme_colors.mjs <id> <base> <accent> <sub> <light|dark> [名前]
//   例: node tools/palette_theme_colors.mjs pal-retro '#E7D9B8' '#9FBF4E' '#844D1F' light レトロ
// 混色は指示書と同じ color-mix(in oklab, …)。コントラストが足りない色は、同じ色相のまま oklab の明度 L をずらして基準に届かせる。
// 値はすべて 16 進か rgba() で書く（グラフの Canvas が CSS 変数の値をそのまま fillStyle に渡すため、color-mix() を残さない）。
// 設計: docs/superpowers/specs/2026-12-10-palette-themes-design.md

const clamp01 = v => Math.min(1, Math.max(0, v));

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map(c => c + c).join('') : h;
  return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
}
export function rgbToHex(rgb) {
  return '#' + rgb.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

const toLinear = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const fromLinear = v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);

export function toOklab(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
  ];
}
export function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  ];
  return rgbToHex(lin.map(v => fromLinear(clamp01(v))));
}

// color-mix(in oklab, a t, b) と同じ（t は a の割合 0〜1）
export function mixOklab(a, b, t) {
  const A = toOklab(a), B = toOklab(b);
  return fromOklab(A.map((v, i) => v * t + B[i] * (1 - t)));
}

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
// oklab での距離。色相や鮮やかさの違いで見分けられるかの目安（明るさが近くても、色が大きく違えば形は見える）
export function distance(a, b) {
  const A = toOklab(a), B = toOklab(b);
  return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
}

// fg の明度だけをずらして、bg とのコントラスト比を min 以上にする。ずらす向きは bg から離れる向き
export function ensureContrast(fg, bg, min) {
  if (contrast(fg, bg) >= min) return fg;
  const [L, a, b] = toOklab(fg);
  const dir = luminance(bg) > 0.18 ? -1 : 1;
  for (let k = 1; k <= 200; k++) {
    // 明度を変えるにつれて鮮やかさも少し落とす（真っ黒・真っ白に近づくとき、色域から外れて色相が崩れないように）
    const L2 = clamp01(L + dir * 0.005 * k);
    const shrink = 1 - Math.min(0.5, 0.0025 * k);
    const c = fromOklab([L2, a * shrink, b * shrink]);
    if (contrast(c, bg) >= min) return c;
  }
  return dir < 0 ? '#000000' : '#FFFFFF';
}

const rgba = (hex, alpha) => `rgba(${hexToRgb(hex).join(', ')}, ${alpha})`;
const best = (bg, ...cands) => cands.reduce((x, y) => (contrast(y, bg) > contrast(x, bg) ? y : x));

// 選択中のもの・主ボタンの形が背景と見分けられないとき（明るさも色も近い）は、枠線を濃く（暗い背景なら明るく）する
export const DISTINCT = 0.12;
const edgeOf = (fill, bg) => (contrast(fill, bg) >= 3 || distance(fill, bg) >= DISTINCT ? fill : ensureContrast(fill, bg, 3));

export const CORRECT = '#2A7353';
export const WRONG = '#A8352A';

export function themeVars({ base, sub, accent, tone }) {
  const WHITE = '#FFFFFF';
  const v = { base, sub, accent };
  if (tone === 'light') {
    v.bg = mixOklab(base, WHITE, 0.85);
    v.surface = mixOklab(base, WHITE, 0.40);
    v.text = mixOklab(sub, '#1C1C1C', 0.12);
    v['text-muted'] = ensureContrast(mixOklab(v.text, v.bg, 0.80), v.bg, 4.6);
    v.border = mixOklab(v.text, v.bg, 0.15);
    v.card = v.surface;
    v['card-text'] = v.text;
    v['card-muted'] = v['text-muted'];
    v['card-border'] = v.border;
    v['panel-bg'] = v.bg;
    v['panel-surface'] = v.surface;
    v['panel-text'] = v.text;
    v['panel-muted'] = v['text-muted'];
    v['panel-border'] = v.border;
  } else {
    // 指示書の暗いトーンは bg = base・surface = base 85% + 白。base が中くらいの暗さ（青鈍 #486370 など）だと、
    // 明るい surface の上で accent の文字や薄い文字が白にしかならないので、ページを base 80% + 黒（以下）に下げ、surface を base にする
    // さらに、暗いページとして扱えるよう相対輝度 0.045 以下になるまで黒に寄せる（グラフも暗いテーマの色で描くため）
    let t = 0.80;
    v.bg = mixOklab(base, '#000000', t);
    while (luminance(v.bg) > 0.045 && t > 0.3) { t -= 0.05; v.bg = mixOklab(base, '#000000', t); }
    v.surface = base;
    v.text = mixOklab(base, WHITE, 0.08);
    v['text-muted'] = ensureContrast(mixOklab(v.text, v.bg, 0.75), v.surface, 4.6);
    v.border = mixOklab(v.text, v.surface, 0.25);
    v.card = mixOklab(base, WHITE, 0.07);
    v['card-text'] = mixOklab(sub, '#1C1C1C', 0.12);
    v['card-muted'] = ensureContrast(mixOklab(v['card-text'], v.card, 0.80), v.card, 4.6);
    v['card-border'] = mixOklab(v['card-text'], v.card, 0.15);
    v['panel-bg'] = v.bg;
    v['panel-surface'] = v.surface;
    v['panel-text'] = v.text;
    v['panel-muted'] = v['text-muted'];
    v['panel-border'] = v.border;
  }
  const dark = tone === 'dark';
  // 下から出るシート。明るいテーマはページと同じ、暗いテーマは今の暗いテーマ（フォレストなど）と同じく明るいカードの色
  v['sheet-bg'] = dark ? v.card : v.bg;
  v['sheet-text'] = v['card-text'];
  // sub: 選択中のタブ・区分・チップ。上の文字は、ほぼ黒か白のうち読みやすい方
  v['on-sub'] = best(sub, v['card-text'], WHITE);
  v['sub-border'] = edgeOf(sub, v.bg);
  v['sub-soft'] = mixOklab(sub, v.bg, 0.35);
  v['sub-glow'] = rgba(sub, 0.3);
  v.gold = ensureContrast(dark ? sub : mixOklab(sub, '#000000', 0.60), v.bg, 4.5);
  // accent: 主ボタン。どちらの文字色でも 4.5 に届かなければ、明るいテーマは濃くして白い文字、暗いテーマは明るくして暗い文字
  const onAccent = best(accent, v['card-text'], WHITE);
  if (contrast(onAccent, accent) >= 4.5) {
    v['accent-btn'] = accent;
    v['on-accent'] = onAccent;
  } else {
    v['on-accent'] = dark ? v['card-text'] : WHITE;
    v['accent-btn'] = ensureContrast(accent, v['on-accent'], 4.6);
  }
  v['accent-border'] = edgeOf(v['accent-btn'], v.bg);
  v['accent-hover'] = mixOklab(v['accent-btn'], dark ? WHITE : '#000000', 0.85);
  // accent を文字に使うときの色。ページの上（--accent）と、明るいカード・シートの上（--c-card-accent）
  v['accent-ink'] = ensureContrast(ensureContrast(accent, v.bg, 4.6), v.surface, 4.6);
  v['card-accent'] = dark ? ensureContrast(accent, v.card, 4.6) : v['accent-ink'];
  v['accent-tint'] = rgba(dark ? accent : v['accent-ink'], dark ? 0.18 : 0.1);
  v['card-accent-tint'] = rgba(v['card-accent'], 0.1);
  v['accent-glow'] = rgba(v['accent-btn'], 0.22);
  // 文字色の薄い塗り（ナビの背景・帯・閉じるボタン）
  v.tint = rgba(v.text, 0.04);
  v['tint-ui'] = rgba(v.text, 0.06);
  v['tint-strong'] = rgba(v.text, 0.1);
  v['card-tint'] = rgba(v['card-text'], 0.06);
  v['sheet-tint'] = rgba(v['card-text'], 0.08);
  v['surface-hover'] = mixOklab(v['panel-surface'], v['panel-text'], 0.95);
  v['border-hover'] = mixOklab(v['panel-border'], v['panel-text'], 0.9);
  v['graph-unseen'] = mixOklab(base, v.text, 0.66);
  return v;
}

// 割り当ての順（CSS の並び）。パレット本体 → ページ → カード → パネル → sub → accent → 塗り
const ORDER = ['base', 'sub', 'accent', 'bg', 'surface', 'text', 'text-muted', 'border',
  'card', 'card-text', 'card-muted', 'card-border', 'card-accent', 'card-accent-tint', 'card-tint', 'sheet-bg', 'sheet-text', 'sheet-tint',
  'panel-bg', 'panel-surface', 'panel-text', 'panel-muted', 'panel-border', 'surface-hover', 'border-hover',
  'on-sub', 'sub-border', 'sub-soft', 'sub-glow', 'gold',
  'accent-btn', 'on-accent', 'accent-border', 'accent-hover', 'accent-ink', 'accent-tint', 'accent-glow',
  'tint', 'tint-ui', 'tint-strong', 'graph-unseen'];

export function toCss(id, vars, tone, { name = '', source = '' } = {}) {
  const head = `/* ${name || id}${source ? `（${source}）` : ''}: base ${vars.base} / accent ${vars.accent} / sub ${vars.sub}。${tone === 'dark' ? '暗いページ + 明るいカード' : '明るい'} */`;
  const lines = [`[data-theme="${id}"] {`];
  if (tone === 'light') lines.push('  color-scheme: light;');
  for (const k of ORDER) lines.push(`  --c-${k}: ${vars[k]};`);
  lines.push('}');
  return head + '\n' + lines.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [id, base, accent, sub, tone = 'light', name = ''] = process.argv.slice(2);
  if (!id || !base || !accent || !sub || !['light', 'dark'].includes(tone)) {
    console.error('使い方: node tools/palette_theme_colors.mjs <id> <base> <accent> <sub> <light|dark> [名前]');
    process.exit(1);
  }
  const up = s => s.toUpperCase();
  const vars = themeVars({ base: up(base), accent: up(accent), sub: up(sub), tone });
  console.log(toCss(id, vars, tone, { name }));
}
