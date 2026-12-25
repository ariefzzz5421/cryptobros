import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const html = read('cases/index.html');
const js = read('assets/js/cases-page.js');
const css = read('assets/css/style.css');
const i18n = read('assets/js/i18n.js');

test('board is renamed Memecoin Cases', () => {
  assert.match(html, /id="studyBoardTitle">Memecoin Cases</);
  assert.match(html, /id="kpiCasesLabel">Memecoin Cases</);
  assert.match(js, /studyBoardTitle'\)\.textContent = t\('cases\.memecoinCase'\)/);
  assert.equal(i18n.match(/'cases\.memecoinCase': 'Memecoin Cases'/g)?.length, 4);
});

test('chain/era/status collapse into one filter icon popup', () => {
  assert.match(js, /class: 'study-filter-btn'/);
  assert.match(js, /'aria-haspopup': 'dialog'/);
  assert.match(js, /class: 'study-filter-sheet', role: 'dialog'/);
  assert.match(js, /study-filter-count/);
  assert.match(js, /study-filter-reset/);
  assert.match(js, /replaceChildren\(searchWrap, filterBtn\)/);
  assert.match(css, /\.study-filter-sheet\{position:fixed/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
});
