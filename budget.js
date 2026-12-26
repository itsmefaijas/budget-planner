/* Monthly budget maths in integer minor units (fils, baisa, cents). Browser: window.Budget. Node: require('./budget.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Budget = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var CUR = { OMR: 3, AED: 2, SAR: 2, QAR: 2, KWD: 3, BHD: 3, INR: 2, USD: 2, EUR: 2, GBP: 2 };
  var DEFAULT_CATS = [['Rent', 'needs'], ['Groceries', 'needs'], ['Utilities', 'needs'], ['Transport', 'needs'], ['Phone & internet', 'needs'], ['Eating out', 'wants'], ['Shopping', 'wants'], ['Fun', 'wants'], ['Savings', 'savings'], ['Send home', 'savings']];
  function dp(cur) { return CUR.hasOwnProperty(cur) ? CUR[cur] : 2; }
  /** "12.5" -> 12500 for OMR; returns NaN for bad input */
  function parse(str, cur) {
    var s = String(str).replace(/[,\s]/g, ''); if (!/^-?\d*(\.\d*)?$/.test(s) || s === '' || s === '.' || s === '-') return NaN;
    var d = dp(cur), neg = s[0] === '-', p = s.replace('-', '').split('.'), frac = (p[1] || '').slice(0, d); while (frac.length < d) frac += '0';
    var v = parseInt(p[0] || '0', 10) * Math.pow(10, d) + parseInt(frac || '0', 10); return neg ? -v : v;
  }
  function fmt(minor, cur) { var d = dp(cur), neg = minor < 0, a = Math.abs(minor), i = Math.floor(a / Math.pow(10, d)), f = String(a % Math.pow(10, d)); while (f.length < d) f = '0' + f; return (neg ? '-' : '') + String(i).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (d ? '.' + f : '') + ' ' + cur; }
  function newMonth(prev) { return { income: prev ? prev.income.map(function (x) { return { name: x.name, amount: x.amount }; }) : [], cats: prev ? prev.cats.map(function (c) { return { name: c.name, group: c.group, plan: c.plan }; }) : DEFAULT_CATS.map(function (c) { return { name: c[0], group: c[1], plan: 0 }; }), tx: [] }; }
  function summary(m) {
    var income = m.income.reduce(function (s, x) { return s + x.amount; }, 0), byCat = {};
    m.tx.forEach(function (t) { byCat[t.cat] = (byCat[t.cat] || 0) + t.amount; });
    var cats = m.cats.map(function (c) { var spent = byCat[c.name] || 0; return { name: c.name, group: c.group, plan: c.plan, spent: spent, left: c.plan - spent, pct: c.plan ? Math.round(spent * 100 / c.plan) : spent ? 999 : 0, over: spent > c.plan }; });
    var planned = cats.reduce(function (s, c) { return s + c.plan; }, 0), spent = m.tx.reduce(function (s, t) { return s + t.amount; }, 0), groups = { needs: 0, wants: 0, savings: 0 };
    cats.forEach(function (c) { groups[c.group] = (groups[c.group] || 0) + c.plan; });
    return { income: income, planned: planned, spent: spent, unplanned: income - planned, leftToSpend: planned - spent, cats: cats, groups: groups, uncategorised: m.tx.filter(function (t) { return !m.cats.some(function (c) { return c.name === t.cat; }); }).length };
  }
  /** 50/30/20 guide for an income */
  function rule(income) { return { needs: Math.round(income * 0.5), wants: Math.round(income * 0.3), savings: income - Math.round(income * 0.5) - Math.round(income * 0.3) }; }
  function prevKey(key) { var y = +key.slice(0, 4), mo = +key.slice(5, 7) - 1; if (mo === 0) { y--; mo = 12; } return y + '-' + ('0' + mo).slice(-2); }
  function toCSV(key, m, cur) { var rows = [['date', 'category', 'note', 'amount', 'currency']]; m.tx.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (t) { rows.push([t.date, t.cat, t.note || '', fmt(t.amount, cur).replace(/,/g, '').split(' ')[0], cur]); }); return rows.map(function (r) { return r.map(function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n') + '\n'; }
  return { CUR: CUR, DEFAULT_CATS: DEFAULT_CATS, dp: dp, parse: parse, fmt: fmt, newMonth: newMonth, summary: summary, rule: rule, prevKey: prevKey, toCSV: toCSV };
});
