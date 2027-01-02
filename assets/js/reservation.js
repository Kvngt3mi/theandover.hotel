/* Reservation pop-up (rooms, packages, events). Rooms and packages can be paid online (deposit or in full) through assets/js/pay.js; events stay as an enquiry. */
(function () {
  var S = window.Store, esc = window.esc;
  var m = document.createElement('div'); m.className = 'modal'; m.id = 'rsv'; m.innerHTML = '<div class="box" role="dialog" aria-modal="true" aria-labelledby="rt"><button class="x" aria-label="Close">×</button><div id="rbody"></div></div>';
  document.body.appendChild(m);
  var body = m.querySelector('#rbody');
  var close = function () { m.classList.remove('open'); document.body.style.overflow = ''; };
  m.addEventListener('click', function (e) { if (e.target === m || e.target.classList.contains('x')) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  function open(opts) {
    opts = opts || {};
    var me = window.Auth && Auth.current() || {};
    var type = opts.type || (opts.pkg ? 'package' : 'room'), rooms = S.all('rooms'), pkg = opts.pkg ? S.get('packages', opts.pkg) : null;
    var isEvent = type === 'event', today = S.today();
    var title = pkg ? 'Reserve: ' + pkg.name : isEvent ? 'Events and conferences enquiry' : opts.room ? 'Reserve this room' : 'Reserve your stay';
    var pkgBox = pkg ? '<div class="card" style="margin:12px 0"><div class="price-line"><span class="rack">' + S.money(pkg.rack) + '</span><span class="deal">' + S.money(pkg.price) + '</span><span class="save">You save ' + S.money(pkg.saving) + '</span></div>' +
      '<ul class="note" style="padding-left:18px;margin:8px 0 0">' + pkg.items.map(function (i) { return '<li>' + i.qty + ' × ' + esc(i.name) + '</li>'; }).join('') + '</ul>' +
      '<p class="note" style="margin:8px 0 0">Valid for arrival from ' + pkg.start + ' to ' + pkg.end + '.</p></div>' : '';
    body.innerHTML = '<h2 id="rt" style="font-size:2rem">' + title + '</h2><p class="note">' + (isEvent ? 'Submit your enquiry and our events team will respond.' : 'Choose your dates and pay securely online, or send a request and our reception team will confirm availability.') + '</p>' + pkgBox +
      '<form id="rf" novalidate>' +
      (isEvent ? '<div class="row"><div><label>Event type</label><select name="eventType"><option>Wedding</option><option>Conference</option><option>Corporate meeting</option><option>Birthday or celebration</option><option>Other</option></select></div><div><label>Venue</label><select name="venue"><option>Event hall</option><option>Meeting room</option><option>Not sure yet</option></select></div></div>' :
        (pkg ? '' : '<label>Room category</label><select name="room">' + rooms.map(function (r) { return '<option value="' + r.id + '"' + (opts.room === r.id ? ' selected' : '') + '>' + esc(r.name) + '</option>'; }).join('') + '</select>')) +
      '<div class="row"><div><label>' + (isEvent ? 'Event date' : 'Arrival') + '</label><input type="date" name="arrive" min="' + today + '" required></div>' +
      (isEvent ? '<div><label>Guests expected</label><input type="number" name="adults" min="1" value="50"></div>' : '<div><label>Departure</label><input type="date" name="depart" min="' + today + '" required></div>') + '</div>' +
      (isEvent ? '' : '<div class="row"><div><label>Adults</label><input type="number" name="adults" min="1" max="10" value="2"></div><div><label>Children</label><input type="number" name="children" min="0" max="10" value="0"></div></div>') +
      '<div class="row"><div><label>Full name</label><input name="name" required autocomplete="name" value="'+esc(me.name||'')+'"></div><div><label>Phone</label><input name="phone" type="tel" required autocomplete="tel" placeholder="+234" value="'+esc(me.phone||'')+'"></div></div>' +
      '<label>Email</label><input name="email" type="email" autocomplete="email" value="'+esc(me.email||'')+'">' +
      (isEvent ? '' : '<label>Special occasion</label><select name="occasion"><option value="">None</option><option>Birthday</option><option>Anniversary</option><option>Honeymoon</option><option>Business trip</option><option>Other</option></select>' +
        '<label class="chk"><input type="checkbox" name="shuttle"> Airport shuttle (complimentary for every guest with a reservation). Please add your arrival time or flight below.</label>') +
      '<label>Notes or special requests</label><textarea name="notes" rows="3" placeholder="' + (isEvent ? 'Layout, catering, equipment' : 'Arrival time, flight number, preferences') + '"></textarea>' +
      (isEvent ? '' : '<div id="paysec"></div>') + '<div class="err" id="rerr" role="alert"></div><div class="actions"><button class="btn" type="submit" id="rsubmit">Send request</button><button class="btn ghost" type="button" data-close>Cancel</button></div></form>';
    body.querySelector('[data-close]').onclick = close;
    var f = body.querySelector('#rf');
    /* ---- payment choice (rooms and packages) ---- */
    function quote() {
      if (isEvent) return null;
      var c = Pay.cfg(), d = Object.fromEntries(new FormData(f).entries()), room = pkg ? null : S.get('rooms', d.room), nights = 1, total = 0, label = '';
      if (pkg) { total = +pkg.price || 0; label = pkg.name; }
      else if (room && +room.rate > 0) { if (d.arrive && d.depart && d.depart > d.arrive) nights = Math.round((new Date(d.depart) - new Date(d.arrive)) / 864e5); else nights = 0; total = nights * (+room.rate); label = room.name + ', ' + nights + ' night' + (nights === 1 ? '' : 's'); }
      return { total: total, dep: Pay.deposit(total), label: label, nights: nights, rate: room ? +room.rate : 0, has: total > 0, rule: c.rule, pct: c.deposit };
    }
    function paintPay() {
      var box = body.querySelector('#paysec'); if (!box) return; var q = quote(), cur = (f.pay && f.pay.value) || 'deposit';
      if (!q || !q.has) { box.innerHTML = q && !pkg && !q.rate ? '<p class="note">The rate for this room is being confirmed, so your request will go to reception without payment.</p>' : ''; body.querySelector('#rsubmit').textContent = 'Send request'; return; }
      var opts = [['deposit', 'Pay a ' + q.pct + '% deposit now', q.dep], ['full', 'Pay in full now', q.total]]; if (q.rule !== 'required') opts.push(['later', 'Send request, pay at the hotel', 0]);
      if (!opts.some(function (o) { return o[0] === cur; })) cur = 'deposit';
      box.innerHTML = '<div class="card paychoice"><div class="eyebrow">Payment</div><p class="note" style="margin:0 0 8px">' + esc(q.label) + ' · total <b>' + S.money(q.total) + '</b></p>' + opts.map(function (o) { return '<label class="radio"><input type="radio" name="pay" value="' + o[0] + '"' + (o[0] === cur ? ' checked' : '') + '><span>' + o[1] + (o[2] ? ' <b>' + S.money(o[2]) + '</b>' : '') + '</span></label>'; }).join('') + '<p class="note" style="margin:8px 0 0">' + LOCK_NOTE + '</p></div>';
      box.querySelectorAll('input[name=pay]').forEach(function (r) { r.onchange = paintBtn; }); paintBtn();
    }
    function paintBtn() { var q = quote(), v = f.pay ? f.pay.value : 'later', b = body.querySelector('#rsubmit'); if (!b) return; b.textContent = q && q.has && v !== 'later' ? 'Pay ' + S.money(v === 'full' ? q.total : q.dep) + ' and reserve' : 'Send request'; }
    var LOCK_NOTE = 'Payments are processed by our payment partner on its own secure page. We never see or store your card details.';
    ['room', 'arrive', 'depart'].forEach(function (n) { if (f[n]) f[n].addEventListener('change', paintPay); });
    paintPay();
    f.onsubmit = function (e) {
      e.preventDefault(); var d = Object.fromEntries(new FormData(f).entries()), er = body.querySelector('#rerr'); d.shuttle = !!f.shuttle && f.shuttle.checked;
      var bad = function (t) { er.textContent = t; return false; };
      if (!d.name.trim() || !d.phone.trim()) return bad('Please enter your name and phone number.');
      if (!d.arrive) return bad('Please choose a date.');
      if (!isEvent) { if (!d.depart || d.depart <= d.arrive) return bad('Departure must be after arrival.'); }
      if (pkg && (d.arrive < pkg.start || d.arrive > pkg.end)) return bad('This package is available for arrival between ' + pkg.start + ' and ' + pkg.end + '.');
      var room = !pkg && !isEvent ? S.get('rooms', d.room) : null, q = quote(), choice = f.pay ? f.pay.value : 'later';
      var save = function (pay) {
        var r = S.insert('reservations', Object.assign({}, d, {
          ref: S.nextRef('R'), guestId: me.id || null, kind: isEvent ? 'event' : pkg ? 'package' : 'room', team: 'reception', status: 'new', roomName: room ? room.name : '',
          pkg: pkg ? { id: pkg.id, name: pkg.name, items: pkg.items.map(function (i) { return i.qty + ' x ' + i.name; }), rack: pkg.rack, price: pkg.price, saving: pkg.saving } : null,
          total: q && q.has ? q.total : 0, payStatus: pay ? (pay.part === 'deposit' ? 'deposit paid' : 'paid in full') : 'unpaid', paid: pay ? pay.amount : 0, payRef: pay ? pay.ref : ''
        }));
        if (pay) S.patch('payments', pay.id, { related: r.ref });
        S.log('guest', 'New request ' + r.ref + ' from ' + d.name + (pay ? ' (' + r.payStatus + ')' : ''));
        body.innerHTML = '<h2 style="font-size:2rem">' + (pay ? 'Payment received' : 'Request received') + '</h2><p>Thank you, ' + esc(d.name.split(' ')[0]) + '. Your reference is <b>' + r.ref + '</b>.</p>' + (pay ? Pay.receipt(pay) + (r.payStatus === 'deposit paid' ? '<p class="note">Balance due at the hotel: <b>' + S.money(q.total - pay.amount) + '</b>.</p>' : '') : '') +
          '<p class="note">Our reception team will contact you on ' + esc(d.phone) + ' to confirm' + (pay ? ' your reservation' : '') + '. For anything urgent call ' + window.ANDOVER.phones[0] + '.</p><div class="actions"><button class="btn" data-close>Close</button></div>';
        body.querySelector('[data-close]').onclick = close;
      };
      if (q && q.has && choice !== 'later') {
        if (!q.total) return bad('Please check your dates.');
        if (!/.+@.+\..+/.test(d.email || '')) return bad('Please enter your email address so we can send your receipt.');
        var amt = choice === 'full' ? q.total : q.dep;
        Pay.start({ kind: pkg ? 'package' : 'room', amount: amt, description: (pkg ? 'Package: ' : 'Room: ') + q.label + (choice === 'deposit' ? ' (' + q.pct + '% deposit)' : ''), name: d.name, email: d.email, phone: d.phone, part: choice }).then(function (res) {
          if (res.ok) save(res.payment); else bad(res.status === 'cancelled' ? 'Payment was cancelled. You have not been charged.' : res.message || 'Payment was not completed. You have not been charged. Please try again.');
        });
        return;
      }
      save(null);
    };
    var pf = function (n, v) { var f = body.querySelector('[name=' + n + ']'); if (f && v) { f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); } };
    pf('arrive', opts.arrive); pf('depart', opts.depart); pf('adults', opts.adults);
    m.classList.add('open'); document.body.style.overflow = 'hidden';
  }
  window.openReservation = open;
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-reserve]'); if (!b) return; e.preventDefault();
    open({ room: b.getAttribute('data-room'), pkg: b.getAttribute('data-package'), type: b.getAttribute('data-type') });
  });
})();
