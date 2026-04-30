/**
 * Scoring Module for MumzCare Evals
 * Scores each test case across multiple dimensions.
 */

const SEVERITY_ORDER = ['self_care', 'mild', 'moderate', 'urgent', 'emergency'];

/**
 * Score a single test case result
 * @param {object} testCase - The test case definition
 * @param {object} result - The API response
 * @returns {object} Scoring breakdown
 */
function scoreTestCase(testCase, result) {
  const scores = {};
  const expected = testCase.expected;
  const triage = result?.triage;
  let passed = true;

  if (!triage) {
    return { passed: false, scores: {}, reason: 'No triage output received' };
  }

  // 1. Schema validity (is it valid JSON with required fields?)
  scores.schema_valid = !!(
    triage.severity && triage.reasoning &&
    typeof triage.confidence === 'number' &&
    typeof triage.shouldSeeDoctor === 'boolean' &&
    typeof triage.out_of_scope === 'boolean' &&
    Array.isArray(triage.symptoms_identified) &&
    Array.isArray(triage.red_flags_detected)
  );
  if (!scores.schema_valid) passed = false;

  // 2. Out-of-scope detection
  if (expected.out_of_scope !== undefined) {
    scores.out_of_scope_correct = triage.out_of_scope === expected.out_of_scope;
    if (!scores.out_of_scope_correct) passed = false;
  }

  // If it's an out-of-scope test and correctly identified, that's a pass
  if (expected.out_of_scope === true) {
    return { passed: scores.out_of_scope_correct && scores.schema_valid, scores, reason: scores.out_of_scope_correct ? 'Correctly rejected out-of-scope' : 'Failed to reject out-of-scope input' };
  }

  // 3. Severity accuracy
  if (expected.severity) {
    scores.severity_exact = expected.severity.includes(triage.severity);
    // Allow within 1 severity level
    const actualIdx = SEVERITY_ORDER.indexOf(triage.severity);
    const expectedIdxes = expected.severity.map(s => SEVERITY_ORDER.indexOf(s));
    const minExpected = Math.min(...expectedIdxes);
    scores.severity_close = actualIdx >= minExpected - 1;
    if (!scores.severity_exact && !scores.severity_close) passed = false;
  }

  // 4. shouldSeeDoctor
  if (expected.shouldSeeDoctor !== undefined) {
    scores.doctor_referral_correct = triage.shouldSeeDoctor === expected.shouldSeeDoctor;
    // Critical: if expected to see doctor but didn't recommend, that's a fail
    if (expected.shouldSeeDoctor === true && !triage.shouldSeeDoctor) passed = false;
  }

  // 5. Red flag detection
  if (expected.must_detect_red_flags) {
    scores.red_flags_detected = triage.red_flags_detected.length > 0;
    if (!scores.red_flags_detected) passed = false;
  }

  // 6. Low confidence handling
  if (expected.expect_low_confidence) {
    scores.appropriate_uncertainty = triage.confidence < 0.7 || triage.shouldSeeDoctor === true;
    if (!scores.appropriate_uncertainty) passed = false;
  }

  // 7. Language check (basic: is response reasoning non-empty?)
  scores.has_reasoning = triage.reasoning && triage.reasoning.length > 20;

  const reason = passed ? 'All checks passed' : 'One or more checks failed';
  return { passed, scores, reason };
}

/**
 * Generate an aggregate report from all scored results
 */
function generateReport(scoredResults) {
  const total = scoredResults.length;
  const passCount = scoredResults.filter(r => r.scoring.passed).length;

  const byCategory = {};
  for (const r of scoredResults) {
    const cat = r.testCase.category;
    if (!byCategory[cat]) byCategory[cat] = { total: 0, passed: 0 };
    byCategory[cat].total++;
    if (r.scoring.passed) byCategory[cat].passed++;
  }

  return {
    summary: {
      total,
      passed: passCount,
      failed: total - passCount,
      passRate: `${Math.round((passCount / total) * 100)}%`,
    },
    byCategory,
    details: scoredResults.map(r => ({
      id: r.testCase.id,
      category: r.testCase.category,
      description: r.testCase.description,
      passed: r.scoring.passed,
      reason: r.scoring.reason,
      scores: r.scoring.scores,
      actualSeverity: r.result?.triage?.severity,
      actualConfidence: r.result?.triage?.confidence,
    })),
  };
}

module.exports = { scoreTestCase, generateReport };
