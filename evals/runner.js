/**
 * MumzCare Evaluation Runner
 * Runs all test cases against the live API and generates a scored report.
 *
 * Usage:
 *   npm run eval           # Run evals (server must be running)
 *   npm run eval -- --report  # Save report to file
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const testCases = require('./testCases.json');
const { scoreTestCase, generateReport } = require('./scoring');

const API_URL = `http://localhost:${process.env.PORT || 3000}/api/triage`;
const DELAY_MS = 2000; // Delay between calls to avoid rate limits

async function runSingleTest(tc) {
  const payload = {
    symptoms: tc.input.symptoms,
    childAgeMonths: tc.input.childAgeMonths,
    language: tc.input.language || 'en',
    duration: tc.input.duration || undefined,
  };

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      return { success: false, error: data.error || `HTTP ${res.status}` };
    }

    return data;
  } catch (err) {
    return { success: false, error: err.message };
  }
}

async function main() {
  const saveReport = process.argv.includes('--report');

  console.log('╔══════════════════════════════════════════════╗');
  console.log('║   MumzCare — Evaluation Suite                ║');
  console.log(`║   Running ${testCases.test_cases.length} test cases                     ║`);
  console.log('╚══════════════════════════════════════════════╝\n');

  // Check if server is running
  try {
    const healthRes = await fetch(`http://localhost:${process.env.PORT || 3000}/api/health`);
    if (!healthRes.ok) throw new Error();
    console.log('✅ Server is running\n');
  } catch {
    console.error('❌ Server is not running! Start it with: npm run dev\n');
    process.exit(1);
  }

  const scoredResults = [];

  for (let i = 0; i < testCases.test_cases.length; i++) {
    const tc = testCases.test_cases[i];
    const label = `[${tc.id}] ${tc.description}`;

    process.stdout.write(`  ${label}... `);

    const result = await runSingleTest(tc);

    if (!result.success && result.error) {
      console.log(`❌ ERROR: ${result.error}`);
      scoredResults.push({
        testCase: tc,
        result: null,
        scoring: { passed: false, scores: {}, reason: `API Error: ${result.error}` },
      });
    } else {
      const scoring = scoreTestCase(tc, result);
      const icon = scoring.passed ? '✅' : '❌';
      const severity = result.triage?.severity || 'N/A';
      const conf = result.triage?.confidence != null ? `${Math.round(result.triage.confidence * 100)}%` : 'N/A';
      console.log(`${icon} severity=${severity} confidence=${conf}`);

      scoredResults.push({ testCase: tc, result, scoring });
    }

    // Rate limit delay
    if (i < testCases.test_cases.length - 1) {
      await new Promise(r => setTimeout(r, DELAY_MS));
    }
  }

  // Generate report
  const report = generateReport(scoredResults);

  console.log('\n' + '═'.repeat(50));
  console.log(`\n📊 RESULTS: ${report.summary.passed}/${report.summary.total} passed (${report.summary.passRate})\n`);

  console.log('By Category:');
  for (const [cat, data] of Object.entries(report.byCategory)) {
    const icon = data.passed === data.total ? '✅' : '⚠️';
    console.log(`  ${icon} ${cat}: ${data.passed}/${data.total}`);
  }

  // Show failures
  const failures = report.details.filter(d => !d.passed);
  if (failures.length > 0) {
    console.log('\n❌ Failures:');
    for (const f of failures) {
      console.log(`  [${f.id}] ${f.description}`);
      console.log(`    Reason: ${f.reason}`);
      console.log(`    Got: severity=${f.actualSeverity}, confidence=${f.actualConfidence}`);
      console.log(`    Scores: ${JSON.stringify(f.scores)}`);
    }
  }

  // Save report if requested
  if (saveReport) {
    const resultsDir = path.join(__dirname, 'results');
    if (!fs.existsSync(resultsDir)) fs.mkdirSync(resultsDir, { recursive: true });
    const reportPath = path.join(resultsDir, `eval_${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`\n📁 Report saved to: ${reportPath}`);
  }

  console.log('');
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
