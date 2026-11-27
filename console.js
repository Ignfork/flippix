/* =========================================================
   FLIPPIX — Console
   ========================================================= */
mountChrome('console');
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const netOptions = (ids) => (ids ? ids.map(i=>NET[i]) : NETWORKS).map(n => `<option value="${n.id}">${n.name}</option>`).join('');
const ago = (t) => { const s = Math.max(1, Math.round(Date.now()/1000 - t)); return s < 60 ? s+'s ago' : s < 3600 ? Math.round(s/60)+'m ago' : s < 86400 ? Math.round(s/3600)+'h ago' : Math.round(s/86400)+'d ago'; };

/* ---------- Router ---------- */
const PANES = ['overview','endpoints','playground','latency','validators','rewards','planner','pump'];
const inited = {};
function route(){
  const [name, q] = (location.hash.slice(1) || 'overview').split('?');
  const p = PANES.includes(name) ? name : 'overview';
  const params = new URLSearchParams(q||'');
  $$('.pane').forEach(el => el.classList.toggle('on', el.id === 'p-'+p));
  $$('#side a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#'+p));
  document.title = ($(`#side a[href="#${p}"]`).childNodes[1].textContent.trim()) + ' | Flippix Console';
  if (!inited[p]) { inited[p] = true; INIT[p] && INIT[p](params); }
  else if (UPDATE[p]) UPDATE[p](params);
  scrollTo({ top:0, behavior:'instant' });
}
addEventListener('hashchange', route);

/* ---------- Endpoint store ---------- */
const eps = { all(){ return store.get('eps', []); }, save(v){ store.set('eps', v); },
  bump(id, ms){ const a = this.all(); const e = a.find(x=>x.id===id); if (e){ e.reqs=(e.reqs||0)+1; e.last=ms; this.save(a);} } };
const totalReqs = () => eps.all().reduce((s,e)=>s+(e.reqs||0),0) + store.get('pgCount',0);

/* =============== OVERVIEW =============== */
const ovRollers = {}, gas = {};
const INIT = {}, UPDATE = {};
INIT.overview = () => {
  $('#ovRows').innerHTML = NETWORKS.map(n => `<tr>
    <td><a href="networks.html#${n.id}" class="nmc" style="text-decoration:none">${pixelBadge(n,24)}${n.name}</a></td>
    <td><span class="dot" id="os-${n.id}" style="background:#ccc;box-shadow:none"></span> <span id="ost-${n.id}" style="font-size:14px">Checking</span></td>
    <td class="r"><span id="ob-${n.id}">–</span></td>
    <td class="r mono" style="font-size:13px" id="og-${n.id}">–</td>
    <td class="r mono" style="font-size:13px" id="om-${n.id}">–</td>
    <td><div class="spark" id="osp-${n.id}"></div></td></tr>`).join('');
  NETWORKS.forEach(n => ovRollers[n.id] = new Roller($('#ob-'+n.id)));
  UPDATE.overview();
  const loadGas = () => NETWORKS.forEach((n,i) => setTimeout(async () => {
    if (n.type==='svm'){ $('#og-'+n.id).textContent = '5,000 lamports'; return; }
    try { const r = await rpc(n,'eth_gasPrice',[]); $('#og-'+n.id).textContent = gwei(r.result); } catch { }
  }, i*150));
  loadGas(); setInterval(()=>{ if(!document.hidden) loadGas(); }, 45000);
};
UPDATE.overview = () => { $('#ovEps').textContent = eps.all().length; $('#ovReqs').textContent = fmt(totalReqs()); };

function sparkHTML(hist){
  if (!hist) return '';
  const max = Math.max(...hist.filter(h=>h.ok).map(h=>h.ms), 300);
  return hist.slice(-20).map(h => `<i class="${!h.ok?'bad':h.ms>1500?'slow':''}" style="height:${h.ok?Math.max(12, h.ms/max*100):100}%" title="${h.ok? h.ms+' ms' : 'No answer'}"></i>`).join('');
}
Heads.on((n, s) => {
  const online = NETWORKS.filter(x => Heads.state[x.id] && Heads.state[x.id].ok).length;
  const checked = Object.keys(Heads.state).length;
  $('#sideOnline').textContent = `${online} of ${NETWORKS.length} online`;
  $('#sideDot').className = 'dot' + (online === NETWORKS.length ? '' : online ? ' slow' : (checked ? ' bad' : ''));
  if (!inited.overview) return;
  $('#ovOnline').textContent = `${online} / ${NETWORKS.length}`;
  const fastest = NETWORKS.map(x=>[x, Heads.state[x.id]]).filter(([,v])=>v&&v.ok).sort((a,b)=>a[1].ms-b[1].ms)[0];
  if (fastest){ $('#ovFast').textContent = fastest[1].ms+' ms'; $('#ovFastNet').textContent = fastest[0].name; }
  const d = $('#os-'+n.id); d.className = 'dot' + (s.ok ? (s.ms>1500?' slow':'') : ' bad'); d.style.cssText='';
  $('#ost-'+n.id).textContent = s.ok ? (s.ms>1500 ? 'Slow' : 'Online') : 'No answer';
  if (s.ok){ ovRollers[n.id].set(s.height); $('#om-'+n.id).textContent = s.ms+' ms'; }
  $('#osp-'+n.id).innerHTML = sparkHTML(s.hist);
});

/* =============== ENDPOINTS =============== */
INIT.endpoints = () => {
  $('#epNet').innerHTML = netOptions();
  $('#epForm').addEventListener('submit', e => {
    e.preventDefault();
    const n = NET[$('#epNet').value];
    const key = [...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(16).padStart(2,'0')).join('');
    const list = eps.all();
    list.unshift({ id: key.slice(0,8), key, net: n.id, name: $('#epName').value.trim() || `${n.name} endpoint`, created: Date.now(), reqs: 0 });
    eps.save(list); $('#epName').value = ''; drawEps(); toast('Endpoint created');
  });
  drawEps();
};
UPDATE.endpoints = drawEps;
function drawEps(){
  const list = eps.all(), host = $('#epList');
  if (!list.length){ host.innerHTML = `<div class="empty"><b>No endpoints yet</b>Pick a network above and press create. You will get a link you can paste into your app right away.</div>`; return; }
  host.innerHTML = list.map(e => { const n = NET[e.net]; return `
    <div class="ep" data-id="${e.id}">
      <div class="badge">${keyBadge(e.key, 48)}</div>
      <div class="meta">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b>${esc(e.name)}</b><span class="chip chip-soft">${pixelBadge(n,14)}${n.name}</span></div>
        <code>${n.url}</code>
        <small>Created ${new Date(e.created).toLocaleDateString()} · ${fmt(e.reqs||0)} requests${e.last?` · last reply ${e.last} ms`:''}</small>
      </div>
      <div class="acts">
        <button class="btn btn-sm btn-green" data-a="test">Test</button>
        <button class="btn btn-sm" data-a="copy">Copy link</button>
        <a class="btn btn-sm" href="#playground?net=${n.id}">Playground</a>
        <button class="btn btn-sm" data-a="del" aria-label="Delete endpoint">✕</button>
      </div>
    </div>`; }).join('');
}
$('#epList').addEventListener('click', async ev => {
  const b = ev.target.closest('button[data-a]'); if (!b) return;
  const id = b.closest('.ep').dataset.id; const e = eps.all().find(x=>x.id===id); if (!e) return; const n = NET[e.net];
  if (b.dataset.a === 'copy') copy(n.url, 'Link copied');
  if (b.dataset.a === 'del'){ if (confirm(`Delete "${e.name}"? This only removes it from this browser.`)){ eps.save(eps.all().filter(x=>x.id!==id)); drawEps(); } }
  if (b.dataset.a === 'test'){
    b.textContent = 'Testing…';
    try { const { height, ms } = await headOf(n); eps.bump(id, ms); toast(`${n.name} answered: block ${fmt(height)} in ${ms} ms`); }
    catch(err){ toast(`${n.name} did not answer: ${err.message}`); }
    drawEps();
  }
});

/* =============== PLAYGROUND =============== */
const EX = {
  evm: [
    ['Newest block number','eth_blockNumber','[]'],
    ['Look inside a block','eth_getBlockByNumber','["latest", false]'],
    ['Balance of an address','eth_getBalance','["0x00000000219ab540356cBB839Cbe05303d7705Fa", "latest"]'],
    ['Current gas price','eth_gasPrice','[]'],
    ['Recent fees','eth_feeHistory','["0x5", "latest", [25, 50, 75]]'],
    ['Transactions sent by an address','eth_getTransactionCount','["0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045", "latest"]'],
    ['Is this a contract?','eth_getCode','["0x00000000219ab540356cBB839Cbe05303d7705Fa", "latest"]'],
    ['Chain ID','eth_chainId','[]'],
    ['Software of the node','web3_clientVersion','[]']
  ],
  svm: [
    ['Newest block height','getBlockHeight','[]'],
    ['Current slot','getSlot','[]'],
    ['Balance of a wallet','getBalance','["5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1"]'],
    ['Look inside a token mint','getAccountInfo','["EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", {"encoding": "jsonParsed"}]'],
    ['Priority fees on pump.fun','getRecentPrioritizationFees','[["6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P"]]'],
    ['Latest pump.fun transactions','getSignaturesForAddress','["6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P", {"limit": 5}]'],
    ['Epoch progress','getEpochInfo','[]'],
    ['Fresh blockhash','getLatestBlockhash','[]'],
    ['Software of the node','getVersion','[]']
  ]
};
function hl(json){
  return esc(json).replace(/(&quot;[^&]*?&quot;)(\s*:)?/g, (m, s, c) => c ? `<span class="k">${s}</span>${c}` : `<span class="s">${s}</span>`).replace(/\b(-?\d+(\.\d+)?)\b/g, '<span class="n">$1</span>');
}
INIT.playground = (params) => {
  $('#pgNet').innerHTML = netOptions();
  const setNet = (id) => { $('#pgNet').value = id; const n = NET[id];
    $('#pgEx').innerHTML = EX[n.type].map((x,i)=>`<button class="pill ${i===0?'on':''}" data-i="${i}">${x[0]}</button>`).join('');
    loadEx(0); };
  const loadEx = (i) => { const n = NET[$('#pgNet').value]; const x = EX[n.type][i]; $('#pgMethod').value = x[1]; $('#pgParams').value = x[2]; curl(); };
  $('#pgNet').addEventListener('change', () => setNet($('#pgNet').value));
  $('#pgEx').addEventListener('click', e => { const b = e.target.closest('.pill'); if (!b) return; $$('#pgEx .pill').forEach(p=>p.classList.toggle('on', p===b)); loadEx(+b.dataset.i); });
  ['#pgMethod','#pgParams'].forEach(s => $(s).addEventListener('input', curl));
  $('#pgSend').addEventListener('click', send);
  document.addEventListener('keydown', e => { if ((e.ctrlKey||e.metaKey) && e.key==='Enter' && $('#p-playground').classList.contains('on')) send(); });
  $('#pgCopy').addEventListener('click', () => copy($('#pgCurl').textContent, 'curl copied'));
  $('#pgRecent').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const r = store.get('pgRecent',[])[+b.dataset.i]; if (!r) return; $('#pgNet').value = r.net; setNet(r.net); $('#pgMethod').value = r.m; $('#pgParams').value = r.p; curl(); });
  setNet(params.get('net') && NET[params.get('net')] ? params.get('net') : 'solana');
  drawRecent();
};
UPDATE.playground = (params) => { const id = params.get('net'); if (id && NET[id]) { $('#pgNet').value = id; $('#pgNet').dispatchEvent(new Event('change')); } };
function curl(){
  const n = NET[$('#pgNet').value]; let p = $('#pgParams').value.trim() || '[]';
  try { p = JSON.stringify(JSON.parse(p)); } catch {}
  $('#pgCurl').textContent = `curl ${n.url} \\\n  -H 'content-type: application/json' \\\n  -d '{"jsonrpc":"2.0","id":1,"method":"${$('#pgMethod').value.trim()}","params":${p}}'`;
}
async function send(){
  const n = NET[$('#pgNet').value], m = $('#pgMethod').value.trim(); let p;
  try { p = JSON.parse($('#pgParams').value.trim() || '[]'); if (!Array.isArray(p)) throw 0; }
  catch { $('#pgOut').textContent = 'Parameters must be a JSON array, for example [] or ["latest", false].'; return; }
  $('#pgOut').textContent = 'Sending…'; $('#pgMs').textContent = '';
  const btn = $('#pgSend'); btn.disabled = true;
  try {
    const r = await rpc(n, m, p, 15000);
    let s = JSON.stringify(r.raw, null, 2); if (s.length > 60000) s = s.slice(0,60000) + '\n… (trimmed)';
    $('#pgOut').innerHTML = hl(s); $('#pgMs').textContent = `· ${r.ms} ms`;
  } catch(e){ $('#pgOut').innerHTML = e.raw ? hl(JSON.stringify(e.raw,null,2)) : esc('Error: '+e.message); $('#pgMs').textContent = e.ms ? `· ${e.ms} ms` : ''; }
  btn.disabled = false;
  store.set('pgCount', store.get('pgCount',0)+1);
  const rec = store.get('pgRecent',[]).filter(x => !(x.net===n.id && x.m===m && x.p===$('#pgParams').value));
  rec.unshift({ net:n.id, m, p:$('#pgParams').value, t:Date.now() }); store.set('pgRecent', rec.slice(0,8)); drawRecent();
}
function drawRecent(){
  const rec = store.get('pgRecent',[]);
  $('#pgRecent').innerHTML = rec.length ? rec.map((r,i)=>`<button data-i="${i}"><span>${NET[r.net].name} · ${esc(r.m)}</span><span class="muted">${ago(r.t/1000)}</span></button>`).join('') : '<span class="muted" style="font-size:14px">Requests you send will be listed here. Click one to load it again.</span>';
}

/* =============== LATENCY =============== */
INIT.latency = () => {
  $('#latNet').innerHTML = netOptions();
  $('#latRows').innerHTML = Array.from({length:12},(_,i)=>`<div class="lat-row"><span>${i+1}</span><div class="bar"><i></i></div><span class="r">–</span></div>`).join('');
  let mode = 'net';
  $('#latMode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.m;
    $$('#latMode button').forEach(x=>x.classList.toggle('on', x===b)); $('#latNetWrap').style.display = mode==='net'?'':'none'; $('#latUrlWrap').style.display = mode==='url'?'':'none'; });
  $('#latRun').addEventListener('click', async () => {
    let target, method;
    if (mode === 'net'){ const n = NET[$('#latNet').value]; target = n.url; method = n.type==='svm' ? 'getSlot' : 'eth_blockNumber'; }
    else {
      target = $('#latUrl').value.trim();
      if (!/^https:\/\/[^\s]+$/.test(target)){ toast('Paste a full https:// link'); return; }
      try { await rpc(target,'eth_blockNumber',[],8000); method = 'eth_blockNumber'; }
      catch { try { await rpc(target,'getSlot',[],8000); method = 'getSlot'; } catch(e){ toast('That link did not answer a JSON-RPC request'); return; } }
    }
    const btn = $('#latRun'); btn.disabled = true; btn.textContent = 'Testing…';
    const rows = $$('#latRows .lat-row'); rows.forEach(r => { r.classList.remove('best'); r.querySelector('i').style.width='0'; r.lastElementChild.textContent='–'; });
    const times = [];
    for (let i=0;i<12;i++){
      try { const r = await rpc(target, method, [], 8000); times.push(r.ms); rows[i].lastElementChild.textContent = r.ms+' ms'; }
      catch { times.push(null); rows[i].lastElementChild.textContent = 'no answer'; }
      const ok = times.filter(t=>t!=null); const max = Math.max(...ok, 1);
      rows.forEach((r,k) => { if (times[k]!=null) r.querySelector('i').style.width = (times[k]/max*100)+'%'; });
    }
    const ok = times.filter(t=>t!=null).sort((a,b)=>a-b);
    if (ok.length){
      $('#latMed').textContent = ok[Math.floor(ok.length/2)]+' ms'; $('#latMin').textContent = ok[0]+' ms'; $('#latMax').textContent = ok[ok.length-1]+' ms';
      rows[times.indexOf(ok[0])].classList.add('best');
    }
    $('#latOk').textContent = `${ok.length} / 12`;
    btn.disabled = false; btn.textContent = 'Run test';
  });
};

/* =============== VALIDATORS =============== */
const VSETS = {
  solana:  { name:'Solana', sym:'SOL', type:'svm' },
  cosmos:  { name:'Cosmos Hub', sym:'ATOM', lcd:'https://cosmos-rest.publicnode.com' },
  osmosis: { name:'Osmosis', sym:'OSMO', lcd:'https://osmosis-rest.publicnode.com' },
  celestia:{ name:'Celestia', sym:'TIA', lcd:'https://celestia-rest.publicnode.com' }
};
let vData = [], vShown = 60, vSet = 'solana';
const vCache = {};
INIT.validators = () => {
  $('#vTabs').innerHTML = Object.entries(VSETS).map(([k,v],i)=>`<button data-k="${k}" class="${i===0?'on':''}">${v.name}</button>`).join('');
  $('#vTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#vTabs button').forEach(x=>x.classList.toggle('on',x===b)); loadV(b.dataset.k); });
  ['#vSearch','#vActiveOnly','#vSort'].forEach(s => $(s).addEventListener('input', () => { vShown = 60; drawV(); }));
  $('#vMore').addEventListener('click', () => { vShown += 100; drawV(); });
  $('#vRows').addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) copy(b.dataset.copy, 'Address copied'); });
  loadV('solana');
};
async function loadV(k){
  vSet = k; const set = VSETS[k];
  $('#vRows').innerHTML = `<tr><td colspan="6" class="muted" style="text-align:center;padding:40px">Reading the ${set.name} validator set from the chain…</td></tr>`;
  ['#vCount','#vActive','#vStake','#vMatch'].forEach(s=>$(s).textContent='–'); $('#vSym').textContent = set.sym;
  try {
    if (!vCache[k]){
      if (set.type === 'svm'){
        const r = await rpc('solana','getVoteAccounts',[], 20000);
        const map = (x, active) => ({ name: x.votePubkey, addr: x.votePubkey, node: x.nodePubkey, stake: x.activatedStake/1e9, fee: x.commission/100, active });
        vCache[k] = [...r.result.current.map(x=>map(x,true)), ...r.result.delinquent.map(x=>map(x,false))];
      } else {
        const r = await fetch(`${set.lcd}/cosmos/staking/v1beta1/validators?pagination.limit=1000`).then(r=>r.json());
        vCache[k] = r.validators.map(v => ({ name: v.description.moniker.trim(), addr: v.operator_address, stake: Number(v.tokens)/1e6, fee: Number(v.commission.commission_rates.rate), active: v.status === 'BOND_STATUS_BONDED' && !v.jailed }));
      }
    }
    if (vSet !== k) return;
    vData = vCache[k]; vShown = 60; drawV();
  } catch(e){ $('#vRows').innerHTML = `<tr><td colspan="6" style="text-align:center;padding:40px">The public node did not return this set right now. <button class="pill" onclick="loadV('${k}')">Try again</button></td></tr>`; }
}
function drawV(){
  const set = VSETS[vSet]; const q = $('#vSearch').value.trim().toLowerCase();
  const activeStake = vData.filter(v=>v.active).reduce((s,v)=>s+v.stake,0);
  let rows = vData.filter(v => (!$('#vActiveOnly').checked || v.active) && (!q || v.name.toLowerCase().includes(q) || v.addr.toLowerCase().includes(q) || (v.node||'').toLowerCase().includes(q)));
  rows.sort($('#vSort').value === 'fee' ? (a,b)=>a.fee-b.fee || b.stake-a.stake : (a,b)=>b.stake-a.stake);
  $('#vCount').textContent = fmt(vData.length); $('#vActive').textContent = fmt(vData.filter(v=>v.active).length);
  $('#vStake').textContent = fmtC(activeStake); $('#vMatch').textContent = fmt(rows.length);
  $('#vRows').innerHTML = rows.slice(0, vShown).map((v,i) => `<tr>
    <td class="muted mono" style="font-size:13px">${i+1}</td>
    <td><div style="display:flex;align-items:center;gap:10px">${keyBadge(v.addr,26)}<div style="min-width:0"><b style="font-size:14px">${esc(set.type==='svm' ? short(v.name,6,6) : v.name || 'Unnamed')}</b><div class="muted mono" style="font-size:11.5px">${short(v.addr,8,6)} <button class="pill" style="padding:1px 6px;font-size:11px" data-copy="${v.addr}">copy</button></div></div></div></td>
    <td class="r mono" style="font-size:13px">${fmt(Math.round(v.stake))}</td>
    <td class="r mono" style="font-size:13px">${v.active && activeStake ? (v.stake/activeStake*100).toFixed(2)+'%' : '–'}</td>
    <td class="r mono" style="font-size:13px">${+(v.fee*100).toFixed(1)}%</td>
    <td><span class="chip ${v.active?'':'chip-soft'}" style="${v.active?'background:#E6FAF0;border-color:var(--green)':''}">${v.active?'Active':(set.type==='svm'?'Delinquent':'Inactive')}</span></td></tr>`).join('') || `<tr><td colspan="6" class="muted" style="text-align:center;padding:30px">No validator matches that search.</td></tr>`;
  $('#vMore').style.display = rows.length > vShown ? '' : 'none';
}

/* =============== REWARDS =============== */
const RW = {
  ethereum:{ name:'Ethereum', sym:'ETH', amt:32, rate:3.0, fee:10 },
  solana:{ name:'Solana', sym:'SOL', amt:100, rate:6.5, fee:5 },
  cosmos:{ name:'Cosmos Hub', sym:'ATOM', amt:500, rate:14, fee:5 },
  avalanche:{ name:'Avalanche', sym:'AVAX', amt:2000, rate:7, fee:2 },
  polygon:{ name:'Polygon', sym:'POL', amt:10000, rate:3.5, fee:5 }
};
INIT.rewards = () => {
  $('#rwNet').innerHTML = Object.entries(RW).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('');
  const setNet = (k) => { const v = RW[k]; $('#rwAmt').value = v.amt; $('#rwRate').value = v.rate; $('#rwFee').value = v.fee; calc(); };
  $('#rwNet').addEventListener('change', () => setNet($('#rwNet').value));
  ['#rwAmt','#rwRate','#rwFee','#rwYears','#rwComp','#rwPrice'].forEach(s => $(s).addEventListener('input', calc));
  $('#rwNet').value = 'solana'; setNet('solana');
};
function calc(){
  const v = RW[$('#rwNet').value];
  $('#rwSym').textContent = `(${v.sym})`; $$('.rwSym2').forEach(e=>e.textContent = v.sym);
  const amt = Math.max(0, +$('#rwAmt').value || 0), rate = Math.max(0, +$('#rwRate').value || 0)/100, fee = Math.min(1, Math.max(0, +$('#rwFee').value || 0)/100);
  const years = Math.min(20, Math.max(1, Math.round(+$('#rwYears').value || 1))), comp = $('#rwComp').checked, price = +$('#rwPrice').value || 0;
  const net = rate*(1-fee);
  const at = (m) => comp ? amt*Math.pow(1+net/12, m) - amt : amt*net*m/12;
  const total = at(years*12);
  const d = (x) => x >= 1000 ? fmt(Math.round(x)) : x >= 1 ? x.toFixed(3) : x.toFixed(4);
  $('#rwAfterLbl').textContent = `Rewards after ${years} year${years>1?'s':''}`;
  $('#rwTotal').textContent = `${d(total)} ${v.sym}`;
  $('#rwUsd').textContent = price ? `about $${fmt(Math.round(total*price))} at the price you typed` : '';
  $('#rwMonth').textContent = `${d(total/(years*12))} ${v.sym}`;
  $('#rwNetRate').textContent = (net*100).toFixed(2)+'%';
  $('#rwKeep').textContent = `Validator keeps ${(rate*fee*100).toFixed(2)}%`;
  $('#rwRows').innerHTML = Array.from({length:years},(_,i)=>{ const r = at((i+1)*12); return `<tr><td>${i+1} year${i?'s':''}</td><td class="r mono">${d(r)} ${v.sym}</td><td class="r mono">${d(amt+r)} ${v.sym}${price?` <span class="muted">· $${fmt(Math.round((amt+r)*price))}</span>`:''}</td></tr>`; }).join('');
  // chart
  const W = 640, H = 220, pad = 34, n = years*12; const max = Math.max(at(n), 1e-9);
  const pts = Array.from({length:n+1},(_,m)=>[pad + m/n*(W-pad*2), H-pad - at(m)/max*(H-pad*2)]);
  const line = pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
  const area = line + ` L${W-pad},${H-pad} L${pad},${H-pad} Z`;
  const ticks = Array.from({length:years+1},(_,y)=>`<text x="${pad + y/years*(W-pad*2)}" y="${H-10}" font-size="11" text-anchor="middle" fill="#7A7490">${y? y+' yr':'Today'}</text>`).join('');
  $('#rwChart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">
    <defs><linearGradient id="rg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9B5CFF" stop-opacity=".35"/><stop offset="1" stop-color="#22C3EE" stop-opacity="0"/></linearGradient><linearGradient id="rl" x1="0" x2="1"><stop offset="0" stop-color="#22C3EE"/><stop offset=".5" stop-color="#4D6BFF"/><stop offset="1" stop-color="#FF4F9A"/></linearGradient></defs>
    ${[0,.5,1].map(f=>`<line x1="${pad}" x2="${W-pad}" y1="${H-pad-f*(H-pad*2)}" y2="${H-pad-f*(H-pad*2)}" stroke="rgba(27,21,48,.1)"/><text x="${pad-6}" y="${H-pad-f*(H-pad*2)+4}" font-size="11" text-anchor="end" fill="#7A7490">${d(max*f)}</text>`).join('')}
    <path d="${area}" fill="url(#rg)"/><path d="${line}" fill="none" stroke="url(#rl)" stroke-width="3.5" stroke-linejoin="round"/>
    <rect x="${pts[n][0]-6}" y="${pts[n][1]-6}" width="12" height="12" rx="2" fill="#FFD23F" stroke="#1B1530" stroke-width="2"/>${ticks}</svg>`;
}

/* =============== PLANNER =============== */
const SPECS = {
  ethereum:{ cpu:4, ram:32, disk:4, net:50, sw:['Geth + Lighthouse','Nethermind + Nimbus','Reth + Lodestar'], swNote:'You run two programs side by side: one for transactions, one for consensus.', arch:{ disk:'3–4 TB with Reth or Erigon (20 TB+ with Geth)', ram:64, cpu:8 } },
  solana:{ cpu:24, ram:384, disk:4, net:1000, sw:['Agave','Firedancer (Frankendancer)','Jito-Solana'], swNote:'One program, but it is hungry. High single-core clock speed and fast disks matter most.', arch:{ disk:'Not practical locally. Full history lives in Old Faithful or BigTable archives (hundreds of TB)', ram:512, cpu:32 } },
  base:{ cpu:8, ram:64, disk:6, net:100, sw:['op-reth + op-node','op-geth + op-node'], swNote:'Also needs a reliable Ethereum L1 RPC and beacon endpoint.', arch:{ disk:'12 TB+ NVMe', ram:128, cpu:16 } },
  arbitrum:{ cpu:8, ram:32, disk:4, net:100, sw:['Nitro'], swNote:'Needs an Ethereum L1 RPC and beacon endpoint to follow the chain.', arch:{ disk:'12 TB+ NVMe', ram:64, cpu:8 } },
  optimism:{ cpu:8, ram:32, disk:3, net:100, sw:['op-geth + op-node','op-reth + op-node'], swNote:'Also needs a reliable Ethereum L1 RPC and beacon endpoint.', arch:{ disk:'8 TB+ NVMe', ram:64, cpu:8 } },
  polygon:{ cpu:16, ram:64, disk:6, net:100, sw:['Bor + Heimdall','Erigon + Heimdall'], swNote:'Two layers: Heimdall follows checkpoints, Bor produces blocks.', arch:{ disk:'12 TB+ NVMe (Erigon recommended)', ram:128, cpu:16 } },
  bsc:{ cpu:16, ram:64, disk:3, net:100, sw:['BSC Geth','Reth-BSC'], swNote:'Start from the official snapshot, syncing from block zero takes weeks.', arch:{ disk:'10 TB+ NVMe (Erigon or Reth)', ram:128, cpu:16 } },
  avalanche:{ cpu:8, ram:16, disk:1, net:50, sw:['AvalancheGo'], swNote:'One program runs the P, X and C chains together.', arch:{ disk:'10 TB+ NVMe', ram:32, cpu:8 } },
  gnosis:{ cpu:4, ram:16, disk:1, net:50, sw:['Nethermind + Lighthouse','Erigon + Teku'], swNote:'Same two-program setup as Ethereum, with lighter hardware.', arch:{ disk:'4 TB NVMe', ram:32, cpu:8 } },
  linea:{ cpu:8, ram:32, disk:2, net:100, sw:['Besu + Maru','Geth + Maru'], swNote:'Follow the Linea docs for the current consensus client.', arch:{ disk:'6 TB NVMe', ram:64, cpu:8 } },
  scroll:{ cpu:8, ram:32, disk:2, net:100, sw:['l2geth'], swNote:'Needs an Ethereum L1 RPC to verify batches.', arch:{ disk:'6 TB NVMe', ram:64, cpu:8 } },
  berachain:{ cpu:8, ram:32, disk:2, net:100, sw:['Bera-Reth + BeaconKit','Bera-Geth + BeaconKit'], swNote:'An execution client plus BeaconKit for consensus.', arch:{ disk:'6 TB NVMe', ram:64, cpu:8 } },
  unichain:{ cpu:8, ram:32, disk:2, net:100, sw:['op-reth + op-node','op-geth + op-node'], swNote:'OP Stack chain. Needs an Ethereum L1 RPC and beacon endpoint.', arch:{ disk:'6 TB NVMe', ram:64, cpu:8 } },
  sonic:{ cpu:8, ram:64, disk:2, net:100, sw:['Sonic client'], swNote:'One program. Use the official genesis and snapshot.', arch:{ disk:'6 TB NVMe', ram:128, cpu:16 } }
};
const CHECKS = ['Reserve a machine that meets the list','Use a wired connection and a battery backup','Update the system and turn on the firewall','Open only the peer-to-peer port to the internet','Keep the RPC port private','Install the client and start from a snapshot if one exists','Set up alerts for disk space and sync','Run the endpoint test once it is in sync'];
let plType = 'full';
INIT.planner = () => {
  $('#plNet').innerHTML = netOptions();
  $('#plNet').addEventListener('change', drawPlan);
  $('#plType').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; plType = b.dataset.t; $$('#plType button').forEach(x=>x.classList.toggle('on',x===b)); drawPlan(); });
  $('#plChecks').addEventListener('change', e => { const key = 'plan.'+$('#plNet').value+'.'+plType; const done = $$('#plChecks input').map(i=>i.checked); store.set(key, done); drawChecks(); });
  drawPlan();
};
function drawPlan(){
  const id = $('#plNet').value, s = SPECS[id], a = plType === 'archive';
  $('#plTypeNote').textContent = a ? 'Archive node: keeps every state since the first block. Needed for deep history queries and indexers.' : 'Full node: current state and recent history. Enough for wallets, bots and most apps.';
  const card = (k, v, note, c) => `<div style="border-top:5px solid ${c}"><small>${k}</small><b>${v}</b><p>${note}</p></div>`;
  $('#plShop').innerHTML =
    card('Processor', `${a ? s.arch.cpu : s.cpu} fast cores`, 'Single-core speed matters more than core count.', '#FF4F9A') +
    card('Memory', `${a ? s.arch.ram : s.ram} GB`, 'Running out causes stalls, so leave some headroom.', '#FF8A3D') +
    card('Storage', a ? s.arch.disk : `${s.disk} TB NVMe`, 'Pick drives made for constant writing.', '#2ED47A') +
    card('Internet', s.net >= 1000 ? '1 Gbps' : `${s.net} Mbps`, 'Check that your plan has no data cap.', '#22C3EE') +
    `<div style="grid-column:1/-1;border-top:5px solid #9B5CFF"><small>Software</small><b style="font-size:17px">${s.sw.join(' · ')}</b><p>${s.swNote}</p></div>`;
  drawChecks();
}
function drawChecks(){
  const key = 'plan.'+$('#plNet').value+'.'+plType; const done = store.get(key, []);
  $('#plChecks').innerHTML = CHECKS.map((c,i)=>`<label class="chk ${done[i]?'done':''}"><input type="checkbox" ${done[i]?'checked':''}><span>${c}</span></label>`).join('');
  $('#plCount').textContent = `${done.filter(Boolean).length} / ${CHECKS.length}`;
}

/* =============== PUMP KIT =============== */
INIT.pump = () => {
  $('#kitRoot').innerHTML = KIT_HTML; mountKit($('#kitRoot'));
  $('#wlForm').addEventListener('submit', async e => {
    e.preventDefault(); const a = $('#wlAddr').value.trim(), out = $('#wlOut');
    if (!isB58(a)){ out.innerHTML = '<p class="fail" style="margin-top:12px">That does not look like a Solana address.</p>'; return; }
    out.innerHTML = '<p class="muted" style="margin-top:12px">Reading the wallet…</p>';
    try {
      const [b, s] = await Promise.all([ rpc('solana','getBalance',[a]), rpc('solana','getSignaturesForAddress',[a,{limit:10}]) ]);
      out.innerHTML = `<div class="kv"><div><small>SOL balance</small><b>${(b.result.value/1e9).toLocaleString('en-US',{maximumFractionDigits:4})} SOL</b></div><div><small>Latest activity</small><b>${s.result[0] && s.result[0].blockTime ? ago(s.result[0].blockTime) : 'None found'}</b></div></div>
        ${s.result.length ? `<div class="tbl-wrap" style="margin-top:14px"><table class="tbl"><thead><tr><th>Transaction</th><th>When</th><th>Result</th></tr></thead><tbody>${s.result.map(x=>`<tr><td><a class="mono" style="font-size:13px" href="https://solscan.io/tx/${x.signature}" target="_blank" rel="noopener">${short(x.signature,10,8)}</a></td><td class="muted">${x.blockTime?ago(x.blockTime):'–'}</td><td>${x.err?'<span class="fail">Failed</span>':'<span class="pass">Success</span>'}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
    } catch(err){ out.innerHTML = `<p class="fail" style="margin-top:12px">${esc(err.message)}</p>`; }
  });
};

/* ---------- Boot ---------- */
Heads.start(null, 15000);
route();
