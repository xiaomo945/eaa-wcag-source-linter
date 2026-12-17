'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vscode = require('vscode');
const { exportProRemediationBundle, isSupportedTarget, scanFileContent, scanWorkspaceDirectory } = require('./wcagEngine');
const { verifyOfflineLicenseKey } = require('./licenseVerifier');

const LICENSE_SECRET_KEY = 'eaaWcagLinter.offlineLicenseKey';
const PURCHASE_URL = 'https://www.creem.io/product/prod_YVZgW9vWTkLqxrYAU6LDX';

class WcagTreeItem extends vscode.TreeItem {
  constructor(label, description = '', collapsibleState = vscode.TreeItemCollapsibleState.None, command = undefined) {
    super(label, collapsibleState);
    this.description = description;
    this.command = command;
  }
}

class EaaWcagTreeProvider {
  constructor() {
    this._onDidChangeTreeData = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._onDidChangeTreeData.event;
    this.lastAudit = null;
    this.licenseStatus = { valid: false, tier: 'FREE', family: null };
  }

  refresh(audit, licenseStatus) {
    this.lastAudit = audit;
    this.licenseStatus = licenseStatus;
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element) {
    return element;
  }

  getChildren(element) {
    if (element) return [];
    const items = [];
    const licLabel = this.licenseStatus?.valid
      ? `PRO UNLOCKED (${this.licenseStatus.family})`
      : 'FREE TIER (Activate EA1 / BP1)';
    items.push(
      new WcagTreeItem(
        `License: ${licLabel}`,
        this.licenseStatus?.valid ? this.licenseStatus.holder : 'Click to enter Ed25519 key',
        vscode.TreeItemCollapsibleState.None,
        { command: 'eaaWcag.activateLicense', title: 'Activate Offline License Key' }
      )
    );
    items.push(
      new WcagTreeItem(
        'Scan Source Files Now',
        'HTML, JSX, TSX, Vue, Svelte, CSS',
        vscode.TreeItemCollapsibleState.None,
        { command: 'eaaWcag.scanWorkspace', title: 'Scan Workspace' }
      )
    );
    items.push(
      new WcagTreeItem(
        'Pro: Export Remediation & SARIF',
        this.licenseStatus?.valid ? 'Writes .eaa-wcag-audit/' : 'Requires EA1 ($39) / BP1 key',
        vscode.TreeItemCollapsibleState.None,
        { command: 'eaaWcag.exportProReport', title: 'Export Pro Remediation Report' }
      )
    );

    if (this.lastAudit) {
      const m = this.lastAudit.metrics;
      items.push(new WcagTreeItem(`Findings: ${m.errorCount} ERR / ${m.warnCount} WARN`, `${this.lastAudit.scannedFiles.length} file(s)`));
      for (const f of this.lastAudit.findings.slice(0, 30)) {
        const lineNum = Math.max(0, (f.line || 1) - 1);
        items.push(
          new WcagTreeItem(
            `[WCAG ${f.wcag}] ${f.code}`,
            `${f.target} — ${f.detail}`,
            vscode.TreeItemCollapsibleState.None,
            f.filePath && fs.existsSync(f.filePath)
              ? {
                  command: 'vscode.open',
                  title: 'Open Finding',
                  arguments: [vscode.Uri.file(f.filePath), { selection: new vscode.Range(lineNum, 0, lineNum, 0) }],
                }
              : undefined
          )
        );
      }
    }
    return items;
  }
}

function toDiagnostics(findings) {
  return findings.map((f) => {
    const lineIdx = Math.max(0, (f.line || 1) - 1);
    const diag = new vscode.Diagnostic(
      new vscode.Range(lineIdx, 0, lineIdx, 200),
      `[WCAG ${f.wcag} | ${f.code}] ${f.detail} | Fix: ${f.fix}`,
      f.severity === 'WARN' ? vscode.DiagnosticSeverity.Warning : vscode.DiagnosticSeverity.Error
    );
    diag.source = 'EAA WCAG 2.2 Linter';
    diag.code = f.code;
    return diag;
  });
}

async function activate(context) {
  const diagnostics = vscode.languages.createDiagnosticCollection('eaa-wcag-source-linter');
  const treeProvider = new EaaWcagTreeProvider();
  vscode.window.registerTreeDataProvider('eaaWcagLinterView', treeProvider);

  async function getLicenseStatus() {
    const stored = await context.secrets.get(LICENSE_SECRET_KEY);
    return verifyOfflineLicenseKey(stored || '');
  }

  function getPrimaryRoot() {
    const folders = vscode.workspace.workspaceFolders;
    if (folders && folders.length > 0) return folders[0].uri.fsPath;
    const ed = vscode.window.activeTextEditor;
    if (ed && ed.document.uri.scheme === 'file') return path.dirname(ed.document.uri.fsPath);
    return null;
  }

  function lintDocument(doc) {
    if (!doc || doc.uri.scheme !== 'file' || !isSupportedTarget(doc.uri.fsPath)) return;
    const res = scanFileContent(doc.uri.fsPath, doc.getText());
    diagnostics.set(doc.uri, toDiagnostics(res.findings));
  }

  async function runScan({ showToast = false } = {}) {
    const rootDir = getPrimaryRoot();
    const licenseStatus = await getLicenseStatus();
    if (!rootDir) {
      treeProvider.refresh(null, licenseStatus);
      return null;
    }
    const audit = scanWorkspaceDirectory(rootDir);
    diagnostics.clear();
    const byFile = new Map();
    for (const f of audit.findings) {
      if (!byFile.has(f.filePath)) byFile.set(f.filePath, []);
      byFile.get(f.filePath).push(f);
    }
    for (const [fp, list] of byFile.entries()) {
      diagnostics.set(vscode.Uri.file(fp), toDiagnostics(list));
    }
    for (const doc of vscode.workspace.textDocuments) lintDocument(doc);
    treeProvider.refresh(audit, licenseStatus);
    if (showToast) {
      vscode.window.showInformationMessage(
        `EAA WCAG Linter: ${audit.metrics.errorCount} ERR, ${audit.metrics.warnCount} WARN across ${audit.scannedFiles.length} file(s).`
      );
    }
    return audit;
  }

  context.subscriptions.push(
    diagnostics,
    vscode.workspace.onDidOpenTextDocument((doc) => lintDocument(doc)),
    vscode.workspace.onDidChangeTextDocument((e) => lintDocument(e.document)),
    vscode.workspace.onDidSaveTextDocument(() => runScan({ showToast: false })),
    vscode.commands.registerCommand('eaaWcag.scanWorkspace', async () => runScan({ showToast: true })),
    vscode.commands.registerCommand('eaaWcag.activateLicense', async () => {
      const key = await vscode.window.showInputBox({
        prompt: 'Enter your EA1. (Pro $39) or BP1. (Suite Pass) offline Ed25519 key',
        placeHolder: 'EA1.eyJ...',
        ignoreFocusOut: true,
        password: true,
      });
      if (!key) return;
      const verified = verifyOfflineLicenseKey(key);
      if (!verified.valid) {
        vscode.window.showErrorMessage(`Invalid or expired offline license key (${verified.reason}).`);
        return;
      }
      await context.secrets.store(LICENSE_SECRET_KEY, key.trim());
      await runScan({ showToast: false });
      vscode.window.showInformationMessage(`Unlocked ${verified.productLabel} for ${verified.holder}.`);
    }),
    vscode.commands.registerCommand('eaaWcag.clearLicense', async () => {
      await context.secrets.delete(LICENSE_SECRET_KEY);
      await runScan({ showToast: false });
      vscode.window.showInformationMessage('EAA WCAG Linter license cleared.');
    }),
    vscode.commands.registerCommand('eaaWcag.exportProReport', async () => {
      const licenseStatus = await getLicenseStatus();
      if (!licenseStatus.valid) {
        const pick = await vscode.window.showWarningMessage(
          'Exporting .eaa-wcag-audit/ SARIF & Markdown remediation report requires an EA1 ($39) or BP1 key.',
          'Activate License Key',
          'Get Pro License'
        );
        if (pick === 'Activate License Key') await vscode.commands.executeCommand('eaaWcag.activateLicense');
        else if (pick === 'Get Pro License') vscode.env.openExternal(vscode.Uri.parse(PURCHASE_URL));
        return;
      }
      const rootDir = getPrimaryRoot();
      if (!rootDir) return;
      const out = exportProRemediationBundle(rootDir, { writeOutputs: true });
      treeProvider.refresh(out, licenseStatus);
      vscode.window.showInformationMessage(`Exported .eaa-wcag-audit/ (${out.metrics.total} WCAG findings).`);
    })
  );

  await runScan({ showToast: false });
}

function deactivate() {}

module.exports = { activate, deactivate };
