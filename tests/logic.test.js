const test = require('node:test');
const assert = require('node:assert');
const L = require('../logic.js');

const sample = { ageYears: 6, kmDriven: 72000, askingPrice: 485000, newPrice: 950000, owners: 2, fuel: 'petrol', serviceCompleteness: 60, accident: false, insuranceClaim: true, annualKm: 12000 };

test('risk score is 0-100 with plain reasons', () => {
  const r = L.riskScore(sample);
  assert.ok(r.score >= 0 && r.score <= 100);
  assert.ok(r.reasons.length >= 3);
  assert.ok(r.reasons.every(x => x.label && x.detail && x.points > 0));
});

test('worse car scores higher risk than clean car', () => {
  const clean = L.riskScore({ ageYears: 2, kmDriven: 18000, owners: 1, fuel: 'petrol', serviceCompleteness: 100 });
  const bad = L.riskScore({ ageYears: 11, kmDriven: 165000, owners: 4, fuel: 'diesel', serviceCompleteness: 10, accident: true, insuranceClaim: true });
  assert.ok(bad.score > clean.score + 30, `${bad.score} vs ${clean.score}`);
});

test('forecast has 5 years, totals add up, costs rise with age', () => {
  const f = L.forecast(sample);
  assert.equal(f.years.length, 5);
  assert.equal(f.total5, f.years.reduce((s, y) => s + y.total, 0));
  for (const y of f.years) {
    assert.ok(Math.abs(y.maintenance - (y.routine + y.wear + y.expectedRepairs)) <= 2);
    assert.ok(Math.abs(y.total - (y.maintenance + y.energy + y.insurance)) <= 2);
    assert.ok(y.maths.includes('Routine'));
  }
  assert.ok(f.years[4].maintenance > f.years[0].maintenance);
});

test('EV running energy cheaper than petrol at same km', () => {
  const p = L.forecast({ ...sample, fuel: 'petrol' });
  const e = L.forecast({ ...sample, fuel: 'ev' });
  assert.ok(e.years[0].energy < p.years[0].energy);
});

test('fair band brackets mid and verdict reacts to asking price', () => {
  const fair = L.fairPrice(sample);
  assert.ok(fair.low < fair.mid && fair.mid < fair.high);
  const over = L.fairPrice({ ...sample, askingPrice: fair.high * 1.5 });
  assert.ok(over.verdict.includes('above'));
  const under = L.fairPrice({ ...sample, askingPrice: Math.round(fair.low * 0.7) });
  assert.ok(under.verdict.includes('below'));
  assert.equal(L.fairPrice({ ...sample, newPrice: 0 }), null);
});

test('accident lowers fair value and adds checklist group', () => {
  assert.ok(L.fairPrice({ ...sample, accident: true }).mid < L.fairPrice(sample).mid);
  const titles = L.checklist({ ...sample, accident: true }).map(g => g.title);
  assert.ok(titles.some(t => t.includes('accident')));
  assert.ok(L.checklist({ ...sample, fuel: 'ev' }).some(g => g.title.includes('Electric')));
});

test('inputs are clamped, junk does not crash', () => {
  const a = L.analyse({ ageYears: 999, kmDriven: -5, owners: 0, fuel: 'rocket', serviceCompleteness: 500 });
  assert.equal(a.input.ageYears, 30);
  assert.equal(a.input.fuel, 'petrol');
  assert.ok(a.risk.score <= 100);
});
