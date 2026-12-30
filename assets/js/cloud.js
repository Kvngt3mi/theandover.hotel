/* Cloud layer: keeps the browser copy used by the site (Store) in step with Supabase.
   - Reads: on every page load the visible rows are pulled into the local copy, then live changes arrive over realtime.
   - Writes: every Store change is compared with what the database holds and only the differences are sent.
   - Who can see or change what is decided by the database (row level security), not by this file.
   Does nothing unless assets/js/cloud-config.js has enabled:true. */
(function () {
  var CFG = window.ANDOVER_CLOUD;
  if (!CFG || !CFG.enabled) return;
  var S = window.Store, L = S._local;
  var COLLECTIONS = ['orders', 'menu', 'sections', 'reservations', 'members', 'chats', 'packages', 'payments', 'rooms', 'spaclicks', 'visits', 'feedback', 'log', 'catalogue'];
  var KV = function (k) { return k === 'settings' || k === 'reviews' || k === 'spacats' || k.indexOf('content.') === 0; };
  var PUBLIC = ['menu', 'sections', 'catalogue', 'rooms', 'packages'];
  var sb = null, profile = null, uid = null, subscribed = null, status = 'starting';
  var known = {};            // key -> { id: json } (collections) or json (single values): what the database held at last contact
  var dirty = {};            // keys changed locally but not yet confirmed by the database (survives page changes)
  try { dirty = JSON.parse(localStorage.getItem(L.ns + 'cloud.dirty') || '{}'); } catch (e) {}
  var saveDirty = function () { try { localStorage.setItem(L.ns + 'cloud.dirty', JSON.stringify(dirty)); } catch (e) {} };
  var timers = {}, resolveReady, ready = new Promise(function (r) { resolveReady = r; });
  var isStaff = function () { return !!profile && profile.role !== 'guest'; };
  var warn = function () { try { console.warn.apply(console, ['[cloud]'].concat([].slice.call(arguments))); } catch (e) {} };

  function loadLib() {
    return new Promise(function (res, rej) {
      if (window.supabase && window.supabase.createClient) return res();
      var s = document.createElement('script'); s.src = CFG.library; s.onload = res; s.onerror = function () { rej(new Error('Could not load the Supabase library')); };
      document.head.appendChild(s);
    });
  }

  /* ---------- sign-in state ---------- */
  function loadProfile() {
    return sb.auth.getUser().then(function (r) {
      var u = r.data && r.data.user; uid = u ? u.id : null; profile = null;
      if (!u || u.is_anonymous) return null;
      return sb.from('profiles').select('id,role,full_name,phone,email').eq('id', u.id).maybeSingle().then(function (q) { profile = q.data || null; return profile; });
    }).catch(function () { return null; });
  }
  function ensureSession() {
    return sb.auth.getSession().then(function (r) {
      if (r.data && r.data.session) return;
      return sb.auth.signInAnonymously().then(function (x) { if (x.error) warn('Anonymous sign-in is off. Visitors can read but not send requests. Turn it on in Supabase: Authentication, Providers.', x.error.message); });
    });
  }

  /* ---------- pull ---------- */
  function pageAll(table, cols, collection) {
    var orderCol = table === 'kv' ? 'key' : 'created_at';   // kv has no created_at column
    var out = [], from = 0, size = 1000;
    function next() {
      var q = sb.from(table).select(cols).order(orderCol, { ascending: false }).range(from, from + size - 1);
      if (collection) q = q.eq('collection', collection);
      return q.then(function (r) {
        if (r.error) throw r.error; out = out.concat(r.data || []);
        if ((r.data || []).length === size && from < 2000) { from += size; return next(); } return out;
      });
    }
    return next();
  }
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  function mergeChat(local, remote) {
    if (!local || !remote) return remote || local;
    var seen = {}, msgs = [];
    (remote.msgs || []).concat(local.msgs || []).forEach(function (m) { if (!seen[m.id]) { seen[m.id] = 1; msgs.push(m); } });
    msgs.sort(function (a, b) { return a.at < b.at ? -1 : 1; });
    return Object.assign({}, remote, { msgs: msgs, unreadStaff: Math.max(remote.unreadStaff || 0, local.unreadStaff || 0), unreadGuest: Math.max(remote.unreadGuest || 0, local.unreadGuest || 0) });
  }
  function pullCollection(c) {
    return pageAll('records', 'id,data,created_at', c).then(function (rows) {
      var remote = rows.map(function (r) { var d = r.data || {}; d.id = d.id || r.id; d.createdAt = d.createdAt || r.created_at; return d; });
      var map = {}; remote.forEach(function (r) { map[r.id] = JSON.stringify(r); }); known[c] = map;
      if (dirty[c]) { push(c, L.read(c, [])); return false; }        // our unsent edits win; they are sent, then the key is in step again
      var cur = L.read(c, []); if (same(cur, remote)) return false;
      L.write(c, remote); return true;
    });
  }
  function pullKV() {
    return pageAll('kv', 'key,value').then(function (rows) {
      var changed = false;
      rows.forEach(function (r) {
        if (!KV(r.key)) return; known[r.key] = JSON.stringify(r.value);
        if (dirty[r.key]) { push(r.key, L.read(r.key, null)); return; }
        if (!same(L.read(r.key, null), r.value)) { L.write(r.key, r.value); changed = true; }
      });
      return changed;
    });
  }
  function pullGuests() {
    return sb.from('profiles').select('id,full_name,phone,email,role,created_at').then(function (r) {
      var rows = (r.data || []).filter(function (p) { return p.role === 'guest'; }).map(function (p) { return { id: p.id, name: p.full_name, phone: p.phone, email: p.email, createdAt: p.created_at }; });
      if (same(L.read('guests', []), rows)) return false; L.write('guests', rows); return true;
    });
  }
  function resetPrivate() {          // different person signed in: forget the previous person's private data
    COLLECTIONS.forEach(function (c) { if (PUBLIC.indexOf(c) < 0) { L.write(c, []); delete known[c]; delete dirty[c]; } });
    L.write('guests', []); saveDirty();
  }
  function pullAll() {
    var guard = function (name) { return function (e) { warn('Could not load ' + name + ':', e && (e.message || e)); status = 'partial'; return false; }; };
    var jobs = COLLECTIONS.map(function (c) { return pullCollection(c).catch(guard(c)); }).concat([pullKV().catch(guard('settings')), pullGuests().catch(guard('guests'))]);
    return Promise.all(jobs).then(function (r) {
      if (status !== 'partial') status = 'live'; var changed = r.some(Boolean); L.emit('*');
      return changed;
    });
  }

  /* ---------- push ---------- */
  function push(k, v) {
    if (k === 'guests' || k === 'seeded' || k.indexOf('seq.') === 0 || k.indexOf('cloud.') === 0) return;
    if (COLLECTIONS.indexOf(k) < 0 && !KV(k)) return;
    dirty[k] = 1; saveDirty(); clearTimeout(timers[k]);
    timers[k] = setTimeout(function () { ready.then(function () { return flush(k); }); }, 250);
  }
  var denied = function (e) { return e && (e.code === '42501' || e.status === 401 || e.status === 403 || /row-level security|permission denied|Only the manager|cannot change|only cancel|start as/i.test(e.message || '')); };
  function flush(k) {
    if (!sb || !dirty[k]) return Promise.resolve();
    var job = KV(k) ? flushKV(k) : flushCollection(k);
    return job.then(function () { delete dirty[k]; saveDirty(); }, function (e) {
      if (denied(e)) { warn('Not allowed, change dropped for "' + k + '":', e.message); delete dirty[k]; saveDirty(); delete known[k]; pullQuiet(k); return; }
      warn('Will retry "' + k + '":', e && e.message); status = 'offline'; clearTimeout(timers[k]); timers[k] = setTimeout(function () { flush(k); }, 20000);
    });
  }
  function pullQuiet(k) { var p = KV(k) ? pullKV() : pullCollection(k); p.then(function (c) { if (c) L.emit(k); }, function () {}); }
  function flushCollection(c) {
    var local = L.read(c, []), kn = known[c] || {}, ins = [], upd = [], seen = {}, del = [];
    local.forEach(function (r) {
      if (!r || !r.id) return; seen[r.id] = 1;
      var j = JSON.stringify(r);
      if (!(r.id in kn)) ins.push({ collection: c, id: r.id, data: r, created_at: r.createdAt || new Date().toISOString() });
      else if (kn[r.id] !== j) upd.push(r);
    });
    if (isStaff()) Object.keys(kn).forEach(function (id) { if (!seen[id]) del.push(id); });
    var jobs = [];
    if (ins.length) jobs.push(sb.from('records').insert(ins).then(function (r) {
      if (r.error && r.error.code === '23505') { return Promise.all(ins.map(function (x) { return sb.from('records').update({ data: x.data }).eq('collection', c).eq('id', x.id); })); }
      if (r.error) throw r.error;
    }));
    upd.forEach(function (r) { jobs.push(sb.from('records').update({ data: r }).eq('collection', c).eq('id', r.id).then(function (x) { if (x.error) throw x.error; })); });
    if (del.length) jobs.push(sb.from('records').delete().eq('collection', c).in('id', del).then(function (x) { if (x.error) throw x.error; }));
    return Promise.all(jobs).then(function () {
      var m = {}; local.forEach(function (r) { if (r && r.id) m[r.id] = JSON.stringify(r); }); known[c] = m;
    });
  }
  function flushKV(k) {
    var local = L.read(k, null);
    if (k === 'settings') {                       // send only what changed, so staff roles never overwrite each other's fields
      var base = Object.assign({}, L.defaults, known.settings ? JSON.parse(known.settings) : {}), patch = {}, any = false;
      Object.keys(local || {}).forEach(function (f) { if (!same(local[f], base[f])) { patch[f] = local[f]; any = true; } });
      if (!any) return Promise.resolve();
      return sb.rpc('kv_merge', { p_key: 'settings', p_patch: patch }).then(function (r) { if (r.error) throw r.error; known.settings = JSON.stringify(Object.assign({}, known.settings ? JSON.parse(known.settings) : {}, patch)); });
    }
    return sb.from('kv').upsert({ key: k, value: local }, { onConflict: 'key' }).then(function (r) { if (r.error) throw r.error; known[k] = JSON.stringify(local); });
  }

  /* ---------- live changes ---------- */
  function subscribe() {
    if (subscribed) return;
    subscribed = sb.channel('andover-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'records' }, function (p) {
        var c = (p.new && p.new.collection) || (p.old && p.old.collection); if (!c || COLLECTIONS.indexOf(c) < 0) return;
        var arr = L.read(c, []).slice(), kn = known[c] = known[c] || {};
        if (p.eventType === 'DELETE') { var id = p.old.id; arr = arr.filter(function (x) { return x.id !== id; }); delete kn[id]; }
        else {
          var d = p.new.data || {}; d.id = d.id || p.new.id; d.createdAt = d.createdAt || p.new.created_at;
          var i = arr.findIndex(function (x) { return x.id === d.id; });
          if (c === 'chats' && i > -1) { var m = mergeChat(arr[i], d); if (!same(m, d)) { d = m; dirty[c] = 1; saveDirty(); } }
          kn[d.id] = JSON.stringify(p.new.data ? Object.assign({}, p.new.data, { id: d.id, createdAt: d.createdAt }) : d);
          if (i > -1) arr[i] = d; else arr.unshift(d);
          if (dirty[c]) { L.write(c, arr); L.emit(c); push(c, arr); return; }
        }
        L.write(c, arr); L.emit(c);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kv' }, function (p) {
        var k = (p.new && p.new.key) || (p.old && p.old.key); if (!k || !KV(k)) return;
        if (p.eventType === 'DELETE') return;
        known[k] = JSON.stringify(p.new.value); if (dirty[k]) return;
        L.write(k, p.new.value); L.emit(k);
      })
      .subscribe();
  }

  /* ---------- guest accounts (replace the demo sign-in in auth.js) ---------- */
  var SID = 'andover.pref.guest';
  var toGuest = function (p) { return { id: p.id, name: p.full_name || p.name || '', email: p.email || '', phone: p.phone || '' }; };
  function afterAuthChange() {
    return loadProfile().then(function () {
      if (L.read('cloud.uid', null) !== (uid || 'none')) { resetPrivate(); L.write('cloud.uid', uid || 'none'); }
      return pullAll().then(function () { try { profile && profile.role === 'guest' ? localStorage.setItem(SID, profile.id) : localStorage.removeItem(SID); } catch (e) {} });
    });
  }
  function patchAuth() {
    var A = window.Auth; if (!A) return;
    A.signUp = function (d) {
      var email = String(d.email || '').trim().toLowerCase();
      if (!String(d.name || '').trim() || !email || !String(d.phone || '').trim()) return Promise.reject('Please fill in your name, email and phone number.');
      if (String(d.password || '').length < 8) return Promise.reject('Password must be at least 8 characters.');
      return ready.then(function () { return sb.auth.signUp({ email: email, password: d.password, options: { data: { full_name: d.name.trim(), phone: d.phone.trim() } } }); }).then(function (r) {
        if (r.error) throw (/registered|exists/i.test(r.error.message) ? 'An account with this email already exists. Please sign in.' : r.error.message);
        if (!r.data.session) throw 'Almost done. We sent a link to ' + email + '. Open it to confirm your email address, then sign in.';
        return afterAuthChange().then(function () { return A.current() || toGuest({ id: r.data.user.id, name: d.name, email: email, phone: d.phone }); });
      });
    };
    A.signIn = function (email, pw) {
      return ready.then(function () { return sb.auth.signInWithPassword({ email: String(email).trim().toLowerCase(), password: pw }); }).then(function (r) {
        if (r.error) throw 'Incorrect email or password.';
        return afterAuthChange().then(function () { return A.current() || toGuest({ id: r.data.user.id, name: (r.data.user.user_metadata || {}).full_name, email: r.data.user.email }); });
      });
    };
    A.signOut = function () { try { localStorage.removeItem(SID); } catch (e) {} return sb.auth.signOut().then(function () { return ensureSession(); }).then(afterAuthChange); };
    A.update = function (p) {
      var g = A.current(); if (!g) return null;
      var up = {}; if (p.name != null) up.full_name = p.name; if (p.phone != null) up.phone = p.phone;
      if (Object.keys(up).length) sb.from('profiles').update(up).eq('id', g.id).then(function (r) { if (r.error) warn(r.error.message); });
      var list = L.read('guests', []), me = list.find(function (x) { return x.id === g.id; });
      if (me) { Object.assign(me, p); L.write('guests', list); L.emit('guests'); } return me || g;
    };
    A.changePassword = function (oldPw, newPw) {
      var g = A.current(); if (!g) return Promise.reject('Please sign in again.');
      if (String(newPw).length < 8) return Promise.reject('The new password must be at least 8 characters.');
      return sb.auth.signInWithPassword({ email: g.email, password: oldPw }).then(function (r) {
        if (r.error) throw 'Your current password is not correct.';
        return sb.auth.updateUser({ password: newPw }).then(function (x) { if (x.error) throw x.error.message; return true; });
      });
    };
    A.remove = function () { return sb.rpc('delete_my_account').then(function () { return A.signOut(); }); };
  }

  /* ---------- staff sign-in (used by the dashboard) ---------- */
  var NAMES = { manager: 'Hotel Manager', reception: 'Reception', restaurant: 'Restaurant', spa: 'Spa and Salon', gym: 'Gym reception', events: 'Events team' };
  var Cloud = window.AndoverCloud = {
    enabled: true, ready: ready, push: push,
    status: function () { return status; },
    staff: function () { return isStaff() ? { user: profile.email, role: profile.role, name: profile.full_name || NAMES[profile.role] } : null; },
    staffSignIn: function (email, pw) {
      return ready.then(function () { if (!sb) throw 'Cannot reach the database. Check your internet connection and that cdn.jsdelivr.net is not blocked, then reload the page.'; return sb.auth.signInWithPassword({ email: String(email).trim().toLowerCase(), password: pw }); }).then(function (r) {
        if (r.error) throw 'Incorrect email or password.';
        return afterAuthChange().then(function () {
          var s = Cloud.staff(); if (s) return s;
          return sb.auth.signOut().then(ensureSession).then(afterAuthChange).then(function () { throw 'This account does not have staff access. Ask the manager to grant it.'; });
        });
      });
    },
    signOut: function () { return sb.auth.signOut().then(ensureSession).then(afterAuthChange); }
  };

  /* ---------- keep the demo payment screen from taking a "payment" that nobody receives ---------- */
  function patchPay() {
    var P = window.Pay; if (!P || P._cloudPatched) return; P._cloudPatched = true;
    var orig = P.start;
    P.start = function (o) {
      if (P.cfg().gateway === 'demo') return Promise.resolve({ ok: false, status: 'error', message: 'Online payment is not switched on yet. Please send your request and the team will confirm payment with you.' });
      return orig.apply(P, arguments);
    };
  }

  /* ---------- start ---------- */
  function boot() {
    return loadLib().then(function () {
      sb = window.supabase.createClient(CFG.url, CFG.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
      return ensureSession();
    }).then(function () { return loadProfile(); }).then(function () {
      if (L.read('cloud.uid', null) !== (uid || 'none')) { resetPrivate(); L.write('cloud.uid', uid || 'none'); }
      patchAuth(); patchPay();
      return pullAll();
    }).then(function (changed) {
      subscribe(); resolveReady(true);
      Object.keys(dirty).forEach(function (k) { flush(k); });
      /* Pages draw themselves from the local copy at load. If the database held something newer, draw once more. */
      var admin = /\/admin\//.test(location.pathname);
      if (changed && !admin) { var t = +sessionStorage.getItem('andover.cloud.rl') || 0; if (Date.now() - t > 8000) { sessionStorage.setItem('andover.cloud.rl', String(Date.now())); location.reload(); } }
    }).catch(function (e) { status = 'error'; warn('Running on the saved copy only:', e && e.message); resolveReady(false); });
  }
  window.addEventListener('online', function () { Object.keys(dirty).forEach(function (k) { flush(k); }); });
  boot();
})();
