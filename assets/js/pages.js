/* Page behaviour: rooms, packages, gym status, directions, feedback, contact details. */
(function () {
  var S = window.Store, A = window.ANDOVER, esc = window.esc, $ = function (s) { return document.querySelector(s); };
  function roomCard(r, full) {
    var ph = r.image ? '<img class="rimg" src="' + r.image + '" alt="' + esc(r.name) + '" loading="lazy" decoding="async">' : '<div class="ph">' + esc(r.name) + ' photo to come</div>';
    var rate = r.rate ? 'From ' + S.money(r.rate) + ' per night' : 'Rate on request';
    return '<article class="card room-card reveal">' + ph +
      '<div class="eyebrow" style="margin-top:14px">' + esc(r.tag) + '</div><h2 class="h3">' + esc(r.name) + '</h2><p class="lead">' + esc(r.blurb) + '</p>' +
      '<div class="meta"><span>Sleeps ' + r.sleeps + '</span><span>' + esc(r.bed) + '</span><span>' + rate + '</span></div>' +
      (full ? '<div class="details" id="d-' + r.id + '"><ul>' + r.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="actions"><button class="btn ghost sm" data-details="' + r.id + '">View details</button><button class="btn sm" data-reserve data-room="' + r.id + '">Reserve this room</button><button class="btn ghost sm" data-share="' + r.id + '">Share</button></div>' :
        '<div class="actions"><a class="btn ghost sm" href="rooms.html">View details</a></div>') + '</article>';
  }
  function pkgCard(p) {
    return '<article class="card reveal"><div class="eyebrow">' + esc(p.season) + '</div><h2 class="h3">' + esc(p.name) + '</h2><p class="lead">' + esc(p.description) + '</p>' +
      '<ul class="lead" style="padding-left:18px">' + p.items.map(function (i) { return '<li>' + i.qty + ' × ' + esc(i.name) + '</li>'; }).join('') + '</ul>' +
      '<div class="price-line"><span class="rack">' + S.money(p.rack) + '</span><span class="deal">' + S.money(p.price) + '</span><span class="save">You save ' + S.money(p.saving) + '</span></div>' +
      '<p class="note">Arrive any day from ' + p.start + ' to ' + p.end + '.</p><div class="actions"><button class="btn" data-reserve data-package="' + p.id + '">Reserve this package</button></div></article>';
  }
  var live = function () { return S.all('packages').filter(function (p) { return p.status === 'live' && p.end >= S.today(); }); };
  function render() {
    var el;
    if ((el = $('#rooms-list'))) el.innerHTML = S.all('rooms').map(function (r) { return roomCard(r, true); }).join('');
    if ((el = $('#home-rooms'))) el.innerHTML = S.all('rooms').map(function (r) { return roomCard(r, false); }).join('');
    if ((el = $('#pkg-list'))) { var l = live(); el.innerHTML = l.map(pkgCard).join(''); $('#pkg-empty').textContent = l.length ? '' : 'No offers are running right now. Please check back soon.'; }
    if ((el = $('#pkg-feature'))) { var f = live(); el.innerHTML = f.length ? f.slice(0, 2).map(pkgCard).join('') : '<p class="lead">New offers are announced here.</p>'; }
    if ((el = $('#gym-pill'))) { var g = S.gymState(); var jb = $('#gym-join'); if (jb) jb.hidden = !g.open; el.textContent = g.open ? 'Registration open' : 'Membership full'; el.className = 'pill ' + (g.open ? 'ok' : 'no'); $('#gym-note').textContent = g.open ? 'Limited places, confirmed at reception.' : 'Please check back next intake or ask reception to join the waiting list.'; }
    window.reveal();
  }
  render(); S.subscribe(function (k) { if (['rooms', 'packages', 'members', 'settings', '*'].indexOf(k) > -1) render(); });
  document.addEventListener('click', function (e) {
    var d = e.target.closest('[data-details]');
    if (d) { var p = document.getElementById('d-' + d.getAttribute('data-details')); p.classList.toggle('open'); d.textContent = p.classList.contains('open') ? 'Hide details' : 'View details'; }
    var s = e.target.closest('[data-share]');
    if (s) { var u = location.origin + location.pathname + '#' + s.getAttribute('data-share'); (navigator.share ? navigator.share({ title: A.name, url: u }) : navigator.clipboard.writeText(u).then(function () { window.toast('Link copied'); })).catch(function () {}); }
    var dir = e.target.closest('[data-directions]');
    if (dir) {
      var msg = $('#dir-msg'), go = function (o) { window.open('https://www.google.com/maps/dir/?api=1' + (o ? '&origin=' + o : '') + '&destination=' + A.geo.lat + ',' + A.geo.lng + '&travelmode=driving', '_blank'); };
      if (!navigator.geolocation) return go();
      if (msg) msg.textContent = 'Allow location access to see your route…';
      navigator.geolocation.getCurrentPosition(function (p) { if (msg) msg.textContent = ''; go(p.coords.latitude + ',' + p.coords.longitude); }, function () { if (msg) msg.textContent = 'Location was not shared, showing the hotel instead.'; go(); }, { timeout: 8000 });
    }
  });
  /* ---------- guest reviews (home page) ---------- */
  var RV = { google: ['Google', '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.300 3-7.200z"/><path fill="#34A853" d="M12 22c2.700 0 5-.9 6.600-2.400l-3.200-2.500c-.9.600-2 1-3.400 1-2.600 0-4.800-1.700-5.600-4.100H3.100v2.600A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.400 13.900a6 6 0 0 1 0-3.800V7.500H3.100a10 10 0 0 0 0 9z"/><path fill="#EA4335" d="M12 6c1.500 0 2.800.5 3.900 1.500l2.900-2.900A10 10 0 0 0 3.100 7.500l3.300 2.600C7.200 7.700 9.400 6 12 6z"/></svg>'],
    tripadvisor: ['Tripadvisor', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#34E0A1"/><circle cx="8.300" cy="12.400" r="3" fill="#fff"/><circle cx="15.700" cy="12.400" r="3" fill="#fff"/><circle cx="8.300" cy="12.400" r="1.300" fill="#000"/><circle cx="15.700" cy="12.400" r="1.300" fill="#000"/><path d="M5 9.600c2-1.800 4.300-2.600 7-2.600s5 .8 7 2.600" fill="none" stroke="#000" stroke-width="1.400"/></svg>'],
    direct: ['Guest', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.9z" fill="currentColor"/></svg>'] };
  var rvTab = 'all', rvI = 0, rvTimer = null;
  var rvList = function () { return S.reviews().filter(function (r) { return !r.hidden && (rvTab === 'all' || r.source === rvTab); }); };
  var stars = function (n) { var s = ''; for (var i = 1; i <= 5; i++) s += '<span class="' + (i <= n ? 'on' : '') + '">&#9733;</span>'; return '<span class="rv-stars" role="img" aria-label="' + n + ' out of 5">' + s + '</span>'; };
  var badge = function (r) { var m = RV[r.source] || RV.direct; return '<span class="rv-src s-' + esc(r.source) + '">' + m[1] + m[0] + '</span>'; };
  function renderReviews() {
    var tr = $('#rv-track'); if (!tr) return;
    var all = S.reviews().filter(function (r) { return !r.hidden; }), list = rvList();
    var srcs = ['google', 'tripadvisor'].filter(function (k) { return all.some(function (r) { return r.source === k; }); });
    var avg = all.length ? (all.reduce(function (n, r) { return n + (+r.rating || 0); }, 0) / all.length).toFixed(1) : '';
    $('#rv-sum').textContent = all.length ? 'Rated ' + avg + ' out of 5 across ' + all.length + ' guest review' + (all.length === 1 ? '' : 's') + (srcs.length ? ' on ' + srcs.map(function (k) { return RV[k][0]; }).join(' and ') : '') + '.' : 'Reviews from Google and Tripadvisor.';
    $('#rv-tabs').innerHTML = srcs.length > 1 ? ['all'].concat(srcs).map(function (k) { return '<button type="button" role="tab" class="' + (rvTab === k ? 'on' : '') + '" data-rtab="' + k + '">' + (k === 'all' ? 'All' : RV[k][0]) + '</button>'; }).join('') : '';
    $('#reviews-sec').style.display = all.length ? '' : 'none';
    tr.innerHTML = list.map(function (r) {
      var d = r.date ? new Date(r.date + 'T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : '';
      return '<article class="rv-card glass"><span class="rv-q" aria-hidden="true">&ldquo;</span><p class="rv-t">' + esc(r.text) + '</p><div class="rv-f"><div><b>' + esc(r.name) + '</b><span class="note">' + esc(d) + '</span></div>' + stars(+r.rating || 0) + '</div><div class="rv-s">' + badge(r) + (r.url ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">Read on ' + esc((RV[r.source] || RV.direct)[0]) + ' &rarr;</a>' : '') + '</div></article>';
    }).join('');
    $('#rv-dots').innerHTML = list.length > 1 ? list.map(function (r, i) { return '<button type="button" data-rdot="' + i + '" aria-label="Review ' + (i + 1) + '"></button>'; }).join('') : '';
    document.querySelectorAll('.rv-nav').forEach(function (b) { b.style.visibility = list.length > 1 ? '' : 'hidden'; });
    rvI = Math.min(rvI, Math.max(0, list.length - 1)); rvGo(rvI, true);
  }
  function rvGo(i, instant) {
    var tr = $('#rv-track'); if (!tr || !tr.children.length) return;
    rvI = (i + tr.children.length) % tr.children.length;
    tr.scrollTo({ left: tr.children[rvI].offsetLeft - tr.offsetLeft, behavior: instant ? 'auto' : 'smooth' });
    document.querySelectorAll('#rv-dots button').forEach(function (b, k) { b.classList.toggle('on', k === rvI); });
  }
  function rvAuto() { clearInterval(rvTimer); if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return; rvTimer = setInterval(function () { var tr = $('#rv-track'); if (tr && tr.children.length > 1 && !tr.matches(':hover,:focus-within')) rvGo(rvI + 1); }, 8000); }
  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-rtab]'))) { rvTab = t.getAttribute('data-rtab'); rvI = 0; return renderReviews(); }
    if ((t = e.target.closest('[data-rdot]'))) { rvGo(+t.getAttribute('data-rdot')); return rvAuto(); }
    if (e.target.closest('#rv-prev')) { rvGo(rvI - 1); return rvAuto(); }
    if (e.target.closest('#rv-next')) { rvGo(rvI + 1); return rvAuto(); }
  });
  (function () { var tr = $('#rv-track'); if (!tr) return; var st; tr.addEventListener('scroll', function () { clearTimeout(st); st = setTimeout(function () { var w = tr.clientWidth || 1, k = Math.round(tr.scrollLeft / (tr.children[0] ? tr.children[0].offsetWidth + 16 : w)); if (k !== rvI && k >= 0 && k < tr.children.length) { rvI = k; document.querySelectorAll('#rv-dots button').forEach(function (b, j) { b.classList.toggle('on', j === rvI); }); } }, 80); }); })();
  renderReviews(); rvAuto();
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-atab]'); if (!t) return;
    var k = t.getAttribute('data-atab');
    document.querySelectorAll('[data-atab]').forEach(function (x) { x.classList.toggle('on', x === t); });
    document.querySelectorAll('#am-grid .am').forEach(function (c) { c.hidden = k !== 'all' && c.getAttribute('data-cat') !== k; });
  });
  /* Home: feature tabs (restaurant, spa, gym, pool) */
  (function () {
    var tabs = document.querySelectorAll('[data-etab]'); if (!tabs.length) return;
    var st = S.settings(), A2 = window.ANDOVER && window.ANDOVER.whatsapp || {};
    var sp = $('#wa-home-spa'); if (sp) sp.href = sp.href.replace(/wa\.me\/\d+/, 'wa.me/' + (st.spaWhatsapp || A2.spa || '2348162625360'));
    var gy = $('#wa-home-gym'); if (gy) gy.href = gy.href.replace(/wa\.me\/\d+/, 'wa.me/' + (st.gymWhatsapp || A2.reception || '2347039037507'));
    var show = function (k) {
      tabs.forEach(function (t) { var on = t.getAttribute('data-etab') === k; t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
      document.querySelectorAll('[data-epanel]').forEach(function (p) { var on = p.getAttribute('data-epanel') === k; p.hidden = !on; p.classList.remove('show'); if (on) { void p.offsetWidth; p.classList.add('show'); } });
    };
    document.addEventListener('click', function (e) { var t = e.target.closest('[data-etab]'); if (t) show(t.getAttribute('data-etab')); });
    document.addEventListener('keydown', function (e) {
      var t = e.target.closest && e.target.closest('[data-etab]'); if (!t || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      var list = Array.prototype.slice.call(tabs), i = list.indexOf(t) + (e.key === 'ArrowRight' ? 1 : -1); i = (i + list.length) % list.length; list[i].focus(); show(list[i].getAttribute('data-etab'));
    });
  })();
  var ntab = 'near';
  function renderNearby() {
    var el = $('#nearby-list'); if (!el) return;
    var pin = '<svg class="nic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.500 11-6.500 11z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="10" r="2.4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
    var plane = '<svg class="nic" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 13.5l8-2.5-4-6.500 1.800-.8 7 5.500 5-1.800c1.200-.4 2.200.6 1.800 1.800-.3.900-1 1.300-1.800 1.600l-5 1.800-1.700 7-1.800-.8 1-7.500-6.500 2.200z" fill="currentColor" stroke="none"/></svg>';
    el.innerHTML = ntab === 'near'
      ? S.content('nearby').map(function (n) { return '<div class="nrow">' + pin + '<b>' + esc(n.name) + '</b><span>' + n.km + ' km</span></div>'; }).join('')
      : S.content('airports').map(function (n) { return '<div class="nrow">' + plane + '<b>' + esc(n.name) + '</b><span>' + n.km + ' km</span></div><div class="nsub"><span>Airport shuttle</span><b class="yes">&#10003; ' + esc(n.shuttle) + '</b></div>'; }).join('');
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-ntab]'); if (!t) return;
    ntab = t.getAttribute('data-ntab');
    document.querySelectorAll('[data-ntab]').forEach(function (x) { x.classList.toggle('on', x === t); });
    renderNearby();
  });
  renderNearby();
  var set = function (id, h) { var e = document.getElementById(id); if (e) e.innerHTML = h; };
  set('c-addr', esc(A.address)); set('c-phones', A.phones.map(function (p) { return '<a href="tel:' + p.replace(/\s/g, '') + '">' + p + '</a>'; }).join(' &middot; ')); set('c-mail', '<a href="mailto:' + A.email + '">' + A.email + '</a>'); set('award', esc(A.award));
  ['#wa-spa2'].forEach(function (id) { var x = $(id); if (x) x.href = 'https://wa.me/' + A.whatsapp.spa + '?text=' + encodeURIComponent('Hello, I would like to book an appointment at the spa and salon.'); });
  var ig = $('#spa-ig'); if (ig) ig.href = 'https://www.instagram.com/theandover.spa.saloon/';
  var w = $('#wa-spa'); if (w) w.href = 'https://wa.me/' + A.whatsapp.spa + '?text=' + encodeURIComponent('Hello, I would like to enquire about the spa and salon.');
  ['#wa-gym2', '#wa-events', '#wa-contact'].forEach(function (id) { var x = $(id); if (x) x.href = 'https://wa.me/' + A.whatsapp.reception + '?text=' + encodeURIComponent(id === '#wa-events' ? 'Hello, I would like to enquire about an event at The Andover Hotel.' : id === '#wa-gym2' ? 'Hello, I would like to enquire about gym membership.' : 'Hello, I would like to get in touch with The Andover Hotel.'); });
  var gm = $('#c-gmaps'); if (gm) gm.href = 'https://maps.app.goo.gl/vBw5AFuCrr1Wdbfv7';
  w = $('#wa-gym'); if (w) w.href = 'https://wa.me/' + A.whatsapp.reception + '?text=' + encodeURIComponent('Hello, I would like to enquire about gym membership.');
  var map = $('#map'); if (map) { var g = A.geo, d = .006; map.src = 'https://www.openstreetmap.org/export/embed.html?bbox=' + [g.lng - d, g.lat - d, g.lng + d, g.lat + d].join('%2C') + '&layer=mapnik&marker=' + g.lat + '%2C' + g.lng; }
  var fb = $('#fb'); if (fb) {
    var rating = 0, st = $('#stars'); st.innerHTML = [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" class="star" data-n="' + n + '" aria-label="' + n + ' stars">☆</button>'; }).join('');
    st.onclick = function (e) { var b = e.target.closest('.star'); if (!b) return; rating = +b.dataset.n; st.querySelectorAll('.star').forEach(function (x) { x.textContent = +x.dataset.n <= rating ? '★' : '☆'; }); };
    fb.onsubmit = function (e) { e.preventDefault(); if (!rating) return window.toast('Please choose a rating'); S.insert('feedback', { rating: rating, text: fb.text.value, name: fb.name.value || 'Anonymous' }); fb.reset(); rating = 0; st.querySelectorAll('.star').forEach(function (x) { x.textContent = '☆'; }); window.toast('Thank you for your feedback'); };
  }
  (function () { var st = S.settings(), gn = $('#gym-notice'), en = $('#ev-notice'); if (gn && st.gymNotice) { gn.textContent = st.gymNotice; gn.hidden = false; } if (en && st.eventsNotice) { en.textContent = st.eventsNotice; en.hidden = false; }
    ['#wa-gym', '#wa-gym2'].forEach(function (id) { var x = $(id); if (x && st.gymWhatsapp) x.href = x.href.replace(/wa\.me\/\d+/, 'wa.me/' + st.gymWhatsapp); });
    var xe = $('#wa-events'); if (xe && st.eventsWhatsapp) xe.href = xe.href.replace(/wa\.me\/\d+/, 'wa.me/' + st.eventsWhatsapp); })();
})();

/* Content lists edited in the dashboard: amenities, event halls, gym equipment, hotel information. */
(function () {
  var S = window.Store, esc = window.esc, $ = function (s) { return document.querySelector(s); }, el;
  function draw() {
    if ((el = $('#am-grid'))) el.innerHTML = S.content('amenities').map(function (a) {
      var inner = '<span class="tag' + (a.tagOk ? ' ok' : '') + '">' + esc(a.tag || '') + '</span><h2 class="h3">' + esc(a.name) + '</h2><p class="lead">' + esc(a.text || '') + '</p>';
      return a.link ? '<a class="card am" data-cat="' + esc(a.cat) + '" href="' + esc(a.link) + '" style="text-decoration:none">' + inner + '</a>' : '<div class="card am" data-cat="' + esc(a.cat) + '">' + inner + '</div>';
    }).join('');
    if ((el = $('#ev-halls'))) el.innerHTML = S.content('halls').map(function (h) {
      return '<div class="card">' + (h.image ? '<img class="rimg" src="' + h.image + '" alt="' + esc(h.name) + '" loading="lazy" decoding="async">' : '<div class="ph">' + esc(h.name) + ' photo to come</div>') + '<h2 class="h3" style="margin-top:14px">' + esc(h.name) + '</h2><p class="lead">' + esc(h.text || '') + '</p>' +
        '<p class="note">' + (h.capacity ? 'Capacity: ' + esc(h.capacity) : 'Capacity to be confirmed.') + (h.equipment ? ' Equipment: ' + esc(h.equipment) + '.' : '') + '</p></div>';
    }).join('');
    if ((el = $('#hs-room'))) { var cur = el.value; el.innerHTML = '<option value="">Any category</option>' + S.all('rooms').map(function (r) { return '<option value="' + r.id + '">' + esc(r.name) + '</option>'; }).join(''); el.value = cur; }
    if ((el = $('#hs-form')) && !el._wired) {
      el._wired = true; var td = S.today(); $('#hs-in').min = td; $('#hs-out').min = td;
      $('#hs-in').addEventListener('change', function () { if (this.value) { $('#hs-out').min = this.value; if ($('#hs-out').value && $('#hs-out').value < this.value) $('#hs-out').value = ''; } });
      el.addEventListener('submit', function (e) { e.preventDefault(); window.openReservation && window.openReservation({ room: $('#hs-room').value || undefined, arrive: $('#hs-in').value, depart: $('#hs-out').value, adults: $('#hs-g').value }); });
    }
    if ((el = $('#wa-cars'))) el.href = 'https://wa.me/' + (window.ANDOVER.whatsapp || {}).reception + '?text=' + encodeURIComponent('Hello, I would like to enquire about car hire.');
    if ((el = $('#cars-list'))) {
      var wn = (window.ANDOVER.whatsapp || {}).reception, cars = S.content('cars').filter(function (c) { return !c.hidden; });
      el.innerHTML = cars.length ? cars.map(function (c) {
        var ph = c.image ? '<img class="rimg" src="' + c.image + '" alt="' + esc(c.name) + '" loading="lazy" decoding="async">' : '<div class="ph">' + esc(c.name) + ' photo to come</div>';
        var meta = [c.seats ? c.seats + ' seats' : '', c.bags ? c.bags + ' bags' : '', c.gearbox || '', c.ac ? 'Air conditioning' : ''].filter(Boolean).map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('');
        var msg = 'Hello, I would like to enquire about car hire: ' + c.name + '.';
        return '<article class="card room-card reveal">' + ph + '<div class="eyebrow" style="margin-top:14px">' + esc(c.type || 'Car') + ' &middot; <span class="' + (c.available === false ? 'carno' : 'carok') + '">' + (c.available === false ? 'Currently unavailable' : 'Available') + '</span></div><h2 class="h3">' + esc(c.name) + '</h2><p class="lead">' + esc(c.text || '') + '</p>' +
          '<div class="meta">' + meta + (c.rate ? '<span>' + esc(c.rate) + '</span>' : '') + '</div>' +
          ((c.features || []).length ? '<ul class="carfeat">' + c.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '') +
          '<div class="actions"><a class="btn sm wa" target="_blank" rel="noopener" href="https://wa.me/' + wn + '?text=' + encodeURIComponent(msg) + '">Enquire on WhatsApp</a><a class="btn ghost sm" href="tel:' + window.ANDOVER.phones[0].replace(/\s/g, '') + '">Call reception</a></div></article>';
      }).join('') : '<div class="card"><p class="lead">Our car list is being updated. Please contact reception to ask about car hire.</p></div>';
    }
    if ((el = $('#gym-eq'))) el.innerHTML = S.content('gymEquipment').map(function (g) { return '<div class="card"><h2 class="h3">' + esc(g.name) + '</h2><p class="lead">' + esc(g.text || '') + '</p></div>'; }).join('');
    if ((el = $('#c-facts'))) el.innerHTML = S.content('info').map(function (f) { return '<div class="crow"><span class="note">' + esc(f.label) + '</span><span>' + esc(f.text) + '</span></div>'; }).join('');
  }
  draw();
  if (S.subscribe) S.subscribe(function (k) { if (k === '*' || String(k).indexOf('content.') === 0 || k === 'rooms') draw(); });
})();
