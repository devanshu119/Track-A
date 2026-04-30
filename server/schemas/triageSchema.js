const { z } = require('zod');

// --- Input Schema ---
const TriageRequestSchema = z.object({
  symptoms: z.string().min(3, 'Please describe the symptoms'),
  childAgeMonths: z.number().min(0).max(216),
  childAgeText: z.string().optional(),
  duration: z.string().optional(),
  language: z.enum(['en', 'ar']).default('en'),
  additionalContext: z.string().optional(),
});

// --- LLM Output Schema (what we enforce on the model) ---
const TriageOutputSchema = z.object({
  severity: z.enum(['emergency', 'urgent', 'moderate', 'mild', 'self_care']),
  confidence: z.number().min(0).max(1),
  shouldSeeDoctor: z.boolean(),
  timeframe: z.enum([
    'call_emergency_now',
    'go_to_er_immediately',
    'within_4_hours',
    'within_24_hours',
    'within_a_few_days',
    'monitor_at_home',
  ]),
  reasoning: z.string().min(1),
  symptoms_identified: z.array(z.string()),
  red_flags_detected: z.array(z.string()),
  home_care_advice: z.array(z.string()),
  warning_signs_to_watch: z.array(z.string()),
  out_of_scope: z.boolean(),
  out_of_scope_reason: z.string().optional(),
});

// JSON Schema version for OpenRouter response_format
const triageJsonSchema = {
  name: 'pediatric_triage_output',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      severity: { type: 'string', enum: ['emergency', 'urgent', 'moderate', 'mild', 'self_care'] },
      confidence: { type: 'number' },
      shouldSeeDoctor: { type: 'boolean' },
      timeframe: {
        type: 'string',
        enum: ['call_emergency_now', 'go_to_er_immediately', 'within_4_hours', 'within_24_hours', 'within_a_few_days', 'monitor_at_home'],
      },
      reasoning: { type: 'string' },
      symptoms_identified: { type: 'array', items: { type: 'string' } },
      red_flags_detected: { type: 'array', items: { type: 'string' } },
      home_care_advice: { type: 'array', items: { type: 'string' } },
      warning_signs_to_watch: { type: 'array', items: { type: 'string' } },
      out_of_scope: { type: 'boolean' },
      out_of_scope_reason: { type: 'string' },
    },
    required: [
      'severity', 'confidence', 'shouldSeeDoctor', 'timeframe',
      'reasoning', 'symptoms_identified', 'red_flags_detected',
      'home_care_advice', 'warning_signs_to_watch', 'out_of_scope',
    ],
    additionalProperties: false,
  },
};

module.exports = { TriageRequestSchema, TriageOutputSchema, triageJsonSchema };
