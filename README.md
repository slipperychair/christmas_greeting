# Christmas Wish Website

A standalone, responsive Christmas greeting experience.

## Run locally
Open `index.html` in a modern browser. For the most reliable local development, run a static server from this folder, for example:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Experience flow
1. Visitor enters their name on the glass welcome screen.
2. A gift box appears for 5 seconds (it stirs at 2.3s, the lid lifts at 3.2s, light floods the screen) and opens automatically.
3. The personalised Christmas greeting is revealed at 5.0s.
4. The greeting remains silent; background music is currently disabled.

## Notes
- Background music has been removed for now; the experience is intentionally silent.
- Anime.js is loaded from a CDN for the greeting reveal. If the CDN is unavailable, the core experience still works with CSS transitions.
- Typography is Jost Variable, self-hosted in `fonts/` (no Google Fonts request). Anime.js still loads from a CDN and needs a connection.
- The star field (`#stars`) and snowfall (`#snow`) are Canvas layers drawn from pre-rendered sprites in one animation loop. The refined scene uses up to 760 stars and 920 snow particles, with depth-based falling speeds and drift. Snow is layered behind the interface so it remains visible without obscuring text.
- Loading timings are the `LOADING_MS`, `STIR_AT` and `OPEN_AT` constants at the top of `script.js`.
- The greeting scene includes a custom animated sleigh illustration with reins, alongside the reindeer and star decorations. The gift box is a CSS 3D cube (faces, lid, bow and ribbons are plain HTML/SVG, sized in `em` from `.gift-stage`). Keep any element with `mix-blend-mode` or `filter` outside the 3D box, or the browser flattens it.
- Colours: orange-yellow `#F2AD3C`, grayish lavender `#AAA2BD`, carmine red `#A92F4B`, dusky green `#637D5E`.
