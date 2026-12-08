// オフラインでも開けるようにするサービスワーカー。
// キャッシュにあればそれを返す（電波が弱くても即起動する）。版（CACHE）のキャッシュは、入れたあとは書き換えない。
// CACHE は公開のとき tools/collect_site.py が公開ファイルの中身のハッシュに書き換える（ここの値は開発用の仮）。
// 新しい版は install で全件そろえてから待機し、開いているページがすべて閉じてから切り替わる（ページの途中で版が混ざらないため）。
// 開発サーバ（localhost）では、キャッシュを使わず常にネットワークから取る。
// ファイルを足したら ASSETS にも追加する。
const CACHE = 'toeic-drill-dev';
const ASSETS = [
  './',
  'index.html',
  'home.css',
  'home.js',
  'css/app.css',
  'css/notation.css',
  'css/reader.css',
  'css/theme-ios.css',
  'css/shell.css',
  'js/util.js',
  'js/tester-log.js',
  'js/theme-audio.js',
  'js/review-interval.js',
  'js/word-stats.js',
  'js/labels.js',
  'js/labels-ui.js',
  'js/grammar-highlights.js',
  'js/grammar-notation.js',
  'js/grammar-emphasis.js',
  'js/explain-reader.js',
  'js/grammar-order-ui.js',
  'js/grammar-drill.js',
  'js/grammar-filter-ui.js',
  'js/filter-sheet.js',
  'js/vocab-filter.js',
  'js/review-prev.js',
  'js/vocab-drill.js',
  'js/filter-nudge.js',
  'js/settings.js',
  'js/today-drill.js',
  'js/rules-guide.js',
  'js/weak-list.js',
  'js/weak-print.js',
  'js/backup-core.js',
  'js/gdrive.js',
  'js/backup-io.js',
  'js/backup-ui.js',
  'js/keyboard.js',
  'js/boot.js',
  'js/pomodoro.js',
  'js/shell-chrome.js',
  'js/wide-layout.js',
  'src/filter-count.js',
  'src/activity.js',
  'src/review.js',
  'src/pace.js',
  'src/wordbook.js',
  'src/pomodoro.js',
  'src/labels.js',
  'src/sheet-size.js',
  'src/speech.js',
  'src/grammar-question.js',
  'src/grammar-filter.js',
  'src/grammar-highlights.js',
  'src/notation.js',
  'src/today-review.js',
  'src/reader-prefs.js',
  'src/emphasis.js',
  'src/tester-report.js',
  'assets/pomeranian/encourage.svg',
  'assets/pomeranian/reflect.svg',
  'assets/pomeranian/neutral.svg',
  'assets/pomeranian/streak.svg',
  'assets/pomeranian/celebrate.svg',
  'assets/pomeranian/course-kin.svg',
  'assets/pomeranian/course-sekaiichi.svg',
  'assets/pomeranian/course-polaris.svg',
  'assets/pomeranian/course-toplevel.svg',
  'assets/pomeranian/goal-target.svg',
  'assets/pomeranian/goal-0-relaxed.svg',
  'assets/pomeranian/goal-5-casual.svg',
  'assets/pomeranian/goal-20-active.svg',
  'assets/pomeranian/goal-30-intense.svg',
  'assets/pomeranian/goal-calendar.svg',
  'assets/pomeranian/app-icon.svg',
  'assets/pomeranian/vocab-teppan.svg',
  'assets/pomeranian/vocab-daily.svg',
  'assets/pomeranian/vocab-flashcards.svg',
  'assets/pomeranian/vocab-type.svg',
  'assets/pomeranian/praise-clap.svg',
  'assets/pomeranian/praise-heart.svg',
  'assets/pomeranian/praise-highfive.svg',
  'assets/pomeranian/praise-star-eyes.svg',
  'assets/pomeranian/praise-trophy.svg',
  'assets/pomeranian/praise-dance.svg',
  'assets/pomeranian/praise-party.svg',
  'assets/pomeranian/praise-medal.svg',
  'assets/pomeranian/praise-flower.svg',
  'assets/pomeranian/sad-tears.svg',
  'assets/pomeranian/sad-cry.svg',
  'assets/pomeranian/sad-sweat.svg',
  'assets/pomeranian/sad-rain.svg',
  'assets/pomeranian/sad-bandage.svg',
  'assets/pomeranian/sad-dizzy.svg',
  'assets/pomeranian/sad-shock.svg',
  'assets/pomeranian/sad-ghost.svg',
  'assets/pomeranian/cheer-pompoms.svg',
  'assets/pomeranian/status-sleep.svg',
  'assets/pomeranian/status-search.svg',
  'assets/pomeranian/status-listening.svg',
  'assets/pomeranian/status-timer.svg',
  'assets/pomeranian/status-idea.svg',
  'assets/pomeranian/status-night.svg',
  'assets/pomeranian/speed-bolt.svg',
  'assets/pomeranian/pomo-tomato.svg',
  'assets/pomeranian/cloud-sync.svg',
  'assets/pomeranian/master-cape.svg',
  'assets/pomeranian/still/app-icon.svg',
  'assets/pomeranian/still/celebrate.svg',
  'assets/pomeranian/still/cheer-pompoms.svg',
  'assets/pomeranian/still/cloud-sync.svg',
  'assets/pomeranian/still/course-kin.svg',
  'assets/pomeranian/still/course-polaris.svg',
  'assets/pomeranian/still/course-sekaiichi.svg',
  'assets/pomeranian/still/course-toplevel.svg',
  'assets/pomeranian/still/encourage.svg',
  'assets/pomeranian/still/goal-0-relaxed.svg',
  'assets/pomeranian/still/goal-20-active.svg',
  'assets/pomeranian/still/goal-30-intense.svg',
  'assets/pomeranian/still/goal-5-casual.svg',
  'assets/pomeranian/still/goal-calendar.svg',
  'assets/pomeranian/still/goal-target.svg',
  'assets/pomeranian/still/master-cape.svg',
  'assets/pomeranian/still/neutral.svg',
  'assets/pomeranian/still/pomo-tomato.svg',
  'assets/pomeranian/still/praise-clap.svg',
  'assets/pomeranian/still/praise-dance.svg',
  'assets/pomeranian/still/praise-flower.svg',
  'assets/pomeranian/still/praise-heart.svg',
  'assets/pomeranian/still/praise-highfive.svg',
  'assets/pomeranian/still/praise-medal.svg',
  'assets/pomeranian/still/praise-party.svg',
  'assets/pomeranian/still/praise-star-eyes.svg',
  'assets/pomeranian/still/praise-trophy.svg',
  'assets/pomeranian/still/reflect.svg',
  'assets/pomeranian/still/sad-bandage.svg',
  'assets/pomeranian/still/sad-cry.svg',
  'assets/pomeranian/still/sad-dizzy.svg',
  'assets/pomeranian/still/sad-ghost.svg',
  'assets/pomeranian/still/sad-rain.svg',
  'assets/pomeranian/still/sad-shock.svg',
  'assets/pomeranian/still/sad-sweat.svg',
  'assets/pomeranian/still/sad-tears.svg',
  'assets/pomeranian/still/speed-bolt.svg',
  'assets/pomeranian/still/status-idea.svg',
  'assets/pomeranian/still/status-listening.svg',
  'assets/pomeranian/still/status-night.svg',
  'assets/pomeranian/still/status-search.svg',
  'assets/pomeranian/still/status-sleep.svg',
  'assets/pomeranian/still/status-timer.svg',
  'assets/pomeranian/still/streak.svg',
  'assets/pomeranian/still/vocab-daily.svg',
  'assets/pomeranian/still/vocab-flashcards.svg',
  'assets/pomeranian/still/vocab-teppan.svg',
  'assets/pomeranian/still/vocab-type.svg',
  'icons/pomeranian-192.png',
  'icons/pomeranian-512.png',
  'icons/pomeranian-maskable-512.png',
  'icons/pomeranian-apple-touch.png',
  'data/words.js',
  'data/tips.js',
  'data/grammar.js',
  'data/grammar_concepts.js',
  'data/grammar_notation.js',
  'data/grammar_emphasis.js',
  // 文法グラフとレーダー（起動時には読まず、開いたときに home.js の loadGraphAssets / loadRadarAssets が差し込む）
  'data/grammar_graph.js',
  'src/mastery.js',
  'src/graph-filter.js',
  'src/graph-geometry.js',
  'src/graph-detail.js',
  'src/graph-near.js',
  'src/graph-report.js',
  'js/graph-sheet.js',
  'js/graph-view.js',
  'js/radar-view.js',
  'css/graph.css',
  'vendor/d3-dispatch.min.js',
  'vendor/d3-quadtree.min.js',
  'vendor/d3-timer.min.js',
  'vendor/d3-force.min.js',
  'src/graph-force.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];

// 新しい版は、ここで全件をそろえてから待機する（skipWaiting は呼ばない）。
// 開いているページが古い版を使っているうちは切り替えず、ページがすべて閉じてから activate する。
// cache: 'reload' で HTTP キャッシュを通さずに取る。通すと、公開先（max-age=600）に残った前の版の写しが、
// 新しい版の名前のキャッシュに入り、次のデプロイまで固定される（版は書き換えない設計のため）。
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' }))))
  );
});

// 自分の版以外のキャッシュは消す。引退した試用版（next/、2026-11-23 削除）の toeic-next-* も消える（中身はファイルの写しだけで、学習記録は localStorage にある）
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 開発サーバ（.claude/launch.json の localhost）はキャッシュを使わない（ここを通すと、編集した中身がそのまま見える）。
// 127.0.0.1 は対象外（自動テストがこのホストで SW を試すため）
const DEV_HOST = 'localhost';

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (self.location.hostname === DEV_HOST) return;
  event.respondWith(respond(req));
});

// 版のキャッシュにあればそれを返す。書き足しはしない（版の中身は、入れたときのまま）。無ければネットワーク。
async function respond(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req, { ignoreSearch: true });
  if (cached) return cached;
  try {
    return await fetch(req);
  } catch (error) {
    if (req.mode === 'navigate') return (await cache.match('./')) || Response.error();
    return Response.error();
  }
}
