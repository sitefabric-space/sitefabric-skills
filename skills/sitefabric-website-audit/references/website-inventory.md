# Website Inventory & Discovery (Module 9.3)

Build a complete inventory of existing pages (`existing-pages.json`) across all authorized sources.

## Sources to Inspect

### Mode A — Standalone (Local Project)
- **Next.js App Router**: `app/**/page.{js,jsx,ts,tsx,mdx}` and `src/app/**/page.{js,jsx,ts,tsx,mdx}`, plus `not-found.*` (404), `sitemap.*`, `robots.*`.
- **Next.js Pages Router**: `pages/**/*.{js,jsx,ts,tsx,mdx}` and `src/pages/**/*.{js,jsx,ts,tsx,mdx}` (excluding `_app`, `_document`, `api/`).
- **Static / HTML Sites**: `**/*.html` (excluding `node_modules/`, `.next/`, `dist/`, `reports/`).
- **SiteFabric Config**: `sitefabric.json` (`routes`, `forms`, `websiteKey`, `domain`) and `sitemap.local.json`.
- **Sitemaps**: `public/sitemap.xml`, `sitemap.xml`, or generated sitemap routes.
- **Navigation & Links**: Header links, footer links, and internal `<Link href="...">` / `<a href="...">` references.

### Mode B — MCP Connected (Optional)
- `sitefabric_list_pages` (CMS pages, blog posts, published vs. draft/unpublished status).
- `sitefabric_list_collections` (CPT/ACF dynamic collections).
- `sitefabric_get_seo_metadata` (route-level SEO titles, descriptions, canonicals, JSON-LD).
- `sitefabric_list_forms` (CRM Lead Forms).

## Classifications to Record Per Page

- **Route type**: `static`, `dynamic` (e.g., `/services/[slug]`), `cms`, `sitemap-only`.
- **Page role**: Homepage, About, Contact, Services, Individual Service, Products, Pricing, Booking, Quote, Locations/Service Areas, FAQs, Reviews/Testimonials, How It Works, Portfolio/Gallery, Blog/Resources, Careers, Support, Privacy Policy, Terms, Business Policies, Thank You, 404.
- **Anomalies**:
  - **Broken pages / internal links**: Internal links targeting routes not found in the inventory.
  - **Empty or placeholder pages**: Pages with stub content (`Lorem ipsum`, `TBD`, `Coming soon`, `TODO`, or near-zero substantive text).
  - **Duplicate pages**: Multiple routes sharing identical or near-identical normalized body content hashes.
  - **Orphan pages**: Existing routes not linked from header, footer, or any other internal page (excluding `/` and `/404`).
  - **Unpublished / draft pages**: Recorded only when authorized via Mode B MCP (`status !== "published"`).
