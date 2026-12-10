/* Scores voor de tab Aandelen: kwaliteitsscore, koopscore en samen (alle drie 1–5).
 * Eén bron voor de app (window.AkScoring) en voor scripts/aandelen.mjs (leest dit bestand in).
 * Elke score is een gewogen gemiddelde van criteria uit de volledige analyse; ontbreekt een
 * criterium (bijv. bij een oude analyse), dan tellen de overige criteria naar verhouding zwaarder.
 * Hot = score samen ≥ HOT_GRENS en door beide harde eisen (duurzaamheid, AI/quantum).
 */
(function (root) {
  var HOT_GRENS = 4.0;
  var r1 = function (x) { return Math.round(x * 10) / 10; };
  var r2 = function (x) { return Math.round(x * 100) / 100; };
  var clamp = function (v) { return Math.min(5, Math.max(1, v)); };
  var num = function (x) { return typeof x === 'number' && isFinite(x) ? x : null; };
  var OORDEEL = { goed: 5, neutraal: 3, zwak: 1 };
  var pct = function (x) { return (x >= 0 ? '+' : '−') + Math.abs(Math.round(x)) + '%'; };
  var nl = function (x, d) { return String(Math.round(x * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).replace('.', ','); };

  function avgOordeel(list) {
    var s = 0, n = 0, cnt = { goed: 0, neutraal: 0, zwak: 0 };
    list.forEach(function (o) { if (OORDEEL[o] != null) { s += OORDEEL[o]; n++; cnt[o]++; } });
    return n ? { v: s / n, n: n, cnt: cnt } : null;
  }
  function cntTxt(c) { return c.goed + ' goed, ' + c.neutraal + ' neutraal, ' + c.zwak + ' zwak'; }

  // ---- Kwaliteitsscore: hoe goed is het bedrijf -------------------------------------------
  var KWALITEIT = [
    { key: 'bedrijfsvoering', groep: 'Bedrijf', label: 'Bedrijfsvoering', w: 10, wat: 'Oordeel van de analist (1–5) over het verdienmodel, de concurrentiepositie en de uitvoering.' },
    { key: 'moat', groep: 'Bedrijf', label: 'Moat (voorsprong)', w: 10, wat: 'Breed = 5, smal = 3,5, geen = 1,5; sterker wordend +0,5, zwakker wordend −0,75.' },
    { key: 'management', groep: 'Bedrijf', label: 'Management', w: 5, wat: 'Sterk = 5, redelijk = 3, zwak = 1,5; +0,25 als bestuur/oprichters ≥ 5% van de aandelen hebben.' },
    { key: 'toekomst', groep: 'Bedrijf', label: 'Toekomst', w: 15, wat: 'Oordeel van de analist (1–5): groeimarkt en groeimotor voor 10 jaar, guidance.' },
    { key: 'financieel', groep: 'Cijfers', label: 'Financiële kwaliteit', w: 10, wat: 'Oordeel van de analist (1–5) over groei, marges, ROIC, kasstroom en balans.' },
    { key: 'kerncijfers', groep: 'Cijfers', label: 'Kerncijfers', w: 15, wat: 'Alle kengetallen behalve waardering (groei, winstgevendheid, kasstroom, balans, aandeelhouders): goed = 5, neutraal = 3, zwak = 1, gemiddeld.' },
    { key: 'toetsen', groep: 'Cijfers', label: 'Kwaliteitstoetsen', w: 10, wat: 'Piotroski F (0–9 → 1–5), Altman Z, Beneish M en accruals (goed = 5, neutraal = 3, zwak = 1), gemiddeld.' },
    { key: 'nieuws', groep: 'Nieuws', label: 'Nieuws', w: 5, wat: 'Berichten van de laatste 12 maanden: positief = 5, neutraal = 3, negatief = 1, gemiddeld.' },
    { key: 'duurzaamheid', groep: 'Eisen', label: 'Duurzaamheid', w: 10, wat: 'Oordeel van de analist (1–5); valt het bedrijf af op de harde eis, dan is dit 1 of 2.' },
    { key: 'aiq', groep: 'Eisen', label: 'AI-/quantumbestendig', w: 10, wat: 'Oordeel van de analist (1–5): blijft het verdienmodel 10+ jaar overeind?' },
  ];

  function kwaliteitCrit(c) {
    var sc = c.scores || {}, f = c.fundamentals || {}, bv = f.bedrijfsvoering || {}, out = {};
    var oud = num(sc.kwaliteit);
    out.bedrijfsvoering = num(sc.bedrijfsvoering) != null ? { v: sc.bedrijfsvoering, d: 'Oordeel analist' } : oud != null ? { v: oud, d: 'Uit de oude kwaliteitsscore' } : null;
    out.financieel = num(sc.financieel) != null ? { v: sc.financieel, d: 'Oordeel analist' } : oud != null ? { v: oud, d: 'Uit de oude kwaliteitsscore' } : null;
    out.toekomst = num(sc.toekomst) != null ? { v: sc.toekomst, d: 'Oordeel analist' } : null;
    out.duurzaamheid = num(sc.duurzaamheid) != null ? { v: sc.duurzaamheid, d: 'Oordeel analist' } : null;
    out.aiq = num(sc.aiq) != null ? { v: sc.aiq, d: 'Oordeel analist' + (c.aiq && c.aiq.risk ? ' (risico ' + c.aiq.risk + ')' : '') } : null;
    var m = bv.moat;
    if (m && m.sterkte) {
      var base = { breed: 5, smal: 3.5, geen: 1.5 }[m.sterkte];
      if (base != null) {
        var adj = m.trend === 'sterker' ? 0.5 : m.trend === 'zwakker' ? -0.75 : 0;
        out.moat = { v: clamp(base + adj), d: m.sterkte + (m.trend ? ', ' + m.trend : '') };
      }
    }
    var mg = bv.management;
    if (mg && mg.oordeel) {
      var mb = { sterk: 5, redelijk: 3, zwak: 1.5 }[mg.oordeel];
      if (mb != null) {
        var ins = num(mg.insiderPct) != null && mg.insiderPct >= 5;
        out.management = { v: clamp(mb + (ins ? 0.25 : 0)), d: mg.oordeel + (num(mg.insiderPct) != null ? ', insiders ' + nl(mg.insiderPct, 1) + '%' : '') };
      }
    }
    var cij = (f.cijfers || []).filter(function (x) { return x && !/waardering/i.test(x.groep || ''); });
    var ac = avgOordeel(cij.map(function (x) { return x.oordeel; }));
    if (ac) out.kerncijfers = { v: ac.v, d: ac.n + ' kengetallen: ' + cntTxt(ac.cnt) };
    var t = f.toetsen || {}, tv = [], td = [];
    if (t.piotroski && num(t.piotroski.waarde) != null) { tv.push(1 + (4 * Math.min(9, Math.max(0, t.piotroski.waarde))) / 9); td.push('Piotroski ' + t.piotroski.waarde + '/9'); }
    [['altmanZ', 'Altman Z'], ['beneishM', 'Beneish M'], ['accruals', 'accruals']].forEach(function (p) {
      var x = t[p[0]];
      if (x && num(x.waarde) != null && OORDEEL[x.oordeel] != null) { tv.push(OORDEEL[x.oordeel]); td.push(p[1] + ' ' + x.oordeel); }
    });
    if (tv.length) out.toetsen = { v: tv.reduce(function (a, b) { return a + b; }, 0) / tv.length, d: td.join(', ') };
    var nw = (f.nieuws || []).map(function (x) { return x && ({ positief: 'goed', neutraal: 'neutraal', negatief: 'zwak' })[x.impact]; });
    var an = avgOordeel(nw);
    if (an) out.nieuws = { v: an.v, d: an.n + ' berichten: ' + an.cnt.goed + ' positief, ' + an.cnt.neutraal + ' neutraal, ' + an.cnt.zwak + ' negatief' };
    return out;
  }

  // ---- Koopscore: hoe aantrekkelijk is de koers nu ----------------------------------------
  var KOOP = [
    { key: 'koopgrens', label: 'Koers t.o.v. koopgrens', w: 40, wat: '15% of meer onder de koopgrens = 5, op de koopgrens = 4, op de gewogen waarde = 2,5, 40% of meer erboven = 1; daartussen gelijkmatig.' },
    { key: 'methoden', label: 'Waarderingsmethoden', w: 25, wat: 'Per toegepaste methode: waarde t.o.v. de koers, +30% of meer = 5, gelijk = 3, −30% of minder = 1; gewogen met het gewicht van de methode.' },
    { key: 'bandbreedte', label: 'Plek in de bandbreedte', w: 15, wat: 'Koers op of onder de lage waarde = 5, op de gewogen waarde = 3, op of boven de hoge waarde = 1.' },
    { key: 'neerwaarts', label: 'Neerwaarts risico', w: 10, wat: 'Pessimistisch scenario (bear) van de DCF t.o.v. de koers: bear ≥ koers = 5, 25% lager = 3, 50% lager = 1.' },
    { key: 'multiples', label: 'Waarderingskengetallen', w: 10, wat: 'K/W, EV/EBITDA, K/VKS, K/B t.o.v. sector en historie: goed (goedkoop) = 5, neutraal = 3, zwak (duur) = 1.' },
  ];

  function koopgrensScore(price, kg, fair) {
    if (!(price > 0) || (!(kg > 0) && !(fair > 0))) return null;
    if (kg > 0) {
      var r = price / kg;
      if (r <= 1) return clamp(4 + (1 - r) / 0.15);
      var rf = fair > kg ? fair / kg : 1.33;
      if (r <= rf) return clamp(4 - (1.5 * (r - 1)) / (rf - 1));
      return clamp(2.5 - (1.5 * (r / rf - 1)) / 0.4);
    }
    return clamp(3 + ((fair / price - 1) * 100) / 20);
  }

  function koopCrit(c, price, kg) {
    var out = {}, fair = c.fair || {}, f = c.fundamentals || {};
    if (!(price > 0)) return out;
    var ks = koopgrensScore(price, kg, fair.mid);
    if (ks != null) out.koopgrens = { v: ks, d: kg > 0 ? 'koers ' + pct((price / kg - 1) * 100) + ' t.o.v. koopgrens' + (fair.mid > 0 ? ', ' + pct((price / fair.mid - 1) * 100) + ' t.o.v. gewogen waarde' : '') : 'geen koopgrens; gewogen waarde ' + pct((fair.mid / price - 1) * 100) + ' t.o.v. koers' };
    var ms = (c.methods || []).filter(function (m) { return m && m.applied !== false && num(m.value) > 0 && m.weight !== 0; });
    if (ms.length) {
      var s = 0, w = 0, on = 0, red = 0, ov = 0;
      ms.forEach(function (m) {
        var u = m.value / price - 1, wt = num(m.weight) > 0 ? m.weight : 1;
        s += clamp(3 + (u * 100) / 15) * wt; w += wt;
        if (u > 0.15) on++; else if (u < -0.15) ov++; else red++;
      });
      out.methoden = { v: s / w, d: ms.length + ' methoden: ' + on + ' ondergewaardeerd, ' + red + ' redelijk, ' + ov + ' overgewaardeerd' };
    }
    if (fair.low > 0 && fair.high > fair.low && fair.mid > 0) {
      var b;
      if (price <= fair.low) b = 5;
      else if (price >= fair.high) b = 1;
      else if (price <= fair.mid) b = 5 - (2 * (price - fair.low)) / Math.max(1e-9, fair.mid - fair.low);
      else b = 3 - (2 * (price - fair.mid)) / Math.max(1e-9, fair.high - fair.mid);
      out.bandbreedte = { v: clamp(b), d: price <= fair.low ? 'onder de lage waarde' : price >= fair.high ? 'boven de hoge waarde' : price <= fair.mid ? 'tussen lage en gewogen waarde' : 'tussen gewogen en hoge waarde' };
    }
    var dcf = (c.methods || []).filter(function (m) { return m && num(m.bear) > 0 && m.applied !== false; });
    var pick = dcf.filter(function (m) { return /dcf|fcff/i.test(m.key || ''); })[0] || dcf[0];
    if (pick) out.neerwaarts = { v: clamp(1 + (4 * (pick.bear / price - 0.5)) / 0.5), d: 'bear ' + (pick.name || pick.key) + ' ' + pct((pick.bear / price - 1) * 100) + ' t.o.v. koers' };
    var wc = (f.cijfers || []).filter(function (x) { return x && /waardering/i.test(x.groep || ''); });
    var aw = avgOordeel(wc.map(function (x) { return x.oordeel; }));
    if (aw) out.multiples = { v: aw.v, d: aw.n + ' kengetallen: ' + cntTxt(aw.cnt) };
    return out;
  }

  function weigh(defs, crit) {
    var s = 0, w = 0, rows = defs.map(function (p) {
      var x = crit[p.key];
      if (x && num(x.v) != null) { s += x.v * p.w; w += p.w; }
      return { key: p.key, label: p.label, groep: p.groep, w: p.w, wat: p.wat, v: x && num(x.v) != null ? r1(x.v) : null, d: x ? x.d : null };
    });
    rows.forEach(function (r) { r.wEff = r.v != null && w ? Math.round((r.w / w) * 1000) / 10 : 0; });
    return { score: w ? r2(s / w) : null, rows: rows, dekking: w };
  }

  /* c: bedrijf (scores, fundamentals, methods, fair, koopgrens, tests); price/kg: koers en koopgrens om mee te rekenen. */
  function calc(c, price, kg) {
    if (!c) return null;
    kg = kg > 0 ? kg : c.koopgrens;
    var K = weigh(KWALITEIT, kwaliteitCrit(c));
    var B = weigh(KOOP, koopCrit(c, price, kg));
    var samen = K.score != null && B.score != null ? r2(Math.sqrt(K.score * B.score)) : null;
    return { kwaliteitsscore: K.score, koopscore: B.score, samen: samen, kwaliteit: K, koop: B, hot: samen != null && samen >= HOT_GRENS && c.tests !== false };
  }

  /* Getallen om op te slaan bij c.scores (de deelscores van de analist blijven staan). */
  function scoresVoor(c, price, kg) {
    if (!c || !c.scores) return c && c.scores;
    var s = {}, k;
    for (k in c.scores) if (Object.prototype.hasOwnProperty.call(c.scores, k)) s[k] = c.scores[k];
    delete s.waardering;
    var fm = c.fair && c.fair.mid;
    s.margePct = fm > 0 && price > 0 ? r1((fm / price - 1) * 100) : null;
    if (num(s.bedrijfsvoering) != null && num(s.financieel) != null) s.kwaliteit = r1((s.bedrijfsvoering + s.financieel) / 2);
    var r = calc(c, price, kg);
    s.kwaliteitsscore = r.kwaliteitsscore;
    s.koopscore = r.koopscore;
    s.totaal = r.samen != null ? r.samen : r.kwaliteitsscore;
    return s;
  }

  // ---- dekking van de wereldlijst (app/aandelen-lijst.json) ----------------------------
  // Eén bedrijf kan meerdere noteringen in de lijst hebben (ADR + thuisbeurs, aandelenklassen): die tellen als één.
  // Samengevoegd op genormaliseerde naam als het land gelijk is of één van beide 'Europa' (kandidatenlijst) is.
  var NAAM_WEG = {};
  'inc incorporated corp corporation co company plc sa nv ag se ltd limited holding holdings group groep the koninklijke ab asa as spa oyj class a b adr'
    .split(' ').forEach(function (w) { NAAM_WEG[w] = 1; });
  function naamSleutel(n) {
    return String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\([^)]*\)/g, ' ')
      .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(function (w) { return w && !NAAM_WEG[w]; }).join(' ');
  }
  // lijst: rijen [ticker, naam, land, beurswaarde_mld, thema]; companies: object of array met {ticker, requestedAs, name}.
  // Geeft { totaal, gescreend, bedrijven: [{ nr, tickers, naam, land, mld, thema, gescreend: ticker|null }], buiten: [tickers] }
  // bedrijven staan op volgorde van de lijst (groot → klein); nr = positie (1-based) van de eerste notering.
  function lijstDekking(lijst, companies) {
    var groepen = [], perNaam = {}, perTicker = {};
    (lijst || []).forEach(function (r, i) {
      var key = naamSleutel(r[1]) || r[0], g = null;
      (perNaam[key] || []).some(function (x) { if (x.land === r[2] || x.land === 'Europa' || r[2] === 'Europa') { g = x; return true; } return false; });
      if (!g) {
        g = { nr: i + 1, tickers: [], naam: r[1], land: r[2], mld: r[3], thema: r[4] || null, gescreend: null, key: key };
        groepen.push(g); (perNaam[key] = perNaam[key] || []).push(g);
      } else if (g.land === 'Europa' && r[2] !== 'Europa') g.land = r[2];
      if (g.mld == null && r[3] != null) g.mld = r[3];
      if (!g.thema && r[4]) g.thema = r[4];
      g.tickers.push(r[0]); perTicker[String(r[0]).toUpperCase()] = g;
    });
    var comps = Array.isArray(companies) ? companies : Object.keys(companies || {}).map(function (k) { return companies[k]; });
    var buiten = [];
    comps.forEach(function (c) {
      if (!c || !c.ticker) return;
      var g = perTicker[String(c.ticker).toUpperCase()] || (c.requestedAs && perTicker[String(c.requestedAs).toUpperCase()]);
      if (!g) { var k = naamSleutel(c.name); g = k && perNaam[k] && perNaam[k][0]; }
      if (g) { if (!g.gescreend) g.gescreend = c.ticker; } else buiten.push(c.ticker);
    });
    var n = groepen.filter(function (g) { return g.gescreend; }).length;
    groepen.forEach(function (g) { delete g.key; });
    return { totaal: groepen.length, gescreend: n, bedrijven: groepen, buiten: buiten };
  }

  var api = { HOT_GRENS: HOT_GRENS, KWALITEIT: KWALITEIT, KOOP: KOOP, calc: calc, scoresVoor: scoresVoor, koopgrensScore: koopgrensScore,
    naamSleutel: naamSleutel, lijstDekking: lijstDekking };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AkScoring = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
