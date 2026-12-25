import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const css=fs.readFileSync('assets/css/brand-motion.css','utf8');
const js=fs.readFileSync('assets/js/brand-motion.js','utf8');
const build=fs.readFileSync('scripts/build.cjs','utf8');
test('matrix variants + wrappers',()=>{for(const v of ['page','chart','inline','micro'])assert.match(css,new RegExp('cb-logo-matrix--'+v));assert.match(js,/metricMatrixSlot/);assert.match(js,/chartLoadingFrame/);assert.match(js,/installGlobalFetchProgress/);assert.match(js,/inlineErrorState/);});
test('no generic spinner in generators',()=>{for(const f of fs.readdirSync('scripts').filter(x=>x.startsWith('generate-'))){assert.doesNotMatch(fs.readFileSync('scripts/'+f,'utf8'),/class="spinner"/,f);}assert.match(build,/Global Unified Matrix/);});
