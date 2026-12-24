/* Shared site chrome: header, footer, theme, text size, language, reveal-on-scroll, toast. */
(function () {
  var A = window.ANDOVER, page = document.body.getAttribute('data-page') || '';
  var T = {
    en: { home: 'Home', rooms: 'Rooms', packages: 'Offers', restaurant: 'Restaurant', spa: 'Spa & Salon', gym: 'Gym', events: 'Events', amenities: 'Amenities', gallery: 'Gallery', contact: 'Contact', reserve: 'Reserve' },
    ig: { home: 'Ụlọ', rooms: 'Ọnụ ụlọ', packages: 'Onyinye', restaurant: 'Ụlọ nri', spa: 'Spa & Salon', gym: 'Gym', events: 'Emume', amenities: 'Ọrụ ndị ọzọ', gallery: 'Foto', contact: 'Kpọtụrụ anyị', reserve: 'Debe' },
    yo: { home: 'Ilé', rooms: 'Àwọn yàrá', packages: 'Àwọn ìfilọ́lẹ̀', restaurant: 'Ilé oúnjẹ', spa: 'Spa & Salon', gym: 'Gym', events: 'Àwọn ayẹyẹ', amenities: 'Àwọn ohun ìrọ̀rùn', gallery: 'Àwòrán', contact: 'Pe wá', reserve: 'Gba yàrá' },
    fr: { home: 'Accueil', rooms: 'Chambres', packages: 'Offres', restaurant: 'Restaurant', spa: 'Spa & Salon', gym: 'Salle de sport', events: 'Événements', amenities: 'Équipements', gallery: 'Galerie', contact: 'Contact', reserve: 'Réserver' }
  };
  var pref = function (k, v) { try { if (v === undefined) return localStorage.getItem('andover.pref.' + k); localStorage.setItem('andover.pref.' + k, v); } catch (e) {} };
  var lang = pref('lang') || 'en', t = function (k) { return (T[lang] || T.en)[k] || T.en[k]; };
  /* Restaurant and chat strings in four languages. English is the fallback.
     Igbo and Yoruba wording should be reviewed by a native speaker before launch. */
  var R = {
    en: { food: 'Food', drinks: 'Drinks', searchPh: 'Search the menu, e.g. jollof, wine, smoothie', search: 'Search the menu', add: 'Add', added: 'Added', soldOut: 'Sold out', availNow: 'Available now', backAt: 'Back at {t}', fromAt: 'From {t}', onlyNow: 'Show only what is available now', open24: 'Open 24 hours', kitchenNow: 'Serving now', yourOrder: 'Your order', close: 'Close', total: 'Total', payNote: 'Payment is collected by your waiter at service.', placeOrder: 'Place order', bringTo: 'Bring my order to', where: 'Where are you', table: 'Table', room: 'Room', number: 'number', yourName: 'Your name', phone: 'Phone', notes: 'Notes', notesPh: 'Allergies, preferences', empty: 'Your order is empty. Choose from the menu to begin.', nothing: 'Nothing matches "{q}". Try another word.', New: 'New', Accepted: 'Accepted', Preparing: 'Preparing', Ready: 'Ready', Served: 'Served', orderAgain: 'Order again', yourOrderRef: 'Your order', placed: 'Order placed. A waiter will call to confirm.', welcome: 'Welcome, {n}', welcomeBack: 'Welcome back, {n}', favs: 'Your favourites', signHint: 'Sign in for a personal welcome and quick reorder of your favourites.', signIn: 'Sign in', chatTitle: 'Chat with the restaurant', typeMsg: 'Type a message', send: 'Send', chatHello: 'Hello, welcome to The Andover. Ask us anything about your order or the menu.', following: 'Following order {ref} · {st}', chatAsk: 'Ask about your order or the menu', currentLoc: 'Current', filled: 'Filled in from the code you scanned. Change it any time, for any table or room.' },
    fr: { food: 'Plats', drinks: 'Boissons', searchPh: 'Rechercher, p. ex. jollof, vin, smoothie', search: 'Rechercher dans le menu', add: 'Ajouter', added: 'Ajouté', soldOut: 'Épuisé', availNow: 'Disponible maintenant', backAt: 'De retour à {t}', fromAt: 'À partir de {t}', onlyNow: 'Afficher seulement ce qui est disponible maintenant', open24: 'Ouvert 24 h/24', kitchenNow: 'En service', yourOrder: 'Votre commande', close: 'Fermer', total: 'Total', payNote: 'Le paiement est encaissé par votre serveur lors du service.', placeOrder: 'Passer la commande', bringTo: 'Apportez ma commande à', where: 'Où êtes-vous', table: 'Table', room: 'Chambre', number: 'numéro', yourName: 'Votre nom', phone: 'Téléphone', notes: 'Notes', notesPh: 'Allergies, préférences', empty: 'Votre commande est vide. Choisissez dans le menu pour commencer.', nothing: 'Aucun résultat pour « {q} ». Essayez un autre mot.', New: 'Reçue', Accepted: 'Acceptée', Preparing: 'En préparation', Ready: 'Prête', Served: 'Servie', orderAgain: 'Commander à nouveau', yourOrderRef: 'Votre commande', placed: 'Commande envoyée. Un serveur vous appellera pour confirmer.', welcome: 'Bienvenue, {n}', welcomeBack: 'Heureux de vous revoir, {n}', favs: 'Vos favoris', signHint: 'Connectez-vous pour un accueil personnalisé et recommander vos favoris en un geste.', signIn: 'Se connecter', chatTitle: 'Discuter avec le restaurant', typeMsg: 'Écrivez un message', send: 'Envoyer', chatHello: 'Bonjour et bienvenue au The Andover. Posez-nous vos questions sur votre commande ou le menu.', following: 'Suivi de la commande {ref} · {st}', chatAsk: 'Posez une question sur votre commande ou le menu', currentLoc: 'Actuel', filled: 'Rempli à partir du code scanné. Modifiable à tout moment, pour toute table ou chambre.' },
    ig: { food: 'Nri', drinks: 'Ihe ọṅụṅụ', searchPh: 'Chọọ, dịka jollof, mmanya, smoothie', search: 'Chọọ n\'ime menu', add: 'Tinye', added: 'Atinyela', soldOut: 'Agwụla', availNow: 'Dị ugbu a', backAt: 'Ga-adị n\'elekere {t}', fromAt: 'Site na {t}', onlyNow: 'Gosi naanị ihe dị ugbu a', open24: 'Imepere awa 24', kitchenNow: 'Na-eje ozi', yourOrder: 'Iwu gị', close: 'Mechie', total: 'Nke niile', payNote: 'Onye na-eje ozi ga-anata ụgwọ mgbe ọ na-ejere gị ozi.', placeOrder: 'Nye iwu', bringTo: 'Weta iwu m na', where: 'Ebee ka ị nọ', table: 'Tebụl', room: 'Ụlọ', number: 'nọmba', yourName: 'Aha gị', phone: 'Ekwentị', notes: 'Ihe ndetu', notesPh: 'Allergies, ihe masịrị gị', empty: 'Iwu gị adịghị. Họrọ site na menu ka ịmalite.', nothing: 'Ọ dịghị ihe dabara na "{q}". Nwaa okwu ọzọ.', New: 'Natara', Accepted: 'Anabatala', Preparing: 'Na-esi', Ready: 'Dị njikere', Served: 'Ejerela', orderAgain: 'Nye iwu ọzọ', yourOrderRef: 'Iwu gị', placed: 'E zigala iwu. Onye na-eje ozi ga-akpọ gị ka o kwado.', welcome: 'Nnọọ, {n}', welcomeBack: 'Nnọọ ọzọ, {n}', favs: 'Ihe ndị masịrị gị', signHint: 'Banye maka nnabata nke onwe gị na iwu ngwa ngwa nke ihe ndị masịrị gị.', signIn: 'Banye', chatTitle: 'Soro ụlọ nri kwurịta', typeMsg: 'Dee ozi', send: 'Zipụ', chatHello: 'Nnọọ na The Andover. Jụọ anyị ihe ọ bụla gbasara iwu gị ma ọ bụ menu.', following: 'Na-eso iwu {ref} · {st}', chatAsk: 'Jụọ gbasara iwu gị ma ọ bụ menu', currentLoc: 'Ugbu a', filled: 'E dere ya site na koodu i nyochara. Gbanwee ya oge ọ bụla, maka tebụl ma ọ bụ ụlọ ọ bụla.' },
    yo: { food: 'Oúnjẹ', drinks: 'Ohun mímu', searchPh: 'Wá, bíi jollof, wáìnì, smoothie', search: 'Wá inú àtòjọ oúnjẹ', add: 'Fi kún', added: 'A ti fi kún', soldOut: 'Ti tán', availNow: 'Wà báyìí', backAt: 'Yóò padà ní {t}', fromAt: 'Láti {t}', onlyNow: 'Fi ohun tó wà báyìí nìkan hàn', open24: 'Ṣíṣí ní wákàtí 24', kitchenNow: 'Ń ṣiṣẹ́', yourOrder: 'Àṣẹ rẹ', close: 'Pa', total: 'Àpapọ̀', payNote: 'Olùsìn yóò gba owó nígbà tí ó bá ń gbé oúnjẹ wá.', placeOrder: 'Fi àṣẹ ránṣẹ́', bringTo: 'Gbé àṣẹ mi wá sí', where: 'Níbo lẹ wà', table: 'Tábìlì', room: 'Yàrá', number: 'nọ́ńbà', yourName: 'Orúkọ rẹ', phone: 'Fóònù', notes: 'Àkọsílẹ̀', notesPh: 'Àléríjì, ohun tí ẹ fẹ́', empty: 'Àṣẹ rẹ ṣófo. Yan láti inú àtòjọ oúnjẹ láti bẹ̀rẹ̀.', nothing: 'Kò sí ohun tó bá "{q}" mu. Gbìyànjú ọ̀rọ̀ mìíràn.', New: 'Ti gbà', Accepted: 'Ti fọwọ́ sí', Preparing: 'Ń sè', Ready: 'Ti ṣetán', Served: 'Ti sin', orderAgain: 'Tún pàṣẹ', yourOrderRef: 'Àṣẹ rẹ', placed: 'A ti fi àṣẹ ránṣẹ́. Olùsìn yóò pè yín láti jẹ́rìí rẹ̀.', welcome: 'Káàbọ̀, {n}', welcomeBack: 'Káàbọ̀ padà, {n}', favs: 'Àwọn ayanfẹ́ rẹ', signHint: 'Wọlé fún ìkíni àdáni àti láti tún àwọn ayanfẹ́ rẹ pàṣẹ kíákíá.', signIn: 'Wọlé', chatTitle: 'Bá ilé oúnjẹ sọ̀rọ̀', typeMsg: 'Kọ ìránṣẹ́', send: 'Fi ránṣẹ́', chatHello: 'Káàbọ̀ sí The Andover. Béèrè ohunkóhun nípa àṣẹ rẹ tàbí àtòjọ oúnjẹ.', following: 'Ń tọ pa àṣẹ {ref} · {st}', chatAsk: 'Béèrè nípa àṣẹ rẹ tàbí àtòjọ oúnjẹ', currentLoc: 'Lọ́wọ́lọ́wọ́', filled: 'A kọ ọ́ láti kóòdù tí ẹ ṣàyẹ̀wò. Ẹ lè yí i padà nígbàkúùgbà, fún tábìlì tàbí yàrá èyíkéyìí.' }
  };
  window.LANG = lang; document.documentElement.setAttribute('lang', lang);
  window.tr = function (k, v) { var s = (R[lang] && R[lang][k] !== undefined) ? R[lang][k] : R.en[k]; if (s === undefined) s = k; if (v) Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); }); return s; };
  function theme(v) { document.documentElement.setAttribute('data-theme', v); pref('theme', v); }
  theme(pref('theme') || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  document.documentElement.style.setProperty('--fs', pref('fs') || 1);

  var pages = [['home', 'index.html'], ['rooms', 'rooms.html'], ['packages', 'packages.html'], ['restaurant', 'restaurant.html'], ['spa', 'spa.html'], ['gym', 'gym.html'], ['events', 'events.html'], ['amenities', 'amenities.html'], ['gallery', 'gallery.html'], ['contact', 'contact.html']];
  /* Header emblem: shown on every page (the footer wordmark stays off the Spa pages). */
  var logoOn = page !== 'spa';
  var sea = window.Season ? window.Season.current() : null;
  var mark = true ? (sea ? '<img class="mark seasonal" src="' + window.Season.src(sea) + '" alt="" width="44" height="44" title="' + sea.label + '">' : '<img class="mark" src="assets/brand/andover-emblem-badge.png" alt="" width="44" height="44">') : '';
  var flogo = logoOn ? '<img class="flogo lg-w" src="assets/brand/andover-logo-white.png" alt="The Andover Hotel"><img class="flogo lg-g" src="assets/brand/andover-logo-green.png" alt="" aria-hidden="true">' : '<div class="serif" style="font-size:1.6rem">' + A.name + '</div>';
  var hdr = document.getElementById('hdr');
  if (hdr) hdr.outerHTML = '<div class="infobar"><div class="wrap"><a href="contact.html"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>' + A.address + '</a><a href="tel:' + A.phones[0].replace(/\s/g, '') + '"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>' + A.phones[0] + '</a><a href="mailto:' + A.email + '"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>' + A.email + '</a></div></div><header class="top"><div class="wrap nav"><a class="ic prof" id="prof" href="account.html" title="Account" aria-label="Account: sign in or view your profile"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg></a><a class="brand" href="index.html">' + mark + '<span>' + A.name.replace('The ', '') + '<small>Enugu · Nigeria</small></span></a>' +
    '<nav class="links" id="links">' + pages.map(function (p) { return '<a href="' + p[1] + '" class="' + (page === p[0] ? 'on' : '') + '">' + t(p[0]) + '</a>'; }).join('') + '<a href="account.html" id="acct">Sign in</a>' +
    '<div class="mtools"><select id="lang2" aria-label="Language"><option value="en">English</option><option value="fr">Fran\u00e7ais</option><option value="ig">Igbo</option><option value="yo">Yor\u00f9b\u00e1</option></select><button class="ic" id="ms2" type="button">Search the menu</button><button class="ic" id="fs2" type="button">A+ Text size</button><button class="ic themebtn" id="th2" type="button" title="Switch light or dark mode" aria-label="Switch light or dark mode"><svg class="i-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="i-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button><button class="btn" data-reserve type="button">' + t('reserve') + '</button></div></nav>' +
    '<div class="tools"><button class="ic" id="ms" type="button" title="Search the menu" aria-label="Search the menu"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></button><select id="lang" aria-label="Language" title="English · Français · Igbo · Yorùbá"><option value="en">EN</option><option value="fr">FR</option><option value="ig">IG</option><option value="yo">YO</option></select>' +
    '<button class="ic" id="fs" title="Text size" aria-label="Text size">A+</button><button class="ic themebtn" id="th" type="button" title="Switch light or dark mode" aria-label="Switch light or dark mode"><svg class="i-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="i-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>' +
    '<button class="btn sm" data-reserve>' + t('reserve') + '</button><button class="ic burger" id="bg" aria-label="Menu" aria-expanded="false" aria-controls="links"><span class="hb" aria-hidden="true"><i></i><i></i><i></i></span></button></div></div></header>';
  var f = document.getElementById('ftr');
  if (f) f.outerHTML = '<footer><div class="wrap grid g3"><div>' + flogo + '<p>' + A.address + '</p><p>' + A.phones.join('<br>') + '<br>' + A.email + '</p></div>' +
    '<div><b>Explore</b>' + pages.map(function (p) { return '<a href="' + p[1] + '">' + t(p[0]) + '</a>'; }).join('') + '</div>' +
    '<div><b>Follow</b><a href="https://instagram.com/' + A.instagram + '" target="_blank" rel="noopener">Instagram @' + A.instagram + '</a><b style="display:block;margin-top:14px">Team</b><a href="admin/index.html">Staff dashboard</a><p class="note">© ' + new Date().getFullYear() + ' ' + A.name + '. Demo build.</p></div></div></footer>';

  var $ = function (id) { return document.getElementById(id); };
  ['lang', 'lang2'].forEach(function (id) { var l = $(id); if (l) { l.value = lang; l.onchange = function () { pref('lang', l.value); location.reload(); }; } });
  ['th', 'th2'].forEach(function (id) { var th = $(id); if (th) th.onclick = function () { theme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); }; });
  ['fs', 'fs2'].forEach(function (id) { var fs = $(id); if (fs) fs.onclick = function () { var n = ({ '1': 1.125, '1.125': 1.25, '1.25': 1 })[String(pref('fs') || 1)] || 1; pref('fs', n); document.documentElement.style.setProperty('--fs', n); }; });
  /* Menu search from any page: results link to the restaurant page with the search filled in. */
  var ms = $('ms');
  var ms2 = $('ms2'); if (ms2 && ms) ms2.onclick = function () { var l = $('links'), b = $('bg'); if (l) l.classList.remove('open'); if (b) b.setAttribute('aria-expanded', 'false'); ms.click(); };
  if (ms) {
    var msClose = function () { var d = $('msd'); if (d && !d.dataset.closing) { d.dataset.closing = '1'; d.classList.remove('in'); d.id = 'msd-out'; setTimeout(function () { d.remove(); }, 320); } ms.focus(); };
    var msRender = function (q) {
      var out = $('msr'); if (!out) return; q = q.trim().toLowerCase();
      if (!q) { out.innerHTML = '<p class="note">' + esc(window.tr('searchPh')) + '</p>'; return; }
      var st = window.Store ? window.Store.settings() : {}, list = (window.Store ? window.Store.all('menu') : []).filter(function (i) { return (i.name + ' ' + (i.desc || '') + ' ' + (i.group || '')).toLowerCase().indexOf(q) > -1; }).slice(0, 8);
      out.innerHTML = list.length ? list.map(function (i) {
        return '<a class="msr-i" href="restaurant.html?q=' + encodeURIComponent(i.name) + '"><span><b>' + esc(i.name) + '</b><small>' + esc(i.desc || '') + '</small></span><span class="msr-r">' + (i.available ? '' : '<em>' + esc(window.tr('soldOut')) + '</em>') + (st.showItemPrices && i.price ? ' ' + esc(window.Store.money(i.price)) : '') + '</span></a>';
      }).join('') : '<p class="note">' + esc(window.tr('nothing', { q: q })) + '</p>';
    };
    ms.onclick = function () {
      if ($('msd')) return;
      var d = document.createElement('div'); d.id = 'msd'; d.className = 'msd'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', window.tr('search'));
      d.innerHTML = '<div class="msbox glass"><div class="msh"><input id="msq" type="search" autocomplete="off" placeholder="' + esc(window.tr('searchPh')) + '" aria-label="' + esc(window.tr('search')) + '"><button class="ic" id="msx" type="button" aria-label="Close search">&times;</button></div><div id="msr"></div></div>';
      document.body.appendChild(d); msRender(''); requestAnimationFrame(function () { requestAnimationFrame(function () { d.classList.add('in'); }); });
      var inp = $('msq'); inp.focus();
      inp.oninput = function () { msRender(inp.value); };
      inp.onkeydown = function (e) { if (e.key === 'Enter' && inp.value.trim()) location.href = 'restaurant.html?q=' + encodeURIComponent(inp.value.trim()); };
      $('msx').onclick = msClose;
      d.addEventListener('click', function (e) { if (e.target === d) msClose(); });
    };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('msd')) msClose(); });
  }
  var bg = $('bg');
  if (bg) {
    var setMenu = function (open) { $('links').classList.toggle('open', open); bg.classList.toggle('open', open); bg.setAttribute('aria-expanded', open ? 'true' : 'false'); bg.setAttribute('aria-label', open ? 'Close menu' : 'Menu'); };
    bg.onclick = function () { setMenu(!$('links').classList.contains('open')); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    $('links').addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  }

  window.toast = function (msg) { var e = document.querySelector('.toast') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast' })); e.textContent = msg; e.classList.add('show'); clearTimeout(e._t); e._t = setTimeout(function () { e.classList.remove('show'); }, 3500); };
  /* Shrink an uploaded photo in the browser so it fits in demo storage. cb(dataUrl). */
  window.fileToImage = function (file, max, cb) {
    var rd = new FileReader();
    rd.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', 0.8)); }; im.onerror = function () { window.toast('That file could not be read as an image.'); }; im.src = rd.result; };
    rd.readAsDataURL(file);
  };
  /* Anonymous chat id for this device, so a guest can follow up an order with staff. */
  window.chatId = function () { var k = 'andover.pref.chat', v = null; try { v = localStorage.getItem(k); if (!v) { v = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); localStorage.setItem(k, v); } } catch (e) { v = v || 'c-session'; } return v; };
  window.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  /* Scroll animation: every block on a page enters in its own way (rise, slide, zoom, blur, wipe), with a stagger inside grids. */
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SKIP = '.hero,.tabs,.rtabs,.ntabs,.modal,.skip,[hidden],.chat,.totop,.burger';
  var cycle = ['rise', 'blur', 'zoom', 'rise', 'flip'];
  function tag(el, kind, delay) {
    if (el.dataset.a || el.closest(SKIP) || el.matches(SKIP)) return;
    el.classList.add('sx'); el.dataset.a = kind; if (delay) el.style.setProperty('--d', delay + 'ms');
  }
  function prepare() {
    var main = document.getElementById('main'); if (!main) return;
    main.querySelectorAll('h1,h2').forEach(function (h) { tag(h, 'wipe'); });
    main.querySelectorAll('.eyebrow').forEach(function (h) { tag(h, 'rise'); });
    main.querySelectorAll('.grid').forEach(function (g) {
      var cols = g.classList.contains('g2') ? 2 : g.classList.contains('g3') ? 3 : 0;
      Array.prototype.forEach.call(g.children, function (c, i) {
        var kind = cols === 2 ? (i % 2 ? 'right' : 'left') : cols === 3 ? ['left', 'rise', 'right'][i % 3] : 'zoom';
        tag(c, kind, Math.min(i % (cols || 4), 3) * 110);
      });
    });
    main.querySelectorAll('.wrap').forEach(function (w, wi) {
      Array.prototype.forEach.call(w.children, function (c, i) {
        if (/^(H1|H2|SCRIPT|STYLE)$/.test(c.tagName) || c.classList.contains('eyebrow') || c.classList.contains('grid')) return;
        tag(c, cycle[(i + wi) % cycle.length], 0);
      });
    });
    main.querySelectorAll('.reveal').forEach(function (r) { tag(r, 'rise'); });
  }
  var io = null;
  window.reveal = function () {
    if (reduce || !('IntersectionObserver' in window)) { document.querySelectorAll('.sx,.reveal').forEach(function (el) { el.classList.add('in'); }); return; }
    prepare();
    io = io || new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .1, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.sx:not(.in),.reveal:not(.in)').forEach(function (el) { if (!el.__o) { el.__o = 1; io.observe(el); } });
  };
  window.reveal();
  /* Content drawn by scripts (rooms, menu, filters) animates in the same way. */
  var mainEl = document.getElementById('main'), t0;
  if (mainEl && 'MutationObserver' in window) new MutationObserver(function () { clearTimeout(t0); t0 = setTimeout(window.reveal, 120); }).observe(mainEl, { childList: true, subtree: true });
  /* Scroll progress line at the top of the page. */
  if (!reduce) {
    var bar = document.createElement('div'); bar.id = 'sprog'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
    var tick = function () { var h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')'; };
    addEventListener('scroll', tick, { passive: true }); tick();
  }
})();
/* Register the service worker (installable app). Works on https or localhost. */
if ('serviceWorker' in navigator) window.addEventListener('load', function () { var inAdmin = location.pathname.indexOf('/admin/') > -1; navigator.serviceWorker.register((inAdmin ? '../' : '') + 'sw.js').catch(function () {}); });

/* Back to top button */
(function () {
  var b = document.createElement('button'); b.className = 'totop'; b.type = 'button'; b.setAttribute('aria-label', 'Back to top');
  b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.appendChild(b);
  if (document.querySelector('.cart-fab')) b.classList.add('above');
  var on = function () { b.classList.toggle('show', (window.pageYOffset || document.documentElement.scrollTop) > 600); };
  window.addEventListener('scroll', on, { passive: true }); on();
  b.addEventListener('click', function () { var r = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; window.scrollTo({ top: 0, behavior: r ? 'auto' : 'smooth' }); });
})();

/* ---- loading screen: the Andover emblem with a turning ring (page changes and any slow action) ---- */
(function () {
  var sc = document.querySelector('script[src*="site.js"]'); if (!sc) return;
  var src = sc.src.replace(/js\/site\.js.*$/, 'brand/andover-emblem-badge.png');
  var el = document.createElement('div'); el.className = 'loader'; el.setAttribute('role', 'status'); el.setAttribute('aria-label', 'Loading'); el.setAttribute('aria-live', 'polite');
  el.innerHTML = '<div class="ld"><span class="ld-glow"></span><svg class="ld-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" class="ld-track"/><circle cx="50" cy="50" r="46" class="ld-arc"/></svg><img src="' + src + '" alt="" width="72" height="72"></div><div class="ld-t">The Andover Hotel</div>';
  el.classList.add('on'); document.body.appendChild(el);
  var shownAt = Date.now(), timer = null;
  function show(msg) { clearTimeout(timer); shownAt = Date.now(); var t = el.querySelector('.ld-t'); if (msg) t.textContent = msg; el.classList.add('on'); timer = setTimeout(hide, 10000); }
  function hide() { clearTimeout(timer); var wait = Math.max(0, 450 - (Date.now() - shownAt)); setTimeout(function () { el.classList.remove('on'); }, wait); }
  window.Loader = { show: show, hide: hide };
  timer = setTimeout(hide, 10000);
  if (document.readyState === 'complete') hide(); else window.addEventListener('load', hide);
  window.addEventListener('pageshow', function (e) { if (e.persisted) hide(); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== '_self' || a.hasAttribute('download') || a.origin !== location.origin) return;
    var h = a.getAttribute('href'); if (!h || h.charAt(0) === '#' || /^(mailto|tel|sms|whatsapp|javascript):/i.test(h)) return;
    if (a.pathname === location.pathname && a.search === location.search) return;
    setTimeout(function () { if (!e.defaultPrevented) show(); }, 0);
  });

  /* Cursor glow: pass the pointer position to the button under it */
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var b = e.target.closest && e.target.closest('.btn,.tabs button,.rtabs button,.ntabs button,.chip,.ic,.card,.tile-t');
    if (!b) return;
    var r = b.getBoundingClientRect();
    b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

})();
