# WYLDCUT MEDIA — Director's Cut / Motion Study 003

Titan-inspired original homepage for WYLDCUT MEDIA, a Production House | Advertising Agency. A static, GitHub Pages-compatible project, not a production CMS.

## Run
`python -m http.server 8000` at repository root; visit http://localhost:8000/. An HTTP server is required for local ES-module loading.

## Motion architecture
- Self-hosted GSAP 3.15.1 + ScrollTrigger, with native interpolated fallback and CSS sticky scenes.
- Self-hosted Three.js r170 (MIT; retrieved from the account's Kronos repository). Procedural lens barrel, nine aperture blades, optical elements, exploded assembly, film planes, environment lighting, camera paths, and pointer/touch input.
- One WebGL renderer reused across three scenes; adaptive pixel ratio, CSS fallback, context-loss handling, and offscreen suspension.
- GPU-rendered point cloud transforms into the supplied WYLDCUT wordmark. Logo traced into SVG.
- Motion toggle and prefers-reduced-motion support. Responsive camera framing and touch portfolio controls.
- Image-filled opening logo with optional muted stock video, full-screen reveal, split showreel expansion, perspective portfolio, stacked services, optical journey, process reveal, animated CTA and particle finale.
- Menu, project dialogs, concept montage and draft enquiry form.

## Sources and assets
Titan Studios (https://titanstudios.vercel.app/) is the primary presentation reference; Kronos and Igloo inform interaction and rendering techniques. No reference site branding or source code was copied into the page. The Three.js distribution is used with its retained MIT header; GSAP files retain their standard-license headers.
Illustrative photography: Pexels (photo IDs 8088381, 38058993, 40680178) and Unsplash. Optional stock footage: Ron Lach, Pexels video 9810801, https://www.pexels.com/video/a-cameraman-taking-the-movie-scene-9810801/ . The download endpoint is not verified for embedded playback; poster imagery and an image montage provide fallbacks. No assets are represented as WYLDCUT client work.
The enquiry form downloads a local draft; no email, CMS or backend is connected.

## GitHub Pages
Settings → Pages → Deploy from a branch → main → /(root). Private repositories require eligible plan. Expected project URL: https://ryomensukuna25.github.io/WYLDCUT-MEDIA/. Deployment is not guaranteed by a source commit.

## Verification
JavaScript parsed successfully before committing. The browser, live stock asset delivery and GPU performance require validation. The previous motion study's style.css and motion.js remain in the repository as legacy files; the new homepage loads director.css, director.js and scene.js.
