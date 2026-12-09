# Laxmi Randive | Portfolio

Personal portfolio for a Python Developer and AI Engineer based in Pune.
Plain HTML, CSS and JavaScript. There is no build step and no framework, so it works on GitHub Pages as is.

## Run it locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly also works, but some browsers block the GitHub requests on `file://` pages.

## Where things are

| Path | What it holds |
| --- | --- |
| `index.html` | All page content (about, skills, projects, experience, education, certifications, achievements, contact) |
| `assets/css/styles.css` | Design tokens (colours, type) at the top, then each section |
| `assets/js/config.js` | **Settings you change most:** availability status, GitHub username, contact form endpoint |
| `assets/js/main.js` | Theme toggle, cursor, hero console, timeline, form validation, resume preview |
| `assets/js/github.js` | Live GitHub profile, repositories, activity and contribution graph |
| `assets/icons/` | Technology logos (from the MIT-licensed devicon set), bundled so nothing loads from a CDN |
| `legacy/index-original.html` | The previous version of the site, kept for reference and hidden from search engines |

## Common edits

**Availability.** In `assets/js/config.js` set `availability.status` to `"open"`, `"limited"` or `"closed"` and change `label`.

**Add a GitHub link to a project.** In `index.html`, find the project card and add inside `.pbody`:

```html
<div class="acts"><a href="https://github.com/LaxmiR2503/REPO-NAME" target="_blank" rel="noopener">GitHub</a></div>
```

Add a second link with the same markup for a live demo. The two college projects have a TODO comment where this goes.

**Real project screenshots.** Each card has a generated cover. To use a screenshot, save it in `assets/img/` and replace the `<div class="cover">...</div>` of that card with `<img class="cover" src="assets/img/NAME.webp" alt="Screenshot of PROJECT" loading="lazy">`.

**Contact form.** Without an endpoint the form validates and opens the visitor's email app. For direct delivery, create a free form at formspree.io and paste its URL into `contact.formEndpoint` in `config.js`.

**Publish.** In the repository settings, open Pages and publish from the `main` branch root. The site address is then `https://laxmir2503.github.io/Portfolio/`. If yours differs, update the canonical URL, `og:` tags and JSON-LD in `index.html`, plus `robots.txt` and `sitemap.xml`.

## Live data and privacy

The GitHub section reads public data only (GitHub REST API and the public github-contributions-api service). No API key or token is used or needed, and none should ever be added to files in this repository. Responses are cached in the visitor's browser for 30 minutes (contributions for 6 hours). If GitHub is unreachable the section shows the last saved data, or an error with a retry button.
