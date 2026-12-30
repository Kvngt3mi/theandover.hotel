/* Guest ordering: menu, cart, order placement, live tracking, order again. */
(function () {
  var S = window.Store, esc = window.esc, $ = function (id) { return document.getElementById(id); };
  var cart = {}, cat = null, params = new URLSearchParams(location.search);
  /* The scanned code pre-fills the location; the guest can change it at any time. */
  var locType = 'Table', locNum = '', locErr = false;
  (function (raw) {
    var t = /^(table|room)\s*(.*)$/i.exec((raw || '').trim());
    if (t) { locType = ({ table: 'Table', room: 'Room' })[t[1].toLowerCase()]; locNum = t[2]; }
    else if (raw) { locNum = raw; }
  })(params.get('loc'));
  var needNum = function () { return locType === 'Table' || locType === 'Room'; };
  var curLoc = function () { return locType + (locNum.trim() ? ' ' + locNum.trim() : ''); };
  function renderLoc() {
    $('locbar').innerHTML = '<div class="eyebrow">' + tr('bringTo') + '</div><p class="note" style="margin:4px 0 10px">' + tr('filled') + '</p>' +
      '<div class="row"><div><label for="lt">' + tr('where') + '</label><select id="lt">' + [['Table', tr('table')], ['Room', tr('room')]].map(function (o) { return '<option value="' + o[0] + '"' + (locType === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="ln">' + (needNum() ? tr(locType.toLowerCase()) + ' ' + tr('number') : 'Seat or area (optional)') + '</label><input id="ln" value="' + esc(locNum) + '" placeholder="' + (needNum() ? 'e.g. 7' : 'e.g. poolside, seat 3') + '"></div></div>' +
      '<p style="margin:10px 0 0">' + tr('currentLoc') + ': <b class="serif" style="font-size:1.5rem" id="curloc">' + esc(curLoc()) + '</b></p>';
    $('lt').onchange = function () { locType = this.value; locErr = false; renderLoc(); renderCart(); };
    $('ln').oninput = function () { locNum = this.value; locErr = false; $('curloc').textContent = curLoc(); var s = document.getElementById('cartloc'); if (s) s.textContent = curLoc(); var c2 = $('cln'); if (c2) c2.value = locNum; };
  }
  var STEPS = ['New', 'Accepted', 'Preparing', 'Ready', 'Served'];
  var mine = function () { try { return JSON.parse(localStorage.getItem('andover.pref.myorders') || '[]'); } catch (e) { return []; } };
  var saveMine = function (a) { try { localStorage.setItem('andover.pref.myorders', JSON.stringify(a.slice(0, 10))); } catch (e) {} };
  var items = function () { return S.all('menu'); };
  window.__loc = function () { return curLoc(); };
  var grp = 'Food', q = '', onlyNow = false, tr = window.tr;
  /* Serving hours: an item can have a window (from/to, 24-hour clock; may run past midnight). Sold out always wins. */
  var mins = function (hm) { var p = String(hm || '').split(':'); return (+p[0]) * 60 + (+p[1] || 0); };
  var hm12 = function (hm) { var p = String(hm).split(':'), h = +p[0], m = p[1] || '00'; return (h % 12 || 12) + (m === '00' ? '' : ':' + m) + (h < 12 ? ' am' : ' pm'); };
  window.itemState = function (i, d) {
    if (!i.available) return { s: 'sold' };
    if (!i.from || !i.to) return { s: 'always' };
    d = d || new Date(); var n = d.getHours() * 60 + d.getMinutes(), a = mins(i.from), b = mins(i.to);
    var inside = a <= b ? (n >= a && n < b) : (n >= a || n < b);
    return inside ? { s: 'now', until: i.to } : { s: 'later', at: i.from };
  };
  var orderable = function (i) { var x = window.itemState(i).s; return x === 'always' || x === 'now'; };
  function itemHtml(i, st) {
    var img = !st.showItemPhotos ? '' : i.image ? '<img class="thumb" src="' + i.image + '" alt="' + esc(i.name) + '" loading="lazy" decoding="async" data-zoom="' + i.id + '" tabindex="0">' : '<span class="thumb none" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 8h3l1.6-2h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/></svg><small>Photo</small></span>';
    var is = window.itemState(i), can = is.s === 'always' || is.s === 'now';
    var tag = is.s === 'now' ? ' <span class="pill live">' + tr('availNow') + ' · ' + hm12(is.until) + '</span>' : is.s === 'later' ? ' <span class="pill">' + tr('backAt', { t: hm12(is.at) }) + '</span>' : '';
    return '<div class="menu-item ' + (can ? '' : 'off') + '"><div class="mi">' + img + '<div><b>' + esc(i.name) + '</b>' + (i.kind === 'smoothie' ? ' <span class="pill">Up to 5 min</span>' : '') + tag + '<div class="note">' + esc(i.desc) + '</div></div></div><div style="text-align:right;white-space:nowrap">' + S.money(i.price) + '<br>' +
      (is.s === 'sold' ? '<span class="pill no">' + tr('soldOut') + '</span>' : !can ? '' : st.orderingOpen ? '<button class="btn sm" data-add="' + i.id + '">' + tr('add') + '</button>' : '') + '</div></div>';
  }
  function renderPage() {
    var st = S.settings(), set = function (id, v) { var e = $(id); if (e) e.textContent = v; };
    set('r-eyebrow', st.restEyebrow); set('r-title', st.restTitle); set('r-lead', st.restLead); set('r-note', st.restNote);
    var h = $('r-hero'); if (h) { h.style.backgroundImage = st.restHeroImage ? 'linear-gradient(rgba(14,42,25,.62),rgba(14,42,25,.78)),url(' + st.restHeroImage + ')' : ''; h.style.backgroundSize = 'cover'; h.style.backgroundPosition = 'center'; h.classList.toggle('has-img', !!st.restHeroImage); }
    var c = $('closed'); if (c) { c.innerHTML = st.orderingOpen ? '' : '<div class="card" style="margin-bottom:16px;border-color:var(--danger)"><b>Ordering is paused.</b><p class="note" style="margin:6px 0 0">' + esc(st.orderingClosedMsg) + '</p></div>'; }
  }
  var openSecs = {};
  function renderMenu() {
    var st = S.settings(), all = items(), secs = S.all('sections'), n = { Food: all.filter(function (i) { return i.group === 'Food'; }).length, Drinks: all.filter(function (i) { return i.group === 'Drinks'; }).length };
    $('tabs').innerHTML = ['Food', 'Drinks'].map(function (g) { return '<button class="' + (!q && g === grp ? 'on' : '') + '" data-grp="' + g + '">' + tr(g.toLowerCase()) + ' (' + n[g] + ')</button>'; }).join('');
    var term = q.trim().toLowerCase(), out = '';
    (term ? ['Food', 'Drinks'] : [grp]).forEach(function (g) {
      secs.filter(function (x) { return x.group === g; }).forEach(function (sec) {
        var rows = all.filter(function (i) { return i.group === g && i.section === sec.id && (!onlyNow || orderable(i)) && (!term || (i.name + ' ' + i.desc + ' ' + sec.name).toLowerCase().indexOf(term) > -1); });
        if (rows.length) { var op = !!term || !!openSecs[sec.id]; out += '<section class="macc' + (op ? ' open' : '') + '"><h2 class="serif h3"><button type="button" class="macc-h" data-sec="' + esc(sec.id) + '" aria-expanded="' + op + '"><span>' + esc(sec.name) + (term ? ' <span class="note">· ' + g + '</span>' : '') + ' <small class="note">(' + rows.length + ')</small></span><svg class="macc-c" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></button></h2><div class="macc-b"><div>' + rows.map(function (i) { return itemHtml(i, st); }).join('') + '</div></div></section>'; }
      });
    });
    $('menu').innerHTML = out || '<p class="note">' + (term ? tr('nothing', { q: esc(q) }) : onlyNow ? tr('nothing', { q: tr('availNow') }) : 'No items yet.') + '</p>';
  }
  function renderCart() {
    var ids = Object.keys(cart), n = ids.reduce(function (s, k) { return s + cart[k]; }, 0), total = ids.reduce(function (s, k) { var i = S.get('menu', k); return s + (i ? i.price * cart[k] : 0); }, 0);
    $('cartn').textContent = n; $('cartn').hidden = !n; $('cartbtn').classList.toggle('show', n > 0); $('cartbtn').setAttribute('aria-label', n ? 'Open your order, ' + n + (n === 1 ? ' item' : ' items') : 'Open your order');
    $('cart').innerHTML = '<div class="cart-box" role="dialog" aria-modal="true" aria-label="' + tr('yourOrder') + '"><button class="btn ghost sm" data-closecart>' + tr('close') + '</button><h2 style="margin:14px 0">' + tr('yourOrder') + '</h2>' + (ids.length ? ids.map(function (k) { var i = S.get('menu', k); return '<div class="menu-item"><div>' + esc(i.name) + '<div class="note">' + S.money(i.price) + ' each</div></div><div><button class="btn ghost sm" data-dec="' + k + '">−</button> ' + cart[k] + ' <button class="btn ghost sm" data-add="' + k + '">+</button></div></div>'; }).join('') +
      '<p><b>' + tr('total') + ': ' + S.money(total) + '</b><br><span class="note">' + tr('payNote') + '</span></p>' +
      '<form id="of"><div class="card" style="margin:8px 0"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><span class="note">' + tr('bringTo') + '</span><b class="serif" style="font-size:1.4rem" id="cartloc">' + esc(curLoc()) + '</b></div><div class="row"><div><label for="clt">' + tr('where') + '</label><select id="clt">' + [['Table', tr('table')], ['Room', tr('room')]].map(function (o) { return '<option value="' + o[0] + '"' + (locType === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div><div><label for="cln">' + (needNum() ? tr(locType.toLowerCase()) + ' ' + tr('number') : 'Seat or area (optional)') + '</label><input id="cln" value="' + esc(locNum) + '" placeholder="' + (needNum() ? 'e.g. 7' : 'e.g. poolside, seat 3') + '"></div></div></div>' + (locErr ? '<p class="err" role="alert">Please enter your ' + locType.toLowerCase() + ' number.</p>' : '') + '<div class="row"><div><label>' + tr('yourName') + '</label><input name="name" required value="' + esc((window.Auth && Auth.current() || {}).name || '') + '"></div><div><label>' + tr('phone') + '</label><input name="phone" type="tel" required value="' + esc((window.Auth && Auth.current() || {}).phone || '') + '"></div></div><label>' + tr('notes') + '</label><textarea name="notes" rows="2" placeholder="' + tr('notesPh') + '"></textarea><div class="actions"><button class="btn" type="submit">' + tr('placeOrder') + '</button></div></form>' : '<p class="note">' + tr('empty') + '</p>') + '</div>';
    var ct = $('clt'), cn = $('cln');
    if (ct) ct.onchange = function () { locType = this.value; locErr = false; renderLoc(); renderCart(); };
    if (cn) cn.oninput = function () { locNum = this.value; locErr = false; var pn = $('ln'); if (pn) pn.value = locNum; var cl = $('curloc'); if (cl) cl.textContent = curLoc(); $('cartloc').textContent = curLoc(); };
    var f = $('of'); if (f) f.onsubmit = function (e) {
      e.preventDefault(); if (!S.settings().orderingOpen) { window.toast(S.settings().orderingClosedMsg); return; } if (needNum() && !locNum.trim()) { locErr = true; renderCart(); return; } var d = Object.fromEntries(new FormData(f).entries()); d.loc = curLoc();
      var lines = ids.map(function (k) { var i = S.get('menu', k); return { name: i.name, price: i.price, qty: cart[k], kind: i.kind }; });
      var me = window.Auth && Auth.current() || {};
      var o = S.insert('orders', { guestId: me.id || null, chat: window.chatId(), ref: S.nextRef('O'), team: 'restaurant', status: 'New', loc: d.loc, name: d.name, phone: d.phone, notes: d.notes, lines: lines, total: total, history: [{ s: 'New', at: new Date().toISOString() }] });
      if (window.Chat) window.Chat.orderPlaced(o, d.name);
      S.log('guest', 'New order ' + o.ref + ' from ' + o.loc);
      var m = mine(); m.unshift(o.id); saveMine(m); cart = {}; renderCart(); setCart(false); renderTrack(); window.toast(tr('placed')); window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  }
  function renderTrack() {
    var os = mine().map(function (id) { return S.get('orders', id); }).filter(Boolean).slice(0, 3);
    $('track').innerHTML = os.map(function (o) {
      var idx = STEPS.indexOf(o.status), cancelled = o.status === 'Cancelled';
      return '<div class="card" style="margin-bottom:14px"><div class="eyebrow">' + tr('yourOrderRef') + ' ' + o.ref + ' · ' + esc(o.loc) + '</div>' +
        (cancelled ? '<p class="err">This order was cancelled. Please speak to your waiter.</p>' : '<div class="steps">' + STEPS.map(function (s, i) { return '<span class="' + (i <= idx ? 'done' : '') + '">' + tr(s) + '</span>'; }).join('') + '</div>') +
        '<p class="note">' + o.lines.map(function (l) { return l.qty + ' × ' + esc(l.name); }).join(', ') + ' · ' + S.money(o.total) + '</p><button class="btn ghost sm" data-again="' + o.id + '">' + tr('orderAgain') + '</button></div>';
    }).join('');
  }
  var setCart = function (on) { $('cart').classList.toggle('open', on); document.documentElement.classList.toggle('lock', on); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setCart(false); });
  document.addEventListener('click', function (e) {
    var hd = e.target.closest('.macc-h'); if (hd) { var s = hd.closest('.macc'), on = !s.classList.contains('open'); s.classList.toggle('open', on); hd.setAttribute('aria-expanded', on); if (q.trim()) return; openSecs[hd.dataset.sec] = on; return; }
    var t; if (e.target.id === 'cart') return setCart(false); if ((t = e.target.closest('[data-grp]'))) { grp = t.dataset.grp; q = ''; var qi = $('q'); if (qi) qi.value = ''; renderMenu(); }
    if ((t = e.target.closest('[data-add]'))) { var ai = S.get('menu', t.dataset.add); if (ai && !orderable(ai)) { window.toast(tr('backAt', { t: hm12(ai.from) })); return; } cart[t.dataset.add] = (cart[t.dataset.add] || 0) + 1; renderCart(); window.toast(tr('added')); if (t.closest('#cart')) setCart(true); }
    if ((t = e.target.closest('[data-dec]'))) { var k = t.dataset.dec; cart[k] = (cart[k] || 1) - 1; if (cart[k] <= 0) delete cart[k]; renderCart(); }
    if (e.target.closest('#cartbtn')) setCart(true);
    if (e.target.closest('[data-closecart]')) setCart(false);
    if ((t = e.target.closest('[data-again]'))) { var o = S.get('orders', t.dataset.again); cart = {}; o.lines.forEach(function (l) { var i = items().find(function (x) { return x.name === l.name && orderable(x); }); if (i) cart[i.id] = l.qty; }); renderCart(); setCart(true); }
  });
  /* Personal welcome: a signed-in guest sees their name and a quick way to reorder favourites. */
  function renderWelcome() {
    var w = $('welcome'); if (!w) return;
    var me = window.Auth && Auth.current && Auth.current();
    if (!me) { w.innerHTML = '<p class="note wl">' + tr('signHint') + ' <a href="account.html" class="lk2">' + tr('signIn') + '</a></p>'; return; }
    var past = S.all('orders').filter(function (o) { return o.guestId === me.id && o.status !== 'Cancelled'; }), tally = {};
    past.forEach(function (o) { o.lines.forEach(function (l) { tally[l.name] = (tally[l.name] || 0) + l.qty; }); });
    var favs = Object.keys(tally).sort(function (a, b) { return tally[b] - tally[a]; }).map(function (nm) { return items().find(function (x) { return x.name === nm && orderable(x); }); }).filter(Boolean).slice(0, 3);
    var first = (me.name || '').split(' ')[0];
    w.innerHTML = '<div class="welcome card"><div class="eyebrow">' + (past.length ? tr('welcomeBack', { n: esc(first) }) : tr('welcome', { n: esc(first) })) + '</div>' +
      (favs.length ? '<div class="note" style="margin:2px 0 10px">' + tr('favs') + '</div><div class="chips">' + favs.map(function (i) { return '<button class="chip" data-add="' + i.id + '">+ ' + esc(i.name) + '</button>'; }).join('') + '</div>' : '') + '</div>';
  }
  function renderNow() {
    var n = $('nowbar'); if (!n) return;
    n.innerHTML = '<span class="pill live">' + tr('open24') + '</span><label class="chk"><input type="checkbox" id="onlynow"' + (onlyNow ? ' checked' : '') + '> ' + tr('onlyNow') + '</label>';
    $('onlynow').onchange = function () { onlyNow = this.checked; renderMenu(); };
  }
  (function () { var q0 = $('q'); if (q0) { q0.placeholder = tr('searchPh'); var ql = document.querySelector('label[for="q"]'); if (ql) ql.textContent = tr('search'); } })();
  var qe = $('q'); if (qe) qe.oninput = function () { q = this.value; renderMenu(); };
  if (qe && params.get('q')) { qe.value = params.get('q'); q = qe.value; renderMenu(); }
  renderLoc();
  renderPage(); renderNow(); renderWelcome(); renderMenu(); renderCart(); renderTrack();
  setInterval(function () { renderMenu(); }, 60000);
  S.subscribe(function (k) { if (k === 'orders' || k === '*') { renderTrack(); renderWelcome(); } if (k === 'menu' || k === 'sections' || k === '*') renderMenu(); if (k === 'settings' || k === '*') { renderPage(); renderMenu(); } });
})();

/* Tap a dish photo to see it larger. */
(function () {
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('img[data-zoom]');
    if (t) {
      var d = document.createElement('div'); d.className = 'zoomd'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', t.alt);
      d.innerHTML = '<figure><img src="' + t.src + '" alt="' + t.alt.replace(/"/g, '&quot;') + '"><figcaption>' + t.alt.replace(/</g, '&lt;') + '</figcaption></figure>';
      d.onclick = function () { d.remove(); }; document.body.appendChild(d);
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var z = document.querySelector('.zoomd'); if (z) z.remove(); } });
})();
