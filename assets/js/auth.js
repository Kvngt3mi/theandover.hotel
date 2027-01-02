/* Guest accounts (optional). Demo implementation: accounts live in this browser (localStorage) and passwords
   are salted + SHA-256 hashed client-side. Production replaces this with server-side authentication
   (hashed with bcrypt/argon2, email verification, password reset, secure sessions). */
(function () {
  var S = window.Store, esc = window.esc;
  var KEY = 'andover.pref.guest';
  function sid(v) { try { if (v === undefined) return localStorage.getItem(KEY); v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) {} }
  function hash(pw, salt) {
    var s = salt + pw;
    if (window.crypto && crypto.subtle) return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); });
    return Promise.resolve('x' + btoa(unescape(encodeURIComponent(s))));
  }
  var Auth = window.Auth = {
    current: function () { var id = sid(); return id ? S.get('guests', id) : null; },
    signUp: function (d) {
      var email = d.email.trim().toLowerCase();
      if (!d.name.trim() || !email || !d.phone.trim()) return Promise.reject('Please fill in your name, email and phone number.');
      if (d.password.length < 8) return Promise.reject('Password must be at least 8 characters.');
      if (S.all('guests').some(function (g) { return g.email === email; })) return Promise.reject('An account with this email already exists. Please sign in.');
      var salt = S.uid();
      return hash(d.password, salt).then(function (h) { var g = S.insert('guests', { name: d.name.trim(), email: email, phone: d.phone.trim(), salt: salt, hash: h }); sid(g.id); S.log('guest', 'New guest account: ' + g.name); return g; });
    },
    signIn: function (email, pw) {
      var g = S.all('guests').find(function (x) { return x.email === String(email).trim().toLowerCase(); });
      if (!g) return Promise.reject('Incorrect email or password.');
      return hash(pw, g.salt).then(function (h) { if (h !== g.hash) throw 'Incorrect email or password.'; sid(g.id); return g; });
    },
    signOut: function () { sid(null); },
    update: function (p) { var g = Auth.current(); return g ? S.patch('guests', g.id, p) : null; },
    changePassword: function (oldPw, newPw) {
      var g = Auth.current(); if (!g) return Promise.reject('Please sign in again.');
      if (String(newPw).length < 8) return Promise.reject('The new password must be at least 8 characters.');
      return hash(oldPw, g.salt).then(function (h) { if (h !== g.hash) throw 'Your current password is not correct.'; var salt = S.uid(); return hash(newPw, salt).then(function (h2) { return S.patch('guests', g.id, { salt: salt, hash: h2 }); }); });
    },
    remove: function () { var g = Auth.current(); if (g) { S.remove('guests', g.id); sid(null); } }
  };

  /* ---- sign in / sign up: glass card over a dusk scene (pop-up and account page share it) ---- */
  var SCENE = '';
  var EYE = "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/></svg>";
  function cardHTML(mode) {
    var up = mode === 'up';
    return '<div class="authcard" role="group" aria-label="Guest account"><img class="abadge" src="assets/brand/andover-emblem-badge.png" alt="The Andover Hotel" width="58" height="58">' +
      '<h1>' + (up ? 'Create your account' : 'Welcome back') + '</h1><p>' + (up ? 'Save your details to track requests and orders, and reserve faster at The Andover Hotel.' : 'Sign in to track your reservation requests and restaurant orders.') + '</p>' +
      '<div class="authseg" role="tablist" aria-label="Account"><button type="button" role="tab" aria-selected="' + !up + '" class="' + (up ? '' : 'on') + '" data-m="in">Sign in</button><button type="button" role="tab" aria-selected="' + up + '" class="' + (up ? 'on' : '') + '" data-m="up">Create account</button></div>' +
      '<form class="authform" id="af" novalidate>' + (up ? '<input name="name" autocomplete="name" placeholder="Full name" aria-label="Full name" required><input name="phone" type="tel" autocomplete="tel" placeholder="Phone number (+234)" aria-label="Phone number" required>' : '') +
      '<input name="email" type="email" autocomplete="email" placeholder="Email address" aria-label="Email address" required>' +
      '<div class="apw"><input name="password" type="password" autocomplete="' + (up ? 'new-password' : 'current-password') + '" placeholder="Password" aria-label="Password" required><button type="button" class="eye" aria-label="Show password">' + EYE + '</button></div>' +
      (up ? '<div class="apw"><input name="password2" type="password" autocomplete="new-password" placeholder="Confirm password" aria-label="Confirm password" required><button type="button" class="eye" aria-label="Show password">' + EYE + '</button></div>' : '') +
      '<div class="err" id="aerr" role="alert"></div><button class="authgo" type="submit">' + (up ? 'Create account' : 'Sign in') + '</button></form>' +
      '<div class="authlinks"><span>' + (up ? 'Use at least 8 characters. We contact you only about your requests.' : 'Forgot your password? Please contact reception.') + '</span><span>An account is optional. <a href="rooms.html">Reserve without one</a></span></div>' +
      '<div class="authperks"><span>Track requests</span><span>Follow your order</span><span>Reserve faster</span></div></div>';
  }
  function mount(host, mode, after, done) {
    host.innerHTML = cardHTML(mode);
    host.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { mount(host, b.dataset.m, after, done); }; });
    host.querySelectorAll('.eye').forEach(function (b) { b.onclick = function () { var i = b.parentNode.querySelector('input'), show = i.type === 'password'; host.querySelectorAll('.apw input').forEach(function (x) { x.type = show ? 'text' : 'password'; }); host.querySelectorAll('.eye').forEach(function (x) { x.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); }); }; });
    host.querySelector('#af').onsubmit = function (e) {
      e.preventDefault(); var d = Object.fromEntries(new FormData(e.target).entries()), er = host.querySelector('#aerr');
      if (mode === 'up' && d.password !== d.password2) { er.textContent = 'The two passwords do not match.'; return; }
      (mode === 'up' ? Auth.signUp(d) : Auth.signIn(d.email, d.password)).then(function (g) { done(g); }, function (err) { er.textContent = String(err && err.message || err); });
    };
    var f = host.querySelector('input[name]'); if (f && host.closest('.modal')) f.focus();
  }
  var m = document.createElement('div'); m.className = 'modal authm'; m.id = 'authm'; m.innerHTML = '<button class="x" aria-label="Close">×</button><div id="abody" class="abody"></div>';
  document.body.appendChild(m);
  var body = m.querySelector('#abody'), after = null;
  var close = function () { m.classList.remove('open'); document.body.style.overflow = ''; };
  m.addEventListener('click', function (e) { if (e.target === m || e.target.classList.contains('x') || e.target.classList.contains('abody') || e.target.classList.contains('authscene') || e.target.classList.contains('authdim')) close(); });
  function openAuth(mode, cb) {
    after = cb || null;
    mount(body, mode || 'in', after, function (g) { close(); refreshBtn(); window.toast('Welcome, ' + g.name.split(' ')[0]); if (after) after(g); else if (document.body.dataset.page === 'account') location.reload(); });
    m.classList.add('open'); document.body.style.overflow = 'hidden';
  }
  window.openAuth = openAuth;
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-auth]'); if (b) { e.preventDefault(); openAuth(b.getAttribute('data-auth') || 'in'); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  /* ---- header link ---- */
  function refreshBtn() { var g = Auth.current(); ['acct', 'acct2'].forEach(function (id) { var a = document.getElementById(id); if (!a) return; a.textContent = g ? g.name.split(' ')[0] : 'Sign in'; a.title = g ? 'My account' : 'Sign in or create an account'; a.setAttribute('href', g ? 'account.html' : '#'); }); var a3 = document.getElementById('acct3'); if (a3) { a3.title = g ? 'My account' : 'Sign in'; a3.setAttribute('aria-label', a3.title); a3.setAttribute('href', g ? 'account.html' : '#'); }  var pb = document.getElementById('prof'); if (pb) { if (!pb.dataset.ic) pb.dataset.ic = pb.innerHTML; if (g) { var pp = g.name.trim().split(/\s+/); pb.innerHTML = '<span class="pinit">' + esc((pp[0][0] + (pp[1] ? pp[1][0] : '')).toUpperCase()) + '</span>'; pb.title = 'My profile'; } else { pb.innerHTML = pb.dataset.ic; pb.title = 'Account'; } } }
  document.addEventListener('click', function (e) { var a = e.target.closest('#acct, #acct2, #acct3'); if (a && !Auth.current()) { e.preventDefault(); openAuth('in'); } });
  document.addEventListener('click', function (e) { var p = e.target.closest('#prof'); if (p && !Auth.current()) { e.preventDefault(); openAuth('in'); } });
  refreshBtn();

  /* ---- floating notice under the profile button (phones, signed-out visitors) ---- */
  (function () {
    var KEYT = 'andover.pref.tipseen';
    var seen = function () { try { return sessionStorage.getItem(KEYT) === '1'; } catch (e) { return false; } };
    var mark = function () { try { sessionStorage.setItem(KEYT, '1'); } catch (e) {} };
    var hdr = document.querySelector('header.top');
    if (!hdr || !window.matchMedia || !matchMedia('(max-width:640px)').matches || Auth.current() || seen() || document.body.dataset.page === 'account') return;
    var tip = document.createElement('div');
    tip.className = 'proftip'; tip.setAttribute('role', 'status');
    tip.innerHTML = '<button type="button" class="pt-msg" data-auth="up">Become a member in just one click.</button><button type="button" class="pt-x" aria-label="Dismiss">&times;</button>';
    setTimeout(function () { hdr.appendChild(tip); requestAnimationFrame(function () { tip.classList.add('in'); }); }, 1800);
    var gone = function () { mark(); tip.classList.remove('in'); setTimeout(function () { tip.remove(); }, 400); };
    tip.addEventListener('click', function (e) { if (e.target.closest('.pt-x')) { gone(); } else if (e.target.closest('.pt-msg')) { mark(); tip.remove(); } });
    document.addEventListener('click', function (e) { if (e.target.closest('#prof')) { mark(); tip.remove(); } }, true);
    setTimeout(function () { if (tip.parentNode) gone(); }, 12000);
  })();

  /* ---- account page ---- */
  if (document.body.dataset.page === 'account') {
    var root = document.getElementById('acct-root');
    var render = function () {
      var g = Auth.current();
      var hero = document.querySelector('.page-hero'), sec = root.closest('section'), wr = root.closest('.wrap');
      if (!g) { if (hero) hero.style.display = 'none'; if (sec) sec.style.padding = '0'; if (wr) { wr.style.maxWidth = 'none'; wr.style.padding = '0'; }
        root.innerHTML = '<div class="authbg"><div id="ainline"></div></div>';
        mount(root.querySelector('#ainline'), (location.hash === '#up' ? 'up' : 'in'), null, function (g2) { refreshBtn(); window.toast('Welcome, ' + g2.name.split(' ')[0]); render(); }); return; }
      if (hero) hero.style.display = ''; if (sec) sec.style.padding = ''; if (wr) { wr.style.maxWidth = ''; wr.style.padding = ''; }
      var low = g.email.toLowerCase();
      var R = S.all('reservations').filter(function (r) { return r.guestId === g.id || (r.email && r.email.toLowerCase() === low); });
      var O = S.all('orders').filter(function (o) { return o.guestId === g.id; });
      var P = S.all('payments').filter(function (x) { return x.email && x.email.toLowerCase() === low; });
      var mem = S.all('members').filter(function (m) { return m.email && m.email.toLowerCase() === low; })[0];
      var paid = P.filter(function (x) { return x.status === 'paid'; }), paidTotal = paid.reduce(function (a, x) { return a + (x.amount || 0); }, 0);
      var pn = g.name.trim().split(/\s+/), ini = (pn[0][0] + (pn[1] ? pn[1][0] : '')).toUpperCase();
      var since = g.createdAt ? new Date(g.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : '';
      var TABS = [['overview', 'Overview'], ['res', 'Reservations'], ['ord', 'Orders'], ['pay', 'Payments'], ['set', 'Settings']];
      var tab = window.__ptab || (location.hash && TABS.some(function (t) { return '#' + t[0] === location.hash; }) ? location.hash.slice(1) : 'overview');
      var hr = new Date().getHours(), greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
      var IC = {
        bed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/></svg>',
        fork: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1.5-3 4-3 7v3h3"/></svg>',
        spa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20c-4 0-7-3-7-7 4 0 7 3 7 7zM12 20c4 0 7-3 7-7-4 0-7 3-7 7zM12 14c-2-2-2-6 0-9 2 3 2 7 0 9z"/></svg>',
        gym: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/></svg>',
        card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/></svg>',
        user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-5.5 7-5.5s6 1.5 7 5.5"/></svg>'
      };
      var MS = [
        ['Joined', 'Account created', true, IC.user],
        ['First request', 'Sent a reservation request', R.length > 0, IC.bed],
        ['First order', 'Ordered from the restaurant', O.length > 0, IC.fork],
        ['First payment', 'Paid online', paid.length > 0, IC.card],
        ['Fitness fan', 'Joined the gym', !!mem, IC.gym],
        ['Personal touch', 'Added stay preferences', !!(g.prefs && g.prefs.trim()), IC.spa]
      ];
      var msDone = MS.filter(function (m) { return m[2]; }).length;
      var item = function (title, sub, pill, extra) { return '<div class="card pitem"><div><b>' + title + '</b><p class="note" style="margin:6px 0 0">' + sub + '</p>' + (extra || '') + '</div><span class="pill">' + pill + '</span></div>'; };
      var rdesc = function (r) { return (r.kind === 'package' ? esc(r.pkg.name) : r.kind === 'event' ? 'Event enquiry' : esc(r.roomName)) + ' · ' + r.arrive + (r.depart ? ' to ' + r.depart : ''); };
      var rows = {
        res: R.length ? R.map(function (r) { return item(esc(r.ref), rdesc(r) + (r.payStatus ? ' · ' + esc(r.payStatus) : ''), esc(r.status)); }).join('') : '<p class="note">No reservation requests yet.</p>',
        ord: O.length ? O.map(function (o) { return item(esc(o.ref), esc(o.loc) + ' · ' + o.lines.map(function (l) { return l.qty + ' × ' + esc(l.name); }).join(', ') + ' · ' + S.money(o.total), esc(o.status)); }).join('') : '<p class="note">No orders yet.</p>',
        pay: P.length ? P.map(function (x) { return item(esc(x.ref) + ' · ' + S.money(x.amount), esc(x.description) + ' · ' + new Date(x.createdAt).toLocaleDateString('en-GB'), esc(x.status), x.status === 'paid' && window.Pay ? '<button class="btn ghost sm" style="margin-top:10px" data-rcpt="' + x.id + '">View receipt</button><div data-rbox="' + x.id + '"></div>' : ''); }).join('') : '<p class="note">No payments yet. Deposits and gym membership payments appear here.</p>'
      };
      var upcoming = R.filter(function (r) { return r.arrive >= S.today() && r.status !== 'Cancelled' && r.status !== 'Declined'; }).sort(function (a, b) { return a.arrive < b.arrive ? -1 : 1; })[0];
      var panes = {
        overview: '<div class="grid g2"><div class="card"><div class="eyebrow">Next stay</div>' + (upcoming ? '<h3 style="margin:8px 0 4px">' + esc(upcoming.kind === 'package' ? upcoming.pkg.name : (upcoming.roomName || 'Reservation')) + '</h3><p class="note">' + upcoming.arrive + (upcoming.depart ? ' to ' + upcoming.depart : '') + ' · <span class="pill">' + esc(upcoming.status) + '</span></p>' : '<p class="note" style="margin:8px 0 14px">No upcoming stay yet.</p>') + '<div class="actions"><button class="btn" data-reserve type="button">Reserve a room</button></div></div>' +
          '<div class="card"><div class="eyebrow">Quick actions</div><p class="lead" style="margin-top:8px">Your details are filled in automatically.</p><div class="qtiles"><a class="qt" href="restaurant.html"><i>' + IC.fork + '</i><span>Order food</span></a><a class="qt" href="spa.html"><i>' + IC.spa + '</i><span>Spa and salon</span></a><a class="qt" href="gym.html"><i>' + IC.gym + '</i><span>Gym</span></a></div></div></div>' +
          '<div class="card msbox"><div class="msh"><div><div class="eyebrow">Your Andover milestones</div><p class="note" style="margin:6px 0 0">' + msDone + ' of ' + MS.length + ' unlocked</p></div><div class="msbar" role="progressbar" aria-valuemin="0" aria-valuemax="' + MS.length + '" aria-valuenow="' + msDone + '"><i style="width:' + Math.round(msDone / MS.length * 100) + '%"></i></div></div><div class="msgrid">' + MS.map(function (m, i) { return '<div class="ms ' + (m[2] ? 'got' : '') + '" style="--d:' + (i * 70) + 'ms"><i>' + m[3] + '</i><b>' + m[0] + '</b><span>' + m[1] + '</span></div>'; }).join('') + '</div></div>' +
          (mem ? '<div class="card" style="margin-top:18px"><div class="eyebrow">Gym membership</div><p style="margin:8px 0 0"><b>' + esc(mem.ref) + '</b> · ' + S.memberStatus(mem) + ' until ' + mem.end + '</p></div>' : ''),
        res: rows.res, ord: rows.ord, pay: rows.pay,
        set: '<div class="grid g2"><div class="card"><div class="eyebrow">Your details</div><form id="pf2"><label>Full name</label><input name="name" value="' + esc(g.name) + '" autocomplete="name"><label>Phone</label><input name="phone" value="' + esc(g.phone) + '" autocomplete="tel"><label>Email</label><input value="' + esc(g.email) + '" disabled><label>Stay preferences</label><textarea name="prefs" rows="3" placeholder="For example: quiet room, high floor, dietary needs">' + esc(g.prefs || '') + '</textarea><div class="actions"><button class="btn" type="submit">Save changes</button></div></form></div>' +
          '<div class="card"><div class="eyebrow">Password</div><form id="pw2"><label>Current password</label><input name="old" type="password" autocomplete="current-password"><label>New password</label><input name="nw" type="password" autocomplete="new-password" minlength="8"><div class="err" id="pwerr" role="alert"></div><div class="actions"><button class="btn" type="submit">Change password</button></div></form>' +
          '<div class="eyebrow" style="margin-top:26px">Account</div><p class="note">Signing out keeps your requests and orders on record.</p><div class="actions"><button class="btn ghost" type="button" id="so2">Sign out</button><button class="btn ghost" type="button" id="del">Delete my account</button></div></div></div>'
      };
      var cnt = function (n, fmt) { return '<b data-count="' + n + '"' + (fmt ? ' data-fmt="money"' : '') + '>' + (fmt ? S.money(n) : n) + '</b>'; };
      root.innerHTML = '<div class="card prohead phero"><span class="orb o1"></span><span class="orb o2"></span><span class="orb o3"></span><div class="avatar" aria-hidden="true">' + esc(ini) + '</div><div class="prohead-t"><p class="eyebrow" style="margin:0 0 4px">' + greet + '</p><h2 style="margin:0">' + esc(g.name.split(' ')[0]) + ', welcome back</h2><p class="note" style="margin:6px 0 0">' + esc(g.email) + ' · ' + esc(g.phone) + (since ? ' · Guest since ' + since : '') + '</p></div><button class="btn ghost sm" type="button" id="so">Sign out</button></div>' +
        '<div class="pstats"><div class="card">' + cnt(R.length) + '<span>Reservation requests</span></div><div class="card">' + cnt(O.length) + '<span>Orders</span></div><div class="card">' + cnt(P.length) + '<span>Payments</span></div><div class="card">' + cnt(paidTotal, 1) + '<span>Paid to date</span></div></div>' +
        '<div class="etabs ptabs" role="tablist" aria-label="Profile">' + TABS.map(function (t) { return '<button type="button" role="tab" data-ptab="' + t[0] + '" aria-selected="' + (t[0] === tab) + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div class="ppane" role="tabpanel">' + panes[tab] + '</div>';
      if (!window.__pcounted && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        window.__pcounted = true;
        root.querySelectorAll('[data-count]').forEach(function (el) { var to = +el.dataset.count, t0 = performance.now(), money = el.dataset.fmt === 'money'; if (!to) return; (function step(t) { var k = Math.min(1, (t - t0) / 900), v = Math.round(to * (1 - Math.pow(1 - k, 3))); el.textContent = money ? S.money(v) : v; if (k < 1) requestAnimationFrame(step); })(t0); });
      }
      root.querySelectorAll('[data-ptab]').forEach(function (b) { b.onclick = function () { window.__ptab = b.dataset.ptab; history.replaceState(null, '', '#' + b.dataset.ptab); render(); }; });
      root.querySelectorAll('[data-rcpt]').forEach(function (b) { b.onclick = function () { var x = S.get('payments', b.dataset.rcpt), box = root.querySelector('[data-rbox="' + b.dataset.rcpt + '"]'); if (x && box) box.innerHTML = box.innerHTML ? '' : window.Pay.receipt(x); }; });
      var pf = document.getElementById('pf2');
      if (pf) {
        pf.onsubmit = function (e) { e.preventDefault(); var f = e.target; Auth.update({ name: f.name.value.trim() || g.name, phone: f.phone.value.trim() || g.phone, prefs: f.prefs.value.trim() }); refreshBtn(); window.toast('Profile saved'); render(); };
        document.getElementById('pw2').onsubmit = function (e) { e.preventDefault(); var f = e.target, er = document.getElementById('pwerr'); er.textContent = ''; Auth.changePassword(f.old.value, f.nw.value).then(function () { f.reset(); window.toast('Password changed'); }, function (x) { er.textContent = String(x && x.message || x); }); };
        document.getElementById('so2').onclick = function () { Auth.signOut(); window.__ptab = null; window.__pcounted = false; refreshBtn(); render(); };
        document.getElementById('del').onclick = function () { if (confirm('Delete your account? Your requests and orders stay on record, but you will no longer be able to sign in.')) { Auth.remove(); window.__ptab = null; refreshBtn(); render(); } };
      }
      document.getElementById('so').onclick = function () { Auth.signOut(); window.__ptab = null; window.__pcounted = false; refreshBtn(); render(); };
    };
    render(); S.subscribe(function (k) { if (k === 'reservations' || k === 'orders' || k === 'guests' || k === 'payments') render(); });
  }
})();
