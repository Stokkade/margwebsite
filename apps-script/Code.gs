/**
 * Phương & Tân wedding invitation — RSVP backend (Google Apps Script web app)
 * Bound to your Google Sheet (Extensions ▸ Apps Script). Deploy as: Web app ▸ Execute as "Me" ▸ Who has access "Anyone".
 *
 * Tabs used:
 *   "RSVP"       – created automatically; one row per guest (a second submission from the same link updates the row).
 *   "Khách mời"  – your guest list. Needs the headers "Tên khách mời" and "Mã link";
 *                  if it also has "Xác nhận" and "Số người đi cùng", they are filled in automatically.
 */
var RSVP_SHEET   = 'RSVP';
var GUEST_SHEET  = 'Khách mời';
var SECRET       = '';   // optional: same value as rsvpToken in config.js

var RSVP_HEADERS = ['Thời gian', 'Mã link', 'Khách mời (theo link)', 'Họ', 'Tên', 'Tham dự', 'Đi cùng người thân', 'Số người đi cùng'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var d = JSON.parse((e.postData && e.postData.contents) || '{}');
    if (SECRET && d.token !== SECRET) return json_({ ok: false, error: 'forbidden' });
    if (!d.ho || !d.ten || !d.attending) return json_({ ok: false, error: 'missing fields' });

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(RSVP_SHEET) || ss.insertSheet(RSVP_SHEET);
    if (sh.getLastRow() === 0) {
      sh.appendRow(RSVP_HEADERS);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, RSVP_HEADERS.length).setFontWeight('bold');
    }
    var row = [new Date(), clean_(d.slug), clean_(d.guestName), clean_(d.ho), clean_(d.ten),
               clean_(d.attending), clean_(d.withRelatives), clean_(d.companions)];

    // same personal link -> update that guest's row instead of adding a duplicate
    var target = 0;
    if (d.slug && sh.getLastRow() > 1) {
      var slugs = sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues();
      for (var i = slugs.length - 1; i >= 0; i--) if (String(slugs[i][0]) === String(d.slug)) { target = i + 2; break; }
    }
    if (target) sh.getRange(target, 1, 1, row.length).setValues([row]); else sh.appendRow(row);

    updateGuestList_(ss, d);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/** GET ?action=guests  ->  { "nguyen-minh-anh": "Nguyễn Minh Anh", ... }  (so guests.json can live in the Sheet) */
function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'guests') {
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(GUEST_SHEET);
    var out = {};
    if (sh && sh.getLastRow() > 1) {
      var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var iName = head.indexOf('Tên khách mời'), iSlug = head.indexOf('Mã link');
      if (iName > -1 && iSlug > -1) {
        sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues().forEach(function (r) {
          if (r[iSlug] && r[iName]) out[String(r[iSlug]).toLowerCase()] = String(r[iName]);
        });
      }
    }
    return json_(out);
  }
  return json_({ ok: true, service: 'wedding-rsvp' });
}

function updateGuestList_(ss, d) {
  var sh = ss.getSheetByName(GUEST_SHEET);
  if (!sh || !d.slug || sh.getLastRow() < 2) return;
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var iSlug = head.indexOf('Mã link'), iStatus = head.indexOf('Xác nhận'), iNum = head.indexOf('Số người đi cùng');
  if (iSlug < 0) return;
  var slugs = sh.getRange(2, iSlug + 1, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < slugs.length; i++) {
    if (String(slugs[i][0]).toLowerCase() === String(d.slug).toLowerCase()) {
      var attending = /^có/i.test(d.attending) ? 'Tham dự' : 'Không tham dự';
      if (iStatus > -1) sh.getRange(i + 2, iStatus + 1).setValue(attending);
      if (iNum > -1) sh.getRange(i + 2, iNum + 1).setValue(attending === 'Tham dự' ? (Number(d.companions) || 0) : 0);
      return;
    }
  }
}

function clean_(v) {                       // trim + neutralise spreadsheet formulas
  v = String(v == null ? '' : v).trim().slice(0, 300);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- run these once from the Apps Script editor (Run ▸ pick the function) ---------- */

/** Run this FIRST: it triggers Google's permission prompt (a web app can't write to the Sheet until you approve). */
function authorize() {
  SpreadsheetApp.getActiveSpreadsheet().getName();
  LockService.getScriptLock();
  Logger.log('Authorized ✔  – now Deploy ▸ Manage deployments ▸ Edit ▸ New version.');
}

/** Simulates a guest submission. Check the "RSVP" tab afterwards (and Executions ▸ Logs). */
function testRsvp() {
  var res = doPost({ postData: { contents: JSON.stringify({
    token: SECRET, slug: 'test-khach', guestName: 'Khách Thử', ho: 'Khách', ten: 'Thử',
    attending: 'Có, mình sẽ tham dự', withRelatives: 'Có', companions: '1' }) } });
  Logger.log(res.getContent());   // expect {"ok":true}
}
