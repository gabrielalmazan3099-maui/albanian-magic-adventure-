# 🦅 Albanian Magic Adventure 🏖️

A small Albanian word game for kids: pick a magical friend, tap words to hear
them, draw, and play a matching game. Everything runs in the browser with no
network, no accounts and no tracking.

## Get it on a phone

**Option A — GitHub Pages (recommended, gives a real home-screen app).**

1. In this repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Merge this branch into `main`. The `Deploy to GitHub Pages` workflow publishes
   the site and prints the URL in its summary. It will be:
   `https://gabrielalmazan3099-maui.github.io/albanian-magic-adventure-/`
3. Open that URL on the phone → **Share → Add to Home Screen** (iOS) or
   **⋮ → Add to Home screen / Install app** (Android).

Once it has been opened online a single time, it works with no signal at all —
the service worker keeps a copy on the device. Good for planes, cars and
anywhere without coverage.

**Option B — no hosting.** Copy `index.html` to the phone and open it. Every
feature works except offline caching, which browsers only allow over `http(s)`.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole app — markup, styles and logic, no external assets |
| `sw.js` | Service worker; precaches the app so it runs offline |
| `manifest.webmanifest` | Makes it installable as a home-screen app |
| `icon.svg` | Home-screen icon (Android, desktop) |
| `apple-touch-icon.png` | Home-screen icon (iOS, which ignores SVG) |
| `tools/make_icon.py` | Regenerates the PNG icon from the SVG's shapes |
| `.github/workflows/pages.yml` | Publishes the site on every push to `main` |

## Development

There is no build step. Serve the folder and open it:

```sh
npx http-server -p 8099 -c-1 .
```

A service worker will not update while an old one is running — use a private
window, or DevTools → Application → Service Workers → *Update on reload*.

After editing `icon.svg`, regenerate the iOS icon so the two stay in sync:

```sh
python3 tools/make_icon.py
```

Bump `CACHE` in `sw.js` whenever you change `index.html`, otherwise returning
visitors keep the cached copy.
