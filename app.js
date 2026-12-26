(function () {
  'use strict';
  var B = window.Budget, $ = function (id) { return document.getElementById(id); }, KEY = 'budget-planner', GN = { needs: 'Need', wants: 'Want', savings: 'Saving' };
  var db = (function () { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } })() || { cur: 'OMR', months: {} };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }
  function now() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  Object.keys(B.CUR).forEach(function (c) { var o = document.createElement('option'); o.textContent = c; $('cur').appendChild(o); });
  $('cur').value = db.cur; $('month').value = now(); $('txDate').value = new Date().toISOString().slice(0, 10);
  function key() { return $('month').value || now(); }
  function month() { var k = key(); if (!db.months[k]) db.months[k] = B.newMonth(db.months[B.prevKey(k)]); return db.months[k]; }
  function F(v) { return B.fmt(v, db.cur); }
  function el(t, x, c) { var e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }
  function render() {
    var m = month(), s = B.summary(m), big = $('big'); big.textContent = '';
    [['Income', s.income, ''], ['Planned', s.planned, ''], ['Not yet planned', s.unplanned, s.unplanned < 0 ? 'neg' : ''], ['Spent', s.spent, ''], ['Left to spend', s.leftToSpend, s.leftToSpend < 0 ? 'neg' : 'pos']].forEach(function (x) { var d = el('div', x[0]); d.appendChild(el('b', F(x[1]), x[2])); big.appendChild(d); });
    var r = B.rule(s.income); $('guide').textContent = s.income ? '50/30/20 guide: needs ' + F(r.needs) + ' (you planned ' + F(s.groups.needs) + '), wants ' + F(r.wants) + ' (planned ' + F(s.groups.wants) + '), savings ' + F(r.savings) + ' (planned ' + F(s.groups.savings) + ').' + (s.unplanned < 0 ? ' Your plan is ' + F(-s.unplanned) + ' more than your income.' : '') : 'Add your income to see the 50/30/20 guide.';
    var inc = $('income'); inc.textContent = ''; m.income.forEach(function (x, i) { var row = el('div', null, 'row'); row.appendChild(el('span', x.name + ': ' + F(x.amount))); var d = el('button', '✕'); d.type = 'button'; d.setAttribute('aria-label', 'Remove ' + x.name); d.onclick = function () { m.income.splice(i, 1); save(); render(); }; row.appendChild(d); inc.appendChild(row); });
    var sel = $('txCat'), keep = sel.value; sel.textContent = ''; m.cats.forEach(function (c) { var o = el('option', c.name); sel.appendChild(o); }); if (keep) sel.value = keep;
    var tb = $('cats'); tb.textContent = '';
    s.cats.forEach(function (c, i) {
      var tr = el('tr'); tr.appendChild(el('td', c.name)); tr.appendChild(el('td', GN[c.group]));
      var td = el('td'), inp = el('input'); inp.value = c.plan ? F(c.plan).split(' ')[0].replace(/,/g, '') : ''; inp.inputMode = 'decimal'; inp.setAttribute('aria-label', 'Plan for ' + c.name);
      inp.onchange = function () { var v = inp.value.trim() === '' ? 0 : B.parse(inp.value, db.cur); if (isNaN(v) || v < 0) { inp.value = ''; return; } m.cats[i].plan = v; save(); render(); }; td.appendChild(inp); tr.appendChild(td);
      tr.appendChild(el('td', F(c.spent))); var lt = el('td', F(c.left), c.left < 0 ? 'neg' : ''); var bar = el('div', null, 'bar'), bi = el('i', null, c.over ? 'over' : ''); bi.style.width = Math.min(100, c.pct) + '%'; bar.appendChild(bi); lt.appendChild(bar); tr.appendChild(lt);
      var x = el('td'), del = el('button', '✕'); del.type = 'button'; del.setAttribute('aria-label', 'Delete category ' + c.name); del.onclick = function () { if (c.spent && !window.confirm('"' + c.name + '" has spending this month. Delete the category anyway? The spending stays in the list.')) return; m.cats.splice(i, 1); save(); render(); }; x.appendChild(del); tr.appendChild(x); tb.appendChild(tr);
    });
    var ul = $('txList'); ul.textContent = '';
    m.tx.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (t) { var li = el('li'); li.appendChild(el('span', t.date)); li.appendChild(el('span', t.cat)); li.appendChild(el('span', t.note || '')); li.appendChild(el('b', F(t.amount))); var d = el('button', '✕'); d.type = 'button'; d.setAttribute('aria-label', 'Delete spending'); d.onclick = function () { m.tx.splice(m.tx.indexOf(t), 1); save(); render(); }; li.appendChild(d); ul.appendChild(li); });
    if (s.uncategorised) $('txMsg').textContent = s.uncategorised + ' spending line' + (s.uncategorised === 1 ? ' has a category' : 's have categories') + ' that no longer exist.';
  }
  $('incf').onsubmit = function (e) { e.preventDefault(); var v = B.parse($('incAmt').value, db.cur); if (isNaN(v) || v <= 0) { $('incAmt').focus(); return; } month().income.push({ name: $('incName').value.trim() || 'Income', amount: v }); $('incName').value = $('incAmt').value = ''; save(); render(); };
  $('txf').onsubmit = function (e) {
    e.preventDefault(); var v = B.parse($('txAmt').value, db.cur), d = $('txDate').value; if (isNaN(v) || v <= 0) { $('txMsg').textContent = 'Enter an amount, like 12.500'; return; }
    var k = d && d.slice(0, 7) !== key() ? d.slice(0, 7) : key(); if (!db.months[k]) db.months[k] = B.newMonth(db.months[B.prevKey(k)]);
    db.months[k].tx.push({ date: d || key() + '-01', cat: $('txCat').value, amount: v, note: $('txNote').value.trim().slice(0, 80) }); $('txAmt').value = $('txNote').value = '';
    $('txMsg').textContent = k !== key() ? 'Saved in ' + k + ' (the month of that date).' : 'Added.'; save(); render();
  };
  $('catf').onsubmit = function (e) { e.preventDefault(); var n = $('catName').value.trim(); if (!n || month().cats.some(function (c) { return c.name.toLowerCase() === n.toLowerCase(); })) return; month().cats.push({ name: n, group: $('catGroup').value, plan: 0 }); $('catName').value = ''; save(); render(); };
  $('copy').onclick = function () { var p = db.months[B.prevKey(key())]; if (!p) { $('txMsg').textContent = 'No plan found for last month.'; return; } var cur = month(); var fresh = B.newMonth(p); fresh.tx = cur.tx; db.months[key()] = fresh; save(); render(); $('txMsg').textContent = 'Copied income and plan from ' + B.prevKey(key()) + '.'; };
  $('month').onchange = function () { $('txMsg').textContent = ''; render(); };
  /** switching currency keeps the same numbers (800 OMR -> 800 AED): rescale minor units to the new decimals */
  $('cur').onchange = function () {
    var from = B.dp(db.cur), to = B.dp($('cur').value);
    function sc(v) { return to >= from ? v * Math.pow(10, to - from) : Math.round(v / Math.pow(10, from - to)); }
    Object.keys(db.months).forEach(function (k) { var m = db.months[k]; m.income.forEach(function (x) { x.amount = sc(x.amount); }); m.cats.forEach(function (c) { c.plan = sc(c.plan); }); m.tx.forEach(function (t) { t.amount = sc(t.amount); }); });
    db.cur = $('cur').value; save(); render(); $('txMsg').textContent = 'Currency label changed to ' + db.cur + '. Amounts are not converted at an exchange rate.';
  };
  function download(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  $('csv').onclick = function () { download('budget-' + key() + '.csv', B.toCSV(key(), month(), db.cur), 'text/csv'); };
  $('json').onclick = function () { download('budget-backup.json', JSON.stringify(db), 'application/json'); };
  $('restore').onchange = function () { var f = this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { try { var d = JSON.parse(r.result); if (!d || typeof d.months !== 'object' || !B.CUR.hasOwnProperty(d.cur)) throw 0; Object.keys(d.months).forEach(function (k) { var m = d.months[k]; if (!/^\d{4}-\d\d$/.test(k) || !Array.isArray(m.cats) || !Array.isArray(m.tx) || !Array.isArray(m.income)) throw 0; }); db = d; save(); $('cur').value = db.cur; render(); $('bmsg').textContent = 'Backup restored.'; } catch (e) { $('bmsg').textContent = 'That file is not a budget backup.'; } }; r.readAsText(f); };
  render();
})();
