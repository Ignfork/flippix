/* =========================================================
   FLIPPIX — Pump kit (Solana, read-only, live chain data)
   ========================================================= */
const TOKEN_PROGRAMS = {
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA': 'SPL Token',
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb': 'Token-2022'
};
const isB58 = (s) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);

async function inspectMint(addr){
  addr = (addr||'').trim();
  if (!isB58(addr)) throw new Error('That does not look like a Solana address. Paste the full mint (32 to 44 characters).');
  const r = await rpc('solana','getAccountInfo',[addr,{encoding:'jsonParsed',commitment:'confirmed'}]);
  const v = r.result && r.result.value;
  if (!v) throw new Error('Nothing lives at that address yet. Double-check it, or the coin may not be created.');
  const parsed = v.data && v.data.parsed;
  if (!parsed || parsed.type !== 'mint') throw new Error('That address exists but it is not a token mint. It might be a wallet or a pool.');
  const i = parsed.info;
  const supply = Number(i.supply) / Math.pow(10, i.decimals);
  return {
    addr, ms:r.ms,
    program: TOKEN_PROGRAMS[v.owner] || short(v.owner,6,4),
    decimals: i.decimals, supply,
    mintRevoked: !i.mintAuthority, freezeRevoked: !i.freezeAuthority,
    mintAuthority: i.mintAuthority, freezeAuthority: i.freezeAuthority,
    pumpSuffix: /pump$/i.test(addr),
    pumpShape: i.decimals === 6 && supply <= 1e9 + 1 && supply > 9e8,
    extensions: (i.extensions||[]).map(e=>e.extension)
  };
}

function renderMint(el, m){
  const row = (k, v, cls='') => `<div><small>${k}</small><b class="${cls}">${v}</b></div>`;
  const good = m.mintRevoked && m.freezeRevoked;
  el.innerHTML = `
    <div class="kv">
      ${row('Mint authority', m.mintRevoked ? '✓ Revoked' : '✕ Still active', m.mintRevoked?'pass':'fail')}
      ${row('Freeze authority', m.freezeRevoked ? '✓ Revoked' : '✕ Still active', m.freezeRevoked?'pass':'fail')}
      ${row('Supply', fmt(Math.round(m.supply)))}
      ${row('Decimals', m.decimals)}
      ${row('Program', m.program + (m.extensions.length ? ` · ${m.extensions.length} ext` : ''))}
      ${row('pump.fun shape', m.pumpShape ? (m.pumpSuffix ? '✓ 1B · 6 dp · …pump' : '✓ 1B supply · 6 dp') : '– Not standard', m.pumpShape?'pass':'')}
    </div>
    <div class="verdict" style="background:${good?'#E6FAF0':'#FFE8F1'}">
      <span>${good ? '🟩' : '🟥'}</span>
      <span>${good ? 'Nobody can mint more or freeze wallets on this coin.' : 'Careful: someone still holds a power over this coin.'}</span>
    </div>
    <p class="muted mono" style="font-size:12px;margin:12px 0 0">getAccountInfo · ${m.ms} ms · read from Solana just now</p>`;
}

async function solPulse(){
  const [perf, epoch, sigs] = await Promise.allSettled([
    rpc('solana','getRecentPerformanceSamples',[30]),
    rpc('solana','getEpochInfo',[]),
    rpc('solana','getSignaturesForAddress',[FLIPPIX.pumpProgram,{limit:1000}],12000)
  ]);
  const out = {};
  if (perf.status==='fulfilled'){
    const s = perf.value.result.slice().reverse();
    out.tps = s.map(x => x.numTransactions / x.samplePeriodSecs);
    out.userTps = s.map(x => (x.numNonVoteTransactions ?? x.numTransactions) / x.samplePeriodSecs);
    out.slotsPerMin = s.length ? s[s.length-1].numSlots : null;
  }
  if (epoch.status==='fulfilled'){
    const e = epoch.value.result; out.epoch = e.epoch; out.epochPct = e.slotIndex / e.slotsInEpoch;
    out.slotsLeft = e.slotsInEpoch - e.slotIndex;
  }
  if (sigs.status==='fulfilled' && sigs.value.result.length > 1){
    const list = sigs.value.result.filter(x => x.blockTime);
    const span = list[0].blockTime - list[list.length-1].blockTime;
    out.pumpTps = span > 0 ? list.length / span : null;
    out.pumpFail = list.filter(x => x.err).length / list.length;
    out.pumpN = list.length; out.pumpSpan = span;
  }
  return out;
}

function renderPulse(root, p){
  const $ = (s) => root.querySelector(s);
  const last = (a) => a && a.length ? a[a.length-1] : null;
  if (p.userTps){
    $('[data-k=tps]').textContent = fmt(Math.round(last(p.userTps)));
    const max = Math.max(...p.userTps);
    $('[data-k=bars]').innerHTML = p.userTps.map(v => `<i style="height:${Math.max(6, v/max*100)}%" title="${Math.round(v)} tx/s"></i>`).join('');
  }
  if (p.epoch != null){
    $('[data-k=epoch]').textContent = p.epoch;
    $('[data-k=epochbar]').style.width = (p.epochPct*100).toFixed(1)+'%';
    const hrs = p.slotsLeft * 0.4 / 3600;
    $('[data-k=epochleft]').textContent = `${(p.epochPct*100).toFixed(1)}% done · about ${hrs >= 1 ? hrs.toFixed(1)+' h' : Math.round(hrs*60)+' min'} left`;
  }
  if (p.pumpTps != null){
    $('[data-k=pump]').textContent = p.pumpTps >= 10 ? Math.round(p.pumpTps) : p.pumpTps.toFixed(1);
    $('[data-k=pumpnote]').textContent = `Last ${fmt(p.pumpN)} transactions landed within ${p.pumpSpan}s. ${(p.pumpFail*100).toFixed(1)}% of them failed on-chain.`;
  } else if ($('[data-k=pumpnote]')) {
    $('[data-k=pumpnote]').textContent = 'The public node did not return pump.fun activity this time. Try refresh.';
  }
}

function mountKit(root){
  if (!root) return;
  const form = root.querySelector('[data-k=mintform]');
  const input = root.querySelector('[data-k=mint]');
  const out = root.querySelector('[data-k=mintout]');
  if (FLIPPIX.contract) input.value = FLIPPIX.contract;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    out.innerHTML = '<p class="muted">Reading the mint from Solana…</p>';
    try { renderMint(out, await inspectMint(input.value)); }
    catch(err){ out.innerHTML = `<div class="verdict" style="background:#FFF4D1">⚠️ <span>${esc(err.message)}</span></div>`; }
  });
  root.querySelectorAll('[data-k=example]').forEach(b => b.addEventListener('click', () => { input.value = b.dataset.v; form.requestSubmit(); }));
  const pulse = root.querySelector('[data-k=pulse]');
  const run = async () => { try { renderPulse(pulse, await solPulse()); } catch{} };
  if (pulse){
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting){ run(); io.disconnect(); setInterval(()=>{ if(!document.hidden) run(); }, 30000); } });
    io.observe(pulse);
    const rb = pulse.querySelector('[data-k=refresh]'); if (rb) rb.addEventListener('click', run);
  }
}

const KIT_HTML = `
<div class="kit">
  <div class="card">
    <div class="eyebrow"><i style="background:var(--green)"></i>Mint inspector</div>
    <h3 class="h-md">Check any pump.fun coin before you ape.</h3>
    <p class="muted" style="margin:10px 0 20px">Paste a mint address. We read it straight from Solana and tell you if anyone can still print more or freeze wallets.</p>
    <form data-k="mintform" class="inline">
      <input data-k="mint" class="input mono" placeholder="Paste a mint address…" autocomplete="off" spellcheck="false" aria-label="Mint address">
      <button class="btn btn-ink" type="submit">Inspect</button>
    </form>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;font-size:13px" class="muted">Try:
      <button type="button" class="pill" data-k="example" data-v="EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v">USDC</button>
      <button type="button" class="pill" data-k="example" data-v="DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263">BONK</button>
      ${FLIPPIX.contract ? `<button type="button" class="pill on" data-k="example" data-v="${FLIPPIX.contract}">${FLIPPIX.ticker}</button>` : ''}
    </div>
    <div data-k="mintout" style="margin-top:6px">
      <div class="kv">
        <div><small>Check 1</small><b>Can anyone mint more?</b></div>
        <div><small>Check 2</small><b>Can anyone freeze wallets?</b></div>
        <div><small>Check 3</small><b>1B supply, 6 decimals?</b></div>
        <div><small>Check 4</small><b>SPL or Token-2022?</b></div>
      </div>
    </div>
  </div>
  <div class="kit-stack" data-k="pulse">
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center"><div class="eyebrow" style="margin:0"><i style="background:var(--violet)"></i>Solana right now</div><button class="pill" data-k="refresh" type="button">Refresh</button></div>
      <div style="display:flex;align-items:baseline;gap:10px;margin-top:14px"><span class="big-num" data-k="tps">–</span><span class="muted">user transactions / second</span></div>
      <div class="bars" data-k="bars"></div>
      <p class="muted" style="font-size:13px;margin:8px 0 0">Last 30 minutes, one bar per minute.</p>
    </div>
    <div class="card">
      <div class="eyebrow"><i style="background:var(--pink)"></i>pump.fun pulse</div>
      <div style="display:flex;align-items:baseline;gap:10px"><span class="big-num" data-k="pump">–</span><span class="muted">transactions / second on the pump.fun program</span></div>
      <p class="muted" style="font-size:13px;margin:10px 0 0" data-k="pumpnote">Reading the program's latest signatures…</p>
      <div style="margin-top:18px;display:flex;justify-content:space-between;font-size:14px"><span>Epoch <b data-k="epoch">–</b></span><span class="muted" data-k="epochleft"></span></div>
      <div class="meter"><i data-k="epochbar" style="width:0"></i></div>
    </div>
  </div>
</div>`;
