// Haiku の出力の機械検査。node validate-output.cjs <入力.json> <出力.json>
// 終了コード 0 = 問題なし、1 = エラーあり（エラーの出た id を表示する）
const fs = require('fs');
const { parse, strip, checkTree } = require('./check.cjs');

function validate(inputPath, outputPath, field = 'tagged') {
  const input = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
  let output;
  try { output = JSON.parse(fs.readFileSync(outputPath, 'utf8')); }
  catch (e) { return [`出力が JSON として読めない: ${e.message}`]; }
  const errors = [];
  if (!Array.isArray(output)) return ['出力が配列でない'];
  const byId = new Map(output.map(o => [o.id, o]));
  for (const q of input) {
    const o = byId.get(q.id);
    if (!o) { errors.push(`${q.id}: 出力がない`); continue; }
    const value = o[field];
    if (field !== 'tagged' && (value === null || value === undefined || value === '')) continue; // fixed が null のものは検査しない
    if (typeof value !== 'string') { errors.push(`${q.id}: ${field} が文字列でない`); continue; }
    let tree;
    try { tree = parse(value); } catch (e) { errors.push(`${q.id}: ${e.message}`); continue; }
    if (strip(value) !== q.sentence) {
      errors.push(`${q.id}: タグを外した文が入力と違う\n    入力: ${q.sentence}\n    出力: ${strip(value)}`);
      continue;
    }
    checkTree(tree, String(q.id), errors);
  }
  if (output.length !== input.length) errors.push(`件数が違う: 入力 ${input.length} / 出力 ${output.length}`);
  return errors;
}

if (require.main === module) {
  const [, , a, b, f] = process.argv;
  const errors = validate(a, b, f || 'tagged');
  if (errors.length) { console.log(`NG ${errors.length} 件`); errors.forEach(e => console.log(' - ' + e)); process.exit(1); }
  console.log('OK');
}
module.exports = { validate };
