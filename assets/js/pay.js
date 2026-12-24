/* Online payments. The site NEVER sees or stores card details.
   Production flow: the browser asks YOUR SERVER to create a transaction, the guest pays on the gateway's own page,
   the gateway calls YOUR SERVER (signed webhook), the server verifies it and only then marks the booking as paid.
   This file is the browser side. The "demo" adapter below stands in for the gateway so the flow can be shown without real money.
   See SECURITY.md for what the server must do. */
(function () {
  var S = window.Store, esc = window.esc;
  function cfg() { var s = S.settings(); return { gateway: s.payGateway || 'demo', deposit: +s.depositPercent || 30, gymFee: +s.gymFee || 100000, rule: s.payRule || 'optional', currency: 'NGN' }; }
  function deposit(total) { return Math.round(total * cfg().deposit / 100); }
  var m = document.createElement('div'); m.className = 'modal'; m.id = 'paym';
  m.innerHTML = '<div class="box paybox" role="dialog" aria-modal="true" aria-labelledby="pt"><div id="pbody"></div></div>'; document.body.appendChild(m);
  var body = m.querySelector('#pbody');
  function hideM() { m.classList.remove('open'); }
  var ADAPTERS = {
    /* Demo gateway: shows what the gateway's hosted page would do. Replace with 'paystack' / 'flutterwave' (server creates the transaction, then redirect or open the gateway pop-up). */
    demo: function (p, done) {
      body.innerHTML = '<div class="pay-h"><span class="pay-lock" aria-hidden="true">' + LOCK + '</span><div><div class="eyebrow">Secure checkout</div><h2 id="pt" style="font-size:1.7rem;margin:0">Confirm payment</h2></div></div>' +
        '<div class="pay-sum"><div><span class="note">For</span><b>' + esc(p.description) + '</b></div><div><span class="note">Amount</span><b class="pay-amt">' + S.money(p.amount) + '</b></div><div><span class="note">Reference</span><b>' + esc(p.ref) + '</b></div></div>' +
        '<p class="pay-demo"><b>Demo gateway.</b> No money moves here. In the live site this step is the payment company\'s own secure page, so card details never touch The Andover Hotel website.</p>' +
        '<div class="actions"><button class="btn" data-r="ok">Simulate successful payment</button><button class="btn ghost" data-r="fail">Simulate failed payment</button><button class="btn ghost" data-r="cancel">Cancel</button></div>';
      m.classList.add('open'); document.body.style.overflow = 'hidden';
      body.onclick = function (e) {
        var b = e.target.closest('[data-r]'); if (!b) return; var r = b.dataset.r; body.onclick = null;
        if (r === 'cancel') { hideM(); document.body.style.overflow = ''; return done('cancelled'); }
        body.innerHTML = '<div class="pay-wait"><div class="ld-mini"></div><p>Confirming your payment with the bank...</p></div>';
        setTimeout(function () { hideM(); document.body.style.overflow = ''; done(r === 'ok' ? 'paid' : 'failed'); }, 1400);
      };
    }
  };
  var LOCK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>';
  /* opts: { kind:'room'|'package'|'gym', amount, description, name, email, phone, related } -> Promise({ ok, status, payment }) */
  function start(opts) {
    return new Promise(function (resolve) {
      var c = cfg(), ad = ADAPTERS[c.gateway];
      if (!ad) { return resolve({ ok: false, status: 'error', message: 'The payment gateway is not connected yet.' }); }
      var p = S.insert('payments', { ref: S.nextRef('P'), kind: opts.kind, amount: Math.round(opts.amount), currency: c.currency, status: 'pending', gateway: c.gateway, description: opts.description, name: opts.name || '', email: opts.email || '', phone: opts.phone || '', related: opts.related || '', part: opts.part || 'full' });
      ad(p, function (status) {
        var np = S.patch('payments', p.id, { status: status, paidAt: status === 'paid' ? new Date().toISOString() : '' }) || p;
        S.log('payment', p.ref + ' ' + status + ' (' + S.money(p.amount) + ', ' + opts.kind + ')');
        resolve({ ok: status === 'paid', status: status, payment: np });
      });
    });
  }
  window.Pay = { cfg: cfg, deposit: deposit, start: start, adapters: ADAPTERS };

  /* ---- gym membership: join and pay online ---- */
  var gm = document.createElement('div'); gm.className = 'modal'; gm.id = 'gymjoin'; gm.innerHTML = '<div class="box" role="dialog" aria-modal="true" aria-labelledby="gjt"><button class="x" aria-label="Close">×</button><div id="gjb"></div></div>'; document.body.appendChild(gm);
  var gb = gm.querySelector('#gjb'), gclose = function () { gm.classList.remove('open'); document.body.style.overflow = ''; };
  gm.addEventListener('click', function (e) { if (e.target === gm || e.target.classList.contains('x')) gclose(); });
  function joinGym() {
    var g = S.gymState(), fee = cfg().gymFee, me = window.Auth && Auth.current() || {};
    if (!g.open) { window.toast('Gym registration is closed or full right now.'); return; }
    gb.innerHTML = '<h2 id="gjt" style="font-size:2rem">Join the gym</h2><p class="note">Three-month membership, open 24 hours. ' + g.left + ' place' + (g.left === 1 ? '' : 's') + ' left.</p>' +
      '<div class="card" style="margin:12px 0"><div class="price-line"><span class="deal">' + S.money(fee) + '</span><span class="note"> for 3 months</span></div></div>' +
      '<form id="gjf" novalidate><div class="row"><div><label>Full name</label><input name="name" required autocomplete="name" value="' + esc(me.name || '') + '"></div><div><label>Phone</label><input name="phone" type="tel" required autocomplete="tel" placeholder="+234" value="' + esc(me.phone || '') + '"></div></div>' +
      '<label>Email (for your receipt)</label><input name="email" type="email" required autocomplete="email" value="' + esc(me.email || '') + '">' +
      '<div class="row"><div><label>Emergency contact name</label><input name="ecn"></div><div><label>Emergency contact phone</label><input name="ecp" type="tel"></div></div>' +
      '<label>Start date</label><input type="date" name="start" min="' + S.today() + '" value="' + S.today() + '" required>' +
      '<label class="chk"><input type="checkbox" name="agree"> I agree to the gym rules and understand that reception will take my photo for my membership card on my first visit.</label>' +
      '<div class="err" id="gjerr" role="alert"></div><div class="actions"><button class="btn" type="submit">Pay ' + S.money(fee) + ' and join</button><button class="btn ghost" type="button" data-close>Cancel</button></div></form>';
    gb.querySelector('[data-close]').onclick = gclose;
    var f = gb.querySelector('#gjf');
    f.onsubmit = function (e) {
      e.preventDefault(); var d = Object.fromEntries(new FormData(f).entries()), er = gb.querySelector('#gjerr'), bad = function (t) { er.textContent = t; };
      if (!d.name.trim() || !d.phone.trim() || !/.+@.+\..+/.test(d.email || '')) return bad('Please enter your name, phone number and a valid email.');
      if (!f.agree.checked) return bad('Please accept the gym rules to continue.');
      if (!S.gymState().open) return bad('Sorry, the last place has just been taken.');
      Pay.start({ kind: 'gym', amount: fee, description: 'Gym membership, 3 months', name: d.name, email: d.email, phone: d.phone }).then(function (r) {
        if (!r.ok) return bad(r.status === 'cancelled' ? 'Payment was cancelled. You have not been charged.' : 'Payment was not completed. You have not been charged. Please try again.');
        var end = new Date(d.start + 'T12:00:00'); end.setMonth(end.getMonth() + 3);
        var mem = S.insert('members', { ref: S.nextRef('M'), name: d.name, phone: d.phone, email: d.email, address: '', ecn: d.ecn || '', ecp: d.ecp || '', start: d.start, end: end.toISOString().slice(0, 10), photo: '', visits: 0, onlineSignup: true, payRef: r.payment.ref, paid: fee });
        S.patch('payments', r.payment.id, { related: mem.ref });
        S.log('guest', 'Online gym membership ' + mem.ref + ' for ' + d.name);
        gb.innerHTML = '<h2 style="font-size:2rem">Welcome to the gym</h2><p>Thank you, ' + esc(d.name.split(' ')[0]) + '. Your membership <b>' + mem.ref + '</b> is paid and runs from ' + mem.start + ' to ' + mem.end + '.</p>' + receipt(r.payment) +
          '<p class="note">Please visit reception on your first day. We will take your photo and give you your QR membership card.</p><div class="actions"><button class="btn" data-close>Close</button></div>';
        gb.querySelector('[data-close]').onclick = gclose;
      });
    };
    gm.classList.add('open'); document.body.style.overflow = 'hidden';
  }
  function receipt(p) {
    return '<div class="card receipt"><div class="eyebrow">Receipt</div><table><tr><th>Reference</th><td>' + esc(p.ref) + '</td></tr><tr><th>For</th><td>' + esc(p.description) + '</td></tr><tr><th>Amount paid</th><td><b>' + S.money(p.amount) + '</b></td></tr><tr><th>Date</th><td>' + new Date(p.paidAt || p.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) + '</td></tr></table></div>';
  }
  Pay.receipt = receipt;
  document.addEventListener('click', function (e) { if (e.target.closest('[data-gymjoin]')) { e.preventDefault(); joinGym(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { gclose(); } });
})();
