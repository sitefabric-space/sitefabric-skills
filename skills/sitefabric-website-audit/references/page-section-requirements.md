# Page Completeness & Individual Page Section Requirements (Modules 9.4 & 9.5)

## Covered-in-Parent Rule (Avoid Unnecessary Standalone Pages)

Before marking a page as **missing**, verify whether its information is already adequately covered as a dedicated, substantive section on another page (for example, FAQs embedded on Service pages, Testimonials displayed on Homepage + Services, or How It Works integrated on the Homepage).
- If adequately covered in-page, record status `PASS` or `PARTIAL` with `coveredIn: "<route>"` and **do not** recommend creating a redundant standalone page.
- Never penalize a business for omitting pages that are `NOT_APPLICABLE` to its business model (for example, `shipping-policy` for a local plumber, or `service-areas` for a global self-serve SaaS).

## Standard Page Types Evaluated (26)

Homepage, About Us, Contact Us, Services, Individual Service Pages, Products, Pricing, Booking, Get a Quote, Locations, Service Areas, FAQs, Reviews, Testimonials, How It Works, Portfolio, Gallery, Blog, Resources, Careers, Support, Privacy Policy, Terms and Conditions, Relevant Business Policies (shipping, returns, cancellation, warranty, disclaimers), Thank You Page, 404 Page.

## Detailed Section Requirements by Page Type

### Contact Us Page (14-Point Checklist)
1. Contact form
2. Phone number (formatted/clickable where applicable)
3. Email address
4. Business hours
5. Physical address (where applicable to business model)
6. Service coverage / operating region
7. Interactive or embedded map (where physical visits apply)
8. Response time expectations (e.g., "within 2 business hours")
9. Client/server form validation
10. Clear error handling feedback
11. Submission confirmation (inline state or Thank You page redirect)
12. Privacy information / consent notice near form
13. CRM / backend form connectivity (`SiteFabricForm`, `sitefabric.json` forms, or verified action handler)
14. Mobile usability (readable inputs, accessible tap targets, clickable `tel:`/`mailto:`)

### Homepage
- Clear above-the-fold value proposition (what you do, for whom, where)
- Primary conversion CTA aligned to business model
- Core services or product categories overview
- Trust & credibility signals (reviews, credentials, licences, client proof)
- Navigation to essential pages and footer legal/contact links

### Services & Individual Service Pages
- Clear problem/need addressed and who it is for
- Explicit service **inclusions** and **exclusions**
- Pricing guidance or transparent quote/booking path
- Process / how it works summary
- Relevant FAQs, proof/reviews, and conversion CTA

### Pricing / Get a Quote / Booking Pages
- Clear pricing structure, tiers, or estimate drivers (currency explicitly stated)
- What is included vs. optional add-ons
- Cancellation, deposit, or contract terms
- Low-friction booking or quote form with confirmation state

### Locations & Service Area Pages
- Unique local details (suburbs/cities served, local proof, hours) — never thin doorway duplicates
- Local contact details and service availability

### Trust, Legal & Utility Pages
- **Privacy Policy**: Data collected, usage, retention, contact email for privacy requests.
- **Terms & Conditions**: Scope, payment, liability, cancellation/refund rules.
- **Business Policies**: Shipping, returns, warranty, or regulatory disclaimers where applicable.
- **Thank You Page**: Clear confirmation, expected response time, next steps.
- **404 Page**: Helpful message, navigation back to Homepage/key pages, no dead-end.
