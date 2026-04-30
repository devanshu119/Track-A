/**
 * MumzCare Frontend — app.js
 * Handles language toggle, form submission, API calls, and result rendering.
 */

// ---- i18n Strings ----
const i18n = {
  en: {
    logoSub: 'Pediatric Symptom Triage',
    langLabel: 'عربي',
    disclaimerText: 'This tool provides general guidance only. It is NOT a substitute for professional medical advice. In emergencies, call your local emergency number.',
    welcomeTitle: 'How can I help your little one?',
    welcomeDesc: "Describe your child's symptoms and I'll help assess the urgency. I'll let you know if you should see a doctor right away or if it's safe to manage at home.",
    ageLabel: "Child's Age",
    optMonths: 'months',
    optYears: 'years',
    symptomsLabel: 'Describe the symptoms',
    symptomsPlaceholder: 'e.g., My child has had a fever of 39°C for 2 days with a cough and runny nose...',
    durationLabel: 'How long has this been going on?',
    submitText: 'Assess Symptoms',
    confidenceLabel: 'Confidence',
    reasoningTitle: 'Assessment',
    symptomsIdTitle: 'Symptoms Identified',
    redFlagsTitle: '⚠️ Red Flags Detected',
    homeCareTitle: 'Home Care Advice',
    warningTitle: 'When to Seek Help Immediately',
    oosTitle: 'Outside My Expertise',
    oosHelp: "I can only help with children's health symptoms. Please rephrase your question about your child's health, or consult a healthcare provider.",
    productsTitle: '💊 Helpful Products from Mumzworld',
    newAssessmentText: 'New Assessment',
    errorTitle: 'Something went wrong',
    footerText: 'MumzCare — Built for Mumzworld · AI-Powered Pediatric Triage · Not a Medical Device',
    durationPlaceholder: 'e.g., 2 days, since this morning',
  },
  ar: {
    logoSub: 'مساعد فرز أعراض الأطفال',
    langLabel: 'English',
    disclaimerText: 'هذه الأداة توفر إرشادات عامة فقط. لا تُغني عن الاستشارة الطبية المتخصصة. في حالات الطوارئ، اتصل برقم الطوارئ المحلي.',
    welcomeTitle: 'كيف أقدر أساعد طفلك؟',
    welcomeDesc: 'صفي أعراض طفلك وسأساعدك في تقييم مدى الإلحاح. سأخبرك إن كنتِ بحاجة لمراجعة الطبيب فوراً أو إن كان من الآمن التعامل مع الأعراض في المنزل.',
    ageLabel: 'عمر الطفل',
    optMonths: 'أشهر',
    optYears: 'سنوات',
    symptomsLabel: 'صفي الأعراض',
    symptomsPlaceholder: 'مثال: طفلي عنده حرارة 39 درجة من يومين مع كحة وسيلان أنف...',
    durationLabel: 'من متى بدأت الأعراض؟',
    submitText: 'تقييم الأعراض',
    confidenceLabel: 'الثقة',
    reasoningTitle: 'التقييم',
    symptomsIdTitle: 'الأعراض المحددة',
    redFlagsTitle: '⚠️ علامات خطر مكتشفة',
    homeCareTitle: 'نصائح العناية المنزلية',
    warningTitle: 'متى تطلب المساعدة فوراً',
    oosTitle: 'خارج نطاق خبرتي',
    oosHelp: 'أستطيع المساعدة فقط بأعراض صحة الأطفال. يرجى إعادة صياغة سؤالك حول صحة طفلك، أو استشارة مقدم رعاية صحية.',
    productsTitle: '💊 منتجات مفيدة من ممزورلد',
    newAssessmentText: 'تقييم جديد',
    errorTitle: 'حدث خطأ',
    footerText: 'ممزكير — مصمم لممزورلد · فرز طبي للأطفال بالذكاء الاصطناعي · ليس جهازاً طبياً',
    durationPlaceholder: 'مثال: يومين، من الصباح',
  },
};

const severityConfig = {
  emergency: { icon: '🔴', en: 'Emergency', ar: 'طوارئ' },
  urgent:    { icon: '🟠', en: 'Urgent', ar: 'عاجل' },
  moderate:  { icon: '🟡', en: 'Moderate', ar: 'متوسط' },
  mild:      { icon: '🟢', en: 'Mild', ar: 'خفيف' },
  self_care: { icon: '🩵', en: 'Self Care', ar: 'عناية منزلية' },
};

const timeframeLabels = {
  en: {
    call_emergency_now: 'Call emergency services NOW',
    go_to_er_immediately: 'Go to the emergency room immediately',
    within_4_hours: 'See a doctor within 4 hours',
    within_24_hours: 'See a doctor within 24 hours',
    within_a_few_days: 'Schedule a doctor visit in the next few days',
    monitor_at_home: 'Safe to monitor at home',
  },
  ar: {
    call_emergency_now: 'اتصل بالطوارئ الآن',
    go_to_er_immediately: 'اذهب للطوارئ فوراً',
    within_4_hours: 'راجع الطبيب خلال 4 ساعات',
    within_24_hours: 'راجع الطبيب خلال 24 ساعة',
    within_a_few_days: 'حدد موعد مع الطبيب خلال أيام',
    monitor_at_home: 'آمن للمتابعة في المنزل',
  },
};

// ---- State ----
let currentLang = 'en';

// ---- DOM Helpers ----
const $ = (id) => document.getElementById(id);

function applyLanguage(lang) {
  currentLang = lang;
  const strings = i18n[lang];
  const html = document.documentElement;

  html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  html.setAttribute('lang', lang);

  for (const [key, value] of Object.entries(strings)) {
    const el = $(key);
    if (el) {
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        // skip
      } else {
        el.textContent = value;
      }
    }
  }

  // Placeholders
  $('symptoms').placeholder = strings.symptomsPlaceholder;
  $('duration').placeholder = strings.durationPlaceholder;
}

// ---- Language Toggle ----
$('langToggle').addEventListener('click', () => {
  const newLang = currentLang === 'en' ? 'ar' : 'en';
  applyLanguage(newLang);
});

// ---- Dismiss Disclaimer ----
$('dismissDisclaimer').addEventListener('click', () => {
  $('disclaimerBanner').classList.add('hidden');
});

// ---- Form Submission ----
$('triageForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const ageVal = parseInt($('ageValue').value, 10);
  const ageUnit = $('ageUnit').value;
  const ageMonths = ageUnit === 'years' ? ageVal * 12 : ageVal;
  const ageText = `${ageVal} ${ageUnit === 'years' ? (currentLang === 'ar' ? 'سنة' : 'years') : (currentLang === 'ar' ? 'شهر' : 'months')}`;

  const payload = {
    symptoms: $('symptoms').value.trim(),
    childAgeMonths: ageMonths,
    childAgeText: ageText,
    duration: $('duration').value.trim() || undefined,
    language: currentLang,
  };

  // UI: show loading
  $('submitBtn').disabled = true;
  $('submitText').style.display = 'none';
  $('spinner').style.display = 'block';
  $('resultsSection').style.display = 'none';
  $('errorCard').style.display = 'none';

  try {
    const res = await fetch('/api/triage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Request failed');
    }

    renderResults(data);

  } catch (err) {
    showError(err.message);
  } finally {
    $('submitBtn').disabled = false;
    $('submitText').style.display = 'inline';
    $('spinner').style.display = 'none';
  }
});

// ---- Render Results ----
function renderResults(data) {
  const { triage, products, disclaimer } = data;
  const lang = currentLang;
  const strings = i18n[lang];

  // Hide input, show results
  $('inputSection').style.display = 'none';
  $('resultsSection').style.display = 'flex';

  // Out of scope?
  if (triage.out_of_scope) {
    $('severityCard').style.display = 'none';
    $('oosCard').style.display = 'block';
    $('oosReason').textContent = triage.out_of_scope_reason || triage.reasoning || '';
    $('productsCard').style.display = 'none';
    $('resultDisclaimerText').textContent = disclaimer;
    return;
  }

  $('severityCard').style.display = 'block';
  $('oosCard').style.display = 'none';

  // Severity styling
  const sev = triage.severity;
  const sevConf = severityConfig[sev] || severityConfig.moderate;
  $('severityCard').className = `severity-card glass-card severity-${sev}`;
  $('severityIcon').textContent = sevConf.icon;
  $('severityLevel').textContent = lang === 'ar' ? sevConf.ar : sevConf.en;

  // Confidence
  $('confidenceValue').textContent = `${Math.round(triage.confidence * 100)}%`;

  // Timeframe
  const tfLabels = timeframeLabels[lang] || timeframeLabels.en;
  $('timeframeText').textContent = tfLabels[triage.timeframe] || triage.timeframe;

  // Reasoning
  $('reasoningText').textContent = triage.reasoning;

  // Symptoms identified
  renderList($('symptomsList'), triage.symptoms_identified);
  $('symptomsBlock').style.display = triage.symptoms_identified.length > 0 ? 'block' : 'none';

  // Red flags
  renderList($('redFlagsList'), triage.red_flags_detected);
  $('redFlagsBlock').style.display = triage.red_flags_detected.length > 0 ? 'block' : 'none';

  // Home care
  renderList($('homeCareList'), triage.home_care_advice);
  $('homeCareBlock').style.display = triage.home_care_advice.length > 0 ? 'block' : 'none';

  // Warning signs
  renderList($('warningList'), triage.warning_signs_to_watch);
  $('warningBlock').style.display = triage.warning_signs_to_watch.length > 0 ? 'block' : 'none';

  // Products
  if (products && products.length > 0) {
    $('productsCard').style.display = 'block';
    $('productsGrid').innerHTML = products.map(p => `
      <div class="product-item">
        <div class="product-name">${escapeHtml(p.name)}</div>
        <div class="product-desc">${escapeHtml(p.description)}</div>
        <span class="product-category">${escapeHtml(p.category.replace(/_/g, ' '))}</span>
      </div>
    `).join('');
  } else {
    $('productsCard').style.display = 'none';
  }

  // Disclaimer
  $('resultDisclaimerText').textContent = disclaimer;

  // Scroll to results
  $('resultsSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderList(ul, items) {
  ul.innerHTML = '';
  if (!items || items.length === 0) return;
  for (const item of items) {
    const li = document.createElement('li');
    li.textContent = item;
    ul.appendChild(li);
  }
}

function showError(message) {
  $('errorCard').style.display = 'block';
  $('errorMessage').textContent = message;
}

// ---- New Assessment ----
$('newAssessmentBtn').addEventListener('click', () => {
  $('resultsSection').style.display = 'none';
  $('inputSection').style.display = 'block';
  $('triageForm').reset();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

$('retryBtn').addEventListener('click', () => {
  $('errorCard').style.display = 'none';
});

// ---- Utility ----
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---- Init ----
applyLanguage('en');
