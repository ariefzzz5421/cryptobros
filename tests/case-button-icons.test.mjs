import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(p)=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
test('Memecoin Cases buttons carry cool icons',()=>{
  const js=read('assets/js/cases-page.js');
  for(const name of ['search','sliders','reset','check','chevron','sort']) assert.match(js,new RegExp(`caseIcon\\('${name}'`));
  for(const name of ['chain','calendar','pulse']) assert.match(js,new RegExp(`'${name}', '(blue|amber|emerald)'`));
  assert.match(read('cases/index.html'),/data-peak-scale="linear"[^>]*><svg class="case-btn-icon"/);
  assert.match(read('assets/css/style.css'),/\.study-filter-btn\{background:linear-gradient\(135deg,#2563eb,#7c3aed\)/);
});
