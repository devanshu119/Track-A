/**
 * Triage API Route
 * POST /api/triage — Main endpoint for symptom triage
 */

const express = require('express');
const { TriageRequestSchema } = require('../schemas/triageSchema');
const { runTriage } = require('../services/triageEngine');

const router = express.Router();

router.post('/triage', async (req, res) => {
  try {
    // Validate request body
    const validation = TriageRequestSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid request',
        details: validation.error.issues.map(i => ({
          field: i.path.join('.'),
          message: i.message,
        })),
      });
    }

    const input = validation.data;
    console.log(`[API] Triage request: age=${input.childAgeMonths}mo, lang=${input.language}, symptoms="${input.symptoms.substring(0, 80)}..."`);

    // Run the triage pipeline
    const result = await runTriage(input);

    return res.json(result);

  } catch (err) {
    console.error(`[API Error] ${err.message}`);
    return res.status(500).json({
      success: false,
      error: 'An error occurred while processing your request. Please try again.',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
});

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'MumzCare Pediatric Triage',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
