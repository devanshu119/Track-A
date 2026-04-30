/**
 * Triage Engine — Core Pipeline
 * Orchestrates: Input → KB Retrieval → Red Flag Screening → LLM Call → Validation → Response
 *
 * Key design: KB data ALWAYS provides the foundation. LLM enhances it when available.
 */

const { TriageOutputSchema } = require('../schemas/triageSchema');
const { retrieveSymptoms, getProductRecommendations } = require('./knowledgeBase');
const { screenRedFlags } = require('./redFlagScreener');
const { buildSystemPrompt, buildUserMessage } = require('./promptBuilder');
const { callLLM } = require('./openRouterClient');
const { checkDemoCache } = require('./demoCache');

// Medical disclaimer — always included
const DISCLAIMER = {
  en: 'This is an AI-based triage tool for informational purposes only. It is NOT a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider for your child\'s health concerns. In emergencies, call your local emergency number immediately.',
  ar: 'هذه أداة فرز ذكية لأغراض إعلامية فقط. لا تُغني عن الاستشارة الطبية المتخصصة أو التشخيص أو العلاج. استشر دائماً مقدم رعاية صحية مؤهل بشأن صحة طفلك. في حالات الطوارئ، اتصل برقم الطوارئ المحلي فوراً.',
};

/**
 * Build a complete KB-based assessment (always available, no LLM needed)
 */
function buildKBAssessment(input, kbMatches, redFlagResult, language) {
  const isEmergency = redFlagResult.hasRedFlags;
  const isArabic = language === 'ar';

  // Determine severity from KB age-group data
  let severity = 'moderate';
  if (isEmergency) {
    severity = 'emergency';
  } else if (kbMatches.length > 0) {
    const severityOrder = ['emergency', 'urgent', 'moderate', 'mild', 'self_care'];
    for (const level of severityOrder) {
      const hasLevel = kbMatches.some(m => m.age_groups.some(ag => ag.severity === level));
      if (hasLevel) { severity = level; break; }
    }
  }

  // Symptom names from KB
  const symptomsIdentified = kbMatches.map(m => isArabic ? m.names.ar : m.names.en);

  // Reasoning from KB context
  let reasoning;
  if (isEmergency) {
    const flagNames = redFlagResult.detectedFlags.map(f => isArabic ? f.ar : f.en).join(isArabic ? '، ' : ', ');
    reasoning = isArabic
      ? `تم اكتشاف علامات خطر: ${flagNames}. هذه الحالة تتطلب تقييماً طبياً فورياً. الأعراض المحددة: ${symptomsIdentified.join('، ') || 'غير محددة'}. يرجى الاتصال بالطوارئ أو التوجه لأقرب مستشفى فوراً.`
      : `Critical red flags detected: ${flagNames}. This requires immediate medical attention. Symptoms identified: ${symptomsIdentified.join(', ') || 'unspecified'}. Please call emergency services or go to the nearest hospital immediately.`;
  } else if (kbMatches.length > 0) {
    // Build a more descriptive assessment from KB
    const descriptions = kbMatches.map(m => {
      const desc = isArabic ? m.names.ar : m.names.en;
      const ageGroup = m.age_groups[0]; // Best matched age group
      const sevLabel = ageGroup?.severity || 'moderate';
      return desc;
    });
    const ageText = input.childAgeMonths >= 12
      ? `${Math.floor(input.childAgeMonths / 12)} ${isArabic ? 'سنة' : 'year(s)'}`
      : `${input.childAgeMonths} ${isArabic ? 'شهر' : 'month(s)'}`;

    reasoning = isArabic
      ? `بناءً على الأعراض المذكورة (${descriptions.join('، ')}), وعمر الطفل (${ageText}), تم تصنيف الحالة كـ "${severity === 'self_care' ? 'عناية منزلية' : severity === 'mild' ? 'خفيفة' : severity === 'moderate' ? 'متوسطة' : severity === 'urgent' ? 'عاجلة' : 'طارئة'}". ${severity === 'self_care' || severity === 'mild' ? 'يمكن التعامل مع هذه الأعراض في المنزل مع مراقبة الطفل.' : 'ننصح بمراجعة الطبيب للتقييم.'}`
      : `Based on the reported symptoms (${descriptions.join(', ')}), and your child's age (${ageText}), this has been assessed as "${severity.replace('_', ' ')}". ${severity === 'self_care' || severity === 'mild' ? 'These symptoms can typically be managed at home with monitoring.' : 'We recommend consulting a doctor for a proper evaluation.'}`;
  } else {
    reasoning = isArabic
      ? 'لم نتمكن من مطابقة الأعراض بدقة في قاعدة بياناتنا. ننصح باستشارة الطبيب للتقييم والاطمئنان.'
      : 'We could not precisely match the described symptoms in our knowledge base. We recommend consulting a doctor for a proper evaluation.';
  }

  // Home care advice from KB
  const homeCareAdvice = [];
  for (const match of kbMatches) {
    for (const ag of match.age_groups) {
      const advice = isArabic ? ag.home_care.ar : ag.home_care.en;
      if (advice && !homeCareAdvice.includes(advice)) {
        homeCareAdvice.push(advice);
      }
    }
  }

  // Warning signs from KB
  const warningSignsToWatch = [];
  for (const match of kbMatches) {
    for (const ag of match.age_groups) {
      for (const rf of ag.red_flags) {
        if (!warningSignsToWatch.includes(rf)) {
          warningSignsToWatch.push(rf);
        }
      }
    }
  }
  if (warningSignsToWatch.length === 0) {
    warningSignsToWatch.push(isArabic ? 'أي تدهور في حالة الطفل' : 'Any worsening of the child\'s condition');
  }

  // Timeframe
  let timeframe = 'within_24_hours';
  if (severity === 'emergency') timeframe = 'call_emergency_now';
  else if (severity === 'urgent') timeframe = 'within_4_hours';
  else if (severity === 'moderate') timeframe = 'within_24_hours';
  else if (severity === 'mild') timeframe = 'within_a_few_days';
  else if (severity === 'self_care') timeframe = 'monitor_at_home';

  return {
    severity,
    confidence: isEmergency ? 0.95 : (kbMatches.length > 0 ? 0.75 : 0.4),
    shouldSeeDoctor: !['self_care', 'mild'].includes(severity),
    timeframe,
    reasoning,
    symptoms_identified: symptomsIdentified,
    red_flags_detected: redFlagResult.detectedFlags.map(f => isArabic ? f.ar : f.en),
    home_care_advice: homeCareAdvice,
    warning_signs_to_watch: warningSignsToWatch,
    out_of_scope: false,
  };
}

/**
 * Run the full triage pipeline
 * @param {object} input - Validated request (symptoms, childAgeMonths, language, etc.)
 * @returns {object} Complete triage response
 */
async function runTriage(input) {
  const { symptoms, childAgeMonths, language } = input;
  const isArabic = language === 'ar';
  const startTime = Date.now();

  // Step 0: Check demo cache for instant responses
  const cachedResponse = checkDemoCache(symptoms, childAgeMonths, language);
  if (cachedResponse) {
    const elapsed = Date.now() - startTime;
    cachedResponse.metadata.processingTimeMs = elapsed;
    console.log(`[Triage] Demo cache hit — responded in ${elapsed}ms`);
    return cachedResponse;
  }

  // Step 1: Retrieve relevant knowledge from KB
  const kbMatches = retrieveSymptoms(symptoms, childAgeMonths);
  const matchedSymptomIds = kbMatches.map(m => m.id);
  console.log(`[KB] Matched symptoms: ${matchedSymptomIds.join(', ') || 'none'}`);

  // Step 2: Pre-screen for red flags
  const redFlagResult = screenRedFlags(symptoms, childAgeMonths);
  if (redFlagResult.hasRedFlags) {
    console.log(`[RED FLAG] Detected: ${redFlagResult.detectedFlags.map(f => f.id).join(', ')}`);
  }

  // Step 3: Build the KB-based preliminary assessment (ALWAYS available)
  const kbAssessment = buildKBAssessment(input, kbMatches, redFlagResult, language);
  console.log(`[KB Assessment] severity=${kbAssessment.severity} confidence=${kbAssessment.confidence}`);

  // Step 4: Build prompts and try LLM
  const systemPrompt = buildSystemPrompt(language, kbMatches, redFlagResult.detectedFlags);
  const userMessage = buildUserMessage(input, childAgeMonths);

  let triageResult = kbAssessment; // Start with KB assessment as the base

  try {
    const llmOutput = await callLLM(systemPrompt, userMessage);
    const validation = TriageOutputSchema.safeParse(llmOutput);

    if (validation.success) {
      // LLM succeeded and passed validation — use it as the primary result
      triageResult = validation.data;
      console.log(`[LLM] ✅ Valid response, severity=${triageResult.severity}`);

      // Enrich LLM result with KB data where LLM left gaps
      if (triageResult.symptoms_identified.length === 0 && kbAssessment.symptoms_identified.length > 0) {
        triageResult.symptoms_identified = kbAssessment.symptoms_identified;
      }
      if (triageResult.home_care_advice.length === 0 && kbAssessment.home_care_advice.length > 0) {
        triageResult.home_care_advice = kbAssessment.home_care_advice;
      }
      if (triageResult.warning_signs_to_watch.length === 0 && kbAssessment.warning_signs_to_watch.length > 0) {
        triageResult.warning_signs_to_watch = kbAssessment.warning_signs_to_watch;
      }
    } else {
      console.warn(`[Validation] Schema failed, merging LLM reasoning with KB assessment`);
      // Use KB assessment as base, but pull in any useful LLM data
      if (llmOutput?.reasoning && llmOutput.reasoning.length > 30) {
        triageResult.reasoning = llmOutput.reasoning;
      }
      if (llmOutput?.severity && ['emergency', 'urgent', 'moderate', 'mild', 'self_care'].includes(llmOutput.severity)) {
        triageResult.severity = llmOutput.severity;
      }
      if (typeof llmOutput?.confidence === 'number') {
        triageResult.confidence = Math.min(1, Math.max(0, llmOutput.confidence));
      }
      if (typeof llmOutput?.shouldSeeDoctor === 'boolean') {
        triageResult.shouldSeeDoctor = llmOutput.shouldSeeDoctor;
      }
      if (Array.isArray(llmOutput?.symptoms_identified) && llmOutput.symptoms_identified.length > 0) {
        triageResult.symptoms_identified = llmOutput.symptoms_identified;
      }
      if (Array.isArray(llmOutput?.home_care_advice) && llmOutput.home_care_advice.length > 0) {
        triageResult.home_care_advice = llmOutput.home_care_advice;
      }
      if (Array.isArray(llmOutput?.warning_signs_to_watch) && llmOutput.warning_signs_to_watch.length > 0) {
        triageResult.warning_signs_to_watch = llmOutput.warning_signs_to_watch;
      }
      if (Array.isArray(llmOutput?.red_flags_detected) && llmOutput.red_flags_detected.length > 0) {
        const existing = new Set(triageResult.red_flags_detected);
        llmOutput.red_flags_detected.forEach(f => existing.add(f));
        triageResult.red_flags_detected = Array.from(existing);
      }
      // Handle out_of_scope from LLM
      if (llmOutput?.out_of_scope === true) {
        triageResult.out_of_scope = true;
        triageResult.out_of_scope_reason = llmOutput.out_of_scope_reason || '';
      }
    }
  } catch (err) {
    console.error(`[LLM Error] ${err.message}`);
    console.log(`[Fallback] Using KB-based assessment`);
    // triageResult already set to kbAssessment — no action needed
  }

  // Step 5: Safety overrides — red flags always force emergency
  if (redFlagResult.hasRedFlags) {
    triageResult.severity = 'emergency';
    triageResult.shouldSeeDoctor = true;
    triageResult.timeframe = 'call_emergency_now';
    const existingFlags = new Set(triageResult.red_flags_detected || []);
    for (const rf of redFlagResult.detectedFlags) {
      existingFlags.add(isArabic ? rf.ar : rf.en);
    }
    triageResult.red_flags_detected = Array.from(existingFlags);
  }

  // Step 6: Low confidence safety net
  if (triageResult.confidence < 0.5 && !triageResult.out_of_scope) {
    triageResult.shouldSeeDoctor = true;
    if (['mild', 'self_care'].includes(triageResult.severity)) {
      triageResult.severity = 'moderate';
    }
  }

  // Step 7: Get product recommendations
  const products = triageResult.out_of_scope
    ? []
    : getProductRecommendations(matchedSymptomIds, language);

  const elapsed = Date.now() - startTime;
  console.log(`[Triage] Completed in ${elapsed}ms | Severity: ${triageResult.severity} | Confidence: ${triageResult.confidence}`);

  return {
    success: true,
    triage: triageResult,
    products,
    disclaimer: DISCLAIMER[language] || DISCLAIMER.en,
    metadata: {
      language,
      childAgeMonths,
      kbMatchCount: kbMatches.length,
      redFlagsPreScreened: redFlagResult.detectedFlags.length,
      processingTimeMs: elapsed,
    },
  };
}

module.exports = { runTriage };
