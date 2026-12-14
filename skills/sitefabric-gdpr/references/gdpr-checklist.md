# GDPR Technical Readiness Checklist

Use this reference when auditing websites or implementing approved GDPR fixes.

## 1. Cookie Consent & ePrivacy Controls (`SF-GDPR-COOKIE-CONSENT`)

- **Opt-In Before Non-Essential Cookies**: Analytics, advertising, and personalization cookies must not be set until the visitor explicitly consents.
- **Equal Choice Prominence**: Provide clear "Accept All" and "Reject Non-Essential" (or "Essential Only") actions at the same level of effort — avoid dark patterns.
- **Granular Preferences**: Separate Strictly Necessary cookies (always active, no consent required) from Analytics and Marketing categories.
- **Consent Withdrawal**: Provide a persistent footer link ("Cookie Preferences" / "Manage Cookies") so visitors can change or revoke consent at any time.
- **Zero-Tracker Exception**: If a site uses zero non-essential third-party trackers and only strictly necessary session/security cookies, document this clearly in the Privacy/Cookie Policy; a blocking banner may not be required (confirm with legal counsel).

## 2. Third-Party Script & Tracker Gating (`SF-GDPR-TRACKER-GATING`)

- Inspect layouts, `<head>`, and components for third-party trackers:
  - Google Analytics 4 (`gtag`, `G-`), Google Tag Manager (`googletagmanager.com`), Meta Pixel (`fbq`, `connect.facebook.net`), Hotjar, Microsoft Clarity, Mixpanel, Segment, HubSpot, Intercom, TikTok/LinkedIn pixels.
- Verify non-essential scripts only initialize after explicit consent state is granted (or use Google Consent Mode v2 with `analytics_storage: 'denied'`, `ad_storage: 'denied'` by default).

## 3. Privacy Policy Disclosures — GDPR Articles 13 & 14

- **`SF-GDPR-PRIVACY-POLICY`**: Dedicated, publicly accessible Privacy Policy linked from the global footer.
- **`SF-GDPR-DATA-CONTROLLER`**: Clear identification of the legal entity / Data Controller and a dedicated privacy contact email.
- **`SF-GDPR-SUBJECT-RIGHTS`**: Explicit explanation of user rights under GDPR:
  - Right of access, rectification, and erasure ("right to be forgotten")
  - Right to restrict or object to processing and data portability
  - Data retention periods or criteria
  - Right to withdraw consent and lodge a complaint with a supervisory authority
- **`SF-GDPR-COOKIE-POLICY`**: Clear explanation of cookies, local/session storage, and third-party processors (e.g., Stripe, Google OAuth, hosting providers).

## 4. Form Consent & Data Minimization (`SF-GDPR-FORM-CONSENT`)

- Collect only the fields necessary for the stated purpose.
- Display a clear privacy notice linking to the Privacy Policy directly near the submit button.
- Never pre-tick optional marketing consent checkboxes (`defaultChecked` / `checked` by default).
- Separate transactional inquiry submission from optional newsletter/marketing opt-in.

## 5. Security & Data Protection (`SF-GDPR-SECURITY-TLS`)

- Document encryption in transit (HTTPS/TLS), access controls, multi-tenant isolation, and payment processor handling (e.g., Stripe PCI-DSS; no raw card storage).
