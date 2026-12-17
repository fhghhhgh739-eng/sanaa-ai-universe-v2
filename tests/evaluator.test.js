import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateProject, createImprovementProposals } from '../src/evolution/evaluator.js';

test('clean project has no critical findings', () => {
  const report = evaluateProject([{path:'README.md', content:'SANAA'}, {path:'tests/basic.test.js', content:'ok'}]);
  assert.equal(report.deployAllowed, true);
  assert.equal(report.score, 100);
});

test('detects a likely hard-coded API key', () => {
  const report = evaluateProject([{path:'src/config.js', content:'const api_key = "sk-123456789012345678901234";'}]);
  assert.equal(report.deployAllowed, false);
  assert.ok(report.findings.some(x => x.id === 'openai-key' || x.id === 'generic-secret'));
});

test('proposals require human review and do not claim automatic changes', () => {
  const report = evaluateProject([{path:'.env', content:'LOCAL=1'}]);
  const proposals = createImprovementProposals(report);
  assert.equal(proposals[0].status, 'pending-human-review');
  assert.equal(proposals[0].action, 'manual-review-required');
});
