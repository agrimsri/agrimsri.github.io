# Agrim Srivastava - Portfolio

Static, dependency-light portfolio site built with GSAP and responsive typography. The design features a continuous narrative scroll across systems, projects, research, and technical background.

## Live Site

Published via GitHub Pages: [https://agrimsri.github.io](https://agrimsri.github.io)

## Local Preview

Open `index.html` directly in any modern browser, or run a local static server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Architecture & Design Notes

- One self-contained `index.html`: inline CSS and vanilla JS, no build step, no dependencies.
- Dark-first with a light theme. Both are CSS variable sets on `[data-theme]`; the choice follows the system setting and is saved in `localStorage`.
- Type: Instrument Serif (display), DM Sans (body), DM Mono (labels).
- Hero headline is drawn on a canvas with a slow glass shimmer and a cursor-lit letter effect. It falls back to plain text on touch devices, narrow screens, and with reduced motion, and its loop only runs while on screen.
- Motion is limited to scroll reveals, hover transitions, and the mobile drawer. `prefers-reduced-motion` turns it all off.
- Accessible: skip link, semantic landmarks, visible focus, 44px touch targets, inert drawer that closes on Esc.
