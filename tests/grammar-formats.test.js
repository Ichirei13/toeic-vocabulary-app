// 多形式文法ドリル（choice+fix / order / input / skip / 苦手に残すトグル / 見直し / 苦手リスト・ラベル）の E2E テスト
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
  '.json': 'application/json',
  '.webmanifest': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function startServer() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]);
    const file = path.join(ROOT, rel === '/' ? 'index.html' : rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, () => resolve(server)));
}

(async () => {
  const server = await startServer();
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const errors = [];

  try {
    const context = await browser.newContext({ viewport: { width: 410, height: 820 } });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(String(e)));

    await page.goto(baseUrl + '/index.html');
    await page.click('.top-page-tab[data-page="practice"]');
    await page.evaluate(() => {
      const m = document.getElementById('filter-nudge-modal');
      if (m && m.classList.contains('open')) dismissNudge();
    });
    await page.click('#app-type-segments .segment[data-app="grammar"]');
    await page.evaluate(() => {
      const m = document.getElementById('filter-nudge-modal');
      if (m && m.classList.contains('open')) dismissNudge();
    });

    // テスト用の3形式4問プールを注入して演習を開始する
    await page.evaluate(() => {
      const custom = [
        {
          id: 90001, b: 'polaris2', ch: 1, ch_title: '時制', th_title: '正誤',
          q: '“Ken, I ①<u>know that</u> you like films. ②<u>How often</u> did you see it?”',
          c: ['know that', 'How often', 'did you', 'see it'], a: 1, fix: 'How many times',
          exp: '回数を聞くので How many times に直す。', v: [],
        },
        {
          id: 90002, b: 'polaris2', ch: 1, ch_title: '時制', th_title: '整序',
          type: 'order',
          q: '日本語に合うように並べ替えなさい（不要語1語）。\nJohn woke up ------- late.',
          tokens: ['not', 'early', 'to', 'be', 'extra'],
          ans: ['early', 'not', 'to', 'be'],
          exp: 'not to be late の語順。', v: [],
        },
        {
          id: 90003, b: 'polaris2', ch: 1, ch_title: '時制', th_title: '記述',
          type: 'input',
          q: '空所に1語入れなさい: I lost my pen, so I must buy -------.',
          ans: ['one'],
          prompt: '1語で入力',
          exp: '不特定の単数名詞を受ける代名詞 one。', v: [],
        },
        {
          id: 90004, b: 'polaris2', ch: 1, ch_title: '時制', th_title: '記述2',
          type: 'input',
          q: '最終問題スキップ検証: It ------- ten years since they met.',
          ans: ['has been', 'is'],
          exp: 'It has been ~ since ...', v: [],
        },
      ];
      custom.forEach(item => {
        RAW_GRAMMAR.push(item);
        GRAMMAR_BY_ID.set(item.id, item);
      });
      startGrammarCustomDrill([90001, 90002, 90003, 90004], '多形式テスト', 'near');
    });

    // 1. choice + fix（誤り箇所選択）: スキップは非表示、正解すると fix 付き正解表示、正解後に「苦手に残す」トグル動作
    assert.strictEqual(await page.locator('#skip-btn').isVisible(), false, 'choice ではスキップ非表示');
    assert.strictEqual(await page.locator('.grammar-card .grammar-badge').textContent(), '正誤');
    assert.strictEqual(await page.locator('.grammar-underlined').count(), 2, '<u> が下線表示される');
    await page.locator('#choices-container .choice-btn').nth(1).click();
    assert.ok((await page.locator('.grammar-correct-ans').textContent()).includes('(B) How often → How many times'));

    // 正解したので初期状態は苦手未登録 → 「苦手に残す」で登録 → 再クリックで解除（weakDeleted 記録）→ 再々クリックで weakDeleted 消去
    const weakToggle = page.locator('#grammar-weak-toggle');
    assert.strictEqual(await weakToggle.isVisible(), true);
    assert.strictEqual(await page.evaluate(() => Boolean(state.grammarWeakData[90001])), false);
    await weakToggle.click();
    assert.strictEqual(await page.evaluate(() => Boolean(state.grammarWeakData[90001])), true);
    await weakToggle.click();
    assert.strictEqual(await page.evaluate(() => Boolean(state.grammarWeakData[90001])), false);
    assert.strictEqual(await page.evaluate(() => Boolean(state.weakDeleted['g:90001'])), true, '解除で weakDeleted に記録');
    await weakToggle.click();
    assert.strictEqual(await page.evaluate(() => Boolean(state.grammarWeakData[90001])), true);
    assert.strictEqual(await page.evaluate(() => Boolean(state.weakDeleted['g:90001'])), false, '再登録で weakDeleted から除去');

    await page.click('#next-btn');

    // 2. order（語句整序）: スキップが表示される。数字キーとタップで不要語を残して正解できる
    assert.strictEqual(await page.locator('#skip-btn').isVisible(), true, 'order ではスキップ表示');
    assert.strictEqual(await page.locator('.grammar-card .grammar-badge').textContent(), '語句整序');
    // 未使用バンク: [0:not, 1:early, 2:to, 3:be, 4:extra]
    // キー '2' (early) → 残り [not, to, be, extra] → キー '1' (not) → 残り [to, be, extra] → キー '1' (to) → 残り [be, extra] → キー '1' (be)
    await page.keyboard.press('2');
    await page.keyboard.press('1');
    await page.keyboard.press('1');
    await page.keyboard.press('1');
    await page.keyboard.press('Enter');
    assert.strictEqual(await page.locator('#grammar-exp-box').isVisible(), true, 'Enter で整序の答え合わせが完了');
    assert.strictEqual(await page.evaluate(() => state.grammarScore), 2);
    await page.click('#next-btn');

    // 3. input（記述）: 空欄 Enter は無視され、正しい入力で正解になる。ラベルを付けて表示も確認
    assert.strictEqual(await page.locator('#skip-btn').isVisible(), true, 'input ではスキップ表示');
    const input = page.locator('#grammar-type-input');
    await input.press('Enter');
    assert.strictEqual(await page.locator('#grammar-exp-box').isVisible(), false, '空欄 Enter では送信しない');
    await input.fill('One.');
    await input.press('Enter');
    assert.strictEqual(await page.locator('#grammar-exp-box').isVisible(), true, 'ピリオド・大文字付きでも正解');
    assert.strictEqual(await page.evaluate(() => state.grammarScore), 3);
    // ラベルを1つ付与
    await page.click('#label-btn');
    await page.click('#next-btn');

    // 4. 最終問題（90004）を「スキップ」: スコア・解答数・統計・苦手・既読が増えず完了画面へ遷移する
    const beforeSkip = await page.evaluate(() => ({
      score: state.grammarScore,
      answered: state.grammarAnsweredCount,
      stat: state.grammarStats['90004'] || null,
      weak: state.grammarWeakData[90004] || null,
      seen: state.grammarSeen.has(90004),
    }));
    await page.click('#skip-btn');
    assert.ok((await page.locator('#quiz-container').textContent()).includes('文法ドリル完了'));
    const afterSkip = await page.evaluate(() => ({
      score: state.grammarScore,
      answered: state.grammarAnsweredCount,
      stat: state.grammarStats['90004'] || null,
      weak: state.grammarWeakData[90004] || null,
      seen: state.grammarSeen.has(90004),
    }));
    assert.deepStrictEqual(afterSkip, beforeSkip, 'スキップでは一切の成績・苦手・既読記録を増やさない');

    // 「← 前へ」でスキップした 90004 を見直せる
    await page.click('#back-btn');
    assert.ok((await page.locator('.review-badge').textContent()).includes('スキップ'));
    assert.ok((await page.locator('.grammar-correct-ans').textContent()).includes('has been'));

    // 5. 苦手リスト（90001: fix付き）とラベル一覧（90003: input）で正解文字列が崩れない
    await page.evaluate(() => toggleWeakList());
    const weakText = await page.locator('#weak-list-content').textContent();
    assert.ok(weakText.includes('(B) How often → How many times'));
    await page.evaluate(() => closeSheet());

    const labelHtml = await page.evaluate(() => {
      const lbl = StudyCore.activeLabels(state.labels)[0];
      renderLabelContents(lbl.id);
      return document.getElementById('weak-list-content').textContent;
    });
    assert.ok(labelHtml.includes('正解: one'));

    assert.deepStrictEqual(errors, []);
    await context.close();
    console.log('PASS grammar-formats');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
