/**
 * SANAA Evolution Evaluator
 * Read-only project checks. It never edits source files, deploys, or executes code.
 */
const SECRET_PATTERNS = [
  { id: 'openai-key', re: /\bsk-[A-Za-z0-9_-]{20,}\b/, label: 'Possible exposed AI API key' },
  { id: 'private-key', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, label: 'Private key material found' },
  { id: 'generic-secret', re: /(?:api[_-]?key|secret|password)\s*[:=]\s*["'][^"']{8,}["']/i, label: 'Possible hard-coded secret' },
];

export function evaluateProject(files = []) {
  const findings = [];
  const names = new Set(files.map(f => String(f.path || '').replaceAll('\\', '/')));
  for (const file of files) {
    const path = String(file.path || 'unknown');
    const content = String(file.content || '');
    if (/\.(?:env|pem|key)$/i.test(path) && !/(^|\/)\.env\.example$/i.test(path)) {
      findings.push({ id: 'sensitive-file', severity: 'critical', path, message: 'Sensitive file should not be committed.' });
    }
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.re.test(content)) findings.push({ id: pattern.id, severity: 'critical', path, message: pattern.label });
    }
    if (/fetch\s*\([^)]*(?:api\.openai\.com|generativelanguage\.googleapis\.com)/i.test(content) && /(?:sk-|AIza)[A-Za-z0-9_-]{12,}/.test(content)) {
      findings.push({ id: 'client-secret-usage', severity: 'critical', path, message: 'A provider secret may be used in browser code.' });
    }
  }
  if (!names.has('AGENTS.md') && !names.has('README.md')) {
    findings.push({ id: 'missing-guidance', severity: 'low', path: '.', message: 'Add project guidance or a README.' });
  }
  if (![...names].some(p => /(^|\/)(tests?|__tests__)\//.test(p))) {
    findings.push({ id: 'missing-tests', severity: 'medium', path: '.', message: 'No test directory was supplied to the evaluator.' });
  }
  const critical = findings.filter(x => x.severity === 'critical').length;
  const score = Math.max(0, 100 - critical * 35 - findings.filter(x => x.severity === 'medium').length * 15 - findings.filter(x => x.severity === 'low').length * 5);
  return {
    version: '0.8.0',
    mode: 'read-only',
    score,
    deployAllowed: critical === 0,
    findings,
    evaluatedFiles: files.length,
    generatedAt: new Date().toISOString(),
  };
}

export function createImprovementProposals(report) {
  return (report?.findings || []).map((finding, index) => ({
    id: `sanaa-${finding.id}-${index + 1}`,
    title: `Address: ${finding.message}`,
    severity: finding.severity,
    target: finding.path,
    status: 'pending-human-review',
    action: 'manual-review-required',
  }));
}
