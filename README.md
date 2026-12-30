# Janiru Kavinda — Artist Website

A cinematic, responsive artist website built with semantic HTML, SCSS, vanilla JavaScript, and GSAP/ScrollTrigger for desktop scroll storytelling. The project is static and needs no framework, backend, or build step to run. GSAP, ScrollTrigger, and Google Fonts are loaded from CDNs; the page retains a CSS/IntersectionObserver reveal fallback if the animation scripts are unavailable.

## Run locally

Open `index.html` in a browser, or serve the project directory with any static web server. Local artist photography and artwork are stored in `assets/images/`; the fonts and GSAP scripts need an internet connection.

## Project structure

```text
index.html       Page content and semantic sections
assets/images/   Approved portraits, photography, and release artwork
assets/video/    Official video posters and approved clips
scss/style.scss  Source styles and responsive design
css/style.css    Compiled stylesheet loaded by the page
js/main.js       Navigation, motion, gallery, and page interactions
```

After editing SCSS, compile the stylesheet with Dart Sass:

```bash
npm install -g sass
sass --no-source-map scss/style.scss css/style.css
```

## Content and media

The page uses the existing local artist photographs, music artwork, and concert posters. Release metadata and upcoming event details remain placeholders until official information is confirmed; do not publish unverified dates, venues, credits, or ticket links. The streaming links currently open searches for Janiru Kavinda, not artist-owned release pages. The WhatsApp booking link is active and should only be changed when the official booking contact changes.

## Motion and accessibility

GSAP/ScrollTrigger provide parallax, image transitions, and a pinned artist-story section; Lenis adds smooth scrolling when motion is allowed. The hero loader tracks eager image/page-load completion and has a 2.5-second timeout before its curtain reveal. Three.js is dynamically loaded only when the hero enters view; CSS spotlights remain as a lightweight fallback. The story compacts for short desktop windows; mobile layouts remain non-pinned with fewer particles. Scroll reveals fall back to IntersectionObserver and CSS when GSAP is unavailable. The galleries use native horizontal scrolling and controls, and open artwork in a native dialog. Reduced-motion preferences disable scripted motion, the responsive navigation supports keyboard dismissal, and the custom cursor is decorative only.

## Deployment

Deploy `index.html`, `css/style.css`, `js/`, `robots.txt`, `sitemap.xml`, and the required `assets/` directories to any static host. Do not publish `scss/` or source maps; they are not needed to run the site. No compilation is required at deployment time when the compiled `css/style.css` is up to date.

After deploying, submit `https://janirukavinda.com/sitemap.xml` in Google Search Console and request indexing for the homepage. Update the canonical URL, sitemap URL, and robots.txt sitemap URL if the site address changes.

## Analytics

The configured GA4 property tracks `music_click`, `video_search_click`, `music_platform_click`, `booking_click`, and `social_profile_click` events for the corresponding homepage links. Verify them in the GA4 Realtime or DebugView reports after publishing. Mark `booking_click` as a key event in GA4 if booking enquiries are a conversion goal.

This only avoids exposing the original SCSS and CSS mappings. The HTML, compiled CSS, and JavaScript sent to visitors remain viewable in browser developer tools; do not put secrets or confidential logic in them.
