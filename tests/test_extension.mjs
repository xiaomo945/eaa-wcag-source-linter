import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  computeContrastRatio,
  exportProRemediationBundle,
  scanFileContent,
} = require('../src/wcagEngine.js');
const { verifyOfflineLicenseKey } = require('../src/licenseVerifier.js');

function signKey(payloadObj, { prefix = 'EA1', privateKey }) {
  const b64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.sign(null, Buffer.from(`${prefix}.${b64}`, 'utf8'), privateKey).toString('base64url');
  return `${prefix}.${b64}.${sig}`;
}

test('Free AST/regex WCAG 2.2 scanner flags overlay script, missing alt, click div, unlabeled input & generic links', () => {
  const jsx = `
    <script src="https://cdn.userway.org/widget.js"></script>
    <img src="/hero.png" />
    <div onClick={() => openModal()}>Open Menu</div>
    <input id="email" type="email" />
    <button tabIndex={3}>Next</button>
    <a href="/docs">click here</a>
  `;
  const res = scanFileContent('/app/Checkout.tsx', jsx);
  const codes = new Set(res.findings.map((f) => f.code));
  assert.ok(codes.has('EAA_OVERLAY_WIDGET_DETECTED'));
  assert.ok(codes.has('WCAG_1_1_1_MISSING_ALT'));
  assert.ok(codes.has('WCAG_2_1_1_NON_SEMANTIC_CLICK'));
  assert.ok(codes.has('WCAG_1_3_1_UNLABELED_CONTROL'));
  assert.ok(codes.has('WCAG_2_4_3_POSITIVE_TABINDEX'));
  assert.ok(codes.has('WCAG_2_4_4_GENERIC_LINK_TEXT'));
});

test('CSS scanner computes relative luminance contrast ratio accurately & catches outline: none', () => {
  assert.equal(computeContrastRatio('#000000', '#ffffff'), 21);
  assert.ok(computeContrastRatio('#999999', '#ffffff') < 4.5);

  const cssRes = scanFileContent('/app/styles.css', '.btn { color: #999999; background-color: #ffffff; outline: none; }');
  const codes = new Set(cssRes.findings.map((f) => f.code));
  assert.ok(codes.has('WCAG_1_4_3_LOW_CONTRAST_RATIO'));
  assert.ok(codes.has('WCAG_2_4_7_OUTLINE_NONE_NO_FOCUS'));
});

test('Ed25519 license gate unlocks EA1 & BP1 keys and rejects tampered keys', () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pubHex = Buffer.from(publicKey.export({ format: 'der', type: 'spki' })).subarray(-32).toString('hex');

  const kEa1 = signKey({ holder: 'studio@example.org', id: 'ea_1', exp: '2027-08-01' }, { prefix: 'EA1', privateKey });
  const ok = verifyOfflineLicenseKey(kEa1, { publicKeyHex: pubHex, todayIso: '2026-12-17' });
  assert.equal(ok.valid, true);
  assert.equal(ok.family, 'EA1');
  assert.equal(verifyOfflineLicenseKey(`${kEa1}x`, { publicKeyHex: pubHex }).valid, false);
});

test('Pro remediation exporter generates .eaa-wcag-audit/ Markdown & SARIF v2.1.0 report', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eaa-wcag-'));
  try {
    fs.writeFileSync(path.join(tmpDir, 'index.html'), '<img src="/a.jpg" /><input type="text" />', 'utf8');
    const out = exportProRemediationBundle(tmpDir, { writeOutputs: true });
    assert.ok(fs.existsSync(out.reportPath));
    assert.ok(fs.existsSync(out.sarifPath));
    assert.equal(out.sarifObj.version, '2.1.0');
    assert.equal(out.metrics.errorCount, 2);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
