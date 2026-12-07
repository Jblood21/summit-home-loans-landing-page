# Summit Home Loans website | Current build

**Snapshot:** December 7, 2026 · private preview version 43 · source revision `745ab956ec0da4ae2ef41e7ced0223057ffd86ef`.

This is the current **redesigned private preview**, not the retiring public website. The 232 files in `dist/` were matched byte-for-byte against the deployed preview archive (excluding the host-specific deployment manifest). The ZIP does not change or publish the site.

## See the site locally

1. Download and unzip this entire package. Open a terminal in this folder, not inside `dist/`.
2. Run `python -m http.server 4173 --bind 127.0.0.1 --directory dist` (Windows: use `py` if `python` is not recognized).
3. Open `http://127.0.0.1:4173/`. Use HTTP, not a double-click on `index.html`; root-relative links and JavaScript modules need the site root.

`dist/` can be served as-is in a private static environment. There is no framework install or build step. Internet access is only needed when you choose to follow an external link or play external videos. Local assets and tools are inside the package. The exported HTML retains the preview's noindex directives and content security policies.

## What’s inside

- **`dist/`**: complete deployed static site, including 125 HTML pages, all CSS/JavaScript, local logos/fonts/images, video and poster, five printable PDFs, all routes and anchors, and sitemap files. Includes historical comparison pages on separate paths; do not use them as production designs.
- **`content/`**: structured loan, area, and advisor data used by selected generation scripts.
- **`scripts/`**: original generators, migration helpers and automated checks. Some generation helpers were created for one pass; they are not a clean-room full-site build. Do not run them as a group over the current site.
- **`variants/`**: earlier design experiments, not authoritative.
- **`SHA256-STATIC-SITE.txt`**: one SHA-256 hash per file of the static snapshot.

Upload the separate **Summit-Website-Claude-Handoff.zip** alongside this one and start Claude with `CLAUDE-START-HERE.txt`. If recreating without new requirements, preserve the current HTML, routes, actions and branded assets first, then change only what Alan approves.


Latest features: The quote wizard shows the current step and 0%, 33%, 67%, or 100% completion. The native FICO dropdown uses 780+, 760–779, 740–759, 720–739, 700–719, 680–699, 660–679, 640–659, 620–639, 600–619, and 599 & below, with Not sure available. The selected range prints as an assumption and does not change hypothetical prices. City guides retain all original places and add 18 official-source stops across 15 guides. “Places to get to know” opens details in the current page, with an optional official-source link in a separate tab. With JavaScript off, use the inline details. Utility, school and public-service links are separate. If regenerating city guides, rerun scripts/install-summit-city-places.py after the guide generator.
