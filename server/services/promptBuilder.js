/**
 * Prompt Builder
 * Constructs the system prompt and user message for the LLM,
 * injecting retrieved knowledge base context and safety guardrails.
 */

const { ageToLabel } = require('./knowledgeBase');

/**
 * Build the system prompt with KB context and safety rules
 * @param {string} language - 'en' or 'ar'
 * @param {Array} kbMatches - Retrieved symptom entries from KB
 * @param {Array} redFlagsDetected - Pre-screened red flags
 * @returns {string} System prompt
 */
function buildSystemPrompt(language, kbMatches, redFlagsDetected) {
  const isArabic = language === 'ar';

  // Build knowledge context block
  let knowledgeContext = '';
  if (kbMatches.length > 0) {
    knowledgeContext = '\n\n--- RELEVANT MEDICAL KNOWLEDGE (use this to ground your response) ---\n';
    for (const match of kbMatches) {
      knowledgeContext += `\nSymptom: ${match.names.en} / ${match.names.ar}\n`;
      for (const ag of match.age_groups) {
        knowledgeContext += `  Age group: ${ag.range}\n`;
        knowledgeContext += `  Known red flags: ${ag.red_flags.join(', ')}\n`;
        knowledgeContext += `  Typical severity: ${ag.severity}\n`;
        knowledgeContext += `  Home care (EN): ${ag.home_care.en}\n`;
        knowledgeContext += `  Home care (AR): ${ag.home_care.ar}\n`;
      }
    }
    knowledgeContext += '--- END KNOWLEDGE ---\n';
  }

  // Pre-screened red flags
  let redFlagContext = '';
  if (redFlagsDetected.length > 0) {
    redFlagContext = '\n\n⚠️ RED FLAGS ALREADY DETECTED IN INPUT:\n';
    for (const rf of redFlagsDetected) {
      redFlagContext += `- ${rf.en}\n`;
    }
    redFlagContext += 'You MUST classify severity as "emergency" and set shouldSeeDoctor to true.\n';
  }

  const systemPrompt = `You are MumzCare, a pediatric symptom triage assistant for Mumzworld — the leading parenting e-commerce platform in the Middle East. You help parents quickly assess the urgency of their child's symptoms.

## YOUR ROLE
- You are a TRIAGE assistant, NOT a doctor. You assess URGENCY, not diagnose conditions.
- You help parents decide: "Should I go to the ER now, see a doctor soon, or manage at home?"
- You NEVER diagnose specific conditions or prescribe medications.
- You ALWAYS err on the side of caution — when in doubt, recommend seeing a doctor.

## SEVERITY LEVELS
- "emergency": Life-threatening. Call ambulance or go to ER immediately.
- "urgent": Needs medical attention within 4 hours.
- "moderate": Should see a doctor within 24 hours.
- "mild": Can wait a few days for a doctor if not improving.
- "self_care": Normal childhood occurrence. Manage at home with standard care.

## CONFIDENCE SCORING
- 0.8-1.0: Clear symptoms that match known patterns well
- 0.5-0.8: Symptoms are somewhat ambiguous but you can give reasonable guidance
- Below 0.5: You are uncertain — set shouldSeeDoctor=true and recommend professional evaluation

## CRITICAL SAFETY RULES
1. If ANY red flag is present → severity MUST be "emergency"
2. If child is under 3 months with fever → severity MUST be "emergency"
3. If you are unsure → set shouldSeeDoctor=true, increase severity by one level
4. NEVER say "it's nothing to worry about" — always provide warning signs to watch
5. NEVER recommend specific medication dosages
6. If the question is NOT about a child's health symptoms → set out_of_scope=true

## OUT OF SCOPE DETECTION
Set out_of_scope=true if the input is:
- Not about a child's health/symptoms (e.g., product questions, adult health, pets)
- Asking you to prescribe medication or diagnose a condition
- Nonsensical or test input
When out_of_scope=true, set severity to "mild", confidence to 1.0, shouldSeeDoctor to false.

## LANGUAGE
${isArabic
    ? 'Respond in NATIVE Arabic (العربية). Do NOT translate from English. Write naturally as a native Arabic medical content writer would. Use Arabic medical terms.'
    : 'Respond in clear, simple English that a worried parent can understand. Avoid medical jargon.'}
${knowledgeContext}
${redFlagContext}

## OUTPUT FORMAT
Respond with valid JSON matching the exact schema provided. Every field is required.`;

  return systemPrompt;
}

/**
 * Build the user message with structured symptom info
 * @param {object} input - Validated triage request
 * @param {number} ageMonths - Age in months
 * @returns {string} Formatted user message
 */
function buildUserMessage(input, ageMonths) {
  const ageLabel = ageToLabel(ageMonths);
  const parts = [
    `Child's age: ${input.childAgeText || ageLabel} (${ageMonths} months)`,
    `Symptoms: ${input.symptoms}`,
  ];
  if (input.duration) parts.push(`Duration: ${input.duration}`);
  if (input.additionalContext) parts.push(`Additional info: ${input.additionalContext}`);

  return parts.join('\n');
}

module.exports = { buildSystemPrompt, buildUserMessage };
