// Aandelen: dagelijkse aandelenanalyse (onderzoek, geen advies).
// Gegevens: Supabase portfolio-rij 'aandelen' (geschreven door de dagelijkse taak via scripts/aandelen.mjs)
// en 'aandelen-eigen' (jouw aanpassingen in de app; de taak schrijft daar nooit in en respecteert ze).
const { useState: akUseState, useEffect: akUseEffect, useMemo: akUseMemo, useCallback: akUseCallback } = React;

injectStyles('aandelen', `
.ak-page { display: grid; gap: 16px; min-width: 0; padding: 20px 24px 48px; max-width: 1180px; }
.ak-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.ak-head h1 { margin: 0; font-size: 22px; font-weight: 650; letter-spacing: -0.01em; }
.ak-lead { margin: 4px 0 0; color: var(--fg-muted); font-size: 13px; line-height: 1.5; }
.ak-tabs { display: flex; gap: 4px; flex-wrap: wrap; border-bottom: 1px solid var(--border); }
.ak-tab { border: 0; background: none; padding: 9px 12px; font: 500 13.5px/1 var(--font); color: var(--fg-muted); cursor: pointer; position: relative; display: inline-flex; gap: 6px; align-items: center; }
.ak-tab[aria-current="page"] { color: var(--fg); font-weight: 650; }
.ak-tab[aria-current="page"]::after { content: ''; position: absolute; left: 8px; right: 8px; bottom: -1px; height: 2px; background: var(--accent); border-radius: 1px; }
.ak-tab small { font-size: 11px; color: var(--fg-subtle); font-variant-numeric: tabular-nums; }
.ak-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-card); padding: 16px; min-width: 0; }
.ak-card h2 { margin: 0 0 10px; font-size: 15px; font-weight: 650; display: flex; gap: 8px; align-items: baseline; }
.ak-card h2 small { font-weight: 500; color: var(--fg-muted); font-size: 12px; }
.ak-sum { font-size: 14px; line-height: 1.55; margin: 0; }
.ak-meta { font-size: 12px; color: var(--fg-muted); }
.ak-note { font-size: 12px; color: var(--fg-subtle); line-height: 1.5; }
.ak-grid2 { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 16px; }
.ak-tbl-wrap { overflow-x: auto; margin: 0 -16px; padding: 0 16px; }
.ak-tbl { width: 100%; border-collapse: collapse; font-size: 13px; font-variant-numeric: tabular-nums; }
.ak-tbl th, .ak-tbl td { padding: 8px 6px; border-bottom: 1px solid var(--border); text-align: left; vertical-align: top; }
.ak-tbl th { font-size: 11.5px; color: var(--fg-muted); font-weight: 600; white-space: nowrap; }
.ak-tbl th button { all: unset; cursor: pointer; }
.ak-tbl th button:hover { color: var(--fg); }
.ak-tbl td.n, .ak-tbl th.n { text-align: right; white-space: nowrap; }
.ak-tbl tbody tr.ak-click { cursor: pointer; }
.ak-tbl tbody tr.ak-click:hover { background: var(--surface-2); }
.ak-co { display: grid; gap: 1px; min-width: 110px; }
.ak-co b { font-weight: 600; }
.ak-co small { color: var(--fg-muted); font-size: 11.5px; }
.ak-pill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
.ak-pill--onder { background: color-mix(in oklab, var(--gain) 14%, transparent); color: var(--gain); }
.ak-pill--redelijk { background: var(--warn-soft); color: var(--warn); }
.ak-pill--over { background: color-mix(in oklab, var(--loss) 13%, transparent); color: var(--loss); }
.ak-pill--na { background: var(--surface-2); color: var(--fg-muted); }
.ak-cnt { display: inline-flex; gap: 3px; font-weight: 600; white-space: nowrap; }
.ak-cnt .o { color: var(--gain); } .ak-cnt .r { color: var(--warn); } .ak-cnt .v { color: var(--loss); }
.ak-cnt i { color: var(--fg-subtle); font-style: normal; font-weight: 400; }
.ak-sc { display: inline-flex; gap: 6px; white-space: nowrap; color: var(--fg-muted); font-size: 12px; }
.ak-sc b { color: var(--fg); }
.ak-bar { position: relative; height: 34px; margin: 10px 0 12px; }
.ak-bar__track { position: absolute; left: 0; right: 0; top: 14px; height: 6px; border-radius: 3px; background: var(--surface-2); }
.ak-bar__band { position: absolute; top: 12px; height: 10px; border-radius: 5px; background: color-mix(in oklab, var(--accent) 22%, transparent); }
.ak-bar__mid { position: absolute; top: 9px; width: 2px; height: 16px; background: var(--accent); border-radius: 1px; }
.ak-bar__kg { position: absolute; top: 5px; width: 2px; height: 24px; background: var(--gain); }
.ak-bar__px { position: absolute; top: 10px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; background: var(--ink); border: 2px solid var(--surface); box-shadow: 0 0 0 1px var(--ink); }
.ak-bar__lbl { position: absolute; top: -6px; font-size: 10.5px; color: var(--fg-muted); white-space: nowrap; transform: translateX(-50%); }
.ak-bar__lbl--kg { color: var(--gain); top: 28px; }
.ak-legend { display: flex; gap: 12px; flex-wrap: wrap; font-size: 11.5px; color: var(--fg-muted); margin-top: 12px; }
.ak-legend span { display: inline-flex; gap: 5px; align-items: center; }
.ak-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; }
.ak-hot { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 12px; }
.ak-hotc { border: 1px solid var(--border); border-radius: var(--r-card); padding: 14px; display: grid; gap: 8px; background: var(--surface); cursor: pointer; text-align: left; font: inherit; color: inherit; }
.ak-hotc:hover { border-color: var(--border-strong); }
.ak-hotc__top { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; }
.ak-hotc__name { font-weight: 650; font-size: 15px; }
.ak-hotc__px { font-weight: 650; font-variant-numeric: tabular-nums; text-align: right; }
.ak-hotc__px small { display: block; font-weight: 500; font-size: 11px; color: var(--fg-muted); }
.ak-kv { display: flex; gap: 14px; flex-wrap: wrap; font-size: 12.5px; color: var(--fg-muted); }
.ak-kv b { color: var(--fg); font-weight: 600; font-variant-numeric: tabular-nums; }
.ak-log { display: grid; gap: 6px; font-size: 12.5px; margin: 0; padding: 0; list-style: none; }
.ak-log li { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 8px; }
.ak-log time { color: var(--fg-subtle); font-variant-numeric: tabular-nums; }
.ak-top { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; counter-reset: t; }
.ak-top li { display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 8px; align-items: center; padding: 6px 0; border-top: 1px solid var(--border); cursor: pointer; }
.ak-top li:first-child { border-top: 0; }
.ak-top li .ak-sc { grid-column: 2; }
.ak-top li::before { counter-increment: t; content: counter(t); color: var(--fg-subtle); font-weight: 600; }
.ak-alert { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border-radius: 10px; background: color-mix(in oklab, var(--gain) 10%, transparent); color: var(--fg); font-size: 13px; }
.ak-alert--warn { background: var(--warn-soft); }
.ak-d-verdict { font-size: 17px; font-weight: 600; line-height: 1.4; margin: 0; }
.ak-d-top { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.ak-prose { font-size: 13.5px; line-height: 1.6; margin: 0; }
.ak-prose + .ak-prose { margin-top: 8px; }
.ak-ul { margin: 0; padding-left: 18px; font-size: 13.5px; line-height: 1.55; display: grid; gap: 4px; }
.ak-src a { color: var(--accent); text-decoration: none; word-break: break-word; }
.ak-src a:hover { text-decoration: underline; }
.ak-back { border: 0; background: none; color: var(--fg-muted); font: 500 13px/1 var(--font); cursor: pointer; display: inline-flex; gap: 4px; align-items: center; padding: 0; }
.ak-own { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; align-items: end; }
.ak-own .field { margin: 0; }
.ak-empty { color: var(--fg-muted); font-size: 13.5px; padding: 6px 0; }
.ak-mine { font-size: 11px; color: var(--accent); font-weight: 600; }
@media (max-width: 900px) { .ak-grid2 { grid-template-columns: minmax(0, 1fr); } .ak-own { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 767.98px) {
  .ak-page { padding: 12px 16px 24px; gap: 12px; }
  .ak-head h1 { display: none; }
  .ak-tabs { flex-wrap: nowrap; overflow-x: auto; margin: 0 -16px; padding: 0 12px; scrollbar-width: none; }
  .ak-tab { white-space: nowrap; }
  .ak-hot { grid-template-columns: minmax(0, 1fr); }
  .ak-tbl .ak-hide { display: none; }
}
`);

const AK_TABS = [
  { key: 'overzicht', label: 'Overzicht' },
  { key: 'screenings', label: 'Dagelijkse screenings' },
  { key: 'hot', label: 'Hot aandelen' },
  { key: 'wachtlijst', label: 'Wachtlijst' },
  { key: 'afgevallen', label: 'Afgevallen' },
];
const AK_LIST_OF_TAB = { hot: 'hot', wachtlijst: 'wacht', afgevallen: 'afgevallen' };
const AK_PICK = { goedkoop: 'goedkoop', 'gevallen-kwaliteit': 'gevallen kwaliteit', 'vrije-keuze': 'vrije keuze' };
const AK_LIST_LABEL = { hot: 'Hot aandelen', wacht: 'Wachtlijst', afgevallen: 'Afgevallen', gescreend: 'Gescreend' };
const AK_NET_BOVEN = 10;

function akNum(v, d = 2) {
  if (v == null || !Number.isFinite(+v)) return '—';
  return (+v).toLocaleString('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d });
}
function akMoney(v, cur, privacy) {
  if (v == null || !Number.isFinite(+v)) return '—';
  const sym = { EUR: '€', USD: '$', GBP: '£', DKK: 'DKK ', CHF: 'CHF ', SEK: 'SEK ' }[cur] || (cur ? cur + ' ' : '');
  const a = Math.abs(+v);
  const d = a >= 1000 ? 0 : 2;
  return (v < 0 ? '−' : '') + sym + akNum(a, d);
}
function akPct(v, sign = true) {
  if (v == null || !Number.isFinite(+v)) return '—';
  return (sign && v > 0 ? '+' : v < 0 ? '−' : '') + akNum(Math.abs(v), 1) + '%';
}
function akDate(iso, withYear = false) {
  if (!iso) return '—';
  const d = new Date(String(iso).length <= 10 ? iso + 'T12:00:00' : iso);
  if (isNaN(d)) return String(iso);
  return d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });
}
function akDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
const akDist = (px, kg) => (px > 0 && kg > 0 ? (px / kg - 1) * 100 : null);
const akStatus = d => (d == null ? null : d <= 0 ? 'onder koopgrens' : d <= AK_NET_BOVEN ? 'net erboven' : 'ruim erboven');
const akStatusTone = s => (s === 'onder koopgrens' ? 'onder' : s === 'net erboven' ? 'redelijk' : s === 'ruim erboven' ? 'over' : 'na');
const akVerdictTone = v => (v === 'onder' || v === 'redelijk' || v === 'over' ? v : 'na');

function AkPill({ tone, children, title }) { return <span className={'ak-pill ak-pill--' + (tone || 'na')} title={title}>{children}</span>; }
function AkCounts({ c }) {
  if (!c) return <span className="ak-meta">—</span>;
  return <span className="ak-cnt" title="Methoden onder / redelijk / over"><span className="o">{c.onder ?? 0}</span><i>/</i><span className="r">{c.redelijk ?? 0}</span><i>/</i><span className="v">{c.over ?? 0}</span></span>;
}
function AkScores({ s }) {
  if (!s) return <span className="ak-meta">nog niet gescoord</span>;
  const f = v => (v == null ? '–' : akNum(v, Number.isInteger(+v) ? 0 : 1));
  return (
    <span className="ak-sc" title="Kwaliteit · toekomst · duurzaamheid · AI/quantum · totaal">
      <span>K <b>{f(s.kwaliteit)}</b></span><span>T <b>{f(s.toekomst)}</b></span><span>D <b>{f(s.duurzaamheid)}</b></span><span>AI <b>{f(s.aiq)}</b></span><span>Σ <b>{f(s.totaal)}</b></span>
    </span>
  );
}

// Balk: bandbreedte van de gewogen waarde, de middenwaarde, de koopgrens (groen) en de koers (bol).
function AkRangeBar({ c, price, koopgrens }) {
  const f = c.fair || {};
  const vals = [price, f.low, f.high, f.mid, koopgrens].filter(v => v > 0);
  if (vals.length < 2) return null;
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = (hi - lo) * 0.12 || hi * 0.05;
  lo -= pad; hi += pad;
  const x = v => `${((v - lo) / (hi - lo)) * 100}%`;
  return (
    <div className="ak-bar" role="img" aria-label={`Koers ${akMoney(price, c.currency)}, waarde ${akMoney(f.low, c.currency)} tot ${akMoney(f.high, c.currency)}, koopgrens ${akMoney(koopgrens, c.currency)}`}>
      <div className="ak-bar__track" />
      {f.low > 0 && f.high > 0 && <div className="ak-bar__band" style={{ left: x(f.low), width: `calc(${x(f.high)} - ${x(f.low)})` }} title={`Waarde ${akMoney(f.low, c.currency)} – ${akMoney(f.high, c.currency)}`} />}
      {f.mid > 0 && <div className="ak-bar__mid" style={{ left: x(f.mid) }} title={`Gewogen waarde ${akMoney(f.mid, c.currency)}`} />}
      {koopgrens > 0 && <><div className="ak-bar__kg" style={{ left: x(koopgrens) }} /><span className="ak-bar__lbl ak-bar__lbl--kg" style={{ left: x(koopgrens) }}>koopgrens</span></>}
      {price > 0 && <><div className="ak-bar__px" style={{ left: x(price) }} /><span className="ak-bar__lbl" style={{ left: x(price) }}>koers</span></>}
    </div>
  );
}

// ---- gegevens ------------------------------------------------------------
function akClient(app) { return typeof getSupabaseClient === 'function' ? getSupabaseClient(app.supabaseConfig) : null; }

function useAkData(app) {
  const [st, setSt] = akUseState({ loading: true, error: null, data: null, own: null });
  const load = akUseCallback(async () => {
    const client = akClient(app);
    if (!client) { setSt(s => ({ ...s, loading: false, error: 'Geen synchronisatie ingesteld' })); return; }
    try {
      const [a, b] = await Promise.all([
        client.from('portfolio').select('data').eq('id', 'aandelen').maybeSingle(),
        client.from('portfolio').select('data').eq('id', 'aandelen-eigen').maybeSingle(),
      ]);
      if (a.error) throw a.error;
      setSt({ loading: false, error: null, data: (a.data && a.data.data) || null, own: (b.data && b.data.data) || { overrides: {} } });
    } catch (e) { setSt(s => ({ ...s, loading: false, error: String(e.message || e) })); }
  }, [app.supabaseConfig]); // eslint-disable-line
  akUseEffect(() => {
    load();
    const onVis = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVis);
    const t = setInterval(load, 5 * 60 * 1000);
    return () => { document.removeEventListener('visibilitychange', onVis); clearInterval(t); };
  }, [load]);
  const saveOwn = akUseCallback(async (ticker, patch) => {
    const client = akClient(app);
    if (!client) throw new Error('Geen synchronisatie');
    const cur = await client.from('portfolio').select('data').eq('id', 'aandelen-eigen').maybeSingle();
    const own = (cur.data && cur.data.data) || { overrides: {} };
    const ov = { ...(own.overrides || {}) };
    const next = { ...(ov[ticker] || {}), ...patch, at: new Date().toISOString() };
    Object.keys(next).forEach(k => { if (next[k] === '' || next[k] == null) delete next[k]; });
    if (Object.keys(next).filter(k => k !== 'at').length) ov[ticker] = next; else delete ov[ticker];
    const data = { ...own, overrides: ov };
    const { error } = await client.from('portfolio').upsert({ id: 'aandelen-eigen', data }, { onConflict: 'id' });
    if (error) throw error;
    setSt(s => ({ ...s, own: data }));
  }, [app.supabaseConfig]); // eslint-disable-line
  return { ...st, reload: load, saveOwn };
}

// Live koersen (Yahoo via de koersen-worker), elke minuut ververst zolang het scherm open is.
const akPxCache = new Map();
async function akQuote(sym) {
  const c = akPxCache.get(sym);
  if (c && Date.now() - c.at < 55000) return c.q;
  const u = `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=5m`;
  const r = await fetch(`${STOCK_API_URL}/via?u=${encodeURIComponent(u)}`);
  const j = await r.json();
  const m = j && j.chart && j.chart.result && j.chart.result[0] && j.chart.result[0].meta;
  if (!m || !(+m.regularMarketPrice > 0)) throw new Error('geen koers');
  let px = +m.regularMarketPrice, cur = m.currency;
  if (cur === 'GBp') { px /= 100; cur = 'GBP'; }
  const q = { value: px, currency: cur, asOf: m.regularMarketTime ? new Date(m.regularMarketTime * 1000).toISOString() : null, state: m.marketState || null };
  akPxCache.set(sym, { at: Date.now(), q });
  return q;
}
function useAkLive(tickers) {
  const key = tickers.join(',');
  const [live, setLive] = akUseState({});
  akUseEffect(() => {
    if (!tickers.length) return undefined;
    let alive = true;
    const run = async () => {
      const out = {};
      await Promise.all(tickers.map(async t => { try { out[t] = await akQuote(t); } catch (e) { /* koers blijft die van de taak */ } }));
      if (alive) setLive(prev => ({ ...prev, ...out }));
    };
    run();
    const t = setInterval(() => { if (document.visibilityState === 'visible') run(); }, 60000);
    return () => { alive = false; clearInterval(t); };
  }, [key]); // eslint-disable-line
  return live;
}

// Effectief beeld van een bedrijf: jouw aanpassing gaat voor, daarna de live koers.
function akView(c, own, live) {
  const o = (own && own.overrides && own.overrides[c.ticker]) || {};
  const list = o.list || c.list;
  const koopgrens = o.koopgrens > 0 ? +o.koopgrens : c.koopgrens;
  const lq = live && live[c.ticker];
  const price = lq ? lq.value : c.price && c.price.value;
  const priceLive = !!lq && (lq.state === 'REGULAR' || (lq.asOf && Date.now() - Date.parse(lq.asOf) < 30 * 60 * 1000));
  const priceAt = lq ? lq.asOf : c.price && c.price.asOf;
  const dist = akDist(price, koopgrens);
  return { ...c, list, koopgrens, price, priceLive, priceAt, dist, status: akStatus(dist), mine: o, hasMine: !!(o.list || o.koopgrens || o.note) };
}

function akPriceNote(v) {
  if (!v.price) return 'geen koers';
  if (v.priceLive) return 'live';
  return `niet live, koers van ${akDateTime(v.priceAt) || akDate(v.priceAt)}`;
}

// ---- schermen ------------------------------------------------------------
function AandelenScreen({ app }) {
  const r = app.route.params || {};
  const tab = r.tab || 'overzicht';
  const ak = useAkData(app);
  const data = ak.data;
  const companies = akUseMemo(() => Object.values((data && data.companies) || {}), [data]);
  const liveTickers = akUseMemo(() => {
    const own = ak.own;
    const set = new Set();
    companies.forEach(c => { const l = (own && own.overrides && own.overrides[c.ticker] && own.overrides[c.ticker].list) || c.list; if (l === 'hot' || l === 'wacht') set.add(c.ticker); });
    if (r.ticker) set.add(r.ticker);
    return [...set].sort();
  }, [companies, ak.own, r.ticker]);
  const live = useAkLive(liveTickers);
  const views = akUseMemo(() => companies.map(c => akView(c, ak.own, live)), [companies, ak.own, live]);
  const byList = l => views.filter(v => v.list === l);
  const go = p => app.navigate('/aandelen/' + p);
  const open = t => app.navigate('/aandelen/bedrijf/' + encodeURIComponent(t));

  if (ak.loading && !data) return <div className="ak-page"><div className="ak-empty">Laden…</div></div>;
  if (ak.error && !data) return <div className="ak-page"><div className="ak-empty">Kon de aandelenanalyse niet laden: {ak.error}</div></div>;
  if (!data) return <div className="ak-page"><div className="ak-empty">Nog geen analyses. De dagelijkse taak (18:30) vult dit scherm.</div></div>;

  if (r.ticker) {
    const v = views.find(x => x.ticker === r.ticker);
    return (
      <div className="ak-page">
        <button type="button" className="ak-back" onClick={() => (window.history.length > 1 ? window.history.back() : go('overzicht'))}><Icon name="chevron-left" size={15} />Terug</button>
        {v ? <AkDetail app={app} v={v} data={data} saveOwn={ak.saveOwn} /> : <AkMissing ticker={r.ticker} reload={ak.reload} />}
      </div>
    );
  }
  const counts = { hot: byList('hot').length, wachtlijst: byList('wacht').length, afgevallen: byList('afgevallen').length, screenings: (data.screenings || []).length };
  return (
    <div className="ak-page">
      <div className="ak-head">
        <div>
          <h1>Aandelen</h1>
          <p className="ak-lead">Elke dag om 18:30 vijf nieuwe bedrijven, gescreend op duurzaamheid en AI-/quantumrisico en gewaardeerd met alle passende methoden. Laatst bijgewerkt {akDateTime(data.updatedAt)}.</p>
        </div>
      </div>
      <nav className="ak-tabs" aria-label="Aandelen">
        {AK_TABS.map(t => (
          <button key={t.key} type="button" className="ak-tab" aria-current={tab === t.key ? 'page' : undefined} onClick={() => go(t.key)}>
            {t.label}{counts[t.key] != null && <small>{counts[t.key]}</small>}
          </button>
        ))}
      </nav>
      {tab === 'overzicht' && <AkOverzicht data={data} views={views} open={open} go={go} />}
      {tab === 'screenings' && <AkScreenings data={data} views={views} open={open} />}
      {tab === 'hot' && <AkHot views={byList('hot')} open={open} />}
      {tab === 'wachtlijst' && <AkWacht views={byList('wacht')} open={open} />}
      {tab === 'afgevallen' && <AkAfgevallen views={byList('afgevallen')} open={open} />}
      <p className="ak-note">Dit is onderzoek, geen persoonlijk beleggingsadvies. Koersen via Yahoo Finance; "niet live" betekent de laatst bekende koers.</p>
    </div>
  );
}

// Onbekende ticker: misschien net door de taak toegevoegd; één keer opnieuw laden.
function AkMissing({ ticker, reload }) {
  const [tried, setTried] = akUseState(false);
  akUseEffect(() => { if (!tried) { setTried(true); reload(); } }, [ticker]); // eslint-disable-line
  return <div className="ak-empty">{tried ? `Bedrijf ${ticker} niet gevonden.` : 'Laden…'}</div>;
}

function AkOverzicht({ data, views, open, go }) {
  const run = (data.runs || [])[0];
  const top = views.filter(v => v.scores && v.scores.totaal != null).sort((a, b) => b.scores.totaal - a.scores.totaal).slice(0, 5);
  const hot = views.filter(v => v.list === 'hot').sort((a, b) => (a.dist ?? 99) - (b.dist ?? 99));
  const okScores = sc => !sc || ['kwaliteit', 'toekomst', 'duurzaamheid', 'aiq'].every(k => sc[k] == null || sc[k] >= 3);
  const backUnder = views.filter(v => v.list === 'wacht' && v.status === 'onder koopgrens' && v.tests !== false && okScores(v.scores));
  return (
    <>
      <section className="ak-card">
        <h2>Vandaag <small>{run ? akDate(run.date, true) : ''}</small></h2>
        <p className="ak-sum">{run ? run.summary : 'Nog geen dagelijkse run.'}</p>
        {run && run.changes && run.changes.length > 0 && <ul className="ak-ul" style={{ marginTop: 8 }}>{run.changes.map((t, i) => <li key={i}>{t}</li>)}</ul>}
        {backUnder.length > 0 && (
          <div className="ak-alert" style={{ marginTop: 10 }}><Icon name="bell" size={16} />
            <span>{backUnder.map(v => v.name).join(', ')} {backUnder.length === 1 ? 'staat' : 'staan'} nu onder de koopgrens (wachtlijst). De taak zet {backUnder.length === 1 ? 'het' : 'ze'} bij de volgende run terug naar Hot aandelen.</span></div>
        )}
      </section>
      <div className="ak-grid2">
        <section className="ak-card">
          <h2>Hot aandelen <small>live koers tegenover koopgrens</small></h2>
          {hot.length ? (
            <div className="ak-tbl-wrap"><table className="ak-tbl">
              <thead><tr><th>Bedrijf</th><th className="n">Koers</th><th className="n">Koopgrens</th><th className="n">Afstand</th></tr></thead>
              <tbody>{hot.map(v => (
                <tr key={v.ticker} className="ak-click" onClick={() => open(v.ticker)}>
                  <td><div className="ak-co"><b>{v.name}</b><small>{v.ticker}</small></div></td>
                  <td className="n">{akMoney(v.price, v.currency)}<div className="ak-meta">{v.priceLive ? 'live' : 'niet live'}</div></td>
                  <td className="n">{akMoney(v.koopgrens, v.currency)}{v.mine.koopgrens ? <div className="ak-mine">eigen</div> : null}</td>
                  <td className="n"><AkPill tone={akStatusTone(v.status)}>{akPct(v.dist)}</AkPill></td>
                </tr>))}</tbody>
            </table></div>
          ) : <div className="ak-empty">Geen hot aandelen.</div>}
          <button type="button" className="ak-back" style={{ marginTop: 10 }} onClick={() => go('hot')}>Alle hot aandelen <Icon name="chevron-right" size={14} /></button>
        </section>
        <section className="ak-card">
          <h2>Top 5 aller tijden <small>op totaalscore</small></h2>
          {top.length ? (
            <ol className="ak-top">{top.map(v => (
              <li key={v.ticker} onClick={() => open(v.ticker)}>
                <div className="ak-co"><b>{v.name}</b><small>{v.ticker} · {AK_LIST_LABEL[v.list] || v.list}</small></div>
                <AkScores s={v.scores} />
              </li>))}</ol>
          ) : <div className="ak-empty">Nog geen bedrijven met scores; die komen met de dagelijkse analyses.</div>}
        </section>
      </div>
    </>
  );
}

const AK_SCR_COLS = [
  { k: 'date', l: 'Datum' }, { k: 'name', l: 'Bedrijf' }, { k: 'sector', l: 'Sector', hide: true }, { k: 'country', l: 'Land', hide: true },
  { k: 'price', l: 'Koers', n: true }, { k: 'fair', l: 'Gewogen waarde', n: true }, { k: 'koopgrens', l: 'Koopgrens', n: true },
  { k: 'counts', l: 'O / R / V', n: true }, { k: 'totaal', l: 'Scores', n: true }, { k: 'ai', l: 'AI-/quantum' }, { k: 'oneLiner', l: 'Oordeel', hide: true },
];
function AkScreenings({ data, open }) {
  const [sort, setSort] = akUseState({ k: 'date', dir: -1 });
  const rows = akUseMemo(() => {
    const val = (s, k) => k === 'price' ? (s.price && s.price.value) : k === 'fair' ? (s.fair && s.fair.mid) : k === 'counts' ? (s.counts ? (s.counts.onder || 0) - (s.counts.over || 0) : null)
      : k === 'totaal' ? (s.scores && s.scores.totaal) : k === 'ai' ? s.aiRisk : s[k];
    return (data.screenings || []).slice().sort((a, b) => {
      const x = val(a, sort.k), y = val(b, sort.k);
      if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
      return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'nl')) * sort.dir;
    });
  }, [data.screenings, sort]);
  const th = c => (
    <th key={c.k} className={(c.n ? 'n ' : '') + (c.hide ? 'ak-hide' : '')} aria-sort={sort.k === c.k ? (sort.dir > 0 ? 'ascending' : 'descending') : undefined}>
      <button type="button" onClick={() => setSort(s => ({ k: c.k, dir: s.k === c.k ? -s.dir : (c.k === 'date' || c.n ? -1 : 1) }))}>{c.l}{sort.k === c.k ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}</button>
    </th>
  );
  return (
    <section className="ak-card">
      <h2>Dagelijkse screenings <small>{rows.length} analyses · klik voor de volledige analyse</small></h2>
      <div className="ak-tbl-wrap"><table className="ak-tbl">
        <thead><tr>{AK_SCR_COLS.map(th)}</tr></thead>
        <tbody>{rows.map((s, i) => (
          <tr key={s.ticker + s.date + i} className="ak-click" onClick={() => open(s.ticker)}>
            <td>{akDate(s.date)}</td>
            <td><div className="ak-co"><b>{s.name}</b><small title={s.pickReason || ''}>{s.ticker}{AK_PICK[s.pick] ? ' · ' + AK_PICK[s.pick] : ''}</small></div></td>
            <td className="ak-hide">{s.sector || '—'}</td>
            <td className="ak-hide">{s.country || '—'}</td>
            <td className="n">{akMoney(s.price && s.price.value, s.currency)}{s.price && s.price.live === false ? <div className="ak-meta">niet live</div> : null}</td>
            <td className="n">{s.fair ? <>{akMoney(s.fair.mid, s.currency)}<div className="ak-meta">{akMoney(s.fair.low, s.currency)}–{akMoney(s.fair.high, s.currency)}</div></> : '—'}</td>
            <td className="n">{akMoney(s.koopgrens, s.currency)}</td>
            <td className="n"><AkCounts c={s.counts} /></td>
            <td className="n"><AkScores s={s.scores} /></td>
            <td>{s.aiRisk || '—'}</td>
            <td className="ak-hide" style={{ minWidth: 220 }}>{s.oneLiner}</td>
          </tr>))}</tbody>
      </table></div>
    </section>
  );
}

function AkHot({ views, open }) {
  const list = views.slice().sort((a, b) => (a.dist ?? 99) - (b.dist ?? 99));
  if (!list.length) return <div className="ak-card ak-empty">Geen hot aandelen. Bedrijven komen hier als ze onder de koopgrens staan, door beide toetsen komen en op elke score minimaal 3/5 halen.</div>;
  return (
    <>
      <div className="ak-hot">{list.map(v => (
        <button key={v.ticker} type="button" className="ak-hotc" onClick={() => open(v.ticker)}>
          <div className="ak-hotc__top">
            <div><div className="ak-hotc__name">{v.name}</div><div className="ak-meta">{v.ticker} · {v.sector || ''}</div></div>
            <div className="ak-hotc__px">{akMoney(v.price, v.currency)}<small>{akPriceNote(v)}</small></div>
          </div>
          <div className="ak-d-top"><AkPill tone={akStatusTone(v.status)}>{v.status || 'geen koers'}</AkPill><span className="ak-meta">{akPct(v.dist)} t.o.v. koopgrens</span>{v.hasMine && <span className="ak-mine">door jou aangepast</span>}</div>
          <AkRangeBar c={v} price={v.price} koopgrens={v.koopgrens} />
          <div className="ak-kv">
            <span>Koopgrens <b>{akMoney(v.koopgrens, v.currency)}</b></span>
            {v.fair && <span>Waarde <b>{akMoney(v.fair.mid, v.currency)}</b></span>}
            <span>AI/quantum <b>{(v.aiq && v.aiq.risk) || '—'}</b></span>
          </div>
          {v.plan && v.plan.bijkopenTot ? <div className="ak-kv"><span>Bijkopen tot <b>{akMoney(v.plan.bijkopenTot, v.currency)}</b></span></div> : null}
          {(v.log || []).length > 0 && <ul className="ak-log">{v.log.slice(0, 2).map((l, i) => <li key={i}><time>{akDate(l.date)}</time><span>{l.text}</span></li>)}</ul>}
        </button>))}
      </div>
      <AkLegend />
    </>
  );
}
function AkLegend() {
  return (
    <div className="ak-legend">
      <span><i style={{ background: 'var(--ink)' }} />koers</span>
      <span><i style={{ background: 'color-mix(in oklab, var(--accent) 35%, transparent)' }} />bandbreedte gewogen waarde</span>
      <span><i style={{ background: 'var(--gain)', borderRadius: 1, width: 3 }} />koopgrens</span>
    </div>
  );
}

function AkWacht({ views, open }) {
  const list = views.slice().sort((a, b) => (a.dist ?? 999) - (b.dist ?? 999));
  return (
    <section className="ak-card">
      <h2>Wachtlijst <small>goede bedrijven die nu te duur zijn · dichtst bij de koopgrens bovenaan</small></h2>
      {list.length ? (
        <div className="ak-tbl-wrap"><table className="ak-tbl">
          <thead><tr><th>Bedrijf</th><th className="n">Koers</th><th className="n">Koopgrens</th><th className="n">Afstand</th><th className="ak-hide">Waarom op de lijst</th></tr></thead>
          <tbody>{list.map(v => (
            <tr key={v.ticker} className="ak-click" onClick={() => open(v.ticker)}>
              <td><div className="ak-co"><b>{v.name}</b><small>{v.ticker}{v.hasMine ? ' · eigen' : ''}</small></div></td>
              <td className="n">{akMoney(v.price, v.currency)}<div className="ak-meta">{v.priceLive ? 'live' : 'niet live'}</div></td>
              <td className="n">{akMoney(v.koopgrens, v.currency)}</td>
              <td className="n"><AkPill tone={akStatusTone(v.status)}>{akPct(v.dist)}</AkPill></td>
              <td className="ak-hide" style={{ minWidth: 240 }}>{v.oneLiner || v.listReason}</td>
            </tr>))}</tbody>
        </table></div>
      ) : <div className="ak-empty">De wachtlijst is leeg.</div>}
    </section>
  );
}

function AkAfgevallen({ views, open }) {
  const list = views.slice().sort((a, b) => String(b.listSince || '').localeCompare(String(a.listSince || '')));
  return (
    <section className="ak-card">
      <h2>Afgevallen <small>op duurzaamheid of AI-/quantumrisico</small></h2>
      {list.length ? (
        <div className="ak-tbl-wrap"><table className="ak-tbl">
          <thead><tr><th>Bedrijf</th><th>Reden</th><th className="ak-hide">Sinds</th></tr></thead>
          <tbody>{list.map(v => (
            <tr key={v.ticker} className="ak-click" onClick={() => open(v.ticker)}>
              <td><div className="ak-co"><b>{v.name}</b><small>{v.ticker}</small></div></td>
              <td>{v.listReason || v.oneLiner}</td>
              <td className="ak-hide">{akDate(v.listSince)}</td>
            </tr>))}</tbody>
        </table></div>
      ) : <div className="ak-empty">Nog niets afgevallen.</div>}
    </section>
  );
}

function AkDetail({ app, v, data, saveOwn }) {
  const cur = v.currency;
  const methods = v.methods || [];
  const applied = methods.filter(m => m.applied !== false);
  const skipped = methods.filter(m => m.applied === false);
  const hist = (v.history || []).slice().sort((a, b) => a.year - b.year);
  const big = x => (x == null ? '—' : Math.abs(x) >= 1e9 ? akNum(x / 1e9, 2) + ' mrd' : Math.abs(x) >= 1e6 ? akNum(x / 1e6, 0) + ' mln' : akNum(x, 0));
  const shotsTaken = (data.screenings || []).filter(s => s.ticker === v.ticker);
  return (
    <>
      <section className="ak-card">
        <div className="ak-d-top" style={{ justifyContent: 'space-between' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 650 }}>{v.name}</h1>
            <div className="ak-meta">{v.ticker} · {v.sector || '—'} · {v.country || '—'} · {AK_LIST_LABEL[v.list] || v.list}{v.analysisDate ? ` · analyse ${akDate(v.analysisDate, true)}` : ''}</div>
          </div>
          <div className="ak-hotc__px" style={{ fontSize: 20 }}>{akMoney(v.price, cur)}<small>{akPriceNote(v)}</small></div>
        </div>
        <p className="ak-d-verdict" style={{ marginTop: 12 }}>{v.oneLiner || '—'}</p>
        {v.pickReason && <p className="ak-meta" style={{ marginTop: 6 }}>Waarom gekozen{AK_PICK[v.pick] ? ` (${AK_PICK[v.pick]})` : ''}: {v.pickReason}</p>}
        <div className="ak-d-top" style={{ marginTop: 10 }}>
          {v.verdict && <AkPill tone={akVerdictTone(v.verdict)}>{v.verdict === 'onder' ? 'ondergewaardeerd' : v.verdict === 'over' ? 'overgewaardeerd' : 'redelijk gewaardeerd'}</AkPill>}
          {v.status && <AkPill tone={akStatusTone(v.status)}>{v.status} ({akPct(v.dist)})</AkPill>}
          {v.aiq && v.aiq.risk && <AkPill tone={/hoog/.test(v.aiq.risk) ? 'over' : /middel/.test(v.aiq.risk) ? 'redelijk' : 'onder'}>AI-/quantumrisico {v.aiq.risk}</AkPill>}
          <AkCounts c={v.counts} />
          <AkScores s={v.scores} />
        </div>
        <AkRangeBar c={v} price={v.price} koopgrens={v.koopgrens} />
        <div className="ak-kv" style={{ marginTop: 12 }}>
          {v.fair && <span>Gewogen waarde <b>{akMoney(v.fair.mid, cur)}</b> ({akMoney(v.fair.low, cur)}–{akMoney(v.fair.high, cur)})</span>}
          {v.dcfBase && <span>DCF-basis <b>{akMoney(v.dcfBase, cur)}</b></span>}
          <span>Koopgrens <b>{akMoney(v.koopgrens, cur)}</b>{v.koopgrensPct ? ` (DCF-basis −${v.koopgrensPct}%)` : ''}{v.mine.koopgrens ? ' · eigen' : ''}</span>
        </div>
        {v.fair && v.fair.weighting && <p className="ak-note" style={{ marginTop: 6 }}>Weging: {v.fair.weighting}</p>}
        {v.mine.note && <p className="ak-prose" style={{ marginTop: 8 }}><b>Jouw notitie:</b> {v.mine.note}</p>}
        {v.imported && <p className="ak-note" style={{ marginTop: 6 }}>Overgenomen uit je dashboard; de volledige analyse staat onder Bronnen. De dagelijkse taak werkt dit bedrijf bij met nieuwe analyses.</p>}
      </section>

      {applied.length > 0 && (
        <section className="ak-card">
          <h2>Waardering per methode</h2>
          <div className="ak-tbl-wrap"><table className="ak-tbl">
            <thead><tr><th>Methode</th><th className="n">Waarde per aandeel</th><th className="n">t.o.v. koers</th><th>Oordeel</th><th className="ak-hide">Belangrijkste aanname</th></tr></thead>
            <tbody>{applied.map(m => {
              const vs = m.vsPrice != null ? m.vsPrice : (m.value > 0 && v.price > 0 ? (m.value / v.price - 1) * 100 : null);
              return (
                <tr key={m.key || m.name}>
                  <td style={{ minWidth: 160 }}><b style={{ fontWeight: 600 }}>{m.name}</b>{m.bear != null && m.bull != null ? <div className="ak-meta">bear {akMoney(m.bear, cur)} · bull {akMoney(m.bull, cur)}</div> : null}{m.impliedGrowth != null ? <div className="ak-meta">ingeprijsde groei {akPct(m.impliedGrowth, false)} per jaar</div> : null}</td>
                  <td className="n">{m.value != null ? akMoney(m.value, cur) : '—'}</td>
                  <td className="n">{akPct(vs)}</td>
                  <td>{m.verdict ? <AkPill tone={akVerdictTone(m.verdict)}>{m.verdict}</AkPill> : '—'}</td>
                  <td className="ak-hide" style={{ minWidth: 240 }}>{m.assumption || ''}</td>
                </tr>);
            })}</tbody>
          </table></div>
          {skipped.length > 0 && <><h2 style={{ marginTop: 14 }}><small>Niet toegepast</small></h2><ul className="ak-ul">{skipped.map(m => <li key={m.key || m.name}><b style={{ fontWeight: 600 }}>{m.name}:</b> {m.why || m.assumption}</li>)}</ul></>}
          <p className="ak-note" style={{ marginTop: 8 }}>Onder = waarde meer dan 15% boven de koers, redelijk = binnen ±15%, over = meer dan 15% eronder.</p>
        </section>
      )}

      {(v.whatItDoes || v.whyCheap) && (
        <section className="ak-card">
          <h2>Wat het bedrijf doet en waarom het (niet) goedkoop is</h2>
          {v.whatItDoes && <p className="ak-prose">{v.whatItDoes}</p>}
          {v.whyCheap && <p className="ak-prose">{v.whyCheap}</p>}
          {v.news && <p className="ak-prose"><b>Nieuws:</b> {v.news}</p>}
        </section>
      )}

      {hist.length > 0 && (
        <section className="ak-card">
          <h2>Historie <small>{v.historyCurrency || cur}</small></h2>
          <div className="ak-tbl-wrap"><table className="ak-tbl">
            <thead><tr><th>Jaar</th><th className="n">Omzet</th><th className="n">Op. marge</th><th className="n">Vrije kasstroom</th><th className="n">SBC</th><th className="n">Aandelen</th><th className="n">ROIC</th><th className="n">Nettoschuld/EBITDA</th></tr></thead>
            <tbody>{hist.map(h => (
              <tr key={h.year}><td>{h.year}</td><td className="n">{big(h.revenue)}</td><td className="n">{h.opMargin != null ? akNum(h.opMargin, 1) + '%' : '—'}</td><td className="n">{big(h.fcf)}</td><td className="n">{big(h.sbc)}</td><td className="n">{big(h.shares)}</td><td className="n">{h.roic != null ? akNum(h.roic, 1) + '%' : '—'}</td><td className="n">{h.netDebtEbitda != null ? akNum(h.netDebtEbitda, 1) + '×' : '—'}</td></tr>))}</tbody>
          </table></div>
        </section>
      )}

      <div className="ak-grid2">
        {(v.aiq && v.aiq.text) && <section className="ak-card"><h2>AI-/quantumtoets <small>{v.aiq.risk}</small></h2><p className="ak-prose">{v.aiq.text}</p></section>}
        {(v.quality || v.sustainabilityText || (v.sustainability && v.sustainability.note)) && (
          <section className="ak-card"><h2>Kwaliteit en duurzaamheid</h2>
            {v.quality && <p className="ak-prose">{v.quality}</p>}
            {v.sustainabilityText && <p className="ak-prose">{v.sustainabilityText}</p>}
            {v.sustainability && v.sustainability.note && <p className="ak-prose"><b>Kanttekening:</b> {v.sustainability.note}</p>}
          </section>
        )}
        {(v.risks || []).length > 0 && <section className="ak-card"><h2>Risico's</h2><ul className="ak-ul">{v.risks.map((x, i) => <li key={i}>{x}</li>)}</ul></section>}
        {(v.whenToBuy || v.plan) && (
          <section className="ak-card"><h2>Wanneer kopen</h2>
            {v.whenToBuy && <p className="ak-prose">{v.whenToBuy}</p>}
            {v.plan && <ul className="ak-ul" style={{ marginTop: 8 }}>
              {v.plan.bijkopenTot ? <li><b style={{ fontWeight: 600 }}>Bijkopen tot:</b> {akMoney(v.plan.bijkopenTot, cur)}</li> : null}
              {v.plan.theseBreekt ? <li><b style={{ fontWeight: 600 }}>These breekt als:</b> {v.plan.theseBreekt}</li> : null}
              {v.plan.vanLijst ? <li><b style={{ fontWeight: 600 }}>Van de lijst als:</b> {v.plan.vanLijst}</li> : null}
            </ul>}
          </section>
        )}
      </div>

      {(v.log || []).length > 0 && (
        <section className="ak-card"><h2>Logboek</h2>
          <ul className="ak-log">{v.log.map((l, i) => <li key={i}><time>{akDate(l.date)}</time><span>{l.text}</span></li>)}</ul>
        </section>
      )}

      <AkOwnEdit v={v} saveOwn={saveOwn} />

      {(v.sources || []).length > 0 && (
        <section className="ak-card ak-src"><h2>Bronnen</h2>
          <ul className="ak-ul">{v.sources.map((s, i) => <li key={i}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title || s.url}</a></li>)}</ul>
        </section>
      )}
      {shotsTaken.length > 1 && <p className="ak-note">{shotsTaken.length} analyses van dit bedrijf: {shotsTaken.map(s => akDate(s.date)).join(', ')}.</p>}
      <p className="ak-note">Dit is onderzoek, geen persoonlijk beleggingsadvies.</p>
    </>
  );
}

// Jouw aanpassingen: lijst vastzetten, eigen koopgrens, notitie. De dagelijkse taak verandert deze nooit.
function AkOwnEdit({ v, saveOwn }) {
  const [list, setList] = akUseState(v.mine.list || '');
  const [kg, setKg] = akUseState(v.mine.koopgrens ? String(v.mine.koopgrens).replace('.', ',') : '');
  const [note, setNote] = akUseState(v.mine.note || '');
  const [state, setState] = akUseState(null);
  akUseEffect(() => { setList(v.mine.list || ''); setKg(v.mine.koopgrens ? String(v.mine.koopgrens).replace('.', ',') : ''); setNote(v.mine.note || ''); }, [v.ticker]); // eslint-disable-line
  const save = async () => {
    const n = kg.trim() ? parseFloat(kg.replace(/\./g, '').replace(',', '.')) : null;
    if (kg.trim() && !(n > 0)) { setState('Koopgrens is geen geldig getal'); return; }
    setState('Opslaan…');
    try { await saveOwn(v.ticker, { list: list || null, koopgrens: n, note: note.trim() || null }); setState('Opgeslagen'); }
    catch (e) { setState('Opslaan mislukt: ' + (e.message || e)); }
  };
  return (
    <section className="ak-card">
      <h2>Eigen aanpassing <small>de dagelijkse taak verandert dit nooit</small></h2>
      <div className="ak-own">
        <Field label="Lijst vastzetten" htmlFor={'ak-l-' + v.ticker}>
          <Select id={'ak-l-' + v.ticker} value={list} onChange={e => setList(e.target.value)}>
            <option value="">Automatisch (de taak bepaalt)</option>
            <option value="hot">Hot aandelen</option>
            <option value="wacht">Wachtlijst</option>
            <option value="afgevallen">Afgevallen</option>
            <option value="gescreend">Alleen gescreend</option>
          </Select>
        </Field>
        <Field label={`Eigen koopgrens (${v.currency || ''})`} htmlFor={'ak-k-' + v.ticker}>
          <Input id={'ak-k-' + v.ticker} inputMode="decimal" value={kg} placeholder={v.koopgrens && !v.mine.koopgrens ? akNum(v.koopgrens, 2) : ''} onChange={e => setKg(e.target.value)} />
        </Field>
        <Button variant="primary" onClick={save}>Opslaan</Button>
      </div>
      <Field label="Notitie" htmlFor={'ak-n-' + v.ticker} className="" style={{ marginTop: 10 }}>
        <Textarea id={'ak-n-' + v.ticker} rows={2} value={note} onChange={e => setNote(e.target.value)} />
      </Field>
      {state && <div className="ak-meta" style={{ marginTop: 6 }}>{state}</div>}
    </section>
  );
}

Object.assign(window, { AandelenScreen });
