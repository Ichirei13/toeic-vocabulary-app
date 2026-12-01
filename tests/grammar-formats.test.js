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
          q: 'Check <a tall boy>: “Ken, I ①<u>know that</u> you like films. ②<u>How often</u> did you see it?”',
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
    assert.strictEqual(
      await page.evaluate(() => getComputedStyle(document.querySelector('.grammar-question')).whiteSpace),
      'pre-line',
      '演習問題文で改行が維持される'
    );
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

    // 3. input（記述）: 空欄 Enter は無視され、1回目 Enter で正解判定 → L キーでラベル付与 → 2回目 Enter で次へ進める
    assert.strictEqual(await page.locator('#skip-btn').isVisible(), true, 'input ではスキップ表示');
    // 未回答状態で「← 前へ」で直前の整序問題(90002)へ戻り、Enter キーで見直しから次へ戻れることも検証
    await page.click('#back-btn');
    assert.ok((await page.locator('.review-badge').textContent()).includes('正解'));
    await page.keyboard.press('Enter');
    assert.strictEqual(await page.locator('#grammar-type-input').isVisible(), true, '整序見直し中の Enter で元の未回答問題へ戻れる');

    const input = page.locator('#grammar-type-input');
    await input.focus();
    await input.press('Enter');
    assert.strictEqual(await page.locator('#grammar-exp-box').isVisible(), false, '空欄 Enter では送信しない');
    await input.fill('One.');
    await input.press('Enter');
    assert.strictEqual(await page.locator('#grammar-exp-box').isVisible(), true, 'ピリオド・大文字付きでも正解');
    assert.strictEqual(await page.evaluate(() => state.grammarScore), 3);
    // 回答直後にそのままキーボード L でラベルを付け、2回目の Enter で次の問題へ進める
    await page.keyboard.press('l');
    await page.keyboard.press('Enter');
    assert.ok((await page.locator('.grammar-question').textContent()).includes('最終問題スキップ検証'), '2回目の Enter で次の問題へ進む');

    // 4. 最終問題（90004）を「スキップ」: スコア・解答数・統計・苦手・既読が増えず完了画面へ遷移し、経過時間タイマーも停止している
    const beforeSkip = await page.evaluate(() => ({
      score: state.grammarScore,
      answered: state.grammarAnsweredCount,
      stat: state.grammarStats['90004'] || null,
      weak: state.grammarWeakData[90004] || null,
      seen: state.grammarSeen.has(90004),
    }));
    await page.click('#skip-btn');
    assert.ok((await page.locator('#quiz-container').textContent()).includes('文法ドリル完了'));
    await page.waitForTimeout(220);
    const liveActive = await page.evaluate(() => Boolean(document.getElementById('footer-pace')?.classList.contains('live')));
    assert.strictEqual(liveActive, false, '最終問題スキップ後の完了画面で経過タイマーが動き続けない');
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

    // 5. 苦手リスト（90001: <a tall boy> + <u> + fix付き）とラベル一覧（90001 & 90003）で山括弧エスケープと正解表示が正しい
    await page.evaluate(() => {
      const lbl = StudyCore.activeLabels(state.labels)[0];
      state.labels = StudyCore.setLabel(state.labels, lbl.id, 'g:90001', true, Date.now());
      toggleWeakList();
    });
    const weakCheck = await page.evaluate(() => {
      const box = document.getElementById('weak-list-content');
      const weakQ = box.querySelector('.grammar-weak-q');
      return {
        text: box.textContent,
        anchors: box.querySelectorAll('a').length,
        underlined: box.querySelectorAll('.grammar-underlined').length,
        weakQWhiteSpace: weakQ ? getComputedStyle(weakQ).whiteSpace : null,
      };
    });
    assert.ok(weakCheck.text.includes('<a tall boy>'), '苦手リストで <a tall boy> が消えずに表示される');
    assert.strictEqual(weakCheck.anchors, 0, '苦手リストで生 <a> タグにならない');
    assert.strictEqual(weakCheck.underlined, 2, '苦手リストでも <u> が下線クラスになる');
    assert.strictEqual(weakCheck.weakQWhiteSpace, 'pre-line', '苦手リストの問題文で改行が維持される');
    assert.ok(weakCheck.text.includes('(B) How often → How many times'));
    await page.evaluate(() => closeSheet());

    const labelCheck = await page.evaluate(() => {
      const lbl = StudyCore.activeLabels(state.labels)[0];
      renderLabelContents(lbl.id);
      const box = document.getElementById('weak-list-content');
      const labelQ = box.querySelector('.label-item-q');
      return {
        text: box.textContent,
        anchors: box.querySelectorAll('a').length,
        underlined: box.querySelectorAll('.grammar-underlined').length,
        labelQWhiteSpace: labelQ ? getComputedStyle(labelQ).whiteSpace : null,
      };
    });
    assert.ok(labelCheck.text.includes('<a tall boy>'), 'ラベル一覧でも <a tall boy> が表示される');
    assert.strictEqual(labelCheck.anchors, 0, 'ラベル一覧で生 <a> タグにならない');
    assert.strictEqual(labelCheck.underlined, 2, 'ラベル一覧でも <u> が下線クラスになる');
    assert.strictEqual(labelCheck.labelQWhiteSpace, 'pre-line', 'ラベル一覧の問題文で改行が維持される');
    assert.ok(labelCheck.text.includes('正解: one'));
    await page.evaluate(() => closeSheet());

    // 6. 375×667（iPhone SE 相当）で4ボタン同時表示時にアクションバーが折り返し崩壊せず、長文整序の「答え合わせ」にも到達できる
    await page.setViewportSize({ width: 375, height: 667 });
    await page.evaluate(() => {
      const longOrder = {
        id: 90005, b: 'polaris2', ch: 1, ch_title: '時制', th_title: '長文整序',
        type: 'order',
        q: '日本語の意味になるように、[ ]内の語句を並べ替えなさい。\nマーケティング部門には情報が少なすぎて、その新製品を販売すべきかどうかを決定できなかった。\nThe marketing department ------- whether to launch the product.',
        tokens: ['had', 'too', 'little', 'information', 'to', 'decide', 'on', 'the', 'plan', 'extra'],
        ans: ['had', 'too', 'little', 'information', 'to', 'decide', 'on', 'the', 'plan'],
        exp: 'too ~ to ... 構文。', v: [],
      };
      RAW_GRAMMAR.push(longOrder);
      GRAMMAR_BY_ID.set(longOrder.id, longOrder);
      const lbl = StudyCore.activeLabels(state.labels)[0];
      state.labels = StudyCore.setLabel(state.labels, lbl.id, 'g:90005', true, Date.now());
      startGrammarCustomDrill([90001, 90005], '狭小画面テスト', 'near');
    });
    await page.locator('#choices-container .choice-btn').nth(1).click();
    await page.click('#next-btn');

    const seCheck = await page.evaluate(() => {
      const dk = document.getElementById('dont-know-btn');
      const sk = document.getElementById('skip-btn');
      const bar = document.querySelector('.action-bar').getBoundingClientRect();
      const dkRect = dk.getBoundingClientRect();
      const mainRect = document.querySelector('.main-area').getBoundingClientRect();
      const choices = document.getElementById('choices-container');
      choices.scrollTop = choices.scrollHeight;
      const choicesRect = choices.getBoundingClientRect();
      const subRect = document.querySelector('.order-submit-btn').getBoundingClientRect();
      return {
        dkWrap: dk.scrollHeight - dk.clientHeight,
        skWrap: sk.scrollHeight - sk.clientHeight,
        dkInsideBar: dkRect.right <= bar.right + 1 && dkRect.bottom <= bar.bottom + 2,
        submitReachable: subRect.bottom <= choicesRect.bottom + 2 && choicesRect.bottom <= mainRect.bottom + 2,
      };
    });
    assert.ok(seCheck.dkWrap <= 2, `375px 幅で「わからない」が複数行に潰れない (diff=${seCheck.dkWrap})`);
    assert.ok(seCheck.skWrap <= 2, `375px 幅で「スキップ」が複数行に潰れない (diff=${seCheck.skWrap})`);
    assert.strictEqual(seCheck.dkInsideBar, true, 'アクションバー内に全ボタンが収まる');
    assert.strictEqual(seCheck.submitReachable, true, '375×667 でも整序の答え合わせボタンまで到達できる');

    // 7. 6択問題（ID 2011 相当）でラベル F が表示され、'6' / 'f' / 全角 '６' キーで 6 番目を選択できる
    await page.evaluate(() => {
      const sixChoice = {
        id: 90006, b: 'polaris2', ch: 1, ch_title: '時制', th_title: '6択',
        q: '6択キーテスト: Choose the best option.',
        c: ['opt1', 'opt2', 'opt3', 'opt4', 'opt5', 'opt6'],
        a: 5,
        exp: '6番目が正解。', v: [],
      };
      RAW_GRAMMAR.push(sixChoice);
      GRAMMAR_BY_ID.set(sixChoice.id, sixChoice);
      startGrammarCustomDrill([90006, 90006, 90006], '6択テスト', 'near');
    });
    const labels6 = await page.locator('#choices-container .choice-btn .choice-label').allTextContents();
    assert.deepStrictEqual(labels6, ['A', 'B', 'C', 'D', 'E', 'F']);
    await page.keyboard.press('f');
    assert.strictEqual(await page.evaluate(() => state.grammarScore), 1, 'F キーで6番目を選択できる');
    await page.click('#next-btn');
    await page.keyboard.press('6');
    assert.strictEqual(await page.evaluate(() => state.grammarScore), 2, '6 キーで6番目を選択できる');
    await page.click('#next-btn');
    await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: '６', bubbles: true })));
    assert.strictEqual(await page.evaluate(() => state.grammarScore), 3, '全角 ６ キーで6番目を選択できる');

    // 8. 解説文・テーマ名の <think of -ing> や <I wish ...> が HTML タグとして消えずそのまま表示される
    await page.evaluate(() => {
      const angleQ = {
        id: 90007, b: 'toplevel', ch: 4, ch_title: '仮定法',
        th_title: '<If S 過去形, S would 原形> の基本',
        q: 'If I ------- a bird, I would fly to you.',
        c: ['am', 'were', 'had been', 'will be'],
        a: 1,
        exp: '構文 <think of -ing> と <I wish S would 原形> の違いに注意。',
        v: [{ word: '<be>', meaning: '〜である' }],
      };
      RAW_GRAMMAR.push(angleQ);
      GRAMMAR_BY_ID.set(angleQ.id, angleQ);
      const lbl = StudyCore.activeLabels(state.labels)[0];
      state.labels = StudyCore.setLabel(state.labels, lbl.id, 'g:90007', true, Date.now());
      startGrammarCustomDrill([90007], '山括弧エスケープテスト', 'near');
    });
    await page.keyboard.press('2');
    const expRendered = await page.locator('#grammar-exp-box .grammar-exp-text').textContent();
    const themeRendered = await page.locator('#grammar-exp-box .grammar-theme-revealed').textContent();
    const vocabEm = await page.evaluate(() => {
      const el = document.querySelector('#grammar-exp-box .grammar-vocab-title');
      return getComputedStyle(el).fontStyle;
    });
    assert.ok(expRendered.includes('<think of -ing>'), '<think of -ing> が消えずに表示される');
    assert.ok(expRendered.includes('<I wish S would 原形>'), '<I wish ...> が <i> タグにならずに表示される');
    assert.ok(themeRendered.includes('<If S 過去形, S would 原形>'), 'th_title の <If S ...> が消えずに表示される');
    assert.strictEqual(vocabEm, 'normal', '<I wish ...> で後続要素が斜体化しない');

    await page.evaluate(() => {
      const lbl = StudyCore.activeLabels(state.labels)[0];
      labelListView.labelId = lbl.id;
      labelListView.tab = 'grammar';
      openSheet('ラベル', renderLabelList);
    });
    const labelExpText = await page.evaluate(() => {
      const texts = [...document.querySelectorAll('#weak-list-content .grammar-exp-text')].map(e => e.textContent);
      return texts.join('\n');
    });
    assert.ok(labelExpText.includes('<think of -ing>'), 'ラベル一覧の解説でも <think of -ing> が消えずに表示される');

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
