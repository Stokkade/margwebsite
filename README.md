# Thiệp cưới Phương & Tân — wedding invitation site

A static, personalized invitation page (no build step). Each guest gets their own link, and RSVPs are written to **Google Sheets** through a small Google Apps Script web app.

```
index.html / 404.html     the page (404.html is a copy, so clean links like /nguyen-minh-anh work on GitHub Pages)
style.css                 all styling; photo placement variables are at the top
invitation.js             personalization (slug -> name) + RSVP submit
config.js                 ★ the only file you need to edit (endpoint URLs)
guests.json               slug -> full name (generated)
assets/                   replaceable photos / lettering (see below)
data/guests.csv           guest list (name, slug)   ·   data/invitation_links.csv  generated links
apps-script/Code.gs       backend for Google Sheets
tools/build_guests.py     guests.csv -> guests.json + links
.github/workflows/pages.yml   auto-deploy to GitHub Pages
```

## 1. Publish on GitHub Pages
1. Create a repo and push this folder to the `main` branch.
2. Repo ▸ **Settings ▸ Pages ▸ Build and deployment ▸ Source: GitHub Actions**. Every push to `main` now deploys the site to `https://<user>.github.io/<repo>/`.

## 2. Connect RSVP to Google Sheets
1. Create (or open) a Google Sheet. For the best integration add a tab **`Khách mời`** with the columns `Tên khách mời`, `Mã link` (slug) and optionally `Xác nhận`, `Số người đi cùng` — the same layout as the guest-list sheet.
2. In the Sheet: **Extensions ▸ Apps Script**, replace the contents with `apps-script/Code.gs`, save.
3. **Deploy ▸ New deployment ▸ type: Web app** — *Execute as:* **Me**, *Who has access:* **Anyone** — Deploy, authorise, and copy the **Web app URL** (`https://script.google.com/macros/s/…/exec`).
4. Paste that URL into `config.js` → `rsvpEndpoint`, commit and push.

What happens when a guest submits: a row is added to the **`RSVP`** tab (created automatically); submitting again from the same personal link *updates* that guest's row; and, if present, the `Xác nhận` / `Số người đi cùng` cells in `Khách mời` are filled in.
Optional: set `SECRET` in `Code.gs` and the same value as `rsvpToken` in `config.js` to reject random posts. After editing `Code.gs` you must **Deploy ▸ Manage deployments ▸ Edit ▸ New version**.

*Why Apps Script and not the raw Sheets API?* The Sheets REST API needs OAuth / a service-account key, which can't be hidden in a static site. The Apps Script web app is the standard keyless way to let a public page append to a Sheet.

### If nothing shows up in the Sheet
1. In Apps Script run **`authorize`** once (approve the permissions), then **`testRsvp`** — a row `Khách Thử` should appear in the `RSVP` tab. If it doesn't, the script isn't bound to this Sheet (open it from *Extensions ▸ Apps Script* inside the Sheet).
2. After any change to `Code.gs`: **Deploy ▸ Manage deployments ▸ ✏️ Edit ▸ Version: New version ▸ Deploy**. The URL stays the same; the old code keeps running until you do this.
3. Deployment must be *Execute as: Me* and *Who has access: Anyone*. Open the `/exec` URL in a private window — you should see `{"ok":true,"service":"wedding-rsvp"}`.
4. On the site, open DevTools ▸ Console and submit: the form now shows Google's error text on screen (e.g. `forbidden` = `rsvpToken` doesn't match `SECRET`) and logs details to the console.
5. Apps Script ▸ **Executions** lists every request that reached the script, with its error.
6. Hard-refresh the site (Ctrl/Cmd+Shift+R) after pushing — GitHub Pages and browsers cache `config.js`.

## 3. Personal links
Guests are identified by a slug. All of these work:

| Link | Notes |
|---|---|
| `https://<user>.github.io/<repo>/nguyen-minh-anh` | clean links (GitHub Pages serves `404.html`, which is the same page) |
| `…/index.html?slug=nguyen-minh-anh` | works on any host |
| `…/index.html#nguyen-minh-anh` | works on any host |

To change the guest list: edit `data/guests.csv`, then run
`python3 tools/build_guests.py https://<user>.github.io/<repo>` → updates `guests.json` and `data/invitation_links.csv` (paste the links into your Sheet / messages).
Or keep names in the Sheet and set `guestsUrl` in `config.js` to `<Web app URL>?action=guests` (falls back to `guests.json` if unreachable).

## 4. Replacing photos
Swap the files in `assets/` (keep the names). If a new photo is framed differently, tune its three numbers at the top of `style.css` (photo width on the 1920px design canvas, left/top offset).

| File | Where |
|---|---|
| `hero.jpg` | hero background (a dark tint `--shade` is applied in CSS) |
| `monogram-tp.png` | TP monogram (transparent PNG) |
| `names-phuong-tan.png` | "Phương & Tân" script |
| `family-bride.jpg` / `family-groom.jpg` | Nhà Gái / Nhà Trai photos |
| `name-le-thuy-phuong.png` / `name-nguyen-van-tan.png` | family-name scripts (transparent PNG) |

The Google Maps button is the `id="maplink"` anchor in `index.html` / `404.html` — replace its `href` with the exact venue link (keep both files in sync).

## Local preview
`python3 -m http.server 8000` and open `http://localhost:8000/?slug=nguyen-minh-anh` (opening the file directly won't load `guests.json`).
