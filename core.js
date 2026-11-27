/* =========================================================
   FLIPPIX — shared core
   Live data is read straight from public RPC nodes in the
   visitor's browser. Nothing on this site is simulated
   market data.
   ========================================================= */

const FLIPPIX = {
  name: 'Flippix',
  ticker: '$FLIPPIX',
  // Paste the mint here once the coin is live on pump.fun.
  // Until then the site shows "Posted on X at launch".
  contract: '',
  x: 'https://x.com/FlippixSol',
  xHandle: '@FlippixSol',
  pumpProgram: '6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P'
};

/* ---------- Networks ---------- */
const NETWORKS = [
  { id:'solana',   name:'Solana',       sym:'SOL',  type:'svm', color:'#9B5CFF', alt:'#14F195', url:'https://solana-rpc.publicnode.com', blockTime:0.4, explorer:'https://solscan.io/block/' , client:'Agave / Firedancer'},
  { id:'ethereum', name:'Ethereum',     sym:'ETH',  type:'evm', color:'#5B7BFF', chainId:1,     url:'https://ethereum-rpc.publicnode.com', blockTime:12, explorer:'https://etherscan.io/block/', client:'Geth + Lighthouse'},
  { id:'base',     name:'Base',         sym:'ETH',  type:'evm', color:'#2F6BFF', chainId:8453,  url:'https://base-rpc.publicnode.com', blockTime:2, explorer:'https://basescan.org/block/', client:'op-geth + op-node'},
  { id:'arbitrum', name:'Arbitrum One', sym:'ETH',  type:'evm', color:'#27A0F0', chainId:42161, url:'https://arbitrum-one-rpc.publicnode.com', blockTime:0.25, explorer:'https://arbiscan.io/block/', client:'Nitro'},
  { id:'optimism', name:'Optimism',     sym:'ETH',  type:'evm', color:'#FF3B4E', chainId:10,    url:'https://optimism-rpc.publicnode.com', blockTime:2, explorer:'https://optimistic.etherscan.io/block/', client:'op-geth + op-node'},
  { id:'polygon',  name:'Polygon',      sym:'POL',  type:'evm', color:'#8247E5', chainId:137,   url:'https://polygon-bor-rpc.publicnode.com', blockTime:2, explorer:'https://polygonscan.com/block/', client:'Bor + Heimdall'},
  { id:'bsc',      name:'BNB Chain',    sym:'BNB',  type:'evm', color:'#F3BA2F', chainId:56,    url:'https://bsc-rpc.publicnode.com', blockTime:0.75, explorer:'https://bscscan.com/block/', client:'BSC Geth'},
  { id:'avalanche',name:'Avalanche',    sym:'AVAX', type:'evm', color:'#FF4F5A', chainId:43114, url:'https://avalanche-c-chain-rpc.publicnode.com', blockTime:1.5, explorer:'https://snowtrace.io/block/', client:'AvalancheGo'},
  { id:'gnosis',   name:'Gnosis',       sym:'xDAI', type:'evm', color:'#1FAE7A', chainId:100,   url:'https://gnosis-rpc.publicnode.com', blockTime:5, explorer:'https://gnosisscan.io/block/', client:'Nethermind + Lighthouse'},
  { id:'linea',    name:'Linea',        sym:'ETH',  type:'evm', color:'#22C3EE', chainId:59144, url:'https://linea-rpc.publicnode.com', blockTime:2, explorer:'https://lineascan.build/block/', client:'Besu + Maru'},
  { id:'scroll',   name:'Scroll',       sym:'ETH',  type:'evm', color:'#FF9A3D', chainId:534352,url:'https://scroll-rpc.publicnode.com', blockTime:1, explorer:'https://scrollscan.com/block/', client:'l2geth'},
  { id:'berachain',name:'Berachain',    sym:'BERA', type:'evm', color:'#C9772E', chainId:80094, url:'https://berachain-rpc.publicnode.com', blockTime:2, explorer:'https://berascan.com/block/', client:'Bera-Reth + BeaconKit'},
  { id:'unichain', name:'Unichain',     sym:'ETH',  type:'evm', color:'#FF4FCB', chainId:130,   url:'https://unichain-rpc.publicnode.com', blockTime:1, explorer:'https://uniscan.xyz/block/', client:'op-reth + op-node'},
  { id:'sonic',    name:'Sonic',        sym:'S',    type:'evm', color:'#FF7A1A', chainId:146,   url:'https://sonic-rpc.publicnode.com', blockTime:1, explorer:'https://sonicscan.org/block/', client:'Sonic client'}
];
const NET = Object.fromEntries(NETWORKS.map(n => [n.id, n]));
const PALETTE = ['#FF4F9A','#FF8A3D','#FFD23F','#2ED47A','#22C3EE','#4D6BFF','#9B5CFF'];

/* ---------- Pixel badge (network icon) ---------- */
function hashStr(s){ let h=2166136261; for (const c of s){ h^=c.charCodeAt(0); h=Math.imul(h,16777619);} return h>>>0; }
function pixelBadge(net, size=28){
  // 5x5 symmetric identicon in the network colour, deterministic per network
  const n = typeof net === 'string' ? NET[net] : net;
  let h = hashStr(n.id + 'flip'); let cells = '';
  const c = 5, s = size / c;
  for (let y=0;y<c;y++) for (let x=0;x<3;x++){
    const on = ((h >> ((y*3+x)*2 % 30)) & 3) !== 0;
    if (on || (x===2 && y===2)){
      const fill = (x+y)%3===0 && n.alt ? n.alt : n.color;
      cells += `<rect x="${x*s}" y="${y*s}" width="${s}" height="${s}" fill="${fill}"/>`;
      if (x<2) cells += `<rect x="${(c-1-x)*s}" y="${y*s}" width="${s}" height="${s}" fill="${fill}"/>`;
    }
  }
  return `<svg class="pxb" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" shape-rendering="crispEdges"><rect width="${size}" height="${size}" rx="${size*.18}" fill="${n.color}22"/>${cells}</svg>`;
}
function keyBadge(key, size=44){
  const h1 = hashStr(key), h2 = hashStr(key+'x');
  const cols = [PALETTE[h1%7], PALETTE[(h1>>3)%7], PALETTE[(h2>>5)%7]];
  const c = 6, s = size/c; let cells='';
  for (let y=0;y<c;y++) for (let x=0;x<3;x++){
    const bit = ((y*3+x) < 16 ? (h1>>(y*3+x)) : (h2>>((y*3+x)-16))) & 1;
    if (bit){ const f = cols[(x+y)%3];
      cells += `<rect x="${x*s}" y="${y*s}" width="${s}" height="${s}" fill="${f}"/><rect x="${(c-1-x)*s}" y="${y*s}" width="${s}" height="${s}" fill="${f}"/>`; }
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" aria-hidden="true"><rect width="${size}" height="${size}" fill="#fff"/>${cells}</svg>`;
}

/* ---------- RPC ---------- */
async function rpc(netOrUrl, method, params=[], timeout=9000){
  const url = typeof netOrUrl === 'string' ? (NET[netOrUrl] ? NET[netOrUrl].url : netOrUrl) : netOrUrl.url;
  const ctrl = new AbortController(); const t = setTimeout(()=>ctrl.abort(), timeout);
  const body = { jsonrpc:'2.0', id:1, method, params };
  const t0 = performance.now();
  try{
    const r = await fetch(url, { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body), signal:ctrl.signal });
    const json = await r.json();
    const ms = Math.round(performance.now()-t0);
    if (json.error) { const e = new Error(json.error.message || 'RPC error'); e.raw=json; e.ms=ms; e.status=r.status; throw e; }
    return { result: json.result, raw: json, ms, url, body };
  } catch(e){
    if (e.name === 'AbortError'){ const x = new Error('No answer in time'); x.ms = timeout; throw x; }
    throw e;
  } finally { clearTimeout(t); }
}
async function headOf(net){
  const n = typeof net==='string'?NET[net]:net;
  if (n.type==='svm'){ const r = await rpc(n,'getBlockHeight',[{commitment:'confirmed'}]); return { height:r.result, ms:r.ms }; }
  const r = await rpc(n,'eth_blockNumber',[]); return { height:parseInt(r.result,16), ms:r.ms };
}

/* ---------- Format ---------- */
const fmt = (n) => n==null||isNaN(n) ? '–' : Number(n).toLocaleString('en-US');
const fmtC = (n, d=1) => { if (n==null||isNaN(n)) return '–'; const a=Math.abs(n);
  if (a>=1e12) return (n/1e12).toFixed(d)+'T'; if (a>=1e9) return (n/1e9).toFixed(d)+'B';
  if (a>=1e6) return (n/1e6).toFixed(d)+'M'; if (a>=1e3) return (n/1e3).toFixed(d)+'K'; return n.toFixed(d>0&&a<10?2:0); };
const gwei = (hex) => { const w = parseInt(hex,16)/1e9; if (w<0.001) return '<0.001 gwei'; if (w<1) return w.toFixed(3)+' gwei'; return w.toFixed(2)+' gwei'; };
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const short = (s, a=4, b=4) => s && s.length > a+b+3 ? s.slice(0,a)+'…'+s.slice(-b) : s;

/* ---------- Rolling digits ---------- */
class Roller {
  constructor(el){ this.el = el; this.val = null; el.classList.add('roller'); }
  set(n){
    if (n==null || isNaN(n)) { this.el.textContent = '–'; this.val=null; return; }
    const str = fmt(n);
    if (!this.el.querySelector('.rd') || this.el.dataset.len !== String(str.length)){
      this.el.innerHTML = [...str].map(ch => ch===',' ? '<span class="rc">,</span>' :
        `<span class="rd"><span class="rs">${[0,1,2,3,4,5,6,7,8,9].map(d=>`<i>${d}</i>`).join('')}</span></span>`).join('');
      this.el.dataset.len = str.length;
      this.el.setAttribute('aria-label', str);
    }
    const ds = [...str].filter(c=>c!==',');
    this.el.querySelectorAll('.rs').forEach((s,i)=>{ s.style.transform = `translateY(-${ds[i]*10}%)`; });
    this.el.setAttribute('aria-label', str);
    this.val = n;
  }
}

/* ---------- Shared head poller ---------- */
const Heads = {
  state: {}, listeners: [], timer: null, running:false,
  on(fn){ this.listeners.push(fn); },
  async pollOne(n){
    const prev = this.state[n.id];
    try{
      const { height, ms } = await headOf(n);
      const delta = prev && prev.height ? Math.max(0, height - prev.height) : 0;
      const hist = (prev && prev.hist) || [];
      hist.push({ ok:true, ms, t:Date.now() }); if (hist.length>40) hist.shift();
      this.state[n.id] = { height, ms, ok:true, t:Date.now(), hist };
      this.listeners.forEach(f=>f(n, this.state[n.id], delta));
    }catch(e){
      const hist = (prev && prev.hist) || [];
      hist.push({ ok:false, ms:e.ms||null, t:Date.now() }); if (hist.length>40) hist.shift();
      this.state[n.id] = Object.assign({}, prev||{}, { ok:false, err:e.message, t:Date.now(), hist });
      this.listeners.forEach(f=>f(n, this.state[n.id], 0));
    }
  },
  start(ids, every=6000){
    if (this.running) return; this.running = true;
    const list = ids ? NETWORKS.filter(n=>ids.includes(n.id)) : NETWORKS;
    const tick = () => list.forEach((n,i)=> setTimeout(()=>this.pollOne(n), i*120));
    tick(); this.timer = setInterval(()=>{ if (!document.hidden) tick(); }, every);
  }
};

/* ---------- Clipboard + toast ---------- */
function toast(msg){
  let t = document.querySelector('.toast'); if (!t){ t = document.createElement('div'); t.className='toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(()=>t.classList.remove('show'), 1800);
}
async function copy(text, label='Copied'){ try{ await navigator.clipboard.writeText(text); toast(label); }catch{ toast('Copy failed, select and copy manually'); } }

/* ---------- Storage (safe) ---------- */
const store = {
  get(k, d){ try{ const v = localStorage.getItem('flippix.'+k); return v ? JSON.parse(v) : d; }catch{ return d; } },
  set(k, v){ try{ localStorage.setItem('flippix.'+k, JSON.stringify(v)); }catch{} }
};

/* ---------- Logo ---------- */
function logoMark(size=34){
  // 3x3 pixel grid; the centre tile is mid-flip
  const c = ['#FF4F9A','#FF8A3D','#FFD23F','#9B5CFF',null,'#2ED47A','#4D6BFF','#22C3EE','#FF4F9A'];
  const s = size/3, g = s*0.14;
  let r = '';
  c.forEach((col,i)=>{ const x=(i%3)*s, y=Math.floor(i/3)*s;
    if (col) r += `<rect x="${x+g/2}" y="${y+g/2}" width="${s-g}" height="${s-g}" rx="${s*.16}" fill="${col}"/>`;
    else r += `<rect class="flip-tile" x="${x+g/2}" y="${y+g/2+(s-g)*.3}" width="${s-g}" height="${(s-g)*.4}" rx="${s*.1}" fill="#1B1530"/>`;
  });
  return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">${r}</svg>`;
}

/* ---------- Chrome: header + footer ---------- */
const X_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';
function mountChrome(active){
  const links = [
    ['index.html#jobs','Nodes','nodes'], ['index.html#jobs','Validators','validators'], ['index.html#ask','RPC','rpc'],
    ['networks.html','Networks','networks'], ['guide.html','Guide','guide'], ['status.html','Status','status'], ['token.html', FLIPPIX.ticker,'token']
  ];
  const left = links.slice(0,3), right = links.slice(3);
  const a = (l) => `<a href="${l[0]}" class="${active===l[2]?'on':''}">${l[1]}</a>`;
  const header = document.createElement('header'); header.className = 'site-head';
  header.innerHTML = `
    <a class="wordmark" href="index.html" aria-label="Flippix home">${logoMark(26)}<span>FLIPPIX</span></a>
    <nav class="capsule" aria-label="Main">
      ${left.map(a).join('')}
      <a class="capsule-mark" href="index.html" aria-label="Home">${logoMark(30)}</a>
      ${right.map(a).join('')}
    </nav>
    <div class="head-right">
      <a class="btn btn-sm x-btn" href="${FLIPPIX.x}" target="_blank" rel="noopener" aria-label="Flippix on X">${X_ICON}<span>${FLIPPIX.xHandle}</span></a>
      <a class="btn btn-ink btn-sm ${active==='console'?'on':''}" href="console.html">Console</a>
      <button class="menu-btn" aria-label="Open menu" aria-expanded="false"><span></span><span></span><span></span></button>
    </div>
    <div class="mobile-nav">${links.map(a).join('')}<a href="console.html">Console</a><a href="${FLIPPIX.x}" target="_blank" rel="noopener">${X_ICON} Follow ${FLIPPIX.xHandle} on X</a></div>`;
  document.body.prepend(header);
  const mb = header.querySelector('.menu-btn');
  mb.addEventListener('click', ()=>{ const o = header.classList.toggle('open'); mb.setAttribute('aria-expanded', o); });
  addEventListener('scroll', ()=> header.classList.toggle('scrolled', scrollY > 30), { passive:true });

  const foot = document.createElement('footer'); foot.className = 'site-foot';
  foot.innerHTML = `
    <div class="foot-rainbow" aria-hidden="true">${PALETTE.map(c=>`<i style="background:${c}"></i>`).join('')}</div>
    <div class="foot-grid wrap">
      <div class="foot-brand">
        <a class="wordmark" href="index.html">${logoMark(30)}<span>FLIPPIX</span></a>
        <p>Nodes, validators and RPC for fourteen networks. Every block flips a pixel.</p>
        <div class="foot-social">
          <a href="${FLIPPIX.x}" target="_blank" rel="noopener" aria-label="Flippix on X"><svg width="18" height="18" viewBox="0 0 24 24"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a>
          <a class="x-handle" href="${FLIPPIX.x}" target="_blank" rel="noopener">${FLIPPIX.xHandle}</a>
          <span class="chip chip-soft">${FLIPPIX.ticker} on pump.fun</span>
        </div>
      </div>
      <div><h4>Product</h4><a href="index.html#jobs">Nodes</a><a href="index.html#jobs">Validators</a><a href="index.html#ask">RPC</a><a href="networks.html">Networks</a><a href="status.html">Status</a></div>
      <div><h4>Console</h4><a href="console.html#overview">Overview</a><a href="console.html#endpoints">Endpoints</a><a href="console.html#playground">Playground</a><a href="console.html#latency">Endpoint test</a><a href="console.html#validators">Validators</a><a href="console.html#rewards">Rewards</a><a href="console.html#planner">Node planner</a><a href="console.html#pump">Pump kit</a></div>
      <div><h4>Learn</h4><a href="${FLIPPIX.x}" target="_blank" rel="noopener">X · ${FLIPPIX.xHandle}</a><a href="guide.html#build">Connect an app</a><a href="guide.html#stake">Stake</a><a href="guide.html#operate">Run a node</a><a href="guide.html#launch">Launch day</a><a href="token.html">${FLIPPIX.ticker}</a></div>
    </div>
    <div class="foot-base wrap"><span>© ${new Date().getFullYear()} Flippix. Not financial advice. Crypto is risky, only use what you can afford to lose.</span><span>Live figures are read from public nodes in your browser.</span></div>`;
  document.body.appendChild(foot);

  // reveal on scroll
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold:.12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
}

/* ---------- Contract chip ---------- */
function contractChip(el){
  if (!el) return;
  const has = !!FLIPPIX.contract;
  el.innerHTML = `<span class="cc-label">${FLIPPIX.ticker}</span><span class="cc-sep"></span><span class="cc-val">${has ? short(FLIPPIX.contract,5,5) : `Contract posted on X at launch · ${FLIPPIX.xHandle}`}</span>${has?'<span class="cc-copy">Copy</span>':''}`;
  el.addEventListener('click', ()=> has ? copy(FLIPPIX.contract,'Contract copied') : window.open(FLIPPIX.x,'_blank','noopener'));
}

/* ---------- Isometric pixel helper (SVG) ---------- */
function shade(hex, amt){
  let c = hex.replace('#',''); if (c.length===3) c=[...c].map(x=>x+x).join('');
  const n = parseInt(c,16); let r=(n>>16)&255, g=(n>>8)&255, b=n&255;
  const f = (v) => Math.max(0, Math.min(255, Math.round(amt<0 ? v*(1+amt) : v+(255-v)*amt)));
  return '#'+[f(r),f(g),f(b)].map(v=>v.toString(16).padStart(2,'0')).join('');
}
function isoCube(x, y, z, s, col, extra=''){
  // x right-down, y left-down, z up; origin at svg centre
  const cx = (x - y) * s * 0.866, cy = (x + y) * s * 0.5 - z * s;
  const h = s*0.866, v = s*0.5;
  const top = `${cx},${cy-s} ${cx+h},${cy-s+v} ${cx},${cy-s+2*v} ${cx-h},${cy-s+v}`;
  const left = `${cx-h},${cy-s+v} ${cx},${cy-s+2*v} ${cx},${cy+2*v} ${cx-h},${cy+v}`;
  const right = `${cx+h},${cy-s+v} ${cx},${cy-s+2*v} ${cx},${cy+2*v} ${cx+h},${cy+v}`;
  return `<g ${extra}><polygon points="${top}" fill="${shade(col,.28)}"/><polygon points="${left}" fill="${col}"/><polygon points="${right}" fill="${shade(col,-.22)}"/></g>`;
}
