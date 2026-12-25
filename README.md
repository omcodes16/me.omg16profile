# Om Giri Goswami — Portfolio

Personal portfolio for Om Giri Goswami (B.Tech CSE, JEC Jabalpur, Class of 2029), built with plain HTML, CSS, and JavaScript. No bundler or framework required.

- Live site: https://omgirigoswami.vercel.app
- GitHub: https://github.com/omcodes16
- LinkedIn: https://linkedin.com/in/omgirigoswami
- Resume: [`OmGiri_CV.pdf`](./OmGiri_CV.pdf)

## What's inside

- **Interactive 3D book** on the hero section with 10 custom spreads (profile, projects, semester roadmap, skills, achievements, contact). Supports drag/swipe, corner clicks, arrow keys (`←`, `→`, `Home`, `End`), auto-flip, multi-page jumps, and optional flip sound effects.
- **Opening 3D book animation** with continuous spine-hinged cover, 4 double-sided flipping leaves, Folio Map + Polaroid pop-up spread, and soft-feathered parting curtain reveal. Runs on first visit and skips automatically on repeat visits or when `prefers-reduced-motion` is enabled. Append `?intro=1` to preview it again, or `?fps=1` to show a frame-rate HUD.
- **Filterable projects** (`All`, `Web & AI`, `Robotics`), clickable semester tracker modal (Sem 1–8), Build & Hackathon photo gallery with lightbox zoom, certificate lightbox, sliding active navbar indicator matching section order, and a section rail on desktop.
- **Inline vintage 6/8 ballad toggle** built with the Web Audio API (Rhodes chords, upright bass, bell melody with echo, brushed snare, off by default, zero redirects). Can be replaced with any licensed MP3 file via `profile.musicUrl` in `data.js`.
- **Contact form** ready for Web3Forms, with a `mailto:` fallback and one-click email copy until an access key is configured.

## Project structure

```text
.
├── index.html          # Page markup, 3D intro book, gallery, modals, SEO tags
├── style.css           # Refined editorial palette, 3D book, layout, responsive rules
├── data.js             # Single source of truth for profile, story, projects, skills, awards
├── app.js              # Intro timeline, flipbook engine, filters, modals, inline synth audio
├── images/             # Profile photo, project previews, and optimized gallery JPEGs
├── cert-*.png          # Certificate images
├── certificate.png     # CodeKumbh 2.0 certificate
└── OmGiri_CV.pdf       # Resume PDF
```

## Updating content

All site content lives in [`data.js`](./data.js):

- **Project screenshots**: replace placeholder files inside `images/` (`eco.jpg`, `rentz.jpg`).
- **Story & semester notes**: edit `profile.storyPlaceholder` and the `note` fields in `semesters`.
- **Contact form**: paste a key into `profile.web3formsAccessKey` to enable inline submissions through Web3Forms.
- **Custom audio track**: set `profile.musicUrl` (for example, `'./audio/i-think-they-call-this-love.mp3'`) to play a licensed MP3 inline in place of the built-in 6/8 synth loop.

## Running locally

Serve the directory over HTTP so relative paths and browser storage work as expected:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.
