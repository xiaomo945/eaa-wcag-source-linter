#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { scanWorkspaceDirectory } = require('../src/wcagEngine.js');

const targetDir = path.resolve(process.env.INPUT_TARGET_DIR || process.argv[2] || '.');
const failOnError = String(process.env.INPUT_FAIL_ON_ERROR ?? 'true').toLowerCase() !== 'false';

if (!fs.existsSync(targetDir)) {
  console.error(`Target directory not found: ${targetDir}`);
  process.exit(1);
}

const audit = scanWorkspaceDirectory(targetDir);
const errorFindings = audit.findings.filter((f) => f.severity === 'ERROR');
const warnFindings = audit.findings.filter((f) => f.severity === 'WARN');

const filesScanned = Array.isArray(audit.scannedFiles) ? audit.scannedFiles.length : 0;

console.log(
  `EAA WCAG 2.2 Source Audit: scanned ${filesScanned} file(s), found ${errorFindings.length} error(s) and ${warnFindings.length} warning(s).`,
);

for (const f of audit.findings.slice(0, 50)) {
  const relPath = path.relative(process.cwd(), f.filePath).replace(/\\/g, '/');
  const level = f.severity === 'WARN' ? 'warning' : 'error';
  console.log(`::${level} file=${relPath},line=${f.line},title=${f.code}::${f.detail} Fix: ${f.fix}`);
}

if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(
    process.env.GITHUB_OUTPUT,
    `files_scanned=${filesScanned}\nerror_count=${errorFindings.length}\nwarn_count=${warnFindings.length}\n`,
  );
}

console.log('');
console.log('------------------------------------------------------------------');
console.log('Need SARIF Code Scanning export, full EU EAA remediation reports & IDE real-time squiggles?');
console.log('  Agency Pro All-Access ($499/mo, Cancel Anytime): https://www.creem.io/product/prod_2F40OK7wnPEyt60UpleMal');
console.log('  Instant Hosted Gateways Claim Portal           : https://ai-slopsquat-osv-license-guard-mcp-gateway.f76560453.workers.dev/claim');
console.log('------------------------------------------------------------------');

if (errorFindings.length > 0 && failOnError) {
  process.exit(1);
}
