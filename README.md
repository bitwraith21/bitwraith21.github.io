# bitwraith21 site

A small, static site for five tools: OBS Control Toolkit, Station Pilot, IMAGELOCAL for Excel, SpellNumber for Excel, and LAN Lens.

Each project has its own page and an interactive Three.js scene. The homepage arranges the five projects as a 3D index.

## Pages

| Page | Purpose |
| --- | --- |
| `index.html` | Studio index with the interactive 3D collection |
| `obs-controls-toolkit.html` | OBS Control Toolkit |
| `station-pilot.html` | Station Pilot |
| `IMAGELOCAL-Excel-Addin.html` | IMAGELOCAL for Excel |
| `spellnumber-excel-add-in.html` | SpellNumber for Excel |
| `lan-lens.html` | LAN Lens |
| `privacy.html` | General website privacy policy |
| `404.html` | Custom not-found page for GitHub Pages |

## Local preview

The site uses ES modules and import maps, so serve it rather than opening the files directly:

```sh
python -m http.server 8123
```

Then open <http://127.0.0.1:8123/>. There is no build step and no runtime package manager.

## Structure

- `assets/css/site.css` — type, layout, stage styling and responsive rules
- `assets/js/stage.js` — shared Three.js stage, camera, input and render loop
- `assets/js/*-scene.js` — the six scenes
- `assets/js/textures.js` — procedural Canvas textures and screens
- `assets/vendor/three/` — vendored Three.js and the two addons used
- `assets/fonts/` — Instrument Sans and Instrument Serif
- `assets/og*.jpg` — social preview cards for the homepage and each project
- `assets/fallback-home.jpg` — static poster for the homepage stage when JavaScript or WebGL is unavailable
- `robots.txt`, `sitemap.xml` — crawl permissions and canonical page discovery
- `llms.txt`, `llms-full.txt` — concise and detailed site summaries for AI assistants and answer engines
- Shared CSS and JavaScript links use cache-busting query versions; bump the relevant versions when changing those files.

Three.js is MIT licensed; the font files are under the SIL Open Font License. Their license files live beside the assets. There is no analytics, tracking, or third-party runtime request.

## Search and AI discovery

Every indexable page has a canonical URL, an explicit robots directive, Open Graph and Twitter card metadata, and JSON-LD. The homepage includes `WebSite`, `Person`, `CollectionPage`, `ItemList` and a visible FAQ with matching `FAQPage` data. Project pages include `SoftwareApplication`, `WebPage` and `BreadcrumbList` data.

Canonical URLs and sitemap entries currently use `https://bitwraith21.github.io/`. If a custom domain is added, update the canonical, `og:url`, JSON-LD, sitemap and robots entries to match.

After deploying, submit `sitemap.xml` in Google Search Console and Bing Webmaster Tools, verify ownership, and request indexing for the homepage and each project page. AI systems can also use `llms.txt`; support for that convention varies, so normal crawlable content and structured data remain the primary signals.

## Deployment

`.github/workflows/static.yml` publishes the repository root to GitHub Pages on pushes to `main`.

Every page works without the 3D scene as long as JavaScript is available. The stages render a static poster and message from first paint, then hand over to the interactive scene only after the first WebGL frame. The poster remains in place if JavaScript or WebGL is unavailable, so no stage depends on the 3D runtime to show a usable preview.
