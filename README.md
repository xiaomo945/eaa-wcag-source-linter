# EAA WCAG 2.2 Anti-Overlay Source Linter

Fix European Accessibility Act (EAA) and ADA Title II defects directly in source code (`HTML`, `JSX`, `TSX`, `Vue`, `Svelte`, `Astro`, `CSS`) instead of paying for broken third-party overlay widgets.

## Free Features (Zero Setup)

- **Missing Image Alternatives (`WCAG 1.1.1`)**: Flags `<img>` tags missing `alt` text.
- **Keyboard & Non-Semantic Click Handlers (`WCAG 2.1.1` / `4.1.2`)**: Flags clickable `<div onClick>` / `<span onclick>` elements missing `role` and `tabIndex`.
- **Unlabeled Form Controls (`WCAG 1.3.1`)**: Flags `<input>`, `<select>`, and `<textarea>` fields without `aria-label`, `aria-labelledby`, or associated `<label>`.
- **Focus Suppression & Contrast Ratio (`WCAG 1.4.3` / `2.4.7`)**: Computes true relative luminance contrast between foreground `color` and `background-color` CSS hex values (`< 4.5:1`) and catches `outline: none` focus traps.
- **Overlay Script Detector**: Alerts when third-party overlay widgets (`userway`, `accessibe`, `equalweb`) are embedded in storefront templates.

## Pro Features (Offline Ed25519 License: `EA1` $39 or `BP1` $149)

- Full workspace batch audit exporting `.eaa-wcag-audit/EAA_WCAG_REMEDIATION_REPORT.md` and SARIF v2.1.0 CI artifacts.
- Verified 100% offline locally via Ed25519 signature checks — zero source code leaves your editor.

Disclaimer: Static engineering self-audit helper only; does not substitute formal legal counsel or accredited manual accessibility certification.
