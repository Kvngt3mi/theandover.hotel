/* Staff dashboard. Demo sign-in only (see README). Roles: manager (all), reception, restaurant, spa. */
(function () {

  function seasonField(s) {
    var L = window.Season ? window.Season.list : [], cur = s.logoSeason || 'auto';
    var now = window.Season ? window.Season.current() : null;
    return '<label>Seasonal logo (header)</label><select name="logoSeason"><option value="auto"' + (cur === 'auto' ? ' selected' : '') + '>Automatic, by date</option><option value="none"' + (cur === 'none' ? ' selected' : '') + '>Always the standard logo</option>' +
      L.map(function (x) { return '<option value="' + x.key + '"' + (cur === x.key ? ' selected' : '') + '>' + x.label + ' (' + x.when + ')</option>'; }).join('') + '</select>' +
      '<p class="note" style="margin:6px 0 0">Showing now: <b>' + (now ? now.label : 'standard logo') + '</b>. Automatic mode switches the header logo for Christmas, New Year, Valentine\'s Day, Easter, Eid, Democracy Day and Independence Day.</p>' +
      '<div class="seasonrow">' + [['standard', '../assets/brand/andover-emblem-badge.png'] ].concat(L.filter(function (x, i, a) { return a.findIndex(function (y) { return y.file === x.file; }) === i; }).map(function (x) { return [x.label, '../assets/brand/season/' + x.file]; })).map(function (x) { return '<figure><img src="' + x[1] + '" alt="" width="56" height="56"><figcaption>' + x[0] + '</figcaption></figure>'; }).join('') + '</div>';
  }
  var S = window.Store, A = window.ANDOVER, esc = window.esc, $ = function (s, r) { return (r || document).querySelector(s); };
  var USERS = { manager: { pw: 'manager123', role: 'manager', name: 'Hotel Manager' }, reception: { pw: 'reception123', role: 'reception', name: 'Reception' }, restaurant: { pw: 'restaurant123', role: 'restaurant', name: 'Restaurant' }, spa: { pw: 'spa123', role: 'spa', name: 'Spa and Salon' }, gym: { pw: 'gym123', role: 'gym', name: 'Gym reception' }, events: { pw: 'events123', role: 'events', name: 'Events team' } };
  var ALL = ['manager', 'reception', 'restaurant', 'spa', 'gym', 'events'];
  var NAV = [
    ['home', 'Home', ALL], ['analytics', 'Analytics', ALL], ['inbox', 'Inbox', ['manager', 'restaurant', 'reception']], ['manage', 'Manage', ALL],
    ['reservations', 'Reservations', ['manager', 'reception']], ['payments', 'Payments', ['manager', 'reception']], ['orders', 'Orders', ['manager', 'restaurant']],
    ['menu', 'Menu and restaurant page', ['manager', 'restaurant']], ['qr', 'Table and room codes', ['manager', 'restaurant']], ['gym', 'Gym membership', ['manager', 'reception', 'gym']], ['events', 'Events and conferences', ['manager', 'reception', 'events']],
    ['spa', 'Spa and salon', ['manager', 'spa']], ['rooms', 'Rooms and rates', ['manager', 'reception']], ['cars', 'Car hire', ['manager', 'reception']], ['amenities', 'Amenities', ['manager', 'reception']], ['info', 'Hotel information', ['manager', 'reception']], ['packages', 'Packages', ['manager']], ['reviews', 'Guest reviews', ['manager']], ['feedback', 'Guest feedback', ['manager', 'reception']], ['settings', 'Settings', ['manager']], ['log', 'Activity log', ['manager']]];
  var STAT_O = ['New', 'Accepted', 'Preparing', 'Ready', 'Served'];
  var rf = 'all', me = null, cur = null, sound = true, pk = null;
  var ago = function (iso) { var m = Math.floor((Date.now() - new Date(iso)) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min' : m < 1440 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : Math.floor(m / 1440) + ' d'; };
  var mins = function (iso) { return (Date.now() - new Date(iso)) / 60000; };
  var fdt = function (iso) { return new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); };
  var wa = function (p) { p = String(p || '').replace(/\D/g, ''); if (p[0] === '0') p = '234' + p.slice(1); return 'https://wa.me/' + p; };
  var allowed = function (id) { if (id === 'overview') id = 'analytics'; var n = NAV.find(function (x) { return x[0] === id; }); return n && n[2].indexOf(me.role) > -1; };

  /* ---------- alerts: sound, pop-up, browser notification, title flash ---------- */
  var ctx; function beep() { if (!sound) return; try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); [880, 1175].forEach(function (f, i) { var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(.15, ctx.currentTime + i * .18); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + i * .18 + .16); o.start(ctx.currentTime + i * .18); o.stop(ctx.currentTime + i * .18 + .17); }); } catch (e) {} }
  var baseTitle = document.title, flash;
  function notify(title, body, go) {
    beep(); window.toast(title + ': ' + body); var t = $('.toast'); if (t && go) { t.style.cursor = 'pointer'; t.onclick = function () { open(go); }; }
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body: body }); } catch (e) {}
    clearInterval(flash); var on = 0, n = 0; flash = setInterval(function () { document.title = (on = !on) ? '● ' + title : baseTitle; if (++n > 12) { clearInterval(flash); document.title = baseTitle; } }, 900);
  }
  var seen = { reservations: new Set(), orders: new Set() }, seenMsgs = {};
  function primeSeen() { Object.keys(seen).forEach(function (k) { S.all(k).forEach(function (r) { seen[k].add(r.id); }); }); S.all('chats').forEach(function (t) { seenMsgs[t.id] = t.msgs.length; }); }
  function newCheck(key) {
    S.all(key).forEach(function (r) {
      if (seen[key].has(r.id)) return; seen[key].add(r.id);
      if (key === 'reservations' && (me.role === 'manager' || me.role === 'reception' || (me.role === 'events' && r.kind === 'event'))) notify('New ' + (r.kind === 'package' ? 'package ' : r.kind === 'event' ? 'event ' : '') + 'request', r.name + ' · ' + r.ref, 'reservations');
      if (key === 'orders' && (me.role === 'manager' || me.role === 'restaurant')) notify('New order', r.loc + ' · ' + r.ref, 'orders');
    });
  }
  function reminders() {
    var s = S.settings(), rr = (me.role === 'manager' || me.role === 'reception' || me.role === 'events'), ro = (me.role === 'manager' || me.role === 'restaurant');
    if (rr) S.all('reservations').forEach(function (r) {
      if (r.status !== 'new' || !evOnly(r)) return;
      if (!r.remindedAt && mins(r.createdAt) >= s.reminderMinutes) { S.patch('reservations', r.id, { remindedAt: new Date().toISOString() }); S.log('system', 'Reminder: ' + r.ref + ' unattended for ' + s.reminderMinutes + ' min'); notify('Reminder', r.ref + ' (' + r.name + ') is waiting for a response', 'reservations'); }
      else if (r.remindedAt && !r.escalatedAt && mins(r.createdAt) >= s.escalateMinutes) { S.patch('reservations', r.id, { escalatedAt: new Date().toISOString() }); S.log('system', 'Escalated to manager: ' + r.ref); if (me.role === 'manager') notify('Escalation', r.ref + ' unattended for ' + s.escalateMinutes + ' min', 'reservations'); }
    });
    if (ro) S.all('orders').forEach(function (o) { if (o.status === 'New' && !o.remindedAt && mins(o.createdAt) >= 5) { S.patch('orders', o.id, { remindedAt: new Date().toISOString() }); notify('Reminder', 'Order ' + o.ref + ' (' + o.loc + ') not yet accepted', 'orders'); } });
    if (me.role === 'manager' || me.role === 'reception' || me.role === 'gym') S.all('members').forEach(function (m) { var d = (new Date(m.end + 'T12:00:00') - Date.now()) / 864e5; if (d <= 7 && d >= 0 && !m.expiryReminded) { S.patch('members', m.id, { expiryReminded: true }); notify('Gym', m.name + '’s membership ends ' + m.end, 'gym'); } });
  }

  /* ---------- shell: top bar, bottom tabs (Home, Analytics, Inbox, Manage) ---------- */
  var svg = function (p, w) { return '<svg viewBox="0 0 24 24" width="' + (w || 24) + '" height="' + (w || 24) + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var IC = {
    home: svg('<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'), analytics: svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 17v-4M12 17V8M16 17v-6"/>'),
    inbox: svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14h4"/>'), manage: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'), plus: svg('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'), bell: svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>'),
    pencil: svg('<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>'), cart: svg('<path d="M3 4h2l2.4 11h10l2-8H6.5"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>'), user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    chev: svg('<path d="M9 5l7 7-7 7"/>', 18), back: svg('<path d="M15 5l-7 7 7 7"/>', 20), ok: svg('<path d="M5 12l5 5 9-10"/>')
  };
  var TABS = [['home', 'Home'], ['analytics', 'Analytics'], ['inbox', 'Inbox'], ['manage', 'Manage']];
  var tabOf = function (v) { return v === 'orders' || v === 'reservations' ? 'home' : TABS.some(function (t) { return t[0] === v; }) ? v : 'manage'; };
  var isTab = function (v) { return TABS.some(function (t) { return t[0] === v; }); };
  var canChat = function () { return me.role === 'manager' || me.role === 'restaurant' || me.role === 'reception'; };
  var myChats = function () { return S.all('chats').filter(function (t) { var tp = t.topic || 'restaurant'; return me.role === 'manager' || (me.role === 'restaurant' && tp === 'restaurant') || (me.role === 'reception' && tp !== 'restaurant' && tp !== 'complaint'); }); };
  var TOPIC_L = { general: 'Question', stay: 'Stay', restaurant: 'Restaurant', spa: 'Spa and gym', events: 'Events', complaint: 'Complaint' };
  var canOrders = function () { return me.role === 'manager' || me.role === 'restaurant'; };
  var canRes = function () { return me.role === 'manager' || me.role === 'reception' || me.role === 'events'; };
  var evOnly = function (r) { return me.role !== 'events' || r.kind === 'event'; };
  function counts() {
    var o = canOrders() ? S.all('orders').filter(function (x) { return x.status === 'New' && !x.demo; }).length : 0, r = canRes() ? S.all('reservations').filter(function (x) { return x.status === 'new' && evOnly(x); }).length : 0;
    var u = canChat() ? myChats().reduce(function (s, t) { return s + (t.unreadStaff || 0); }, 0) : 0;
    return { orders: o, reservations: r, inbox: u, home: o + r, bell: o + r + u };
  }
  function shell() {
    var c = counts();
    $('#app').hidden = false; $('#login').hidden = true;
    $('#app').innerHTML = '<header class="topbar"><img class="tlogo" src="../assets/brand/andover-emblem-badge.png" alt="" width="42" height="42"><div class="who"><b>' + esc(A.name) + '</b><span>' + esc(me.name) + ' · staff</span></div>' +
      '<button class="ic" data-act="search" aria-label="Search">' + IC.search + '</button><button class="ic" data-act="plus" aria-label="Quick actions">' + IC.plus + '</button><button class="ic bell" data-nav="home" aria-label="Notifications">' + IC.bell + '<span class="badge" data-bell ' + (c.bell ? '' : 'hidden') + '>' + c.bell + '</span></button></header>' +
      '<main class="main"><div id="view"></div></main>' +
      '<nav class="tabbar" aria-label="Sections">' + TABS.filter(function (t) { return allowed(t[0]); }).map(function (t) { return '<button class="tab ' + (tabOf(cur) === t[0] ? 'on' : '') + '" data-nav="' + t[0] + '" ' + (tabOf(cur) === t[0] ? 'aria-current="page"' : '') + '>' + IC[t[0]] + '<span>' + t[1] + '</span><span class="badge" data-tb="' + t[0] + '" ' + (c[t[0]] ? '' : 'hidden') + '>' + (c[t[0]] || '') + '</span></button>'; }).join('') + '</nav>';
    paint();
  }
  function open(id) {
    if (id === 'overview') id = 'analytics';
    if (String(id).indexOf('inbox:') === 0) { thr = id.slice(6); id = 'inbox'; S.chatRead(thr, 'staff'); }
    if (!allowed(id)) id = 'home'; if (cur !== id) CE = {}; cur = id; try { sessionStorage.setItem('andover.view', id); } catch (e) {} shell(); window.scrollTo(0, 0);
  }
  function paint() {
    var v = $('#view'); if (v && V[cur]) { v.innerHTML = (isTab(cur) ? '' : '<button class="backbar" data-nav="' + (tabOf(cur)) + '">' + IC.back + ' ' + (tabOf(cur) === 'home' ? 'Home' : 'Manage') + '</button>') + V[cur](); if (B[cur]) B[cur](); }
    paint_badges();
  }
  var KEYS = { home: ['orders', 'reservations', 'chats', 'members', 'feedback', 'log', 'spaclicks', 'spacats', 'settings'], analytics: ['orders', 'reservations', 'members', 'feedback', 'visits', 'menu', 'spaclicks'],  inbox: ['chats', 'orders'], manage: ['reservations', 'orders', 'chats'], reservations: ['reservations', 'payments'], payments: ['payments', 'reservations', 'members', 'settings'], orders: ['orders'], menu: ['menu', 'sections', 'settings'], spa: ['spacats', 'settings', 'spaclicks'], reviews: ['reviews'], events: ['reservations', 'settings'], gym: ['members', 'settings', 'visits'], feedback: ['feedback'], log: ['log'], settings: ['settings'] };
  S.subscribe(function (k) {
    if (!me) return;
    if (k === 'reservations' || k === 'orders') newCheck(k); if (k === 'chats') chatCheck(); if (k === '*') { primeSeen(); }
    if (KEYS[cur] && (KEYS[cur].indexOf(k) > -1 || k === '*')) {
      if (cur === 'inbox') { var inp = $('#cf [name=t]'), val = inp ? inp.value : '', foc = inp && document.activeElement === inp; paint(); inp = $('#cf [name=t]'); if (inp) { inp.value = val; if (foc) inp.focus(); } return; }
      if (!document.querySelector('#view form:focus-within, #dlg.open')) paint(); else paint_badges();
    } else paint_badges();
  });
  function paint_badges() {
    var c = counts(); document.querySelectorAll('[data-tb]').forEach(function (b) { var n = c[b.dataset.tb]; b.hidden = !n; b.textContent = n || ''; });
    var bl = $('[data-bell]'); if (bl) { bl.hidden = !c.bell; bl.textContent = c.bell || ''; }
  }
  var dlg = function (h) { $('#dbody').innerHTML = h; $('#dlg').classList.add('open'); };
  var undlg = function () { $('#dlg').classList.remove('open'); };
  var printHtml = function (h) { $('#print-area').innerHTML = h; setTimeout(function () { window.print(); }, 150); };
  var qrOf = function (t, s) { try { return window.QR.svg(t, { size: s || 140 }); } catch (e) { return '<code>' + esc(t) + '</code>'; } };

  /* ---------- views ---------- */
  var V = {}, B = {};
  /* ---------- Home: activity feed ---------- */
  var more = {};
  var avc = function (t) { return '<span class="av">' + esc(String(t || '?').charAt(0).toUpperCase()) + '</span>'; };
  function fcard(av, title, text, age, nav) { return '<button class="fc" data-nav="' + nav + '">' + av + '<span class="fx"><b>' + title + '</b><span>' + text + '</span></span><span class="fa">' + age + IC.chev + '</span></button>'; }
  function fgroup(key, items, mk, label) {
    if (!items.length) return '';
    var rest = items.slice(1);
    return '<div class="card feed">' + mk(items[0]) + (rest.length ? (more[key] ? rest.map(mk).join('') : '') + '<button class="more" data-more="' + key + '">' + (more[key] ? 'Show fewer' : 'Show ' + rest.length + ' more ' + label) + '</button>' : '') + '</div>';
  }
  var sep = function (t) { return '<div class="sep"><span>' + t + '</span></div>'; };
  V.home = function () {
    if (me.role === 'spa') return V.spaHome();
    if (me.role === 'gym') return V.gymHome();
    if (me.role === 'events') return V.eventsHome();
    var os = S.all('orders').filter(function (o) { return !o.demo; }), nOrd = canOrders() ? os.filter(function (o) { return o.status === 'New'; }) : [], nRes = canRes() ? S.all('reservations').filter(function (r) { return r.status === 'new'; }) : [];
    var unread = canChat() ? myChats().filter(function (t) { return t.unreadStaff > 0; }).sort(function (a, b) { return b.updatedAt > a.updatedAt ? 1 : -1; }) : [];
    var exp = (me.role === 'manager' || me.role === 'reception') ? S.all('members').filter(function (m) { var d = (new Date(m.end + 'T12:00:00') - Date.now()) / 864e5; return d <= 7 && d >= 0; }) : [];
    var c = counts(), hh = new Date().getHours(), todayN = S.all('orders').filter(function (o) { return o.createdAt.slice(0, 10) === S.today() && o.status !== 'Cancelled'; }).length;
    var hero = '<div class="hero2"><img class="wm" src="../assets/brand/andover-emblem-badge.png" alt=""><div><p class="eyebrow">' + new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) + '</p><h2 class="serif">' + (hh < 12 ? 'Good morning' : hh < 17 ? 'Good afternoon' : 'Good evening') + ', team</h2></div><div class="stats"><div class="stat"><b>' + c.orders + '</b><span>Orders waiting</span></div><div class="stat"><b>' + c.inbox + '</b><span>Unread chats</span></div><div class="stat"><b>' + todayN + '</b><span>Orders today</span></div></div></div>';
    var q = hero + '<div class="quick">';
    if (canOrders()) q += '<button class="ic sq" data-nav="menu" aria-label="Edit the menu">' + IC.pencil + '</button><button class="btn dark" data-nav="orders">' + IC.cart + ' Orders' + (c.orders ? ' <span class="badge">' + c.orders + '</span>' : '') + '</button>';
    if (canRes()) q += '<button class="btn dark" data-nav="reservations">' + IC.user + ' Requests' + (c.reservations ? ' <span class="badge">' + c.reservations + '</span>' : '') + '</button>';
    q += '</div>';
    var feed = '', n = nOrd.length + nRes.length + unread.length + exp.length;
    feed += fgroup('ord', nOrd, function (o) { return fcard(avc(o.loc), 'New restaurant order', 'Order ' + esc(o.ref) + ' from <b>' + esc(o.loc) + '</b> is waiting to be accepted. ' + S.money(o.total), ago(o.createdAt), 'orders'); }, 'orders like this');
    feed += fgroup('res', nRes, function (r) { return fcard(avc(r.name), 'New ' + (r.kind === 'package' ? 'package ' : r.kind === 'event' ? 'event ' : '') + 'request', esc(r.name) + ' · ' + esc(r.ref) + ' is waiting for a reply.', ago(r.createdAt), 'reservations'); }, 'requests like this');
    feed += fgroup('msg', unread, function (t) { var m = t.msgs[t.msgs.length - 1] || {}; return fcard(avc(t.name), 'New message from ' + esc(t.loc || t.name), esc((m.text || '').slice(0, 90)), ago(t.updatedAt), 'inbox:' + t.id); }, 'messages like this');
    feed += fgroup('exp', exp, function (m) { return fcard(avc(m.name), 'Gym membership ending', esc(m.name) + ' ends on ' + esc(m.end) + '.', '', 'gym'); }, 'reminders like this');
    var out = q + '<h2 class="serif" style="margin:18px 0 8px">Activity feed</h2>';
    out += n ? sep('Action required') + feed : '<div class="card" style="text-align:center;padding:26px"><span class="okc">' + IC.ok + '</span><b style="display:block;margin-top:8px">You are all caught up</b><span class="note">New orders, requests and messages will appear here with a sound alert.</span></div>';
    if (canOrders()) {
      var today = os.concat(S.all('orders').filter(function (o) { return o.demo; })).filter(function (o) { return o.createdAt.slice(0, 10) === S.today() && o.status !== 'Cancelled'; }), served = today.filter(function (o) { return o.status === 'Served'; }), rev = served.reduce(function (s, o) { return s + o.total; }, 0);
      out += sep('Performance updates') + '<div class="card"><div class="pf"><span class="av g">' + IC.analytics + '</span><div><b>Today so far</b><div class="note">' + new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) + '</div></div></div><div class="kp3"><div><b>' + today.length + '</b>Orders</div><div><b>' + served.length + '</b>Served</div><div><b>' + S.money(rev) + '</b>Sales</div></div><button class="lk" data-nav="analytics">View full report</button></div>';
    }
    var gen = me.role === 'manager' ? S.all('log').slice(0, 4).map(function (l) { return '<div class="lg"><b>' + esc(l.who) + '</b> ' + esc(l.text) + '<span class="note"> · ' + ago(l.createdAt) + '</span></div>'; }).join('') : S.all('feedback').slice(0, 3).map(function (f) { return '<div class="lg"><b>' + '★'.repeat(f.rating) + '</b> ' + esc((f.comment || f.message || '').slice(0, 90)) + '</div>'; }).join('');
    if (gen) out += sep('General updates') + '<div class="card">' + gen + (me.role === 'manager' ? '<button class="lk" data-nav="log">Open activity log</button>' : '<button class="lk" data-nav="feedback">All feedback</button>') + '</div>';
    return out;
  };
  document.addEventListener('click', function (e) { var t = e.target.closest('[data-more]'); if (t) { more[t.dataset.more] = !more[t.dataset.more]; paint(); } });

  /* ---------- Analytics ---------- */
  var ap = 7;
  var hb = function (rows, fmt) { var mx = Math.max.apply(null, rows.map(function (r) { return r.n; }).concat([1])); return rows.map(function (r) { return '<div class="hb"><span class="hl">' + esc(r.l) + '</span><span class="ht"><i style="width:' + Math.round(r.n / mx * 100) + '%"></i></span><span class="hv">' + (fmt ? fmt(r.n) : r.n) + '</span></div>'; }).join(''); };
  var vb = function (rows, mx) { mx = mx || Math.max.apply(null, rows.map(function (r) { return r.n; }).concat([1])); return '<div class="vbars">' + rows.map(function (r) { return '<div title="' + esc(r.l) + ': ' + r.n + '"><i style="height:' + Math.round(r.n / mx * 100) + 'px"></i><span>' + esc(r.s == null ? r.l : r.s) + '</span></div>'; }).join('') + '</div>'; };
  V.analytics = function () {
    if (me.role === 'spa') return '<h2>Analytics</h2>' + spaTaps();
    if (me.role === 'gym') return V.gymAnalytics();
    if (me.role === 'events') return V.eventsAnalytics();
    var out = '<h2>Analytics</h2><div class="seg" role="group" aria-label="Period">' + [[1, 'Today'], [7, '7 days'], [30, '30 days']].map(function (p) { return '<button class="' + (ap === p[0] ? 'on' : '') + '" data-ap="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>';
    var since = new Date(); since.setHours(0, 0, 0, 0); since.setDate(since.getDate() - (ap - 1));
    if (canOrders()) {
      var O = S.all('orders').filter(function (o) { return new Date(o.createdAt) >= since; }), live = O.filter(function (o) { return o.status !== 'Cancelled'; }), served = O.filter(function (o) { return o.status === 'Served'; }), canc = O.length - live.length;
      var rev = served.reduce(function (s, o) { return s + o.total; }, 0), avg = served.length ? Math.round(rev / served.length) : 0;
      var acc = []; O.forEach(function (o) { var h = o.history || [], a = h.find(function (x) { return x.s === 'Accepted'; }), n = h.find(function (x) { return x.s === 'New'; }) || { at: o.createdAt }; if (a) acc.push((new Date(a.at) - new Date(n.at)) / 60000); });
      var accAvg = acc.length ? (acc.reduce(function (s, x) { return s + x; }, 0) / acc.length).toFixed(1) + ' min' : '–';
      var days = [], i; for (i = ap - 1; i >= 0; i--) { var d = new Date(); d.setDate(d.getDate() - i); var k = d.toISOString().slice(0, 10); days.push({ l: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }), s: ap > 7 ? '' : d.toLocaleDateString('en-GB', { weekday: 'short' }), n: live.filter(function (o) { return o.createdAt.slice(0, 10) === k; }).length }); }
      var tot = {}; live.forEach(function (o) { o.lines.forEach(function (l) { tot[l.name] = (tot[l.name] || 0) + l.qty; }); });
      var top = Object.keys(tot).map(function (k) { return { l: k, n: tot[k] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
      var hrs = []; for (i = 0; i < 24; i++) hrs.push({ l: i + ':00', s: i % 3 === 0 ? String(i) : '', n: 0 }); live.forEach(function (o) { hrs[new Date(o.createdAt).getHours()].n++; });
      var menu = S.all('menu'), fd = 0, dr = 0; live.forEach(function (o) { o.lines.forEach(function (l) { var m = menu.find(function (x) { return x.name === l.name; }); if (m && m.group === 'Drinks') dr += l.qty; else fd += l.qty; }); });
      var rm = live.filter(function (o) { return /^room/i.test(o.loc); }).length, tb = live.length - rm;
      out += '<div class="kpis"><div class="kpi"><b>' + live.length + '</b>Orders</div><div class="kpi"><b>' + S.money(rev) + '</b>Sales (served)</div><div class="kpi"><b>' + S.money(avg) + '</b>Average order</div><div class="kpi"><b>' + accAvg + '</b>Time to accept</div></div>' +
        '<div class="grid g2"><div class="card"><h3>Orders per day</h3>' + (live.length ? vb(days) : '<p class="note">No orders in this period.</p>') + '</div><div class="card"><h3>Busiest hours</h3>' + vb(hrs) + '</div>' +
        '<div class="card"><h3>Top sellers</h3>' + (top.length ? hb(top) : '<p class="note">No sales yet.</p>') + '</div><div class="card"><h3>Where orders come from</h3>' + hb([{ l: 'Tables', n: tb }, { l: 'Rooms', n: rm }]) + '<h3 style="margin-top:18px">Food and drinks</h3>' + hb([{ l: 'Food items', n: fd }, { l: 'Drinks', n: dr }]) + '<p class="note" style="margin-top:12px">' + canc + ' cancelled in this period.</p></div></div>' +
        (S.all('orders').some(function (o) { return o.demo; }) ? '<p class="note">Earlier days include sample data so the charts have something to show. "Reset demo data" in Settings clears everything.</p>' : '');
    }
    if (canRes()) {
      var R = S.all('reservations').filter(function (r) { return new Date(r.createdAt) >= since; }), g = S.gymState(), F = S.all('feedback'), favg = F.length ? (F.reduce(function (s, f) { return s + f.rating; }, 0) / F.length).toFixed(1) : '–';
      var rd = [], j; for (j = ap - 1; j >= 0; j--) { var dd = new Date(); dd.setDate(dd.getDate() - j); var kk = dd.toISOString().slice(0, 10); rd.push({ l: dd.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }), s: ap > 7 ? '' : dd.toLocaleDateString('en-GB', { weekday: 'short' }), n: R.filter(function (r) { return r.createdAt.slice(0, 10) === kk; }).length }); }
      out += '<h3 class="serif" style="margin:22px 0 10px;font-size:1.7rem">Reservations, gym and feedback</h3><div class="kpis"><div class="kpi"><b>' + R.length + '</b>Requests</div><div class="kpi"><b>' + R.filter(function (r) { return r.status === 'new'; }).length + '</b>Awaiting reply</div><div class="kpi"><b>' + g.left + '/' + g.capacity + '</b>Gym places left</div><div class="kpi"><b>' + favg + '</b>Guest rating (' + F.length + ')</div></div><div class="card"><h3>Requests per day</h3>' + vb(rd) + '</div>';
    }
    return out;
  };
  V.overview = V.analytics;
  document.addEventListener('click', function (e) { var t = e.target.closest('[data-ap]'); if (t) { ap = +t.dataset.ap; paint(); } });

  /* ---------- Inbox: guest chat ---------- */
  var thr = null;
  var hm = function (iso) { return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
  var QUICK_G = ['Thank you for contacting The Andover Hotel. How may we help you?', 'We are sorry about this and are looking into it now.', 'May we have your room number or phone number, please?', 'A member of our team will call you shortly.'];
  var QUICK = ['Your order is being prepared and will be with you shortly.', 'Sorry for the delay. It will be ready in about 5 minutes.', 'Could you confirm your table or room number, please?', 'A waiter will call you now.'];
  function msgHtml(m) { return m.from === 'system' ? '<div class="sm">' + esc(m.text) + ' · ' + hm(m.at) + '</div>' : '<div class="mb ' + (m.from === 'staff' ? 'me' : 'gu') + '"><span>' + esc(m.text) + '</span><small>' + (m.from === 'staff' ? esc(m.by || 'Restaurant') + ' · ' : '') + hm(m.at) + '</small></div>'; }
  function qk(t) { return (t.topic || 'restaurant') === 'restaurant' ? QUICK : QUICK_G; }
  function threadView(t) {
    var os = S.all('orders').filter(function (o) { return o.chat === t.id; });
    return '<div class="th"><button class="ic" data-ibk aria-label="Back to conversations">' + IC.back + '</button>' + avc(t.name) + '<div><b>' + esc(t.name) + ' <span class="pill' + ((t.topic || '') === 'complaint' ? ' warn' : '') + '">' + esc(TOPIC_L[t.topic || 'restaurant'] || 'Question') + '</span></b><div class="note">' + esc(t.loc || 'Contact not given') + '</div></div></div>' +
      (os.length ? '<div class="chips">' + os.slice(0, 3).map(function (o) { return '<button class="chip" data-nav="orders">' + esc(o.ref) + ' · ' + esc(o.status) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="msgs" id="msgs">' + (t.msgs.length ? t.msgs.map(msgHtml).join('') : '<p class="note" style="text-align:center">No messages yet.</p>') + '</div>' +
      '<div class="chips qk">' + qk(t).map(function (q, i) { return '<button class="chip" data-qr="' + i + '">' + esc(q.length > 38 ? q.slice(0, 36) + '…' : q) + '</button>'; }).join('') + '</div>' +
      '<form class="cf" id="cf"><input name="t" autocomplete="off" placeholder="Reply to ' + esc(t.name) + '" aria-label="Your reply" required><button class="btn" type="submit">Send</button></form>';
  }
  V.inbox = function () {
    var list = myChats().slice().sort(function (a, b) { return b.updatedAt > a.updatedAt ? 1 : -1; }), cur_ = thr ? S.get('chats', thr) : null;
    return '<div class="inbox' + (cur_ ? ' has' : '') + '"><div class="tl"><h2>Inbox</h2>' + (list.length ? list.map(function (t) {
      var m = t.msgs[t.msgs.length - 1] || { text: '', at: t.updatedAt };
      return '<button class="trow ' + (thr === t.id ? 'on' : '') + '" data-thr="' + t.id + '">' + avc(t.name) + '<span class="tx"><b>' + esc(t.name) + (t.loc ? ' <small>' + esc(t.loc) + '</small>' : '') + '</b><span class="snip">' + (m.from === 'staff' ? 'You: ' : '') + esc(m.text.slice(0, 70)) + '</span></span><span class="mt">' + ago(m.at) + (t.unreadStaff ? '<span class="badge">' + t.unreadStaff + '</span>' : '') + '</span></button>';
    }).join('') : '<p class="note">No conversations yet. Guests message you from any page of the website, and order updates appear here too.</p>') + '</div><div class="tv">' + (cur_ ? threadView(cur_) : '<div class="empty"><span class="okc">' + IC.inbox + '</span><p>Select a conversation to reply.</p></div>') + '</div></div>';
  };
  B.inbox = function () { var m = $('#msgs'); if (m) m.scrollTop = m.scrollHeight; };
  function chatCheck() {
    myChats().forEach(function (t) {
      var n = t.msgs.length, prev = seenMsgs[t.id] || 0; seenMsgs[t.id] = n; if (n <= prev) return; var m = t.msgs[n - 1];
      if (m.from === 'guest' && canChat() && !(cur === 'inbox' && thr === t.id)) notify('New message', (t.loc || t.name) + ': ' + m.text.slice(0, 60), 'inbox:' + t.id);
      if (cur === 'inbox' && thr === t.id) S.chatRead(t.id, 'staff');
    });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-thr]'); if (t) { thr = t.dataset.thr; S.chatRead(thr, 'staff'); return paint(); }
    if (e.target.closest('[data-ibk]')) { thr = null; return paint(); }
    t = e.target.closest('[data-qr]'); if (t && thr) { S.chatPost(thr, 'staff', qk(S.get('chats', thr))[+t.dataset.qr], me.name); return; }
  });
  document.addEventListener('submit', function (e) { if (e.target.id !== 'cf') return; e.preventDefault(); var i = e.target.elements.t, v = i.value.trim(); if (!v || !thr) return; i.value = ''; S.chatPost(thr, 'staff', v, me.name); });

  /* ---------- Manage: everything adjustable ---------- */
  var TILE = { payments: ['Payments', 'Online payments, deposits, refunds and settings', IC.pencil], rooms: ['Rooms and rates', 'Categories, room counts, rates and photos', IC.pencil], amenities: ['Amenities', 'What is offered, with tags and links', IC.pencil], info: ['Hotel information', 'Check-in, Wi-Fi, parking, policies and nearby places', IC.pencil], reservations: ['Reservations', 'Room, package and event requests', IC.user], orders: ['Live orders', 'The kitchen and bar board', IC.cart], menu: ['Menu and restaurant page', 'Items, prices, photos, sections and page text', IC.pencil], qr: ['Table and room codes', 'Print the codes guests scan', svg('<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>')], events: ['Events and conferences', 'Enquiries, page notice and WhatsApp', svg('<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>')], gym: ['Gym membership', 'Members, cards and entry scans', svg('<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/>')], spa: ['Spa and salon', 'Services, prices, page text and WhatsApp', svg('<path d="M12 21c-4-3-7-6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4-3 7-7 10z"/>')], reviews: ['Guest reviews', 'Google and Tripadvisor reviews shown on the home page', svg('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>')], packages: ['Packages', 'Seasonal offers and discounts', svg('<path d="M20 12v8H4v-8M2 7h20v5H2zM12 7v13M12 7C9 7 8 3 10.5 3S14 5.5 12 7zM12 7c3 0 4-4 1.5-4S10 5.5 12 7z"/>')], feedback: ['Guest feedback', 'Ratings and comments', svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>')], settings: ['Settings', 'Reminders, gym limit and demo tools', svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>')], log: ['Activity log', 'Who did what and when', svg('<path d="M5 4h14v16H5zM9 9h6M9 13h6M9 17h3"/>')] };
  V.manage = function () {
    var c = counts(), tiles = NAV.filter(function (n) { return TILE[n[0]] && n[2].indexOf(me.role) > -1; }).map(function (n) { var t = TILE[n[0]], b = n[0] === 'orders' ? c.orders : n[0] === 'reservations' ? c.reservations : 0; return '<button class="tile" data-nav="' + n[0] + '"><span class="ti">' + t[2] + '</span><span class="tt"><b>' + t[0] + '</b><span>' + t[1] + '</span></span>' + (b ? '<span class="badge">' + b + '</span>' : '') + IC.chev + '</button>'; }).join('');
    return '<h2>Manage</h2><p class="note">Everything on the public website is managed from here, based on your role.</p><div class="tiles">' + tiles + '</div>' +
      '<h3 class="serif" style="margin:26px 0 10px;font-size:1.7rem">Your account and alerts</h3><div class="card"><div class="pf"><span class="av">' + esc(me.name.charAt(0)) + '</span><div><b>' + esc(me.name) + '</b><div class="note">' + me.role + '</div></div></div><div class="actions"><button class="btn ghost sm" data-act="sound">Sound: ' + (sound ? 'on' : 'off') + '</button><button class="btn ghost sm" data-act="notif">Enable phone and desktop alerts</button><button class="ic themebtn" data-act="theme" type="button" title="Switch light or dark mode" aria-label="Switch light or dark mode"><svg class="i-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="i-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button><button class="btn ghost sm" data-act="logout">Sign out</button></div></div>';
  };

  /* ---------- search and quick actions ---------- */
  function searchDlg() { dlg('<h2 style="font-size:1.8rem">Search</h2><input id="gs" type="search" placeholder="Orders, requests, guests, menu items" autocomplete="off" aria-label="Search"><div id="gsr" class="gsr"></div>'); setTimeout(function () { var i = $('#gs'); if (i) i.focus(); }, 60); }
  function searchRun(q) {
    q = q.trim().toLowerCase(); var out = [], hit = function (s) { return String(s).toLowerCase().indexOf(q) > -1; };
    if (!q) return '<p class="note">Type to search across orders, requests, conversations and menu items.</p>';
    if (canOrders()) S.all('orders').filter(function (o) { return !o.demo && hit(o.ref + ' ' + o.loc + ' ' + o.name); }).slice(0, 5).forEach(function (o) { out.push(['Order ' + o.ref, o.loc + ' · ' + o.status, 'orders']); });
    if (canRes()) S.all('reservations').filter(function (r) { return hit(r.ref + ' ' + r.name); }).slice(0, 5).forEach(function (r) { out.push(['Request ' + r.ref, r.name + ' · ' + r.status, 'reservations']); });
    if (canChat()) myChats().filter(function (t) { return hit(t.name + ' ' + t.loc); }).slice(0, 4).forEach(function (t) { out.push(['Chat: ' + t.name, t.loc || '', 'inbox:' + t.id]); });
    if (canOrders()) S.all('menu').filter(function (m) { return hit(m.name); }).slice(0, 6).forEach(function (m) { out.push(['Menu: ' + m.name, S.money(m.price) + ' · ' + (m.available ? 'available' : 'sold out'), 'menu']); });
    return out.length ? out.map(function (r) { return '<button class="trow" data-go="' + r[2] + '"><span class="tx"><b>' + esc(r[0]) + '</b><span class="snip">' + esc(r[1]) + '</span></span>' + IC.chev + '</button>'; }).join('') : '<p class="note">Nothing found for "' + esc(q) + '".</p>';
  }
  document.addEventListener('input', function (e) { if (e.target.id === 'gs') $('#gsr').innerHTML = searchRun(e.target.value); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'), a = t && t.dataset.act;
    if (a === 'search') { e.stopPropagation(); return searchDlg(); }
    if (a === 'plus') {
      e.stopPropagation(); var items = [['New menu item', 'menu', 'newitem'], ['Print table and room codes', 'qr'], ['Register a gym member', 'gym'], ['New package', 'packages']].filter(function (x) { return allowed(x[1]); });
      return dlg('<h2 style="font-size:1.8rem">Quick actions</h2>' + items.map(function (x) { return '<button class="trow" data-go="' + x[1] + '" ' + (x[2] ? 'data-after="' + x[2] + '"' : '') + '><span class="tx"><b>' + x[0] + '</b></span>' + IC.chev + '</button>'; }).join(''));
    }
    t = e.target.closest('[data-go]'); if (t) { undlg(); open(t.dataset.go); if (t.dataset.after === 'newitem') { medit = null; mimg = ''; itemForm(); } }
  }, true);
  var payPill = function (r) { return r.payStatus && r.payStatus !== 'unpaid' ? ' <span class="pill paid">' + esc(r.payStatus) + '</span>' : r.kind === 'event' ? '' : ' <span class="pill">unpaid</span>'; };
  V.reservations = function () {
    var list = S.all('reservations').filter(function (r) { return rf === 'all' || r.status === rf; }), lim = S.settings().reminderMinutes;
    return '<h2>Reservation requests</h2><div class="hint">Alerts: sound and pop-up on arrival, reminder after <b>' + lim + ' min</b> if unattended, escalation to the manager after ' + S.settings().escalateMinutes + ' min.</div><div class="tabs" style="position:static">' + ['all', 'new', 'accepted', 'declined', 'cancelled', 'completed'].map(function (s) { return '<button class="' + (rf === s ? 'on' : '') + '" data-rf="' + s + '">' + s + '</button>'; }).join('') + '</div>' +
      '<div class="tw"><table><thead><tr><th>Ref</th><th>Guest</th><th>Request</th><th>Dates</th><th>Received</th><th>Status</th><th></th></tr></thead><tbody>' + (list.length ? list.map(function (r) { return '<tr class="' + (r.status === 'new' && mins(r.createdAt) >= lim ? 'late' : '') + '"><td>' + r.ref + '</td><td>' + esc(r.name) + '<div class="note">' + esc(r.phone) + '</div></td><td>' + (r.kind === 'package' ? 'Package: ' + esc(r.pkg.name) : r.kind === 'event' ? 'Event: ' + esc(r.eventType) : esc(r.roomName)) + '</td><td>' + r.arrive + (r.depart ? ' → ' + r.depart : '') + '</td><td>' + ago(r.createdAt) + '</td><td><span class="pill">' + r.status + '</span>' + payPill(r) + '</td><td><button class="btn sm ghost" data-open="' + r.id + '">Open</button></td></tr>'; }).join('') : '<tr><td colspan="7" class="note">No requests.</td></tr>') + '</tbody></table></div>';
  };
  function resDetail(id) {
    var r = S.get('reservations', id); if (!r) return;
    var act = function (s, l, cls) { return '<button class="btn sm ' + (cls || '') + '" data-rs="' + s + '" data-id="' + id + '">' + l + '</button>'; };
    dlg('<div class="eyebrow">' + r.ref + ' · ' + r.status + (r.guestId ? ' · registered guest' : '') + '</div><h2 style="font-size:1.9rem">' + esc(r.name) + '</h2><p><a href="tel:' + esc(r.phone) + '">' + esc(r.phone) + '</a> · <a target="_blank" rel="noopener" href="' + wa(r.phone) + '">WhatsApp the guest</a>' + (r.email ? ' · <a href="mailto:' + esc(r.email) + '">' + esc(r.email) + '</a>' : '') + '</p>' +
      '<table><tr><th>Request</th><td>' + (r.kind === 'package' ? 'Package' : r.kind === 'event' ? 'Event (' + esc(r.eventType) + ', ' + esc(r.venue) + ')' : esc(r.roomName)) + '</td></tr><tr><th>Dates</th><td>' + r.arrive + (r.depart ? ' to ' + r.depart : '') + '</td></tr><tr><th>Guests</th><td>' + esc(r.adults) + ' adults' + (r.children ? ', ' + esc(r.children) + ' children' : '') + '</td></tr>' +
      (r.kind !== 'event' ? '<tr><th>Payment</th><td>' + (r.payStatus && r.payStatus !== 'unpaid' ? '<b>' + esc(r.payStatus) + '</b>: ' + S.money(r.paid) + ' of ' + S.money(r.total) + (r.total > r.paid ? ' (balance ' + S.money(r.total - r.paid) + ' at the hotel)' : '') + ' · ref ' + esc(r.payRef) : 'Not paid online' + (r.total ? ' · total ' + S.money(r.total) : '')) + '</td></tr>' : '') + (r.occasion ? '<tr><th>Occasion</th><td>' + esc(r.occasion) + '</td></tr>' : '') + (r.shuttle ? '<tr><th>Airport shuttle</th><td>Requested (complimentary)</td></tr>' : '') + (r.notes ? '<tr><th>Notes</th><td>' + esc(r.notes) + '</td></tr>' : '') + '</table>' +
      (r.pkg ? '<div class="card" style="margin-top:12px"><b>' + esc(r.pkg.name) + '</b> (snapshot at time of request)<ul>' + r.pkg.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul><span class="rack">' + S.money(r.pkg.rack) + '</span> <b>' + S.money(r.pkg.price) + '</b> · guest saves ' + S.money(r.pkg.saving) + '</div>' : '') +
      '<div class="actions">' + (r.status === 'new' ? act('accepted', 'Accept') + act('declined', 'Decline', 'ghost') : '') + (r.status === 'accepted' ? act('completed', 'Mark completed') : '') + (['new', 'accepted'].indexOf(r.status) > -1 ? act('cancelled', 'Cancel', 'ghost') : '') + '</div>');
  }
  V.orders = function () {
    var os = S.all('orders').filter(function (o) { return !o.demo && (o.status !== 'Served' || o.createdAt.slice(0, 10) === S.today()); }), next = { New: 'Accept', Accepted: 'Start preparing', Preparing: 'Mark ready', Ready: 'Mark served' };
    return '<h2>Live orders</h2><div class="hint">The waiter phones the guest to confirm, then collects payment at service. Orders unaccepted after 5 minutes trigger a reminder.</div><div class="board">' + STAT_O.map(function (s) {
      return '<div class="col"><h4>' + s + ' (' + os.filter(function (o) { return o.status === s; }).length + ')</h4>' + os.filter(function (o) { return o.status === s; }).map(function (o) {
        return '<div class="ord ' + (s === 'New' && mins(o.createdAt) >= 5 ? 'late' : '') + '"><b>' + esc(o.loc) + '</b> <span class="note">' + o.ref + ' · ' + ago(o.createdAt) + '</span><div>' + o.lines.map(function (l) { return l.qty + ' × ' + esc(l.name); }).join('<br>') + '</div>' + (o.notes ? '<div class="note">Note: ' + esc(o.notes) + '</div>' : '') + '<div class="note">' + esc(o.name) + ' · <a href="tel:' + esc(o.phone) + '">' + esc(o.phone) + '</a></div><b>' + S.money(o.total) + '</b>' +
          '<div class="actions">' + (next[s] ? '<button class="btn sm" data-ord="' + o.id + '">' + next[s] + '</button>' : '') + '<button class="btn sm ghost" data-ticket="' + o.id + '">Print ticket</button>' + (s !== 'Served' ? '<button class="btn sm ghost" data-ordx="' + o.id + '">Cancel</button>' : '') + '</div></div>';
      }).join('') + '</div>';
    }).join('') + '</div>';
  };
  /* ---------- menu and restaurant page (manager, restaurant) ---------- */
  var mt = 'items', mg = 'All', msec = 'All', mq = '', medit = null, mimg = '', rimg = null;
  var secName = function (id) { var s = S.all('sections').find(function (x) { return x.id === id; }); return s ? s.name : id; };
  var slug = function (t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || S.uid(); };
  var thumb = function (src, big) { return src ? '<img class="mthumb' + (big ? ' big' : '') + '" src="' + src + '" alt="">' : '<span class="mthumb' + (big ? ' big' : '') + ' none">No photo</span>'; };
  function itemRows(it, first, last) {
    return '<tr><td style="width:96px"><label style="display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer">' + thumb(it.image) + '<span class="note" style="color:var(--accent);text-decoration:underline">' + (it.image ? 'Change photo' : 'Add photo') + '</span><input type="file" accept="image/*" data-quickphoto="' + it.id + '" style="position:absolute;width:1px;height:1px;opacity:0" aria-label="Photo for ' + esc(it.name) + '"></label></td><td><b>' + esc(it.name) + '</b><div class="note">' + esc(it.desc) + '</div>' + (it.from && it.to ? '<div class="note" style="color:var(--accent)">Serving ' + esc(it.from) + ' to ' + esc(it.to) + '</div>' : '') + '</td><td><input type="number" style="width:110px" min="0" value="' + it.price + '" data-price="' + it.id + '" aria-label="Price for ' + esc(it.name) + '"></td>' +
      '<td><button class="btn sm ' + (it.available ? '' : 'ghost') + '" data-avail="' + it.id + '">' + (it.available ? 'Available' : 'Sold out') + '</button></td>' +
      '<td style="white-space:nowrap"><button class="btn sm ghost" data-mup="' + it.id + '" ' + (first ? 'disabled' : '') + ' aria-label="Move up">↑</button> <button class="btn sm ghost" data-mdn="' + it.id + '" ' + (last ? 'disabled' : '') + ' aria-label="Move down">↓</button> <button class="btn sm ghost" data-medit="' + it.id + '">Edit</button> <button class="btn sm ghost" data-delmenu="' + it.id + '">Remove</button></td></tr>';
  }
  function menuBody() {
    var all = S.all('menu'), secs = S.all('sections'), st = S.settings();
    if (mt === 'items') {
      var term = mq.trim().toLowerCase(), shown = secs.filter(function (s) { return (mg === 'All' || s.group === mg) && (msec === 'All' || s.id === msec); });
      var out = '<div class="actions" style="margin:0 0 12px;align-items:end"><div><label>Show</label><select id="mg">' + ['All', 'Food', 'Drinks'].map(function (g) { return '<option' + (g === mg ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select></div>' +
        '<div><label>Section</label><select id="msec"><option value="All">All sections</option>' + secs.filter(function (s) { return mg === 'All' || s.group === mg; }).map(function (s) { return '<option value="' + s.id + '"' + (s.id === msec ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></div>' +
        '<div style="flex:1;min-width:200px"><label>Search</label><input id="msearch" type="search" placeholder="Search items" value="' + esc(mq) + '"></div><button class="btn" data-mnew>Add item</button></div>';
      var sold = all.filter(function (i) { return !i.available; }).length;
      out += '<p class="note">' + all.length + ' items · ' + (all.length - sold) + ' available · ' + sold + ' sold out · ' + all.filter(function (i) { return i.image; }).length + ' with photos</p>';
      var any = false;
      shown.forEach(function (s) {
        var rows = all.filter(function (i) { return i.section === s.id; }), vis = rows.filter(function (i) { return !term || (i.name + ' ' + i.desc).toLowerCase().indexOf(term) > -1; });
        if (term && !vis.length) return; any = true;
        out += '<div class="card" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><h3 style="margin:0" class="serif">' + esc(s.name) + ' <span class="pill">' + s.group + '</span></h3><span class="note">' + rows.length + ' item' + (rows.length === 1 ? '' : 's') + '</span></div>' +
          (vis.length ? '<div class="tw"><table class="itbl"><thead><tr><th></th><th>Item</th><th>Price (₦)</th><th>Status</th><th></th></tr></thead><tbody>' + vis.map(function (it, n) { return itemRows(it, n === 0 || !!term, n === vis.length - 1 || !!term); }).join('') + '</tbody></table></div>' : '<p class="note">No items in this section yet.</p>') + '</div>';
      });
      return out + (any ? '' : '<p class="note">Nothing matches.</p>');
    }
    if (mt === 'sections') {
      return ['Food', 'Drinks'].map(function (g) {
        var list = secs.filter(function (s) { return s.group === g; });
        return '<div class="card" style="margin-bottom:14px"><h3 class="serif" style="margin-top:0">' + g + ' sections</h3>' + (list.length ? list.map(function (s, n) {
          var c = all.filter(function (i) { return i.section === s.id; }).length;
          return '<div class="row" style="align-items:center;grid-template-columns:1fr auto;gap:10px;margin-bottom:8px"><div><input value="' + esc(s.name) + '" data-secname="' + s.id + '" aria-label="Section name"><span class="note">' + c + ' item' + (c === 1 ? '' : 's') + '</span></div><div style="white-space:nowrap"><button class="btn sm ghost" data-sup="' + s.id + '" ' + (n === 0 ? 'disabled' : '') + ' aria-label="Move up">↑</button> <button class="btn sm ghost" data-sdn="' + s.id + '" ' + (n === list.length - 1 ? 'disabled' : '') + ' aria-label="Move down">↓</button> <button class="btn sm ghost" data-sdel="' + s.id + '">Remove</button></div></div>';
        }).join('') : '<p class="note">No sections.</p>') + '</div>';
      }).join('') + '<form class="card" id="sf2"><h3 class="serif" style="margin-top:0">Add a section</h3><div class="row"><div><label>Goes under</label><select name="group"><option>Food</option><option>Drinks</option></select></div><div><label>Section name</label><input name="name" required placeholder="e.g. Desserts"></div></div><div class="actions"><button class="btn" type="submit">Add section</button></div></form>';
    }
    if (mt === 'page') {
      var im = rimg === null ? st.restHeroImage : rimg;
      return '<form class="card" id="rp"><h3 class="serif" style="margin-top:0">What guests see at the top of the Restaurant page</h3><div class="row"><div><label>Small heading</label><input name="restEyebrow" value="' + esc(st.restEyebrow) + '"></div><div><label>Page title</label><input name="restTitle" value="' + esc(st.restTitle) + '"></div></div>' +
        '<label>Introduction</label><textarea name="restLead" rows="3">' + esc(st.restLead) + '</textarea><label>Preparation times note</label><textarea name="restNote" rows="2">' + esc(st.restNote) + '</textarea>' +
        '<label>Top banner photo</label><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">' + thumb(im, true) + '<div><input type="file" id="rfile" accept="image/*"><div class="actions" style="margin:8px 0 0"><button class="btn sm ghost" type="button" data-rimgx>Remove photo</button></div><p class="note" style="margin:6px 0 0">Wide photos work best. It is shrunk automatically.</p></div></div>' +
        '<label style="margin-top:14px"><input type="checkbox" name="showItemPhotos" style="width:auto" ' + (st.showItemPhotos ? 'checked' : '') + '> Show item photos on the menu</label>' +
        '<div class="actions"><button class="btn" type="submit">Save page</button><a class="btn ghost" href="../restaurant.html" target="_blank" rel="noopener">View the page</a></div></form>';
    }
    return '<form class="card" id="ro"><h3 class="serif" style="margin-top:0">Ordering</h3><p>Online ordering is currently <b>' + (st.orderingOpen ? 'open' : 'paused') + '</b>. Pausing hides the Add buttons and stops new orders; guests can still read the menu.</p>' +
      '<label>Message shown to guests while paused</label><input name="orderingClosedMsg" value="' + esc(st.orderingClosedMsg) + '"><div class="actions"><button class="btn" type="button" data-otog>' + (st.orderingOpen ? 'Pause ordering' : 'Resume ordering') + '</button><button class="btn ghost" type="submit">Save message</button></div></form>';
  }
  function menuTabs() { return '<div class="tabs" style="position:static;margin-top:0">' + [['items', 'Items and photos'], ['sections', 'Sections'], ['page', 'Page content'], ['ordering', 'Ordering']].map(function (t) { return '<button class="' + (mt === t[0] ? 'on' : '') + '" data-mt="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>'; }
  V.menu = function () { return '<h2>Restaurant menu</h2><p class="note">One menu serves the restaurant, the pool bar and the main bar. Everything guests see on the Restaurant page is edited here: items, prices, photos, sections, the page text and the banner photo.</p><div id="mtabs">' + menuTabs() + '</div><div id="mbody">' + menuBody() + '</div>'; };
  var mrepaint = function () { var b = $('#mbody'); if (b) { b.innerHTML = menuBody(); var t = $('#mtabs'); if (t) t.innerHTML = menuTabs(); } };
  function itemForm() {
    var it = medit || {}, secs = S.all('sections'), g = it.group || 'Food';
    var opts = function (grp, sel) { return secs.filter(function (s) { return s.group === grp; }).map(function (s) { return '<option value="' + s.id + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '<option value="__new">+ New section…</option>'; };
    dlg('<h2 style="font-size:1.8rem">' + (it.id ? 'Edit item' : 'Add item') + '</h2><form id="mi"><div class="row"><div><label>Name</label><input name="name" required value="' + esc(it.name || '') + '"></div><div><label>Price (₦)</label><input name="price" type="number" min="0" required value="' + (it.price == null ? '' : it.price) + '"></div></div>' +
      '<div class="row"><div><label>Menu</label><select name="group" id="migroup"><option' + (g === 'Food' ? ' selected' : '') + '>Food</option><option' + (g === 'Drinks' ? ' selected' : '') + '>Drinks</option></select></div><div><label>Section</label><select name="section" id="misec">' + opts(g, it.section) + '</select><input name="newsec" id="minew" placeholder="New section name" hidden style="margin-top:6px"></div></div>' +
      '<label>Description</label><textarea name="desc" rows="2">' + esc(it.desc || '') + '</textarea><div class="row"><div><label>Preparation</label><select name="kind">' + [['meal', 'Meal (up to 40 min)'], ['drink', 'Drink (immediate)'], ['smoothie', 'Smoothie (up to 5 min)']].map(function (k) { return '<option value="' + k[0] + '"' + ((it.kind || (g === 'Drinks' ? 'drink' : 'meal')) === k[0] ? ' selected' : '') + '>' + k[1] + '</option>'; }).join('') + '</select></div><div><label>Status</label><select name="available"><option value="1"' + (it.available === false ? '' : ' selected') + '>Available</option><option value="0"' + (it.available === false ? ' selected' : '') + '>Sold out</option></select></div></div>' +
      '<div class="row"><div><label>Serving from</label><input type="time" name="from" value="' + esc(it.from || '') + '"></div><div><label>Serving until</label><input type="time" name="to" value="' + esc(it.to || '') + '"></div></div><p class="note" style="margin:-4px 0 12px">Leave both empty to serve all day. Hours may run past midnight, for example 16:00 to 03:00. Outside these hours the guest sees "Back at …" and cannot order the item.</p>' +
      '<label>Photo</label><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span id="mipv">' + thumb(mimg, true) + '</span><div><input type="file" id="mifile" accept="image/*"><div class="actions" style="margin:8px 0 0"><button class="btn sm ghost" type="button" data-mimgx>Remove photo</button></div></div></div>' +
      '<div class="actions"><button class="btn" type="submit">' + (it.id ? 'Save changes' : 'Add to menu') + '</button><button class="btn ghost" type="button" data-close>Cancel</button></div></form>');
  }
  var swapIn = function (coll, id, dir, same) {
    var a = S.all(coll), i = a.findIndex(function (x) { return x.id === id; }); if (i < 0) return; var j = i + dir; while (j >= 0 && j < a.length && !same(a[j], a[i])) j += dir; if (j < 0 || j >= a.length) return;
    var t = a[i]; a[i] = a[j]; a[j] = t; S.replace(coll, a);
  };
  document.addEventListener('click', function (e) {
    var t, g = function (a) { t = e.target.closest('[' + a + ']'); return t ? t.getAttribute(a) : null; }, v;
    if ((v = g('data-mt'))) { mt = v; rimg = null; return mrepaint(); }
    if (g('data-mnew') !== null && t) { medit = null; mimg = ''; return itemForm(); }
    if ((v = g('data-medit'))) { medit = S.get('menu', v); mimg = medit.image || ''; return itemForm(); }
    if (g('data-mimgx') !== null && t) { mimg = ''; $('#mipv').innerHTML = thumb('', true); var f = $('#mifile'); if (f) f.value = ''; return; }
    if (g('data-rimgx') !== null && t) { rimg = ''; return mrepaint(); }
    if ((v = g('data-mup'))) { var a0 = S.get('menu', v); return swapIn('menu', v, -1, function (x) { return x.section === a0.section; }); }
    if ((v = g('data-mdn'))) { var a1 = S.get('menu', v); return swapIn('menu', v, 1, function (x) { return x.section === a1.section; }); }
    if ((v = g('data-sup'))) { var s0 = S.all('sections').find(function (x) { return x.id === v; }); return swapIn('sections', v, -1, function (x) { return x.group === s0.group; }); }
    if ((v = g('data-sdn'))) { var s1 = S.all('sections').find(function (x) { return x.id === v; }); return swapIn('sections', v, 1, function (x) { return x.group === s1.group; }); }
    if ((v = g('data-sdel'))) { if (S.all('menu').some(function (i) { return i.section === v; })) return window.toast('Move or remove the items in this section first.'); if (confirm('Remove this section?')) { S.replace('sections', S.all('sections').filter(function (x) { return x.id !== v; })); S.log(me.name, 'Menu section removed'); } return; }
    if (g('data-otog') !== null && t) { var o = !S.settings().orderingOpen; S.saveSettings({ orderingOpen: o }); S.log(me.name, o ? 'Ordering resumed' : 'Ordering paused'); return paint(); }
  }, true);
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'msearch') { mq = t.value; var l = $('#mbody'); var pos = t.selectionStart; mrepaint(); var n = $('#msearch'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'mg') { mg = t.value; msec = 'All'; mrepaint(); }
    if (t.id === 'msec') { msec = t.value; mrepaint(); }
    if (t.dataset.secname) { var nm = t.value.trim(); if (nm) { S.replace('sections', S.all('sections').map(function (s) { return s.id === t.dataset.secname ? Object.assign({}, s, { name: nm }) : s; })); window.toast('Section renamed'); } }
    if (t.id === 'migroup') { var g = t.value, secs = S.all('sections').filter(function (s) { return s.group === g; }); $('#misec').innerHTML = secs.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + '</option>'; }).join('') + '<option value="__new">+ New section…</option>'; $('#minew').hidden = true; }
    if (t.id === 'misec') { $('#minew').hidden = t.value !== '__new'; }
    if (t.dataset && t.dataset.quickphoto && t.files[0]) { var qid = t.dataset.quickphoto; window.fileToImage(t.files[0], 720, function (u) { S.patch('menu', qid, { image: u }); mrepaint(); }); return; }
    if (t.id === 'mifile' && t.files[0]) window.fileToImage(t.files[0], 720, function (u) { mimg = u; $('#mipv').innerHTML = thumb(u, true); });
    if (t.id === 'rfile' && t.files[0]) window.fileToImage(t.files[0], 1500, function (u) { rimg = u; var form = $('#rp'); var keep = form ? Object.fromEntries(new FormData(form).entries()) : null; mrepaint(); if (keep) { var f2 = $('#rp'); Object.keys(keep).forEach(function (k) { if (f2.elements[k] && f2.elements[k].type !== 'checkbox' && f2.elements[k].type !== 'file') f2.elements[k].value = keep[k]; }); } });
  });
  document.addEventListener('submit', function (e) {
    var f = e.target, fd = function () { return Object.fromEntries(new FormData(f).entries()); };
    if (f.id === 'mi') {
      e.preventDefault(); var d = fd(), sec = d.section;
      if (sec === '__new') { var nn = (d.newsec || '').trim(); if (!nn) return window.toast('Enter a name for the new section.'); sec = slug(nn); if (S.all('sections').some(function (s) { return s.id === sec; })) sec += '-' + S.uid().slice(-3); S.replace('sections', S.all('sections').concat([{ id: sec, group: d.group, name: nn }])); }
      var row = { name: d.name.trim(), price: +d.price || 0, group: d.group, section: sec, desc: (d.desc || '').trim(), kind: d.kind, available: d.available === '1', image: mimg, from: d.from && d.to ? d.from : '', to: d.from && d.to ? d.to : '' };
      if (medit && medit.id) { S.patch('menu', medit.id, row); S.log(me.name, 'Menu item updated: ' + row.name); window.toast('Item saved'); }
      else { var all = S.all('menu'), last = -1; all.forEach(function (x, i) { if (x.section === sec) last = i; }); var nrow = Object.assign({ id: S.uid(), createdAt: new Date().toISOString() }, row); if (last >= 0) { all.splice(last + 1, 0, nrow); S.replace('menu', all); } else S.replace('menu', all.concat([nrow])); S.log(me.name, 'Menu item added: ' + row.name); window.toast('Item added'); }
      medit = null; undlg(); paint(); return;
    }
    if (f.id === 'sf2') { e.preventDefault(); var s = fd(), nm = s.name.trim(), id = slug(nm); if (S.all('sections').some(function (x) { return x.id === id; })) id += '-' + S.uid().slice(-3); S.replace('sections', S.all('sections').concat([{ id: id, group: s.group, name: nm }])); S.log(me.name, 'Menu section added: ' + nm); window.toast('Section added'); return; }
    if (f.id === 'rp') { e.preventDefault(); var p = fd(); S.saveSettings({ restEyebrow: p.restEyebrow, restTitle: p.restTitle, restLead: p.restLead, restNote: p.restNote, showItemPhotos: !!f.elements.showItemPhotos.checked, restHeroImage: rimg === null ? S.settings().restHeroImage : rimg }); rimg = null; S.log(me.name, 'Restaurant page updated'); window.toast('Page saved'); return paint(); }
    if (f.id === 'ro') { e.preventDefault(); S.saveSettings({ orderingClosedMsg: fd().orderingClosedMsg }); window.toast('Message saved'); }
  }, true);
  V.qr = function () { return '<h2>Table and room codes</h2><p class="note">Each code opens the menu with the table or room number already filled in. Print and place on tables and in rooms. Codes point to: <code id="qbase"></code></p><form class="card" id="qf"><div class="row"><div><label>Tables (e.g. 1-20)</label><input name="tables" value="1-10"></div><div><label>Rooms (e.g. 101-110, 201-210)</label><input name="rooms" value="101-104"></div></div><label>Other labels (optional, comma separated)</label><input name="bars" value=""><div class="actions"><button class="btn" type="submit">Generate</button><button class="btn ghost" type="button" data-act="printqr">Print sheet</button></div></form><div id="qout" style="margin-top:16px"></div>'; };
  B.qr = function () { var base = new URL('../restaurant.html', location.href).href; $('#qbase').textContent = base + '?loc=…'; $('#qf').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); };
  function range(s, pre) { var out = []; String(s).split(',').forEach(function (p) { p = p.trim(); var m = p.match(/^(\d+)\s*-\s*(\d+)$/); if (m) for (var i = +m[1]; i <= Math.min(+m[2], +m[1] + 300); i++) out.push(pre + ' ' + i); else if (p) out.push(pre + ' ' + p); }); return out; }

  var memberView = null;
  V.gym = function () {
    var g = S.gymState(), s = S.settings(), M = S.all('members'), soon = M.filter(function (m) { var d = (new Date(m.end + 'T12:00:00') - Date.now()) / 864e5; return d <= 7 && d >= 0; });
    return '<h2>Gym membership</h2><div class="kpis"><div class="kpi"><b>' + g.active + ' / ' + g.capacity + '</b>Active members</div><div class="kpi"><b>' + g.left + '</b>Places left</div><div class="kpi"><span class="pill ' + (g.open ? 'ok' : 'no') + '">' + (g.open ? 'Registration open' : g.full ? 'Full (automatic)' : 'Closed') + '</span><div class="actions"><button class="btn sm" data-act="gymtoggle">' + (s.gymRegistration === 'open' ? 'Close registration' : 'Open registration') + '</button></div></div></div>' +
      '<div class="grid g2"><div class="card"><h3>Entry check</h3><p class="note">Scan the member’s card (a scanner types the code here) or type the member number.</p><form id="scan"><input name="code" placeholder="AND-M-0001" autocomplete="off"><div class="actions"><button class="btn" type="submit">Check and log visit</button></div></form><div id="scanout"></div></div>' +
      '<form class="card" id="gf"><h3>Register member</h3><p class="note">Only after the membership payment is confirmed. Membership runs three months.</p>' + (g.open ? '' : '<p class="err">Registration is closed. Open it above to register a new member.</p>') +
      '<div class="row"><div><label>Full name</label><input name="name" required></div><div><label>Phone</label><input name="phone" required></div></div><div class="row"><div><label>Email</label><input name="email" type="email"></div><div><label>Start date</label><input name="start" type="date" value="' + S.today() + '" required></div></div><label>Address</label><input name="address"><div class="row"><div><label>Emergency contact name</label><input name="ecn"></div><div><label>Emergency contact phone</label><input name="ecp"></div></div><label>Photo</label><input name="photo" type="file" accept="image/*" capture="user"><div class="actions"><button class="btn" type="submit" ' + (g.open ? '' : 'disabled') + '>Save member and prepare card</button></div></form></div>' +
      (soon.length ? '<div class="card" style="margin-top:16px"><h3>Expiring within 7 days</h3>' + soon.map(function (m) { return '<p>' + esc(m.name) + ' (' + m.ref + ') ends ' + m.end + ' <button class="btn sm ghost" data-copy="Dear ' + esc(m.name.split(' ')[0]) + ', your ' + esc(A.name) + ' gym membership ends on ' + m.end + '. Please visit reception to renew. Thank you.">Copy reminder message</button></p>'; }).join('') + '</div>' : '') +
      '<div class="tw card" style="margin-top:16px"><h3>Members</h3><table><thead><tr><th></th><th>Member</th><th>Period</th><th>Status</th><th>Visits</th><th></th></tr></thead><tbody>' + (M.length ? M.map(function (m) { return '<tr><td>' + (m.photo ? '<img class="member-photo" style="width:44px;height:54px" src="' + m.photo + '" alt="">' : '') + '</td><td><b>' + esc(m.name) + '</b><div class="note">' + m.ref + ' · ' + esc(m.phone) + '</div></td><td>' + m.start + ' → ' + m.end + '</td><td><span class="pill ' + (S.memberStatus(m) === 'Active' ? 'ok' : 'no') + '">' + S.memberStatus(m) + '</span></td><td>' + (m.visits || 0) + '</td><td><button class="btn sm ghost" data-card="' + m.id + '">Card</button></td></tr>'; }).join('') : '<tr><td colspan="6" class="note">No members yet.</td></tr>') + '</tbody></table></div>' +
      '<form class="card" id="gsf" style="margin-top:16px"><h3>Gym page text and contact</h3><p class="note">Shown on the public Gym page. Leave the notice empty to hide it.</p><label>Notice on the page (for example: Closed for cleaning on Sunday, 2 to 4 pm)</label><input name="gymNotice" maxlength="160" value="' + esc(s.gymNotice || '') + '"><label>Reception WhatsApp number</label><input name="gymWhatsapp" value="' + esc(s.gymWhatsapp || '') + '" placeholder="2347039037507"><div class="actions"><button class="btn" type="submit">Save</button></div></form>';
  };
  function memberCard(m) { return '<div class="mcard"><h3>' + esc(A.name) + ' · Gym Member</h3>' + (m.photo ? '<img class="member-photo" src="' + m.photo + '" alt="">' : '<div class="member-photo"></div>') + '<div><b style="font-size:15px">' + esc(m.name) + '</b><br>No. ' + m.ref + '<br>Valid ' + m.start + ' to ' + m.end + '<div style="margin-top:6px">' + qrOf(m.ref, 90) + '</div></div></div>'; }
  function resize(file, cb) { var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () { var w = 240, h = Math.round(im.height * w / im.width), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); cb(c.toDataURL('image/jpeg', .72)); }; im.onerror = function () { cb(''); }; im.src = r.result; }; r.readAsDataURL(file); }

  V.packages = function () {
    if (!pk) pk = { name: '', season: '', description: '', start: S.today(), end: '', status: 'draft', items: [], discountMode: 'final', discountValue: 0 };
    var cat = S.all('catalogue'), L = S.all('packages');
    return '<h2>Packages and special offers</h2><p class="note">Manager only. Guests see the full rate struck through, the package price and the saving. Individual item prices stay private.</p>' +
      '<div class="tw card"><table><thead><tr><th>Package</th><th>Period</th><th>Rack</th><th>Price</th><th>Status</th><th></th></tr></thead><tbody>' + L.map(function (p) { return '<tr><td><b>' + esc(p.name) + '</b><div class="note">' + esc(p.season) + '</div></td><td>' + p.start + ' → ' + p.end + '</td><td><span class="rack">' + S.money(p.rack) + '</span></td><td><b>' + S.money(p.price) + '</b> <span class="note">save ' + S.money(p.saving) + '</span></td><td><span class="pill">' + (p.status === 'live' && p.end < S.today() ? 'ended' : p.status) + '</span></td><td><button class="btn sm ghost" data-pedit="' + p.id + '">Edit</button> <button class="btn sm ghost" data-ptog="' + p.id + '">' + (p.status === 'live' ? 'Unpublish' : 'Publish') + '</button> <button class="btn sm ghost" data-pdel="' + p.id + '">Delete</button></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<form class="card" id="pf" style="margin-top:16px"><h3>' + (pk.id ? 'Edit package' : 'Create package') + '</h3><div class="row"><div><label>Package name</label><input data-pk="name" value="' + esc(pk.name) + '" placeholder="Easter Family Package"></div><div><label>Season</label><input data-pk="season" value="' + esc(pk.season) + '" placeholder="Easter"></div></div><label>Description</label><textarea data-pk="description" rows="2">' + esc(pk.description) + '</textarea>' +
      '<div class="row"><div><label>Offer starts</label><input type="date" data-pk="start" value="' + pk.start + '"></div><div><label>Offer ends</label><input type="date" data-pk="end" value="' + pk.end + '"></div></div>' +
      '<label>What is included</label><div class="row"><select id="pitem">' + cat.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + ' – ' + S.money(c.price) + '</option>'; }).join('') + '</select><div style="display:flex;gap:8px"><input id="pqty" type="number" min="1" value="1" style="width:90px"><button class="btn" type="button" data-padd>Add</button></div></div>' +
      '<div id="pitems">' + pk.items.map(function (i, n) { return '<div class="menu-item"><div>' + esc(i.name) + '</div><div><input type="number" min="1" style="width:70px" data-pq="' + n + '" value="' + i.qty + '"> × ' + S.money(i.price) + ' <button type="button" class="btn sm ghost" data-prm="' + n + '">Remove</button></div></div>'; }).join('') + '</div>' +
      '<div class="row"><div><label>Discount type</label><select data-pk="discountMode"><option value="final"' + (pk.discountMode === 'final' ? ' selected' : '') + '>Set the final package price</option><option value="amount"' + (pk.discountMode === 'amount' ? ' selected' : '') + '>Take off an amount</option><option value="percent"' + (pk.discountMode === 'percent' ? ' selected' : '') + '>Take off a percentage</option></select></div><div><label>Value</label><input type="number" min="0" data-pk="discountValue" value="' + pk.discountValue + '"></div></div>' +
      '<div class="card glass" id="pprev" style="margin-top:12px"></div><div class="err" id="perr"></div><div class="actions"><button class="btn" type="submit" data-st="live">Save and publish</button><button class="btn ghost" type="submit" data-st="draft">Save as draft</button><button class="btn ghost" type="button" data-pnew>Clear</button></div></form>';
  };
  function calc() { var rack = pk.items.reduce(function (s, i) { return s + i.price * i.qty; }, 0), v = +pk.discountValue || 0, price = pk.discountMode === 'amount' ? rack - v : pk.discountMode === 'percent' ? Math.round(rack * (1 - v / 100)) : v; price = Math.max(0, price); return { rack: rack, price: price, saving: rack - price }; }
  function preview() { var c = calc(), e = $('#pprev'); if (e) e.innerHTML = '<div class="eyebrow">Guest view</div><div class="price-line"><span class="rack">' + S.money(c.rack) + '</span><span class="deal">' + S.money(c.price) + '</span>' + (c.saving > 0 ? '<span class="save">You save ' + S.money(c.saving) + '</span>' : '') + '</div>'; }
  B.packages = preview;

  V.feedback = function () { var F = S.all('feedback'); return '<h2>Guest feedback</h2>' + (F.length ? F.map(function (f) { return '<div class="card" style="margin-bottom:10px"><b>' + '★'.repeat(f.rating) + '☆'.repeat(5 - f.rating) + '</b> ' + esc(f.name) + ' <span class="note">' + fdt(f.createdAt) + '</span><p>' + esc(f.text) + '</p></div>'; }).join('') : '<p class="note">No feedback yet. Guests can send it from the Contact page.</p>'); };
  V.settings = function () {
    var s = S.settings(); return '<h2>Settings</h2><form class="card" id="sf"><div class="row"><div><label>Reminder after (minutes)</label><input name="reminderMinutes" type="number" min="1" value="' + s.reminderMinutes + '"></div><div><label>Escalate to manager after (minutes)</label><input name="escalateMinutes" type="number" min="1" value="' + s.escalateMinutes + '"></div></div><label>Gym membership limit per intake</label><input name="gymCapacity" type="number" min="1" value="' + s.gymCapacity + '">' + seasonField(s) + '<div class="actions"><button class="btn" type="submit">Save settings</button></div></form>' +
      '<div class="card" style="margin-top:16px"><h3>Demo tools</h3><p class="note">Use these to rehearse the pitch. Open the public site in another tab to place real requests and orders.</p><div class="actions"><button class="btn ghost" data-act="simres">Simulate a reservation request</button><button class="btn ghost" data-act="simord">Simulate a restaurant order</button><button class="btn ghost" data-act="simchat">Simulate a guest message</button><button class="btn ghost" data-act="reset">Reset all demo data</button></div></div>';
  };

  /* ---- payments ---- */
  var pf2 = 'all';
  V.payments = function () {
    var all = S.all('payments'), c = S.settings(), paid = all.filter(function (x) { return x.status === 'paid'; }), sum = function (a) { return a.reduce(function (t, x) { return t + x.amount; }, 0); };
    var list = all.filter(function (x) { return pf2 === 'all' || x.status === pf2; }), mgr = me.role === 'manager';
    var kind = function (k) { return k === 'gym' ? 'Gym membership' : k === 'package' ? 'Package' : 'Room'; };
    return '<h2>Payments</h2><div class="hint">Card details are never seen or stored here. They are entered on the payment company\'s secure page. Gateway: <b>' + esc(c.payGateway === 'demo' ? 'Demo (no real money)' : c.payGateway) + '</b>.</div>' +
      '<div class="kpis"><div class="kpi"><b>' + S.money(sum(paid)) + '</b>Received</div><div class="kpi"><b>' + paid.length + '</b>Successful payments</div><div class="kpi"><b>' + all.filter(function (x) { return x.status === 'failed' || x.status === 'cancelled'; }).length + '</b>Failed or cancelled</div><div class="kpi"><b>' + S.money(sum(all.filter(function (x) { return x.status === 'refunded'; }))) + '</b>Refunded</div></div>' +
      '<div class="tabs" style="position:static">' + ['all', 'paid', 'failed', 'cancelled', 'refunded'].map(function (s2) { return '<button class="' + (pf2 === s2 ? 'on' : '') + '" data-pf="' + s2 + '">' + s2 + '</button>'; }).join('') + '</div>' +
      '<div class="tw"><table><thead><tr><th>Ref</th><th>Date</th><th>Guest</th><th>For</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>' + (list.length ? list.map(function (x) { return '<tr><td>' + esc(x.ref) + '</td><td>' + fdt(x.createdAt) + '</td><td>' + esc(x.name) + '<div class="note">' + esc(x.email || x.phone) + '</div></td><td>' + kind(x.kind) + '<div class="note">' + esc(x.description) + (x.related ? ' · ' + esc(x.related) : '') + '</div></td><td>' + S.money(x.amount) + '</td><td><span class="pill ' + (x.status === 'paid' ? 'paid' : x.status === 'failed' || x.status === 'refunded' ? 'failed' : '') + '">' + x.status + '</span></td><td>' + (mgr && x.status === 'paid' ? '<button class="btn sm ghost" data-refund="' + x.id + '">Mark refunded</button>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="7" class="note">No payments yet.</td></tr>') + '</tbody></table></div>' +
      (mgr ? '<form class="card" id="payf" style="margin-top:16px"><h3>Payment settings</h3><div class="row"><div><label>Payment gateway</label><select name="payGateway"><option value="demo"' + (c.payGateway === 'demo' ? ' selected' : '') + '>Demo (no real money)</option><option value="paystack" disabled>Paystack (connect on the server)</option><option value="flutterwave" disabled>Flutterwave (connect on the server)</option></select></div><div><label>Room deposit (percent of the stay)</label><input name="depositPercent" type="number" min="1" max="100" value="' + c.depositPercent + '"></div></div><div class="row"><div><label>Gym membership fee (naira, 3 months)</label><input name="gymFee" type="number" min="0" step="1000" value="' + c.gymFee + '"></div><div><label>Room and package guests</label><select name="payRule"><option value="optional"' + (c.payRule !== 'required' ? ' selected' : '') + '>May pay online or send a request</option><option value="required"' + (c.payRule === 'required' ? ' selected' : '') + '>Must pay online to reserve</option></select></div></div><div class="actions"><button class="btn" type="submit">Save payment settings</button></div></form>' : '') +
      '<p class="note">Refunds are made in the payment company\'s dashboard. Marking one here keeps your records in step.</p>';
  };
  V.log = function () { return '<h2>Activity log</h2>' + S.all('log').slice(0, 100).map(function (l) { return '<div class="note" style="padding:6px 0;border-bottom:1px solid var(--line)">' + fdt(l.createdAt) + ' · <b>' + esc(l.who) + '</b> · ' + esc(l.text) + '</div>'; }).join(''); };

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var t, d = function (k) { return (t = e.target.closest('[' + k + ']')) && t.getAttribute(k); }, v;
    if (e.target.matches('[data-close]') || e.target.id === 'dlg') return undlg();
    if ((v = d('data-nav'))) return open(v);
    if ((v = d('data-act'))) {
      if (v === 'sound') { sound = !sound; shell(); if (sound) beep(); }
      if (v === 'notif') { if ('Notification' in window) Notification.requestPermission().then(function (p) { window.toast(p === 'granted' ? 'Alerts enabled on this device' : 'Alerts were not allowed'); }); else window.toast('This browser does not support notifications'); }
      if (v === 'theme') { var th = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', th); try { localStorage.setItem('andover.pref.theme', th); } catch (x) {} }
      if (v === 'logout') { sessionStorage.removeItem('andover.session'); if (window.AndoverCloud) { window.AndoverCloud.signOut().then(function () { location.reload(); }, function () { location.reload(); }); return; } location.reload(); }
      if (v === 'gymtoggle') { S.saveSettings({ gymRegistration: S.settings().gymRegistration === 'open' ? 'closed' : 'open' }); S.log(me.name, 'Gym registration ' + S.settings().gymRegistration); }
      if (v === 'printqr') printHtml($('#qout').innerHTML);
      if (v === 'reset' && confirm('Delete all demo data and start again?')) { S.reset(); primeSeen(); open(cur); }
      if (v === 'simres') { var r = S.insert('reservations', { ref: S.nextRef('R'), kind: 'room', team: 'reception', status: 'new', roomName: 'Deluxe Room', room: 'deluxe', name: 'Henry Iyke', phone: '08030000000', email: '', arrive: S.today(), depart: S.today(), adults: 2, children: 0, occasion: 'Anniversary', shuttle: true, notes: 'Simulated request' }); S.log('guest', 'New request ' + r.ref + ' from Henry Iyke (simulated)'); }
      if (v === 'simchat') { S.chatPost('demo-' + Math.random().toString(36).slice(2, 6), 'guest', 'Hello, can we get extra ice and two glasses with our order please?', 'Guest', { name: 'Tobi A.', loc: 'Table ' + (1 + Math.floor(Math.random() * 12)) }); }
      if (v === 'simord') { var o = S.insert('orders', { ref: S.nextRef('O'), team: 'restaurant', status: 'New', loc: 'Room 204', name: 'Ada Obi', phone: '08031111111', notes: '', lines: [{ name: 'Jollof Rice and Grilled Chicken', price: 8500, qty: 2 }, { name: 'Chapman', price: 3000, qty: 2 }], total: 23000, history: [] }); S.log('guest', 'New order ' + o.ref + ' (simulated)'); }
      return;
    }
    if ((v = d('data-rf'))) { rf = v; return paint(); }
    if ((v = d('data-open'))) return resDetail(v);
    if (t = e.target.closest('[data-pf]')) { pf2 = t.dataset.pf; return open('payments'); }
    if (t = e.target.closest('[data-refund]')) { if (me.role !== 'manager') return; var px = S.get('payments', t.dataset.refund); if (px && confirm('Mark ' + px.ref + ' as refunded? Do the actual refund in the payment company dashboard.')) { S.patch('payments', px.id, { status: 'refunded', refundedAt: new Date().toISOString() }); S.log(me.name, px.ref + ' marked refunded'); } return; }
    if (t = e.target.closest('[data-rs]')) { var id = t.dataset.id, st = t.dataset.rs, r0 = S.get('reservations', id); S.patch('reservations', id, function (r) { return { status: st, handledBy: me.name, handledAt: new Date().toISOString() }; }); S.log(me.name, r0.ref + ' marked ' + st); undlg(); return paint(); }
    if ((v = d('data-ord'))) { S.patch('orders', v, function (o) { var n = STAT_O[STAT_O.indexOf(o.status) + 1]; return { status: n, history: (o.history || []).concat([{ s: n, at: new Date().toISOString() }]) }; }); var oc = S.get('orders', v); if (oc && oc.chat) S.chatPost(oc.chat, 'system', 'Order ' + oc.ref + ' is now: ' + oc.status + '.', 'Restaurant'); return; }
    if ((v = d('data-ordx'))) { if (confirm('Cancel this order?')) { S.patch('orders', v, { status: 'Cancelled' }); S.log(me.name, 'Order cancelled'); var ox = S.get('orders', v); if (ox && ox.chat) S.chatPost(ox.chat, 'system', 'Order ' + ox.ref + ' was cancelled. Please message us if this is a surprise.', 'Restaurant'); } return; }
    if ((v = d('data-ticket'))) { var o2 = S.get('orders', v); return printHtml('<div style="font:14px monospace;width:300px"><b>' + esc(A.name) + '</b><br>KITCHEN TICKET ' + o2.ref + '<br>' + esc(o2.loc) + '<br>' + fdt(o2.createdAt) + '<hr>' + o2.lines.map(function (l) { return l.qty + ' x ' + esc(l.name); }).join('<br>') + '<hr>' + (o2.notes ? 'NOTE: ' + esc(o2.notes) + '<hr>' : '') + esc(o2.name) + ' ' + esc(o2.phone) + '<br>Total ' + S.money(o2.total) + ' (collect at service)</div>'); }
    if ((v = d('data-avail'))) { var it = S.get('menu', v); return S.patch('menu', v, { available: !it.available }); }
    if ((v = d('data-delmenu'))) { if (confirm('Remove this item?')) S.remove('menu', v); return; }
    if ((v = d('data-card'))) { var m = S.get('members', v); dlg('<h2 style="font-size:1.8rem">Membership card</h2>' + memberCard(m) + '<div class="actions"><button class="btn" data-printcard="' + m.id + '">Print card</button></div>'); return; }
    if ((v = d('data-printcard'))) return printHtml(memberCard(S.get('members', v)));
    if ((v = d('data-copy'))) { navigator.clipboard.writeText(v).then(function () { window.toast('Message copied'); }); return; }
    if ((v = d('data-pedit'))) { pk = JSON.parse(JSON.stringify(S.get('packages', v))); return paint(); }
    if ((v = d('data-ptog'))) { var p = S.get('packages', v); S.patch('packages', v, { status: p.status === 'live' ? 'draft' : 'live' }); return paint(); }
    if ((v = d('data-pdel'))) { if (confirm('Delete this package?')) S.remove('packages', v); return paint(); }
    if (d('data-pnew') !== null && t) { pk = null; return paint(); }
    if (d('data-padd') !== null && t) { var c = S.get('catalogue', $('#pitem').value), q = Math.max(1, +$('#pqty').value || 1), ex = pk.items.find(function (i) { return i.name === c.name; }); if (ex) ex.qty += q; else pk.items.push({ name: c.name, price: c.price, qty: q }); return paint(); }
    if ((v = d('data-prm'))) { pk.items.splice(+v, 1); return paint(); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target; if (t.dataset.pk && pk) { pk[t.dataset.pk] = t.type === 'number' ? +t.value : t.value; preview(); }
    if (t.dataset.pq && pk) { pk.items[+t.dataset.pq].qty = Math.max(1, +t.value || 1); preview(); }
  });
  document.addEventListener('change', function (e) { var t = e.target; if (t.dataset.price) S.patch('menu', t.dataset.price, { price: +t.value || 0 }); if (t.dataset.pk === 'discountMode') preview(); });
  document.addEventListener('submit', function (e) {
    var f = e.target, fd = function () { return Object.fromEntries(new FormData(f).entries()); };
    if (f.id === 'lf' && window.AndoverCloud) { e.preventDefault(); var cd = fd(), ce = $('#lerr'); ce.textContent = 'Signing in...'; window.AndoverCloud.staffSignIn(cd.u, cd.p).then(function (s) { me = s; sessionStorage.setItem('andover.session', JSON.stringify(me)); ce.textContent = ''; start(); }, function (er) { ce.textContent = typeof er === 'string' ? er : 'Could not sign in: ' + ((er && er.message) || 'unknown error') + '. Check your connection and try again.'; }); return; }
    if (f.id === 'lf') { e.preventDefault(); var d = fd(), u = USERS[d.u.trim().toLowerCase()]; if (!u || u.pw !== d.p) { $('#lerr').textContent = 'Incorrect username or password.'; return; } me = { user: d.u.trim().toLowerCase(), role: u.role, name: u.name }; sessionStorage.setItem('andover.session', JSON.stringify(me)); start(); return; }
    e.preventDefault();
    if (f.id === 'qf') { var q = fd(), base = new URL('../restaurant.html', location.href).href, labels = range(q.tables, 'Table').concat(range(q.rooms, 'Room'), String(q.bars).split(',').map(function (s) { return s.trim(); }).filter(Boolean)); $('#qout').innerHTML = labels.map(function (l) { return '<div class="qrcell">' + qrOf(base + '?loc=' + encodeURIComponent(l), 150) + '<br><b>' + esc(l) + '</b><br>Scan to order</div>'; }).join(''); }
    if (f.id === 'scan') { var code = fd().code.trim().toUpperCase(), mm = S.all('members').find(function (x) { return x.ref.toUpperCase() === code; }), out = $('#scanout'); if (!mm) { out.innerHTML = '<p class="err">No member found for "' + esc(code) + '". Do not admit unless they are a room guest.</p>'; return; } var ok = S.memberStatus(mm) === 'Active'; if (ok) { S.patch('members', mm.id, { visits: (mm.visits || 0) + 1 }); S.insert('visits', { member: mm.ref, name: mm.name }); S.log(me.name, 'Gym entry: ' + mm.name + ' (' + mm.ref + ')'); } out.innerHTML = '<div class="card" style="margin-top:12px;display:flex;gap:14px"><img class="member-photo" src="' + (mm.photo || '') + '" alt=""><div><b>' + esc(mm.name) + '</b><br>' + mm.ref + '<br>Valid to ' + mm.end + '<br>' + esc(mm.phone) + '<br><span class="pill ' + (ok ? 'ok' : 'no') + '">' + (ok ? 'Active: entry logged' : 'Expired: do not admit') + '</span></div></div>'; f.reset(); f.code.focus(); return; }
    if (f.id === 'gf') { var g = S.gymState(); if (!g.open) return window.toast('Registration is closed or full.'); var x = fd(), save = function (photo) { var end = new Date(x.start + 'T12:00:00'); end.setMonth(end.getMonth() + 3); var mem = S.insert('members', { ref: S.nextRef('M'), name: x.name, phone: x.phone, email: x.email, address: x.address, ecn: x.ecn, ecp: x.ecp, start: x.start, end: end.toISOString().slice(0, 10), photo: photo, visits: 0 }); S.log(me.name, 'Gym member registered: ' + mem.name + ' (' + mem.ref + ')'); window.toast('Member saved'); setTimeout(function () { dlg('<h2 style="font-size:1.8rem">Membership card</h2>' + memberCard(mem) + '<div class="actions"><button class="btn" data-printcard="' + mem.id + '">Print card</button></div>'); }, 50); }; var file = f.photo.files[0]; if (file) resize(file, save); else save(''); return; }
    if (f.id === 'payf') { var q2 = fd(); S.saveSettings({ payGateway: q2.payGateway, depositPercent: Math.min(100, Math.max(1, +q2.depositPercent || 30)), gymFee: Math.max(0, +q2.gymFee || 0), payRule: q2.payRule }); S.log(me.name, 'Payment settings changed'); window.toast('Payment settings saved'); }
    if (f.id === 'sf') { var s = fd(); S.saveSettings({ reminderMinutes: +s.reminderMinutes, escalateMinutes: +s.escalateMinutes, gymCapacity: +s.gymCapacity, logoSeason: s.logoSeason || 'auto' }); window.toast('Settings saved'); }
    if (f.id === 'pf') {
      var c = calc(), er = $('#perr'), st = (e.submitter && e.submitter.dataset.st) || 'draft';
      if (!pk.name.trim()) return er.textContent = 'Give the package a name.'; if (!pk.items.length) return er.textContent = 'Add at least one inclusion.'; if (!pk.start || !pk.end || pk.end < pk.start) return er.textContent = 'Set a valid offer period.'; if (c.saving <= 0) return er.textContent = 'The package price must be lower than the full rate.';
      var rec = { name: pk.name.trim(), season: pk.season, description: pk.description, items: pk.items, rack: c.rack, discountMode: pk.discountMode, discountValue: pk.discountValue, price: c.price, saving: c.saving, start: pk.start, end: pk.end, status: st };
      if (pk.id) S.patch('packages', pk.id, rec); else S.insert('packages', rec); S.log(me.name, 'Package ' + (st === 'live' ? 'published' : 'saved') + ': ' + rec.name); window.toast('Package saved'); pk = null; paint();
    }
  });

  /* ---------- Spa and salon: services and prices, page text, WhatsApp taps ---------- */
  var spt = 'services', spc = null, spe = null, spcid = null, spcedit = null, spd = 7;
  var spaTapsSince = function (days) { var from = days === 1 ? new Date(new Date().setHours(0, 0, 0, 0)) : Date.now() - days * 864e5; return S.all('spaclicks').filter(function (c) { return new Date(c.createdAt) >= from; }); };
  var spaPrice = function (it) { return it.opts.map(function (o) { return (o.label ? o.label + ' ' : '') + S.money(o.price); }).join(' · '); };
  var spaSave = function (a, msg) { S.replace('spacats', a); if (msg) S.log(me.name, msg); };
  var spaMove = function (arr, i, d) { var j = i + d; if (j < 0 || j >= arr.length) return false; var t = arr[i]; arr[i] = arr[j]; arr[j] = t; return true; };
  var spaDays = function () { return '<div class="seg" role="group" aria-label="Period">' + [[1, 'Today'], [7, '7 days'], [30, '30 days']].map(function (p) { return '<button class="' + (spd === p[0] ? 'on' : '') + '" data-spd="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>'; };
  var spaTabs = function () { return '<div class="seg" role="group" aria-label="Spa sections">' + [['services', 'Services and prices'], ['page', 'Page and contact'], ['gallery', 'Photos'], ['taps', 'WhatsApp taps']].map(function (p) { return '<button class="' + (spt === p[0] ? 'on' : '') + '" data-spt="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>'; };

  function spaServices() {
    var a = S.spaCats(), total = a.reduce(function (n, c) { return n + c.items.length; }, 0);
    var out = '<p class="note">' + a.length + ' categories and ' + total + ' services. Tap a category to edit its services. Changes appear on the Spa and salon page straight away.</p><div class="actions" style="margin:0 0 12px"><button class="btn sm" data-spcadd>+ Add category</button></div>';
    return out + a.map(function (c, ci) {
      var open = spc === c.id, last = '';
      var head = '<div class="spa-h"><button class="spa-t" data-spo="' + c.id + '" aria-expanded="' + open + '"><b>' + esc(c.title) + '</b><span class="note">' + c.items.length + ' services' + (c.hidden ? ' · hidden' : '') + '</span></button><span class="spa-mv"><button class="btn sm ghost" data-spcmv="' + c.id + '|-1" aria-label="Move category up"' + (ci === 0 ? ' disabled' : '') + '>&uarr;</button><button class="btn sm ghost" data-spcmv="' + c.id + '|1" aria-label="Move category down"' + (ci === a.length - 1 ? ' disabled' : '') + '>&darr;</button></span></div>';
      var body = '';
      if (open) {
        body = '<div class="actions" style="margin:12px 0"><button class="btn sm" data-spiadd="' + c.id + '">+ Add service</button><button class="btn sm ghost" data-spcren="' + c.id + '">Rename</button><button class="btn sm ghost" data-spcvis="' + c.id + '">' + (c.hidden ? 'Show on website' : 'Hide from website') + '</button><button class="btn sm ghost" data-spcdel="' + c.id + '">Delete category</button></div>' +
          (c.items.length ? c.items.map(function (it, i) {
            var g = it.group && it.group !== last ? '<div class="spa-g">' + esc(it.group) + '</div>' : ''; last = it.group || last;
            return g + '<div class="spa-r' + (it.hidden ? ' off' : '') + '"><div class="spa-n"><b>' + esc(it.name) + '</b><span class="note">' + (it.note ? esc(it.note) + ' · ' : '') + esc(spaPrice(it)) + (it.hidden ? ' · hidden' : '') + '</span></div><span class="spa-mv"><button class="btn sm ghost" data-spimv="' + c.id + '|' + it.id + '|-1" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>&uarr;</button><button class="btn sm ghost" data-spimv="' + c.id + '|' + it.id + '|1" aria-label="Move down"' + (i === c.items.length - 1 ? ' disabled' : '') + '>&darr;</button><button class="btn sm" data-spiedit="' + c.id + '|' + it.id + '">Edit</button></span></div>';
          }).join('') : '<p class="note">No services yet. Add the first one.</p>');
      }
      return '<div class="card spa-c' + (c.hidden ? ' off' : '') + '">' + head + body + '</div>';
    }).join('');
  }
  function spaPageForm() {
    var s = S.settings();
    return '<form class="card" id="spp"><h3 style="margin-top:0">Page text</h3><div class="row"><div><label>Small heading above the title</label><input name="spaEyebrow" value="' + esc(s.spaEyebrow) + '"></div><div><label>Title</label><input name="spaTitle" value="' + esc(s.spaTitle) + '"></div></div><label>Introduction</label><textarea name="spaLead" rows="3">' + esc(s.spaLead) + '</textarea><label>Note under the buttons</label><textarea name="spaNote" rows="2">' + esc(s.spaNote) + '</textarea>' +
      '<label>Temporary notice (optional)</label><textarea name="spaClosedMsg" rows="2" placeholder="For example: The spa is closed on Sunday for maintenance.">' + esc(s.spaClosedMsg) + '</textarea><p class="note" style="margin:-4px 0 12px">Shown as a banner at the top of the page. Leave empty when everything is normal.</p>' +
      '<h3>WhatsApp and Instagram</h3><div class="row"><div><label>WhatsApp number (with country code)</label><input name="spaWhatsapp" inputmode="numeric" value="' + esc(s.spaWhatsapp) + '"></div><div><label>Instagram name (without @)</label><input name="spaInstagram" value="' + esc(s.spaInstagram) + '"></div></div><p class="note" style="margin:-4px 0 12px">Every Book button on the page opens a WhatsApp chat with this number. Example: 2348162625360.</p>' +
      '<div class="actions"><button class="btn" type="submit">Save page</button><a class="btn ghost" href="../spa.html" target="_blank" rel="noopener">View the page</a></div></form>';
  }
  function spaGallery() {
    var ph = (S.settings().spaGallery || []).filter(Boolean);
    var cells = ''; for (var i = 0; i < 12; i++) cells += ph[i] ? '<div class="spg"><img src="' + ph[i] + '" alt="Photo ' + (i + 1) + '"><span class="spg-b"><button class="btn sm ghost" data-spgmv="' + i + '|-1" aria-label="Move earlier"' + (i === 0 ? ' disabled' : '') + '>&larr;</button><button class="btn sm ghost" data-spgmv="' + i + '|1" aria-label="Move later"' + (i === ph.length - 1 ? ' disabled' : '') + '>&rarr;</button><button class="btn sm ghost" data-spgdel="' + i + '" aria-label="Remove photo">Remove</button></span></div>' : '<div class="spg none"><span>' + (i + 1) + '</span></div>';
    return '<div class="card"><h3 style="margin-top:0">Photo collage</h3><p class="note">Up to 12 photos. They appear on the Spa and salon page as square tiles of different sizes, in this order: the first photo is the largest. Any photo is cropped to a square, so choose pictures with the subject in the middle. Until you add photos, the page shows empty placeholders.</p><label class="btn sm" style="cursor:pointer">+ Add photos<input type="file" id="spgfile" accept="image/*" multiple hidden></label> <a class="btn sm ghost" href="../spa.html" target="_blank" rel="noopener">View the page</a><div class="spg-grid" style="margin-top:14px">' + cells + '</div></div>';
  }
  function spaTaps() {
    var cl = spaTapsSince(spd), by = {}, byc = {};
    cl.forEach(function (c) { by[c.service] = (by[c.service] || 0) + 1; byc[c.cat] = (byc[c.cat] || 0) + 1; });
    var rows = function (m, n) { return Object.keys(m).map(function (k) { return { l: k, n: m[k] }; }).sort(function (x, y) { return y.n - x.n; }).slice(0, n); };
    var top = rows(by, 8), cats = rows(byc, 6), rec = S.all('spaclicks').slice(0, 6);
    return spaDays() + '<div class="card"><div class="kp3"><div><b>' + cl.length + '</b>WhatsApp taps</div><div><b>' + Object.keys(by).length + '</b>Services tapped</div><div><b>' + (top[0] ? esc(top[0].l) : '-') + '</b>Most requested</div></div></div>' +
      '<div class="card"><h3 style="margin-top:0">Most requested services</h3>' + (top.length ? hb(top) : '<p class="note">No taps in this period yet.</p>') + '</div>' +
      '<div class="card"><h3 style="margin-top:0">By category</h3>' + (cats.length ? hb(cats) : '<p class="note">No taps in this period yet.</p>') + '</div>' +
      '<div class="card"><h3 style="margin-top:0">Latest taps</h3>' + (rec.length ? rec.map(function (c) { return '<div class="lg"><b>' + esc(c.service) + '</b><span class="note"> · ' + ago(c.createdAt) + '</span></div>'; }).join('') : '<p class="note">Nothing yet.</p>') + '</div>' +
      '<p class="note">A tap means a guest pressed a Book button and opened WhatsApp. It is not a confirmed appointment, so use it to see what guests are interested in.</p>';
  }
  V.spa = function () { return '<h2>Spa and salon</h2>' + spaTabs() + '<div id="spbody">' + (spt === 'services' ? spaServices() : spt === 'page' ? spaPageForm() : spt === 'gallery' ? spaGallery() : spaTaps()) + '</div>'; };
  V.spaHome = function () {
    var hh = new Date().getHours(), t1 = spaTapsSince(1).length, t7 = spaTapsSince(7).length, cats = S.spaCats(), n = cats.reduce(function (k, c) { return k + (c.hidden ? 0 : c.items.filter(function (i) { return !i.hidden; }).length); }, 0), s = S.settings(), rec = S.all('spaclicks').slice(0, 5);
    var hero = '<div class="hero2"><img class="wm" src="../assets/brand/andover-emblem-badge.png" alt=""><div><p class="eyebrow">' + new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) + '</p><h2 class="serif">' + (hh < 12 ? 'Good morning' : hh < 17 ? 'Good afternoon' : 'Good evening') + ', team</h2></div><div class="stats"><div class="stat"><b>' + t1 + '</b><span>Taps today</span></div><div class="stat"><b>' + t7 + '</b><span>Taps this week</span></div><div class="stat"><b>' + n + '</b><span>Services listed</span></div></div></div>';
    var out = hero + '<div class="quick"><button class="btn dark" data-nav="spa">' + IC.pencil + ' Edit services and prices</button></div><h2 class="serif" style="margin:18px 0 8px">Activity feed</h2>';
    if (s.spaClosedMsg) out += sep('Notice showing on the website') + '<div class="card"><p style="margin:0">' + esc(s.spaClosedMsg) + '</p><button class="lk" data-nav="spa" data-gopage>Change or remove the notice</button></div>';
    out += sep('Latest WhatsApp taps') + '<div class="card">' + (rec.length ? rec.map(function (c) { return '<div class="lg"><b>' + esc(c.service) + '</b><span class="note"> · ' + ago(c.createdAt) + '</span></div>'; }).join('') + '<button class="lk" data-nav="analytics">View the report</button>' : '<span class="note">When guests tap a Book button on the Spa and salon page, it appears here. Appointments themselves are handled on WhatsApp.</span>') + '</div>';
    return out;
  };
  var spaCatForm = function () { dlg('<h2 style="font-size:1.8rem">' + (spcedit ? 'Rename category' : 'Add category') + '</h2><form id="spcf"><label>Category name</label><input name="title" required value="' + esc(spcedit ? (S.spaCats().find(function (c) { return c.id === spcedit; }) || {}).title || '' : '') + '"><div class="actions"><button class="btn" type="submit">Save</button><button class="btn ghost" type="button" data-close>Cancel</button></div></form>'); };
  function spaItemForm() {
    var it = spe || { opts: [] }, rows = it.opts.slice(); while (rows.length < 4) rows.push({ label: '', price: '' });
    dlg('<h2 style="font-size:1.8rem">' + (it.id ? 'Edit service' : 'Add service') + '</h2><form id="spif"><label>Name</label><input name="name" required value="' + esc(it.name || '') + '"><div class="row"><div><label>Duration or note</label><input name="note" placeholder="For example: 1 hr" value="' + esc(it.note || '') + '"></div><div><label>Sub-heading (optional)</label><input name="group" placeholder="For example: Deluxe" value="' + esc(it.group || '') + '"></div></div>' +
      '<label>Prices</label><p class="note" style="margin:0 0 6px">Leave the label empty for a single price. Use labels such as Couple, Kings or Queens when there are several.</p>' + rows.map(function (o, i) { return '<div class="row"><div><input name="l' + i + '" placeholder="Label (optional)" value="' + esc(o.label || '') + '"></div><div><input name="p' + i + '" type="number" min="0" placeholder="Price (₦)" value="' + (o.price === '' || o.price == null ? '' : o.price) + '"></div></div>'; }).join('') +
      '<label>Status</label><select name="hidden"><option value="0"' + (it.hidden ? '' : ' selected') + '>Shown on the website</option><option value="1"' + (it.hidden ? ' selected' : '') + '>Hidden (for example, temporarily unavailable)</option></select>' +
      '<div class="actions"><button class="btn" type="submit">' + (it.id ? 'Save changes' : 'Add service') + '</button><button class="btn ghost" type="button" data-close>Cancel</button>' + (it.id ? '<button class="btn ghost" type="button" data-spidel>Delete</button>' : '') + '</div></form>');
  }
  document.addEventListener('click', function (e) {
    var t, g = function (k) { t = e.target.closest('[' + k + ']'); return t ? t.getAttribute(k) : null; }, v, p;
    if ((v = g('data-spt'))) { spt = v; return paint(); }
    if ((v = g('data-spd'))) { spd = +v; return paint(); }
    if ((v = g('data-spo'))) { spc = spc === v ? null : v; return paint(); }
    if (g('data-gopage') !== null && t) { spt = 'page'; return paint(); }
    if (g('data-spcadd') !== null && t) { spcedit = null; return spaCatForm(); }
    if ((v = g('data-spcren'))) { spcedit = v; return spaCatForm(); }
    if ((v = g('data-spcmv'))) { p = v.split('|'); var a = S.spaCats(), i = a.findIndex(function (c) { return c.id === p[0]; }); if (spaMove(a, i, +p[1])) spaSave(a); return; }
    if ((v = g('data-spcvis'))) { var b = S.spaCats(), c = b.find(function (x) { return x.id === v; }); c.hidden = !c.hidden; spaSave(b, 'Spa category ' + (c.hidden ? 'hidden: ' : 'shown: ') + c.title); window.toast(c.hidden ? 'Category hidden from the website' : 'Category shown on the website'); return; }
    if ((v = g('data-spcdel'))) { var d = S.spaCats(), dc = d.find(function (x) { return x.id === v; }); if (dc && confirm('Delete "' + dc.title + '" and its ' + dc.items.length + ' services?')) { spaSave(d.filter(function (x) { return x.id !== v; }), 'Spa category deleted: ' + dc.title); spc = null; window.toast('Category deleted'); } return; }
    if ((v = g('data-spiadd'))) { spcid = v; spe = null; return spaItemForm(); }
    if ((v = g('data-spiedit'))) { p = v.split('|'); spcid = p[0]; var ec = S.spaCats().find(function (x) { return x.id === p[0]; }), ei = ec && ec.items.find(function (x) { return x.id === p[1]; }); if (ei) { spe = JSON.parse(JSON.stringify(ei)); spaItemForm(); } return; }
    if ((v = g('data-spimv'))) { p = v.split('|'); var m = S.spaCats(), mc = m.find(function (x) { return x.id === p[0]; }); if (mc && spaMove(mc.items, mc.items.findIndex(function (x) { return x.id === p[1]; }), +p[2])) spaSave(m); return; }
    if (g('data-spidel') !== null && t) { var q = S.spaCats(), qc = q.find(function (x) { return x.id === spcid; }); if (qc && spe && confirm('Delete "' + spe.name + '"?')) { qc.items = qc.items.filter(function (x) { return x.id !== spe.id; }); spaSave(q, 'Spa service deleted: ' + spe.name); spe = null; undlg(); window.toast('Service deleted'); paint(); } return; }
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-spgdel],[data-spgmv]'); if (!t) return;
    var ph = (S.settings().spaGallery || []).filter(Boolean), v;
    if ((v = t.getAttribute('data-spgdel')) !== null) { ph.splice(+v, 1); S.saveSettings({ spaGallery: ph }); S.log(me.name, 'Spa photo removed'); return paint(); }
    v = t.getAttribute('data-spgmv').split('|'); if (spaMove(ph, +v[0], +v[1])) { S.saveSettings({ spaGallery: ph }); paint(); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (t.id !== 'spgfile' || !t.files.length) return;
    var files = [].slice.call(t.files), have = (S.settings().spaGallery || []).filter(Boolean), room = 12 - have.length;
    if (room <= 0) return window.toast('The collage is full. Remove a photo first.');
    if (files.length > room) { window.toast('Only ' + room + ' more photo' + (room === 1 ? '' : 's') + ' fit. Adding the first ' + room + '.'); files = files.slice(0, room); }
    var done = [], left = files.length;
    files.forEach(function (f, i) { window.fileToImage(f, 900, function (u) { done[i] = u; if (--left === 0) { S.saveSettings({ spaGallery: have.concat(done.filter(Boolean)) }); S.log(me.name, 'Spa photos added'); window.toast('Photos added'); paint(); } }); });
  });
  document.addEventListener('submit', function (e) {
    var f = e.target, fd = function () { return Object.fromEntries(new FormData(f).entries()); };
    if (f.id === 'spcf') {
      e.preventDefault(); var a = S.spaCats(), nm = fd().title.trim(); if (!nm) return;
      if (spcedit) { var c = a.find(function (x) { return x.id === spcedit; }); if (c) c.title = nm; spaSave(a, 'Spa category renamed: ' + nm); }
      else { var nc = { id: 'c' + S.uid(), title: nm, items: [] }; a.push(nc); spc = nc.id; spaSave(a, 'Spa category added: ' + nm); }
      spcedit = null; undlg(); window.toast('Saved'); return paint();
    }
    if (f.id === 'spif') {
      e.preventDefault(); var d = fd(), opts = [];
      for (var i = 0; i < 4; i++) if (d['p' + i] !== '' && d['p' + i] != null) opts.push({ label: (d['l' + i] || '').trim(), price: Math.max(0, +d['p' + i] || 0) });
      if (!opts.length) return window.toast('Enter at least one price.');
      var b = S.spaCats(), bc = b.find(function (x) { return x.id === spcid; }); if (!bc) return;
      var row = { name: d.name.trim(), opts: opts, hidden: d.hidden === '1' }; if ((d.note || '').trim()) row.note = d.note.trim(); if ((d.group || '').trim()) row.group = d.group.trim();
      if (spe && spe.id) { var k = bc.items.findIndex(function (x) { return x.id === spe.id; }); row.id = spe.id; bc.items[k] = row; S.log(me.name, 'Spa service updated: ' + row.name); }
      else { row.id = 's' + S.uid(); bc.items.push(row); S.log(me.name, 'Spa service added: ' + row.name); }
      S.replace('spacats', b); spe = null; undlg(); window.toast('Service saved'); return paint();
    }
    if (f.id === 'spp') {
      e.preventDefault(); var s = fd(), num = String(s.spaWhatsapp || '').replace(/\D/g, ''); if (num.charAt(0) === '0') num = '234' + num.slice(1);
      if (num.length < 10) return window.toast('Enter a valid WhatsApp number with country code.');
      S.saveSettings({ spaEyebrow: s.spaEyebrow.trim(), spaTitle: s.spaTitle.trim() || 'Spa and salon', spaLead: s.spaLead.trim(), spaNote: s.spaNote.trim(), spaClosedMsg: (s.spaClosedMsg || '').trim(), spaWhatsapp: num, spaInstagram: s.spaInstagram.replace(/^@/, '').trim() });
      S.log(me.name, 'Spa page updated'); window.toast('Page saved'); return;
    }
  }, true);

  /* ---------- guest reviews (manager) ---------- */
  var rve = null, RVSRC = { google: 'Google', tripadvisor: 'Tripadvisor', direct: 'Direct (guest told us)' };
  var rvStars = function (n) { var o = ''; for (var i = 1; i <= 5; i++) o += i <= n ? '★' : '☆'; return o; };
  V.reviews = function () {
    var a = S.reviews(), shown = a.filter(function (r) { return !r.hidden; }).length;
    return '<h2>Guest reviews</h2><p class="note">' + a.length + ' review' + (a.length === 1 ? '' : 's') + ', ' + shown + ' shown on the home page. Copy a review from Google or Tripadvisor, choose where it came from, and it appears in the reviews section with that label. Only add reviews that guests have really written.</p>' +
      '<div class="actions" style="margin:0 0 12px"><button class="btn sm" data-rvadd>+ Add review</button><a class="btn sm ghost" href="../index.html#reviews-sec" target="_blank" rel="noopener">View on the website</a></div>' +
      (a.length ? a.map(function (r, i) {
        return '<div class="card spa-r' + (r.hidden ? ' off' : '') + '" style="display:block"><div style="display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap"><div><b>' + esc(r.name) + '</b> <span class="note">· ' + esc(RVSRC[r.source] || r.source) + (r.sample ? ' · sample' : '') + (r.hidden ? ' · hidden' : '') + '</span></div><span aria-label="' + r.rating + ' out of 5" style="color:#F5A623">' + rvStars(+r.rating) + '</span></div><p style="margin:8px 0">' + esc(r.text) + '</p><div class="actions" style="margin:0"><button class="btn sm ghost" data-rvedit="' + r.id + '">Edit</button><button class="btn sm ghost" data-rvvis="' + r.id + '">' + (r.hidden ? 'Show on website' : 'Hide') + '</button><button class="btn sm ghost" data-rvmv="' + r.id + '|-1"' + (i === 0 ? ' disabled' : '') + ' aria-label="Move up">&uarr;</button><button class="btn sm ghost" data-rvmv="' + r.id + '|1"' + (i === a.length - 1 ? ' disabled' : '') + ' aria-label="Move down">&darr;</button></div></div>';
      }).join('') : '<div class="card"><p class="note" style="margin:0">No reviews yet. The reviews section stays hidden on the website until you add one.</p></div>');
  };
  function rvForm() {
    var r = rve || { source: 'google', rating: 5, date: S.today() };
    dlg('<h2 style="font-size:1.8rem">' + (r.id ? 'Edit review' : 'Add review') + '</h2><form id="rvf"><div class="row"><div><label>Where is it from?</label><select name="source">' + Object.keys(RVSRC).map(function (k) { return '<option value="' + k + '"' + (r.source === k ? ' selected' : '') + '>' + RVSRC[k] + '</option>'; }).join('') + '</select></div><div><label>Rating</label><select name="rating">' + [5, 4, 3, 2, 1].map(function (n) { return '<option value="' + n + '"' + (+r.rating === n ? ' selected' : '') + '>' + n + ' star' + (n === 1 ? '' : 's') + '</option>'; }).join('') + '</select></div></div>' +
      '<label>Guest name (for example Louis M.)</label><input name="name" required maxlength="60" value="' + esc(r.name || '') + '"><label>Review</label><textarea name="text" rows="5" required maxlength="700">' + esc(r.text || '') + '</textarea><div class="row"><div><label>Date of the review</label><input type="date" name="date" value="' + esc(r.date || '') + '"></div><div><label>Link to the review (optional)</label><input name="url" type="url" placeholder="https://" value="' + esc(r.url || '') + '"></div></div>' +
      '<div class="actions"><button class="btn" type="submit">' + (r.id ? 'Save changes' : 'Add review') + '</button><button class="btn ghost" type="button" data-close>Cancel</button>' + (r.id ? '<button class="btn ghost" type="button" data-rvdel>Delete</button>' : '') + '</div></form>');
  }
  var rvSave = function (a, msg) { S.replace('reviews', a); if (msg) S.log(me.name, msg); };
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-rvadd],[data-rvedit],[data-rvvis],[data-rvmv],[data-rvdel]'); if (!t) return;
    var a = S.reviews(), v;
    if (t.hasAttribute('data-rvadd')) { rve = null; return rvForm(); }
    if ((v = t.getAttribute('data-rvedit'))) { rve = a.find(function (x) { return x.id === v; }); return rve && rvForm(); }
    if ((v = t.getAttribute('data-rvvis'))) { var r = a.find(function (x) { return x.id === v; }); if (r) { r.hidden = !r.hidden; rvSave(a, 'Review ' + (r.hidden ? 'hidden: ' : 'shown: ') + r.name); window.toast(r.hidden ? 'Hidden from the website' : 'Shown on the website'); paint(); } return; }
    if ((v = t.getAttribute('data-rvmv'))) { var p = v.split('|'), i = a.findIndex(function (x) { return x.id === p[0]; }), j = i + +p[1]; if (i > -1 && j > -1 && j < a.length) { var m = a[i]; a[i] = a[j]; a[j] = m; rvSave(a); paint(); } return; }
    if (t.hasAttribute('data-rvdel') && rve && confirm('Delete this review?')) { rvSave(a.filter(function (x) { return x.id !== rve.id; }), 'Review deleted: ' + rve.name); rve = null; undlg(); window.toast('Review deleted'); paint(); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (f.id !== 'rvf') return; e.preventDefault();
    var d = Object.fromEntries(new FormData(f).entries()), a = S.reviews(), url = (d.url || '').trim();
    if (url && !/^https?:\/\//i.test(url)) return window.toast('The link must start with https://');
    var row = { source: d.source, rating: Math.min(5, Math.max(1, +d.rating || 5)), name: d.name.trim(), text: d.text.trim(), date: d.date || '', url: url };
    if (rve && rve.id) { var k = a.findIndex(function (x) { return x.id === rve.id; }); row.id = rve.id; row.hidden = rve.hidden; a[k] = row; S.log(me.name, 'Review updated: ' + row.name); }
    else { row.id = 'r' + S.uid(); a.unshift(row); S.log(me.name, 'Review added from ' + RVSRC[row.source] + ': ' + row.name); }
    rvSave(a); rve = null; undlg(); window.toast('Review saved'); paint();
  }, true);

  /* ---------- gym and events roles ---------- */
  var heroOf = function (lead, stats) { var hh = new Date().getHours(); return '<div class="hero2"><img class="wm" src="../assets/brand/andover-emblem-badge.png" alt=""><div><p class="eyebrow">' + new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) + '</p><h2 class="serif">' + (hh < 12 ? 'Good morning' : hh < 17 ? 'Good afternoon' : 'Good evening') + ', team</h2><p class="note" style="margin:6px 0 0">' + lead + '</p></div><div class="stats">' + stats.map(function (x) { return '<div class="stat"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div></div>'; };
  var visitsSince = function (days) { var from = days === 1 ? new Date(new Date().setHours(0, 0, 0, 0)) : Date.now() - days * 864e5; return S.all('visits').filter(function (v) { return new Date(v.createdAt) >= from; }); };
  var gymBase = V.gym; V.gym = function () { return gymBase() + ceView('gymEquipment', true); };
  V.gymHome = function () {
    var g = S.gymState(), M = S.all('members'), soon = M.filter(function (m) { var d = (new Date(m.end + 'T12:00:00') - Date.now()) / 864e5; return d <= 7 && d >= 0; }), rec = S.all('visits').slice(0, 5);
    return heroOf('Entry scans and membership at a glance.', [[g.active + ' / ' + g.capacity, 'Active members'], [g.left, 'Places left'], [visitsSince(1).length, 'Visits today']]) +
      '<div class="quick"><button class="btn dark" data-nav="gym">' + IC.user + ' Check a member or register</button></div><h2 class="serif" style="margin:18px 0 8px">Activity feed</h2>' +
      sep('Registration') + '<div class="card"><span class="pill ' + (g.open ? 'ok' : 'no') + '">' + (g.open ? 'Registration open' : g.full ? 'Full (automatic)' : 'Closed') + '</span> <button class="lk" data-nav="gym">Open the membership page</button></div>' +
      (soon.length ? sep('Memberships ending within 7 days') + '<div class="card">' + soon.map(function (m) { return '<div class="lg"><b>' + esc(m.name) + '</b><span class="note"> · ends ' + m.end + '</span></div>'; }).join('') + '<button class="lk" data-nav="gym">Send reminders</button></div>' : '') +
      sep('Latest entries') + '<div class="card">' + (rec.length ? rec.map(function (v) { return '<div class="lg"><b>' + esc(v.name) + '</b><span class="note"> · ' + v.member + ' · ' + ago(v.createdAt) + '</span></div>'; }).join('') : '<span class="note">Entries appear here when a member card is scanned.</span>') + '</div>';
  };
  V.gymAnalytics = function () {
    var g = S.gymState(), M = S.all('members'), days = [], i, d, n;
    for (i = 6; i >= 0; i--) { d = new Date(); d.setDate(d.getDate() - i); var k = d.toISOString().slice(0, 10); n = S.all('visits').filter(function (v) { return v.createdAt.slice(0, 10) === k; }).length; days.push({ l: k, n: n, s: d.toLocaleDateString('en-GB', { weekday: 'short' }) }); }
    var top = M.slice().sort(function (a, b) { return (b.visits || 0) - (a.visits || 0); }).slice(0, 5), pct = g.capacity ? Math.round(g.active / g.capacity * 100) : 0;
    return '<h2>Analytics</h2><div class="kpis"><div class="kpi"><b>' + pct + '%</b>Capacity used</div><div class="kpi"><b>' + visitsSince(7).length + '</b>Visits, last 7 days</div><div class="kpi"><b>' + M.filter(function (m) { return S.memberStatus(m) !== 'Active'; }).length + '</b>Expired members</div></div>' +
      '<div class="card"><h3>Visits per day</h3>' + vb(days) + '</div><div class="card" style="margin-top:16px"><h3>Most frequent members</h3>' + (top.length ? top.map(function (m) { return '<div class="lg"><b>' + esc(m.name) + '</b><span class="note"> · ' + (m.visits || 0) + ' visits</span></div>'; }).join('') : '<span class="note">No members yet.</span>') + '</div>';
  };
  var evf = 'all', evList = function () { return S.all('reservations').filter(function (r) { return r.kind === 'event'; }); };
  V.events = function () {
    var L = evList(), s = S.settings(), today = S.today(), list = L.filter(function (r) { return evf === 'all' || r.status === evf; }), up = L.filter(function (r) { return r.status === 'accepted' && r.arrive >= today; });
    return '<h2>Events and conferences</h2><div class="kpis"><div class="kpi"><b>' + L.filter(function (r) { return r.status === 'new'; }).length + '</b>New enquiries</div><div class="kpi"><b>' + up.length + '</b>Confirmed, upcoming</div><div class="kpi"><b>' + L.filter(function (r) { return r.status === 'completed'; }).length + '</b>Completed</div></div>' +
      '<div class="tabs" style="position:static">' + ['all', 'new', 'accepted', 'declined', 'cancelled', 'completed'].map(function (t) { return '<button class="' + (evf === t ? 'on' : '') + '" data-evf="' + t + '">' + t + '</button>'; }).join('') + '</div>' +
      '<div class="tw"><table><thead><tr><th>Ref</th><th>Contact</th><th>Occasion</th><th>Date</th><th>Guests</th><th>Received</th><th>Status</th><th></th></tr></thead><tbody>' + (list.length ? list.map(function (r) { return '<tr class="' + (r.status === 'new' && mins(r.createdAt) >= s.reminderMinutes ? 'late' : '') + '"><td>' + r.ref + '</td><td>' + esc(r.name) + '<div class="note">' + esc(r.phone) + '</div></td><td>' + esc(r.eventType || '') + '<div class="note">' + esc(r.venue || '') + '</div></td><td>' + r.arrive + '</td><td>' + esc(r.adults || '') + '</td><td>' + ago(r.createdAt) + '</td><td><span class="pill">' + r.status + '</span></td><td><button class="btn sm ghost" data-open="' + r.id + '">Open</button></td></tr>'; }).join('') : '<tr><td colspan="8" class="note">No enquiries.</td></tr>') + '</tbody></table></div>' +
      '<form class="card" id="evs" style="margin-top:16px"><h3>Events page text and contact</h3><p class="note">Shown on the public Events page. Leave the notice empty to hide it.</p><label>Notice on the page (for example: Booking now for December weddings)</label><input name="eventsNotice" maxlength="160" value="' + esc(s.eventsNotice || '') + '"><label>Events WhatsApp number</label><input name="eventsWhatsapp" value="' + esc(s.eventsWhatsapp || '') + '" placeholder="2347039037507"><div class="actions"><button class="btn" type="submit">Save</button></div></form>';
  };
  var evBase = V.events; V.events = function () { return evBase() + ceView('halls', true); };
  V.eventsHome = function () {
    var L = evList(), today = S.today(), nw = L.filter(function (r) { return r.status === 'new'; }), up = L.filter(function (r) { return r.status === 'accepted' && r.arrive >= today; }).sort(function (a, b) { return a.arrive > b.arrive ? 1 : -1; });
    return heroOf('Event enquiries and upcoming bookings.', [[nw.length, 'New enquiries'], [up.length, 'Upcoming events'], [L.length, 'All enquiries']]) +
      '<div class="quick"><button class="btn dark" data-nav="events">' + IC.user + ' Open the enquiries</button></div><h2 class="serif" style="margin:18px 0 8px">Activity feed</h2>' +
      sep('Waiting for a response') + '<div class="card">' + (nw.length ? nw.map(function (r) { return '<div class="lg"><b>' + esc(r.eventType || 'Event') + '</b><span class="note"> · ' + esc(r.name) + ' · ' + r.arrive + ' · ' + ago(r.createdAt) + '</span> <button class="btn sm ghost" data-open="' + r.id + '">Open</button></div>'; }).join('') : '<span class="note">All caught up.</span>') + '</div>' +
      sep('Upcoming confirmed events') + '<div class="card">' + (up.length ? up.slice(0, 5).map(function (r) { return '<div class="lg"><b>' + esc(r.eventType || 'Event') + '</b><span class="note"> · ' + esc(r.name) + ' · ' + r.arrive + '</span></div>'; }).join('') : '<span class="note">Accepted enquiries with a future date appear here.</span>') + '</div>';
  };
  V.eventsAnalytics = function () {
    var L = evList(), types = {}, st = {}; L.forEach(function (r) { types[r.eventType || 'Other'] = (types[r.eventType || 'Other'] || 0) + 1; st[r.status] = (st[r.status] || 0) + 1; });
    var rows = Object.keys(types).map(function (k) { return { l: k, n: types[k], s: k.split(' ')[0] }; });
    return '<h2>Analytics</h2><div class="kpis"><div class="kpi"><b>' + L.length + '</b>Enquiries</div><div class="kpi"><b>' + (st.accepted || 0) + '</b>Accepted</div><div class="kpi"><b>' + (L.length ? Math.round(((st.accepted || 0) + (st.completed || 0)) / L.length * 100) : 0) + '%</b>Conversion</div></div>' +
      '<div class="card"><h3>Enquiries by occasion</h3>' + (rows.length ? vb(rows) : '<span class="note">No enquiries yet.</span>') + '</div>';
  };
  document.addEventListener('click', function (e) { var t = e.target.closest('[data-evf]'); if (t) { evf = t.getAttribute('data-evf'); paint(); } });
  document.addEventListener('submit', function (e) {
    var f = e.target, d, num = function (v) { return String(v || '').replace(/\D/g, ''); };
    if (f.id === 'gsf') { e.preventDefault(); d = Object.fromEntries(new FormData(f).entries()); S.saveSettings({ gymNotice: d.gymNotice.trim(), gymWhatsapp: wa(d.gymWhatsapp).replace('https://wa.me/', '') || '2347039037507' }); S.log(me.name, 'Gym page text updated'); window.toast('Saved'); }
    if (f.id === 'evs') { e.preventDefault(); d = Object.fromEntries(new FormData(f).entries()); S.saveSettings({ eventsNotice: d.eventsNotice.trim(), eventsWhatsapp: wa(d.eventsWhatsapp).replace('https://wa.me/', '') || '2347039037507' }); S.log(me.name, 'Events page text updated'); window.toast('Saved'); }
  }, true);

  function start() { primeSeen(); var v = null; try { v = sessionStorage.getItem('andover.view'); } catch (e) {} open(v && allowed(v) ? v : NAV.find(function (n) { return n[2].indexOf(me.role) > -1; })[0]); clearInterval(start.t); start.t = setInterval(function () { reminders(); paint_badges(); if (cur === 'reservations' || cur === 'orders') paint(); }, 15000); }
  if (window.AndoverCloud) {
    /* Connected to the live database: the sign-in itself is checked by Supabase, never trusted from the browser. */
    var lf = document.getElementById('lf'); if (lf) { var ui = lf.querySelector('[name=u]'); ui.placeholder = 'Email address'; ui.setAttribute('aria-label', 'Email address'); ui.type = 'email'; ui.autocomplete = 'username'; var hint = lf.querySelector('.authhint'); if (hint) hint.remove(); }
    window.AndoverCloud.ready.then(function () { var s = window.AndoverCloud.staff(); if (s) { me = s; sessionStorage.setItem('andover.session', JSON.stringify(me)); start(); } else sessionStorage.removeItem('andover.session'); });
  } else {
    try { var ss = sessionStorage.getItem('andover.session'); if (ss) { me = JSON.parse(ss); start(); } } catch (e) {}
  }

  /* ---------- editable content lists (rooms, amenities, event halls, gym equipment, hotel information, nearby places) ---------- */
  var CE = {};
  var CATS = [['dine', 'Dining'], ['well', 'Wellness'], ['go', 'Getting around'], ['biz', 'Events and business'], ['stay', 'Comfort and safety']];
  var LINKS = [['', 'No link'], ['restaurant.html', 'Restaurant'], ['gym.html', 'Gym'], ['spa.html', 'Spa and salon'], ['events.html', 'Events'], ['rooms.html', 'Rooms'], ['cars.html', 'Car hire'], ['contact.html', 'Contact']];
  var slug = function (t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item'; };
  var CES = {
    rooms: { title: 'Rooms and rates', note: 'These appear on the Rooms page and in the reservation form. Leave the rate empty to show "Rate on request". Room counts are for your reference.', add: 'Add a room category', label: 'name',
      get: function () { return S.all('rooms'); }, save: function (a) { S.replace('rooms', a); }, blank: function () { return { name: '', tag: 'Comfort', count: null, rate: null, sleeps: 2, bed: '', size: null, blurb: '', features: [], image: '' }; },
      fields: [['name', 'Name', 'text'], ['tag', 'Label (for example Most popular)', 'text'], ['count', 'Number of rooms', 'number'], ['rate', 'Rate per night (naira)', 'number'], ['sleeps', 'Sleeps', 'number'], ['bed', 'Bed', 'text'], ['size', 'Size (square metres)', 'number'], ['blurb', 'Short description', 'area'], ['features', 'Features (one per line)', 'lines'], ['image', 'Photo', 'image']] },
    cars: { title: 'Car hire', note: 'These cars appear on the Car hire page. Guests enquire on WhatsApp with reception. The price line is optional: leave it empty and no price is shown. Untick "Available" to show a car as currently unavailable.', add: 'Add a car', label: 'name',
      get: function () { return S.content('cars'); }, save: function (a) { S.saveContent('cars', a); }, blank: function () { return { name: '', type: 'Saloon', seats: 4, bags: 2, gearbox: 'Automatic', ac: true, available: true, rate: '', text: '', features: [], image: '' }; },
      fields: [['name', 'Name', 'text'], ['type', 'Type (for example Saloon, SUV, Van)', 'text'], ['seats', 'Seats', 'number'], ['bags', 'Luggage (bags)', 'number'], ['gearbox', 'Gearbox', 'select', [['Automatic', 'Automatic'], ['Manual', 'Manual']]], ['ac', 'Air conditioning', 'check'], ['available', 'Available', 'check'], ['rate', 'Price line (optional, for example From 60,000 naira per day)', 'text'], ['text', 'Short description', 'area'], ['features', 'Features (one per line)', 'lines'], ['image', 'Photo', 'image']] },
    amenities: { title: 'Amenities', note: 'Shown on the Amenities page. Choose a category so guests can filter, and an optional page to link to.', add: 'Add an amenity', label: 'name',
      get: function () { return S.content('amenities'); }, save: function (a) { S.saveContent('amenities', a); }, blank: function () { return { name: '', cat: 'stay', tag: '', tagOk: false, text: '', link: '' }; },
      fields: [['name', 'Name', 'text'], ['cat', 'Category', 'select', CATS], ['tag', 'Tag (for example Open 24 hours)', 'text'], ['tagOk', 'Show the tag in green', 'check'], ['text', 'Description', 'area'], ['link', 'Links to', 'select', LINKS]] },
    halls: { title: 'Event halls and meeting rooms', note: 'Shown on the Events page.', add: 'Add a space', label: 'name',
      get: function () { return S.content('halls'); }, save: function (a) { S.saveContent('halls', a); }, blank: function () { return { name: '', capacity: '', text: '', equipment: '', image: '' }; },
      fields: [['name', 'Name', 'text'], ['capacity', 'Capacity (for example Up to 300 guests)', 'text'], ['text', 'Description', 'area'], ['equipment', 'Equipment (for example projector, sound system)', 'text'], ['image', 'Photo', 'image']] },
    gymEquipment: { title: 'Gym equipment', note: 'Shown on the Gym page under "Inside the gym".', add: 'Add equipment', label: 'name',
      get: function () { return S.content('gymEquipment'); }, save: function (a) { S.saveContent('gymEquipment', a); }, blank: function () { return { name: '', text: '' }; },
      fields: [['name', 'Name', 'text'], ['text', 'Details', 'area']] },
    info: { title: 'Good to know', note: 'Shown on the Contact page. Add check-in and check-out times, Wi-Fi, parking, security and policies.', add: 'Add a line', label: 'label',
      get: function () { return S.content('info'); }, save: function (a) { S.saveContent('info', a); }, blank: function () { return { label: '', text: '' }; },
      fields: [['label', 'Label', 'text'], ['text', 'Details', 'area']] },
    nearby: { title: 'Nearby places', note: 'Shown in "What is nearby" on the home page. Distances are by road, in kilometres.', add: 'Add a place', label: 'name',
      get: function () { return S.content('nearby'); }, save: function (a) { S.saveContent('nearby', a); }, blank: function () { return { name: '', km: null }; },
      fields: [['name', 'Place', 'text'], ['km', 'Distance (km)', 'number']] },
    airports: { title: 'Airports', note: 'Shown under Airports on the home page.', add: 'Add an airport', label: 'name',
      get: function () { return S.content('airports'); }, save: function (a) { S.saveContent('airports', a); }, blank: function () { return { name: '', km: null, shuttle: 'Complimentary with reservation' }; },
      fields: [['name', 'Airport', 'text'], ['km', 'Distance (km)', 'number'], ['shuttle', 'Shuttle note', 'text']] }
  };
  function ceField(key, i, f, it) {
    var k = f[0], v = it[k], id = 'ce-' + key + '-' + i + '-' + k, lab = '<label for="' + id + '">' + esc(f[1]) + '</label>';
    if (f[2] === 'area') return lab + '<textarea id="' + id + '" rows="2" data-f="' + k + '">' + esc(v || '') + '</textarea>';
    if (f[2] === 'lines') return lab + '<textarea id="' + id + '" rows="4" data-f="' + k + '" data-t="lines">' + esc((v || []).join('\n')) + '</textarea>';
    if (f[2] === 'number') return lab + '<input id="' + id + '" type="number" min="0" step="any" data-f="' + k + '" data-t="number" value="' + (v == null ? '' : esc(v)) + '">';
    if (f[2] === 'check') return '<label class="chk" style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" data-f="' + k + '" data-t="check"' + (v ? ' checked' : '') + '> ' + esc(f[1]) + '</label>';
    if (f[2] === 'select') return lab + '<select id="' + id + '" data-f="' + k + '">' + f[3].map(function (o) { return '<option value="' + esc(o[0]) + '"' + (v === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
    if (f[2] === 'image') return lab + '<div class="ce-img">' + (v ? '<img class="thumb" src="' + v + '" alt="">' : '<div class="thumb none">No photo</div>') + '<label class="btn ghost sm" style="cursor:pointer">' + (v ? 'Change photo' : 'Add photo') + '<input type="file" accept="image/*" data-ce-file="' + i + '" style="position:absolute;width:1px;height:1px;opacity:0"></label>' + (v ? '<button type="button" class="btn ghost sm" data-ce-act="noimg" data-i="' + i + '">Remove</button>' : '') + '</div>';
    return lab + '<input id="' + id + '" data-f="' + k + '" value="' + esc(v == null ? '' : v) + '">';
  }
  function ceView(key, embedded) {
    var sp = CES[key]; if (!CE[key]) CE[key] = JSON.parse(JSON.stringify(sp.get()));
    var items = CE[key];
    return '<div class="ce" data-ce="' + key + '" style="' + (embedded ? 'margin-top:22px' : '') + '"><h' + (embedded ? 3 : 2) + '>' + sp.title + '</h' + (embedded ? 3 : 2) + '><p class="note">' + sp.note + '</p>' +
      items.map(function (it, i) { return '<div class="card ce-item" data-i="' + i + '"><div class="ce-h"><b>' + esc(it[sp.label] || 'New item') + '</b><span><button type="button" class="btn ghost sm" data-ce-act="up" data-i="' + i + '" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>&uarr;</button> <button type="button" class="btn ghost sm" data-ce-act="down" data-i="' + i + '" aria-label="Move down"' + (i === items.length - 1 ? ' disabled' : '') + '>&darr;</button> <button type="button" class="btn ghost sm" data-ce-act="del" data-i="' + i + '">Delete</button></span></div><div class="ce-g">' + sp.fields.map(function (f) { return '<div>' + ceField(key, i, f, it) + '</div>'; }).join('') + '</div></div>'; }).join('') +
      '<div class="actions"><button type="button" class="btn ghost" data-ce-act="add">' + sp.add + '</button><button type="button" class="btn" data-ce-act="save">Save changes</button></div></div>';
  }
  function ceSync(wrap) {
    var key = wrap.dataset.ce, sp = CES[key], arr = CE[key]; if (!arr) return;
    [].forEach.call(wrap.querySelectorAll('.ce-item'), function (card) {
      var it = arr[+card.dataset.i]; if (!it) return;
      [].forEach.call(card.querySelectorAll('[data-f]'), function (inp) {
        var k = inp.dataset.f, t = inp.dataset.t;
        it[k] = t === 'check' ? inp.checked : t === 'number' ? (inp.value === '' ? null : +inp.value) : t === 'lines' ? inp.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean) : inp.value;
      });
    });
  }
  function ceRepaint(wrap) { var y = window.pageYOffset; paint(); window.scrollTo(0, y); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ce-act]'); if (!b) return; var wrap = b.closest('[data-ce]'); if (!wrap) return;
    var key = wrap.dataset.ce, sp = CES[key], act = b.dataset.ceAct, i = +b.dataset.i; ceSync(wrap); var arr = CE[key];
    if (act === 'add') { arr.push(sp.blank()); ceRepaint(wrap); return; }
    if (act === 'del') { if (!confirm('Delete this item?')) return; arr.splice(i, 1); ceRepaint(wrap); return; }
    if (act === 'up' && i > 0) { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); ceRepaint(wrap); return; }
    if (act === 'down' && i < arr.length - 1) { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); ceRepaint(wrap); return; }
    if (act === 'noimg') { arr[i].image = ''; ceRepaint(wrap); return; }
    if (act === 'save') {
      var bad = arr.findIndex(function (x) { return !String(x[sp.label] || '').trim(); });
      if (bad > -1) { window.toast('Please fill in the name of item ' + (bad + 1) + ' or delete it'); return; }
      if (key === 'rooms') { var used = {}; arr.forEach(function (r) { if (!r.id || used[r.id]) r.id = slug(r.name) + '-' + Math.random().toString(36).slice(2, 6); used[r.id] = 1; r.features = r.features || []; r.sleeps = r.sleeps || 1; }); }
      sp.save(JSON.parse(JSON.stringify(arr))); S.log(me.name, sp.title + ' updated'); delete CE[key]; window.toast('Saved. The website is updated.'); ceRepaint(wrap);
    }
  });
  document.addEventListener('change', function (e) {
    var f = e.target; if (!f.dataset || f.dataset.ceFile == null || !f.files[0]) return; var wrap = f.closest('[data-ce]'); ceSync(wrap); var i = +f.dataset.ceFile, key = wrap.dataset.ce;
    window.fileToImage(f.files[0], 1000, function (u) { CE[key][i].image = u; ceRepaint(wrap); });
  });
  document.addEventListener('input', function (e) { var w = e.target.closest && e.target.closest('[data-ce]'); if (w && e.target.dataset && e.target.dataset.f) ceSync(w); });
  V.rooms = function () { return ceView('rooms'); };
  V.amenities = function () { return ceView('amenities'); };
  V.cars = function () { return ceView('cars'); };
  V.info = function () { return ceView('info') + ceView('nearby', true) + ceView('airports', true); };
  window.__admin = { reminders: reminders, open: open };
})();
