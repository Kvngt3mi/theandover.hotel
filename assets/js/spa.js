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
  /* Count taps on the Book buttons so the spa team can see what guests ask for. */
  root.addEventListener('click', function (e) { var b = e.target.closest('.sbook'); if (!b) return; try { var sec = b.closest('.scat'); S.insert('spaclicks', { service: b.getAttribute('data-svc'), cat: sec ? sec.getAttribute('data-cat') : '' }); var all = S.all('spaclicks'); if (all.length > 2000) S.replace('spaclicks', all.slice(0, 2000)); } catch (x) {} });
  chips.innerHTML = cats.map(function (c, i) { return '<a href="#' + slug(c.title) + '" class="' + (i ? '' : 'on') + '">' + esc(c.title) + '</a>'; }).join('');
  root.innerHTML = cats.map(function (c) {
    var last = '', rows = c.items.map(function (it) {
      var g = it.group && it.group !== last ? '<div class="sgrp">' + esc(it.group) + '</div>' : ''; last = it.group || last;
      var multi = it.opts.length > 1;
      var prices = it.opts.map(function (o) { return '<span class="sp">' + (o.label ? '<i>' + esc(o.label) + '</i>' : '') + '<b>' + S.money(o.price) + '</b></span>'; }).join('');
      return g + '<div class="srow"><div class="sn"><b>' + esc(it.name) + '</b>' + (it.note ? '<small>' + esc(it.note) + '</small>' : '') + '</div><div class="spr' + (multi ? ' multi' : '') + '">' + prices + '</div>' +
        '<a class="sbook" data-svc="' + esc(it.name) + '" target="_blank" rel="noopener" href="' + wa('Hello, I would like to book: ' + it.name + ' (' + c.title + ').') + '" aria-label="Book ' + esc(it.name) + ' on WhatsApp">Book</a></div>';
    }).join('');
    return '<section class="scat glass reveal" id="' + slug(c.title) + '" data-cat="' + esc(c.title) + '"><h2>' + esc(c.title) + '</h2>' + rows + '</section>';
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
