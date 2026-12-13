# Example Executive Summary (Fictional Business)

> **Fictional Example**: This sample uses a completely fictional business (*Bayside Sparkle Home Cleaning*, `baysidesparkle.example.com.au`) to demonstrate the output format of `sitefabric-website-audit`.

- **Business**: Bayside Sparkle Home Cleaning
- **Category**: House Cleaning (`house-cleaning`, source: registry)
- **Target**: `melbourne-house-cleaning` (local-project)
- **Audit Mode**: `full`
- **Overall Score**: **67.5 / 100**
- **Verification Coverage**: **88.9%** (16 / 18 applicable checks verified; 2 unverified)

## Key Metrics

| Metric | Count |
| --- | --- |
| Existing Pages Discovered | 6 |
| Expected Essential Pages | 11 |
| Missing Essential Pages | 4 |
| Incomplete Pages | 2 |
| Critical Issues | 1 |

## Sample Findings

- **`SF-AUD-PAGE-MISSING-PRIVACY-POLICY`** (`critical`, `FAIL`): No Privacy Policy page detected despite collecting customer phone/email in booking forms.
- **`SF-AUD-PAGE-MISSING-PRICING`** (`high`, `FAIL`): House cleaning buyers expect upfront room/tier pricing or an instant estimate guide.
- **`SF-AUD-CONTACT-INCOMPLETE`** (`medium`, `PARTIAL`): Contact page has a form and phone number (`03 9000 0000`), but omits explicit response-time expectations and business hours.
- **`SF-AUD-COMPETITOR-UNVERIFIED`** (`info`, `UNVERIFIED`): Live competitor URLs were not supplied; 0 points awarded until verified.
