/* Seasonal logo: the header logo icon changes to match the season. Auto by date, or set by the manager (Settings). */
(function () {
  var LIST = [
    { key: 'christmas', label: 'Christmas', when: '1 to 26 December', file: 'christmas.png' },
    { key: 'newyear', label: 'New Year', when: '27 December to 3 January', file: 'newyear.png' },
    { key: 'valentine', label: "Valentine's Day", when: '7 to 15 February', file: 'valentine.png' },
    { key: 'easter', label: 'Easter', when: 'Good Friday to Easter Monday', file: 'easter.png' },
    { key: 'eid', label: 'Eid', when: 'Eid al-Fitr and Eid al-Adha', file: 'eid.png' },
    { key: 'democracy', label: 'Democracy Day', when: '10 to 13 June', file: 'nigeria.png' },
    { key: 'independence', label: 'Independence Day', when: '28 September to 3 October', file: 'nigeria.png' }
  ];
  function easter(y) { /* Western Easter Sunday (Meeus/Jones/Butcher) */
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, mo - 1, da);
  }
  function hijri(d) { /* [month, day] in the Islamic calendar, or null when the browser cannot tell */
    try {
      var parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric' }).formatToParts(d), o = {};
      parts.forEach(function (p) { if (p.type === 'month' || p.type === 'day') o[p.type] = +p.value; });
      return o.month && o.day ? [o.month, o.day] : null;
    } catch (e) { return null; }
  }
  function active(k, d) {
    var m = d.getMonth() + 1, day = d.getDate(), y = d.getFullYear();
    if (k === 'christmas') return m === 12 && day <= 26;
    if (k === 'newyear') return (m === 12 && day >= 27) || (m === 1 && day <= 3);
    if (k === 'valentine') return m === 2 && day >= 7 && day <= 15;
    if (k === 'democracy') return m === 6 && day >= 10 && day <= 13;
    if (k === 'independence') return (m === 9 && day >= 28) || (m === 10 && day <= 3);
    if (k === 'easter') { var e = easter(y), t = new Date(y, m - 1, day).getTime(), s = e.getTime(); return t >= s - 2 * 864e5 && t <= s + 864e5; }
    if (k === 'eid') { var h = hijri(d); return !!h && ((h[0] === 10 && h[1] <= 3) || (h[0] === 12 && h[1] >= 9 && h[1] <= 12)); }
    return false;
  }
  var Season = {
    list: LIST,
    base: function () { var sc = document.querySelector('script[src*="js/season.js"]'); return sc ? sc.src.replace(/js\/season\.js.*$/, 'brand/season/') : 'assets/brand/season/'; },
    current: function (date) {
      var s = (window.Store && window.Store.settings && window.Store.settings().logoSeason) || 'auto';
      if (s === 'none') return null;
      var q = (location.search.match(/[?&]season=([a-z]+)/) || [])[1]; /* preview: ?season=easter */
      if (q) s = q;
      if (s !== 'auto') return LIST.filter(function (x) { return x.key === s; })[0] || null;
      var d = date || new Date();
      return LIST.filter(function (x) { return active(x.key, d); })[0] || null;
    },
    src: function (item) { return Season.base() + item.file; }
  };
  window.Season = Season;
})();
