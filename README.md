# bitwraith21 site

A small, static site for four tools: OBS Control Toolkit, Station Pilot, IMAGELOCAL for Excel, and LAN Lens.

Each project has its own page and an interactive Three.js scene. The homepage arranges the four projects as a 3D index.

## Pages

| Page | Purpose |
| --- | --- |
| `index.html` | Studio index with the interactive 3D collection |
| `obs-controls-toolkit.html` | OBS Control Toolkit |
| `station-pilot.html` | Station Pilot |
| `IMAGELOCAL-Excel-Addin.html` | IMAGELOCAL for Excel |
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
- `assets/js/*-scene.js` — the five scenes
- `assets/js/textures.js` — procedural Canvas textures and screens
- `assets/vendor/three/` — vendored Three.js and the two addons used
- `assets/fonts/` — Instrument Sans and Instrument Serif
- `assets/og*.jpg` — social preview cards for the homepage and each project
- `assets/css/site.css` and the scene modules are linked with a cache-busting version (`?v=20261127-theme`); bump it in the HTML and scene imports when changing shared assets.

Three.js is MIT licensed; the font files are under the SIL Open Font License. Their license files live beside the assets. There is no analytics, tracking, or third-party runtime request.

## Deployment

`.github/workflows/static.yml` publishes the repository root to GitHub Pages on pushes to `main`.

Every page works without the 3D scene as long as JavaScript is available; if WebGL is unavailable, the stage shows a written fallback. If JavaScript is unavailable entirely, the `<noscript>` fallback for each stage is shown.
