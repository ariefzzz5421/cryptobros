(() => {
  const byId = id => document.getElementById(id);
  const cards = [...byId('grid').querySelectorAll('.card')];
  const folders = [...document.querySelectorAll('[data-folder]')];
  const tabs = [...byId('tabs').querySelectorAll('.tab')];
  const titles = {projects:'Projects', all:'All', early:'Early Radar', nft:'NFT', archive:'Archive',
    watch:'Watchlist', farm:'Farm plan', claim:'Claim only', red:'Skipped / Red Zone'};
  const defaults = {cap:'all',status:'all',verdict:'all',tier:'all',sort:'deadline',year:'all',month:'all'};
  const capital = ['free','gas_only','under_100','100_499','500_999','1000_plus','compute','unknown'];
  const plans = new Set(JSON.parse(byId('upcoming-data').textContent)
    .filter(row => row.farmPlan?.routes?.length && row.farmPlan.earningStatus === 'open')
    .map(row => row.slug));
  let cat = '';

  function folder(c) {
    if (c.dataset.ended || c.dataset.status === 'expired') return 'archive';
    return ['early','nft'].includes(c.dataset.cat) ? c.dataset.cat : 'projects';
  }
  function counts() {
    for (const button of folders) {
      const items = cards.filter(c => folder(c) === button.dataset.folder);
      button.querySelector('.fcount').textContent = items.length;
      const peek = button.querySelector('.peek');
      peek.replaceChildren();
      for (const c of items.slice(0,4)) {
        const img = c.querySelector('img.logo');
        if (img) peek.append(img.cloneNode());
      }
    }
  }
  function matches(c) {
    const d = c.dataset, group = folder(c);
    if (cat === 'archive' ? group !== 'archive' : group === 'archive') return false;
    if (cat === 'farm' ? (!plans.has(d.slug) || d.status === 'unconfirmed') : cat !== 'all' && cat !== group && cat !== d.cat) return false;
    const st = byId('status').value;
    const status = group === 'archive' ? 'expired' : d.status;
    if (st === 'active' ? !['ongoing','active','ending_soon'].includes(status)
      : st !== 'all' && (st === 'ending' ? 'ending_soon' : st) !== status) return false;
    const [year='none',month='none'] = d.deadline ? d.deadline.split('-') : [];
    const values = {year,month,cap:d.cap,tier:d.tier,verdict:d.verdict};
    return Object.entries(values).every(([k,v]) => byId(k).value === 'all' || byId(k).value === v)
      && d.name.includes(byId('q').value.trim().toLowerCase());
  }
  function compare(a,b) {
    const x=a.dataset, y=b.dataset;
    const score = y.score - x.score;
    const deadline = (x.end || '9999').localeCompare(y.end || '9999');
    const confidence = ['high','medium','low'];
    const tie = confidence.indexOf(x.confidence) - confidence.indexOf(y.confidence);
    if (byId('sort').value === 'capital') return capital.indexOf(x.cap) - capital.indexOf(y.cap) || score || tie || deadline;
    return byId('sort').value === 'conviction' ? score || tie || deadline : deadline || score || tie;
  }
  function chips() {
    const box = byId('activeChips');
    box.replaceChildren();
    for (const [key, initial] of Object.entries(defaults)) {
      const input = byId(key);
      if (input.value === initial) continue;
      const button = document.createElement('button');
      button.className = 'achip';
      button.textContent = input.selectedOptions[0].text + ' ×';
      button.onclick = () => { input.value = initial; render(); };
      box.append(button);
    }
    byId('filterCount').hidden = box.hidden = !box.childElementCount;
    byId('filterCount').textContent = box.childElementCount;
  }
  function render(write = true) {
    document.body.classList.toggle('folder-mode', !cat);
    document.body.classList.toggle('folder-open', !!cat);
    document.body.dataset.cat = cat;
    byId('folderBack').hidden = !cat;
    byId('folderTitle').textContent = titles[cat] || '';
    tabs.forEach(t => t.setAttribute('aria-pressed', t.dataset.cat === (cat === 'projects' ? 'all' : cat)));
    byId('redzone').hidden = cat !== 'red';
    byId('redzone').querySelector('h2').hidden = true;
    const visible = cards.filter(c => {
      c.hidden = !cat || !matches(c);
      return !c.hidden;
    }).sort(compare);
    byId('grid').append(...visible);
    byId('empty').hidden = !!visible.length || cat === 'red' || !cat;
    byId('empty').textContent = cat === 'nft' && !cards.some(c => folder(c) === 'nft')
      ? 'No verified upcoming mints in this review.' : 'No projects match these filters.';
    chips();
    if (write) {
      const params = new URLSearchParams();
      if (cat) params.set('cat',cat);
      for (const [k,initial] of Object.entries({...defaults,q:''})) {
        if (byId(k).value !== initial) params.set(k,byId(k).value);
      }
      history.replaceState(null,'',location.pathname + (params.size ? '?' + params : ''));
    }
  }
  function load(params) {
    const selected = params.get('cat');
    cat = selected === 'radar' ? 'red' : Object.hasOwn(titles,selected) ? selected : '';
    for (const [key,value] of Object.entries(defaults)) {
      const el = byId(key);
      el.value = [...el.options].some(o => o.value === params.get(key)) ? params.get(key) : value;
    }
    byId('q').value = params.get('q') || '';
    render(false);
  }
  for (const button of folders) button.onclick = () => {
    load(new URLSearchParams({cat:button.dataset.folder}));
    render();
    window.scrollTo(0,0);
  };
  byId('folderBack').onclick = () => { load(new URLSearchParams()); render(); window.scrollTo(0,0); };
  for (const tab of tabs) tab.onclick = () => {
    cat = tab.dataset.cat;
    if (byId('status').value === 'expired') byId('status').value = 'all';
    render();
  };
  for (const id of [...Object.keys(defaults),'q']) byId(id).addEventListener('input', () => {
    if (id === 'status') {
      if (byId('status').value === 'expired') cat = 'archive';
      else if (cat === 'archive' && byId('status').value !== 'all') cat = 'all';
    }
    render();
  });
  byId('sheetDone').onclick = () => {
    document.body.classList.remove('filters-open');
    byId('moreFilters').setAttribute('aria-expanded','false');
  };
  document.addEventListener('upcoming:refresh', () => { counts(); render(false); });
  counts();
  load(new URLSearchParams(location.search));
})();
