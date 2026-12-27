/* Thiệp cưới Phương & Tân — invitation.js
 * 1) Personalization: slug -> guest name   (?slug=nguyen-minh-anh | #nguyen-minh-anh | /nguyen-minh-anh | <body data-guest="...">)
 * 2) RSVP: validates the form and POSTs it to a Google Apps Script web app that writes to Google Sheets (see README).
 * Settings live in config.js (window.SITE_CONFIG).
 */
(function () {
  'use strict';
  var CFG = Object.assign({ guestsUrl: 'guests.json', rsvpEndpoint: '', rsvpToken: '' }, window.SITE_CONFIG || {});
  var HONORIFICS = ['anh', 'chị', 'bạn', 'cô', 'chú', 'bác', 'em', 'ông', 'bà', 'thầy'];
  var guestName = '';
  function byId(id) { return document.getElementById(id); }

  function getSlug() {
    var q = new URLSearchParams(location.search);
    var s = q.get('slug') || q.get('name') || q.get('g') || location.hash.slice(1);
    if (!s) {
      var last = location.pathname.split('/').filter(Boolean).pop() || '';
      if (last && !/^(index|404)(\.html?)?$/i.test(last)) s = last.replace(/\.html?$/i, '');
    }
    try { s = decodeURIComponent(s || ''); } catch (e) { s = s || ''; }
    s = s.trim().toLowerCase();
    return /^rsvp(-form)?$/.test(s) ? '' : s;
  }
  function prettify(slug) {
    return slug.replace(/[-_+]+/g, ' ').trim().replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toUpperCase(); });
  }
  function applyGuest(name) {
    guestName = name || '';
    var guest = byId('guest'), pron = byId('pron');
    if (!name) { guest.textContent = 'bạn'; pron.textContent = 'bạn'; return; }
    guest.textContent = name;
    var parts = name.split(/\s+/), first = parts[0].toLowerCase(), has = HONORIFICS.indexOf(first) > -1;
    pron.textContent = has ? first : 'bạn';
    if (has) parts.shift();
    if (parts.length > 1 && !byId('ho').value) {
      byId('ho').value = parts.slice(0, -1).join(' ');
      byId('ten').value = parts[parts.length - 1];
    }
    document.title = 'Thiệp cưới Phương & Tân – ' + name;
  }
  function loadGuests(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function personalize() {
    var baked = document.body.getAttribute('data-guest');
    if (baked) return applyGuest(baked);
    var slug = getSlug();
    if (!slug) return applyGuest('');
    if (window.GUESTS) return applyGuest(window.GUESTS[slug] || prettify(slug));
    loadGuests(CFG.guestsUrl)
      .catch(function () { return CFG.guestsUrl !== 'guests.json' ? loadGuests('guests.json') : {}; })
      .then(function (map) { applyGuest(map[slug] || prettify(slug)); })
      .catch(function () { applyGuest(prettify(slug)); });   // works even without guests.json (names lose accents)
  }

  function showError(msg) { var e = byId('err'); e.textContent = msg; e.hidden = !msg; }
  function done() { byId('f').style.display = 'none'; byId('ok').style.display = 'block'; }

  function submit(e) {
    e.preventDefault();
    var v = function (id) { return byId(id).value.trim(); };
    showError('');
    if (v('hp')) return done();                                   // honeypot: bots fill this hidden field
    if (!v('ho') || !v('ten') || !v('att')) return showError('Vui lòng điền Họ, Tên và cho biết bạn có tham dự không.');
    var data = {
      token: CFG.rsvpToken || '',
      time: new Date().toISOString(),
      slug: getSlug(),
      guestName: guestName,
      ho: v('ho'), ten: v('ten'),
      attending: v('att'), withRelatives: v('with'), companions: v('num')
    };
    if (!CFG.rsvpEndpoint) { if (window.console) console.warn('RSVP demo mode: set rsvpEndpoint in config.js', data); return done(); }
    var btn = byId('send'), label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Đang gửi…';
    function restore() { btn.disabled = false; btn.textContent = label; }
    function post(mode) {
      return fetch(CFG.rsvpEndpoint, { method: 'POST', mode: mode, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
    }
    post('cors')                                                   // normal request: lets us read Apps Script's answer
      .then(function (r) { return r.text(); })
      .then(function (t) {
        var j = null; try { j = JSON.parse(t); } catch (x) {}
        if (j && j.ok) return done();
        if (window.console) console.error('RSVP rejected by Apps Script:', t.slice(0, 300));
        throw { server: (j && j.error) || 'phản hồi không hợp lệ – kiểm tra quyền truy cập "Anyone" và phiên bản triển khai Apps Script' };
      })
      .catch(function (err) {
        if (err && err.server) { restore(); return showError('Lỗi từ Google Sheets: ' + err.server); }
        if (window.console) console.warn('Could not read the reply (CORS/network); sending once more without reading it.', err);
        post('no-cors').then(done).catch(function () {
          restore(); showError('Chưa gửi được, vui lòng kiểm tra mạng và thử lại.');
        });
      });
  }

  function init() {
    document.querySelectorAll('[data-go]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); byId('rsvp').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    });
    byId('f').addEventListener('submit', submit);
    personalize();
    window.addEventListener('hashchange', personalize);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
