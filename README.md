# Arioso String Quartet (`ariosoquartet.com`)

Production website for the **Arioso String Quartet** — Philadelphia's premier classical string quartet for weddings, galas, and private events.

Live at **[https://ariosoquartet.com](https://ariosoquartet.com)** (hosted on **Cloudflare Workers Static Assets**).

---

## Highlights & Engineering

- **Static-First Edge Architecture:** Pre-renders EJS templates and structured JSON data (`build-static.js`) into lightweight static HTML/CSS/JS assets deployed globally via Cloudflare Workers (`wrangler.jsonc`), with clean redirects (`public/_redirects`) and security headers (`public/_headers`).
- **Curated Repertoire & Venue Showcases:** Structured catalogs (`data/`) powering interactive song lists, ensemble options, audio/video highlights, and regional Philadelphia wedding venue guides.
- **Automated SEO & Rich Metadata (`generate-seo-assets.js`):** Generates sitemaps, structured Schema.org JSON-LD, and canonical metadata to maximize local search visibility across Philadelphia and the Main Line.
- **Zero-Risk Staging Workflow:** Supports isolated client review previews on Firebase Hosting (`noindex`-guarded via `firebase.json`) before promoting changes to production.
- **Automated Verification (`test.js`):** Validates rendered routes, templates, and SEO invariants on every build.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Templates & Build | Node.js, EJS, custom static generator (`build-static.js`), Express (local preview) |
| Production Hosting | Cloudflare Workers Static Assets (`wrangler.jsonc`) |
| Staging Previews | Firebase Hosting (`firebase.json`, `noindex` protected) |
| Testing | Node test suite (`npm test`) |

---

## Repository Structure

```text
├── views/                  # EJS page templates and partials
├── data/                   # Structured repertoire, venue, and ensemble metadata
├── public/                 # Stylesheets, client scripts, media, _headers & _redirects
├── build-static.js         # Static site build pipeline -> ./dist
├── generate-seo-assets.js  # Automated sitemap & SEO asset generator
├── index.js                # Local Express development server (port 9000)
├── test.js                 # Automated route & build verification
└── wrangler.jsonc          # Cloudflare Workers production configuration
```

---

## Local Development & Commands

```bash
npm install
npm start            # Local dev server at http://localhost:9000
npm run build        # Compile static assets & SEO files into ./dist
npm test             # Run verification suite
```
