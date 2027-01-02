/* Spa and salon page: category chips, price rows, per-service WhatsApp booking link. */
(function () {
  var A = window.ANDOVER, S = window.Store, esc = window.esc, set = S.settings(), cats = S.spaCats().filter(function (c) { return !c.hidden; }).map(function (c) { return Object.assign({}, c, { items: c.items.filter(function (i) { return !i.hidden; }) }); }).filter(function (c) { return c.items.length; }), root = document.getElementById('spa-menu'), chips = document.getElementById('spa-chips');
  if (!root) return;
  var slug = function (t) { return 'c-' + t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
  var num = set.spaWhatsapp || A.whatsapp.spa, wa = function (txt) { return 'https://wa.me/' + num + '?text=' + encodeURIComponent(txt); };
  /* Page text, notice and contact links come from the dashboard settings. */
  var txt = function (id, v) { var el = document.getElementById(id); if (el && v) el.textContent = v; };
  txt('sp-eyebrow', set.spaEyebrow); txt('sp-title', set.spaTitle); txt('sp-lead', set.spaLead); txt('sp-note', set.spaNote);
  var cl = document.getElementById('sp-closed'); if (cl && set.spaClosedMsg) { cl.textContent = set.spaClosedMsg; cl.hidden = false; }
  ['wa-spa', 'wa-spa2'].forEach(function (id) { var x = document.getElementById(id); if (x) x.href = wa('Hello, I would like to book an appointment at the spa and salon.'); });
  var ig = document.getElementById('spa-ig'); if (ig && set.spaInstagram) ig.href = 'https://www.instagram.com/' + set.spaInstagram.replace(/^@/, '') + '/';
  /* Photo collage: up to 12 square photos of different sizes. With no photos yet, soft placeholders show the layout. */
  var col = document.getElementById('spa-collage');
  if (col) {
    var ph = (set.spaGallery || []).filter(Boolean).slice(0, 12), n = ph.length || 12;
    col.innerHTML = Array.apply(null, Array(n)).map(function (_, i) { return ph.length ? '<figure class="t t' + (i + 1) + '"><img src="' + ph[i] + '" alt="The Andover Spa and Salon" loading="lazy"></figure>' : '<figure class="t t' + (i + 1) + ' empty" aria-hidden="true"></figure>'; }).join('');
  }
  /* Booking list (cart): guests add several services, then send one WhatsApp message to the spa team. */
  var KEY = 'andover.spacart', lines = [], who = '', when = '';
  try { lines = JSON.parse(sessionStorage.getItem(KEY) || '[]') || []; } catch (x) { lines = []; }
  var save = function () { try { sessionStorage.setItem(KEY, JSON.stringify(lines)); } catch (x) {} };
  var total = function () { return lines.reduce(function (s, l) { return s + l.price * l.qty; }, 0); };
  var count = function () { return lines.reduce(function (s, l) { return s + l.qty; }, 0); };
  var fab = document.getElementById('spacartbtn'), panel = document.getElementById('spa-cart');
  var message = function () {
    var m = 'Hello, I would like to book the following at the spa and salon:\n' + lines.map(function (l, i) { return (i + 1) + '. ' + l.name + (l.label ? ' (' + l.label + ')' : '') + ' x' + l.qty + ' - ' + S.money(l.price * l.qty); }).join('\n') + '\nEstimated total: ' + S.money(total());
    if (when.trim()) m += '\nPreferred date and time: ' + when.trim();
    if (who.trim()) m += '\nName: ' + who.trim();
    return m;
  };
  var paintFab = function () { var n = count(), b = document.getElementById('spacartn'); if (!fab) return; b.textContent = n; b.hidden = !n; fab.classList.toggle('show', n > 0); fab.setAttribute('aria-label', n ? 'Open your booking list, ' + n + (n === 1 ? ' service' : ' services') : 'Open your booking list'); };
  var open = function (on) { panel.classList.toggle('open', on); document.documentElement.classList.toggle('lock', on); };
  var paintPanel = function () {
    paintFab();
    if (!lines.length) { panel.innerHTML = '<div class="cart-box" role="dialog" aria-modal="true" aria-label="Your booking list"><button class="btn ghost sm" data-closecart>Close</button><h2 class="serif" style="margin:10px 0 6px">Your booking list</h2><p class="lead">No services added yet. Tap Add on any service to build your list.</p></div>'; return; }
    panel.innerHTML = '<div class="cart-box" role="dialog" aria-modal="true" aria-label="Your booking list"><button class="btn ghost sm" data-closecart>Close</button><h2 class="serif" style="margin:10px 0 6px">Your booking list</h2>' +
      '<div class="sc-lines">' + lines.map(function (l, i) { return '<div class="sc-line"><div class="sc-n"><b>' + esc(l.name) + '</b><small>' + esc(l.cat) + (l.label ? ' &middot; ' + esc(l.label) : '') + '</small></div><div class="sc-q"><button type="button" data-dec="' + i + '" aria-label="Fewer ' + esc(l.name) + '">&minus;</button><span>' + l.qty + '</span><button type="button" data-inc="' + i + '" aria-label="More ' + esc(l.name) + '">+</button></div><b class="sc-p">' + S.money(l.price * l.qty) + '</b><button type="button" class="sc-x" data-rm="' + i + '" aria-label="Remove ' + esc(l.name) + '">&times;</button></div>'; }).join('') + '</div>' +
      '<div class="sc-tot"><span>Estimated total</span><b>' + S.money(total()) + '</b></div>' +
      '<label class="sc-f">Your name (optional)<input id="sc-who" type="text" autocomplete="name" value="' + esc(who) + '"></label>' +
      '<label class="sc-f">Preferred date and time (optional)<input id="sc-when" type="text" placeholder="e.g. Saturday, 2 pm" value="' + esc(when) + '"></label>' +
      '<p class="note">Appointments are confirmed by the spa team on WhatsApp. No online payment.</p>' +
      '<div class="actions"><a class="btn wa" id="sc-send" target="_blank" rel="noopener" href="' + wa(message()) + '">Send on WhatsApp</a><button type="button" class="btn ghost" data-clear>Clear list</button></div></div>';
  };
  var change = function () { lines = lines.filter(function (l) { return l.qty > 0; }); save(); paintPanel(); };
  root.addEventListener('click', function (e) {
    var b = e.target.closest('.sadd'); if (!b) return;
    var row = b.closest('.srow'), sec = b.closest('.scat'), sel = row.querySelector('.ssel'), cat = cats[+sec.getAttribute('data-ci')], it = cat.items[+row.getAttribute('data-ii')], o = it.opts[sel ? +sel.value : 0] || it.opts[0];
    var f = lines.filter(function (l) { return l.name === it.name && l.label === (o.label || '') && l.cat === cat.title; })[0];
    if (f) f.qty += 1; else lines.push({ name: it.name, cat: cat.title, label: o.label || '', price: o.price, qty: 1 });
    save(); paintPanel(); window.toast && window.toast(it.name + ' added to your booking list');
    try { S.insert('spaclicks', { service: it.name, cat: cat.title }); var all = S.all('spaclicks'); if (all.length > 2000) S.replace('spaclicks', all.slice(0, 2000)); } catch (x) {}
  });
  if (fab) {
    fab.addEventListener('click', function () { paintPanel(); open(true); });
    panel.addEventListener('click', function (e) {
      if (e.target === panel || e.target.closest('[data-closecart]')) return open(false);
      var t;
      if ((t = e.target.closest('[data-inc]'))) { lines[+t.dataset.inc].qty += 1; return change(); }
      if ((t = e.target.closest('[data-dec]'))) { lines[+t.dataset.dec].qty -= 1; return change(); }
      if ((t = e.target.closest('[data-rm]'))) { lines[+t.dataset.rm].qty = 0; return change(); }
      if (e.target.closest('[data-clear]')) { lines = []; change(); }
    });
    panel.addEventListener('input', function (e) {
      if (e.target.id === 'sc-who') who = e.target.value; else if (e.target.id === 'sc-when') when = e.target.value; else return;
      var a = document.getElementById('sc-send'); if (a) a.href = wa(message());
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) open(false); });
    paintFab();
  }
  chips.innerHTML = cats.map(function (c, i) { return '<a href="#' + slug(c.title) + '" class="' + (i ? '' : 'on') + '">' + esc(c.title) + '</a>'; }).join('');
  root.innerHTML = cats.map(function (c, ci) {
    var last = '', rows = c.items.map(function (it, ii) {
      var g = it.group && it.group !== last ? '<div class="sgrp">' + esc(it.group) + '</div>' : ''; last = it.group || last;
      var multi = it.opts.length > 1;
      var prices = it.opts.map(function (o) { return '<span class="sp">' + (o.label ? '<i>' + esc(o.label) + '</i>' : '') + '<b>' + S.money(o.price) + '</b></span>'; }).join('');
      var pick = multi ? '<select class="ssel" aria-label="Choose an option for ' + esc(it.name) + '">' + it.opts.map(function (o, k) { return '<option value="' + k + '">' + esc(o.label || 'Single') + '</option>'; }).join('') + '</select>' : '';
      return g + '<div class="srow" data-ii="' + ii + '"><div class="sn"><b>' + esc(it.name) + '</b>' + (it.note ? '<small>' + esc(it.note) + '</small>' : '') + '</div><div class="spr' + (multi ? ' multi' : '') + '">' + prices + '</div>' +
        '<div class="sact">' + pick + '<button type="button" class="sbook sadd" aria-label="Add ' + esc(it.name) + ' to your booking list">Add</button></div></div>';
    }).join('');
    return '<section class="scat glass reveal" id="' + slug(c.title) + '" data-cat="' + esc(c.title) + '" data-ci="' + ci + '"><h2>' + esc(c.title) + '</h2>' + rows + '</section>';
  }).join('');
  var secs = [].slice.call(root.querySelectorAll('.scat')), links = [].slice.call(chips.querySelectorAll('a'));
  if ('IntersectionObserver' in window) secs.forEach(function (sec) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (l) { var on = l.getAttribute('href') === '#' + sec.id; l.classList.toggle('on', on); if (on) chips.scrollTo({ left: Math.max(0, l.offsetLeft - 16), behavior: 'smooth' }); });
      });
    }, { rootMargin: '-35% 0px -60% 0px' }).observe(sec);
  });
  window.reveal && window.reveal();
})();
