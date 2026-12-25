# Om Giri Goswami — Portfolio

Personal portfolio for Om Giri Goswami (B.Tech CSE, JEC Jabalpur, Class of 2029), built with plain HTML, CSS, and JavaScript. No bundler or framework required.

- Live site: https://omgirigoswami.vercel.app
- GitHub: https://github.com/omcodes16
- LinkedIn: https://linkedin.com/in/omgirigoswami
- Resume: [`OmGiri_CV.pdf`](./OmGiri_CV.pdf)

## What's inside

- **Interactive 3D book** on the hero section with 10 custom spreads (profile, projects, semester roadmap, skills, achievements, contact). Supports drag/swipe, corner clicks, arrow keys (`←`, `→`, `Home`, `End`), auto-flip, multi-page jumps, and optional flip sound effects.
- **Opening cover animation** that runs on first visit and skips automatically on repeat visits or when `prefers-reduced-motion` is enabled. Append `?intro=1` to preview it again, or `?fps=1` to show a frame-rate HUD.
- **Filterable projects** (`All`, `Web & AI`, `Robotics`), clickable semester tracker modal, certificate lightbox, sliding active navbar indicator, and a section rail on desktop.
- **Optional Lo-Fi audio toggle** built with the Web Audio API (off by default). Can be replaced with any MP3 file via `data.js`.
- **Contact form** ready for Web3Forms, with a `mailto:` fallback and one-click email copy until an access key is configured.

## Project structure

```text
.
├── index.html          # Page markup, intro overlay, book container, modals
├── style.css           # Layout, theme variables, animations, responsive rules
├── data.js             # Single source of truth for profile, projects, skills, awards
├── app.js              # Intro timeline, flipbook engine, filters, modals, audio
├── images/             # Profile photo and project preview images
├── cert-*.png          # Certificate images
├── winning-moment.png  # CodeKumbh 2.0 photo
├── certificate.png     # CodeKumbh 2.0 certificate
└── OmGiri_CV.pdf       # Resume PDF
```

## Updating content

All site content lives in [`data.js`](./data.js):

- **Project screenshots**: replace placeholder files inside `images/` (`weathergpt.jpg`, `eco.jpg`, `rentz.jpg`).
- **Story & semester notes**: fill in `profile.storyPlaceholder` and the `note` fields in `semesters`.
- **Contact form**: paste a key into `profile.web3formsAccessKey` to enable inline submissions through Web3Forms.
- **Custom background track**: set `profile.musicUrl` (for example, `'./audio/track.mp3'`) to override the built-in lo-fi loop.

## Running locally

Serve the directory over HTTP so relative paths and browser storage work as expected:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.
