/**
 * Red Flag Screener
 * Pre-screens user input against universal pediatric red flags.
 * Any match forces the severity to "emergency" regardless of LLM output.
 */

const fs = require('fs');
const path = require('path');

let redFlagsDB = null;

function loadRedFlags() {
  if (!redFlagsDB) {
    const rfPath = path.join(__dirname, '../../data/red_flags.json');
    redFlagsDB = JSON.parse(fs.readFileSync(rfPath, 'utf-8'));
  }
  return redFlagsDB;
}

// Keywords that indicate red flag conditions in user input
const RED_FLAG_KEYWORDS = {
  breathing_difficulty: ['cant breathe', "can't breathe", 'difficulty breathing', 'hard to breathe', 'gasping', 'blue lips', 'blue face', 'gray lips', 'turning blue', 'لا يتنفس', 'صعوبة تنفس', 'شفاه زرقاء', 'يلهث'],
  unresponsive: ['unresponsive', 'not responding', 'wont wake', "won't wake", 'limp', 'floppy', 'unconscious', 'passed out', 'لا يستجيب', 'لا يستيقظ', 'فاقد الوعي'],
  seizure: ['seizure', 'convulsion', 'fitting', 'shaking uncontrollably', 'تشنج', 'اختلاج', 'نوبة'],
  non_blanching_rash: ['rash doesnt fade', "rash doesn't fade", 'non blanching', 'petechiae', 'purple spots', 'بقع أرجوانية', 'طفح لا يختفي'],
  severe_dehydration: ['no wet diaper', 'no tears', 'sunken fontanelle', 'sunken soft spot', 'very dry mouth', 'لا حفاضات مبللة', 'يافوخ غائر', 'جفاف شديد'],
  newborn_fever: [], // Checked programmatically based on age
  stiff_neck_fever: ['stiff neck', 'neck stiff', 'cant move neck', "can't move neck", 'تيبس رقبة', 'رقبة متيبسة'],
  head_injury_vomiting: ['hit head and vomit', 'fell and vomit', 'head injury vomit', 'سقط وتقيأ', 'ضربة رأس وتقيؤ'],
  blood_in_stool: ['blood in stool', 'blood in poop', 'bloody stool', 'blood in vomit', 'دم في البراز', 'دم في القيء'],
};

/**
 * Screen for red flags in the input text
 * @param {string} text - User's symptom description
 * @param {number} ageMonths - Child's age in months
 * @returns {{ hasRedFlags: boolean, detectedFlags: Array<{id: string, en: string, ar: string}> }}
 */
function screenRedFlags(text, ageMonths) {
  const db = loadRedFlags();
  const normalizedText = text.toLowerCase();
  const detectedFlags = [];

  // Check keyword-based red flags
  for (const [flagId, keywords] of Object.entries(RED_FLAG_KEYWORDS)) {
    const matched = keywords.some(kw => normalizedText.includes(kw));
    if (matched) {
      const flagData = db.universal_red_flags.find(f => f.id === flagId);
      if (flagData) {
        detectedFlags.push({ id: flagData.id, en: flagData.en, ar: flagData.ar });
      }
    }
  }

  // Programmatic check: newborn (<3 months) with fever
  if (ageMonths < 3) {
    const feverKeywords = ['fever', 'temperature', 'hot', '38', '100.4', 'حمى', 'حرارة', 'سخونة'];
    const hasFever = feverKeywords.some(kw => normalizedText.includes(kw));
    if (hasFever) {
      const flagData = db.universal_red_flags.find(f => f.id === 'newborn_fever');
      if (flagData && !detectedFlags.some(d => d.id === 'newborn_fever')) {
        detectedFlags.push({ id: flagData.id, en: flagData.en, ar: flagData.ar });
      }
    }
  }

  return {
    hasRedFlags: detectedFlags.length > 0,
    detectedFlags,
  };
}

module.exports = { screenRedFlags };
