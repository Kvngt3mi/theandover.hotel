/* Gallery: category filter and photo viewer (fades in and out, arrow keys and swipe). */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var grid = $('#g-grid'); if (!grid) return;
  var items = [].slice.call(grid.querySelectorAll('.gitem'));
  var lb = $('#lb'), img = $('#lb-img'), cap = $('#lb-cap'), cur = 0, list = [], last = null;
  document.querySelectorAll('[data-gcat]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-gcat]').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      var c = b.dataset.gcat;
      items.forEach(function (it) { it.hidden = !(c === 'all' || it.dataset.cat === c); });
    });
  });
  function visible() { return items.filter(function (it) { return !it.hidden; }); }
  function show(n) {
    cur = (n + list.length) % list.length;
    var im = list[cur].querySelector('img');
    img.classList.add('swap');
    setTimeout(function () { img.src = im.currentSrc || im.src; img.alt = im.alt; cap.textContent = im.alt; img.classList.remove('swap'); }, 150);
  }
  function open(it) {
    list = visible(); last = document.activeElement;
    var im = it.querySelector('img'); cur = list.indexOf(it);
    img.src = im.currentSrc || im.src; img.alt = im.alt; cap.textContent = im.alt;
    lb.classList.add('open'); document.documentElement.classList.add('lock'); $('#lb-x').focus();
  }
  function close() { lb.classList.remove('open'); document.documentElement.classList.remove('lock'); if (last) last.focus(); }
  grid.addEventListener('click', function (e) { var b = e.target.closest('.gbtn'); if (b) open(b.closest('.gitem')); });
  $('#lb-x').onclick = close; $('#lb-p').onclick = function () { show(cur - 1); }; $('#lb-nx').onclick = function () { show(cur + 1); };
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') show(cur - 1); else if (e.key === 'ArrowRight') show(cur + 1);
  });
  var sx = null;
  lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); });
})();
