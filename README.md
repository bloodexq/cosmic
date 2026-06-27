# THE UNIVERSE — An Interstellar Voyage

A cinematic, scroll-driven single-page site: a journey from the birth of the
universe through galaxies, nebulae, a black hole crossing, exoplanets, dark
matter, and humanity's future in space. Pure HTML/CSS/JS — no build step,
no dependencies beyond two Google Fonts and the browser's own Canvas API.

## Files

- `index.html` — page structure and all seven chapters
- `style.css` — design tokens, glassmorphism UI, chapter layout, responsive rules
- `cosmos-engine.js` — the persistent canvas: starfield, nebula, galaxy, black hole
- `main.js` — scroll choreography, intro sequence, nav, audio, interactivity
- `.nojekyll` — tells GitHub Pages not to run Jekyll over the files

## Deploying to GitHub Pages

1. Create a new GitHub repository (or use an existing one).
2. Push these files to the repository **root** (or to a `/docs` folder —
   either works, see step 4):

   ```bash
   git init
   git add .
   git commit -m "Initial commit: cosmic voyage site"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

3. On GitHub, go to your repository's **Settings → Pages**.
4. Under "Build and deployment," set **Source** to "Deploy from a branch,"
   choose the `main` branch, and select either `/ (root)` or `/docs` —
   whichever folder you pushed the files into.
5. Save. GitHub will give you a URL shortly, typically:

   ```
   https://<your-username>.github.io/<your-repo>/
   ```

   First deploys can take a minute or two to go live.

No further configuration is needed — every asset reference in this project
is a relative path or an external CDN/font link, so it works correctly both
at a domain root and at a `username.github.io/repo-name/` subpath.

## Local preview

Any static file server works, e.g.:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Notes

- Respects `prefers-reduced-motion` (cuts most animation, disables shooting stars).
- Ambient audio is opt-in (top-right toggle) and built with the Web Audio API —
  no audio files to host.
- Tested across desktop and mobile viewport sizes.
