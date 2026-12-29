/* Monthly budget maths in integer minor units (fils, baisa, cents). Browser: window.Budget. Node: require('./budget.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Budget = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var CUR = { OMR: 3, AED: 2, SAR: 2, QAR: 2, KWD: 3, BHD: 3, USD: 2, EUR: 2, GBP: 2 };
  var DEFAULT_CATS = [['Rent', 'needs'], ['Groceries', 'needs'], ['Utilities', 'needs'], ['Transport', 'needs'], ['Phone & internet', 'needs'], ['Eating out', 'wants'], ['Shopping', 'wants'], ['Fun', 'wants'], ['Savings', 'savings'], ['Send home', 'savings']];
  /** name shown for a currency: RO for the Omani rial */
  function label(cur) { return cur === 'OMR' ? 'RO' : cur; }
  function dp(cur) { return CUR.hasOwnProperty(cur) ? CUR[cur] : 2; }
  /** "12.5" -> 12500 for OMR; returns NaN for bad input */
  function parse(str, cur) {
    var s = String(str).replace(/[,\s]/g, ''); if (!/^-?\d*(\.\d*)?$/.test(s) || s === '' || s === '.' || s === '-') return NaN;
    var d = dp(cur), neg = s[0] === '-', p = s.replace('-', '').split('.'), frac = (p[1] || '').slice(0, d); while (frac.length < d) frac += '0';
    var v = parseInt(p[0] || '0', 10) * Math.pow(10, d) + parseInt(frac || '0', 10); return neg ? -v : v;
  }
  function fmt(minor, cur) { var d = dp(cur), neg = minor < 0, a = Math.abs(minor), i = Math.floor(a / Math.pow(10, d)), f = String(a % Math.pow(10, d)); while (f.length < d) f = '0' + f; return (neg ? '-' : '') + String(i).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (d ? '.' + f : '') + ' ' + label(cur); }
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
  function toCSV(key, m, cur) { var rows = [['date', 'category', 'note', 'amount', 'currency']]; m.tx.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (t) { rows.push([t.date, t.cat, t.note || '', fmt(t.amount, cur).replace(/,/g, '').split(' ')[0], label(cur)]); }); return rows.map(function (r) { return r.map(function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n') + '\n'; }
  function daysIn(key) { return new Date(Date.UTC(+key.slice(0, 4), +key.slice(5, 7), 0)).getUTCDate(); }
  /** where today sits in the month: past months are full, future months not started */
  function dayInfo(key, today) { var n = daysIn(key), tk = today.slice(0, 7), day = tk > key ? n : tk < key ? 0 : +today.slice(8, 10); return { days: n, day: day, left: Math.max(0, n - day + (tk === key ? 1 : 0)) }; }
  /** spending pace: projected month total, and a safe amount per day for the rest of the month */
  function pace(s, key, today, fixed) { fixed = fixed || 0; var d = dayInfo(key, today), proj = d.day ? fixed + Math.round((s.spent - fixed) * d.days / d.day) : 0; return { projected: proj, overBy: Math.max(0, proj - s.planned), perDay: d.left ? Math.max(0, Math.floor(s.leftToSpend / d.left)) : 0, daysLeft: d.left, day: d.day, days: d.days }; }
  /** new month from the last one; categories marked roll carry what was left over */
  function rollMonth(prev) { var m = newMonth(prev); if (!prev) return m; var s = summary(prev); m.cats.forEach(function (c, i) { var pc = prev.cats[i]; c.roll = !!pc.roll; c.base = pc.base != null ? pc.base : pc.plan; if (c.roll) { var left = s.cats[i].left; c.plan = c.base + Math.max(0, left); c.carried = Math.max(0, left); } else c.plan = c.base; }); return m; }
  /** "12.5 groceries lulu" → amount, category (best match) and note */
  function quick(text, cats, cur) { var t = String(text || '').trim(), m = /(^|\s)(\d[\d,]*(?:\.\d+)?)(?=\s|$)/.exec(t); if (!m) return null; var amount = parse(m[2], cur), rest = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).trim(), words = rest.toLowerCase().split(/\s+/).filter(Boolean), cat = null, used = -1;
    words.some(function (w, wi) { var hit = cats.filter(function (c) { var n = c.name.toLowerCase(); return n === w || n.indexOf(w) === 0 || (w.length > 3 && n.indexOf(w) >= 0); })[0]; if (hit) { cat = hit.name; used = wi; return true; } return false; });
    var note = rest.split(/\s+/).filter(function (w, i) { return i !== used && w; }).join(' '); return { amount: amount, cat: cat, note: note }; }
  /** keyword rules {keyword: category} applied to a bank description */
  function autoCat(desc, rules, cats) { var d = String(desc || '').toLowerCase(), hit = null; Object.keys(rules || {}).some(function (k) { if (k && d.indexOf(k.toLowerCase()) >= 0) { hit = rules[k]; return true; } return false; }); if (hit) return hit; var DEF = { lulu: 'Groceries', carrefour: 'Groceries', nesto: 'Groceries', 'al meera': 'Groceries', talabat: 'Eating out', 'mcdonald': 'Eating out', kfc: 'Eating out', starbucks: 'Eating out', omantel: 'Phone & internet', ooredoo: 'Phone & internet', etisalat: 'Phone & internet', du: 'Phone & internet', shell: 'Transport', 'al maha': 'Transport', adnoc: 'Transport', uber: 'Transport', careem: 'Transport', 'electricity': 'Utilities', 'water': 'Utilities', amazon: 'Shopping', noon: 'Shopping', 'exchange': 'Send home', 'western union': 'Send home' }; Object.keys(DEF).some(function (k) { if (new RegExp('(^|[^a-z])' + k + '([^a-z]|$)').test(d) && cats.some(function (c) { return c.name === DEF[k]; })) { hit = DEF[k]; return true; } return false; }); return hit; }
  function csvRows(text) { var rows = [], row = [], f = '', q = false; text = String(text).replace(/\r\n?/g, '\n'); for (var i = 0; i < text.length; i++) { var c = text[i]; if (q) { if (c === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; } else if (c === '"') q = true; else if (c === ',' || c === ';') { row.push(f); f = ''; } else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else f += c; } if (f || row.length) { row.push(f); rows.push(row); } return rows.filter(function (r) { return r.some(function (x) { return x.trim(); }); }); }
  function toISO(d) { d = String(d).trim(); var m; if ((m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d))) return m[1] + '-' + m[2] + '-' + m[3]; if ((m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/.exec(d))) { var y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); } return null; }
  /** read a bank statement CSV: finds date, description and amount (or debit) columns; spending only */
  function readStatement(text, cur) { var rows = csvRows(text); if (rows.length < 2) return []; var h = rows[0].map(function (x) { return x.trim().toLowerCase(); }), fi = function (re) { for (var i = 0; i < h.length; i++) if (re.test(h[i])) return i; return -1; };
    var di = fi(/date/), de = fi(/desc|detail|narr|merchant|particular|payee|memo/), ai = fi(/^amount|amount$/), db = fi(/debit|withdraw|paid out/); if (di < 0 || (ai < 0 && db < 0)) return [];
    return rows.slice(1).map(function (r) { var date = toISO(r[di] || ''), raw = db >= 0 ? r[db] : r[ai], neg = /^\s*-|\(.*\)/.test(raw || ''), v = parse(String(raw || '').replace(/[()\-\s]|[A-Za-z]/g, ''), cur); if (!date || isNaN(v) || !v) return null; if (db < 0 && !neg) return null; return { date: date, desc: (de >= 0 ? r[de] : '').trim().slice(0, 80), amount: Math.abs(v) }; }).filter(Boolean); }
  /** recurring bills and whether each is paid this month (a spending line with that bill id) */
  function bills(list, m, key, today) { return (list || []).map(function (b) { var paid = m.tx.filter(function (t) { return t.bill === b.id; })[0], due = key + '-' + ('0' + Math.min(b.day || 1, daysIn(key))).slice(-2); return { id: b.id, name: b.name, amount: b.amount, cat: b.cat, due: due, paid: !!paid, late: !paid && due < today, soon: !paid && due >= today && due <= addDay(today, 3) }; }); }
  function addDay(d, k) { var t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); }
  /** last n months: income, planned, spent */
  function history(months, key, n) { var out = [], k = key; for (var i = 0; i < n; i++) { var m = months[k]; if (m) { var s = summary(m); out.unshift({ key: k, income: s.income, planned: s.planned, spent: s.spent }); } else out.unshift({ key: k, income: 0, planned: 0, spent: 0 }); k = prevKey(k); } return out; }
  return { daysIn: daysIn, dayInfo: dayInfo, pace: pace, rollMonth: rollMonth, quick: quick, autoCat: autoCat, csvRows: csvRows, readStatement: readStatement, bills: bills, history: history, label: label, CUR: CUR, DEFAULT_CATS: DEFAULT_CATS, dp: dp, parse: parse, fmt: fmt, newMonth: newMonth, summary: summary, rule: rule, prevKey: prevKey, toCSV: toCSV };
});
