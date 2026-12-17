'use strict';

const fs = require('node:fs');
const path = require('node:path');

const MARKUP_EXTS = new Set(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro']);
const CSS_EXTS = new Set(['.css', '.scss', '.less']);
const OVERLAY_HOSTS_RX = /(?:userway\.org|accessibe\.com|acsbapp\.com|equalweb\.com|nagich\.com)/i;
const IGNORED_DIRS = new Set(['node_modules', '.git', '.eaa-wcag-audit', 'dist', 'build', '.next']);

function isSupportedTarget(filePath) {
  const ext = path.extname(String(filePath || '')).toLowerCase();
  return MARKUP_EXTS.has(ext) || CSS_EXTS.has(ext);
}

function offsetToLine(text, idx) {
  return String(text || '').slice(0, Math.max(0, idx)).split(/\r?\n/).length;
}

function hexToRgb(hex) {
  const raw = String(hex || '').replace('#', '').trim();
  if (/^[0-9a-f]{3}$/i.test(raw)) {
    return [
      parseInt(raw[0] + raw[0], 16),
      parseInt(raw[1] + raw[1], 16),
      parseInt(raw[2] + raw[2], 16),
    ];
  }
  if (/^[0-9a-f]{6}$/i.test(raw)) {
    return [
      parseInt(raw.slice(0, 2), 16),
      parseInt(raw.slice(2, 4), 16),
      parseInt(raw.slice(4, 6), 16),
    ];
  }
  return null;
}

function relativeLuminance([r, g, b]) {
  const lin = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function computeContrastRatio(fgHex, bgHex) {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  if (!fg || !bg) return null;
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

function scanMarkupSource(filePath, text) {
  const raw = String(text || '');
  const findings = [];

  // 1. Third-party overlay widget detection (Anti-Overlay check)
  let m;
  const overlayRx = new RegExp(OVERLAY_HOSTS_RX.source, 'gi');
  while ((m = overlayRx.exec(raw)) !== null) {
    findings.push({
      wcag: 'EAA / FTC Risk',
      severity: 'ERROR',
      code: 'EAA_OVERLAY_WIDGET_DETECTED',
      filePath,
      line: offsetToLine(raw, m.index),
      target: m[0],
      detail: `Third-party accessibility overlay script "${m[0]}" does not remediate underlying DOM/keyboard WCAG defects.`,
      fix: 'Remove overlay script and resolve structural semantic HTML / ARIA / contrast issues in source.',
    });
  }

  // 2. <img> missing alt attribute (WCAG 1.1.1)
  const imgRx = /<img\b([^>]*?)\/?>/gi;
  while ((m = imgRx.exec(raw)) !== null) {
    const attrs = m[1] || '';
    if (!/\balt\s*=/i.test(attrs)) {
      findings.push({
        wcag: '1.1.1',
        severity: 'ERROR',
        code: 'WCAG_1_1_1_MISSING_ALT',
        filePath,
        line: offsetToLine(raw, m.index),
        target: '<img ...>',
        detail: 'Image element lacks an "alt" attribute (screen readers fall back to raw filename).',
        fix: 'Add descriptive alt="..." or alt="" for purely decorative images.',
      });
    }
  }

  // 3. Non-semantic interactive <div> / <span> with onClick lacking role & tabIndex (WCAG 2.1.1 / 4.1.2)
  const nonSemRx = /<(div|span)\b([^>]*\bonClick\s*=[^>]*?)>/gi;
  while ((m = nonSemRx.exec(raw)) !== null) {
    const tag = m[1].toLowerCase();
    const attrs = m[2] || '';
    const hasRole = /\brole\s*=/i.test(attrs);
    const hasTab = /\btabIndex\s*=/i.test(attrs);
    if (!hasRole || !hasTab) {
      findings.push({
        wcag: '2.1.1 / 4.1.2',
        severity: 'ERROR',
        code: 'WCAG_2_1_1_NON_SEMANTIC_CLICK',
        filePath,
        line: offsetToLine(raw, m.index),
        target: `<${tag} onClick=...>`,
        detail: `Clickable <${tag}> is unreachable via keyboard Tab/Enter and missing interactive semantics.`,
        fix: `Replace <${tag}> with semantic <button type="button"> or add role="button" tabIndex={0} onKeyDown handler.`,
      });
    }
  }

  // 4. Form inputs missing label / aria-label / aria-labelledby (WCAG 1.3.1 / 3.3.2)
  const labelForSet = new Set();
  const labelRx = /<label\b[^>]*\b(?:for|htmlFor)\s*=\s*["']([^"']+)["']/gi;
  while ((m = labelRx.exec(raw)) !== null) {
    labelForSet.add(m[1]);
  }
  const inputRx = /<(input|select|textarea)\b([^>]*?)\/?>/gi;
  while ((m = inputRx.exec(raw)) !== null) {
    const tag = m[1].toLowerCase();
    const attrs = m[2] || '';
    if (tag === 'input' && /\btype\s*=\s*["'](?:hidden|submit|button|reset|image)["']/i.test(attrs)) {
      continue;
    }
    const idMatch = /\bid\s*=\s*["']([^"']+)["']/i.exec(attrs);
    const hasForLabel = idMatch && labelForSet.has(idMatch[1]);
    const hasAriaLabel = /\baria-label(?:ledby)?\s*=/i.test(attrs);
    if (!hasForLabel && !hasAriaLabel) {
      findings.push({
        wcag: '1.3.1 / 3.3.2',
        severity: 'ERROR',
        code: 'WCAG_1_3_1_UNLABELED_CONTROL',
        filePath,
        line: offsetToLine(raw, m.index),
        target: `<${tag}${idMatch ? ' #' + idMatch[1] : ''}>`,
        detail: `Form <${tag}> lacks an explicit <label for/htmlFor>, aria-label, or aria-labelledby.`,
        fix: `Associate a visible <label> or add aria-label="..." for assistive technologies.`,
      });
    }
  }

  // 5. Positive tabIndex > 0 (WCAG 2.4.3)
  const posTabRx = /\btabIndex\s*=\s*(?:"([1-9]\d*)"|\{([1-9]\d*)\})/gi;
  while ((m = posTabRx.exec(raw)) !== null) {
    findings.push({
      wcag: '2.4.3',
      severity: 'WARN',
      code: 'WCAG_2_4_3_POSITIVE_TABINDEX',
      filePath,
      line: offsetToLine(raw, m.index),
      target: m[0],
      detail: 'Positive tabIndex disrupts natural DOM keyboard navigation order.',
      fix: 'Use tabIndex={0} / tabIndex="0" in natural DOM order instead.',
    });
  }

  // 6. Generic vague link text (WCAG 2.4.4)
  const linkRx = /<a\b[^>]*>\s*(click here|here|read more|learn more)\s*<\/a>/gi;
  while ((m = linkRx.exec(raw)) !== null) {
    findings.push({
      wcag: '2.4.4',
      severity: 'WARN',
      code: 'WCAG_2_4_4_GENERIC_LINK_TEXT',
      filePath,
      line: offsetToLine(raw, m.index),
      target: m[1],
      detail: `Link text "${m[1]}" provides zero context out of surrounding paragraph for screen readers.`,
      fix: 'Use descriptive link text explaining the destination.',
    });
  }

  return findings;
}

function scanCssSource(filePath, text) {
  const raw = String(text || '');
  const findings = [];
  const hasFocusVisible = /:focus-visible\b/i.test(raw);

  // 1. outline: none / outline: 0 inside focus rules without :focus-visible
  const outlineRx = /outline\s*:\s*(?:none|0)\b/gi;
  let m;
  while ((m = outlineRx.exec(raw)) !== null) {
    if (!hasFocusVisible) {
      findings.push({
        wcag: '2.4.7',
        severity: 'ERROR',
        code: 'WCAG_2_4_7_OUTLINE_NONE_NO_FOCUS',
        filePath,
        line: offsetToLine(raw, m.index),
        target: m[0],
        detail: 'Suppresses browser focus ring ("outline: none") without a visible :focus-visible indicator.',
        fix: 'Remove outline: none or style explicit :focus-visible { outline: 2px solid #...; }.',
      });
    }
  }

  // 2. Contrast check per CSS rule block containing both color: #hex and background(-color): #hex
  const blockRx = /\{([^{}]*)\}/g;
  while ((m = blockRx.exec(raw)) !== null) {
    const block = m[1];
    const fgM = /(?:^|[;\s])color\s*:\s*(#[0-9a-fA-F]{3,6})\b/i.exec(block);
    const bgM = /background(?:-color)?\s*:\s*(#[0-9a-fA-F]{3,6})\b/i.exec(block);
    if (fgM && bgM) {
      const ratio = computeContrastRatio(fgM[1], bgM[1]);
      if (ratio !== null && ratio < 4.5) {
        findings.push({
          wcag: '1.4.3',
          severity: 'ERROR',
          code: 'WCAG_1_4_3_LOW_CONTRAST_RATIO',
          filePath,
          line: offsetToLine(raw, m.index),
          target: `${fgM[1]} on ${bgM[1]} (${ratio}:1)`,
          detail: `Foreground ${fgM[1]} on ${bgM[1]} yields ${ratio}:1 contrast (< 4.5:1 WCAG 2.2 AA threshold).`,
          fix: 'Darken foreground or lighten background to reach >= 4.5:1.',
        });
      }
    }
  }

  return findings;
}

function scanFileContent(filePath, text) {
  const ext = path.extname(String(filePath || '')).toLowerCase();
  const findings = [];
  if (MARKUP_EXTS.has(ext)) findings.push(...scanMarkupSource(filePath, text));
  if (CSS_EXTS.has(ext)) findings.push(...scanCssSource(filePath, text));
  return { filePath, findings };
}

function collectWorkspaceFiles(rootDir) {
  const out = [];
  if (!rootDir || !fs.existsSync(rootDir)) return out;
  function walk(dir) {
    let ents;
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const ent of ents) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (!IGNORED_DIRS.has(ent.name)) walk(full);
      } else if (ent.isFile() && isSupportedTarget(full)) {
        out.push(full);
      }
    }
  }
  walk(rootDir);
  return out.sort();
}

function scanWorkspaceDirectory(rootDir) {
  const files = collectWorkspaceFiles(rootDir);
  const findings = [];
  for (const filePath of files) {
    const res = scanFileContent(filePath, fs.readFileSync(filePath, 'utf8'));
    findings.push(...res.findings);
  }
  const errorCount = findings.filter((f) => f.severity === 'ERROR').length;
  const warnCount = findings.filter((f) => f.severity === 'WARN').length;
  return {
    rootDir,
    scannedFiles: files,
    findings,
    metrics: {
      total: findings.length,
      errorCount,
      warnCount,
    },
  };
}

function exportProRemediationBundle(rootDir, { writeOutputs = true } = {}) {
  const audit = scanWorkspaceDirectory(rootDir);
  const rel = (p) => String(path.relative(rootDir, p || rootDir) || path.basename(p || 'file')).replace(/\\/g, '/');

  const lines = [
    '# EAA & WCAG 2.2 Source Remediation Report',
    '',
    `- **Files Scanned**: ${audit.scannedFiles.length}`,
    `- **Errors**: ${audit.metrics.errorCount} | **Warnings**: ${audit.metrics.warnCount}`,
    '',
    '## Actionable Source Fixes',
    '',
  ];
  if (audit.findings.length === 0) {
    lines.push('- [x] Zero EAA / WCAG 2.2 source defects found.');
  } else {
    for (const f of audit.findings) {
      lines.push(`- [ ] **[${f.severity} | WCAG ${f.wcag}] \`${f.code}\`** (\`${rel(f.filePath)}:${f.line}\`)`);
      lines.push(`  - Target: ${f.target}`);
      lines.push(`  - Issue: ${f.detail}`);
      lines.push(`  - Fix: ${f.fix}`);
    }
  }
  const reportMd = lines.join('\n') + '\n';

  const sarifObj = {
    $schema: 'https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: { name: 'EAA WCAG 2.2 Anti-Overlay Source Linter', version: '1.0.0' },
        },
        results: audit.findings.map((f) => ({
          ruleId: f.code,
          level: f.severity === 'WARN' ? 'warning' : 'error',
          message: { text: `${f.detail} Fix: ${f.fix}` },
          locations: [{ physicalLocation: { artifactLocation: { uri: rel(f.filePath) }, region: { startLine: f.line } } }],
        })),
      },
    ],
  };

  let outDir = null;
  let reportPath = null;
  let sarifPath = null;
  if (writeOutputs && rootDir && fs.existsSync(rootDir)) {
    outDir = path.join(rootDir, '.eaa-wcag-audit');
    fs.mkdirSync(outDir, { recursive: true });
    reportPath = path.join(outDir, 'EAA_WCAG_REMEDIATION_REPORT.md');
    sarifPath = path.join(outDir, 'EAA_WCAG_AUDIT.sarif.json');
    fs.writeFileSync(reportPath, reportMd, 'utf8');
    fs.writeFileSync(sarifPath, JSON.stringify(sarifObj, null, 2) + '\n', 'utf8');
  }

  return { ...audit, reportMd, sarifObj, outDir, reportPath, sarifPath };
}

module.exports = {
  computeContrastRatio,
  exportProRemediationBundle,
  isSupportedTarget,
  scanFileContent,
  scanWorkspaceDirectory,
};
