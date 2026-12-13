# Business Discovery Protocol (Module 9.1)

Before evaluating page completeness or content quality, construct a structured `business-profile.json` identifying all 15 business dimensions.

## Required Discovery Fields

1. **Business name**: Legal or trading brand name from `sitefabric.json`, `<title>`, header/footer, or `package.json`.
2. **Industry**: Broad sector (e.g., Home Services, Online Retail, Software & Technology).
3. **Business category**: Best-matching category ID from `../registries/business-categories.json` (40 built-in categories) or a dynamically synthesized category when none fits closely.
4. **Subcategory**: Specific niche (e.g., End-of-Lease House Cleaning, B2B Analytics SaaS, Cold-Chain 3PL).
5. **Business model**: Local B2C service, B2B contract, E-commerce D2C, Subscription SaaS, Two-sided marketplace, Regulated practice, Non-profit, etc.
6. **Products**: Physical or digital products sold (empty array if pure service).
7. **Services**: Core services offered (empty array if pure product).
8. **Target audience**: Primary buyer personas (homeowners, renters, procurement managers, developers, patients, etc.).
9. **Country**: Primary operating country (inferred from currency, phone format, TLD, address, or copy — mark `"Unverified"` if absent).
10. **Cities**: Specific cities explicitly targeted.
11. **Service areas**: Regions, suburbs, states, or `"Global"` / `"Online"`.
12. **Languages**: Languages observed in HTML `lang` attributes and copy.
13. **Currency**: Observed currency code (`AUD`, `USD`, `GBP`, `EUR`, etc.) or `"Unverified"`.
14. **Conversion objectives**: Primary actions (book online, request quote, call now, add to cart, start trial, book demo, donate).
15. **Customer journey**: Ordered stages from discovery → evaluation → trust verification → conversion → post-conversion confirmation.

## Dynamic Fallback Outside the 40-Category Registry

When a business does not match any built-in category with sufficient confidence:
1. Set `categorySource: "dynamic"` and assign a clean kebab-case `categoryId`.
2. Start from `dynamicFallbackPolicy.baselineEssentialPages` in `../registries/business-categories.json`.
3. Add pages strictly justified by the business model (for example: add `shipping-policy` and `returns-and-refunds` only if physical goods are sold; add `service-areas` only for local/regional service delivery; add `security` and `documentation` for B2B software).
4. Document the rationale in `expected-pages.json` so every expectation is transparent.
