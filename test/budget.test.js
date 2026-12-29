const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../budget.js');
test('parse and format by currency', () => {
  assert.equal(B.parse('12.5', 'OMR'), 12500); assert.equal(B.parse('1,250.75', 'AED'), 125075); assert.equal(B.parse('0.1', 'USD'), 10); assert.ok(isNaN(B.parse('abc', 'USD'))); assert.ok(isNaN(B.parse('', 'USD')));
  assert.equal(B.fmt(1234567, 'OMR'), '1,234.567 RO'); assert.equal(B.label('AED'), 'AED'); assert.ok(!B.CUR.INR); assert.equal(B.fmt(-5, 'AED'), '-0.05 AED');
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
  assert.equal(B.toCSV('2026-12', a, 'OMR'), 'date,category,note,amount,currency\n2026-12-02,Rent,"Dec, rent",0.005,RO\n');
});
test('pace, rollover, quick add', () => {
  assert.deepEqual(B.dayInfo('2026-12', '2026-12-10'), { days: 31, day: 10, left: 22 }); assert.equal(B.dayInfo('2026-11', '2026-12-10').left, 0); assert.equal(B.dayInfo('2027-01', '2026-12-10').day, 0);
  const m = B.newMonth(); m.cats[1].plan = 100000; m.tx.push({ date: '2026-12-05', cat: 'Groceries', amount: 50000 });
  const p = B.pace(B.summary(m), '2026-12', '2026-12-10'); assert.equal(p.projected, 155000); assert.equal(p.overBy, 55000); assert.equal(p.perDay, Math.floor(50000 / 22));
  m.cats[1].roll = true; const n = B.rollMonth(m); assert.equal(n.cats[1].plan, 150000); assert.equal(n.cats[1].carried, 50000); assert.equal(n.cats[1].base, 100000); assert.equal(n.cats[0].plan, 0);
  const n2 = B.rollMonth(n); assert.equal(n2.cats[1].plan, 250000, 'unspent keeps adding up'); 
  assert.deepEqual(B.quick('12.5 groceries lulu', m.cats, 'OMR'), { amount: 12500, cat: 'Groceries', note: 'lulu' });
  assert.deepEqual(B.quick('taxi 3', m.cats, 'OMR'), { amount: 3000, cat: null, note: 'taxi' }); assert.equal(B.quick('no number', m.cats, 'OMR'), null);
  assert.equal(B.quick('rent 250', m.cats, 'OMR').cat, 'Rent');
});
test('statement import, auto category, bills, history', () => {
  const csv = 'Date,Description,Amount\n05/12/2026,LULU HYPERMARKET SOHAR,-12.350\n06/12/2026,Salary,500.000\n2026-12-07,"TALABAT, ORDER",-4.200\n';
  const rows = B.readStatement(csv, 'OMR'); assert.equal(rows.length, 2); assert.deepEqual(rows[0], { date: '2026-12-05', desc: 'LULU HYPERMARKET SOHAR', amount: 12350 });
  const deb = B.readStatement('Txn Date;Narration;Debit;Credit\n01/12/26;OMANTEL BILL;9.000;\n02/12/26;REFUND;;5.000', 'OMR'); assert.equal(deb.length, 1); assert.equal(deb[0].date, '2026-12-01');
  const cats = B.newMonth().cats; assert.equal(B.autoCat('LULU HYPERMARKET', {}, cats), 'Groceries'); assert.equal(B.autoCat('Omantel', {}, cats), 'Phone & internet'); assert.equal(B.autoCat('DUBAI MALL', {}, cats), null); assert.equal(B.autoCat('gym monthly', { gym: 'Fun' }, cats), 'Fun');
  const m = B.newMonth(); m.tx.push({ date: '2026-12-01', cat: 'Rent', amount: 200000, bill: 'b1' });
  const bl = B.bills([{ id: 'b1', name: 'Rent', amount: 200000, day: 1, cat: 'Rent' }, { id: 'b2', name: 'Internet', amount: 20000, day: 12, cat: 'Phone & internet' }, { id: 'b3', name: 'Gym', amount: 15000, day: 31 }], m, '2026-11', '2026-11-10');
  assert.ok(bl[0].paid); assert.ok(bl[1].soon); assert.equal(bl[2].due, '2026-11-30'); assert.ok(!bl[2].late);
  const h = B.history({ '2026-12': m }, '2026-12', 3); assert.deepEqual(h.map(x => x.key), ['2026-10', '2026-11', '2026-12']); assert.equal(h[2].spent, 200000);
});
test('pace treats bills as one-off', () => { const s = { spent: 210000, planned: 300000, leftToSpend: 90000 }; assert.equal(B.pace(s, '2026-12', '2026-12-10', 200000).projected, 231000); });
