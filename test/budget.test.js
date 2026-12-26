const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../budget.js');
test('parse and format by currency', () => {
  assert.equal(B.parse('12.5', 'OMR'), 12500); assert.equal(B.parse('1,250.75', 'AED'), 125075); assert.equal(B.parse('0.1', 'USD'), 10); assert.ok(isNaN(B.parse('abc', 'USD'))); assert.ok(isNaN(B.parse('', 'USD')));
  assert.equal(B.fmt(1234567, 'OMR'), '1,234.567 OMR'); assert.equal(B.fmt(-5, 'AED'), '-0.05 AED');
  assert.equal(B.parse('0.1', 'USD') + B.parse('0.2', 'USD'), B.parse('0.3', 'USD'));
});
test('summary', () => {
  const m = B.newMonth(); m.income.push({ name: 'Salary', amount: 500000 });
  m.cats[0].plan = 200000; m.cats[1].plan = 60000;
  m.tx.push({ date: '2026-12-01', cat: 'Rent', amount: 200000 }, { date: '2026-12-03', cat: 'Groceries', amount: 70000 }, { date: '2026-12-04', cat: 'Gone', amount: 1000 });
  const s = B.summary(m);
  assert.equal(s.planned, 260000); assert.equal(s.unplanned, 240000); assert.equal(s.spent, 271000); assert.equal(s.uncategorised, 1);
  assert.equal(s.cats[1].left, -10000); assert.ok(s.cats[1].over); assert.equal(s.cats[1].pct, 117); assert.equal(s.groups.needs, 260000);
});
test('rule, months, copy, csv', () => {
  assert.deepEqual(B.rule(1001), { needs: 501, wants: 300, savings: 200 });
  assert.equal(B.prevKey('2027-01'), '2026-12'); assert.equal(B.prevKey('2026-12'), '2026-11');
  const a = B.newMonth(); a.cats[0].plan = 5; a.tx.push({ date: '2026-12-02', cat: 'Rent', amount: 5, note: 'Dec, rent' }); const b = B.newMonth(a); assert.equal(b.cats[0].plan, 5); assert.equal(b.tx.length, 0);
  assert.equal(B.toCSV('2026-12', a, 'OMR'), 'date,category,note,amount,currency\n2026-12-02,Rent,"Dec, rent",0.005,OMR\n');
});
