(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GaadiLogic = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
  const round = v => Math.round(v);

  const FUEL = {
    petrol: { label: 'Petrol', routine: 12000, kmPerUnit: 15, unitPrice: 105, unit: 'litre' },
    diesel: { label: 'Diesel', routine: 16000, kmPerUnit: 18, unitPrice: 92, unit: 'litre' },
    cng:    { label: 'CNG',    routine: 13000, kmPerUnit: 22, unitPrice: 78, unit: 'kg' },
    hybrid: { label: 'Hybrid', routine: 14000, kmPerUnit: 20, unitPrice: 105, unit: 'litre' },
    ev:     { label: 'Electric', routine: 8000, kmPerUnit: 6.25, unitPrice: 10, unit: 'kWh' }
  };

  function normalise(input = {}) {
    return {
      ageYears: clamp(input.ageYears, 0, 30),
      kmDriven: clamp(input.kmDriven, 0, 600000),
      askingPrice: clamp(input.askingPrice, 0, 100000000),
      newPrice: clamp(input.newPrice, 0, 100000000),
      owners: Math.round(clamp(input.owners, 1, 10)),
      fuel: FUEL[input.fuel] ? input.fuel : 'petrol',
      serviceCompleteness: clamp(input.serviceCompleteness, 0, 100),
      accident: !!input.accident,
      insuranceClaim: !!input.insuranceClaim,
      annualKm: clamp(input.annualKm || 12000, 1000, 60000)
    };
  }

  function riskScore(raw) {
    const i = normalise(raw);
    const reasons = [];
    const add = (label, points, detail) => {
      const p = Math.round(points * 10) / 10;
      if (p > 0) reasons.push({ label, points: p, detail });
      return p;
    };
    let score = 0;
    score += add('Age', Math.min(24, i.ageYears * 2.2),
      `${i.ageYears} years old — rubber, suspension and electronics age even when km is low.`);
    score += add('Kilometres driven', Math.min(24, i.kmDriven / 6500),
      `${i.kmDriven.toLocaleString('en-IN')} km — wear on clutch/gearbox, suspension and engine internals rises with use.`);
    const kmPerYear = i.ageYears > 0 ? i.kmDriven / i.ageYears : i.kmDriven;
    if (kmPerYear > 18000) score += add('Hard use per year', Math.min(6, (kmPerYear - 18000) / 4000),
      `About ${round(kmPerYear).toLocaleString('en-IN')} km a year is well above typical private use.`);
    if (i.ageYears >= 5 && kmPerYear < 4000 && i.kmDriven > 0) score += add('Suspiciously low use', 4,
      'Very low km for the age — check odometer readings against service bills and old PUC/insurance papers.');
    score += add('Previous owners', Math.min(12, (i.owners - 1) * 5),
      `${i.owners} owner(s) — each handover is a chance for skipped maintenance.`);
    score += add('Service history gaps', (100 - i.serviceCompleteness) * 0.18,
      `Only ${i.serviceCompleteness}% of service history is documented — undocumented work must be treated as not done.`);
    if (i.accident) score += add('Accident history', 14,
      'A recorded accident can hide frame, alignment or airbag-module issues — needs a lift inspection.');
    if (i.insuranceClaim) score += add('Insurance claim', 6,
      'A claim suggests repair cost was high enough to involve insurance — ask what was replaced.');
    if (i.fuel === 'diesel' && i.ageYears >= 8) score += add('Older diesel', 4,
      'Older diesels face higher injector/turbo costs and tighter city restrictions in some places.');
    if (i.fuel === 'ev' && i.ageYears >= 6) score += add('Battery age', 5,
      'Battery health, not km alone, decides value — demand a state-of-health report.');
    score = Math.round(clamp(score, 0, 100));
    const band = score < 30 ? 'Lower risk' : score < 55 ? 'Moderate risk' : score < 75 ? 'High risk' : 'Very high risk';
    const verdict = score < 30
      ? 'Looks reasonable on paper — still inspect before paying.'
      : score < 55
        ? 'Buyable only after inspection and a price that leaves room for repairs.'
        : score < 75
          ? 'Proceed slowly. Independent inspection is not optional here.'
          : 'Walk away unless the price is far below market and inspection is clean.';
    reasons.sort((a, b) => b.points - a.points);
    return { score, band, verdict, reasons };
  }

  function fairPrice(raw) {
    const i = normalise(raw);
    if (!i.newPrice) return null;
    const ageFactor = Math.exp(-0.12 * i.ageYears);
    const expectedKm = Math.max(12000, i.ageYears * 12000);
    const kmFactor = clamp(Math.exp(-(i.kmDriven - expectedKm) / 220000), 0.72, 1.12);
    const ownerFactor = Math.pow(0.96, i.owners - 1);
    const serviceFactor = 0.92 + 0.08 * (i.serviceCompleteness / 100);
    const accidentFactor = i.accident ? 0.88 : 1;
    const claimFactor = i.insuranceClaim ? 0.96 : 1;
    const mid = i.newPrice * ageFactor * kmFactor * ownerFactor * serviceFactor * accidentFactor * claimFactor;
    const spread = i.serviceCompleteness < 50 ? 0.14 : 0.10;
    const low = round(mid * (1 - spread)), high = round(mid * (1 + spread));
    const diffPct = i.askingPrice ? Math.round(((i.askingPrice - mid) / mid) * 100) : 0;
    const verdict = !i.askingPrice ? 'Enter the asking price to compare.'
      : i.askingPrice < low ? `Asking price is about ${Math.abs(diffPct)}% below our estimated mid — good if inspection is clean, suspicious if not.`
      : i.askingPrice > high ? `Asking price is about ${diffPct}% above our estimated mid — negotiate or keep looking.`
      : 'Asking price sits inside the estimated fair band.';
    return {
      low, mid: round(mid), high, diffPct, verdict,
      maths: `₹${i.newPrice.toLocaleString('en-IN')} new × age factor ${ageFactor.toFixed(2)} × km factor ${kmFactor.toFixed(2)} × owners ${ownerFactor.toFixed(2)} × service ${serviceFactor.toFixed(2)}${i.accident ? ' × accident 0.88' : ''}${i.insuranceClaim ? ' × claim 0.96' : ''} ≈ ₹${round(mid).toLocaleString('en-IN')} (±${spread * 100}%)`
    };
  }

  function forecast(raw) {
    const i = normalise(raw);
    const f = FUEL[i.fuel];
    const fair = fairPrice(i);
    let value = fair ? fair.mid : i.askingPrice;
    const years = [];
    for (let y = 1; y <= 5; y++) {
      const age = i.ageYears + y;
      const cumKm = i.kmDriven + i.annualKm * y;
      const inflation = Math.pow(1.05, y - 1);
      const ageFactor = 1 + Math.max(0, age - 3) * 0.07;
      const kmFactor = 1 + cumKm / 180000;
      const serviceFactor = 1 + (100 - i.serviceCompleteness) / 250;
      const routine = f.routine * ageFactor * serviceFactor * inflation;
      const wear = (i.annualKm / 40000) * 24000 * inflation; // tyres/brakes/battery spread over ~40k km
      const expectedRepairs = (4000 + Math.max(0, age - 4) * 1800 + cumKm / 60 + (i.accident ? 3500 : 0)) * inflation;
      const energy = (i.annualKm / f.kmPerUnit) * f.unitPrice * Math.pow(1.04, y - 1);
      value = value * 0.88;
      const insurance = Math.max(7000, value * 0.028);
      const maintenance = routine + wear + expectedRepairs;
      const total = maintenance + energy + insurance;
      years.push({
        year: y, age, cumKm,
        routine: round(routine), wear: round(wear), expectedRepairs: round(expectedRepairs),
        maintenance: round(maintenance), energy: round(energy), insurance: round(insurance),
        total: round(total),
        maths: `Routine ₹${round(routine).toLocaleString('en-IN')} (base ₹${f.routine.toLocaleString('en-IN')} × age ${ageFactor.toFixed(2)} × service-gap ${serviceFactor.toFixed(2)} × 5% inflation) + wear ₹${round(wear).toLocaleString('en-IN')} + expected repairs ₹${round(expectedRepairs).toLocaleString('en-IN')} + ${f.label.toLowerCase()} ₹${round(energy).toLocaleString('en-IN')} (${i.annualKm.toLocaleString('en-IN')} km ÷ ${f.kmPerUnit} km/${f.unit} × ₹${f.unitPrice}) + insurance ₹${round(insurance).toLocaleString('en-IN')}`
      });
    }
    return {
      years,
      total5: years.reduce((s, y) => s + y.total, 0),
      maintenance5: years.reduce((s, y) => s + y.maintenance, 0),
      perKm: Math.round((years.reduce((s, y) => s + y.total, 0) / (i.annualKm * 5)) * 10) / 10
    };
  }

  function checklist(raw) {
    const i = normalise(raw);
    const groups = [
      { title: 'Papers first', items: [
        'RC matches seller name, chassis and engine numbers',
        'Insurance valid; check NCB and any claim history in writing',
        'Loan / hypothecation cleared — NOC from bank if it was financed',
        'PUC valid and odometer reading matches old PUC / service bills',
        'Challans checked on the traffic portal for this registration'
      ]},
      { title: 'Body & structure', items: [
        'Panel gaps even; paint shade matches across doors and bonnet',
        'No rust or fresh underbody coating hiding repair work',
        'Boot floor and spare-wheel well dry, no weld marks',
        'All glass markings same year; replaced glass can mean accident'
      ]},
      { title: 'Engine & drive', items: [
        'Cold start: no smoke, no rattle, idle steady',
        'No oil / coolant leaks after a 15-minute drive',
        'Gear shifts smooth hot and cold; clutch bite point not at the top',
        'Steering straight on a flat road; no pull under braking',
        'AC cools at idle in traffic, not only while moving'
      ]},
      { title: 'Tyres, brakes, electrics', items: [
        'Tyre tread and age (DOT code) on all four + spare',
        'Brake pedal firm; discs not deeply scored',
        'Every switch, window, light and warning lamp works — and goes off',
        'Battery age checked; alternator charging voltage tested'
      ]}
    ];
    if (i.accident || i.insuranceClaim) groups.splice(1, 0, { title: 'Because accident / claim is flagged', items: [
      'Lift inspection: frame rails, subframe mounts, alignment report',
      'Airbag warning lamp self-test + scan for stored crash codes',
      'Repair bills for the claim — what exactly was replaced?'
    ]});
    if (i.serviceCompleteness < 70) groups.push({ title: 'Because service history is incomplete', items: [
      'Budget for full fluid change (engine, gearbox, coolant, brake) on day one',
      'Timing belt / chain history unknown — price the replacement in',
      'Authorised service centre history printout requested by VIN'
    ]});
    if (i.fuel === 'ev') groups.push({ title: 'Electric-specific', items: [
      'Battery state-of-health report from a scanner, not the dashboard guess',
      'Charging tested on AC and DC; cable and portable charger included',
      'Battery warranty remaining confirmed in writing'
    ]});
    if (i.fuel === 'cng') groups.push({ title: 'CNG-specific', items: [
      'CNG kit endorsed on RC; cylinder hydro-test date valid',
      'No gas smell at joints; runs cleanly on both fuels'
    ]});
    groups.push({ title: 'Before you pay', items: [
      'Independent mechanic inspection done (not seller\u2019s mechanic)',
      'Price agreed after inspection findings, in writing',
      'Transfer forms signed; keep copies of seller ID and address proof'
    ]});
    return groups;
  }

  function analyse(raw) {
    const input = normalise(raw);
    return { input, risk: riskScore(input), fair: fairPrice(input), forecast: forecast(input), checklist: checklist(input) };
  }

  return { FUEL, normalise, riskScore, fairPrice, forecast, checklist, analyse };
});
