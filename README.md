# EAA WCAG 2.2 Anti-Overlay Source Linter

Fix European Accessibility Act (EAA) and ADA Title II defects directly in source code (`HTML`, `JSX`, `TSX`, `Vue`, `Svelte`, `Astro`, `CSS`) instead of paying for broken third-party overlay widgets.

- **Pro Batch Audit & Done-For-You 48h Service (`EA1 $39` / `BP1 $149` / `OD1 $249`)**: [Buy EA1 Pro License via Creem ($39)](https://www.creem.io/product/prod_YVZgW9vWTkLqxrYAU6LDX) · [BP1 All-Access B2B Suite ($149)](https://www.creem.io/product/prod_4IW32tBICwiOF5P6j1QdEG) · [OD1 Fixed-Scope 48h Storefront Remediation ($249)](https://www.creem.io/product/prod_OQNEmEEhztnCEnPstrM0f)
- **Free Zero-Upload Browser Tools & Walkthrough**: [Shopify EAA WCAG 2.2 AA & EU GPSR Self-Check](https://tryouraitools.com/tools/shopify-eaa-wcag-self-check/?utm_source=github&utm_medium=readme&utm_campaign=eaa_wcag_source_linter) · [Figma PDF A11y Preflight](https://tryouraitools.com/tools/figma-pdf-a11y-preflight/?utm_source=github&utm_medium=readme&utm_campaign=eaa_wcag_source_linter) · [All Compliance Kits](https://tryouraitools.com/kit/?utm_source=github&utm_medium=readme&utm_campaign=eaa_wcag_source_linter) · [📺 30s Demo Video (`MP4`)](https://github.com/xiaomo945/eaa-wcag-source-linter/releases/download/v1.0.0/B2B_Short_02_Shopify_EAA_WCAG_1080x1920_60fps.mp4)

## Free Features (Zero Setup)

- **Missing Image Alternatives (`WCAG 1.1.1`)**: Flags `<img>` tags missing `alt` text.
- **Keyboard & Non-Semantic Click Handlers (`WCAG 2.1.1` / `4.1.2`)**: Flags clickable `<div onClick>` / `<span onclick>` elements missing `role` and `tabIndex`.
- **Unlabeled Form Controls (`WCAG 1.3.1`)**: Flags `<input>`, `<select>`, and `<textarea>` fields without `aria-label`, `aria-labelledby`, or associated `<label>`.
- **Focus Suppression & Contrast Ratio (`WCAG 1.4.3` / `2.4.7`)**: Computes true relative luminance contrast between foreground `color` and `background-color` CSS hex values (`< 4.5:1`) and catches `outline: none` focus traps.
- **Overlay Script Detector**: Alerts when third-party overlay widgets (`userway`, `accessibe`, `equalweb`) are embedded in storefront templates.

## Pro Features (Offline Ed25519 License: `EA1` $39 or `BP1` $149)

- Full workspace batch audit exporting `.eaa-wcag-audit/EAA_WCAG_REMEDIATION_REPORT.md` and SARIF v2.1.0 CI artifacts.
- Verified 100% offline locally via Ed25519 signature checks — zero source code leaves your editor.

## Free Browser-Local Companion Utility (Zero Upload)

- **WCAG Overlay Risk & Zero-CLS GPC Speed Checker**: https://tryouraitools.com/tools/wcag-overlay-risk-gpc-speed-checker/?utm_source=github&utm_medium=readme&utm_campaign=eaa_wcag_source_linter (quick browser-side accessibility overlay & 2027 Sec-GPC audit)
- **Public 2027 Zero-Upload Toolkit Gist**: https://gist.github.com/xiaomo945/5741533cfd8a7bc8ec312853a1c6e551
- **Free 1-Page 2027 US State Privacy & GPC Compliance Checklist (Gist)**: https://gist.github.com/xiaomo945/db5c193e8767d55c31216ef53f053bac
- **Free 1-Page 2027 WCAG 2.2 AA & US Global Privacy Control (GPC) 14-Point Quick Audit (Gist)**: https://gist.github.com/xiaomo945/c5a9ceceee9a8b75d47d66891266d3d4
- **All 10 Free 2027 Compliance & Accessibility Checklists (Master Index Gist)**: https://gist.github.com/xiaomo945/1f9313d6413dcced0ee33b0f5e3bfce5

Disclaimer: Static engineering self-audit helper only; does not substitute formal legal counsel or accredited manual accessibility certification.

## 2027 EU EAA (EN 301 549) & US DOJ Title II Quick Reference
- Free Public Checklist: [EU EAA & US DOJ Title II Web Accessibility Checklist Gist](https://gist.github.com/xiaomo945/84a8c0285ee3bf96910da820b89d83ea) | [All 24 Q1 Compliance Checklists](https://gist.github.com/xiaomo945/1f9313d6413dcced0ee33b0f5e3bfce5)
- **Study #24 (2027 EU EAA / WCAG 2.2 DOM Accessibility Empirical Audit)**: [View Open Findings Gist](https://gist.github.com/xiaomo945/087f3f4f5aad8abdb7f1fce30136f74f) · [Zero-Upload Shopify EAA / WCAG Self-Check](https://tryouraitools.com/tools/shopify-eaa-wcag-self-check/)
- **Live Study #24 Canonical Report (2027 EU EAA / WCAG 2.2 E-Commerce DOM Audit)**: [Read Full Canonical Report](https://tryouraitools.com/research/eu-eaa-wcag-22-ecommerce-html-audit-2027/)
- **Offline Compliance Kit (Gumroad Mirror)**: [DP-14 ADA WCAG 2.2 AA & US GPC Remediation Vault ($39)](https://9062378722276.gumroad.com/l/2027-ada-wcag22-aa-us-gpc-remediation-vault?utm_source=github_readme)
- **Live Study #26 Canonical Report (2027 E-Commerce Core Web Vitals LCP/AVIF/CLS Audit)**: [Read Full Canonical Report](https://tryouraitools.com/research/ecommerce-lcp-render-blocking-avif-cls-audit-2027/) · [Open Findings Gist](https://gist.github.com/xiaomo945/2826a77a73ddff62fe4dedb8561f1742)
- **Live Study #30 Canonical Report (2027 E-Commerce BNPL, Apple Pay, Klaviyo & ADA Overlay Stack Audit)**: [Read Full Canonical Report](https://tryouraitools.com/research/ecommerce-bnpl-accessibility-overlay-stack-audit-2027/) · [Open Findings Gist](https://gist.github.com/xiaomo945/0483459cf1eb5add30059355c8c5b207)

### Empirical Research: 2027 Ecommerce Platform, Headless Next.js & CMP Audit (#36)
- **Full Empirical Report**: [2027 Ecommerce Platform (Shopify/SFCC/Magento) & CMP Audit](https://tryouraitools.com/research/ecommerce-platform-shopify-sfcc-magento-cmp-audit-2027/) (Shopify leads at 48.7% / 73 stores, Next.js headless accounts for 29.3% / 44 stores, OneTrust holds 75.4% CMP share at 46/61, and Cloudflare proxies 56.7%)
- **MIT Companion Dataset & Gist**: [GitHub Gist Raw Benchmark Summary](https://gist.github.com/xiaomo945/e46f5c7ef8bd000c3153b9037233e300)
