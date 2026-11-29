// GrammarOrderUI（Duolingo風 語句整序ウィジェット）の単独ブラウザテスト。
// タップ追加/返却・空枠サイズ保持・同一語2個・複数行折り返し時のドラッグ割り込み挿入・並び替え・readOnly 色分けを検証する。
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function startServer() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]);
    if (rel === '/__order_harness.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!DOCTYPE html><html lang="ja" data-theme="ios"><head><meta charset="UTF-8">
        <link rel="stylesheet" href="/css/app.css">
        <link rel="stylesheet" href="/css/theme-ios.css">
      </head><body style="padding:16px;max-width:360px;">
        <div id="host" class="choices"></div>
        <script src="/src/grammar-question.js"></script>
        <script src="/js/grammar-order-ui.js"></script>
      </body></html>`);
      return;
    }
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, () => resolve(server)));
}

async function dragBetween(page, fromLocator, toX, toY) {
  const box = await fromLocator.boundingBox();
  const sx = box.x + box.width / 2;
  const sy = box.y + box.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move((sx + toX) / 2, (sy + toY) / 2, { steps: 4 });
  await page.mouse.move(toX, toY, { steps: 6 });
  await page.mouse.up();
}

(async () => {
  const server = await startServer();
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 780 } });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(String(e)));

    // 1. タップ追加・空枠の幅保持・同一単語 'to' 2個の個別管理・返却
    await page.goto(baseUrl + '/__order_harness.html');
    await page.evaluate(() => {
      window.__submitted = null;
      window.__ui = GrammarOrderUI.mount(document.getElementById('host'), {
        tokens: ['to', 'early', 'to', 'school'],
        onSubmit: (picked, words) => { window.__submitted = { picked, words }; },
      });
    });

    const slot0Before = await page.locator('.order-bank-slot').nth(0).boundingBox();
    await page.locator('.order-bank-slot').nth(0).locator('.order-chip').click();
    const slot0After = await page.locator('.order-bank-slot').nth(0).boundingBox();
    assert.ok(Math.abs(slot0Before.width - slot0After.width) <= 2, '使用済みスロットの幅が維持される');
    // 2個目の 'to'（添字2）はまだバンクで押せる
    const bank2Visible = await page.locator('.order-bank-slot').nth(2).locator('.order-chip').isVisible();
    assert.strictEqual(bank2Visible, true);
    await page.locator('.order-bank-slot').nth(2).locator('.order-chip').click();
    assert.deepStrictEqual(await page.evaluate(() => window.__ui.getPicked()), [0, 2]);
    // 上段の先頭をタップして返却すると添字0だけ戻る
    await page.locator('.order-answer-zone .order-chip').nth(0).click();
    assert.deepStrictEqual(await page.evaluate(() => window.__ui.getPicked()), [2]);

    // 2. 複数行に折り返した上段への、下段からの直接ドラッグ割り込み挿入と上段内ドラッグ並び替え
    await page.evaluate(() => {
      window.__ui.destroy();
      window.__ui = GrammarOrderUI.mount(document.getElementById('host'), {
        tokens: [
          'the', 'marketing', 'department', 'had', 'little',
          'information', 'to', 'decide', 'too',
        ],
        // あらかじめ 8 語並べて複数行に折り返させる（最後の 'too' だけバンクに残す）
        initialPicked: [0, 1, 2, 3, 4, 5, 6, 7],
      });
    });

    const ansChips = page.locator('.order-answer-zone .order-chip');
    const hadBox = await ansChips.nth(3).boundingBox();
    const littleBox = await ansChips.nth(4).boundingBox();
    const lastBox = await ansChips.nth(7).boundingBox();
    assert.ok(lastBox.y > (await ansChips.nth(0).boundingBox()).y + 10, '狭い画面幅で2行以上に折り返している');

    // バンクの 'too'（添字8）を 'had'(pos 3) と 'little'(pos 4) の隙間へ直接ドラッグ挿入
    // 同じ行なら中間のX、改行境界なら 'little' の左端すぐ手前を狙う
    const targetX = Math.abs(hadBox.y - littleBox.y) < 10
      ? (hadBox.x + hadBox.width + littleBox.x) / 2
      : littleBox.x + 2;
    const targetY = Math.abs(hadBox.y - littleBox.y) < 10
      ? hadBox.y + hadBox.height / 2
      : littleBox.y + littleBox.height / 2;
    await dragBetween(page, page.locator('.order-bank-slot').nth(8).locator('.order-chip'), targetX, targetY);

    const wordsAfterInsert = await page.evaluate(() => window.__ui.getSelectedTokens());
    assert.strictEqual(wordsAfterInsert.indexOf('too'), 4, `had と little の間に挿入される: ${wordsAfterInsert.join(' ')}`);

    // 上段内の並び替え: 先頭の 'the' を2番目の 'marketing' の後ろへドラッグ移動
    const mBox = await ansChips.nth(1).boundingBox();
    await dragBetween(page, ansChips.nth(0), mBox.x + mBox.width + 2, mBox.y + mBox.height / 2);
    const wordsAfterMove = await page.evaluate(() => window.__ui.getSelectedTokens());
    assert.strictEqual(wordsAfterMove[0], 'marketing');
    assert.strictEqual(wordsAfterMove[1], 'the');

    // 3. readOnly モードで正誤色分けクラスが付く
    await page.evaluate(() => {
      window.__ui.destroy();
      GrammarOrderUI.mount(document.getElementById('host'), {
        tokens: ['early', 'up', 'woke'],
        initialPicked: [2, 1, 0],
        readOnly: true,
        ex: { type: 'order', tokens: ['early', 'up', 'woke'], ans: ['woke', 'up', 'late'] },
      });
    });
    assert.strictEqual(await page.locator('.order-answer-zone .order-chip.is-ok').count(), 2);
    assert.strictEqual(await page.locator('.order-answer-zone .order-chip.is-ng').count(), 1);

    assert.deepStrictEqual(errors, []);
    await context.close();

    // 4. ダークモード（iOS ダーク & Duolingo）でチップ背景と文字色が白×白にならない
    const darkCtx = await browser.newContext({ viewport: { width: 390, height: 780 }, colorScheme: 'dark', hasTouch: true });
    const darkPage = await darkCtx.newPage();
    darkPage.on('pageerror', e => errors.push(String(e)));
    await darkPage.goto(baseUrl + '/__order_harness.html');
    await darkPage.evaluate(() => {
      window.__ui = GrammarOrderUI.mount(document.getElementById('host'), {
        tokens: ['first', 'second', 'third'],
        initialPicked: [0, 2],
      });
    });
    for (const theme of ['ios', 'duolingo']) {
      const style = await darkPage.evaluate(t => {
        document.documentElement.setAttribute('data-theme', t);
        const chip = document.querySelector('.order-chip');
        const cs = getComputedStyle(chip);
        return { bg: cs.backgroundColor, fg: cs.color, touchAction: cs.touchAction };
      }, theme);
      assert.notStrictEqual(style.bg, style.fg, `${theme} ダーク環境で背景と文字色が同一にならない (${style.bg})`);
      assert.strictEqual(style.touchAction, 'none', `${theme} で .order-chip の touch-action が none になる`);
    }

    // 5. iOS テーマ実タッチ操作（CDP dispatchTouchEvent）でバンクのラベル span から上段隙間へドラッグ挿入＆上段からバンク上辺へドラッグ返却できる
    await darkPage.evaluate(() => document.documentElement.setAttribute('data-theme', 'ios'));
    const cdp = await darkCtx.newCDPSession(darkPage);
    const bankSpanBox = await darkPage.locator('.order-bank-slot').nth(1).locator('.order-chip-label').boundingBox();
    const ans0Box = await darkPage.locator('.order-answer-zone .order-chip').nth(0).boundingBox();
    const ans1Box = await darkPage.locator('.order-answer-zone .order-chip').nth(1).boundingBox();
    const gapX = (ans0Box.x + ans0Box.width + ans1Box.x) / 2;
    const gapY = ans0Box.y + ans0Box.height / 2;
    const sx = bankSpanBox.x + bankSpanBox.width / 2;
    const sy = bankSpanBox.y + bankSpanBox.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy, id: 1 }] });
    for (let step = 1; step <= 6; step++) {
      const x = sx + ((gapX - sx) * step) / 6;
      const y = sy + ((gapY - sy) * step) / 6;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 1 }] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.deepStrictEqual(
      await darkPage.evaluate(() => window.__ui.getSelectedTokens()),
      ['first', 'second', 'third'],
      'iOSテーマのタッチドラッグでバンクから上段の隙間へ挿入できる'
    );

    // 上段の 'second' をバンク上辺（top + 10px）へタッチドラッグして返却できる
    const secBox = await darkPage.locator('.order-answer-zone .order-chip').nth(1).boundingBox();
    const bankBox = await darkPage.locator('.order-bank-zone').boundingBox();
    const fsx = secBox.x + secBox.width / 2;
    const fsy = secBox.y + secBox.height / 2;
    const ftx = bankBox.x + 30;
    const fty = bankBox.y + 10;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: fsx, y: fsy, id: 2 }] });
    for (let step = 1; step <= 5; step++) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: fsx + ((ftx - fsx) * step) / 5, y: fsy + ((fty - fsy) * step) / 5, id: 2 }],
      });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.deepStrictEqual(
      await darkPage.evaluate(() => window.__ui.getSelectedTokens()),
      ['first', 'third'],
      'バンク上辺へのドロップで確実に返却される'
    );

    assert.deepStrictEqual(errors, []);
    await darkCtx.close();
    console.log('PASS grammar-order-ui');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
