/* Demo data layer.
   Everything the site stores lives in the browser's localStorage under the "andover.v1." prefix.
   In production this file is replaced by calls to a real backend API (same function names),
   so the pages and dashboard do not need to change. */
(function () {
  var NS = 'andover.v1.', subs = new Set();
  /* When assets/js/cloud-config.js has enabled:true, assets/js/cloud.js keeps this browser copy in step with the Supabase database.
     Everything below still reads and writes the local copy, so the pages and dashboards work the same either way. */
  var CLOUD = !!(window.ANDOVER_CLOUD && window.ANDOVER_CLOUD.enabled);
  function rd(k, d) { try { var v = localStorage.getItem(NS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function wr(k, v) { if (!put(k, v)) { alert('Browser storage is full (photos are large). Remove a member photo or reset demo data.'); return; } if (CLOUD && window.AndoverCloud) window.AndoverCloud.push(k, v); }
  function emit(k) { subs.forEach(function (f) { try { f(k); } catch (e) { console.error(e); } }); }
  window.addEventListener('storage', function (e) { if (e.key && e.key.indexOf(NS) === 0) emit(e.key.slice(NS.length)); });

  var defaults = { logoSeason: 'auto', payGateway: 'demo', depositPercent: 30, gymFee: 100000, payRule: 'optional', gymNotice: '', gymWhatsapp: '2347039037507', eventsNotice: '', eventsWhatsapp: '2347039037507', gymRegistration: 'open', gymCapacity: 20, reminderMinutes: 30, escalateMinutes: 60, showItemPrices: false, vatPercent: 0,
    /* Restaurant page content and ordering switches (all editable in the dashboard) */
    restEyebrow: 'Open 24 hours', restTitle: 'Dining and drinks',
    restLead: 'One menu for the restaurant, the pool bar and the main bar. Scan the code on your table or in your room, choose, and a waiter will call to confirm. Payment is collected at service.',
    restNote: 'Meals take up to about 40 minutes. Drinks are served immediately. Smoothies take up to 5 minutes.',
    restHeroImage: '', showItemPhotos: true, orderingOpen: true, orderingClosedMsg: 'Online ordering is paused for a short while. Please speak to your waiter.', showItemPhotos: true,
    /* Spa and salon page content (editable in the dashboard) */
    spaEyebrow: 'Restore', spaTitle: 'Spa and salon',
    spaLead: 'Massage, facials, nails, hair and exclusive packages in a quiet, private setting. To book an appointment, message our team on WhatsApp.',
    spaNote: 'Prices are in naira. Appointments are confirmed by the spa team on WhatsApp. No online payment.',
    spaGallery: [], spaClosedMsg: '', spaWhatsapp: '2348162625360', spaInstagram: 'theandover.spa.saloon' };

  var Store = {
    subscribe: function (f) { subs.add(f); return function () { subs.delete(f); }; },
    all: function (c) { return rd(c, []); },
    get: function (c, id) { return Store.all(c).find(function (x) { return x.id === id; }) || null; },
    uid: function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
    insert: function (c, row) { var a = Store.all(c); row.id = row.id || Store.uid(); row.createdAt = row.createdAt || new Date().toISOString(); a.unshift(row); wr(c, a); emit(c); return row; },
    patch: function (c, id, p) {
      var a = Store.all(c), r = a.find(function (x) { return x.id === id; }); if (!r) return null;
      Object.assign(r, typeof p === 'function' ? p(r) : p); wr(c, a); emit(c); return r;
    },
    remove: function (c, id) { wr(c, Store.all(c).filter(function (x) { return x.id !== id; })); emit(c); },
    replace: function (c, arr) { wr(c, arr); emit(c); },
    nextRef: function (prefix) {
      if (CLOUD) return 'AND-' + prefix + '-' + Math.floor((Date.now() - 1767225600000) / 1000).toString(36).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase(); var n = rd('seq.' + prefix, 0) + 1; wr('seq.' + prefix, n); return 'AND-' + prefix + '-' + String(n).padStart(4, '0'); },
    settings: function () { return Object.assign({}, defaults, rd('settings', {})); },
    saveSettings: function (s) { wr('settings', Object.assign(Store.settings(), s)); emit('settings'); },
    log: function (who, text) { Store.insert('log', { who: who || 'system', text: text }); },
    gymState: function () {
      var s = Store.settings(), active = Store.all('members').filter(function (m) { return Store.memberStatus(m) === 'Active'; }).length;
      var full = active >= s.gymCapacity, open = s.gymRegistration === 'open' && !full;
      return { open: open, full: full, active: active, capacity: s.gymCapacity, left: Math.max(0, s.gymCapacity - active) };
    },
    memberStatus: function (m) { return m.end >= new Date().toISOString().slice(0, 10) ? 'Active' : 'Expired'; },
    money: function (n) { return window.ANDOVER.currency + Number(n || 0).toLocaleString('en-NG'); },
    today: function () { return new Date().toISOString().slice(0, 10); },
    /* Editable page content (amenities, event halls, gym equipment, hotel information, nearby places). Defaults live in config.js. */
    content: function (k) { var v = rd('content.' + k, null); if (v) return v; return JSON.parse(JSON.stringify((window.ANDOVER.content || {})[k] || [])); },
    saveContent: function (k, v) { wr('content.' + k, v); emit('content.' + k); },
    seeded: function () { return CLOUD || !!rd('seeded', false); },
    markSeeded: function () { wr('seeded', true); },
    /* Spa price list: seeded from assets/js/spa-data.js the first time, then edited in the dashboard. */
    spaCats: function () {
      var a = rd('spacats', null); if (a && a.length) return a;
      a = JSON.parse(JSON.stringify(window.SPA || []));
      a.forEach(function (c, i) { c.id = 'c' + i; c.items.forEach(function (it, j) { it.id = 's' + i + 'x' + j; }); });
      wr('spacats', a); return a;
    },
    /* Guest reviews shown on the home page. Each one records where it came from (Google, Tripadvisor or Direct).
       The three starter entries are placeholders: replace them in the dashboard with real reviews. */
    reviews: function () {
      var a = rd('reviews', null); if (a) return a;
      var d = new Date().toISOString().slice(0, 10), t = 'Sample review. Replace this with a real guest review in the dashboard (Manage, Guest reviews).';
      a = [{ id: 'r1', source: 'google', name: 'Guest name', rating: 5, text: t, date: d, url: '', sample: true },
           { id: 'r2', source: 'tripadvisor', name: 'Guest name', rating: 5, text: t, date: d, url: '', sample: true },
           { id: 'r3', source: 'google', name: 'Guest name', rating: 4, text: t, date: d, url: '', sample: true }];
      wr('reviews', a); return a;
    },
    reset: function () {
      if (CLOUD) { if (window.toast) window.toast('Reset is switched off while the site is connected to the live database.'); return; }
      Object.keys(localStorage).filter(function (k) { return k.indexOf(NS) === 0; }).forEach(function (k) { localStorage.removeItem(k); });
      if (window.AndoverSeed) window.AndoverSeed(); emit('*');
    }
  };

  /* Guest chat: one thread per guest device (id = chat id). msgs: { id, from: guest|staff|system, by, text, at } */
  Store.chatEnsure = function (id, meta) {
    meta = meta || {}; var t = Store.get('chats', id);
    if (!t) return Store.insert('chats', { id: id, name: meta.name || 'Guest', loc: meta.loc || '', topic: meta.topic || 'restaurant', msgs: [], unreadStaff: 0, unreadGuest: 0, updatedAt: new Date().toISOString() });
    return t;
  };
  Store.chatPost = function (id, from, text, by, meta) {
    meta = meta || {}; Store.chatEnsure(id, meta);
    return Store.patch('chats', id, function (t) {
      var m = { id: Store.uid(), from: from, by: by || '', text: text, at: new Date().toISOString() }, p = { msgs: t.msgs.concat([m]), updatedAt: m.at };
      if (meta.name && (!t.name || t.name === 'Guest')) p.name = meta.name; if (meta.loc) p.loc = meta.loc; if (meta.topic && from === 'guest' && !t.msgs.some(function (x) { return x.from === 'guest'; })) p.topic = meta.topic;
      if (!meta.silent) { if (from === 'guest') p.unreadStaff = (t.unreadStaff || 0) + 1; else p.unreadGuest = (t.unreadGuest || 0) + 1; }
      return p;
    });
  };
  Store.chatRead = function (id, side) { var t = Store.get('chats', id), k = side === 'staff' ? 'unreadStaff' : 'unreadGuest'; if (t && t[k]) { var p = {}; p[k] = 0; Store.patch('chats', id, p); } };
  /* Used by cloud.js only: read and write the local copy without sending the change back to the database. */
  Store._local = { read: rd, write: put, emit: emit, ns: NS, defaults: defaults };
  window.Store = Store;
})();
