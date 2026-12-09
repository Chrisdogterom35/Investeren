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
    { "key": "extern", "name": "Extern: analistenkoersdoel en Morningstar fair value", "applied": true,
      "value": 610, "verdict": "onder", "assumption": "gemiddeld koersdoel X (n analisten), Morningstar Y of 'niet gevonden'" }
  ],
  "counts": { "onder": 4, "redelijk": 3, "over": 2 },   // alleen toegepaste methoden incl. extern
  "scores": { "kwaliteit": 4, "toekomst": 4, "duurzaamheid": 4, "aiq": 5, "totaal": 4.25 },  // 1–5, totaal = gemiddelde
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

Oordeel per methode: "onder" als de waarde >15% boven de koers ligt, "redelijk" binnen ±15%, "over" als de waarde >15% onder de koers ligt.
Valt een bedrijf af op duurzaamheid of AI/quantum: zet `sustainability.pass` of `aiq.pass` op false, vul `oneLiner` met de reden in één zin, en je mag de waardering dan overslaan (methods leeg).
