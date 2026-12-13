# Content Quality & Additional Audits (Modules 9.6 & 9.7)

## Content Quality Evaluation (Information Coverage, Not Word Counts)

Evaluate every inspected page by **information coverage and customer usefulness**, never by arbitrary minimum word counts:

- **Content depth & relevance**: Does the page answer the buyer's core decision questions for that page type?
- **Topic completeness & search intent**: Does the content match transactional, commercial, local, or informational intent?
- **Customer questions**: Are common objections, prerequisites, timelines, inclusions, and exclusions answered?
- **Pricing clarity**: Are prices, ranges, currency, or quote factors clearly stated?
- **Writing & regional language**: Check grammar, readability, spelling consistency (e.g., Australian/UK vs. US English), and absence of generic filler.
- **Defects to flag**:
  - Placeholder text (`Lorem ipsum`, `TODO`, `TBD`, `Coming soon`, `[Insert ...]`)
  - Thin or stub pages lacking actionable information
  - Duplicate content across routes
  - Contradictions (conflicting phone numbers, hours, prices, or guarantees across pages)
  - Unsupported claims (e.g., "award-winning" or "#1 rated" without verifiable source)
  - Weak or missing calls to action

## Additional Audit Dimensions (Module 9.7)

1. **Competitor Content Gap Analysis**: Compare expected category topics and customer expectations against existing site coverage. Mark live competitor crawling `UNVERIFIED` unless competitor URLs were explicitly provided and inspected.
2. **SEO Completeness**: Unique `<title>` and meta description, single logical `<h1>`, semantic headings, canonical URLs, `sitemap.xml`, `robots.txt`, favicon / app icons (`app/icon.png`, `favicon.ico`, `metadata.icons`), social link preview metadata (Open Graph `og:title`, `og:description`, `og:image`, and Twitter Card), and JSON-LD structured data.
3. **Local SEO Completeness** *(when local/regional)*: NAP (Name, Address, Phone) consistency across pages, service area clarity, LocalBusiness schema, local proof.
4. **Conversion Readiness**: Clear primary CTA above the fold, low-friction forms, clear next steps, phone/email visibility, Thank You confirmation.
5. **Customer Journey Analysis**: Smooth path from landing → service/product evaluation → trust verification → conversion without dead ends.
6. **Trust & Credibility**: Real business identity, licences/certifications where required, authentic reviews/case studies, transparent policies.
7. **Navigation & Internal Linking**: Clear header/footer IA, working internal links, zero orphan key pages, functional 404 recovery.
8. **Mobile Usability & Accessibility**: Viewport meta tag, semantic landmarks (`header`, `nav`, `main`, `footer`), image `alt` text, associated form `<label>` elements, accessible buttons/links.
9. **Contact Information Consistency**: Phone numbers, email addresses, and street addresses match across header, footer, Contact page, and `sitefabric.json`.
10. **CRM Form Integration Verification**: Check `sitefabric.json` `forms`, `@sitefabric/next` `SiteFabricForm`, or verified form handlers; in Mode B cross-check with `sitefabric_list_forms`. Never submit live forms.
11. **Business Policy Applicability Review**: Evaluate Privacy, Terms, Shipping, Returns, Cancellation, Warranty, and regulatory disclaimers strictly according to business model.

## Confirmed vs. Unverified Distinction

- **Confirmed (`PASS`, `PARTIAL`, `FAIL`)**: Backed by direct evidence in inspected files, live HTML, or authorized MCP/CLI output.
- **Unverified (`UNVERIFIED`)**: Cannot be confirmed in the current mode (for example, live server-side form delivery, live competitor pages not supplied, or CMS drafts when Mode B is disconnected). **Never award score points for unverified checks.**
