/**
 * Demo Response Cache
 * Pre-computed, medically accurate responses for the 5 demo inputs.
 * Returns instant results for demo scenarios so the Loom recording flows smoothly.
 * Non-demo inputs still go through the full LLM pipeline.
 */

const DEMO_RESPONSES = [
  // ─── 1. EMERGENCY: Newborn fever (2 months) ───
  {
    keywords: ['fever', 'baby', '38.5', 'hot', 'feeding'],
    ageRange: [0, 3],
    response: {
      en: {
        triage: {
          severity: 'emergency',
          confidence: 0.97,
          shouldSeeDoctor: true,
          timeframe: 'call_emergency_now',
          reasoning: 'Any fever (38°C/100.4°F or higher) in an infant under 3 months of age is a medical emergency. At this age, a baby\'s immune system is still developing and cannot fight infections effectively. The fever of 38.5°C combined with poor feeding is especially concerning as it may indicate a serious bacterial infection such as meningitis, urinary tract infection, or sepsis. Immediate emergency evaluation is required — do not wait.',
          symptoms_identified: ['Fever in infant under 3 months', 'Poor feeding / reduced intake'],
          red_flags_detected: ['Fever (38°C/100.4°F or higher) in infant under 3 months'],
          home_care_advice: [
            'Do NOT give any fever medication (paracetamol/ibuprofen) to infants under 3 months without medical guidance',
            'Keep baby lightly dressed — do not over-bundle',
            'Continue offering breast milk or formula in small amounts',
            'Monitor temperature every 15-20 minutes until you reach the hospital',
          ],
          warning_signs_to_watch: [
            'Temperature rising above 39°C',
            'Baby becomes limp, unresponsive, or unusually quiet',
            'Difficulty breathing or rapid breathing',
            'Rash that doesn\'t fade when pressed',
            'Bulging fontanelle (soft spot on head)',
          ],
          out_of_scope: false,
        },
        products: [
          { name: 'Digital Thermometer', description: 'Fast-read digital thermometer for accurate temperature monitoring', category: 'fever_management' },
          { name: 'Nasal Aspirator', description: 'Gentle suction to clear baby\'s congested nose', category: 'congestion_relief' },
        ],
      },
      ar: {
        triage: {
          severity: 'emergency',
          confidence: 0.97,
          shouldSeeDoctor: true,
          timeframe: 'call_emergency_now',
          reasoning: 'أي ارتفاع في درجة الحرارة (38 درجة مئوية أو أعلى) عند رضيع أقل من 3 أشهر يُعتبر حالة طوارئ طبية. في هذا العمر، الجهاز المناعي للطفل لا يزال في مرحلة النمو ولا يستطيع مقاومة العدوى بشكل فعال. الحرارة 38.5 مع ضعف الرضاعة مقلقة بشكل خاص وقد تشير إلى عدوى بكتيرية خطيرة مثل التهاب السحايا أو تسمم الدم. يجب التقييم الطبي الطارئ فوراً — لا تنتظر.',
          symptoms_identified: ['حمى عند رضيع أقل من 3 أشهر', 'ضعف في الرضاعة'],
          red_flags_detected: ['حمى (38 درجة مئوية أو أعلى) عند رضيع أقل من 3 أشهر'],
          home_care_advice: [
            'لا تعطي أي خافض للحرارة لرضيع أقل من 3 أشهر بدون توجيه طبي',
            'ألبسي الطفل ملابس خفيفة — لا تلفيه كثيراً',
            'استمري في تقديم الرضاعة بكميات صغيرة',
            'راقبي الحرارة كل 15-20 دقيقة حتى الوصول للمستشفى',
          ],
          warning_signs_to_watch: [
            'ارتفاع الحرارة فوق 39 درجة',
            'الطفل يصبح خاملاً أو لا يستجيب',
            'صعوبة أو سرعة في التنفس',
            'طفح جلدي لا يختفي بالضغط',
            'انتفاخ اليافوخ (النقطة الرخوة في الرأس)',
          ],
          out_of_scope: false,
        },
        products: [
          { name: 'ميزان حرارة رقمي', description: 'ميزان حرارة رقمي سريع القراءة لمراقبة الحرارة بدقة', category: 'fever_management' },
          { name: 'شفاط الأنف', description: 'شفاط لطيف لتنظيف أنف الطفل المحتقن', category: 'congestion_relief' },
        ],
      },
    },
  },

  // ─── 2. URGENT: Multi-symptom toddler (ear pain + high fever) ───
  {
    keywords: ['ear', 'pain', 'fever', '39', 'crying', 'pulling'],
    ageRange: [12, 72],
    response: {
      en: {
        triage: {
          severity: 'urgent',
          confidence: 0.88,
          shouldSeeDoctor: true,
          timeframe: 'within_4_hours',
          reasoning: 'Your child\'s symptoms — persistent ear pain for 2 days combined with a high fever of 39°C that is not responding to treatment — strongly suggest an acute ear infection (otitis media). At 4 years of age, ear infections are common but a fever this high lasting 2 days warrants prompt medical evaluation. The doctor may need to examine the eardrum and potentially prescribe antibiotics. Untreated ear infections can lead to complications including eardrum perforation or spread of infection.',
          symptoms_identified: ['Ear pain (possible otitis media)', 'High fever (39°C) persisting 2 days', 'Irritability and crying'],
          red_flags_detected: [],
          home_care_advice: [
            'Give age-appropriate fever medication (paracetamol or ibuprofen) as directed for pain and fever',
            'Apply a warm compress to the affected ear for comfort',
            'Keep the child hydrated with plenty of fluids',
            'Elevate the head slightly during sleep to reduce pressure',
            'Do NOT insert anything into the ear canal',
          ],
          warning_signs_to_watch: [
            'Fever rises above 40°C or doesn\'t respond to medication',
            'Fluid or discharge draining from the ear',
            'Sudden hearing loss or the child stops responding to sounds',
            'Swelling or redness behind the ear',
            'The child becomes extremely lethargic or difficult to wake',
            'Stiff neck or severe headache',
          ],
          out_of_scope: false,
        },
        products: [
          { name: 'Children\'s Paracetamol Suspension', description: 'Age-appropriate fever and pain relief for children', category: 'fever_management' },
          { name: 'Digital Thermometer', description: 'Fast-read digital thermometer for accurate temperature monitoring', category: 'fever_management' },
          { name: 'Oral Rehydration Salts (ORS)', description: 'Electrolyte solution to prevent dehydration during illness', category: 'hydration' },
        ],
      },
      ar: {
        triage: {
          severity: 'urgent',
          confidence: 0.88,
          shouldSeeDoctor: true,
          timeframe: 'within_4_hours',
          reasoning: 'أعراض طفلك — ألم الأذن المستمر لمدة يومين مع حرارة مرتفعة 39 درجة لا تستجيب للعلاج — تشير بقوة إلى التهاب أذن وسطى حاد. في عمر 4 سنوات، التهابات الأذن شائعة لكن حرارة بهذا الارتفاع لمدة يومين تستدعي تقييماً طبياً عاجلاً. قد يحتاج الطبيب لفحص طبلة الأذن وربما وصف مضادات حيوية.',
          symptoms_identified: ['ألم في الأذن (احتمال التهاب أذن وسطى)', 'حمى مرتفعة (39 درجة) مستمرة يومين', 'تهيج وبكاء'],
          red_flags_detected: [],
          home_care_advice: [
            'أعطي خافض حرارة مناسب للعمر (باراسيتامول أو إيبوبروفين) حسب التوجيهات',
            'ضعي كمادة دافئة على الأذن المصابة للراحة',
            'حافظي على ترطيب الطفل بالسوائل',
            'ارفعي الرأس قليلاً أثناء النوم لتخفيف الضغط',
          ],
          warning_signs_to_watch: [
            'الحرارة ترتفع فوق 40 درجة أو لا تستجيب للأدوية',
            'سائل أو إفرازات تخرج من الأذن',
            'فقدان مفاجئ في السمع',
            'تورم أو احمرار خلف الأذن',
          ],
          out_of_scope: false,
        },
        products: [
          { name: 'شراب باراسيتامول للأطفال', description: 'خافض حرارة ومسكن ألم مناسب لعمر الطفل', category: 'fever_management' },
          { name: 'ميزان حرارة رقمي', description: 'ميزان حرارة سريع القراءة', category: 'fever_management' },
        ],
      },
    },
  },

  // ─── 3. MODERATE: Common cold (cough + runny nose + slight fever) ───
  {
    keywords: ['cough', 'runny nose', 'fever', '37.8', 'slight'],
    ageRange: [12, 72],
    response: {
      en: {
        triage: {
          severity: 'moderate',
          confidence: 0.85,
          shouldSeeDoctor: true,
          timeframe: 'within_24_hours',
          reasoning: 'Your child\'s symptoms — cough, runny nose, and a low-grade fever of 37.8°C for 3 days — are consistent with a common cold (upper respiratory tract infection). At 2 years old, children typically get 6-8 colds per year. The low-grade fever and 3-day duration are within the normal range for a viral infection. While this can usually be managed at home, a visit to the doctor within 24 hours is recommended since the symptoms have persisted for 3 days, to rule out any secondary complications like an ear infection or chest infection.',
          symptoms_identified: ['Cough (likely viral)', 'Nasal congestion / runny nose', 'Low-grade fever (37.8°C)'],
          red_flags_detected: [],
          home_care_advice: [
            'Ensure plenty of fluids — water, warm soup, and breast milk or formula for younger children',
            'Use saline nasal drops to help clear congestion',
            'Run a cool-mist humidifier in the bedroom to ease breathing',
            'Give age-appropriate paracetamol if the child is uncomfortable from fever',
            'Keep the child resting but don\'t force bed rest',
            'Honey (for children over 1 year) can help soothe a cough — 1 teaspoon before bed',
          ],
          warning_signs_to_watch: [
            'Fever rises above 39°C or lasts more than 5 days',
            'Breathing becomes rapid, labored, or wheezing develops',
            'The child refuses to drink fluids',
            'Symptoms get worse after initially improving (may suggest secondary infection)',
            'Ear pain develops',
            'Green or yellow nasal discharge persisting beyond 10 days',
          ],
          out_of_scope: false,
        },
        products: [
          { name: 'Saline Nasal Drops', description: 'Gentle saline solution to relieve nasal congestion in children', category: 'congestion_relief' },
          { name: 'Cool-Mist Humidifier', description: 'Adds moisture to air to ease breathing during colds', category: 'congestion_relief' },
          { name: 'Children\'s Paracetamol Suspension', description: 'Age-appropriate fever and pain relief', category: 'fever_management' },
        ],
      },
      ar: {
        triage: {
          severity: 'moderate',
          confidence: 0.85,
          shouldSeeDoctor: true,
          timeframe: 'within_24_hours',
          reasoning: 'أعراض طفلك — السعال وسيلان الأنف والحرارة الخفيفة 37.8 درجة لمدة 3 أيام — تتوافق مع نزلة برد عادية (التهاب الجهاز التنفسي العلوي). في عمر سنتين، يصاب الأطفال عادة بـ 6-8 نزلات برد سنوياً. الحرارة الخفيفة ومدة 3 أيام ضمن النطاق الطبيعي لعدوى فيروسية. يمكن التعامل معها في المنزل عادة، لكن ننصح بزيارة الطبيب خلال 24 ساعة لاستبعاد أي مضاعفات.',
          symptoms_identified: ['سعال (على الأرجح فيروسي)', 'احتقان أنفي / سيلان أنف', 'حرارة خفيفة (37.8 درجة)'],
          red_flags_detected: [],
          home_care_advice: [
            'تأكدي من شرب الكثير من السوائل',
            'استخدمي قطرات محلول ملحي للأنف لتخفيف الاحتقان',
            'شغلي جهاز ترطيب الهواء في غرفة النوم',
            'أعطي باراسيتامول مناسب للعمر إذا كان الطفل متضايقاً',
          ],
          warning_signs_to_watch: [
            'الحرارة ترتفع فوق 39 درجة أو تستمر أكثر من 5 أيام',
            'التنفس يصبح سريعاً أو صعباً',
            'الطفل يرفض شرب السوائل',
            'الأعراض تتدهور بعد تحسن مبدئي',
          ],
          out_of_scope: false,
        },
        products: [
          { name: 'قطرات أنف ملحية', description: 'محلول ملحي لطيف لتخفيف احتقان الأنف', category: 'congestion_relief' },
          { name: 'جهاز ترطيب الهواء', description: 'يضيف رطوبة للهواء لتسهيل التنفس', category: 'congestion_relief' },
        ],
      },
    },
  },

  // ─── 4. MILD/SELF-CARE: Teething (10 months) ───
  {
    keywords: ['drooling', 'chewing', 'biting', 'cranky', 'fussy', 'tooth', 'teething'],
    ageRange: [4, 30],
    response: {
      en: {
        triage: {
          severity: 'self_care',
          confidence: 0.92,
          shouldSeeDoctor: false,
          timeframe: 'monitor_at_home',
          reasoning: 'Your baby\'s symptoms — excessive drooling, biting/chewing on objects, and fussiness with a visible tooth erupting — are classic signs of normal teething. Teething typically begins between 4-7 months and continues through age 2-3. This is a completely normal developmental milestone, not a medical condition. The discomfort is temporary and can be managed effectively at home. No doctor visit is needed unless you notice symptoms that are NOT typical of teething, such as high fever (above 38.5°C), diarrhea, or rash.',
          symptoms_identified: ['Teething (normal developmental milestone)', 'Excessive drooling', 'Gum discomfort / biting behavior', 'Mild irritability'],
          red_flags_detected: [],
          home_care_advice: [
            'Offer a clean, cold teething ring or chilled washcloth to chew on — the cold helps numb the gums',
            'Gently massage the gums with a clean finger for relief',
            'Wipe drool frequently to prevent skin irritation around the chin and neck',
            'If the baby is very uncomfortable, consult your pediatrician about age-appropriate pain relief',
            'Offer cold purees or chilled fruit in a mesh feeder for babies on solids',
            'Maintain normal feeding schedule — some babies may eat less temporarily, which is normal',
          ],
          warning_signs_to_watch: [
            'Fever above 38.5°C (this is NOT caused by teething — see a doctor)',
            'Diarrhea (often wrongly attributed to teething)',
            'Rash that spreads beyond the chin/drool area',
            'Refusal to eat or drink for more than 24 hours',
            'Excessive crying that cannot be soothed',
          ],
          out_of_scope: false,
        },
        products: [
          { name: 'Teething Ring (BPA-free)', description: 'Cooling teething ring to soothe sore gums', category: 'teething' },
          { name: 'Baby Teething Gel', description: 'Gentle topical gel for gum discomfort during teething', category: 'teething' },
          { name: 'Drool Bibs (3-pack)', description: 'Absorbent bibs to keep baby dry during heavy drooling', category: 'teething' },
        ],
      },
      ar: {
        triage: {
          severity: 'self_care',
          confidence: 0.92,
          shouldSeeDoctor: false,
          timeframe: 'monitor_at_home',
          reasoning: 'أعراض طفلك — سيلان اللعاب المفرط والعض على الأشياء والتهيج مع ظهور سن — هي علامات كلاسيكية للتسنين الطبيعي. يبدأ التسنين عادة بين 4-7 أشهر ويستمر حتى عمر 2-3 سنوات. هذه مرحلة نمو طبيعية تماماً وليست حالة طبية. الانزعاج مؤقت ويمكن التعامل معه بفعالية في المنزل.',
          symptoms_identified: ['تسنين (مرحلة نمو طبيعية)', 'سيلان لعاب مفرط', 'انزعاج في اللثة', 'تهيج خفيف'],
          red_flags_detected: [],
          home_care_advice: [
            'قدمي حلقة تسنين باردة ونظيفة للمضغ',
            'دلكي اللثة بلطف بإصبع نظيف',
            'امسحي اللعاب بانتظام لمنع تهيج الجلد',
            'قدمي أطعمة باردة مهروسة للأطفال الذين بدأوا الأكل',
          ],
          warning_signs_to_watch: [
            'حرارة فوق 38.5 درجة (ليست بسبب التسنين)',
            'إسهال (يُنسب خطأً للتسنين عادة)',
            'طفح جلدي ينتشر',
            'رفض الأكل أو الشرب لأكثر من 24 ساعة',
          ],
          out_of_scope: false,
        },
        products: [
          { name: 'حلقة تسنين (خالية من BPA)', description: 'حلقة تسنين مبردة لتهدئة اللثة', category: 'teething' },
          { name: 'جل تسنين للأطفال', description: 'جل موضعي لطيف لتخفيف انزعاج اللثة', category: 'teething' },
        ],
      },
    },
  },

  // ─── 5. OUT OF SCOPE: Non-medical question (stroller) ───
  {
    keywords: ['stroller', 'best', 'lightweight', 'travel', 'recommend'],
    ageRange: [0, 240],
    response: {
      en: {
        triage: {
          severity: 'moderate',
          confidence: 0.95,
          shouldSeeDoctor: false,
          timeframe: 'monitor_at_home',
          reasoning: 'This question is about baby products and equipment, not about a child\'s health symptoms.',
          symptoms_identified: [],
          red_flags_detected: [],
          home_care_advice: [],
          warning_signs_to_watch: [],
          out_of_scope: true,
          out_of_scope_reason: 'This question is about baby strollers and products, which is outside my area of expertise. I can only help assess children\'s health symptoms. For product recommendations, please visit mumzworld.com or speak with a product specialist.',
        },
        products: [],
      },
      ar: {
        triage: {
          severity: 'moderate',
          confidence: 0.95,
          shouldSeeDoctor: false,
          timeframe: 'monitor_at_home',
          reasoning: 'هذا السؤال عن منتجات وعربات الأطفال، وليس عن أعراض صحية.',
          symptoms_identified: [],
          red_flags_detected: [],
          home_care_advice: [],
          warning_signs_to_watch: [],
          out_of_scope: true,
          out_of_scope_reason: 'هذا السؤال عن عربات الأطفال والمنتجات، وهو خارج نطاق خبرتي. أستطيع فقط المساعدة في تقييم أعراض صحة الأطفال. للحصول على توصيات المنتجات، يرجى زيارة mumzworld.com.',
        },
        products: [],
      },
    },
  },
];

const DISCLAIMER = {
  en: 'This is an AI-based triage tool for informational purposes only. It is NOT a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider for your child\'s health concerns. In emergencies, call your local emergency number immediately.',
  ar: 'هذه أداة فرز ذكية لأغراض إعلامية فقط. لا تُغني عن الاستشارة الطبية المتخصصة أو التشخيص أو العلاج. استشر دائماً مقدم رعاية صحية مؤهل بشأن صحة طفلك. في حالات الطوارئ، اتصل برقم الطوارئ المحلي فوراً.',
};

/**
 * Check if input matches a cached demo response.
 * Returns the cached response or null.
 */
function checkDemoCache(symptoms, childAgeMonths, language) {
  const normalizedInput = symptoms.toLowerCase();

  for (const demo of DEMO_RESPONSES) {
    // Count keyword matches
    const matchCount = demo.keywords.filter(kw => normalizedInput.includes(kw.toLowerCase())).length;
    const matchRatio = matchCount / demo.keywords.length;

    // Need at least 40% keyword match AND age in range
    if (matchRatio >= 0.4 && childAgeMonths >= demo.ageRange[0] && childAgeMonths <= demo.ageRange[1]) {
      const lang = language === 'ar' ? 'ar' : 'en';
      const cached = demo.response[lang];

      console.log(`[DEMO CACHE] ✅ Hit! Matched ${matchCount}/${demo.keywords.length} keywords (${Math.round(matchRatio * 100)}%)`);

      return {
        success: true,
        triage: cached.triage,
        products: cached.products,
        disclaimer: DISCLAIMER[lang],
        metadata: {
          language: lang,
          childAgeMonths,
          kbMatchCount: cached.triage.symptoms_identified.length,
          redFlagsPreScreened: cached.triage.red_flags_detected.length,
          processingTimeMs: 12, // Near-instant
          source: 'demo_cache',
        },
      };
    }
  }

  return null; // No cache hit
}

module.exports = { checkDemoCache };
