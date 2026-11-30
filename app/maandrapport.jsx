// Plan › Maandrapport: per maand een A4-rapport (PDF via de printfunctie) met de waarde aan het begin en eind,
// wat er is ingelegd en opgenomen, de groei of het verlies (excl. stortingen), per positie, een grafiek van de
// maand en alle transacties. Op de 1e van de maand verschijnt op Overzicht een melding dat het rapport klaarstaat.
// Bedragen komen uit dezelfde waardereeks als de grafieken (model.series); Vrij op rekening telt niet mee.

injectStyles('maandrapport', `
.mr-view { display: grid; gap: 16px; min-width: 0; }
.mr-bar { display: flex; gap: 10px; align-items: flex-end; flex-wrap: wrap; }
.mr-bar .field { min-width: 200px; }
.mr-note { font-size: 12.5px; color: var(--fg-muted); line-height: 1.5; }
.mr-chart { margin: 4px 0 0 32px; }
.mr-chart svg { display: block; width: 100%; height: auto; }
.mr-legend { display: flex; gap: 14px; font-size: 7.4pt; color: var(--mut); margin-top: 4px; }
.mr-legend i { display: inline-block; width: 12px; height: 0; border-top: 2px solid var(--acc); vertical-align: middle; margin-right: 5px; }
.mr-legend i.mr-net { border-top: 1.5px dashed #9aa3af; }
.mr-bars { display: grid; gap: 4px; margin-left: 32px; }
.mr-barrow { display: grid; grid-template-columns: minmax(110px, 170px) minmax(0, 1fr) 72px; gap: 10px; align-items: center; font-size: 8.4pt; }
.mr-barrow__track { position: relative; height: 9px; }
.mr-barrow__mid { position: absolute; left: 50%; top: -2px; bottom: -2px; border-left: 1px solid var(--rule2); }
.mr-barrow__fill { position: absolute; top: 0; height: 9px; border-radius: 2px; }
.mr-barrow .n { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.mr-tx td { font-size: 8.2pt; }
.mr-tx .mr-type { white-space: nowrap; }
.mr-hl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin: 2px 0 0 32px; }
.mr-hl > div { border: 1px solid var(--rule2); border-radius: 6px; padding: 8px 10px; break-inside: avoid; }
.mr-hl b { display: block; font-size: 10.5pt; margin-top: 2px; font-variant-numeric: tabular-nums; }
.mr-hl small { display: block; font-size: 7.3pt; color: var(--mut); }
@media screen and (max-width: 860px) {
  .mr-chart, .mr-bars, .mr-hl { margin-left: 0; }
  .mr-hl { grid-template-columns: minmax(0, 1fr); }
  .mr-barrow { grid-template-columns: minmax(90px, 120px) minmax(0, 1fr) 64px; }
}
/* melding op Overzicht */
.mr-banner { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.mr-banner__ic { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; background: var(--surface-2, rgba(0,0,0,.05)); flex-shrink: 0; }
.mr-banner__txt { flex: 1; min-width: 180px; }
.mr-banner__txt b { display: block; font-size: 14.5px; }
.mr-banner__txt span { font-size: 13px; color: var(--fg-muted); }
.mr-banner__act { display: flex; gap: 8px; }
`);

const MR_SEEN_PREF = 'maandrapportGezien';
const mrMonthKey = iso => String(iso).slice(0, 7);
function mrMonthEnd(key) { const [y, m] = key.split('-').map(Number); return `${key}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`; }
function mrPrevKey(key) { const [y, m] = key.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; }
function mrLabel(key, opts = {}) {
  const [y, m] = key.split('-').map(Number);
  const s = new Intl.DateTimeFormat('nl-NL', { month: 'long', ...(opts.noYear ? {} : { year: 'numeric' }) }).format(new Date(y, m - 1, 15));
  return opts.cap ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}
function mrIdx(dates, iso) {
  let lo = 0, hi = dates.length - 1, ans = -1;
  while (lo <= hi) { const k = (lo + hi) >> 1; if (dates[k] <= iso) { ans = k; lo = k + 1; } else hi = k - 1; }
  return ans;
}

const MR_TYPE_SIGN = { inleg: 1, opname: -1, dividend: 1, rente: 1, cashback: 1, kosten: -1 };

// Kern: alles voor één maand uit de waardereeks en de transacties.
function mrCompute(app, key) {
  const { model, state } = app;
  const series = model.series || {};
  const dates = series.dates || [];
  const today = todayIsoLocal();
  const m0 = `${key}-01`, mEnd = mrMonthEnd(key);
  const open = mEnd >= today;
  const endIso = open ? today : mEnd;
  const prevEnd = addDaysIso(m0, -1);
  const i0 = mrIdx(dates, prevEnd), i1 = mrIdx(dates, endIso);
  const parties = (model.summaries || []).filter(s => s.party.id !== FIN_OVER_PARTY_ID);
  const allParties = model.allParties || parties.map(s => s.party);
  const pById = Object.fromEntries(allParties.map(p => [p.id, p]));
  const topOf = id => { const p = pById[id]; return p && p.postId ? p.postId : id; };
  const allTx = state.transactions || [];
  const t212Lnk = t212Linked(allTx);

  // Transacties in de maand (geen waarderingen of interne boekingen van Vrij op rekening)
  const txs = allTx.filter(t => t && t.date >= m0 && t.date <= mEnd && t.type !== 'waardering' && !isFinOverTx(t)
    && t.party !== FIN_OVER_PARTY_ID && !(t.party === STOCK_PARTY_ID && t212Lnk && !isT212ApiTx(t)))
    .filter(t => t.type === 'overboeking' || Math.abs(mrTxAmount(t) || 0) >= 0.005)
    .sort((a, b) => a.date.localeCompare(b.date) || String(a._t212At || '').localeCompare(String(b._t212At || '')));

  const rows = [];
  for (const s of parties) {
    const id = s.party.id;
    const v = series.byParty && series.byParty[id], n = series.netByParty && series.netByParty[id];
    if (!v || !n || i1 < 0) continue;
    const v0 = i0 >= 0 ? (v[i0] || 0) : 0, n0 = i0 >= 0 ? (n[i0] || 0) : 0;
    const v1 = v[i1] || 0, n1 = n[i1] || 0;
    let inflow = 0, outflow = 0;
    for (let i = Math.max(0, i0 + 1); i <= i1; i++) {
      const d = (n[i] || 0) - (i > 0 ? (n[i - 1] || 0) : 0);
      if (d > 0) inflow += d; else outflow -= d;
    }
    const flow = n1 - n0;
    const gain = (v1 - n1) - (v0 - n0);
    const base = v0 < 0.5 && flow > 0 ? flow : v0 + 0.5 * flow;
    const mine = txs.filter(t => topOf(t.party) === id || (t.type === 'overboeking' && topOf(t.toParty) === id));
    let income = 0, costs = 0;
    for (const t of mine) {
      costs += Math.max(0, +t.feeEur || 0);
      if (t.type === 'dividend' || t.type === 'rente' || t.type === 'cashback') income += txGross(t);
      if (t.type === 'kosten') costs += +t.amountEur || 0;
    }
    const active = Math.abs(v0) >= 0.5 || Math.abs(v1) >= 0.5 || inflow >= 0.5 || outflow >= 0.5 || mine.length > 0;
    if (!active) continue;
    rows.push({ id, party: s.party, name: s.party.name, sub: s.party.subtitle || s.party.category || '', start: v0, end: v1, inflow, outflow, flow, gain, base,
      pct: base > 0.5 ? gain / base * 100 : null, income, costs, txCount: mine.length });
  }
  rows.sort((a, b) => b.end - a.end);
  const sum = f => rows.reduce((a, r) => a + (f(r) || 0), 0);
  const T = { start: sum(r => r.start), end: sum(r => r.end), inflow: sum(r => r.inflow), outflow: sum(r => r.outflow), flow: sum(r => r.flow),
    gain: sum(r => r.gain), base: sum(r => r.base), income: sum(r => r.income), costs: sum(r => r.costs) };
  T.pct = T.base > 0.5 ? T.gain / T.base * 100 : null;
  T.koers = T.gain - T.income + T.costs;

  // Dagreeks van de maand (zonder Vrij op rekening) voor de grafiek
  const ids = rows.map(r => r.id);
  const chart = [];
  for (let i = Math.max(0, i0); i <= i1; i++) {
    let val = 0, net = 0;
    for (const id of ids) { val += series.byParty[id][i] || 0; net += series.netByParty[id][i] || 0; }
    chart.push({ date: dates[i], value: val, net });
  }
  if (chart.length) { const g0 = i0 >= 0 ? chart[0].value - chart[0].net : 0; chart.forEach(p => { p.gain = p.value - p.net - g0; }); }
  // Rest van het jaar (t/m deze maand) en vorige maand, ter vergelijking
  const gainBetween = (a, b) => {
    const ia = mrIdx(dates, a), ib = mrIdx(dates, b);
    if (ib < 0) return null;
    let g = 0;
    for (const id of ids) {
      const v = series.byParty[id], n = series.netByParty[id];
      g += ((v[ib] || 0) - (n[ib] || 0)) - (ia >= 0 ? (v[ia] || 0) - (n[ia] || 0) : 0);
    }
    return g;
  };
  const ytd = gainBetween(`${+key.slice(0, 4) - 1}-12-31`, endIso);
  const pk = mrPrevKey(key);
  const prevGain = mrIdx(dates, mrMonthEnd(pk)) >= 0 ? gainBetween(addDaysIso(`${pk}-01`, -1), mrMonthEnd(pk)) : null;

  const typeCount = {};
  txs.forEach(t => { typeCount[t.type] = (typeCount[t.type] || 0) + 1; });
  const withGain = rows.filter(r => Math.abs(r.gain) >= 0.5);
  const best = withGain.length ? withGain.reduce((m, r) => (r.gain > m.gain ? r : m), withGain[0]) : null;
  const worst = withGain.length ? withGain.reduce((m, r) => (r.gain < m.gain ? r : m), withGain[0]) : null;
  return { key, m0, mEnd, open, endIso, today, rows, T, txs, chart, ytd, prevGain, prevKey: pk, typeCount, best, worst, hasData: i1 >= 0 && rows.length > 0,
    partyName: id => { const p = pById[id]; if (!p) return id || '?'; const post = p.postId ? pById[p.postId] : null; return post ? `${post.name} · ${p.name}` : p.name; },
    partyOf: id => pById[topOf(id)] || pById[id] || null };
}

// Lijngrafiek van de maand: groei sinds het begin van de maand, excl. inleg en opnames (nul = beginstand)
function MrChart({ pts }) {
  if (!pts || pts.length < 2) return <p className="jr-muted" style={{ marginLeft: 32 }}>Te weinig gegevens voor een grafiek.</p>;
  const W = 700, H = 190, padL = 56, padR = 8, padT = 10, padB = 24;
  const vals = pts.map(p => p.gain).concat([0]);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const span = Math.max(20, hi - lo); lo -= span * 0.1; hi += span * 0.1;
  const x = i => padL + (i / (pts.length - 1)) * (W - padL - padR);
  const y = v => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB);
  const line = k => pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join('');
  const area = `${line('gain')}L${x(pts.length - 1).toFixed(1)},${y(0).toFixed(1)}L${x(0).toFixed(1)},${y(0).toFixed(1)}Z`;
  const raw = (hi - lo) / 4, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const stepV = [1, 2, 2.5, 5, 10].map(f => f * mag).find(v => v >= raw) || raw;
  const ticks = [];
  for (let t = Math.ceil(lo / stepV) * stepV; t <= hi + 1e-9; t += stepV) ticks.push(Math.abs(t) < 1e-9 ? 0 : t);
  const step = Math.max(1, Math.round(pts.length / 6));
  const up = pts[pts.length - 1].gain >= 0;
  const col = up ? '#1d6b3c' : '#b42318';
  return (
    <div className="mr-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Waarde in deze maand">
        {ticks.map((t, i) => (
          <g key={i}><line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#e4e7ec" strokeWidth="1" />
            <text x={padL - 6} y={y(t) + 3} textAnchor="end" fontSize="9" fill="#6b7280">{fmtMoney(t, { sign: true })}</text></g>
        ))}
        {pts.map((p, i) => (i % step === 0 || i === pts.length - 1) ? (
          <text key={p.date} x={x(i)} y={H - 7} textAnchor={i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'} fontSize="9" fill="#6b7280">{fmtDateShort(p.date)}</text>
        ) : null)}
        <line x1={padL} x2={W - padR} y1={y(0)} y2={y(0)} stroke="#9aa3af" strokeWidth="1" strokeDasharray="4 3" />
        <path d={area} fill={col} opacity="0.10" />
        <path d={line('gain')} fill="none" stroke={col} strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <div className="mr-legend"><span><i style={{ borderTopColor: col }} />Groei sinds begin van de maand (excl. inleg en opnames)</span><span><i className="mr-net" />Beginstand</span></div>
    </div>
  );
}

function mrTxAmount(t) {
  if (t.type === 'overboeking') return null;
  const a = t.type === 'koop' || t.type === 'verkoop' || t.type === 'dividend' || t.type === 'cashback' ? txGross(t) : (+t.amountEur || 0);
  const sign = MR_TYPE_SIGN[t.type];
  return sign ? sign * Math.abs(a) : a;
}
function mrTxDesc(t, rep) {
  const parts = [];
  if (isBankSyncTx(t)) parts.push('Saldo bijgewerkt vanuit de bank');
  if (t.type === 'overboeking' && t.toParty) parts.push(`naar ${rep.partyName(t.toParty)}`);
  if (t.instrument) parts.push(t.instrument);
  if (+t.quantity > 0) parts.push(fmtQty(+t.quantity) + (dtTxPrice(t) > 0 ? ` × ${fmtMoney(dtTxPrice(t), { decimals: 2 })}` : ''));
  if (+t.feeEur > 0) parts.push(`kosten ${fmtMoney(+t.feeEur, { decimals: 2 })}`);
  const note = String(t.note || '').replace(/T212:\S+/g, '').split('·').map(x => x.trim())
    .filter(x => x && !/^(IOS|ANDROID|WEB|API)$/i.test(x)).map(x => (/^AUTOINVEST$/i.test(x) ? 'Autoinvest' : x)).join(' · ');
  if (note && !isBankSyncTx(t) && note.length <= 70) parts.push(note);
  return parts.join(' · ');
}

// Kleine automatische aankopen (Autoinvest/Pie van Trading 212) per dag samen op één regel.
function mrTxRows(txs) {
  const out = [], groups = new Map();
  for (const t of txs) {
    const auto = (t.type === 'koop' || t.type === 'verkoop') && /AUTOINVEST/i.test(String(t.note || ''));
    if (!auto) { out.push({ t }); continue; }
    const k = `${t.date}|${t.party}|${t.type}`;
    let g = groups.get(k);
    if (!g) { g = { group: true, date: t.date, party: t.party, type: t.type, items: [], id: 'g-' + k }; groups.set(k, g); out.push(g); }
    g.items.push(t);
  }
  return out.map(r => (r.group && r.items.length === 1 ? { t: r.items[0] } : r));
}
const mrMoney2 = (v, sign) => fmtMoney(v, { decimals: 2, sign: !!sign });

function MrDocument({ rep }) {
  const K = mrLabel(rep.key, { cap: true });
  const made = fmtDateLong(rep.today);
  const T = rep.T;
  const M = v => (v == null ? '—' : fmtMoney(v));
  const S = v => (v == null ? '—' : fmtMoney(v, { sign: true }));
  const P = v => (v == null ? '' : `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1).replace('.', ',')}%`);
  const startLbl = `Waarde ${fmtDateLong(addDaysIso(rep.m0, -1))}`;
  const endLbl = rep.open ? `Waarde ${fmtDateLong(rep.endIso)}` : `Waarde ${fmtDateLong(rep.mEnd)}`;
  const maxAbs = Math.max(1, ...rep.rows.map(r => Math.abs(r.gain)));
  const typeLabel = Object.fromEntries((TX_TYPES || []).map(t => [t.key, t.label]));
  const LL = ({ party, name }) => <span className="jr-l">{party ? <JrLogo party={party} small /> : null}{name}</span>;
  const tc = rep.typeCount;
  const txSummary = ['inleg', 'opname', 'koop', 'verkoop', 'dividend', 'rente', 'kosten', 'overboeking', 'cashback']
    .filter(k => tc[k]).map(k => `${tc[k]}× ${(typeLabel[k] || k).toLowerCase()}`).join(', ');

  return (
    <article className="jr-paper" aria-label={`Maandrapport ${mrLabel(rep.key)}`}>
      <div className="jr-top"><span>Persoonlijke administratie · Beleggingen</span><span>Vertrouwelijk</span></div>
      <h1 className="jr-title">Maandrapport <span>{K}</span></h1>
      <p className="jr-lede">Transacties, inleg en opnames, en de groei van je beleggingen in {mrLabel(rep.key, { noYear: true })}</p>
      <dl className="jr-meta">
        <div><dt>Periode</dt><dd>{fmtDateLong(rep.m0)} – {fmtDateLong(rep.open ? rep.endIso : rep.mEnd)}</dd></div>
        <div><dt>Posities</dt><dd>{rep.rows.length}</dd></div>
        <div><dt>Opgesteld</dt><dd>{made}</dd></div>
        <div><dt>Status</dt><dd className={rep.open ? 'jr-state' : 'jr-state jr-state--ok'}>{rep.open ? 'Maand loopt nog' : 'Maand afgesloten'}</dd></div>
      </dl>

      <div className="jr-sum">
        <div><div className="jr-lbl">{startLbl}</div><div className="jr-sum__v">{M(T.start)}</div><div className="jr-sum__s">begin van de maand</div></div>
        <div><div className="jr-lbl">Ingelegd / opgenomen</div><div className="jr-sum__v">{S(T.flow)}</div><div className="jr-sum__s">{fmtMoney(T.inflow)} in · {fmtMoney(T.outflow)} uit</div></div>
        <div><div className="jr-lbl">{endLbl}</div><div className="jr-sum__v">{M(T.end)}</div><div className="jr-sum__s">{rep.open ? 'stand van vandaag' : 'einde van de maand'}</div></div>
        <div><div className="jr-lbl">{T.gain >= 0 ? 'Groei' : 'Verlies'}</div><div className="jr-sum__v">{jrSigned(T.gain)}</div><div className="jr-sum__s">{T.pct != null ? `${P(T.pct)} · ` : ''}excl. inleg en opnames</div></div>
      </div>

      <header className="jr-part">
        <span className="jr-part__no">Deel 1</span><h2>Groei van de maand</h2>
        <p>Hoe je vermogen in {mrLabel(rep.key, { noYear: true })} veranderde: wat je erbij stortte of eruit haalde, en wat de beleggingen zelf opleverden.</p>
      </header>

      <section className="jr-sec">
        <h3><span className="jr-num">1.1</span>Verloop van de waarde</h3>
        <MrChart pts={rep.chart} />
      </section>

      <section className="jr-sec">
        <h3><span className="jr-num">1.2</span>Vermogensontwikkeling</h3>
        <div className="jr-block"><JrLedger rows={[
          { k: 'sum', l: startLbl, b: M(T.start) },
          { k: 'head', l: 'Geldstromen', b: S(T.flow) },
          { k: 'sub', lvl: 1, l: 'Ingelegd', note: 'stortingen en aankopen met nieuw geld', a: fmtMoney(T.inflow, { sign: true }) },
          { k: 'sub', lvl: 1, l: 'Opgenomen', note: 'opnames en verkopen naar je rekening', a: fmtMoney(-T.outflow) },
          { k: 'head', l: T.gain >= 0 ? 'Groei' : 'Verlies', note: T.pct != null ? P(T.pct) : null, b: jrSigned(T.gain) },
          { k: 'sub', lvl: 1, l: 'Koers- en waardeverandering', a: S(T.koers) },
          { k: 'sub', lvl: 1, l: 'Dividend, rente en cashback', a: S(T.income) },
          { k: 'sub', lvl: 1, l: 'Kosten', a: T.costs > 0.005 ? fmtMoney(-T.costs, { decimals: 2 }) : M(0) },
          { k: 'total', l: endLbl, b: M(T.end) },
        ]} /></div>
        <div className="mr-hl" style={{ marginTop: 12 }}>
          <div><small>Vorige maand ({mrLabel(rep.prevKey, { noYear: true })})</small><b>{rep.prevGain == null ? '—' : jrSigned(rep.prevGain)}</b><small>groei excl. inleg</small></div>
          <div><small>Dit jaar t/m {mrLabel(rep.key, { noYear: true })}</small><b>{rep.ytd == null ? '—' : jrSigned(rep.ytd)}</b><small>groei excl. inleg</small></div>
          <div><small>Beste / slechtste positie</small><b>{rep.best ? <>{rep.best.name} {jrSigned(rep.best.gain)}</> : '—'}</b><small>{rep.worst && rep.worst !== rep.best ? <>{rep.worst.name} {fmtMoney(rep.worst.gain, { sign: true })}</> : ' '}</small></div>
        </div>
      </section>

      <header className="jr-part">
        <span className="jr-part__no">Deel 2</span><h2>Per positie</h2>
        <p>Begin- en eindwaarde, geld erin en eruit, en de groei of het verlies per positie (excl. inleg en opnames).</p>
      </header>

      <section className="jr-sec">
        <h3><span className="jr-num">2.1</span>Overzicht</h3>
        <div className="jr-twrap"><table className="jr-t">
          <thead><tr><th>Positie</th><th className="n">Begin</th><th className="n">Ingelegd</th><th className="n">Opgenomen</th><th className="n">Eind</th><th className="n">Groei</th><th className="n">%</th></tr></thead>
          <tbody>{rep.rows.map(r => (
            <tr key={r.id}>
              <td><div className="jr-asset-cell"><JrLogo party={r.party} /><div><b>{r.name}</b>{r.sub ? <small>{r.sub}</small> : null}</div></div></td>
              <td className="n">{M(r.start)}</td>
              <td className="n">{r.inflow >= 0.5 ? fmtMoney(r.inflow, { sign: true }) : '—'}</td>
              <td className="n">{r.outflow >= 0.5 ? fmtMoney(-r.outflow) : '—'}</td>
              <td className="n">{M(r.end)}</td>
              <td className="n">{jrSigned(r.gain)}</td>
              <td className="n jr-muted">{r.pct == null ? '' : P(r.pct)}</td>
            </tr>))}
          </tbody>
          <tfoot><tr><td>Totaal</td><td className="n">{M(T.start)}</td><td className="n">{fmtMoney(T.inflow, { sign: true })}</td><td className="n">{fmtMoney(-T.outflow)}</td><td className="n">{M(T.end)}</td><td className="n">{jrSigned(T.gain)}</td><td className="n">{T.pct == null ? '' : P(T.pct)}</td></tr></tfoot>
        </table></div>
      </section>

      <section className="jr-sec">
        <h3><span className="jr-num">2.2</span>Groei per positie</h3>
        <div className="mr-bars">{rep.rows.filter(r => Math.abs(r.gain) >= 0.5).sort((a, b) => b.gain - a.gain).map(r => {
          const w = Math.abs(r.gain) / maxAbs * 50;
          return (
            <div className="mr-barrow" key={r.id}>
              <LL party={r.party} name={r.name} />
              <div className="mr-barrow__track"><span className="mr-barrow__mid" />
                <span className="mr-barrow__fill" style={{ left: r.gain >= 0 ? '50%' : `${50 - w}%`, width: `${Math.max(0.5, w)}%`, background: r.gain >= 0 ? '#1d6b3c' : '#b42318' }} /></div>
              <span className="n">{jrSigned(r.gain)}</span>
            </div>);
        })}</div>
      </section>

      <header className="jr-part jr-part--break">
        <span className="jr-part__no">Deel 3</span><h2>Transacties</h2>
        <p>{rep.txs.length ? `${rep.txs.length} boekingen in ${mrLabel(rep.key, { noYear: true })}: ${txSummary}. Automatische aankopen (Autoinvest) staan per dag samen.` : `Geen boekingen in ${mrLabel(rep.key, { noYear: true })}.`}</p>
      </header>

      <section className="jr-sec">
        {rep.txs.length > 0 && (
          <div className="jr-twrap"><table className="jr-t mr-tx">
            <thead><tr><th>Datum</th><th>Positie</th><th>Soort</th><th>Omschrijving</th><th className="n">Bedrag</th></tr></thead>
            <tbody>{mrTxRows(rep.txs).map(r => {
              if (r.group) {
                const tot = r.items.reduce((a, t) => a + txGross(t), 0);
                const names = [...new Set(r.items.map(t => String(t.instrument || '').replace(/\..*$/, '')).filter(Boolean))];
                return (
                  <tr key={r.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmtDateShort(r.date)}</td>
                    <td><LL party={rep.partyOf(r.party)} name={rep.partyName(r.party)} /></td>
                    <td className="mr-type">{typeLabel[r.type] || r.type}</td>
                    <td className="jr-muted">Autoinvest · {r.items.length} {r.type === 'koop' ? 'aankopen' : 'verkopen'}: {names.slice(0, 12).join(', ')}{names.length > 12 ? ` en ${names.length - 12} meer` : ''}</td>
                    <td className="n">{mrMoney2(tot)}</td>
                  </tr>);
              }
              const t = r.t;
              const amt = mrTxAmount(t);
              const sign = MR_TYPE_SIGN[t.type];
              return (
                <tr key={t.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtDateShort(t.date)}</td>
                  <td><LL party={rep.partyOf(t.party)} name={rep.partyName(t.party)} /></td>
                  <td className="mr-type">{typeLabel[t.type] || t.type}</td>
                  <td className="jr-muted">{mrTxDesc(t, rep)}</td>
                  <td className="n">{amt == null ? '—' : sign ? <span className={amt < 0 ? 'jr-neg' : 'jr-pos'}>{mrMoney2(amt, true)}</span> : mrMoney2(amt)}</td>
                </tr>);
            })}</tbody>
          </table></div>
        )}
      </section>

      <section className="jr-sec">
        <h3><span className="jr-num">3.1</span>Toelichting</h3>
        <ul className="jr-fine jr-notes">
          <li>Groei = eindwaarde − beginwaarde − (ingelegd − opgenomen). Geld dat je stort of opneemt telt dus niet als winst of verlies.</li>
          <li>Ingelegd en opgenomen volgen uit de geldstromen per positie per dag. Een overboeking tussen twee eigen posities telt bij de ene als opname en bij de andere als inleg.</li>
          <li>Koers- en waardeverandering = groei − dividend, rente en cashback + kosten. Waarden komen uit beurskoersen, de NAV van fondsen (tussen de weekkoersen van Meesman een schatting), crypto- en edelmetaalkoersen in euro.</li>
          <li>Vrij op rekening (je betaalrekening uit het Financieel Systeem) staat niet in dit rapport.{rep.open ? ' De maand loopt nog: de eindstand is die van vandaag.' : ''}</li>
        </ul>
      </section>
      <footer className="jr-foot"><span>Maandrapport {mrLabel(rep.key)}</span><span>Opgesteld op {made}</span></footer>
    </article>
  );
}

function mrExportPdf(key) {
  const title = `Maandrapport ${mrLabel(key)}`;
  const old = document.title;
  document.title = title;
  const h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.investerenPrint;
  try { if (h) h.postMessage({ title }); else window.print(); } finally { setTimeout(() => { document.title = old; }, 1500); }
}

// Maanden met gegevens, nieuwste eerst (lopende maand bovenaan).
function mrMonths(app) {
  const dates = (app.model && app.model.series && app.model.series.dates) || [];
  if (!dates.length) return [];
  const first = mrMonthKey(dates[0]), cur = mrMonthKey(todayIsoLocal());
  const out = [];
  for (let k = cur; k >= first; k = mrPrevKey(k)) { out.push(k); if (out.length > 120) break; }
  return out;
}
// Rapport van vorige maand nog niet bekeken? (per apparaat)
function mrUnseen(app) {
  const prev = mrPrevKey(mrMonthKey(todayIsoLocal()));
  const seen = (app.prefs && app.prefs[MR_SEEN_PREF]) || '';
  if (seen >= prev) return null;
  const dates = (app.model && app.model.series && app.model.series.dates) || [];
  if (!dates.length || dates[0] > mrMonthEnd(prev)) return null;
  return prev;
}

function MaandrapportView({ app }) {
  const months = useMemo(() => mrMonths(app), [app.model]);
  const cur = mrMonthKey(todayIsoLocal());
  const fromHash = (() => { const m = /[?&]m=(\d{4}-\d{2})/.exec(window.location.hash || ''); return m ? m[1] : null; })();
  const [key, setKey] = useState(() => (fromHash && months.includes(fromHash) ? fromHash : (months.includes(mrPrevKey(cur)) ? mrPrevKey(cur) : months[0] || cur)));
  const rep = useMemo(() => mrCompute(app, key), [app.model, app.state, key]);
  // Bekeken: de melding op Overzicht verdwijnt.
  useEffect(() => {
    const prev = mrPrevKey(cur);
    if (key === prev && ((app.prefs && app.prefs[MR_SEEN_PREF]) || '') < prev) app.setPrefs({ [MR_SEEN_PREF]: prev });
  }, [key]); // eslint-disable-line
  return (
    <div className="mr-view">
      <Card title="Maandrapport" meta="Inleg, opnames, groei en transacties per maand">
        <div className="mr-bar">
          <Field label="Maand" htmlFor="mr-month">
            <Select id="mr-month" value={key} onChange={e => setKey(e.target.value)} data-testid="mr-month">
              {months.map(k => <option key={k} value={k}>{mrLabel(k, { cap: true })}{k === cur ? ' (lopend)' : ''}</option>)}
            </Select>
          </Field>
          <Button variant="primary" icon="download" onClick={() => mrExportPdf(key)} data-testid="mr-export">Exporteer als PDF</Button>
        </div>
        <div className="mr-note" style={{ marginTop: 8 }}>Kies in het printvenster <b>Bewaar als PDF</b>. Op de 1e van elke maand staat het rapport van de vorige maand klaar op Overzicht.</div>
      </Card>
      <div className="jr-preview" data-testid="mr-preview">
        {rep.hasData ? <MrDocument rep={rep} /> : <Card><div className="mr-note">Geen gegevens voor {mrLabel(key)}.</div></Card>}
      </div>
      {rep.hasData && ReactDOM.createPortal(<div className="jr-printroot"><MrDocument rep={rep} /></div>, document.body)}
    </div>
  );
}

// Melding op Overzicht: vanaf de 1e van de maand, tot je het rapport hebt bekeken of de melding wegklikt.
function MrBanner({ app }) {
  const key = mrUnseen(app);
  const rep = useMemo(() => (key ? mrCompute(app, key) : null), [key, app.model, app.state]);
  if (!key || !rep || !rep.hasData) return null;
  const T = rep.T;
  return (
    <Card padding={app.isMobile ? 14 : 16} data-testid="mr-banner">
      <div className="mr-banner">
        <span className="mr-banner__ic"><Icon name="file-text" size={18} /></span>
        <div className="mr-banner__txt">
          <b>Je maandrapport van {mrLabel(key, { noYear: true })} staat klaar</b>
          <span>{T.gain >= 0 ? 'Groei' : 'Verlies'} {app.prefs && app.prefs.privacy ? '€ •••••' : fmtMoney(T.gain, { sign: true })}{T.pct != null ? ` (${T.pct >= 0 ? '+' : '−'}${Math.abs(T.pct).toFixed(1).replace('.', ',')}%)` : ''} · ingelegd {app.prefs && app.prefs.privacy ? '€ •••••' : fmtMoney(T.inflow)} · opgenomen {app.prefs && app.prefs.privacy ? '€ •••••' : fmtMoney(T.outflow)} · {rep.txs.length} transacties</span>
        </div>
        <div className="mr-banner__act">
          <Button variant="ghost" size="sm" onClick={() => app.setPrefs({ [MR_SEEN_PREF]: key })}>Later</Button>
          <Button variant="primary" size="sm" icon="file-text" onClick={() => app.navigate(`/plan/maand?m=${key}`)} data-testid="mr-open">Bekijken</Button>
        </div>
      </div>
    </Card>
  );
}

Object.assign(window, { MaandrapportView, MrBanner, mrCompute, mrUnseen });
