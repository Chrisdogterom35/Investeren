# Uitvoerformaat per bedrijf (JSON, UTF-8)

Schrijf precies één JSON-object naar het opgegeven bestand. Alle tekst in het Nederlands, kort en duidelijk.
Bedragen als getal (geen strings), in de handelsvaluta van het aandeel. Onbekend = null. Verzin nooit cijfers;
een eigen schatting krijgt het woord "schatting" in de bijbehorende tekst.

```json
{
  "ticker": "ASM.AS",               // Yahoo Finance-symbool
  "name": "ASM International",
  "sector": "Halfgeleiders – chipmachines",
  "country": "Nederland",          // land van hoofdkantoor
  "region": "Europa",              // "VS", "Europa", "Azië", "Canada", "Latijns-Amerika", "Oceanië" of "Afrika en Midden-Oosten"
  "currency": "EUR",               // EUR, USD, DKK, CHF, ...
  "companyType": "kwaliteit-groei", // "kwaliteit-groei" | "jonge-groei" | "cyclisch" | "volwassen-dividend" | "financieel" | "holding-vastgoed" | "biotech-pijplijn" | "turnaround" (bepaalt de methodekeuze, zie opdracht)
  "pick": "gevallen-kwaliteit",    // "gevallen-kwaliteit" | "goedkoop" | "vrije-keuze" | "eigen-keuze" (hoe gekozen; oud: "willekeurig")
  "requestedAs": "NVO",             // alleen bij eigen keuze: de ticker zoals de gebruiker hem koos (anders weglaten)
  "pickReason": "56% onder 52-weekshoog, ROIC 5j 25%, fwd K/W 18 vs 5j-mediaan 24; daling door chipcyclus, niet structureel",
  "price": { "value": 512.4, "asOf": "2026-12-09T15:30:00+01:00", "live": true,
             "source": "Yahoo Finance", "check": "tweede bron + koers, of null als live" },
  "riskFreeUS10Y": 4.21,           // ^TNX in %, met datum in sources
  "sustainability": { "pass": true, "note": "kanttekeningen (klein deel aan uitgesloten sectoren), of leeg" },
  "aiq": { "pass": true, "risk": "laag",   // "zeer laag" | "laag" | "middel" | "hoog"
           "text": "2–4 zinnen: waarom bestand tegen AI en quantum, incl. risico dat quantum huidige versleuteling breekt" },
  "oneLiner": "Eindoordeel in één zin.",
  "verdict": "onder",              // gewogen waarde t.o.v. koers: "onder" | "redelijk" | "over"
  "fair": { "low": 450, "mid": 560, "high": 690,
            "weighting": "Leg de weging uit in 1–2 zinnen (DCF, EPV, historische multiples zwaarst; reverse DCF als controle)" },
  "dcfBase": 600,                  // DCF-basiswaarde per aandeel
  "koopgrensPct": 25,              // 20–30 afhankelijk van risico
  "koopgrens": 450,                // = dcfBase × (1 − koopgrensPct/100)
  "methods": [
    { "key": "dcf", "name": "DCF op owner earnings (FCF − SBC)", "applied": true,
      "value": 600, "bear": 420, "bull": 820,
      "vsPrice": 17.1,              // (value / koers − 1) × 100
      "weight": 30,                 // VERPLICHT bij toegepaste methoden met een waarde: aandeel in de gewogen waarde in % (alle gewichten samen 100; reverse DCF en extern meestal 0–5)
      "verdict": "onder",           // onder (>+15%), redelijk (±15%), over (<−15%)
      "assumption": "belangrijkste aanname in één zin (groei, disconteringsvoet, eindgroei 2,5%)",
      "calc": [                     // VERPLICHT bij elke toegepaste methode: de berekening stap voor stap met de echte getallen,
        "Owner earnings 2025 = VKS €1.245 mln − SBC €160 mln = €1.085 mln",          // zodat de gebruiker hem in de app kan narekenen
        "Groei jaar 1–5: 12% per jaar, jaar 6–10: aflopend naar 4% → OE 2035 = €2.640 mln",
        "Disconteringsvoet r = 4,98% (VS 10j) + 5,0% premie = 10,0%; eindgroei g = 2,5%",
        "Contante waarde OE 2026–2035 = €10,1 mrd; eindwaarde = 2.640 × 1,025 / (0,10 − 0,025) = €36,1 mrd → contant €13,9 mrd",
        "Ondernemingswaarde €24,0 mrd + nettokas €1,25 mrd = €25,3 mrd / 49,1 mln aandelen = €515 per aandeel"
      ] },
    { "key": "reverse_dcf", "name": "Reverse DCF", "applied": true, "value": null,
      "impliedGrowth": 11.5, "verdict": "redelijk", "assumption": "...en is dat realistisch?" },
    { "key": "epv", "name": "Earnings Power Value", ... },
    { "key": "hist_multiples", "name": "Historische multiples (K/W, EV/EBITDA, K/VKS vs 5- en 10-jaarsmediaan)", ... },
    { "key": "peers", "name": "Peer-multiples", ..., "assumption": "noem de 3–5 concurrenten en hun multiple" },
    { "key": "fcf_yield", "name": "VKS-rendement vs 10-jaarsrente + 3%", ... },
    { "key": "graham", "name": "Graham-formule en Graham-getal", ... },
    { "key": "peg", "name": "Lynch / PEG", ... },
    { "key": "ddm", "name": "Dividend discount model", "applied": false, "why": "één zin waarom niet toegepast" },   // niet toegepast: geen calc nodig
    { "key": "residual_income", "name": "Residual income / K/B vs ROE", ... },
    { "key": "sotp", "name": "Sum-of-the-parts", ... },
    { "key": "fcff_wacc", "name": "DCF op FCFF met WACC", ... },                 // vrije kasstroom voor de hele onderneming, verdisconteerd met de WACC; daarna min nettoschuld
    { "key": "fcfe", "name": "Free cash flow to equity", ... },                 // kasstroom na rente en aflossingen; vooral volwassen bedrijven en banken met stabiele schuld
    { "key": "eva", "name": "Economic Value Added", ... },                      // geïnvesteerd kapitaal + contante waarde van (ROIC − WACC) × kapitaal
    { "key": "scenario", "name": "Kansgewogen scenario's", ... },               // bear/basis/bull met kansen (bv. 25/50/25), calc toont kans × waarde
    { "key": "ev_sales", "name": "EV/omzet en Rule of 40 vs concurrenten", ... },  // jonge groeibedrijven zonder stabiele winst
    { "key": "overname", "name": "Overnamewaarde (transactiemultiples)", ... },  // wat een koper recent betaalde voor vergelijkbare bedrijven (EV/EBITDA bij overnames)
    { "key": "nav", "name": "Intrinsieke boekwaarde / NAV (activabenadering)", ... },  // holdings, vastgoed, cyclische bodem; liquidatie- of vervangingswaarde
    { "key": "rnpv", "name": "Risicogewogen NPV van de pijplijn (reële opties)", ... }, // biotech/farma: per product kans op succes × contante waarde
    { "key": "extern", "name": "Extern: analistenkoersdoel en Morningstar fair value", "applied": true,
      "value": 610, "verdict": "onder", "assumption": "gemiddeld koersdoel X (n analisten), Morningstar Y of 'niet gevonden'" }
  ],
  "counts": { "onder": 4, "redelijk": 3, "over": 2 },   // alleen toegepaste methoden incl. extern
  "scores": { "bedrijfsvoering": 4, "financieel": 4, "toekomst": 4, "duurzaamheid": 4, "aiq": 5 },
      // 1–5 (halve punten mogen). NIET zelf invullen: "kwaliteitsscore", "koopscore", "kwaliteit" en "totaal" (samen) rekent het script uit:
      // kwaliteitsscore = bedrijfsvoering 20 + financieel 20 + toekomst 15 + duurzaamheid 10 + aiq 10 (gewogen gemiddelde),
      // koopscore = koers t.o.v. koopgrens (= 4) en gewogen waarde (= 2,5), totaal = √(kwaliteitsscore × koopscore).
      // Gebruik de rubric in de opdracht (stap 3, "Scores").
  "scoreUitleg": { "bedrijfsvoering": "1–2 zinnen: waarom dit cijfer", "financieel": "...", "toekomst": "...", "duurzaamheid": "...", "aiq": "..." },
  "fundamentals": {                // VERPLICHT bij elk bedrijf dat door de harde eisen komt; alle cijfers met bron, schattingen met "schatting"
    "conclusie": "3–5 zinnen: de kernthese. Waarom is dit bedrijf over 10 jaar (veel) meer waard, of waarom niet? Wat moet daarvoor kloppen?",
    "bedrijfsvoering": {
      "model": "2–4 zinnen: hoe verdient het geld, wie betaalt, terugkerende omzet in %, prijszettingsmacht",
      "segmenten": [ { "naam": "Chipmachines", "omzetPct": 78, "groei": 12.5, "marge": 31 } ],   // laatste boekjaar; groei en marge in %, onbekend = null
      "moat": { "sterkte": "breed",               // "breed" | "smal" | "geen"
                "bronnen": ["overstapkosten", "immateriële activa"],   // keuze uit: netwerkeffect, overstapkosten, immateriële activa (patenten, merk, licenties), kostenvoordeel, efficiënte schaal
                "trend": "stabiel",                // "sterker" | "stabiel" | "zwakker"
                "uitleg": "2–3 zinnen met bewijs (marktaandeel, ROIC over een cyclus, klantbehoud)" },
      "concurrentie": "2–4 zinnen (Porter): belangrijkste concurrenten met marktaandeel, toetreders, substituten, macht van klanten en leveranciers",
      "management": { "oordeel": "sterk",          // "sterk" | "redelijk" | "zwak"
                      "uitleg": "CEO/CFO en sinds wanneer, track record, beloning gekoppeld aan ROIC/VKS of aan omzet, eerlijk over fouten, insidertransacties laatste 12 mnd",
                      "insiderPct": 1.2 },          // % aandelen in handen van bestuur/oprichters, of null
      "kapitaalallocatie": "2–3 zinnen: waar ging de kasstroom 5 jaar heen (investeren, overnames, inkoop, dividend, aflossen) en leverde dat rendement op",
      "klantenEnCyclus": "1–2 zinnen: klantconcentratie (grootste klant % omzet), cycliciteit, afhankelijkheid van rente/grondstoffen/overheid"
    },
    "cijfers": [                    // 15–25 kengetallen, gegroepeerd; "vergelijk" = sector, concurrenten of eigen 5j-mediaan
      { "groep": "Groei", "naam": "Omzetgroei 5 jaar (CAGR)", "waarde": "14,2%", "vergelijk": "sector 8%", "oordeel": "goed" },   // oordeel: "goed" | "neutraal" | "zwak"
      { "groep": "Groei", "naam": "Winst per aandeel groei 5 jaar (CAGR)", "waarde": "...", "vergelijk": "...", "oordeel": "..." },
      { "groep": "Winstgevendheid", "naam": "Brutomarge", ... }, { "groep": "Winstgevendheid", "naam": "Operationele marge", ... },
      { "groep": "Winstgevendheid", "naam": "ROIC (5 jaar gemiddeld) vs WACC", ... }, { "groep": "Winstgevendheid", "naam": "ROE", ... },
      { "groep": "Kasstroom", "naam": "VKS-conversie (VKS / nettowinst)", ... }, { "groep": "Kasstroom", "naam": "Capex / omzet", ... },
      { "groep": "Kasstroom", "naam": "SBC / omzet", ... },
      { "groep": "Balans", "naam": "Nettoschuld / EBITDA", ... }, { "groep": "Balans", "naam": "Rentedekking (EBIT / rente)", ... },
      { "groep": "Balans", "naam": "Current ratio", ... },
      { "groep": "Aandeelhouders", "naam": "Aantal aandelen per jaar (5j)", ... }, { "groep": "Aandeelhouders", "naam": "Dividendrendement en uitkeringsratio", ... },
      { "groep": "Waardering", "naam": "K/W (trailing en forward)", ... }, { "groep": "Waardering", "naam": "EV/EBITDA", ... },
      { "groep": "Waardering", "naam": "K/VKS en VKS-rendement", ... }, { "groep": "Waardering", "naam": "K/B", ... }
      // banken/verzekeraars: o.a. CET1-ratio, kosten/inkomsten, NPL-ratio, combined ratio, solvency II-ratio i.p.v. schuld/EBITDA en VKS
    ],
    "toetsen": {                    // echt uitgerekend in Python met de jaarcijfers (laatste 2 jaar); niet toepasbaar = { "waarde": null, "uitleg": "waarom niet" }
      "piotroski": { "waarde": 7, "oordeel": "goed", "uitleg": "0–9; noem welke van de 9 punten wel/niet gehaald zijn" },        // 8–9 goed, 4–7 neutraal, 0–3 zwak
      "altmanZ":   { "waarde": 4.1, "oordeel": "goed", "uitleg": "zone: veilig (>2,99) / grijs (1,81–2,99) / nood (<1,81); niet voor banken en verzekeraars" },
      "beneishM":  { "waarde": -2.6, "oordeel": "goed", "uitleg": "< −1,78 = geen signaal van winstmanipulatie; erboven = let op" },
      "accruals":  { "waarde": -3.1, "oordeel": "goed", "uitleg": "Sloan: (nettowinst − operationele kasstroom) / gemiddelde totale activa in %; hoog positief (>10%) = winst van lage kwaliteit" }
    },
    "nieuws": [                     // 4–8 belangrijkste berichten van de laatste 12 maanden, nieuwste eerst, met echte link
      { "date": "2026-11-05", "titel": "Q3: omzet +18%, guidance verhoogd", "url": "https://...", "impact": "positief",   // "positief" | "neutraal" | "negatief"
        "betekenis": "1 zin: wat betekent dit voor de these" }
    ],
    "katalysatoren": ["wat de komende 1–3 jaar de koers kan bewegen (positief en negatief), met datum als bekend"]
  },
  "whatItDoes": "3–5 zinnen: bedrijfsmodel en segmenten",
  "whyCheap": "2–4 zinnen: waarom het (niet) goedkoop is, en waarom de koers recent bewoog",
  "history": [ { "year": 2016, "revenue": 1.2e9, "opMargin": 18.5, "fcf": 2.0e8, "sbc": 1.5e7,
                 "shares": 6.2e7, "roic": 14.2, "netDebtEbitda": -1.1 } ],   // 5–10 jaar, oudste eerst; bedragen in de rapportagevaluta
  "historyCurrency": "EUR",
  "quality": "3–5 zinnen: moat, ROIC vs kapitaalkosten, balans, management, verwatering, kapitaalallocatie, SBC",
  "sustainabilityText": "1–3 zinnen",
  "risks": ["grootste risico voor de komende 10 jaar", "..."],
  "news": "1–3 zinnen recent nieuws met datum",
  "whenToBuy": "1–2 zinnen: onder welke koers interessant, wat eerst moet blijken",
  "plan": { "bijkopenTot": 450, "theseBreekt": "wat de these breekt", "vanLijst": "wanneer het van de lijst gaat" },
  "sources": [ { "title": "10-K 2025 (sec.gov)", "url": "https://..." } ]   // echte links die je echt gebruikte
}
```

Gewogen waarde: fair.mid = Σ (weight × value) / Σ weight over de toegepaste methoden met een waarde; fair.low/high uit de bear/bull-uitkomsten met dezelfde gewichten. Leg in fair.weighting uit waarom deze gewichten bij dit bedrijfstype passen.
Oordeel per methode: "onder" als de waarde >15% boven de koers ligt, "redelijk" binnen ±15%, "over" als de waarde >15% onder de koers ligt.
Valt een bedrijf af op duurzaamheid of AI/quantum: zet `sustainability.pass` of `aiq.pass` op false en vul `oneLiner` met de reden in één zin. Doe de analyse daarna toch VOLLEDIG (fundamentals, alle passende methoden met calc en weight, fair, dcfBase, koopgrens, scores en scoreUitleg; de score van de eis waarop het afvalt is 1 of 2). Zo telt ook een afgevallen bedrijf mee in de Resultaten-grafiek en kun je later zien of afvallen terecht was.
