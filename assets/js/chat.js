/* Guest chat on every public page: questions, requests, complaints and order follow-up. Messages reach the staff Inbox (restaurant, reception or manager depending on the topic). */
(function () {
  var S = window.Store, esc = window.esc, id = window.chatId(), $ = function (s) { return document.querySelector(s); };
  var TOPICS = [['general', 'Question', 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01'], ['stay', 'Room or stay', 'M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 15h18M7 9V6h4v3'], ['restaurant', 'Food and drinks', 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-2.5 5-2.5 8H17v10'], ['spa', 'Spa and gym', 'M12 21c-4-2-7-5.5-7-10 4 0 7 2 7 6 0-4 3-6 7-6 0 4.500-3 8-7 10z'], ['events', 'Events', 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z'], ['complaint', 'Complaint', 'M12 8v5M12 16.5h.01M10.3 3.9L2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z']];
  var fab = document.createElement('button'); fab.className = 'chat-fab'; fab.id = 'chatbtn'; fab.setAttribute('aria-label', window.__loc ? window.tr('chatTitle') : 'Chat with us');
  fab.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14h4"/></svg><span class="cart-badge" id="chatn" hidden></span>';
  var pn = document.createElement('aside'); pn.className = 'cart chat'; pn.id = 'chat'; pn.setAttribute('role', 'dialog'); pn.setAttribute('aria-modal', 'true'); pn.setAttribute('aria-label', window.tr('chatTitle'));
  pn.innerHTML = '<div class="cart-box chatbox"><div class="chat-h"><div><h2 class="serif" id="chatT" style="margin:0;font-size:1.7rem">' + window.tr('chatTitle') + '</h2><div class="note" id="chatctx"></div></div><button class="x" id="chatx" aria-label="Close chat">&times;</button></div><div class="chat-st"><span class="live"><i></i>Team online</span><a href="tel:+2347039037507">Call</a><a href="https://wa.me/2347039037507" target="_blank" rel="noopener">WhatsApp</a></div><div class="chat-msgs" id="cmsgs" aria-live="polite"></div><div class="prechat" id="pre"><div class="pc-l">What can we help with?</div><div class="tiles" role="radiogroup" aria-label="Topic">' + TOPICS.map(function (t, i) { return '<button type="button" role="radio" class="tile-t' + (i === 0 ? ' on' : '') + (t[0] === 'complaint' ? ' cmp' : '') + '" data-topic="' + t[0] + '" aria-checked="' + (i === 0) + '"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + t[2] + '"/></svg><span>' + t[1] + '</span></button>'; }).join('') + '</div><input type="hidden" id="ctopic" value="general"><div class="pc-note" id="cnote" hidden>We take every complaint seriously. A manager is informed and will respond personally.</div><div class="row2"><input id="cn" autocomplete="name" placeholder="Your name" aria-label="Your name"><input id="cc" autocomplete="tel" placeholder="Room number or phone" aria-label="Room number or phone"></div></div><div class="chips" id="cq"></div><form class="chat-f" id="cform"><label class="sr" for="cin">Message</label><input id="cin" name="t" autocomplete="off" placeholder="' + window.tr('typeMsg') + '" required><button class="btn" type="submit">' + window.tr('send') + '</button></form></div>';
  document.body.appendChild(fab); document.body.appendChild(pn);
  var isOpen = false, seen = 0;
  var onMenu = function () { return !!window.__loc; };
  var hm = function (iso) { return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
  var guestName = function () { var a = window.Auth && window.Auth.current && window.Auth.current(), t = S.get('chats', id), f = $('#cn'); return (a && a.name) || (t && t.name !== 'Guest' && t.name) || (f && f.value.trim()) || 'Guest'; };
  var locNow = function () { var c = $('#cc'); return (window.__loc ? window.__loc() : '') || (c && c.value.trim()) || ''; };
  var topicNow = function () { var t = S.get('chats', id), el = $('#ctopic'); return t && t.msgs.some(function (m) { return m.from === 'guest'; }) ? t.topic : (onMenu() && el && el.value === 'general' ? 'restaurant' : el ? el.value : 'general'); };
  function render() {
    var t = S.get('chats', id), msgs = t ? t.msgs : [], os = S.all('orders').filter(function (o) { return o.chat === id; }), last = os[0];
    $('#chatT').textContent = onMenu() ? window.tr('chatTitle') : 'Chat with us';
    $('#chatctx').textContent = !onMenu() && !last ? 'Hello, welcome to The Andover Hotel. How may we help you today?' : last ? window.tr('following', { ref: last.ref, st: window.tr(last.status) }) : window.tr('chatAsk');
    var h = (msgs.length ? '' : '<div class="sm">' + (onMenu() ? window.tr('chatHello') : 'Hello, welcome to The Andover Hotel. How may we help you today?') + '</div>') + msgs.map(function (m) {
      return m.from === 'system' ? '<div class="sm">' + esc(m.text) + ' · ' + hm(m.at) + '</div>' : '<div class="mb ' + (m.from === 'guest' ? 'me' : 'gu') + '"><span>' + esc(m.text) + '</span><small>' + (m.from === 'guest' ? '' : esc(m.by || 'The Andover Hotel') + ' · ') + hm(m.at) + '</small></div>';
    }).join('');
    var box = $('#cmsgs'), atEnd = box.scrollTop + box.clientHeight >= box.scrollHeight - 40; box.innerHTML = h; if (atEnd || !seen) box.scrollTop = box.scrollHeight;
    var started = msgs.some(function (m) { return m.from === 'guest'; }); $('#pre').hidden = started || onMenu() && !!last;
    var qs; qs = last ? ['Where is my order?', 'I would like to change my order', 'Please bring the bill', 'Please call me'] : onMenu() ? ['I have a question about the menu', 'I need some help'] : ['I have a question', 'I would like to make a complaint', 'Please call me back'];
    if (started && !onMenu()) qs = [];
    $('#cq').innerHTML = qs.map(function (q) { return '<button class="chip" type="button" data-cq="' + esc(q) + '">' + esc(q) + '</button>'; }).join('');
    var n = t ? t.unreadGuest || 0 : 0; var b = $('#chatn'); b.hidden = !n || isOpen; b.textContent = n;
    if (isOpen && n) S.chatRead(id, 'guest');
    if (t && t.msgs.length > seen && seen !== 0 && !isOpen) { var m = t.msgs[t.msgs.length - 1]; if (m.from !== 'guest') window.toast('New message from The Andover Hotel'); }
    seen = t ? t.msgs.length : 0; if (!seen) seen = 0;
  }
  function setOpen(on) { isOpen = on; pn.classList.toggle('open', on); document.documentElement.classList.toggle('lock', on); if (on) { render(); setTimeout(function () { $('#cin').focus(); }, 80); } }
  function send(text) { text = text.trim(); if (!text) return; S.chatPost(id, 'guest', text, guestName(), { name: guestName(), loc: locNow(), topic: topicNow() }); }
  fab.addEventListener('click', function () { setOpen(true); });
  $('#chatx').addEventListener('click', function () { setOpen(false); });
  pn.addEventListener('click', function (e) { var tt = e.target.closest('[data-topic]'); if (tt) { $('#ctopic').value = tt.dataset.topic; [].forEach.call(pn.querySelectorAll('[data-topic]'), function (x) { var on = x === tt; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); $('#cnote').hidden = tt.dataset.topic !== 'complaint'; return; } if (e.target === pn) setOpen(false); var q = e.target.closest('[data-cq]'); if (q) send(q.dataset.cq); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen) setOpen(false); });
  $('#cform').addEventListener('submit', function (e) { e.preventDefault(); var i = $('#cin'); send(i.value); i.value = ''; });
  S.subscribe(function (k) { if (k === 'chats' || k === 'orders' || k === '*') render(); });
  var t0 = S.get('chats', id); seen = t0 ? t0.msgs.length : 0; render();
  window.Chat = { id: id, orderPlaced: function (o, name) { S.chatPost(id, 'system', 'Order ' + o.ref + ' received. A waiter will call you to confirm.', 'Restaurant', { name: name, loc: o.loc, silent: true }); } };
})();
