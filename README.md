# tiny-recursive-models-battery-health
Master's thesis on recursive Transformer models for battery state-of-health estimation and forecasting, with presentation slides and model refinement demos.

## Project website

[Open the project website](https://leonardschick.github.io/tiny-recursive-models-battery-health/)

The site brings together the thesis, presentation and three recorded model demonstrations. Both PDFs can be read in the browser with page navigation, zoom and fullscreen controls. Videos are hosted alongside the site.

## Included material

- `assets/documents/thesis.pdf`: the published thesis from [GUPEA](https://hdl.handle.net/2077/93321).
- `assets/documents/presentation.pdf`: the master's thesis presentation.
- `assets/videos/`: three prediction and refinement demonstrations.
- `index.html`, `styles.css`, `app.js`: the static project website.
- `assets/vendor/pdfjs/`: PDF.js 5.6.205 and its supporting assets, distributed under the included Apache 2.0 license.

This repository contains the public presentation material and website. Model implementations, training code, weights and datasets are kept separately.

## Local preview

Run `python3 -m http.server 8765` in this directory, then open `http://localhost:8765`.

## GitHub Pages

Publish from the `main` branch and `/ (root)` directory. The `.nojekyll` file lets GitHub serve the static files directly. All website asset paths are relative so the site works under its repository URL.
