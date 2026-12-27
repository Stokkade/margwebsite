/* Site settings — edit this file only (no need to touch the other code). */
window.SITE_CONFIG = {
  // 1) RSVP -> Google Sheets. Paste the Web app URL of your deployed Apps Script (see README, step 2). Leave '' to run in demo mode.
  rsvpEndpoint: '',
  // Optional shared secret; must match SECRET in apps-script/Code.gs (leave '' if you didn't set one).
  rsvpToken: https://script.google.com/macros/s/AKfycbx9SCITQZLUE9sF16EtP6MkYD4cCv_XGbIX0BcKLvLKox1wYeW1_pRcNoyrEWWE4AB8/exec '',
  // 2) Where guest names come from. 'guests.json' (static file, fast) or your Apps Script URL + '?action=guests' (always in sync with the Sheet).
  guestsUrl: 'guests.json'
};
