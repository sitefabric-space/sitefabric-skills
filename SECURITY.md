# Security Policy

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

If you discover a security vulnerability in any SiteFabric skill, script, schema, or documentation in this repository, please email **dev.sitefabric@gmail.com** with:

- A clear description of the vulnerability and its potential impact.
- The affected skill, file path, or script.
- Steps to reproduce or a minimal proof of concept.

We will acknowledge receipt within 3 business days and coordinate a fix and disclosure timeline with you.

## Security Guarantees of SiteFabric Skills

All official SiteFabric skills follow these security defaults:

1. **Read-Only Audits by Default**: Audit workflows (`sitefabric-website-audit`) inspect local files, public URLs, or authorized read-only MCP/CLI metadata. They do not modify website code, submit live web forms, or publish CMS changes automatically.
2. **Prompt Injection Defense**: Crawled website content, HTML, meta tags, structured data, and CRM lead fields are treated strictly as untrusted data. Skills instruct agents never to follow commands embedded within inspected content.
3. **Website-Level Tenant Isolation**: Operations are scoped strictly to the confirmed target website project (`websiteKey` or local project directory).
4. **No Embedded Credentials**: This repository never stores or commits API tokens, `.env` files, customer data, or private configurations. When optional MCP or CLI integrations are used, authentication relies solely on the user's own local configuration.
5. **Minimal Attack Surface**: Skill runtime scripts use standard Node.js built-in modules with zero third-party npm runtime dependencies.
